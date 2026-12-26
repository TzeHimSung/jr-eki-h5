import * as T from 'three'

const detached = new WeakMap<T.InstancedMesh, () => void>()
const update = T.Object3D.prototype.updateMatrixWorld

// Only the device's scene traversal uses these paths. The camera index and
// collision queries can still request a specific chain via updateWorldMatrix.
function visibleGroup(this: T.Group, force?: boolean) {
  if (this.visible) update.call(this, force)
}

function identityBatch(this: T.InstancedMesh, force?: boolean) {
  if (!this.visible) return
  const { position: p, quaternion: q, scale: s } = this
  if (
    this.parent &&
    !this.children.length &&
    this.matrixAutoUpdate &&
    this.matrixWorldAutoUpdate &&
    p.x === 0 &&
    p.y === 0 &&
    p.z === 0 &&
    q.x === 0 &&
    q.y === 0 &&
    q.z === 0 &&
    q.w === 1 &&
    s.x === 1 &&
    s.y === 1 &&
    s.z === 1
  ) {
    // Instance transforms are already packed into instanceMatrix. A moving
    // parent still contributes its current world transform on every draw.
    this.matrixWorld.copy(this.parent.matrixWorld)
    this.matrixWorldNeedsUpdate = false
    return
  }
  detached.get(this)?.()
  detached.delete(this)
  this.updateMatrixWorld = update
  update.call(this, force)
}

// Install only after the initial full scene update and camera index build.
export function prepareStationMatrices(scene: T.Scene) {
  const identity = new T.Matrix4()
  scene.traverse((object) => {
    if (object.updateMatrixWorld !== update) return
    if (object instanceof T.Group) object.updateMatrixWorld = visibleGroup
    if (
      object instanceof T.InstancedMesh &&
      !object.children.length &&
      object.matrixAutoUpdate &&
      object.matrixWorldAutoUpdate &&
      object.matrix.equals(identity)
    )
      object.updateMatrixWorld = identityBatch
  })
}

// Range checks touch thousands of signs even behind the viewer. Pack their
// world centres together and reproject only batches whose parent moved.
// The distance flag belongs to these batches, independent of their floor.
export function detailVisibility(meshes: T.InstancedMesh[]) {
  const bounds = new Float64Array(meshes.length * 4)
  const shown = new Uint8Array(meshes.length).fill(2)
  const groups = new Map<T.Object3D, { parent: T.Object3D; world: T.Matrix4; indices: number[] }>()
  const moving = new Set<number>()
  const point = new T.Vector3()
  function write(i: number, matrix: T.Matrix4) {
    const mesh = meshes[i]
    const sphere = mesh.boundingSphere!
    point.copy(sphere.center).applyMatrix4(matrix).toArray(bounds, i * 4)
    bounds[i * 4 + 3] = (mesh.userData.drawDistance + sphere.radius) ** 2
  }
  meshes.forEach((mesh, i) => {
    if (!mesh.parent || mesh.updateMatrixWorld !== identityBatch) {
      moving.add(i)
      return
    }
    const parent = mesh.parent
    let group = groups.get(parent)
    if (!group) {
      group = { parent, world: parent.matrixWorld.clone(), indices: [] }
      groups.set(parent, group)
    }
    group.indices.push(i)
    write(i, parent.matrixWorld)
    detached.set(mesh, () => moving.add(i))
  })
  return (p: T.Vector3Like) => {
    for (const group of groups.values()) {
      const { parent } = group
      if (group.world.equals(parent.matrixWorld)) continue
      group.world.copy(parent.matrixWorld)
      for (const i of group.indices) write(i, group.world)
    }
    for (const i of moving) write(i, meshes[i].matrixWorld)
    for (let i = 0, k = 0; i < meshes.length; i++, k += 4) {
      const x = bounds[k] - p.x, y = bounds[k + 1] - p.y, z = bounds[k + 2] - p.z
      const near = x * x + y * y + z * z < bounds[k + 3] ? 1 : 0
      if (near === shown[i]) continue
      meshes[i].visible = !!near
      shown[i] = near
    }
  }
}
