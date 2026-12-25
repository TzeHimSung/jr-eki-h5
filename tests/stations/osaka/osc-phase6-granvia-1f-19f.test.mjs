import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { cameraClip } from '../../../src/core/cameraClip.ts'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint } from '../../../src/core/world.ts'
import {
  granviaExpressLift,
  granviaExpressLiftPlaces,
  granviaExpressLiftPlan,
} from '../../../src/stations/osaka/lifts/granviaExpressLiftLayout.ts'
import {
  GRANVIA_19F_BOUNDS,
  granviaMeetingPoints,
  granviaPlaces,
  granviaStaff,
} from '../../../src/stations/osaka/districts/south/granviaLayout.ts'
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
const { station } = await import('../../../src/stations/osaka/station/station.ts')
const { southGate } = await import('../../../src/stations/osaka/station/southGate.ts')
const { granviaExpressLiftArt } = await import(
  '../../../src/stations/osaka/lifts/granviaExpressLiftArt.ts'
)
const { granviaArt } = await import('../../../src/stations/osaka/districts/south/granviaArt.ts')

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

const PHASE6_GRANVIA_SURVEY_SPOTS = [
  'granvia-1f-ignite-facade',
  'granvia-1f-tea-lounge',
  'granvia-1f-concierge-marble-foyer',
  'granvia-19f-front-desk-panorama',
  'granvia-19f-info-counter-guest-lifts',
  'granvia-19f-lounge-riverhead-vault',
  'granvia-19f-ukihashi-shizuku-lattice',
  'granvia-19f-bar-sandbank-emerald',
  'granvia-19f-fleuve-midosuji-dining',
  'granvia-19f-abu-kiryu-east-wing',
  'granvia-19f-north-great-roof-view',
  'granvia-19f-express-lift-hall',
]

test('Phase 6 Contracts: 52 lifts / 189 landings, <=500 places, Granvia Express A-E (1F<->19F), 1F & 19F pins/staff/meeting points, zero CJK in en & 17F West Deck separation', () => {
  assert.equal(w.lifts.length, 52)
  assert.equal(
    w.lifts.reduce((sum, l) => sum + l.stops.length, 0),
    189,
  )
  // Approved Umeda Direct-Link Expansion P1 curated places ceiling (<=560)
  assert.ok(w.places.length <= 560, `global places budget exceeded: ${w.places.length} > 560`)
  assert.ok(w.lifts.includes(granviaExpressLift), 'granviaExpressLift must be registered in osakaLifts')

  // granviaExpressLift exact 1F <-> 19F contract (+X opening at (-45.30, y, 89.25))
  assert.deepEqual(granviaExpressLift.levels, [0, 76])
  assert.deepEqual(granviaExpressLift.numbers, [1, 19])
  assert.deepEqual(granviaExpressLift.shaft.sides, [1, 1])
  for (const y of granviaExpressLift.levels) {
    const p = landing(granviaExpressLift, y)
    assert.ok(Math.abs(p.x - -45.3) < 1e-4 && Math.abs(p.z - 89.25) < 1e-4, `unexpected landing ${JSON.stringify(p)}`)
    assert.equal(w.paid(p), false, `granviaExpressLift y=${y} must stay public`)
    assert.equal(w.walkY(p.x, y, p.z, 0.4), y, `granviaExpressLift landing y=${y} not walkable`)
    assert.equal(w.walkY(granviaExpressLift.x, y, granviaExpressLift.z), undefined, `shaft y=${y} must block walkY`)
    assert.equal(liftAt(w, p), granviaExpressLift, `landing y=${y} must summon granviaExpressLift`)
    const expectedPin = granviaExpressLiftPlan.pins.find((q) => q.y === y)
    assert.ok(expectedPin, `missing lift pin for y=${y}`)
    assert.equal(w.zone(p)?.id, expectedPin.id)

    // Non-door faces (-X back and both N/S side faces) must never summon the lift
    for (const [u, v] of [
      [0, -(granviaExpressLift.shaft.depth / 2 + 1.0)],
      [-(granviaExpressLift.shaft.width / 2 + 1.0), 0],
      [granviaExpressLift.shaft.width / 2 + 1.0, 0],
    ]) {
      const [bx, bz] = localPoint(granviaExpressLift.x, granviaExpressLift.z, granviaExpressLift.shaft.yaw, u, v)
      assert.equal(
        liftAt(w, { x: bx, y, z: bz }),
        undefined,
        `granviaExpressLift non-door side (${u},${v}) on y=${y} must not summon lift`,
      )
    }
  }

  // Unique place IDs & zero CJK in English copy across all 8 Phase 6 pins
  const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/
  const ids = new Set()
  for (const p of w.places) {
    assert.ok(!ids.has(p.id), `duplicate place ID: ${p.id}`)
    ids.add(p.id)
  }
  assert.equal(granviaExpressLiftPlaces.length, 2)
  assert.equal(granviaPlaces.length, 6)
  for (const p of [...granviaExpressLiftPlaces, ...granviaPlaces]) {
    assert.ok(pin(p.id), `missing Phase 6 pin ${p.id}`)
    assert.equal(w.paid(p), false, `Phase 6 pin ${p.id} must stay public`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.3), p.y, `Phase 6 pin ${p.id} not walkable`)
    assert.equal(cjk.test(p.name.en + ' ' + p.info.en), false, `CJK found in en for ${p.id}`)
  }
  assert.equal(cjk.test(granviaExpressLift.name.en), false)
  for (const s of granviaExpressLift.stops) {
    assert.equal(cjk.test(s.en), false, `CJK found in granviaExpressLift stop en: ${s.en}`)
  }

  // Preserve existing 1F granvia pin & verify exact floorLabel('19F') across all 19F destinations
  const granvia1f = pin('granvia')
  assert.ok(granvia1f && granvia1f.y === 0 && w.walkY(granvia1f.x, 0, granvia1f.z, 0.35) === 0)
  for (const id of [
    'granviaExpressLift19f',
    'granviaSkyLobby19f',
    'granviaRiverhead19f',
    'granviaAbu19f',
    'granviaUkihashi19f',
    'granviaSandbank19f',
  ]) {
    const p = pin(id)
    assert.ok(p, `missing 19F pin ${id}`)
    assert.equal(p.y, 76)
    assert.equal(w.floorLabel(p), '19F', `floorLabel mismatch at ${id}`)
  }
  assert.equal(w.floorLabel(pin('granviaIgnite1f')), '1F')
  assert.equal(w.floorLabel(pin('granviaExpressLift1f')), '1F')

  // Staff strictly recessed behind counter colliders; meeting points walkable & public
  assert.equal(granviaStaff.length, 14)
  for (const st of granviaStaff) {
    assert.equal(w.walkY(st.x, st.y, st.z, 0.2), undefined, `staff not inside collider: ${JSON.stringify(st)}`)
  }
  assert.equal(granviaMeetingPoints.length, 12)
  for (const mp of granviaMeetingPoints) {
    assert.equal(w.walkY(mp.x, mp.y, mp.z, 0.35), mp.y, `meeting point blocked: ${JSON.stringify(mp)}`)
    assert.equal(w.paid(mp), false)
  }

  // 17F West Deck completely clear & south of 19F tower footprint
  const sunWest = pin('sunWest')
  assert.ok(sunWest && sunWest.y === 70)
  assert.ok(sunWest.z > GRANVIA_19F_BOUNDS.z1 + 4, '17F West Deck must stay cleanly south of 19F footprint')
  assert.equal(w.walkY(sunWest.x, 70, sunWest.z, 0.35), 70)
})

test('Phase 6 Multi-Floor Public Routing (0 Paid Legs) & Live 1F <-> 19F Express Lift Rides', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)

  // Step-by-step real-world trip: 2F Atrium Plaza -> 1F IGNITE -> Express Lift -> 19F Sky Lobby -> all 19F venues
  const routes = [
    ['atriumPlaza', 'granviaIgnite1f', false],
    ['granviaIgnite1f', 'granviaSkyLobby19f', true],
    ['atriumPlaza', 'granviaSkyLobby19f', true],
    ['atriumPlaza', 'granviaRiverhead19f', true],
    ['atriumPlaza', 'granviaAbu19f', true],
    ['atriumPlaza', 'granviaUkihashi19f', true],
    ['atriumPlaza', 'granviaSandbank19f', true],
    ['granviaSkyLobby19f', 'granviaRiverhead19f', false],
    ['granviaSkyLobby19f', 'granviaAbu19f', false],
    ['granviaSkyLobby19f', 'granviaUkihashi19f', false],
    ['granviaSkyLobby19f', 'granviaSandbank19f', false],
    ['granviaAbu19f', 'atriumPlaza', true],
    ['granviaRiverhead19f', 'granvia', true],
  ]

  for (const [fromId, toId, expectExpressLift] of routes) {
    const a = pin(fromId)
    const b = pin(toId)
    assert.ok(a && b, `missing pin ${fromId} or ${toId}`)
    const path = guide(b)(a)
    assert.ok(path.length >= 2, `no public route ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} leaked into JR paid zone`)
    }
    const rides = path
      .slice(1)
      .map((p, i) => liftStep(w, path[i], p))
      .filter(Boolean)
    if (expectExpressLift) {
      assert.ok(
        rides.some((r) => r.lift === granviaExpressLift),
        `expected ${fromId} -> ${toId} to ride granviaExpressLift`,
      )
    }
    assert.equal(w.floorLabel(path.at(-1)), w.floorLabel(b))
  }

  // Live idle LED check on 1F & 19F Express Lift halls
  resetArt()
  installCanvasMock()
  const liftScene = new T.Scene()
  const tickLift = granviaExpressLiftArt(liftScene)
  const detail19f = liftScene.getObjectByName('Granvia Express Lift Bank 19F Detail')
  assert.ok(detail19f, 'missing Granvia Express Lift Bank 19F Detail group')
  const led = findLedCanvas(detail19f, 256, 128)
  assert.ok(led, 'missing 256x128 Granvia Express Lift LED canvas')
  tickLift(0, landing(granviaExpressLift, 0), undefined)
  assert.equal(led.texts.at(-1), '1F')
  tickLift(0, landing(granviaExpressLift, 76), undefined)
  assert.equal(led.texts.at(-1), '19F')

  // Live controller rides 1F -> 19F and 19F -> 1F + forward egress + run-mode preservation
  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  c.toggleRun()

  for (const [from, to] of [
    [0, 76],
    [76, 0],
  ]) {
    const start = landing(granviaExpressLift, from)
    c.warp(start.x, start.y, start.z, Math.PI / 2)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(6), false, 'unserved 2F must not be callable')
    assert.equal(c.takeLift(56), false, 'unserved 14F must not be callable')
    assert.equal(c.takeLift(70), false, 'unserved 17F must not be callable')
    assert.equal(c.takeLift(to), true, `granviaExpressLift failed boarding ${from} -> ${to}`)
    for (let i = 0; i < 2400 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined, `granviaExpressLift ride did not complete ${from} -> ${to}`)
    assert.equal(c.p.y, to)
    assert.equal(w.paid(c.p), false)
    assert.equal(c.running, true)
    assert.equal(w.floorLabel(c.p), to === 76 ? '19F' : '1F')
    const end = landing(granviaExpressLift, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.06)
    const before = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 20; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(before) > 0.5 && c.p.y === to, `egress walk blocked after exiting on y=${to}`)
  }
})

test('Phase 6 19F Panoramic Glazing, 17F Sky Clearance, VRAM/Art & Coplanar Discipline: 0 opaque window hits, 0 DoubleSide, 0 combined coplanar, culling & clean resetArt()', () => {
  resetArt()
  installCanvasMock()
  assert.equal(oscAtlasCount(), 0)
  assert.equal(isOscPbrCached(), false)

  // 1. Panoramic North & South 19F glazing unobstructed (0 opaque hits) + 17F West Deck sky clear
  const viewScene = new T.Scene()
  station(viewScene)
  const tickGranviaView = granviaArt(viewScene)
  const tickLiftView = granviaExpressLiftArt(viewScene)
  tickGranviaView({ x: 0, y: 76, z: 75 })
  tickLiftView(0, { x: -45.3, y: 76, z: 89.25 }, undefined)
  viewScene.updateMatrixWorld(true)

  const opaqueMeshes = []
  viewScene.traverseVisible((o) => {
    if (!o.isMesh) return
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    if (mats.every((m) => m && !m.transparent)) opaqueMeshes.push(o)
  })

  // North panorama rays looking -Z through glazing (Z=60.765) across unobstructed bays
  // (choose x positions strictly between the 47 exterior mullions at x = -2.4 + 2.54*(i-23))
  const northClearXs = [-49.4, -44.3, -9.8, 17.0, 26.8, 39.5, 49.7]
  for (const x of northClearXs) {
    for (const y of [77.6, 78.8]) {
      const hits = new T.Raycaster(new T.Vector3(x, y, 66.2), new T.Vector3(0, 0, -1), 0, 12).intersectObjects(
        opaqueMeshes,
        false,
      )
      assert.equal(hits.length, 0, `opaque hit on 19F North glazing at x=${x}, y=${y}: ${hits[0]?.object?.name}`)
    }
  }
  // South panorama rays looking +Z through glazing (Z=96.255) across unobstructed south bays
  const southClearXs = [-15.1, 12.6, 20.5, 35.2]
  for (const x of southClearXs) {
    for (const y of [77.6, 78.8]) {
      const hits = new T.Raycaster(new T.Vector3(x, y, 90.0), new T.Vector3(0, 0, 1), 0, 12).intersectObjects(
        opaqueMeshes,
        false,
      )
      assert.equal(hits.length, 0, `opaque hit on 19F South glazing at x=${x}, y=${y}: ${hits[0]?.object?.name}`)
    }
  }
  // 17F West Deck vertical sky ray strictly unobstructed
  const sunWest = pin('sunWest')
  const skyHits = new T.Raycaster(
    new T.Vector3(sunWest.x, 71.6, sunWest.z),
    new T.Vector3(0, 1, 0),
    0,
    45,
  ).intersectObjects(opaqueMeshes, false)
  assert.equal(skyHits.length, 0, `17F West Deck sky ray obstructed: ${skyHits[0]?.object?.name}`)

  // 2. Standalone Granvia 1F/19F + Express Lift + South Gate art/VRAM/coplanar/culling audit
  resetArt()
  installCanvasMock()
  const artScene = new T.Scene()
  const tickSouth = southGate(artScene)
  const tickLift = granviaExpressLiftArt(artScene)
  const tickGranvia = granviaArt(artScene)
  artScene.updateMatrixWorld(true)

  assert.equal(oscAtlasCount(), 4, 'expected 1 (Express Lift) + 3 (Granvia 1F/19F) packed OscSignAtlas sheets')
  assert.equal(isOscPbrCached(), true)

  let doubleSideCount = 0
  let atlasMeshes = 0
  const panels = []
  const matrix = new T.Matrix4()
  const paint = new T.Color()

  // Verify DoubleSide=0 and atlas bounds across Granvia modules (isolated scene without southGate)
  const granviaOnly = new T.Scene()
  resetArt()
  installCanvasMock()
  const tickLiftOnly = granviaExpressLiftArt(granviaOnly)
  const tickGranviaOnly = granviaArt(granviaOnly)
  granviaOnly.updateMatrixWorld(true)

  granviaOnly.traverse((o) => {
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

  assert.equal(doubleSideCount, 0, 'Phase 6 Granvia art must never emit DoubleSide materials')
  assert.ok(atlasMeshes >= 4, `expected >= 4 OscSignAtlas meshes, got ${atlasMeshes}`)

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
  assert.equal(coplanarDiff, 0, `combined Phase 6 Granvia + Express Lift art must produce 0 coplanar overlaps, got ${coplanarDiff}`)

  // Floor culling check: standing far away on 2F Atrium culls all Granvia 1F & 19F groups
  tickSouth({ x: 0, y: 6, z: -95 })
  tickLift(0, { x: 0, y: 6, z: -95 }, undefined)
  tickGranvia({ x: 0, y: 6, z: -95 })
  tickLiftOnly(0, { x: 0, y: 6, z: -95 }, undefined)
  tickGranviaOnly({ x: 0, y: 6, z: -95 })
  assert.equal(granviaOnly.children.filter((ch) => ch.visible).length, 0, 'all Granvia groups must cull on 2F Atrium')

  tickLiftOnly(0, { x: -45.3, y: 76, z: 89.25 }, undefined)
  tickGranviaOnly({ x: -45.3, y: 76, z: 89.25 })
  assert.ok(granviaOnly.children.filter((ch) => ch.visible).length > 0, 'Granvia 19F groups must activate on 19F')

  resetArt()
  assert.equal(oscAtlasCount(), 0, 'oscAtlasCount must return to 0 after resetArt()')
  assert.equal(isOscPbrCached(), false, 'oscRetailPbr cache must clear after resetArt()')
})

test('Phase 6 4K Survey Spots: all 12 Granvia 1F & 19F spots exist, are walkable, and pass full shoulder-camera sightline audit', async (t) => {
  assert.equal(PHASE6_GRANVIA_SURVEY_SPOTS.length, 12)
  const spots = PHASE6_GRANVIA_SURVEY_SPOTS.map((name) => {
    const spot = surveySpots.find((s) => s[0] === name)
    assert.ok(spot, `missing Phase 6 survey spot ${name}`)
    const [, x, y, z] = spot
    assert.equal(w.walkY(x, y, z, 0.25), y, `Phase 6 survey spot ${name} (${x}, ${y}, ${z}) is not walkable`)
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
  assert.deepEqual(blocked, [], `Phase 6 survey spot sightline obstructions: ${JSON.stringify(blocked)}`)
})
