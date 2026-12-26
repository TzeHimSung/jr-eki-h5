import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { Group, PerspectiveCamera, Scene } from 'three'
import * as w from '../../../src/stations/osaka/world.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftFloor, liftStep } from '../../../src/core/lift.ts'
import { rampPoint } from '../../../src/core/world.ts'
import {
  carillonStair,
  westCorridorLift,
  westCorridorLiftPlan,
  westStair,
} from '../../../src/stations/osaka/station/skyCorridorLayout.ts'

const pin = (id) => w.places.find((p) => p.id === id)
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document ??= { createElement: () => ({ getContext: () => ctx }) }

test('3F North Gate Sky Corridor connects Carillon 2F stairs (#66), 3F East/West decks, Wind Garden stairs (#1) and West Lift (A) strictly outside JR fare gates', () => {
  assert.ok(w.ramps.includes(carillonStair))
  assert.ok(w.ramps.includes(westStair))
  assert.ok(w.lifts.includes(westCorridorLift))
  assert.ok(w.lifts.length >= 55, `expected >= 55 lifts, got ${w.lifts.length}`)
  assert.deepEqual(
    westCorridorLift.levels.map((y) => w.floorNames[w.floorIndex(y)]),
    ['1F', '2F', '3F'],
  )
  assert.equal(westCorridorLiftPlan.pins.length, 3)

  // Both outdoor staircases are stairs-only (no escalators) and clear at both ±1.03 m approaches
  for (const r of [carillonStair, westStair]) {
    assert.equal(r.moving, false)
    assert.equal(r.from.y, 6)
    assert.equal(r.to.y, 12)
    const bot = rampPoint(r, -1.03)
    const mid = rampPoint(r, r.length * 0.5)
    const top = rampPoint(r, r.length + 1.03)
    assert.equal(w.walkY(bot.x, 6, bot.z, 0.32), 6, 'bottom approach walkable')
    assert.ok(Math.abs((w.walkY(mid.x, mid.y, mid.z, 0.32) ?? -99) - mid.y) < 0.05, 'mid-stair walkable')
    assert.equal(w.walkY(top.x, 12, top.z, 0.32), 12, 'top approach walkable')
    assert.equal(w.paid({ x: bot.x, y: 6, z: bot.z }), false)
    assert.equal(w.paid({ x: top.x, y: 12, z: top.z }), false)
  }

  // All new 3F destinations are walkable and strictly public
  for (const id of ['eastSkyDeck', 'eastSkyCorridor', 'westSkyCorridor', 'northWestLift1', 'northWestLift2', 'northWestLift3']) {
    const p = pin(id)
    assert.ok(p, `missing pin ${id}`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.32), p.y, `${id} must be walkable`)
    assert.equal(w.paid(p), false, `${id} must be public`)
  }

  // Anti-case: West Lift summonable only on its open north face (z < shaft), never on closed sides
  for (const y of westCorridorLift.levels) {
    const p = landing(westCorridorLift, y)
    assert.equal(w.walkY(westCorridorLift.x, y, westCorridorLift.z), undefined)
    assert.equal(liftAt(w, p), westCorridorLift)
    assert.equal(w.zone(p)?.id, westCorridorLiftPlan.pins.find((q) => q.y === y)?.id)
    for (const bad of [
      { x: westCorridorLift.x, y, z: westCorridorLift.z + 2.4 },
      { x: westCorridorLift.x - 2.4, y, z: westCorridorLift.z },
      { x: westCorridorLift.x + 2.4, y, z: westCorridorLift.z },
    ]) {
      assert.equal(liftAt(w, bad), undefined, `closed side must not summon lift on y=${y}`)
    }
  }
})

test('End-to-end public navigation traverses Carillon 2F -> 3F East Deck -> Bridge Gate -> 3F West Corridor -> Wind Garden 2F without crossing JR fare gates', async (t) => {
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)

  const legs = [
    ['carillonPlaza', 'eastSkyDeck'],
    ['eastSkyDeck', 'carillonPlaza'],
    ['eastSkyDeck', 'eastSkyCorridor'],
    ['eastSkyCorridor', 'bridgeGate'],
    ['bridgeGate', 'westSkyCorridor'],
    ['westSkyCorridor', 'northWestLift3'],
    ['northWestLift3', 'windGarden'],
    ['windGarden', 'westSkyCorridor'],
    ['eastSkyDeck', 'westSkyCorridor'],
    ['westSkyCorridor', 'eastSkyDeck'],
    ['northWestLift1', 'northWestLift3'],
    ['northWestLift3', 'northWestLift1'],
  ]
  for (const [fromId, toId] of legs) {
    const a = pin(fromId)
    const b = pin(toId)
    const path = guide(b)(a)
    assert.ok(path.length > 1, `missing path ${fromId} -> ${toId}`)
    for (const p of path) {
      assert.equal(w.paid(p), false, `public path ${fromId} -> ${toId} leaked into paid zone at ${JSON.stringify(p)}`)
    }
    // Verify no same-lift zigzag
    const rides = []
    for (let i = 1; i < path.length; i++) {
      const step = liftStep(w, path[i - 1], path[i])
      if (step) rides.push(step)
    }
    for (let i = 1; i < rides.length; i++) {
      assert.notEqual(rides[i].lift, rides[i - 1].lift, `same-lift zigzag on ${fromId} -> ${toId}`)
    }
  }
})

test('Riding the North Gate West Lift across 1F, 2F and 3F completes cleanly via controller', async (t) => {
  const camera = new PerspectiveCamera()
  const root = new Group()
  const c = await controller({ root, animate() {} }, camera, w)
  t.after(() => c.dispose())

  for (const [from, to] of [
    [0, 12],
    [12, 6],
    [6, 0],
  ]) {
    const start = landing(westCorridorLift, from)
    c.warp(start.x, start.y, start.z, 0)
    assert.equal(liftAt(w, c.p), westCorridorLift)
    assert.ok(c.takeLift(to), `failed to board westCorridorLift ${from} -> ${to}`)
    for (let i = 0; i < 600 && c.ride; i++) c.frame(1 / 30, i / 30)
    assert.equal(c.ride, undefined)
    const end = landing(westCorridorLift, to)
    assert.equal(c.p.y, to)
    assert.ok(Math.hypot(c.p.x - end.x, c.p.z - end.z) < 0.8)
    assert.equal(w.paid(c.p), false)
  }
})

test('3F Sky Corridor architecture and West Lift art build cleanly with named groups', async () => {
  const { skyCorridorArt, westCorridorLiftArt } = await import('../../../src/stations/osaka/station/skyCorridorArt.ts')
  const scene = new Scene()
  const showDeck = skyCorridorArt(scene)
  const tickLift = westCorridorLiftArt(scene)
  showDeck(pin('eastSkyDeck'))
  tickLift(0, landing(westCorridorLift, 12), undefined)

  assert.ok(scene.getObjectByName('North Gate 3F Sky Corridor')?.visible)
  assert.ok(scene.getObjectByName('North Gate West lift shaft')?.visible)
  for (const n of westCorridorLift.numbers) {
    assert.ok(scene.getObjectByName(`North Gate West lift ${liftFloor(n)}`))
  }
  assert.ok(scene.getObjectByName('North Gate West lift cabin'))
})
