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
import {
  grandFrontLifts,
  grandFrontNorthLift,
  grandFrontSouthLift,
} from '../../../src/stations/osaka/lifts/grandFrontLiftLayout.ts'

const pin = (id) => w.places.find((p) => p.id === id)
const controls = async (t) => {
  const camera = new PerspectiveCamera(),
    root = new Group()
  const c = await controller({ root, animate() {} }, camera, w)
  t.after(() => c.dispose())
  return { c, camera, root }
}

test('Grand Front South and North lifts serve 1F and 2F with walkable public landings', () => {
  for (const lift of grandFrontLifts) {
    assert.deepEqual(
      lift.levels.map((y) => w.floorNames[w.floorIndex(y)]),
      ['1F', '2F'],
    )
    for (const y of lift.levels) {
      const p = landing(lift, y)
      assert.equal(w.walkY(p.x, p.y, p.z, 0.4), y, `walkable landing at y=${y}`)
      assert.equal(w.walkY(lift.x, y, lift.z), undefined, `blocked shaft at y=${y}`)
      assert.equal(w.paid(p), false, `public landing at y=${y}`)
      assert.equal(liftAt(w, p), lift, `callable at y=${y}`)
      const [bx, bz] = localPoint(lift.x, lift.z, lift.shaft.yaw, 0, -2.5)
      assert.equal(liftAt(w, { x: bx, y, z: bz }), undefined)
      assert.equal(liftAt(w, { ...p, y: -6 }), undefined)
    }
  }
})

test('Riding both Grand Front South and North lifts between 1F and 2F preserves running mode', async (t) => {
  const { c, camera, root } = await controls(t)
  c.toggleRun()
  for (const lift of [grandFrontSouthLift, grandFrontNorthLift]) {
    for (const [from, to] of [
      [0, 6],
      [6, 0],
    ]) {
      const start = landing(lift, from)
      c.warp(start.x, start.y, start.z)
      assert.equal(liftAt(w, c.p), lift)
      assert.equal(c.takeLift(to), true)
      let ticks = 0
      while (c.ride && ticks++ < 400) c.frame(1 / 30, ticks / 30)
      assert.equal(c.ride, undefined)
      assert.equal(c.p.y, to)
      assert.ok(c.p.distanceTo(landing(lift, to)) < 0.05)
      assert.equal(c.running, true)
      assert.ok(root.visible && camera.layers.mask === 1)
    }
  }
})

test('Public routes connect Knowledge Plaza, Grand Front South and North lifts without entering JR gates', async (t) => {
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['gfoSouthLift1', 'gfoSouthLift2'],
    ['gfoNorthLift1', 'gfoNorthLift2'],
    ['knowledgePlaza', 'gfoNorthLift2'],
    ['gfoSouthLift2', 'gfoNorthLift1'],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    assert.ok(a && b, `${fromId} -> ${toId}`)
    const path = guide(b)(a)
    assert.ok(path.length > 0, `route exists ${fromId} -> ${toId}`)
    for (const pt of path) assert.equal(w.paid(pt), false)
    for (let i = 1; i < path.length; i++) {
      const p = path[i - 1],
        q = path[i]
      if (Math.abs(q.y - p.y) >= 1 && Math.hypot(q.x - p.x, q.z - p.z) < 0.2) {
        assert.ok(liftStep(w, p, q))
      }
    }
  }
})
