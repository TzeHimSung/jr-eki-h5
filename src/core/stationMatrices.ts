import * as T from 'three'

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
