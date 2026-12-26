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
  ggoLift,
  ggoLiftYaw,
  ggoLifts,
  ggoParkTowerLift,
  ggoParkTowerLiftYaw,
} from '../../../src/stations/osaka/lifts/ggoLiftLayout.ts'

const pin = (id) => w.places.find((p) => p.id === id)
const controls = async (t) => {
  const camera = new PerspectiveCamera(),
    root = new Group()
  const c = await controller({ root, animate() {} }, camera, w)
  t.after(() => c.dispose())
  return { c, camera, root }
}

test('Grand Green Osaka South Gate Tower (東) and Park Tower (西1) lifts serve B1–3F with walkable public landings', () => {
  assert.deepEqual([...ggoLifts], [ggoLift, ggoParkTowerLift])
  for (const [lift, yaw, label] of [
    [ggoLift, ggoLiftYaw, 'ggoLift'],
    [ggoParkTowerLift, ggoParkTowerLiftYaw, 'ggoParkTowerLift'],
  ]) {
    assert.deepEqual(
      lift.levels.map((y) => w.floorNames[w.floorIndex(y)]),
      ['B1', '1F', '2F', '3F'],
      label,
    )
    assert.deepEqual(lift.numbers, [-1, 1, 2, 3], label)
    for (const y of lift.levels) {
      const p = landing(lift, y)
      assert.equal(w.walkY(p.x, p.y, p.z, 0.4), y, `${label} landing walkable at y=${y}`)
      assert.equal(w.walkY(lift.x, y, lift.z), undefined, `${label} closed shaft blocked at y=${y}`)
      assert.equal(w.paid(p), false, `${label} public landing at y=${y}`)
      assert.equal(liftAt(w, p), lift, `${label} callable at y=${y}`)
      // Unserved rear side & unserved floor (4F, y=15) cannot call lift
      const [bx, bz] = localPoint(lift.x, lift.z, yaw, 0, -2.5)
      assert.equal(liftAt(w, { x: bx, y, z: bz }), undefined, `${label} rear blocked at y=${y}`)
      assert.equal(liftAt(w, { ...p, y: 15 }), undefined, `${label} unserved 4F blocked`)
    }
  }
  // Curated P1 pin budget: ggoLift has B1/1F/2F/3F; ggoParkTowerLift exposes ONLY 1F & 3F pins
  for (const id of ['ggoLiftB1', 'ggoLift1', 'ggoLift2', 'ggoLift3', 'ggoParkTowerLift1', 'ggoParkTowerLift3']) {
    assert.ok(pin(id), `expected curated pin ${id}`)
  }
  assert.equal(pin('ggoParkTowerLiftB1'), undefined)
  assert.equal(pin('ggoParkTowerLift2'), undefined)
})

test('Riding Grand Green South Gate Tower and Park Tower lifts across B1–3F preserves running mode', async (t) => {
  const { c, camera, root } = await controls(t)
  c.toggleRun()
  assert.equal(c.running, true)
  for (const [lift, trips] of [
    [
      ggoLift,
      [
        [-6, 12],
        [12, 6],
        [6, 0],
        [0, -6],
      ],
    ],
    [
      ggoParkTowerLift,
      [
        [-6, 0],
        [0, 6],
        [6, 12],
        [12, -6],
      ],
    ],
  ]) {
    for (const [from, to] of trips) {
      const start = landing(lift, from)
      c.warp(start.x, start.y, start.z)
      assert.equal(liftAt(w, c.p), lift)
      assert.equal(c.takeLift(to), true)
      assert.ok(c.ride)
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

test('Public routes connect Time Out Market B1, Grand Green South 1F–3F and Park Tower West-1 without crossing JR gates', async (t) => {
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['timeOutMarket', 'ggoLift2'],
    ['timeOutMarket', 'ggoLift3'],
    ['ggoLiftB1', 'grandGreenSouth'],
    ['grandGreenSouth', 'timeOutMarket'],
    ['ggoLift1', 'ggoLift3'],
    ['timeOutMarket', 'ggoParkTowerLift1'],
    ['ggoParkTowerLift1', 'ggoParkTowerLift3'],
    ['grandGreenSouth', 'ggoParkTowerLift3'],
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
