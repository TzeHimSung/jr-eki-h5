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
  deptStoreLifts,
  hankyuDeptLift,
  hanshinDeptLift,
  hanshinEastLift,
  hanshinWestLift,
} from '../../../src/stations/osaka/lifts/deptStoreLiftLayout.ts'

const pin = (id) => w.places.find((p) => p.id === id)
const controls = async (t) => {
  const camera = new PerspectiveCamera(),
    root = new Group()
  const c = await controller({ root, animate() {} }, camera, w)
  t.after(() => c.dispose())
  return { c, camera, root }
}

test('Hankyu (B2-13F) and Hanshin (B2-12F) Department Store lifts serve walkable public landings', () => {
  assert.deepEqual(
    hankyuDeptLift.levels.map((y) => w.floorLabel({ x: hankyuDeptLift.x, y, z: hankyuDeptLift.z })),
    ['B2', 'B1', '1F', '2F', '3F', '4F', '5F', '6F', '7F', '8F', '9F', '10F', '11F', '12F', '13F'],
  )
  assert.deepEqual(
    hanshinDeptLift.levels.map((y) => w.floorLabel({ x: hanshinDeptLift.x, y, z: hanshinDeptLift.z })),
    ['B2', 'B1', '1F', '2F', '3F', '4F', '5F', '6F', '7F', '8F', '9F'],
  )
  assert.deepEqual(
    hanshinWestLift.levels.map((y) => w.floorLabel({ x: hanshinWestLift.x, y, z: hanshinWestLift.z })),
    ['B1', '1F', '2F', '3F', '4F', '5F', '6F', '7F', '8F', '9F'],
  )
  assert.deepEqual(
    hanshinEastLift.levels.map((y) => w.floorLabel({ x: hanshinEastLift.x, y, z: hanshinEastLift.z })),
    ['B1', '1F', '2F', '3F', '4F', '5F', '6F', '7F', '8F', '9F', '11F', '12F'],
  )
  for (const lift of deptStoreLifts) {
    const skippedY = [12, 39, 56, 60].find((y) => !lift.levels.includes(y))
    for (const y of lift.levels) {
      const p = landing(lift, y)
      assert.equal(w.walkY(p.x, p.y, p.z, 0.4), y, `walkable landing at ${lift.name.en} y=${y}`)
      assert.equal(w.walkY(lift.x, y, lift.z), undefined, `blocked shaft at ${lift.name.en} y=${y}`)
      assert.equal(w.paid(p), false, `public landing at ${lift.name.en} y=${y}`)
      assert.equal(liftAt(w, p), lift, `callable at ${lift.name.en} y=${y}`)
      const [bx, bz] = localPoint(lift.x, lift.z, lift.shaft.yaw, 0, -(lift.shaft.depth / 2 + 1.2))
      assert.equal(liftAt(w, { x: bx, y, z: bz }), undefined)
      if (skippedY !== undefined) assert.equal(liftAt(w, { ...p, y: skippedY }), undefined)
    }
  }
})

test('Riding Hankyu (B2->2F->9F->12F->13F->B1) and Hanshin (B1->2F->1F) Department Store lifts preserves running mode', async (t) => {
  const { c, camera, root } = await controls(t)
  c.toggleRun()
  for (const [lift, pairs] of [
    [
      hankyuDeptLift,
      [
        [-12, 6],
        [6, 33],
        [33, 51],
        [51, 56],
        [56, -6],
        [-6, 0],
      ],
    ],
    [
      hanshinDeptLift,
      [
        [-12, 6],
        [6, 33],
        [33, 0],
        [0, -6],
      ],
    ],
    [
      hanshinWestLift,
      [
        [-6, 22],
        [22, 33],
        [33, 0],
      ],
    ],
    [
      hanshinEastLift,
      [
        [0, 33],
        [33, 45],
        [45, 51],
        [51, -6],
      ],
    ],
  ]) {
    for (const [from, to] of pairs) {
      const start = landing(lift, from)
      c.warp(start.x, start.y, start.z)
      assert.equal(liftAt(w, c.p), lift)
      assert.equal(c.takeLift(to), true)
      let ticks = 0
      while (c.ride && ticks++ < 800) c.frame(1 / 30, ticks / 30)
      assert.equal(c.ride, undefined)
      assert.equal(c.p.y, to)
      assert.ok(c.p.distanceTo(landing(lift, to)) < 0.05)
      assert.equal(c.running, true)
      assert.ok(root.visible && camera.layers.mask === 1)
    }
  }
})

test('Public routes connect Hankyu Depachika and Hanshin Snack Park across floors without crossing JR gates', async (t) => {
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['hankyuDeptLiftB2', 'hankyuDeptLift2'],
    ['hankyuDeptLift2', 'hankyuDeptLift9'],
    ['hankyuDeptLift9', 'hankyuDeptLift10'],
    ['hankyuFood', 'hankyuBeauty'],
    ['hankyuBeauty', 'hankyuFestivalPlaza'],
    ['hankyuFestivalPlaza', 'hankyuUmedaSouq'],
    ['hanshinDeptLiftB1', 'hanshinDeptLift2'],
    ['hanshinStore', 'hanshinDeck'],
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
  // Every multi-stop lift must obey the triangle inequality: never ride the same shaft twice in one path.
  for (const [fromId, toId] of [
    ['hankyuFood', 'hankyuAccessories'],
    ['hankyuAccessories', 'hankyuFood'],
    ['hankyuBeauty', 'hankyuAccessories'],
    ['kitteJapan', 'postOffice'],
    ['inogateLift3', 'barchica4'],
    ['grandGarden', 'grandGreenSouth'],
    ['hanshinDeptLift1', 'hanshinDeck'],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    assert.ok(a && b, `${fromId} -> ${toId}`)
    const path = guide(b)(a)
    assert.ok(path.length > 0, `route exists ${fromId} -> ${toId}`)
    const ridesByLift = new Map()
    for (let i = 1; i < path.length; i++) {
      const st = liftStep(w, path[i - 1], path[i])
      if (st) ridesByLift.set(st.lift, (ridesByLift.get(st.lift) ?? 0) + 1)
    }
    for (const [lift, count] of ridesByLift) {
      assert.equal(count, 1, `${fromId} -> ${toId} zigzagged ${count}x in ${lift.name.en}`)
    }
  }
})
