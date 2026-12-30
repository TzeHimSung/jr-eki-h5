import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftDisplay, liftFloor, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint } from '../../../src/core/world.ts'
import { atriumLift, atriumLiftPlan } from '../../../src/stations/osaka/lifts/atriumLiftLayout.ts'
import { bridgeLifts } from '../../../src/stations/osaka/lifts/bridgeLiftLayout.ts'
import { herbisLift } from '../../../src/stations/osaka/lifts/herbisLiftLayout.ts'
import { jrLifts } from '../../../src/stations/osaka/lifts/jrLiftLayout.ts'
import {
  southGateBridgeLift,
  southGateBridgeLiftPlan,
} from '../../../src/stations/osaka/lifts/southGateBridgeLiftLayout.ts'
import { westLifts } from '../../../src/stations/osaka/lifts/westLiftLayout.ts'
import { bridgeFareBooths } from '../../../src/stations/osaka/station/concourseFacilityLayout.ts'
import { bridgePaid } from '../../../src/stations/osaka/station/jrStandsLayout.ts'
import {
  cafeTables,
  nomuraBenches,
  sculptSeats,
  southEscalatorWell,
  tokiPlazaPlan,
  turfZones,
} from '../../../src/stations/osaka/station/tokiPlazaLayout.ts'
import { transferLifts } from '../../../src/stations/osaka/station/westTransferLayout.ts'
import { surveySpots } from '../../../src/stations/osaka/surveySpots.ts'
import * as w from '../../../src/stations/osaka/world.ts'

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
const { stationLifts } = await import('../../../src/stations/osaka/lifts/jrLiftArt.ts')
const { station } = await import('../../../src/stations/osaka/station/station.ts')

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

test('Phase 1 Lifts: all 23 jrLiftArt banks, atriumLiftArt & southGateBridgeLiftArt track idle floor LEDs live and all 6 bridgeLifts 3F shafts reach y >= 17.25', () => {
  installCanvasMock()
  const scene = new T.Scene()
  const tickLifts = stationLifts(scene)
  scene.updateMatrixWorld(true)

  // 1. All 23 jrLiftArt through-lift banks live idle LED tracking
  const throughBanks = [...jrLifts, ...westLifts, ...bridgeLifts, ...transferLifts, herbisLift]
  assert.equal(throughBanks.length, 23)
  for (const bank of throughBanks) {
    const portalName =
      bank === herbisLift ? 'HERBIS lift ' + bank.levels[0] : 'JR lift ' + bank.ref + ' ' + bank.levels[0]
    const portalGroup = scene.getObjectByName(portalName)
    assert.ok(portalGroup, `missing portal ${portalName}`)
    const ledCanvas = findLedCanvas(portalGroup, 252, 94)
    assert.ok(ledCanvas, `missing 252x94 LED canvas for bank ${bank.ref}`)

    // Visit served floors in reverse order so non-initial floors are exercised first
    for (let i = bank.levels.length - 1; i >= 0; i--) {
      const y = bank.levels[i]
      const expected = liftFloor(bank.numbers[i])
      tickLifts(0, landing(bank, y), undefined)
      assert.equal(
        ledCanvas.texts.at(-1),
        expected,
        `bank ${bank.ref} idle LED at y=${y} expected ${expected}, got ${ledCanvas.texts.at(-1)}`,
      )
    }
  }

  // 2. atriumLiftArt live idle LED tracking across all 8 stops (incl. 3F)
  const atriumPortal3 = scene.getObjectByName('Atrium observation lift 3F')
  assert.ok(atriumPortal3, 'missing Atrium observation lift 3F portal')
  const atriumLed = findLedCanvas(atriumPortal3, 256, 128)
  assert.ok(atriumLed, 'missing 256x128 LED canvas for atriumLiftArt')
  for (let i = atriumLift.levels.length - 1; i >= 0; i--) {
    const y = atriumLift.levels[i]
    const expected = liftFloor(atriumLift.numbers[i])
    tickLifts(0, landing(atriumLift, y), undefined)
    assert.equal(
      atriumLed.texts.at(-1),
      expected,
      `atriumLift idle LED at y=${y} expected ${expected}, got ${atriumLed.texts.at(-1)}`,
    )
  }

  // 3. southGateBridgeLiftArt live idle LED tracking across 2F <-> 3F
  const sgPortal3 = scene.getObjectByName('South Gate Bridge lift 3H')
  assert.ok(sgPortal3, 'missing South Gate Bridge lift upper portal')
  const sgLed = findLedCanvas(sgPortal3, 256, 128)
  assert.ok(sgLed, 'missing 256x128 LED canvas for southGateBridgeLiftArt')
  for (const [y, expected] of [
    [6, '3L'],
    [12, '3H'],
    [6, '3L'],
  ]) {
    tickLifts(0, landing(southGateBridgeLift, y), undefined)
    assert.equal(
      sgLed.texts.at(-1),
      expected,
      `southGateBridgeLift idle LED at y=${y} expected ${expected}, got ${sgLed.texts.at(-1)}`,
    )
  }

  // 4. All 6 bridgeLifts (B1..B11) 3F shafts reach y >= 17.25
  assert.equal(bridgeLifts.length, 6)
  for (const b of bridgeLifts) {
    const g3 = scene.getObjectByName('JR lift ' + b.ref + ' 12')
    assert.ok(g3, `missing 3F portal for bridgeLift ${b.ref}`)
    g3.visible = true
    g3.updateMatrixWorld(true)
    const box = new T.Box3().setFromObject(g3)
    assert.ok(box.max.y >= 17.25, `bridgeLift ${b.ref} 3F shaft max.y=${box.max.y.toFixed(3)} < 17.25`)
  }
})

test('Phase 1 Lifts: atriumLift 8 stops incl. 3F (atriumLift3) with public-only 3F<->5F and 3F<->2F routes and rides', async (t) => {
  assert.deepEqual(atriumLift.levels, [-12, -6, 0, 6, 12, 18, 39, 45])
  assert.deepEqual(atriumLift.numbers, [-2, -1, 1, 2, 3, 5, 10, 11])
  assert.equal(atriumLiftPlan.pins.length, 8)

  const p3 = pin('atriumLift3')
  assert.ok(p3, 'missing atriumLift3 pin')
  assert.equal(p3.y, 12)
  assert.equal(w.paid(p3), false)
  assert.equal(w.walkY(p3.x, 12, p3.z, 0.5), 12)
  assert.equal(liftAt(w, p3), atriumLift)
  assert.equal(w.walkY(atriumLift.x, 12, atriumLift.z), undefined)

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['atriumLift3', 'atriumLift5'],
    ['atriumLift5', 'atriumLift3'],
    ['atriumLift3', 'atriumLift2'],
    ['atriumLift2', 'atriumLift3'],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `missing route ${fromId} -> ${toId}`)
    for (const pt of path) assert.equal(w.paid(pt), false, `public route ${fromId}->${toId} entered paid zone`)
    assert.ok(
      path.slice(1).some((p, i) => liftStep(w, path[i], p)?.lift === atriumLift),
      `expected ${fromId} -> ${toId} to ride atriumLift`,
    )
  }

  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  for (const [from, to] of [
    [12, 18],
    [18, 12],
    [12, 6],
    [6, 12],
  ]) {
    const start = landing(atriumLift, from)
    c.warp(start.x, start.y, start.z, -Math.PI / 2)
    assert.ok(c.takeLift(to), `atriumLift failed ${from} -> ${to}`)
    for (let i = 0; i < 960 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined)
    assert.equal(c.p.y, to)
    assert.equal(w.paid(c.p), false)
    const end = landing(atriumLift, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.05)
    if (to === 12 || to === 18) c.warp(end.x, end.y, end.z, Math.PI)
    const out = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(out) > 0.5 && c.p.y === to, `exit walk blocked on y=${to}`)
  }
})

test('Phase 1 Lifts: southGateBridgeLift (I) 2F<->3F through-car rides, reverse exit, closed-side call rejection & public routes', async (t) => {
  assert.ok(w.lifts.includes(southGateBridgeLift))
  assert.deepEqual(southGateBridgeLift.levels, [6, 12])
  assert.deepEqual(southGateBridgeLift.numbers, [2, 3])
  for (const [i, code] of ['3L', '3H'].entries()) {
    const y = southGateBridgeLift.levels[i]
    const p = landing(southGateBridgeLift, y)
    assert.equal(liftDisplay(southGateBridgeLift, southGateBridgeLift.numbers[i]), code)
    assert.equal(w.floorLabel(p), code)
    assert.equal(w.floorNames[w.floorIndex(y)], i === 0 ? '2F' : '3F')
    assert.ok(w.zone(p).jp.includes(code))
  }
  assert.deepEqual(southGateBridgeLift.shaft.sides, [1, -1])
  assert.equal(southGateBridgeLiftPlan.pins.length, 2)

  // Verify open landing summons lift and all 3 closed sides reject calls on both 2F & 3F
  for (const [idx, y] of southGateBridgeLift.levels.entries()) {
    const openSide = southGateBridgeLift.shaft.sides[idx]
    const p = landing(southGateBridgeLift, y)
    assert.equal(w.paid(p), false, `southGateBridgeLift y=${y} must stay public`)
    assert.equal(w.walkY(p.x, y, p.z, 0.5), y, `southGateBridgeLift landing y=${y} not walkable`)
    assert.equal(w.walkY(southGateBridgeLift.x, y, southGateBridgeLift.z), undefined, `shaft y=${y} not blocked`)
    assert.equal(liftAt(w, p), southGateBridgeLift)
    assert.equal(w.zone(p)?.id, southGateBridgeLiftPlan.pins.find((q) => q.y === y)?.id)

    for (const [u, v] of [
      [0, -openSide * 2.5], // opposite closed face
      [-2.3, 0], // west closed glass
      [2.3, 0], // east closed glass
    ]) {
      const [bx, bz] = localPoint(
        southGateBridgeLift.x,
        southGateBridgeLift.z,
        southGateBridgeLift.shaft.yaw,
        u,
        v,
      )
      assert.equal(liftAt(w, { x: bx, y, z: bz }), undefined, `closed side (${u},${v}) on y=${y} summoned Lift I`)
    }
  }

  // Public-only routes between 2F and 3F landings
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['southGateBridgeLift2', 'southGateBridgeLift3'],
    ['southGateBridgeLift3', 'southGateBridgeLift2'],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `no public path ${fromId} -> ${toId}`)
    for (const pt of path) assert.equal(w.paid(pt), false)
    assert.ok(
      path.slice(1).some((p, i) => liftStep(w, path[i], p)?.lift === southGateBridgeLift),
      `expected ${fromId} -> ${toId} to use southGateBridgeLift`,
    )
  }

  // Controller through-car rides 2F -> 3F and 3F -> 2F verifying reverse exit yaw & forward exit walk
  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  for (const [from, to, exitNormal] of [
    [6, 12, Math.PI], // 3F door faces -Z (normal = PI) -> player exits facing -Z (yaw ≈ 0)
    [12, 6, 0], // 2F door faces +Z (normal = 0) -> player exits facing +Z (yaw ≈ PI)
  ]) {
    const start = landing(southGateBridgeLift, from)
    c.warp(start.x, start.y, start.z, exitNormal)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(18), false)
    assert.ok(c.takeLift(to), `southGateBridgeLift failed ${from} -> ${to}`)
    for (let i = 0; i < 720 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined)
    const end = landing(southGateBridgeLift, to)
    assert.equal(c.p.y, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.05)
    assert.ok(
      Math.cos(c.yaw + exitNormal) < -0.99,
      `through-car reverse exit yaw mismatch at y=${to}: yaw=${c.yaw.toFixed(3)}`,
    )
    const out = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(out) > 0.5 && c.p.y === to, `reverse exit walk blocked at y=${to}`)
  }
})

test('Phase 1 3F Bridge Gate & 5F Toki 2026: paid ceiling, ICOCA booths, verified Heart-in pair, 2026 South Gate wall, Toki south promenade, Bar del Sole only & cedar Silver Clock', async (t) => {
  installCanvasMock()
  paintedTexts.length = 0
  const scene = new T.Scene()
  const update = station(scene)
  update(0, { x: 17.5, y: 12, z: 1.0 })

  // 1. 3F Bridge Gate paid concourse slatted white ceiling (y ≈ 17.09)
  for (const [x, z] of [
    [17.5, 1.0],
    [25.0, -26.0],
    [10.0, 24.0],
  ]) {
    const hits = raycast(scene, [x, 13.5, z], [0, 1, 0], 6)
    assert.ok(hits.length > 0, `no 3F paid ceiling above (${x}, ${z})`)
    const ceilingY = hits[0].point.y
    assert.ok(
      ceilingY > 16.95 && ceilingY < 17.25,
      `3F paid ceiling at (${x},${z}) hit y=${ceilingY.toFixed(3)}, expected ~17.09`,
    )
  }

  // 2. Sky-blue ICOCA booths (south & north-west AED) collision & walkable east aprons
  assert.equal(bridgeFareBooths.length, 2)
  for (const booth of bridgeFareBooths) {
    assert.equal(w.walkY(booth.x, 12, booth.z, 0.1), undefined, `ICOCA booth ${booth.id} must block walkY`)
    const apronX = booth.x + booth.w / 2 + 0.85
    assert.equal(w.walkY(apronX, 12, booth.z, 0.35), 12, `ICOCA booth ${booth.id} east apron must be walkable`)
    assert.equal(w.paid({ x: apronX, y: 12, z: booth.z }), true)
  }

  // The second convenience store is outside the gates, not a third
  // shop immediately opposite the cafe in the paid concourse.
  assert.equal(bridgePaid.some(s=>s.id===4),false)
  const outside=w.places.find(p=>p.id==='bridgeHeart')
  const inside=w.places.find(p=>p.id==='bridgeHeartPaid')
  assert.ok(outside && !w.paid(outside) && outside.z<0 && outside.x<6)
  assert.ok(inside && w.paid(inside) && inside.z>0 && inside.x>6)
  assert.equal(w.walkY(6,12,outside.z,.1),undefined)
  assert.equal(w.walkY(11.67,12,-26.4,.35),12)

  // 4. 2026 South Gate illuminated glass grid wall at z ≈ 73.68..73.86
  update(0, { x: -1.2, y: 12, z: 48.0 })
  const gridHits = raycast(scene, [-1.2, 14.0, 68.0], [0, 0, 1], 8)
  assert.ok(gridHits.length > 0 && gridHits[0].point.z < 73.95, 'missing 2026 South Gate illuminated grid wall')

  // Verify #69 portal cuts are unobstructed: atriumLift3 north facade (z=-65) & Lift I south rail (z=62, x=-7.9)
  update(0, { x: 19.0, y: 12, z: -64.0 })
  const atriumCutHits = raycast(scene, [18.9, 13.4, -63.5], [0, 0, -1], 9.2)
  assert.equal(
    atriumCutHits.length,
    0,
    `atriumLift3 corridor cut blocked at z=${atriumCutHits[0]?.point.z.toFixed(2)}`,
  )
  update(0, { x: -7.9, y: 12, z: 58.0 })
  const liftIRailHits = raycast(scene, [-7.9, 12.6, 59.5], [0, 0, 1], 2.0)
  assert.equal(
    liftIRailHits.length,
    0,
    `Lift I 3F doorway approach blocked at z=${liftIRailHits[0]?.point.z.toFixed(2)}`,
  )

  // 5. 5F Toki no Hiroba 2026: walkable south promenade to z=62, escalator well cutout, zero z=41.5 railing
  assert.equal(tokiPlazaPlan.areas.length, 3)
  assert.equal(turfZones.length, 6)
  assert.equal(sculptSeats.length, 3)
  assert.equal(nomuraBenches.length, 16)
  assert.equal(cafeTables.length, 17)
  for (const [x, z] of [
    [0.0, 45.0],
    [0.0, 58.2],
    [4.2, 55.0],
    [-13.5, 50.0],
    [-6.0, 58.0],
  ]) {
    assert.equal(w.walkY(x, 18, z, 0.35), 18, `5F south promenade (${x}, ${z}) must be walkable`)
    assert.equal(w.paid({ x, y: 18, z }), false)
  }
  assert.equal(
    w.walkY(
      (southEscalatorWell.x0 + southEscalatorWell.x1) / 2,
      18,
      (southEscalatorWell.z0 + southEscalatorWell.z1) / 2,
    ),
    undefined,
    '5F south-west escalator well must remain open/unwalkable',
  )

  update(0, { x: 0, y: 18, z: 42 })
  for (const x of [0.0, 4.2, 11.0]) {
    const railHits = raycast(scene, [x, 18.8, 39.5], [0, 0, 1], 4.0)
    assert.equal(
      railHits.length,
      0,
      `old z=41.5 railing still blocks 5F south promenade at x=${x}, hit z=${railHits[0]?.point.z.toFixed(2)}`,
    )
  }

  // Daimaru 6F Toki Entrance pin reachable via public route from Toki Plaza & Atrium Lift 5F
  const d6 = pin('daimaru6fToki')
  assert.ok(d6 && d6.y === 18 && d6.z > 55, 'missing daimaru6fToki pin')
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const fromId of ['tokiPlaza', 'atriumLift5']) {
    const path = guide(d6)(pin(fromId))
    assert.ok(path.length >= 2, `no route ${fromId} -> daimaru6fToki`)
    for (const pt of path) assert.equal(w.paid(pt), false)
  }

  // 6. Bar del Sole only / ZERO 英国屋 or Eikokuya in all rendered signage
  const allText = paintedTexts.join('\n')
  assert.ok(allText.includes('DEL SOLE') || allText.includes('Bar  DEL SOLE'), 'missing Bar del Sole signage')
  assert.equal(/英国屋|Eikokuya/i.test(allText), false, 'forbidden 英国屋 / Eikokuya text found on 5F signage')
  assert.ok(allText.includes('LUCUA SOUTH'), 'missing 2026 LUCUA SOUTH signage')
  assert.ok(allText.includes('ICOCA'), 'missing 3F ICOCA fare-adjustment signage')

  // 7. Tiered cedar Silver Clock pedestal at (0, 18, 24)
  assert.equal(w.walkY(0, 18, 24, 0.1), undefined, 'Silver Clock pedestal center must block walkY')
  assert.equal(w.walkY(1.6, 18, 24, 0.1), undefined, 'tiered cedar Silver Clock outer tier (r=1.94) must block walkY')
  const silverHits = raycast(scene, [3.2, 18.4, 24.0], [-1, 0, 0], 3.0)
  assert.ok(
    silverHits.length > 0 && silverHits[0].point.x > 1.75 && silverHits[0].point.x < 2.1,
    `tiered cedar Silver Clock outer tier expected near x≈1.94, got ${silverHits[0]?.point.x.toFixed(3)}`,
  )

  // 8. All 15 new Phase 1 4K survey spots exist and stand on walkable ground
  const phase1Spots = [
    'atrium-lift-3f-lobby',
    'atrium-lift-5f-lobby',
    'bridge-lift-3f-shaft',
    'southgate-lift-i-2f',
    'southgate-lift-i-3f',
    'bridge-paid-3f-gate',
    'bridge-paid-3f-north',
    'ns-bridge-south-grid',
    'southgate-3f-landing',
    'ns-bridge-north-portals',
    'toki-5f-turf-south',
    'toki-5f-sculpt-lounge',
    'toki-5f-bardelsole-terrace',
    'toki-5f-south-promenade',
    'toki-5f-north-oval-portal',
  ]
  for (const name of phase1Spots) {
    const spot = surveySpots.find((s) => s[0] === name)
    assert.ok(spot, `missing Phase 1 survey spot ${name}`)
    const [, x, y, z] = spot
    assert.equal(w.walkY(x, y, z, 0.25), y, `Phase 1 survey spot ${name} (${x}, ${y}, ${z}) is not walkable`)
  }
})
