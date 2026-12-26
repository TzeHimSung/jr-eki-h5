import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { controller } from '../../../src/core/controller.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { localPoint } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import {
  gfoNorthWestLift,
  gfoSouthEastLift,
  grandFrontLifts,
  grandFrontNorthLift,
  grandFrontSouthLift,
  umekitaCellarLift,
} from '../../../src/stations/osaka/lifts/grandFrontLiftLayout.ts'

const pin = (id) => w.places.find((p) => p.id === id)
const controls = async (t) => {
  const camera = new PerspectiveCamera(),
    root = new Group()
  const c = await controller({ root, animate() {} }, camera, w)
  t.after(() => c.dispose())
  return { c, camera, root }
}
const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/

const banks = [
  [grandFrontSouthLift, ['B1', '1F', '2F', '3F', '4F', '5F', '6F', '7F', '8F', '9F']],
  [gfoSouthEastLift, ['B1', '1F', '2F', '3F', '4F', '5F', '6F', '7F', '8F', '9F']],
  [grandFrontNorthLift, ['B1', '1F', '2F', '3F', '4F', '5F']],
  [gfoNorthWestLift, ['B1', '1F', '2F', '3F', '4F', '5F']],
  [umekitaCellarLift, ['B1', '1F']],
]

test('Grand Front Phase 3 lift banks: South dual-core B1-9F, North dual-core B1-5F, Umekita Cellar B1-1F', () => {
  assert.equal(grandFrontLifts.length, 5)
  assert.ok(grandFrontSouthLift.levels.length === 10 && grandFrontSouthLift.levels.length > 8)
  assert.ok(gfoSouthEastLift.levels.length === 10 && gfoSouthEastLift.levels.length > 8)
  assert.equal(grandFrontNorthLift.levels.length, 6)
  assert.equal(gfoNorthWestLift.levels.length, 6)
  for (const [lift] of banks) assert.ok(w.lifts.includes(lift), `${lift.name.en} registered in world lifts`)
  for (const [lift, labels] of banks) {
    assert.deepEqual(
      lift.levels.map((y) => w.floorLabel(landing(lift, y))),
      labels,
      `${lift.name.en} floor labels`,
    )
    assert.equal(lift.stops.length, lift.levels.length)
    assert.equal(lift.numbers.length, lift.levels.length)
    assert.equal(lift.shaft.sides.length, lift.levels.length)
    assert.equal(cjk.test(lift.name.en), false)
    for (const stop of lift.stops) assert.equal(cjk.test(stop.en), false, `CJK in stop en: ${stop.en}`)
    for (const y of lift.levels) {
      const p = landing(lift, y)
      assert.equal(w.walkY(p.x, p.y, p.z, 0.4), y, `${lift.name.en} walkable landing at y=${y}`)
      assert.equal(w.walkY(lift.x, y, lift.z), undefined, `${lift.name.en} blocked shaft at y=${y}`)
      assert.equal(w.paid(p), false, `${lift.name.en} public landing at y=${y}`)
      assert.equal(liftAt(w, p), lift, `${lift.name.en} callable at y=${y}`)
      // Non-door side (behind the shaft) never calls the car.
      const [bx, bz] = localPoint(lift.x, lift.z, lift.shaft.yaw, 0, -2.5)
      assert.equal(liftAt(w, { x: bx, y, z: bz }), undefined, `${lift.name.en} back side at y=${y}`)
    }
    // Out-of-range storeys never call the car.
    const p = landing(lift, lift.levels[0])
    for (const y of [-12, 22, 26, 29.5, 33, 39, 76].filter((y) => !lift.levels.includes(y)))
      assert.equal(liftAt(w, { ...p, y }), undefined, `${lift.name.en} out-of-range y=${y}`)
  }
  assert.equal(liftAt(w, { ...landing(grandFrontNorthLift, 0), y: 22 }), undefined)
  assert.equal(liftAt(w, { ...landing(gfoNorthWestLift, 0), y: 22 }), undefined)
  assert.equal(liftAt(w, { ...landing(umekitaCellarLift, 0), y: 6 }), undefined)
})

test('Riding all five Grand Front lift banks (South B1<->9F & North B1<->5F) preserves running mode and allows reverse exits', async (t) => {
  const { c, camera, root } = await controls(t)
  c.toggleRun()
  for (const [lift, from, to] of [
    [grandFrontSouthLift, -6, 33],
    [grandFrontSouthLift, 33, -6],
    [grandFrontSouthLift, 22, 29.5],
    [gfoSouthEastLift, -6, 33],
    [gfoSouthEastLift, 33, 26],
    [gfoSouthEastLift, 26, -6],
    [grandFrontNorthLift, -6, 18],
    [grandFrontNorthLift, 18, -6],
    [grandFrontNorthLift, 12, 15],
    [gfoNorthWestLift, -6, 18],
    [gfoNorthWestLift, 18, -6],
    [gfoNorthWestLift, 6, 12],
    [umekitaCellarLift, 0, -6],
    [umekitaCellarLift, -6, 0],
  ]) {
    const start = landing(lift, from)
    c.warp(start.x, start.y, start.z, lift.shaft.yaw)
    assert.equal(liftAt(w, c.p), lift)
    assert.equal(c.takeLift(from), false, `${lift.name.en} same-floor call refused`)
    assert.equal(c.takeLift(39), false, `${lift.name.en} unserved floor refused`)
    assert.equal(c.takeLift(to), true, `${lift.name.en} ${from} -> ${to}`)
    let ticks = 0
    while (c.ride && ticks++ < 1200) c.frame(1 / 30, ticks / 30)
    assert.equal(c.ride, undefined)
    assert.equal(c.p.y, to)
    const end = landing(lift, to)
    assert.ok(c.p.distanceTo(new Vector3(end.x, end.y, end.z)) < 0.06)
    assert.equal(c.running, true, `${lift.name.en} keeps running mode`)
    assert.ok(root.visible && camera.layers.mask === 1)
    const exited = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(exited) > 0.5 && c.p.y === to, `${lift.name.en} reverse exit on y=${to}`)
  }
})

test('Public routes connect Grand Front South B1-9F, North and Umekita Cellar lifts without entering JR gates', async (t) => {
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['gfoSouthLift1', 'gfoSouthLift2'],
    ['gfoNorthLift1', 'gfoNorthLift2'],
    ['knowledgePlaza', 'gfoNorthLift2'],
    ['gfoSouthLift2', 'gfoNorthLift1'],
    ['gfoSouthLiftB1', 'gfoSouthLift9'],
    ['gfoSouthEastLift2', 'gfoSouthEastLift9'],
    ['gfoSouthLift7', 'gfoSouthEastLift8'],
    ['gfoNorthLiftB1', 'gfoNorthLift5'],
    ['gfoNorthWestLift2', 'gfoNorthWestLift5'],
    ['gfoNorthLift3', 'gfoNorthWestLift4'],
    ['gfoNorthWestLiftB1', 'gfoNorthLiftB1'],
    ['atriumPlaza', 'gfoNorthLift5'],
    ['atriumPlaza', 'gfoNorthWestLiftB1'],
    ['umekitaCellarLift1', 'umekitaCellarLiftB1'],
    ['umekitaCellarLiftB1', 'gfoSouthEastLiftB1'],
    ['atriumPlaza', 'gfoSouthLift9'],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    assert.ok(a && b, `${fromId} -> ${toId}`)
    const path = guide(b)(a)
    assert.ok(path.length > 0, `route exists ${fromId} -> ${toId}`)
    for (const pt of path) assert.equal(w.paid(pt), false, `${fromId} -> ${toId} stays public`)
    for (let i = 1; i < path.length; i++) {
      const p = path[i - 1],
        q = path[i]
      if (Math.abs(q.y - p.y) >= 1 && Math.hypot(q.x - p.x, q.z - p.z) < 0.2) {
        assert.ok(liftStep(w, p, q), `vertical jump without lift on ${fromId} -> ${toId}`)
      }
    }
    assert.equal(w.floorLabel(path.at(-1)), w.floorLabel(b))
  }
})
