import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { cameraClip } from '../../../src/core/cameraClip.ts'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftFloor, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint } from '../../../src/core/world.ts'
import {
  CROST_ESCALATORS,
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
  westPaidRestroomSpec,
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

test('Phase 3 CROST B1: #67/#68/#69 escalators, 24.6 m CROST<->Daimaru B1 public link, 15 tenants & Sakurabashi Ave wall/flags', async (t) => {
  assert.equal(CROST_ESCALATORS.length, 3)
  assert.equal(crostTenants.length, 15)
  assert.equal(SAKURA_SHOWCASE_BAYS, 7)
  assert.ok(Math.abs(SAKURA_SHOWCASE_BAYS * SAKURA_SHOWCASE_BAY_W - 42.448) < 0.01)
  assert.equal(SAKURA_HANGING_FLAGS.length, 7)

  const tenantNames = crostTenants.map((u) => u.jp).join(' ')
  for (const required of ['マクドナルド', 'マツモトキヨシ', 'Anker', '八百富写真機店', 'SUIT SELECT', 'QB HOUSE']) {
    assert.ok(tenantNames.includes(required), `missing CROST tenant ${required}`)
  }

  // All 3 escalators (#68/#67/#69) are strictly public on both B1 and 1F
  for (const esc of CROST_ESCALATORS) {
    assert.equal(w.paid({ x: esc.from[0] - 1.5, y: -6, z: esc.from[1] }), false, `${esc.id} B1 must stay public`)
    assert.equal(w.paid({ x: esc.to[0] + 1.5, y: 0, z: esc.to[1] }), false, `${esc.id} 1F must stay public`)
  }

  // Verify 24.6 m gap between CROST (z=45) and Daimaru B1 (z=74) is continuously walkable & public
  for (let z = 45; z <= 78; z += 2) {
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
  updateCrost({ x: 0, y: -6, z: 45 })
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

  // West Gate Paid Hall freestanding restroom core (87-89) sits inside paid zone
  assert.equal(
    w.walkY((westPaidRestroomSpec.x0 + westPaidRestroomSpec.x1) / 2, 0, (westPaidRestroomSpec.z0 + westPaidRestroomSpec.z1) / 2, 0.1),
    undefined,
    'West Paid Hall restroom core must block walkY',
  )
  const wc = pin('westPaidRestrooms')
  assert.ok(wc && w.walkY(wc.x, 0, wc.z, 0.3) === 0 && w.paid(wc) === true)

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
  u1({ x: -215, y: 0, z: -5 })
  u2({ x: -190, y: 0, z: -20 })
  const text = paintedTexts.join('\n')
  assert.ok(text.includes('FOUNTAIN BOY'), 'missing THE FOUNTAIN BOY plaque/art text')
  assert.ok(text.includes('UMEST'), 'missing UMEST signage')
  assert.ok(text.includes('西出口') || text.includes('West Exit'), 'missing West Exit signage')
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

  // 1F North Hall closed porcelain soffit check (raycast upward at west & east North Hall)
  for (const [x, z] of [
    [-120, -66],
    [-60, -70],
    [130, -70],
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

test('Phase 3 4K Survey Spots: all 19 spots exist, are walkable, and pass full shoulder-camera sightline audit', async (t) => {
  assert.equal(PHASE3_SURVEY_SPOTS.length, 19)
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
