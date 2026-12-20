import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera } from 'three'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { controller } from '../../../src/core/controller.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { localPoint } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { ggoLift, ggoLiftYaw } from '../../../src/stations/osaka/lifts/ggoLiftLayout.ts'

const pin = (id) => w.places.find((p) => p.id === id)
const controls = async (t) => {
  const camera = new PerspectiveCamera(),
    root = new Group()
  const c = await controller({ root, animate() {} }, camera, w)
  t.after(() => c.dispose())
  return { c, camera, root }
}

test('Grand Green Osaka South lift serves B1 Time Out Market, 1F and 2F with walkable public landings', () => {
  assert.deepEqual(
    ggoLift.levels.map((y) => w.floorNames[w.floorIndex(y)]),
    ['B1', '1F', '2F'],
  )
  assert.deepEqual(ggoLift.numbers, [-1, 1, 2])
  for (const y of ggoLift.levels) {
    const p = landing(ggoLift, y)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.4), y, `landing walkable at y=${y}`)
    assert.equal(w.walkY(ggoLift.x, y, ggoLift.z), undefined, `closed shaft blocked at y=${y}`)
    assert.equal(w.paid(p), false, `public landing at y=${y}`)
    assert.equal(liftAt(w, p), ggoLift, `callable at y=${y}`)
    // Unserved rear side & unserved floor (3F) cannot call lift
    const [bx, bz] = localPoint(ggoLift.x, ggoLift.z, ggoLiftYaw, 0, -2.5)
    assert.equal(liftAt(w, { x: bx, y, z: bz }), undefined)
    assert.equal(liftAt(w, { ...p, y: 12 }), undefined)
  }
})

test('Riding Grand Green South lift from B1 Time Out Market to 2F and back preserves running mode', async (t) => {
  const { c, camera, root } = await controls(t)
  c.toggleRun()
  assert.equal(c.running, true)
  for (const [from, to] of [
    [-6, 6],
    [6, 0],
    [0, -6],
  ]) {
    const start = landing(ggoLift, from)
    c.warp(start.x, start.y, start.z)
    assert.equal(liftAt(w, c.p), ggoLift)
    assert.equal(c.takeLift(to), true)
    assert.ok(c.ride)
    let ticks = 0
    while (c.ride && ticks++ < 500) c.frame(1 / 30, ticks / 30)
    assert.equal(c.ride, undefined)
    assert.equal(c.p.y, to)
    assert.ok(c.p.distanceTo(landing(ggoLift, to)) < 0.05)
    assert.equal(c.running, true)
    assert.ok(root.visible && camera.layers.mask === 1)
  }
})

test('Public routes connect Time Out Market B1 and Grand Green South 1F/2F without crossing JR gates', async (t) => {
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['timeOutMarket', 'ggoLift2'],
    ['ggoLiftB1', 'grandGreenSouth'],
    ['grandGreenSouth', 'timeOutMarket'],
    ['ggoLift1', 'ggoLift2'],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    assert.ok(a && b, `${fromId} -> ${toId}`)
    const path = guide(b)(a)
    assert.ok(path.length > 0, `route exists ${fromId} -> ${toId}`)
    for (const pt of path) assert.equal(w.paid(pt), false, `public route stays unpaid: ${fromId} -> ${toId}`)
    for (let i = 1; i < path.length; i++) {
      const p = path[i - 1],
        q = path[i]
      if (Math.abs(q.y - p.y) >= 1 && Math.hypot(q.x - p.x, q.z - p.z) < 0.2) {
        assert.ok(liftStep(w, p, q), `vertical jump uses real lift step`)
      }
    }
  }
})
