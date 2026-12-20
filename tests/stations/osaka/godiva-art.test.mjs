import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { localPoint } from '../../../src/core/world.ts'
import { cafeAxis, settings, pairs, rightWall, orderDesk } from '../../../src/stations/osaka/districts/underground/godivaLayout.ts'
const ink = new Set()
const ctx = new Proxy({ fillText: (s) => ink.add(String(s)) }, { get: (obj, k) => obj[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { parquet } = await import('../../../src/stations/osaka/districts/underground/godiva.ts')
const { arcades } = await import('../../../src/stations/osaka/districts/underground/underground.ts')
const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
const scene = new T.Scene(),
  shop = arcades(scene),
  walls = halls(scene),
  roof = wayfinding(scene)
delete globalThis.document
const cafe = scene.getObjectByName('GODIVA café DIAMOR OSAKA')
function visit(p) {
  shop(0, p)
  walls(0, p)
  roof(p)
  scene.updateMatrixWorld(true)
}
function at(u, h, v) {
  const [x, z] = localPoint(cafeAxis.x, cafeAxis.z, cafeAxis.yaw, u, v)
  return new T.Vector3(x, h - 6, z)
}
const on = (p, u, h, v) => {
  const [x, z] = localPoint(p.x, p.z, p.yaw, u, v)
  return at(x, h, z)
}
function ray(a, b, root = cafe) {
  const meshes = []
  root.traverseVisible((m) => {
    if (m.isMesh) meshes.push(m)
  })
  const d = b.clone().sub(a)
  return new T.Raycaster(a, d.clone().normalize(), 0, d.length()).intersectObjects(meshes, false)[0]
}
test('the rotunda opens into the café, readable on its projecting signs, with coverage from threshold to rear wall', () => {
  visit(at(0, 0, 2.19))
  assert.ok(cafe?.visible)
  for (const s of [
    'GODIVA',
    'café',
    'DIAMOR OSAKA',
    'ショコリキサー',
    'カフェラテ',
    'ティラミス',
    'イートイン',
  ])
    assert.ok(ink.has(s), s)
  const title = ray(at(0, 3.145, 3.86), at(0, 3.145, -0.076))
  assert.ok(title?.object.material.map?.isCanvasTexture, 'white café wordmark')
  for (const u of [-1.064, 0, 1.032]) {
    for (const h of [0.201, 1.031, 1.69, 2.13]) {
      const sight = ray(at(u, h, 2.271), at(u, h, -1.914), scene)
      assert.ok(!sight, JSON.stringify(sight?.point))
    }
  }
  for (const [u, v] of [
    [0.04, -1.836],
    [0.425, -3.826],
    [-0.721, -6.767],
    [1.308, -11.242],
    [0.47, -12.733],
  ]) {
    const floor = ray(at(u, 0.14, v), at(u, 0.003, v))
    assert.ok(floor?.object.material.map?.isCanvasTexture, 'herringbone floor ' + [u, v])
    const overhead = ray(at(u, 2.4, v), at(u, 4.16, v))
    assert.ok(overhead && overhead.point.y < -1.97, 'ceiling ' + [u, v])
  }
  visit(at(154, 0, 13))
  assert.ok(!cafe.visible)
})
test('all 44 settings have wooden or upholstered seats and their tables hold food, not a cardboard seating graphic', () => {
  visit(at(0.29, 0, -7))
  assert.ok(cafe)
  for (const [i, p] of settings.entries()) {
    const seat = ray(at(p.x, 1.12, p.z), at(p.x, 0.287, p.z))
    assert.ok(seat && seat.point.y > -5.61 && seat.point.y < -5.43, JSON.stringify([i, p, seat?.point]))
    if (p.power) {
      const bar = ray(on(p, 0, 1.35, 0.593), on(p, 0, 0.38, 0.593))
      assert.ok(bar && bar.point.y > -5.29, 'powered counter ' + i)
    }
  }
  let served = 0
  for (const p of pairs) {
    const table = ray(on(p, 0, 1.348, 0), on(p, 0, 0.427, 0))
    assert.ok(table && table.point.y > -5.31, JSON.stringify(p))
    const cup = ray(on(p, -0.146, 1.119, 0.138), on(p, -0.146, 0.76, 0.138))
    if (cup) served++
  }
  assert.ok(served >= 4)
})
test('the north return gives a real view through glass into the lit chocolate kitchen', () => {
  visit(on(rightWall, 5.31, 0, 1.05))
  const pane = ray(on(rightWall, 5.021, 1.493, 1.872), on(rightWall, 5.021, 1.493, -1.2))
  assert.ok(pane?.object.material.transparent)
  const food = ray(on(rightWall, 4.973, 1.31, -0.348), on(rightWall, 4.973, 0.461, -0.348))
  assert.ok(food)
  const top = ray(on(orderDesk, 2.26, 1.683, -0.421), on(orderDesk, 2.26, 0.633, -0.421))
  assert.ok(top && top.object.material.transparent)
})
test('occupied table projections stay outside the entrance, the slanted banquette aisle and the way round the counter', () => {
  visit(at(0.152, 0, -5.812))
  for (const h of [0.26, 0.67, 1.235, 1.492, 2.013]) {
    for (const row of [
      [0.056, 0, 0.056, -7.099],
      [-1.014, -5.11, -2.39, -13.092],
      [1.262, -6.499, 1.26, -13],
      [4.644, -13.263, -3.611, -13.263],
    ]) {
      const [x, z, X, Z] = row
      const object = ray(at(x, h, z), at(X, h, Z), scene)
      assert.ok(!object, JSON.stringify([h, row, object?.point]))
    }
  }
})

test('the repeating herringbone has a plank in every cell, including across both texture seams', () => {
  const cells = new Uint8Array(16 * 16)
  for (const { x, z, turn } of parquet()) {
    for (let j = 0; j < 4; j++) {
      const u = x + (turn ? -1 : j),
        v = z + (turn ? j : 0)
      if (u >= 0 && u < 16 && v >= 0 && v < 16) cells[v * 16 + u]++
    }
  }
  assert.ok(cells.every((n) => n === 1))
})

test('the west exit is signed before the turn around the shop, not through the café', () => {
  const q = scene.getObjectByName('Diamor west branch')
  visit(new T.Vector3(-14.8, -6, 259.43))
  assert.ok(q?.visible)
  for (const word of ['D-31', 'U3', '大阪（伊丹）空港バス', '円形広場']) assert.ok(ink.has(word), word)
  const near = ray(new T.Vector3(-11.6, -2.931, 259.02), new T.Vector3(-21, -2.931, 259.02), q)
  assert.ok(near?.object.material.map?.isCanvasTexture)
  for (const u of [-31, -26, -22, -19]) {
    const v = u < -22 ? 259.07 + (u + 22) * 0.378 : 259.07
    const strip = ray(new T.Vector3(u, -5.65, v), new T.Vector3(u, -5.997, v), q)
    assert.ok(strip && strip.point.y > -5.98, [u, v])
  }
})

test('the entrance lintel, service window head and pickup return have no daylight slits', () => {
  visit(at(0, 0, -4.65))
  const holes = []
  for (const x of [-1.911, 1.908])
    for (const y of [2.703, 2.719, 2.746]) {
      if (!ray(at(x, y, -0.23), at(x, y, 0.277))) holes.push(['jamb', x, y])
    }
  for (const y of [2.811, 2.819, 2.827]) {
    if (!ray(on(rightWall, 5.114, y, 0.222), on(rightWall, 5.114, y, -0.214))) holes.push(['window', y])
  }
  for (const x of [5.721, 5.748, 5.764, 5.786]) {
    if (!ray(at(x, 1.556, -10.927), at(x, 1.556, -10.654))) holes.push(['back', x])
  }
  assert.deepEqual(holes, [])
})

test('the entire printed menu including the heading hangs below the kitchen bulkhead',()=>{
  visit(at(0,0,-6.895))
  const prints=[]
  for(let j=0;j<140;j++) {
    const h=2+j*.01
    const hit=ray(on(orderDesk,-.118,h,-.681),on(orderDesk,-.118,h,-.742))
    if(hit?.object.material.map?.isCanvasTexture)prints.push(h)
  }
  assert.ok(prints.length>73 && Math.max(...prints)<2.997,[Math.min(...prints),Math.max(...prints)])
})
