import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { walkY } from '../../../src/stations/osaka/world.ts'
import { localPoint, rampPoint } from '../../../src/core/world.ts'
import { bays, display, lockerRun, chinaPod } from '../../../src/stations/osaka/districts/underground/diamorWestLayout.ts'
import { eastPavement, d33 } from '../../../src/stations/osaka/districts/underground/diamorLayout.ts'
const ink = new Set()
const ctx = new Proxy({ fillText: (t) => ink.add(t) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { arcades } = await import('../../../src/stations/osaka/districts/underground/underground.ts')
const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
const scene = new T.Scene()
const retail = arcades(scene),
  signs = wayfinding(scene),
  main = halls(scene),
  traffic = transport(scene)
delete globalThis.document
const shop = scene.getObjectByName('CocoLe by le-noble'),
  lobby = scene.getObjectByName('Diamor west branch'),
  pop = scene.getObjectByName('DIAMOR and.')
const pt = (x, y, z) => new T.Vector3(x, y - 6, z)
const at = (p, u, y, v) => {
  const [x, z] = localPoint(p.x, p.z, p.yaw, u, v)
  return pt(x, y, z)
}
const front = (u, h, v) => {
  const [x, z] = eastPavement(u, v)
  return pt(x, h, z)
}
function visit(p) {
  signs(p)
  main(0, p)
  retail(0, p)
  traffic(0, p)
  scene.updateMatrixWorld(true)
}
function ray(a, b, g = scene) {
  const meshes = []
  g.traverseVisible((m) => {
    if (m.isMesh) meshes.push(m)
  })
  const d = b.clone().sub(a)
  return new T.Raycaster(a, d.clone().normalize(), 0, d.length()).intersectObjects(meshes, false)[0]
}
test('CocoLe has front lettering, arched decorated china, a laid table, and a clear walk through the entrance', () => {
  visit(pt(-19.4, 0, 255.14))
  assert.ok(shop?.visible)
  for (const title of ['CocoLe', 'by le-noble']) assert.ok(ink.has(title), title)
  const sign = ray(pt(-19.855, 3.146, 258.682), pt(-19.855, 3.146, 256.482), shop)
  assert.ok(sign?.object.material.map?.isCanvasTexture)
  for (const b of bays) {
    const plate = ray(at(b, 0, 2.325, 0.483), at(b, 0, 2.325, -0.466), shop)
    assert.ok(plate, b.x)
  }
  for (const x of [-0.625, 0.625])
    for (const v of [-0.325, 0.325]) {
      const setting = ray(
        pt(display.x + x, 1.333, display.z + v),
        pt(display.x + x, 0.812, display.z + v),
        shop,
      )
      assert.ok(setting && setting.point.y > -5.187, 'dishes ' + [x, v])
    }
  const tier = ray(pt(chinaPod.x, 1.55, chinaPod.z), pt(chinaPod.x, 0.71, chinaPod.z), shop)
  assert.ok(tier)
  for (const h of [0.227, 0.841, 1.591, 2.081]) {
    for (const x of [-19.608, -19.223, -18.576]) {
      const hit = ray(pt(x, h, 259.113), pt(x, h, 252.787))
      assert.ok(!hit, JSON.stringify(hit?.point))
    }
    const cross = ray(pt(-22.437, h, 253.118), pt(-16.481, h, 253.118))
    assert.ok(!cross, JSON.stringify(cross?.point))
  }
})

test('a luggage bank faces the D-31 path on the bevel, without locking the pedestrian out of the service lobby', () => {
  visit(pt(-37, 0, 253.2))
  assert.ok(lobby.visible)
  for (const s of ['pikuraku PORTER', 'コインロッカー', 'トイレ', '授乳室', 'バリアフリートイレ'])
    assert.ok(ink.has(s), s)
  for (const u of [-1.971, -0.776, 0.322, 1.733]) {
    const d = ray(at(lockerRun, u, 1.306, 1.808), at(lockerRun, u, 1.306, -0.412), lobby)
    assert.ok(d && d.distance > 1.62 && d.distance < 1.963, JSON.stringify([u, d?.distance]))
  }
  for (const x of [-38, -37.1, -36.1]) {
    for (const y of [0.227, 1.52, 2.13]) {
      const hit = ray(pt(x, y, 255.33), pt(x, y, 249.234))
      assert.ok(!hit, JSON.stringify(hit?.point))
    }
    const drop = ray(pt(x, 2.41, 250.93), pt(x, 4.25, 250.93), lobby)
    assert.ok(drop && drop.point.y > -3.4)
  }
  const corridor = ray(pt(-42.658, 1.651, 254.72), pt(-30.174, 1.651, 255.767))
  assert.ok(!corridor, JSON.stringify(corridor?.point))
})

test('the small-wallet popup returns around both faces in front of the back of D-33', () => {
  visit(front(0.98, 0, -4.53))
  assert.ok(pop?.visible)
  for (const name of ['DIAMOR and.', '小さいふ。', 'クアトロガッツ', '12.8 - 12.27'])
    assert.ok(ink.has(name), name)
  for (const u of [-0.775, 1.185, 3.601, 5.19]) {
    const view = ray(front(u, 1.348, -5.878), front(u, 1.348, -2.517), pop)
    assert.ok(view?.object.material.transparent)
  }
  const side = ray(front(9, 1.348, -0.31), front(5.391, 1.348, -0.31), pop)
  assert.ok(side?.object.material.transparent)
  const floor = (u, v, h) => {
    const q = rampPoint(d33, v, u)
    return new T.Vector3(q.x, q.y + h, q.z)
  }
  for (const h of [0.407, 1.37, 1.833]) {
    const item = ray(floor(0.561, 0, h), floor(0.561, d33.length, h), pop)
    assert.ok(!item)
  }
  visit(pt(152, 0, 30))
  assert.ok(!pop.visible && !shop.visible && !lobby.visible)
})

test('the guide bands turn from the two west exits onto the existing strips, outside the plaza mosaic', () => {
  visit(pt(-14, 0, 252))
  const trails = [
    [
      [-2.759, 234.798],
      [-2.759, 237.257],
      [-11.16, 238.62],
      [-20.483, 241.353],
      [-23.508, 241.286],
      [-24.082, 240.378],
      [-23.666, 239.957],
    ],
    [
      [-13.869, 259.07],
      [-9.431, 259.07],
      [-14.85125925926477, 269.4154006887397],
    ],
  ]
  for (const line of trails)
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [X, Z] = line[i]
      for (let j = 0; j < 35; j++) {
        const t = (j + 0.5) / 35,
          u = x + t * (X - x),
          v = z + t * (Z - z)
        const hit = ray(pt(u, 0.189, v), pt(u, 0.006, v), lobby)
        assert.ok(hit && hit.point.y > -5.981, [u, v])
        assert.equal(walkY(u, -6, v, 0.451), -6)
        assert.ok(Math.hypot(u + 4, v - 249.8) > 9.21)
      }
    }
})

test('the two ends of the café back wall cannot be seen or walked through and the old service spur closes beside D-33', () => {
  visit(pt(-31, 0, 255))
  for (const x of [-31.846, -31.3, -30.811]) {
    for (const h of [0.261, 1.66, 2.843]) {
      assert.ok(ray(pt(x, h, 254.339), pt(x, h, 252.753), lobby))
      assert.ok(ray(pt(x, h, 240.765), pt(x, h, 242.532), lobby))
    }
  }
  for (const u of [-10.72, -7.51, -4.887, -2.32]) {
    for (const h of [0.578, 1.712, 2.482]) {
      assert.ok(ray(front(u, h, -4.16), front(u, h, -1.877), lobby))
      const [x, z] = eastPavement(u, 0)
      assert.equal(walkY(x, -6, z), undefined)
    }
  }
})
test('the jambs and handles remain outside the walking capsule at each private door', () => {
  visit(pt(-37, 0, 250.5))
  for (const x of [-38.418, -36.004]) {
    for (const d of [-0.46, 0, 0.46]) assert.equal(walkY(x + d, -6, 248.258), undefined)
  }
  for (const [x, z] of [
    [-39.267, 249.28],
    [-34.933, 250.207],
  ])
    assert.equal(walkY(x, -6, z), undefined)
})
