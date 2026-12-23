import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { cameraClip } from '../../../src/core/cameraClip.ts'
import { controller } from '../../../src/core/controller.ts'
import { makeGuide } from '../../../src/core/route.ts'
import {
  COURT_BOUNDS,
  EAST_PASSAGE_BOUNDS,
  SERVICE_BOUNDS,
  centralServicePlan,
  centralServiceStaff,
} from '../../../src/stations/osaka/station/centralServiceLayout.ts'
import {
  ekiMarcheMeetingPoints,
  ekiMarchePlan,
  ekiMarcheStaff,
  ekiMarcheTenants,
  sakuraPaidBenches,
  sakuraPaidColumns,
} from '../../../src/stations/osaka/districts/station/ekiMarcheLayout.ts'
import { stationLeases } from '../../../src/stations/osaka/station/stationLeases.ts'
import { surveySpots } from '../../../src/stations/osaka/surveySpots.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { createClearance } from '../../../tools/clearance.mjs'

const paintedTexts = []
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
            const s = String(text)
            el.texts.push(s)
            paintedTexts.push(s)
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
const { centralServiceHall } = await import('../../../src/stations/osaka/station/centralServiceHall.ts')
const { centralCourtArcades } = await import('../../../src/stations/osaka/station/centralCourtArcades.ts')
const { ekiMarcheArt } = await import('../../../src/stations/osaka/districts/station/ekiMarcheArt.ts')
const { jrIcLanes } = await import('../../../src/stations/osaka/station/jrTurnstiles.ts')

const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

function gateCrossings(path) {
  let count = 0
  let prev = w.paid(path[0])
  for (let i = 1; i < path.length; i++) {
    const cur = w.paid(path[i])
    if (cur !== prev) {
      count++
      prev = cur
    }
  }
  return count
}

const PHASE2_SURVEY_SPOTS = [
  'central-service-west-facade',
  'central-midori-interior',
  'central-north-crosta',
  'central-concourse-vault',
  'central-entree-interior',
  'central-east-passage',
  'central-paid-hall',
  'ekimarche-gate-hiroba',
  'ekimarche-gate-paid-approach',
  'ekimarche-bioral-aisle',
  'ekimarche-kitchen-marche',
  'ekimarche-sw-donki',
  'sakurabashi-paid-hall',
]

test('Phase 2 Monolith Removal & Place Contracts: removed 5 old leases, unique pin IDs, zero CJK in en', () => {
  for (const removed of ['stationService', 'entreMarche', 'ekiNorth', 'ekiMarket', 'sakura']) {
    assert.equal(Object.hasOwn(stationLeases, removed), false, `legacy lease ${removed} must be removed`)
    assert.equal(
      w.obstacles.some((o) => o.directory === removed),
      false,
      `legacy monolith obstacle ${removed} must be removed`,
    )
  }
  assert.equal(Object.hasOwn(stationLeases, 'umest'), true, 'umest must remain for Phase 3')

  const ids = new Set(w.places.map((p) => p.id))
  assert.equal(ids.size, w.places.length, 'duplicate place IDs detected')
  for (const p of [...centralServicePlan.pins, ...ekiMarchePlan.pins]) {
    assert.ok(pin(p.id), `missing integrated pin ${p.id}`)
    assert.doesNotMatch(p.name.en + ' ' + p.info.en, /\p{Script=Han}/u, `CJK found in en for ${p.id}`)
  }
  for (const id of ['travelServiceCenter', 'entreMarche', 'ekiMarche', 'ekiMarcheGate']) {
    const p = pin(id)
    assert.ok(p, `missing polished pin ${id}`)
    assert.doesNotMatch(p.name.en + ' ' + p.info.en, /\p{Script=Han}/u, `CJK found in en for ${id}`)
  }
  assert.ok(centralServiceStaff.length >= 6)
  assert.ok(ekiMarcheStaff.length >= 10)
  for (const mp of ekiMarcheMeetingPoints) {
    assert.equal(w.walkY(mp.x, mp.y, mp.z, 0.35), mp.y, `meeting point not walkable: ${JSON.stringify(mp)}`)
  }
})

test('Phase 2 Central Service Core: walk-in Midori & Crosta aisles, public-only routing, and Central Paid Hall stamp desk', async (t) => {
  // Walkable aisles inside former solid stationService footprint (x in [10,46], z in [-43,-13])
  for (const [x, z, label] of [
    [16.2, -38.0, 'TiS Osaka lobby'],
    [16.2, -28.0, 'Travel Service Center OSAKA interior'],
    [16.2, -16.2, 'West ticket machine interior corridor'],
    [30.8, -16.2, 'Walk-in Midori-no-Madoguchi center aisle'],
    [22.0, -21.5, 'Midori west hall'],
    [41.5, -21.5, 'Midori east hall'],
    [35.2, -40.2, 'Crosta Osaka baggage counter apron'],
    [42.5, -36.5, 'NE Lost & Found / WC corridor'],
  ]) {
    assert.ok(
      x >= SERVICE_BOUNDS.x0 && x <= SERVICE_BOUNDS.x1 && z >= SERVICE_BOUNDS.z0 && z <= SERVICE_BOUNDS.z1,
      `${label} should lie inside SERVICE_BOUNDS`,
    )
    assert.equal(w.walkY(x, 0, z, 0.35), 0, `${label} (${x}, ${z}) must be walkable`)
    assert.equal(w.paid({ x, y: 0, z }), false, `${label} must stay outside JR paid zone`)
  }

  for (const id of ['centralMidori', 'centralCrosta', 'travelServiceCenter']) {
    const p = pin(id)
    assert.ok(p, `missing pin ${id}`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.3), p.y, `pin ${id} not walkable`)
    assert.equal(w.paid(p), false, `pin ${id} must stay public`)
  }

  const stamp = pin('centralStationStamp')
  assert.ok(stamp, 'missing centralStationStamp pin')
  assert.equal(w.walkY(stamp.x, stamp.y, stamp.z, 0.3), 0)
  assert.equal(w.paid(stamp), true, 'centralStationStamp must sit inside Central Gate paid hall')

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['travelServiceCenter', 'centralMidori'],
    ['centralMidori', 'centralCrosta'],
    ['centralGate', 'centralMidori'],
    ['centralCrosta', 'centralCourtHorai'],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `missing public route ${fromId} -> ${toId}`)
    for (const pt of path) assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} entered paid zone`)
  }

  // Verify rendered Central Service Core art carries key 2026 signage
  resetArt()
  installCanvasMock()
  paintedTexts.length = 0
  const scene = new T.Scene()
  centralServiceHall(scene)
  const text = paintedTexts.join('\n')
  assert.ok(text.includes('みどりの窓口'), 'missing Midori-no-Madoguchi signage')
  assert.ok(text.includes('Crosta'), 'missing Crosta Osaka signage')
  assert.ok(text.includes('駅スタンプ'), 'missing Central Gate Paid Hall station stamp signage')
})

test('Phase 2 Central Court / Entree Marche & East 7 m Passage: E-W/N-S walk-through, zero forbidden tenants, public routing', async (t) => {
  // E-W walk-through spine (x from 8 to 50 along z=19.6)
  for (let x = 8.0; x <= 50.0; x += 1.5) {
    assert.equal(w.walkY(x, 0, 19.6, 0.35), 0, `Central Court E-W spine blocked at x=${x}`)
    assert.equal(w.paid({ x, y: 0, z: 19.6 }), false)
  }
  // N-S walk-through spines (Entree Marche x=22.0 and Central Court Galleria x=33.4 from z=7 to z=36)
  for (const x of [22.0, 33.4]) {
    for (let z = 7.0; z <= 36.0; z += 1.5) {
      assert.equal(w.walkY(x, 0, z, 0.35), 0, `Central Court N-S spine x=${x} blocked at z=${z}`)
      assert.equal(w.paid({ x, y: 0, z }), false)
    }
  }
  // Activated East 7 m Passage (x=49.5 along z in [-56, 44])
  assert.equal(EAST_PASSAGE_BOUNDS.x1 - EAST_PASSAGE_BOUNDS.x0, 7)
  for (let z = -56.0; z <= 44.0; z += 2.0) {
    assert.equal(w.walkY(49.5, 0, z, 0.35), 0, `East 7 m passage blocked at z=${z}`)
    assert.equal(w.paid({ x: 49.5, y: 0, z }), false)
  }

  const horai = pin('centralCourtHorai')
  assert.ok(horai, 'missing centralCourtHorai pin')
  assert.ok(
    horai.x >= COURT_BOUNDS.x0 &&
      horai.x <= COURT_BOUNDS.x1 &&
      horai.z >= COURT_BOUNDS.z0 &&
      horai.z <= COURT_BOUNDS.z1,
  )
  assert.equal(w.walkY(horai.x, 0, horai.z, 0.3), 0)
  assert.equal(w.paid(horai), false)

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['entreMarche', 'centralCourtHorai'],
    ['centralCourtHorai', 'midosujiGate'],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `missing route ${fromId} -> ${toId}`)
    for (const pt of path) assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} entered paid zone`)
  }

  // Strictly verify 0 forbidden Manneken / Eki Maru Sweets inside Central Court / Entree Marche
  resetArt()
  installCanvasMock()
  paintedTexts.length = 0
  const scene = new T.Scene()
  centralCourtArcades(scene)
  const courtText = paintedTexts.join('\n')
  assert.ok(
    courtText.includes('551') && courtText.includes('HORAI'),
    'missing 551 Horai inside Central Court',
  )
  assert.ok(courtText.includes('アントレマルシェ') || courtText.includes('Entrée Marché'), 'missing Entree Marche signage')
  assert.equal(/マネケン|Manneken/i.test(courtText), false, 'forbidden マネケン / Manneken found in Central Court')
  assert.equal(
    /エキマルスイーツ|Eki\s*Maru\s*Sweets/i.test(courtText),
    false,
    'forbidden エキマルスイーツ found in Central Court (belongs in Sakurabashi Paid Hall)',
  )
})

test('Phase 2 Eki Marche Osaka 1F: 50 verified 2026 tenants, walk-through BIO-RAL & Hiroba, relocated SW Eki Donki, strictly public routing', async (t) => {
  assert.equal(ekiMarcheTenants.length, 50, `expected 50 verified 2026 Eki Marche tenants, got ${ekiMarcheTenants.length}`)
  const codes = new Set(ekiMarcheTenants.map((u) => u.code))
  assert.equal(codes.size, 50, 'duplicate Eki Marche tenant codes')
  for (const required of ['R01', 'R12', 'R15', 'R16', 'R24', 'F01', 'F02', 'F17', 'G01', 'G02', 'S04']) {
    assert.ok(codes.has(required), `missing required 2026 tenant ${required}`)
  }

  // Verify relocated SW Eki Donki & Starbucks sit inside SW Eki Marche (not old sakura x=-141..-135)
  const donkiUnit = ekiMarcheTenants.find((u) => u.code === 'G01')
  const sbuxUnit = ekiMarcheTenants.find((u) => u.code === 'R01')
  assert.ok(donkiUnit.x0 >= -82 && donkiUnit.x1 <= -75 && donkiUnit.z0 >= 5, 'G01 Eki Donki must be in SW Eki Marche')
  assert.ok(sbuxUnit.x0 >= -82 && sbuxUnit.x1 <= -74 && sbuxUnit.z0 >= 30, 'R01 Starbucks must be in SW Eki Marche')

  // Verify walk-through dual aisles inside F17 BIO-RAL and main Eki Marche streets
  for (const x of [-62.4, -58.2]) {
    for (let z = 11.5; z <= 24.5; z += 1.5) {
      assert.equal(w.walkY(x, 0, z, 0.35), 0, `BIO-RAL aisle x=${x} blocked at z=${z}`)
      assert.equal(w.paid({ x, y: 0, z }), false)
    }
  }
  for (const x of [-75.3, -66.3]) {
    for (let z = -55.0; z <= 26.0; z += 2.0) {
      assert.equal(w.walkY(x, 0, z, 0.35), 0, `Eki Marche N-S street x=${x} blocked at z=${z}`)
      assert.equal(w.paid({ x, y: 0, z }), false)
    }
  }

  for (const id of ['ekiMaruHiroba', 'ekiMarcheBioral', 'ekiDonki', 'ekiMarche']) {
    const p = pin(id)
    assert.ok(p, `missing pin ${id}`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.3), 0, `pin ${id} not walkable`)
    assert.equal(w.paid(p), false, `pin ${id} must stay strictly public`)
  }

  // Strictly public routes inside Eki Marche & to Central / Sakurabashi must NEVER cross x=-48 into JR paid zone
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['ekiMaruHiroba', 'ekiMarcheBioral'],
    ['ekiMarcheBioral', 'ekiDonki'],
    ['ekiDonki', 'sakurabashiGate'],
    ['ekiMaruHiroba', 'centralGate'],
    ['centralMidori', 'ekiMarcheBioral'],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `missing public route ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} leaked into paid zone at ${JSON.stringify(pt)}`)
    }
  }

  // Verify M2 Sakurabashi cross-passage clears ekiMarcheArt ceiling & fixtures (zero poke-through)
  installCanvasMock()
  const scene = new T.Scene()
  ekiMarcheArt(scene)
  scene.updateMatrixWorld(true)
  for (const h of [0.28, 0.67, 1.62]) {
    const ray = new T.Raycaster(new T.Vector3(-97, 3 + h, 27.36), new T.Vector3(1, 0, 0), 0, 54)
    const hit = ray.intersectObject(scene, true)[0]
    assert.equal(hit, undefined, `ekiMarcheArt intruded into Sakurabashi M2 cross-passage at ${JSON.stringify(hit?.point)}`)
  }
})

test('Phase 2 Eki Marche Gate (IC-only 8 lanes) & Sakurabashi Paid Hall (Eki Maru Sweets)', async (t) => {
  const ekiGate = w.gates.find((g) => g.name === 'エキマルシェ大阪口')
  assert.ok(ekiGate, 'missing Eki Marche Osaka Gate')
  assert.equal(jrIcLanes(ekiGate).length, 8, 'Eki Marche Gate must have all 8 lanes IC-only')

  // Sakurabashi Paid Hall layout & verified Eki Maru Sweets Osaka inside paid zone
  assert.equal(sakuraPaidColumns.length, 6)
  assert.equal(sakuraPaidBenches.length, 3)
  const sweets = pin('ekiMaruSweets')
  assert.ok(sweets, 'missing ekiMaruSweets pin')
  assert.ok(sweets.x > -122 && sweets.x < -82 && sweets.z > -60 && sweets.z < 37)
  assert.equal(w.walkY(sweets.x, 0, sweets.z, 0.3), 0)
  assert.equal(w.paid(sweets), true, 'ekiMaruSweets must reside inside Sakurabashi Gate paid hall')

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)

  // Paid-to-Eki-Marche route crosses fare boundary exactly once
  const paidToEki = guide(pin('ekiMaruHiroba'))(pin('centralStationStamp'))
  assert.ok(paidToEki.length >= 2, 'missing paid -> Eki Marche route')
  assert.equal(gateCrossings(paidToEki), 1, 'paid -> Eki Marche route must cross fare gate exactly once')

  // Paid-to-paid routing between platforms / Central Paid Hall / Sakurabashi Paid Hall never leaves JR paid zone
  for (const [fromId, toId] of [
    ['track1', 'ekiMaruSweets'],
    ['centralStationStamp', 'ekiMaruSweets'],
    ['ekiMaruSweets', 'track7'],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `missing paid route ${fromId} -> ${toId}`)
    assert.equal(gateCrossings(path), 0, `paid route ${fromId} -> ${toId} must not re-gate`)
    for (const pt of path) assert.equal(w.paid(pt), true, `paid route ${fromId} -> ${toId} left paid zone`)
  }
})

test('Phase 2 4K Survey Spots: all 13 spots exist, are walkable, and pass full shoulder-camera sightline audit', async (t) => {
  assert.equal(PHASE2_SURVEY_SPOTS.length, 13)
  const spots = PHASE2_SURVEY_SPOTS.map((name) => {
    const spot = surveySpots.find((s) => s[0] === name)
    assert.ok(spot, `missing Phase 2 survey spot ${name}`)
    const [, x, y, z] = spot
    assert.equal(w.walkY(x, y, z, 0.25), y, `Phase 2 survey spot ${name} (${x}, ${y}, ${z}) is not walkable`)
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
  assert.deepEqual(blocked, [], `Phase 2 survey spot sightline obstructions: ${JSON.stringify(blocked)}`)
})
