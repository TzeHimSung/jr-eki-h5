import * as T from 'three'
import { shaderQueue } from './shaderQueue.ts'
import { withStationPCF } from './shadows.ts'
import { withStationSpecularAA } from './specularAA.ts'
import { halfPrepass } from './halfPrepass.ts'
import { indirectLight, gatherBounce } from './indirect.ts'
import { localProbe, sampleProbe } from './localProbe.ts'
import { floorReflection } from './floorReflection.ts'
import { prepareFsrSigns } from './fsrInput.ts'
import { reactivePass } from './reactivePass.ts'
import { fsrHandoffLayout, type FsrHandoffLayout, type Presentation } from './renderPlan.ts'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js'

// The reference/single-target and MRT paths must quantize identically.
const bfloat24 = `float z = texelFetch(depthMap, coord, 0).r;
      uint bits = floatBitsToUint(z);
      float b0 = float((bits >> 24u) & 255u) / 255.0;
      float b1 = float((bits >> 16u) & 255u) / 255.0;
      float b2 = float((bits >> 8u) & 255u) / 255.0;
      gl_FragColor = vec4(b0, b1, b2, 1.0);`
const rgb9e5 = `vec3 rgb = clamp(max(composed.rgb, vec3(0.0)), vec3(0.0), vec3(65408.0));
    float maxC = max(rgb.r, max(rgb.g, rgb.b));
    int expShared = max(-16, int(floor(log2(max(maxC, 1e-30)))) + 1) + 15;
    expShared = clamp(expShared, 0, 31);
    float denom = exp2(float(expShared - 24));
    if (floor(maxC / denom + 0.5) >= 512.0 && expShared < 31) {
      expShared += 1;
      denom *= 2.0;
    }
    uint rm = uint(clamp(floor(rgb.r / denom + 0.5), 0.0, 511.0));
    uint gm = uint(clamp(floor(rgb.g / denom + 0.5), 0.0, 511.0));
    uint bm = uint(clamp(floor(rgb.b / denom + 0.5), 0.0, 511.0));`
const mantissas = `vec4(float(rm >> 1u), float(gm >> 1u), float(bm >> 1u), 255.0) / 255.0`
const exponentMasks = `uint packedExp = (uint(expShared) << 3u) | ((rm & 1u) << 2u) | ((gm & 1u) << 1u) | (bm & 1u);
    vec2 masks = texelFetch(reactiveMap, coord, 0).rg;
    float reactive = max(masks.r, clamp(composed.a, 0.0, 1.0));
    float transparency = clamp(masks.g, 0.0, 1.0);`
const masks = `vec4(float(packedExp) / 255.0, reactive, transparency, 1.0)`

// Exported so unit/e2e tests can validate exact GLSL RGB9E5 + bfloat24 packing.
export const fsrHandoffFragmentShader = `
  varying vec2 v;
  uniform sampler2D hdrComposed;
  uniform sampler2D depthMap;
  uniform sampler2D reactiveMap;
  uniform vec2 renderSize;
  uniform int layoutKind; // 0 = vertical (w x 3h), 1 = horizontal (3w x h), 2 = single tile
  uniform int singleTile; // 0, 1, or 2 when layoutKind == 2

  void main() {
    vec2 frag = floor(gl_FragCoord.xy);
    int tile = singleTile;
    vec2 pixel = frag;
    if (layoutKind == 0) {
      // WebGL gl_FragCoord.y = 0 at bottom; copyExternalImageToTexture reads y = 0 at top.
      // Flip tile index so WebGPU texture y = [0..h) is Tile 0, [h..2h) is Tile 1, [2h..3h) is Tile 2.
      float totalH = renderSize.y * 3.0;
      float topY = (totalH - 1.0) - frag.y;
      tile = clamp(int(floor(topY / renderSize.y)), 0, 2);
      float localTopY = topY - float(tile) * renderSize.y;
      pixel = vec2(frag.x, (renderSize.y - 1.0) - localTopY);
    } else if (layoutKind == 1) {
      tile = clamp(int(floor(frag.x / renderSize.x)), 0, 2);
      pixel = vec2(frag.x - float(tile) * renderSize.x, frag.y);
    }
    ivec2 coord = clamp(ivec2(pixel), ivec2(0), ivec2(renderSize) - ivec2(1));
    if (tile == 2) {
      ${bfloat24}
      return;
    }
    vec4 composed = texelFetch(hdrComposed, coord, 0);
    ${rgb9e5}
    if (tile == 0) {
      gl_FragColor = ${mantissas};
      return;
    }
    ${exponentMasks}
    gl_FragColor = ${masks};
  }
`

// The lighting and reflection passes share one downsample of the resolved scene.
export function film(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  signal: AbortSignal,
  mode: Presentation = 'gl',
) {
  signal.throwIfAborted()
  if (!renderer.extensions.has('EXT_color_buffer_float')) throw Error('HDR requires float color buffers')
  const isFsr = mode === 'fsr'
  const external = mode !== 'gl'
  const gl = renderer.getContext() as WebGL2RenderingContext
  // Blitting into a multisampled default framebuffer is not legal in WebGL2.
  const packed = isFsr && !!gl?.blitFramebuffer && !gl.getContextAttributes()?.antialias
  const hdr = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1, 1, camera.reversedDepth ? T.FloatType : T.UnsignedIntType),
    samples: isFsr ? 0 : 4,
    // The following passes sample resolved HDR and depth only.
    storeMultisampledColorBuffer: false,
    storeMultisampledDepthBuffer: false,
  })
  const bright = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  // Two opaque RGBA8 tiles cost the same as a single composed RGBA16F.
  const hdrComposed = isFsr
    ? new T.WebGLRenderTarget(1, 1, {
        type: packed ? T.UnsignedByteType : T.HalfFloatType,
        count: packed ? 2 : 1,
        depthBuffer: false,
        minFilter: T.NearestFilter,
        magFilter: T.NearestFilter,
      })
    : null
  const reactive = isFsr ? reactivePass(scene, camera, hdr.depthTexture!) : null
  const half = halfPrepass(camera, hdr)
  const bounce = indirectLight(camera, hdr, isFsr)
  const probe = localProbe(renderer, scene)
  const reflection = floorReflection(camera, hdr)
  const signs = isFsr ? prepareFsrSigns(scene) : null
  let lastFloor: number | null = null
  let lastLayer = -1, lastRevision = -1
  // GL keeps pre-tone-map history separate from FXAA's sRGB input.
  let display = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, count: external ? 1 : 2 })
  let history = display.clone()
  const previousVP = new T.Matrix4()
  const reprojection = new T.Matrix4()
  const previousEye = new T.Vector3()
  const previousRotation = new T.Quaternion()
  let valid = false
  const pixel = new T.Vector2(1, 1)
  const renderSizeVec = new T.Vector2(1, 1)
  const antialias = new T.ShaderMaterial({
    ...FXAAShader,
    fragmentShader:
      FXAAShader.fragmentShader
        .split('vec4 ApplyFXAA')[0]
        .replace('texture( tex2D, uv )', 'textureLod( tex2D, uv, 0.0 )') +
      `
      uniform float subpixel;
      void main(){
        vec2 at = vUv;
        LuminanceData l = SampleLuminanceNeighborhood(tDiffuse,resolution,at);
        if (!ShouldSkipPixel(l)) {
          EdgeData edge = DetermineEdge(resolution,l);
          float blend = max(subpixel*DeterminePixelBlendFactor(l),
            DetermineEdgeBlendFactor(tDiffuse,resolution,l,edge,at));
          at += (edge.isHorizontal ? vec2(0.,1.) : vec2(1.,0.))*edge.pixelStep*blend;
        }
        gl_FragColor=vec4(textureLod(tDiffuse,at,0.).rgb,1.);
      }`,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      tDiffuse: { value: display.texture },
      resolution: { value: pixel },
      subpixel: { value: 1 },
    },
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.03
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const vertexShader = 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
  const common = { vertexShader, depthWrite: false, depthTest: false }
  const highlight = new T.ShaderMaterial({
    ...common,
    toneMapped: false,
    uniforms: { source: { value: hdr.texture }, pixel: { value: pixel } },
    fragmentShader: `varying vec2 v;uniform sampler2D source;uniform vec2 pixel;
    // Soft-knee bloom extraction + Karis inverse-luminance weighting prevents isolated
    // sub-pixel HDR glow strips and specular sparks from pumping mip 1/3/5 bloom halos.
    vec3 softBright(vec2 uv){
      vec3 c=min(max(texture2D(source,uv).rgb,vec3(0.)),vec3(6.));
      float br=max(c.r,max(c.g,c.b));
      float knee=.45;
      float soft=clamp(br-1.05+knee,0.,2.*knee);
      soft=(soft*soft)/(4.*knee+1e-5);
      return c*(max(soft,br-1.05)/max(br,1e-4));
    }
    float karis(vec3 c){return 1./(1.+dot(c,vec3(.2126,.7152,.0722)));}
    void main(){
      vec2 d=vec2(pixel.x,-pixel.y);
      vec3 a=softBright(v+pixel),b=softBright(v-pixel),c=softBright(v+d),e=softBright(v-d);
      float wa=karis(a),wb=karis(b),wc=karis(c),we=karis(e);
      gl_FragColor=vec4((a*wa+b*wb+c*wc+e*we)/max(wa+wb+wc+we,1e-4),1.);}`,
  })
  const grade = new T.ShaderMaterial({
    ...common,
    defines: isFsr
      ? { HDR_HANDOFF: 1, PACK_TILES: packed }
      : mode === 'native' ? { OPAQUE_NATIVE: 1 } : {},
    toneMapped: false,
    uniforms: {
      toneMappingExposure: { value: renderer.toneMappingExposure },
      source: { value: hdr.texture },
      reflected: { value: reflection.target.texture },
      ...probe.uniforms,
      eyeToWorld: { value: camera.matrixWorld },
      inverseLens: { value: camera.projectionMatrixInverse },
      bounce: { value: bounce.target.texture },
      useBounce: { value: false },
      reflectFloor: { value: false },
      glare: { value: bright.texture },
      ao: { value: null },
      reactiveMap: { value: reactive?.target.texture },
      depthMap: { value: hdr.depthTexture },
      previous: { value: history.textures[1] },
      reproject: { value: reprojection },
      reuse: { value: false },
      pixel: { value: pixel },
    },
    fragmentShader: `
    #include <tonemapping_pars_fragment>
    varying vec2 v;uniform sampler2D source,glare,ao;
    uniform sampler2D depthMap,previous,reflected;
    uniform mat4 reproject;
    uniform bool reuse,reflectFloor;
    uniform vec2 pixel;
    #ifdef PACK_TILES
      uniform sampler2D reactiveMap;
      layout(location=1) out vec4 tileOne;
    #elif !defined(HDR_HANDOFF) && !defined(OPAQUE_NATIVE)
      layout(location=1) out vec4 temporal;
    #endif
    #ifdef USE_REVERSED_DEPTH_BUFFER
      float nearWeight(float z){return z;}
      float clipDepth(float z){return z;}
      float bufferDepth(float z){return z;}
    #else
      float nearWeight(float z){return 1.-z;}
      float clipDepth(float z){return z*2.-1.;}
      float bufferDepth(float z){return z*.5+.5;}
    #endif
    ${gatherBounce}
    ${sampleProbe}
    float depthKey(float z){return -log2(max(nearWeight(z),.00001526))/16.;}
    vec3 mapSrgb(vec3 hdr){return sRGBTransferOETF(vec4(ACESFilmicToneMapping(hdr),1.)).rgb;}
    void main(){
      ivec2 coord=ivec2(gl_FragCoord.xy);
      vec4 base=texelFetch(source,coord,0);
      float z=texelFetch(depthMap,coord,0).r;
      vec3 c=base.rgb;
      bool sky=nearWeight(z)<=1.e-6;
      if(useBounce && !sky) c+=indirect(v,z)*min(base.rgb,vec3(1.));
      float polish=reflectFloor && !sky?max(0.,-base.a):0.;
      if(polish>0.){
        float blur=mix(2.5,.65,smoothstep(.015,.34,polish));
        vec4 hit=textureLod(reflected,v,blur);
        if(probeStrength>0.) hit+=(1.-hit.a)*localLight(v,z,blur);
        c+=polish*(hit.rgb-hit.a*c);
      }
      float aoVal=sky?1.:mix(.45,1.,textureLod(ao,v,0.).r);
      vec3 bloom=.13*textureLod(glare,v,1.).rgb+.12*textureLod(glare,v,3.).rgb+.1*textureLod(glare,v,5.).rgb;
      c=c*aoVal+bloom;
      #ifdef HDR_HANDOFF
        float ssrReactive = smoothstep(.04, .34, polish) * .65;
        #ifdef PACK_TILES
          // Match the former half-float render target before RGB9E5 rounding.
          vec4 composed=vec4(unpackHalf2x16(packHalf2x16(c.rg)),
                             unpackHalf2x16(packHalf2x16(vec2(c.b,ssrReactive))));
          ${rgb9e5}
          gl_FragColor=${mantissas};
          ${exponentMasks}
          tileOne=${masks};
        #else
          gl_FragColor=vec4(max(c, vec3(0.)), ssrReactive);
        #endif
      #elif defined(OPAQUE_NATIVE)
        vec3 current=mapSrgb(c);
        gl_FragColor=vec4(current,1.);
      #else
        vec3 current=max(c,vec3(0.));
        if(reuse && !sky){
          vec4 old=reproject*vec4(v*2.-1.,clipDepth(z),1.);
          vec3 ndc=old.xyz/max(old.w,.0001);
          vec3 p=vec3(ndc.xy*.5+.5,bufferDepth(ndc.z));
          float motion=length((p.xy-v)/pixel);
          if(old.w>0. && all(greaterThan(p,vec3(0.))) && all(lessThan(p,vec3(1.))) && motion<36.){
            vec4 sampleOld=textureLod(previous,p.xy,0.);
            float matches=1.-smoothstep(.003,.012,abs(depthKey(p.z)-sampleOld.a));
            // Bound the old sample in linear HDR. Only the final blend needs ACES/OETF.
            vec3 nN=textureLod(source,v+vec2(0.,pixel.y),0.).rgb;
            vec3 nS=textureLod(source,v-vec2(0.,pixel.y),0.).rgb;
            vec3 nW=textureLod(source,v-vec2(pixel.x,0.),0.).rgb;
            vec3 nE=textureLod(source,v+vec2(pixel.x,0.),0.).rgb;
            vec3 lo=min(current,min(min(nN,nS),min(nW,nE))*aoVal+bloom);
            vec3 hi=max(current,max(max(nN,nS),max(nW,nE))*aoVal+bloom);
            vec3 encoded=sampleOld.rgb*sampleOld.rgb;
            vec3 oldHDR=.5*encoded/max(vec3(1.e-5),1.-encoded);
            vec3 clampedOld=clamp(oldHDR,lo*.96-.002,hi*1.04+.002);
            float weight=.72*matches*smoothstep(.002,.08,motion)*(1.-smoothstep(8.,36.,motion));
            if(polish>0.) weight=.65*matches*(1.-smoothstep(3.,24.,motion));
            // Karis weights keep a bright subpixel outlier from leaving a trail.
            vec3 luma=vec3(.2126,.7152,.0722);
            float a=(1.-weight)/(1.+dot(current,luma));
            float b=weight/(1.+dot(clampedOld,luma));
            current=mix(current,clampedOld,b/(a+b));
          }
        }
        // Bounded square-root encoding gives dark colors more precision in RGBA8.
        temporal=vec4(sqrt(current/(current+.5)),depthKey(z));
        gl_FragColor=vec4(mapSrgb(current),1.);
      #endif
    }`,
  })
  const handoff = isFsr
    ? new T.ShaderMaterial({
        ...common,
        toneMapped: false,
        uniforms: {
          hdrComposed: { value: hdrComposed!.texture },
          depthMap: { value: hdr.depthTexture },
          reactiveMap: { value: reactive!.target.texture },
          renderSize: { value: renderSizeVec },
          layoutKind: { value: 0 },
          singleTile: { value: 0 },
          tileOrigin: { value: new T.Vector2() },
        },
        fragmentShader: packed ? `
          uniform highp sampler2D depthMap;
          uniform vec2 tileOrigin;
          void main(){
            ivec2 coord=ivec2(gl_FragCoord.xy-tileOrigin);
            ${bfloat24}
          }` : fsrHandoffFragmentShader,
      })
    : null
  const quad = new FullScreenQuad(highlight)
  function presentFXAA() {
    renderer.setRenderTarget(null)
    antialias.uniforms.tDiffuse.value = display.texture
    quad.material = antialias
    quad.render(renderer)
  }
  const shaders = shaderQueue(renderer, signal)
  const screen = new T.PlaneGeometry().deleteAttribute('normal')
  const screenCamera = new T.OrthographicCamera()
  const postMaterials: T.Material[] = [
    ...half.materials,
    ...bounce.materials,
    reflection.material,
    highlight,
    grade,
  ]
  let disposed = false
  function dispose() {
    if (disposed) return
    disposed = true
    signal.removeEventListener('abort', dispose)
    const linked = renderer.info.programs?.slice()
    signs?.dispose()
    reactive?.dispose()
    handoff?.dispose()
    hdrComposed?.dispose()
    half.dispose()
    probe.dispose()
    bounce.dispose()
    reflection.dispose()
    highlight.dispose()
    grade.dispose()
    antialias.dispose()
    display.dispose()
    history.dispose()
    hdr.dispose()
    bright.dispose()
    quad.dispose()
    // r187 deletes the two shader handles on first use, not at link time.
    // An aborted warm-up may never reach getUniforms(). Only release handles
    // of programs Three just destroyed, never shared or scene programs.
    if (linked?.length && !gl.isContextLost()) {
      for (const program of linked) {
        if (program.program !== undefined) continue
        if (gl.isShader(program.vertexShader)) gl.deleteShader(program.vertexShader)
        if (gl.isShader(program.fragmentShader)) gl.deleteShader(program.fragmentShader)
      }
    }
  }
  signal.addEventListener('abort', dispose, { once: true })
  try {
    shaders.submit(new T.Mesh(screen, postMaterials), screenCamera, bright)
    shaders.submit(new T.Mesh(screen, handoff ?? antialias), screenCamera, null)
    if (mode === 'native') shaders.submit(new T.Mesh(screen, grade), screenCamera, null)
    if (reactive) {
      // Initialize the depth owner first, not its read-only mask attachment.
      shaders.submit(new T.Mesh(screen, reactive.material), screenCamera, hdr)
      const inst = new T.InstancedMesh(screen, reactive.material, 1)
      try {
        shaders.submit(inst, screenCamera, hdr)
      } finally {
        inst.dispose()
      }
    }
  } catch (error) {
    dispose()
    throw error
  } finally {
    screen.dispose()
  }
  let lastLayout: FsrHandoffLayout | undefined
  const clip = new T.Vector4()

  function presentTiles(layout: FsrHandoffLayout, single?: number) {
    if (!handoff || !hdrComposed) return
    renderer.setRenderTarget(null)
    quad.material = handoff
    if (!packed) {
      handoff.uniforms.layoutKind.value = single !== undefined ? 2 : layout.kind === 'vertical' ? 0 : 1
      handoff.uniforms.singleTile.value = single ?? 0
      quad.render(renderer)
      return
    }
    const { width: w, height: h } = hdrComposed
    const autoClear = renderer.autoClear
    const state = renderer.state
    try {
      state.setScissorTest(false)
      if (single !== 2) {
        const src = renderer.properties.get(hdrComposed) as { __webglFramebuffer: WebGLFramebuffer }
        state.bindFramebuffer(gl.READ_FRAMEBUFFER, src.__webglFramebuffer)
        try {
          for (let i = single ?? 0; i <= (single ?? 1); i++) {
            // Layout origins are top-down. GL blits preserve the local row order.
            const x = single === undefined ? layout.tiles[i][0] : 0
            const y = single === undefined ? layout.canvasHeight - h - layout.tiles[i][1] : 0
            gl.readBuffer(gl.COLOR_ATTACHMENT0 + i)
            gl.blitFramebuffer(0, 0, w, h, x, y, x + w, y + h, gl.COLOR_BUFFER_BIT, gl.NEAREST)
          }
        } finally {
          gl.readBuffer(gl.COLOR_ATTACHMENT0)
          state.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
        }
      }
      if (single === undefined || single === 2) {
        const x = single === undefined ? layout.tiles[2][0] : 0
        const y = single === undefined ? layout.canvasHeight - h - layout.tiles[2][1] : 0
        handoff.uniforms.tileOrigin.value.set(x, y)
        state.scissor(clip.set(x, y, w, h))
        state.setScissorTest(true)
        renderer.autoClear = false
        quad.render(renderer)
      }
    } finally {
      renderer.autoClear = autoClear
      // Re-apply Three's default viewport and scissor after the physical-pixel clip.
      renderer.setRenderTarget(null)
    }
  }

  function packTile(tileIndex: number) {
    if (!disposed && lastLayout) presentTiles(lastLayout, tileIndex)
  }

  return {
    shaders: shaders.stats,
    probe,
    lightHistory: bounce.stats,
    get indirectTarget() {
      return grade.uniforms.useBounce.value ? bounce.target : null
    },
    get reflectionTarget() {
      return grade.uniforms.reflectFloor.value ? reflection.target : null
    },
    get fsrInput() {
      return (
        signs && {
          ...signs.stats,
          reactiveTracked: reactive?.stats.tracked ?? 0,
          reactiveDraws: reactive?.stats.draws ?? 0,
          handoffKind: lastLayout?.kind,
          hdrComposedBytes: hdrComposed ? hdrComposed.width * hdrComposed.height * 8 : 0,
          reactiveBytes: reactive ? reactive.target.width * reactive.target.height * 2 : 0,
        }
      )
    },
    enqueue() {
      signal.throwIfAborted()
      if (disposed) return
      signs?.collect()
      reactive?.collect()
      shaders.collect(scene, camera, hdr)
    },
    configureFsr(renderWidth: number, outputWidth: number) {
      signs?.configure(renderWidth, outputWidth)
    },
    packTile,
    ready: shaders.drain,
    render(
      fast: boolean,
      floor: number | null,
      ssgi = false,
      revision = 0,
      renderWidth?: number,
      renderHeight?: number,
      handoffLayout?: FsrHandoffLayout,
    ) {
      if (disposed) return
      const w = renderWidth ?? renderer.domElement.width
      const h = renderHeight ?? renderer.domElement.height
      // Per AMD FSR 3.1 spec, disable MSAA in FSR mode so temporal reconstruction
      // operates on crisp jittered samples and frees memory/bandwidth for compute.
      const samples = isFsr || fast ? 0 : 4
      if (hdr.width !== w || hdr.height !== h || hdr.samples !== samples) {
        if (hdr.samples !== samples) {
          hdr.dispose()
          hdr.samples = samples
        }
        hdr.setSize(w, h)
        if (hdrComposed) hdrComposed.setSize(w, h)
        if (!isFsr) {
          display.setSize(w, h)
          if (!external) history.setSize(w, h)
        }
        valid = false
        pixel.set(1 / w, 1 / h)
        renderSizeVec.set(w, h)
        bright.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2))
      }
      renderer.setRenderTarget(hdr)
      withStationPCF(() => withStationSpecularAA(() => renderer.render(scene, camera)))
      if (reactive) reactive.render(renderer, w, h)
      const useBounce = ssgi && !fast
      const reflectFloor = reflection.prepare(fast ? null : floor)
      quad.material = half.prepare(fast, useBounce || reflectFloor)
      renderer.setRenderTarget(half.target)
      quad.render(renderer)
      const light = bounce.frame(half, useBounce, floor, revision)
      renderer.setRenderTarget(light.raw)
      quad.material = light.material
      quad.render(renderer)
      renderer.setRenderTarget(light.target)
      quad.material = light.filter
      quad.render(renderer)
      if (grade.uniforms.useBounce.value !== useBounce || grade.uniforms.reflectFloor.value !== reflectFloor)
        valid = false
      grade.uniforms.ao.value = light.ao
      grade.uniforms.useBounce.value = useBounce
      grade.uniforms.bounce.value = useBounce ? bounce.target.texture : null
      grade.uniforms.reflectFloor.value = reflectFloor
      if (reflectFloor) {
        reflection.bind(renderer, half)
        quad.material = reflection.material
        quad.render(renderer)
      }
      renderer.setRenderTarget(bright)
      quad.material = highlight
      quad.render(renderer)
      if (isFsr && hdrComposed && handoff) {
        renderer.setRenderTarget(hdrComposed)
        quad.material = grade
        quad.render(renderer)
        const layout = handoffLayout ?? fsrHandoffLayout(w, h)
        lastLayout = layout
        if (layout.kind !== 'split') presentTiles(layout)
        lastFloor = floor
        return
      }
      if (external) {
        // WebGPU Native pass-through: keep MSAA in full effects, FXAA in fast effects.
        const filter = fast
        antialias.uniforms.subpixel.value = 1
        renderer.setRenderTarget(filter ? display : null)
        quad.material = grade
        quad.render(renderer)
        if (filter) presentFXAA()
        lastFloor = floor
        return
      }
      // WebGL 2 native path.
      antialias.uniforms.subpixel.value = fast ? 1 : 0.65
      reprojection.copy(previousVP).multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse)
      grade.uniforms.reuse.value =
        valid &&
        lastFloor === floor &&
        lastLayer === camera.layers.mask &&
        lastRevision === revision &&
        previousEye.distanceToSquared(camera.position) < 1 &&
        Math.abs(previousRotation.dot(camera.quaternion)) > 0.996
      grade.uniforms.previous.value = history.textures[1]
      renderer.setRenderTarget(display)
      quad.material = grade
      quad.render(renderer)
      presentFXAA()
      previousVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      previousEye.copy(camera.position)
      previousRotation.copy(camera.quaternion)
      lastFloor = floor
      lastLayer = camera.layers.mask
      lastRevision = revision
      valid = true
      const swap = history
      history = display
      display = swap
    },
    dispose,
  }
}
