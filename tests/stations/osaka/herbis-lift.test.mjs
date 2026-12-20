import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import * as rides from '../../../src/core/lift.ts'
import { rampPoint, localPoint } from '../../../src/core/world.ts'
import { makeGuide } from '../../../src/core/route.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { herbisAt, inHerbis } from '../../../src/stations/osaka/districts/west/herbisLayout.ts'
import data from '../../../public/stations/osaka/street.json' with { type: 'json' }

const pin = (id) => w.places.find((p) => p.id === id)
const bank = () => w.lifts.find((b) => b.name.en.includes('Herbis'))
const read = (file) => gunzipSync(readFileSync('public/stations/osaka/' + file))

test('6-71 serves Garden Avenue, the street-level terminal and the elevated street rather than the solid LOD1 object', () => {
  const b = bank()
  assert.ok(b)
  const node = data.walkways.find((s) => s.id === 'n5887068978')
  assert.equal(node.ref, '6-71')
  assert.deepEqual([b.x, b.z], [node.x, node.z])
  assert.ok(!w.buildings.find((q) => q.id === 'lod1_-227:152'))
  assert.deepEqual(b.levels, [-6, 0, 6])
  assert.deepEqual(b.numbers, [-2, -1, 1])
  assert.deepEqual(b.numbers.map(rides.liftFloor), ['B2', 'B1', '1F'])
  assert.deepEqual(b.shaft.sides, [1, -1, -1])
  for (const [i, y] of b.levels.entries()) {
    const a = landing(b, y)
    assert.ok(!w.paid(a))
    assert.equal(w.walkY(a.x, y, a.z, 0.63), y)
    assert.equal(w.walkY(b.x, y, b.z), undefined)
    const p = pin(['herbisLiftB2', 'herbisLiftB1', 'herbisLift1'][i])
    assert.ok(p && p.jp.includes('6-71'))
    assert.equal(liftAt(w, p), b)
    assert.equal(w.floorLabel(p), ['B2', 'B1', '1F'][i])
    assert.equal(w.zone(p).id, p.id)
    for (const u of [-0.72, 0, 0.72])
      for (const d of [2.13, 2.69, 3.52]) {
        const [x, z] = localPoint(b.x, b.z, b.shaft.yaw, u, d * b.shaft.sides[i])
        assert.equal(w.walkY(x, y, z, 0.324), y, 'approach ' + [x, z, y])
        assert.equal(liftAt(w, { x, y, z }), b)
        assert.ok(!liftAt(w, { x: b.x * 2 - x, y, z: b.z * 2 - z }))
      }
  }
  assert.equal(w.floorLabel(pin('garden')), 'B1')
  assert.equal(w.floorLabel(pin('herbisBus')), 'B1')
  assert.equal(w.floorLabel(pin('herbisLobby')), 'B1')
  assert.equal(w.floorLabel(pin('kitte')), '1F')
  assert.equal(w.floorLabel(pin('jrLift3Transfer')), 'M2')
})
test('the public guide takes all six Herbis lift legs without diving through a paid route', async (t) => {
  const b = bank()
  assert.ok(b)
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  function path(from, to) {
    const pp = guide(to)(from)
    assert.ok(pp.length && !pp.some(w.paid), JSON.stringify([from, to]))
    return pp.flatMap((p, j) => (j ? [liftStep(w, pp[j - 1], p)] : [])).filter(Boolean)
  }
  for (const y of b.levels)
    for (const Y of b.levels)
      if (y !== Y) {
        const steps = path(landing(b, y), landing(b, Y))
        assert.deepEqual(steps, [{ lift: b, from: y, to: Y }])
      }
  for (const place of ['herbisBus', 'herbisLobby']) {
    const steps = path(pin('garden'), pin(place))
    assert.equal(steps.length, 1)
    assert.equal(steps[0].lift, b)
    assert.equal(steps[0].to, 0)
  }
  for (const from of ['westGate', 'herbisBus', 'garden']) path(pin(from), pin('herbisOffice'))
})
test('the separate fixed stair reaches the survey opening while the terrace walk stays clear', () => {
  const r = w.ramps.find((r) => r.from.y === -6 && Math.hypot(r.to.x + 204.5, r.to.z - 151.9) < 0.36)
  assert.ok(r && !r.moving && r.length >= 8)
  for (const u of [-0.61, 0, 0.61])
    for (let i = -11; i < 114; i++) {
      const q = rampPoint(r, r.length * i * 0.01, u)
      const y = Math.max(-6, Math.min(0, q.y))
      assert.ok(Math.abs(w.walkY(q.x, y, q.z) - y) < 0.03, 'stairs ' + [i, u])
    }
  for (let u = -20; u <= 26; u += 0.15) {
    const [x, z] = herbisAt(u, 0.416)
    assert.equal(w.walkY(x, 6, z, 0.62), 6)
    assert.ok(!w.paid({ x, y: 6, z }))
  }
  const [east, v] = inHerbis(-227.1, 152.2)
  assert.ok(east > 31 && v < 0)
})
test('all six approaches lead out of the selected face, without displaying JR floors or changing pace', async (t) => {
  const b = bank(),
    root = new T.Group(),
    cam = new T.PerspectiveCamera()
  assert.ok(b)
  const c = await controller({ root, animate() {} }, cam, w)
  t.after(() => c.dispose())
  c.toggleRun()
  for (const y of b.levels)
    for (const h of b.levels)
      if (y !== h) {
        const a = landing(b, y),
          q = landing(b, h)
        c.warp(a.x, y, a.z, 0.3)
        assert.ok(!c.takeLift(12))
        assert.ok(c.takeLift(h))
        let ticks = 0
        for (let i = 0; i < 680 && c.ride; i++) {
          c.frame(1 / 40, i / 40)
          if (c.ride?.moving) {
            assert.ok(b.numbers.includes(c.ride.floor))
            assert.equal(cam.layers.mask, 2)
            assert.equal(c.ride.open, 0)
            assert.ok(!root.visible)
            ticks++
          }
        }
        assert.ok(ticks > 50 && !c.ride && c.running && root.visible)
        assert.ok(c.p.distanceTo(new T.Vector3(q.x, h, q.z)) < 0.01)
        assert.ok((q.x - b.x) * Math.sin(c.yaw) - (q.z - b.z) * Math.cos(c.yaw) > 3.03)
        assert.equal(cam.layers.mask, 1)
      }
})
