import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { kitteLift, kitteLiftPlan } from '../../../src/stations/osaka/lifts/kitteLiftLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const paper = () => {
  const c = new Proxy({}, { get: (obj, k) => obj[k] ?? (() => c) })
  return { getContext: () => c }
}
const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('KITTE Osaka lift connects B1, 1F, 2F and 3F on the public east atrium side only', () => {
  assert.ok(w.lifts.includes(kitteLift))
  assert.deepEqual(kitteLift.levels, [-6, 0, 6, 12])
  assert.deepEqual(kitteLift.numbers, [-1, 1, 2, 3])
  assert.equal(kitteLiftPlan.pins.length, 4)

  for (const y of kitteLift.levels) {
    const p = landing(kitteLift, y)
    assert.ok(!w.paid(p), `landing on y=${y} must stay public`)
    assert.equal(w.walkY(p.x, y, p.z, 0.5), y, `landing on y=${y} must be clear and walkable`)
    assert.equal(w.walkY(kitteLift.x, y, kitteLift.z), undefined, `shaft interior on y=${y} must be blocked`)
    assert.equal(liftAt(w, p), kitteLift, `landing on y=${y} must summon the KITTE lift`)
    assert.equal(w.zone(p)?.id, kitteLiftPlan.pins.find((a) => a.y === y)?.id)
    for (const bad of [
      { x: kitteLift.x - 2.6, y, z: kitteLift.z },
      { x: kitteLift.x, y, z: kitteLift.z - 2.6 },
      { x: kitteLift.x, y, z: kitteLift.z + 2.6 },
    ]) {
      assert.equal(liftAt(w, bad), undefined, `non-door side at ${JSON.stringify(bad)} must not summon lift`)
    }
  }
})

test('Public navigation uses the KITTE Osaka lift across B1–3F without entering JR paid areas', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['kitteLiftB1', 'kitteLift3'],
    ['kitteLift3', 'kitteLift1'],
    ['kitteLift1', 'kitteLift2'],
    ['garden', 'kitteThird'],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    assert.ok(a && b)
    const path = guide(b)(a)
    assert.ok(path.length >= 2)
    for (const pt of path) assert.ok(!w.paid(pt), `${fromId} -> ${toId} entered paid zone`)
    const rides = path.slice(1).map((p, i) => liftStep(w, path[i], p)).filter(Boolean)
    assert.ok(rides.some((r) => r.lift === kitteLift), `${fromId} -> ${toId} should ride KITTE lift`)
  }
})

test('Riding the KITTE Osaka lift across B1, 1F, 2F and 3F finishes cleanly and walks east', async (t) => {
  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  for (const [from, to] of [
    [0, 12],
    [12, -6],
    [-6, 6],
    [6, 0],
  ]) {
    const start = landing(kitteLift, from)
    c.warp(start.x, start.y, start.z, Math.PI / 2)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(18), false)
    assert.ok(c.takeLift(to), `failed to board KITTE lift ${from} -> ${to}`)
    for (let i = 0; i < 960 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined)
    const end = landing(kitteLift, to)
    assert.equal(c.p.y, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.05)
    const out = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(out) > 0.5 && c.p.y === to, `exit walk failed on y=${to}`)
  }
})

test('KITTE Osaka lift portals and cabin render cleanly with animated sliding doors on all 4 floors', async () => {
  globalThis.document = { createElement: paper }
  const { kitteLiftArt } = await import('../../../src/stations/osaka/lifts/kitteLiftArt.ts')
  const scene = new T.Scene()
  const tick = kitteLiftArt(scene)
  tick(0, landing(kitteLift, 0), undefined)
  delete globalThis.document
  for (const code of ['B1', '1F', '2F', '3F']) {
    const portal = scene.getObjectByName('KITTE Osaka lift ' + code)
    assert.ok(portal, 'missing portal ' + code)
    assert.equal(portal.children.filter((o) => o.userData.slideOpenX !== undefined).length, 2)
  }
  assert.ok(scene.getObjectByName('KITTE Osaka lift cabin'))
})
