import * as T from 'three'
import { rigidPalette } from '../../core/rigidPalette.ts'

// One texel holds the yaw and X/Z offset for a whole rigid car. A single
// palette per visit lets trains share materials and depth draws. Bake the slot
// into the otherwise zero bottom row of the affine rest matrix once.
const vertex = `
uniform highp sampler2D railPose;
void main() {
  vec4 pose = texelFetch(railPose, ivec2(int(instanceMatrix[0].w), 0), 0);
  mat2 turn = mat2(pose.x, pose.y, -pose.y, pose.x);
  mat4 articulated = instanceMatrix;
  articulated[0].w = 0.;
  articulated[0].xz = turn * articulated[0].xz;
  articulated[1].xz = turn * articulated[1].xz;
  articulated[2].xz = turn * articulated[2].xz;
  articulated[3].xz = turn * articulated[3].xz + pose.zw;
  #define instanceMatrix articulated
`

export function createGpuCarBatches(slots: number, carLength = 20) {
  const pose = new Float32Array(slots * 4)
  const palette = new T.DataTexture(pose, slots, 1, T.RGBAFormat, T.FloatType)
  const variants = new Map<T.Material, T.Material>()
  let next = 0
  function patch<M extends T.Material>(material: M, base: T.Material) {
    const prepare = base.onBeforeCompile
    // Compose explicit surface hooks without Three's default function source key.
    const surface = base.customProgramCacheKey !== T.Material.prototype.customProgramCacheKey
      ? base.customProgramCacheKey()
      : prepare === T.Material.prototype.onBeforeCompile ? 'standard' : 'custom-' + base.id
    const key = 'rail-pose/' + surface
    material.customProgramCacheKey = () => key
    material.onBeforeCompile = function (shader, renderer) {
      prepare.call(this, shader, renderer)
      shader.uniforms.railPose = { value: palette }
      shader.vertexShader = shader.vertexShader.replace('void main() {', vertex)
    }
    return material
  }
  const depth = new T.MeshDepthMaterial()
  patch(depth, depth)
  depth.addEventListener('dispose', () => palette.dispose())

  return function bind(group: T.Group, cars: number) {
    const half = (cars * carLength) / 2
    // One moving bound per rigid batch group. A train-length sphere also
    // reaches floors well above the train, especially in the mirror.
    const rest = new T.Box3(),
      posed = new T.Box3(),
      world = new T.Box3()
    const box = new T.Box3(),
      local = new T.Matrix4(),
      previous = new T.Matrix4()
    let dirty = true
    const shadowPose = { version: 0 }
    function intersects(this: T.InstancedMesh, frustum: T.Frustum) {
      if (dirty || !previous.equals(this.matrixWorld)) {
        previous.copy(this.matrixWorld)
        world.copy(posed).applyMatrix4(previous)
        dirty = false
      }
      return frustum.intersectsBox(world)
    }
    const start = next
    next += cars
    if (next > slots) throw Error('Rail pose palette exhausted')
    for (const mesh of group.children) {
      if (!(mesh instanceof T.InstancedMesh)) continue
      const base = mesh.material as T.MeshStandardMaterial | T.MeshBasicMaterial
      let variant = variants.get(base)
      if (!variant) {
        const copy = base.clone()
        copy.color = base.color // the cab switches its head and tail lights
        variant = patch(copy, base)
        variants.set(base, variant)
      }
      mesh.material = variant
      mesh.customDepthMaterial = depth
      mesh.userData.vertexMotion = true
      rigidPalette.set(mesh, pose)
      mesh.userData.shadowPose = shadowPose
      mesh.boundingSphere = new T.Sphere(new T.Vector3(), half + 4)
      mesh.intersectsFrustum = intersects
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      const m = mesh.instanceMatrix.array
      for (let i = 0; i < mesh.count * 16; i += 16) {
        const car = T.MathUtils.clamp(Math.floor((m[i + 12] + half) / carLength), 0, cars - 1)
        m[i + 12] -= (car + 0.5) * carLength - half
        local.fromArray(m, i)
        rest.union(box.copy(mesh.geometry.boundingBox!).applyMatrix4(local))
        m[i + 3] = start + car
      }
    }
    return (frames: T.Matrix4[], slide = 0) => {
      posed.makeEmpty()
      for (let i = 0; i < cars; i++) {
        const m = frames[i].elements
        const k = (start + i) * 4
        pose[k] = m[0]
        pose[k + 1] = m[2]
        pose[k + 2] = m[12] + slide * m[0]
        pose[k + 3] = m[14] + slide * m[2]
        box.copy(rest)
        box.min.x += slide
        box.max.x += slide
        posed.union(box.applyMatrix4(frames[i]))
      }
      posed.expandByScalar(0.001)
      shadowPose.version++
      dirty = true
      // All groups finish posing before Three binds the palette for any pass.
      palette.needsUpdate = true
    }
  }
}

// CPU path for geometry audits and raycasts without a WebGL renderer.
export function bindCarsWithLength(group: T.Group, cars: number, carLength = 20) {
  const half = (cars * carLength) / 2
  const batches = group.children
    .filter((m) => m instanceof T.InstancedMesh)
    .map((mesh) => {
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.boundingSphere = new T.Sphere(new T.Vector3(), half + 4)
      const parts = Array.from({ length: mesh.count }, (_, i) => {
        const local = new T.Matrix4()
        mesh.getMatrixAt(i, local)
        const car = T.MathUtils.clamp(Math.floor((local.elements[12] + half) / carLength), 0, cars - 1)
        local.elements[12] -= (car + 0.5) * carLength - half
        return { car, local }
      })
      return { mesh, parts }
    })
  const pose = new T.Matrix4()
  return (frames: T.Matrix4[], slide = 0) => {
    for (const { mesh, parts } of batches) {
      for (let i = 0; i < parts.length; i++) {
        const { car, local } = parts[i]
        const frame = frames[car]
        pose.multiplyMatrices(frame, local)
        pose.elements[12] += slide * frame.elements[0]
        pose.elements[14] += slide * frame.elements[2]
        mesh.setMatrixAt(i, pose)
      }
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}

export function bindGates(group: T.Group, reach = 1) {
  const batches = group.children
    .filter((m) => m instanceof T.InstancedMesh)
    .map((mesh) => {
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.userData.slideReach = reach
      if (mesh.boundingSphere) mesh.boundingSphere.radius += reach
      const m = mesh.instanceMatrix.array
      const axes = Array.from({ length: mesh.count }, (_, i) => {
        const k = i * 16
        const len = Math.hypot(m[k], m[k + 2])
        return { x: m[k + 12], z: m[k + 14], dx: m[k] / len, dz: m[k + 2] / len }
      })
      return { mesh, axes }
    })
  let last = 0
  return (slide: number) => {
    if (last === slide) return
    last = slide
    for (const { mesh, axes } of batches) {
      const m = mesh.instanceMatrix.array
      for (let i = 0; i < axes.length; i++) {
        const a = axes[i]
        m[16 * i + 12] = a.x + slide * a.dx
        m[16 * i + 14] = a.z + slide * a.dz
      }
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}
