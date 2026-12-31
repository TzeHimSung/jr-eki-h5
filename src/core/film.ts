import * as T from 'three'
import { shaderQueue } from './shaderQueue.ts'
import { withStationPCF } from './shadows.ts'
import { withStationSpecularAA } from './specularAA.ts'
import { indirectLight, gatherBounce } from './indirect.ts'
import { localProbe, sampleProbe } from './localProbe.ts'
import { floorReflection } from './floorReflection.ts'
import { prepareFsrSigns } from './fsrInput.ts'
import { reactivePass } from './reactivePass.ts'
import { fsrHandoffLayout, type FsrHandoffLayout, type Presentation } from './renderPlan.ts'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js'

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
      float z = texelFetch(depthMap, coord, 0).r;
      uint bits = floatBitsToUint(z);
      float b0 = float((bits >> 24u) & 255u) / 255.0;
      float b1 = float((bits >> 16u) & 255u) / 255.0;
      float b2 = float((bits >> 8u) & 255u) / 255.0;
      gl_FragColor = vec4(b0, b1, b2, 1.0);
      return;
    }
    vec4 composed = texelFetch(hdrComposed, coord, 0);
    vec3 rgb = clamp(max(composed.rgb, vec3(0.0)), vec3(0.0), vec3(65408.0));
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
    uint bm = uint(clamp(floor(rgb.b / denom + 0.5), 0.0, 511.0));
    if (tile == 0) {
      gl_FragColor = vec4(float(rm >> 1u), float(gm >> 1u), float(bm >> 1u), 255.0) / 255.0;
      return;
    }
    uint packedExp = (uint(expShared) << 3u) | ((rm & 1u) << 2u) | ((gm & 1u) << 1u) | (bm & 1u);
    vec2 masks = texelFetch(reactiveMap, coord, 0).rg;
    float reactive = max(masks.r, clamp(composed.a, 0.0, 1.0));
    float transparency = clamp(masks.g, 0.0, 1.0);
    gl_FragColor = vec4(float(packedExp) / 255.0, reactive, transparency, 1.0);
  }
`

// GTAO and floor reflections both read the resolved HDR scene and its depth.
export function film(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  signal: AbortSignal,
  mode: Presentation = 'gl',
) {
  if (!renderer.extensions.has('EXT_color_buffer_float')) throw Error('HDR requires float color buffers')
  const isFsr = mode === 'fsr'
  const external = mode !== 'gl'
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
  // Linear HDR composed target + SSR reactive alpha, used only in FSR 3.1 mode.
  const hdrComposed = isFsr
    ? new T.WebGLRenderTarget(1, 1, {
        type: T.HalfFloatType,
        depthBuffer: false,
        minFilter: T.NearestFilter,
        magFilter: T.NearestFilter,
      })
    : null
  const reactive = isFsr ? reactivePass(scene, camera, hdr.depthTexture!) : null
  const bounce = indirectLight(camera, hdr, isFsr)
  const probe = localProbe(renderer, scene)
  const reflection = floorReflection(camera, hdr)
  const signs = isFsr ? prepareFsrSigns(scene) : null
  let lastFloor: number | null = null
  // Filter after tone mapping in GL / WebGPU Native modes.
  let display = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  let history = display.clone()
  const previousVP = new T.Matrix4()
  const reprojection = new T.Matrix4()
  const previousEye = new T.Vector3()
  const previousRotation = new T.Quaternion()
  let valid = false
  const pixel = new T.Vector2()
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
  const occlusion = new GTAOPass(scene, camera, 1, 1, { depthTexture: hdr.depthTexture! })
  occlusion.gtaoRenderTarget.texture.format = T.RedFormat
  occlusion.pdRenderTarget.texture.format = T.RedFormat
  occlusion.pdMaterial.defines.SAMPLE_LUMINANCE = 'a.r'
  occlusion.output = GTAOPass.OUTPUT.Off
  occlusion.updateGtaoMaterial({ radius: 0.64, thickness: 0.65, distanceFallOff: 0.82, samples: 8 })
  occlusion.updatePdMaterial({ samples: 6, rings: 2, radius: 4 })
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
    defines: isFsr ? { HDR_HANDOFF: 1 } : mode === 'native' ? { OPAQUE_NATIVE: 1 } : {},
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
      ao: { value: occlusion.pdRenderTarget.texture },
      depthMap: { value: hdr.depthTexture },
      previous: { value: history.texture },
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
      vec4 base=texture2D(source,v);
      float z=texture2D(depthMap,v).r;
      vec3 c=base.rgb;
      if(useBounce) c+=indirect(v,z)*min(base.rgb,vec3(1.));
      float polish=reflectFloor?max(0.,-base.a):0.;
      if(polish>0.){
        float blur=mix(2.5,.65,smoothstep(.015,.34,polish));
        vec4 hit=textureLod(reflected,v,blur);
        if(probeStrength>0.) hit+=(1.-hit.a)*localLight(v,z,blur);
        c+=polish*(hit.rgb-hit.a*c);
      }
      float aoVal=mix(.45,1.,texture2D(ao,v).r);
      vec3 bloom=.13*textureLod(glare,v,1.).rgb+.12*textureLod(glare,v,3.).rgb+.1*textureLod(glare,v,5.).rgb;
      c=c*aoVal+bloom;
      #ifdef HDR_HANDOFF
        // Keep linear HDR before ACES tone mapping for FSR 3.1 temporal accumulation.
        // Store SSR floor reactivity in alpha so polished floor reflections never ghost.
        float ssrReactive = smoothstep(.04, .34, polish) * .65;
        gl_FragColor=vec4(max(c, vec3(0.)), ssrReactive);
      #elif defined(OPAQUE_NATIVE)
        vec3 current=mapSrgb(c);
        gl_FragColor=vec4(current,1.);
      #else
        vec3 current=mapSrgb(c);
        if(reuse && nearWeight(z)>0.){
          vec4 old=reproject*vec4(v*2.-1.,clipDepth(z),1.);
          vec3 ndc=old.xyz/max(old.w,.0001);
          vec3 p=vec3(ndc.xy*.5+.5,bufferDepth(ndc.z));
          float motion=length((p.xy-v)/pixel);
          if(old.w>0. && all(greaterThan(p,vec3(0.))) && all(lessThan(p,vec3(1.))) && motion<36.){
            vec4 sampleOld=textureLod(previous,p.xy,0.);
            float matches=1.-smoothstep(.003,.012,abs(depthKey(p.z)-sampleOld.a));
            // 5-tap cross neighborhood envelope in sRGB prevents sub-pixel mullion/glow
            // shimmer during slow pans while rejecting ghosting on moving edges.
            vec3 nN=mapSrgb(texture2D(source,v+vec2(0.,pixel.y)).rgb*aoVal+bloom);
            vec3 nS=mapSrgb(texture2D(source,v-vec2(0.,pixel.y)).rgb*aoVal+bloom);
            vec3 nW=mapSrgb(texture2D(source,v-vec2(pixel.x,0.)).rgb*aoVal+bloom);
            vec3 nE=mapSrgb(texture2D(source,v+vec2(pixel.x,0.)).rgb*aoVal+bloom);
            vec3 lo=min(current,min(min(nN,nS),min(nW,nE)))-vec3(.018);
            vec3 hi=max(current,max(max(nN,nS),max(nW,nE)))+vec3(.018);
            vec3 clampedOld=clamp(sampleOld.rgb,lo,hi);
            float weight=.72*matches*smoothstep(.002,.08,motion)*(1.-smoothstep(8.,36.,motion));
            if(polish>0.) weight=.65*matches*(1.-smoothstep(3.,24.,motion));
            current=mix(current,clampedOld,weight);
          }
        }
        gl_FragColor=vec4(current,depthKey(z));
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
        },
        fragmentShader: fsrHandoffFragmentShader,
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
    occlusion.gtaoMaterial,
    occlusion.pdMaterial,
    reflection.material,
    bounce.material,
    highlight,
    grade,
  ]
  if (handoff) postMaterials.push(handoff)
  shaders.submit(new T.Mesh(screen, postMaterials), screenCamera, bright)
  if (!isFsr) shaders.submit(new T.Mesh(screen, antialias), screenCamera, null)
  if (reactive) {
    shaders.submit(new T.Mesh(screen, reactive.material), screenCamera, reactive.target)
    const inst = new T.InstancedMesh(screen, reactive.material, 1)
    shaders.submit(inst, screenCamera, reactive.target)
  }
  screen.dispose()
  let lastLayout: FsrHandoffLayout | undefined

  function packTile(tileIndex: number) {
    if (!handoff) return
    handoff.uniforms.layoutKind.value = 2
    handoff.uniforms.singleTile.value = tileIndex
    renderer.setRenderTarget(null)
    quad.material = handoff
    quad.render(renderer)
  }

  return {
    shaders: shaders.stats,
    probe,
    lightHistory: bounce.stats,
    get indirectTarget() {
      return grade.uniforms.useBounce.value ? bounce.target : null
    },
    get reflectionTarget() {
      return lastFloor === null ? null : reflection.target
    },
    get fsrInput() {
      return (
        signs && {
          ...signs.stats,
          reactiveTracked: reactive?.stats.tracked ?? 0,
          reactiveDraws: reactive?.stats.draws ?? 0,
          handoffKind: lastLayout?.kind,
          hdrComposedBytes: hdrComposed ? hdrComposed.width * hdrComposed.height * 8 : 0,
          reactiveBytes: reactive ? reactive.target.width * reactive.target.height * 4 : 0,
        }
      )
    },
    enqueue() {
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
        const shift = fast ? 2 : 1
        occlusion.setSize(Math.max(1, w >> shift), Math.max(1, h >> shift))
      }
      renderer.setRenderTarget(hdr)
      withStationPCF(() => withStationSpecularAA(() => renderer.render(scene, camera)))
      if (reactive) reactive.render(renderer, w, h)
      grade.uniforms.useBounce.value = ssgi && !fast
      if (grade.uniforms.useBounce.value) {
        bounce.prepare(floor, revision)
        grade.uniforms.bounce.value = bounce.target.texture
        renderer.setRenderTarget(bounce.target)
        quad.material = bounce.material
        quad.render(renderer)
      } else bounce.reset()
      grade.uniforms.reflectFloor.value = floor !== null
      if (floor !== null) {
        reflection.prepare()
        renderer.setRenderTarget(reflection.target)
        quad.material = reflection.material
        quad.render(renderer)
      }
      occlusion.render(renderer, hdr, hdr, 0, false)
      renderer.setRenderTarget(bright)
      quad.material = highlight
      quad.render(renderer)
      if (isFsr && hdrComposed && handoff) {
        renderer.setRenderTarget(hdrComposed)
        quad.material = grade
        quad.render(renderer)
        const layout = handoffLayout ?? fsrHandoffLayout(w, h)
        lastLayout = layout
        if (layout.kind !== 'split') {
          handoff.uniforms.layoutKind.value = layout.kind === 'vertical' ? 0 : 1
          handoff.uniforms.singleTile.value = 0
          renderer.setRenderTarget(null)
          quad.material = handoff
          quad.render(renderer)
        }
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
        previousEye.distanceToSquared(camera.position) < 1 &&
        Math.abs(previousRotation.dot(camera.quaternion)) > 0.996
      grade.uniforms.previous.value = history.texture
      renderer.setRenderTarget(display)
      quad.material = grade
      quad.render(renderer)
      presentFXAA()
      previousVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      previousEye.copy(camera.position)
      previousRotation.copy(camera.quaternion)
      lastFloor = floor
      valid = true
      const swap = history
      history = display
      display = swap
    },
    dispose() {
      signs?.dispose()
      reactive?.dispose()
      handoff?.dispose()
      hdrComposed?.dispose()
      occlusion.gtaoMaterial.dispose()
      occlusion.blendMaterial.dispose()
      occlusion.dispose()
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
    },
  }
}
