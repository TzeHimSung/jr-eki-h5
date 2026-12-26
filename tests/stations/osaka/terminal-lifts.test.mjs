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
  daimaruLift,
  hankyuTerminalLift,
  terminalLifts,
} from '../../../src/stations/osaka/lifts/terminalLiftLayout.ts'

const pin = (id) => w.places.find((p) => p.id === id)
const controls = async (t) => {
  const camera = new PerspectiveCamera(),
    root = new Group()
  const c = await controller({ root, animate() {} }, camera, w)
  t.after(() => c.dispose())
  return { c, camera, root }
}

test('Hankyu Osaka-Umeda (1F-3F) and Daimaru South Gate (B1-2F) lifts serve walkable public landings', () => {
  assert.ok(w.lifts.length >= 55, `expected >= 55 lifts, got ${w.lifts.length}`)
  assert.deepEqual(
    hankyuTerminalLift.levels.map((y) => w.floorNames[w.floorIndex(y)]),
    ['1F', '2F', '3F'],
  )
  assert.deepEqual(
    daimaruLift.levels.map((y) => w.floorNames[w.floorIndex(y)]),
    ['B1', '1F', '2F'],
  )
  for (const lift of terminalLifts) {
    for (const y of lift.levels) {
      const p = landing(lift, y)
      assert.equal(w.walkY(p.x, p.y, p.z, 0.4), y, `walkable landing at y=${y}`)
      assert.equal(w.walkY(lift.x, y, lift.z), undefined, `blocked shaft at y=${y}`)
      assert.equal(w.paid(p), false, `public landing at y=${y}`)
      assert.equal(liftAt(w, p), lift, `callable at y=${y}`)
      const [bx, bz] = localPoint(lift.x, lift.z, lift.shaft.yaw, 0, -(lift.shaft.depth / 2 + 1.2))
      assert.equal(liftAt(w, { x: bx, y, z: bz }), undefined)
      assert.equal(liftAt(w, { ...p, y: -12 }), undefined)
    }
  }
})

test('Riding Hankyu Terminal (1F->3F->2F) and Daimaru South Gate (1F->2F->1F) lifts preserves running mode', async (t) => {
  const { c, camera, root } = await controls(t)
  c.toggleRun()
  for (const [lift, pairs] of [
    [
      hankyuTerminalLift,
      [
        [0, 12],
        [12, 6],
        [6, 0],
      ],
    ],
    [
      daimaruLift,
      [
        [0, 6],
        [6, 0],
      ],
    ],
  ]) {
    for (const [from, to] of pairs) {
      const start = landing(lift, from)
      c.warp(start.x, start.y, start.z)
      assert.equal(liftAt(w, c.p), lift)
      assert.equal(c.takeLift(to), true)
      let ticks = 0
      while (c.ride && ticks++ < 500) c.frame(1 / 30, ticks / 30)
      assert.equal(c.ride, undefined)
      assert.equal(c.p.y, to)
      assert.ok(c.p.distanceTo(landing(lift, to)) < 0.05)
      assert.equal(c.running, true)
      assert.ok(root.visible && camera.layers.mask === 1)
    }
  }
})

test('Public routes connect Hankyu 1F-3F gates and Daimaru 1F-2F concourses without crossing JR gates or zigzagging', async (t) => {
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['hankyuTerminalLift1', 'hankyuTerminalLift3'],
    ['bigman', 'hankyuThird'],
    ['daimaruLift1', 'daimaruLift2'],
    ['daimaru', 'southGate'],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    assert.ok(a && b, `${fromId} -> ${toId}`)
    const path = guide(b)(a)
    assert.ok(path.length > 0, `route exists ${fromId} -> ${toId}`)
    const byLift = new Map()
    for (let i = 0; i < path.length; i++) {
      assert.equal(w.paid(path[i]), false)
      if (i > 0) {
        const st = liftStep(w, path[i - 1], path[i])
        if (st) byLift.set(st.lift, (byLift.get(st.lift) ?? 0) + 1)
        else if (Math.abs(path[i].y - path[i - 1].y) >= 1 && Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z) < 0.2) {
          assert.fail('unregistered vertical jump')
        }
      }
    }
    for (const [lift, count] of byLift) assert.equal(count, 1, `zigzagged in ${lift.name.en}`)
  }
})
