import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { cameraClip } from '../../../src/core/cameraClip.ts'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { beltCenter, rampPoint } from '../../../src/core/world.ts'
import { shopRuns } from '../../../src/stations/osaka/districts/underground/shoppingLanes.ts'
import {
  KITTE_B1_Y,
  kitteB1MeetingPoints,
  kitteB1Plan,
  kitteB1Staff,
  kitteB1SurveySpots,
} from '../../../src/stations/osaka/districts/west/kitteB1Layout.ts'
import {
  KITTE_4F_Y,
  KITTE_5F_Y,
  KITTE_6F_Y,
  kitte3fEscalatorRamps,
  kitte4fEscalatorRamps,
  kitte5fEscalatorRamps,
  kitteUpperMeetingPoints,
  kitteUpperPlan,
  kitteUpperStaff,
  kitteUpperSurveySpots,
} from '../../../src/stations/osaka/districts/west/kitteUpperLayout.ts'
import {
  kitteLift,
  kitteLiftPlan,
  kitteLifts,
  kitteSunkenLift,
} from '../../../src/stations/osaka/lifts/kitteLiftLayout.ts'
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
const { jpTower, kitte } = await import('../../../src/stations/osaka/districts/west/kitte.ts')
const { kitteB1Art } = await import('../../../src/stations/osaka/districts/west/kitteB1Art.ts')
const { kitteUpperArt } = await import('../../../src/stations/osaka/districts/west/kitteUpperArt.ts')
const { kitteLiftArt } = await import('../../../src/stations/osaka/lifts/kitteLiftArt.ts')

const read = async (f) =>
  gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('Phase 2 Contracts: >=55 lifts / >=204 landings, >=511 places, unique IDs, trilingual copy (0 CJK in en), staff/meeting points, floorLabel 4F-6F & ambience', () => {
  assert.ok(w.lifts.length >= 55, `expected >= 55 lifts, got ${w.lifts.length}`)
  assert.ok(
    w.lifts.reduce((sum, l) => sum + l.stops.length, 0) >= 204,
    'expected >= 204 lift landings',
  )
  assert.ok(w.places.length >= 511, `curated places regression: ${w.places.length} < 511`)
  assert.equal(kitteLifts.length, 2)
  assert.ok(w.lifts.includes(kitteLift))
  assert.ok(w.lifts.includes(kitteSunkenLift))

  // Legacy generic KITTE B1 rows removed from shoppingLanes.ts
  assert.equal(
    shopRuns.some((r) => r.site.x === -252 && r.site.z === 94),
    false,
    'legacy KITTE B1 shoppingLanes rows must be removed',
  )

  // Unique place IDs across whole station
  const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/
  const ids = new Set()
  for (const p of w.places) {
    assert.ok(!ids.has(p.id), `duplicate place ID: ${p.id}`)
    ids.add(p.id)
  }

  // All Phase 2 pins (2 B1 + 6 Upper + kitteLift6 + kitteSunkenLiftB1)
  const expectedFloorLabel = new Map([
    [KITTE_B1_Y, 'B1'],
    [KITTE_4F_Y, '4F'],
    [KITTE_5F_Y, '5F'],
    [KITTE_6F_Y, '6F'],
  ])
  const newLiftPins = kitteLiftPlan.pins.filter((p) => p.id === 'kitteLift6' || p.id === 'kitteSunkenLiftB1')
  assert.equal(kitteB1Plan.pins.length, 2)
  assert.equal(kitteUpperPlan.pins.length, 6)
  assert.equal(newLiftPins.length, 2)

  for (const p of [...kitteB1Plan.pins, ...kitteUpperPlan.pins, ...newLiftPins]) {
    assert.ok(pin(p.id), `missing Phase 2 pin ${p.id}`)
    assert.equal(w.paid(p), false, `Phase 2 pin ${p.id} must stay public`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.35), p.y, `Phase 2 pin ${p.id} not walkable`)
    assert.equal(w.floorLabel(p), expectedFloorLabel.get(p.y), `floorLabel mismatch on ${p.id}`)
    assert.ok(p.name['zh-CN']?.trim() && p.name.en?.trim() && p.jp?.trim(), `incomplete names on ${p.id}`)
    assert.ok(p.info?.['zh-CN']?.trim() && p.info?.en?.trim(), `incomplete info on ${p.id}`)
    assert.equal(cjk.test(p.name.en + ' ' + p.info.en), false, `CJK found in en for ${p.id}`)
  }

  for (const lift of kitteLifts) {
    assert.equal(cjk.test(lift.name.en), false, `CJK in lift name.en: ${lift.name.en}`)
    for (const stop of lift.stops) {
      assert.equal(cjk.test(stop.en), false, `CJK in lift stop en: ${stop.en}`)
    }
  }

  // Behind-counter staff recessed inside colliders; meeting points walkable & public
  assert.equal(kitteB1Staff.length, 8)
  assert.equal(kitteUpperStaff.length, 11)
  for (const st of [...kitteB1Staff, ...kitteUpperStaff]) {
    assert.equal(
      w.walkY(st.x, st.y, st.z, 0.2),
      undefined,
      `staff must stand behind counter collider: ${JSON.stringify(st)}`,
    )
  }

  assert.equal(kitteB1MeetingPoints.length, 6)
  assert.equal(kitteUpperMeetingPoints.length, 10)
  for (const mp of [...kitteB1MeetingPoints, ...kitteUpperMeetingPoints]) {
    assert.equal(w.walkY(mp.x, mp.y, mp.z, 0.35), mp.y, `meeting point blocked: ${JSON.stringify(mp)}`)
    assert.equal(w.paid(mp), false)
  }

  // Ambience across B1 Umeyoko and 4F-6F
  const umeyokoAmb = w.ambience(pin('kitteUmeyoko'), 0)
  assert.equal(umeyokoAmb.indoor, true)
  assert.ok((umeyokoAmb.dining ?? 0) > 0.5, `expected Umeyoko B1 dining murmur, got ${umeyokoAmb.dining}`)

  const dining4fAmb = w.ambience(pin('kitte4fDining'), 0)
  assert.equal(dining4fAmb.indoor, true)
  assert.equal(dining4fAmb.floor, 'wood')
  assert.ok((dining4fAmb.dining ?? 0) > 0.5)

  const axCrossAmb = w.ambience(pin('kitteAxCross4f'), 0)
  assert.equal(axCrossAmb.indoor, true)
  assert.equal(axCrossAmb.floor, 'wood')

  const dining5fAmb = w.ambience(pin('kitte5fFineDining'), 0)
  assert.equal(dining5fAmb.indoor, true)
  assert.equal(dining5fAmb.floor, 'stone')
  assert.ok((dining5fAmb.dining ?? 0) > 0.4)

  const theaterAmb = w.ambience(pin('kitteSkyTheaterMbs'), 0)
  assert.equal(theaterAmb.indoor, true)
  assert.equal(theaterAmb.floor, 'carpet')

  const starbucksAmb = w.ambience(pin('kitteStarbucks6f'), 0)
  assert.equal(starbucksAmb.indoor, true)
  assert.ok((starbucksAmb.dining ?? 0) > 0.5)

  const gigoAmb = w.ambience(pin('kitteGigo6f'), 0)
  assert.equal(gigoAmb.indoor, true)
  assert.ok((gigoAmb.dining ?? 0) > 0.3)
})

test('kitteLift (B1-6F, 7 stops) & kitteSunkenLift (B1-2F, 3 stops + 2F SE skyway balcony): landings, non-door rejection, live rides & reverse exits', async (t) => {
  assert.deepEqual(kitteLift.levels, [-6, 0, 6, 12, 18, 22, 26])
  assert.deepEqual(kitteLift.numbers, [-1, 1, 2, 3, 4, 5, 6])
  assert.deepEqual(kitteSunkenLift.levels, [-6, 0, 6])
  assert.deepEqual(kitteSunkenLift.numbers, [-1, 1, 2])

  for (const y of kitteLift.levels) {
    const p = landing(kitteLift, y)
    assert.equal(w.paid(p), false)
    assert.equal(w.walkY(p.x, y, p.z, 0.45), y, `kitteLift landing blocked at y=${y}`)
    assert.equal(w.walkY(kitteLift.x, y, kitteLift.z), undefined, `kitteLift shaft walkable at y=${y}`)
    assert.equal(liftAt(w, p), kitteLift)
    for (const bad of [
      { x: kitteLift.x - 2.6, y, z: kitteLift.z },
      { x: kitteLift.x, y, z: kitteLift.z - 2.6 },
      { x: kitteLift.x, y, z: kitteLift.z + 2.6 },
    ]) {
      assert.equal(liftAt(w, bad), undefined)
    }
  }

  for (const y of kitteSunkenLift.levels) {
    const p = landing(kitteSunkenLift, y)
    assert.equal(w.paid(p), false)
    assert.equal(w.walkY(p.x, y, p.z, 0.45), y, `kitteSunkenLift landing blocked at y=${y}`)
    assert.equal(w.walkY(kitteSunkenLift.x, y, kitteSunkenLift.z), undefined)
    assert.equal(liftAt(w, p), kitteSunkenLift)
    for (const bad of [
      { x: kitteSunkenLift.x, y, z: kitteSunkenLift.z + 2.5 },
      { x: kitteSunkenLift.x - 2.4, y, z: kitteSunkenLift.z },
      { x: kitteSunkenLift.x + 2.4, y, z: kitteSunkenLift.z },
    ]) {
      assert.equal(liftAt(w, bad), undefined)
    }
  }
  // 2F SE skyway balcony connections
  assert.equal(w.walkY(-199.5, 6, 98.0, 0.45), 6, '2F SE balcony north doorway must stay open')
  assert.equal(w.walkY(-195.0, 6, 101.2, 0.45), 6, '2F SE balcony east skyway link must stay open')

  const camera = new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350)
  const c = await controller({ root: new T.Group(), animate() {} }, camera, w)
  t.after(() => c.dispose())

  // Live kitteLift rides: B1 -> 6F -> 4F + reverse exits
  for (const [from, to] of [
    [-6, 26],
    [26, 18],
  ]) {
    const start = landing(kitteLift, from)
    c.warp(start.x, start.y, start.z, Math.PI / 2)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(33), false)
    assert.ok(c.takeLift(to), `failed to board kitteLift ${from} -> ${to}`)
    for (let i = 0; i < 1200 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined)
    const end = landing(kitteLift, to)
    assert.equal(c.p.y, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.06)
    const exited = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(exited) > 0.5 && c.p.y === to, `kitteLift reverse exit failed on y=${to}`)
  }

  // Live kitteSunkenLift rides: B1 -> 2F -> 1F + reverse exits
  for (const [from, to] of [
    [-6, 6],
    [6, 0],
  ]) {
    const start = landing(kitteSunkenLift, from)
    c.warp(start.x, start.y, start.z, 0)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(12), false)
    assert.ok(c.takeLift(to), `failed to board kitteSunkenLift ${from} -> ${to}`)
    for (let i = 0; i < 1200 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined)
    const end = landing(kitteSunkenLift, to)
    assert.equal(c.p.y, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.06)
    const exited = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(exited) > 0.5 && c.p.y === to, `kitteSunkenLift reverse exit failed on y=${to}`)
  }
})

test('3F -> 4F -> 5F -> 6F paired escalators: walkability, 0 raycast hits & live rides', async (t) => {
  const flights = [...kitte3fEscalatorRamps, ...kitte4fEscalatorRamps, ...kitte5fEscalatorRamps]
  assert.equal(flights.length, 3)

  for (const esc of flights) {
    assert.equal(esc.moving, true)
    assert.equal(esc.paired, true)
    for (const lane of [-1, 1]) {
      const off = beltCenter(esc, lane)
      const bot = rampPoint(esc, -1.2, off)
      const top = rampPoint(esc, esc.length + 1.2, off)
      assert.equal(w.walkY(bot.x, esc.from.y, bot.z, 0.35), esc.from.y, `lower apron blocked y=${esc.from.y}`)
      assert.equal(w.walkY(top.x, esc.to.y, top.z, 0.35), esc.to.y, `upper apron blocked y=${esc.to.y}`)
      for (let i = 1; i < 10; i++) {
        const mid = rampPoint(esc, (esc.length * i) / 10, off)
        const wy = w.walkY(mid.x, mid.y, mid.z, 0.25)
        assert.ok(wy !== undefined && Math.abs(wy - mid.y) < 0.08, `tread blocked on ${esc.from.y}->${esc.to.y}`)
      }
    }
  }

  // Zero obstacle or ceiling hits across all 3 escalator volumes in combined scene
  resetArt()
  installCanvasMock()
  const scene = new T.Scene()
  const shell = new T.Group()
  scene.add(shell)
  jpTower(shell)
  const tickKitte = kitte(shell)
  const tickUpper = kitteUpperArt(scene)
  const tickLift = kitteLiftArt(scene)
  tickKitte(0)

  const camera = new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350)
  const c = await controller({ root: new T.Group(), animate() {} }, camera, w)
  t.after(() => c.dispose())

  for (const esc of flights) {
    const mid = rampPoint(esc, esc.length * 0.5)
    tickUpper(mid)
    tickLift(0, mid, undefined)
    scene.updateMatrixWorld(true)

    const opaque = []
    scene.traverseVisible((o) => {
      if (!o.isMesh) return
      const mats = Array.isArray(o.material) ? o.material : [o.material]
      if (mats.every((m) => m && !m.transparent)) opaque.push(o)
    })

    for (const lane of [-1, 1]) {
      const off = beltCenter(esc, lane)
      const a = rampPoint(esc, -0.4, off)
      const b = rampPoint(esc, esc.length + 0.4, off)
      const dir = new T.Vector3(b.x - a.x, b.y - a.y, b.z - a.z)
      const len = dir.length()
      dir.normalize()
      for (const h of [0.55, 1.55, 2.05]) {
        const hits = new T.Raycaster(new T.Vector3(a.x, a.y + h, a.z), dir, 0, len).intersectObjects(opaque, false)
        assert.equal(
          hits.length,
          0,
          `escalator ${esc.from.y}->${esc.to.y} hit at lane=${lane}, h=${h}: ${JSON.stringify(hits[0]?.point)}`,
        )
      }
    }

    // Live controller ride up and down each flight
    for (const dir of [1, -1]) {
      const start = rampPoint(esc, dir > 0 ? -1.0 : esc.length + 1.0, beltCenter(esc, dir))
      c.warp(start.x, dir > 0 ? esc.from.y : esc.to.y, start.z, Math.atan2(dir * esc.dx, -dir * esc.dz))
      c.keys.add('KeyW')
      for (let i = 0; i < 420; i++) {
        c.frame(1 / 30, i / 30)
        if (dir > 0 ? c.p.y >= esc.to.y : c.p.y <= esc.from.y) break
      }
      c.keys.delete('KeyW')
      assert.equal(
        c.p.y,
        dir > 0 ? esc.to.y : esc.from.y,
        `live ride ${esc.from.y}<->${esc.to.y} dir=${dir} failed`,
      )
    }
  }
})

test('End-to-End Public Routing (0 JR Gate Crossings): Atrium -> 6F Theater/GiGO, West Gate -> B1 -> 4F -> 5F -> 6F, Garden -> Sunken Garden -> 2F', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)

  const pairs = [
    ['atriumPlaza', 'kitteSkyTheaterMbs'],
    ['atriumPlaza', 'kitteGigo6f'],
    ['westGate', 'kitteUmeyoko'],
    ['kitteUmeyoko', 'kitteAxCross4f'],
    ['kitteAxCross4f', 'kitte5fFineDining'],
    ['kitte5fFineDining', 'kitteStarbucks6f'],
    ['garden', 'kitteSunkenGarden'],
    ['kitteSunkenGarden', 'kitteJapan'],
    ['kitteStarbucks6f', 'atriumPlaza'],
  ]

  for (const [fromId, toId] of pairs) {
    const a = pin(fromId)
    const b = pin(toId)
    assert.ok(a && b, `missing pin ${fromId} or ${toId}`)
    const path = guide(b)(a)
    assert.ok(path.length >= 2, `no public route ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} entered JR paid zone`)
    }
    for (let i = 1; i < path.length; i++) {
      const p = path[i - 1],
        q = path[i]
      if (Math.abs(q.y - p.y) >= 1 && Math.hypot(q.x - p.x, q.z - p.z) < 0.2) {
        assert.ok(liftStep(w, p, q), `vertical jump without lift on ${fromId} -> ${toId}`)
      }
    }
    assert.equal(w.floorLabel(path.at(-1)), w.floorLabel(b))
  }
})

test('VRAM / Art / Coplanar Discipline: 5 OscSignAtlases (2 B1 + 3 Upper, <=12% aspect err, 0 forbidden numbers), 0 DoubleSide, 0 coplanar & clean resetArt()', () => {
  resetArt()
  installCanvasMock()
  assert.equal(oscAtlasCount(), 0)
  assert.equal(isOscPbrCached(), false)

  const scene = new T.Scene()
  const tickB1 = kitteB1Art(scene)
  const tickUpper = kitteUpperArt(scene)
  const tickLift = kitteLiftArt(scene)
  tickB1({ x: -245, y: -6, z: 95 })
  tickUpper({ x: -230, y: 18, z: 75 })
  tickLift(0, { x: -231.58, y: 18, z: 99.5 }, undefined)
  scene.updateMatrixWorld(true)

  assert.equal(oscAtlasCount(), 5, `expected strictly 5 OscSignAtlases (2 B1 + 3 Upper), got ${oscAtlasCount()}`)
  assert.equal(isOscPbrCached(), true)

  const forbiddenNums = /\b(36|37|38|39|40|41|42|43|44|45|46|56|57|58)\b/
  const doubleSided = []
  let atlasMeshes = 0
  const panels = []
  const matrix = new T.Matrix4()
  const paint = new T.Color()

  // Make all sub-groups visible for complete coplanar & material inspection
  scene.traverse((o) => {
    o.visible = true
  })
  scene.updateMatrixWorld(true)

  scene.traverse((o) => {
    if (!o.isMesh) return
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of mats) {
      if (!m) continue
      if (m.side === T.DoubleSide) doubleSided.push(o.name || m.name || m.type)
      const meta = m.userData?.signMeta
      if (meta?.role === 'osc-sign-atlas') {
        atlasMeshes++
        assert.ok(meta.canvasW <= 2048 && meta.canvasH <= 1600, `oversized atlas ${m.name}: ${meta.canvasW}x${meta.canvasH}`)
        for (const panel of m.userData.oscAtlasPanels ?? []) {
          assert.ok(panel.aspectError <= 0.12, `aspect error >12% on ${m.name}/${panel.id}: ${panel.aspectError}`)
        }
        for (const text of meta.texts ?? []) {
          assert.equal(forbiddenNums.test(text), false, `forbidden bare number in ${m.name}: ${text}`)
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

  assert.deepEqual(doubleSided, [], 'KITTE B1, Upper & Lift art must have 0 DoubleSide materials')
  assert.ok(atlasMeshes >= 5, `expected >= 5 OscSignAtlas meshes, got ${atlasMeshes}`)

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
  assert.equal(coplanarDiff, 0, `combined KITTE B1 + Upper + Lift art must have 0 coplanar overlaps, got ${coplanarDiff}`)

  resetArt()
  assert.equal(oscAtlasCount(), 0, 'oscAtlasCount must return to 0 after resetArt()')
  assert.equal(isOscPbrCached(), false, 'oscRetailPbr cache must clear after resetArt()')
})

test('Phase 2 4K Survey Spots: all 12 spots (4 B1 + 8 Upper/2F) registered (>=571 total), walkable & clear shoulder-camera sightlines', async (t) => {
  assert.ok(surveySpots.length >= 571, `expected >= 571 surveySpots, got ${surveySpots.length}`)
  const expectedSpots = [...kitteB1SurveySpots, ...kitteUpperSurveySpots]
  assert.equal(expectedSpots.length, 12)

  const spots = expectedSpots.map((expected) => {
    const [name] = expected
    const spot = surveySpots.find((s) => s[0] === name)
    assert.ok(spot, `missing Phase 2 survey spot ${name}`)
    assert.deepEqual(spot, expected, `surveySpots entry mismatch for ${name}`)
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
