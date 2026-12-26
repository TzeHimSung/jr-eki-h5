import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { makeGuide } from '../../../src/core/route.ts'
import { controller } from '../../../src/core/controller.ts'
import { liftAt, landing, liftStep } from '../../../src/core/lift.ts'
import { localPoint } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { platforms, platformAt } from '../../../src/stations/osaka/rail/rail.ts'
const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)
const banks = () => import('../../../src/stations/osaka/lifts/jrLiftLayout.ts')
const at = (b, angle, u, v, y) => {
  const [x, z] = localPoint(b.x, b.z, angle, u, v)
  return { x, y, z }
}
const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z, p.y - q.y)
const east = Math.PI / 2,
  west = -east
const doors = [
  [0, Math.PI],
  [east, west],
  [east, west],
  [east, west],
  [west, east, west],
  [east, west],
]
test('The six eastern paid lift approaches have the diagram stops, orientation and safe-width aprons', async () => {
  assert.ok(w.lifts.length >= 55, `expected >= 55 lifts, got ${w.lifts.length}`)
  const { jrLifts } = await banks()
  assert.deepEqual(
    jrLifts.map((b) => b.ref),
    ['K', 'L', 'M', 'N', 'O', 'P'],
  )
  for (const [i, b] of jrLifts.entries()) {
    assert.ok(w.lifts.includes(b))
    const no = 11 - i * 2
    assert.equal(b.platform, no)
    const island = platforms.find((s) => s.number === no)
    assert.ok(Math.abs(platformAt(island, b.x).z - b.z) < 2.57)
    assert.deepEqual(b.levels, i === 4 ? [0, 3, 6] : i === 5 ? [3, 6] : [0, 6])
    assert.equal(b.levels.length, b.stops.length)
    assert.equal(b.levels.length, b.numbers.length)
    assert.ok(!b.name.en.includes('Lift ' + b.ref))
    for (const [j, y] of b.levels.entries()) {
      const a = landing(b, y),
        theta = doors[i][j]
      assert.ok(w.paid(a) && w.walkY(a.x, y, a.z, 0.6) === y)
      assert.ok(Math.abs(a.x - b.x - Math.sin(theta) * 3.06) < 0.04)
      assert.ok(Math.abs(a.z - b.z - Math.cos(theta) * 3.06) < 0.04)
      assert.equal(w.walkY(b.x, y, b.z), undefined, 'closed car')
      for (const u of [-0.74, 0, 0.74])
        for (const v of [2.101, 2.46, 3.27]) {
          const q = at(b, theta, u, v, y)
          assert.equal(w.walkY(q.x, y, q.z, 0.342), y)
          assert.equal(liftAt(w, q), b)
        }
      assert.equal(liftAt(w, at(b, theta, 0, -2.81, y)), undefined)
      assert.equal(liftAt(w, at(b, theta, 1.69, 2.88, y)), undefined)
      assert.equal(liftAt(w, at(b, theta, 0, 5.1, y)), undefined)
    }
  }
})
test('Only true landing pairs start rides; yaw and camera finish outside the selected face, even at M2', async (t) => {
  const { jrLifts } = await banks(),
    root = new T.Group(),
    cam = new T.PerspectiveCamera()
  const c = await controller({ root, animate() {} }, cam, w)
  t.after(() => c.dispose())
  c.toggleRun()
  let changes = 0
  for (const [i, b] of jrLifts.entries())
    for (const [k, from] of b.levels.entries())
      for (const [j, to] of b.levels.entries()) {
        if (from === to) continue
        changes++
        const a = at(b, doors[i][k], -0.61, 2.94, from),
          end = landing(b, to)
        c.warp(a.x, a.y, a.z, 1.76)
        assert.equal(c.takeLift(from), false)
        assert.equal(c.takeLift(-12), false)
        assert.equal(c.takeLift(to), true)
        const transition = liftStep(w, landing(b, from), end)
        assert.ok(transition && transition.lift === b)
        assert.ok(!liftStep(w, a, end))
        let open = 0,
          ticks = 0,
          last = new T.Vector3(a.x, a.y, a.z)
        for (let count = 0; count < 520 && c.ride; count++) {
          c.frame(1 / 30, count / 30)
          assert.ok(c.p.distanceTo(last) < 0.237, JSON.stringify([b.ref, from, to, last, c.p]))
          last.copy(c.p)
          const s = c.ride
          if (!s) break
          if ([13, 45, 82, 132, 167, 224].includes(count)) {
            const state = () => [
              c.ride?.elapsed,
              c.yaw,
              c.ride?.open,
              c.ride?.moving,
              cam.layers.mask,
              ...c.p.toArray(),
              ...cam.position.toArray(),
              ...cam.quaternion.toArray(),
            ]
            const before = state()
            c.reset()
            for (let k = 0; k < 4; k++) c.frame(0, 40 + k)
            assert.deepEqual(state(), before, [b.ref, from, to, count].join())
          }
          const normal = s.y === to ? doors[i][j] : doors[i][k]
          if (s.open > 0.991) {
            if (s.elapsed < 2.24) assert.ok(Math.cos(c.yaw + normal) > 0.994)
            if (s.y === to) assert.ok(Math.cos(c.yaw + normal) < -0.994)
            open++
          }
          if (s.moving) {
            assert.equal(s.open, 0)
            assert.equal(cam.layers.mask, 2)
            assert.ok(Math.hypot(c.p.x - b.x, c.p.z - b.z) < 0.001)
            assert.ok(!root.visible)
            ticks++
          }
        }
        assert.ok(!c.ride && ticks > 33 && open > 54)
        assert.ok(dist(c.p, end) < 0.001)
        assert.ok(Math.cos(c.yaw + doors[i][j]) < -0.994)
        c.frame(0.016, 22)
        assert.equal(cam.layers.mask, 1)
        assert.ok(root.visible && c.running && liftAt(w, c.p) === b)
      }
  assert.equal(changes, 16)
})
test('Every paid lift has bidirectional links without putting those links on the public mesh', async (t) => {
  const { jrLifts } = await banks()
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  const rideSteps = (route) =>
    route
      .slice(1)
      .map((p, i) => liftStep(w, route[i], p))
      .filter(Boolean)
  for (const b of jrLifts)
    for (const from of b.levels)
      for (const to of b.levels) {
        if (from === to) continue
        const a = landing(b, from),
          goal = landing(b, to)
        const path = guide(goal)(a)
        assert.ok(path.length && path.every((p) => w.paid(p)), JSON.stringify([b.ref, from, to]))
        assert.ok(
          rideSteps(path).some((r) => r.lift === b),
          JSON.stringify([b.ref, from, to]),
        )
      }
  const [o, p] = jrLifts.slice(-2)
  for (const path of [guide(landing(p, 6))(landing(o, 0)), guide(landing(o, 0))(landing(p, 6))]) {
    assert.ok(path.length && path.every((q) => w.paid(q)))
    const r = rideSteps(path)
    assert.equal(r.length, 2)
    assert.deepEqual(new Set(r.map((s) => s.lift.ref)), new Set(['O', 'P']))
    assert.equal(r[0].to, 3)
    assert.equal(r[1].from, 3)
  }
  const publicGuide = await makeGuide({ ...w, paid: () => false }, read)
  t.after(publicGuide.dispose)
  for (const b of jrLifts) {
    assert.equal(publicGuide(landing(b, 6))(landing(b, b.levels[0])).length, 0)
  }
  const start = pin('midosujiGate')
  for (const b of jrLifts) {
    const stop = pin('jrLift' + b.platform)
    assert.ok(stop && liftAt(w, stop) === b && w.paid(stop))
    for (const [a, end] of [
      [start, stop],
      [stop, start],
    ]) {
      const path = guide(end)(a)
      assert.ok(path.length)
      assert.equal(path.filter((q, k) => k && w.paid(q) !== w.paid(path[k - 1])).length, 1)
    }
  }
})
test('A warp during a short paid trip cancels cabin isolation without changing the run mode', async (t) => {
  const { jrLifts } = await banks(),
    lift = jrLifts[4]
  const root = new T.Group(),
    cam = new T.PerspectiveCamera(),
    c = await controller({ root, animate() {} }, cam, w)
  t.after(() => c.dispose())
  const p = landing(lift, 3)
  c.warp(p.x, p.y, p.z)
  assert.ok(c.takeLift(6))
  for (let i = 0; i < 146; i++) c.frame(1 / 30, i / 30)
  assert.ok(c.ride?.moving && cam.layers.mask === 2)
  c.warp(w.start.x, w.start.y, w.start.z)
  assert.ok(root.visible && cam.layers.mask === 1 && !c.ride)
  assert.equal(c.running, false)
})

test('Every served floor has a reachable labelled map point, including both sides of the M2 change', async () => {
  const { jrLifts, jrLiftPlan } = await banks()
  assert.equal(jrLiftPlan.pins.length, 13)
  for (const lift of jrLifts)
    for (const y of lift.levels) {
      const p = landing(lift, y)
      const matches = jrLiftPlan.pins.filter((q) => dist(q, p) < 0.002)
      assert.equal(matches.length, 1, lift.ref + y)
      const [q] = matches
      assert.ok(w.places.includes(q))
      assert.equal(w.zone(p).id, q.id)
      assert.equal(liftAt(w, p), lift)
      assert.ok(
        q.jp.includes('エレベーター') && q.name['zh-CN'].includes('电梯') && q.name.en.includes('Lift'),
      )
    }
})
test('Leaving the Loop Line transfer, lockers precede QB HOUSE on the right and the wheelchair route stays clear', async () => {
  const { jrLifts } = await banks()
  const { transferLockers, qb } = await import('../../../src/stations/osaka/station/midoLandingLayout.ts')
  assert.ok(transferLockers?.length >= 3)
  for (const q of transferLockers) {
    assert.ok(q.x > landing(jrLifts[5], 3).x && q.x < qb.x - qb.width / 2)
    assert.ok(q.z > qb.z)
    assert.equal(w.walkY(q.x, 3, q.z, 0.1), undefined)
    assert.equal(w.walkY(q.x, 3, q.z - 1.336, 0.49), 3)
  }
  for (let x = 77.88; x <= 104.82; x += 0.18)
    assert.equal(w.walkY(x, 3, x < 89 ? 39.83 : 40.13, 0.533), 3, 'clear to east ' + x)
  for (let z = 19.97; z < 39.9; z += 0.18)
    assert.equal(w.walkY(z < 22.4 ? 105.93 : 104.875, 3, z, 0.56), 3, 'lift near ' + z)
})

test('A lift pin is reached only when the correct call button is available, not around a corner or on another storey', async () => {
  const { atDestination } = await import('../../../src/core/map.ts')
  const { jrLiftPlan } = await banks()
  const guide = await makeGuide(w, read)
  try {
    let near = 0
    for (const q of jrLiftPlan.pins) {
      const lift = liftAt(w, q)
      assert.ok(atDestination(w, q, q))
      for (const y of lift.levels.filter((n) => n !== q.y))
        assert.equal(atDestination(w, landing(lift, y), q), false)
      for (const a of [pin('midosujiGate'), pin('jrLift3Transfer'), pin('southTicketGate')]) {
        for (const p of guide(q)(a)) {
          if (dist(p, q) < 2.7 && liftAt(w, p) !== lift) near++
          assert.equal(
            atDestination(w, p, q),
            p.y === q.y && liftAt(w, p) === lift,
            JSON.stringify([q.id, p]),
          )
        }
      }
    }
    assert.ok(near > 12, 'probe early arrival before the last turn')
    for (const [goal, p] of [
      ['jrLift1', { x: 80.537, y: 3, z: 41.189 }],
      ['jrLift3', { x: 101.766, y: 0, z: 17.68 }],
    ]) {
      assert.ok(dist(p, pin(goal)) < 2.7)
      assert.ok(!atDestination(w, p, pin(goal)))
    }
  } finally {
    guide.dispose()
  }
})
