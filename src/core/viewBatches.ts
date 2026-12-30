import * as T from 'three'

// The main view changes every frame, but most source transforms do not.
// Keep non-identity products in source order so an unrelated batch entering
// the frustum does not invalidate all following world matrices.
const identity = new T.Matrix4()
type Source = {
  mesh: T.InstancedMesh
  cached?: {
    attribute: T.InstancedBufferAttribute
    version: number
    world: T.Matrix4
    data: Float32Array
  }
}

function worldMatrices(source: Source, model: T.Matrix4) {
  const { mesh } = source
  const { instanceMatrix, matrixWorld, count } = mesh
  if (matrixWorld.equals(identity)) return instanceMatrix.array
  let cache = source.cached
  if (!cache) {
    cache = source.cached = {
      attribute: instanceMatrix,
      version: -1,
      world: new T.Matrix4(),
      data: new Float32Array(count * 16),
    }
  }
  if (cache.attribute !== instanceMatrix || cache.version !== instanceMatrix.version ||
      !cache.world.equals(matrixWorld)) {
    for (let i = 0; i < count; i++) {
      mesh.getMatrixAt(i, model)
      model.premultiply(matrixWorld).toArray(cache.data, i * 16)
    }
    cache.world.copy(matrixWorld)
    cache.version = instanceMatrix.version
    cache.attribute = instanceMatrix
  }
  return cache.data
}

// A mesh may draw only a prefix of its allocated capacity. Avoid allocating
// a typed-array view for every visible mesh on every draw.
function copyPrefix(target: T.TypedArray, start: number, data: T.TypedArray, length: number) {
  if (data.length === length) target.set(data, start)
  else for (let i = 0; i < length; i++) target[start + i] = data[i]
}

// Three's default transparent DoubleSide path invalidates a material twice
// per draw as it switches sides. Keep the same adjacent back/front draws
// with immutable variants. The hook runs after modelView and normal matrices
// are ready, including in nested reflection passes. An override skips both.
export function prepareGlass(scene: T.Scene, glass: T.MeshStandardMaterial) {
  let front: T.MeshStandardMaterial | undefined
  scene.traverse((mesh) => {
    if (!(mesh instanceof T.InstancedMesh) || mesh.material !== glass || !mesh.instanceColor ||
        mesh.castShadow || mesh.morphTexture || mesh.userData.vertexMotion) return
    if (!front) {
      const back = glass.clone()
      back.side = T.BackSide
      front = glass.clone()
      front.side = T.FrontSide
      // Material.copy omits program hooks. Both passes must keep the
      // station's optical treatment, including in nested mirror views.
      for (const face of [front, back]) {
        face.onBeforeCompile = glass.onBeforeCompile
        face.customProgramCacheKey = glass.customProgramCacheKey
      }
      front.onBeforeRender = (renderer, scene, camera, geometry, object) => {
        // Three passes null for the group of a single-material mesh.
        renderer.renderBufferDirect(camera, scene, geometry, back, object, null!)
      }
      front.addEventListener('dispose', () => back.dispose())
    }
    mesh.material = front
  })
}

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
  const slots: { collecting: boolean; visible: Source[]; length: number }[] = []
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
    const slot = { collecting: false, visible: [] as Source[], length: 0 }
    slots.push(slot)
    stats.groups++
    stats.sources += list.length
    for (const mesh of list) {
      const source: Source = { mesh }
      const intersects = mesh.intersectsFrustum
      const count = mesh.count
      mesh.intersectsFrustum = function (frustum) {
        if (!intersects.call(this, frustum)) return false
        if (!slot.collecting || this.count !== count || this.material !== group.material ||
            this.geometry !== group.geometry || this.receiveShadow !== group.receiveShadow ||
            !this.instanceColor || this.layers.mask !== group.layers.mask) return true
        slot.visible[slot.length++] = source
        return false
      }
    }
    group.intersectsFrustum = () => {
      if (!slot.collecting) return false
      slot.collecting = false
      if (!slot.length) return false
      let count = 0
      for (let i = 0; i < slot.length; i++) {
        const source = slot.visible[i]
        const { mesh } = source
        copyPrefix(group.instanceMatrix.array, count * 16, worldMatrices(source, model), mesh.count * 16)
        copyPrefix(colors.array, count * 3, mesh.instanceColor!.array, mesh.count * 3)
        count += mesh.count
      }
      group.count = count
      // Sorted with the first contributing opaque batch. Individual source
      // bounds already decided visibility, so no union scan is needed.
      const head = slot.visible[0].mesh
      group.boundingSphere!.copy(head.boundingSphere!).applyMatrix4(head.matrixWorld)
      for (const attr of [group.instanceMatrix, colors]) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, count * attr.itemSize)
        attr.needsUpdate = true
      }
      stats.saved += slot.length - 1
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
        slot.length = 0
      }
      try {
        return draw()
      } finally {
        for (const slot of slots) slot.collecting = false
      }
    },
  }
}
