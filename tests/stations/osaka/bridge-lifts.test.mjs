import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { rampPoint, beltCenter, across, onRamp } from '../../../src/core/world.ts'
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
      // The JR step-free route enters from the west on the bridge and
      // exits to the east on the platform, between both banks.
      assert.equal(Math.sign(p.x - lift.x), y === 12 ? -1 : 1)
      for (const bad of [
        { x: lift.x + (y === 12 ? 2.6 : -2.6), y, z: lift.z },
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

test('Riding all six Connecting Bridge platform lifts finishes outside the correct door and walks forward', async (t) => {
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

test('The paid bridge aisle reaches every lift and both gate banks without crossing a well', async () => {
  const { bridgeAisle } = await import('../../../src/stations/osaka/station/platformAccess.ts')
  assert.ok(bridgeAisle?.length)
  const connected = new Set()
  for (const path of bridgeAisle) {
    assert.ok(!connected.size || path.some((p) => connected.has(String(p))), 'separate run: ' + JSON.stringify(path))
    for (const p of path) connected.add(String(p))
    for (let i = 1; i < path.length; ++i) {
      const [x, z] = path[i - 1], [X, Z] = path[i]
      const steps = Math.ceil(Math.hypot(X - x, Z - z) * 20)
      for (let j = 0; j <= steps; j++) {
        const at = { x: x + (X - x) * j / steps, z: z + (Z - z) * j / steps, y: 12 }
        assert.ok(w.paid(at) && w.walkY(at.x, 12, at.z, 0.35) === 12, JSON.stringify(at))
      }
    }
  }
  for (const bank of bridgeLifts) {
    const { x, z } = landing(bank, 12)
    assert.ok(connected.has(String([x, z])), 'missing lift ' + bank.ref)
  }
  const gate = w.gates.find((g) => g.id === 'bridge')
  for (const p of gate.passages.filter((lane) => lane.wide)) {
    assert.ok(connected.has(String([gate.x + 1.61, gate.z + p.v])), 'missing gate lane')
  }
})

test('Bridge banks 4-14 meet each island from the right ends, with fixed stairs at 13 only', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  const ramps = w.ramps.filter((r) => r.platform && r.from.y === 6 && r.to.y === 12)
  assert.equal(ramps.length, 12)
  assert.deepEqual([...w.bridgeBanks.keys()].sort((a, b) => a - b), [4,5,6,7,8,9,10,11,12,13,14])
  for (const [n, group] of w.bridgeBanks) {
    assert.equal(group.length, n === 13 ? 2 : 1)
    const pair = group.find((r) => r.paired)
    assert.ok(pair && pair.moving && !pair.direction, n)
    assert.equal(pair.platform, 15 - n - n % 2)
    assert.equal(Math.sign(pair.dx), n % 2 ? 1 : -1)
    if (n === 13) {
      const stair = group.find((r) => !r.moving)
      assert.ok(stair && stair.from.z < pair.from.z)
    }
    for (const r of group) {
      assert.ok(ramps.includes(r))
      assert.equal(w.platformExits.get(r)?.en, 'Bridge Exit')
      for (const d of [-1, 1]) {
        const lane = r.moving ? beltCenter(r, d) : 0
        const before = { ...rampPoint(r, -1.03, lane), y: 6 }
        const after = { ...rampPoint(r, r.length + 1.03, lane), y: 12 }
        const [start, end] = d === 1 ? [before, after] : [after, before]
        for (const q of [start, end]) {
          assert.ok(w.paid(q), 'ticketed approach to ' + n)
          assert.equal(w.walkY(q.x, q.y, q.z, 0.35), q.y, JSON.stringify({ n, q }))
        }
        const route = guide(end)(start)
        assert.ok(route.length > 0 && route.every(w.paid), 'route ' + n + '/' + d)
        assert.ok(route.some((q) => Math.abs(q.y - 9) < 0.3 && onRamp(r, q.x, q.z) &&
          Math.abs(across(r, q.x, q.z) - lane) < 0.4), 'own lane ' + n + '/' + d)
      }
    }
  }
})
