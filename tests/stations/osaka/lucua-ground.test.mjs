import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, Matrix4, Raycaster, Vector3 } from 'three'
import { lucuaBays } from '../../../src/stations/osaka/districts/north/lucuaLayout.ts'

// Track type by position on the shared print sheet. Checking the entire
// texture at a ray hit would report every tenant, even on a swapped sign.
function paper() {
  const type = [],
    stack = []
  let x = 0,
    y = 0
  const ctx = new Proxy(
    {
      shadowBlur: 0,
      save() {
        stack.push([x, y])
      },
      restore() {
        ;[x, y] = stack.pop()
      },
      translate(u, v) {
        x += u
        y += v
      },
      fillText(s, u, v) {
        type.push([s, x + u, y + v, this.shadowBlur])
      },
    },
    { get: (o, k) => o[k] ?? (() => ctx) },
  )
  return { type, getContext: () => ctx }
}
globalThis.document = { createElement: paper }
const { lucuaGround } = await import('../../../src/stations/osaka/districts/north/lucuaGround.ts')
const g = new Group()
lucuaGround(g)
g.updateMatrixWorld(true)
const meshes = []
g.traverse((o) => {
  if (o.isMesh) meshes.push(o)
})
const faces = lucuaBays.flatMap((bay) =>
  (bay.island ? [-1, 1] : [1]).map((dir) => ({ ...bay, dir, z: dir === 1 ? bay.z1 : bay.z0 })),
)

test('The nine 1F names face the aisle, with the island names also legible from JR', () => {
  assert.equal(new Set(faces.map((f) => f.name)).size, 9)
  assert.equal(faces.length, 13)
  for (const { x0, x1, dir, z, name } of faces) {
    const eye = new Vector3((x0 + x1) / 2, 1.62, z + dir * 3)
    const ray = new Raycaster(eye, new Vector3(0, 1.68, -dir * 3.05).normalize(), 0, 4)
    const hit = ray.intersectObject(g).find((h) => !h.object.material.transparent)
    const sheet = hit?.object.material.map?.image
    assert.ok(sheet?.type, name + ' ' + dir)
    const words = sheet.type.filter(
      ([, x, y]) =>
        Math.abs(x - hit.uv.x * sheet.width) < 24 && Math.abs(y - (1 - hit.uv.y) * sheet.height) < 52,
    )
    assert.equal(words.map(([s]) => s).join(' '), name, name + ' ' + dir)
    // The print atlas uses alpha testing: blurred lettering turns into
    // solid blocks at an angle rather than a translucent halo.
    if (hit.object.material.alphaTest)
      assert.ok(
        words.every(([, , , blur]) => !blur),
        name,
      )
  }
})

test('Exposed ends continue the glass and named cornice without overlapping trim at the corner', () => {
  for (const { x0, x1, z0, z1, name } of lucuaBays) {
    for (const dir of [-1, 1]) {
      const x = dir < 0 ? x0 : x1
      if (lucuaBays.some((q) => q.z0 === z0 && x === (dir < 0 ? q.x1 : q.x0))) continue
      for (const y of [1.51, 3.3]) {
        const eye = new Vector3(x + dir, y, (z0 + z1) / 2 + 0.168)
        const hit = new Raycaster(eye, new Vector3(-dir, 0, 0), 0, 1.32).intersectObject(g)[0]
        if (y < 2) assert.ok(hit?.object.material.transparent, name)
        else assert.ok(hit?.object.material.map?.image?.type.length, name)
      }
      const eye = new Vector3(x - dir * 0.254, 2.71, z1 - 0.208)
      const edge = new Raycaster(eye, new Vector3(0, 1, 0), 0, 0.32).intersectObject(g)
      assert.ok(edge.length && (!edge[1] || edge[1].distance - edge[0].distance > 0.001), name)
    }
  }
})

const boxes = []
for (const o of meshes) {
  const m = new Matrix4()
  o.geometry.computeBoundingBox()
  for (let i = 0; i < o.count; i++) {
    o.getMatrixAt(i, m)
    m.premultiply(o.matrixWorld)
    const box = o.geometry.boundingBox.clone().applyMatrix4(m)
    boxes.push({ o, box, centre: box.getCenter(new Vector3()), size: box.getSize(new Vector3()) })
  }
}

test('Small physical stock is set behind the glazing on every public side', () => {
  for (const { x0, x1, z, dir, name } of faces) {
    const stock = boxes.filter(
      ({ o, centre: p, size }) =>
        !o.material.transparent &&
        p.x > x0 &&
        p.x < x1 &&
        p.y > 0.62 &&
        p.y < 2.2 &&
        (z - p.z) * dir > 0.25 &&
        (z - p.z) * dir < 1.58 &&
        Math.max(size.x, size.y, size.z) < 0.64 &&
        Math.min(size.x, size.y, size.z) > 0.025,
    )
    const visible = new Set()
    for (const { centre: p } of stock) {
      const part = Math.floor(((p.x - x0) * 3) / (x1 - x0))
      if (visible.has(part)) continue
      const eye = new Vector3(p.x, p.y, z + dir)
      const hits = new Raycaster(eye, new Vector3(0, 0, -dir), 0, 2.75).intersectObject(g)
      const first = hits.find((h) => !h.object.material.transparent)
      if (
        hits[0]?.object.material.transparent &&
        first &&
        first.distance - hits[0].distance > 0.15 &&
        first.point.distanceTo(p) < 0.28
      )
        visible.add(part)
      if (visible.size === 3) break
    }
    assert.ok(stock.length >= 12 && visible.size >= 2, [name, dir, stock.length, ...visible].join())
  }
})

test('Shell, glazing, counters, signage and ends stay inside the closed 1F leases', () => {
  const bounds = lucuaBays.map(({ x0, x1, z0, z1 }) =>
    new Box3(new Vector3(x0, 0, z0), new Vector3(x1, 3.91, z1)).expandByScalar(0.00001),
  )
  for (const room of bounds) {
    const width = room.max.x - room.min.x,
      depth = room.max.z - room.min.z
    assert.ok(
      boxes.some(({ box, size }) => room.containsBox(box) && size.x > width - 0.2 && size.z > depth - 0.2),
      JSON.stringify(room),
    )
  }
  for (const { o, box } of boxes) {
    if (bounds.some((room) => room.containsBox(box))) continue
    // A printed sheet has independent quads in multiple leases.
    assert.ok(o.material.map?.image?.type.length && o.count === 1, JSON.stringify(box))
    const pos = o.geometry.getAttribute('position')
    const m = new Matrix4()
    o.getMatrixAt(0, m)
    m.premultiply(o.matrixWorld)
    for (let i = 0; i < pos.count; i += 4) {
      const face = new Box3()
      for (let j = i; j < i + 4; j++)
        face.expandByPoint(new Vector3().fromBufferAttribute(pos, j).applyMatrix4(m))
      assert.ok(
        bounds.some((room) => room.containsBox(face)),
        JSON.stringify(face),
      )
    }
  }
})

test('The complete 1F retail run shares batches, without a light per window', () => {
  assert.ok(meshes.length && meshes.length <= 60, meshes.length)
  assert.ok(meshes.every((o) => o.isInstancedMesh))
  g.traverse((o) => assert.ok(!o.isLight))
  const triangles = meshes.reduce(
    (n, o) => n + ((o.geometry.index ?? o.geometry.attributes.position).count * o.count) / 3,
    0,
  )
  assert.ok(triangles < 120000, triangles)
})

test('Stock and suspended fittings connect back to a floor or header', () => {
  // Broad-phase check: reject floating displays, allowing 4 mm joins.
  const items = boxes
    .filter(({ o }) => !o.material.transparent && !o.material.map?.image?.type.length)
    .map(({ box }) => box)
    .sort((a, b) => a.min.x - b.min.x)
  const neighbours = items.map(() => [])
  const reached = new Set()
  for (let i = 0; i < items.length; i++) {
    const box = items[i].clone().expandByScalar(0.0041)
    if (box.min.y < 0.01 || box.max.y > 3.88) reached.add(i)
    for (let j = i + 1; j < items.length && items[j].min.x <= box.max.x; j++) {
      if (!box.intersectsBox(items[j])) continue
      neighbours[i].push(j)
      neighbours[j].push(i)
    }
  }
  for (const i of reached) for (const j of neighbours[i]) reached.add(j)
  const floating = items.filter((_, i) => !reached.has(i))
  assert.equal(floating.length, 0, JSON.stringify(floating[0]))
})
