import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Group, PerspectiveCamera } from 'three'
import { landing, liftAt, liftStep, liftFloor } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { controller } from '../../../src/core/controller.ts'
import { atDestination } from '../../../src/core/map.ts'
import { across, rampPoint, rampSections } from '../../../src/core/world.ts'
import { liftWall, westBank, umekitaBank } from '../../../src/stations/osaka/station/westTransferLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const pin = (id) => w.places.find((q) => q.id === id)
const entries = [
  ['AB', 'westLinkGate', 'westLinkLower', 0, '1F'],
  ['AC', 'umekitaLinkGate', 'umekitaLinkLower', -6, 'B1'],
]
const bank = (ref) => w.lifts.find((lift) => lift.ref === ref)

test('West and Umekita have separate through cars on the west side of the two flights', () => {
  for (const [ref, upper, lower, y, label] of entries) {
    const b = bank(ref)
    assert.ok(b, ref + ' missing')
    assert.deepEqual(b.levels, [-12, y])
    assert.deepEqual(b.numbers.map(liftFloor), ['B2', label])
    assert.ok(b.x < -188 && b.x > -190)
    assert.equal(liftAt(w, { x: b.x, y: y === 0 ? -6 : 0, z: b.z + 2.7 }), undefined)
    for (const [id, h] of [
      [upper, y],
      [lower, -12],
    ]) {
      const q = pin(id)
      assert.ok(q)
      const a = landing(b, h)
      assert.deepEqual(a, { x: q.x, y: q.y, z: q.z })
      assert.equal(Math.sign(a.z - b.z), (ref === 'AC') === (h === -12) ? 1 : -1)
      assert.equal(w.paid(q), true)
      assert.equal(w.zone(q), q)
      assert.equal(atDestination(w, q, q), true)
      assert.equal(liftAt(w, { ...a, z: 2 * b.z - a.z }), undefined)
      assert.equal(w.walkY(b.x, h, b.z), undefined)
      for (const dx of [-0.53, 0, 0.53]) {
        const approach = { ...a, x: a.x + dx }
        assert.equal(liftAt(w, approach), b)
        assert.equal(w.walkY(approach.x, h, a.z, 0.4), h)
      }
    }
  }
})

test('the two transfer lifts are paid-only and not a single ride between gates', async (t) => {
  const read = async (url) => gunzipSync(readFileSync('public/stations/osaka/' + url))
  const all = await makeGuide(w, read),
    outside = await makeGuide({ ...w, paid: () => false }, read)
  t.after(() => {
    all.dispose()
    outside.dispose()
  })
  for (const [ref, upper, lower] of entries) {
    const b = bank(ref)
    assert.ok(b)
    for (const [a, c] of [
      [pin(upper), pin(lower)],
      [pin(lower), pin(upper)],
    ]) {
      const path = all(c)(a)
      assert.ok(path.length && path.every((q) => w.paid(q)))
      const rides = path
        .slice(1)
        .map((q, i) => liftStep(w, path[i], q))
        .filter(Boolean)
      assert.deepEqual(rides, [{ lift: b, from: a.y, to: c.y }])
      assert.equal(outside(c)(a).length, 0)
    }
  }
  const a = pin('westLinkGate'),
    c = pin('umekitaLinkGate')
  assert.equal(liftStep(w, a, c), undefined)
  for (const path of [all(c)(a), all(a)(c)]) {
    assert.ok(path.length && path.every((q) => w.paid(q)))
    assert.ok(path.some((q) => q.y === -12 && Math.abs(q.z + 100) < 1))
    assert.equal(path.filter((q, i) => i && liftStep(w, path[i - 1], q)).length, 2)
  }
  const publicRoute = all(pin('umekitaGate'))(pin('westGate'))
  assert.ok(publicRoute.length && publicRoute.every((q) => !w.paid(q)))
})

test('a station-to-station walk does not default to queueing for both lifts, even after lifting to B1', async (t) => {
  const all = await makeGuide(w, async (url) => gunzipSync(readFileSync('public/stations/osaka/' + url)))
  t.after(all.dispose)
  const rideCount = (path) => path.filter((q, i) => i && liftStep(w, path[i - 1], q)).length
  const lifts = all(pin('umekitaLinkGate')),
    direct = all(pin('track21'))
  for (let n = 0; n < 2; n++) {
    assert.equal(rideCount(lifts(pin('westLinkGate'))), 2)
    const walk = direct(pin('track1'))
    assert.ok(walk.length && walk.every((q) => w.paid(q)))
    assert.equal(rideCount(walk), 0)
  }
  for (const n of [21, 22, 23, 24])
    for (const above of [1, 6, 11]) {
      const a = pin('track' + above),
        b = pin('track' + n)
      for (const path of [all(b)(a), all(a)(b)]) {
        assert.ok(path.length && path.every((q) => w.paid(q)))
        assert.equal(rideCount(path), 0, [a.id, b.id].join())
      }
    }
})

test('the two lifts and the two open lanes pass the illuminated piers, not the underside of the west bank', () => {
  const p = pin('westTransfer')
  assert.equal(w.walkY(p.x, p.y, p.z), p.y)
  assert.equal(w.walkY(-183, -12, -68), undefined, 'missing plant-room boundary')
  for (let z = -79; z < -60.5; z += 0.5) {
    assert.equal(w.walkY(liftWall - 0.22, -12, z, 0.41), undefined, 'west wall at ' + z)
    assert.equal(w.walkY(liftWall - 0.7, -12, z, 0.41), -12, 'west aisle at ' + z)
  }
  assert.equal(w.walkY(-185.5, -6, -122), undefined, 'B1 cannot cross the back of the headhouse')
  for (const x of [-190.42, -187.26])
    for (const z of [-58.8, -120.4]) {
      assert.equal(w.walkY(x, -12, z), undefined, 'no entry behind the shaft returns')
    }
  assert.equal(w.zone({ x: -183, z: -114, y: -12 }), p)
  for (const z of [-87, -95, -103, -111]) assert.equal(w.walkY(-184.6, -12, z), undefined)
  for (const x of [-188.85, -183, -178])
    for (let z = -117; z < -81; z += 0.25) {
      assert.equal(w.walkY(x, -12, z, 0.41), -12, [x, z].join())
      assert.ok(w.paid({ x, y: -12, z }))
    }
})

test('step into either car, arrive at the opposite door, then walk out on the correct floor', async (t) => {
  const c = await controller(
    { root: new Group(), animate() {} },
    new PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  for (const [ref] of entries) {
    const lift = bank(ref)
    assert.ok(lift)
    for (const y of lift.levels) {
      const a = landing(lift, y),
        to = lift.levels.find((h) => h !== y)
      c.warp(a.x, a.y, a.z, 0)
      assert.ok(!c.takeLift(y))
      assert.ok(!c.takeLift(6))
      assert.ok(c.takeLift(to))
      for (let j = 0; j < 960 && c.ride; j++) c.frame(1 / 60, j / 60)
      assert.ok(!c.ride && c.p.distanceTo(landing(lift, to)) < 0.01)
      assert.ok(w.paid(c.p))
      const start = c.p.clone()
      c.keys.add('KeyW')
      for (let j = 0; j < 28; j++) c.frame(1 / 60, j / 60)
      assert.ok(c.p.distanceTo(start) > 0.61 && c.p.y === to)
    }
  }
})

test('The entrance to 11 and its lift are east of the 92 interchange rather than across its approach', () => {
  const east = w.westBanks.get(91)[0]
  assert.ok(east.from.x > westBank.to.x)
  assert.ok(pin('westLift11').x > westBank.to.x - 1.25)
  for (const x of [-185.745, -183]) {
    for (let z = -56.6; z < -47.7; z += 0.05)
      assert.equal(w.walkY(x, 0, z, 0.39), 0, JSON.stringify({x,z}))
  }
})

test('Illuminated piers flank the east belts without closing the central warning strip', () => {
  for (const bank of [westBank, umekitaBank]) {
    const x = bank.steps.from.x + bank.w / 2
    for (const [p, side] of [[bank.from, -1], [bank.to, 1]]) {
      if (bank === westBank && side === 1) continue
      const z = p.z + side * bank.dz * 0.68
      assert.equal(w.walkY(x, p.y, z, 0.05), undefined)
      for (const r of bank.flights) assert.equal(w.walkY(r.from.x, p.y, z, 0.41), p.y)
    }
  }
})

test('The two transfer flights have straight belts on the left of each approach and resting treads only on the stairs', () => {
  for (const bank of [westBank, umekitaBank]) {
    const { steps, up, down } = bank
    assert.equal(bank.ref, bank === westBank ? 92 : 93)
    assert.deepEqual(bank.flights, [down, steps, up])
    assert.equal(steps.moving, false)
    assert.ok(bank.flights.every((r) => w.ramps.includes(r)))
    for (const r of [up, down]) {
      assert.ok(r.moving)
      assert.equal(r.direction, r === up ? 1 : -1)
      assert.equal(Math.sign(across(steps, r.from.x, r.from.z)), r.direction)
      assert.equal(rampSections(r).length, 1)
    }
    const split = rampSections(steps)
    const rests = split.filter((r) => r.from.y === r.to.y)
    if (bank.ref === 92) {
      assert.equal(rests.length, 3)
      for (const [j, rest] of rests.entries()) {
        assert.ok(rest.length > 1)
        assert.equal(rest.from.y, -9 + 3 * j)
        for (const offset of [0.03, rest.length / 2, rest.length - 0.03]) {
          const p = rampPoint(rest, offset)
          assert.ok(Math.abs(w.walkY(p.x, p.y, p.z) - rest.from.y) < 0.00001)
        }
      }
    }
    for (const r of bank.flights) for (let j = 1; j <= 99; j++) {
      const p = rampPoint(r, r.length * j / 100)
      assert.ok(w.paid(p))
      assert.equal(w.zone(p), pin('westTransfer'))
      assert.ok(Math.abs(w.walkY(p.x,p.y,p.z) - p.y) < 0.001)
      if (j !== 50) assert.equal(w.floorLabel(p), j < 50 ? 'B2' : r.to.y === 0 ? '1F' : 'B1')
    }
  }
})

test('The HUD names only the current landing at each transfer lift', () => {
  for (const [ref, upper, lower] of entries) {
    const b = bank(ref)
    for (const id of [upper, lower]) {
      const a = pin(id)
      const q = { ...a, z: a.z + Math.sign(b.z - a.z) * 1.19 }
      assert.equal(liftAt(w, q), b)
      assert.equal(w.zone(q), a)
    }
  }
})
