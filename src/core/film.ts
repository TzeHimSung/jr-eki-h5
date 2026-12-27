import * as T from 'three'
import { shaderQueue } from './shaderQueue.ts'
import { withStationPCF } from './shadows.ts'
import { indirectLight, gatherBounce } from './indirect.ts'
import { localProbe, sampleProbe } from './localProbe.ts'
import { floorReflection } from './floorReflection.ts'
import { prepareFsrSigns } from './fsrInput.ts'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js'

// GTAO and floor reflections both read the resolved HDR scene and its depth.
export function film(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  signal: AbortSignal,
  external = false,
  spatial = false,
) {
  if (!renderer.extensions.has('EXT_color_buffer_float')) throw Error('HDR requires float color buffers')
  const hdr = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1, 1, camera.reversedDepth ? T.FloatType : T.UnsignedIntType),
    samples: 4,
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
  const bounce = indirectLight(camera, hdr, spatial)
  const probe = localProbe(renderer, scene)
  const reflection = floorReflection(camera, hdr)
  const signs = external && spatial ? prepareFsrSigns(scene) : null
  let lastFloor: number | null = null
  // Filter after tone mapping so FXAA sees the displayed contrast, including
  // cutout edges, neon, and subpixel lines inside the geometry.
  let display = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  let history = display.clone()
  const previousVP = new T.Matrix4()
  const reprojection = new T.Matrix4()
  const previousEye = new T.Vector3()
  const previousRotation = new T.Quaternion()
  let valid = false
  const pixel = new T.Vector2()
  const antialias = new T.ShaderMaterial({
    ...FXAAShader,
    // The edge search has divergent loops and the input has only one level.
    // Use Three's FXAA functions with a single unconditional output on ANGLE.
    // History alpha stores depth and must never become the canvas opacity.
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
      tDiffuse: { value: display.texture }, resolution: { value: pixel },
      // Preserve one-pixel glyph strokes before EASU, but still follow long edges.
      subpixel: { value: spatial ? 0.35 : 1 },
    },
  })
  const occlusion = new GTAOPass(scene, camera, 1, 1, { depthTexture: hdr.depthTexture! })
  // AO is scalar. Keep the original half-float precision without storing
  // three redundant channels in each of the two half-resolution targets.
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
    vec3 brightTap(vec2 uv){return max(texture2D(source,uv).rgb-vec3(1.06),vec3(0.));}
    void main(){
      // Cover the entire 4x4 footprint of each quarter-resolution pixel.
      vec2 d=vec2(pixel.x,-pixel.y);
      vec3 c=brightTap(v+pixel)+brightTap(v-pixel)+brightTap(v+d)+brightTap(v-d);
      gl_FragColor=vec4(.25*c,1.);}`,
  })
  const grade = new T.ShaderMaterial({
    ...common,
    defines: spatial ? { OPAQUE_SPATIAL: 1 } : {},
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
    // Log depth in the spare alpha channel distinguishes disoccluded surfaces
    // in the distance, where raw 8-bit window depth would round to 1.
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
    void main(){
      vec4 base=texture2D(source,v);
      float z=texture2D(depthMap,v).r;
      vec3 c=base.rgb;
      if(useBounce) c+=indirect(v,z)*min(base.rgb,vec3(1.));
      float polish=reflectFloor?max(0.,-base.a):0.;
      if(polish>0.){
        // The stone's gloss includes its roughness map, local finish and Fresnel.
        float blur=mix(2.5,.65,smoothstep(.015,.34,polish));
        vec4 hit=textureLod(reflected,v,blur);
        if(probeStrength>0.) hit+=(1.-hit.a)*localLight(v,z,blur);
        c+=polish*(hit.rgb-hit.a*c);
      }
      c*=mix(.45,1.,texture2D(ao,v).r);
      c+=.13*textureLod(glare,v,1.).rgb+.12*textureLod(glare,v,3.).rgb+.1*textureLod(glare,v,5.).rgb;
      vec3 current=sRGBTransferOETF(vec4(ACESFilmicToneMapping(c),1.)).rgb;
      #ifdef OPAQUE_SPATIAL
      // Avoid a premultiply/unpremultiply round trip through an 8-bit
      // canvas. Only temporal reconstruction encodes depth in alpha.
      gl_FragColor=vec4(current,1.);
      #else
      vec3 limit=.013+min(vec3(.24),fwidth(current)*.62);
      if(reuse && nearWeight(z)>0.){
        vec4 old=reproject*vec4(v*2.-1.,clipDepth(z),1.);
        vec3 ndc=old.xyz/max(old.w,.0001);
        vec3 p=vec3(ndc.xy*.5+.5,bufferDepth(ndc.z));
        float motion=length((p.xy-v)/pixel);
        if(old.w>0. && all(greaterThan(p,vec3(0.))) && all(lessThan(p,vec3(1.))) && motion<40.){
          vec4 sampleOld=textureLod(previous,p.xy,0.);
          float matches=1.-smoothstep(.003,.010,abs(depthKey(p.z)-sampleOld.a));
          // No camera jitter. Reuse only moving edges, limiting contributions
          // from characters and trains that have moved independently.
          float weight=.66*matches*smoothstep(.01,.22,motion)*(1.-smoothstep(6.,40.,motion));
          // Filter the composited floor even at rest. Clamp to the current
          // colour neighbourhood and drop history early during quick turns.
          if(polish>0.) weight=.62*matches*(1.-smoothstep(3.,24.,motion));
          current+=weight*clamp(sampleOld.rgb-current,-limit,limit);
        }
      }
      gl_FragColor=vec4(current,depthKey(z));
      #endif
    }`,
  })
  const quad = new FullScreenQuad(highlight)
  function presentFXAA() {
    renderer.setRenderTarget(null)
    antialias.uniforms.tDiffuse.value = display.texture
    quad.material = antialias
    quad.render(renderer)
  }
  const shaders = shaderQueue(renderer, signal)
  // Match FullScreenQuad's position/UV layout and empty lighting. Only FXAA
  // writes to the sRGB canvas. All other passes use linear render targets.
  const screen = new T.PlaneGeometry().deleteAttribute('normal')
  const screenCamera = new T.OrthographicCamera()
  shaders.submit(
    new T.Mesh(screen, [occlusion.gtaoMaterial, occlusion.pdMaterial, reflection.material, bounce.material, highlight, grade]),
    screenCamera,
    bright,
  )
  shaders.submit(new T.Mesh(screen, antialias), screenCamera, null)
  screen.dispose()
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
      return signs && { ...signs.stats, fxaaBytes: display.width === 1 && display.height === 1 ? 0 : display.width * display.height * 4 }
    },
    enqueue() {
      signs?.collect()
      shaders.collect(scene, camera, hdr)
    },
    configureFsr(outputWidth: number) {
      signs?.configure(renderer.domElement.width, outputWidth)
    },
    ready: shaders.drain,
    render(fast: boolean, floor: number | null, ssgi = false, revision = 0) {
      const { width: w, height: h } = renderer.domElement
      const samples = fast ? 0 : 4
      if (hdr.width !== w || hdr.height !== h || hdr.samples !== samples) {
        // Changing samples also needs a fresh framebuffer at the same size.
        if (hdr.samples !== samples) {
          hdr.dispose()
          hdr.samples = samples
        }
        hdr.setSize(w, h)
        if (!external) {
          display.setSize(w, h)
          history.setSize(w, h)
        }
        valid = false
        pixel.set(1 / w, 1 / h)
        bright.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2))
        const shift = fast ? 2 : 1
        occlusion.setSize(Math.max(1, w >> shift), Math.max(1, h >> shift))
      }
      renderer.setRenderTarget(hdr)
      withStationPCF(() => renderer.render(scene, camera))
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
      // Filter the opaque, tone-mapped input before EASU only when MSAA
      // is off. Reuse one input-sized target; never resize or swap history.
      if (external) {
        const filter = fast && spatial
        if (spatial) display.setSize(filter ? w : 1, filter ? h : 1)
        renderer.setRenderTarget(filter ? display : null)
        quad.material = grade
        quad.render(renderer)
        if (filter) presentFXAA()
        lastFloor = floor
        return
      }
      // Compose in double precision before uploading, even across large station coordinates.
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
