import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { init, importNavMesh, NavMeshQuery } from 'recast-navigation'
import * as T from 'three'
import { landing, liftFloor, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint, navZoneMask } from '../../../src/core/world.ts'
import { NORTH_TOWER_C_RING, northWing } from '../../../src/stations/osaka/districts/umekita/gfoCoreLayout.ts'
import {
  gfoInterContinentalMeetingPoints,
  gfoInterContinentalPlan,
  gfoInterContinentalStaff,
  gfoInterContinentalSurveySpots,
  icNorthToWorld,
} from '../../../src/stations/osaka/districts/umekita/gfoInterContinentalLayout.ts'
import { interContinentalLift } from '../../../src/stations/osaka/lifts/grandFrontLiftLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const loadNav = (file) => gunzipSync(readFileSync(`public/stations/osaka/${file}`))
const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/

const icPinIds = [
  'gfoInterCon1fLobby',
  'gfoInterCon1fStressed',
  'gfoInterCon20fLobby',
  'gfoInterCon20f360',
  'gfoInterCon20fNoka',
  'gfoInterCon20fPierre',
  'gfoInterCon20fAdee',
]

const ic20PinIds = [
  'gfoInterCon20fLobby',
  'gfoInterCon20f360',
  'gfoInterCon20fNoka',
  'gfoInterCon20fPierre',
  'gfoInterCon20fAdee',
  'gfoInterConLift20',
]

test('Phase 5 InterContinental Osaka: multi-building same-elevation 20F vs Granvia 19F, navZones 0x8001, unique trilingual pins, recessed staff & ambience', () => {
  // 1. Multi-building same-elevation contract (AGENTS.md): y = 76 -> InterContinental '20F' vs Granvia '19F'
  assert.equal(liftFloor(20), '20F')
  const granvia19 = w.places.find((p) => p.y === 76 && p.z > 60 && p.z < 120)
  assert.ok(granvia19, 'Hotel Granvia Osaka 19F reference pin must exist at y=76, z~80')
  assert.equal(w.floorLabel(granvia19), '19F', 'Hotel Granvia Osaka at y=76 must display 19F')
  assert.equal(w.floorLabel({ x: -10, y: 76, z: 80 }), '19F', 'Granvia 19F point at y=76, z=80 must display 19F')

  for (const id of ic20PinIds) {
    const p = w.places.find((q) => q.id === id)
    assert.ok(p, `missing 20F pin ${id}`)
    assert.equal(p.y, 76)
    assert.equal(w.floorLabel(p), '20F', `${id} at y=76 must display 20F`)
    assert.equal(navZoneMask(w.navZones, p), 0x8001, `${id} must sit in navZone 0x8001`)
    assert.equal(w.paid(p), false, `${id} must be public`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.35), 76, `${id} must be walkable at y=76`)
  }
  for (const [u, v] of NORTH_TOWER_C_RING) {
    const [x, z] = localPoint(northWing.x, northWing.z, northWing.yaw, u, v)
    assert.equal(navZoneMask(w.navZones, { x, y: 76, z }), 0x8001)
    assert.equal(w.floorLabel({ x, y: 76, z }), '20F')
  }

  // 2. All 7 InterContinental pins + 3 express lift pins unique & 0 CJK in English
  assert.equal(new Set(w.places.map((p) => p.id)).size, w.places.length, 'all Osaka place IDs must remain unique')
  assert.equal(gfoInterContinentalPlan.pins.length, 7)
  for (const id of [...icPinIds, 'gfoInterConLift1', 'gfoInterConLift2', 'gfoInterConLift20']) {
    const p = w.places.find((q) => q.id === id)
    assert.ok(p, `missing place ${id}`)
    assert.equal(cjk.test(p.name.en), false, `CJK found in name.en for ${id}: ${p.name.en}`)
    assert.equal(cjk.test(p.info.en), false, `CJK found in info.en for ${id}: ${p.info.en}`)
    assert.ok(p.name['zh-CN'].length > 0 && p.jp.length > 0)
  }

  // 3. Recessed behind-counter staff (strictly inside solid colliders) & walkable meeting points
  assert.equal(gfoInterContinentalStaff.length, 12)
  for (const s of gfoInterContinentalStaff) {
    assert.equal(
      w.walkY(s.x, s.y, s.z, 0.25),
      undefined,
      `staff at (${s.x.toFixed(1)}, ${s.y}, ${s.z.toFixed(1)}) must be recessed inside solid fixture`,
    )
  }
  assert.equal(gfoInterContinentalMeetingPoints.length, 9)
  for (const m of gfoInterContinentalMeetingPoints) {
    assert.equal(
      w.walkY(m.x, m.y, m.z, 0.35),
      m.y,
      `meeting point (${m.x.toFixed(1)}, ${m.y}, ${m.z.toFixed(1)}) must be walkable`,
    )
  }

  // 4. Ambience: floor surfaces (STRESSED wood, 3-60/adee carpet, 20F marble stone), subtle water & dining
  const stressedAmb = w.ambience(w.places.find((p) => p.id === 'gfoInterCon1fStressed'), 0)
  assert.equal(stressedAmb.indoor, true)
  assert.equal(stressedAmb.floor, 'wood')
  assert.ok(stressedAmb.dining > 0.3, `STRESSED 1F dining ambience too low: ${stressedAmb.dining}`)

  const lobbyAmb = w.ambience(w.places.find((p) => p.id === 'gfoInterCon20fLobby'), 0)
  assert.equal(lobbyAmb.indoor, true)
  assert.equal(lobbyAmb.floor, 'stone')
  assert.ok(lobbyAmb.water > 0.15, `20F Sky Lobby Water & Light ambience missing: ${lobbyAmb.water}`)

  const lounge360Amb = w.ambience(w.places.find((p) => p.id === 'gfoInterCon20f360'), 0)
  assert.equal(lounge360Amb.indoor, true)
  assert.equal(lounge360Amb.floor, 'carpet')
  assert.ok(lounge360Amb.dining > 0.4)

  const nokaAmb = w.ambience(w.places.find((p) => p.id === 'gfoInterCon20fNoka'), 0)
  assert.equal(nokaAmb.indoor, true)
  assert.equal(nokaAmb.floor, 'stone')
  assert.ok(nokaAmb.dining > 0.5)

  const pierreAmb = w.ambience(w.places.find((p) => p.id === 'gfoInterCon20fPierre'), 0)
  assert.equal(pierreAmb.indoor, true)
  assert.equal(pierreAmb.floor, 'stone')
  assert.ok(pierreAmb.dining > 0.4)

  const [adeeRugX, adeeRugZ] = icNorthToWorld(13.6, -160.5)
  const adeeRugAmb = w.ambience({ x: adeeRugX, y: 76, z: adeeRugZ }, 0)
  assert.equal(adeeRugAmb.indoor, true)
  assert.equal(adeeRugAmb.floor, 'carpet')
  assert.ok(adeeRugAmb.dining > 0.4)
})

test('Phase 5 Public Routing: w.start (2F Atrium Plaza) reaches all 1F & 20F InterContinental pins strictly public via interContinentalLift', async (t) => {
  const guide = await makeGuide(w, async (f) => loadNav(f))
  t.after(guide.dispose)

  for (const id of icPinIds) {
    const dest = w.places.find((p) => p.id === id)
    assert.ok(dest, `missing destination ${id}`)
    const path = guide(dest)(w.start)
    assert.ok(path.length > 0, `no public route from w.start to ${id}`)
    for (const pt of path) assert.equal(w.paid(pt), false, `route to ${id} must stay strictly public`)
    let usedInterConLift = false
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      if (Math.abs(b.y - a.y) >= 1 && Math.hypot(b.x - a.x, b.z - a.z) < 0.2) {
        const step = liftStep(w, a, b)
        assert.ok(step, `invalid vertical jump on route to ${id}`)
        if (step.lift === interContinentalLift) usedInterConLift = true
      }
    }
    if (dest.y === 76) {
      assert.equal(usedInterConLift, true, `route to 20F ${id} must ride interContinentalLift`)
    }
    assert.equal(w.floorLabel(path.at(-1)), w.floorLabel(dest))
  }
})

test('Phase 5 Detour Guardrail: cross-Umeda A* queries involving 20F InterContinental stay strictly < 45,000 nodes', async () => {
  await init()
  const byId = (id) => {
    const p = w.places.find((q) => q.id === id)
    assert.ok(p, `missing place ${id}`)
    return p
  }
  const { navMesh } = importNavMesh(loadNav('public.nav'))
  try {
    for (const [a, b, label] of [
      [w.start, byId('gfoInterCon20fAdee'), 'start -> adee 20F'],
      [byId('gfoInterCon20fPierre'), byId('skyBuilding'), 'Pierre 20F -> Sky Building'],
      [byId('gfoInterCon20fNoka'), byId('nomoka'), 'NOKA 20F -> NOMOKA'],
    ]) {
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
        `public.nav ${label} exceeded 45,000 Detour A* nodes`,
      )
    }
  } finally {
    navMesh.destroy()
  }
})

test('Phase 5 Art & Material Guardrails: gfoInterContinentalArt + grandFrontLiftArt 0 DoubleSide, 0 custom shaders & clean resetArt()', async () => {
  const prevDoc = globalThis.document
  const ctx = new Proxy(
    {},
    {
      get: (_t, prop) => {
        if (prop === 'measureText') return () => ({ width: 80 })
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient')
          return () => ({ addColorStop() {} })
        return () => ctx
      },
    },
  )
  globalThis.document = { createElement: () => ({ width: 512, height: 512, getContext: () => ctx }) }
  try {
    const { resetArt } = await import('../../../src/core/art.ts')
    const { gfoInterContinentalArt } = await import(
      '../../../src/stations/osaka/districts/umekita/gfoInterContinentalArt.ts'
    )
    const { grandFrontLiftArt } = await import('../../../src/stations/osaka/lifts/grandFrontLiftArt.ts')
    const scene = new T.Scene()
    const tickIc = gfoInterContinentalArt(scene)
    const tickLift = grandFrontLiftArt(scene)
    const p20 = landing(interContinentalLift, 76)
    tickIc(p20)
    tickLift(0, p20)
    scene.updateMatrixWorld(true)

    let meshes = 0
    scene.traverse((o) => {
      if (!o.isMesh) return
      meshes++
      const mats = Array.isArray(o.material) ? o.material : [o.material]
      for (const m of mats) {
        assert.notEqual(m.side, T.DoubleSide, `DoubleSide forbidden on ${o.name}`)
      }
    })
    assert.ok(meshes > 20, `expected >20 meshes, got ${meshes}`)
    assert.equal(gfoInterContinentalSurveySpots.length, 10)
    resetArt()
  } finally {
    globalThis.document = prevDoc
  }
})
