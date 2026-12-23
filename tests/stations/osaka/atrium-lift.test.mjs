import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { atriumLift, atriumLiftPlan } from '../../../src/stations/osaka/lifts/atriumLiftLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const paper = () => {
  const c = new Proxy({}, { get: (obj, k) => obj[k] ?? (() => c) })
  return { getContext: () => c }
}
globalThis.document = { createElement: paper }
const { atriumLiftArt } = await import('../../../src/stations/osaka/lifts/atriumLiftArt.ts')
delete globalThis.document

const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('North Gate Atrium observation lift connects B2, B1, 1F, 2F, 3F, 5F, 7F and 10F on the public east side only', () => {
  assert.ok(w.lifts.includes(atriumLift))
  assert.deepEqual(atriumLift.levels, [-12, -6, 0, 6, 12, 18, 26, 39])
  assert.deepEqual(atriumLift.numbers, [-2, -1, 1, 2, 3, 5, 7, 10])
  assert.equal(atriumLift.levels.length, atriumLift.stops.length)
  assert.equal(atriumLiftPlan.pins.length, 8)

  for (const y of atriumLift.levels) {
    const p = landing(atriumLift, y)
    assert.ok(!w.paid(p), `landing on y=${y} must stay public`)
    assert.equal(w.walkY(p.x, y, p.z, 0.5), y, `landing on y=${y} must be clear and walkable`)
    assert.equal(w.walkY(atriumLift.x, y, atriumLift.z), undefined, `shaft interior on y=${y} must be blocked`)
    assert.equal(liftAt(w, p), atriumLift, `landing on y=${y} must summon the Atrium lift`)
    assert.equal(w.zone(p)?.id, atriumLiftPlan.pins.find((a) => a.y === y)?.id)
    // Non-opening sides (west/north/south) must never summon the lift.
    for (const bad of [
      { x: atriumLift.x - 2.6, y, z: atriumLift.z },
      { x: atriumLift.x, y, z: atriumLift.z - 2.4 },
      { x: atriumLift.x, y, z: atriumLift.z + 2.4 },
    ]) {
      assert.equal(liftAt(w, bad), undefined, `non-door side at ${JSON.stringify(bad)} must not summon lift`)
    }
  }
  // Outside the apron, nearby plazas keep their own HUD names instead of the lift pin.
  assert.equal(w.zone({ x: 0, y: 6, z: -90 })?.id, 'atriumPlaza')
  assert.equal(w.zone({ x: 29, y: 39, z: -61 })?.id, 'lucuaDining')
})

test('Public navigation uses the Atrium observation lift between B2, B1, 1F, 2F and 10F without entering JR paid areas', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId, mustRideLift] of [
    ['atriumLift2', 'atriumLift3', true],
    ['atriumLift3', 'atriumLift5', true],
    ['atriumLift5', 'atriumLift3', true],
    ['atriumLift2', 'atriumLift5', true],
    ['atriumLift5', 'atriumLift7', true],
    ['atriumLift2', 'atriumLift10', true],
    ['atriumLift10', 'atriumLiftB2', true],
    ['atriumLiftB2', 'atriumLiftB1', true],
    ['atriumLiftB1', 'atriumLift1', true],
    ['atriumLift2', 'atriumLiftB2', true],
    ['atriumPlaza', 'lucuaFoodHall', false],
    ['atriumPlaza', 'lucuaDining', false],
    ['umekitaCellar', 'yawaragi', false],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    assert.ok(a && b, `missing pin ${fromId} or ${toId}`)
    const path = guide(b)(a)
    assert.ok(path && path.length >= 2, `no public path ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.ok(!w.paid(pt), `public path ${fromId} -> ${toId} entered JR paid zone at ${JSON.stringify(pt)}`)
    }
    if (mustRideLift) {
      const usesAtriumLift = path.some((_, i) => {
        if (i === 0) return false
        const step = liftStep(w, path[i - 1], path[i])
        return step?.lift === atriumLift
      })
      assert.ok(usesAtriumLift, `expected ${fromId} -> ${toId} to ride the Atrium observation lift`)
    }
  }
})

test('Riding the Atrium lift across B2, B1, 1F, 2F, 3F, 5F, 7F and 10F completes cleanly and walks forward', async (t) => {
  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  for (const [from, to] of [
    [6, 12],
    [12, 18],
    [18, 26],
    [26, 39],
    [39, -12],
    [-12, -6],
    [-6, 0],
    [0, 6],
  ]) {
    const start = landing(atriumLift, from)
    c.warp(start.x, start.y, start.z, -Math.PI / 2)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(3), false)
    assert.ok(c.takeLift(to), `failed to board Atrium lift from y=${from} to y=${to}`)
    let moved = false
    for (let i = 0; i < 960 && c.ride; i++) {
      c.frame(1 / 60, i / 60)
      if (c.ride?.moving) moved = true
    }
    assert.ok(moved, `lift ride ${from} -> ${to} never entered moving phase`)
    assert.equal(c.ride, undefined, `lift ride ${from} -> ${to} did not finish`)
    const end = landing(atriumLift, to)
    assert.equal(c.p.y, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.05, `exited off landing on y=${to}`)
    assert.equal(w.paid(c.p), false)
    const out = c.p.clone()
    // Walk south (+Z, yaw=PI) out of the narrow 3F/5F/7F east lobby bays into the open concourse
    if (to === 12 || to === 18 || to === 26) c.warp(end.x, end.y, end.z, Math.PI)
    c.keys.add('KeyW')
    for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(out) > 0.5 && c.p.y === to, `exit walk failed on y=${to}`)
  }
})

test('Atrium lift portals slide open cleanly on all 8 floors with unobstructed cabin entry', () => {
  globalThis.document = { createElement: paper }
  const scene = new T.Scene()
  const tick = atriumLiftArt(scene)
  tick(0, landing(atriumLift, 6), undefined)
  delete globalThis.document
  for (const code of ['B2', 'B1', '1F', '2F', '3F', '5F', '7F', '10F']) {
    const portal = scene.getObjectByName('Atrium observation lift ' + code)
    assert.ok(portal, 'missing portal ' + code)
    const sliding = portal.children.filter((o) => o.userData.slideOpenX !== undefined)
    assert.equal(sliding.length, 2, 'expected 2 sliding door leaves on ' + code)
  }
  const cabin = scene.getObjectByName('North Gate Atrium lift cabin')
  assert.ok(cabin, 'missing observation cabin')
  assert.equal(cabin.visible, false)
})
