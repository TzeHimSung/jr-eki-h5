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
import { atriumEdge, northEdge } from '../../../src/stations/osaka/districts/umekita/gfoCoreLayout.ts'
import {
  GFO_NORTH_6F_Y,
  GFO_NORTH_9F_Y,
  gfoNorth5fEscalatorRamps,
  gfoNorth9fTowerBCollarMinY,
  gfoNorthTopMeetingPoints,
  gfoNorthTopPlan,
  gfoNorthTopStaff,
  gfoNorthTopSurveySpots,
  northToWorld,
} from '../../../src/stations/osaka/districts/umekita/gfoNorthTopLayout.ts'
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
const phase4LiftSpots = ['gfo-north-lift-9f', 'gfo-north-west-lift-6f']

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

test('Phase 4 escalator: paired 5F -> 6F flight has open aprons and walkable treads', () => {
  assert.equal(gfoNorth5fEscalatorRamps.length, 1)
  const [esc] = gfoNorth5fEscalatorRamps
  assert.deepEqual([esc.from.y, esc.to.y], [18, 22])
  assert.equal(w.ramps.includes(esc), true, '5F->6F flight registered')
  for (const lane of [-1, 1]) {
    const off = beltCenter(esc, lane)
    const bot = rampPoint(esc, -1.2, off)
    const top = rampPoint(esc, esc.length + 1.2, off)
    assert.equal(w.walkY(bot.x, esc.from.y, bot.z, 0.35), esc.from.y, '5F lower apron open')
    assert.equal(w.walkY(top.x, esc.to.y, top.z, 0.35), esc.to.y, '6F upper apron open')
    for (let i = 1; i < 10; i++) {
      const mid = rampPoint(esc, (esc.length * i) / 10, off)
      const wy = w.walkY(mid.x, mid.y, mid.z, 0.25)
      assert.ok(wy !== undefined && Math.abs(wy - mid.y) < 0.08, `5F->6F tread i=${i}`)
    }
  }
})

test('Phase 4 North 6F & 9F: navZones 0x8001 isolated, atriumEdge unwalkable, 9F Terrace outdoor & HUD zone, 6F evening dining', () => {
  for (const y of [GFO_NORTH_6F_Y, GFO_NORTH_9F_Y]) {
    for (const [u, v] of northEdge) {
      const [x, z] = northToWorld(u + (-10 - u) * 0.05, v + (-95 - v) * 0.05)
      const mask = navZoneMask(w.navZones, { x, y, z })
      assert.equal(mask, 0x8001, `North ${y} vertex [${u},${v}] mask 0x${mask.toString(16)}`)
    }
  }
  for (const p of [...gfoNorthTopPlan.pins, ...gfoNorthTopMeetingPoints]) {
    const mask = navZoneMask(w.navZones, p)
    assert.equal(mask, 0x8001, `North top point (${p.x.toFixed(1)}, ${p.y}, ${p.z.toFixed(1)}) mask`)
    assert.equal(mask & (0x0040 | 0x0080 | 0x4000), 0)
  }

  // Knowledge Plaza atriumEdge remains strictly unwalkable on 6F (open void) AND 9F (skylight dome)!
  assert.ok(atriumEdge.length >= 4)
  for (const [u, v] of [
    [-8, -95],
    [-15, -95],
    [0, -95],
    [-8, -86],
    [-8, -104],
  ]) {
    const [x, z] = northToWorld(u, v)
    assert.equal(w.walkY(x, GFO_NORTH_6F_Y, z, 0.2), undefined, `6F atriumEdge (${u},${v}) must be unwalkable`)
    assert.equal(w.walkY(x, GFO_NORTH_9F_Y, z, 0.2), undefined, `9F skylight dome (${u},${v}) must be unwalkable`)
  }

  // Non-public 7F (26) & 8F (29.5) have ZERO walkable surfaces in North Building
  for (const [u, v] of [
    [-10, -50],
    [-38, -40],
    [12, -92],
  ]) {
    const [x, z] = northToWorld(u, v)
    assert.equal(w.walkY(x, 26, z, 0.2), undefined, `North 7F (${u},${v}) must stay non-public`)
    assert.equal(w.walkY(x, 29.5, z, 0.2), undefined, `North 8F (${u},${v}) must stay non-public`)
  }

  // 9F Open-Sky Terrace Garden outdoor ambiance (indoor === false) & HUD zone === gfoNorth9fTerrace
  for (const [label, u, v] of [
    ['south skylight courtyard', -11.0, -70.5],
    ['south-west terrace survey spot', -26.8, -70.5],
    ['west skyline promenade north', -36.0, -108.0],
    ['west terrace survey spot', -35.8, -94.0],
    ['north skylight court', -8.0, -117.5],
  ]) {
    const [x, z] = northToWorld(u, v)
    assert.equal(w.walkY(x, GFO_NORTH_9F_Y, z, 0.35), GFO_NORTH_9F_Y, `9F Terrace walkable at ${label}`)
    const amb = w.ambience({ x, y: GFO_NORTH_9F_Y, z }, 0)
    assert.equal(amb.indoor, false, `9F Terrace ${label} must be outdoor (indoor === false)`)
    assert.equal(w.zone({ x, y: GFO_NORTH_9F_Y, z }).id, 'gfoNorth9fTerrace', `HUD zone on ${label}`)
  }
  assert.equal(w.zone(pin('gfoNorth9fTerraceWest')).id, 'gfoNorth9fTerraceWest', 'gfoNorth9fTerraceWest pin self-consistent')
  assert.equal(w.ambience(pin('gfoNorth9fTerraceWest'), 0).indoor, false, 'gfoNorth9fTerraceWest outdoor')

  // 9F Tower B Sky Lobby & 9F East Glass Penthouse Vestibule are indoor === true
  const towerBAmb = w.ambience(pin('gfoNorth9fTowerB'), 0)
  assert.equal(towerBAmb.indoor, true, '9F Tower B Sky Lobby must be indoor === true')
  const [vx, vz] = northToWorld(9.5, -86.5)
  assert.equal(w.ambience({ x: vx, y: GFO_NORTH_9F_Y, z: vz }, 0).indoor, true, '9F Lift Vestibule indoor === true')

  // 6F UMEKITA FLOOR evening dining murmur
  for (const id of [
    'gfoNorth6fUmekitaFloor',
    'gfoNorth6fKindai',
    'gfoNorth6fRojiura',
    'gfoNorth6fSeijuro',
    'gfoNorth6fWindowLounge',
  ]) {
    const amb = w.ambience(pin(id), 0)
    assert.equal(amb.indoor, true, `${id} indoor`)
    assert.ok(amb.dining > 0.35, `${id} dining murmur=${amb.dining}`)
  }
})

test('Phase 4 9F Terrace Garden 3D sky audit: zero overhead slab hits, clear Tower B portals & clear 6F West Window vista', async () => {
  const prevDoc = globalThis.document
  const stub = new Proxy({}, { get: () => () => stub })
  globalThis.document = { createElement: () => ({ getContext: () => stub }) }
  try {
    const { grandFront } = await import('../../../src/stations/osaka/districts/umekita/grandFront.ts')
    const { gfoNorthMidArt } = await import('../../../src/stations/osaka/districts/umekita/gfoNorthMidArt.ts')
    const { gfoNorthTopArt } = await import('../../../src/stations/osaka/districts/umekita/gfoNorthTopArt.ts')
    const scene = new T.Scene()
    const tickGrand = grandFront(scene)
    const tickMid = gfoNorthMidArt(scene)
    const tickTop = gfoNorthTopArt(scene)
    const [cx, cz] = northToWorld(-20.0, -70.5)
    const player9 = { x: cx, y: GFO_NORTH_9F_Y, z: cz }
    tickGrand(player9, 0)
    tickMid(player9)
    tickTop(player9)
    scene.updateMatrixWorld(true)

    // 1. Open twilight sky raycasts (upward from 9F Terrace Garden -> ZERO hits up to 200 m!)
    for (const [label, u, v] of [
      ['south skylight court', -11.0, -70.5],
      ['south-west court', -26.8, -70.5],
      ['west promenade south', -36.5, -40.0],
      ['west promenade skylight', -36.0, -96.0],
      ['west promenade north', -36.5, -145.0],
      ['north skylight court', -8.0, -117.5],
    ]) {
      const [x, z] = northToWorld(u, v)
      const hits = new T.Raycaster(
        new T.Vector3(x, GFO_NORTH_9F_Y + 1.7, z),
        new T.Vector3(0, 1, 0),
        0.1,
        200,
      ).intersectObject(scene, true)
      assert.equal(hits.length, 0, `9F Terrace Garden ${label} hit overhead mesh at y=${hits[0]?.point.y.toFixed(2)}`)
    }

    // 2. Tower B collar opaque shell stays strictly >= gfoNorth9fTowerBCollarMinY (37.85),
    // leaving 9F terrace portals & vestibule doors 100% clear of opaque meshes at eye height (y = 34.6)!
    assert.ok(gfoNorth9fTowerBCollarMinY >= 37.8)
    for (const [label, u0, v0, u1, v1] of [
      ['towerBNorthEastPortal', 12.0, -59.5, 12.0, -68.0],
      ['towerBNorthWestPortal', -16.0, -59.5, -16.0, -68.0],
      ['towerBWestPortal', -27.5, -34.0, -36.5, -34.0],
      ['vestibuleSouthPortal', 12.5, -82.0, 12.5, -74.5],
      ['vestibuleNorthPortal', 12.5, -96.0, 12.5, -103.5],
    ]) {
      const [x0, z0] = northToWorld(u0, v0)
      const [x1, z1] = northToWorld(u1, v1)
      const dir = new T.Vector3(x1 - x0, 0, z1 - z0)
      const len = dir.length()
      const hits = new T.Raycaster(new T.Vector3(x0, GFO_NORTH_9F_Y + 1.6, z0), dir.normalize(), 0.1, len)
        .intersectObject(scene, true)
        .filter((h) => !h.object.material.transparent)
      assert.equal(hits.length, 0, `9F doorway ${label} blocked by opaque mesh at d=${hits[0]?.distance.toFixed(2)}`)
    }

    // 3. North 9F West Terrace unobstructed twilight vista toward Umeda Sky Building (-u)
    //    (checked across the open lawn-gap viewpoints between evergreen tree berms!)
    for (const v of [-74.0, -114.0]) {
      const [x0, z0] = northToWorld(-36.0, v)
      const [x1, z1] = northToWorld(-56.0, v)
      const dir = new T.Vector3(x1 - x0, 0, z1 - z0)
      const hits = new T.Raycaster(new T.Vector3(x0, GFO_NORTH_9F_Y + 1.6, z0), dir.normalize(), 0.1, 20)
        .intersectObject(scene, true)
        .filter((h) => !h.object.material.transparent)
      assert.equal(hits.length, 0, `9F West Terrace vista (v=${v}) blocked by opaque mesh at d=${hits[0]?.distance.toFixed(2)}`)
    }

    // 4. North 6F UMEKITA FLOOR West Window Area omits opaque grandFront panes on y in [22, 26]
    const [wx, wz] = northToWorld(-39.2, -36.0)
    const player6 = { x: wx, y: GFO_NORTH_6F_Y, z: wz }
    tickGrand(player6, 0)
    tickMid(player6)
    tickTop(player6)
    scene.updateMatrixWorld(true)
    const [outX, outZ] = northToWorld(-56.0, -36.0)
    const dir6 = new T.Vector3(outX - wx, 0, outZ - wz).normalize()
    const hits6 = new T.Raycaster(new T.Vector3(wx, GFO_NORTH_6F_Y + 1.6, wz), dir6, 0.1, 16)
      .intersectObject(scene, true)
      .filter((h) => !h.object.material.transparent)
    assert.equal(hits6.length, 0, `6F West Window Area blocked by opaque pane at d=${hits6[0]?.distance.toFixed(2)}`)
  } finally {
    globalThis.document = prevDoc
  }
})

test('Phase 4 pins, staff, meeting points & routes: unique, trilingual (0 CJK in en), reachable via 5F->6F escalator & North skip-stop lift', async (t) => {
  assert.equal(new Set(w.places.map((p) => p.id)).size, w.places.length, 'duplicate place IDs')
  assert.equal(gfoNorthTopPlan.pins.length, 8)
  const expectedFloor = new Map([
    [GFO_NORTH_6F_Y, '6F'],
    [GFO_NORTH_9F_Y, '9F'],
  ])
  for (const p of gfoNorthTopPlan.pins) {
    assert.ok(w.places.includes(p), `${p.id} registered in places`)
    assert.equal(w.paid(p), false, `${p.id} public`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.35), p.y, `${p.id} walkable`)
    assert.equal(w.floorLabel(p), expectedFloor.get(p.y), `${p.id} floor label`)
    assert.ok(p.name['zh-CN']?.trim() && p.name.en?.trim() && p.jp?.trim(), `${p.id} names`)
    assert.ok(p.info?.['zh-CN']?.trim() && p.info?.en?.trim(), `${p.id} info`)
    assert.equal(cjk.test(p.name.en + ' ' + p.info.en), false, `CJK in en for ${p.id}`)
  }
  for (const st of gfoNorthTopStaff) {
    assert.ok(w.staff.includes(st), 'staff registered')
    assert.equal(w.walkY(st.x, st.y, st.z, 0.2), undefined, `staff behind counter: ${JSON.stringify(st)}`)
  }
  for (const mp of gfoNorthTopMeetingPoints) {
    assert.ok(w.meetingPoints.includes(mp), 'meeting point registered')
    assert.equal(w.walkY(mp.x, mp.y, mp.z, 0.35), mp.y, `meeting point blocked: ${JSON.stringify(mp)}`)
    assert.equal(w.paid(mp), false)
  }

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  const start = { x: w.start.x, y: w.start.y, z: w.start.z }
  for (const p of gfoNorthTopPlan.pins) {
    const path = guide(p)(start)
    assertPublicPath(path, `start -> ${p.id}`)
    const end = path.at(-1)
    assert.ok(Math.hypot(end.x - p.x, end.z - p.z) < 1.5 && end.y === p.y, `start -> ${p.id} arrives`)
  }
  for (const [fromId, toId] of [
    ['gfoNorth5fHdc', 'gfoNorth6fUmekitaFloor'],
    ['gfoNorth6fKindai', 'gfoNorth6fSeijuro'],
    ['gfoNorth6fWindowLounge', 'gfoNorth9fTerrace'],
    ['gfoNorth9fTowerB', 'gfoNorth9fTerraceWest'],
    ['gfoNorthLift9', 'gfoNorth9fTerrace'],
    ['gfoNorthLift9', 'gfoNorth9fTowerB'],
    ['gfoNorthWestLift6', 'gfoNorth6fWindowLounge'],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    const path = guide(b)(a)
    assertPublicPath(path, `${fromId} -> ${toId}`)
    const end = path.at(-1)
    assert.ok(Math.hypot(end.x - b.x, end.z - b.z) < 1.5 && end.y === b.y, `${fromId} -> ${toId} arrives`)
  }
})

test('Phase 4 Detour guardrail: worst-case public A* to North 6F & 9F stays under 45,000 nodes', async () => {
  await init()
  const { navMesh } = importNavMesh(gunzipSync(readFileSync('public/stations/osaka/public.nav')))
  try {
    for (const [aId, bId] of [
      ['skyBuilding', 'gfoNorth9fTerrace'],
      ['gfoNorth9fTerraceWest', 'hankyuUmedaSouq'],
      ['nomoka', 'gfoNorth6fUmekitaFloor'],
      ['gfoNorthB1EventLab', 'gfoNorth9fTowerB'],
      ['gfoSouth9fTerrace', 'gfoNorth9fTerrace'],
      ['granviaSkyLobby19f', 'gfoNorth6fKindai'],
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

test('Phase 4 4K survey spots: registered, walkable (walkY === y) and clear shoulder-camera sightlines', async (t) => {
  assert.equal(gfoNorthTopSurveySpots.length, 10)
  const spots = [
    ...gfoNorthTopSurveySpots.map((e) => {
      const s = surveySpots.find((q) => q[0] === e[0])
      assert.ok(s, `missing survey spot ${e[0]}`)
      assert.deepEqual(s, e)
      return s
    }),
    ...phase4LiftSpots.map((name) => {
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
  assert.deepEqual(blocked, [], `Phase 4 survey spot obstructions: ${JSON.stringify(blocked)}`)
})
