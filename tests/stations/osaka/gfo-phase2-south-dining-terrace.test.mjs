import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { init, importNavMesh, NavMeshQuery } from 'recast-navigation'
import * as T from 'three'
import { cameraClip } from '../../../src/core/cameraClip.ts'
import { controller } from '../../../src/core/controller.ts'
import { liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { beltCenter, navZoneMask, rampPoint } from '../../../src/core/world.ts'
import { GFO_SOUTH_WISHBONE_CENTER } from '../../../src/stations/osaka/districts/umekita/gfoSouthMidLayout.ts'
import {
  GFO_SOUTH_7F_Y,
  GFO_SOUTH_8F_Y,
  GFO_SOUTH_9F_Y,
  gfoSouth6fEscalatorRamps,
  gfoSouth7fEscalatorRamps,
  gfoSouth8fEscalatorRamps,
  gfoSouth9fTowerACollarMinY,
  gfoSouthTopMeetingPoints,
  gfoSouthTopPlan,
  gfoSouthTopStaff,
  gfoSouthTopSurveySpots,
  southToWorld,
} from '../../../src/stations/osaka/districts/umekita/gfoSouthTopLayout.ts'
import { southEdge } from '../../../src/stations/osaka/districts/umekita/grandLayout.ts'
import { surveySpots } from '../../../src/stations/osaka/surveySpots.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { createClearance } from '../../../tools/clearance.mjs'

const read = async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f))
const pin = (id) => {
  const p = w.places.find((q) => q.id === id)
  assert.ok(p, `missing place ${id}`)
  return p
}
const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/
const phase2LiftSpots = ['gfo-south-lift-9f', 'gfo-south-east-lift-9f']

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

test('Phase 2 escalators: stacked paired 6F -> 7F -> 8F -> 9F flights have open aprons and walkable treads', () => {
  const flights = [...gfoSouth6fEscalatorRamps, ...gfoSouth7fEscalatorRamps, ...gfoSouth8fEscalatorRamps]
  assert.deepEqual(
    flights.map((r) => [r.from.y, r.to.y]),
    [
      [22, 26],
      [26, 29.5],
      [29.5, 33],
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

test('Phase 2 South 7F-9F: navZones 0x4001 isolated, 7F caps Wishbone, 9F Terrace Garden outdoor vs Sky Lobby indoor', () => {
  for (const y of [GFO_SOUTH_7F_Y, GFO_SOUTH_8F_Y, GFO_SOUTH_9F_Y]) {
    for (const [u, v] of southEdge) {
      const [x, z] = southToWorld(u + (-8 - u) * 0.05, v + (-52 - v) * 0.05)
      const mask = navZoneMask(w.navZones, { x, y, z })
      assert.equal(mask, 0x4001, `South ${y} vertex [${u},${v}] mask 0x${mask.toString(16)}`)
    }
  }
  for (const p of [...gfoSouthTopPlan.pins, ...gfoSouthTopMeetingPoints]) {
    const mask = navZoneMask(w.navZones, p)
    assert.equal(mask, 0x4001, `South top point (${p.x.toFixed(1)}, ${p.y}, ${p.z.toFixed(1)}) mask`)
    assert.equal(mask & (0x0040 | 0x0080 | 0x8000), 0)
  }

  // 7F & 8F cleanly cap the top of the Wishbone Atrium (walkable over the former 4F-6F void!)
  const { u: cu } = GFO_SOUTH_WISHBONE_CENTER
  for (const [u, v] of [
    [cu, -33.5],
    [cu, -42.5],
  ]) {
    const [x, z] = southToWorld(u, v)
    assert.equal(w.walkY(x, GFO_SOUTH_7F_Y, z, 0.35), GFO_SOUTH_7F_Y, `7F caps Wishbone (${u}, ${v})`)
    assert.equal(w.walkY(x, GFO_SOUTH_8F_Y, z, 0.35), GFO_SOUTH_8F_Y, `8F solid over Wishbone (${u}, ${v})`)
  }

  // 9F Terrace Garden outdoor ambiance (indoor === false, wood/stone floor) vs Sky Lobby & Cosmopolitan indoor === true
  for (const [label, u, v] of [
    ['south pavilion walk', -3.5, -11.0],
    ['south outer rim', 8.0, 4.2],
    ['west deck overlook', -48.2, -77.5],
    ['north terrace outside Cosmopolitan', -10.0, -42.4],
  ]) {
    const [x, z] = southToWorld(u, v)
    assert.equal(w.walkY(x, GFO_SOUTH_9F_Y, z, 0.35), GFO_SOUTH_9F_Y, `9F Terrace walkable at ${label}`)
    const amb = w.ambience({ x, y: GFO_SOUTH_9F_Y, z }, 0)
    assert.equal(amb.indoor, false, `9F Terrace ${label} must be outdoor (indoor === false)`)
    assert.ok(amb.floor === 'wood' || amb.floor === 'stone', `9F Terrace ${label} floor=${amb.floor}`)
    assert.equal(w.zone({ x, y: GFO_SOUTH_9F_Y, z }).id, 'gfoSouth9fTerrace', `9F Terrace ${label} HUD zone`)
  }
  // Specifically check South & West survey vantage coordinates resolve to gfoSouth9fTerrace in HUD #place
  for (const [label, u, v] of [
    ['south terrace spot', -3.5, -34.5],
    ['west terrace spot', -48.2, -74.0],
  ]) {
    const [x, z] = southToWorld(u, v)
    assert.equal(w.zone({ x, y: GFO_SOUTH_9F_Y, z }).id, 'gfoSouth9fTerrace', `HUD #place on ${label}`)
  }

  const skyLobbyAmb = w.ambience(pin('gfoSouth9fTowerA'), 0)
  assert.equal(skyLobbyAmb.indoor, true, '9F Tower A Sky Lobby must be indoor === true')
  const cosmoAmb = w.ambience(pin('gfoSouth9fCosmopolitan'), 0)
  assert.equal(cosmoAmb.indoor, true, '9F THE COSMOPOLITAN must be indoor === true')
  assert.ok(cosmoAmb.dining > 0.4, `9F Cosmopolitan dining murmur=${cosmoAmb.dining}`)

  // Dining murmur on 7F & 8F Umekita Dining
  for (const id of ['gfoSouth7fDining', 'gfoSouth7fRubin', 'gfoSouth7fLaBodega', 'gfoSouth8fDining', 'gfoSouth8fGimpei']) {
    const amb = w.ambience(pin(id), 0)
    assert.equal(amb.indoor, true, `${id} indoor`)
    assert.ok(amb.dining > 0.35, `${id} dining murmur=${amb.dining}`)
  }
})

test('Phase 2 9F Terrace Garden 3D sky audit: zero overhead slab hits up to twilight sky and clear Tower A terrace doors', async () => {
  const prevDoc = globalThis.document
  const stub = new Proxy({}, { get: () => () => stub })
  globalThis.document = { createElement: () => ({ getContext: () => stub }) }
  try {
    const { grandFront } = await import('../../../src/stations/osaka/districts/umekita/grandFront.ts')
    const { gfoSouthMidArt } = await import('../../../src/stations/osaka/districts/umekita/gfoSouthMidArt.ts')
    const { gfoSouthTopArt } = await import('../../../src/stations/osaka/districts/umekita/gfoSouthTopArt.ts')
    const scene = new T.Scene()
    const tickGrand = grandFront(scene)
    const tickMid = gfoSouthMidArt(scene)
    const tickTop = gfoSouthTopArt(scene)
    const [cx, cz] = southToWorld(-3.5, -11.0)
    const player = { x: cx, y: GFO_SOUTH_9F_Y, z: cz }
    tickGrand(player, 0)
    tickMid(player)
    tickTop(player)
    scene.updateMatrixWorld(true)

    // 1. Open twilight sky raycasts (upward from 9F Terrace Garden -> ZERO hits up to 200 m!)
    for (const [label, u, v] of [
      ['south terrace plaza', -3.5, -11.0],
      ['south outer overlook', 12.0, 4.0],
      ['southwest walk', -24.0, -34.0],
      ['west deck north', -48.5, -88.0],
      ['west deck south', -48.2, -70.0],
      ['outside Cosmopolitan', 1.5, -40.5],
    ]) {
      const [x, z] = southToWorld(u, v)
      const hits = new T.Raycaster(
        new T.Vector3(x, GFO_SOUTH_9F_Y + 1.7, z),
        new T.Vector3(0, 1, 0),
        0.1,
        200,
      ).intersectObject(scene, true)
      assert.equal(hits.length, 0, `9F Terrace Garden ${label} hit overhead mesh at y=${hits[0]?.point.y.toFixed(2)}`)
    }

    // 2. Tower A collar opaque shell stays strictly >= gfoSouth9fTowerACollarMinY (37.85),
    // leaving 9F terrace portals clear at eye height (y = 34.7)!
    assert.ok(gfoSouth9fTowerACollarMinY >= 37.8)
    for (const [label, u0, v0, u1, v1] of [
      ['southFoyerTerrace portal', -26.0, -49.0, -26.0, -41.5],
      ['cosmopolitanTerrace portal', 1.5, -48.5, 1.5, -41.0],
      ['westSkyLobbyTerrace portal', -37.5, -68.0, -45.0, -68.0],
    ]) {
      const [x0, z0] = southToWorld(u0, v0)
      const [x1, z1] = southToWorld(u1, v1)
      const dir = new T.Vector3(x1 - x0, 0, z1 - z0)
      const len = dir.length()
      const hits = new T.Raycaster(new T.Vector3(x0, GFO_SOUTH_9F_Y + 1.6, z0), dir.normalize(), 0.1, len)
        .intersectObject(scene, true)
        .filter((h) => !h.object.material.transparent)
      assert.equal(hits.length, 0, `9F doorway ${label} blocked by opaque mesh at d=${hits[0]?.distance.toFixed(2)}`)
    }
  } finally {
    globalThis.document = prevDoc
  }
})

test('Phase 2 pins, staff, meeting points & routes: unique, trilingual (0 CJK in en), reachable via escalators & lifts', async (t) => {
  assert.equal(new Set(w.places.map((p) => p.id)).size, w.places.length, 'duplicate place IDs')
  assert.equal(gfoSouthTopPlan.pins.length, 8)
  const expectedFloor = new Map([
    [GFO_SOUTH_7F_Y, '7F'],
    [GFO_SOUTH_8F_Y, '8F'],
    [GFO_SOUTH_9F_Y, '9F'],
  ])
  for (const p of gfoSouthTopPlan.pins) {
    assert.ok(w.places.includes(p), `${p.id} registered in places`)
    assert.equal(w.paid(p), false, `${p.id} public`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.35), p.y, `${p.id} walkable`)
    assert.equal(w.floorLabel(p), expectedFloor.get(p.y), `${p.id} floor label`)
    assert.ok(p.name['zh-CN']?.trim() && p.name.en?.trim() && p.jp?.trim(), `${p.id} names`)
    assert.ok(p.info?.['zh-CN']?.trim() && p.info?.en?.trim(), `${p.id} info`)
    assert.equal(cjk.test(p.name.en + ' ' + p.info.en), false, `CJK in en for ${p.id}`)
  }
  for (const st of gfoSouthTopStaff) {
    assert.ok(w.staff.includes(st), 'staff registered')
    assert.equal(w.walkY(st.x, st.y, st.z, 0.2), undefined, `staff behind counter: ${JSON.stringify(st)}`)
  }
  for (const mp of gfoSouthTopMeetingPoints) {
    assert.ok(w.meetingPoints.includes(mp), 'meeting point registered')
    assert.equal(w.walkY(mp.x, mp.y, mp.z, 0.35), mp.y, `meeting point blocked: ${JSON.stringify(mp)}`)
    assert.equal(w.paid(mp), false)
  }

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  const start = { x: w.start.x, y: w.start.y, z: w.start.z }
  for (const p of gfoSouthTopPlan.pins) {
    const path = guide(p)(start)
    assertPublicPath(path, `start -> ${p.id}`)
    const end = path.at(-1)
    assert.ok(Math.hypot(end.x - p.x, end.z - p.z) < 1.5 && end.y === p.y, `start -> ${p.id} arrives`)
  }
  // Inter-floor dining & terrace routes across 6F -> 7F -> 8F -> 9F
  for (const [fromId, toId] of [
    ['gfoSouth6fKinokuniya', 'gfoSouth7fDining'],
    ['gfoSouth7fLaBodega', 'gfoSouth8fGimpei'],
    ['gfoSouth8fDining', 'gfoSouth9fTerrace'],
    ['gfoSouth9fTowerA', 'gfoSouth9fTerrace'],
    ['gfoSouth9fCosmopolitan', 'gfoSouth9fTerrace'],
    ['gfoSouthLift9', 'gfoSouth9fTerrace'],
    ['gfoSouthEastLift9', 'gfoSouth9fCosmopolitan'],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    const path = guide(b)(a)
    assertPublicPath(path, `${fromId} -> ${toId}`)
    const end = path.at(-1)
    assert.ok(Math.hypot(end.x - b.x, end.z - b.z) < 1.5 && end.y === b.y, `${fromId} -> ${toId} arrives`)
  }
})

test('Phase 2 Detour guardrail: worst-case public A* to South 7F-9F stays under 45,000 nodes', async () => {
  await init()
  const { navMesh } = importNavMesh(gunzipSync(readFileSync('public/stations/osaka/public.nav')))
  try {
    for (const [aId, bId] of [
      ['skyBuilding', 'gfoSouth9fTerrace'],
      ['gfoSouth9fTerrace', 'hankyuUmedaSouq'],
      ['nomoka', 'gfoSouth7fLaBodega'],
      ['gfoSouthB1Rikuro', 'gfoSouth9fCosmopolitan'],
      ['atriumPlaza', 'gfoSouth9fTerrace'],
      ['granviaSkyLobby19f', 'gfoSouth8fGimpei'],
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

test('Phase 2 4K survey spots: registered, walkable (walkY === y) and clear shoulder-camera sightlines', async (t) => {
  assert.equal(gfoSouthTopSurveySpots.length, 10)
  const spots = [
    ...gfoSouthTopSurveySpots.map((e) => {
      const s = surveySpots.find((q) => q[0] === e[0])
      assert.ok(s, `missing survey spot ${e[0]}`)
      assert.deepEqual(s, e)
      return s
    }),
    ...phase2LiftSpots.map((name) => {
      const s = surveySpots.find((q) => q[0] === name)
      assert.ok(s, `missing survey spot ${name}`)
      return s
    }),
  ]
  assert.equal(new Set(surveySpots.map((s) => s[0])).size, surveySpots.length, 'duplicate survey spot names')
  for (const [name, x, y, z] of spots) assert.equal(w.walkY(x, y, z, 0.25), y, `survey spot ${name} not walkable`)

  let prepare
  const audit = await createClearance({
    station: 'osaka',
    sight: true,
    prepareScene(scene, display) {
      const clip = cameraClip(scene)
      prepare = (c) => {
        display(c.p)
        c.constrainCamera(clip)
      }
    },
  })
  const camera = new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350)
  const root = new T.Group()
  const c = await controller({ root, animate() {} }, camera, w)
  t.after(() => c.dispose())
  const blocked = []
  let prevDist = 4.85
  for (const [name, x, y, z, tx, tz, pitch = 0.02, d = 4.85] of spots) {
    c.warp(x, y, z, Math.atan2(tx - x, z - tz))
    c.turn(0, (pitch - c.pitch) / 0.0025)
    c.zoom((d - prevDist) / 0.005)
    prevDist = d
    for (let i = 1; i <= 30; i++) c.frame(1 / 30, i / 30)
    prepare(c)
    const hits = audit.sight(c.p, camera, root)
    if (hits.length) blocked.push({ name, hits })
  }
  assert.deepEqual(blocked, [], `Phase 2 survey spot obstructions: ${JSON.stringify(blocked)}`)
})
