import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import * as w from '../../../src/stations/osaka/world.ts'
import { diamorColumns } from '../../../src/stations/osaka/districts/underground/undergroundLayout.ts'
import { rampPoint } from '../../../src/core/world.ts'
import { d33 } from '../../../src/stations/osaka/districts/underground/diamorLayout.ts'
const words = new Set()
const ctx = new Proxy({ fillText: (s) => words.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { arcades } = await import('../../../src/stations/osaka/districts/underground/underground.ts')
const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
const scene = new T.Scene()
const visit = arcades(scene),
  show = wayfinding(scene)
delete globalThis.document
const plaza = scene.getObjectByName('Diamor rotunda')
const here = w.places.find((p) => p.id === 'diamor')
visit(0, here)
show(here)
scene.updateMatrixWorld(true)
const meshes = []
scene.traverseVisible((m) => {
  if (m.isMesh && !m.material.transparent) meshes.push(m)
})
const point = (a, r, y = 0) => new T.Vector3(-4 + r * Math.sin(a), y - 6, 249.8 + r * Math.cos(a))
function vertical(x, z, h, d, m, collection) {
  const ray = new T.Raycaster(new T.Vector3(x, h - 6, z), new T.Vector3(0, d, 0), 0, m)
  return collection ? ray.intersectObjects(collection, false)[0] : ray.intersectObject(plaza)[0]
}
test('the March bench forms a wooden ring around the bronze lamp at the five-way intersection', () => {
  assert.ok(plaza.visible)
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24
    const b = point(a, 1.075),
      c = point(a, 1.715)
    assert.equal(w.walkY(b.x, -6, b.z, 0.05), undefined, 'bench ' + i)
    assert.equal(w.walkY(c.x, -6, c.z, 0.345), -6, 'clear behind the seat ' + i)
    const top = vertical(b.x, b.z, 1.78, -1, 1.666)
    assert.ok(top && Math.abs(top.point.y + 5.54) < 0.089, JSON.stringify([i, top?.point]))
  }
  const head = vertical(-4, 249.8, 4.248, -1, 1.2)
  assert.ok(head && head.point.y > -2.272)
})
test('the floral mosaic is framed by a stone field, with seat, six columns and light rings sharing one centre', () => {
  const tile = vertical(-3.418, 252.117, 1.33, -1, 1.4)
  assert.ok(tile?.object.material.map?.image.width >= 1536)
  assert.equal(diamorColumns.length, 6)
  for (const [i, [x, z]] of diamorColumns.entries()) {
    const yaw = (i * Math.PI) / 3 + Math.PI / 6 - Math.atan2(0.523, 0.853)
    assert.ok(
      Math.abs(x + 4 - 8.85 * Math.sin(yaw)) < 0.015 && Math.abs(z - 249.8 - 8.85 * Math.cos(yaw)) < 0.015,
    )
  }
  for (const [x, z] of diamorColumns) {
    assert.ok(Math.abs(Math.hypot(x + 4, z - 249.8) - 8.85) < 0.021)
    assert.ok(vertical(x, z, 4.556, -1, 1.071))
    assert.equal(w.walkY(x, -6, z), undefined)
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    const p = point(a, 3.356),
      q = point(a, 5.596)
    assert.equal(vertical(p.x, p.z, 0.336, -1, 0.461)?.object.material, tile.object.material)
    assert.notEqual(vertical(q.x, q.z, 0.336, -1, 0.461)?.object.material, tile.object.material)
  }
})

test('a recessed central ceiling meets the outer ring, all four shopping streets and the D-31 soffit without sky seams', () => {
  const missing = []
  for (let i = 0; i < 48; i++)
    for (const r of [3.745, 6.625, 7.694, 8.219, 9.477, 11.41, 12.945, 15.24, 18.117]) {
      const p = point((i * Math.PI) / 24, r)
      if (w.walkY(p.x, -6, p.z) !== -6) continue
      const cover = vertical(p.x, p.z, 2.135, 1, 3.479, meshes)
      if (!cover) missing.push(p.toArray())
      if (r < 6.744) assert.ok(cover && cover.point.y > -1.514, 'recessed centre at ' + p.toArray())
    }
  for (const [x, z] of [
    [-39, 257.729],
    [-39.336, 254.225],
    [-31.277, 253.157],
    [-24.926, 253.12],
    [-19.41, 261.553],
    [7.56, 269.157],
    [17.82, 263.869],
  ]) {
    if (!vertical(x, z, 2.324, 1, 3.174, meshes)) missing.push([x, z])
  }
  assert.equal(missing.length, 0, JSON.stringify(missing.slice(0, 6)))
  for (let i = 0; i < 28; i++) {
    const u = rampPoint(d33, (d33.length * (i + 1)) / 29)
    assert.ok(!vertical(u.x, u.z, 1.87 + u.y + 6, 1, 0.453, meshes), 'no lid inside D-33')
  }
})

test('the four radial directions stay clear while street and interchange lettering distinguishes each approach', () => {
  for (const s of [
    '円形広場',
    'マーケットストリート',
    'バラエティストリート',
    'カジュアルストリート',
    'ファッショナブルストリート',
    'JR 北新地駅',
    '阪神 大阪梅田駅',
  ])
    assert.ok(words.has(s), s)
  for (const d of [0, Math.PI / 2, Math.PI, Math.PI * 1.5, -0.568]) {
    for (let i = 20; i < 75; i++) {
      const p = point(d, i / 10)
      assert.equal(w.walkY(p.x, p.y, p.z, 0.353), -6, p.toArray())
    }
  }
})

test('the north and market approaches each have a single headboard at the plaza mouth', () => {
  for (const [x, z, dx, dz, len] of [
    [-1.746, 225, 0, 1, 18],
    [0.1, 249.82, 1, 0, 19],
  ]) {
    const hits = new T.Raycaster(
      new T.Vector3(x, -2.807, z),
      new T.Vector3(dx, 0, dz),
      0,
      len,
    ).intersectObjects(meshes, false)
    const cabinets = hits
      .filter((h) => !h.object.material.transparent && !h.object.material.map && h.object.isInstancedMesh)
      .map((h) => h.distance.toFixed(2))
    assert.equal(new Set(cabinets).size, 1, JSON.stringify([x, z, cabinets]))
  }
})

test('the overhead panels face the plaza and point through the column gaps and public aisles', () => {
  const boards = []
  plaza.traverseVisible((m) => {
    if (!m.isInstancedMesh) return
    for (let i = 0; i < m.count; i++) {
      const instance = new T.Matrix4()
      m.getMatrixAt(i, instance)
      const size = new T.Vector3().setFromMatrixScale(instance)
      if (Math.abs(size.x - 4.765) > 0.002 || Math.abs(size.y - 0.719) > 0.002) continue
      const center = new T.Vector3().setFromMatrixPosition(instance)
      const face = new T.Vector3(0, 0, 1).transformDirection(instance)
      const a = Math.atan2(center.x, center.z)
      assert.ok(center.x * face.x + center.z * face.z < -12)
      boards.push(a)
      const distance = a < 0 && a > -1 ? 55 : a < -2 ? 18.75 : 22
      for (let d = 1.86; d < distance; d += 0.061) {
        const p = point(a, d)
        assert.equal(w.walkY(p.x, p.y, p.z, 0.353), -6, 'arrow ' + [a, d, p.x, p.z])
      }
    }
  })
  assert.equal(boards.length, 5)
  // D-27 branches to the northwest, D-31 goes around the retail wedge
  // via the south side of the plaza. The former radial line is a café.
  assert.ok(boards.some((a) => a < -2.237 && a > -2.294))
  const turn = [
    [-5.742, 251.411],
    [-14.248, 259.279],
    [-22.516, 259.12],
    [-32.614, 255.19],
    [-42.71, 254.73],
  ]
  for (let i = 1; i < turn.length; i++) {
    const [x, z] = turn[i - 1],
      [X, Z] = turn[i]
    for (let j = 0; j <= 180; j++)
      assert.equal(w.walkY(x + ((X - x) * j) / 180, -6, z + ((Z - z) * j) / 180, 0.353), -6, [i, j])
  }
})

test('the arrival point leaves room for the camera to turn around the walker and face the floral lamp', () => {
  const p = here
  assert.ok(p && p.y === -6)
  for (let i = 0; i < 96; i++) {
    const a = (i * Math.PI) / 48
    const item = new T.Raycaster(
      new T.Vector3(p.x, p.y + 1.37, p.z),
      new T.Vector3(Math.sin(a), 0, Math.cos(a)),
      0,
      3.18,
    ).intersectObject(plaza)[0]
    assert.ok(!item, JSON.stringify([i, item?.point]))
  }
  assert.ok(Math.abs(Math.hypot(p.x + 4, p.z - 249.8) - 5.04) < 1)
})

test('the posts, capitals and inner light fittings meet their soffits', () => {
  const supports = []
  plaza.traverseVisible((m) => {
    if (!m.isInstancedMesh) return
    for (let i = 0; i < m.count; i++) {
      const matrix = new T.Matrix4()
      m.getMatrixAt(i, matrix)
      const size = new T.Vector3().setFromMatrixScale(matrix)
      const center = new T.Vector3().setFromMatrixPosition(matrix)
      const r = Math.hypot(center.x, center.z)
      if (
        (Math.abs(size.x - 0.038) < 0.001 && size.y > 0.8 && center.y > 3.7) ||
        (size.x > 1.28 && Math.abs(r - 8.85) < 0.01 && center.y > 4.066) ||
        (Math.abs(size.x - 0.121) < 0.001 && center.y > 4.7 && Math.abs(r - 5.641) < 0.02)
      ) {
        const top = vertical(center.x - 4, center.z + 249.8, 5, -1, 2)
        const expected = r < 7 ? 4.795 : r < 10 ? 4.13 : 4.3
        supports.push([r, center.y + size.y * 0.5])
        assert.ok(
          top && center.y + size.y * 0.5 >= expected - 0.005,
          'detached fitting: ' + [r, center.y, size.y],
        )
      }
    }
  })
  assert.equal(supports.length, 40)
})

test('full size pillar jackets have 3.79 m circumference and a clear face towards the lamp', () => {
  for (const [x, z] of diamorColumns) {
    const center = point(0, 0, 2.218)
    const hits = new T.Raycaster(
      center,
      new T.Vector3(x + 4, 0, z - 249.8).normalize(),
      6.67,
      9.5,
    ).intersectObject(plaza)
    assert.ok(hits.length)
    const d = 8.85 - hits[0].distance
    assert.ok(Math.abs(2 * Math.PI * d - 3.79) < 0.045, [x, z, d])
  }
})
