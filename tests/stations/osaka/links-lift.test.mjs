import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { linksLift, linksLiftPlan } from '../../../src/stations/osaka/lifts/linksLiftLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const paper = () => {
  const c = new Proxy({}, { get: (obj, k) => obj[k] ?? (() => c) })
  return { getContext: () => c }
}
const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('LINKS UMEDA lift connects B1, 1F and 2F on the public south concourse face only', () => {
  assert.ok(w.lifts.includes(linksLift))
  assert.deepEqual(linksLift.levels, [-6, 0, 6])
  assert.deepEqual(linksLift.numbers, [-1, 1, 2])
  assert.equal(linksLiftPlan.pins.length, 3)

  for (const y of linksLift.levels) {
    const p = landing(linksLift, y)
    assert.ok(!w.paid(p), `landing on y=${y} must stay public`)
    assert.equal(w.walkY(p.x, y, p.z, 0.5), y, `landing on y=${y} must be clear and walkable`)
    assert.equal(w.walkY(linksLift.x, y, linksLift.z), undefined, `shaft interior on y=${y} must be blocked`)
    assert.equal(liftAt(w, p), linksLift, `landing on y=${y} must summon the LINKS lift`)
    assert.equal(w.zone(p)?.id, linksLiftPlan.pins.find((a) => a.y === y)?.id)
    for (const bad of [
      { x: linksLift.x, y, z: linksLift.z - 2.6 },
      { x: linksLift.x - 2.6, y, z: linksLift.z },
      { x: linksLift.x + 2.6, y, z: linksLift.z },
    ]) {
      assert.equal(liftAt(w, bad), undefined, `non-door side at ${JSON.stringify(bad)} must not summon lift`)
    }
  }
})

test('Public navigation uses the LINKS UMEDA lift between B1, 1F and 2F without entering JR paid areas', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['linksLiftB1', 'linksLift2'],
    ['linksLift2', 'linksLift1'],
    ['linksLift1', 'linksLiftB1'],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    assert.ok(a && b)
    const path = guide(b)(a)
    assert.ok(path.length >= 2)
    for (const pt of path) assert.ok(!w.paid(pt), `${fromId} -> ${toId} entered paid zone`)
    const rides = path.slice(1).map((p, i) => liftStep(w, path[i], p)).filter(Boolean)
    assert.ok(rides.some((r) => r.lift === linksLift), `${fromId} -> ${toId} should ride LINKS lift`)
  }
})

test('Riding the LINKS UMEDA lift across B1, 1F and 2F finishes cleanly and walks south', async (t) => {
  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  for (const [from, to] of [
    [6, -6],
    [-6, 0],
    [0, 6],
  ]) {
    const start = landing(linksLift, from)
    c.warp(start.x, start.y, start.z, Math.PI)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(12), false)
    assert.ok(c.takeLift(to), `failed to board LINKS lift ${from} -> ${to}`)
    for (let i = 0; i < 960 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined)
    const end = landing(linksLift, to)
    assert.equal(c.p.y, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.05)
    const out = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(out) > 0.5 && c.p.y === to, `exit walk failed on y=${to}`)
  }
})

test('LINKS UMEDA lift portals and cabin render cleanly with animated sliding doors on all 3 floors', async () => {
  globalThis.document = { createElement: paper }
  const { linksLiftArt } = await import('../../../src/stations/osaka/lifts/linksLiftArt.ts')
  const scene = new T.Scene()
  const tick = linksLiftArt(scene)
  tick(0, landing(linksLift, 6), undefined)
  delete globalThis.document
  for (const code of ['B1', '1F', '2F']) {
    const portal = scene.getObjectByName('LINKS UMEDA lift ' + code)
    assert.ok(portal, 'missing portal ' + code)
    assert.equal(portal.children.filter((o) => o.userData.slideOpenX !== undefined).length, 2)
  }
  assert.ok(scene.getObjectByName('LINKS UMEDA lift cabin'))
})
