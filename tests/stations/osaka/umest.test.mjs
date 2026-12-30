import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { atDestination } from '../../../src/core/map.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { routeSummary } from '../../../src/core/map.ts'
import { seatAt } from '../../../src/core/seating.ts'
import { contains, localPoint } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import * as west from '../../../src/stations/osaka/station/westGateLayout.ts'

const read = async (n) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + n, import.meta.url)))
const pin = (id) => {
  const p = w.places.find((q) => q.id === id)
  assert.ok(p, 'missing ' + id)
  return p
}
function check(id, paid = false) {
  const p = pin(id)
  assert.equal(w.walkY(p.x, 0, p.z, 0.36), 0, p.id)
  assert.equal(w.paid(p), paid, p.id)
  assert.equal(w.zone(p).id, p.id)
  assert.ok(atDestination(w, p, p))
  assert.ok(!atDestination(w, { ...p, y: 6 }, p))
  return p
}

test('Krispy Kreme and beard papa’s have two distinct customer faces, not a route through the ticket line', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const id of ['umest101', 'umest102']) {
    const sales = check(id)
    const pickup = check(id + 'Paid', true)
    assert.ok(sales.x < -201 && pickup.x > -201)
    for (const [a, b] of [
      [sales, pickup],
      [pickup, sales],
    ]) {
      const path = guide(b)(a)
      assert.ok(path.length > 1)
      assert.equal(routeSummary(w, path).gateCrossings, 1)
      assert.ok(path.some((p) => Math.abs(p.x + 201) < 1.7 && Math.abs(p.z + 5) < 6.5))
      assert.ok(!atDestination(w, a, b))
    }
    assert.equal(w.walkY(-201, 0, pickup.z), undefined)
  }
  assert.equal(
    w.places.some((p) => p.id === 'umest103Paid'),
    false,
  )
  const seating = check('umest101Seats')
  assert.ok(seatAt(w, seating))
  for (const target of [seating, pin('westLockerN1'), pin('westLockerN2')]) {
    assert.ok(guide(target)(pin('umest')).length > 1)
    assert.ok(guide(pin('umest'))(target).length > 1)
  }
  assert.equal(w.seats.filter((a) => a.id.startsWith('umest101:')).length, 10)
  assert.equal(w.paid(check('westLockerN1')), false)
  assert.equal(w.paid(check('westLockerN2')), false)
})

test('All five viaduct shops have an independent public entrance, including a south-only Heart-in; the guest toilet is locked', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const a of west.umestTenants.filter((t) => t.wing === 'east')) {
    const p = check('umest' + a.code)
    assert.ok(p.x < a.x1 - 0.51 && p.z < a.z1 && p.z > a.z0, a.code)
    const path = guide(p)(pin('umestUnderViaduct'))
    assert.ok(path.length > 1 && path.every((q) => !w.paid(q)), a.code)
    assert.ok(!atDestination(w, { x: -170.35, y: 0, z: p.z }, p), p.id + ' street')
    if (a.code === '201') {
      assert.ok(path.some((q) => q.z > 40.61 && q.x < -171.6))
      for (let z = 25; z < 40.5; z += 0.2)
        assert.equal(w.walkY(a.x1 - 0.087, 0, z, 0.23), undefined, 'no east-side door to 201')
    }
  }
  const customerOnly = check('umestGuestWc')
  assert.ok(customerOnly.z < check('umest205').z)
  assert.equal(w.walkY(-172, 0, customerOnly.z), undefined)
  assert.ok(!atDestination(w, { x: -172, y: 0, z: customerOnly.z }, customerOnly))
  check('umest201Atm')
  const via = guide(pin('umestUnderViaduct'))
  for (const seat of west.umestSeats) {
    const out = via(seat.stand)
    assert.ok(out.length > 1 && out.every((p) => !w.paid(p)), seat.id + ' out')
    const back = guide(seat.stand)(pin('umestUnderViaduct'))
    assert.ok(back.length > 1 && back.every((p) => !w.paid(p)), seat.id + ' back')
  }
  for (let z = -48; z < 42.8; z += 0.176) {
    assert.equal(w.walkY(-170.35, 0, z, 0.374), 0, 'viaduct spine ' + z)
    assert.ok(!w.paid({ x: -170.35, y: 0, z }))
  }
})

test('Recessed paid wall remains sealed below the eastern flights; upper belts, trough and six West lifts are still ticketed', () => {
  assert.ok(west.westFareRuns)
  const hall = w.areas.find((a) => a.y === 0 && a.paid && a.x0 === -201)
  assert.ok(hall.ring, 'a single map outline records the stepped fare wall')
  for (const [x, z] of [
    [-176.57, -18.12],
    [-175.71, 4.12],
    [-175.71, 17.28],
    [-175.71, 37.9],
  ]) {
    assert.equal(w.walkY(x, 0, z, 0.286), undefined, 'isolated recess ' + [x, z])
  }
  for (const r of west.westFareRuns) {
    for (let z = r.z0 + 0.036; z < r.z1; z += 0.237) {
      for (const x of [r.x - 0.096, r.x + 0.096]) assert.equal(w.walkY(x, 0, z, 0.05), undefined, [x, z].join())
      assert.equal(contains(hall, r.x + 0.205, z), false)
      assert.equal(contains(hall, r.x - 0.205, z), true)
    }
  }
  for (const ref of [81, 83, 85, 87, 89, 91]) {
    const flight = w.westBanks.get(ref)[0]
    assert.ok(w.paid(flight.from) && w.paid(flight.to))
  }
  for (const seat of west.umestSeats) {
    assert.equal(w.paid(seat), false)
    assert.equal(w.walkY(seat.stand.x, 0, seat.stand.z, 0.34), 0, seat.id)
    assert.equal(seatAt(w, seat.stand)?.id, seat.id)
    assert.ok(seat.enclosure?.length >= 4)
  }
})

test('Viaduct door leaves retract clear both ways; the two ticket-side windows are glazed, not walk-through doors', async () => {
  const c = new Proxy({}, { get: (o, k) => o[k] ?? (() => c) })
  globalThis.document = { createElement: () => ({ getContext: () => c }) }
  const { umestWestArt } = await import('../../../src/stations/osaka/station/umestWestArt.ts')
  const { westGateDetail } = await import('../../../src/stations/osaka/station/westGateDetail.ts')
  const scene = new T.Scene()
  const render = umestWestArt(scene),
    details = westGateDetail(scene)
  const look = (x, z) => {
    render({ x, y: 0, z })
    details({ x, y: 0, z })
    scene.updateMatrixWorld(true)
  }
  const ray = (x, z, h, yaw, len) => {
    const meshes = []
    scene.traverseVisible((m) => {
      if (m.isMesh) meshes.push(m)
    })
    return new T.Raycaster(
      new T.Vector3(x, h, z),
      new T.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
      0,
      len,
    ).intersectObjects(meshes, false)
  }
  const sign = (a) => a.object.material.userData.glazing
  for (const d of west.umestLayout.doors) {
    const start = localPoint(d.x, d.z, d.yaw, -0.196, 0.719)
    for (const v of [3, 0.36, -0.365, -3]) {
      look(...localPoint(d.x, d.z, d.yaw, 0, v))
      for (const h of [0.3, 1.57]) {
        const r = ray(...start, h, d.yaw, 1.454)
        if (Math.abs(v) < 1) assert.equal(r.length, 0, d.id + ' moving at ' + h)
        else assert.ok(r.some(sign), d.id + ' glazing at ' + h)
      }
    }
  }
  const pastry = west.umestLayout.entry
  look(pastry.x, pastry.z)
  assert.equal(ray(pastry.x - 1, pastry.z, 1.55, -Math.PI / 2, 2.27).length, 0)
  assert.ok(ray(pastry.x - 1, pastry.z + 3.4, 1.55, -Math.PI / 2, 1.39).some(sign))
  for (const w of west.umestLayout.windows) {
    look(w.x + 1.28, w.z)
    assert.ok(ray(w.x + 1.28, w.z - 0.839, 1.18, Math.PI / 2, 1.71).some(sign), w.store.code)
  }
})

test('HUB menu screens follow the station clock, pause out of range and start a fresh visit without a stale frame', async () => {
  const c = new Proxy({}, { get: (o, k) => o[k] ?? (() => c) })
  globalThis.document = { createElement: () => ({ getContext: () => c }) }
  const { umestWestArt } = await import('../../../src/stations/osaka/station/umestWestArt.ts')
  function entry() {
    const scene = new T.Scene(),
      update = umestWestArt(scene)
    const maps = new Set()
    scene.traverse((m) => {
      if (m.material?.name === 'UMEST pub menu') maps.add(m.material.map)
    })
    assert.equal(maps.size, 1)
    return { update, map: [...maps][0] }
  }
  const { update, map } = entry()
  const start = map.version
  update(pin('umest203'), 2)
  assert.equal(map.version, start)
  update(pin('umest203'), 9)
  assert.equal(map.version, start + 1)
  update(w.start, 19)
  assert.equal(map.version, start + 1)
  update(pin('umest203'), 19)
  assert.equal(map.version, start + 2)
  const back = entry()
  assert.notEqual(back.map, map)
  assert.equal(back.map.version, start)
})
