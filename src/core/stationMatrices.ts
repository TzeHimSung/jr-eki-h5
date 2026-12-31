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
export function detailVisibility(meshes: T.Mesh[]) {
  const bounds = new Float64Array(meshes.length * 4)
  const shown = new Uint8Array(meshes.length).fill(2)
  const groups = new Map<T.Object3D, { parent: T.Object3D; world: T.Matrix4; indices: number[] }>()
  const moving = new Set<number>()
  const point = new T.Vector3()
  function write(i: number, matrix: T.Matrix4) {
    const mesh = meshes[i]
    const sphere = mesh instanceof T.InstancedMesh || mesh instanceof T.SkinnedMesh
      ? mesh.boundingSphere! : mesh.geometry.boundingSphere!
    point.copy(sphere.center).applyMatrix4(matrix).toArray(bounds, i * 4)
    bounds[i * 4 + 3] = (mesh.userData.drawDistance + sphere.radius * matrix.getMaxScaleOnAxis()) ** 2
  }
  meshes.forEach((mesh, i) => {
    const source = mesh instanceof T.InstancedMesh || mesh instanceof T.SkinnedMesh ? mesh : mesh.geometry
    if (!source.boundingSphere) source.computeBoundingSphere()
    if (!(mesh instanceof T.InstancedMesh) || !mesh.parent || mesh.updateMatrixWorld !== identityBatch) {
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

// Compare the light's draw list, not the eye's. An off-camera door can
// still cast into the view, and disappearing casters must erase their shadow.
export function shadowChanges(scene: T.Scene, camera: T.Camera, hero: T.Group) {
  const lights: T.Light[] = []
  scene.traverse((o) => { if (o instanceof T.Light && o.castShadow) lights.push(o) })
  const sun = lights[0]
  if (lights.length !== 1 || !(sun instanceof T.DirectionalLight)) return () => true
  const { shadow, target } = sun
  const position = new T.Matrix4(), aim = new T.Matrix4(), size = new T.Vector2()
  let near = NaN, far = NaN, mask = -1
  let frustum = shadow.getFrustum()
  const layers = new T.Layers()
  const sphere = new T.Sphere(), instance = new T.Matrix4()
  const entries: { id: number; world: T.Matrix4; version: number; count: number }[] = []
  let previous = -1, cursor = 0, changed = false

  function check(mesh: T.Mesh, world: T.Matrix4, version: number, count: number) {
    const entry = entries[cursor++] ??= { id: -1, world: new T.Matrix4(), version: 0, count: 0 }
    if (entry.id === mesh.id && entry.version === version && entry.count === count && entry.world.equals(world)) return
    changed = true
    entry.id = mesh.id
    entry.version = version
    entry.count = count
    entry.world.copy(world)
  }

  function visit(o: T.Object3D) {
    if (!o.castShadow || !(o instanceof T.Mesh) || !layers.test(o.layers)) return
    if (!Array.isArray(o.material) && !o.material.visible) return
    if (o instanceof T.InstancedMesh && o.instanceMatrix.usage === T.DynamicDrawUsage && !o.userData.vertexMotion) {
      // Traffic rewrites a city-wide buffer every tick. Only compare
      // instances reaching the light, even when frustumCulled is false.
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere()
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, instance)
        instance.premultiply(o.matrixWorld)
        sphere.copy(o.geometry.boundingSphere!).applyMatrix4(instance)
        if (frustum.intersectsSphere(sphere)) check(o, instance, 0, 1)
      }
      return
    }
    if (o.frustumCulled && !o.intersectsFrustum(frustum)) return
    if (o instanceof T.InstancedMesh) {
      // GPU-articulated cars/doors change their pose without rewriting instanceMatrix.
      const pose = o.userData.shadowPose
      if (o.userData.vertexMotion && !pose) changed = true
      check(o, o.matrixWorld, pose?.version ?? o.instanceMatrix.version, o.count)
    } else check(o, o.matrixWorld, 0, 1)
  }

  const faces: { weights: number[]; last: number[] }[] = []
  hero.traverse((o) => {
    if (o instanceof T.SkinnedMesh && o.morphTargetInfluences)
      faces.push({ weights: o.morphTargetInfluences, last: [] })
  })
  let lastPose = new Float32Array()
  function animated(pose: Float32Array) {
    let moved = false
    if (lastPose.length !== pose.length) lastPose = new Float32Array(pose.length)
    for (let i = 0; i < pose.length; i++) {
      if (lastPose[i] !== pose[i]) moved = true
      lastPose[i] = pose[i]
    }
    for (const { weights, last } of faces) {
      for (let i = 0; i < weights.length; i++) {
        if (weights[i] !== last[i]) moved = true
        last[i] = weights[i]
      }
    }
    return moved
  }

  return (pose: Float32Array, walkers: number) => {
    layers.mask = (shadow.camera.layers.mask & ~1) !== 0 ? shadow.camera.layers.mask : camera.layers.mask
    // Visible tier-zero walkers are within 17 m of the light target.
    // Don't scan the station on frames we already know need a shadow pass.
    if (layers.test(hero.layers) && (walkers > 0 || (hero.visible && animated(pose) && mask !== -1))) {
      previous = -1
      return true
    }
    const lightMoved = !position.equals(sun.matrixWorld) || !aim.equals(target.matrixWorld) ||
      near !== shadow.camera.near || far !== shadow.camera.far || !size.equals(shadow.mapSize)
    if (lightMoved) {
      position.copy(sun.matrixWorld)
      aim.copy(target.matrixWorld)
      near = shadow.camera.near
      far = shadow.camera.far
      size.copy(shadow.mapSize)
      shadow.updateMatrices(sun)
      frustum = shadow.getFrustum()
    }
    changed = lightMoved || shadow.needsUpdate || mask !== layers.mask
    mask = layers.mask
    cursor = 0
    scene.traverseVisible(visit)
    changed ||= cursor !== previous
    previous = cursor
    return changed
  }
}
