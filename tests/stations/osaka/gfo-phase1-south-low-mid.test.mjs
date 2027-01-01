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
import { localPoint, navZoneMask, beltCenter, rampPoint } from '../../../src/core/world.ts'
import {
  NORTH_B1_RING,
  SOUTH_B1_RING,
  gfoWingToWorld,
} from '../../../src/stations/osaka/districts/umekita/gfoCoreLayout.ts'
import {
  GFO_SOUTH_B1_Y,
  gfoSouthB1EscalatorRamps,
  gfoSouthB1MeetingPoints,
  gfoSouthB1Plan,
  gfoSouthB1Staff,
  gfoSouthB1SurveySpots,
} from '../../../src/stations/osaka/districts/umekita/gfoSouthB1Layout.ts'
import {
  GFO_SOUTH_5F_BRIDGE_UV,
  GFO_SOUTH_WISHBONE_CENTER,
  gfoSouthMidMeetingPoints,
  gfoSouthMidPlan,
  gfoSouthMidStaff,
  gfoSouthMidSurveySpots,
  southToWorld,
} from '../../../src/stations/osaka/districts/umekita/gfoSouthMidLayout.ts'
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
const newPins = [...gfoSouthB1Plan.pins, ...gfoSouthMidPlan.pins]
const phase1LiftSpots = ['umekita-cellar-lift-1f', 'umekita-cellar-lift-b1', 'gfo-south-east-lift-2f', 'gfo-south-lift-6f']

function segDist(px, pz, [ax, az], [bx, bz]) {
  const dx = bx - ax,
    dz = bz - az
  const len2 = dx * dx + dz * dz
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2)) : 0
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t))
}
function ringGap(a, b) {
  let best = Infinity
  for (const [ring, other] of [
    [a, b],
    [b, a],
  ])
    for (const [px, pz] of ring)
      for (let i = 0; i < other.length; i++)
        best = Math.min(best, segDist(px, pz, other[i], other[(i + 1) % other.length]))
  return best
}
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

test('Phase 1 South B1: Umekita Cellar <-> South B1 stays underground (y = -6, 0 JR paid) and SOUTH_B1_RING keeps >= 10 m from North B1', async (t) => {
  const south = SOUTH_B1_RING.map(([u, v]) => gfoWingToWorld('south', u, v))
  const north = NORTH_B1_RING.map(([u, v]) => gfoWingToWorld('north', u, v))
  assert.ok(ringGap(south, north) >= 10, `SOUTH_B1_RING only ${ringGap(south, north).toFixed(2)} m from NORTH_B1_RING`)

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['umekitaCellarLiftB1', 'gfoSouthB1Rikuro'],
    ['gfoSouthB1Keyuca', 'umekitaCellarLiftB1'],
    ['umekitaCellarLiftB1', 'gfoSouthB1PostOffice'],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    const path = guide(b)(a)
    assertPublicPath(path, `${fromId} -> ${toId}`)
    for (const pt of path)
      assert.ok(Math.abs(pt.y - GFO_SOUTH_B1_Y) < 0.3, `${fromId} -> ${toId} left B1 at y=${pt.y.toFixed(2)}`)
  }
})

test('Phase 1 escalators: B1 -> 1F and stacked 2F -> 6F flights have open aprons and walkable treads', () => {
  const flights = [...gfoSouthB1EscalatorRamps, ...gfoSouthMidPlan.ramps]
  assert.deepEqual(
    flights.map((r) => [r.from.y, r.to.y]),
    [
      [-6, 0],
      [6, 12],
      [12, 15],
      [15, 18],
      [18, 22],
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

test('Phase 1 South 3F-6F: navZones 0x4001 isolated from 0x0040 / 0x0080 / 0x8000, 5F Wishbone bridge walkable, void open on 4F-6F', () => {
  for (const y of [12, 15, 18, 22]) {
    for (const [u, v] of southEdge) {
      // Sample slightly inside each facade vertex toward the wing centre.
      const [x, z] = southToWorld(u + (-8 - u) * 0.05, v + (-52 - v) * 0.05)
      const mask = navZoneMask(w.navZones, { x, y, z })
      assert.equal(mask, 0x4001, `South ${y} vertex [${u},${v}] mask 0x${mask.toString(16)}`)
    }
  }
  for (const p of [...gfoSouthMidPlan.pins, ...gfoSouthMidMeetingPoints]) {
    const mask = navZoneMask(w.navZones, p)
    assert.equal(mask, 0x4001, `South upper point (${p.x.toFixed(1)}, ${p.y}, ${p.z.toFixed(1)}) mask`)
    assert.equal(mask & (0x0040 | 0x0080 | 0x8000), 0)
  }
  for (const p of gfoSouthB1Plan.pins) assert.equal(navZoneMask(w.navZones, p), 0x4001, `B1 ${p.id} isolated with South stack`)

  const { u0, u1, v0, v1 } = GFO_SOUTH_5F_BRIDGE_UV
  for (const u of [u0 + 0.8, (u0 + u1) / 2, u1 - 0.8]) {
    const [x, z] = southToWorld(u, (v0 + v1) / 2)
    assert.equal(w.walkY(x, 18, z, 0.35), 18, `5F Wishbone bridge walkable at u=${u}`)
  }
  const { u: cu } = GFO_SOUTH_WISHBONE_CENTER
  for (const [u, v] of [
    [cu, -44.5],
    [cu, -29.5],
    [cu - 5, -42],
    [cu + 5, -31],
  ]) {
    const [x, z] = southToWorld(u, v)
    for (const y of [15, 18, 22]) assert.equal(w.walkY(x, y, z), undefined, `Wishbone void walkable at y=${y} (${u}, ${v})`)
    // 3F is the atrium base: its full slab stays walkable beneath the void.
    assert.equal(w.walkY(x, 12, z, 0.35), 12, `3F Wishbone atrium base must stay walkable (${u}, ${v})`)
  }
})

test('Phase 1 pins, staff and meeting points: unique, trilingual (0 CJK in en), public, walkable and reachable from the 2F start', async (t) => {
  assert.equal(new Set(w.places.map((p) => p.id)).size, w.places.length, 'duplicate place IDs')
  assert.equal(gfoSouthB1Plan.pins.length, 5)
  assert.equal(gfoSouthMidPlan.pins.length, 8)
  const expectedFloor = new Map([
    [-6, 'B1'],
    [12, '3F'],
    [15, '4F'],
    [18, '5F'],
    [22, '6F'],
  ])
  for (const p of newPins) {
    assert.ok(w.places.includes(p), `${p.id} registered in places`)
    assert.equal(w.paid(p), false, `${p.id} public`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.35), p.y, `${p.id} walkable`)
    assert.equal(w.floorLabel(p), expectedFloor.get(p.y), `${p.id} floor label`)
    assert.ok(p.name['zh-CN']?.trim() && p.name.en?.trim() && p.jp?.trim(), `${p.id} names`)
    assert.ok(p.info?.['zh-CN']?.trim() && p.info?.en?.trim(), `${p.id} info`)
    assert.equal(cjk.test(p.name.en + ' ' + p.info.en), false, `CJK in en for ${p.id}`)
  }
  for (const st of [...gfoSouthB1Staff, ...gfoSouthMidStaff]) {
    assert.ok(w.staff.includes(st), 'staff registered')
    assert.equal(w.walkY(st.x, st.y, st.z, 0.2), undefined, `staff stands behind counter: ${JSON.stringify(st)}`)
  }
  for (const mp of [...gfoSouthB1MeetingPoints, ...gfoSouthMidMeetingPoints]) {
    assert.ok(w.meetingPoints.includes(mp), 'meeting point registered')
    assert.equal(w.walkY(mp.x, mp.y, mp.z, 0.35), mp.y, `meeting point blocked: ${JSON.stringify(mp)}`)
    assert.equal(w.paid(mp), false)
  }

  // Warm cafes and timber floors.
  const rikuro = w.ambience(pin('gfoSouthB1Rikuro'), 0)
  assert.ok(rikuro.indoor && rikuro.floor === 'wood' && rikuro.dining > 0.4, JSON.stringify(rikuro))
  assert.equal(w.ambience(pin('gfoSouthB1Keyuca'), 0).floor, 'wood')
  assert.equal(w.ambience(pin('gfoSouth6fOverlook'), 0).floor, 'carpet')
  const [tx, tz] = southToWorld(-44.25, -81)
  assert.ok(w.ambience({ x: tx, y: 12, z: tz }, 0).dining > 0.8, 'Afternoon Tea 3F dining murmur')
  assert.equal(w.ambience({ x: tx, y: 15, z: tz }, 0).dining, 0, 'Afternoon Tea murmur stays on 3F')
  const [sx, sz] = southToWorld(21.25, -36.5)
  assert.ok(w.ambience({ x: sx, y: 22, z: sz }, 0).dining > 0.8, 'Starbucks 6F dining murmur')

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  const start = { x: w.start.x, y: w.start.y, z: w.start.z }
  assert.equal(w.floorLabel(start), '2F')
  for (const p of newPins) {
    const path = guide(p)(start)
    assertPublicPath(path, `start -> ${p.id}`)
    const end = path.at(-1)
    assert.ok(Math.hypot(end.x - p.x, end.z - p.z) < 1.5 && end.y === p.y, `start -> ${p.id} arrives`)
  }
})

test('Phase 1 Detour guardrail: worst-case public A* to South B1 / 6F stays under 45,000 nodes', async () => {
  await init()
  const { navMesh } = importNavMesh(gunzipSync(readFileSync('public/stations/osaka/public.nav')))
  try {
    for (const [aId, bId] of [
      ['skyBuilding', 'gfoSouth6fOverlook'],
      ['gfoSouth6fOverlook', 'hankyuUmedaSouq'],
      ['nomoka', 'gfoSouthB1Keyuca'],
      ['gfoSouthB1Rikuro', 'gfoSouth5fWishbone'],
      ['atriumPlaza', 'gfoSouth6fKinokuniya'],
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

test('Phase 1 4K survey spots: registered, walkable (walkY === y) and clear shoulder-camera sightlines', async (t) => {
  const expected = [...gfoSouthB1SurveySpots, ...gfoSouthMidSurveySpots]
  assert.equal(expected.length, 12)
  const spots = [
    ...expected.map((e) => {
      const s = surveySpots.find((q) => q[0] === e[0])
      assert.ok(s, `missing survey spot ${e[0]}`)
      assert.deepEqual(s, e)
      return s
    }),
    ...phase1LiftSpots.map((name) => {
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
  assert.deepEqual(blocked, [], `Phase 1 survey spot obstructions: ${JSON.stringify(blocked)}`)
})

test('Phase 1 6F overlook facade: opaque office panes leave the 22-26 m band open on southEdge 12-14 and stay on other floors', async () => {
  const { gfoSouth6fOverlookFacadeEdges } = await import(
    '../../../src/stations/osaka/districts/umekita/gfoSouthMidLayout.ts'
  )
  assert.deepEqual([...gfoSouth6fOverlookFacadeEdges.edgeIndices], [12, 13, 14])
  for (const i of gfoSouth6fOverlookFacadeEdges.edgeIndices) {
    const [u0] = southEdge[i],
      [u1] = southEdge[(i + 1) % southEdge.length]
    assert.ok(Math.max(u0, u1) <= -54, `southEdge ${i} lies on the NW elevation`)
  }
  const prevDoc = globalThis.document
  const stub = new Proxy({}, { get: () => () => stub })
  globalThis.document = { createElement: () => ({ getContext: () => stub }) }
  try {
    const { grandFront } = await import('../../../src/stations/osaka/districts/umekita/grandFront.ts')
    const { southWing } = await import('../../../src/stations/osaka/districts/umekita/grandLayout.ts')
    const scene = new T.Scene()
    grandFront(scene)
    scene.updateMatrixWorld(true)
    const [dx, dz] = localPoint(0, 0, southWing.yaw, -1, 0)
    const blockedShare = (y) => {
      let blocked = 0,
        n = 0
      for (let v = -104; v <= -76; v += 1.0) {
        const [x, z] = southToWorld(-49, v)
        const hits = new T.Raycaster(new T.Vector3(x, y, z), new T.Vector3(dx, 0, dz), 0, 12)
          .intersectObject(scene)
          .filter((h) => !h.object.material.transparent)
        n++
        if (hits.length) blocked++
      }
      return blocked / n
    }
    const view = blockedShare(24)
    const below = blockedShare(17)
    assert.ok(below > 0.9, `office panes must still close the 3F-5F band (${below.toFixed(2)})`)
    assert.ok(view < 0.5, `6F NW overlook must look out through clear glazing (${view.toFixed(2)} blocked)`)
  } finally {
    globalThis.document = prevDoc
  }
})
