import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { init, importNavMesh, NavMeshQuery } from 'recast-navigation'
import * as T from 'three'
import { inRing, localPoint, navZoneMask } from '../../../src/core/world.ts'
import { podiumHeight } from '../../../src/stations/osaka/city/cityProfile.ts'
import {
  GFO_ESCALATOR_WELLS,
  GFO_IC20_WORLD_BOUNDS,
  GFO_LEVELS,
  GFO_LIFT_SHAFTS,
  GFO_PLATEAU_PODIUM,
  GFO_SLAB_CLEARANCE,
  GFO_SLAB_METRICS,
  GFO_TOWER_COLLARS,
  NORTH_9F_TERRACE_RING,
  NORTH_B1_RING,
  NORTH_TOWER_B_RING,
  NORTH_TOWER_C_RING,
  NORTH_UPPER_RING,
  SOUTH_9F_TERRACE_RING,
  SOUTH_B1_RING,
  SOUTH_SOZO_SLOT,
  SOUTH_TOWER_A_RING,
  SOUTH_UPPER_RING,
  atriumEdge,
  forestTreeCenter,
  gfoWingToWorld,
  northEdge,
  northWing,
  southEdge,
  southWing,
} from '../../../src/stations/osaka/districts/umekita/gfoCoreLayout.ts'
import { greenPlace } from '../../../src/stations/osaka/districts/umekita/greenPlaceLayout.ts'
import { ggoNorthUpperPlan } from '../../../src/stations/osaka/districts/umekita/ggoNorthUpperLayout.ts'
import { ggoSouthUpperPlan } from '../../../src/stations/osaka/districts/umekita/ggoSouthUpperLayout.ts'
import { plaza } from '../../../src/stations/osaka/districts/umekita/plazaLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const loadNav = (url) => gunzipSync(readFileSync(`public/stations/osaka/${url}`))
const toLocal = (site, x, z) => localPoint(0, 0, -site.yaw, x - site.x, z - site.z)

function pointToRingDist(ring, px, pz) {
  let best = Infinity
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i]
    const [bx, bz] = ring[(i + 1) % ring.length]
    const dx = bx - ax,
      dz = bz - az
    const len2 = dx * dx + dz * dz
    const t = len2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2)) : 0
    best = Math.min(best, Math.hypot(px - (ax + dx * t), pz - (az + dz * t)))
  }
  return best
}

test('Phase 0 PLATEAU Shell: 947f6fc4=49.1 & 99632e72=82.0 eliminate all floating slabs and align Tower A/B/C within <0.15 m', () => {
  const { buildings } = JSON.parse(readFileSync('public/stations/osaka/city.json', 'utf8'))
  const southBldg = buildings.find((b) => b.id.startsWith('bldg_947f6fc4'))
  const northBldg = buildings.find((b) => b.id.startsWith('bldg_99632e72'))
  assert.ok(southBldg && northBldg, 'PLATEAU Grand Front South & North buildings must exist')

  assert.equal(podiumHeight(southBldg), 49.1)
  assert.equal(podiumHeight(northBldg), 82.0)
  assert.equal(GFO_PLATEAU_PODIUM.south, 49.1)
  assert.equal(GFO_PLATEAU_PODIUM.north, 82.0)

  // ZERO floating slabs or podium penthouses remaining between podiumHeight and the tall tower shafts (>100 m)
  const southFloaters = southBldg.faces.filter((f) => {
    const maxY = Math.max(...f.map((p) => p[1]))
    return maxY > 49.11 && maxY < 100
  })
  const northFloaters = northBldg.faces.filter((f) => {
    const maxY = Math.max(...f.map((p) => p[1]))
    return maxY > 82.01 && maxY < 100
  })
  assert.equal(southFloaters.length, 0, `unexpected floating 947f6fc4 faces above 49.1: ${southFloaters.length}`)
  assert.equal(northFloaters.length, 0, `unexpected floating 99632e72 faces above 82.0: ${northFloaters.length}`)

  // Exact < 0.15 m alignment of Tower A (at y=49.1) and Towers B & C (at y=82.0) against PLATEAU vertices
  let maxErrA = 0
  for (const f of southBldg.faces) {
    const minY = Math.min(...f.map((p) => p[1])),
      maxY = Math.max(...f.map((p) => p[1]))
    if (minY <= 49.1 && maxY > 100) {
      for (const [x, y, z] of f) {
        if (y <= 50) {
          const [u, v] = toLocal(southWing, x, z)
          maxErrA = Math.max(maxErrA, pointToRingDist(SOUTH_TOWER_A_RING, u, v))
        }
      }
    }
  }
  assert.ok(maxErrA < 0.15, `Tower A alignment error ${maxErrA.toFixed(3)} m >= 0.15 m`)

  let maxErrBC = 0
  for (const f of northBldg.faces) {
    const minY = Math.min(...f.map((p) => p[1])),
      maxY = Math.max(...f.map((p) => p[1]))
    if (minY <= 82.0 && maxY > 100) {
      for (const [x, y, z] of f) {
        if (y <= 83) {
          const [u, v] = toLocal(northWing, x, z)
          const err = Math.min(
            pointToRingDist(NORTH_TOWER_B_RING, u, v),
            pointToRingDist(NORTH_TOWER_C_RING, u, v),
          )
          maxErrBC = Math.max(maxErrBC, err)
        }
      }
    }
  }
  assert.ok(maxErrBC < 0.15, `Tower B/C alignment error ${maxErrBC.toFixed(3)} m >= 0.15 m`)
})

test('Phase 0 navZones: 0x0040 / 0x4000 / 0x8000 coverage, zero pairwise overlap, and grandFrontFloor(p) 20F isolation', () => {
  // 1. Pairwise AABB disjointness for all Grand Front / Umekita navZone flags (0x0040, 0x4000, 0x8000)
  // against every other distinct navZone flag (including 0x0002, 0x0020, 0x0080, etc.)
  const gfoFlags = new Set([0x0040, 0x4000, 0x8000])
  for (let i = 0; i < w.navZones.length; i++) {
    for (let j = i + 1; j < w.navZones.length; j++) {
      const a = w.navZones[i],
        b = w.navZones[j]
      if (a.flag === b.flag) continue
      if (!gfoFlags.has(a.flag) && !gfoFlags.has(b.flag)) continue
      const xOv = a.x0 < b.x1 && a.x1 > b.x0
      const zOv = a.z0 < b.z1 && a.z1 > b.z0
      const aY0 = a.yMin ?? -Infinity,
        aY1 = a.yMax ?? Infinity
      const bY0 = b.yMin ?? -Infinity,
        bY1 = b.yMax ?? Infinity
      const yOv = aY0 < bY1 && aY1 > bY0
      assert.equal(
        xOv && zOv && yOv,
        false,
        `navZones flags 0x${a.flag.toString(16)} and 0x${b.flag.toString(16)} overlap`,
      )
    }
  }

  // 2. Narrowed 0x0040 covers 100% of Green Place 3F, Grand Green South 3F, and Grand Green North 3F
  for (const area of [
    ...greenPlace.areas.filter((a) => a.y >= 12),
    ...ggoSouthUpperPlan.areas.filter((a) => a.y >= 12),
    ...ggoNorthUpperPlan.areas.filter((a) => a.y >= 12),
  ]) {
    const pts = area.ring ?? [
      [area.x0, area.z0],
      [area.x1, area.z0],
      [area.x1, area.z1],
      [area.x0, area.z1],
    ]
    for (const [x, z] of pts) {
      assert.equal(
        navZoneMask(w.navZones, { x, y: area.y, z }),
        0x0041,
        `Umekita Park/Green 3F vertex (${x.toFixed(1)}, ${z.toFixed(1)}) must stay strictly 0x0041`,
      )
    }
  }

  // 3. 0x4000 covers 100% of Grand Front South 3F-9F (southEdge) with zero bleed into 0x0040 / 0x0080 / 0x8000 / 0x0002
  for (const [u, v] of southEdge) {
    const [x, z] = localPoint(southWing.x, southWing.z, southWing.yaw, u, v)
    for (const y of [12, 18, 26, 33]) {
      assert.equal(
        navZoneMask(w.navZones, { x, y, z }),
        0x4001,
        `southEdge vertex [${u},${v}] -> (${x.toFixed(1)}, ${z.toFixed(1)}) at y=${y} must be 0x4001`,
      )
    }
  }

  // 4. 0x8000 covers 100% of Grand Front North 3F-9F + InterContinental 20F (northEdge + Tower C)
  for (const [u, v] of northEdge) {
    const [x, z] = localPoint(northWing.x, northWing.z, northWing.yaw, u, v)
    for (const y of [12, 22, 33]) {
      assert.equal(
        navZoneMask(w.navZones, { x, y, z }),
        0x8001,
        `northEdge vertex [${u},${v}] -> (${x.toFixed(1)}, ${z.toFixed(1)}) at y=${y} must be 0x8001`,
      )
    }
  }
  for (const [u, v] of NORTH_TOWER_C_RING) {
    const [x, z] = localPoint(northWing.x, northWing.z, northWing.yaw, u, v)
    assert.equal(navZoneMask(w.navZones, { x, y: 76, z }), 0x8001, `Tower C 20F corner must be 0x8001`)
  }

  // 5. grandFrontFloor(p) & floorLabel(p): '20F' inside North Tower C at y=76, undefined in South Gate ('19F')
  const [icX, icZ] = gfoWingToWorld('north', 6, -150)
  assert.equal(w.grandFrontFloor({ x: icX, y: 76, z: icZ }), '20F')
  assert.equal(w.floorLabel({ x: icX, y: 76, z: icZ }), '20F')
  for (const [u, v] of NORTH_TOWER_C_RING) {
    const [x, z] = localPoint(northWing.x, northWing.z, northWing.yaw, u, v)
    assert.ok(
      x >= GFO_IC20_WORLD_BOUNDS.x0 &&
        x <= GFO_IC20_WORLD_BOUNDS.x1 &&
        z >= GFO_IC20_WORLD_BOUNDS.z0 &&
        z <= GFO_IC20_WORLD_BOUNDS.z1,
      `Tower C corner (${x.toFixed(1)}, ${z.toFixed(1)}) outside GFO_IC20_WORLD_BOUNDS`,
    )
    assert.equal(w.grandFrontFloor({ x, y: 76, z }), '20F')
    assert.equal(w.floorLabel({ x, y: 76, z }), '20F')
  }
  for (const y of [-6, 0, 6, 12, 15, 18, 22, 26, 29.5, 33]) {
    assert.equal(w.grandFrontFloor({ x: icX, y, z: icZ }), undefined)
  }
  // South Gate (Granvia 19F at y=76) MUST return undefined from grandFrontFloor and '19F' from floorLabel
  assert.equal(w.grandFrontFloor({ x: -10, y: 76, z: 80 }), undefined)
  assert.equal(w.floorLabel({ x: -10, y: 76, z: 80 }), '19F')
  // Tower B (south half of North Building) & Grand Green North stay undefined
  const [tbX, tbZ] = gfoWingToWorld('north', 0, -35)
  assert.equal(w.grandFrontFloor({ x: tbX, y: 76, z: tbZ }), undefined)
  assert.equal(w.grandFrontFloor({ x: 0, y: 76, z: -480 }), undefined)
})

test('Phase 0 gfoCoreLayout: pure-Node contract, slab clearances >=0.04 m, B1 seam & isolation, and shaft/well clearances', () => {
  // 1. Pure-Node check: ZERO Three.js / core/art imports
  const src = readFileSync(new URL('../../../src/stations/osaka/districts/umekita/gfoCoreLayout.ts', import.meta.url), 'utf8')
  assert.equal(/\bfrom\s+['"]three['"]/.test(src), false, 'gfoCoreLayout.ts must not import three')
  assert.equal(/\bfrom\s+['"][^'"]*core\/art\.ts['"]/.test(src), false, 'gfoCoreLayout.ts must not import core/art.ts')

  // 2. Slab clearances >= 0.04 m everywhere
  assert.ok(GFO_SLAB_CLEARANCE >= 0.04)
  for (const [k, m] of Object.entries(GFO_SLAB_METRICS)) {
    assert.equal(m.y, GFO_LEVELS[k])
    if (m.nextY !== null) {
      assert.ok(m.slabTopY <= m.nextY - 0.04, `${k} slabTopY too close to nextY`)
      assert.ok(m.ceilingY <= m.slabBottomY - 0.04, `${k} ceilingY too close to slabBottomY`)
    }
  }
  assert.ok(GFO_SLAB_METRICS['2F'].ceilingY >= 11.25, '2F soffit must clear Apple Umeda (11.16) & MUJI (11.21)')

  // 3. Footprint sanity: South B1 connects cleanly to Umekita Cellar; North B1 is strictly isolated from South B1
  const cellarRing = plaza.areas.find((a) => a.y === -6 && a.ring).ring
  const southB1World = SOUTH_B1_RING.map(([u, v]) => gfoWingToWorld('south', u, v))
  const northB1World = NORTH_B1_RING.map(([u, v]) => gfoWingToWorld('north', u, v))
  assert.ok(
    southB1World.some(([x, z]) => inRing(cellarRing, x, z)),
    'SOUTH_B1_RING must connect into Umekita Cellar B1 east opening',
  )
  const southB1MinZ = Math.min(...southB1World.map((p) => p[1]))
  const northB1MaxZ = Math.max(...northB1World.map((p) => p[1]))
  assert.ok(
    southB1MinZ - northB1MaxZ >= 10,
    `South B1 (minZ=${southB1MinZ.toFixed(1)}) and North B1 (maxZ=${northB1MaxZ.toFixed(1)}) must stay strictly isolated`,
  )
  assert.equal(SOUTH_UPPER_RING, southEdge)
  assert.equal(NORTH_UPPER_RING, northEdge)
  assert.equal(SOUTH_SOZO_SLOT.length, 4)
  assert.ok(SOUTH_9F_TERRACE_RING.length >= 10 && NORTH_9F_TERRACE_RING.length >= 8)

  // 4. All 6 dual-core lift shafts & landings are conflict-free on existing 1F/2F/B1
  // Phase 1 built South East & Umekita Cellar lifts; Phase 3 built North West lift.
  // Their shafts are now solid (covered by grand-front-lifts.test.mjs). Only still-reserved shafts must stay open.
  const existingLifts = new Set([
    'grandFrontSouthLift',
    'grandFrontNorthLift',
    'gfoSouthEastLift',
    'gfoNorthWestLift',
    'umekitaCellarLift',
  ])
  for (const spec of Object.values(GFO_LIFT_SHAFTS)) {
    const [wx, wz] = gfoWingToWorld(spec.wing, spec.u, spec.v)
    const siteYaw = spec.wing === 'south' ? southWing.yaw : spec.wing === 'north' ? northWing.yaw : 0
    const worldYaw = siteYaw + spec.localYaw
    const [lx, lz] = localPoint(wx, wz, worldYaw, 0, spec.depth / 2 + spec.approach)
    const checkLevels = spec.targetLevels.filter((y) => y === 0 || y === 6 || (spec.wing === 'plaza' && y === -6))
    for (const y of checkLevels) {
      assert.equal(w.walkY(lx, y, lz, 0.45), y, `${spec.id} landing blocked at y=${y}`)
      if (!existingLifts.has(spec.id)) {
        for (const [du, dv] of [
          [0, 0],
          [-spec.width / 2, -spec.depth / 2],
          [spec.width / 2, -spec.depth / 2],
          [spec.width / 2, spec.depth / 2],
          [-spec.width / 2, spec.depth / 2],
        ]) {
          const [px, pz] = localPoint(wx, wz, worldYaw, du, dv)
          assert.equal(w.walkY(px, y, pz, 0.35), y, `${spec.id} shaft footprint blocked at y=${y}`)
        }
      }
    }
  }
  // InterContinental lift sits cleanly in Tower C north end v in [-175, -135]
  const ic = GFO_LIFT_SHAFTS.interContinentalLift
  assert.ok(ic.v >= -175 && ic.v <= -135, `interContinentalLift v=${ic.v} outside [-175, -135]`)
  assert.ok(inRing(NORTH_TOWER_C_RING, ic.u, ic.v), 'interContinentalLift must sit inside NORTH_TOWER_C_RING')

  // 5. All 6 escalator wells are clear of existing 1F/2F rows, Apple, MUJI, atriumEdge & forestTreeCenter
  for (const esc of Object.values(GFO_ESCALATOR_WELLS)) {
    // Phase 1 built South B1->1F & South Bank wells; Phase 3 built North B1->1F & North Knowledge Plaza
    // East/West wells (covered by gfo-phase1 & gfo-phase3 tests); only reserved wells stay open.
    if (
      esc.id === 'southB1To1f' ||
      esc.id === 'southCentralBankSouth' ||
      esc.id === 'northB1To1f' ||
      esc.id === 'northKnowledgePlazaEast' ||
      esc.id === 'northKnowledgePlazaWest'
    )
      continue
    const { u0, u1, v0, v1 } = esc.well
    const ys = esc.fromY === -6 ? [0] : [0, 6]
    for (const y of ys) {
      for (const u of [u0, (u0 + u1) / 2, u1]) {
        for (const v of [v0, (v0 + v1) / 2, v1]) {
          const [wx, wz] = gfoWingToWorld(esc.wing, u, v)
          assert.equal(w.walkY(wx, y, wz, 0.35), y, `escalator well ${esc.id} blocked at (${u},${v}) y=${y}`)
          if (esc.wing === 'north') {
            assert.equal(inRing(atriumEdge, u, v), false, `${esc.id} overlaps atriumEdge`)
            assert.ok(
              Math.hypot(u - forestTreeCenter.u, v - forestTreeCenter.v) > forestTreeCenter.radius + 2,
              `${esc.id} too close to Evergreen Forest Tree`,
            )
          }
        }
      }
    }
  }
})

test('Phase 0 grandFront.ts: dummy upper floors stripped, 2F soffit <12 m, Tower A/B/C collars sealed & 20F glazing transparent', async () => {
  const prevDoc = globalThis.document
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ width: 512, height: 512, getContext: () => ctx }) }
  try {
    const { grandFront } = await import('../../../src/stations/osaka/districts/umekita/grandFront.ts')
    const scene = new T.Scene()
    const tick = grandFront(scene)
    const [kpX, kpZ] = gfoWingToWorld('north', -8, -95)
    tick({ x: kpX, y: 6, z: kpZ }, 0)
    scene.updateMatrixWorld(true)

    // Tower collars exist and reach exact PLATEAU junctions
    const collarA = scene.getObjectByName('Grand Front Tower A Collar')
    const collarBC = scene.getObjectByName('Grand Front Towers B-C Collars')
    assert.ok(collarA && collarBC, 'Tower A and Tower B-C collar groups must be mounted')
    const boxA = new T.Box3().setFromObject(collarA)
    const boxBC = new T.Box3().setFromObject(collarBC)
    assert.ok(boxA.min.y >= 32.9 && boxA.max.y >= GFO_TOWER_COLLARS.towerA.plateauY, `Tower A collar Y range ${boxA.min.y}..${boxA.max.y}`)
    assert.ok(boxBC.min.y >= 35.0 && boxBC.max.y >= GFO_TOWER_COLLARS.towerB.plateauY, `Tower B/C collar Y range ${boxBC.min.y}..${boxBC.max.y}`)

    // Sozo-no-michi interior has ZERO dummy mid-air slabs/slats between y=12.1 and y=30
    const sozo = scene.getObjectByName('Sozo no Michi')
    const [sx, sz] = gfoWingToWorld('south', 0, -55)
    tick({ x: sx, y: 6, z: sz }, 0)
    scene.updateMatrixWorld(true)
    const upHits = new T.Raycaster(new T.Vector3(sx, 12.1, sz), new T.Vector3(0, 1, 0), 0, 18).intersectObject(sozo)
    assert.equal(upHits.length, 0, 'dummy upper Sozo-no-michi slabs/slats must be stripped above y=12')

    // InterContinental 20F (y=78) panoramic window check: ZERO opaque mesh blocking horizontal view out of Tower C
    const [icX, icZ] = gfoWingToWorld('north', 6, -150)
    tick({ x: icX, y: 76, z: icZ }, 0)
    scene.updateMatrixWorld(true)
    const opaqueBC = []
    collarBC.traverseVisible((o) => {
      if (!o.isMesh) return
      const mats = Array.isArray(o.material) ? o.material : [o.material]
      if (mats.every((m) => m && !m.transparent)) opaqueBC.push(o)
    })
    const westDir = new T.Vector3(-Math.cos(northWing.yaw), 0, Math.sin(northWing.yaw)).normalize()
    const hits20 = new T.Raycaster(new T.Vector3(icX, 78.0, icZ), westDir, 0, 35).intersectObjects(opaqueBC, false)
    assert.equal(hits20.length, 0, 'Tower C 20F Sky Lobby exterior glazing must stay transparent (0 opaque occlusion)')

    // Underground culling (p.y > -1) hides all Grand Front groups cleanly
    tick({ x: 0, y: -6, z: -150 }, 0)
    let visible = 0
    scene.traverseVisible((o) => {
      if (o.isMesh) visible++
    })
    assert.equal(visible, 0, 'all Grand Front meshes must cull underground')
  } finally {
    globalThis.document = prevDoc
  }
})

test('Phase 0 Capacity & Detour Guardrails: >=511 unique places, >=55 lifts / >=204 landings, and worst-case A* maxNodes < 45000', async () => {
  assert.ok(w.places.length >= 511, `curated places regression: ${w.places.length} < 511`)
  assert.equal(new Set(w.places.map((p) => p.id)).size, w.places.length, 'duplicate place IDs detected')
  assert.ok(w.lifts.length >= 55, `expected >= 55 lifts, got ${w.lifts.length}`)
  assert.ok(
    w.lifts.reduce((sum, l) => sum + l.stops.length, 0) >= 204,
    'expected >= 204 lift landings',
  )

  await init()
  const byId = (id) => {
    const p = w.places.find((q) => q.id === id)
    assert.ok(p, `missing place ${id}`)
    return p
  }
  for (const file of ['station.nav', 'public.nav']) {
    const { navMesh } = importNavMesh(loadNav(file))
    try {
      const pairs =
        file === 'station.nav'
          ? [
              ['izumi', 'track21'],
              ['nuChayamachi', 'track21'],
            ]
          : [
              ['skyBuilding', 'nomoka'],
              ['nomoka', 'skyBuilding'],
              ['hankyuUmedaSouq', 'skyBuilding'],
            ]
      for (const [aId, bId] of pairs) {
        const a = byId(aId),
          b = byId(bId)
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
          `${file} ${aId} -> ${bId} exceeded 45,000 Detour A* nodes`,
        )
      }
    } finally {
      navMesh.destroy()
    }
  }
})
