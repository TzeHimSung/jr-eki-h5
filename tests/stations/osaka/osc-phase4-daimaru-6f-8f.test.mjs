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
  daimaruShuttle34Lift,
  daimaruSouthExtLift,
} from '../../../src/stations/osaka/lifts/daimaruInteriorLiftsLayout.ts'
import {
  DAIMARU_MID_FLOORS,
  daimaru8fFutureEscZones,
  daimaruMidEscalators,
  daimaruMidMeetingPoints,
  daimaruMidPlaces,
  daimaruMidRamps,
  daimaruMidStaff,
} from '../../../src/stations/osaka/districts/south/daimaruMidLayout.ts'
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
const { daimaruMidArt } = await import(
  '../../../src/stations/osaka/districts/south/daimaruMidArt.ts'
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

const PHASE4_DAIMARU_SURVEY_SPOTS = [
  'daimaru-6f-toki-portal',
  'daimaru-3f-6f-renovation-shaft',
  'daimaru-6f-expo2025',
  'daimaru-6f-toptoy-ladies',
  'daimaru-6f-harbs',
  'daimaru-7f-art-gallery',
  'daimaru-7f-mofusand-bags',
  'daimaru-7f-cacao-sampaka',
  'daimaru-8f-golf-mens',
  'daimaru-8f-rankan',
  'daimaru-8f-se-overlook',
]

test('Phase 4 Contracts: 55 lifts / 204 landings, 6F–8F pins/staff/meeting points, zero CJK in en, SE overlook, SW cafes, express core & active 8F->10F zones', () => {
  assert.ok(w.lifts.length >= 55, `expected >= 55 lifts, got ${w.lifts.length}`)
  assert.ok(
    w.lifts.reduce((sum, l) => sum + l.stops.length, 0) >= 204,
    'expected >= 204 lift landings',
  )

  // Skip-stop lift definitions (#7-10 & #31-33 skip 4F/5F & 9F cleanly)
  assert.deepEqual(daimaruEastLift.levels, [-12, -6, 0, 6, 12, 18, 22, 26, 33, 39, 45, 51, 56])
  assert.deepEqual(daimaruEastLift.numbers, [-2, -1, 1, 2, 3, 6, 7, 8, 10, 11, 12, 13, 14])
  assert.equal(daimaruEastLift.stops.length, 13)
  assert.equal(daimaruEastLift.levels.includes(15), false)
  assert.equal(daimaruEastLift.numbers.includes(4) || daimaruEastLift.numbers.includes(5), false)

  assert.deepEqual(daimaruSouthExtLift.levels, [-6, 0, 6, 12, 18, 22, 26, 33, 39, 45, 51, 56, 60, 65])
  assert.deepEqual(daimaruSouthExtLift.numbers, [-1, 1, 2, 3, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16])
  assert.equal(daimaruSouthExtLift.stops.length, 14)
  assert.deepEqual(daimaruSouthExtLift.shaft.sides, [-1, 1, 1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1])
  assert.equal(daimaruSouthExtLift.levels.includes(15), false)
  assert.equal(daimaruSouthExtLift.numbers.includes(4) || daimaruSouthExtLift.numbers.includes(5), false)

  assert.deepEqual(daimaruShuttle34Lift.levels, [6, 12])

  // Unique place IDs & zero CJK in English copy across all Phase 4 places + lift pins
  const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/
  const ids = new Set()
  for (const p of w.places) {
    assert.ok(!ids.has(p.id), `duplicate place ID: ${p.id}`)
    ids.add(p.id)
  }
  for (const p of [...daimaruMidPlaces, ...daimaruInteriorLiftPlaces]) {
    assert.ok(pin(p.id), `missing Phase 4 pin ${p.id}`)
    assert.equal(w.paid(p), false, `Phase 4 pin ${p.id} must stay public`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.3), p.y, `Phase 4 pin ${p.id} not walkable`)
    assert.equal(cjk.test(p.name.en + ' ' + p.info.en), false, `CJK found in en for ${p.id}`)
  }

  // Staff strictly inside collision boxes; meeting points walkable
  assert.equal(daimaruMidStaff.length, 18)
  for (const st of daimaruMidStaff) {
    assert.equal(w.walkY(st.x, st.y, st.z, 0.2), undefined, `staff not inside collider: ${JSON.stringify(st)}`)
  }
  assert.equal(daimaruMidMeetingPoints.length, 15)
  for (const mp of daimaruMidMeetingPoints) {
    assert.equal(w.walkY(mp.x, mp.y, mp.z, 0.35), mp.y, `meeting point blocked: ${JSON.stringify(mp)}`)
    assert.equal(w.paid(mp), false)
  }

  // Floor labels across 5F Toki-no-Hiroba <-> 6F/7F/8F Daimaru
  assert.equal(w.floorLabel({ x: 0, y: 18, z: 58.2 }), '5F')
  assert.equal(w.floorLabel({ x: 0, y: 18, z: 63.5 }), '6F')
  assert.equal(w.floorLabel({ x: -14.0, y: 18, z: 85.0 }), '6F')
  assert.equal(w.floorLabel({ x: 32.4, y: 22, z: 79.0 }), '7F')
  assert.equal(w.floorLabel({ x: 15.0, y: 26, z: 86.6 }), '8F')
  assert.equal(w.floorLabel({ x: 49.5, y: 26, z: 111.5 }), '8F')

  // SE Curved Glass panoramic overlook & SW flagship cafe alcoves walkable across 6F-8F
  for (const y of DAIMARU_MID_FLOORS) {
    for (const [x, z, label] of [
      [46.5, 108.5, 'SE curved glass center'],
      [49.5, 111.5, 'SE curved glass south'],
      [55.5, 111.0, 'SE curved glass rim'],
      [53.0, 102.0, 'SE curved glass east'],
      [-57.0, 106.5, 'SW cafe alcove north'],
      [-56.5, 113.0, 'SW cafe alcove interior'],
    ]) {
      assert.equal(w.walkY(x, y, z, 0.3), y, `${label} not walkable on y=${y}`)
      assert.equal(w.paid({ x, y, z }), false)
    }
    // southLocalLift express core blocked on 6F-8F
    assert.equal(w.walkY(10.0, y, 82.0, 0.1), undefined, `express core must block walkY on y=${y}`)
  }

  // Phase 5 8F->10F escalator approaches clear of shops/fixtures (walkable clear of newels)
  assert.equal(daimaru8fFutureEscZones.length, 3)
  for (const [x, z, label] of [
    [30.5, 78.78, 'futureEast8to10 approach'],
    [-15.8, 100.92, 'futureSouth8to10 approach'],
    [-24.0, 84.0, 'futureWest8to10 approach'],
  ]) {
    assert.equal(w.walkY(x, 26, z, 0.3), 26, `8F->10F approach ${label} blocked`)
  }
})

test('Phase 4 Seamless 5F Toki-no-Hiroba <-> Daimaru 6F Walk-Through & 3F->6F->7F->8F Multi-Floor Public Routing', async (t) => {
  // 1. Continuous walkability across 5F Toki-no-Hiroba -> opened 5.90 m portal -> Daimaru 6F
  for (const x of [-2.2, 0.0, 2.2]) {
    for (let z = 58.2; z <= 85.0; z += 0.8) {
      if (x === 0 && z > 84) continue
      assert.equal(w.walkY(x, 18, z, 0.3), 18, `5F->6F walk-through blocked at (${x}, 18, ${z.toFixed(1)})`)
      assert.equal(w.paid({ x, y: 18, z }), false)
    }
  }
  assert.equal(w.floorLabel({ x: 0, y: 18, z: 58.2 }), '5F')
  assert.equal(w.floorLabel({ x: 0, y: 18, z: 63.5 }), '6F')
  assert.equal(w.floorLabel({ x: 0, y: 18, z: 85.0 }), '6F')

  // 2. All 9 paired escalators walkable along both up and down lanes
  assert.equal(daimaruMidEscalators.length, 9)
  assert.equal(daimaruMidRamps.length, 9)
  for (const r of daimaruMidRamps) {
    for (const lane of [-0.5, 0.5]) {
      for (const frac of [0.1, 0.5, 0.9]) {
        const pt = rampPoint(r, r.length * frac, lane * r.w)
        const expectedY = r.from.y + (r.to.y - r.from.y) * frac
        const wy = w.walkY(pt.x, expectedY, pt.z, 0.25)
        assert.ok(wy !== undefined && Math.abs(wy - expectedY) < 0.08, `escalator blocked at ${JSON.stringify(pt)}`)
      }
    }
  }

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)

  // 3. Seamless 5F Toki-no-Hiroba <-> 6F Daimaru public->public routing (0 paid legs, stays on y=18)
  for (const [fromId, toId] of [
    ['tokiPlaza', 'daimaruExpo6f'],
    ['daimaruExpo6f', 'tokiPlaza'],
    ['daimaru6fToki', 'daimaruExpo6f'],
    ['daimaruExpo6f', 'daimaru6fToki'],
    ['atriumLift5', 'daimaruExpo6f'],
  ]) {
    const a = pin(fromId)
    const b = pin(toId)
    assert.ok(a && b, `missing pin ${fromId} or ${toId}`)
    const path = guide(b)(a)
    assert.ok(path.length >= 2, `no public route ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} leaked into paid zone`)
      assert.equal(Math.round(pt.y), 18, `5F<->6F route ${fromId} -> ${toId} left y=18`)
    }
    const labels = new Set(path.map((pt) => w.floorLabel(pt)))
    assert.ok(labels.has('5F') && labels.has('6F'), `expected 5F and 6F labels along ${fromId} -> ${toId}`)
  }

  // 4. 3F -> 6F -> 7F -> 8F -> SE Overlook multi-floor routing & floorLabel progression
  const chain = [
    ['daimaruLuxury3f', '3F', 'daimaruExpo6f', '6F'],
    ['daimaruExpo6f', '6F', 'daimaruArtGallery7f', '7F'],
    ['daimaruArtGallery7f', '7F', 'daimaruMensGolf8f', '8F'],
    ['daimaruMensGolf8f', '8F', 'daimaruSeOverlook8f', '8F'],
    ['daimaruLuxury3f', '3F', 'daimaruSeOverlook8f', '8F'],
    ['daimaruSeOverlook8f', '8F', 'daimaruLuxury3f', '3F'],
    ['tokiPlaza', '5F', 'daimaruSeOverlook8f', '8F'],
    ['atriumPlaza', '2F', 'daimaruSeOverlook8f', '8F'],
  ]
  for (const [fromId, fromLabel, toId, toLabel] of chain) {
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
  }

  // 5. Skip-stop lift routing check for #7-10 & #31-33
  for (const [fromId, toId, expectedLift] of [
    ['daimaruEastLift3', 'daimaruEastLift8', daimaruEastLift],
    ['daimaruEastLiftB2', 'daimaruEastLift6', daimaruEastLift],
    ['daimaruSouthExtLift3', 'daimaruSouthExtLift8', daimaruSouthExtLift],
    ['daimaruSouthExtLiftB1', 'daimaruSouthExtLift7', daimaruSouthExtLift],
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

test('Phase 4 Skip-Stop Lifts (#7–10 & #31–33) on 6F–8F: landings, -Z door face, non-door rejection, LEDs & rides', async (t) => {
  for (const lift of [daimaruEastLift, daimaruSouthExtLift]) {
    for (const y of DAIMARU_MID_FLOORS) {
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

  // Explicit -Z opening check for South Ext (#31-33) on 6F-8F
  for (const y of DAIMARU_MID_FLOORS) {
    assert.equal(liftAt(w, { x: -18.45, y, z: 102.62 }), daimaruSouthExtLift)
    assert.equal(liftAt(w, { x: -18.45, y, z: 107.88 }), undefined)
  }

  // Live idle LED check on 6F, 7F, 8F
  resetArt()
  installCanvasMock()
  const liftScene = new T.Scene()
  const tickLifts = daimaruInteriorLiftsArt(liftScene)
  for (const lift of [daimaruEastLift, daimaruSouthExtLift]) {
    const portal = liftScene.getObjectByName(`Daimaru interior lift ${lift.id} 8F`)
    assert.ok(portal, `missing 8F portal group for ${lift.id}`)
    const led = findLedCanvas(portal, 256, 128)
    assert.ok(led, `missing 256x128 LED canvas for ${lift.id}`)
    for (const y of DAIMARU_MID_FLOORS) {
      const code = liftFloor(lift.numbers[lift.levels.indexOf(y)])
      tickLifts(0, landing(lift, y), undefined)
      assert.equal(led.texts.at(-1), code, `${lift.id} idle LED expected ${code} at y=${y}`)
    }
  }

  // Controller rides skipping 4F/5F + forward egress + run-mode preservation
  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  c.toggleRun()

  const rideCases = [
    [daimaruEastLift, [12, 18]],
    [daimaruEastLift, [18, 26]],
    [daimaruEastLift, [26, 22]],
    [daimaruEastLift, [22, 12]],
    [daimaruSouthExtLift, [12, 18]],
    [daimaruSouthExtLift, [18, 26]],
    [daimaruSouthExtLift, [26, 12]],
  ]
  for (const [lift, [from, to]] of rideCases) {
    const start = landing(lift, from)
    c.warp(start.x, start.y, start.z, 0)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(15), false, 'renovating 4F must not be callable')
    assert.equal(c.takeLift(76), false, 'unserved 19F must not be callable')
    assert.equal(c.takeLift(to), true, `${lift.id} failed boarding ${from} -> ${to}`)
    for (let i = 0; i < 1200 && c.ride; i++) c.frame(1 / 60, i / 60)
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

test('Phase 4 VRAM, Art & Coplanar Discipline: 4 packed OscSignAtlas, 0 DoubleSide, 0 coplanar, floor culling & clean resetArt()', () => {
  resetArt()
  installCanvasMock()
  assert.equal(oscAtlasCount(), 0)
  assert.equal(isOscPbrCached(), false)

  const scene = new T.Scene()
  const updateMid = daimaruMidArt(scene)
  scene.updateMatrixWorld(true)

  assert.equal(oscAtlasCount(), 4, 'expected 4 packed OscSignAtlas sheets (6F, 7F, 8F, 4F-5F shafts)')
  assert.equal(isOscPbrCached(), true)

  let doubleSideCount = 0
  let atlasMeshes = 0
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

  assert.equal(doubleSideCount, 0, 'Phase 4 Daimaru 6F-8F art must never emit DoubleSide materials')
  assert.equal(atlasMeshes, 4, 'expected 4 batched OscSignAtlas meshes')

  // Coplanar overlap audit across daimaruMidArt instances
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
  assert.equal(coplanarDiff, 0, `daimaruMidArt must produce 0 large different coplanar overlaps, got ${coplanarDiff}`)

  // Floor culling check: standing far away on 2F Atrium culls Daimaru 6F-8F groups
  updateMid({ x: 0, y: 6, z: -95 })
  const farVisible = scene.children.filter((ch) => ch.visible).length
  assert.equal(farVisible, 0, 'all Daimaru 6F-8F groups must cull when far away on 2F Atrium')
  updateMid({ x: 0, y: 18, z: 80 })
  const mid6Visible = scene.children.filter((ch) => ch.visible).length
  assert.ok(mid6Visible > farVisible, '6F interior and 4F-5F shafts must activate on 6F')

  resetArt()
  assert.equal(oscAtlasCount(), 0, 'oscAtlasCount must return to 0 after resetArt()')
  assert.equal(isOscPbrCached(), false, 'oscRetailPbr cache must clear after resetArt()')
})

test('Phase 4 4K Survey Spots: all 11 Daimaru 6F–8F & renovation-shaft spots exist, are walkable, and pass full shoulder-camera sightline audit', async (t) => {
  assert.equal(PHASE4_DAIMARU_SURVEY_SPOTS.length, 11)
  const spots = PHASE4_DAIMARU_SURVEY_SPOTS.map((name) => {
    const spot = surveySpots.find((s) => s[0] === name)
    assert.ok(spot, `missing Phase 4 survey spot ${name}`)
    const [, x, y, z] = spot
    assert.equal(w.walkY(x, y, z, 0.25), y, `Phase 4 survey spot ${name} (${x}, ${y}, ${z}) is not walkable`)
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
  assert.deepEqual(blocked, [], `Phase 4 survey spot sightline obstructions: ${JSON.stringify(blocked)}`)
})
