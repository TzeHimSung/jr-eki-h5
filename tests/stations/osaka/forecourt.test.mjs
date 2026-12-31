import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { cityBays, jrBays } from '../../../src/stations/osaka/city/forecourtLayout.ts'

test('Three forecourts are public: JR coaches, City Bus and the Sakurabashi taxi stand', async (t) => {
  const guide = await makeGuide(w, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  for (const id of ['jrBus', 'cityBus', 'taxiStand']) {
    const p = w.places.find((p) => p.id === id)
    assert.ok(p && p.y === 0, id)
    const path = guide(p)(w.start)
    assert.ok(path.length && !path.some(w.paid), id)
  }
})
test('The City Bus terminal matches Osaka Metro bay order, does not use bay 0 and keeps the driveway closed', () => {
  assert.equal(cityBays.length, 11)
  assert.deepEqual(
    cityBays.map((p) => p.number),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  )
  assert.deepEqual(cityBays[8].lines, ['34'])
  assert.equal(w.walkY(96, 0, 90), undefined)
  assert.equal(w.walkY(73, 0, 121), undefined)
  assert.equal(w.walkY(-95, 0, 63.71), undefined, 'taxi stand glazing')
  assert.deepEqual(
    jrBays.map((p) => p.number),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  )
  for (const p of [...jrBays, ...cityBays]) {
    assert.equal(w.walkY(p.x, 0, p.z), 0, 'Bay ' + p.number + ' at ' + p.x + ',' + p.z)
    assert.ok(!w.paid({ x: p.x, y: 0, z: p.z }))
  }
})

test('The Green Place rotary contains six 12 m charter spaces behind the public kerb, not an Expo stop', async (t) => {
  const { rotary, coachStands, pickups } = await import('../../../src/stations/osaka/districts/umekita/greenTransitLayout.ts')
  const { localPoint, inRing } = await import('../../../src/core/world.ts')
  const data = JSON.parse(readFileSync('public/stations/osaka/street.json', 'utf8'))
  const road = data.street.find((a) => a.id === 'w1347675247')
  assert.equal(coachStands.length, 6)
  for (const [x, z] of road.points) {
    assert.ok(inRing(rotary, x, z), JSON.stringify([x, z]))
    assert.equal(w.walkY(x, 0, z), undefined)
  }
  for (const [i, { x, z, yaw }] of coachStands.entries()) {
    for (const u of [-1.25, 1.25])
      for (const v of [-6, 6]) {
        const [a, c] = localPoint(x, z, yaw, u, v)
        assert.ok(inRing(road.points, a, c))
        assert.equal(w.walkY(a, 0, c), undefined)
      }
    for (const q of coachStands.slice(0, i)) assert.ok(Math.hypot(x - q.x, z - q.z) > 3.08)
  }
  assert.ok(pickups.filter((p) => p[0] === 'Coach').length >= 2)
  assert.ok(pickups.some((p) => p[0] === 'Taxi'))
  const guide = await makeGuide(w, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  const bus = w.places.find((p) => p.id === 'greenBuses')
  const cab = w.places.find((p) => p.id === 'greenTaxi')
  assert.equal(bus?.y, 0)
  assert.equal(cab?.y, 0)
  for (const dest of [bus, cab]) {
    for (const from of ['inogate', 'umekitaGate', 'greenFoodCourt', 'grandGreenSouth']) {
      const path = guide(dest)(w.places.find((p) => p.id === from))
      assert.ok(path.length && !path.some(w.paid), from + ' to ' + dest.id)
      for (const q of path) if (q.y === 0) assert.ok(!inRing(rotary, q.x, q.z))
    }
  }
})

test('The Green Place charters, kerbs and three covered public stops render on the west loop', async () => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { Scene, Raycaster, Vector3, MeshStandardMaterial, BoxGeometry } = await import('three')
  const { transitStops } = await import('../../../src/stations/osaka/city/forecourt.ts')
  const { shelters, pickups } = await import('../../../src/stations/osaka/districts/umekita/greenTransitLayout.ts')
  const data = JSON.parse(readFileSync('public/stations/osaka/street.json', 'utf8'))
  const scene = new Scene()
  const paint = new MeshStandardMaterial()
  const tick = transitStops(scene, paint, () => new BoxGeometry(), data, paint)
  const rotary = scene.getObjectByName('Green Place forecourt')
  assert.ok(rotary)
  scene.updateMatrixWorld(true)
  for (const { x, z, yaw } of shelters) {
    const from = new Vector3(x + 0.76 * Math.cos(yaw), 1.58, z - 0.76 * Math.sin(yaw))
    const hit = new Raycaster(from, new Vector3(0, 1, 0), 0, 4).intersectObject(rotary)[0]
    assert.ok(hit && hit.point.y > 2.4)
  }
  const floor = new Raycaster(new Vector3(-244, 1.9, -141), new Vector3(0, -1, 0), 0, 2).intersectObject(
    rotary,
  )
  assert.ok(floor.some((p) => Math.abs(p.point.y) < 0.05))
  for (const [, x, z] of pickups) {
    assert.ok(
      rotary.children.some((g) => Math.abs(g.position.x - x) < 0.01 && Math.abs(g.position.z - z) < 0.01),
    )
  }
  for (const [x, y, z, visible] of [
    [-220, 0, -125, true],
    [-225, 6, -185, true],
    [-217, -6, -162, false],
    [472, 0, -233, false],
  ]) {
    tick({ x, y, z })
    assert.equal(rotary.visible, visible)
  }
})
