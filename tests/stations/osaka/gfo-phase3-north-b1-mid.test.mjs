import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { init, importNavMesh, NavMeshQuery } from 'recast-navigation'
import { liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { beltCenter, navZoneMask, rampPoint } from '../../../src/core/world.ts'
import {
  GFO_NORTH_B1_Y,
  gfoNorthB1EscalatorRamps,
  gfoNorthB1MeetingPoints,
  gfoNorthB1Plan,
  gfoNorthB1Staff,
  gfoNorthB1SurveySpots,
  northB1ToWorld,
} from '../../../src/stations/osaka/districts/umekita/gfoNorthB1Layout.ts'
import {
  GFO_NORTH_3F_Y,
  GFO_NORTH_4F_Y,
  GFO_NORTH_5F_Y,
  gfoNorthMidMeetingPoints,
  gfoNorthMidPlan,
  gfoNorthMidStaff,
  gfoNorthMidSurveySpots,
  northToWorld,
} from '../../../src/stations/osaka/districts/umekita/gfoNorthMidLayout.ts'
import { atriumEdge, northEdge } from '../../../src/stations/osaka/districts/umekita/grandLayout.ts'
import { surveySpots } from '../../../src/stations/osaka/surveySpots.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const read = async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f))
const pin = (id) => {
  const p = w.places.find((q) => q.id === id)
  assert.ok(p, `missing place ${id}`)
  return p
}
const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/
const phase3LiftSpots = ['gfo-north-west-lift-2f', 'gfo-north-lift-5f']

function assertPublicPath(path, label) {
  assert.ok(path.length >= 2, `no public route ${label}`)
  for (const pt of path) assert.equal(w.paid(pt), false, `${label} entered JR paid zone`)
  for (let i = 1; i < path.length; i++) {
    const p = path[i - 1],
      q = path[i]
    if (Math.abs(q.y - p.y) >= 1 && Math.hypot(q.x - p.x, q.z - p.z) < 0.2)
      assert.ok(liftStep(w, p, q), `vertical jump without lift on ${label}`)
  }
}

test('Phase 3 CRITICAL ANTI-SHORTCUT: South B1 <-> North B1 MUST ascend to y >= 0 (1F/2F skybridge), NEVER stay underground at y = -6', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['gfoSouthB1Rikuro', 'gfoNorthB1EventLab'],
    ['gfoNorthB1EventLab', 'gfoSouthB1Rikuro'],
    ['gfoSouthB1Keyuca', 'gfoNorthB1BeerMuseum'],
    ['gfoNorthB1BeerMuseum', 'gfoSouthB1Keyuca'],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    assert.equal(a.y, -6, `${fromId} must be at B1`)
    assert.equal(b.y, -6, `${toId} must be at B1`)
    const path = guide(b)(a)
    assertPublicPath(path, `${fromId} -> ${toId}`)
    const maxY = Math.max(...path.map((pt) => pt.y))
    assert.ok(
      maxY >= 0,
      `ANTI-SHORTCUT VIOLATION: ${fromId} -> ${toId} stayed underground (maxY=${maxY}) instead of ascending to 1F/2F`,
    )
    const end = path.at(-1)
    assert.ok(Math.hypot(end.x - b.x, end.z - b.z) < 1.5 && end.y === -6, `${fromId} -> ${toId} arrives at B1`)
  }
})

test('Phase 3 escalators: North B1->1F and criss-cross 2F->3F->4F->5F have open aprons and walkable treads', () => {
  const flights = [...gfoNorthB1EscalatorRamps, ...gfoNorthMidPlan.ramps]
  assert.deepEqual(
    flights.map((r) => [r.from.y, r.to.y]),
    [
      [-6, 0],
      [6, 12],
      [12, 15],
      [15, 18],
    ],
  )
  for (const esc of flights) {
    assert.equal(w.ramps.includes(esc), true, `flight ${esc.from.y}->${esc.to.y} registered`)
    for (const lane of [-1, 1]) {
      const off = beltCenter(esc, lane)
      const bot = rampPoint(esc, -1.2, off)
      const top = rampPoint(esc, esc.length + 1.2, off)
      assert.equal(w.walkY(bot.x, esc.from.y, bot.z, 0.35), esc.from.y, `lower apron ${esc.from.y}->${esc.to.y}`)
      assert.equal(w.walkY(top.x, esc.to.y, top.z, 0.35), esc.to.y, `upper apron ${esc.from.y}->${esc.to.y}`)
      for (let i = 1; i < 10; i++) {
        const mid = rampPoint(esc, (esc.length * i) / 10, off)
        const wy = w.walkY(mid.x, mid.y, mid.z, 0.25)
        assert.ok(wy !== undefined && Math.abs(wy - mid.y) < 0.08, `tread ${esc.from.y}->${esc.to.y} i=${i}`)
      }
    }
  }
})

test('Phase 3 North 3F-5F: navZones 0x8001 isolated, atriumEdge open void on 3F-5F, wood/carpet & dining ambience', () => {
  for (const y of [GFO_NORTH_3F_Y, GFO_NORTH_4F_Y, GFO_NORTH_5F_Y]) {
    for (const [u, v] of northEdge) {
      const [x, z] = northToWorld(u + (-10 - u) * 0.05, v + (-90 - v) * 0.05)
      const mask = navZoneMask(w.navZones, { x, y, z })
      assert.equal(mask, 0x8001, `North ${y} vertex [${u},${v}] mask 0x${mask.toString(16)}`)
      assert.equal(mask & (0x0040 | 0x4000 | 0x0080), 0)
    }
    // Knowledge Plaza 7-story atrium void MUST remain unwalkable on 3F, 4F, and 5F!
    for (const [u, v] of [
      [-8, -95],
      [-12, -90],
      [0, -100],
      [-5, -85],
    ]) {
      const [x, z] = northToWorld(u, v)
      assert.equal(w.walkY(x, y, z, 0.2), undefined, `atriumEdge interior (${u},${v}) must be unwalkable at y=${y}`)
    }
  }
  assert.ok(atriumEdge.length >= 6)
  for (const p of [...gfoNorthMidPlan.pins, ...gfoNorthMidMeetingPoints]) {
    const mask = navZoneMask(w.navZones, p)
    assert.equal(mask, 0x8001, `North mid point (${p.x.toFixed(1)}, ${p.y}, ${p.z.toFixed(1)}) mask`)
    assert.equal(mask & (0x0040 | 0x4000 | 0x0080), 0)
  }

  // Ambience checks: carpet in Event Lab, wood & dining in Beer Museum / 3F MUJI / 4F Cafe&Meal / 4F Shimano / 5F honey oak
  const evAmb = w.ambience(pin('gfoNorthB1EventLab'), 0)
  assert.equal(evAmb.indoor, true)
  assert.equal(evAmb.floor, 'carpet')

  const beerAmb = w.ambience(pin('gfoNorthB1BeerMuseum'), 0)
  assert.equal(beerAmb.indoor, true)
  assert.equal(beerAmb.floor, 'wood')
  assert.ok(beerAmb.dining > 0.5, `Beer Museum dining=${beerAmb.dining}`)

  const [mcX, mcZ] = northToWorld(-35.0, -24.5)
  const muji3Amb = w.ambience({ x: mcX, y: GFO_NORTH_3F_Y, z: mcZ }, 0)
  assert.equal(muji3Amb.indoor, true)
  assert.equal(muji3Amb.floor, 'wood')
  assert.ok(muji3Amb.dining > 0.5, `3F MUJI Coffee dining=${muji3Amb.dining}`)

  const cafe4Amb = w.ambience(pin('gfoNorth4fCafeMuji'), 0)
  assert.equal(cafe4Amb.indoor, true)
  assert.equal(cafe4Amb.floor, 'wood')
  assert.ok(cafe4Amb.dining > 0.35, `4F Cafe&Meal MUJI dining=${cafe4Amb.dining}`)

  const [shX, shZ] = northToWorld(-4.0, -126.0)
  const shimanoAmb = w.ambience({ x: shX, y: GFO_NORTH_4F_Y, z: shZ }, 0)
  assert.equal(shimanoAmb.indoor, true)
  assert.equal(shimanoAmb.floor, 'wood')
  assert.ok(shimanoAmb.dining > 0.4, `4F SHIMANO dining=${shimanoAmb.dining}`)

  const hdcAmb = w.ambience(pin('gfoNorth5fHdc'), 0)
  assert.equal(hdcAmb.indoor, true)
  assert.equal(hdcAmb.floor, 'wood')
})

test('Phase 3 pins, staff, meeting points, survey spots & routes: unique, trilingual (0 CJK in en), Detour < 45k', async (t) => {
  assert.equal(new Set(w.places.map((p) => p.id)).size, w.places.length, 'duplicate place IDs')
  const allPins = [...gfoNorthB1Plan.pins, ...gfoNorthMidPlan.pins]
  assert.equal(allPins.length, 13)
  const expectedFloor = new Map([
    [GFO_NORTH_B1_Y, 'B1'],
    [GFO_NORTH_3F_Y, '3F'],
    [GFO_NORTH_4F_Y, '4F'],
    [GFO_NORTH_5F_Y, '5F'],
  ])
  for (const p of allPins) {
    assert.ok(w.places.includes(p), `${p.id} registered in places`)
    assert.equal(w.paid(p), false, `${p.id} public`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.35), p.y, `${p.id} walkable`)
    assert.equal(w.floorLabel(p), expectedFloor.get(p.y), `${p.id} floor label`)
    assert.ok(p.name['zh-CN']?.trim() && p.name.en?.trim() && p.jp?.trim(), `${p.id} names`)
    assert.ok(p.info?.['zh-CN']?.trim() && p.info?.en?.trim(), `${p.id} info`)
    assert.equal(cjk.test(p.name.en + ' ' + p.info.en), false, `CJK in en for ${p.id}`)
  }

  const allStaff = [...gfoNorthB1Staff, ...gfoNorthMidStaff]
  assert.equal(allStaff.length, 20)
  for (const st of allStaff) {
    assert.ok(w.staff.includes(st), 'staff registered')
    assert.equal(w.walkY(st.x, st.y, st.z, 0.2), undefined, `staff behind counter: ${JSON.stringify(st)}`)
  }

  const allMeeting = [...gfoNorthB1MeetingPoints, ...gfoNorthMidMeetingPoints]
  assert.equal(allMeeting.length, 18)
  for (const mp of allMeeting) {
    assert.ok(w.meetingPoints.includes(mp), 'meeting point registered')
    assert.equal(w.walkY(mp.x, mp.y, mp.z, 0.35), mp.y, `meeting point blocked: ${JSON.stringify(mp)}`)
    assert.equal(w.paid(mp), false)
  }

  // All 16 Phase 3 survey spots registered & walkable
  const spotMap = new Map(surveySpots.map((s) => [s[0], s]))
  const expectedSpots = [
    ...gfoNorthB1SurveySpots.map((s) => s[0]),
    ...gfoNorthMidSurveySpots.map((s) => s[0]),
    ...phase3LiftSpots,
  ]
  assert.equal(expectedSpots.length, 16)
  for (const name of expectedSpots) {
    const s = spotMap.get(name)
    assert.ok(s, `survey spot ${name} registered`)
    assert.equal(w.walkY(s[1], s[2], s[3], 0.35), s[2], `survey spot ${name} walkable`)
  }

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  const start = { x: w.start.x, y: w.start.y, z: w.start.z }
  for (const p of allPins) {
    const path = guide(p)(start)
    assertPublicPath(path, `start -> ${p.id}`)
    const end = path.at(-1)
    assert.ok(Math.hypot(end.x - p.x, end.z - p.z) < 1.5 && end.y === p.y, `start -> ${p.id} arrives`)
  }
  for (const [fromId, toId] of [
    ['knowledgePlaza', 'gfoNorthB1EventLab'],
    ['gfoNorthB1BeerMuseum', 'gfoNorth3fMuji'],
    ['gfoNorth3fAsics', 'gfoNorth4fCafeMuji'],
    ['gfoNorth4fTheater', 'gfoNorth5fHdc'],
    ['gfoNorth5fKojitusanso', 'gfoNorth5fShimamura'],
    ['gfoNorthWestLiftB1', 'gfoNorth5fHdc'],
    ['gfoNorthLift5', 'gfoNorthB1Concourse'],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    const path = guide(b)(a)
    assertPublicPath(path, `${fromId} -> ${toId}`)
  }

  // Detour worst-case A* maxNodes < 45,000 including Phase 3 destinations
  await init()
  const { navMesh } = importNavMesh(await read('public.nav'))
  try {
    for (const [aId, bId] of [
      ['skyBuilding', 'nomoka'],
      ['nomoka', 'gfoNorth5fHdc'],
      ['gfoNorthB1EventLab', 'nomoka'],
      ['gfoSouthB1Rikuro', 'gfoNorthB1EventLab'],
      ['gfoSouth9fTerrace', 'gfoNorth4fTheater'],
    ]) {
      const a = pin(aId),
        b = pin(bId)
      const q = new NavMeshQuery(navMesh, { maxNodes: 45000 })
      q.defaultFilter.includeFlags = navZoneMask(w.navZones, a) | navZoneMask(w.navZones, b)
      q.defaultFilter.setAreaCost(1, 50)
      q.defaultFilter.setAreaCost(2, 2.36)
      q.defaultFilter.setAreaCost(3, 1.79)
      q.defaultFilter.setAreaCost(4, 10.5)
      const res = q.computePath(a, b, {
        halfExtents: { x: 2, y: 0.82, z: 2 },
        maxPathPolys: 4096,
        maxStraightPathPoints: 2048,
      })
      q.destroy()
      const end = res.path?.at(-1)
      assert.ok(
        res.success && end && Math.hypot(end.x - b.x, end.y - b.y, end.z - b.z) <= 1,
        `public.nav ${aId} -> ${bId} exceeded 45,000 Detour A* nodes`,
      )
    }
  } finally {
    navMesh.destroy()
  }
})
