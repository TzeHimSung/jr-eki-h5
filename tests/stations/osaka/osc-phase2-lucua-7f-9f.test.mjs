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
  lucua1100UpperMeetingPoints,
  lucua1100UpperPlan,
  lucua1100UpperStaff,
} from '../../../src/stations/osaka/districts/north/lucua1100UpperLayout.ts'
import {
  lucuaEastUpperMeetingPoints,
  lucuaEastUpperPlan,
  lucuaEastUpperStaff,
} from '../../../src/stations/osaka/districts/north/lucuaEastUpperLayout.ts'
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
const { lucua1100UpperArt } = await import(
  '../../../src/stations/osaka/districts/north/lucua1100UpperArt.ts'
)
const { lucuaEastUpperArt } = await import(
  '../../../src/stations/osaka/districts/north/lucuaEastUpperArt.ts'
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

const PHASE2_SURVEY_SPOTS = [
  'lucua1100-7f-bills-cafe',
  'lucua1100-7f-keyuca-ombre',
  'lucua1100-8f-isetan-mens',
  'lucua1100-8f-sanwa-coffee',
  'lucua1100-9f-tsutaya-entrance',
  'lucua1100-9f-tsutaya-loft-starbucks',
  'lucua1100-9f-share-lounge',
  'lucua-east-7f-urban-research',
  'lucua-east-7f-wired-cafe',
  'lucua-east-8f-muji-2024',
  'lucua-east-8f-donguri-ghibli',
  'lucua-east-9f-loft-starbucks',
  'lucua-east-9f-baseyard-tokyo',
  'lucua-east-9f-lucua-hall',
  'lucua-10f-carillon-portal',
]

test('Phase 2 Contracts: 4 extended lifts (to 10F), unique pins, zero CJK in en, staff/meeting points, and 14F Tenku Farm closed', () => {
  assert.ok(w.lifts.length >= 55, `expected >= 55 lifts, got ${w.lifts.length}`)
  assert.deepEqual(carillonLift.levels, [-12, -6, 0, 6, 12, 15, 18, 22, 26, 29.5, 33, 39])
  assert.deepEqual(carillonLift.numbers, [-2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  assert.equal(carillonLiftPlan.pins.length, 12)
  assert.deepEqual(lucua1100UmekitaLift.levels, [6, 12, 15, 18, 22, 26, 29.5, 33, 39])
  assert.deepEqual(lucua1100AtriumLift.levels, [0, 6, 12, 15, 18, 22, 26, 29.5, 33, 39])
  assert.deepEqual(lucuaEastAtriumLift.levels, [6, 12, 15, 18, 22, 26, 29.5, 33, 39])

  const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/
  const ids = new Set()
  for (const p of w.places) {
    assert.ok(!ids.has(p.id), `duplicate place ID: ${p.id}`)
    ids.add(p.id)
  }

  for (const p of [
    ...carillonLiftPlan.pins,
    ...lucuaInteriorLiftsPlan.pins,
    ...lucua1100UpperPlan.pins,
    ...lucuaEastUpperPlan.pins,
  ]) {
    assert.ok(pin(p.id), `missing Phase 2 pin ${p.id}`)
    assert.equal(w.paid(p), false, `Phase 2 pin ${p.id} must stay public`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.3), p.y, `Phase 2 pin ${p.id} not walkable`)
    assert.equal(cjk.test(p.name.en + ' ' + p.info.en), false, `CJK found in en for ${p.id}`)
  }

  assert.equal(lucua1100UpperStaff.length, 14)
  assert.equal(lucuaEastUpperStaff.length, 15)
  for (const st of [...lucua1100UpperStaff, ...lucuaEastUpperStaff]) {
    assert.equal(w.walkY(st.x, st.y, st.z, 0.2), undefined, `staff not inside collision box: ${JSON.stringify(st)}`)
  }
  for (const mp of [...lucua1100UpperMeetingPoints, ...lucuaEastUpperMeetingPoints]) {
    assert.equal(w.walkY(mp.x, mp.y, mp.z, 0.35), mp.y, `meeting point blocked: ${JSON.stringify(mp)}`)
  }

  // 14F Tenku Farm (north roof y=56) remains strictly closed after 18:00
  const fourteenth = w.levels[w.floorNames.indexOf('14F')]
  assert.equal(fourteenth, 56)
  assert.ok(!w.areas.some((a) => a.y === fourteenth && a.z0 < 0), '14F Tenku Farm must remain closed')
})

test('Phase 2 Extended Lifts (7F–10F): landings, closed-side rejection, live LEDs, rides & strictly public routing', async (t) => {
  const allFour = [carillonLift, lucua1100UmekitaLift, lucua1100AtriumLift, lucuaEastAtriumLift]

  for (const lift of allFour) {
    const planPins = lift === carillonLift ? carillonLiftPlan.pins : lucuaInteriorLiftsPlan.pins
    for (const [idx, y] of lift.levels.entries()) {
      if (y < 26) continue
      const openSide = lift.shaft.sides[idx]
      const p = landing(lift, y)
      assert.equal(w.paid(p), false, `${lift.name.en} y=${y} must stay public`)
      assert.equal(w.walkY(p.x, y, p.z, 0.45), y, `${lift.name.en} landing y=${y} not walkable`)
      assert.equal(w.walkY(lift.x, y, lift.z), undefined, `${lift.name.en} shaft y=${y} must block walkY`)
      assert.equal(liftAt(w, p), lift, `${lift.name.en} landing y=${y} must summon lift`)
      const expectedPin = planPins.find((q) => q.y === y && Math.hypot(q.x - p.x, q.z - p.z) < 0.1)
      assert.ok(expectedPin, `missing pin for ${lift.name.en} y=${y}`)
      assert.equal(w.zone(p)?.id, expectedPin.id)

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

  // Live idle LED check for 7F–10F on Carillon Lift and all 3 interior wing lifts
  resetArt()
  installCanvasMock()
  const liftScene = new T.Scene()
  const tickCarillon = carillonLiftArt(liftScene)
  const tickInterior = lucuaInteriorLiftsArt(liftScene)
  for (const code of ['7F', '8F', '9F', '10F']) {
    assert.ok(liftScene.getObjectByName(`Carillon Midosuji lift ${code}`), `missing Carillon ${code} portal`)
  }
  const carillonPortal10 = liftScene.getObjectByName('Carillon Midosuji lift 10F')
  const carillonLed = findLedCanvas(carillonPortal10, 256, 128)
  assert.ok(carillonLed, 'missing Carillon 10F 256x128 LED canvas')
  for (const y of [26, 29.5, 33, 39]) {
    const code = liftFloor(carillonLift.numbers[carillonLift.levels.indexOf(y)])
    tickCarillon(0, landing(carillonLift, y), undefined)
    assert.equal(carillonLed.texts.at(-1), code, `Carillon idle LED expected ${code} at y=${y}`)
  }

  for (const lift of lucuaInteriorLifts) {
    for (const code of ['7F', '8F', '9F', '10F']) {
      assert.ok(liftScene.getObjectByName(`LUCUA interior lift ${lift.id} ${code}`), `missing ${lift.id} ${code} portal`)
    }
    const portal10 = liftScene.getObjectByName(`LUCUA interior lift ${lift.id} 10F`)
    const led = findLedCanvas(portal10, 256, 128)
    assert.ok(led, `missing 256x128 LED canvas for ${lift.id}`)
    for (const y of [26, 29.5, 33, 39]) {
      const code = liftFloor(lift.numbers[lift.levels.indexOf(y)])
      tickInterior(0, landing(lift, y), undefined)
      assert.equal(led.texts.at(-1), code, `${lift.id} idle LED expected ${code} at y=${y}`)
    }
  }

  // Controller rides across 7F–10F + reverse egress + run-mode preservation
  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  c.toggleRun()

  const rideCases = [
    [carillonLift, [6, 39]],
    [carillonLift, [39, 33]],
    [carillonLift, [33, 26]],
    [lucua1100UmekitaLift, [22, 39]],
    [lucua1100UmekitaLift, [39, 33]],
    [lucua1100AtriumLift, [0, 39]],
    [lucua1100AtriumLift, [39, 29.5]],
    [lucuaEastAtriumLift, [6, 39]],
    [lucuaEastAtriumLift, [39, 26]],
  ]
  for (const [lift, [from, to]] of rideCases) {
    const start = landing(lift, from)
    c.warp(start.x, start.y, start.z, 0)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(45), false)
    assert.equal(c.takeLift(to), true, `${lift.name.en} failed boarding ${from} -> ${to}`)
    for (let i = 0; i < 1200 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined, `${lift.name.en} ride did not complete ${from} -> ${to}`)
    assert.equal(c.p.y, to)
    assert.equal(w.paid(c.p), false)
    assert.equal(c.running, true)
    const end = landing(lift, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.06)
    const before = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 20; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(before) > 0.5 && c.p.y === to, `${lift.name.en} exit blocked at y=${to}`)
  }

  // Public->Public lift routing across all 4 extended lifts up to 10F
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId, expectedLift] of [
    ['carillonLiftB2', 'carillonLift10', carillonLift],
    ['carillonLift7', 'carillonLift10', carillonLift],
    ['lucua1100UmekitaLift2', 'lucua1100UmekitaLift10', lucua1100UmekitaLift],
    ['lucua1100AtriumLift1', 'lucua1100AtriumLift10', lucua1100AtriumLift],
    ['lucuaEastAtriumLift2', 'lucuaEastAtriumLift10', lucuaEastAtriumLift],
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

test('Phase 2 Routing: 7F cross-wing bridge stays on 7F, 8F & 9F have NO cross-wing bridge, and 9F <-> 10F Dining connects cleanly', async (t) => {
  // Confirm 8F (y=29.5) & 9F (y=33) have NO cross-wing bridge across the Atrium void
  for (const y of [29.5, 33]) {
    for (const x of [-25.0, -10, 0, 10, 18.0]) {
      assert.equal(w.walkY(x, y, -73.5, 0.2), undefined, `unexpected cross-wing bridge at x=${x}, y=${y}`)
    }
  }

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)

  // 7F cross-wing routing stays strictly on 7F (y=26) with 0 paid-zone legs
  for (const [fromId, toId] of [
    ['lucua1100Bills7f', 'lucuaEastWired7f'],
    ['lucuaEastWired7f', 'lucua1100Bills7f'],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `missing 7F cross-wing route ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.equal(w.paid(pt), false, `7F cross-wing route ${fromId} -> ${toId} entered paid zone`)
      assert.ok(Math.abs(pt.y - 26) < 0.05, `7F cross-wing route ${fromId} -> ${toId} left 7F (y=${pt.y})`)
    }
  }

  // 8F & 9F cross-wing routes MUST transfer vertically via 7F or 10F (never crossing Atrium at 8F/9F)
  for (const [fromId, toId, blockedY] of [
    ['lucua1100IsetanMens8f', 'lucuaEastMuji8f', 29.5],
    ['lucua1100Tsutaya9f', 'lucuaEastLoft9f', 33],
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
      `cross-wing route ${fromId} -> ${toId} must perform vertical transfer via 7F or 10F`,
    )
  }

  // 9F (Tsutaya Books / SHARE LOUNGE / LUCUA Osaka LOFT) <-> 10F (LUCUA Dining / Carillon 10F hall)
  // plus full 2F Atrium -> 7F/8F/9F/10F public walk-through
  const legs = [
    ['lucua1100Tsutaya9f', 'lucuaDining'],
    ['lucuaDining', 'lucua1100Tsutaya9f'],
    ['lucua1100ShareLounge9f', 'lucuaDining'],
    ['lucuaEastLoft9f', 'lucuaDining'],
    ['lucuaDining', 'lucuaEastLoft9f'],
    ['lucuaDining', 'carillonLift10'],
    ['carillonLift10', 'lucuaDining'],
    ['atriumPlaza', 'lucua1100Bills7f'],
    ['atriumPlaza', 'lucua1100IsetanMens8f'],
    ['atriumPlaza', 'lucua1100Tsutaya9f'],
    ['atriumPlaza', 'lucuaEastWired7f'],
    ['atriumPlaza', 'lucuaEastMuji8f'],
    ['atriumPlaza', 'lucuaEastDonguri8f'],
    ['atriumPlaza', 'lucuaEastLoft9f'],
    ['lucua1100Outdoor6f', 'lucua1100Bills7f'],
    ['lucuaEastSanrio6f', 'lucuaEastWired7f'],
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

  // Verify 10F East Dining -> 10F Carillon hall stays strictly on 10F (walkable through z ∈ [-63.3, -60.5] portal)
  const carillon10Walk = guide(pin('carillonLift10'))(pin('lucuaDining'))
  assert.ok(
    carillon10Walk.length >= 2 && carillon10Walk.every((pt) => Math.abs(pt.y - 39) < 0.05 && !w.paid(pt)),
    '10F LUCUA Dining -> carillonLift10 must walk level on 10F through the opened East portal',
  )
})

test('Phase 2 VRAM & Culling Discipline: packed OscSignAtlas (0 DoubleSide, <=12% aspect err), loft culling & clean resetArt() disposal', () => {
  resetArt()
  installCanvasMock()
  assert.equal(oscAtlasCount(), 0)
  assert.equal(isOscPbrCached(), false)

  const scene = new T.Scene()
  const update1100Upper = lucua1100UpperArt(scene)
  const updateEastUpper = lucuaEastUpperArt(scene)

  assert.equal(oscAtlasCount(), 7, 'expected 3 LUCUA 1100 + 4 LUCUA East upper OscSignAtlas instances')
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
          assert.ok(
            panel.aspectError <= 0.12,
            `aspect error >12% on ${m.name}/${panel.id}: ${panel.aspectError}`,
          )
        }
      }
    }
  })
  assert.equal(doubleSideCount, 0, 'Phase 2 art must never emit DoubleSide materials')
  assert.ok(atlasMeshes >= 7, `expected >= 7 batched OscSignAtlas meshes, got ${atlasMeshes}`)

  const visibleCount = (p) => {
    update1100Upper(p)
    updateEastUpper(p)
    let n = 0
    for (const child of scene.children) if (child.visible) n++
    return n
  }

  // Standing on 2F Atrium culls ALL Phase 2 7F–9F groups
  assert.equal(visibleCount({ x: 0, y: 6, z: -85 }), 0, 'expected all 7F–9F groups culled at 2F (y=6)')
  // Standing on 9F->10F escalator landing (y=38.2) keeps 9F 6.0 m loft groups visible (dy=6.8)
  assert.ok(visibleCount({ x: -64.4, y: 38.2, z: -72.2 }) > 0, 'expected 9F loft visible near 10F landing (y=38.2)')
  assert.ok(visibleCount({ x: 55.0, y: 38.2, z: -65.85 }) > 0, 'expected East 9F loft visible near 10F landing (y=38.2)')

  resetArt()
  assert.equal(oscAtlasCount(), 0, 'oscAtlasCount must return to 0 after resetArt()')
  assert.equal(isOscPbrCached(), false, 'oscRetailPbr cache must clear after resetArt()')
})

test('Phase 2 4K Survey Spots: all 15 spots exist, are walkable, and pass full shoulder-camera sightline audit', async (t) => {
  assert.equal(PHASE2_SURVEY_SPOTS.length, 15)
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
