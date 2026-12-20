import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { inRing } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import ways from '../../../public/stations/osaka/walkways.json' with { type: 'json' }
import street from '../../../public/stations/osaka/street.json' with { type: 'json' }
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const decks = ['w610936151', 'w610936152', 'w610936153', 'w610936154', 'w610936155', 'w1316299602']
const paths = decks.map((id) => ways.paths.find((p) => p.id === id))

test('Hanshin has a public passage under the occupied floors, not a single block across the street', async () => {
  const { hanshin } = await import('../../../src/stations/osaka/districts/south/hanshinLayout.ts')
  for (const [id, y] of Object.entries({ shokusai: 0, southTerrace: 0, hanshinDeck: 6 })) {
    const target = w.places.find((p) => p.id === id)
    assert.equal(target?.y, y, id)
    assert.equal(w.walkY(target.x, y, target.z, 0.55), y, id)
    assert.ok(!w.paid(target))
  }
  assert.equal(w.walkY(135, 0, 250), undefined)
  assert.equal(w.walkY(126.35, 6, 250), undefined, 'fragrance display is solid')
  for (const x of [130, 132.6, 139.7, 143.7]) assert.equal(w.walkY(x, 6, 250, 0.46), 6)
  for (const z of [242.7, 257.9])
    for (let x = 121; x < 154; x += 0.32)
      assert.equal(w.walkY(x, 0, z, 0.36), 0, 'underpass at ' + x + ',' + z)
  assert.ok(hanshin.ramps.some((r) => r.to.y === 6 && r.from.z > 265))
  assert.ok(hanshin.ramps.some((r) => r.from.y === -6 && r.to.y === 0))
})

test('Hanshin eastern 2F balcony follows the curve of Midosuji as far as South Terrace', () => {
  for (const path of [
    ...paths,
    {
      id: 'south make-up entrance',
      points: [
        [163.85, 285.27],
        [154, 286],
        [141, 286],
      ],
    },
    {
      id: 'southern landing',
      points: [
        [165.8, 318.4],
        [154, 319.12],
        [153.4, 311.5],
        [143, 310],
      ],
    },
  ])
    for (let i = 1; i < path.points.length; i++) {
      const [x, z] = path.points[i - 1],
        [X, Z] = path.points[i]
      for (let j = 0; j <= 25; j++) {
        const a = x + ((X - x) * j) / 25,
          c = z + ((Z - z) * j) / 25
        assert.ok(Math.abs(w.walkY(a, 6, c, 0.39) - 6) < 0.001, [path.id, a, c].join(','))
      }
    }
})

test('The department store, elevated hall and glass office crown follow the actual south building', async () => {
  const { towerBase, hanshinRows } = await import('../../../src/stations/osaka/districts/south/hanshinLayout.ts')
  const { hanshinDistrict } = await import('../../../src/stations/osaka/districts/south/hanshin.ts')
  const tower = street.sites.find((f) => f.id === 'w502411898')
  for (const [label, y] of [
    ['Ringtons', 0],
    ['シェイクシャック', 0],
    ['五十鈴茶屋', 0],
    ['TWG Tea', 0],
    ['金子眼鏡店', 6],
    ['M・A・C', 6],
  ]) {
    assert.ok(
      hanshinRows.some((b) => b.y === y && b.stores.some((s) => s[0] === label)),
      label,
    )
  }
  let total = 0,
    miss = 0
  for (let x = 17; x < 173; x++)
    for (let z = 183; z < 344; z++) {
      const ref = inRing(tower.points, x, z),
        site = inRing(towerBase, x, z)
      if (ref) total++
      if (ref !== site) miss++
    }
  assert.ok(miss / total < 0.05)
  const scene = new T.Scene()
  const tick = hanshinDistrict(scene)
  scene.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(scene.getObjectByName('Osaka Umeda Twin Towers South'))
  assert.ok(Math.abs(box.max.y - tower.height) < 0.1)
  const cast = (x, y, z, dx, dy, dz, len = Math.hypot(dx, dy, dz)) =>
    new T.Raycaster(new T.Vector3(x, y, z), new T.Vector3(dx, dy, dz).normalize(), 0, len).intersectObject(
      scene,
    )
  for (const z of [242.7, 250.1, 257.9]) {
    for (const y of [1.65, 4.4])
      assert.equal(cast(117, y, z, 46, 0, 0).length, 0, 'road obstruction ' + [y, z])
  }
  for (const r of w.ramps.filter(
    (r) => r.from.x > 12 && r.from.x < 176 && r.from.z > 177 && r.from.z < 341,
  )) {
    for (const t of [-0.76, 0, 0.76])
      for (const y of [0.56, 1.7]) {
        const hit = cast(
          r.from.x + t * r.dz * r.w,
          r.from.y + y,
          r.from.z - t * r.dx * r.w,
          r.dx * r.length,
          6,
          r.dz * r.length,
        )
        assert.equal(hit.length, 0, JSON.stringify([r.from, hit[0]?.point]))
      }
  }
  for (const path of paths)
    for (let i = 1; i < path.points.length; i++) {
      const [x, z] = path.points[i - 1],
        [X, Z] = path.points[i]
      for (const y of [6.75, 7.59]) {
        const hit = cast(x, y, z, X - x, 0, Z - z)
        assert.equal(hit.length, 0, JSON.stringify([path.id, hit[0]?.point]))
      }
    }
  for (const [x, z] of [
    [146, 231],
    [155, 262],
    [163, 300],
  ]) {
    const soffit = cast(x, 7.6, z, 0, 1, 0, 4.21).find((h) => !h.object.material.transparent)
    assert.ok(soffit, 'exposed top of balcony ' + [x, z])
  }
  for (const z of [194.06, 196.3, 198.53]) {
    const face = cast(94.27, 3.46, z, 1, 0, 0, 5.2)[0]
    assert.ok(face && Math.abs(face.point.x - 99.17) < 0.05, JSON.stringify([z, face?.point]))
  }
  assert.ok(cast(64, 37, 150, 0, 0, 96).length > 1, 'missing fins or upper glazing')
  assert.ok(cast(80, 110, 145, 0, 0, 110).length > 0, 'office floor missing')
  tick({ x: 136, y: -12, z: 273 })
  let visible = 0
  scene.traverseVisible((o) => {
    if (o.isMesh) visible++
  })
  assert.equal(visible, 0)
})
