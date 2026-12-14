import * as T from 'three'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Keep the full-resolution HDR image intact. GTAO reconstructs normals from
// its depth so the station and its planar reflection need no second G-buffer draw.
export function film(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera) {
  if (!renderer.extensions.has('EXT_color_buffer_float')) throw Error('4K HDR requires float color buffers')
  const hdr = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1, 1),
    samples: 4,
  })
  const bright = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const occlusion = new GTAOPass(scene, camera, 1, 1, { depthTexture: hdr.depthTexture! })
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
    uniforms: { source: { value: hdr.texture } },
    fragmentShader: `varying vec2 v;uniform sampler2D source;
    void main(){vec3 c=texture2D(source,v).rgb;
      gl_FragColor=vec4(max(c-vec3(1.06),vec3(0.)),1.);}`,
  })
  const grade = new T.ShaderMaterial({
    ...common,
    uniforms: {
      source: { value: hdr.texture },
      glare: { value: bright.texture },
      ao: { value: occlusion.pdRenderTarget.texture },
    },
    fragmentShader: `varying vec2 v;uniform sampler2D source,glare,ao;
    void main(){
      vec3 c=texture2D(source,v).rgb;
      c*=mix(.45,1.,texture2D(ao,v).r);
      c+=.13*textureLod(glare,v,1.).rgb+.12*textureLod(glare,v,3.).rgb+.1*textureLod(glare,v,5.).rgb;
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  const quad = new FullScreenQuad(highlight)
  return {
    render() {
      const { width: w, height: h } = renderer.domElement
      if (hdr.width !== w || hdr.height !== h) {
        hdr.setSize(w, h)
        bright.setSize(w >> 2, h >> 2)
        occlusion.setSize(w >> 1, h >> 1)
      }
      renderer.setRenderTarget(hdr)
      renderer.render(scene, camera)
      occlusion.render(renderer, hdr, hdr, 0, false)
      renderer.setRenderTarget(bright)
      quad.material = highlight
      quad.render(renderer)
      renderer.setRenderTarget(null)
      quad.material = grade
      quad.render(renderer)
    },
    dispose() {
      occlusion.gtaoMaterial.dispose()
      occlusion.blendMaterial.dispose()
      occlusion.dispose()
      highlight.dispose()
      grade.dispose()
      hdr.dispose()
      bright.dispose()
      quad.dispose()
    },
  }
}
