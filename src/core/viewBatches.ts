import * as T from 'three'

// Collect small opaque batches only after the renderer has checked the
// original parent visibility, layers and per-batch frustum. The aggregate
// is appended last in scene order. It closes collection before shadows
// or nested mirror views, which keep using the original meshes.
export function viewBatches(scene: T.Scene, materials: readonly T.Material[]) {
  const sets = new Map<string, T.InstancedMesh[]>()
  const stats = { groups: 0, sources: 0, saved: 0, instances: 0 }
  scene.traverse((o) => {
    if (!(o instanceof T.InstancedMesh) || o.count < 1 || o.count > 64 || !o.instanceColor ||
        o.instanceMatrix.usage !== T.StaticDrawUsage || o.instanceColor.usage !== T.StaticDrawUsage ||
        !o.frustumCulled || o.layers.mask !== 1 || o.renderOrder || o.userData.vertexMotion ||
        o.onBeforeRender !== T.Object3D.prototype.onBeforeRender || o.morphTexture ||
        !materials.includes(o.material)) return
    if (o.geometry.type !== 'BoxGeometry' && o.geometry.type !== 'CylinderGeometry') return
    for (let p = o.parent; p; p = p.parent) if (p.renderOrder) return
    const key = [o.geometry.id, o.material.id, Number(o.receiveShadow)].join('/')
    let list = sets.get(key)
    if (!list) sets.set(key, list = [])
    list.push(o)
  })
  const slots: { collecting: boolean; visible: T.InstancedMesh[] }[] = []
  const model = new T.Matrix4()
  for (const list of sets.values()) {
    if (list.length < 4) continue
    const capacity = list.reduce((n, mesh) => n + mesh.count, 0)
    const first = list[0]
    const group = new T.InstancedMesh(first.geometry, first.material, capacity)
    group.instanceMatrix.setUsage(T.DynamicDrawUsage)
    const colors = new T.InstancedBufferAttribute(new Float32Array(capacity * 3), 3)
    group.instanceColor = colors.setUsage(T.DynamicDrawUsage)
    group.receiveShadow = first.receiveShadow
    group.boundingSphere = new T.Sphere()
    group.name = 'View instances'
    scene.add(group)
    const slot = { collecting: false, visible: [] as T.InstancedMesh[] }
    slots.push(slot)
    stats.groups++
    stats.sources += list.length
    for (const mesh of list) {
      const intersects = mesh.intersectsFrustum
      const count = mesh.count
      mesh.intersectsFrustum = function (frustum) {
        if (!intersects.call(this, frustum)) return false
        if (!slot.collecting || this.count !== count || this.material !== group.material ||
            this.geometry !== group.geometry || this.receiveShadow !== group.receiveShadow ||
            !this.instanceColor || this.layers.mask !== group.layers.mask) return true
        slot.visible.push(this)
        return false
      }
    }
    group.intersectsFrustum = () => {
      if (!slot.collecting) return false
      slot.collecting = false
      if (!slot.visible.length) return false
      let count = 0
      for (const mesh of slot.visible) {
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, model)
          model.premultiply(mesh.matrixWorld).toArray(group.instanceMatrix.array, (count + i) * 16)
        }
        colors.array.set(mesh.instanceColor!.array.subarray(0, mesh.count * 3), count * 3)
        count += mesh.count
      }
      group.count = count
      // Sorted with the first contributing opaque batch. Individual source
      // bounds already decided visibility, so no union scan is needed.
      const head = slot.visible[0]
      group.boundingSphere!.copy(head.boundingSphere!).applyMatrix4(head.matrixWorld)
      for (const attr of [group.instanceMatrix, colors]) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, count * attr.itemSize)
        attr.needsUpdate = true
      }
      stats.saved += slot.visible.length - 1
      stats.instances += count
      return true
    }
  }
  return {
    stats,
    render<T>(draw: () => T) {
      stats.saved = stats.instances = 0
      for (const slot of slots) {
        slot.collecting = true
        slot.visible.length = 0
      }
      try {
        return draw()
      } finally {
        for (const slot of slots) slot.collecting = false
      }
    },
  }
}
