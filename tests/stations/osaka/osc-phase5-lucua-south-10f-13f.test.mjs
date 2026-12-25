import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { cameraClip } from '../../../src/core/cameraClip.ts'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftFloor, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint, rampPoint } from '../../../src/core/world.ts'
import {
  daimaruEastLift,
  daimaruInteriorLiftPlaces,
  daimaruInteriorLiftsPlan,
  daimaruSouthExtLift,
} from '../../../src/stations/osaka/lifts/daimaruInteriorLiftsLayout.ts'
import {
  LUCUA_1011_FLOORS,
  lucua1011Hoardings,
  lucuaSouth1011Escalators,
  lucuaSouth1011MeetingPoints,
  lucuaSouth1011Places,
  lucuaSouth1011Ramps,
  lucuaSouth1011Staff,
} from '../../../src/stations/osaka/districts/south/lucuaSouth1011Layout.ts'
import {
  LUCUA_1213_FLOORS,
  lucuaSouth1213Escalators,
  lucuaSouth1213Fixtures,
  lucuaSouth1213MeetingPoints,
  lucuaSouth1213Places,
  lucuaSouth1213Ramps,
  lucuaSouth1213Staff,
} from '../../../src/stations/osaka/districts/south/lucuaSouth1213Layout.ts'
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
const { cube, resetArt } = await import('../../../src/core/art.ts')
const { isOscPbrCached, oscAtlasCount } = await import(
  '../../../src/stations/osaka/districts/oscSharedArt.ts'
)
const { daimaruInteriorLiftsArt } = await import(
  '../../../src/stations/osaka/lifts/daimaruInteriorLiftsArt.ts'
)
const { lucuaSouth1011Art } = await import(
  '../../../src/stations/osaka/districts/south/lucuaSouth1011Art.ts'
)
const { lucuaSouth1213Art } = await import(
  '../../../src/stations/osaka/districts/south/lucuaSouth1213Art.ts'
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

const PHASE5_LUCUA_SOUTH_SURVEY_SPOTS = [
  'daimaru-8f-10f-renovation-shaft',
  'lucua-10f-jojo-iggy',
  'lucua-10f-namco-portal',
  'lucua-10f-gundam-head-lab',
  'lucua-11f-chiikawa-arch',
  'lucua-11f-sanrio-stage',
  'lucua-11f-tamashii-nagano',
  'lucua-12f-jump-shop',
  'lucua-12f-puppet-sunsun',
  'lucua-12f-star-wars-lego',
  'lucua-12f-ultraman-token',
  'lucua-13f-nintendo-osaka',
  'lucua-13f-pokemon-center',
  'lucua-13f-onepiece-capcom',
  'lucua-13f-harry-potter-capcom',
  'lucua-13f-sqex-nexus-popmart',
]

test('Phase 5 Contracts: 52 lifts / 189 landings, <=500 places, compact 2-col lift threshold (>8), 10F–13F pins/staff/hoardings/overlooks & zero CJK in en', () => {
  assert.equal(w.lifts.length, 52)
  assert.equal(
    w.lifts.reduce((sum, l) => sum + l.stops.length, 0),
    189,
  )
  // Approved Umeda Direct-Link Expansion P1 curated places ceiling (<=560)
  assert.ok(w.places.length <= 560, `global places budget exceeded: ${w.places.length} > 560`)

  // daimaruEastLift (#7-10, B2F-14F, 13 stops, skips 4F/5F/9F, compact 2-col threshold > 8)
  assert.deepEqual(daimaruEastLift.levels, [-12, -6, 0, 6, 12, 18, 22, 26, 33, 39, 45, 51, 56])
  assert.deepEqual(daimaruEastLift.numbers, [-2, -1, 1, 2, 3, 6, 7, 8, 10, 11, 12, 13, 14])
  assert.equal(daimaruEastLift.stops.length, 13)
  assert.ok(daimaruEastLift.levels.length > 8, 'daimaruEastLift must trigger compact 2-col #lift-buttons (>8 stops)')
  assert.equal(daimaruEastLift.levels.includes(15) || daimaruEastLift.levels.includes(29.5), false)
  assert.equal(
    daimaruEastLift.numbers.includes(4) ||
      daimaruEastLift.numbers.includes(5) ||
      daimaruEastLift.numbers.includes(9),
    false,
  )

  // daimaruSouthExtLift (#31-33, B1F-16F, 14 stops, -Z on 10F-16F, skips B2F/4F/5F/9F, compact 2-col threshold > 8)
  assert.deepEqual(daimaruSouthExtLift.levels, [-6, 0, 6, 12, 18, 22, 26, 33, 39, 45, 51, 56, 60, 65])
  assert.deepEqual(daimaruSouthExtLift.numbers, [-1, 1, 2, 3, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16])
  assert.equal(daimaruSouthExtLift.stops.length, 14)
  assert.ok(daimaruSouthExtLift.levels.length > 8, 'daimaruSouthExtLift must trigger compact 2-col #lift-buttons (>8 stops)')
  assert.deepEqual(daimaruSouthExtLift.shaft.sides, [-1, 1, 1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1])
  assert.equal(
    daimaruSouthExtLift.levels.includes(-12) ||
      daimaruSouthExtLift.levels.includes(15) ||
      daimaruSouthExtLift.levels.includes(29.5),
    false,
  )
  assert.equal(
    daimaruSouthExtLift.numbers.includes(4) ||
      daimaruSouthExtLift.numbers.includes(5) ||
      daimaruSouthExtLift.numbers.includes(9),
    false,
  )

  // Unique place IDs & zero CJK in English copy across all Phase 5 places + lift pins
  const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/
  const ids = new Set()
  for (const p of w.places) {
    assert.ok(!ids.has(p.id), `duplicate place ID: ${p.id}`)
    ids.add(p.id)
  }
  assert.equal(lucuaSouth1011Places.length, 2)
  assert.equal(lucuaSouth1213Places.length, 3)
  for (const p of [...lucuaSouth1011Places, ...lucuaSouth1213Places, ...daimaruInteriorLiftPlaces]) {
    assert.ok(pin(p.id), `missing Phase 5 pin ${p.id}`)
    assert.equal(w.paid(p), false, `Phase 5 pin ${p.id} must stay public`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.3), p.y, `Phase 5 pin ${p.id} not walkable`)
    assert.equal(cjk.test(p.name.en + ' ' + p.info.en), false, `CJK found in en for ${p.id}`)
  }

  // Staff strictly inside colliders; meeting points walkable & public
  for (const st of [...lucuaSouth1011Staff, ...lucuaSouth1213Staff]) {
    assert.equal(w.walkY(st.x, st.y, st.z, 0.2), undefined, `staff not inside collider: ${JSON.stringify(st)}`)
  }
  for (const mp of [...lucuaSouth1011MeetingPoints, ...lucuaSouth1213MeetingPoints]) {
    assert.equal(w.walkY(mp.x, mp.y, mp.z, 0.35), mp.y, `meeting point blocked: ${JSON.stringify(mp)}`)
    assert.equal(w.paid(mp), false)
  }

  // Exact floorLabel checks across 8F -> 10F -> 11F -> 12F -> 13F -> 14F -> 15F -> 16F
  for (const [x, y, z, expected] of [
    [15.0, 26, 86.6, '8F'],
    [0.0, 33, 82.0, '10F'],
    [7.4, 39, 86.6, '11F'],
    [-20.2, 45, 93.2, '12F'],
    [13.8, 51, 93.8, '13F'],
    [27.5, 51, 99.0, '13F'],
    [17.33, 56, 78.78, '14F'],
    [-18.45, 60, 102.62, '15F'],
    [-18.45, 65, 102.62, '16F'],
  ]) {
    assert.equal(w.floorLabel({ x, y, z }), expected, `floorLabel mismatch at (${x},${y},${z})`)
  }

  // Official 10F-12F "coming soon" hoardings & 13F Far-West SQUARE ENIX NEXUS "2026.12.23 OPEN" hoarding collide properly
  assert.ok(lucua1011Hoardings.some((h) => h.y === 33), 'missing 10F coming soon hoardings')
  assert.ok(lucua1011Hoardings.some((h) => h.y === 39), 'missing 11F coming soon hoardings')
  for (const h of lucua1011Hoardings) {
    const cx = (h.x0 + h.x1) / 2
    const cz = (h.z0 + h.z1) / 2
    assert.equal(w.walkY(cx, h.y, cz, 0.1), undefined, `10F/11F hoarding ${h.id} must block walkY`)
  }
  const comingSoon12f = lucuaSouth1213Fixtures.filter((f) => f.kind === 'comingSoonHoarding')
  assert.ok(comingSoon12f.length >= 4, 'missing 12F coming soon hoardings')
  for (const h of comingSoon12f) {
    const cx = (h.x0 + h.x1) / 2
    const cz = (h.z0 + h.z1) / 2
    assert.equal(w.walkY(cx, h.y, cz, 0.1), undefined, `12F hoarding ${h.id} must block walkY`)
  }
  const sqex = lucuaSouth1213Fixtures.find((f) => f.id === '13f-sqex-hoarding' && f.kind === 'squareEnixHoarding')
  assert.ok(sqex, 'missing 13F Far-West SQUARE ENIX NEXUS hoarding')
  assert.equal(
    w.walkY((sqex.x0 + sqex.x1) / 2, 51, (sqex.z0 + sqex.z1) / 2, 0.1),
    undefined,
    'SQUARE ENIX NEXUS hoarding must block walkY inside',
  )
  assert.equal(w.walkY(-47.8, 51, 87.2, 0.35), 51, 'gallery immediately east of SQUARE ENIX NEXUS hoarding must be walkable')

  // Express core blocked & SE curved glass overlook walkable across all 10F–13F floors
  for (const y of [...LUCUA_1011_FLOORS, ...LUCUA_1213_FLOORS]) {
    assert.equal(w.walkY(10.0, y, 82.0, 0.1), undefined, `express core must block walkY on y=${y}`)
    assert.equal(w.walkY(49.5, y, 111.5, 0.3), y, `SE curved glass overlook blocked on y=${y}`)
    assert.equal(w.paid({ x: 49.5, y, z: 111.5 }), false)
  }
})

test('Phase 5 Continuous Public Routing: 8F -> 10F -> 11F -> 12F -> 13F -> Existing 14F–16F (sunLayout.ts) with 0 paid legs & exact floorLabel progression', async (t) => {
  // All 14 new paired escalators (6 in 10F-11F + 8 in 12F-13F) walkable along both up & down lanes
  assert.equal(lucuaSouth1011Escalators.length, 6)
  assert.equal(lucuaSouth1213Escalators.length, 8)
  const allNewRamps = [...lucuaSouth1011Ramps, ...lucuaSouth1213Ramps]
  assert.equal(allNewRamps.length, 14)
  for (const r of allNewRamps) {
    for (const lane of [-0.5, 0.5]) {
      for (const frac of [0.1, 0.5, 0.9]) {
        const pt = rampPoint(r, r.length * frac, lane * r.w)
        const expectedY = r.from.y + (r.to.y - r.from.y) * frac
        const wy = w.walkY(pt.x, expectedY, pt.z, 0.25)
        assert.ok(wy !== undefined && Math.abs(wy - expectedY) < 0.08, `escalator blocked at ${JSON.stringify(pt)}`)
      }
    }
  }

  // Exact 13F->14F dock arrivals walkable on existing sunLayout.ts 14F (y=56); West stack terminates at 13F
  assert.equal(w.walkY(17.33, 56, 78.78, 0.3), 56, '13F->14F East arrival blocked on 14F')
  assert.equal(w.walkY(-3.1, 56, 100.92, 0.3), 56, '13F->14F South arrival blocked on 14F')
  assert.equal(
    lucuaSouth1213Escalators.filter((e) => e.toY === 56).length,
    2,
    'only East & South stacks dock into 14F (West stack terminates at 13F)',
  )

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)

  // Step-by-step vertical chain: 8F -> 10F -> 11F -> 12F -> 13F -> 14F -> 15F -> 16F
  const floorChain = [
    ['daimaruMensGolf8f', '8F'],
    ['lucuaSouth10f', '10F'],
    ['lucuaSouth11f', '11F'],
    ['lucuaSouth12f', '12F'],
    ['lucuaSouth13fPokemon', '13F'],
    ['lucuaSouth13fNintendo', '13F'],
    ['southDining14', '14F'],
    ['sunPlaza', '15F'],
    ['southDining16', '16F'],
  ]
  const seenLabels = []
  for (let i = 0; i < floorChain.length - 1; i++) {
    const [fromId, fromLabel] = floorChain[i]
    const [toId, toLabel] = floorChain[i + 1]
    const a = pin(fromId)
    const b = pin(toId)
    assert.ok(a && b, `missing pin ${fromId} or ${toId}`)
    assert.equal(w.floorLabel(a), fromLabel)
    assert.equal(w.floorLabel(b), toLabel)
    const path = guide(b)(a)
    assert.ok(path.length >= 2, `no public route ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} leaked into JR paid zone`)
    }
    assert.equal(w.floorLabel(path[0]), fromLabel)
    assert.equal(w.floorLabel(path.at(-1)), toLabel)
    if (seenLabels.at(-1) !== fromLabel) seenLabels.push(fromLabel)
    if (seenLabels.at(-1) !== toLabel) seenLabels.push(toLabel)
  }
  assert.deepEqual(seenLabels, ['8F', '10F', '11F', '12F', '13F', '14F', '15F', '16F'])

  // Reverse & full-building multi-floor routes (0 paid legs)
  for (const [fromId, toId] of [
    ['daimaruMensGolf8f', 'southDining16'],
    ['southDining16', 'daimaruMensGolf8f'],
    ['atriumPlaza', 'lucuaSouth10f'],
    ['atriumPlaza', 'lucuaSouth11f'],
    ['atriumPlaza', 'lucuaSouth12f'],
    ['atriumPlaza', 'lucuaSouth13fPokemon'],
    ['atriumPlaza', 'lucuaSouth13fNintendo'],
    ['lucuaSouth13fNintendo', 'atriumPlaza'],
    ['lucuaSouth13fPokemon', 'sunPlaza'],
    ['lucuaSouth10f', 'southDining14'],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `no public route ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} leaked into JR paid zone`)
    }
  }

  // Dedicated skip-stop lift routes across 10F–16F
  for (const [fromId, toId, expectedLift] of [
    ['daimaruEastLift8', 'daimaruEastLift14', daimaruEastLift],
    ['daimaruEastLiftB2', 'daimaruEastLift13', daimaruEastLift],
    ['daimaruSouthExtLift8', 'daimaruSouthExtLift16', daimaruSouthExtLift],
    ['daimaruSouthExtLiftB1', 'daimaruSouthExtLift15', daimaruSouthExtLift],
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

test('Phase 5 Extended Skip-Stop Lifts (#7–10 B2F–14F & #31–33 B1F–16F): landings, -Z door face on 10F–16F, non-door rejection, LEDs & rides', async (t) => {
  const eastUpper = [33, 39, 45, 51, 56]
  const southUpper = [33, 39, 45, 51, 56, 60, 65]

  for (const [lift, ys] of [
    [daimaruEastLift, eastUpper],
    [daimaruSouthExtLift, southUpper],
  ]) {
    for (const y of ys) {
      const idx = lift.levels.indexOf(y)
      assert.ok(idx >= 0, `${lift.id} missing stop y=${y}`)
      const openSide = lift.shaft.sides[idx]
      const p = landing(lift, y)
      assert.equal(w.paid(p), false)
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

  // Explicit -Z opening check for daimaruSouthExtLift (#31-33) on 10F–16F
  for (const y of southUpper) {
    assert.equal(liftAt(w, { x: -18.45, y, z: 102.62 }), daimaruSouthExtLift)
    assert.equal(liftAt(w, { x: -18.45, y, z: 107.88 }), undefined)
  }

  // Live idle LED check on 10F–16F
  resetArt()
  installCanvasMock()
  const liftScene = new T.Scene()
  const tickLifts = daimaruInteriorLiftsArt(liftScene)
  for (const [lift, ys, portalFloor] of [
    [daimaruEastLift, eastUpper, '14F'],
    [daimaruSouthExtLift, southUpper, '16F'],
  ]) {
    const portal = liftScene.getObjectByName(`Daimaru interior lift ${lift.id} ${portalFloor}`)
    assert.ok(portal, `missing ${portalFloor} portal group for ${lift.id}`)
    const led = findLedCanvas(portal, 256, 128)
    assert.ok(led, `missing 256x128 LED canvas for ${lift.id}`)
    for (const y of ys) {
      const code = liftFloor(lift.numbers[lift.levels.indexOf(y)])
      tickLifts(0, landing(lift, y), undefined)
      assert.equal(led.texts.at(-1), code, `${lift.id} idle LED expected ${code} at y=${y}`)
    }
  }

  // Controller rides skipping 9F (29.5) + forward egress + run-mode preservation
  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  c.toggleRun()

  const rideCases = [
    [daimaruEastLift, [26, 33]],
    [daimaruEastLift, [33, 51]],
    [daimaruEastLift, [51, 56]],
    [daimaruEastLift, [56, 26]],
    [daimaruSouthExtLift, [26, 39]],
    [daimaruSouthExtLift, [39, 60]],
    [daimaruSouthExtLift, [60, 65]],
    [daimaruSouthExtLift, [65, 33]],
  ]
  for (const [lift, [from, to]] of rideCases) {
    const start = landing(lift, from)
    c.warp(start.x, start.y, start.z, 0)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(15), false, 'renovating 4F must not be callable')
    assert.equal(c.takeLift(29.5), false, 'renovating 9F must not be callable')
    assert.equal(c.takeLift(76), false, 'unserved 19F must not be callable')
    assert.equal(c.takeLift(to), true, `${lift.id} failed boarding ${from} -> ${to}`)
    for (let i = 0; i < 1600 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined, `${lift.id} ride did not complete ${from} -> ${to}`)
    assert.equal(c.p.y, to)
    assert.equal(w.paid(c.p), false)
    assert.equal(c.running, true)
    const end = landing(lift, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.06)
    const before = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 20; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(before) > 0.5 && c.p.y === to, `${lift.id} egress walk blocked at y=${to}`)
  }
})

test('Phase 5 VRAM, Art, Hoarding Copy & Coplanar Discipline: 6 packed OscSignAtlas, 0 DoubleSide, 0 combined coplanar, culling & clean resetArt()', () => {
  resetArt()
  installCanvasMock()
  assert.equal(oscAtlasCount(), 0)
  assert.equal(isOscPbrCached(), false)

  const scene = new T.Scene()
  const update1011 = lucuaSouth1011Art(scene)
  const update1213 = lucuaSouth1213Art(scene)
  scene.updateMatrixWorld(true)

  assert.equal(oscAtlasCount(), 6, 'expected 3 (10F-11F + 9F shaft) + 3 (12F-13F) packed OscSignAtlas sheets')
  assert.equal(isOscPbrCached(), true)

  let doubleSideCount = 0
  let atlasMeshes = 0
  const allAtlasTexts = []
  const panels = []
  const matrix = new T.Matrix4()
  const paint = new T.Color()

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
        for (const panel of m.userData.oscAtlasPanels ?? []) {
          assert.ok(panel.aspectError <= 0.12, `aspect error >12% on ${m.name}/${panel.id}: ${panel.aspectError}`)
        }
        const texts = m.map?.image?.texts
        if (Array.isArray(texts)) allAtlasTexts.push(...texts)
      }
    }
    if (!o.isInstancedMesh) return
    const flat = o.geometry.type === 'PlaneGeometry'
    if (!flat && o.geometry !== cube) return
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, matrix)
      const m = matrix.premultiply(o.matrixWorld).elements
      const size = [0, 1, 2].map((k) => Math.abs(m[k]) + Math.abs(m[k + 4]) + (flat ? 0 : Math.abs(m[k + 8])))
      if (o.instanceColor) o.getColorAt(i, paint)
      panels.push({
        center: m.slice(12, 15),
        size,
        normal: flat ? m.slice(8, 11) : null,
        color: o.instanceColor ? paint.getHex() : 0xffffff,
        material: o.material.id,
      })
    }
  })

  assert.equal(doubleSideCount, 0, 'Phase 5 LUCUA SOUTH 10F-13F art must never emit DoubleSide materials')
  assert.equal(atlasMeshes, 6, 'expected 6 batched OscSignAtlas meshes')

  const joinedCopy = allAtlasTexts.join(' ')
  assert.ok(joinedCopy.includes('9F') && joinedCopy.includes('改装中'), 'expected 9F 改装中 hoarding copy on 9F shaft atlas')
  assert.ok(joinedCopy.includes('SQUARE ENIX NEXUS'), 'expected SQUARE ENIX NEXUS hoarding copy on 13F atlas')
  assert.ok(joinedCopy.includes('2026.12.23'), 'expected 2026.12.23 OPEN date on SQUARE ENIX NEXUS hoarding')

  // Combined 10F-13F coplanar overlap audit
  let coplanarDiff = 0
  for (const axis of [0, 1, 2]) {
    const u = (axis + 1) % 3
    const v = (axis + 2) % 3
    for (const sign of [-1, 1]) {
      const groups = new Map()
      for (const panel of panels) {
        if (panel.normal && sign * panel.normal[axis] < 0.99) continue
        const key = Math.round((panel.center[axis] + (sign * panel.size[axis]) / 2) * 10000)
        if (!groups.has(key)) groups.set(key, [])
        groups.get(key).push(panel)
      }
      for (const row of groups.values()) {
        for (let i = 0; i < row.length; i++) {
          for (let j = i + 1; j < row.length; j++) {
            const a = row[i]
            const b = row[j]
            if (a.color === b.color && a.material === b.material) continue
            const ovU = (a.size[u] + b.size[u]) / 2 - Math.abs(a.center[u] - b.center[u])
            const ovV = (a.size[v] + b.size[v]) / 2 - Math.abs(a.center[v] - b.center[v])
            if (ovU > 0.0001 && ovV > 0.0001 && ovU * ovV > 0.01) coplanarDiff++
          }
        }
      }
    }
  }
  assert.equal(coplanarDiff, 0, `combined 10F-13F art must produce 0 large different coplanar overlaps, got ${coplanarDiff}`)

  // Floor culling check: standing far away on 2F Atrium culls all 10F-13F groups
  update1011({ x: 0, y: 6, z: -95 })
  update1213({ x: 0, y: 6, z: -95 })
  const farVisible = scene.children.filter((ch) => ch.visible).length
  assert.equal(farVisible, 0, 'all LUCUA SOUTH 10F-13F groups must cull when far away on 2F Atrium')
  update1011({ x: 0, y: 33, z: 82 })
  update1213({ x: 27.5, y: 51, z: 99 })
  const nearVisible = scene.children.filter((ch) => ch.visible).length
  assert.ok(nearVisible > farVisible, '10F-13F floor groups must activate on floor')

  resetArt()
  assert.equal(oscAtlasCount(), 0, 'oscAtlasCount must return to 0 after resetArt()')
  assert.equal(isOscPbrCached(), false, 'oscRetailPbr cache must clear after resetArt()')
})

test('Phase 5 4K Survey Spots: all 16 LUCUA SOUTH 10F–13F & 8F->10F renovation-shaft spots exist, are walkable, and pass full shoulder-camera sightline audit', async (t) => {
  assert.equal(PHASE5_LUCUA_SOUTH_SURVEY_SPOTS.length, 16)
  const spots = PHASE5_LUCUA_SOUTH_SURVEY_SPOTS.map((name) => {
    const spot = surveySpots.find((s) => s[0] === name)
    assert.ok(spot, `missing Phase 5 survey spot ${name}`)
    const [, x, y, z] = spot
    assert.equal(w.walkY(x, y, z, 0.25), y, `Phase 5 survey spot ${name} (${x}, ${y}, ${z}) is not walkable`)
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
  assert.deepEqual(blocked, [], `Phase 5 survey spot sightline obstructions: ${JSON.stringify(blocked)}`)
})
