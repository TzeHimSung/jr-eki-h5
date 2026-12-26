import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { cameraClip } from '../../../src/core/cameraClip.ts'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { beltCenter, inRing, localPoint, navZoneMask, rampPoint } from '../../../src/core/world.ts'
import { courts, southSite } from '../../../src/stations/osaka/districts/umekita/ggoLayout.ts'
import {
  GGO_GATE_3F_INDOOR_OUTLINE,
  GGO_GATE_3F_OUTLINE,
  GGO_PARK_3F_OUTLINE,
  GGO_SOUTH_3F_BRIDGE_OUTLINE,
  ggoGate2fEscalatorRamps,
  ggoPark1fEscalatorRamps,
  ggoPark2fEscalatorRamps,
  ggoSouthUpperCameraCeilings,
  ggoSouthUpperMeetingPoints,
  ggoSouthUpperPlan,
  ggoSouthUpperStaff,
  ggoSouthUpperSurveySpots,
} from '../../../src/stations/osaka/districts/umekita/ggoSouthUpperLayout.ts'
import {
  GGO_NORTH_3F_TERRACE_RING,
  ggoNorth2fEscalatorRamps,
  ggoNorth3fFixtures,
  ggoNorthUpperCameraCeilings,
  ggoNorthUpperMeetingPoints,
  ggoNorthUpperPlan,
  ggoNorthUpperStaff,
  ggoNorthUpperSurveySpots,
  jamToWorld,
} from '../../../src/stations/osaka/districts/umekita/ggoNorthUpperLayout.ts'
import {
  greenPlaceCameraCeilings,
  greenPlaceExtraSurveySpots,
  hill as greenPlaceHill,
} from '../../../src/stations/osaka/districts/umekita/greenPlaceLayout.ts'
import {
  ggoLift,
  ggoLiftYaw,
  ggoLifts,
  ggoParkTowerLift,
  ggoParkTowerLiftYaw,
} from '../../../src/stations/osaka/lifts/ggoLiftLayout.ts'
import { jamBaseLift } from '../../../src/stations/osaka/lifts/umekitaNorthLiftLayout.ts'
import { osakaLifts } from '../../../src/stations/osaka/lifts/index.ts'
import { surveySpots } from '../../../src/stations/osaka/surveySpots.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { createClearance } from '../../../tools/clearance.mjs'

function installCanvasMock() {
  globalThis.document = {
    createElement() {
      const el = { width: 0, height: 0, texts: [] }
      const ctx = new Proxy(
        {
          fillRect(x, y, rw, rh) {
            if (x === 0 && y === 0 && rw >= el.width && rh >= el.height) el.texts.length = 0
          },
          clearRect(x, y, rw, rh) {
            if (x === 0 && y === 0 && rw >= el.width && rh >= el.height) el.texts.length = 0
          },
          fillText(text) {
            el.texts.push(String(text))
          },
          measureText(text) {
            return { width: String(text).length * 10 }
          },
        },
        { get: (obj, k) => obj[k] ?? (() => ctx) },
      )
      el.getContext = () => ctx
      return el
    },
  }
}

installCanvasMock()
const { resetArt } = await import('../../../src/core/art.ts')
const { grandGreenArt } = await import('../../../src/stations/osaka/districts/umekita/grandGreen.ts')
const { ggoSouthUpperArt } = await import('../../../src/stations/osaka/districts/umekita/ggoSouthUpperArt.ts')
const { ggoNorthUpperArt } = await import('../../../src/stations/osaka/districts/umekita/ggoNorthUpperArt.ts')
const { greenPlaceArt } = await import('../../../src/stations/osaka/districts/umekita/greenPlace.ts')
const { ggoLiftArt } = await import('../../../src/stations/osaka/lifts/ggoLiftArt.ts')
const { umekitaNorthLiftArt } = await import('../../../src/stations/osaka/lifts/umekitaNorthLiftArt.ts')

const readNav = async (f) =>
  gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)
const southToWorld = (u, v) => localPoint(southSite.x, southSite.z, southSite.yaw, u, v)

const PHASE3_PINS = [
  'ggoLift3',
  'ggoParkTowerLift1',
  'ggoParkTowerLift3',
  'jamBaseLift3',
  'waldorfAstoriaOsaka',
  'ggoParkTowerLobby',
  'umekitaOnsenRen',
  'umekitaGrandtables',
  'ggoSouth3fBridge',
  'bloomingKitchen3f',
  'bloomingCamp3f',
  'jamBase3fTerrace',
]

test('Phase 3 Contracts: >=55 lifts / >=204 landings, >=511 places, 12 new curated pins, staff/meeting points, navZones 0x0040 & ambience', () => {
  assert.ok(osakaLifts.length >= 55, `expected >= 55 lifts, got ${osakaLifts.length}`)
  assert.equal(w.lifts.length, osakaLifts.length)
  assert.ok(
    osakaLifts.reduce((sum, l) => sum + l.stops.length, 0) >= 204,
    'expected >= 204 lift landings',
  )
  assert.ok(w.places.length >= 511, `curated places regression: ${w.places.length} < 511`)
  assert.deepEqual([...ggoLifts], [ggoLift, ggoParkTowerLift])
  assert.ok(osakaLifts.includes(ggoLift))
  assert.ok(osakaLifts.includes(ggoParkTowerLift))
  assert.ok(osakaLifts.includes(jamBaseLift))

  // Unique place IDs & complete trilingual copy (0 CJK in en)
  const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/
  const ids = new Set()
  for (const p of w.places) {
    assert.ok(!ids.has(p.id), `duplicate place ID: ${p.id}`)
    ids.add(p.id)
  }

  for (const id of PHASE3_PINS) {
    const p = pin(id)
    assert.ok(p, `missing Phase 3 curated pin ${id}`)
    assert.equal(w.paid(p), false, `Phase 3 pin ${id} must stay public`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.35), p.y, `Phase 3 pin ${id} not walkable`)
    assert.ok(p.name['zh-CN']?.trim() && p.name.en?.trim() && p.jp?.trim(), `incomplete names on ${id}`)
    assert.ok(p.info?.['zh-CN']?.trim() && p.info?.en?.trim(), `incomplete info on ${id}`)
    assert.equal(cjk.test(p.name.en + ' ' + p.info.en), false, `CJK found in en for ${id}`)
  }

  // Staff behind counter colliders; meeting points walkable & unpaid
  assert.equal(ggoSouthUpperStaff.length, 8)
  assert.equal(ggoNorthUpperStaff.length, 3)
  for (const st of [...ggoSouthUpperStaff, ...ggoNorthUpperStaff]) {
    assert.equal(
      w.walkY(st.x, st.y, st.z, 0.2),
      undefined,
      `Phase 3 staff must stand behind collider: ${JSON.stringify(st)}`,
    )
  }
  assert.equal(ggoSouthUpperMeetingPoints.length, 8)
  assert.equal(ggoNorthUpperMeetingPoints.length, 10)
  for (const mp of [...ggoSouthUpperMeetingPoints, ...ggoNorthUpperMeetingPoints]) {
    assert.equal(w.walkY(mp.x, mp.y, mp.z, 0.35), mp.y, `Phase 3 meeting point blocked: ${JSON.stringify(mp)}`)
    assert.equal(w.paid(mp), false)
  }

  // navZones 0x0040 covers 100% of Grand Green South 3F (even Gate Tower southernmost corners z ~ -111)
  // without overlapping INOGATE (0x0020, z >= -92) or Osaka Station (x >= -130)
  for (const ring of [GGO_GATE_3F_OUTLINE, GGO_PARK_3F_OUTLINE, GGO_SOUTH_3F_BRIDGE_OUTLINE]) {
    for (const [u, v] of ring) {
      const [x, z] = southToWorld(u, v)
      const mask = navZoneMask(w.navZones, { x, y: 12, z })
      assert.equal(mask, 0x0041, `Grand Green South 3F point (${x.toFixed(1)}, ${z.toFixed(1)}) mask=0x${mask.toString(16)}`)
    }
  }
  assert.equal(navZoneMask(w.navZones, { x: -240, y: 12, z: -70 }), 0x0021, 'INOGATE 3F stays strictly 0x0020')
  assert.equal(navZoneMask(w.navZones, { x: -60, y: 12, z: -110 }), 0x0001, 'Osaka Station north stays base 0x0001')

  // Ambience checks: open-sky terraces outdoor, J6 wood footsteps, dining & Ren pool water cues
  const j6Terrace = pin('jamBase3fTerrace')
  const j6Amb = w.ambience(j6Terrace, 0)
  assert.equal(j6Amb.indoor, false, 'J6 rooftop terrace must be open-sky (indoor=false)')
  assert.equal(j6Amb.floor, 'wood', 'J6 rooftop timber deck must use wood footsteps')

  const [renPoolTerraceX, renPoolTerraceZ] = southToWorld(-9.5, 12.2)
  const renOpenAmb = w.ambience({ x: renPoolTerraceX, y: 12, z: renPoolTerraceZ }, 0)
  assert.equal(renOpenAmb.indoor, false, 'S1 Ren open-sky north viewing terrace must be outdoor')
  assert.ok((renOpenAmb.water ?? 0) > 0.15, `expected subtle water ambience near S1 Ren infinity pool, got ${renOpenAmb.water}`)
  assert.equal(
    w.ambience({ x: renPoolTerraceX, y: 6, z: renPoolTerraceZ }, 0).water,
    0,
    'S1 Ren 3F pool water cue must not leak down to 2F',
  )

  const grandtablesAmb = w.ambience(pin('umekitaGrandtables'), 0)
  assert.equal(grandtablesAmb.indoor, true)
  assert.ok((grandtablesAmb.dining ?? 0) > 0.4, `expected dining ambience in UMEKITA GRANDTABLES, got ${grandtablesAmb.dining}`)

  const bloomingAmb = w.ambience(pin('bloomingKitchen3f'), 0)
  assert.equal(bloomingAmb.indoor, true)
  assert.ok((bloomingAmb.dining ?? 0) > 0.3, `expected dining ambience in Blooming Kitchen, got ${bloomingAmb.dining}`)
})

test('Park Tower 1F-2F hollowed & walkable; Waldorf shuttle lifts, S1 Ren paid spa/pool, Nijiiro Nursery & JAM-STUDIO 301-308 blocked', () => {
  // Walkable public interior zones on Park Tower 1F, 2F, and both 2F courtyard skybridges
  for (const [label, y, u, v] of [
    ['Waldorf Astoria 1F arrival foyer', 0, -132.0, -16.5],
    ['Park Tower 1F concourse', 0, -54.0, -23.0],
    ['Park Tower 2F Office Lobby Grand Hall', 6, -74.0, -35.0],
    ['Park Tower 2F limestone portal tunnel', 6, -57.0, -19.5],
  ]) {
    const [x, z] = southToWorld(u, v)
    assert.equal(w.walkY(x, y, z, 0.35), y, `${label} must be walkable`)
    assert.equal(w.paid({ x, y, z }), false, `${label} must stay unpaid`)
  }

  for (const [idx, court] of courts.entries()) {
    const cu = court.reduce((s, p) => s + p[0], 0) / court.length
    const cv = court.reduce((s, p) => s + p[1], 0) / court.length
    const [x, z] = southToWorld(cu, cv)
    assert.equal(w.walkY(x, 6, z, 0.35), 6, `2F courts[${idx}] skybridge midpoint must be walkable`)
  }

  // Non-public zones strictly blocked from public entry
  const [waldorfLiftX, waldorfLiftZ] = southToWorld(-133.0, 2.0)
  assert.equal(w.walkY(waldorfLiftX, 0, waldorfLiftZ, 0.2), undefined, 'Waldorf hotel shuttle lifts must be blocked')

  const [renBathX, renBathZ] = southToWorld(-30.0, 36.0)
  assert.equal(w.walkY(renBathX, 12, renBathZ, 0.2), undefined, 'S1 Ren paid bathing interior must be blocked')

  const [renPoolX, renPoolZ] = southToWorld(-9.8, 27.6)
  assert.equal(w.walkY(renPoolX, 12, renPoolZ, 0.2), undefined, 'S1 Ren paid outdoor pool deck must be blocked')

  const [nurseryX, nurseryZ] = southToWorld(-63.0, -20.5)
  assert.equal(w.walkY(nurseryX, 12, nurseryZ, 0.2), undefined, 'Nijiiro Nursery must be blocked')

  const studios = ggoNorth3fFixtures.filter((f) => f.kind === 'jamStudioOffice')
  assert.equal(studios.length, 8, 'expected 8 JAM-STUDIO offices 301-308')
  for (const studio of studios) {
    const [x, z] = jamToWorld(studio.u, studio.v)
    assert.equal(w.walkY(x, 12, z, 0.2), undefined, `JAM-STUDIO ${studio.unit} must be blocked from public entry`)
  }
})

test('ggoLift (B1-3F), ggoParkTowerLift (B1-3F), and jamBaseLift (1F-3F): landings, rear/4F rejection, live rides & reverse exits', async (t) => {
  const specs = [
    { lift: ggoLift, yaw: ggoLiftYaw, expectedLevels: [-6, 0, 6, 12], trips: [[-6, 12], [12, 6]] },
    { lift: ggoParkTowerLift, yaw: ggoParkTowerLiftYaw, expectedLevels: [-6, 0, 6, 12], trips: [[-6, 12], [12, 0]] },
    { lift: jamBaseLift, yaw: jamBaseLift.shaft.yaw, expectedLevels: [0, 6, 12], trips: [[0, 12], [12, 6]] },
  ]

  for (const { lift, yaw, expectedLevels } of specs) {
    assert.deepEqual(lift.levels, expectedLevels)
    for (const y of lift.levels) {
      const p = landing(lift, y)
      assert.equal(w.paid(p), false)
      assert.equal(w.walkY(p.x, y, p.z, 0.4), y, `${lift.name.en} landing blocked at y=${y}`)
      assert.equal(w.walkY(lift.x, y, lift.z), undefined, `${lift.name.en} shaft walkable at y=${y}`)
      assert.equal(liftAt(w, p), lift, `${lift.name.en} callable at y=${y}`)
      // Unserved rear side & unserved 4F (y=15) rejected
      const [bx, bz] = localPoint(lift.x, lift.z, yaw, 0, -(lift.shaft.depth / 2 + 1.2))
      assert.equal(liftAt(w, { x: bx, y, z: bz }), undefined, `${lift.name.en} rear must not summon at y=${y}`)
      assert.equal(liftAt(w, { ...p, y: 15 }), undefined, `${lift.name.en} unserved 4F must not summon`)
    }
  }

  const camera = new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350)
  const root = new T.Group()
  const c = await controller({ root, animate() {} }, camera, w)
  t.after(() => c.dispose())
  c.toggleRun()

  for (const { lift, yaw, trips } of specs) {
    for (const [from, to] of trips) {
      const start = landing(lift, from)
      c.warp(start.x, start.y, start.z, yaw)
      assert.equal(c.takeLift(from), false)
      assert.equal(c.takeLift(15), false)
      assert.equal(c.takeLift(to), true, `failed to board ${lift.name.en} ${from}->${to}`)
      for (let i = 0; i < 900 && c.ride; i++) c.frame(1 / 30, i / 30)
      assert.equal(c.ride, undefined)
      assert.equal(c.p.y, to)
      assert.ok(c.p.distanceTo(landing(lift, to)) < 0.06)
      assert.equal(c.running, true)
      assert.ok(root.visible && camera.layers.mask === 1)
      // Step forward out of the lift landing without wedging
      const exited = c.p.clone()
      c.warp(exited.x, exited.y, exited.z, Math.atan2(Math.sin(yaw), -Math.cos(yaw)))
      c.keys.add('KeyW')
      for (let j = 0; j < 20; j++) c.frame(1 / 60, j / 60)
      c.keys.delete('KeyW')
      assert.ok(c.p.distanceTo(exited) > 0.3 && c.p.y === to, `${lift.name.en} exit blocked at y=${to}`)
    }
  }
})

test('All 4 Phase 3 paired escalators have walkable treads/aprons and 0 headroom raycast obstructions', () => {
  resetArt()
  installCanvasMock()
  const scene = new T.Scene()
  const tickBase = grandGreenArt(scene)
  const tickSouthUpper = ggoSouthUpperArt(scene)
  const tickNorthUpper = ggoNorthUpperArt(scene)
  const tickSouthLift = ggoLiftArt(scene)
  const tickNorthLift = umekitaNorthLiftArt(scene)

  const flights = [
    ...ggoGate2fEscalatorRamps,
    ...ggoPark1fEscalatorRamps,
    ...ggoPark2fEscalatorRamps,
    ...ggoNorth2fEscalatorRamps,
  ]
  assert.equal(flights.length, 4)

  for (const esc of flights) {
    assert.equal(esc.moving, true)
    assert.equal(esc.paired, true)
    const mid = rampPoint(esc, esc.length * 0.5)
    tickBase(0, mid)
    tickSouthUpper(mid)
    tickNorthUpper(mid)
    tickSouthLift(0, mid, undefined)
    tickNorthLift(0, mid, undefined)
    scene.updateMatrixWorld(true)

    const opaque = []
    scene.traverseVisible((o) => {
      if (!o.isMesh) return
      const mats = Array.isArray(o.material) ? o.material : [o.material]
      if (mats.every((m) => m && !m.transparent)) opaque.push(o)
    })

    for (const lane of [-1, 1]) {
      const off = beltCenter(esc, lane)
      const bot = rampPoint(esc, -1.2, off)
      const top = rampPoint(esc, esc.length + 1.2, off)
      assert.equal(w.walkY(bot.x, esc.from.y, bot.z, 0.35), esc.from.y, `lower apron blocked y=${esc.from.y}`)
      assert.equal(w.walkY(top.x, esc.to.y, top.z, 0.35), esc.to.y, `upper apron blocked y=${esc.to.y}`)

      const a = rampPoint(esc, -0.4, off)
      const b = rampPoint(esc, esc.length + 0.4, off)
      const dir = new T.Vector3(b.x - a.x, b.y - a.y, b.z - a.z)
      const len = dir.length()
      dir.normalize()
      for (const h of [0.56, 1.59]) {
        const hits = new T.Raycaster(new T.Vector3(a.x, a.y + h, a.z), dir, 0, len).intersectObjects(opaque, false)
        assert.equal(hits.length, 0, `escalator headroom hit ${esc.from.y}->${esc.to.y} lane=${lane} h=${h}`)
      }
    }
  }
  resetArt()
})

test('End-to-end public routes from inogate / umekitaGate / grandFrontNorth to all 8 new Grand Green destinations cross 0 JR fare gates', async (t) => {
  const guide = await makeGuide(w, readNav)
  t.after(guide.dispose)

  const starts = ['inogate', 'umekitaGate', 'grandFrontNorth']
  const goals = [
    'waldorfAstoriaOsaka',
    'ggoParkTowerLobby',
    'umekitaOnsenRen',
    'umekitaGrandtables',
    'ggoSouth3fBridge',
    'bloomingKitchen3f',
    'bloomingCamp3f',
    'jamBase3fTerrace',
  ]

  for (const fromId of starts) {
    const a = pin(fromId)
    assert.ok(a, `missing start pin ${fromId}`)
    for (const toId of goals) {
      const b = pin(toId)
      assert.ok(b, `missing goal pin ${toId}`)
      const path = guide(b)(a)
      assert.ok(path.length >= 2, `public route failed: ${fromId} -> ${toId}`)
      for (const pt of path) {
        assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} crossed into JR paid zone`)
      }
      for (let i = 1; i < path.length; i++) {
        const p = path[i - 1],
          q = path[i]
        if (Math.abs(q.y - p.y) >= 1 && Math.hypot(q.x - p.x, q.z - p.z) < 0.2) {
          assert.ok(liftStep(w, p, q), `unregistered vertical jump on ${fromId} -> ${toId}`)
        }
      }
    }
  }
})

test('Green Place Unit 107 stays shuttered and all Phase 3 + Green Place cameraCeilings are wired (with open-sky terraces left uncapped)', () => {
  // Verify Green Place Unit 107 remains shuttered
  resetArt()
  installCanvasMock()
  const scene = new T.Scene()
  const tickGp = greenPlaceArt(scene)
  const [px, pz] = localPoint(greenPlaceHill.x, greenPlaceHill.z, greenPlaceHill.yaw, 34.81, 8.2)
  assert.equal(w.walkY(px, 0, pz, 0.45), 0)
  tickGp({ x: px, y: 0, z: pz })
  scene.updateMatrixWorld(true)
  const [tx, tz] = localPoint(greenPlaceHill.x, greenPlaceHill.z, greenPlaceHill.yaw, 34.81, 6.35)
  const dir = new T.Vector3(tx - px, 0, tz - pz).normalize()
  const hits = new T.Raycaster(new T.Vector3(px, 1.56, pz), dir, 0, 3).intersectObject(scene)
  assert.ok(
    hits.some((h) => h.object.material?.name === 'Green Place Unit 107 notice'),
    'Green Place Unit 107 must remain shuttered',
  )
  resetArt()

  // Verify cameraCeilings includes all Green Place, South Upper, and North Upper indoor ceilings
  const hasCeiling = (y, top, x, z) =>
    w.cameraCeilings.some(
      (c) => Math.abs(c.y - y) < 0.01 && Math.abs(c.top - top) < 0.01 && inRing(c.rings[0], x, z),
    )

  for (const c of [...greenPlaceCameraCeilings, ...ggoSouthUpperCameraCeilings, ...ggoNorthUpperCameraCeilings]) {
    const cx = c.outline.reduce((s, p) => s + p[0], 0) / c.outline.length
    const cz = c.outline.reduce((s, p) => s + p[1], 0) / c.outline.length
    assert.ok(
      w.cameraCeilings.some((cc) => Math.abs(cc.y - (c.y + c.clear)) < 0.01 && Math.abs(cc.top - c.top) < 0.01),
      `missing wired cameraCeiling for ${c.id}`,
    )
    if (inRing(c.outline, cx, cz)) {
      assert.ok(hasCeiling(c.y + c.clear, c.top, cx, cz), `centroid missing from cameraCeilings for ${c.id}`)
    }
  }

  // Open-sky terraces MUST NOT have any y > 12 cameraCeiling above them!
  const j6Terrace = pin('jamBase3fTerrace')
  assert.equal(
    w.cameraCeilings.some((c) => c.y > 12 && inRing(c.rings[0], j6Terrace.x, j6Terrace.z)),
    false,
    'J6 open-sky rooftop terrace must not have a cameraCeiling',
  )
  const [renPoolTerraceX, renPoolTerraceZ] = southToWorld(-9.5, 12.2)
  assert.equal(
    w.cameraCeilings.some((c) => c.y > 12 && inRing(c.rings[0], renPoolTerraceX, renPoolTerraceZ)),
    false,
    'S1 Ren open-sky north terrace & infinity pool must not have a cameraCeiling',
  )
})

test('Phase 3 4K Survey Spots: all 16 spots (8 South + 5 North + 3 Green Place) registered (>=571 total), walkable & clear shoulder-camera sightlines', async (t) => {
  assert.ok(surveySpots.length >= 571, `expected >= 571 surveySpots, got ${surveySpots.length}`)
  const expectedSpots = [...ggoSouthUpperSurveySpots, ...ggoNorthUpperSurveySpots, ...greenPlaceExtraSurveySpots]
  assert.equal(expectedSpots.length, 16)

  const spots = expectedSpots.map((expected) => {
    const [name] = expected
    const spot = surveySpots.find((s) => s[0] === name)
    assert.ok(spot, `missing Phase 3 survey spot ${name}`)
    assert.deepEqual(spot, expected, `surveySpots entry mismatch for ${name}`)
    const [, x, y, z] = spot
    assert.equal(w.walkY(x, y, z, 0.25), y, `Phase 3 survey spot ${name} (${x}, ${y}, ${z}) is not walkable`)
    return spot
  })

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
    const yaw = Math.atan2(tx - x, z - tz)
    c.warp(x, y, z, yaw)
    c.turn(0, (pitch - c.pitch) / 0.0025)
    c.zoom((d - prevDist) / 0.005)
    prevDist = d
    for (let i = 1; i <= 30; i++) c.frame(1 / 30, i / 30)
    prepare(c)
    const hits = audit.sight(c.p, camera, root)
    if (hits.length) blocked.push({ name, hits })
  }
  assert.deepEqual(blocked, [], `Phase 3 survey spot sightline obstructions: ${JSON.stringify(blocked)}`)
})
