import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { contains, localPoint } from '../../../src/core/world.ts'
import { cinemaPlan, cinemaSite, cinemaStaff } from '../../../src/stations/osaka/districts/north/cinemaLayout.ts'
import { atriumBank } from '../../../src/stations/osaka/lifts/atriumLiftLayout.ts'

// The site faces north: this half-turn maps in either direction.
const flip = (x, z) => [3.4 - x, -86.4 - z]
const blocked = (x, z, pad = 0) => cinemaPlan.fixtures.some((f) => contains(f, ...flip(x, z), pad))
const well = (x, z) => x >= -0.2 && x <= 5 && z >= -23.6 && z <= -6

test('the 11F cinema occupies one floor with a single public entrance and a clear central escalator', () => {
  assert.deepEqual(cinemaSite, { x: 3.4, z: -86.4, yaw: Math.PI })
  assert.equal(cinemaPlan.areas.length, 1)
  const [a] = cinemaPlan.areas
  assert.equal(a.y, 45)
  assert.equal(a.style, 'cinema')
  assert.deepEqual(
    [a.x0, a.z0, a.x1, a.z1].map((n) => +n.toFixed(3)),
    [-13.6, -86.4, 20.4, -57],
  )
  assert.equal(cinemaPlan.ramps.length, 0, 'the station owns the moving stair')
  for (let i = -84; i <= 84; i++) {
    const x = i / 5
    if (Math.abs(x) !== 4.6) assert.equal(blocked(x, -0.12), Math.abs(x) > 4.6)
    assert.ok(blocked(x, -29.28))
    if (Math.abs(x) <= 4.2) for (let z = 0; z > -5.9; z -= 0.1) assert.ok(!blocked(x, z, 0.35))
  }
  for (let z = -0.12; z > -29.4; z -= 0.1) for (const x of [-16.91, 16.91]) assert.ok(blocked(x, z))
  for (const f of cinemaPlan.fixtures) {
    assert.equal(f.y, 45)
    assert.ok(f.x0 > 3.6 || f.x1 < -1.6 || f.z0 > -62.8 || f.z1 < -80.4, 'escalator overlap')
  }
})

test('cinema guide and walking lanes stay in public aisles, staff stay on the service side', () => {
  const [pin] = cinemaPlan.pins
  assert.equal(pin.id, 'cinema')
  assert.equal(pin.y, 45)
  assert.equal(pin.jp, '大阪ステーションシティシネマ')
  for (const lang of ['zh-CN', 'en']) assert.ok(pin.name[lang] && pin.info[lang])
  assert.ok(!blocked(...flip(pin.x, pin.z), 0.75) && !well(...flip(pin.x, pin.z)))
  assert.ok(cinemaPlan.lanes.length)
  for (const [y, x, z, X, Z] of cinemaPlan.lanes) {
    assert.equal(y, 45)
    for (let i = 0; i <= 120; i++) {
      const [u, v] = flip(x + ((X - x) * i) / 120, z + ((Z - z) * i) / 120)
      assert.ok(!well(u, v) && !blocked(u, v, 0.6), [u, v].join())
    }
  }
  assert.ok(cinemaStaff.some((p) => p.role === 'food') && cinemaStaff.some((p) => p.role === 'retail'))
  for (const p of cinemaStaff) {
    assert.equal(p.y, 45)
    assert.ok(blocked(...flip(p.x, p.z)))
  }
})

const text = []
const ctx = new Proxy({}, { get: (_, k) => (k === 'fillText' ? (s) => text.push(s) : () => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { cinemaHall } = await import('../../../src/stations/osaka/districts/north/cinema.ts')
const scene = new Scene(),
  update = cinemaHall(scene)
const hall = scene.getObjectByName('cinema')
scene.updateMatrixWorld(true)
function ray(x, y, z, dx, dy, dz, length) {
  const [X, Z] = flip(x, z)
  return new Raycaster(new Vector3(X, y + 45, Z), new Vector3(-dx, dy, -dz), 0, length).intersectObject(hall)
}

test('the cinema has a solid roof and lintel, open foyer, and physical barriers at the paid doors', () => {
  for (const x of [-4.59, -2, 0, 2.4, 4.59]) {
    for (const h of [0.18, 1.5, 2.21]) assert.equal(ray(x, h, 0.4, 0, 0, -1, 6.3).length, 0)
    assert.ok(ray(x, 4.19, 0.4, 0, 0, -1, 1).length)
  }
  for (const x of [-14, -5, 2.4, 8, 15])
    for (const z of [-1, -14, -27]) {
      const hit = ray(x, 5.66, z, 0, -1, 0, 1)[0]
      assert.ok(hit && !hit.object.material.transparent)
    }
  for (const d of [-1, 1]) {
    assert.ok(ray(d * 16.45, 1.82, -0.381, d, 0, 0, 0.7).length, 'daylight gap at facade return')
  }
  for (const x of [-3.17, 0.5, 4.19]) {
    assert.ok(blocked(x, -25.9))
    assert.ok(ray(x, 0.87, -24.5, 0, 0, -1, 1.9).length, 'missing ticket barrier')
  }
})

test('physical sales counters, kiosk screens and drink dispensers face the public aisles', () => {
  for (const [x, z, dir, h] of [
    [-5.9, -8.5, -1, 0.8],
    [-5.9, -17.32, -1, 0.8],
    [-2.69, -17.4, -1, 1.31],
    [14.9, -4.7, 1, 1.31],
    [14.44, -19.69, 1, 1.25],
  ]) {
    assert.ok(!blocked(x, z, 0.4))
    assert.ok(blocked(x + dir * 1.21, z))
    assert.ok(ray(x, h, z, dir, 0, 0, 1.65).length, [x, z].join())
  }
  for (const word of [
    '大阪ステーションシティシネマ',
    'チケット',
    'インターネット発券機',
    'ポップコーン',
    'ドリンクバー',
    'グッズ',
    '入場口',
    '1',
    '4',
    '5',
    '12',
  ])
    assert.ok(text.includes(word), word)
  assert.ok(text.every((s) => !/[¥￥]|[0-9]円|\d{1,2}:\d{2}/.test(s)))
})

test('the east lift aisle is open to the north foyer, not the service block to the south', () => {
  const overlap = cinemaPlan.fixtures.filter(
    (f) =>
      f.x1 > atriumBank.x - atriumBank.depth / 2 + 0.001 &&
      f.x0 < atriumBank.x + atriumBank.depth / 2 - 0.001 &&
      f.z1 > atriumBank.z - atriumBank.width / 2 + 0.001 &&
      f.z0 < atriumBank.z + atriumBank.width / 2 - 0.001,
  )
  assert.equal(overlap.length, 1, 'nothing except the shaft itself may occupy the bank')
  for (const x of [-16.05, -15.65, -15.12]) {
    for (const h of [0.18, 1.5, 2.15]) {
      assert.equal(ray(x, h, -13.6, 0, 0, 1, 11.5).length, 0)
      assert.ok(ray(x, h, -13.6, 0, 0, -1, 1.35).length)
    }
  }
  assert.equal(ray(-15.65, 1.5, -1.6, 1, 0, 0, 8).length, 0)
})

test('merchandise is on both faces of the freestanding racks and on the back wall behind the till', () => {
  for (const x of [-14.44, -8.91]) {
    for (const d of [-1, 1]) {
      const hits = ray(x, 0.85, -23.41 + d, 0, 0, -d, 1)
      assert.ok(
        hits.some((hit) => hit.object.material.alphaTest),
        'missing printed stock',
      )
    }
  }
  assert.ok(ray(-12.43, 0.87, -24.9, 0, 0, -1, 1).length)
  assert.ok(ray(-11.05, 1.72, -27.16, 0, 0, -1, 1.7).some((hit) => hit.object.material.alphaTest))
  const stockTops = new Set()
  for (let j = -4; j <= 4; j++) {
    const hit = ray(-8.91 + j * 0.328, 1.44, -23.18, 0, -1, 0, 0.4)[0]
    assert.ok(hit)
    stockTops.add(Math.round(100 * hit.point.y))
  }
  assert.ok(stockTops.size > 2, 'the shelf has only identical cartons')
})

test('staff fit behind their counters, with clear sightlines across the counter', () => {
  for (const { x, y, z, yaw } of cinemaStaff) {
    for (const dx of [-0.31, 0, 0.31])
      for (const dz of [-0.26, 0.26]) {
        const [X, Z] = localPoint(x, z, yaw, dx, dz)
        const hits = new Raycaster(
          new Vector3(X, y + 0.04, Z),
          new Vector3(0, 1, 0),
          0,
          1.93,
        ).intersectObject(hall)
        assert.equal(hits.length, 0, JSON.stringify(hits[0]?.point))
      }
    const eye = new Vector3(x, y + 1.48, z),
      front = new Vector3(Math.sin(yaw), 0, Math.cos(yaw))
    const hits = new Raycaster(eye, front, 0, 2.23).intersectObject(hall)
    assert.ok(!hits.some((hit) => !hit.object.material.transparent))
  }
})

test('cinema batches fit the footprint and leave the entire escalator well empty', () => {
  const box = new Box3(),
    m = new Matrix4(),
    materials = new Set()
  let draws = 0
  hall.traverse((mesh) => {
    if (!mesh.isMesh) return
    draws++
    materials.add(mesh.material)
    assert.ok(mesh.isInstancedMesh)
    mesh.geometry.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      box.copy(mesh.geometry.boundingBox).applyMatrix4(m)
      const { min, max } = box
      assert.ok(
        min.x > -17.01 && max.x < 17.01 && min.z > -29.41 && max.z < 0.01 && min.y > -0.01 && max.y < 5.21,
        JSON.stringify(box),
      )
      if (mesh.material.alphaTest || min.y > 4.56) continue
      assert.ok(min.x > 5 || max.x < -0.2 || min.z > -6 || max.z < -23.6, JSON.stringify(box))
      if (max.y < 0.07 || min.y > 2.1) continue
      assert.ok(blocked((min.x + max.x) / 2, (min.z + max.z) / 2, 0.24), JSON.stringify(box))
    }
  })
  assert.ok(draws < 40 && materials.size < 15, [draws, materials.size].join())
  for (const { map } of materials) if (map) assert.ok(map.image.width <= 4096 && map.image.height <= 4096)
})

test('lobby screen uploads stop away from the cinema; roof and facade persist at middle distance', () => {
  const [p] = cinemaPlan.pins
  update(0, p)
  const maps = []
  hall.traverseVisible((o) => {
    if (o.material?.map) maps.push(o.material.map)
  })
  const revisions = maps.map((m) => m.version)
  update(21, p)
  assert.ok(maps.some((m, i) => m.version > revisions[i]))
  const hidden = maps.map((m) => m.version)
  update(42, { ...p, y: 38, x: 78 })
  assert.ok(hall.visible)
  update(63, { ...p, y: 37.8 })
  assert.ok(!hall.visible)
  update(84, { ...p, x: 157 })
  assert.ok(!hall.visible)
  assert.deepEqual(
    maps.map((m) => m.version),
    hidden,
  )
})
