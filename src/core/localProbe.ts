import * as T from 'three'
import type { Pos } from './world.ts'
import { withStationPCF } from './shadows.ts'

// Keep a completed cube and a staging cube. On the same floor the display
// can keep sampling the old capture while the six new faces are scheduled.
export function localProbe(renderer: T.WebGLRenderer, scene: T.Scene) {
  const makeCube = () => new T.WebGLCubeRenderTarget(96, {
    type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter,
  })
  function createCapture() {
    const cube = makeCube()
    const camera = new T.CubeCamera(0.15, 90, cube)
    camera.coordinateSystem = T.WebGLCoordinateSystem
    camera.updateCoordinateSystem()
    const renderFace = () => renderer.render(scene, camera.children[face] as T.Camera)
    return { camera, cube, completed: makeCube(), renderFace }
  }
  let capture: ReturnType<typeof createCapture> | undefined
  let disposed = false
  const stats = { faces: 0, captures: 0, active: false }
  const visible: boolean[] = []
  let face = 0, wait = 0
  let level: number | null = null
  // Keep a cube sampler before the first complete capture, without any faces or render target.
  const emptyMap = new T.CubeTexture()
  const uniforms = {
    probeMap: { value: emptyMap },
    probeCenter: { value: new T.Vector3() },
    probeStrength: { value: 0 },
  }

  function update(floor: number | null, p: Pos, actors: T.Object3D[], busy = false) {
    if (disposed) return
    // The published cube and the capture in progress have different
    // origins. Recheck the old cube even when the new camera hasn't moved.
    const old = uniforms.probeCenter.value
    if (floor === null || floor !== level || (p.x - old.x) ** 2 + (p.z - old.z) ** 2 >= 20 ** 2) {
      stats.active = false
      uniforms.probeStrength.value = 0
    }
    if (floor === null) {
      level = null
      face = wait = 0
      return
    }
    capture ??= createCapture()
    const { camera, cube, renderFace } = capture
    const center = camera.position
    const distance = (p.x - center.x) ** 2 + (p.z - center.z) ** 2
    if (floor !== level || distance > 12 ** 2) {
      level = floor
      face = wait = 0
      center.set(p.x, floor + 1.8, p.z)
      camera.updateMatrixWorld()
    }
    // Space out steady-state work and give uploads an extra free frame.
    // A busy device must still finish a capture in bounded time.
    if (face < 6 && wait++ >= (stats.active ? (busy ? 4 : 2) : 1)) {
      wait = 0
      const auto = renderer.shadowMap.autoUpdate
      const dirty = renderer.shadowMap.needsUpdate
      const target = renderer.getRenderTarget()
      try {
        for (let i = 0; i < actors.length; i++) {
          visible[i] = actors[i].visible
          actors[i].visible = false
        }
        renderer.shadowMap.autoUpdate = false
        renderer.shadowMap.needsUpdate = false
        cube.texture.mipmapsAutoUpdate = face === 5
        renderer.setRenderTarget(cube, face)
        withStationPCF(renderFace)
        stats.faces++
        if (++face === 6) {
          capture.cube = capture.completed
          capture.completed = cube
          uniforms.probeMap.value = cube.texture
          uniforms.probeCenter.value.copy(center)
          stats.active = true
          stats.captures++
        }
      } finally {
        for (let i = 0; i < actors.length; i++) actors[i].visible = visible[i]
        renderer.setRenderTarget(target)
        renderer.shadowMap.autoUpdate = auto
        renderer.shadowMap.needsUpdate = dirty
      }
    }
    if (stats.active) uniforms.probeStrength.value = Math.min(0.45, uniforms.probeStrength.value + 0.05)
  }
  return {
    update, stats, uniforms,
    dispose() {
      if (disposed) return
      disposed = true
      stats.active = false
      uniforms.probeStrength.value = 0
      uniforms.probeMap.value = emptyMap
      emptyMap.dispose()
      capture?.cube.dispose()
      capture?.completed.dispose()
      capture = undefined
      visible.length = 0
    },
  }
}

// Project the reflected ray onto a local room box. Fade the approximation
// near its boundary. SSR retains priority wherever its confidence is high.
export const sampleProbe = `
  uniform samplerCube probeMap;
  uniform vec3 probeCenter;
  uniform float probeStrength;
  uniform mat4 eyeToWorld;
  vec4 localLight(vec2 uv,float z,float blur) {
    vec4 p=inverseLens*vec4(uv*2.-1.,clipDepth(z),1.);
    vec3 dir=mat3(eyeToWorld)*p.xyz;
    vec3 origin=eyeToWorld[3].xyz+dir/max(.0001,p.w)-probeCenter;
    float edge=max(abs(origin.x),abs(origin.z));
    if(edge>=20. || dir.y>=0.) return vec4(0.);
    vec3 ray=normalize(dir)*vec3(1.,-1.,1.);
    vec3 wall=mix(vec3(-20.,-2.,-20.),vec3(20.,5.,20.),step(vec3(0.),ray));
    vec3 t=abs(wall-origin)/max(abs(ray),vec3(.0001));
    vec3 hit=origin+ray*min(t.x,min(t.y,t.z));
    vec3 radiance=textureLod(probeMap,hit,blur+1.).rgb;
    return vec4(min(radiance,vec3(3.)),1.)*probeStrength*(1.-smoothstep(12.,20.,edge));
  }`
