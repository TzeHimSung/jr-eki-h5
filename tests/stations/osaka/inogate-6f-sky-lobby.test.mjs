import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { cameraClip } from '../../../src/core/cameraClip.ts'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { beltCenter, localPoint, rampPoint } from '../../../src/core/world.ts'
import {
  inogateLift,
  inogateLiftPlan,
  inogateOfficeShuttleLift,
} from '../../../src/stations/osaka/lifts/inogateLiftLayout.ts'
import {
  INOGATE_6F_SKY_GARDEN_SPLIT_X,
  INOGATE_6F_Y,
  inogate6fEscalatorRamps,
  inogate6fMeetingPoints,
  inogate6fPlaces,
  inogate6fStaff,
  inogate6fSurveySpots,
} from '../../../src/stations/osaka/districts/west/inogate6fLayout.ts'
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
const { greeneryKit } = await import('../../../src/stations/osaka/districts/umekita/parkFlora.ts')
const { barchicaArt } = await import('../../../src/stations/osaka/districts/west/barchica.ts')
const { inogate6fArt } = await import('../../../src/stations/osaka/districts/west/inogate6fArt.ts')
const { inogateLiftArt } = await import('../../../src/stations/osaka/lifts/inogateLiftArt.ts')

const read = async (f) =>
  gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('Phase 1 Contracts: >=55 lifts / >=204 landings, >=511 places, unique IDs, trilingual copy with 0 CJK in en, staff/meeting points, SHARE LOUNGE boundary & 6F ambience', () => {
  assert.ok(w.lifts.length >= 55, `expected >= 55 lifts, got ${w.lifts.length}`)
  assert.ok(
    w.lifts.reduce((sum, l) => sum + l.stops.length, 0) >= 204,
    'expected >= 204 lift landings',
  )
  assert.ok(w.places.length >= 511, `curated places regression: ${w.places.length} < 511`)
  assert.ok(w.lifts.includes(inogateLift), 'existing inogateLift must remain registered')
  assert.ok(w.lifts.includes(inogateOfficeShuttleLift), 'inogateOfficeShuttleLift must be registered')
  const inogateTower = w.buildings.find((b) => b.id.startsWith('bldg_4fbf020a'))
  assert.ok(inogateTower, 'missing bldg_4fbf020a envelope')
  assert.equal(inogateTower.y, 38.2, 'bldg_4fbf020a clip base must sit at 38.2 above Sky Garden & 7F-8F crown')

  // Unique place IDs & complete zh-CN/en/jp copy with 0 CJK in en
  const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/
  const ids = new Set()
  for (const p of w.places) {
    assert.ok(!ids.has(p.id), `duplicate place ID: ${p.id}`)
    ids.add(p.id)
  }

  const shuttle6fPin = inogateLiftPlan.pins.find((p) => p.id === 'inogateOfficeShuttle6f')
  assert.ok(shuttle6fPin, 'missing inogateOfficeShuttle6f pin')
  assert.equal(inogate6fPlaces.length, 4)

  const phase1Pins = [...inogate6fPlaces, shuttle6fPin]
  for (const p of phase1Pins) {
    assert.ok(pin(p.id), `missing Phase 1 pin ${p.id}`)
    assert.equal(p.y, INOGATE_6F_Y, `pin ${p.id} must sit on y=22`)
    assert.equal(w.floorLabel(p), '6F', `floorLabel mismatch at ${p.id}`)
    assert.equal(w.paid(p), false, `Phase 1 pin ${p.id} must stay public`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.35), INOGATE_6F_Y, `Phase 1 pin ${p.id} not walkable`)
    assert.ok(p.name['zh-CN']?.trim() && p.name.en?.trim() && p.jp?.trim(), `incomplete names on ${p.id}`)
    assert.ok(p.info?.['zh-CN']?.trim() && p.info?.en?.trim(), `incomplete info on ${p.id}`)
    assert.equal(cjk.test(p.name.en + ' ' + p.info.en), false, `CJK found in en for ${p.id}`)
  }
  assert.equal(cjk.test(inogateOfficeShuttleLift.name.en), false)
  for (const s of inogateOfficeShuttleLift.stops) {
    assert.equal(cjk.test(s.en), false, `CJK found in inogateOfficeShuttleLift stop en: ${s.en}`)
  }

  // Staff cleanly recessed inside counter/paid-zone colliders; meeting points walkable & public
  assert.equal(inogate6fStaff.length, 5)
  for (const st of inogate6fStaff) {
    assert.equal(st.y, INOGATE_6F_Y)
    assert.equal(w.walkY(st.x, st.y, st.z, 0.2), undefined, `staff must stand behind collider: ${JSON.stringify(st)}`)
  }
  assert.equal(inogate6fMeetingPoints.length, 8)
  for (const mp of inogate6fMeetingPoints) {
    assert.equal(mp.y, INOGATE_6F_Y)
    assert.equal(w.walkY(mp.x, mp.y, mp.z, 0.35), INOGATE_6F_Y, `meeting point blocked: ${JSON.stringify(mp)}`)
    assert.equal(w.paid(mp), false)
  }

  // SHARE LOUNGE paid boundary: x > -202.5 north side blocked, reception forecourt & 廊下2 south corridor walkable
  for (const [x, z] of [
    [-202.0, -76.0],
    [-196.0, -75.0],
    [-190.0, -78.0],
    [-184.0, -72.0],
    [-195.0, -66.0],
  ]) {
    assert.equal(
      w.walkY(x, INOGATE_6F_Y, z, 0.2),
      undefined,
      `SHARE LOUNGE paid interior (${x}, 22, ${z}) must block public walk`,
    )
  }
  assert.equal(w.walkY(-205.4, INOGATE_6F_Y, -70.6, 0.35), INOGATE_6F_Y, 'SHARE LOUNGE forecourt walkable')
  for (const x of [-203.0, -198.0, -192.0, -186.0]) {
    assert.equal(w.walkY(x, INOGATE_6F_Y, -62.2, 0.35), INOGATE_6F_Y, `East 廊下2 (${x}, 22, -62.2) must be walkable`)
  }

  // 6F wood floor & indoor vs semi-outdoor Sky Garden ambience
  const lobbyAmb = w.ambience(pin('inogateSkyLobby'), 0)
  assert.equal(lobbyAmb.indoor, true)
  assert.equal(lobbyAmb.floor, 'wood')
  const cafeAmb = w.ambience(pin('inogateTsutaya'), 0)
  assert.equal(cafeAmb.indoor, true)
  assert.equal(cafeAmb.floor, 'wood')
  assert.ok((cafeAmb.dining ?? 0) > 0.25, 'TSUTAYA / Starbucks cafe murmur expected on 6F')
  const gardenPin = pin('inogateSkyGarden')
  assert.ok(gardenPin.x < INOGATE_6F_SKY_GARDEN_SPLIT_X)
  const gardenAmb = w.ambience(gardenPin, 0)
  assert.equal(gardenAmb.indoor, false, 'Sky Garden open sky well should feel semi-outdoor')
  assert.equal(gardenAmb.floor, 'wood')
})

test('inogateOfficeShuttleLift (1F <-> 2F <-> 6F): walkable public landings, non-door & unserved floor rejection, and live 1F -> 6F -> 2F -> 1F rides preserving run mode', async (t) => {
  assert.equal(inogateOfficeShuttleLift.x, -219.6)
  assert.equal(inogateOfficeShuttleLift.z, -62.28)
  assert.deepEqual(inogateOfficeShuttleLift.levels, [0, 6, 22])
  assert.deepEqual(inogateOfficeShuttleLift.numbers, [1, 2, 6])
  assert.deepEqual(inogateOfficeShuttleLift.shaft.sides, [1, 1, 1])

  for (const y of inogateOfficeShuttleLift.levels) {
    const p = landing(inogateOfficeShuttleLift, y)
    assert.ok(Math.abs(p.x - -219.6) < 1e-4 && Math.abs(p.z - -65.13) < 1e-4, `unexpected landing ${JSON.stringify(p)}`)
    assert.equal(w.paid(p), false, `shuttle lift landing y=${y} must be public`)
    assert.equal(w.walkY(p.x, y, p.z, 0.4), y, `shuttle lift landing y=${y} must be walkable`)
    assert.equal(w.walkY(inogateOfficeShuttleLift.x, y, inogateOfficeShuttleLift.z), undefined, `shaft blocked on y=${y}`)
    assert.equal(liftAt(w, p), inogateOfficeShuttleLift, `landing y=${y} must summon shuttle lift`)
    if (y === 22) assert.equal(w.zone(p)?.id, 'inogateOfficeShuttle6f')

    // Non-door faces: back (+Z in world / -v in local yaw=PI) and ±X sides must never summon the lift
    for (const [u, v] of [
      [0, -(inogateOfficeShuttleLift.shaft.depth / 2 + 1.1)],
      [-(inogateOfficeShuttleLift.shaft.width / 2 + 1.1), 0],
      [inogateOfficeShuttleLift.shaft.width / 2 + 1.1, 0],
    ]) {
      const [bx, bz] = localPoint(
        inogateOfficeShuttleLift.x,
        inogateOfficeShuttleLift.z,
        inogateOfficeShuttleLift.shaft.yaw,
        u,
        v,
      )
      assert.equal(
        liftAt(w, { x: bx, y, z: bz }),
        undefined,
        `non-door side (${u},${v}) on y=${y} must not summon shuttle lift`,
      )
    }
  }

  // Unserved floors (3F=12, 4F=15, 5F=18) must reject lift calls
  const p6 = landing(inogateOfficeShuttleLift, 22)
  for (const unservedY of [12, 15, 18]) {
    assert.equal(
      liftAt(w, { x: p6.x, y: unservedY, z: p6.z }),
      undefined,
      `unserved floor y=${unservedY} must not summon shuttle lift`,
    )
  }

  // Live controller ride 1F -> 6F -> 2F -> 1F preserving running mode & clean reverse/forward egress
  const camera = new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350)
  const root = new T.Group()
  const c = await controller({ root, animate() {} }, camera, w)
  t.after(() => c.dispose())
  c.toggleRun()
  assert.equal(c.running, true)

  for (const [from, to] of [
    [0, 22],
    [22, 6],
    [6, 0],
  ]) {
    const start = landing(inogateOfficeShuttleLift, from)
    c.warp(start.x, start.y, start.z, 0)
    assert.equal(liftAt(w, c.p), inogateOfficeShuttleLift)
    assert.equal(c.takeLift(from), false)
    for (const unserved of [12, 15, 18]) assert.equal(c.takeLift(unserved), false)
    assert.equal(c.takeLift(to), true, `shuttle lift failed boarding ${from} -> ${to}`)
    for (let i = 0; i < 1800 && c.ride; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.ride, undefined, `shuttle lift ride did not complete ${from} -> ${to}`)
    assert.equal(c.p.y, to)
    assert.equal(w.paid(c.p), false)
    assert.equal(c.running, true)
    assert.equal(camera.layers.mask, 1)
    assert.equal(w.floorLabel(c.p), to === 22 ? '6F' : to === 6 ? '2F' : '1F')
    const end = landing(inogateOfficeShuttleLift, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.06)

    // Walk forward away from the north-facing doors (-Z) to confirm unobstructed exit & 3rd-person recovery
    const before = c.p.clone()
    c.keys.add('KeyW')
    for (let j = 0; j < 20; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(before) > 0.5 && c.p.y === to, `exit walk blocked after arriving on y=${to}`)
    assert.equal(root.visible, true, `3rd-person avatar did not recover after exiting lift on y=${to}`)
  }
})

test('5F <-> 6F ESCAホール paired escalator: walkable lanes, 0 obstacle/ceiling hits along full ride, and live ascent/descent', async (t) => {
  assert.equal(inogate6fEscalatorRamps.length, 1)
  const esc = inogate6fEscalatorRamps[0]
  assert.equal(esc.from.y, 18)
  assert.equal(esc.to.y, 22)
  assert.equal(esc.moving, true)
  assert.equal(esc.paired, true)

  // Both lower (5F) and upper (6F) aprons & full belt centerline clear
  for (const lane of [-1, 1]) {
    const off = beltCenter(esc, lane)
    const bot = rampPoint(esc, -1.1, off)
    const top = rampPoint(esc, esc.length + 1.1, off)
    assert.equal(w.walkY(bot.x, 18, bot.z, 0.35), 18, `5F ESCA apron blocked (lane=${lane})`)
    assert.equal(w.walkY(top.x, 22, top.z, 0.35), 22, `6F ESCA apron blocked (lane=${lane})`)
    for (let i = 1; i < 12; i++) {
      const mid = rampPoint(esc, (esc.length * i) / 12, off)
      const wy = w.walkY(mid.x, mid.y, mid.z, 0.25)
      assert.ok(wy !== undefined && Math.abs(wy - mid.y) < 0.08, `ESCA tread blocked at step ${i} lane=${lane}`)
    }
  }

  // Zero obstacle or ceiling hits along full ascending & descending escalator volume in combined 5F+6F scene
  resetArt()
  installCanvasMock()
  const scene = new T.Scene()
  const tickBarchica = barchicaArt(scene)
  const tick6f = inogate6fArt(scene)
  const tickLift = inogateLiftArt(scene)
  tickBarchica({ x: -230, y: 18, z: -66.32 })
  tick6f({ x: -230, y: 22, z: -66.32 })
  tickLift(0, { x: -230, y: 22, z: -66.32 }, undefined)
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
      assert.equal(hits.length, 0, `5F->6F ESCA hit at lane=${lane}, h=${h}: ${JSON.stringify(hits[0]?.point)}`)
    }
  }

  // Live controller ride up (5F -> 6F) and down (6F -> 5F) with clear shoulder camera
  const camera = new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350)
  const c = await controller({ root: new T.Group(), animate() {} }, camera, w)
  t.after(() => c.dispose())
  for (const dir of [1, -1]) {
    const start = rampPoint(esc, dir > 0 ? -1.0 : esc.length + 1.0, beltCenter(esc, dir))
    c.warp(start.x, dir > 0 ? 18 : 22, start.z, Math.atan2(dir * esc.dx, -dir * esc.dz))
    c.keys.add('KeyW')
    for (let i = 0; i < 420; i++) {
      c.frame(1 / 30, i / 30)
      if (dir > 0 ? c.p.y >= 22 : c.p.y <= 18) break
    }
    c.keys.delete('KeyW')
    assert.equal(c.p.y, dir > 0 ? 22 : 18, `live ESCA ride dir=${dir} failed to reach target floor`)
  }
})

test('End-to-End Public Routing (0 JR Gate Crossings): Atrium 2F -> Sky Lobby 6F, West Gate 1F -> Sky Garden 6F, TSUTAYA <-> SHARE LOUNGE <-> BARCHICA03 5F', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)

  const pairs = [
    ['atriumPlaza', 'inogateSkyLobby'],
    ['inogateSkyLobby', 'atriumPlaza'],
    ['westGate', 'inogateSkyGarden'],
    ['inogateSkyGarden', 'westGate'],
    ['inogateTsutaya', 'inogateShareLounge'],
    ['inogateShareLounge', 'inogateTsutaya'],
    ['inogateShareLounge', 'barchica5'],
    ['barchica5', 'inogateShareLounge'],
    ['inogateTsutaya', 'barchica5'],
    ['barchica5', 'inogateTsutaya'],
    ['westArt', 'inogateOfficeShuttle6f'],
  ]

  for (const [fromId, toId] of pairs) {
    const a = pin(fromId)
    const b = pin(toId)
    assert.ok(a && b, `missing pin ${fromId} or ${toId}`)
    const path = guide(b)(a)
    assert.ok(path.length >= 2, `no public route ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} crossed into JR paid zone`)
    }
    for (let i = 1; i < path.length; i++) {
      const p = path[i - 1],
        q = path[i]
      if (Math.abs(q.y - p.y) >= 1 && Math.hypot(q.x - p.x, q.z - p.z) < 0.2) {
        assert.ok(liftStep(w, p, q), `vertical step must use real lift on ${fromId} -> ${toId}`)
      }
    }
    assert.equal(w.floorLabel(path.at(-1)), w.floorLabel(b))
  }
})

test('VRAM / Art / Coplanar Discipline: <=2 OscSignAtlases (<=12% aspect err, 0 forbidden numbers), 0 non-flora DoubleSide, 0 coplanar overlaps & clean resetArt()', () => {
  resetArt()
  installCanvasMock()
  assert.equal(oscAtlasCount(), 0)
  assert.equal(isOscPbrCached(), false)

  const scene = new T.Scene()
  const floraMat = greeneryKit(scene).mat
  const tick6f = inogate6fArt(scene)
  const tickLift = inogateLiftArt(scene)
  tick6f({ x: -230, y: 22, z: -68 })
  tickLift(0, { x: -219.6, y: 22, z: -65.13 }, undefined)
  scene.updateMatrixWorld(true)

  assert.ok(oscAtlasCount() > 0 && oscAtlasCount() <= 2, `expected <= 2 OscSignAtlases, got ${oscAtlasCount()}`)
  assert.equal(isOscPbrCached(), true)

  const forbiddenNums = /\b(36|37|38|39|40|41|42|43|44|45|46|56|57|58)\b/
  let nonFloraDoubleSide = 0
  let atlasMeshes = 0
  const panels = []
  const matrix = new T.Matrix4()
  const paint = new T.Color()

  scene.traverse((o) => {
    if (!o.isMesh) return
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of mats) {
      if (!m) continue
      if (m.side === T.DoubleSide && m !== floraMat) nonFloraDoubleSide++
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

  assert.equal(nonFloraDoubleSide, 0, 'INOGATE 6F & Lift art must never emit non-flora DoubleSide materials')
  assert.ok(atlasMeshes >= 2, `expected >= 2 OscSignAtlas meshes, got ${atlasMeshes}`)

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
  assert.equal(coplanarDiff, 0, `combined INOGATE 6F + Lift art must have 0 coplanar overlaps, got ${coplanarDiff}`)

  // Visibility culling: far underground culls all 6F groups; 2F Atrium culls interior but keeps exterior shell
  const interior = scene.getObjectByName('INOGATE Osaka 6F Interior')
  const details = scene.getObjectByName('INOGATE Osaka 6F Details')
  const exterior = scene.getObjectByName('INOGATE Osaka 6F Exterior Shell')
  assert.ok(interior && details && exterior)
  tick6f({ x: 0, y: -6, z: 200 })
  assert.equal(interior.visible, false)
  assert.equal(details.visible, false)
  assert.equal(exterior.visible, false)
  tick6f({ x: -160, y: 6, z: -70 })
  assert.equal(interior.visible, false)
  assert.equal(exterior.visible, true, '6F exterior glazing & SHARE LOUNGE sign stay visible from outside')
  tick6f({ x: -230, y: 22, z: -68 })
  assert.equal(interior.visible, true)
  assert.equal(details.visible, true)

  resetArt()
  assert.equal(oscAtlasCount(), 0, 'oscAtlasCount must return to 0 after resetArt()')
  assert.equal(isOscPbrCached(), false, 'oscRetailPbr cache must clear after resetArt()')
})

test('Phase 1 4K Survey Spots: all 13 spots (9 INOGATE 6F + 1F/2F Shuttle + 2 BARCHICA03) exist, are walkable, and pass full shoulder-camera sightline audit', async (t) => {
  assert.equal(inogate6fSurveySpots.length, 13)
  const spots = inogate6fSurveySpots.map((expected) => {
    const [name] = expected
    const spot = surveySpots.find((s) => s[0] === name)
    assert.ok(spot, `missing Phase 1 survey spot ${name}`)
    assert.deepEqual(spot, expected, `surveySpots entry mismatch for ${name}`)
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
