import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { Group, Matrix4, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three'
import data from '../../../public/stations/osaka/street.json' with { type: 'json' }
import { cameraClip } from '../../../src/core/cameraClip.ts'
import { controller } from '../../../src/core/controller.ts'
import { disposeScene } from '../../../src/core/lifecycle.ts'
import { liftStep } from '../../../src/core/lift.ts'
import { atDestination } from '../../../src/core/map.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { seatAt } from '../../../src/core/seating.ts'
import { beltCenter, contains, localPoint, navZoneMask, onRamp, orientedRect, rampPoint } from '../../../src/core/world.ts'
import {
  cityBays, cityIsland, cityKiosk, cityShelters, forecourt, jrBays, parked, sakuraEnclosurePortals, sakuraEnclosureWalls, southBelts,
} from '../../../src/stations/osaka/city/forecourtLayout.ts'
import { fleet, laneAt, markedRoad, project, roadWidth, trafficModel } from '../../../src/stations/osaka/city/traffic.ts'
import { busPiers, eastCurb, southTruss } from '../../../src/stations/osaka/station/midoStreetLayout.ts'
import { coachStands, pickups } from '../../../src/stations/osaka/districts/umekita/greenTransitLayout.ts'
import { artPillars, northLine, pillars1 } from '../../../src/stations/osaka/districts/west/inogateLayout.ts'
import { kitteNorthBays, kittePockets } from '../../../src/stations/osaka/districts/west/westLayout.ts'
import { areas } from '../../../src/stations/osaka/layout.ts'
import { akatsukiDoors } from '../../../src/stations/osaka/station/akatsukiLayout.ts'
import { bearingIsland, granviaWest, prayer, roofPiers, skyway, southEdges, taxiBearing, westArcade } from '../../../src/stations/osaka/station/southGateLayout.ts'
import { surveySpots } from '../../../src/stations/osaka/surveySpots.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { createClearance } from '../../../tools/clearance.mjs'

const layout = () => import('../../../src/stations/osaka/station/perimeter1fLayout.ts')
const eastViews = ['city-bus-rotary-island', 'city-bus-bay9-shelter', 'mido-south-escalator-base']
const southViews = ['south-gate-apron', 'granvia-west-canopy', 'sakurabashi-taxi-forecourt', 'south-west-corridor-1f']
const westViews = ['sakura-west-outer-hall', 'west-gate-plaza-oasis', 'kitte-north-facade-1f', 'inogate-north-apron']

test('W1-E west benches, survey approaches and both KITTE destinations have public routes', async t => {
  const { benches, perimeter1fSeats, westDirectories } = await layout()
  const guide = await makeGuide(w, async name => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  for (const [zone, count] of [['sakura', 3], ['west', 4], ['inogate', 2]]) {
    const rows = benches.filter(b => b.zone === zone)
    assert.equal(rows.length, count, zone)
    for (const row of rows) {
      assert.ok(row.seats.length >= 3)
      for (const s of row.seats) {
        assert.ok(perimeter1fSeats.includes(s) && w.seats.includes(s), s.id)
        assert.equal(w.walkY(s.x, 0, s.z), undefined, s.id)
        assert.equal(w.walkY(s.stand.x, 0, s.stand.z, 0.4), 0, s.id)
        assert.equal(seatAt(w, s.stand), s, s.id)
      }
    }
  }
  assert.deepEqual(['sakura', 'west', 'kitte', 'inogate'].map(zone =>
    westDirectories.filter(p => p.zone === zone).length), [2, 2, 1, 1])
  for (const id of [...westViews, 'kitte', 'theCorner', 'fountainBoy', 'greenTaxi', 'greenBuses']) {
    const spot = surveySpots.find(a => a[0] === id)
    if (westViews.includes(id)) assert.ok(spot, id)
    const to = westViews.includes(id) ? { x: spot[1], y: spot[2], z: spot[3] } : w.places.find(p => p.id === id)
    assert.equal(w.walkY(to.x, to.y, to.z, 0.36), 0, id)
    const path = guide(to)(w.start)
    assert.ok(path.length && !path.some(w.paid), id)
  }
})

test('W1-E clear tactile spines, shuttle bay, gate axis, KITTE doors and INOGATE promenade', () => {
  const clear = (x, z) => assert.equal(w.walkY(x, 0, z, 0.36), 0, [x, z])
  for (let z = -53; z < 46; z += 0.25) {
    for (const x of [-132, -211.76, -222]) for (const dx of [-0.85, 0, 0.85]) clear(x + dx, z)
    clear(-144.2, z)
  }
  for (let x = -231; x <= -206; x += 0.25) for (const z of [-7, -5, -3]) clear(x, z)
  for (let x = -145; x <= -130; x += 0.25) for (const z of [23, 25.5, 28, 42.9]) clear(x, z)
  for (let z = 44; z <= 53; z += 0.2)
    for (const x of [-216, -282]) for (const dx of [-1.98, 0, 1.98]) clear(x + dx, z)
  for (const [lo, hi] of kittePockets) assert.equal(w.walkY((lo + hi) / 2, 0, 51), undefined)
  for (const { x, width, z0, z1, block } of kitteNorthBays) {
    assert.ok(width >= 4.8 && width <= 6.4 && w.fixtures.includes(block), x)
    assert.equal(w.walkY(x, 0, (z0 + z1) / 2), undefined)
    assert.ok(!w.fixtures.some(f => f !== block && !f.y && f.x0 < block.x1 - 0.001 && f.x1 > block.x0 + 0.001
      && f.z0 < z1 && f.z1 > z0), x)
  }
  for (let x = -307; x < -181; x += 0.25) clear(x, 47.5)
  for (let x = -259; x < -182; x += 0.25) for (const d of [1.25, 1.85, 2.45]) clear(x, northLine(x) - d)
  for (let x = -239; x <= -210; x += 0.25) clear(x, -115.9 - (x + 231.5) * 0.07)
})

test('W1-E west furniture stays off crossings, WARP columns, parked vehicles and moving lanes', async () => {
  const { perimeter1fPlan, inogateRails, inogateLamps, kittePosts } = await layout()
  assert.ok(inogateRails?.length >= 3 && inogateLamps?.length >= 4 && kittePosts?.length >= 4)
  const bounds = perimeter1fPlan.fixtures.filter(f => f.x1 < -181 || (f.x1 < -123 && f.z0 > -58 && f.z1 < 41))
  bounds.push(...kitteNorthBays.map(b => b.block))
  const roads = data.street.filter(r => markedRoad(r) || r.type === 'service')
  const vehicles = [...parked, ...pickups].map(([kind, x, z, yaw]) => orientedRect(0, x, z, ...fleet[kind], yaw))
  const existing = w.fixtures.filter(f => !f.y && f.x1 > -310 && f.x0 < -122 && f.z1 > -119 && f.z0 < 52 && !bounds.includes(f))
  for (const f of bounds) {
    assert.ok(w.fixtures.includes(f))
    for (const [x, z] of [...artPillars, ...pillars1]) assert.ok(!contains(f, x, z, 1.25), [x, z])
    for (const v of vehicles) assert.ok(f.x1 < v.x0 || f.x0 > v.x1 || f.z1 < v.z0 || f.z0 > v.z1)
    const ring = f.ring ?? [[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1]]
    for (const [i, [a, b]] of ring.entries()) {
      const [u, v] = ring[(i + 1) % ring.length], n = Math.ceil(Math.hypot(u - a, v - b) / 0.25)
      for (let j = 0; j < n; j++) {
        const x = a + (u - a) * j / n, z = b + (v - b) * j / n
        assert.ok(w.surfaceAt(x, 0, z), ['pavement', x, z])
        assert.ok(!existing.some(o => contains(o, x, z)), ['overlapping fixture', x, z])
        for (const r of roads)
          assert.ok(project(r.points, x, z).distance > (markedRoad(r) ? roadWidth(r) : r.width) / 2, [r.id, x, z])
        for (const r of data.crosswalks)
          assert.ok(project(r.points, x, z).distance > Math.max(4.2, r.width) / 2, [r.id, x, z])
      }
    }
  }
  assertCoachClearance(bounds)
})

test('W1-D south seats and survey approaches are reachable from the public atrium', async t => {
  const { benches, perimeter1fSeats } = await layout()
  const guide = await makeGuide(w, async name => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  for (const [zone, min] of [['apron', 4], ['taxi', 2], ['corridor', 2]]) {
    const rows = benches.filter(b => b.zone === zone)
    assert.ok(rows.length >= min, zone)
    for (const row of rows) for (const s of row.seats) {
      assert.ok(perimeter1fSeats.includes(s) && w.seats.includes(s), s.id)
      assert.equal(w.walkY(s.stand.x, 0, s.stand.z, 0.38), 0, s.id)
      assert.equal(seatAt(w, s.stand), s, s.id)
    }
  }
  for (const id of southViews) {
    const spot = surveySpots.find(a => a[0] === id)
    assert.ok(spot, id)
    const [, x, y, z] = spot
    assert.equal(w.walkY(x, y, z, 0.36), 0, id)
    const path = guide({ x, y, z })(w.start)
    assert.ok(path.length && !path.some(w.paid), id)
  }
  for (const id of ['sakuraLockerF', 'groundLockerG1', 'groundLockerG2', 'groundLockerH1', 'taxiStand', 'southPrayer']) {
    const p = w.places.find(a => a.id === id)
    assert.equal(w.walkY(p.x, 0, p.z, 0.36), 0, id)
    const path = guide(p)(w.start)
    assert.ok(path.length && !path.some(w.paid), id)
  }
})

test('W1-D Granvia threshold, prayer-room landing, stair mouths and both Hanshin crossings stay clear', () => {
  const door = southEdges.find(p => p.open && !p.y && p.x < -58)
  assert.equal(door.z, 78.5)
  for (const dx of [-0.45, 0, 0.45]) for (let z = 61; z <= 120; z += 0.18)
    assert.equal(w.walkY(-61.5 + dx, 0, z, 0.35), 0, [-61.5 + dx, z])
  for (let u = -2.6; u <= 2.6; u += 0.2) for (let v = -2; v < 5.3; v += 0.2) {
    const [x, z] = localPoint(door.x, door.z, door.yaw, u, v)
    assert.equal(w.walkY(x, 0, z, 0.36), 0, [x, z])
  }
  for (const x of [-20.6, -6, 8]) for (let z = 130; z <= 138; z += 0.25)
    for (const dx of [-1.6, 0, 1.6]) assert.equal(w.walkY(x + dx, 0, z, 0.36), 0, [x + dx, z])
  for (let z = 58; z <= 64.3; z += 0.125) for (const dx of [-0.6, 0, 0.6])
    assert.equal(w.walkY(-79.76 + dx, 0, z, 0.38), 0, ['taxi boarding gap', dx, z])
  for (const id of ['w330561971', 'w330561972']) {
    const crossing = data.crosswalks.find(a => a.id === id)
    const [[x, z], [X, Z]] = crossing.points
    for (let i = 0; i <= 120; i++) for (const dx of [-1, 0, 1])
      assert.equal(w.walkY(x + (X - x) * i / 120 + dx, 0, z + (Z - z) * i / 120, 0.36), 0, [crossing.id, i, dx])
  }
  for (const id of ['southPrayer', 'southPlazaStair72', 'southPlazaStair74', 'southGateEsc61', 'southGateEsc73', 'taxiStand']) {
    const p = w.places.find(a => a.id === id)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.4), 0, id)
  }
  assert.equal(w.walkY(prayer.x, 0, prayer.z + 1), undefined)
})

test('W1-D south furniture, taxi rank, bridge supports and refuge islands clear the vehicle envelopes', async () => {
  const { perimeter1fPlan, apronBeds, apronLamps, southMaps, taxiRails, refuges } = await layout()
  assert.ok(apronBeds?.length >= 6 && apronLamps?.length >= 6 && southMaps?.length === 2)
  assert.ok(taxiRails?.length >= 2 && refuges?.length >= 2)
  const bounds = perimeter1fPlan.fixtures.filter(f => !f.y && f.z0 > 45 && f.x1 < 58)
  bounds.push(bearingIsland)
  for (const { x, z } of westArcade) bounds.push(w.fixtures.find(f => !f.y && contains(f, x, z)))
  for (const [x, z] of roofPiers) {
    assert.ok(project(skyway, x, z).distance < 0.32 && w.surfaceAt(x, 6, z), [x, z])
    const pier = w.fixtures.find(f => !f.y && f.height > 5 && contains(f, x, z))
    assert.ok(pier, [x, z])
    bounds.push(pier)
  }
  const taxis = parked.filter(([kind]) => kind === 'Taxi')
    .map(([kind, x, z, yaw]) => orientedRect(0, x, z, ...fleet[kind], yaw))
  const roads = data.street.filter(r => markedRoad(r) || r.type === 'service')
  for (const f of bounds) {
    assert.ok(w.fixtures.includes(f))
    for (const x of [f.x0, f.x1]) for (const z of [f.z0, f.z1]) {
      if (!contains(f, ...taxiBearing)) assert.ok(w.surfaceAt(x, 0, z), ['pavement', x, z])
      for (const road of roads) {
        const width = markedRoad(road) ? roadWidth(road) : road.width
        assert.ok(project(road.points, x, z).distance > width / 2, [x, z, road.id])
      }
    }
    for (const taxi of taxis) assert.ok(f.x1 < taxi.x0 || f.x0 > taxi.x1 || f.z1 < taxi.z0 || f.z0 > taxi.z1)
  }
  assertCoachClearance(bounds)
})

test('W1-C curb furniture sits on pavement and stays clear of parked buses and every moving lane', async () => {
  const { cityRails, carillonRails, cityBeds, carillonBeds, cityLamps, cityBins } = await layout()
  const { x, z, width, depth } = cityIsland
  assert.deepEqual([x, z, width, depth], [99, 88, 17.64, 12.52])
  assert.equal(w.surfaceAt(x, 0, z), undefined)
  const bounds = [orientedRect(0, x, z, width, depth, 0)]
  const roads = data.street.filter(markedRoad)
  const parkedBuses = parked.filter(([kind]) => ['Bus', 'LowFloor'].includes(kind))
    .map(([kind, x, z, yaw]) => orientedRect(0, x, z, ...fleet[kind], yaw))
  for (const r of [...cityRails, ...carillonRails]) {
    assert.ok(w.fixtures.includes(r.block))
    bounds.push(r.block)
    const n = Math.ceil(r.width / 0.2)
    for (let i = 0; i <= n; i++) {
      const [a, b] = localPoint(r.x, r.z, r.yaw, r.width * (i / n - 0.5), 0)
      const half = r.glazed ? 0.07 : 0.05
      for (const side of [-half, half]) {
        const [u, v] = localPoint(a, b, r.yaw, 0, side)
        assert.ok(w.surfaceAt(u, 0, v), ['off curb', u, v])
      }
      for (const road of roads)
        assert.ok(project(road.points, a, b).distance > roadWidth(road) / 2 + half, [a, b, road.id])
      assert.ok(!parkedBuses.some(p => contains(p, a, b, 0.16)), ['parked bus', a, b])
    }
  }
  for (const p of [...cityBeds, ...carillonBeds, ...cityBins, cityKiosk, ...cityLamps.map(([x, z]) => ({ x, z }))]) {
    const f = w.fixtures.find(f => !f.y && contains(f, p.x, p.z))
    assert.ok(f)
    for (const u of [f.x0, f.x1]) for (const v of [f.z0, f.z1])
      assert.ok(w.surfaceAt(u, 0, v), ['off curb', u, v])
    bounds.push(f)
  }
  for (const s of cityShelters) {
    const [a, b] = forecourt.at(s.bay).point(s.canopy.x, s.canopy.z)
    const roof = orientedRect(0, a, b, s.width, s.canopy.length, s.bay.yaw)
    if (s.bay.number >= 9) for (const [u, v] of roof.ring) {
      assert.ok(w.surfaceAt(u, 0, v), ['canopy corner', s.bay.number, u, v])
      for (const road of roads)
        assert.ok(project(road.points, u, v).distance > roadWidth(road) / 2, [u, v, road.id])
    }
    for (const pier of busPiers)
      assert.ok(!contains(roof, pier.x, pier.z, 0.44), 'arcade pier at bay ' + s.bay.number)
    bounds.push(roof)
  }
  assertCoachClearance(bounds)
})

function assertCoachClearance(bounds) {
  // Sweep the longest, widest coach over each complete route, including
  // bends between signals. Sample along its spine with a margin for both steps.
  const [wCoach, length] = fleet.Coach
  const x0 = Math.min(...bounds.map(f => f.x0)) - 8, x1 = Math.max(...bounds.map(f => f.x1)) + 8
  const z0 = Math.min(...bounds.map(f => f.z0)) - 8, z1 = Math.max(...bounds.map(f => f.z1)) + 8
  for (const lane of trafficModel(data).lanes) for (let d = 0; d < lane.length; d += 0.25) {
    const p = laneAt(lane, d)
    if (p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1) continue
    for (const f of bounds) {
      if (p.x < f.x0 - 8 || p.x > f.x1 + 8 || p.z < f.z0 - 8 || p.z > f.z1 + 8) continue
      for (let i = -16; i <= 16; i++) {
        const [a, b] = localPoint(p.x, p.z, p.yaw, 0, length * i / 32)
        assert.ok(!contains(f, a, b, wCoach / 2 + 0.22), [lane.name, a, b, f.x0, f.z0])
      }
    }
  }
}

test('W1-C City Bus boarding gaps, seats and east survey approaches are public', async t => {
  const { carillonBench, perimeter1fSeats } = await layout()
  assert.equal(cityShelters.length, 11)
  const guide = await makeGuide(w, async name => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  for (const [i, p] of cityBays.entries()) {
    const shelter = cityShelters[i], at = forecourt.at(p)
    assert.equal(shelter.bay, p)
    const path = guide({ x: p.x, y: 0, z: p.z })(w.start)
    assert.ok(path.length && !path.some(w.paid), 'bay ' + p.number)
    assert.ok(w.fixtures.includes(shelter.glass) && w.fixtures.includes(shelter.bench))
    if (p.number >= 9) assert.ok(shelter.width >= 2.6 && shelter.width <= 3.2)
    assert.ok(shelter.seats.length >= (p.number <= 8 ? 5 : 3))
    for (const s of shelter.seats) {
      assert.ok(perimeter1fSeats.includes(s) && contains(shelter.bench, s.x, s.z), s.id)
      assert.equal(w.walkY(s.stand.x, 0, s.stand.z, 0.35), 0, s.id)
      const [dx, dz] = localPoint(0, 0, -p.yaw, s.stand.x - s.x, s.stand.z - s.z)
      assert.ok(dx < -0.8 && Math.abs(dz) < 0.01 && Math.sin(s.yaw - p.yaw) < -0.99, s.id)
    }
    for (const v of [-1, 0, 1]) {
      const [x, z] = at.point(shelter.screen, shelter.center + v)
      assert.equal(w.walkY(x, 0, z, 0.05), undefined, 'screen ' + p.number)
      assert.ok(w.fixtures.some(f => !f.y && f.height > 2.8 && contains(f, x, z)), 'screen ' + p.number)
      for (let u = 0; u >= shelter.tactile; u -= 0.1) {
        const [a, b] = at.point(u, v)
        assert.equal(w.walkY(a, 0, b, 0.3), 0, [p.number, u, v])
      }
    }
  }
  for (let z = 9; z < 35; z += 0.12) for (const dx of [-0.54, 0, 0.54])
    assert.equal(w.walkY(eastCurb(z) + dx, 0, z, 0.36), 0, [z, dx])
  assert.ok(carillonBench.seats.length >= 3 && carillonBench.seats.every(s => perimeter1fSeats.includes(s)))
  for (let i = 0; i <= 100; i++) {
    const t = i / 100
    assert.equal(w.walkY(143.7 + 16 * t, 0, -81.2 + 0.5 * t, 0.36), 0, 'Exit 79 approach ' + i)
    assert.equal(w.walkY(179.7 + 2.9 * t, 0, -61.9 - 13.9 * t, 0.36), 0, 'north sidewalk ' + i)
  }
  for (const id of eastViews) {
    const [, x, y, z] = surveySpots.find(a => a[0] === id)
    assert.equal(w.walkY(x, y, z, 0.35), 0, id)
    const path = guide({ x, y, z })(w.start)
    assert.ok(path.length && !path.some(w.paid), id)
  }
})

test('W1-C low truss is closed at street level but both belts and high underpass stay clear', () => {
  const r = southBelts
  for (let d = 0; d < r.length; d += 0.12) for (const sign of [-1, 1]) {
    const p = rampPoint(r, d, beltCenter(r, sign))
    assert.ok(Math.abs(w.walkY(p.x, p.y, p.z, 0.355) - p.y) < 0.001, JSON.stringify(p))
    if (p.y > 0.5 && p.y - southTruss.drop < 2.1)
      assert.equal(w.walkY(p.x, 0, p.z, 0.02), undefined, JSON.stringify(p))
  }
  const p = rampPoint(r, 7.2)
  assert.equal(w.walkY(p.x, 0, p.z, 0.35), 0)
})

function mockCanvas(t) {
  const original = globalThis.document
  t.after(() => { globalThis.document = original })
  globalThis.document = {
    createElement() {
      const words = []
      const ctx = new Proxy({}, { get: (_, k) => {
        if (k === 'measureText') return () => ({ width: 60 })
        if (k === 'fillText') return text => words.push(text)
        return () => ctx
      } })
      return { words, getContext: () => ctx }
    },
  }
}

test('every KITTE vestibule module uses a finished soffit, never the fallback fluorescent tray', async t => {
  mockCanvas(t)
  const { jrPanels } = await import('../../../src/stations/osaka/station/jrSoffits.ts')
  const panel = jrPanels(new Scene())
  const hall = areas.find(a => !a.y && a.style === 'hall' && a.x0 === -232 && a.z0 === 46)
  const nx = Math.ceil((hall.x1 - hall.x0) / 3), depth = (hall.z1 - hall.z0) / 2
  const width = (hall.x1 - hall.x0) / nx
  for (let i = 0; i < nx; i++) for (let j = 0; j < 2; j++) {
    const u = hall.x0 + (i + 0.5) * width, v = hall.z0 + (j + 0.5) * depth
    const parts = []
    assert.ok(panel({ block: (...args) => parts.push(args) }, hall, u, v, u, v, i, j, width, depth, 4), [u, v])
    assert.ok(parts.some(p => p[7]?.map && p[3] > width - 0.04))
    assert.ok(parts.some(p => p.at(-1)?.type === 'CylinderGeometry'), 'recessed LED')
  }
})

test('ten bays, two alighting positions, unobstructed gates, two crossings and Central North', async () => {
  assert.equal(jrBays.length, 10)
  assert.deepEqual(jrBays.filter(p => p.alighting).map(p => p.number), [9, 10])
  assert.equal(jrBays.at(-1).x, 99)
  for (const pin of (await layout()).perimeter1fPlan.pins) assert.equal(w.zone(pin), pin)
  const coaches = parked.filter(([kind]) => kind === 'Coach')
  assert.equal(coaches.length, jrBays.filter(b => b.occupied).length)
  for (const [, x] of coaches) {
    assert.ok(x + 5.97 < 116 && x - 5.97 > -120)
    for (const cross of [-36, 57.5]) assert.ok(Math.abs(x - cross) > 5.97 + 3)
  }
  const { northColumns, southColumns, boardingZ } = await layout()
  for (const p of jrBays) {
    for (const dx of [-0.6, 0, 0.6]) for (let z = p.z; z >= boardingZ - 0.3; z -= 0.2)
      assert.equal(w.walkY(p.x + dx, 0, z), 0, 'gate ' + p.number)
  }
  assert.ok(southColumns.at(-1) >= 107 && southColumns.every(x => x < -21 || x > 14))
  assert.ok(northColumns.length >= 12)
  for (const x of [-36, 57.5]) {
    assert.equal(navZoneMask(w.navZones, { x, y: 0, z: -89 }, 0), 1, 'public crossing')
    for (const dx of [-1.6, 0, 1.6])
      for (let z = -105; z < -86; z += 0.25) assert.equal(w.walkY(x + dx, 0, z), 0, [x + dx, z])
  }
  for (const { x, width } of akatsukiDoors) for (let z = -89; z < -82.5; z += 0.25)
    assert.equal(w.walkY(x, 0, z, Math.min(width / 2, z + 89.7)), 0, [x, z])
})

test('supports meet the actual slab above grade and avoid roads, passages, stair landings and tactile runs', async () => {
  const { skywalkPiers, greenPlacePiers, carillonPiers, perimeter1fPlan } = await layout()
  for (const [group, min] of [[skywalkPiers, 15], [greenPlacePiers, 7], [carillonPiers, 5]])
    assert.ok(group.length >= min)
  const piers = [...skywalkPiers, ...greenPlacePiers, ...carillonPiers]
  const { lanes } = trafficModel(data)
  const paths = forecourt.areas.filter(a => !a.y && a.style === 'sidewalk' && a.ring?.length === 4).map(a =>
    [0, 2].map(i => [0, 1].map(k => (a.ring[i][k] + a.ring[i + 1][k]) / 2)))
  paths.push([[143.7, -81.2], [159.7, -80.7]], [[142.8, -44.85], [143.7, -81.2]])
  const tactile = [
    [[-157, -70], [-157, -127]], [[-34, -72], [-34, -143]],
    [[120.18, -59.6], [143.16, -59.6]], [[130.85, -59.6], [130.85, -64], [131.85, -64]],
    [[140.17, -76.31], [143.58, -76.31]], [[143.06, -55.42], [168.55, -55.42]],
  ]
  for (const p of piers) {
    const { x, z, base, top } = p, r = base / 2
    const id = [x, z].join(',')
    assert.ok(w.surfaceAt(x, 6, z) && top >= 5.62 && top <= 5.95, id)
    assert.ok(!w.fixtures.some(f => !f.y && !perimeter1fPlan.fixtures.includes(f) && contains(f, x, z, r)), id)
    assert.ok(perimeter1fPlan.fixtures.some(f => !f.y && f.height === top && contains(f, x, z) && w.fixtures.includes(f)), id)
    assert.ok(!w.ramps.some(a => (!a.from.y || !a.to.y) && onRamp(a, x, z, r + 0.6)), id)
    for (const path of paths) assert.ok(project(path, x, z).distance > r + 1, id)
    // A 320 mm tactile strip plus half a metre of clearance on either side.
    for (const strip of tactile) assert.ok(project(strip, x, z).distance > r + 0.16 + 0.5, id)
    for (const a of data.street.filter(markedRoad))
      assert.ok(project(a.points, x, z).distance > roadWidth(a) / 2 + r, id + ' ' + a.id)
    for (const a of data.crosswalks)
      assert.ok(project(a.points, x, z).distance > Math.max(4.2, a.width) / 2 + r, id + ' crossing')
    for (const bay of cityBays) {
      const [u, v] = localPoint(0, 0, -bay.yaw, x - bay.x, z - bay.z)
      assert.ok(u < -2.1 - r || u > 3.5 + r || Math.abs(v + 0.4) > 4.4 + r, id + ' shelter/tactile')
    }
    for (const a of coachStands) assert.ok(Math.hypot(x - a.x, z - a.z) > 7 + r, id)
  }
  for (const lane of lanes) for (let s = 0; s < lane.length; s += 0.5) {
    const at = laneAt(lane, s)
    for (const p of piers) assert.ok(Math.hypot(at.x - p.x, at.z - p.z) > 1.8 + p.base / 2, lane.name)
  }
})

test('each bench seat has its own public route and selectable aisle position', async t => {
  const { perimeter1fSeats, benches } = await layout()
  const guide = await makeGuide(w, async name => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  for (const [zone, count] of [['terminal', 10], ['sidewalk', 4], ['square', 4]])
    assert.equal(benches.filter(b => b.zone === zone).length, count)
  assert.equal(perimeter1fSeats.length, new Set(perimeter1fSeats.map(s => s.id)).size)
  for (const s of perimeter1fSeats) {
    assert.ok(w.seats.includes(s) && w.surfaceAt(s.x, 0, s.z), s.id)
    assert.equal(w.walkY(s.stand.x, 0, s.stand.z, 0.32), 0, s.id)
    assert.equal(seatAt(w, s.stand), s, s.id)
    const path = guide(s.stand)(w.start)
    assert.ok(path.length && !path.some(w.paid), s.id)
    assert.equal(seatAt(w, path.at(-1)), s, s.id)
  }
})

async function publicWalk(t) {
  const guide = await makeGuide(w, async name => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  const c = await controller({ root: new Group(), animate() {} }, new PerspectiveCamera(56, 16 / 9, 0.065, 1350), w)
  t.after(guide.dispose)
  t.after(() => c.dispose())
  let frame = 0
  const step = () => c.frame(1 / 45, ++frame / 45)
  function follow(to, id) {
    const path = guide(to)(c.p)
    assert.ok(path.length, id)
    c.keys.add('KeyW')
    for (const [i, q] of path.entries()) {
      if (i && liftStep(w, path[i - 1], q)) {
        c.keys.delete('KeyW')
        assert.ok(c.takeLift(q.y), id)
        for (let n = 0; n < 1350 && c.ride; n++) step()
        assert.ok(!c.ride && !w.paid(c.p) && c.p.distanceTo(q) < 0.05, id)
        c.keys.add('KeyW')
        continue
      }
      for (let n = 0; n < 120 && c.p.distanceTo(q) >= 0.34; n++) {
        c.turn((Math.atan2(q.x - c.p.x, c.p.z - q.z) - c.yaw) / 0.0028, 0)
        step()
        assert.ok(!w.paid(c.p), id)
      }
      assert.ok(c.p.distanceTo(q) < 0.34, id + ' stalled at ' + c.p.toArray() + ' towards ' + [q.x, q.y, q.z])
    }
    c.keys.delete('KeyW')
    for (let i = 0; i < 10; i++) step()
  }
  return { c, step, follow }
}

test('follow public directions from 2F to the departure board, bay ten, Koban, ticket centre and back', async t => {
  const { c, follow } = await publicWalk(t)
  for (const id of ['jrBusDepartures', 'jrBusArrivalEast', 'osakaStationKoban', 'jrBus', 'start']) {
    const to = id === 'start' ? w.start : w.places.find(p => p.id === id)
    follow(to, id)
    assert.ok(to === w.start ? c.p.distanceTo(to) < 0.5 : atDestination(w, c.p, to), id)
  }
})

test('W1-C walk from 2F to City Bus, sit and leave each shelter, then return via Carillon', async t => {
  const { carillonBench } = await layout()
  const { c, step, follow } = await publicWalk(t)
  const terminal = w.places.find(p => p.id === 'cityBus')
  follow(terminal, terminal.id)
  assert.ok(atDestination(w, c.p, terminal))
  for (const b of [...cityShelters, carillonBench]) {
    const seat = b.seats[1]
    follow(seat.stand, seat.id)
    const aisle = c.p.clone()
    assert.ok(c.toggleSeat(), seat.id)
    for (let i = 0; i < 45; i++) step()
    assert.equal(c.seated, seat)
    assert.ok(c.toggleSeat())
    for (let i = 0; i < 45; i++) step()
    assert.equal(c.seated, undefined)
    assert.ok(c.p.distanceTo(aisle) < 0.01)
  }
  follow(w.start, 'start')
  assert.ok(c.p.distanceTo(w.start) < 0.5)
})

test('W1-D walk 2F to Sakurabashi, sit at the rank, return past Granvia to the plaza and back upstairs', async t => {
  const { southBenches } = await layout()
  const { c, step, follow } = await publicWalk(t)
  for (const zone of ['corridor', 'taxi', 'apron']) {
    if (zone === 'apron') {
      for (const [x, z] of [[-61.5, 78.5], [-56, 78.5], [-61.5, 78.5], [-61.5, 112]]) {
        follow({ x, y: 0, z }, 'Granvia ' + [x, z])
      }
    }
    const seat = southBenches.find(b => b.zone === zone).seats[1]
    follow(seat.stand, seat.id)
    const before = c.p.clone()
    assert.ok(c.toggleSeat(), seat.id)
    for (let i = 0; i < 45; i++) step()
    assert.equal(c.seated, seat)
    assert.ok(c.toggleSeat())
    for (let i = 0; i < 45; i++) step()
    assert.ok(!c.seated && c.p.distanceTo(before) < 0.01, seat.id)
  }
  follow(w.start, 'start')
  assert.ok(c.p.distanceTo(w.start) < 0.5)
})

test('W1-E walk from 2F via Sakurabashi and West Gate to KITTE, Water Walk and back', async t => {
  const { westBenches } = await layout()
  const { c, step, follow } = await publicWalk(t)
  for (const id of ['sakura', 'west', 'kitte', 'theCorner', 'fountainBoy', 'inogate', 'start']) {
    const bench = westBenches.find(b => b.zone === id)
    if (!bench) {
      const p = id === 'start' ? w.start : w.places.find(q => q.id === id)
      follow(p, id)
      assert.ok(id === 'start' ? c.p.distanceTo(p) < 0.5 : atDestination(w, c.p, p), id)
      continue
    }
    const seat = bench.seats[1]
    follow(seat.stand, seat.id)
    const before = c.p.clone()
    assert.ok(c.toggleSeat(), seat.id)
    for (let i = 0; i < 45; i++) step()
    assert.equal(c.seated, seat)
    assert.ok(c.toggleSeat(), seat.id)
    for (let i = 0; i < 45; i++) step()
    assert.ok(!c.seated && c.p.distanceTo(before) < 0.01, seat.id)
  }
})

test('departure faces use the station clock, and both static and changing panels survive a new visit', async t => {
  mockCanvas(t)
  const { perimeter1fArt } = await import('../../../src/stations/osaka/station/perimeter1fArt.ts')
  const { resetArt, restoreModuleCanvases } = await import('../../../src/core/art.ts')
  for (let i = 0; i < 2; i++) {
    const scene = new Scene()
    restoreModuleCanvases()
    const update = perimeter1fArt(scene)
    const faces = scene.getObjectByName('JR terminal and north forecourt').children.map(m => m.material)
    const screens = faces.filter(m => m.name.startsWith('JR coach LCD'))
    assert.equal(screens.length, 10)
    const north = faces.filter(m => m.name === 'Carillon 1F directions')
    assert.equal(north.length, 2)
    for (const face of north) {
      const words = face.map.image.words.join(' ')
      for (const label of ['Midosuji North Exit', 'Yodobashi Umeda', 'LINKS UMEDA', '3A', '79番'])
        assert.ok(words.includes(label), label)
    }
    const face = name => faces.find(m => m.name === name).map
    const first = face('JR coach LCD 1')
    const totem = face('JR coach departures and terminal map')
    assert.ok(first.image.words.includes('18:20') && totem.image.words.includes('18:20'))
    for (const n of [9, 10]) assert.ok(face('JR coach LCD ' + n).image.words.includes('降車専用'))
    const version = first.version
    update(16, w.start)
    assert.equal(first.version, version)
    update(300, w.start)
    assert.ok(first.version > version && first.image.words.includes('20:00'))
    const pixels = [first, totem, face('JR coach bay occupancy'), face('North Gate 1F square')].map(m => m.image)
    assert.ok(pixels.every(p => p.width && p.height))
    disposeScene(scene, { dispose() {}, forceContextLoss() {} })
    resetArt()
    assert.ok(pixels.every(p => !p.width && !p.height))
  }
  restoreModuleCanvases()
})

function checkEastArt(scene) {
  const south = scene.getObjectByName('City Bus and taxi forecourt')
  const island = south.getObjectByName('City Bus rotary island')
  const matrix = new Matrix4(), v = new Vector3()
  const { x, z, width, depth } = cityIsland
  // Test actual transformed vertices (including every branch and lamp head),
  // not the nominal width passed to a cylinder of unknown radius.
  let reach = 0
  for (const mesh of island.children) {
    const pos = mesh.geometry.attributes.position
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      matrix.premultiply(mesh.matrixWorld)
      for (let j = 0; j < pos.count; j++) {
        v.fromBufferAttribute(pos, j).applyMatrix4(matrix)
        reach = Math.max(reach, Math.hypot(2 * (v.x - x) / width, 2 * (v.z - z) / depth))
      }
    }
  }
  assert.ok(Math.abs(reach - 1) < 0.00001, 'outer curb ' + reach)
  for (const side of [-1, 1]) {
    const ray = new Raycaster(new Vector3(x, 9, z), new Vector3(side, 0, 0), 0, width / 2)
    assert.ok(ray.intersectObject(island).length, 'high mast ' + side)
  }
  const face = new Raycaster(new Vector3(x, 2.25, z - 12), new Vector3(0, 0, 1)).intersectObject(island)[0]
  assert.equal(face.object.material.name, 'Osaka City Bus bays 1-11')
  for (const s of cityShelters) {
    const { x, z, number, yaw } = s.bay
    const ceiling = new Raycaster(new Vector3(x, 1.6, z), new Vector3(0, 1, 0), 0, 2.5)
    const hit = ceiling.intersectObject(south)[0]
    assert.ok(hit && Math.abs(hit.point.y - s.height) < 0.12, 'canopy ' + number)
    const [u, v] = forecourt.at(s.bay).point(0, s.center)
    const screen = new Raycaster(new Vector3(u, 1.46, v), new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)))
    const glass = screen.intersectObject(south)[0]
    assert.ok(glass?.object.material.userData.glazing && Math.abs(glass.distance - s.screen) < 0.03, 'glass ' + number)
    const seat = s.seats[1]
    const pad = new Raycaster(new Vector3(seat.x, 1, seat.z), new Vector3(0, -1, 0), 0, 1)
    assert.ok(Math.abs(pad.intersectObject(south)[0].point.y - seat.height) < 0.001, seat.id)
  }
  const r = southBelts, truss = scene.getObjectByName('JR Midosuji South')
  const p = rampPoint(r, southTruss.end + 1)
  const wall = new Raycaster(new Vector3(p.x, 1.42, p.z), new Vector3(-r.dx, 0, -r.dz), 0, 1.1)
  assert.ok(wall.intersectObject(truss).length, 'truss end closure')
  const light = new Raycaster(new Vector3(p.x, 0, p.z), new Vector3(0, 1, 0), 0, p.y)
  assert.ok(light.intersectObject(truss)[0]?.distance >= 2.1, 'public underpass')
}

function checkSouthArt(scene, display, south) {
  const plaza = scene.getObjectByName('South apron and Sakurabashi')
  const deck = scene.getObjectByName('JP Tower pedestrian deck')
  const hotel = scene.getObjectByName('Hotel Granvia Osaka 1F Interior')
  function ray(group, x, y, z, dx, dy, dz, distance) {
    return new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz), 0, distance).intersectObject(group)[0]
  }
  for (const row of south.southBenches) for (const s of row.seats) {
    const pad = ray(plaza, s.x, 1, s.z, 0, -1, 0, 1)
    assert.ok(Math.abs(pad?.point.y - s.height) < 0.001, s.id)
    if (row.zone === 'taxi') {
      const roof = ray(scene.getObjectByName('City Bus and taxi forecourt'), s.x, 1.4, s.z, 0, 1, 0, 2.4)
      assert.ok(roof && roof.point.y > 3.1, s.id)
    }
  }
  const totem = south.taxiTotem
  for (const side of [-1, 1]) {
    const taxi = ray(plaza, totem.x, 1.8, totem.z + side, 0, 0, -side, 1)
    assert.equal(taxi.object.material.name, 'Sakurabashi taxi totem')
    for (const m of south.southMaps) {
      const map = ray(plaza, m.x + side, 1.46, m.z, -side, 0, 0, 1)
      assert.equal(map.object.material.name, 'OSC Umeda South area map')
    }
  }
  for (const { x, z } of south.refuges)
    assert.ok(ray(plaza, x, 0.08, z - 1.15, 0, -1, 0, 0.07), 'raised warning dots')
  for (const [x, z] of roofPiers) {
    const foot = ray(deck, x, -0.6, z, 0, 1, 0, 1)
    const head = ray(deck, x, 6.1, z, 0, -1, 0, 1)
    assert.ok(foot.point.y < 0 && head.point.y >= 5.84, [x, z])
  }
  for (const x of [-170, -151, -125, -98, -79]) {
    const i = skyway.findIndex(([u]) => u >= x)
    const [a, b] = skyway[i - 1], [c, d] = skyway[i]
    const z = b + (x - a) * (d - b) / (c - a)
    const top = ray(deck, x, 1.55, z, 0, 1, 0, 4.5)
    assert.ok(top.point.y > 5 && top.point.y < 5.26, [x, z, top.point.y])
  }
  const { x, z } = granviaWest
  const center = ray(hotel, -69, 3.96, z, 1, 0, 0, 11)
  assert.equal(center.object.name, 'Granvia west bowed fascia')
  assert.ok(Math.abs(center.point.x + 64.2) < 0.04)
  for (const side of [-1, 1]) {
    const end = ray(hotel, -69, 3.96, z + side * 3.16, 1, 0, 0, 11)
    assert.equal(end.object, center.object)
    assert.ok(end.point.x > center.point.x + 0.45)
    const pier = ray(hotel, -64, 1.62, z + side * 3.73, 1, 0, 0, 5)
    assert.equal(pier.object.material.name, 'Granvia Red Granite')
  }
  const mat = ray(hotel, x - 1.12, 1, z, 0, -1, 0, 1)
  const header = ray(hotel, -63, 3.16, z, 1, 0, 0, 4)
  assert.ok(Math.abs(mat.point.y - 0.014) < 0.001 && mat.object.material === header.object.material)
  assert.ok(header.point.x < x && header.object.material.userData.signMeta.texts.includes('ホテルグランヴィア大阪'))
  const door = scene.getObjectByName('southGate-' + x + ' automatic door')
  for (const side of [-1, 1]) {
    display({ x: x + side * 0.48, y: 0, z })
    door.updateMatrixWorld(true)
    for (const v of [-2.57, 0, 2.57]) for (const y of [0.68, 1.64, 2.32]) {
      for (const group of [hotel, door, plaza]) {
        const hit = ray(group, x + side * 5.53, y, z + v, -side, 0, 0, 11.06)
        assert.ok(!hit, ['portal', side, v, y, hit?.point.x])
      }
    }
  }
  display(w.start)
  scene.updateMatrixWorld(true)
}

function checkWestArt(scene, display, perimeter) {
  const west = scene.getObjectByName('Sakurabashi and West Gate forecourts')
  const kitte = scene.getObjectByName('KITTE north frontage')
  const plaza = scene.getObjectByName('West Gate plaza')
  const sakura = scene.getObjectByName('Sakurabashi outer hall')
  const roof = plaza.getObjectByName('West Gate plaza soffit')
  const ray = (g, x, y, z, dx, dy, dz, far) =>
    new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz), 0, far).intersectObject(g)[0]
  const hall = areas.find(a => a.x0 === -232 && !a.y && a.z0 === -60)
  const nx = Math.ceil((hall.x1 - hall.x0) / 3), nz = Math.ceil((hall.z1 - hall.z0) / 4)
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = hall.x0 + (hall.x1 - hall.x0) * (i + 0.5) / nx
    const z = hall.z0 + (hall.z1 - hall.z0) * (j + 0.5) / nz
    const lid = ray(roof, x, 3.6, z, 0, 1, 0, 0.5)
    assert.ok(lid && lid.point.y < 3.99, ['unlit soffit', x, z])
  }
  for (const [g, x] of [[sakura, -132], [plaza, -211.76]]) {
    for (const z of [-47, -8, 33]) {
      const hit = ray(g, x, 0.08, z, 0, -1, 0, 0.06)
      assert.ok(hit?.point.y > 0.03 && !ray(west, x, 0.08, z, 0, -1, 0, 0.08), ['tactile', x, z])
    }
  }
  for (const x of [-135.35, -127.86, -230.45, -216.94])
    assert.ok(Math.abs(ray(west, x, 0.08, -5, 0, -1, 0, 0.08)?.point.y - 0.012) < 0.0001, x)
  for (const b of perimeter.westBenches) {
    if (b.zone === 'west')
      assert.ok(ray(plaza, -231, 1.7, b.z, -1, 0, 0, 1.5), ['colonnade pier', b.z])
    for (const s of b.seats) {
      const hit = ray(west, s.x, 1, s.z, 0, -1, 0, 1)
      assert.ok(Math.abs(hit?.point.y - s.height) < 0.001, s.id)
    }
  }
  for (const p of perimeter.westDirectories) {
    const [front, back] = [1, -1].map(side => {
      const [x, z] = localPoint(p.x, p.z, p.yaw, 0, side)
      const hit = ray(west, x, 1.5, z, p.x - x, 0, p.z - z, 1)
      assert.equal(hit?.object.material.name, 'West 1F directory ' + p.zone)
      return hit.object.material.userData.signMeta
    })
    assert.deepEqual(front.texts, back.texts)
    if (p.zone !== 'kitte') {
      const opposite = { up: 'uturnLeft', uturnLeft: 'up', left: 'right', right: 'left' }
      assert.ok(front.arrows.length >= 5)
      assert.deepEqual(back.arrows, front.arrows.map(a => opposite[a]))
    }
  }
  for (const { x, z0, z1 } of kitteNorthBays) {
    const glass = ray(kitte, x, 1.55, 49.9, 0, 0, 1, 1)
    assert.equal(glass?.object.material.name, 'KITTE north low-iron glass')
    assert.ok(glass.object.material.userData.glazing && glass.point.z > z0)
    const back = ray(kitte, x, 1.55, glass.point.z + 0.012, 0, 0, 1, 1)
    assert.equal(back?.object.material.name, 'KITTE vitrine wash')
    assert.ok(back.point.z < z1)
  }
  const leaves = []
  scene.traverse(o => { if (o.name === 'Concourse sliding leaf' && o.position.z === 51) leaves.push(o) })
  assert.equal(leaves.length, 2)
  for (const side of [-1, 1]) {
    display({ x: -216, y: 0, z: 51 + 2 * side })
    for (const leaf of leaves) {
      leaf.updateMatrixWorld(true)
      assert.ok(Math.abs(leaf.position.x - leaf.userData.slideOpenX) < 0.001)
    }
    for (const dx of [-2.3, 0, 2.3]) for (const g of [kitte, west, scene.getObjectByName('JP Tower Osaka'), ...leaves])
      assert.ok(!ray(g, -216 + dx, 1.35, 51 + side * 4, 0, 0, -side, 8), ['KITTE portal', dx, side])
  }
  display(w.start)
  scene.updateMatrixWorld(true)
  return [west, kitte, plaza, sakura]
}

test('W1-B / W1-C / W1-D / W1-E shoulder views and seated cameras clear the rendered scene; pier capitals are seated', async t => {
  const perimeter = await layout()
  const { benches, skywalkPiers, greenPlacePiers, carillonPiers } = perimeter
  let prepare, south, subjects
  const audit = await createClearance({
    station: 'osaka', sight: true,
    prepareScene(scene, display) {
      checkEastArt(scene)
      checkSouthArt(scene, display, perimeter)
      south = scene.getObjectByName('City Bus and taxi forecourt')
      subjects = [south, ...checkWestArt(scene, display, perimeter),
        ...['South apron and Sakurabashi', 'JP Tower pedestrian deck', 'Hotel Granvia Osaka 1F Interior']
        .map(name => scene.getObjectByName(name))]
      const group = scene.getObjectByName('1F bridge piers')
      assert.ok(group)
      const deck = scene.getObjectByName('floor slabs')
      const panels = scene.getObjectByName('Carillon 1F soffit')
      for (const { x, z, top } of [...skywalkPiers, ...greenPlacePiers, ...carillonPiers]) {
        const hits = new Raycaster(new Vector3(x, 6, z), new Vector3(0, -1, 0)).intersectObject(group)
        assert.ok(Math.abs(hits[0].point.y - top) < 0.003, [x, z, 'capital'])
        const contact = new Raycaster(new Vector3(x, 5.56, z), new Vector3(0, 1, 0), 0, top - 5.56)
        assert.ok(contact.intersectObject(top < 5.8 ? panels : deck).length, [x, z, 'soffit gap'])
        const foot = new Raycaster(new Vector3(x, -0.6, z), new Vector3(0, 1, 0)).intersectObject(group)
        assert.ok(foot[0].point.y <= 0.003, [x, z, 'plinth'])
      }
      const clip = cameraClip(scene)
      prepare = c => { display(c.p); c.constrainCamera(clip) }
    },
  })
  const camera = new PerspectiveCamera(56, 16 / 9, 0.065, 1350), root = new Group()
  const c = await controller({ root, animate() {} }, camera, w)
  t.after(() => c.dispose())
  let distance = 4.85
  function view(name, pitch, d) {
    c.turn(0, (pitch - c.pitch) / 0.0025)
    c.zoom((d - distance) / 0.005)
    distance = d
    for (let i = 1; i <= 30; i++) c.frame(1 / 30, i / 30)
    prepare(c)
    assert.deepEqual(audit.sight(c.viewPosition, camera, root), [], name)
  }
  for (const id of ['bus-terminal-concourse', 'bus-terminal-totem', 'north-sidewalk-koban', 'nw-square-overpass',
    'skywalk-piers-east', ...eastViews, ...southViews, ...westViews]) {
    const [, x, y, z, tx, tz, pitch, d] = surveySpots.find(a => a[0] === id)
    assert.equal(w.walkY(x, y, z, 0.35), y, id)
    c.warp(x, y, z, Math.atan2(tx - x, z - tz))
    view(id, pitch, d)
    camera.updateMatrixWorld()
    const framed = (u, h, v, margin = 0) => {
      const p = new Vector3(u, h, v).project(camera)
      assert.ok(Math.abs(p.x) >= margin && Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && Math.abs(p.z) < 1, [id, u, h, v, p.x])
    }
    const firstAt = (u, h, v) => {
      framed(u, h, v)
      const dir = new Vector3(u, h, v).sub(camera.position)
      const ray = new Raycaster(camera.position, dir.clone().normalize(), 0, dir.length() + 0.1)
      return ray.intersectObjects(subjects).find(hit => !hit.object.material.transparent)?.object
    }
    if (id === 'city-bus-rotary-island') {
      const board = new Vector3(cityIsland.x, 2.5, cityIsland.z - 3.46)
      const ray = new Raycaster(camera.position, board.clone().sub(camera.position).normalize())
      assert.equal(ray.intersectObject(south)[0].object.material.name, 'Osaka City Bus bays 1-11')
      for (const side of [-1, 1]) framed(cityIsland.x + side * cityIsland.width / 2, 10.5, cityIsland.z)
    } else if (id === 'city-bus-bay9-shelter') {
      for (const s of cityShelters.slice(8)) framed(s.bay.x, s.height, s.bay.z)
      const seat = cityShelters[8].seats[1]
      framed(seat.x, seat.height, seat.z)
    } else if (id === 'mido-south-escalator-base') {
      const p = rampPoint(southBelts, southTruss.end, southBelts.w)
      for (const h of [0.3, 2.1]) framed(p.x, h, p.z)
    } else if (id === 'granvia-west-canopy') {
      assert.equal(firstAt(-64.2, 3.96, granviaWest.z)?.name, 'Granvia west bowed fascia')
      for (const side of [-1, 1]) {
        framed(-63.27, 4.34, 78.5 + side * 4)
        framed(-59.4, 0.17, 78.5 + side * 3.75)
      }
    } else if (id === 'south-gate-apron') {
      const map = perimeter.southMaps[1]
      const [u, v] = perimeter.apronLamps.at(-2)
      framed(map.x, map.height, map.z)
      assert.equal(firstAt(map.x, 1.65, map.z)?.material.name, 'OSC Umeda South area map')
      framed(u, 6.26, v)
      framed(perimeter.apronBeds[0].x, 3.36, perimeter.apronBeds[0].z)
    } else if (id === 'sakurabashi-taxi-forecourt') {
      const { taxiBooth, southBenches } = perimeter
      const seat = southBenches.find(b => b.zone === 'taxi').seats[1]
      assert.equal(firstAt(taxiBooth.x, 2.65, taxiBooth.z - taxiBooth.depth / 2)?.material.name, 'Sakurabashi taxi information')
      framed(seat.x, seat.height, seat.z)
      const [u, v] = roofPiers.at(-1)
      assert.equal(firstAt(u, 4.94, v)?.parent.name, 'JP Tower pedestrian deck')
    } else if (id === 'south-west-corridor-1f') {
      assert.equal(firstAt(-55.27, 3.17, 54)?.material.name, 'South arcade westbound')
    } else if (id === 'kitte-north-facade-1f') {
      framed(-216, 1.58, 51, 0.13)
      for (const u of [-231, -201]) {
        framed(u, 0.28, 50.5)
        assert.equal(firstAt(u, 3.62, 50.5)?.parent.name, 'KITTE north frontage')
      }
    } else if (westViews.includes(id)) {
      const zone = { 'sakura-west-outer-hall': 'sakura', 'west-gate-plaza-oasis': 'west', 'inogate-north-apron': 'inogate' }[id]
      const board = perimeter.westDirectories.find(p => p.zone === zone && (zone !== 'west' || p.z > 0))
      // Keep the seated surface and directory to either side of the player's silhouette.
      framed(board.x, 1.58, board.z, 0.13)
      assert.equal(firstAt(board.x, 1.58, board.z)?.material.name, 'West 1F directory ' + zone)
      const rows = perimeter.westBenches.filter(b => b.zone === zone)
      const nearest = rows.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]
      framed(nearest.x, 0.47, nearest.z, 0.13)
      assert.equal(firstAt(nearest.x, 0.47, nearest.z)?.material.name, 'OSC Shared Warm Oak')
      if (zone === 'west') framed(-232, 3.72, nearest.z)
      if (zone === 'inogate') {
        const [lx, lz] = perimeter.inogateLamps.find(([u]) => u === -196.5)
        framed(lx, 5.11, lz)
      }
    }
  }
  for (const b of [...benches, ...cityShelters]) for (const s of b.seats) {
    c.warp(s.stand.x, 0, s.stand.z, Math.PI - s.yaw)
    assert.ok(c.toggleSeat(), s.id)
    view(s.id, 0.26, 3.2)
    if (perimeter.southBenches.includes(b))
      assert.ok(c.boom.target >= (b.zone === 'apron' ? 3 : 1.35), [s.id, c.boom.target])
    if (perimeter.westBenches.includes(b)) {
      const reach = Math.hypot(camera.position.x - s.x, camera.position.z - s.z)
      assert.ok(c.boom.target >= 3 && reach > 2.85, [s.id, c.boom.target, reach])
    }
    assert.equal(c.seated, s)
    assert.ok(c.toggleSeat())
    for (let i = 1; i <= 24; i++) c.frame(1 / 30, i / 30)
    assert.equal(c.seated, undefined)
  }
})

test('Accidental 1F glass walls, bus deck slab, floating sakura smoke curtain are removed and Sakurabashi walls seal cleanly', async t => {
  mockCanvas(t)
  // 1. enclosure() never emits low glowing railings on any sidewalk or ground-level deck
  for (const a of areas) {
    if (a.style === 'sidewalk' || (a.y === 0 && a.style === 'deck')) {
      assert.equal(w.enclosure(a), undefined, `unexpected enclosure on ${a.style} y=${a.y} [${a.x0},${a.z0}]`)
    }
  }
  assert.ok(areas.some(a => a.y > 0 && w.enclosure(a) !== undefined), 'elevated levels keep enclosures')

  // 2. Busway (-28, 0, -96) is uncovered asphalt while bus west crossing stays walkable
  assert.equal(w.walkY(-28, 0, -96, 0.3), undefined, 'busway lane should not be walkable grey deck')
  for (let z = -102; z <= -90; z += 0.5) {
    assert.equal(w.walkY(-36, 0, z, 0.35), 0, `bus west crossing blocked at z=${z}`)
  }

  // 3. Sakurabashi South & West walls are full-height 4.05 m solid blocks, while all real doorways stay open
  assert.ok(sakuraEnclosureWalls.length >= 6 && sakuraEnclosurePortals.length >= 4)
  for (const wall of sakuraEnclosureWalls) {
    assert.equal(wall.height, 4.05, wall.id)
    assert.equal(w.walkY(wall.x, 0, wall.z, 0.2), undefined, `Sakurabashi wall ${wall.id} should block`)
  }
  for (const [label, x, y, z] of [
    ['Sakurabashi west portal 1', -138, 0, 42.9],
    ['Sakurabashi west portal 2', -138, 0, 53.0],
    ['Sakurabashi west taxi exit', -126, 0, 61.2],
    ['Sakurabashi main taxi exit', -79.76, 0, 63.71],
    ['Granvia 1F corridor', -61.5, 0, 63.71],
    ['LUCUA 1100 2F west lane', -120.2, 6, -81.0],
    ['South Gate 2F KITTE skyway', -63.9, 6, 113.6],
    ['South Gate 2F east skywalk', 54.6, 6, 115.0],
    ['Carillon 2F east LUCUA door', 126.92, 6, -73.085],
    ['KITTE 2F SE skyway portal', -198.4, 6, 97.9],
    ['INOGATE 2F Wind Garden portal', -181.36, 6, -69.32],
  ]) {
    assert.equal(w.walkY(x, y, z, 0.35), y, `${label} blocked at (${x}, ${y}, ${z})`)
  }

  // 4. Midosuji South & Carillon 1F open-air curbs have no 4 m halls.ts glass walls, and sakuraSpine has no mid-air smoke curtain
  const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
  const { microDetails } = await import('../../../src/stations/osaka/station/microDetails.ts')
  const scene = new Scene()
  const tickHalls = halls(scene)
  const tickMicro = microDetails(scene)
  const glassHits = (ox, oy, oz, dx, dy, dz, dist) => {
    tickHalls(0, { x: ox, y: 0, z: oz })
    tickMicro({ x: ox, y: 0, z: oz })
    scene.updateMatrixWorld(true)
    return new Raycaster(new Vector3(ox, oy, oz), new Vector3(dx, dy, dz).normalize(), 0, dist)
      .intersectObject(scene, true)
      .filter(h => h.object.material?.userData?.glazing || h.object.material?.name === 'JR smoke curtain')
  }
  assert.equal(glassHits(120, 2.0, 61.0, 0, 0, 1, 2.2).length, 0, 'Midosuji South open curb should have no 4 m glass wall')
  assert.equal(glassHits(147.0, 2.0, 58.0, 1, 0, 0, 2.2).length, 0, 'Midosuji South east curb should have no 4 m glass wall')
  assert.equal(glassHits(147.0, 2.0, -70.0, 1, 0, 0, 2.2).length, 0, 'Carillon 1F east curb should have no 4 m glass wall')
  assert.equal(glassHits(134.0, 2.0, -75.0, 0, 0, -1, 2.2).length, 0, 'Carillon 1F north curb should have no 4 m glass wall')
  assert.equal(glassHits(-132.0, 3.3, 19.0, 1, 0, 0, 3.0).length, 0, 'sakuraSpine should have no floating smoke curtain')
})
