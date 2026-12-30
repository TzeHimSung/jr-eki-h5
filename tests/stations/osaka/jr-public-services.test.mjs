import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import * as w from '../../../src/stations/osaka/world.ts'
import { atDestination } from '../../../src/core/map.ts'
import { makeGuide } from '../../../src/core/route.ts'

const ctx = new Proxy({}, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
function place(id) {
  const p = w.places.find((p) => p.id === id)
  assert.ok(p, id)
  assert.equal(w.walkY(p.x, p.y, p.z, 0.34), p.y, id)
  assert.ok(atDestination(w, p, p), id)
  return p
}

test('The ground tactile run connects Eki Marche entrance 1 to the shop-free aisle through door 2', async () => {
  const { ekiGuidance } = await import('../../../src/stations/osaka/districts/station/ekiMarchePublic.ts')
  for (let i = 1; i < ekiGuidance.length; i++) {
    const [x, z] = ekiGuidance[i - 1],
      [X, Z] = ekiGuidance[i]
    const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.12)
    for (let j = 0; j <= n; j++) {
      const p = { x: x + ((X - x) * j) / n, z: z + ((Z - z) * j) / n, y: 0 }
      assert.equal(w.walkY(p.x, p.y, p.z, 0.38), 0)
      assert.ok(!w.paid(p))
    }
  }
})

test('The police window and P-1 are inside; A, both D faces, the hotel and taxi banks are outside', async () => {
  const paid = ['midoLockerP', 'midoRailwayPolice', 'sakuraAed']
  const outside = [
    'midoAeon',
    'midoPikuraku',
    'midoPickupDrinks',
    'midoLockerA',
    'midoNorthCash',
    'midoSouthCoins',
    'granvia1fLockers',
    'sakuraLockerF',
    'highwayLockerY',
    'midoBus',
    'taxiStand',
  ]
  for (const [letter, n] of [
    ['D', 6],
    ['E', 5],
    ['G', 2],
    ['H', 12],
  ])
    for (let i = 1; i <= n; i++) outside.push('groundLocker' + letter + i)
  for (const id of [...outside, ...paid]) {
    const p = place(id)
    assert.equal(w.paid(p), paid.includes(id), id)
    if (p.arrival) assert.equal(w.zone(p)?.id, id)
  }
  const { groundDevices } = await import('../../../src/stations/osaka/station/groundServicesLayout.ts')
  for (const m of groundDevices) {
    const p = place(m.id)
    assert.equal(w.walkY(m.x, m.y, m.z, 0.14), undefined, m.id)
    assert.ok((p.x - m.x) * Math.sin(m.yaw) + (p.z - m.z) * Math.cos(m.yaw) > 0.74, m.id)
    assert.ok(!atDestination(w, { x: 2 * m.x - p.x, y: m.y, z: 2 * m.z - p.z }, p), m.id)
  }
  for (let i = 1; i <= 6; i++) {
    const a = place('groundLockerH' + i),
      b = place('groundLockerH' + (i + 6))
    assert.ok(!atDestination(w, b, a) && !atDestination(w, a, b))
  }
  assert.ok(place('midoAeon').z > 7 && place('midoAeon').x > 131)
  assert.match(place('midoLockerP').jp, /P-1/)
})

test('Opposing H lockers share a public aisle, not a navigation stop', async (t) => {
  const guide = await makeGuide(w, async (file) => gunzipSync(await readFile('public/stations/osaka/' + file)))
  t.after(guide.dispose)
  for (let i = 2; i <= 6; i++) {
    const west = place('groundLockerH' + i)
    const east = place('groundLockerH' + (i + 5))
    for (let j = 0; j <= 20; j++) {
      const p = { x: west.x + (east.x - west.x) * j / 20, y: west.y, z: west.z }
      assert.ok(!(atDestination(w, p, west) && atDestination(w, p, east)), west.id + ' / ' + east.id)
    }
    for (const [goal, opposite] of [[west, east], [east, west]]) {
      for (const start of [w.start, opposite]) {
        const path = guide(goal)(start)
        const first = path.find((p) => atDestination(w, p, goal))
        assert.ok(first && path.every((p) => !w.paid(p)), goal.id)
        assert.equal(w.zone(first), goal)
        assert.equal(w.zone(path.at(-1)), goal)
        assert.ok(!atDestination(w, first, opposite))
      }
      const back = guide(w.start)(goal)
      assert.ok(back.length && back.every((p) => !w.paid(p)), goal.id)
    }
  }
})

test('From the Sakurabashi fare side the AED case is visible through its transparent door', async () => {
  const { groundServicesArt } = await import('../../../src/stations/osaka/station/groundServicesArt.ts')
  const p = place('sakuraAed'),
    scene = new T.Scene()
  groundServicesArt(scene)(p)
  scene.updateMatrixWorld(true)
  const hits = new T.Raycaster(new T.Vector3(p.x, 1.12, p.z), new T.Vector3(0, 0, 1), 0, 2.4).intersectObject(
    scene,
    true,
  )
  assert.ok(hits[0]?.object.material.userData.glazing)
  const solid = hits.find((h) => !h.object.material.transparent)
  const c = new T.Color()
  solid.object.getColorAt(solid.instanceId, c)
  assert.ok(c.r > 3 * c.b)
})

test('Midosuji washroom returns and independent step-free rooms face the paid aisle, without a shared shortcut', async () => {
  const { amenities } = await import('../../../src/stations/osaka/station/midoBeltsLayout.ts')
  const { midoBeltArt } = await import('../../../src/stations/osaka/station/midoBelts.ts')
  const scene = new T.Scene(),
    show = midoBeltArt(scene)
  for (const [i, a] of amenities.entries()) {
    const stem = i ? 'midoMen' : 'midoWomen'
    const wash = place(stem + 'Restroom')
    const care = place(stem + 'AccessibleRestroom')
    for (const p of [wash, care, place(stem + 'BabyChanging'), place(stem + 'Ostomy')]) {
      assert.ok(w.paid(p))
      assert.equal(w.zone(p), p)
      assert.ok(!atDestination(w, { ...p, x: a.x + 0.2 }, p))
    }
    assert.ok(!atDestination(w, wash, care) && !atDestination(w, care, wash))
    const door = a.care.door
    assert.equal(a.care.side, i ? -1 : 1)
    const portal = scene.getObjectByName(door.id + ' automatic door')
    for (const [dx, open] of [
      [3, false],
      [0.5, true],
      [-0.4, true],
      [-2, false],
    ]) {
      show({ ...door, x: door.x + dx })
      for (const m of portal.children.filter((o) => o.userData.slideOpenX !== undefined))
        assert.equal(m.position.x, m.userData[open ? 'slideOpenX' : 'slideClosedX'])
    }
    assert.equal(w.walkY(a.x - a.lobby - 0.22, 0, a.z - a.opening, 0.12), undefined)
    assert.equal(w.walkY(a.x - a.depth + 0.41, 0, wash.z, 0.12), undefined)
  }
})

test('Prayer room arrival is outside on the plaza, separate from registration upstairs and closed at 18:18', async () => {
  const exterior = place('southPrayer'),
    desk = place('oscInfo3f')
  const { prayer } = await import('../../../src/stations/osaka/station/southGateLayout.ts')
  assert.equal(exterior.y, 0)
  assert.equal(desk.y, 12)
  assert.equal(w.paid(exterior), false)
  assert.ok(exterior.x < place('granvia').x && exterior.z < prayer.z)
  for (const info of Object.values(exterior.info)) {
    assert.match(info, /17:30/)
    assert.match(info, /18:00/)
  }
  assert.match(exterior.jp, /祈祷室/)
  assert.ok(desk.aliases.some((a) => a.includes('祈祷室')))
  const inside = { x: prayer.x, z: prayer.z + 1, y: 0 }
  assert.equal(w.walkY(inside.x, 0, inside.z, 0.33), undefined)
  assert.ok(!atDestination(w, inside, exterior))
  assert.ok(!atDestination(w, { ...exterior, z: prayer.z + prayer.d + 0.8 }, exterior))
  const { prayerRoom } = await import('../../../src/stations/osaka/station/prayerRoom.ts')
  const scene = new T.Scene()
  prayerRoom(scene)
  scene.updateMatrixWorld(true)
  const hits = new T.Raycaster(
    new T.Vector3(prayer.x, 1.4, exterior.z),
    new T.Vector3(0, 0, 1),
    0,
    3,
  ).intersectObject(scene, true)
  assert.ok(hits.some((h) => h.object.material.userData.glazing))
  assert.ok(
    hits.some((h) => !h.object.material.transparent),
    'privacy backing',
  )
  const roof = new T.Raycaster(
    new T.Vector3(prayer.x, 6, prayer.z + 1.9),
    new T.Vector3(0, -1, 0),
    0,
    4,
  ).intersectObject(scene, true)
  assert.ok(roof[0]?.object.material.map, 'pebble mosaic aligned with roof')
  const plate = new T.Raycaster(
    new T.Vector3(prayer.x - 1.58, 2, exterior.z),
    new T.Vector3(0, 0, 1),
    0,
    3,
  ).intersectObject(scene, true)
  assert.ok(plate[0]?.object.material.map, 'entrance plate visible outside')
  scene.traverse((m) => assert.equal(m.userData.slideOpenX, undefined, 'door should stay locked'))
})
