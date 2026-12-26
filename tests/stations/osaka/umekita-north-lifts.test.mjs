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
  greenPlaceLift,
  jamBaseLift,
  umekitaNorthLifts,
} from '../../../src/stations/osaka/lifts/umekitaNorthLiftLayout.ts'

const pin = (id) => w.places.find((p) => p.id === id)
const controls = async (t) => {
  const camera = new PerspectiveCamera(),
    root = new Group()
  const c = await controller({ root, animate() {} }, camera, w)
  t.after(() => c.dispose())
  return { c, camera, root }
}

test('Umekita Green Place (B1-3F) and Grand Green North JAM BASE (1F-3F) lifts have walkable public landings', () => {
  assert.deepEqual(
    greenPlaceLift.levels.map((y) => w.floorNames[w.floorIndex(y)]),
    ['B1', '1F', '2F', '3F'],
  )
  assert.deepEqual(
    jamBaseLift.levels.map((y) => w.floorNames[w.floorIndex(y)]),
    ['1F', '2F', '3F'],
  )
  assert.deepEqual(jamBaseLift.numbers, [1, 2, 3])
  assert.ok(pin('jamBaseLift3'), 'jamBaseLift3 curated pin registered')
  for (const lift of umekitaNorthLifts) {
    for (const y of lift.levels) {
      const p = landing(lift, y)
      assert.equal(w.walkY(p.x, p.y, p.z, 0.4), y, `walkable landing at y=${y}`)
      assert.equal(w.walkY(lift.x, y, lift.z), undefined, `blocked shaft at y=${y}`)
      assert.equal(w.paid(p), false, `public landing at y=${y}`)
      assert.equal(liftAt(w, p), lift, `callable at y=${y}`)
      const [bx, bz] = localPoint(lift.x, lift.z, lift.shaft.yaw, 0, -(lift.shaft.depth / 2 + 1.2))
      assert.equal(liftAt(w, { x: bx, y, z: bz }), undefined)
      assert.equal(liftAt(w, { ...p, y: -12 }), undefined)
      assert.equal(liftAt(w, { ...p, y: 15 }), undefined)
    }
  }
})

test('Riding Umekita Green Place (1F->3F->2F) and JAM BASE (1F->3F->2F->1F) lifts preserves running mode', async (t) => {
  const { c, camera, root } = await controls(t)
  c.toggleRun()
  for (const [lift, pairs] of [
    [
      greenPlaceLift,
      [
        [0, 12],
        [12, 6],
        [6, 0],
      ],
    ],
    [
      jamBaseLift,
      [
        [0, 12],
        [12, 6],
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

test('Public routes connect Umekita Green Place and JAM BASE lifts across 1F–3F without crossing JR gates', async (t) => {
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['greenPlaceLift1', 'greenPlaceLift3'],
    ['greenPlaceLift3', 'umekitaGreenPlace'],
    ['jamBaseLift1', 'jamBase'],
    ['grandGreenNorth', 'jamBaseLift2'],
    ['jamBaseLift1', 'jamBaseLift3'],
    ['jamBase', 'jamBaseLift3'],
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
