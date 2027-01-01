import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { cameraClip } from '../../../src/core/cameraClip.ts'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftFloor, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { atDestination, rampArrows, routeSummary } from '../../../src/core/map.ts'
import { across, beltLanding, contains, inArrival, localPoint, rampPoint } from '../../../src/core/world.ts'
import {
  CROST_AISLE,
  crostEntrances,
  sakuraLanding,
  SAKURA_HANGING_FLAGS,
  SAKURA_SHOWCASE_BAYS,
  SAKURA_SHOWCASE_BAY_W,
  crostMeetingPoints,
  crostPlan,
  crostStaff,
  crostTenants,
} from '../../../src/stations/osaka/districts/underground/crostLayout.ts'
import {
  southGateLiftU,
  southGateLiftUPlan,
} from '../../../src/stations/osaka/lifts/southGateLiftULayout.ts'
import {
  PILLAR_SHEET_H,
  PILLAR_SHEET_W,
  fountainBoySpec,
  umestTenants,
  viaductCrosswalkSouth,
  westGateMeetingPoints,
  westGatePlan,
  westGateStaff,
  westPillarSheets,
} from '../../../src/stations/osaka/station/westGateLayout.ts'
import {
  atriumSprinklerPiers,
  escalator62,
  escalator62Spec,
  faceRecognitionGates,
  historyGalleryPanels,
  lucua1100West2fEntry,
  mannekenCounter,
  menyaOsakaCutSpec,
  midoSouthDetailsPlan,
  midoSouthMeetingPoints,
  midoSouthStaff,
  oVisionRearTwinSheets,
  southGateBigSheet,
} from '../../../src/stations/osaka/station/midoSouthDetailsLayout.ts'
import { stationLeases } from '../../../src/stations/osaka/station/stationLeases.ts'
import { surveySpots } from '../../../src/stations/osaka/surveySpots.ts'
import { glassDisc, lobbyDoors } from '../../../src/stations/osaka/districts/west/inogateLayout.ts'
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
const { crostArt } = await import('../../../src/stations/osaka/districts/underground/crostArt.ts')
const { umestWestArt } = await import('../../../src/stations/osaka/station/umestWestArt.ts')
const { westGateDetail } = await import('../../../src/stations/osaka/station/westGateDetail.ts')
const { midoSouthDetailsArt } = await import('../../../src/stations/osaka/station/midoSouthDetailsArt.ts')
const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
const { waterCurtain } = await import('../../../src/stations/osaka/station/waterCurtain.ts')
const { stationLifts } = await import('../../../src/stations/osaka/lifts/jrLiftArt.ts')

const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

function findLedCanvas(group, width, height) {
  let found
  group.traverse((o) => {
    if (found || !o.isMesh) return
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of mats) {
      const img = m?.map?.image
      if (img && img.width === width && img.height === height && Array.isArray(img.texts)) {
        found = img
        return
      }
    }
  })
  return found
}

const rayCam = new T.PerspectiveCamera()
rayCam.updateMatrixWorld(true)

function raycast(scene, origin, dir, far = 20) {
  scene.updateMatrixWorld(true)
  const rc = new T.Raycaster(
    new T.Vector3(...origin),
    new T.Vector3(...dir).normalize(),
    0.01,
    far,
  )
  rc.camera = rayCam
  return rc.intersectObject(scene, true).filter((h) => {
    if (h.object.isSprite) return false
    let cur = h.object
    while (cur) {
      if (!cur.visible) return false
      cur = cur.parent
    }
    return true
  })
}

const PHASE3_SURVEY_SPOTS = [
  'crost-67-from-central',
  'crost-67-from-b1',
  'crost-68-from-west',
  'crost-68-from-b1',
  'crost-69-from-east',
  'crost-69-from-b1',
  'sakura-public-steps',
  'sakura-public-belt',
  'sakura-taxi-steps',
  'crost-matsukiyo-entry',
  'crost-matsukiyo-aisle',
  'crost-matsukiyo-return',
  'umest-akafuku-counter',
  'crost-esc67-southgate',
  'daimaru-b1-central-south',
  'crost-east-anker-aed',
  'crost-west-matsukiyo-esc68',
  'sakurabashi-avenue-wall',
  'west-gate-fountain-boy',
  'west-gate-umest-north',
  'west-paid-hall-restrooms',
  'west-paid-hall-exit',
  'umest-viaduct-crosswalk',
  'umest-terracotta-arcade',
  'mido-menya-2025',
  'mido-manneken-south',
  'south-gate-led-bigsheet',
  'south-waterclock-history',
  'face-gate-3f-bridge',
  'atrium-2f-lucua1100-west',
  'southgate-2f-lift-u-esc62',
  'north-hall-1f-soffit',
]

test('Phase 3 Contracts: legacy umest/crost removed, 45 lifts, unique pins, zero CJK in en, walkable meeting points', () => {
  for (const removed of ['umest', 'crost']) {
    assert.equal(Object.hasOwn(stationLeases, removed), false, `legacy lease ${removed} must be removed`)
    assert.equal(
      w.obstacles.some((o) => o.directory === removed),
      false,
      `legacy monolith ${removed} must be removed from obstacles`,
    )
  }

  assert.ok(w.lifts.length >= 55, `expected >= 55 lifts, got ${w.lifts.length}`)
  assert.ok(w.lifts.includes(southGateLiftU), 'southGateLiftU must be registered in osakaLifts')

  const ids = new Set(w.places.map((p) => p.id))
  assert.equal(ids.size, w.places.length, 'duplicate place IDs detected')
  for (const p of [
    ...crostPlan.pins,
    ...westGatePlan.pins,
    ...midoSouthDetailsPlan.pins,
    ...southGateLiftUPlan.pins,
  ]) {
    assert.ok(pin(p.id), `missing integrated pin ${p.id}`)
    assert.doesNotMatch(p.name.en + ' ' + p.info.en, /\p{Script=Han}/u, `CJK found in en for ${p.id}`)
  }
  for (const id of ['umest', 'crost']) {
    const p = pin(id)
    assert.ok(p, `missing pin ${id}`)
    assert.doesNotMatch(p.name.en + ' ' + p.info.en, /\p{Script=Han}/u, `CJK found in en for ${id}`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.3), p.y, `pin ${id} not walkable`)
    assert.equal(w.paid(p), false, `pin ${id} must stay public`)
  }
  assert.ok(pin('umest').x < -200, 'umest pin must be relocated to JR West Gate')

  assert.ok(crostStaff.length >= 10)
  assert.ok(westGateStaff.length >= 4)
  assert.ok(midoSouthStaff.length >= 2)
  for (const mp of [...crostMeetingPoints, ...westGateMeetingPoints, ...midoSouthMeetingPoints]) {
    assert.equal(w.walkY(mp.x, mp.y, mp.z, 0.35), mp.y, `meeting point not walkable: ${JSON.stringify(mp)}`)
  }
})

test('CROST adjacent flights share one slab opening without a walkable strip over the well', () => {
  const [left, pair, right] = crostEntrances.find((e) => e.ref === 67).flights
  for (const [a, b] of [[left, pair], [pair, right], [sakuraLanding.steps, sakuraLanding.up]]) {
    const d = Math.sign(across(a, b.from.x, b.from.z))
    for (const t of [0.1, 0.5, 0.9]) {
      const l = rampPoint(a, a.length * t, d * a.w)
      const r = rampPoint(b, b.length * t, -d * b.w)
      const x = (l.x + r.x) / 2, z = (l.z + r.z) / 2
      assert.equal(w.walkY(x, 0, z), undefined)
      assert.equal(w.surfaceAt(x, 0, z), undefined)
    }
  }
})

test('Sakurabashi exit: descend west by steps, not against the single up escalator', async (t) => {
  const flights = crostPlan.ramps.filter((r) => r.from.x < -90)
  const up = flights.find((r) => r.direction === 1)
  const stairs = flights.find((r) => !r.moving && r.dx > 0.9)
  const outside = flights.find((r) => !r.moving && Math.abs(r.dz) > 0.9)
  assert.ok(up && stairs && outside, 'separate stair, one-way escalator and taxi-side stair')
  assert.ok(up.from.z > stairs.from.z)
  assert.deepEqual(rampArrows([up], 0, 6), [])
  assert.equal(rampArrows([up], -6, 6)[0].label, '↑')
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  const above = beltLanding(up, 1, true)
  const below = beltLanding(up, 1, false)
  const down = guide(below)(above)
  assert.ok(down.some((p) => p.y < -1 && p.y > -5 && Math.abs(p.z - stairs.from.z) < stairs.w))
  assert.ok(!down.some((p) => p.y < -1 && p.y > -5 && Math.abs(p.z - up.from.z) < up.w))
  const midway = rampPoint(up, up.length / 2)
  const forward = guide(above)(midway)
  assert.ok(forward.length > 1 && forward.every((p) => p.y >= midway.y))
  const back = guide(below)(midway)
  const exit = back.findIndex((p) => p.y === 0)
  assert.ok(exit > 0 && back.slice(0, exit).every((p) => p.y >= midway.y))
  assert.ok(back.slice(exit).some((p) => p.y < -1 && p.y > -5 && Math.abs(p.z - stairs.from.z) < stairs.w))
  assert.ok(guide(above)(below).some((p) => p.y < -1 && p.y > -5 && Math.abs(p.z - up.from.z) < up.w))
  for (const r of flights) assert.ok(!w.paid(r.from) && !w.paid(r.to))
})

test('CROST: stairways by shops 12/13 and 7/8, central escalators flanked by steps', async (t) => {
  const flights = [...crostPlan.ramps].sort((a, b) => a.from.x - b.from.x)
  const shop = (n) => crostTenants.find((s) => s.num === n)
  const gap = (n) => flights.filter((a) => a.from.x > shop(n + 1).x1 && a.from.x < shop(n).x0)
  assert.deepEqual(gap(12).map((a) => a.moving), [false])
  assert.deepEqual(gap(7).map((a) => a.moving), [false])
  const central = gap(10)
  assert.deepEqual(central.map((a) => a.moving), [false, true, false])
  assert.ok(central[1].paired)
  assert.ok(beltLanding(central[1], 1, false).x < beltLanding(central[1], -1, true).x)
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const r of [...gap(12), ...central, ...gap(7)]) {
    assert.ok(w.ramps.includes(r))
    assert.deepEqual([r.from.y, r.to.y], [-6, 0])
    const a = { ...rampPoint(r, -1.03), y: r.from.y }
    const b = { ...rampPoint(r, r.length + 1.03), y: r.to.y }
    for (const direction of [1, -1]) {
      const start = r.moving ? beltLanding(r, direction, false) : direction > 0 ? a : b
      const end = r.moving ? beltLanding(r, direction, true) : direction > 0 ? b : a
      for (const p of [start, end]) {
        assert.equal(w.walkY(p.x, p.y, p.z, 0.34), p.y)
        assert.equal(w.paid(p), false)
      }
      const path = guide(end)(start)
      assert.ok(path.length > 1)
      assert.ok(path.every((q) => !w.paid(q)))
      assert.ok(path.some((q) => q.y < -1 && q.y > -5 && Math.abs(q.x - r.from.x) < r.w))
    }
  }
})

test('Phase 3 CROST B1: three public approaches, CROST<->Daimaru B1 public link, 15 tenants & Sakurabashi Ave wall/flags', async (t) => {
  assert.deepEqual(crostEntrances.map((a) => a.ref), [68, 67, 69])
  assert.equal(crostTenants.length, 15)
  assert.equal(SAKURA_SHOWCASE_BAYS, 7)
  assert.ok(Math.abs(SAKURA_SHOWCASE_BAYS * SAKURA_SHOWCASE_BAY_W - 42.448) < 0.01)
  assert.equal(SAKURA_HANGING_FLAGS.length, 7)

  const tenantNames = crostTenants.map((u) => u.jp).join(' ')
  for (const required of ['マクドナルド', 'マツモトキヨシ', 'Anker', '八百富写真機店', 'SUIT SELECT', 'QB HOUSE']) {
    assert.ok(tenantNames.includes(required), `missing CROST tenant ${required}`)
  }

  for (const entrance of crostEntrances) {
    for (const r of entrance.flights) {
      assert.equal(w.paid(r.from), false)
      assert.equal(w.paid(r.to), false)
    }
  }

  // Walk from the realigned shop aisle all the way through the south connector.
  for (let z = CROST_AISLE; z <= 78; z += 0.4) {
    assert.equal(w.walkY(4.6, -6, z, 0.35), -6, `CROST-Daimaru east boulevard blocked at z=${z}`)
    assert.equal(w.paid({ x: 4.6, y: -6, z }), false)
  }

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['crost', 'daimaruB1'],
    ['daimaruB1', 'crostSouthConnector'],
    ['crostSouthConnector', 'sakurabashiAvenue'],
    ['sakurabashiGate', 'crost'],
    ['centralGate', 'daimaruB1'],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `missing public B1 route ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} leaked into paid zone`)
    }
  }

  // Verify crostArt renders zero DoubleSide signage and carries expected 2026 signage
  resetArt()
  installCanvasMock()
  paintedTexts.length = 0
  const scene = new T.Scene()
  const updateCrost = crostArt(scene)
  updateCrost({ x: 28, y: -6, z: CROST_AISLE })
  for (const y of [3.03, 3.21]) {
    assert.equal(raycast(scene, [-73.5, y, 41], [0, 0, 1], 3.3).length, 0,
      'CROST 68 sign must not rise into the M2 branch to platform 1')
  }
  assert.ok(raycast(scene, [-73.5, 2.42, 41], [0, 0, 1], 3.3).length, '68 sign under the deck')
  for (const z of [CROST_AISLE - 1.4, CROST_AISLE, CROST_AISLE + 1.6]) {
    assert.equal(raycast(scene, [28, -5.82, z], [1, 0, 0], 61).length, 0, 'clear floor to the diagonal passage')
  }
  let doubleSidedSigns = 0
  scene.traverse((o) => {
    if (o.isMesh && o.material?.map && o.material.side === T.DoubleSide) doubleSidedSigns++
  })
  assert.equal(doubleSidedSigns, 0, 'CROST / Sakurabashi Ave signage must never use DoubleSide')
  const text = paintedTexts.join('\n')
  assert.ok(text.includes('Anker'), 'missing Anker Store signage')
  assert.ok(text.includes('AED'), 'missing CROST wall AED signage')
  assert.ok(text.includes('SOUTH GATE'), 'missing SOUTH GATE BUILDING connector frieze')
})

test('INOGATE has one Fountain Boy, a clear approach and an unobstructed Water Walk', () => {
  const { x, z, yaw, plaqueX, plaqueZ, plaqueSize } = fountainBoySpec
  assert.deepEqual([x, z, yaw], [-232.84, -73.17, -0.61])
  assert.deepEqual([glassDisc.x, glassDisc.z, glassDisc.yaw], [x, z, yaw])
  assert.equal(w.fixtures.filter(a => a.y === 0 && contains(a, x, z)).length, 1)
  assert.equal(w.walkY(-222, 0, -5, 0.4), 0)
  assert.equal(w.walkY(-219.1, 0, -5, 0.4), 0)
  for (const [u, v] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]])
    assert.equal(w.walkY(x + u, 0, z + v, 0.01), undefined)
  const distance = Math.hypot(plaqueX - x, plaqueZ - z)
  assert.ok(distance >= 2.45 && distance <= 2.6)
  assert.ok(Math.abs((plaqueX - x) * Math.cos(yaw) - (plaqueZ - z) * Math.sin(yaw)) < 1e-8)
  for (const u of [-0.5, -0.3, 0, 0.5]) for (const v of [-0.5, 0.5]) {
    const [X, Z] = localPoint(plaqueX, plaqueZ, yaw, u * plaqueSize, v * plaqueSize)
    assert.equal(w.walkY(X, 0, Z, 0.35), 0)
  }
  for (let i = 0; i <= 120; i++)
    assert.equal(w.walkY(-247 + 55.36 * i / 120, 0, -74.62 - 3.6 * i / 120, 0.35), 0)
  for (const [, end] of lobbyDoors.slice(0, -1)) assert.equal(w.walkY(end + 2, 0, -69.05, 0.35), 0)
  const front = pin('fountainBoy'), side = pin('westArt')
  assert.deepEqual([side.x, side.z], [-229.51, -71.22])
  assert.ok((front.x - x) * Math.sin(yaw) + (front.z - z) * Math.cos(yaw) > distance)
})

test('Phase 3 West Gate & Relocated UMEST: 101-103 & 201-205 unpaid, THE FOUNTAIN BOY, Paid Hall restrooms 87-89, 10 pillar sheets & crosswalk', async (t) => {
  assert.equal(umestTenants.length, 8)
  const codes = new Set(umestTenants.map((u) => u.code))
  for (const code of ['101', '102', '103', '201', '202', '203', '204', '205']) {
    assert.ok(codes.has(code), `missing UMEST tenant ${code}`)
  }
  assert.equal(westPillarSheets.length, 10)
  assert.equal(westPillarSheets.filter((s) => s.zone === 'paid').length, 6)
  assert.equal(westPillarSheets.filter((s) => s.zone === 'unpaid').length, 4)
  for (const s of westPillarSheets) {
    assert.ok(Math.abs(s.sheetW - PILLAR_SHEET_W) < 0.005)
    assert.ok(Math.abs(s.sheetH - PILLAR_SHEET_H) < 0.005)
  }

  // Hirohiko Araki THE FOUNTAIN BOY sphere blocks walkY while floor plaque & pin stay walkable/public
  assert.equal(w.walkY(fountainBoySpec.x, 0, fountainBoySpec.z, 0.1), undefined)
  const fb = pin('fountainBoy')
  assert.ok(fb && w.walkY(fb.x, 0, fb.z, 0.35) === 0 && w.paid(fb) === false)

  // UMEST North Wing (101-103) & Under-Viaduct Arcade (201-205, incl. 7-Eleven Heart-in) strictly unpaid
  for (const id of ['umest', 'umestWestNorth', 'umestUnderViaduct']) {
    const p = pin(id)
    assert.ok(p, `missing pin ${id}`)
    assert.equal(w.walkY(p.x, 0, p.z, 0.3), 0, `${id} not walkable`)
    assert.equal(w.paid(p), false, `${id} must stay strictly unpaid`)
  }
  // 201 7-Eleven Heart-in sidewalk corner outside x=-172 East Wall is strictly public
  assert.equal(w.walkY(-170.35, 0, 36.0, 0.3), 0)
  assert.equal(w.paid({ x: -170.35, y: 0, z: 36.0 }), false)

  // West-Sakurabashi under-viaduct crosswalk across Yotsubashi-suji is walkable & publicly routable
  const cwZ = (viaductCrosswalkSouth.z0 + viaductCrosswalkSouth.z1) / 2
  for (let x = -170; x <= -144; x += 2) {
    assert.equal(w.walkY(x, 0, cwZ, 0.35), 0, `West-Sakurabashi crosswalk blocked at x=${x}`)
    assert.equal(w.paid({ x, y: 0, z: cwZ }), false)
  }

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['westGate', 'fountainBoy'],
    ['fountainBoy', 'westArt'],
    ['umestWestNorth', 'umestUnderViaduct'],
    ['umestUnderViaduct', 'sakurabashiGate'],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `missing public route ${fromId} -> ${toId}`)
    for (const pt of path) assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} leaked into paid zone`)
  }

  // Verify rendered art for THE FOUNTAIN BOY, UMEST & West Gate Paid Hall
  resetArt()
  installCanvasMock()
  paintedTexts.length = 0
  const scene = new T.Scene()
  const u1 = umestWestArt(scene)
  const u2 = westGateDetail(scene)
  const { inogateArt } = await import('../../../src/stations/osaka/districts/west/inogate.ts')
  inogateArt(scene)
  scene.updateMatrixWorld()
  const glazing = scene.getObjectsByProperty('name', 'THE FOUNTAIN BOY Ø1.98m stained glass')
  assert.equal(glazing.length, 1)
  assert.equal(scene.getObjectsByProperty('name', 'West Gate glass').length, 1)
  const { plaqueX, plaqueZ, yaw } = fountainBoySpec
  const forward = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw))
  assert.ok(glazing[0].getWorldDirection(new T.Vector3()).distanceTo(forward) < 1e-6)
  const transform = scene.getObjectByName('THE FOUNTAIN BOY floor plaque').matrixWorld
  assert.ok(new T.Vector3(0, 1, 0).transformDirection(transform).dot(forward) < -0.999)
  assert.ok(new T.Vector3().setFromMatrixPosition(transform).distanceTo(new T.Vector3(plaqueX, 0.016, plaqueZ)) < 0.001)
  u1({ x: -215, y: 0, z: -5 })
  u2({ x: -190, y: 0, z: -20 })
  const text = paintedTexts.join('\n')
  assert.ok(text.includes('FOUNTAIN BOY'), 'missing THE FOUNTAIN BOY plaque/art text')
  assert.ok(text.includes('UMEST'), 'missing UMEST signage')
  assert.ok(text.includes('西出口') || text.includes('West Exit'), 'missing West Exit signage')
})

const westCareIds = [
  'westPaidRestrooms', 'westPaidMen', 'westPaidWomen', 'westPaidAccessibleNorth', 'westPaidAccessibleSouth',
  'westPaidBabyCare', 'westPaidChanging', 'westPaidNursingNorth', 'westPaidNursingSouth',
]

test('West care: enter either side of the directory, turn into the wash areas or nursery, and exit the other side', () => {
  resetArt()
  installCanvasMock()
  paintedTexts.length = 0
  const scene = new T.Scene()
  westGateDetail(scene)({ x: -180, y: 0, z: -25.5 })
  function walk(...points) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1], [X, Z] = points[i]
      const d = Math.hypot(X - x, Z - z)
      for (let j = 0; j <= Math.ceil(d * 10); j++) {
        const f = j / Math.ceil(d * 10)
        const p = { x: x + f * (X - x), y: 0, z: z + f * (Z - z) }
        assert.equal(w.walkY(p.x, p.y, p.z, 0.38), 0, 'blocked ' + JSON.stringify(p))
        assert.ok(w.paid(p))
      }
      for (const y of [0.25, 1.55]) {
        assert.equal(raycast(scene, [x, y, z], [X - x, 0, Z - z], d).length, 0, 'art blocks ' + points[i])
      }
    }
  }
  walk([-185, -28.5], [-179.24, -28.5], [-179.24, -22.5], [-185, -22.5])
  walk([-180.5, -28.5], [-180.5, -30.4], [-175.35, -30.4], [-175.35, -26.4])
  walk([-179.24, -22.5], [-179.24, -20.6], [-175.35, -20.6], [-175.35, -24.6])
  walk([-179.24, -25.5], [-182, -25.5], [-182, -26.4])
  walk([-182, -25.5], [-182, -24.8], [-180.96, -24.8])
  for (const text of ['お手洗いご案内図', 'ベビーケアルーム', '授乳室', 'バリアフリートイレ'])
    assert.ok(paintedTexts.some((s) => s.includes(text)), text)
  const top = (x, z) => raycast(scene, [x, 1.5, z], [0, -1, 0], 1.5)[0]?.point.y
  for (const [firstX, z, count] of [[-182.1, -31.51, 4], [-182.1, -19.68, 4], [-177.67, -21.23, 2]]) {
    for (let i = 0; i < count; i++) {
      const x = firstX + i * 0.9
      const rim = top(x + 0.245, z), bowl = top(x + 0.09, z)
      assert.ok(rim > 0.75 && bowl > 0.58 && bowl < rim - 0.06, 'missing recessed basin ' + [x, z])
    }
  }
  for (const [x, z, dx, dz, far] of [
    [-185, -25.5, 1, 0, 1.2], [-175.35, -26.4, 0, 1, 1], [-175.35, -24.6, 0, -1, 1],
    ...[-27.25, -23.75].map((z) => [-179.24, z, 1, 0, 1.3]),
    ...[-26.4, -24.8].map((z) => [-182, z, -1, 0, 1]),
  ]) assert.ok(raycast(scene, [x, 1.5, z], [dx, 0, dz], far).length, 'missing wall or door at ' + [x, z])
})

test('West care: only the correct side of each doorway or counter counts as arrival', () => {
  const places = westCareIds.map(pin)
  for (const [i, dest] of places.entries()) {
    assert.ok(dest?.arrival?.length && w.paid(dest), westCareIds[i])
    assert.equal(w.zone(dest), dest)
    assert.equal(w.walkY(dest.x, 0, dest.z, 0.38), 0, dest.id)
    assert.deepEqual(places.filter((q) => atDestination(w, dest, q)).map((q) => q.id), [dest.id])
    for (const q of [{ ...dest, y: 6 }, { x: -184.5, y: 0, z: dest.z }, { x: -170.4, y: 0, z: dest.z }]) {
      assert.equal(atDestination(w, q, dest), false)
      assert.notEqual(w.zone(q), dest)
    }
  }
  // Walking down the middle of the gallery does not visit either sliding door.
  for (const z of [-27.25, -25.5, -23.75]) {
    const q = { x: -179.24, y: 0, z }
    assert.deepEqual(places.filter((p) => atDestination(w, q, p)).map((p) => p.id), ['westPaidRestrooms'])
    assert.equal(w.zone(q), pin('westPaidRestrooms'))
  }
  for (const [x, z] of [[-181.3, -26.4], [-182, -25.5], [-181.3, -24.75]]) {
    const q = { x, y: 0, z }
    assert.equal(w.zone(q), pin(z === -24.75 ? 'westPaidChanging' : 'westPaidBabyCare'))
    assert.equal(atDestination(w, q, pin('westPaidRestrooms')), false)
  }
  for (const [x, z] of [
    [-183.4, -26.4], [-183.4, -24.8], [-181, -23.8], [-181, -31.6], [-181, -19.4],
    [-177.2, -27.25], [-177.2, -23.75], [-177.2, -25.5], [-175.35, -25.5], [-173, -28], [-173, -22],
  ]) {
    assert.equal(w.walkY(x, 0, z), undefined, 'private room, partition or fixture ' + [x, z])
    assert.ok(places.every((p) => !inArrival({ x, y: 0, z }, p.arrival)), 'arrival in solid ' + [x, z])
  }
})

test('West care routes: one ticket crossing from Atrium, none between the two paid lift approaches', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  const passage = pin('westPaidRestrooms')
  for (const [from, to] of [[w.start, passage], [passage, w.start]]) {
    const path = guide(to)(from)
    assert.equal(routeSummary(w, path).gateCrossings, 1)
  }
  for (const id of westCareIds) {
    const p = pin(id)
    assert.ok(p, 'missing destination ' + id)
    const enter = guide(p)(pin('westLift9')), leave = guide(pin('westLift7'))(p)
    assert.ok(enter.length > 1 && leave.length > 1, id)
    assert.ok(atDestination(w, enter.at(-1), p), id)
    assert.ok([...enter, ...leave].every((q) => q.y === 0 && w.paid(q)), id)
  }
})

test('Phase 3 Midosuji, South Gate, Face Gates, 2F Atrium, Lift U, Escalator #62 & 1F North Soffit', async (t) => {
  // 1. Walk-in 2025 Menya Osaka standing interior (paid) & outside Midosuji South Manneken (public)
  const menyaPin = pin('menyaOsaka')
  assert.ok(menyaPin && w.paid(menyaPin) === true && w.walkY(menyaPin.x, 0, menyaPin.z, 0.3) === 0)
  // Step straight inside open Menya doorway into standing dining room (u=0, v=-1.6)
  const [mx, mz] = localPoint(
    menyaOsakaCutSpec.center.x,
    menyaOsakaCutSpec.center.z,
    menyaOsakaCutSpec.center.yaw,
    0,
    -1.6,
  )
  assert.equal(w.walkY(mx, 0, mz, 0.25), 0, 'Menya Osaka standing dining interior must be walkable')
  assert.equal(w.paid({ x: mx, y: 0, z: mz }), true)
  const [kbx, kbz] = localPoint(
    menyaOsakaCutSpec.center.x,
    menyaOsakaCutSpec.center.z,
    menyaOsakaCutSpec.center.yaw,
    0,
    -4.05,
  )
  assert.equal(w.walkY(kbx, 0, kbz, 0.1), undefined, 'Menya Osaka rear kitchen counter must stay solid')

  const manPin = pin('mannekenOsaka')
  assert.ok(manPin && w.paid(manPin) === false && w.walkY(manPin.x, 0, manPin.z, 0.3) === 0)
  assert.equal(w.walkY(mannekenCounter.x, 0, mannekenCounter.z, 0.1), undefined)

  // 2. South Gate Big Sheet, History Gallery (5 gens), 2026 Face Gates (2), 2F Atrium (4 sprinklers, 2 rear sheets, LUCUA 1100 West)
  assert.equal(southGateBigSheet.sheetW, 6.4)
  assert.equal(southGateBigSheet.sheetH, 1.8)
  assert.equal(historyGalleryPanels.length, 5)
  assert.equal(faceRecognitionGates.length, 2)
  assert.equal(atriumSprinklerPiers.length, 4)
  assert.equal(oVisionRearTwinSheets.length, 2)
  for (const sp of atriumSprinklerPiers) {
    assert.equal(w.walkY(sp.x, 6, sp.z, 0.05), undefined, `sprinkler pier ${sp.id} must block walkY`)
  }
  const lwPin = pin('lucua1100West2f')
  assert.ok(lwPin && lwPin.y === 6 && w.walkY(lwPin.x, 6, lwPin.z, 0.3) === 6 && w.paid(lwPin) === false)
  assert.equal(
    w.walkY((lucua1100West2fEntry.x0 + lucua1100West2fEntry.x1) / 2, 6, lucua1100West2fEntry.z, 0.05),
    undefined,
  )

  // 3. South Gate 3-panel live JR LED board + Water Clock bronze plaque + 1F North Hall soffit + Face Gates art
  resetArt()
  installCanvasMock()
  paintedTexts.length = 0
  const scene = new T.Scene()
  const tickHalls = halls(scene)
  waterCurtain(scene)
  tickHalls(0, { x: -3, y: 0, z: 39 })
  const [west, middle] = crostEntrances.find((v) => v.ref === 67).flights
  assert.equal(raycast(scene, [middle.to.x + 0.13, 0.5, middle.to.z + 4.5], [0, -1, 0], 1).length, 0,
    'no strip of floating tactile paving above the CROST escalators')
  assert.ok(raycast(scene, [west.to.x, 0.5, west.to.z - 1.04], [0, -1, 0], 1).some((h) => h.point.y > 0.03),
    'the central guide must reach a fixed staircase')
  tickHalls(0, { x: 79, y: 0, z: 50 })
  const southGateGroup = scene.getObjectByName('JR South Gate')
  assert.ok(southGateGroup, 'missing JR South Gate group')
  const southBoards = new Set()
  southGateGroup.traverse((o) => {
    if (o.material?.name === 'JR departures') southBoards.add(o.material.map)
  })
  assert.equal(southBoards.size, 3, `expected 3 live LED departure panels at South Gate, got ${southBoards.size}`)

  const plaqueGroup = scene.getObjectByName('South Gate water clock plaque')
  assert.ok(plaqueGroup, 'missing sibling South Gate water clock plaque group')

  const midoArtScene = new T.Scene()
  const updateMido = midoSouthDetailsArt(midoArtScene)
  updateMido({ x: 80, y: 0, z: 50 })
  updateMido({ x: 1.5, y: 12, z: 0.81 })
  updateMido({ x: -184, y: -6, z: -169 })
  const allText = paintedTexts.join('\n')
  assert.ok(allText.includes('Manneken') || allText.includes('マネケン'), 'missing Manneken signage')
  assert.ok(allText.includes('顔認証'), 'missing 2026 Face-Recognition Gate signage')
  assert.ok(allText.includes('水の時計'), 'missing Water Clock bronze plaque text')
  assert.ok(allText.includes('HISTORY'), 'missing Osaka Station History Gallery text')
  assert.ok(allText.includes('LUCUA'), 'missing LUCUA 1100 2F West signage')

  tickHalls(0, { x: -229, y: 0, z: -5 })
  for (const y of [1.2, 1.64, 3.55])
    assert.equal(raycast(scene, [-231, y, -5], [-1, 0, 0], 2).length, 0, 'open west colonnade')
  for (const y of [0.12, 0.75, 1.15, 3.85])
    assert.ok(raycast(scene, [-231, y, -5], [-1, 0, 0], 2).length, 'west guard or beam at ' + y)

  tickHalls(0, { x: -160, y: 0, z: 44 })
  assert.ok(raycast(scene, [-160, 1.5, 43], [0, 1, 0], 3).length, 'viaduct')
  assert.equal(raycast(scene, [-160, 1.5, 53], [0, 1, 0], 4).length, 0, 'open Yotsubashi crossing')
  tickHalls(0, { x: 133, y: 0, z: -81 })
  for (const x of [110, 133, 145]) {
    const lid = raycast(scene, [x, 4.7, -81], [0, 1, 0], 1.13)
    assert.ok(lid.some(h => h.point.y > 5.4 && h.point.y < 5.83), 'Carillon underside ' + x)
  }
  const bus = raycast(scene, [110, 4.7, -84], [0, 1, 0], 1)
  assert.ok(bus.some(h => h.point.y > 5.25 && h.point.y < 5.54), 'lower bus canopy')
  assert.equal(raycast(scene, [147.8, 4.7, -76.5], [0, 1, 0], 1.13).length, 0)

  const signs = scene.getObjectByName('1F North Hall West Wayfinding Signs')
  for (const x of [-172, -143.5, -112, -71.7]) {
    tickHalls(0, { x, y: 0, z: -66.2 })
    for (const side of [1, -1]) {
      const face = raycast(signs, [x + side, 3.15, -66.2], [-side, 0, 0], 1)[0]
      const text = face.object.material.userData.signMeta.texts.join(' ')
      for (const word of side > 0 ? ['West Gate', 'Umekita', 'INOGATE'] : ['Central Gate', 'LUCUA', 'Eki Marché'])
        assert.ok(text.includes(word), x + ' ' + text)
    }
    assert.equal(raycast(signs, [x + 1, 2.75, -66.2], [-1, 0, 0], 2).length, 0)
  }
  // Yotsubashi-suji 4 traffic lanes (-169..-146.1) stay clear of overhead wayfinding signs
  assert.equal(raycast(signs, [-147, 3.15, -66.2], [-1, 0, 0], 20).length, 0, 'northHallWestSigns must not overhang Yotsubashi-suji traffic lanes')

  // 1F North Hall closed porcelain soffit check (raycast upward at west & east North Hall)
  for (const [x, z] of [
    [-120, -66],
    [-60, -70],
    [130, -70],
    [-56, 54],
    [-6, 56],
  ]) {
    tickHalls(0, { x, y: 0, z })
    const hits = raycast(scene, [x, 1.5, z], [0, 1, 0], 4.0)
    assert.ok(
      hits.some((h) => h.point.y > 3.6 && h.point.y < 4.3),
      `1F North Hall soffit missing above (${x}, ${z})`,
    )
  }

  // 4. Direct 2F <-> B1 Escalator #62 (rise = 12 m, public, 1F floor cut inside glass enclosure)
  assert.equal(escalator62.from.y, -6)
  assert.equal(escalator62.to.y, 6)
  assert.equal(w.ramps.includes(escalator62), true)
  const esc62Pin = pin('southGateEsc62')
  assert.ok(esc62Pin && esc62Pin.y === 6 && w.walkY(esc62Pin.x, 6, esc62Pin.z, 0.3) === 6 && w.paid(esc62Pin) === false)
  // 1F floor inside #62 glass enclosure is cut/unwalkable, while 1F plaza walkways around it stay walkable
  assert.equal(w.walkY(escalator62Spec.x, 0, escalator62Spec.groundEnclosure.z, 0.1), undefined)
  assert.equal(w.walkY(escalator62Spec.x - 3.2, 0, escalator62Spec.groundEnclosure.z, 0.35), 0)
  assert.equal(w.walkY(escalator62Spec.x + 3.2, 0, escalator62Spec.groundEnclosure.z, 0.35), 0)

  // 5. Public Lift U (southGateLiftU): B1/1F/2F live idle LED, closed-side call rejection, routes & controller rides
  const liftScene = new T.Scene()
  const tickLifts = stationLifts(liftScene)
  const liftUPortal1 = liftScene.getObjectByName('South Gate Plaza lift 1F')
  assert.ok(liftUPortal1, 'missing South Gate Plaza lift 1F portal')
  const liftULed = findLedCanvas(liftUPortal1, 280, 114)
  assert.ok(liftULed, 'missing 280x114 LED canvas for southGateLiftUArt')
  for (let i = southGateLiftU.levels.length - 1; i >= 0; i--) {
    const y = southGateLiftU.levels[i]
    const expected = liftFloor(southGateLiftU.numbers[i])
    tickLifts(0, landing(southGateLiftU, y), undefined)
    assert.equal(liftULed.texts.at(-1), expected, `Lift U idle LED at y=${y} expected ${expected}`)
  }

  for (const [idx, y] of southGateLiftU.levels.entries()) {
    const openSide = southGateLiftU.shaft.sides[idx]
    const p = landing(southGateLiftU, y)
    assert.equal(w.paid(p), false, `Lift U y=${y} must stay public`)
    assert.equal(w.walkY(p.x, y, p.z, 0.45), y, `Lift U landing y=${y} not walkable`)
    assert.equal(w.walkY(southGateLiftU.x, y, southGateLiftU.z), undefined, `Lift U shaft y=${y} must block walkY`)
    assert.equal(liftAt(w, p), southGateLiftU)
    assert.equal(w.zone(p)?.id, southGateLiftUPlan.pins.find((q) => q.y === y)?.id)

    for (const [u, v] of [
      [0, -openSide * 2.4], // rear closed glass (+X east)
      [-2.3, 0], // closed glass side
      [2.3, 0], // closed glass side
    ]) {
      const [bx, bz] = localPoint(southGateLiftU.x, southGateLiftU.z, southGateLiftU.shaft.yaw, u, v)
      assert.equal(liftAt(w, { x: bx, y, z: bz }), undefined, `closed side (${u},${v}) on y=${y} summoned Lift U`)
    }
  }

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['southGatePlazaLiftB1', 'southGatePlazaLift2'],
    ['southGatePlazaLift2', 'southGatePlazaLiftB1'],
    ['southGatePlazaLift1', 'southGatePlazaLiftB1'],
    ['southGateEsc62', 'southGatePlazaLiftB1'],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `missing public route ${fromId} -> ${toId}`)
    for (const pt of path) assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} leaked into paid zone`)
  }
  const liftPath = guide(pin('southGatePlazaLift2'))(pin('southGatePlazaLift1'))
  assert.ok(
    liftPath.slice(1).some((p, i) => liftStep(w, liftPath[i], p)?.lift === southGateLiftU),
    'expected 1F -> 2F route between Lift U pins to ride southGateLiftU',
  )

  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  for (const [from, to] of [
    [-6, 0],
    [0, 6],
    [6, -6],
  ]) {
    const start = landing(southGateLiftU, from)
    c.warp(start.x, start.y, start.z, Math.PI / 2)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(18), false)
    assert.ok(c.takeLift(to), `Lift U failed ${from} -> ${to}`)
    for (let i = 0; i < 960 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined)
    assert.equal(c.p.y, to)
    assert.equal(w.paid(c.p), false)
    const end = landing(southGateLiftU, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.05)
    // Verify clean exit walk away from West-facing door (yaw = PI/2 walks -X)
    const out = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(out) > 0.5 && c.p.y === to, `Lift U exit walk blocked at y=${to}`)
  }
})

test('CROST, West Gate and Midosuji 4K spots exist, are walkable and pass shoulder-camera audit', async (t) => {
  assert.equal(new Set(PHASE3_SURVEY_SPOTS).size, 32)
  const spots = PHASE3_SURVEY_SPOTS.map((name) => {
    const spot = surveySpots.find((s) => s[0] === name)
    assert.ok(spot, `missing Phase 3 survey spot ${name}`)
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
