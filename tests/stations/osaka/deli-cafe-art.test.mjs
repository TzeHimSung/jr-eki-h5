import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3, Raycaster } from 'three'
import { localPoint, rampPoint } from '../../../src/core/world.ts'
import {
  cafeGlass,
  cafeDoor,
  deli,
  bakery,
  cafeSeats,
  cafeStaff,
  deliStair,
  bakeTable,
} from '../../../src/stations/osaka/station/eastCourtLayout.ts'
const words = new Set()
const ctx = new Proxy({ fillText: (s) => words.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
const scene = new Scene()
const tick = halls(scene)
const cafe = scene.getObjectByName('DELI CAFE Kitchen Osaka mido')
function update(u, v, y = 0) {
  const [x, z] = bakery.point(u, v)
  tick(1, { x, y, z })
  scene.updateMatrixWorld(true)
}
function rays(x, y, z, d, far, origin = cafe) {
  return new Raycaster(new Vector3(x, y, z), new Vector3(...d), 0, far)
    .intersectObject(origin)
    .filter((i) => !i.object.material.transparent)
}

test('The cafe looks out on the gate and its shop door retracts at the threshold', () => {
  assert.ok(cafe)
  update(cafeDoor, 8)
  const [x, z] = bakery.point(cafeDoor, 2.2)
  const plate = rays(x, 3.26, z, [1, 0, 0], 2.5)[0]
  assert.ok(plate?.object.material.map?.isCanvasTexture)
  for (const edge of [-0.031, 0.031]) assert.ok(rays(x, 1.28, z + edge, [1, 0, 0], 2.71).length)
  update(cafeDoor, 1.73)
  for (const h of [0.49, 1.28, 1.75, 2.01])
    for (const u of [-1, -0.031, 0, 0.031, 1])
      assert.equal(rays(x, h, z + u, [1, 0, 0], 4.31).length, 0, [u, h])
  for (const label of [
    'DELI CAFE',
    'BAKERY',
    '練乳ブール',
    'クリームチーズ',
    'パスタ',
    '返却口',
    '2F',
    '喫煙ブース',
  ])
    assert.ok(words.has(label), label)
  update(1, -8.5, 3)
  assert.ok(cafe.visible)
  tick(2, { x: -67, y: 0, z: -1 })
  assert.equal(cafe.visible, false)
})

test('Every table and counter is drawn on its own floor, and the bakery island has raised stock', () => {
  assert.ok(cafe)
  update(cafeDoor, -3.16)
  for (const f of [...cafeSeats, bakeTable]) {
    const [x, z] = bakery.point(...localPoint(f.x, f.z, f.yaw, 0, f.bar ? 0.32 : 0))
    const h = rays(x, f.y + 1.91, z, [0, -1, 0], 1.79)[0]?.point.y - f.y
    assert.ok(h > 0.67 && h < (f === bakeTable ? 1.82 : 1.17), JSON.stringify([f, h]))
    if (f === bakeTable) continue
    for (const side of [-1, 1]) {
      const [u, v] = f.bar
        ? [side * f.w * (0.5 - 0.5 / f.seats), -0.33]
        : [side * 0.751, f.seats === 2 ? 0 : -0.408]
      const [xx, zz] = bakery.point(...localPoint(f.x, f.z, f.yaw, u, v))
      const seat = rays(xx, f.y + 1.32, zz, [0, -1, 0], 1.31)[0]?.point.y - f.y
      assert.ok(seat > 0.41 && seat < 0.98, JSON.stringify([f, seat]))
    }
  }
  const maps = new Set()
  let count = 0,
    tri = 0
  cafe.traverse((o) => {
    if (!o.isMesh) return
    count++
    if (o.material.alphaTest > 0) maps.add(o.material.map)
    const g = o.geometry
    tri += ((g.index?.count ?? g.attributes.position.count) / 3) * (o.count ?? 1)
  })
  assert.ok(maps.size <= 4 && count < 110 && tri < 320000, JSON.stringify({ count, tri, atlases: maps.size }))
})

test('The open stair and staff positions have body clearance and a view of the counter', () => {
  assert.ok(cafe)
  update(8.86, -4.1)
  for (let i = 0; i <= 40; i++)
    for (const u of [-0.89, 0, 0.89]) {
      const p = rampPoint(deliStair, (deliStair.length * i) / 40, u)
      const hit = rays(p.x, p.y + 0.13, p.z, [0, 1, 0], 1.97, scene)[0]
      assert.ok(!hit, JSON.stringify([i, u, hit?.point]))
    }
  for (const { x, z } of cafeStaff) {
    for (const u of [-0.28, 0, 0.28])
      for (const v of [-0.26, 0, 0.26]) {
        const hit = rays(x + u, 0.046, z + v, [0, 1, 0], 1.858)[0]
        assert.ok(!hit, JSON.stringify([x, z, hit?.point]))
      }
    assert.equal(rays(x, 1.66, z, [0, 0, 1], 1.91).length, 0)
    assert.ok(rays(x, 0.56, z, [0, 0, 1], 1.92).length > 0)
  }
})

test('Both window signs can be read from the public gallery; the return towards exit 9 is not a blank wall', () => {
  update(cafeDoor, 7)
  for (const [a, c] of cafeGlass) {
    const hits = new Set()
    for (let i = 0; i < 100; i++) {
      const [x, z] = bakery.point(a + 0.1 + ((c - a - 0.2) * i) / 99, 2.81)
      for (let j = 0; j < 4; j++) {
        const first = rays(x, 2.405 - j * 0.342, z, [1, 0, 0], 3.424)[0]
        if (first?.object.material.map?.isCanvasTexture && first.distance > 3.08)
          hits.add(first.faceIndex >> 1)
      }
    }
    assert.ok(hits.size >= 8, 'unreadable light boxes: ' + hits.size)
  }
  let posters = 0
  for (let i = 0; i < 65; i++) {
    const [x, z] = bakery.point(14, -0.4 - i * 0.257)
    const front = rays(x, 1.526, z, [0, 0, -1], 2.25)[0]
    if (front?.object.material.map?.isCanvasTexture) posters++
  }
  assert.ok(posters > 13, 'missing menu cases')
})
