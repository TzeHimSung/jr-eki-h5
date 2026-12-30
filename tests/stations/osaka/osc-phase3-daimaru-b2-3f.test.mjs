import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { cameraClip } from '../../../src/core/cameraClip.ts'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftFloor, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { across, beltAt, beltCenter, beltLanding, localPoint, onRamp, rampPoint } from '../../../src/core/world.ts'
import {
  daimaruEastLift,
  daimaruInteriorLiftPlaces,
  daimaruInteriorLifts,
  daimaruInteriorLiftsPlan,
  daimaruShuttle34Lift,
  daimaruSouthExtLift,
} from '../../../src/stations/osaka/lifts/daimaruInteriorLiftsLayout.ts'
import {
  daimaruBasementMeetingPoints,
  daimaruBasementPlaces,
  daimaruBasementStaff,
} from '../../../src/stations/osaka/districts/south/daimaruBasementLayout.ts'
import {
  DAIMARU_1F_GRANVIA_MIN_X,
  daimaru1fFeatures,
  daimaruLowRamps,
  daimaruLowMeetingPoints,
  daimaruLowPlaces,
  daimaruLowStaff,
} from '../../../src/stations/osaka/districts/south/daimaruLowLayout.ts'
import { DAIMARU_CROST_PORTALS } from '../../../src/stations/osaka/districts/underground/crostLayout.ts'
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
const { isOscPbrCached, oscAtlasCount } = await import(
  '../../../src/stations/osaka/districts/oscSharedArt.ts'
)
const { daimaruInteriorLiftsArt } = await import(
  '../../../src/stations/osaka/lifts/daimaruInteriorLiftsArt.ts'
)
const { daimaruBasementArt } = await import(
  '../../../src/stations/osaka/districts/south/daimaruBasementArt.ts'
)
const { daimaruLowArt } = await import(
  '../../../src/stations/osaka/districts/south/daimaruLowArt.ts'
)

const read = async (f) =>
  gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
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

const PHASE3_DAIMARU_SURVEY_SPOTS = [
  'daimaru-b2-yamada-market',
  'daimaru-b2-yamada-sushi-pizza',
  'daimaru-b2-yamada-wine-lounge',
  'daimaru-b1-gochipara-west-chandeliers',
  'daimaru-b1-gochipara-east-deli-portal',
  'daimaru-b1-starbucks-reserve-lobby',
  'daimaru-b1-crost-west-portal',
  'daimaru-1f-rolex',
  'daimaru-2f-cosmetics',
  'daimaru-2f-starbucks',
  'daimaru-3f-jr-portal',
  'daimaru-3f-jewelry',
  'daimaru-3f-taxfree',
  'daimaru-3f-luxury-prada-gucci',
]

test('Phase 3 Contracts: 55 lifts / 204 landings, unique pins, zero CJK in en, staff/meeting points, floorLabel 3F, and Granvia 1F untouched', () => {
  assert.ok(w.lifts.length >= 55, `expected >= 55 lifts, got ${w.lifts.length}`)
  assert.ok(
    w.lifts.reduce((sum, l) => sum + l.stops.length, 0) >= 204,
    'expected >= 204 lift landings',
  )
  for (const lift of daimaruInteriorLifts) {
    assert.ok(w.lifts.includes(lift), `missing lift ${lift.id}`)
  }
  assert.deepEqual(daimaruEastLift.levels, [-12, -6, 0, 6, 12, 18, 22, 26, 33, 39, 45, 51, 56])
  assert.deepEqual(daimaruEastLift.numbers, [-2, -1, 1, 2, 3, 6, 7, 8, 10, 11, 12, 13, 14])
  assert.deepEqual(daimaruSouthExtLift.levels, [-6, 0, 6, 12, 18, 22, 26, 33, 39, 45, 51, 56, 60, 65])
  assert.deepEqual(daimaruSouthExtLift.numbers, [-1, 1, 2, 3, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16])
  assert.deepEqual(daimaruSouthExtLift.shaft.sides, [-1, 1, 1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1])
  assert.deepEqual(daimaruShuttle34Lift.levels, [6, 12])
  assert.deepEqual(daimaruShuttle34Lift.numbers, [2, 3])

  const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/
  const ids = new Set()
  for (const p of w.places) {
    assert.ok(!ids.has(p.id), `duplicate place ID: ${p.id}`)
    ids.add(p.id)
  }

  for (const p of [...daimaruInteriorLiftPlaces, ...daimaruBasementPlaces, ...daimaruLowPlaces]) {
    assert.ok(pin(p.id), `missing Phase 3 pin ${p.id}`)
    assert.equal(w.paid(p), false, `Phase 3 pin ${p.id} must stay public`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.3), p.y, `Phase 3 pin ${p.id} not walkable`)
    assert.equal(cjk.test(p.name.en + ' ' + p.info.en), false, `CJK found in en for ${p.id}`)
  }

  assert.equal(daimaruBasementStaff.length, 19)
  assert.equal(daimaruLowStaff.length, 17)
  for (const st of [...daimaruBasementStaff, ...daimaruLowStaff]) {
    assert.equal(w.walkY(st.x, st.y, st.z, 0.2), undefined, `staff not inside collision box: ${JSON.stringify(st)}`)
  }
  for (const mp of [...daimaruBasementMeetingPoints, ...daimaruLowMeetingPoints]) {
    assert.equal(w.walkY(mp.x, mp.y, mp.z, 0.35), mp.y, `meeting point blocked: ${JSON.stringify(mp)}`)
  }

  // Floor labels across Daimaru B2F–3F & South Expansion Wing
  assert.equal(w.floorLabel({ x: 20.0, y: -12, z: 86.8 }), 'B2')
  assert.equal(w.floorLabel({ x: -24.0, y: -6, z: 95.5 }), 'B1')
  assert.equal(w.floorLabel({ x: 18.0, y: 12, z: 87.6 }), '3F')
  assert.equal(w.floorLabel({ x: 9.2, y: 12, z: 59.2 }), '3F')
  assert.equal(w.floorLabel({ x: -15.2, y: 12, z: 59.2 }), '3F')
  assert.equal(w.floorLabel({ x: -35.8, y: 12, z: 101.6 }), '3F')
  assert.equal(w.floorLabel({ x: -18.45, y: 12, z: 102.62 }), '3F')
  assert.equal(w.floorLabel({ x: 43.2, y: 12, z: 97.6 }), '3F')

  // Hotel Granvia 1F west foyer strictly untouched
  for (const f of daimaru1fFeatures) {
    assert.ok(f.x0 > DAIMARU_1F_GRANVIA_MIN_X, `1F feature ${f.id} encroaches west of x=${DAIMARU_1F_GRANVIA_MIN_X}`)
  }
  const granvia = pin('granvia')
  assert.ok(granvia && w.walkY(granvia.x, 0, granvia.z, 0.35) === 0 && w.paid(granvia) === false)
  for (let z = 86.8; z <= 106.9; z += 2.0) {
    assert.equal(w.walkY(-35.3, 0, z, 0.35), 0, `Granvia 1F south entrance walk blocked at z=${z}`)
  }
  for (let x = -61.5; x <= -50.5; x += 2.0) {
    assert.equal(w.walkY(x, 0, 78.5, 0.35), 0, `Granvia 1F west taxi lane blocked at x=${x}`)
  }
})

test('Daimaru east 1F–2F turns back toward the 2F–3F pair without crossing either sales aisle', async (t) => {
  const east = daimaruLowRamps.find((r) => r.from.y === 0 && r.from.x > 8)
  assert.ok(east?.paired && w.ramps.includes(east), 'paired east escalator in the store')
  assert.ok(east.dx > 0 && east.dz === 0 && east.to.y === 6)
  const next = daimaruLowRamps.find((r) => r.from.y === 6 && r.from.x > 8)
  assert.ok(next?.paired && next.dx < 0 && next.from.z - next.w > east.to.z + east.w)
  assert.ok(!w.ramps.some((r) => r.from.y === 0 && r.from.x === 14 && r.from.z === 62))
  const { southGate } = await import('../../../src/stations/osaka/station/southGate.ts')
  const scene = new T.Scene()
  southGate(scene)
  daimaruLowArt(scene)
  scene.updateMatrixWorld(true)
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  const watches = pin('daimaruRolex1f')
  const cosmetics = pin('daimaruCosmetics2f')
  for (const d of [-1, 1]) {
    const offset = beltCenter(east, d)
    assert.equal(beltAt(east, offset), d)
    const path = d > 0 ? guide(cosmetics)(watches) : guide(watches)(cosmetics)
    assert.ok(path.length && path.every((q) => !w.paid(q)))
    const ride = path.filter((q) => q.y > east.from.y && q.y < east.to.y)
    assert.ok(ride.length && ride.every((q) => onRamp(east, q.x, q.z) && beltAt(east, across(east, q.x, q.z)) === d))
    for (const arrival of [true, false]) {
      const p = beltLanding(east, d, arrival)
      assert.equal(w.walkY(p.x, p.y, p.z, 0.4), p.y)
      assert.ok(!w.paid(p))
    }
    for (const height of [0.7, 1.64, 2.04]) {
      const eye = new T.Vector3().copy(rampPoint(east, 0, offset))
      const axis = new T.Vector3().copy(rampPoint(east, east.length, offset)).sub(eye)
      eye.y += height
      const ray = new T.Raycaster(eye, axis.clone().normalize(), 0, axis.length())
      assert.equal(ray.intersectObject(scene).length, 0, 'clear paired flight at ' + height)
    }
  }
  for (let x = 8.5; x <= 33; x += 0.25) {
    assert.equal(w.walkY(x, 0, 79, 0.4), 0, 'watch gallery')
    assert.equal(w.walkY(x, 6, 86.3, 0.4), 6, 'cosmetics gallery')
  }
  for (let z = 72; z <= 79; z += 0.125)
    assert.equal(w.walkY(8.87, 0, z, 0.41), 0, 'north–south approach to the local lift')
  // The 2F cabinet leaves no room to read a sign mounted beyond the landing.
  const down = beltLanding(east, -1, false)
  const eye = new T.Vector3(down.x, down.y + 1.61, down.z)
  const dir = new T.Vector3(east.to.x - 1, east.to.y + 3.45, east.to.z).sub(eye).normalize()
  const hit = new T.Raycaster(eye, dir, 0, 4).intersectObject(scene)[0]
  const panel = hit?.object.material.userData.oscAtlasPanels?.find(
    (p) => hit.uv.x > p.u0 && hit.uv.x < p.u1 && hit.uv.y > p.v0 && hit.uv.y < p.v1,
  )
  assert.equal(panel?.id, 'esc-east1to2-down')
})

test('Phase 3 Lifts: East (#7–10), South Ext through-car (#31–33, absent on B2F) & 2F–3F Shuttle (#34) landings, non-door rejection, LEDs & rides', async (t) => {
  // South Ext Bank (#31–33) must be strictly absent on B2F (y = -12)
  assert.equal(daimaruSouthExtLift.levels.includes(-12), false)
  assert.equal(liftAt(w, { x: -18.45, y: -12, z: 102.62 }), undefined, 'South Ext lift must not summon on B2F (-Z)')
  assert.equal(liftAt(w, { x: -18.45, y: -12, z: 107.88 }), undefined, 'South Ext lift must not summon on B2F (+Z)')
  assert.equal(w.walkY(-18.45, -12, 102.62, 0.35), -12, 'B2F area below South Ext lift must remain walkable Yamada floor')

  // Verify every served stop on all 3 lifts + all 3 non-door sides rejected
  for (const lift of daimaruInteriorLifts) {
    for (const [idx, y] of lift.levels.entries()) {
      const openSide = lift.shaft.sides[idx]
      const p = landing(lift, y)
      assert.equal(w.paid(p), false, `${lift.id} y=${y} must stay public`)
      assert.equal(w.walkY(p.x, y, p.z, 0.4), y, `${lift.id} landing y=${y} not walkable`)
      assert.equal(w.walkY(lift.x, y, lift.z), undefined, `${lift.id} shaft y=${y} must block walkY`)
      assert.equal(liftAt(w, p), lift, `${lift.id} landing y=${y} must summon lift`)
      const expectedPin = daimaruInteriorLiftsPlan.pins.find(
        (q) => q.y === y && Math.hypot(q.x - p.x, q.z - p.z) < 0.1,
      )
      assert.ok(expectedPin, `missing pin for ${lift.id} y=${y}`)
      assert.equal(w.zone(p)?.id, expectedPin.id)

      // Closed opposite face and both side faces must never summon the lift
      for (const [u, v] of [
        [0, -openSide * (lift.shaft.depth / 2 + 1.0)],
        [-(lift.shaft.width / 2 + 1.0), 0],
        [lift.shaft.width / 2 + 1.0, 0],
      ]) {
        const [bx, bz] = localPoint(lift.x, lift.z, lift.shaft.yaw, u, v)
        assert.equal(
          liftAt(w, { x: bx, y, z: bz }),
          undefined,
          `${lift.id} non-door side (${u},${v}) on y=${y} must not summon lift`,
        )
      }
    }
  }

  // Explicit through-car side-flip check for daimaruSouthExtLift (-Z on B1F/3F, +Z on 1F/2F)
  assert.equal(liftAt(w, { x: -18.45, y: -6, z: 102.62 }), daimaruSouthExtLift)
  assert.equal(liftAt(w, { x: -18.45, y: -6, z: 107.88 }), undefined)
  assert.equal(liftAt(w, { x: -18.45, y: 0, z: 107.88 }), daimaruSouthExtLift)
  assert.equal(liftAt(w, { x: -18.45, y: 0, z: 102.62 }), undefined)
  assert.equal(liftAt(w, { x: -18.45, y: 6, z: 107.88 }), daimaruSouthExtLift)
  assert.equal(liftAt(w, { x: -18.45, y: 6, z: 102.62 }), undefined)
  assert.equal(liftAt(w, { x: -18.45, y: 12, z: 102.62 }), daimaruSouthExtLift)
  assert.equal(liftAt(w, { x: -18.45, y: 12, z: 107.88 }), undefined)

  // Live idle LED check for all 3 Daimaru lifts
  resetArt()
  installCanvasMock()
  const liftScene = new T.Scene()
  const tickLifts = daimaruInteriorLiftsArt(liftScene)
  for (const lift of daimaruInteriorLifts) {
    const topCode = liftFloor(lift.numbers.at(-1))
    const portal = liftScene.getObjectByName(`Daimaru interior lift ${lift.id} ${topCode}`)
    assert.ok(portal, `missing portal group for ${lift.id} ${topCode}`)
    const led = findLedCanvas(portal, 256, 128)
    assert.ok(led, `missing 256x128 LED canvas for ${lift.id}`)
    for (const [idx, y] of lift.levels.entries()) {
      const code = liftFloor(lift.numbers[idx])
      tickLifts(0, landing(lift, y), undefined)
      assert.equal(led.texts.at(-1), code, `${lift.id} idle LED expected ${code} at y=${y}`)
    }
  }

  // Controller rides + reverse egress + run-mode preservation on all 3 banks
  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  c.toggleRun()

  const rideCases = [
    [daimaruEastLift, [-12, 12]],
    [daimaruEastLift, [12, -12]],
    [daimaruSouthExtLift, [-6, 0]],
    [daimaruSouthExtLift, [0, 12]],
    [daimaruSouthExtLift, [12, 6]],
    [daimaruSouthExtLift, [6, -6]],
    [daimaruShuttle34Lift, [6, 12]],
    [daimaruShuttle34Lift, [12, 6]],
  ]
  for (const [lift, [from, to]] of rideCases) {
    const start = landing(lift, from)
    c.warp(start.x, start.y, start.z, 0)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(15), false)
    if (lift === daimaruShuttle34Lift) assert.equal(c.takeLift(18), false)
    if (lift === daimaruSouthExtLift) assert.equal(c.takeLift(-12), false)
    assert.equal(c.takeLift(to), true, `${lift.id} failed boarding ${from} -> ${to}`)
    for (let i = 0; i < 1200 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined, `${lift.id} ride did not complete ${from} -> ${to}`)
    assert.equal(c.p.y, to)
    assert.equal(w.paid(c.p), false)
    assert.equal(c.running, true)
    const end = landing(lift, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.06)
    // Walk straight forward out of the cabin in the exit facing direction
    const before = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 20; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(before) > 0.5 && c.p.y === to, `${lift.id} egress walk blocked at y=${to}`)
  }
})

test('Phase 3 Walk-Through & Routing: 4 Crost B1 portals, twin JR 3F Bridge portals & full B2F–3F public network', async (t) => {
  // 1. All 4 opened Crost B1F portals are continuously walkable & public
  assert.equal(DAIMARU_CROST_PORTALS.length, 4)
  for (const portal of DAIMARU_CROST_PORTALS) {
    const cz = (portal.z0 + portal.z1) / 2
    const xStart = portal.side === 'west' ? -18.0 : 6.8
    const xEnd = portal.side === 'west' ? -12.6 : 12.2
    for (let x = xStart; x <= xEnd; x += 0.6) {
      assert.equal(w.walkY(x, -6, cz, 0.3), -6, `Crost B1 portal ${portal.id} blocked at x=${x.toFixed(2)}, z=${cz}`)
      assert.equal(w.paid({ x, y: -6, z: cz }), false)
    }
  }

  // 2. Both twin JR南北連絡橋口 3F portals are continuously walkable & public with floorLabel === '3F'
  for (const [label, xs] of [
    ['East JR 3F portal', [2.0, 4.0, 5.5, 6.0, 6.5, 8.0, 10.0]],
    ['West JR 3F portal', [-16.0, -14.0, -12.5, -12.0, -11.5, -10.0, -8.0]],
  ]) {
    for (const x of xs) {
      assert.equal(w.walkY(x, 12, 59.15, 0.3), 12, `${label} blocked at x=${x}`)
      assert.equal(w.paid({ x, y: 12, z: 59.15 }), false, `${label} leaked into paid zone at x=${x}`)
      assert.equal(w.floorLabel({ x, y: 12, z: 59.15 }), '3F')
    }
  }

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)

  // 3. Public->Public routing across B2F–3F, Crost portals, JR 3F Bridge & Lift I -> 3F & South Wing
  const routes = [
    // Crost B1F <-> Daimaru B1F West Sweets & East Deli / Starbucks Reserve
    ['daimaruB1', 'daimaruGochiparaWestB1f'],
    ['daimaruGochiparaWestB1f', 'daimaruB1'],
    ['crostSouthConnector', 'daimaruGochiparaWestB1f'],
    ['daimaruB1', 'daimaruStarbucksReserveB1f'],
    ['daimaruStarbucksReserveB1f', 'daimaruB1'],
    ['daimaruB1', 'daimaruSouthExtLiftB1'],
    ['daimaruB1', 'daimaruEastLiftB1'],
    // JR 3F Bridge & Lift I -> Daimaru 3F Luxury / Jewelry / Tax-Free / South Expansion Wing
    ['northSouthBridge', 'daimaruLuxury3f'],
    ['daimaruLuxury3f', 'northSouthBridge'],
    ['southGateBridgeLift3', 'daimaruLuxury3f'],
    ['southGateBridgeLift3', 'daimaruTaxFree3f'],
    ['southGateBridgeLift3', 'daimaruSouthExtLift3'],
    ['daimaruSouthExtLift3', 'northSouthBridge'],
    ['southGateBridgeLift3', 'daimaruShuttle34Lift3'],
    // Full B2F Yamada Store <-> B1F <-> 1F <-> 2F <-> 3F vertical chain
    ['daimaruYamadaB2f', 'daimaruYamadaFoodB2f'],
    ['daimaruYamadaB2f', 'daimaruGochiparaWestB1f'],
    ['daimaruYamadaFoodB2f', 'daimaruGochiparaWestB1f'],
    ['daimaruGochiparaWestB1f', 'daimaruRolex1f'],
    ['daimaruRolex1f', 'daimaruCosmetics2f'],
    ['daimaruCosmetics2f', 'daimaruLuxury3f'],
    ['daimaruLuxury3f', 'daimaruTaxFree3f'],
    ['daimaruYamadaB2f', 'daimaruLuxury3f'],
    ['daimaruLuxury3f', 'daimaruYamadaB2f'],
    ['atriumPlaza', 'daimaruYamadaB2f'],
    ['atriumPlaza', 'daimaruLuxury3f'],
  ]
  for (const [fromId, toId] of routes) {
    const a = pin(fromId)
    const b = pin(toId)
    assert.ok(a && b, `missing pin ${fromId} or ${toId}`)
    const path = guide(b)(a)
    assert.ok(path.length >= 2, `no public route ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} leaked into JR paid zone`)
    }
  }

  // 4. Dedicated lift routes verify each new bank actually participates in routing
  for (const [fromId, toId, expectedLift] of [
    ['daimaruEastLiftB2', 'daimaruEastLift3', daimaruEastLift],
    ['daimaruSouthExtLiftB1', 'daimaruSouthExtLift3', daimaruSouthExtLift],
    ['daimaruShuttle34Lift2', 'daimaruShuttle34Lift3', daimaruShuttle34Lift],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `missing lift route ${fromId} -> ${toId}`)
    for (const pt of path) assert.equal(w.paid(pt), false)
    const rides = path
      .slice(1)
      .map((p, i) => liftStep(w, path[i], p))
      .filter(Boolean)
    assert.ok(
      rides.some((r) => r.lift === expectedLift),
      `expected ${fromId} -> ${toId} to ride ${expectedLift.id}`,
    )
  }
})

test('Phase 3 VRAM & Art Discipline: 0 DoubleSide, packed OscSignAtlas (<=12% aspect err), floor culling & clean resetArt() disposal', () => {
  resetArt()
  installCanvasMock()
  assert.equal(oscAtlasCount(), 0)
  assert.equal(isOscPbrCached(), false)

  const scene = new T.Scene()
  const updateLifts = daimaruInteriorLiftsArt(scene)
  const updateBasement = daimaruBasementArt(scene)
  const updateLow = daimaruLowArt(scene)

  assert.equal(oscAtlasCount(), 6, 'expected 3 B2F/B1F + 3 1F–3F packed OscSignAtlas instances')
  assert.equal(isOscPbrCached(), true)

  let doubleSideCount = 0
  let atlasMeshes = 0
  scene.traverse((o) => {
    if (!o.isMesh) return
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of mats) {
      if (!m) continue
      if (m.side === T.DoubleSide) doubleSideCount++
      const meta = m.userData?.signMeta
      if (meta?.role === 'osc-sign-atlas') {
        atlasMeshes++
        assert.ok(meta.canvasW <= 2048 && meta.canvasH <= 1600, `oversized atlas ${m.name}: ${meta.canvasW}x${meta.canvasH}`)
        const panels = m.userData.oscAtlasPanels ?? []
        assert.ok(panels.length > 0, `empty atlas ${m.name}`)
        for (const panel of panels) {
          assert.ok(panel.aspectError <= 0.12, `aspect error >12% on ${m.name}/${panel.id}: ${panel.aspectError}`)
        }
      }
    }
  })
  assert.equal(doubleSideCount, 0, 'Phase 3 Daimaru art must never emit DoubleSide materials')
  assert.ok(atlasMeshes >= 6, `expected >= 6 batched OscSignAtlas meshes, got ${atlasMeshes}`)

  // Floor culling check: standing far away on 2F Atrium culls Daimaru B2F–3F groups
  updateLifts(0, { x: 0, y: 6, z: -95 }, undefined)
  updateBasement({ x: 0, y: 6, z: -95 })
  updateLow({ x: 0, y: 6, z: -95 })
  const farVisible = scene.children.filter((ch) => ch.visible).length
  updateBasement({ x: 20, y: -12, z: 86 })
  updateLow({ x: 18, y: 12, z: 87 })
  const nearVisible = scene.children.filter((ch) => ch.visible).length
  assert.ok(nearVisible > farVisible, 'per-floor visibility culling must retire off-floor Daimaru groups')

  resetArt()
  assert.equal(oscAtlasCount(), 0, 'oscAtlasCount must return to 0 after resetArt()')
  assert.equal(isOscPbrCached(), false, 'oscRetailPbr cache must clear after resetArt()')
})

test('Phase 3 4K Survey Spots: all 14 Daimaru B2F–3F spots exist, are walkable, and pass full shoulder-camera sightline audit', async (t) => {
  assert.equal(PHASE3_DAIMARU_SURVEY_SPOTS.length, 14)
  const spots = PHASE3_DAIMARU_SURVEY_SPOTS.map((name) => {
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
