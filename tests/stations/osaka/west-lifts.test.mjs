import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Group, PerspectiveCamera } from 'three'
import { landing, liftAt, liftFloor, liftStep } from '../../../src/core/lift.ts'
import { controller } from '../../../src/core/controller.ts'
import { atDestination } from '../../../src/core/map.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { beltLanding, localPoint } from '../../../src/core/world.ts'
import {
  umekitaPlatformLifts,
  westLiftPlan,
  westLifts,
  westPlatformLifts,
} from '../../../src/stations/osaka/lifts/westLiftLayout.ts'
import { transferLifts } from '../../../src/stations/osaka/station/westTransferLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const read = async (url) => gunzipSync(readFileSync('public/stations/osaka/' + url))
const pin = (id) => w.places.find((q) => q.id === id)
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

test('West Gate (1–11) and Umekita (21–24) platform lifts have opposite paid landings and clear aprons', () => {
  assert.equal(westPlatformLifts.length, 6)
  assert.equal(umekitaPlatformLifts.length, 2)
  assert.equal(westLiftPlan.pins.length, 16)
  for (const lift of westLifts) {
    assert.ok(w.lifts.includes(lift))
    assert.deepEqual(lift.shaft.sides, [-1, 1])
    assert.ok(!lift.name.en.includes('Lift ' + lift.ref))
    assert.deepEqual(
      lift.numbers.map(liftFloor),
      lift.area === 'west' ? ['1F', '2F'] : ['B2', 'B1'],
    )
    for (const [idx, y] of lift.levels.entries()) {
      const a = landing(lift, y)
      const side = lift.shaft.sides[idx]
      assert.equal(w.paid(a), true, lift.ref + ' paid at ' + y)
      assert.equal(w.walkY(a.x, y, a.z, 0.55), y, lift.ref + ' walkable at ' + y)
      assert.equal(w.walkY(lift.x, y, lift.z), undefined, lift.ref + ' shaft solid at ' + y)
      assert.equal(liftAt(w, a), lift)
      const matches = westLiftPlan.pins.filter((q) => dist(q, a) < 0.002)
      assert.equal(matches.length, 1, lift.ref + ' pin at ' + y)
      const [q] = matches
      assert.equal(w.zone(a), q)
      assert.equal(atDestination(w, a, q), true)
      // Unserved opposite side cannot call the lift.
      const [bx, bz] = localPoint(lift.x, lift.z, lift.shaft.yaw, 0, -side * 2.8)
      assert.equal(liftAt(w, { x: bx, y, z: bz }), undefined, lift.ref + ' rear face at ' + y)
      // Other floor cannot call the lift.
      assert.equal(
        liftAt(w, { x: a.x, y: lift.levels[1 - idx], z: a.z }),
        undefined,
        lift.ref + ' wrong storey',
      )
      for (const u of [-0.62, 0, 0.62]) {
        const [px, pz] = localPoint(lift.x, lift.z, lift.shaft.yaw, u, side * 3.06)
        assert.equal(w.walkY(px, y, pz, 0.34), y, lift.ref + ' apron ' + u)
        assert.equal(liftAt(w, { x: px, y, z: pz }), lift)
      }
    }
  }
  // Short platform west connecting decks still report their JR platform zone, never nearby public malls.
  assert.equal(w.zone({ x: -187.5, y: 6, z: 35.2 }).id, 'track1')
  assert.equal(w.zone({ x: -187.5, y: 6, z: -50.2 }).id, 'track11')
})

test('Umekita underground islands have both fixed stairs and paired up/down escalators to B1', () => {
  for (const n of [21, 23]) {
    const flights = w.ramps.filter((r) => r.platform === n && r.from.y === -12 && r.to.y === -6)
    assert.equal(flights.length, 2, 'island ' + n)
    const stairs = flights.filter((r) => !r.moving)
    const escalators = flights.filter((r) => r.moving && r.paired)
    assert.equal(stairs.length, 1, 'fixed stair on ' + n)
    assert.equal(escalators.length, 1, 'paired escalator on ' + n)
    const [esc] = escalators
    for (const dir of [-1, 1]) {
      for (const arrival of [false, true]) {
        const p = beltLanding(esc, dir, arrival)
        assert.equal(w.paid(p), true, [n, dir, arrival].join())
        assert.equal(w.walkY(p.x, p.y, p.z, 0.35), p.y, [n, dir, arrival].join())
      }
    }
  }
})

test('Every West Gate and Umekita lift is paid-only and supports end-to-end barrier-free transfer', async (t) => {
  const all = await makeGuide(w, read)
  const outside = await makeGuide({ ...w, paid: () => false }, read)
  t.after(() => {
    all.dispose()
    outside.dispose()
  })
  const ridesOf = (path) =>
    path
      .slice(1)
      .map((p, i) => liftStep(w, path[i], p))
      .filter(Boolean)

  for (const lift of westLifts) {
    const low = landing(lift, lift.levels[0])
    const high = landing(lift, lift.levels[1])
    for (const [a, b] of [
      [low, high],
      [high, low],
    ]) {
      const path = all(b)(a)
      assert.ok(path.length && path.every((q) => w.paid(q)), lift.ref)
      assert.deepEqual(ridesOf(path), [{ lift, from: a.y, to: b.y }], lift.ref)
      assert.equal(outside(b)(a).length, 0, lift.ref + ' must not exist on public mesh')
    }
  }

  // End-to-end step-free transfer from Platform 1/2 (2F) to Platform 21/22 (B2) and Platform 23/24 (B2) to Platform 11 (2F):
  for (const [startId, endId, expectedRefs] of [
    ['westLift1Platform', 'umekitaLift21Platform', ['AA', 'AB', 'AC', 'AD']],
    ['umekitaLift23Platform', 'westLift11Platform', ['AE', 'AC', 'AB', 'V']],
  ]) {
    const start = pin(startId)
    const end = pin(endId)
    assert.ok(start && end)
    const path = all(end)(start)
    assert.ok(path.length && path.every((q) => w.paid(q)), startId + '->' + endId)
    const refs = ridesOf(path).map((r) => r.lift.ref)
    assert.deepEqual(refs, expectedRefs, startId + '->' + endId)
  }

  // Ordinary platform-to-platform navigation still prefers stairs/escalators over queuing for lifts.
  for (const [a, b] of [
    ['track1', 'track21'],
    ['track11', 'track24'],
    ['track5', 'track22'],
  ]) {
    const path = all(pin(b))(pin(a))
    assert.ok(path.length && path.every((q) => w.paid(q)))
    assert.equal(ridesOf(path).length, 0, a + '->' + b)
  }

  // Public-to-public transfer remains strictly public.
  const pub = all(pin('umekitaGate'))(pin('westGate'))
  assert.ok(pub.length && pub.every((q) => !w.paid(q)))
})

test('Riding all eight new lifts finishes outside the opposite door and walks forward cleanly', async (t) => {
  const c = await controller(
    { root: new Group(), animate() {} },
    new PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  for (const lift of westLifts) {
    for (const from of lift.levels) {
      const to = lift.levels.find((h) => h !== from)
      const a = landing(lift, from)
      c.warp(a.x, a.y, a.z, 0)
      assert.equal(c.takeLift(from), false)
      assert.equal(c.takeLift(18), false)
      assert.equal(c.takeLift(to), true, lift.ref + ' ' + from + '->' + to)
      for (let j = 0; j < 960 && c.ride; j++) c.frame(1 / 60, j / 60)
      assert.ok(!c.ride && c.p.distanceTo(landing(lift, to)) < 0.01, lift.ref)
      assert.equal(w.paid(c.p), true)
      const out = c.p.clone()
      c.keys.add('KeyW')
      for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
      c.keys.delete('KeyW')
      assert.ok(c.p.distanceTo(out) > 0.5 && c.p.y === to, lift.ref + ' exit walk on ' + to)
    }
  }
})
