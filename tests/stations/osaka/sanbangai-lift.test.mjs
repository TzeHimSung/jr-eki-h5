import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint } from '../../../src/core/world.ts'
import { sanbangaiLift, sanbangaiLiftPlan } from '../../../src/stations/osaka/lifts/sanbangaiLiftLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const paper = () => {
  const c = new Proxy({}, { get: (obj, k) => obj[k] ?? (() => c) })
  return { getContext: () => c }
}
const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('Hankyu Sanbangai North lift connects B2, B1 and 1F on the public west avenue side only', () => {
  assert.ok(w.lifts.includes(sanbangaiLift))
  assert.ok(w.lifts.length >= 55, `expected >= 55 lifts, got ${w.lifts.length}`)
  assert.deepEqual(sanbangaiLift.levels, [-12, -6, 0])
  assert.deepEqual(sanbangaiLift.numbers, [-2, -1, 1])
  assert.equal(sanbangaiLiftPlan.pins.length, 3)

  for (const y of sanbangaiLift.levels) {
    const p = landing(sanbangaiLift, y)
    assert.ok(!w.paid(p), `landing on y=${y} must stay public`)
    assert.equal(w.walkY(p.x, y, p.z, 0.5), y, `landing on y=${y} must be clear and walkable`)
    assert.equal(w.walkY(sanbangaiLift.x, y, sanbangaiLift.z), undefined, `shaft interior on y=${y} must be blocked`)
    assert.equal(liftAt(w, p), sanbangaiLift, `landing on y=${y} must summon the Sanbangai lift`)
    assert.equal(w.zone(p)?.id, sanbangaiLiftPlan.pins.find((a) => a.y === y)?.id)
    for (const [u, v] of [
      [0, -2.6],
      [-2.6, 0],
      [2.6, 0],
    ]) {
      const [bx, bz] = localPoint(sanbangaiLift.x, sanbangaiLift.z, sanbangaiLift.shaft.yaw, u, v)
      assert.equal(liftAt(w, { x: bx, y, z: bz }), undefined, `non-door side (${u},${v}) must not summon lift`)
    }
  }
})

test('Public navigation uses the Sanbangai North lift across B2–1F without entering JR paid areas', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['sanbangaiLiftB2', 'sanbangaiLift1'],
    ['sanbangaiLift1', 'sanbangaiLiftB1'],
    ['sanbangaiLiftB1', 'sanbangaiLiftB2'],
    ['umedaFoodHall', 'brickMuseum'],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    assert.ok(a && b)
    const path = guide(b)(a)
    assert.ok(path.length >= 2)
    for (const pt of path) assert.ok(!w.paid(pt), `${fromId} -> ${toId} entered paid zone`)
    const rides = path.slice(1).map((p, i) => liftStep(w, path[i], p)).filter(Boolean)
    assert.ok(rides.some((r) => r.lift === sanbangaiLift), `${fromId} -> ${toId} should ride Sanbangai lift`)
  }
})

test('Riding the Hankyu Sanbangai North lift across B2, B1 and 1F finishes cleanly and walks out', async (t) => {
  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  for (const [from, to] of [
    [0, -12],
    [-12, -6],
    [-6, 0],
  ]) {
    const start = landing(sanbangaiLift, from)
    c.warp(start.x, start.y, start.z, -sanbangaiLift.shaft.yaw)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(6), false)
    assert.ok(c.takeLift(to), `failed to board Sanbangai lift ${from} -> ${to}`)
    for (let i = 0; i < 960 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined)
    const end = landing(sanbangaiLift, to)
    assert.equal(c.p.y, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.05)
    const out = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(out) > 0.5 && c.p.y === to, `exit walk failed on y=${to}`)
  }
})

test('Hankyu Sanbangai North lift portals and cabin render cleanly with animated sliding doors on all 3 floors', async () => {
  globalThis.document = { createElement: paper }
  const { sanbangaiLiftArt } = await import('../../../src/stations/osaka/lifts/sanbangaiLiftArt.ts')
  const scene = new T.Scene()
  const tick = sanbangaiLiftArt(scene)
  tick(0, landing(sanbangaiLift, -12), undefined)
  delete globalThis.document
  for (const code of ['B2', 'B1', '1F']) {
    const portal = scene.getObjectByName('Hankyu Sanbangai lift ' + code)
    assert.ok(portal, 'missing portal ' + code)
    assert.equal(portal.children.filter((o) => o.userData.slideOpenX !== undefined).length, 2)
  }
  assert.ok(scene.getObjectByName('Hankyu Sanbangai lift cabin'))
})
