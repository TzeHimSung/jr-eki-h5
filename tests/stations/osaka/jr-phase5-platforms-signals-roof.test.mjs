import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { cameraClip } from '../../../src/core/cameraClip.ts'
import { controller } from '../../../src/core/controller.ts'
import { landing } from '../../../src/core/lift.ts'
import {
  platformAeds,
  platformBenches,
  platformControlCores,
  platformEmergencyUnits,
  platformOverheadSafety,
  platformStaffBooths,
  platformVendingBanks,
} from '../../../src/stations/osaka/rail/platformAmenitiesLayout.ts'
import { doorCenters, platforms, ropePosts, tracks } from '../../../src/stations/osaka/rail/rail.ts'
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
const { signalLateralOffset, signalPortalX } = await import('../../../src/stations/osaka/rail/overheadLine.ts')
const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
const { station } = await import('../../../src/stations/osaka/station/station.ts')

const PHASE5_SURVEY_SPOTS = [
  // Roof / Signals / Wind Wall / Extensions (5)
  'p5-11track-west-glass-wall',
  'p5-56-west-ext-fr-signals',
  'p5-78-east-ext-signals',
  'p5-bridge-acoustic-soffit',
  'p5-great-roof-gable-south',
  // Safety / Rope Doors / Seats / Staff / Decals (6)
  'p5-34-rope-doors-safety',
  'p5-12-west-seats',
  'p5-56-staff-booth-aed',
  'p5-78-smoke-core-benches',
  'p5-11-express-decals-tactile',
  'p5-22-direct-rapid-8car',
]

test('Phase 5 Rope Screen Doors & Platform Amenities Layout: 2026 factual counts, zero fictional kiosks/smoking rooms, clean bilingual copy', () => {
  // 3 and 4 are in the fiscal-year programme, not commissioned by the reference day.
  const byBarrier = (kind) => tracks.filter((t) => t.barrier === kind).map((t) => t.number)
  assert.deepEqual(byBarrier('rope'), [5, 8])
  assert.deepEqual(byBarrier('sliding'), [1, 2, 6, 7])
  assert.deepEqual(byBarrier('screen'), [21])
  for (const n of byBarrier('rope')) {
    const t = tracks.find((tr) => tr.number === n)
    const posts = ropePosts(t)
    for (const x of doorCenters(t)) {
      const gap = Math.min(...posts.map((p) => Math.abs(p - x)))
      assert.ok(gap > 1.2 && gap < 5.0, `Track ${n} rope post clearance out of range at s=${x}: ${gap}`)
    }
  }

  // The current operator list confirms only the two shops on 11.
  // No open kiosk can be inferred from the old 1/2 marker alone.
  assert.equal(w.places.some((p) => ['kiosk12','kiosk56','kiosk78'].includes(p.id)), false)
  const islandPins = w.places.filter((p) => (p.y === 6 || p.y === -12) && w.paid(p))
  assert.equal(islandPins.some((p) => /smok|喫煙|吸烟/i.test(p.jp + p.name.en + p.name['zh-CN'])), false)
  assert.deepEqual(islandPins.filter((p) => p.jp.includes('待合室')).map((p) => p.id), ['waitingRoom11'])
  for (const p of islandPins) {
    assert.equal(w.walkY(p.x, p.y, p.z, 0.3), p.y, p.id)
    assert.doesNotMatch(p.name.en + ' ' + p.info.en, /\p{Script=Han}/u, p.id)
  }
  assert.equal(new Set(w.places.map((p) => p.id)).size, w.places.length, 'duplicate place IDs detected')


  assert.equal(platformStaffBooths.length, 6)
  assert.deepEqual(
    platformStaffBooths.map((s) => s.id),
    ['staffBooth12', 'staffBooth34', 'staffBooth56', 'staffBooth78', 'staffBooth910', 'staffBooth11'],
  )
  assert.equal(platformControlCores.length, 3)
  assert.deepEqual(
    platformControlCores.map((c) => c.id),
    ['controlCore34', 'controlCore56', 'controlCore78'],
  )
  assert.equal(platformVendingBanks.length, 18)
  assert.equal(platformBenches.length, 41)
  assert.equal(platformAeds.length, 11)
  assert.equal(platformEmergencyUnits.filter((p) => p.y === 6).length, 105)
  assert.equal(platformEmergencyUnits.filter((p) => p.y === -12).length, 8)
  assert.equal(platformOverheadSafety.length, 138)

  // All 15 tracks host overhead safety equipment with >= 2.60 m bottom clearance
  const overheadTracks = new Set(platformOverheadSafety.map((o) => o.trackNumber))
  assert.equal(overheadTracks.size, 15, 'overhead safety hardware must span all 15 tracks')
  for (const item of platformOverheadSafety) {
    const halfH = item.kind === 'itv' ? 0.28 : item.kind === 'repeater' ? 0.19 : 0.23
    assert.ok(item.mountY - halfH >= 2.6, `overhead safety ${item.id} headroom < 2.60 m: ${item.mountY - halfH}`)
  }

  // Platform equipment and the open bench bases still block walking.
  for (const solidObj of [...platformStaffBooths, ...platformControlCores, ...platformBenches]) {
    assert.equal(w.walkY(solidObj.x, solidObj.y, solidObj.z, 0.05), undefined, `solid ${solidObj.id} must block walkY`)
  }
})

test('Phase 5 Platform Safety Art, Tactile Links & Upgraded Express/Direct-Rapid Decals', () => {
  resetArt()
  installCanvasMock()
  paintedTexts.length = 0

  const scene = new T.Scene()
  const tickTransport = transport(scene)
  for (const p of platforms) {
    tickTransport(0, { x: (p.from + p.to) * 0.5, y: p.y, z: p.points[0][1] })
  }

  // Include the recessed western exits, lift bypasses and paired wells.
  const platformDoors = w.lifts.filter((l) => l.platform)
  assert.equal(platformDoors.length, 20)
  let unwalkableQuads = 0
  let invertedNormals = 0
  const pt = new T.Vector3()
  for (const p of platforms) {
    const island = scene.getObjectByName('island-' + p.number)
    assert.ok(island, `missing island-${p.number}`)
    const mesh = island.getObjectByName(`platform-tactile-links-${p.number}`)
    assert.ok(mesh, `missing platform-tactile-links-${p.number}`)
    island.updateMatrixWorld(true)
    const pos = mesh.geometry.attributes.position
    const norm = mesh.geometry.attributes.normal
    assert.ok(norm, `island ${p.number} tactile mesh missing normals`)
    for (let i = 0; i < norm.count; i++) {
      if (norm.getY(i) <= 0.99) invertedNormals++
    }
    const quads = pos.count / 4
    assert.ok(quads > 0, `island ${p.number} tactile mesh must have >0 quads`)
    const pads = []
    for (let q = 0; q < quads; q++) {
      let cx = 0,
        cz = 0
      for (let k = 0; k < 4; k++) {
        pt.fromBufferAttribute(pos, q * 4 + k).applyMatrix4(mesh.matrixWorld)
        cx += pt.x * 0.25
        cz += pt.z * 0.25
      }
      pads.push({ x: cx, z: cz })
      if (w.walkY(cx, p.y, cz, 0.02) !== p.y) unwalkableQuads++
    }
    for (const lift of platformDoors.filter((l) => l.platform === p.number)) {
      const door = landing(lift, p.y)
      assert.ok(pads.some((q) => Math.hypot(q.x - door.x, q.z - door.z) < 0.12), 'missing pad at ' + lift.ref)
    }
  }
  assert.equal(unwalkableQuads, 0, `found ${unwalkableQuads} unwalkable tactile quads`)
  assert.equal(invertedNormals, 0, `found ${invertedNormals} inverted/backface-culled tactile vertices (normal.y <= 0.99)`)

  // 2. Verify safety/kiosk/staff/express/direct-rapid signage text & zero DoubleSide canvas signage
  const matRoles = new Set()
  const sceneTexts = []
  let doubleSidedSignage = 0
  scene.traverse((o) => {
    if (!o.isMesh || !o.material) return
    const m = o.material
    if (m.userData?.signMeta) {
      if (m.side === T.DoubleSide) doubleSidedSignage++
      if (m.userData.signMeta.role) matRoles.add(m.userData.signMeta.role)
      if (m.userData.signMeta.texts) sceneTexts.push(...m.userData.signMeta.texts)
    }
    if (m.map?.image?.texts) sceneTexts.push(...m.map.image.texts)
  })
  assert.equal(doubleSidedSignage, 0, 'Phase 5 platform signage must never use DoubleSide')
  for (const role of [
    'platform-staff-booth-fascia',
    'platform-smoke-control-core',
    'platform-aed-cabinet',
    'platform-aed-blade',
    'platform-emergency-stop',
    'platform-emergency-intercom',
    'platform-emergency-sos-blade',
    'jr-extension-car-lightbox',
    'platform-end-hazard',
    'fr-smoke-shaft-plaque',
    'jr-rail-signal-plaque',
    'jr-km-post',
  ]) {
    assert.ok(matRoles.has(role), `missing expected Phase 5 material role: ${role}`)
  }

  const allText = [...paintedTexts, ...sceneTexts].join('\n')
  for (const token of [
    '駅員詰所',
    '排煙制御盤',
    'AED',
    '非常ボタン',
    'SOS',
    '排煙縦ダクト',
    '特急サンダーバード',
    '特急はるか・くろしお',
    '降車専用',
    'グリーン車',
    '指定席',
    '自由席',
    '直通快速 8両',
  ]) {
    assert.ok(allText.includes(token), `missing expected Phase 5 platform text: ${token}`)
  }
  assert.ok(!matRoles.has('platform-kiosk-fascia'))
  assert.ok(!allText.includes('セブン-イレブン キヨスク 1番のりば'))
  assert.equal(allText.includes('喫煙ルーム'), false, 'no smoking room signage allowed on platforms')
})

test('Phase 5 Roof, Windscreen Glass Wall, Extensions, 30 Live Signals & Great Roof Gable Trusses/South Downspouts', () => {
  resetArt()
  installCanvasMock()
  const scene = new T.Scene()
  const tickTransport = transport(scene)
  station(scene)
  scene.updateMatrixWorld(true)

  // 1. Platform 11 west glass curtain wall (x in [-181, -147]) replaces opaque grey slab with clear + frosted glazing
  const p11 = scene.getObjectByName('island-11')
  assert.ok(p11, 'missing island-11')
  let clearWindPanes = 0
  let frostedWindPanes = 0
  const mat4 = new T.Matrix4()
  const box = new T.Box3()
  const ctr = new T.Vector3()
  p11.traverse((o) => {
    if (!o.isInstancedMesh || !o.material?.transparent) return
    o.geometry.computeBoundingBox()
    const op = o.material.opacity
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, mat4)
      box.copy(o.geometry.boundingBox).applyMatrix4(mat4.premultiply(o.matrixWorld))
      box.getCenter(ctr)
      if (ctr.x >= -182 && ctr.x <= -146 && ctr.z < -56.5 && ctr.y > 6.5 && ctr.y < 10.6) {
        if (Math.abs(op - 0.28) < 0.02) clearWindPanes++
        if (Math.abs(op - 0.52) < 0.02) frostedWindPanes++
      }
    }
  })
  assert.ok(clearWindPanes >= 5, `expected clear windscreen glass bays on P11 west wall, got ${clearWindPanes}`)
  assert.ok(frostedWindPanes >= 5, `expected frosted safety band bays on P11 west wall, got ${frostedWindPanes}`)

  // 2. 6 FR smoke-extraction shaft plaques on outer platform ends (P3/5/7/9 west + P5/7 east) & bridge acoustic soffits on P3-11
  let frShaftPlaqueInstances = 0
  let bridgeAcousticIslands = 0
  for (const num of [3, 5, 7, 9, 11]) {
    const island = scene.getObjectByName('island-' + num)
    assert.ok(island)
    let hasAcoustic = false
    island.traverse((o) => {
      if (o.isInstancedMesh && o.material?.userData?.signMeta?.role === 'fr-smoke-shaft-plaque') {
        frShaftPlaqueInstances += o.count
      }
      if (o.isInstancedMesh && o.material?.emissive?.getHex() === 0x383631) {
        hasAcoustic = true
      }
    })
    if (hasAcoustic) bridgeAcousticIslands++
  }
  assert.equal(frShaftPlaqueInstances, 6, `expected 6 FR smoke-extraction shaft plaques (P3/5/7/9W + P5/7E), got ${frShaftPlaqueInstances}`)
  assert.equal(bridgeAcousticIslands, 5, 'all 5 islands under 3F bridge (P3-11) must carry acoustic soffit cassettes')

  // 3. 30 live trainState()-linked JR West signals across all 15 tracks (22 elevated + 8 underground)
  for (const t of tracks) {
    if (t.y > 0) {
      assert.ok([-260, -228, -196].includes(signalPortalX(t.number, 'west')))
      assert.ok([124, 156, 188].includes(signalPortalX(t.number, 'east')))
    }
    assert.ok(Math.abs(signalLateralOffset(t)) > 0.8)
  }
  const elGroup = scene.getObjectByName('jr-signals-elevated')
  const ugGroup = scene.getObjectByName('jr-signals-umekita')
  assert.ok(elGroup && ugGroup, 'missing jr-signals-elevated or jr-signals-umekita groups')
  const elLenses = elGroup.getObjectByName('jr-signals-elevated-lenses')
  const ugLenses = ugGroup.getObjectByName('jr-signals-umekita-lenses')
  assert.equal(elLenses.count, 22 * 4, '22 elevated signals x (3 lenses + 1 rear pilot) = 88')
  assert.equal(ugLenses.count, 8 * 4, '8 underground signals x (3 lenses + 1 rear pilot) = 32')

  // Verify live aspect updates across time for both elevated and underground signals
  const readLensColors = (mesh) => {
    const c = new T.Color()
    const out = []
    for (let i = 0; i < mesh.count; i++) {
      mesh.getColorAt(i, c)
      out.push(`${c.r.toFixed(2)},${c.g.toFixed(2)},${c.b.toFixed(2)}`)
    }
    return out.join('|')
  }
  tickTransport(0, { x: 0, y: 6, z: 0 })
  const elAt0 = readLensColors(elLenses)
  tickTransport(120, { x: 0, y: 6, z: 0 })
  const elAt120 = readLensColors(elLenses)
  assert.notEqual(elAt0, elAt120, 'elevated rail signals must update live with trainState(t, time)')

  tickTransport(0, { x: -185, y: -12, z: -155 })
  const ugAt0 = readLensColors(ugLenses)
  tickTransport(240, { x: -185, y: -12, z: -155 })
  const ugAt240 = readLensColors(ugLenses)
  assert.notEqual(ugAt0, ugAt240, 'Umekita underground rail signals must update live with trainState(t, time)')

  // 4. Great Roof preserves 180 x 41.62 x 101.44 m bounds & contains x=±88 gable trusses + south column downspouts
  const dome = scene.getObjectByName('Dome roof')
  assert.ok(dome, 'missing Dome roof group')
  const domeBox = new T.Box3().setFromObject(dome)
  const domeSize = domeBox.getSize(new T.Vector3())
  assert.ok(Math.abs(domeSize.x - 180) < 0.25, `Dome roof X span drifted: ${domeSize.x}`)
  assert.ok(domeSize.y > 40 && domeSize.y < 43, `Dome roof Y span drifted: ${domeSize.y}`)
  assert.ok(domeSize.z > 100 && domeSize.z < 103, `Dome roof Z span drifted: ${domeSize.z}`)

  let gableGlassFaces = 0
  dome.traverse((o) => {
    if (!o.isInstancedMesh || !o.material?.transparent) return
    o.geometry.computeBoundingBox()
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, mat4)
      box.copy(o.geometry.boundingBox).applyMatrix4(mat4.premultiply(o.matrixWorld))
      box.getCenter(ctr)
      if (Math.abs(Math.abs(ctr.x) - 89.84) < 0.2) gableGlassFaces++
    }
  })
  assert.equal(gableGlassFaces, 2, 'Great Roof must have glazed gable wind-aprons at both x = ±89.84')

  // Verify south giant rainwater downspouts at z = 52.4, x = ±22..±88 (+ 0.78 m)
  let southDownspouts = 0
  scene.traverse((o) => {
    if (!o.isInstancedMesh || o.geometry?.type !== 'CylinderGeometry') return
    o.geometry.computeBoundingBox()
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, mat4)
      box.copy(o.geometry.boundingBox).applyMatrix4(mat4.premultiply(o.matrixWorld))
      box.getCenter(ctr)
      const sz = box.getSize(new T.Vector3())
      if (Math.abs(ctr.z - 52.4) < 0.25 && sz.y > 14 && sz.y < 16 && sz.x < 0.5) southDownspouts++
    }
  })
  assert.equal(southDownspouts, 14, `expected 14 south giant column rainwater downspouts (|x| in 22..88), got ${southDownspouts}`)
})

test('Phase 5 4K Survey Spots: all 11 spots exist, are walkable, and pass full shoulder-camera sightline audit', async (t) => {
  assert.equal(PHASE5_SURVEY_SPOTS.length, 11)
  const spots = PHASE5_SURVEY_SPOTS.map((name) => {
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
