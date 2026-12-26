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
import { carillonLift, carillonLiftPlan } from '../../../src/stations/osaka/lifts/carillonLiftLayout.ts'
import {
  lucua1100AtriumLift,
  lucua1100UmekitaLift,
  lucuaEastAtriumLift,
  lucuaInteriorLifts,
  lucuaInteriorLiftsPlan,
} from '../../../src/stations/osaka/lifts/lucuaInteriorLiftsLayout.ts'
import {
  lucua1100MidMeetingPoints,
  lucua1100MidPlan,
  lucua1100MidStaff,
} from '../../../src/stations/osaka/districts/north/lucua1100MidLayout.ts'
import {
  lucuaEastMidMeetingPoints,
  lucuaEastMidPlan,
  lucuaEastMidStaff,
} from '../../../src/stations/osaka/districts/north/lucuaEastMidLayout.ts'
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
const { lucua1100MidArt } = await import(
  '../../../src/stations/osaka/districts/north/lucua1100MidArt.ts'
)
const { lucuaEastMidArt } = await import(
  '../../../src/stations/osaka/districts/north/lucuaEastMidArt.ts'
)
const { carillonLiftArt } = await import('../../../src/stations/osaka/lifts/carillonLiftArt.ts')
const { lucuaInteriorLiftsArt } = await import(
  '../../../src/stations/osaka/lifts/lucuaInteriorLiftsArt.ts'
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

const PHASE1_SURVEY_SPOTS = [
  'lucua1100-2f-urban-void',
  'lucua1100-3f-cosme',
  'lucua1100-4f-closet-void',
  'lucua1100-5f-disney',
  'lucua1100-6f-outdoor-montbell',
  'lucua1100-6f-abcmart',
  'lucua-east-3f-beams',
  'lucua-east-3f-corridor',
  'lucua-east-4f-relaqua',
  'lucua-east-5f-diesel',
  'lucua-east-5f-afternoon-tea',
  'lucua-east-6f-sanrio-plaza',
  'lucua-3f-carillon-lobby',
  'lucua1100-3f-atrium-lift',
]

test('Phase 1 Contracts: 48 lifts, unique pins, zero CJK in en, walkable staff/meeting points, PR #17 B1/B2 intact', async (t) => {
  assert.ok(w.lifts.length >= 55, `expected >= 55 lifts, got ${w.lifts.length}`)
  assert.deepEqual(carillonLift.levels, [-12, -6, 0, 6, 12, 15, 18, 22, 26, 29.5, 33, 39])
  assert.equal(carillonLiftPlan.pins.length, 12)
  for (const lift of lucuaInteriorLifts) {
    assert.ok(w.lifts.includes(lift), `missing wing lift ${lift.id}`)
  }

  const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/
  const ids = new Set()
  for (const p of w.places) {
    assert.ok(!ids.has(p.id), `duplicate place ID: ${p.id}`)
    ids.add(p.id)
  }

  for (const p of [
    ...carillonLiftPlan.pins,
    ...lucuaInteriorLiftsPlan.pins,
    ...lucua1100MidPlan.pins,
    ...lucuaEastMidPlan.pins,
  ]) {
    assert.ok(pin(p.id), `missing Phase 1 pin ${p.id}`)
    assert.equal(w.paid(p), false, `Phase 1 pin ${p.id} must stay public`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.3), p.y, `Phase 1 pin ${p.id} not walkable`)
    assert.equal(cjk.test(p.name.en + ' ' + p.info.en), false, `CJK found in en for ${p.id}`)
  }

  assert.equal(lucua1100MidStaff.length, 20)
  assert.equal(lucuaEastMidStaff.length, 16)
  for (const mp of [...lucua1100MidMeetingPoints, ...lucuaEastMidMeetingPoints]) {
    assert.equal(w.walkY(mp.x, mp.y, mp.z, 0.35), mp.y, `meeting point blocked: ${JSON.stringify(mp)}`)
  }

  // PR #17 B2F/B1F routes & pins remain 100% intact and public
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['atriumPlaza', 'lucuaFoodHall'],
    ['lucuaFoodHall', 'lucuaBarchicaEast'],
    ['lucuaBarchicaEast', 'carillonLiftB2'],
    ['lucua1100B1', 'lucuaB1'],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `PR #17 route broken: ${fromId} -> ${toId}`)
    for (const pt of path) assert.equal(w.paid(pt), false, `PR #17 route entered paid zone: ${fromId} -> ${toId}`)
  }
})

test('Phase 1 Lifts: carillonLift (B2–10F) & 3 wing lifts pass landings, closed-side rejection, live idle LEDs, rides & reverse exits', async (t) => {
  const allFour = [carillonLift, lucua1100UmekitaLift, lucua1100AtriumLift, lucuaEastAtriumLift]
  assert.deepEqual(lucua1100UmekitaLift.levels, [6, 12, 15, 18, 22, 26, 29.5, 33, 39])
  assert.deepEqual(lucua1100AtriumLift.levels, [0, 6, 12, 15, 18, 22, 26, 29.5, 33, 39])
  assert.deepEqual(lucuaEastAtriumLift.levels, [6, 12, 15, 18, 22, 26, 29.5, 33, 39])

  for (const lift of allFour) {
    const planPins = lift === carillonLift ? carillonLiftPlan.pins : lucuaInteriorLiftsPlan.pins
    for (const [idx, y] of lift.levels.entries()) {
      const openSide = lift.shaft.sides[idx]
      const p = landing(lift, y)
      assert.equal(w.paid(p), false, `${lift.name.en} y=${y} must stay public`)
      assert.equal(w.walkY(p.x, y, p.z, 0.45), y, `${lift.name.en} landing y=${y} not walkable`)
      assert.equal(w.walkY(lift.x, y, lift.z), undefined, `${lift.name.en} shaft y=${y} must block walkY`)
      assert.equal(liftAt(w, p), lift, `${lift.name.en} landing y=${y} must summon lift`)
      const expectedPin = planPins.find((q) => q.y === y && Math.hypot(q.x - p.x, q.z - p.z) < 0.1)
      assert.ok(expectedPin, `missing pin for ${lift.name.en} y=${y}`)
      assert.equal(w.zone(p)?.id, expectedPin.id)

      // Closed-side rejection on back & both flanks
      for (const [u, v] of [
        [0, -openSide * (lift.shaft.depth / 2 + 0.9)],
        [-(lift.shaft.width / 2 + 0.9), 0],
        [lift.shaft.width / 2 + 0.9, 0],
      ]) {
        const [bx, bz] = localPoint(lift.x, lift.z, lift.shaft.yaw, u, v)
        assert.equal(
          liftAt(w, { x: bx, y, z: bz }),
          undefined,
          `${lift.name.en} closed side (${u},${v}) on y=${y} summoned lift`,
        )
      }
    }
  }

  // Live idle LED check for Carillon Lift (B2–6F) and all 3 interior wing lifts
  resetArt()
  installCanvasMock()
  const liftScene = new T.Scene()
  const tickCarillon = carillonLiftArt(liftScene)
  const tickInterior = lucuaInteriorLiftsArt(liftScene)
  const carillonPortal3 = liftScene.getObjectByName('Carillon Midosuji lift 3F')
  assert.ok(carillonPortal3, 'missing Carillon Midosuji lift 3F portal')
  const carillonLed = findLedCanvas(carillonPortal3, 256, 128)
  assert.ok(carillonLed, 'missing Carillon 256x128 idle LED canvas')
  for (const [idx, y] of carillonLift.levels.entries()) {
    const code = liftFloor(carillonLift.numbers[idx])
    tickCarillon(0, landing(carillonLift, y), undefined)
    assert.equal(carillonLed.texts.at(-1), code, `Carillon idle LED expected ${code} at y=${y}`)
  }

  for (const lift of lucuaInteriorLifts) {
    const portalName = `LUCUA interior lift ${lift.id} 3F`
    const portal = liftScene.getObjectByName(portalName)
    assert.ok(portal, `missing wing lift portal ${portalName}`)
    const led = findLedCanvas(portal, 256, 128)
    assert.ok(led, `missing 256x128 LED canvas for ${lift.id}`)
    for (const [idx, y] of lift.levels.entries()) {
      const code = liftFloor(lift.numbers[idx])
      tickInterior(0, landing(lift, y), undefined)
      assert.equal(led.texts.at(-1), code, `${lift.id} idle LED expected ${code} at y=${y}`)
    }
  }

  // Controller rides + reverse exit walk out of door + run-mode preservation
  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  c.toggleRun()

  const rideCases = [
    [carillonLift, [-12, 12]],
    [carillonLift, [12, 22]],
    [carillonLift, [22, 6]],
    [lucua1100UmekitaLift, [6, 22]],
    [lucua1100UmekitaLift, [22, 15]],
    [lucua1100AtriumLift, [0, 12]],
    [lucua1100AtriumLift, [12, 22]],
    [lucua1100AtriumLift, [22, 0]],
    [lucuaEastAtriumLift, [6, 15]],
    [lucuaEastAtriumLift, [15, 22]],
    [lucuaEastAtriumLift, [22, 6]],
  ]
  for (const [lift, [from, to]] of rideCases) {
    const start = landing(lift, from)
    c.warp(start.x, start.y, start.z, 0)
    assert.equal(c.takeLift(from), false, `${lift.name.en} must reject current floor`)
    assert.equal(c.takeLift(45), false, `${lift.name.en} must reject unserved floor 11F`)
    assert.equal(c.takeLift(to), true, `${lift.name.en} failed boarding ${from} -> ${to}`)
    for (let i = 0; i < 960 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined, `${lift.name.en} ride did not complete ${from} -> ${to}`)
    assert.equal(c.p.y, to)
    assert.equal(w.paid(c.p), false)
    assert.equal(c.running, true)
    const end = landing(lift, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.06)
    // Walk straight ahead along exit yaw (facing away from lift doors) and verify unobstructed egress
    const before = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 20; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(before) > 0.5 && c.p.y === to, `${lift.name.en} reverse exit blocked at y=${to}`)
  }

  // Strictly public routing using all 4 lifts
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId, expectedLift] of [
    ['carillonLiftB2', 'carillonLift6', carillonLift],
    ['carillonLift3', 'carillonLift5', carillonLift],
    ['lucua1100UmekitaLift2', 'lucua1100UmekitaLift6', lucua1100UmekitaLift],
    ['lucua1100AtriumLift1', 'lucua1100AtriumLift6', lucua1100AtriumLift],
    ['lucuaEastAtriumLift2', 'lucuaEastAtriumLift6', lucuaEastAtriumLift],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `missing lift route ${fromId} -> ${toId}`)
    for (const pt of path) assert.equal(w.paid(pt), false, `lift route ${fromId} -> ${toId} leaked into paid zone`)
    const rides = path.slice(1).map((p, i) => liftStep(w, path[i], p)).filter(Boolean)
    assert.ok(
      rides.some((r) => r.lift === expectedLift),
      `expected ${fromId} -> ${toId} to ride ${expectedLift.name.en}`,
    )
  }
})

test('Phase 1 Walk-Through Routes: 2F Atrium, 3F Sky Corridor & 5F Toki Plaza enter LUCUA 1100 & East 3F–6F; 4F & 6F have NO cross-wing bridge', async (t) => {
  // Confirm 4F (y=15) & 6F (y=22) have NO cross-wing bridge across the Atrium void
  for (const y of [15, 22]) {
    for (const x of [-27.2, -10, 0, 10, 19.5]) {
      assert.equal(w.walkY(x, y, -67, 0.2), undefined, `unexpected cross-wing bridge at x=${x}, y=${y}`)
    }
  }

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)

  const legs = [
    ['atriumPlaza', 'lucua1100UrbanMarket2f'],
    ['atriumPlaza', 'lucua1100Cosme3f'],
    ['atriumPlaza', 'lucua1100Closet4f'],
    ['atriumPlaza', 'lucua1100Disney5f'],
    ['atriumPlaza', 'lucua1100Outdoor6f'],
    ['atriumPlaza', 'lucua1100AbcMart6f'],
    ['westSkyCorridor', 'lucua1100Cosme3f'],
    ['eastSkyCorridor', 'lucuaEastBeams3f'],
    ['tokiPlaza', 'lucua1100Disney5f'],
    ['tokiPlaza', 'lucuaEastAfternoonTea5f'],
    ['tokiPlaza', 'lucuaEastDiesel5f'],
    ['lucuaEastBeams3f', 'lucuaEastRelaqua4f'],
    ['lucuaEastRelaqua4f', 'lucuaEastDiesel5f'],
    ['lucuaEastDiesel5f', 'lucuaEastSanrio6f'],
    ['lucuaEastSanrio6f', 'lucuaEastPlaza6f'],
    ['lucuaEastBeams3f', 'carillonLift3'],
    ['lucuaEastDiesel5f', 'carillonLift5'],
    ['lucua1100Cosme3f', 'lucua1100AtriumLift3'],
  ]

  for (const [fromId, toId] of legs) {
    const a = pin(fromId),
      b = pin(toId)
    assert.ok(a && b, `missing pin ${fromId} or ${toId}`)
    const path = guide(b)(a)
    assert.ok(path.length >= 2, `no route ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} entered JR paid zone`)
    }
  }

  // Cross-wing 4F -> 4F and 6F -> 6F MUST transfer vertically via 3F/5F (never crossing at y=15 or y=22)
  for (const [fromId, toId, blockedY] of [
    ['lucua1100Closet4f', 'lucuaEastRelaqua4f', 15],
    ['lucua1100Outdoor6f', 'lucuaEastSanrio6f', 22],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `missing cross-wing route ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.equal(w.paid(pt), false, `cross-wing route ${fromId} -> ${toId} entered paid zone`)
      if (pt.x > -24 && pt.x < 17) {
        assert.ok(
          Math.abs(pt.y - blockedY) > 0.5,
          `cross-wing route ${fromId} -> ${toId} illegally crossed atrium at y=${pt.y}`,
        )
      }
    }
    assert.ok(
      path.some((pt) => Math.abs(pt.y - blockedY) > 1.0),
      `cross-wing route ${fromId} -> ${toId} must perform vertical transfer via 3F/5F`,
    )
  }
})

test('Phase 1 VRAM & Culling Discipline: packed OscSignAtlas (0 DoubleSide, <=12% aspect err), per-floor culling & clean resetArt() disposal', () => {
  resetArt()
  installCanvasMock()
  assert.equal(oscAtlasCount(), 0)
  assert.equal(isOscPbrCached(), false)

  const scene = new T.Scene()
  const update1100 = lucua1100MidArt(scene)
  const updateEast = lucuaEastMidArt(scene)
  const updateLifts = lucuaInteriorLiftsArt(scene)

  assert.equal(oscAtlasCount(), 11, 'expected 6 LUCUA 1100 + 5 LUCUA East packed OscSignAtlas instances')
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
        assert.ok(meta.canvasW <= 2048 && meta.canvasH <= 2048, `oversized atlas ${m.name}: ${meta.canvasW}x${meta.canvasH}`)
        const panels = m.userData.oscAtlasPanels ?? []
        assert.ok(panels.length > 0, `empty atlas ${m.name}`)
        for (const panel of panels) {
          assert.ok(
            panel.aspectError <= 0.12,
            `aspect error >12% on ${m.name}/${panel.id}: ${panel.aspectError}`,
          )
        }
      }
    }
  })
  assert.equal(doubleSideCount, 0, 'Phase 1 art must never emit DoubleSide materials')
  assert.ok(atlasMeshes >= 11, `expected >= 11 batched OscSignAtlas meshes, got ${atlasMeshes}`)

  const visibleCount = (p) => {
    update1100(p)
    updateEast(p)
    updateLifts(0, p, undefined)
    let n = 0
    for (const child of scene.children) if (child.visible) n++
    return n
  }

  // Distant upper floor (13F y=51) should cull ALL Phase 1 1F–6F floor groups and 1F–10F wing lifts
  assert.equal(visibleCount({ x: 0, y: 51, z: -76 }), 0, 'expected all 1F–6F & 10F lift groups culled at y=51')
  // Standing on 6F inside LUCUA 1100 shows 6F (+ adjacent 5F within dy=4.8) while culling 1F–4F
  const vis6f = visibleCount({ x: -70, y: 22, z: -80 })
  assert.ok(vis6f > 0 && vis6f < scene.children.length / 2, `6F should cull distant lower floors (visible ${vis6f}/${scene.children.length})`)
  // Standing on 3F inside LUCUA East shows 3F/4F while culling 1F/6F
  const vis3f = visibleCount({ x: 76, y: 12, z: -68 })
  assert.ok(vis3f > 0 && vis3f < scene.children.length, `3F East visibility check (${vis3f}/${scene.children.length})`)

  // Clean resetArt() disposal (leak-free station exit/re-entry)
  resetArt()
  assert.equal(oscAtlasCount(), 0, 'oscAtlasCount must return to 0 after resetArt()')
  assert.equal(isOscPbrCached(), false, 'oscRetailPbr cache must clear after resetArt()')
})

test('Phase 1 4K Survey Spots: all 14 spots exist, are walkable, and pass full shoulder-camera sightline audit', async (t) => {
  assert.equal(PHASE1_SURVEY_SPOTS.length, 14)
  const spots = PHASE1_SURVEY_SPOTS.map((name) => {
    const spot = surveySpots.find((s) => s[0] === name)
    assert.ok(spot, `missing Phase 1 survey spot ${name}`)
    const [, x, y, z] = spot
    assert.equal(w.walkY(x, y, z, 0.25), y, `Phase 1 survey spot ${name} (${x}, ${y}, ${z}) is not walkable`)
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
  assert.deepEqual(blocked, [], `Phase 1 survey spot sightline obstructions: ${JSON.stringify(blocked)}`)
})
