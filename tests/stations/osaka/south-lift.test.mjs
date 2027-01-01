import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera } from 'three'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { controller } from '../../../src/core/controller.ts'
import { makeGuide } from '../../../src/core/route.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const scene = () => import('../../../src/stations/osaka/districts/south/sunLayout.ts')
const logic = () => import('../../../src/core/lift.ts')
const pin = (id) => w.places.find((p) => p.id === id)
const controls = async (t) => {
  const camera = new PerspectiveCamera(),
    root = new Group()
  const c = await controller({ root, animate() {} }, camera, w)
  t.after(() => c.dispose())
  return { c, camera, root }
}

test('Northeast restaurant cars at LUCUA SOUTH have public landings at 1F, 14F and 16F only', async () => {
  const { southExpress: r } = await scene()
  const { liftAt, landing } = await logic()
  assert.deepEqual(
    r.levels.map((y) => w.floorNames[w.floorIndex(y)]),
    ['1F', '14F', '16F'],
  )
  assert.deepEqual(
    w.lifts.filter((b) => b.levels.some((y) => !w.paid(landing(b, y)))),
    [
      r,
      (await import('../../../src/stations/osaka/lifts/herbisLiftLayout.ts')).herbisLift,
      (await import('../../../src/stations/osaka/lifts/atriumLiftLayout.ts')).atriumLift,
      (await import('../../../src/stations/osaka/lifts/carillonLiftLayout.ts')).carillonLift,
      (await import('../../../src/stations/osaka/lifts/cinemaLiftLayout.ts')).cinemaLift,
      ...(await import('../../../src/stations/osaka/lifts/kitteLiftLayout.ts')).kitteLifts,
      ...(await import('../../../src/stations/osaka/lifts/linksLiftLayout.ts')).linksLifts,
      (await import('../../../src/stations/osaka/lifts/sanbangaiLiftLayout.ts')).sanbangaiLift,
      ...(await import('../../../src/stations/osaka/lifts/inogateLiftLayout.ts')).inogateLifts,
      ...(await import('../../../src/stations/osaka/lifts/ggoLiftLayout.ts')).ggoLifts,
      ...(await import('../../../src/stations/osaka/lifts/grandFrontLiftLayout.ts')).grandFrontLifts,
      ...(await import('../../../src/stations/osaka/lifts/umekitaNorthLiftLayout.ts')).umekitaNorthLifts,
      ...(await import('../../../src/stations/osaka/lifts/deptStoreLiftLayout.ts')).deptStoreLifts,
      ...(await import('../../../src/stations/osaka/lifts/terminalLiftLayout.ts')).terminalLifts,
      (await import('../../../src/stations/osaka/lifts/southGateBridgeLiftLayout.ts')).southGateBridgeLift,
      (await import('../../../src/stations/osaka/lifts/southGateLiftULayout.ts')).southGateLiftU,
      (await import('../../../src/stations/osaka/lifts/southLocalLiftLayout.ts')).southLocalLift,
      ...(await import('../../../src/stations/osaka/lifts/lucuaInteriorLiftsLayout.ts')).lucuaInteriorLifts,
      ...(await import('../../../src/stations/osaka/lifts/daimaruInteriorLiftsLayout.ts')).daimaruInteriorLifts,
      (await import('../../../src/stations/osaka/lifts/granviaExpressLiftLayout.ts')).granviaExpressLift,
      ...(await import('../../../src/stations/osaka/lifts/undergroundPublicLiftLayout.ts')).undergroundPublicLifts,
      ...(await import('../../../src/stations/osaka/lifts/eastLandmarkLiftLayout.ts')).eastLandmarkLifts,
      (await import('../../../src/stations/osaka/station/skyCorridorLayout.ts')).westCorridorLift,
    ],
  )
  for (const level of r.levels) {
    const p = landing(r, level)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.4), level)
    assert.equal(w.walkY(r.x, level, r.z - 1.2), undefined, 'closed car')
    assert.equal(liftAt(w, p), r)
    for (const d of [-1, 1]) assert.equal(liftAt(w, { ...p, x: p.x + d * r.offset }), r)
    assert.equal(liftAt(w, { ...p, z: r.z - 0.8 }), undefined)
    assert.equal(liftAt(w, { ...p, y: 6 }), undefined)
  }
})

test('The ride closes both doors before a continuous ascent and returns to the public side without changing pace', async (t) => {
  const { southExpress: r } = await scene()
  const { landing } = await logic()
  const { c, camera, root } = await controls(t)
  c.toggleRun()
  assert.equal(c.takeLift(65), false, 'no remote boarding')
  for (const [from, to, car] of [
    [0, 65, 1],
    [65, 56, -1],
    [56, 0, 1],
    [0, 56, -1],
    [56, 65, -1],
    [65, 0, -1],
  ]) {
    const p = landing(r, from)
    c.warp(p.x + r.offset * car, p.y, p.z, 0)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(60), false)
    assert.equal(c.takeLift(to), true)
    assert.equal(c.takeLift(to), false)
    let last = c.p.y,
      doors = 0,
      ticks = 0
    for (let i = 0; i < 900 && c.ride; i++) {
      c.keys.add('KeyW')
      c.frame(1 / 30, i / 30)
      const s = c.ride
      if (!s) break
      assert.equal(s.car, car)
      if (s.open > 0.999) doors++
      assert.ok(Math.abs(c.p.y - last) < 0.5)
      assert.ok((c.p.y - last) * Math.sign(to - from) >= 0)
      if (s.y !== from && s.y !== to) {
        ticks++
        assert.equal(s.open, 0)
        assert.ok(!root.visible)
        assert.equal(camera.layers.mask, 2, 'closed car excludes intermediate floors')
        assert.ok(Math.abs(camera.position.x - r.x - car * r.offset) < 0.1)
        assert.ok(camera.position.z < r.z - 0.68 && camera.position.z > r.z - 2.46)
      }
      last = c.p.y
    }
    assert.equal(c.ride, undefined)
    assert.ok(doors > 31 && ticks > 40)
    assert.ok(c.p.distanceTo(landing(r, to)) < 0.05)
    assert.equal(c.running, true)
    c.frame(0.016, 20)
    assert.equal(c.p.y, to)
    assert.ok(root.visible && camera.layers.mask === 1)
  }
})
test('Warping out of a ride releases its camera layer and motion', async (t) => {
  const { southExpress: r } = await scene()
  const { landing } = await logic()
  const { c, camera, root } = await controls(t)
  const p = landing(r, 0)
  c.warp(p.x, p.y, p.z)
  c.takeLift(65)
  for (let i = 0; i < 167; i++) c.frame(1 / 30, i / 30)
  assert.ok(c.p.y > 0 && c.p.y < 65)
  c.warp(w.start.x, w.start.y, w.start.z)
  c.frame(0.017, 6)
  assert.equal(c.ride, undefined)
  assert.ok(c.p.distanceTo(w.start) < 0.001)
  assert.ok(root.visible && camera.layers.mask === 1)
})

test('The guide uses actual lift landings to reach both restaurant floors and the public sun terrace', async (t) => {
  const { liftStep } = await logic()
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  for (const start of [w.start, pin('grandFrontSouth'), pin('track21'), pin('granvia')]) {
    for (const id of ['sunPlaza', 'southDining14', 'southDining16', 'sunClock']) {
      const goal = pin(id)
      assert.ok(goal, id)
      for (const [a, b] of [
        [start, goal],
        [goal, start],
      ]) {
        const path = guide(b)(a)
        assert.ok(path.length, id)
        let rides = 0
        for (let i = 1; i < path.length; i++) {
          const p = path[i - 1],
            q = path[i]
          if (Math.abs(q.y - p.y) < 0.46) continue
          const change = liftStep(w, p, q)
          assert.ok(change, JSON.stringify([p, q]))
          assert.ok(!w.paid(p) && !w.paid(q))
          rides++
        }
        assert.equal(rides, 1)
      }
    }
  }
})
