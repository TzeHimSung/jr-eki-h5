import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import {
  kitteLift,
  kitteLiftPlan,
  kitteLifts,
  kitteSunkenLift,
} from '../../../src/stations/osaka/lifts/kitteLiftLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const paper = () => {
  const c = new Proxy({}, { get: (obj, k) => obj[k] ?? (() => c) })
  return { getContext: () => c }
}
const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('KITTE Osaka lift connects B1–6F on the public east atrium side only', () => {
  assert.ok(w.lifts.includes(kitteLift))
  assert.deepEqual(kitteLift.levels, [-6, 0, 6, 12, 18, 22, 26])
  assert.deepEqual(kitteLift.numbers, [-1, 1, 2, 3, 4, 5, 6])
  assert.equal(kitteLifts.length, 2)
  assert.equal(kitteLiftPlan.pins.length, 6)

  for (const y of kitteLift.levels) {
    const p = landing(kitteLift, y)
    assert.ok(!w.paid(p), `landing on y=${y} must stay public`)
    assert.equal(w.walkY(p.x, y, p.z, 0.5), y, `landing on y=${y} must be clear and walkable`)
    assert.equal(w.walkY(kitteLift.x, y, kitteLift.z), undefined, `shaft interior on y=${y} must be blocked`)
    assert.equal(liftAt(w, p), kitteLift, `landing on y=${y} must summon the KITTE lift`)
    const liftPin = kitteLiftPlan.pins.find((a) => a.y === y && a.id.startsWith('kitteLift'))
    if (liftPin) assert.equal(w.zone(p)?.id, liftPin.id)
    for (const bad of [
      { x: kitteLift.x - 2.6, y, z: kitteLift.z },
      { x: kitteLift.x, y, z: kitteLift.z - 2.6 },
      { x: kitteLift.x, y, z: kitteLift.z + 2.6 },
    ]) {
      assert.equal(liftAt(w, bad), undefined, `non-door side at ${JSON.stringify(bad)} must not summon lift`)
    }
  }
})

test('KITTE SE Sunken Garden panoramic glass lift connects B1, 1F and 2F on the public north side only', () => {
  assert.ok(w.lifts.includes(kitteSunkenLift))
  assert.deepEqual(kitteSunkenLift.levels, [-6, 0, 6])
  assert.deepEqual(kitteSunkenLift.numbers, [-1, 1, 2])

  for (const y of kitteSunkenLift.levels) {
    const p = landing(kitteSunkenLift, y)
    assert.ok(Math.abs(p.x - -199.5) < 0.01 && Math.abs(p.z - 102.2) < 0.01)
    assert.ok(!w.paid(p), `sunken lift landing on y=${y} must stay public`)
    assert.equal(w.walkY(p.x, y, p.z, 0.5), y, `sunken lift landing on y=${y} must be clear and walkable`)
    assert.equal(
      w.walkY(kitteSunkenLift.x, y, kitteSunkenLift.z),
      undefined,
      `sunken lift shaft interior on y=${y} must be blocked`,
    )
    assert.equal(liftAt(w, p), kitteSunkenLift, `landing on y=${y} must summon the KITTE sunken lift`)
    if (y === -6) assert.equal(w.zone(p)?.id, 'kitteSunkenLiftB1')
    for (const bad of [
      { x: kitteSunkenLift.x, y, z: kitteSunkenLift.z + 2.5 },
      { x: kitteSunkenLift.x - 2.4, y, z: kitteSunkenLift.z },
      { x: kitteSunkenLift.x + 2.4, y, z: kitteSunkenLift.z },
    ]) {
      assert.equal(liftAt(w, bad), undefined, `non-door side at ${JSON.stringify(bad)} must not summon sunken lift`)
    }
  }
  // 2F SE balcony deck connects north into KITTE 2F and east to the South Gate skyway bridge
  assert.equal(w.walkY(-199.5, 6, 98.0, 0.5), 6, '2F doorway north of sunken lift must stay open')
  assert.equal(w.walkY(-195.0, 6, 101.2, 0.5), 6, '2F east connection to South Gate skyway must stay open')
})

test('Public navigation uses the KITTE Osaka lifts across B1–6F without entering JR paid areas', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['kitteLiftB1', 'kitteLift6'],
    ['kitteLift6', 'kitteLift1'],
    ['kitteLiftB1', 'kitteLift3'],
    ['kitteLift3', 'kitteLift1'],
    ['kitteLift1', 'kitteLift2'],
    ['garden', 'kitteThird'],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    assert.ok(a && b, `missing pin ${fromId} or ${toId}`)
    const path = guide(b)(a)
    assert.ok(path.length >= 2)
    for (const pt of path) assert.ok(!w.paid(pt), `${fromId} -> ${toId} entered paid zone`)
    const rides = path.slice(1).map((p, i) => liftStep(w, path[i], p)).filter(Boolean)
    assert.ok(
      rides.some((r) => (fromId === 'garden' ? kitteLifts.includes(r.lift) : r.lift === kitteLift)),
      `${fromId} -> ${toId} should ride KITTE lift`,
    )
  }
  const sunkenStart = pin('kitteSunkenLiftB1')
  assert.ok(sunkenStart)
  const sunkenTop = landing(kitteSunkenLift, 6)
  const sunkenPath = guide(sunkenTop)(sunkenStart)
  assert.ok(sunkenPath.length >= 2)
  for (const pt of sunkenPath) assert.ok(!w.paid(pt), 'sunken lift route entered paid zone')
  const sunkenRides = sunkenPath.slice(1).map((p, i) => liftStep(w, sunkenPath[i], p)).filter(Boolean)
  assert.ok(
    sunkenRides.some((r) => r.lift === kitteSunkenLift),
    'B1 -> 2F SE deck should ride KITTE Sunken Garden lift',
  )
})

test('Riding KITTE Osaka lift across B1–6F and SE glass lift across B1–2F finishes cleanly', async (t) => {
  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  for (const [from, to] of [
    [0, 26],
    [26, 18],
    [18, 22],
    [22, -6],
    [-6, 12],
    [12, 6],
    [6, 0],
  ]) {
    const start = landing(kitteLift, from)
    c.warp(start.x, start.y, start.z, Math.PI / 2)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(30), false)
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

  for (const [from, to] of [
    [-6, 6],
    [6, 0],
    [0, -6],
  ]) {
    const start = landing(kitteSunkenLift, from)
    c.warp(start.x, start.y, start.z, 0)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(12), false)
    assert.ok(c.takeLift(to), `failed to board KITTE sunken lift ${from} -> ${to}`)
    for (let i = 0; i < 960 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined)
    const end = landing(kitteSunkenLift, to)
    assert.equal(c.p.y, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.05)
    const out = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(out) > 0.5 && c.p.y === to, `sunken lift exit walk failed on y=${to}`)
  }
})

test('KITTE Osaka lift (7 floors) and SE glass lift (3 floors) render cleanly with 0 DoubleSide', async () => {
  globalThis.document = { createElement: paper }
  const { resetArt } = await import('../../../src/core/art.ts')
  const { kitteLiftArt } = await import('../../../src/stations/osaka/lifts/kitteLiftArt.ts')
  const scene = new T.Scene()
  const tick = kitteLiftArt(scene)
  tick(0, landing(kitteLift, 0), undefined)
  tick(0, landing(kitteSunkenLift, -6), undefined)
  delete globalThis.document

  for (const code of ['B1', '1F', '2F', '3F', '4F', '5F', '6F']) {
    const portal = scene.getObjectByName('KITTE Osaka lift ' + code)
    assert.ok(portal, 'missing portal ' + code)
    assert.equal(portal.children.filter((o) => o.userData.slideOpenX !== undefined).length, 2)
  }
  const mainCabin = scene.getObjectByName('KITTE Osaka lift cabin')
  assert.ok(mainCabin && mainCabin.position.y === 34)

  assert.ok(scene.getObjectByName('KITTE Sunken Garden glass shaft'))
  assert.ok(scene.getObjectByName('KITTE Sunken Garden 2F deck'))
  for (const code of ['B1', '1F', '2F']) {
    const portal = scene.getObjectByName('KITTE Sunken Garden lift ' + code)
    assert.ok(portal, 'missing sunken portal ' + code)
    assert.equal(portal.children.filter((o) => o.userData.slideOpenX !== undefined).length, 2)
  }
  const sunkenCabin = scene.getObjectByName('KITTE Sunken Garden lift cabin')
  assert.ok(sunkenCabin && sunkenCabin.position.y === 34)

  const doubleSided = []
  scene.traverse((o) => {
    if (!o.isMesh) return
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of mats) {
      if (m && m.side === T.DoubleSide) doubleSided.push(o.name || m.name || m.type)
    }
  })
  assert.deepEqual(doubleSided, [], 'kitteLiftArt must use 0 DoubleSide materials')
  resetArt()
})
