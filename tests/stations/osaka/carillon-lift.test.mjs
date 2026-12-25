import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { carillonLift, carillonLiftPlan } from '../../../src/stations/osaka/lifts/carillonLiftLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const paper = () => {
  const c = new Proxy({}, { get: (obj, k) => obj[k] ?? (() => c) })
  return { getContext: () => c }
}
const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('Carillon Midosuji-side lift connects B2, B1, 1F, 2F and 3F–10F on the public south side only', () => {
  assert.ok(w.lifts.includes(carillonLift))
  assert.deepEqual(carillonLift.levels, [-12, -6, 0, 6, 12, 15, 18, 22, 26, 29.5, 33, 39])
  assert.deepEqual(carillonLift.numbers, [-2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  assert.equal(carillonLiftPlan.pins.length, 12)

  for (const y of carillonLift.levels) {
    const p = landing(carillonLift, y)
    assert.ok(!w.paid(p), `landing on y=${y} must stay public`)
    assert.equal(w.walkY(p.x, y, p.z, 0.5), y, `landing on y=${y} must be clear and walkable`)
    assert.equal(w.walkY(carillonLift.x, y, carillonLift.z), undefined, `shaft interior on y=${y} must be blocked`)
    assert.equal(liftAt(w, p), carillonLift, `landing on y=${y} must summon the Carillon lift`)
    assert.equal(w.zone(p)?.id, carillonLiftPlan.pins.find((a) => a.y === y)?.id)
    for (const bad of [
      { x: carillonLift.x, y, z: carillonLift.z - 2.6 },
      { x: carillonLift.x - 2.6, y, z: carillonLift.z },
      { x: carillonLift.x + 2.6, y, z: carillonLift.z },
    ]) {
      assert.equal(liftAt(w, bad), undefined, `non-door side at ${JSON.stringify(bad)} must not summon lift`)
    }
  }
  assert.equal(w.zone({ x: 137.5, y: 6, z: -71.7 })?.id, 'carillonPlaza')
})

test('Public navigation uses the Carillon Midosuji-side lift between B2, B1, 1F and 2F without entering JR paid areas', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['carillonLiftB2', 'carillonLift2'],
    ['carillonLift2', 'carillonLiftB2'],
    ['carillonLiftB2', 'carillonLiftB1'],
    ['carillonLiftB1', 'carillonLift2'],
    ['carillonLift2', 'carillonLift1'],
    ['carillonLift1', 'carillonLiftB1'],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    assert.ok(a && b)
    const path = guide(b)(a)
    assert.ok(path.length >= 2)
    for (const pt of path) assert.ok(!w.paid(pt), `${fromId} -> ${toId} entered paid zone`)
    const rides = path.slice(1).map((p, i) => liftStep(w, path[i], p)).filter(Boolean)
    assert.ok(rides.some((r) => r.lift === carillonLift), `${fromId} -> ${toId} should ride Carillon lift`)
  }
})

test('Riding the Carillon Midosuji-side lift across B2, B1, 1F and 2F finishes cleanly and walks south', async (t) => {
  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  for (const [from, to] of [
    [6, -12],
    [-12, -6],
    [-6, 0],
    [0, 6],
  ]) {
    const start = landing(carillonLift, from)
    c.warp(start.x, start.y, start.z, Math.PI)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(45), false)
    assert.ok(c.takeLift(to), `failed to board Carillon lift ${from} -> ${to}`)
    for (let i = 0; i < 960 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined)
    const end = landing(carillonLift, to)
    assert.equal(c.p.y, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.05)
    const out = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(out) > 0.5 && c.p.y === to, `exit walk failed on y=${to}`)
  }
})

test('Carillon Midosuji-side lift portals and 1F core render cleanly with animated sliding doors', async () => {
  globalThis.document = { createElement: paper }
  const { carillonLiftArt } = await import('../../../src/stations/osaka/lifts/carillonLiftArt.ts')
  const scene = new T.Scene()
  const tick = carillonLiftArt(scene)
  tick(0, landing(carillonLift, 6), undefined)
  delete globalThis.document
  for (const code of ['B2', 'B1', '1F', '2F', '3F', '4F', '5F', '6F', '7F', '8F', '9F', '10F']) {
    const portal = scene.getObjectByName('Carillon Midosuji lift ' + code)
    assert.ok(portal, 'missing portal ' + code)
    assert.equal(portal.children.filter((o) => o.userData.slideOpenX !== undefined).length, 2)
  }
  assert.ok(scene.getObjectByName('Carillon Midosuji 1F lift core'))
  assert.ok(scene.getObjectByName('Carillon Midosuji lift cabin'))
})
