import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { controller } from '../../../src/core/controller.ts'
import { LiftRide, landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint } from '../../../src/core/world.ts'
import { RESPIRE_EXPRESS_LIFT } from '../../../src/stations/osaka/districts/east/linksUpperCore.ts'
import {
  linksLift,
  linksLiftPlan,
  linksLifts,
  respireLift,
} from '../../../src/stations/osaka/lifts/linksLiftLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const paper = () => {
  const c = new Proxy({}, { get: (obj, k) => obj[k] ?? (() => c) })
  return { getContext: () => c }
}
const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('LINKS UMEDA lift connects B1–8F on the public south concourse face only', () => {
  assert.ok(w.lifts.includes(linksLift))
  assert.deepEqual(linksLifts, [linksLift, respireLift])
  assert.deepEqual(linksLift.levels, [-6, 0, 6, 12, 15, 18, 22, 26, 29.5])
  assert.deepEqual(linksLift.numbers, [-1, 1, 2, 3, 4, 5, 6, 7, 8])
  assert.equal(linksLiftPlan.pins.length, 13)

  for (const y of linksLift.levels) {
    const p = landing(linksLift, y)
    assert.ok(!w.paid(p), `landing on y=${y} must stay public`)
    assert.equal(w.walkY(p.x, y, p.z, 0.5), y, `landing on y=${y} must be clear and walkable`)
    assert.equal(w.walkY(linksLift.x, y, linksLift.z), undefined, `shaft interior on y=${y} must be blocked`)
    assert.equal(liftAt(w, p), linksLift, `landing on y=${y} must summon the LINKS lift`)
    assert.equal(w.zone(p)?.id, linksLiftPlan.pins.find((a) => a.id.startsWith('linksLift') && a.y === y)?.id)
    for (const bad of [
      { x: linksLift.x, y, z: linksLift.z - 2.6 },
      { x: linksLift.x - 2.6, y, z: linksLift.z },
      { x: linksLift.x + 2.6, y, z: linksLift.z },
    ]) {
      assert.equal(liftAt(w, bad), undefined, `non-door side at ${JSON.stringify(bad)} must not summon lift`)
    }
  }
  assert.equal(liftAt(w, { ...landing(linksLift, 29.5), y: 33 }), undefined, 'linksLift must not serve 9F')
})

test('Hotel Hankyu RESPIRE Express Shuttle Lift serves 1F/2F/8F/9F and blocks pass-through core on 3F–7F', () => {
  assert.ok(w.lifts.includes(respireLift))
  assert.deepEqual(respireLift.levels, [0, 6, 29.5, 33])
  assert.deepEqual(respireLift.numbers, [1, 2, 8, 9])

  for (const y of respireLift.levels) {
    const p = landing(respireLift, y)
    assert.ok(!w.paid(p), `RESPIRE landing on y=${y} must stay public`)
    assert.equal(w.walkY(p.x, y, p.z, 0.5), y, `RESPIRE landing on y=${y} must be clear and walkable`)
    assert.equal(w.walkY(respireLift.x, y, respireLift.z), undefined, `RESPIRE shaft on y=${y} must be blocked`)
    assert.equal(liftAt(w, p), respireLift, `RESPIRE landing on y=${y} must summon respireLift`)
    assert.equal(w.zone(p)?.id, linksLiftPlan.pins.find((a) => a.id.startsWith('respireLift') && a.y === y)?.id)
    for (const [du, dv] of [
      [0, -(respireLift.shaft.depth / 2 + 1.2)],
      [-(respireLift.shaft.width / 2 + 1.0), 0],
      [respireLift.shaft.width / 2 + 1.0, 0],
    ]) {
      const [bx, bz] = localPoint(respireLift.x, respireLift.z, respireLift.shaft.yaw, du, dv)
      assert.equal(
        liftAt(w, { x: bx, y, z: bz }),
        undefined,
        `RESPIRE non-door side at y=${y} must not summon lift`,
      )
    }
  }

  const refLanding = landing(respireLift, 0)
  for (const y of RESPIRE_EXPRESS_LIFT.passThroughLevels) {
    assert.equal(
      liftAt(w, { x: refLanding.x, y, z: refLanding.z }),
      undefined,
      `respireLift must skip pass-through floor y=${y}`,
    )
    assert.equal(
      w.walkY(respireLift.x, y, respireLift.z),
      undefined,
      `respireLift pass-through shaft core must block floor y=${y}`,
    )
  }
})

test('Public navigation uses LINKS lift (B1–8F) and RESPIRE Express Lift (1F/2F/8F/9F) without entering JR paid areas', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId, expectedLift] of [
    ['linksLiftB1', 'linksLift8', linksLift],
    ['linksLift8', 'linksLift3', linksLift],
    ['linksLift2', 'linksLift1', linksLift],
    ['linksLift1', 'linksLiftB1', linksLift],
    ['respireLift2', 'respireLift9', respireLift],
    ['respireLift9', 'respireLift1', respireLift],
    ['respireLift1', 'respireLift8', respireLift],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    assert.ok(a && b, `missing pin ${fromId} or ${toId}`)
    const path = guide(b)(a)
    assert.ok(path.length >= 2, `no route ${fromId} -> ${toId}`)
    for (const pt of path) assert.ok(!w.paid(pt), `${fromId} -> ${toId} entered paid zone`)
    const rides = path.slice(1).map((p, i) => liftStep(w, path[i], p)).filter(Boolean)
    assert.ok(
      rides.some((r) => r.lift === expectedLift),
      `${fromId} -> ${toId} should ride ${expectedLift.name.en}`,
    )
  }
})

test('Riding LINKS lift across B1–8F finishes cleanly, walks out, and preserves running mode', async (t) => {
  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  c.toggleRun()
  for (const [from, to] of [
    [6, -6],
    [-6, 29.5],
    [29.5, 12],
    [12, 0],
    [0, 6],
  ]) {
    const start = landing(linksLift, from)
    c.warp(start.x, start.y, start.z, Math.PI)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(33), false)
    assert.ok(c.takeLift(to), `failed to board LINKS lift ${from} -> ${to}`)
    for (let i = 0; i < 1200 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined)
    const end = landing(linksLift, to)
    assert.equal(c.p.y, to)
    assert.equal(c.running, true)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.05)
    const out = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(out) > 0.5 && c.p.y === to, `exit walk failed on y=${to}`)
  }
})

test('Riding Hotel Hankyu RESPIRE Express Lift across 1F/2F/8F/9F skips 3F–7F and preserves running mode', async (t) => {
  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  c.toggleRun()
  for (const [from, to] of [
    [0, 33],
    [33, 29.5],
    [29.5, 6],
    [6, 0],
  ]) {
    const start = landing(respireLift, from)
    c.warp(start.x, start.y, start.z)
    assert.equal(liftAt(w, c.p), respireLift)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(12), false)
    assert.equal(c.takeLift(26), false)
    assert.equal(c.takeLift(-6), false)
    assert.ok(c.takeLift(to), `failed to board RESPIRE lift ${from} -> ${to}`)
    for (let i = 0; i < 1200 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined)
    const end = landing(respireLift, to)
    assert.equal(c.p.y, to)
    assert.equal(c.running, true)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.05)
    const out = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(out) > 0.4 && c.p.y === to, `RESPIRE exit walk failed on y=${to}`)
  }
})

test('LINKS (B1–8F) and RESPIRE Express (1F/2F/8F/9F + 3F–7F shaft) portals and cabins render with animated doors and reactive LEDs', async () => {
  globalThis.document = { createElement: paper }
  const { linksLiftArt } = await import('../../../src/stations/osaka/lifts/linksLiftArt.ts')
  const scene = new T.Scene()
  const tick = linksLiftArt(scene)
  tick(0, landing(linksLift, 6), undefined)

  for (const code of ['B1', '1F', '2F', '3F', '4F', '5F', '6F', '7F', '8F']) {
    const portal = scene.getObjectByName('LINKS UMEDA lift ' + code)
    assert.ok(portal, 'missing LINKS portal ' + code)
    assert.equal(portal.children.filter((o) => o.userData.slideOpenX !== undefined).length, 2)
  }
  const mainCabin = scene.getObjectByName('LINKS UMEDA lift cabin')
  assert.ok(mainCabin)
  assert.equal(mainCabin.position.y, 42)

  for (const code of ['1F', '2F', '8F', '9F']) {
    const portal = scene.getObjectByName('RESPIRE Express lift ' + code)
    assert.ok(portal, 'missing RESPIRE portal ' + code)
    assert.equal(portal.children.filter((o) => o.userData.slideOpenX !== undefined).length, 2)
  }
  for (const code of ['3F', '4F', '5F', '6F', '7F']) {
    const shaft = scene.getObjectByName('RESPIRE Express shaft ' + code)
    assert.ok(shaft, 'missing RESPIRE pass-through shaft ' + code)
    assert.equal(shaft.children.filter((o) => o.userData.slideOpenX !== undefined).length, 0)
  }
  const respireCabin = scene.getObjectByName('RESPIRE Express lift cabin')
  assert.ok(respireCabin)
  assert.equal(respireCabin.position.y, 42)

  // Verify ride dispatch toggles only the active bank's cabin and opens its doors
  const ride = new LiftRide(respireLift, landing(respireLift, 6), 33)
  ride.advance(0.6)
  tick(0.6, landing(respireLift, 6), ride)
  assert.equal(respireCabin.visible, true)
  assert.equal(mainCabin.visible, false)
  const portal2F = scene.getObjectByName('RESPIRE Express lift 2F')
  const openLeaf = portal2F.children.find((o) => o.userData.slideOpenX > 0)
  assert.ok(openLeaf.position.x > openLeaf.userData.slideClosedX + 0.1, 'RESPIRE 2F door should slide open')

  // Verify reactive LED/button materials exist on both banks
  let reactiveCount = 0
  scene.traverse((o) => {
    if (o.isMesh && (o.userData.reactive === 0.8 || o.material?.userData?.reactive === 0.8)) reactiveCount++
  })
  assert.ok(reactiveCount >= 4, `expected >= 4 reactive LED/button meshes, got ${reactiveCount}`)

  delete globalThis.document
})
