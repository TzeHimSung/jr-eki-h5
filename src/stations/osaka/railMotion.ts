import * as T from 'three'
import { carLength } from './rail.ts'

// Keep one draw per material across a whole train. Each instance belongs to
// one rigid car; only its local frame changes when the train rounds a curve.
export function bindCars(group: T.Group, cars: number) {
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
