import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { atDestination } from '../../../src/core/map.ts'
import { seatAt } from '../../../src/core/seating.ts'
import { hokurikuPanel } from '../../../src/stations/osaka/station/tabidachiLayout.ts'
import { courtLip, courtRise } from '../../../src/stations/osaka/station/southCourtLayout.ts'
import { tabidachiViews } from '../../../src/stations/osaka/station/tabidachiLayout.ts'
import * as world from '../../../src/stations/osaka/world.ts'

async function artFor(t) {
  const previous = globalThis.document
  const ctx = new Proxy({}, { get: (obj, key) => obj[key] ?? (() => ctx) })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  t.after(() => {
    if (previous === undefined) delete globalThis.document
    else globalThis.document = previous
  })
  const { tabidachiArt } = await import('../../../src/stations/osaka/station/tabidachiArt.ts')
  const scene = new T.Scene()
  const update = tabidachiArt(scene)
  scene.updateMatrixWorld(true)
  return { scene, update }
}

test('Tabidachi faces south on the upper lip of the Central stairs, not inside the well or at the Water Clock', () => {
  const place = world.places.find((p) => p.id === 'tabidachi')
  assert.ok(place)
  assert.ok(place.jp.includes('旅立ちの広場'))
  assert.ok(place.aliases.includes('旅立ちの鐘'))
  assert.equal(place.x, (courtLip.westSide + courtLip.eastSide) / 2)
  assert.ok(place.z > courtLip.back && place.z < courtLip.crest)
  assert.equal(world.zone(place), place)
  assert.equal(world.paid(place), false)
  assert.equal(world.walkY(place.x, place.y, place.z, 0.38), courtRise)
  assert.equal(world.walkY(place.x, place.y, courtLip.back + 0.7), undefined)
  assert.equal(seatAt(world, place), undefined)
  for (const side of [-1, 1]) {
    const x = place.x + side * 5.9
    for (let z = courtLip.back - 0.9; z < courtLip.crest; z += 0.2)
      assert.equal(world.walkY(x, courtRise, z, 0.4), courtRise)
  }
  const seats = world.seats.filter((s) => s.id.startsWith('tabidachi:'))
  assert.equal(seats.length, 8)
  for (const seat of seats) {
    assert.ok(seat.stand.z > seat.z && Math.cos(seat.yaw) === 1)
    assert.equal(world.walkY(seat.x, seat.y, seat.z, 0.1), undefined)
    assert.equal(world.walkY(seat.stand.x, seat.y, seat.stand.z, 0.36), courtRise)
    assert.equal(seatAt(world, seat.stand), seat)
    assert.equal(world.zone(seat.stand), place, seat.id)
    assert.equal(world.zone(seat), place, seat.id)
    assert.equal(atDestination(world, seat.stand, place), false)
  }
})

test('The suspended bell stays behind glass on all four faces, with silent hourly lighting on the station clock', async (t) => {
  const { scene, update } = await artFor(t)
  const place = world.places.find((p) => p.id === 'tabidachi')
  update(0, place)
  const centre = new T.Vector3(place.x, courtRise + 2.2, courtLip.back + 0.7)
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const dir = new T.Vector3(x, 0, z)
    const ray = new T.Raycaster(centre.clone().addScaledVector(dir, -1.8), dir, 0, 1.8)
    const hits = ray.intersectObject(scene, true)
    assert.ok(hits[0]?.object.material.userData.glazing, 'missing glass on ' + [x, z])
    assert.ok(hits.some((h) => h.distance > 1.52 && !h.object.material.transparent), 'bell')
  }
  let lamp
  scene.traverse((o) => {
    if (o.material?.name === 'Tabidachi laminated light') lamp = o.material
  })
  const idle = lamp.color.clone()
  update(42 * 60 + 1, place)
  assert.ok(lamp.color.g > idle.g)
  update(43 * 60, place)
  assert.ok(lamp.color.equals(idle))
})

test('The December panel has separate north and south viewing strips, with public routes around both columns', () => {
  const display = world.places.find((p) => p.id === 'tabidachiHokuriku')
  const bell = world.places.find((p) => p.id === 'tabidachi')
  assert.ok(display && bell)
  assert.equal(display.arrival.length, 2)
  assert.equal(atDestination(world, bell, display), false)
  for (const z of [hokurikuPanel.z - 1.6, hokurikuPanel.z + 1.65]) {
    const p = { x: display.x, y: 0, z }
    assert.equal(world.zone(p), display)
    assert.ok(atDestination(world, p, display))
    assert.equal(atDestination(world, p, bell), false)
    assert.equal(world.paid(p), false)
    assert.equal(seatAt(world, p), undefined)
  }
  for (const x of [-10.4, -9.51, -4.3, 0.91, 1.8])
    assert.equal(world.walkY(x, 0, hokurikuPanel.z, 0.05), undefined)
  for (const x of [-12.34, 3.69]) {
    for (let z = 56.23; z <= hokurikuPanel.z + 3; z += 0.12) {
      const y = world.walkY(x, 0, z, 0.45)
      assert.notEqual(y, undefined, [x,z].join())
      assert.equal(atDestination(world, { x, y, z }, display), false)
    }
  }
  for (let x = -16; x < 13.88; x += 0.14) assert.equal(world.walkY(x, 0, 60.88, 0.45), 0)
  for (const [name, x, y, z] of tabidachiViews)
    assert.equal(world.walkY(x, y, z, 0.36), y, name)
})

test('Both 10.5 by 2.1 m Hokuriku faces are printed to the edges, with different artwork and no booth', async (t) => {
  const { scene, update } = await artFor(t)
  const exhibit = world.places.find((p) => p.id === 'tabidachiHokuriku')
  update(0, exhibit)
  const read = (side, u, y) => {
    const eye = new T.Vector3(exhibit.x + u, y, hokurikuPanel.z + side * 1.6)
    return new T.Raycaster(eye, new T.Vector3(0, 0, -side), 0, 1.61).intersectObject(scene)[0]
  }
  for (const side of [-1, 1]) {
    for (const u of [-5.24, 0, 5.24]) {
      for (const y of [0.06, 1.2, 2.1]) {
        const hit = read(side, u, y)
        assert.ok(hit?.object.material.map && hit.uv, 'missing poster at ' + [side,u,y])
        assert.ok(hit.distance > 1.42 && hit.distance < 1.55)
      }
    }
    assert.equal(read(side, 0, 2.26), undefined)
    for (const u of [-6.1, 6.1]) assert.ok(read(side, u, 3.85), 'missing stone column')
  }
  const a = read(-1, 0, 1.1), b = read(1, 0, 1.1)
  assert.ok(a.object.material.map !== b.object.material.map || a.uv.distanceTo(b.uv) > 0.1)
})
