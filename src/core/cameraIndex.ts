import * as T from 'three'

type Visit = (mesh: T.Mesh, index: number) => void

const opaque = (material: T.Material) => !material.transparent
const shown = (material: T.Material) => material.visible && opaque(material)
function candidate(mesh: T.Mesh, checkVisibility: boolean) {
  if (checkVisibility && !mesh.layers.isEnabled(0)) return false
  const m = mesh.material,
    accept = checkVisibility ? shown : opaque
  if (!(Array.isArray(m) ? m.some(accept) : accept(m))) return false
  for (let o: T.Object3D | null = mesh; o; o = o.parent) {
    if (checkVisibility && !o.visible) return false
    if (o.userData.cameraIgnore || o.name.startsWith('train-') || o instanceof T.SkinnedMesh) return false
  }
  return true
}

function travelBounds(mesh: T.Mesh, moving: Set<T.Object3D>) {
  for (let o: T.Object3D | null = mesh; o; o = o.parent) {
    const { slideOpenX, slideClosedX, liftOpenY } = o.userData
    if (slideOpenX === undefined && liftOpenY === undefined) continue
    moving.add(o)
    const vertical = liftOpenY !== undefined
    const axis = vertical ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0)
    if (o.parent) axis.setFromMatrixColumn(o.parent.matrixWorld, vertical ? 1 : 0)
    const here = vertical ? o.position.y : o.position.x
    const start = vertical ? 0 : (slideClosedX ?? here)
    const a = axis.clone().multiplyScalar(start - here)
    const b = axis.multiplyScalar((vertical ? liftOpenY : slideOpenX) - here)
    return new T.Box3().setFromPoints([a, b])
  }
}

const stride = 8192
const key = (x: number, y: number, z: number) => x + stride * (z + stride * y)

// Build once with the static world matrices current. Store the full range of
// each moving assembly, but raycast only its current transform.
export function cameraIndex(root: T.Object3D) {
  const moving = new Set<T.Object3D>()
  const batches: { mesh: T.Mesh; first: number }[] = []
  let count = 0
  root.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || !candidate(mesh, false)) return
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    if (mesh.geometry.boundingBox!.isEmpty()) return
    batches.push({ mesh, first: count })
    count += mesh instanceof T.InstancedMesh ? mesh.count : 1
  })

  // Store each instance once, at its minimum corner in the finest grid it fits.
  // The last grid is a single list for the sky and city-wide ground patches.
  const grids = [2, 8, 32, 128, Infinity].map((size) => ({ size, cells: new Map<number, number>() }))
  const bounds = new Float32Array(6 * count),
    owner = new Uint32Array(count),
    next = new Int32Array(count)
  const box = new T.Box3(),
    matrix = new T.Matrix4()
  batches.forEach(({ mesh, first }, batch) => {
    const travel = travelBounds(mesh, moving)
    // A single platform batch has many sliding leaves with different tangents.
    const reach = mesh.userData.slideReach && mesh.userData.slideReach * mesh.matrixWorld.getMaxScaleOnAxis()
    const n = mesh instanceof T.InstancedMesh ? mesh.count : 1
    for (let i = 0; i < n; i++) {
      if (mesh instanceof T.InstancedMesh) {
        mesh.getMatrixAt(i, matrix)
        matrix.premultiply(mesh.matrixWorld)
      } else matrix.copy(mesh.matrixWorld)
      box.copy(mesh.geometry.boundingBox!).applyMatrix4(matrix)
      if (travel) {
        box.min.add(travel.min)
        box.max.add(travel.max)
      }
      if (reach) box.expandByScalar(reach)
      const id = first + i,
        { min, max } = box
      owner[id] = batch
      min.toArray(bounds, 6 * id)
      max.toArray(bounds, 6 * id + 3)
      const span = Math.max(max.x - min.x, max.y - min.y, max.z - min.z)
      for (const { size, cells } of grids) {
        if (span > size) continue
        const k = key(Math.floor(min.x / size), Math.floor(min.y / size), Math.floor(min.z / size))
        next[id] = cells.get(k) ?? -1
        cells.set(k, id)
        break
      }
    }
  })

  const query = new T.Box3(),
    ray = new T.Ray(),
    hit = new T.Vector3()
  function scan(head: number, radius: number, distanceSq: number, visit: Visit) {
    const { min, max } = query
    for (let id = head; id >= 0; id = next[id]) {
      const b = id * 6
      if (
        bounds[b] > max.x ||
        bounds[b + 3] < min.x ||
        bounds[b + 1] > max.y ||
        bounds[b + 4] < min.y ||
        bounds[b + 2] > max.z ||
        bounds[b + 5] < min.z
      )
        continue
      box.min.fromArray(bounds, b)
      box.max.fromArray(bounds, b + 3)
      box.expandByScalar(radius)
      if (
        !box.containsPoint(ray.origin) &&
        (!ray.intersectBox(box, hit) || hit.distanceToSquared(ray.origin) > distanceSq)
      )
        continue
      const { mesh, first } = batches[owner[id]]
      if (candidate(mesh, true)) visit(mesh, mesh instanceof T.InstancedMesh ? id - first : -1)
    }
  }
  function snapshot() {
    // The full scene pass comes later, after the crowd has seen the final camera.
    for (const group of moving) group.updateWorldMatrix(true, true)
    return queryPose
  }
  function queryPose(start: T.Vector3, end: T.Vector3, radius: number, visit: Visit) {
    // Leave room for Float32 rounding at thin sheets and tangent contacts.
    radius += Math.max(1, start.length(), end.length(), radius) * 2 ** -22
    const min = query.min.copy(start).min(end).addScalar(-radius),
      max = query.max.copy(start).max(end).addScalar(radius)
    ray.origin.copy(start)
    const distanceSq = ray.direction.subVectors(end, start).lengthSq()
    ray.direction.normalize()
    for (const { size, cells } of grids) {
      if (!cells.size) continue
      // An item's minimum can be at most one cell before the query on each axis.
      const x0 = Math.floor(min.x / size) - 1,
        y0 = Math.floor(min.y / size) - 1,
        z0 = Math.floor(min.z / size) - 1,
        x1 = Math.floor(max.x / size),
        y1 = Math.floor(max.y / size),
        z1 = Math.floor(max.z / size)
      // A city-scale sweep can wrap the packed key. Visit occupied bins once
      // instead of stepping through empty space. Normal camera booms stay local.
      if ((x1 - x0 + 1) * (y1 - y0 + 1) * (z1 - z0 + 1) > stride) {
        for (const head of cells.values()) scan(head, radius, distanceSq, visit)
        continue
      }
      for (let x = x0; x <= x1; x++)
        for (let y = y0; y <= y1; y++)
          for (let z = z0; z <= z1; z++) {
            const head = cells.get(key(x, y, z))
            if (head !== undefined) scan(head, radius, distanceSq, visit)
          }
    }
  }
  function each(start: T.Vector3, end: T.Vector3, radius: number, visit: Visit) {
    snapshot()(start, end, radius, visit)
  }
  return { count, each, snapshot }
}
