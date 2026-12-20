import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera } from 'three'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { controller } from '../../../src/core/controller.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { inogateLift } from '../../../src/stations/osaka/lifts/inogateLiftLayout.ts'

const pin = (id) => w.places.find((p) => p.id === id)
const controls = async (t) => {
  const camera = new PerspectiveCamera(),
    root = new Group()
  const c = await controller({ root, animate() {} }, camera, w)
  t.after(() => c.dispose())
  return { c, camera, root }
}

test('INOGATE Osaka BARCHICA03 lift serves 2F, 3F, 4F and 5F with walkable public landings', () => {
  assert.deepEqual(
    inogateLift.levels.map((y) => w.floorNames[w.floorIndex(y)]),
    ['2F', '3F', '4F', '5F'],
  )
  assert.deepEqual(inogateLift.numbers, [2, 3, 4, 5])
  for (const y of inogateLift.levels) {
    const p = landing(inogateLift, y)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.4), y, `landing walkable at y=${y}`)
    assert.equal(w.walkY(inogateLift.x, y, inogateLift.z), undefined, `closed shaft blocked at y=${y}`)
    assert.equal(w.paid(p), false, `public landing at y=${y}`)
    assert.equal(liftAt(w, p), inogateLift, `callable at y=${y}`)
    // Unserved opposite side & unserved floor (1F) cannot call lift
    assert.equal(liftAt(w, { x: inogateLift.x, y, z: inogateLift.z + 2.2 }), undefined)
    assert.equal(liftAt(w, { ...p, y: 0 }), undefined)
  }
})

test('Riding INOGATE BARCHICA03 lift from 2F to 5F and 5F to 3F preserves running mode and exits cleanly', async (t) => {
  const { c, camera, root } = await controls(t)
  c.toggleRun()
  assert.equal(c.running, true)
  for (const [from, to] of [
    [6, 18],
    [18, 12],
    [12, 6],
  ]) {
    const start = landing(inogateLift, from)
    c.warp(start.x, start.y, start.z)
    assert.equal(liftAt(w, c.p), inogateLift)
    assert.equal(c.takeLift(to), true)
    assert.ok(c.ride)
    let ticks = 0
    while (c.ride && ticks++ < 500) c.frame(1 / 30, ticks / 30)
    assert.equal(c.ride, undefined)
    assert.equal(c.p.y, to)
    assert.ok(c.p.distanceTo(landing(inogateLift, to)) < 0.05)
    assert.equal(c.running, true)
    assert.ok(root.visible && camera.layers.mask === 1)
  }
})

test('Public routes connect 2F INOGATE and BARCHICA03 upper floors via actual lift landings without crossing JR gates', async (t) => {
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['inogateLift2', 'barchica5'],
    ['barchica5', 'inogateLift2'],
    ['inogateLift3', 'inogateLift5'],
    ['westArt', 'inogateLift4'],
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
