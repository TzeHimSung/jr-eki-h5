import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Group, PerspectiveCamera } from 'three'
import { landing, liftAt, liftFloor, liftStep } from '../../../src/core/lift.ts'
import { controller } from '../../../src/core/controller.ts'
import { atDestination } from '../../../src/core/map.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { beltCenter, beltDirections, beltLanding, rampPoint, onRamp, localPoint } from '../../../src/core/world.ts'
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

test('The western lifts, fixed stairs and escalator wells have individual, verified approaches', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  assert.deepEqual(westPlatformLifts.map((l) => [l.ref, l.platform]), [
    ['V',1], ['W',3], ['X',5], ['Y',7], ['Z',9], ['AA',11],
  ])
  assert.equal(w.westBanks.size, 11)
  for (let n = 81; n <= 91; ++n) {
    const group = w.westBanks.get(n)
    const num = n % 2 ? n - 80 : n - 81
    assert.equal(group.length, n === 81 ? 2 : 1)
    const kinds = group.map((r) => !r.moving ? 'steps' : r.paired ? 'pair' : r.direction)
    assert.deepEqual(kinds, n === 81 ? ['steps', -1] : [n === 82 ? 1 : n % 2 && n < 91 ? 'steps' : 'pair'])
    if (n % 2 && n !== 91) assert.ok(group[0].from.x > w.westBanks.get(n+1)[0].to.x + 2)
    if (n === 81) assert.ok(group[1].from.z > group[0].from.z)
    for (const r of group) {
      assert.equal(r.platform, num)
      assert.ok(w.ramps.includes(r) && r.dx > 0.97 && r.from.y === 0 && r.to.y === 6)
      assert.equal(w.platformExits.get(r)?.transfer, true)
      if (r.paired) assert.ok(beltLanding(r, 1, false).z < beltLanding(r, -1, true).z)
      for (const dir of r.moving ? beltDirections(r) : [1, -1]) {
        const off = r.moving ? beltCenter(r, dir) : 0
        const lo = { ...rampPoint(r, -1.03, off), y: 0 }
        const hi = { ...rampPoint(r, r.length + 1.03, off), y: 6 }
        for (const end of [lo, hi]) {
          assert.ok(w.paid(end))
          assert.equal(w.walkY(end.x, end.y, end.z, 0.38), end.y, JSON.stringify({n,end}))
        }
        const route = dir > 0 ? guide(hi)(lo) : guide(lo)(hi)
        assert.ok(route.length && route.every(w.paid), 'inside route ' + n + '/' + dir)
        assert.ok(route.some((q) => q.y > 2 && q.y < 4 && onRamp(r, q.x, q.z)), 'own well ' + n)
        // Arriving at the outer well must not strand a passenger in a
        // small 2F pocket between the escalator, inner stair and lift.
        const track = pin('track' + r.platform)
        for (const path of [guide(track)(hi), guide(hi)(track)])
          assert.ok(path.length && path.every((q) => q.y === 6), 'lost same-island aisle at ' + n)
        const mid = rampPoint(r, r.length * 0.43, off)
        assert.equal(w.surfaceAt(mid.x, 6, mid.z), undefined)
        if (r.direction) {
          const reverse = dir > 0 ? guide(lo)(hi) : guide(hi)(lo)
          assert.ok(reverse.length && reverse.every(w.paid))
          assert.ok(!reverse.some((q) => q.y > 0.4 && q.y < 5.6 && onRamp(r, q.x, q.z)))
        }
      }
    }
  }
  // The foot of the eastern flight is inside; the service street below
  // its upper end is a separate public passage, never a second gate.
  for (const ref of [81,83,85,87,89]) {
    const r = w.westBanks.get(ref)[0]
    assert.equal(w.walkY(-172, 0, r.to.z), undefined)
    assert.ok(!w.paid({x: -170.35, y: 0, z: r.to.z}))
    assert.ok(w.paid(r.to))
  }
})

test('Tactile branches reach all six West lift landings and the AB transfer inside the gate', async () => {
  const { westAisle } = await import('../../../src/stations/osaka/station/platformAccess.ts')
  const gate = w.gates.find((g) => g.id === 'west')
  const nodes = westAisle.flat()
  for (const lift of [...westPlatformLifts, transferLifts[0]]) {
    const p = landing(lift, 0)
    assert.ok(nodes.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 0.5), lift.ref)
  }
  assert.ok(nodes.some(([x, z]) => x < gate.x + 1.63 && Math.abs(z - gate.z - gate.guidance.v) < 0.01))
  for (const row of westAisle) for (let i = 1; i < row.length; ++i) {
    const [x, z] = row[i-1], [X, Z] = row[i]
    const n = Math.ceil(Math.hypot(x - X, z - Z) * 10)
    for (let j = 0; j <= n; ++j) {
      const p = { x: x + (X - x) * j/n, z: z + (Z - z) * j/n, y: 0 }
      assert.equal(w.walkY(p.x, 0, p.z, 0.36), 0, JSON.stringify(p))
      assert.ok(w.paid(p))
    }
  }
})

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

test('The four underground waiting points leave shoulder room clear of the portal returns', () => {
  for (const n of [21, 22, 23, 24]) {
    const q = pin('track' + n)
    assert.equal(w.walkY(q.x, -12, q.z, 0.83), -12, q.id)
    assert.equal(w.zone(q), q)
  }
})

test('Each Umekita island has two opposite stairways with a single belt each and a through lift between', async (t) => {
  const { umekitaPortals } = await import('../../../src/stations/osaka/station/umekitaLaboLayout.ts')
  const { accessMode } = await import('../../../src/stations/osaka/station/platformAccess.ts')
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const n of [21, 23]) {
    const shaft = umekitaPlatformLifts.find((l) => l.platform === n)
    const pair = umekitaPortals.filter((p) => p.platform === n)
    assert.equal(pair.length, 2)
    const flights = w.ramps.filter((r) => r.platform === n && r.from.y === -12 && r.to.y === -6)
    assert.equal(flights.length, 4, 'island ' + n)
    for (const portal of pair) {
      const { ref, steps, belt, from, to } = portal
      const up = ref === '95' || ref === '97'
      const dir = up ? 1 : -1
      assert.ok(flights.includes(steps) && !steps.moving)
      assert.ok(flights.includes(belt) && belt.moving && !belt.paired)
      assert.equal(belt.direction, dir)
      assert.equal(accessMode(steps, -12), up ? 'both' : 'steps')
      assert.equal(accessMode(steps, -6), up ? 'steps' : 'both')
      assert.ok((to.x - from.x) * dir > 9 && (to.z - from.z) * dir < -3.4)
      assert.ok((shaft.x - to.x) * dir > 4, 'both B1 mouths face inward, ' + ref)
      const side = n === 21 ? 1 : -1
      assert.ok((belt.from.z - steps.from.z) * dir * side > 1.21, 'belt side ' + ref)
      assert.ok((belt.to.z - steps.to.z) * dir * side > 1.21)
      for (const r of [steps, belt]) {
        const a = { ...rampPoint(r, -1.16), y: -12 }
        const b = { ...rampPoint(r, r.length + 1.16), y: -6 }
        for (const p of [a, b]) {
          assert.ok(w.paid(p))
          assert.equal(w.walkY(p.x, p.y, p.z, 0.37), p.y, JSON.stringify({ref,p}))
        }
        for (const d of [1, -1]) {
          const path = d > 0 ? guide(b)(a) : guide(a)(b)
          assert.ok(path.length > 1 && path.every(w.paid), 'paid ' + ref)
          const traverses = (f) => path.some((q) => q.y > -11 && q.y < -7 && onRamp(f, q.x, q.z))
          assert.ok(traverses(steps) || traverses(belt), 'own portal ' + ref)
          if (d !== dir) assert.ok(!traverses(belt), 'no reverse belt on ' + ref)
        }
        for (const platform of [n, n + 1]) {
          const track = pin('track' + platform)
          for (const path of [guide(track)(a), guide(a)(track)]) {
            assert.ok(path.length && path.every((q) => q.y === -12 && w.paid(q)), 'island ' + platform + ' via ' + ref)
          }
        }
        const lid = rampPoint(r, r.length / 2)
        assert.equal(w.surfaceAt(lid.x, -6, lid.z), undefined, 'floor across opening ' + ref)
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
    ['westLift1Platform', 'umekitaLift21Platform', ['V', 'AB', 'AC', 'AD']],
    ['umekitaLift23Platform', 'westLift11Platform', ['AE', 'AC', 'AB', 'AA']],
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
