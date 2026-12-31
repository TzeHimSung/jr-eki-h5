import * as T from 'three'

// The main view changes every frame, but most source transforms do not.
// Keep non-identity products in source order so an unrelated batch entering
// the frustum does not invalidate all following world matrices.
const identity = new T.Matrix4()
type Source = {
  mesh: T.InstancedMesh
  material: T.Material
  view?: Slot
  shadow?: Slot
  floor?: number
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

// Three clears updateRanges after upload. Reuse the same prefix descriptor
// even when a frame was culled before the attribute reached the driver.
export function prefixUpload(attribute: T.InstancedBufferAttribute) {
  const range = { start: 0, count: 0 }
  return (count: number) => {
    range.count = count * attribute.itemSize
    attribute.updateRanges[0] = range
    attribute.updateRanges.length = 1
    attribute.needsUpdate = true
  }
}

// Three's default transparent DoubleSide path invalidates a material twice
// per draw as it switches sides. Use immutable variants and only omit the
// second face when the entire world-space bound is beyond the near field.
export function prepareGlass(scene: T.Scene, glass: T.MeshStandardMaterial) {
  let front: T.MeshStandardMaterial | undefined
  const bounds = new T.Sphere(), eye = new T.Vector3()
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
        if (camera && object instanceof T.InstancedMesh) {
          if (!object.boundingSphere) object.computeBoundingSphere()
          bounds.copy(object.boundingSphere!).applyMatrix4(object.matrixWorld)
          if (camera.parent) eye.setFromMatrixPosition(camera.matrixWorld)
          else eye.copy(camera.position)
          if (eye.distanceToSquared(bounds.center) > (65 + bounds.radius) ** 2) return
        }
        // Three passes null for the group of a single-material mesh.
        renderer.renderBufferDirect(camera, scene, geometry, back, object, null!)
      }
      front.addEventListener('dispose', () => back.dispose())
    }
    mesh.material = front
  })
}

type Slot = {
  group: T.InstancedMesh<T.BufferGeometry, T.Material>
  next?: Slot
  open: boolean
  sources: number
}
type Buckets = Map<string, Source[]>

function add(buckets: Buckets, key: string, source: Source) {
  const bucket = buckets.get(key)
  if (bucket) bucket.push(source)
  else buckets.set(key, [source])
}

// A single source may span several storeys. Only combine horizontal contacts
// at the same elevation, never translucent panes or wall-mounted decals.
function contactPlane(matrices: T.TypedArray, count: number) {
  const y = matrices[13]
  for (let i = 0; i < count * 16; i += 16) {
    if (Math.abs(matrices[i + 1]) + Math.abs(matrices[i + 5]) > 1e-6 ||
        matrices[i + 9] <= 0 || matrices[i + 13] !== y) return
  }
  return y
}

// WebGLShadowMap.getDepthMaterial copies these properties from the colour
// material. Only plain opaque finishes can safely share the same depth draw.
function specialDepth(mat: T.Material) {
  return mat.alphaTest > 0 || mat.alphaToCoverage || mat.clipShadows ||
    ('alphaMap' in mat && mat.alphaMap) || ('displacementMap' in mat && mat.displacementMap) ||
    ('wireframe' in mat && mat.wireframe)
}

const maxSource = 256, maxInstances = 8192

// r187 projects the eye first, then visits casters with light.shadow.getFrustum().
// The eye's queue is still live during that traversal: never overwrite its buffers.
// A skipped shadow update must not turn the next Reflector view into a shadow pass.
export function viewBatches(scene: T.Scene, materials: readonly T.Material[]) {
  const views: Buckets = new Map(), shadows: Buckets = new Map()
  const stats = { groups: 0, sources: 0, saved: 0, instances: 0, shadowGroups: 0, shadowSaved: 0 }
  const model = new T.Matrix4()
  let sun: T.DirectionalLight | undefined
  scene.traverse((o) => {
    if (!sun && o instanceof T.DirectionalLight && o.castShadow) sun = o
    if (!(o instanceof T.InstancedMesh) || o.count < 1 || o.count > maxSource ||
        o.instanceMatrix.usage !== T.StaticDrawUsage ||
        (o.instanceColor && o.instanceColor.usage !== T.StaticDrawUsage) ||
        !o.frustumCulled || o.layers.mask !== 1 || o.renderOrder || o.userData.vertexMotion ||
        o.onBeforeRender !== T.Object3D.prototype.onBeforeRender || o.morphTexture ||
        !(o.material instanceof T.Material)) return
    for (let p = o.parent; p; p = p.parent) if (p.renderOrder) return
    const mat = o.material
    const source: Source = { mesh: o, material: mat }
    if (mat.transparent) {
      if (!o.userData.floorContact || mat.depthWrite || !mat.depthTest) return
      source.floor = contactPlane(worldMatrices(source, model), o.count)
      if (source.floor === undefined) return
    }
    add(views, [o.geometry.id, mat.id, Number(o.receiveShadow), Number(!!o.instanceColor), source.floor].join('/'), source)
    if (o.castShadow && !mat.transparent &&
        o.onBeforeShadow === T.Object3D.prototype.onBeforeShadow && o.onAfterShadow === T.Object3D.prototype.onAfterShadow) {
      add(shadows, [o.geometry.id, specialDepth(mat) ? mat.id : 0, o.customDepthMaterial?.id ?? 0,
        mat.side, mat.shadowSide, Number(!!o.customDepthMaterial && !!o.instanceColor)].join('/'), source)
    }
  })

  // Three uploads an instance buffer at most once per renderer frame. Batch
  // one directional pass; other lights and cube faces keep the original meshes.
  let light: T.Frustum | undefined
  const shadowRoot = new T.Group()
  shadowRoot.visible = false
  const slots: Slot[] = []
  function allocate(source: Source, capacity: number, depth: boolean) {
    const first = source.mesh
    const group = new T.InstancedMesh(first.geometry, source.material, capacity)
    group.name = depth ? 'Shadow instances' : 'View instances'
    group.matrixWorldAutoUpdate = false // instanceMatrix already includes the entire parent chain
    group.instanceMatrix.setUsage(T.DynamicDrawUsage)
    if (first.instanceColor && (!depth || first.customDepthMaterial)) {
      group.instanceColor = new T.InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(T.DynamicDrawUsage)
    }
    const uploadMatrices = prefixUpload(group.instanceMatrix)
    const uploadColors = group.instanceColor && prefixUpload(group.instanceColor)
    const slot: Slot = { group, open: false, sources: 0 }
    slots.push(slot)
    if (depth) {
      group.castShadow = true
      group.customDepthMaterial = first.customDepthMaterial
      shadowRoot.add(group)
      stats.shadowGroups++
    } else {
      group.receiveShadow = first.receiveShadow
      group.boundingSphere = new T.Sphere()
      scene.add(group)
      stats.groups++
    }
    group.intersectsFrustum = (frustum) => {
      if (!slot.open || (depth && frustum !== light)) return false
      slot.open = false
      if (!slot.sources) return false
      uploadMatrices(group.count)
      uploadColors?.(group.count)
      if (depth) stats.shadowSaved += slot.sources - 1
      else {
        stats.saved += slot.sources - 1
        stats.instances += group.count
      }
      return true
    }
    return slot
  }

  function build(list: Source[], depth: boolean) {
    if (list.length < 3) return
    // Pack visible sources from the first chunk, not from fixed partitions
    // scattered across the station. Only used chunks reach WebGLObjects.
    let remaining = list.reduce((n, source) => n + source.mesh.count, 0)
    const first = allocate(list[0], Math.min(remaining, maxInstances), depth)
    let tail = first
    while (remaining > maxInstances) {
      // A whole source must fit; reserve the worst possible unused tail.
      remaining -= maxInstances - (maxSource - 1)
      tail = tail.next = allocate(list[0], Math.min(remaining, maxInstances), depth)
    }
    if (!depth) stats.sources += list.length
    for (const source of list) {
      if (depth) source.shadow = first
      else source.view = first
    }
  }

  // Keep caller-supplied finishes first, without making them an allowlist.
  const preferred = (list: Source[]) => Number(materials.includes(list[0].material))
  for (const list of [...views.values()].sort((a, b) => preferred(b) - preferred(a))) build(list, false)
  if (sun) {
    for (const list of shadows.values()) build(list, true)
    if (shadowRoot.children.length) scene.add(shadowRoot)
  }

  // Preserve each source's existing bounds test and the renderer's ancestor
  // visibility and layer checks. Both passes share the cached world products.
  function attach(source: Source) {
    const { mesh, material, view, shadow, floor } = source
    if (!view && !shadow) return
    const { count, geometry, intersectsFrustum, customDepthMaterial } = mesh
    mesh.intersectsFrustum = function (frustum) {
      if (!intersectsFrustum.call(this, frustum)) return false
      const depth = light !== undefined && frustum === light
      let slot = depth ? shadow : view
      if (!slot?.open || this.count !== count || this.material !== material || this.geometry !== geometry ||
          this.layers.mask !== 1 || !material.visible || this.userData.vertexMotion || this.morphTexture ||
          this.renderOrder || this.onBeforeRender !== T.Object3D.prototype.onBeforeRender ||
          this.instanceMatrix.usage !== T.StaticDrawUsage ||
          (this.instanceColor && this.instanceColor.usage !== T.StaticDrawUsage)) return true
      while (slot.group.count + count > slot.group.instanceMatrix.count) {
        if (!slot.next) return true
        slot = slot.next
      }
      const { group } = slot
      if (depth) {
        if (!this.castShadow || material.transparent || this.customDepthMaterial !== customDepthMaterial ||
            !group.material.visible || material.side !== group.material.side || material.shadowSide !== group.material.shadowSide ||
            (material !== group.material && (specialDepth(material) || specialDepth(group.material)))) return true
      } else if (this.receiveShadow !== group.receiveShadow || material.transparent !== (floor !== undefined)) return true
      if ((!depth || customDepthMaterial) && !!this.instanceColor !== !!group.instanceColor) return true
      const matrices = worldMatrices(source, model)
      if (floor !== undefined && (material.depthWrite || !material.depthTest || contactPlane(matrices, count) !== floor)) return true
      if (!slot.sources && !depth) {
        // Sort by the head; the source bounds already decided visibility.
        if (!this.boundingSphere) this.computeBoundingSphere()
        group.boundingSphere!.copy(this.boundingSphere!).applyMatrix4(this.matrixWorld)
      }
      copyPrefix(group.instanceMatrix.array, group.count * 16, matrices, count * 16)
      if (group.instanceColor) copyPrefix(group.instanceColor.array, group.count * 3, this.instanceColor!.array, count * 3)
      group.count += count
      slot.sources++
      return false
    }
  }
  for (const list of views.values()) for (const source of list) attach(source)
  return {
    stats,
    render<T>(draw: () => T) {
      stats.saved = stats.instances = stats.shadowSaved = 0
      light = sun?.shadow.getFrustum()
      // Hide the dynamic copies from shadowChanges and pre-render probes.
      shadowRoot.visible = true
      for (const slot of slots) {
        slot.open = true
        slot.sources = slot.group.count = 0
      }
      try {
        return draw()
      } finally {
        shadowRoot.visible = false
        light = undefined
        for (const slot of slots) slot.open = false
      }
    },
  }
}
