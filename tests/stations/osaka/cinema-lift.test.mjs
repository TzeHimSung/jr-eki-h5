import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { atriumLift } from '../../../src/stations/osaka/lifts/atriumLiftLayout.ts'
import { cinemaLift, cinemaLiftPlan } from '../../../src/stations/osaka/lifts/cinemaLiftLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const paper = () => {
  const c = new Proxy({}, { get: (obj, k) => obj[k] ?? (() => c) })
  return { getContext: () => c }
}
const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('North Gate Cinema lift connects 10F LUCUA Dining and 11F Cinema on the public north face only', () => {
  assert.ok(w.lifts.includes(cinemaLift))
  assert.deepEqual(cinemaLift.levels, [39, 45])
  assert.deepEqual(cinemaLift.numbers, [10, 11])
  assert.equal(cinemaLiftPlan.pins.length, 2)

  for (const y of cinemaLift.levels) {
    const p = landing(cinemaLift, y)
    assert.ok(!w.paid(p), `landing on y=${y} must stay public`)
    assert.equal(w.walkY(p.x, y, p.z, 0.5), y, `landing on y=${y} must be clear and walkable`)
    assert.equal(w.walkY(cinemaLift.x, y, cinemaLift.z), undefined, `shaft interior on y=${y} must be blocked`)
    assert.equal(liftAt(w, p), cinemaLift, `landing on y=${y} must summon the Cinema lift`)
    assert.equal(w.zone(p)?.id, cinemaLiftPlan.pins.find((a) => a.y === y)?.id)
    for (const bad of [
      { x: cinemaLift.x, y, z: cinemaLift.z + 2.6 },
      { x: cinemaLift.x - 2.6, y, z: cinemaLift.z },
      { x: cinemaLift.x + 2.6, y, z: cinemaLift.z },
    ]) {
      assert.equal(liftAt(w, bad), undefined, `non-door side at ${JSON.stringify(bad)} must not summon lift`)
    }
  }
  assert.equal(w.zone(pin('cinema'))?.id, 'cinema')
})

test('Public navigation uses the Cinema lift between 10F and 11F and supports full Atrium-to-11F public routing', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['cinemaLift10', 'cinemaLift11'],
    ['cinemaLift11', 'cinemaLift10'],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    assert.ok(a && b)
    const path = guide(b)(a)
    assert.ok(path.length >= 2)
    for (const pt of path) assert.ok(!w.paid(pt), `${fromId} -> ${toId} entered paid zone`)
    const rides = path.slice(1).map((p, i) => liftStep(w, path[i], p)).filter(Boolean)
    assert.ok(rides.some((r) => r.lift === cinemaLift), `${fromId} -> ${toId} should ride Cinema lift`)
  }
  // Barrier-free public chain from 2F Atrium Lift to 11F Cinema Lift without touching JR paid area
  const chain = guide(pin('cinemaLift11'))(pin('atriumLift2'))
  assert.ok(chain.length > 5)
  for (const pt of chain) assert.ok(!w.paid(pt), 'Atrium 2F -> Cinema 11F entered paid zone')
  const liftsUsed = new Set(
    chain
      .slice(1)
      .map((p, i) => liftStep(w, chain[i], p)?.lift)
      .filter(Boolean),
  )
  assert.ok(liftsUsed.has(atriumLift), 'Atrium 2F -> Cinema 11F should ride Atrium lift to 10F')
})

test('Riding the North Gate Cinema lift across 10F and 11F finishes cleanly and walks north', async (t) => {
  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  for (const [from, to] of [
    [39, 45],
    [45, 39],
  ]) {
    const start = landing(cinemaLift, from)
    c.warp(start.x, start.y, start.z, 0)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(6), false)
    assert.ok(c.takeLift(to), `failed to board Cinema lift ${from} -> ${to}`)
    for (let i = 0; i < 960 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined)
    const end = landing(cinemaLift, to)
    assert.equal(c.p.y, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.05)
    const out = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(out) > 0.5 && c.p.y === to, `exit walk failed on y=${to}`)
  }
})

test('North Gate Cinema lift portals, 10F core and cabin render cleanly with animated sliding doors', async () => {
  globalThis.document = { createElement: paper }
  const { cinemaLiftArt } = await import('../../../src/stations/osaka/lifts/cinemaLiftArt.ts')
  const scene = new T.Scene()
  const tick = cinemaLiftArt(scene)
  tick(0, landing(cinemaLift, 39), undefined)
  delete globalThis.document
  for (const code of ['10F', '11F']) {
    const portal = scene.getObjectByName('North Gate Cinema lift ' + code)
    assert.ok(portal, 'missing portal ' + code)
    assert.equal(portal.children.filter((o) => o.userData.slideOpenX !== undefined).length, 2)
  }
  assert.ok(scene.getObjectByName('North Gate Cinema 10F lift core'))
  assert.ok(scene.getObjectByName('North Gate Cinema lift cabin'))
})
