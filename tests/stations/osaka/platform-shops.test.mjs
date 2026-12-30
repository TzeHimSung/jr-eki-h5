import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import * as w from '../../../src/stations/osaka/world.ts'
import * as plan from '../../../src/stations/osaka/station/jrStandsLayout.ts'
import { localPoint } from '../../../src/core/world.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { atDestination } from '../../../src/core/map.ts'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const [heart, bento] = plan.platformShops
const pin = (id) => w.places.find((p) => p.id === id)
function at(s, u, v) {
  const [x, z] = localPoint(s.x, s.z, s.yaw, u, v)
  return { x, z, y: s.y }
}
const ids = ['platformHeart11', 'platformHeart11Till', 'platformHeart11Cold', 'platformHeart11Snacks', 'bento11']

test('Platform 11 has one walk-in Heart-in west of stair 17 and one closed sales counter between 18 and 19', () => {
  const stops = ids.map((id) => {
    const p = pin(id)
    assert.ok(p?.arrival, id)
    assert.ok(w.paid(p) && p.y === 6, id)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.355), p.y, id)
    assert.equal(w.zone(p), p)
    assert.ok(atDestination(w, p, p))
    assert.ok(!atDestination(w, { ...p, y: 3 }, p))
    return p
  })
  const [west, east] = plan.platformHeart.doors
  for (const p of stops.slice(0, -1)) for (const q of stops) if (p !== q) assert.ok(!atDestination(w, q, p), p.id)
  assert.ok(pin('waitingRoom11').x < heart.x && heart.x < w.mezzanineBanks.get(17)[0].to.x)
  assert.ok(bento.x > w.mezzanineBanks.get(18)[0].to.x && bento.x < w.mezzanineBanks.get(19)[0].to.x)
  // The existing platform column is just beyond the east approach.
  for (const a of [west, east])
    for (let v = 0.74; v >= -1.75; v -= 0.084) {
      const p = at(heart, a.x, v)
      assert.equal(w.walkY(p.x, p.y, p.z, 0.334), p.y, [a.x, v].join())
    }
  for (const [s, u, v] of [
    [heart, 0, -0.29],
    [heart, 4.22, -1.33],
    [heart, 0, -2.95],
    [bento, 1.22, -0.71],
    [bento, -0.47, -0.25],
  ]) {
    const p = at(s, u, v)
    assert.equal(w.walkY(p.x, 6, p.z, 0.073), undefined)
    assert.ok(!atDestination(w, p, pin(s === heart ? 'platformHeart11' : 'bento11')))
  }
  for (const shift of [-1.7, -0.9, 0, 0.95, 1.71])
    assert.ok(!atDestination(w, at(heart, shift, 0.44), pin('platformHeart11')))
  assert.equal(w.zone(at(heart, 0, 0.66)).id, 'track11')
})

test('The promotional stand is between clear ways in, with sealed windows and a double-aspect glass bento case', async () => {
  const { jrStands } = await import('../../../src/stations/osaka/station/jrStands.ts')
  const scene = new T.Group(),
    show = jrStands(scene)
  show(heart)
  scene.updateMatrixWorld(true)
  const root = scene.getObjectByName('Platform 11 shops')
  function ray(s, u, y, depth = 1.32) {
    const p = at(s, u, 0.576)
    return new T.Raycaster(
      new T.Vector3(p.x, p.y + y, p.z),
      new T.Vector3(-Math.sin(s.yaw), 0, -Math.cos(s.yaw)),
      0,
      depth,
    ).intersectObject(root, true)
  }
  for (const a of plan.platformHeart.doors)
    for (const h of [0.69, 1.32, 1.842]) assert.equal(ray(heart, a.x, h, 2.184).length, 0, 'open aisle ' + [a.x, h])
  assert.ok(ray(heart, 0, 0.89, 1.292).length > 0)
  for (const u of [-3.75, 3.55])
    assert.ok(
      ray(heart, u, 1.276).some((h) => h.object.material.userData.glazing),
      'shop window',
    )
  const front = ray(bento, -1.18, 0.685).find((h) => h.object.material.userData.glazing)
  const corner = ray(bento, 1.378, 0.685, 1.865).find((h) => h.object.material.userData.glazing)
  assert.ok(front && corner, 'both cases have glass')
  assert.ok(corner.distance > front.distance + 0.24, 'east case angles back towards stockroom')
  assert.equal(plan.platformShopStaff.length, 2)
  for (const s of plan.platformShopStaff) {
    assert.ok(
      w.staff.some((f) => f.x === s.x && f.z === s.z && f.y === 6),
      s.role,
    )
    const body = new T.Raycaster(new T.Vector3(s.x, 6.05, s.z), new T.Vector3(0, 1, 0), 0, 1.795)
    assert.equal(body.intersectObject(root, true).length, 0, s.role)
  }
})

test('Both shops connect on foot to the existing platform amenities without a trip off the island', async (t) => {
  const guide = await makeGuide(w, async (url) => gunzipSync(readFileSync('public/stations/osaka/' + url)))
  t.after(guide.dispose)
  for (const id of ids) {
    const p = pin(id)
    assert.ok(p, id)
    for (const key of ['waitingRoom11', 'vendor_11_1_1', 'publicPhone11', 'track11', 'bento11']) {
      if (id === key) continue
      const q = pin(key)
      for (const route of [guide(p)(q), guide(q)(p)])
        assert.ok(route.length && route.every((a) => w.paid(a) && a.y === 6), [id, key].join())
    }
  }
})
