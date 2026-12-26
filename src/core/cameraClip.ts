import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { cameraIndex } from './cameraIndex.ts'

export type CameraCast = (
  shoulder: T.Vector3,
  outward: T.Vector3,
  distance: number,
  radius?: number,
) => number

// The walk mesh describes circulation, not every hanging light or soffit.
// Fit the boom to nearby opaque architecture *after* its live transforms
// and visibility have been updated. The independent survey still tests
// the resulting sightline against the actual triangles.
export function cameraClip(scene: T.Object3D) {
  const index = cameraIndex(scene)
  const origin = new T.Vector3()
  const end = new T.Vector3()
  const a = new T.Vector3(),
    b = new T.Vector3()
  const inv = new T.Matrix4()
  const ray = new T.Raycaster()
  const local = new T.Ray()
  const decks = new WeakMap<T.BufferGeometry, MeshBVH>()
  // A whole concourse floor can be one mesh with thousands of triangles.
  // Build these trees once without reordering the renderer's index buffer.
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material) || o.material.transparent) return
    const g = o.geometry
    if (!g.boundingBox || decks.has(g) || g.type === 'BoxGeometry' || g.type === 'PlaneGeometry') return
    const size = g.boundingBox.getSize(a)
    if (Math.max(size.x, size.y, size.z) < 8 || (g.index?.count ?? g.attributes.position.count) < 1152) return
    decks.set(g, new MeshBVH(g, { indirect: true, setBoundingBox: false }))
  })
  const hits: T.Intersection[] = []
  const solid = new T.MeshBasicMaterial({ side: T.DoubleSide })
  const single = new T.Mesh(undefined, solid)
  let reach = 0,
    clip = 0,
    clearance = 0

  // Slab intersection in instance space. Transform the lens radius as
  // well, including on nonuniformly scaled panels and pitched beams.
  function boxHit(box: T.Box3) {
    inv.copy(single.matrixWorld).invert()
    a.copy(origin).applyMatrix4(inv)
    b.copy(end).applyMatrix4(inv).sub(a)
    const m = inv.elements
    let near = 0,
      far = clip / reach
    for (let i = 0; i < 3; i++) {
      const pos = a.getComponent(i),
        d = b.getComponent(i)
      const lo = box.min.getComponent(i),
        hi = box.max.getComponent(i)
      const pad = clearance * Math.sqrt(m[i] * m[i] + m[i + 4] * m[i + 4] + m[i + 8] * m[i + 8])
      if (Math.abs(d) < 1e-10) {
        if (pos < lo - pad || pos > hi + pad) return
        continue
      }
      // Moving away from a face already behind the shoulder is safe.
      if ((pos < lo && d < 0) || (pos > hi && d > 0)) return
      const t1 = (lo - pad - pos) / d,
        t2 = (hi + pad - pos) / d
      near = Math.max(near, Math.min(t1, t2))
      far = Math.min(far, Math.max(t1, t2))
      if (near > far) return
    }
    if (Number.isFinite(near)) clip = Math.min(clip, near * reach)
  }

  function visit(mesh: T.Mesh, instance: number) {
    if (clip <= 0) return
    if (instance >= 0) {
      const batch = mesh as T.InstancedMesh
      if (instance >= batch.count) return
      batch.getMatrixAt(instance, single.matrixWorld)
      single.matrixWorld.premultiply(mesh.matrixWorld)
    } else single.matrixWorld.copy(mesh.matrixWorld)
    const g = mesh.geometry
    if (!g.boundingBox) g.computeBoundingBox()
    const bounds = g.boundingBox!
    if (g.type === 'BoxGeometry' || (g.type === 'PlaneGeometry' && bounds.min.z === bounds.max.z)) {
      boxHit(bounds)
      return
    }
    // A concourse cut-out, a turned balustrade and a circular light fitting
    // all have empty space inside their bounds. Respect that empty space.
    const tree = decks.get(g)
    if (tree) {
      inv.copy(single.matrixWorld).invert()
      local.copy(ray.ray).applyMatrix4(inv)
      const hit = tree.raycastFirst(local, T.DoubleSide)
      if (hit) {
        const distance = hit.point.applyMatrix4(single.matrixWorld).distanceTo(origin)
        clip = Math.min(clip, distance - clearance)
      }
      return
    }
    single.geometry = g
    ray.far = clip + clearance
    single.raycast(ray, hits)
    for (const h of hits) {
      if (Array.isArray(mesh.material)) {
        const material = mesh.material[h.face?.materialIndex ?? 0]
        if (!material?.visible || material.transparent) continue
      }
      clip = Math.min(clip, h.distance - clearance)
    }
    hits.length = 0
  }

  let scan = index.each
  const cast: CameraCast = (shoulder, outward, distance, radius = 0.122) => {
    origin.copy(shoulder)
    end.copy(shoulder).addScaledVector(outward, distance)
    clearance = radius
    reach = clip = distance
    ray.set(shoulder, outward)
    scan(origin, end, clearance, visit)
    return Math.max(0, clip)
  }
  // Callers that own the whole pose can share one update across prediction,
  // shoulder sweep and the assisted camera's binary search. Standalone
  // queries retain the original live-update behaviour.
  return Object.assign(cast, {
    beginPose() {
      scan = index.snapshot()
    },
  })
}
