import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { bridgeLiftPlan, bridgeLifts } from '../../../src/stations/osaka/lifts/bridgeLiftLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('All six Connecting Bridge platform lifts (1–11) have paid 2F/3F landings and clear aprons', () => {
  assert.equal(bridgeLifts.length, 6)
  assert.equal(bridgeLiftPlan.pins.length, 12)
  for (const lift of bridgeLifts) {
    assert.ok(w.lifts.includes(lift))
    assert.deepEqual(lift.levels, [6, 12])
    assert.deepEqual(lift.numbers, [2, 3])
    assert.ok(!lift.name.en.includes(lift.ref), 'internal ref must never appear on passenger name')
    for (const y of lift.levels) {
      const p = landing(lift, y)
      assert.equal(w.paid(p), true, `${lift.ref} y=${y} must stay inside JR paid zone`)
      assert.equal(w.walkY(p.x, y, p.z, 0.5), y, `${lift.ref} y=${y} apron must be clear`)
      assert.equal(w.walkY(lift.x, y, lift.z), undefined, `${lift.ref} y=${y} shaft must be solid`)
      assert.equal(liftAt(w, p), lift)
      // Non-door sides (west/north/south) must not summon the lift.
      for (const bad of [
        { x: lift.x - 2.6, y, z: lift.z },
        { x: lift.x, y, z: lift.z - 2.4 },
        { x: lift.x, y, z: lift.z + 2.4 },
      ]) {
        assert.equal(liftAt(w, bad), undefined, `${lift.ref} bad side y=${y}`)
      }
    }
  }
})

test('Bridge Gate platform lifts are paid-only and support barrier-free 2F<->3F platform transfers', async (t) => {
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

  for (const lift of bridgeLifts) {
    const low = landing(lift, 6)
    const high = landing(lift, 12)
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
  // End-to-end step-free transfer via 3F Bridge between Platform 1/2 and Platform 11
  const p1 = pin('bridgeLift1Platform'),
    p11 = pin('bridgeLift11Platform')
  const path = all(p11)(p1)
  assert.ok(path.length && path.every((q) => w.paid(q)))
  const refs = ridesOf(path).map((r) => r.lift.ref)
  assert.deepEqual(refs, ['B1', 'B11'])
})

test('Riding all six Connecting Bridge platform lifts finishes outside the east door and walks forward', async (t) => {
  const c = await controller(
    { root: new Group(), animate() {} },
    new PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  for (const lift of bridgeLifts) {
    for (const [from, to] of [
      [6, 12],
      [12, 6],
    ]) {
      const a = landing(lift, from)
      c.warp(a.x, a.y, a.z, -Math.PI / 2)
      assert.equal(c.takeLift(from), false)
      assert.equal(c.takeLift(0), false)
      assert.equal(c.takeLift(to), true, lift.ref + ' ' + from + '->' + to)
      for (let j = 0; j < 960 && c.ride; j++) c.frame(1 / 60, j / 60)
      assert.ok(!c.ride && c.p.distanceTo(new Vector3(landing(lift, to).x, to, landing(lift, to).z)) < 0.05)
      assert.equal(w.paid(c.p), true)
      const out = c.p.clone()
      c.keys.add('KeyW')
      for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
      c.keys.delete('KeyW')
      assert.ok(c.p.distanceTo(out) > 0.5 && c.p.y === to, lift.ref + ' exit walk on ' + to)
    }
  }
})

test('All six Connecting Bridge platform flights (1–11) run as paired moving escalators', () => {
  const flights = w.ramps.filter((r) => r.platform && r.from.y === 6 && r.to.y === 12)
  assert.equal(flights.length, 6)
  for (const r of flights) {
    assert.equal(r.moving, true, 'bridge flight on platform ' + r.platform + ' should be moving')
    assert.equal(r.paired, true, 'bridge flight on platform ' + r.platform + ' should be paired')
  }
})
