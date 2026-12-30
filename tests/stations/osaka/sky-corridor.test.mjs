import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { Group, PerspectiveCamera, Scene, Raycaster, Vector3 } from 'three'
import * as w from '../../../src/stations/osaka/world.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftFloor, liftStep } from '../../../src/core/lift.ts'
import { beltLanding, rampPoint, rampY } from '../../../src/core/world.ts'
import { atriumFlights } from '../../../src/stations/osaka/layout.ts'
import { windPath } from '../../../src/stations/osaka/districts/west/inogateLayout.ts'
import * as corridor from '../../../src/stations/osaka/station/skyCorridorLayout.ts'
import {
  carillonStair,
  westCorridorLift,
  westCorridorLiftPlan,
  westStair,
} from '../../../src/stations/osaka/station/skyCorridorLayout.ts'

const pin = (id) => w.places.find((p) => p.id === id)
test('public bridge and both approaches keep station labels, not a nearby indoor tenant', () => {
  for (const [id, x, y, z] of [
    ['northSouthBridge', -2, 12, 57],
    ['northSouthBridge', 11, 12, -63],
    ['tokiPlaza', 19.2, 18, -71.2],
    ['eastSkyCorridor', 18.9, 12, -70],
    ['tokiPlaza', 18.2, 18, -68],
    ['lucuaEastBeams3f', 22.7, 12, -78],
    ['lucuaEastAfternoonTea5f', 24, 18, -65.7],
    ['daimaru6fToki', 0, 18, 58.2],
    ['bridgeGate', 3, 12, 1],
    ['eastSkyCorridor', 32, 12, -60],
  ]) {
    assert.equal(w.zone({ x, y, z }).id, id)
  }
  // The J terminals face north with their backs to the paid concourse.
  // The restroom behind that bank is inside, not another public entrance.
  assert.equal(pin('skyEastWC'), undefined)
  for (const [id, room, side] of [
    ['skyEastLockers', corridor.eastCoinLockers, -1],
    ['skyWestWC', corridor.westRestrooms, 1],
  ]) {
    const p = pin(id)
    assert.ok(p && p.x > room.x0 && p.x < room.x1 && p.y === room.y)
    assert.ok(side < 0 ? p.z < room.z0 : p.z > room.z1)
    assert.equal(w.walkY(p.x, room.y, (room.z0 + room.z1) * 0.5, 0.3), undefined)
    assert.equal(w.zone(p), p)
    assert.equal(w.paid(p), false)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.36), p.y)
  }
})
test('the lift to the cinema is a single ride even when Detour selects intermediate links', async (t) => {
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  const cinema = pin('atriumLift11')
  for (const origin of [w.start, pin('atriumLift2'), pin('atriumLiftB1'), pin('atriumLift3')]) {
    const path = guide(cinema)(origin)
    const rides = path.slice(1).map((b, i) => liftStep(w, path[i], b)).filter(Boolean)
    assert.deepEqual(rides.map(({ from, to }) => [from, to]), [[origin.y, 45]])
  }
})
test('north plaza: west climbing belt beside steps, east pair and two pairs to 1F; south bridge: west steps, east pair', () => {
  assert.equal(atriumFlights.length, 4)
  const [west, east, ...lower] = atriumFlights
  assert.ok(west.moving && west.direction === 1 && !west.paired)
  assert.ok(east.paired && lower.every((a) => a.moving && a.paired))
  for (const a of lower) assert.ok(beltLanding(a, 1, true).x < beltLanding(a, -1, false).x)
  assert.ok(beltLanding(east, 1, false).x > beltLanding(east, -1, true).x)
  const bank = w.ramps
    .filter((r) => r.from.y === 6 && r.to.y === 12 && Math.abs(r.from.z - 74) < 0.2 && Math.abs(r.from.x) < 5)
    .sort((a, b) => a.from.x - b.from.x)
  assert.deepEqual(bank.map((a) => a.moving), [false, true])
  assert.ok(bank[1].paired)
  assert.ok(bank[0].centerRail)
  const divider = rampPoint(bank[0], 5)
  assert.equal(w.walkY(divider.x, divider.y, divider.z, 0.32), undefined)
  const up = beltLanding(bank[1], 1, false)
  const down = beltLanding(bank[1], -1, true)
  assert.ok(bank[0].from.x < up.x && up.x < down.x)
  assert.equal(w.walkY(0, 12, 68), undefined)
  const southern = w.ramps.find((a) => a.from.y === 12 && a.to.y === 18 && a.from.z === 54)
  assert.ok(southern.paired && southern.moving)
  for (const flight of [...atriumFlights, ...bank, southern]) {
    for (const d of [-1, 1]) {
      if (!flight.moving || (flight.direction && flight.direction !== d)) continue
      for (const arriving of [true, false]) {
        const p = beltLanding(flight, d, arriving)
        assert.equal(w.walkY(p.x, p.y, p.z, 0.35), p.y)
        assert.equal(w.paid(p), false)
      }
    }
  }
})

test('bridge tactile path joins both sky corridors, the information point and lift without crossing a stairwell', () => {
  const runs = corridor.bridgeGuidance
  assert.ok(runs?.length)
  const links = new Map()
  for (const path of runs) {
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1], [X, Z] = path[i]
      for (const [a,b] of [[path[i-1],path[i]], [path[i],path[i-1]]]) {
        if (!links.has(String(a))) links.set(String(a), new Set())
        links.get(String(a)).add(String(b))
      }
      for (let j = 0; j <= 60; j++) {
        const p = { x: x + (X - x) * j / 60, y: 12, z: z + (Z - z) * j / 60 }
        assert.equal(w.walkY(p.x, p.y, p.z, 0.29), 12, JSON.stringify(p))
        assert.equal(w.paid(p), false)
      }
    }
  }
  const connected = new Set(['-12,-56'])
  for (const from of connected) for (const to of links.get(from) ?? []) connected.add(to)
  for (const id of ['oscInfo3f','atriumLift3','southGateBridgeLift3']) {
    const p = pin(id)
    assert.ok(connected.has(String([p.x, p.z])), 'missing direct tactile path: ' + id)
  }
  assert.ok(connected.has('16,-62.2'))
  assert.ok(connected.has('129.6,-53.2'))
  const west = pin('northWestLift3')
  assert.ok(connected.has(String([west.x, west.z])))
  for (const path of [...corridor.transferGuidance, windPath]) {
    for (let i = 1; i < path.length; ++i) {
      const [x, z] = path[i - 1], [X, Z] = path[i]
      for (let j = 0; j <= 60; ++j) {
        const p = { x: x + (X - x) * j / 60, y: 6, z: z + (Z - z) * j / 60 }
        assert.equal(w.walkY(p.x, p.y, p.z, 0.32), 6, JSON.stringify(p))
        assert.equal(w.paid(p), false)
      }
    }
  }
})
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
    const mid = rampPoint(r, r.length * 0.5, r.w * 0.5)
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

  // Turn right (north) off the west gallery. The lift is beside the
  // stair and opens back into the same approach at 3F.
  assert.ok(westStair.from.z < westStair.to.z - 10)
  assert.ok(Math.abs(westStair.from.x - westStair.to.x) < 0.5)
  assert.ok(westStair.to.x + westStair.w < westCorridorLift.x - westCorridorLift.shaft.width / 2)
  for (const y of westCorridorLift.levels) {
    const p = landing(westCorridorLift, y)
    assert.equal(Math.sign(p.z - westCorridorLift.z), y === 12 ? 1 : -1)
    assert.equal(w.walkY(westCorridorLift.x, y, westCorridorLift.z), undefined)
    assert.equal(liftAt(w, p), westCorridorLift)
    assert.equal(w.zone(p)?.id, westCorridorLiftPlan.pins.find((q) => q.y === y)?.id)
    for (const bad of [
      { x: westCorridorLift.x, y, z: westCorridorLift.z + (y === 12 ? -2.4 : 2.4) },
      { x: westCorridorLift.x - 2.4, y, z: westCorridorLift.z },
      { x: westCorridorLift.x + 2.4, y, z: westCorridorLift.z },
    ]) {
      assert.equal(liftAt(w, bad), undefined, `closed side must not summon lift on y=${y}`)
    }
  }
})

test('the west landing is level and the public stair handrails separate two usable lanes', async (t) => {
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  for (const d of [-0.64, 0, 0.64]) {
    const p = rampPoint(westStair, westStair.length / 2 + d)
    assert.equal(p.y, 9)
    assert.equal(rampY(westStair, p.x, p.z), 9)
  }
  for (const r of [carillonStair, westStair]) {
    for (const side of [-1, 1]) {
      const lane = side * r.w * 0.5
      const start = { ...rampPoint(r, -1.04, lane), y: 6 }
      const finish = { ...rampPoint(r, r.length + 1.04, lane), y: 12 }
      for (let i = 1; i < 50; i++) {
        const mid = rampPoint(r, r.length * i / 50)
        const point = rampPoint(r, r.length * i / 50, lane)
        assert.equal(w.walkY(mid.x, mid.y, mid.z), undefined, 'cannot walk into the divider')
        assert.ok(Math.abs(w.walkY(point.x, point.y, point.z, 0.35) - point.y) < 1e-6)
      }
      for (const [a,b] of [[start, finish], [finish, start]]) {
        const route = guide(b)(a)
        assert.ok(route.length > 1 && route.length < 45)
        assert.ok(route.every((p) => !w.paid(p)))
      }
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
  scene.updateMatrixWorld(true)
  for (const side of [-1.32, -0.875, 0.875, 1.32]) {
    for (const d of [0.6, 0.9, 1.1, 1.4]) {
      const p = rampPoint(carillonStair, carillonStair.length - d, side)
      const start = new Vector3(p.x, p.y + 1.5, p.z)
      const ray = new Raycaster(start, new Vector3(0, -1, 0), 0, 1.35)
      assert.equal(ray.intersectObject(scene).length, 0, 'slab protrudes into #66 ' + JSON.stringify(p))
    }
  }
  assert.ok(scene.getObjectByName('North Gate West lift shaft')?.visible)
  for (const n of westCorridorLift.numbers) {
    const lobby = scene.getObjectByName(`North Gate West lift ${liftFloor(n)}`)
    assert.ok(lobby)
    assert.equal(Math.sign(Math.cos(lobby.rotation.y)), n === 3 ? 1 : -1)
  }
  assert.ok(scene.getObjectByName('North Gate West lift cabin'))
})

test('Office Tower on the west gallery has closed glass doors with a visible recess, not a black slab', async () => {
  const { skyCorridorArt } = await import('../../../src/stations/osaka/station/skyCorridorArt.ts')
  const { bridgeConcourseArt } = await import('../../../src/stations/osaka/station/bridgeConcourseArt.ts')
  const scene = new Scene(), gallery = skyCorridorArt(scene), bridge = bridgeConcourseArt(scene)
  for (const [x, z] of [[-30, -54.9], [-33, -55.7], [-26.12, -55.7]]) {
    const p = { x, y: 12, z }
    assert.equal(w.walkY(x, 12, z, 0.296), 12)
    gallery(p)
    bridge(p)
    scene.updateMatrixWorld(true)
    for (const tx of [-30, -28.4]) {
      assert.equal(w.walkY(tx, 12, -57.55, 0.296), undefined)
      for (const y of [12.58, 13.55, 14.38]) {
        const start = new Vector3(x, y, z)
        const direction = new Vector3(tx - x, 0, -57.48 - z).normalize()
        const hits = new Raycaster(start, direction, 0, 6).intersectObject(scene)
        const key = [x, z, tx, y].join()
        assert.ok(hits[0]?.object.material.userData.glazing, 'door ' + key)
        const inside = hits.find((h) => !h.object.material.transparent)
        assert.ok(inside && hits[0].point.z - inside.point.z > 0.08, 'blocked glazing ' + key)
        assert.ok(inside.point.z > -57.64, 'missing back of recess ' + key)
      }
    }
  }
})
