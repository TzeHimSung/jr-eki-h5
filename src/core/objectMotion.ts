import * as T from 'three'

type Draw = { geometry: T.BufferGeometry; first: number }
type Group = { geometry: T.BufferGeometry; start: number; count: number }
type Pose = { frame: number; geometry: T.BufferGeometry; matrices: Float32Array }
const sources = new WeakMap<T.Scene, ReturnType<typeof objectMotion>>()
export const motionSource = (scene: T.Scene) => sources.get(scene)

const initialSlots = 8192
const maxSlots = 32768

// One spare Joint row holds up to 16 current/previous relative weights.
// Reduced bodies and rigid objects do not need this row or a delta buffer.
function shapes(geometry: T.BufferGeometry) {
  const targets = geometry.morphTargetsRelative ? geometry.morphAttributes.position : undefined
  if (targets && targets.length > 16) throw Error('Too many relative motion targets')
  return targets
}

// Prepare a template once. Two uint16 joint indices leave one uint32 in
// the old 24-byte stride for a sparse range (8-bit length, 24-bit start).
export function packVelocity(geometry: T.BufferGeometry, buffer: ArrayBuffer) {
  const { position, skinIndex, skinWeight } = geometry.attributes
  const v = new Float32Array(buffer),
    ids = new Uint16Array(buffer),
    ranges = new Uint32Array(buffer)
  const targets = shapes(geometry)
  const deltas = targets?.length ? new Float32Array(position.count * targets.length * 4) : undefined
  let rows = 0
  for (let i = 0, k = 0; i < position.count; i++, k += 6) {
    v[k] = position.getX(i)
    v[k + 1] = position.getY(i)
    v[k + 2] = position.getZ(i)
    if (skinIndex && skinWeight) {
      ids[2 * k + 6] = skinIndex.getX(i)
      ids[2 * k + 7] = skinIndex.getY(i)
      v[k + 4] = skinWeight.getX(i)
    }
    if (!deltas || !targets) continue
    const start = rows
    for (let j = 0; j < targets.length; j++) {
      const d = targets[j],
        x = d.getX(i),
        y = d.getY(i),
        z = d.getZ(i)
      if (!x && !y && !z) continue
      deltas[4 * rows] = x
      deltas[4 * rows + 1] = y
      deltas[4 * rows + 2] = z
      deltas[4 * rows + 3] = j
      rows++
    }
    if (rows !== start) {
      if (start >= 1 << 24) throw Error('Motion delta buffer is too large')
      ranges[k + 5] = ((rows - start) << 24) | start
    }
  }
  return rows ? deltas!.subarray(0, rows * 4) : undefined
}

// Only the display device records poses. Simulation and animation may run
// several ticks ahead and a pooled rig may be reused for another passenger.
export function objectMotion(scene: T.Scene) {
  const poses = new WeakMap<object, Pose>()
  let capacity = initialSlots
  let transforms = new Float32Array(capacity * 32)
  let offsets = new Uint32Array(capacity)
  const draws: Draw[] = []
  const matrix = new T.Matrix4()
  const groups = new Map<T.BufferGeometry, Group>()
  const batches: Group[] = []
  const stats = {
    skinned: 0,
    rigid: 0,
    conveyor: 0,
    dropped: 0,
    movingFrames: 0,
    instances: 0,
    draws: 0,
    capacity,
  }

  function ensureSlots(needed: number) {
    if (needed <= capacity) return true
    if (needed > maxSlots) return false
    let next = capacity
    while (next < needed && next < maxSlots) next = Math.min(maxSlots, next * 2)
    const nextTransforms = new Float32Array(next * 32)
    nextTransforms.set(transforms.subarray(0, used * 32))
    transforms = nextTransforms
    offsets = new Uint32Array(next)
    capacity = next
    stats.capacity = capacity
    return true
  }

  // Reorder just the offsets, never the joint data. Passenger and vehicle
  // identities remain independent of the order of meshes in the draw list.
  function batch() {
    for (const group of batches) group.count = 0
    batches.length = 0
    for (const { geometry } of draws) {
      let group = groups.get(geometry)
      if (!group) {
        group = { geometry, start: 0, count: 0 }
        groups.set(geometry, group)
      }
      if (!group.count++) batches.push(group)
    }
    let offset = 0
    for (const group of batches) {
      group.start = offset
      offset += group.count
      group.count = 0
    }
    for (const { geometry, first } of draws) {
      const group = groups.get(geometry)!
      offsets[group.start + group.count++] = first
    }
    stats.instances = draws.length
    stats.draws = batches.length
    return batches
  }
  let frame = 0,
    used = 0
  function begin() {
    frame++
    used = draws.length = 0
    stats.skinned = stats.rigid = stats.conveyor = stats.instances = stats.draws = 0
  }

  // Each joint stores two adjacent world matrices. Keep an independent
  // previous copy because Three and the baked pose atlas reuse their arrays.
  function record(
    id: object,
    geometry: T.BufferGeometry,
    parent: T.Matrix4 | undefined,
    palette?: Float32Array,
    offset = 0,
    count = 1,
    weights?: number[],
  ) {
    const channels = shapes(geometry)?.length ?? 0
    const first = used + (channels ? 1 : 0)
    if (!ensureSlots(first + count)) {
      stats.dropped++
      return
    }
    let pose = poses.get(id)
    if (pose?.frame === frame) return
    if (!pose || pose.matrices.length !== count * 16 + channels) {
      pose = { frame: -1, geometry, matrices: new Float32Array(count * 16 + channels) }
      poses.set(id, pose)
    }
    let changed = false
    let continuous = pose.frame === frame - 1 && pose.geometry === geometry
    for (let i = 0; i < channels; i++) {
      const at = count * 16 + i,
        k = used * 32 + i
      const prev = pose.matrices[at]
      transforms[k] = weights?.[i] ?? 0
      transforms[k + 16] = prev
      if (Math.abs(transforms[k] - prev) > 0.00001) changed = true
      pose.matrices[at] = transforms[k]
    }
    for (let i = 0; i < count; i++) {
      const k = (first + i) * 32
      if (palette) {
        matrix.fromArray(palette, offset + i * 16)
        if (parent) matrix.premultiply(parent)
        matrix.toArray(transforms, k)
      } else parent!.toArray(transforms, k)
      for (let j = 0; j < 16; j++) {
        const at = i * 16 + j
        const prev = pose.matrices[at]
        transforms[k + 16 + j] = prev
        const delta = Math.abs(transforms[k + j] - prev)
        if (delta > 0.00001) changed = true
        if (j >= 12 && delta > 6) continuous = false
        pose.matrices[at] = transforms[k + j]
      }
    }
    pose.frame = frame
    pose.geometry = geometry
    if (!continuous || !changed) return
    if (!used) stats.movingFrames++
    draws.push({ geometry, first })
    used = first + count
    if (palette) stats.skinned++
    else stats.rigid++
  }

  // Record explicit continuous current & previous world transforms for periodic
  // belts (e.g. escalator treads that wrap modulo step run without real jump).
  function conveyor(geometry: T.BufferGeometry, world: T.Matrix4, prevWorld: T.Matrix4) {
    const first = used
    if (!ensureSlots(first + 1)) {
      stats.dropped++
      return
    }
    const k = first * 32
    world.toArray(transforms, k)
    prevWorld.toArray(transforms, k + 16)
    let changed = false
    for (let j = 0; j < 16; j++) {
      if (Math.abs(transforms[k + j] - transforms[k + 16 + j]) > 0.00001) {
        changed = true
        break
      }
    }
    if (!changed) return
    if (!used) stats.movingFrames++
    draws.push({ geometry, first })
    used = first + 1
    stats.conveyor++
  }

  const recorder = {
    begin,
    draws,
    stats,
    batch,
    get transforms() {
      return transforms
    },
    get offsets() {
      return offsets
    },
    get bytes() {
      return used * 32 * Float32Array.BYTES_PER_ELEMENT
    },
    rigid(id: object, geometry: T.BufferGeometry, world: T.Matrix4) {
      record(id, geometry, world)
    },
    conveyor,
    skin(
      id: object,
      geometry: T.BufferGeometry,
      palette: Float32Array,
      offset: number,
      count: number,
      parent?: T.Matrix4,
      weights?: number[],
    ) {
      record(id, geometry, parent, palette, offset, count, weights)
    },
  }
  sources.set(scene, recorder)
  return recorder
}
export type ObjectMotion = ReturnType<typeof objectMotion>

// Doors, sliding barriers, elevators, clocks and carried accessories share the
// main camera's visibility decisions. Mirrors, probes and shadows never advance.
export function trackMovingParts(root: T.Object3D, camera: T.Camera, motion: ObjectMotion) {
  root.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || mesh instanceof T.SkinnedMesh || mesh.userData.vertexMotion) return
    if (mesh.userData.__motionTracked) return
    mesh.userData.__motionTracked = true
    const prior = mesh.onBeforeRender
    const ids: object[] = []
    const model = new T.Matrix4()
    mesh.onBeforeRender = function (...args) {
      prior.apply(this, args)
      if (args[2] !== camera || !args[4].depthWrite) return
      if (mesh instanceof T.InstancedMesh) {
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, model)
          motion.rigid((ids[i] ??= {}), mesh.geometry, model.premultiply(mesh.matrixWorld))
        }
      } else motion.rigid(mesh, mesh.geometry, mesh.matrixWorld)
    }
  })
}
