import { test } from 'node:test'
import { jrCrossingPlan } from '../../../src/stations/osaka/station/jrCrossingLayout.ts'
import { mezzanine } from '../../../src/stations/osaka/station/jrMezzanine.ts'
import { platformAccess } from '../../../src/stations/osaka/station/platformAccess.ts'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { cameraClip } from '../../../src/core/cameraClip.ts'
import { controller } from '../../../src/core/controller.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint } from '../../../src/core/world.ts'
import { facilityBanks } from '../../../src/stations/osaka/station/concourseFacilityLayout.ts'
import { smartLocker, workBooths } from '../../../src/stations/osaka/station/umekitaServiceLayout.ts'
import {
  b1RoundColumns,
  b1UnpaidHangingSigns,
  ekibenColdPlusSpec,
  ekibenCuricoSpec,
  laboBeamSpec,
  laboPiers,
  laboTouchKioskSpec,
  laboWallSpec,
  paidAed96Spec,
  umekitaB2Piers,
  umekitaLaboCameraCeilings,
  umekitaLaboFrame,
  umekitaLaboMeetingPoints,
  umekitaLaboPlan,
  umekitaLaboStaff,
  umekitaPortals,
} from '../../../src/stations/osaka/station/umekitaLaboLayout.ts'
import {
  centralStonePilasters,
  m2AmenitiesPlan,
  m2Benches,
  m2CameraCeilings,
  m2LockerBanks,
  m2MeetingPoints,
  m2Restrooms,
  m2Staff,
  m2VendingBanks,
  sakuraBurgundyPiers,
} from '../../../src/stations/osaka/station/m2AmenitiesLayout.ts'
import { metro9 } from '../../../src/stations/osaka/station/eastCourtLayout.ts'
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
const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
const { umekitaLaboArt } = await import('../../../src/stations/osaka/station/umekitaLaboArt.ts')
const { m2AmenitiesArt } = await import('../../../src/stations/osaka/station/m2AmenitiesArt.ts')
const { westTransfer } = await import('../../../src/stations/osaka/station/westTransfer.ts')
const { jrCrossing } = await import('../../../src/stations/osaka/station/jrCrossing.ts')
const { midoLandingArt } = await import('../../../src/stations/osaka/station/midoLanding.ts')
const { midoExits } = await import('../../../src/stations/osaka/station/midoExits.ts')
const { midoExit9EscalatorPosters } = await import('../../../src/stations/osaka/signage/jrEscalatorPosters.ts')
const { Shop } = await import('../../../src/stations/osaka/districts/interiors/interiorArt.ts')

const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('M2 tile patterns share one upload per finish, not UV transforms or storage across visits', () => {
  function panels() {
    resetArt()
    const scene = new T.Scene()
    m2AmenitiesArt(scene)
    const maps = new Set()
    scene.traverse(o => {
      const map = o.material?.map
      if (map?.wrapS === T.RepeatWrapping && map.image.width === 512) maps.add(map)
    })
    const sources = new Set([...maps].map(map => map.source))
    assert.equal(sources.size, 6)
    assert.ok(maps.size > sources.size)
    assert.ok([...sources].some(source => {
      const copies = [...maps].filter(m => m.source === source)
      return new Set(copies.map(m => m.repeat.toArray().join(','))).size > 1
    }))
    return sources
  }
  const previous = panels()
  for (const source of panels()) assert.ok(!previous.has(source))
  resetArt()
})
const uv = (u, v) => localPoint(umekitaLaboFrame.x, umekitaLaboFrame.z, umekitaLaboFrame.yaw, u, v)

const rayCam = new T.PerspectiveCamera()
rayCam.updateMatrixWorld(true)

function raycast(root, origin, dir, far = 20) {
  root.updateMatrixWorld(true)
  const rc = new T.Raycaster(
    new T.Vector3(...origin),
    new T.Vector3(...dir).normalize(),
    0.01,
    far,
  )
  rc.camera = rayCam
  return rc.intersectObject(root, true).filter((h) => {
    if (h.object.isSprite) return false
    let cur = h.object
    while (cur) {
      if (!cur.visible) return false
      cur = cur.parent
    }
    return true
  })
}

const PHASE4_SURVEY_SPOTS = [
  // B2 West Transfer (3)
  'west-transfer-ab-lift-sign',
  'west-transfer-corridor-wall',
  'umekita-b1-transfer-corner-west',
  // Umekita B1 & B2 (8)
  'umekita-b1-labo',
  'umekita-b1-restrooms-dx',
  'umekita-b1-ekiben-portal',
  'umekita-b1-unpaid-concourse',
  'umekita-b2-track21-psd',
  'umekita-b2-portal94-glass',
  'umekita-b2-piers-info',
  'umekita-b2-buffer-stops',
  // All 3 M2 Mezzanines & Exit 9 (8)
  'm2-sakurabashi-burgundy',
  'm2-sakurabashi-restroom',
  'm2-south-cross-a1bakery',
  'm2-central-restrooms-north',
  'm2-central-loop-strip',
  'm2-midosuji-loop-qbhouse',
  'm2-midosuji-11track-marble',
  'midosuji-exit9-posters',
]

test('Phase 4 Contracts: unique place IDs, zero CJK in en, retired generic umekitaPaidWestWC, walkable pins & meeting points', () => {
  assert.equal(
    facilityBanks.some((b) => b.id === 'umekitaPaidWestWC'),
    false,
    'retired generic umekitaPaidWestWC must not remain in concourseFacilityLayout',
  )
  assert.ok(facilityBanks.some((b) => b.id === 'umekitaPaidWestFare'))
  assert.ok(facilityBanks.some((b) => b.id === 'umekitaPaidWestBench'))

  const ids = new Set(w.places.map((p) => p.id))
  assert.equal(ids.size, w.places.length, 'duplicate place IDs detected')

  const phase4Pins = [
    ...umekitaLaboPlan.pins, ...m2AmenitiesPlan.pins, ...jrCrossingPlan.pins, ...mezzanine.pins, ...platformAccess.pins,
  ]
  assert.ok(phase4Pins.length >= 19)
  for (const p of phase4Pins) {
    const found = pin(p.id)
    assert.ok(found, `missing integrated Phase 4 pin ${p.id}`)
    assert.doesNotMatch(found.name.en + ' ' + found.info.en, /\p{Script=Han}/u, `CJK found in en for ${p.id}`)
    assert.equal(w.walkY(found.x, found.y, found.z, 0.3), found.y, `Phase 4 pin ${p.id} not walkable`)
  }
  for (const paidId of ['jrWestLaboWall', 'umekitaSensorRestrooms', 'umekitaEkibenColdPlus', 'sakurabashiM2Restroom', 'centralM2Restroom', 'a1BakeryM2']) {
    assert.equal(w.paid(pin(paidId)), true, `pin ${paidId} must stay inside paid zone`)
  }
  assert.equal(w.paid(pin('umekitaInfoKiosk')), false, 'umekitaInfoKiosk must stay outside fare gates')

  assert.equal(umekitaLaboStaff.length, 1)
  assert.equal(m2Staff.length, 6)
  assert.equal(m2Staff.filter(p=>p.role==='retail').length,2,'Heart-in cashier and QB House stylist')
  for (const mp of [...umekitaLaboMeetingPoints, ...m2MeetingPoints]) {
    assert.equal(w.walkY(mp.x, mp.y, mp.z, 0.35), mp.y, `meeting point not walkable: ${JSON.stringify(mp)}`)
  }
})

test('Phase 4 Umekita B1: circular light-islands, satin/oak/black ceiling, 14 m LABO wall, SEASONS, COLD+, SPACER + STATION WORK, トイレDX, AED & 94-97 portals', async (t) => {
  assert.equal(laboWallSpec.screenW, 14.0)
  assert.equal(laboWallSpec.screenH, 3.3)
  assert.equal(laboBeamSpec.panelCount, 5)
  assert.equal(laboPiers.length, 2)
  assert.deepEqual(workBooths.map((b) => b.number), [2, 1])
  assert.equal(b1RoundColumns.length, 6)
  assert.equal(b1UnpaidHangingSigns.length, 3)
  assert.equal(umekitaPortals.length, 4)
  assert.deepEqual(
    umekitaPortals.map((p) => p.ref),
    ['94', '95', '96', '97'],
  )
  assert.equal(umekitaLaboCameraCeilings.length, 6)
  for (const c of workBooths) assert.ok(umekitaLaboCameraCeilings.includes(c.ceiling))

  // The sensor washroom has a real central lobby, not a solid facade.
  const [lx, lz] = uv(-41.26, -12.5)
  assert.equal(w.walkY(lx, -6, lz, 0.38), -6)
  assert.equal(w.zone({ x: lx, y: -6, z: lz }), pin('umekitaSensorRestrooms'))

  // Every B1 floor-standing solid blocks walkY while adjacent walkway remains open
  for (const spec of [
    laboWallSpec,
    laboTouchKioskSpec,
    ekibenColdPlusSpec,
    ekibenCuricoSpec,
    paidAed96Spec,
  ]) {
    const [wx, wz] = uv(spec.u, spec.v)
    assert.equal(w.walkY(wx, -6, wz, 0.05), undefined, `B1 solid ${spec.id} must block walkY`)
  }
  for (const part of [smartLocker, ...workBooths.flatMap((b) => [b.seat, b.desk])]) {
    const [wx, wz] = uv(part.u, part.v)
    assert.equal(w.walkY(wx, -6, wz, 0.05), undefined)
    assert.ok(!w.paid({ x: wx, y: -6, z: wz }), 'work and pickup facilities are outside the gates')
  }

  // Verify Umekita B1 light islands + satin/oak/black ceiling + LABO/amenities art
  resetArt()
  installCanvasMock()
  paintedTexts.length = 0
  const scene = new T.Scene()
  const tickHalls = halls(scene)
  tickHalls(0, { x: umekitaLaboFrame.x, y: -6, z: umekitaLaboFrame.z })

  const islands = scene.getObjectByName('Umekita light islands')
  assert.ok(islands, 'missing Umekita light islands group')
  let leafCount = 0
  islands.traverse((o) => {
    if (o.isInstancedMesh && o.geometry.name === 'Umekita acoustic leaf') leafCount += o.count
  })
  assert.ok(leafCount >= 120, `expected expanded full-concourse circular light islands (>=120 leaves), got ${leafCount}`)

  // Upward ceiling raycast across paid satin grid, LABO oak/black zone, and unpaid concourse
  for (const [u, v, labelTag] of [
    [-64.5, 2.5, 'LABO black/oak reveal'],
    [-55.0, 2.5, 'LABO oak grid'],
    [-28.0, 4.0, 'Paid satin metallic grid'],
    [22.0, -12.0, 'Unpaid satin metallic grid'],
  ]) {
    const [wx, wz] = uv(u, v)
    tickHalls(0, { x: wx, y: -6, z: wz })
    const upHits = raycast(scene, [wx, -4.5, wz], [0, 1, 0], 4.0)
    assert.ok(
      upHits.some((h) => h.point.y > -2.3 && h.point.y < -1.3),
      `missing B1 ceiling above ${labelTag} at u=${u}, v=${v}`,
    )
  }

  // Dedicated umekitaLaboArt check: zero DoubleSide signage + all required 2026 labels
  const laboScene = new T.Scene()
  const tickLabo = umekitaLaboArt(laboScene)
  tickLabo(10, { x: umekitaLaboFrame.x, y: -6, z: umekitaLaboFrame.z })
  let doubleSided = 0
  const laboTexts = []
  const laboMatNames = []
  laboScene.traverse((o) => {
    if (!o.isMesh || !o.material) return
    if (o.material.map && o.material.side === T.DoubleSide) doubleSided++
    if (o.material.name) laboMatNames.push(o.material.name)
    if (o.material.map?.image?.texts) laboTexts.push(...o.material.map.image.texts)
    if (o.material.userData?.signMeta?.texts) laboTexts.push(...o.material.userData.signMeta.texts)
  })
  assert.equal(doubleSided, 0, 'umekitaLaboArt signage must never use DoubleSide')
  const laboText = laboTexts.join('\n')
  const laboNames = laboMatNames.join('\n')
  for (const token of [
    'JR WEST LABO',
    'SEASONS',
    'COLD+',
    'pikuraku',
    'STATION WORK',
    'トイレDX',
    'AED',
    '21・22',
    '23・24',
    'うめきた地下出口',
    'ご案内',
    '消火栓',
  ]) {
    assert.ok(laboText.includes(token), `umekitaLaboArt missing expected 2026 token: ${token}`)
  }
  assert.ok(laboNames.includes('SPACER'), 'umekitaLaboArt missing SPACER smart lockers material')

  // Paid & public navmesh routes in Umekita B1
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['jrWestLaboWall', 'umekitaSensorRestrooms'],
    ['umekitaSensorRestrooms', 'umekitaEkibenColdPlus'],
    ['umekitaEkibenColdPlus', 'track21'],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `missing paid Umekita route ${fromId} -> ${toId}`)
    for (const pt of path) assert.equal(w.paid(pt), true, `paid Umekita route ${fromId} -> ${toId} left paid zone`)
  }
  const pubPath = guide(pin('umekitaInfoKiosk'))(pin('umekitaGate'))
  assert.ok(pubPath.length >= 2, 'missing public Umekita concourse route')
  for (const pt of pubPath) assert.equal(w.paid(pt), false, 'public Umekita route leaked into paid zone')
})

test('All four Umekita portals separate the blue belt from the steps and name the tracks on the way out', () => {
  resetArt()
  installCanvasMock()
  const scene = new T.Scene()
  const update = umekitaLaboArt(scene)
  for (const portal of umekitaPortals) {
    update(0, portal.from)
    scene.updateMatrixWorld(true)
    const root = scene.getObjectByName('Umekita Portal ' + portal.ref)
    const face = (z, d) => {
      const p = root.localToWorld(new T.Vector3(0, 3.72, z))
      return raycast(root, p.toArray(), [portal.dx * d, 0, portal.dz * d], 2)[0]?.object.material.userData.signMeta
    }
    assert.equal(face(-1.82, 1)?.role, 'umekita-b2-portal-header', 'B2 exit ' + portal.ref)
    const back = face(1.4, -1)
    assert.equal(back?.role, 'umekita-b2-track-arrival', 'B2 arrival ' + portal.ref)
    const tracks = [String(portal.platform), String(portal.platform + 1)]
    assert.deepEqual(back.texts.filter((s) => tracks.includes(s)), portal.dx < 0 ? tracks.reverse() : tracks)
    const leds = []
    root.traverse((mesh) => {
      if (mesh.material?.name !== 'Umekita blue belt rail') return
      for (let i = 0; i < mesh.count; ++i) {
        const m = new T.Matrix4()
        mesh.getMatrixAt(i, m)
        const pos = new T.Vector3().setFromMatrixPosition(m).applyMatrix4(mesh.matrixWorld)
        leds.push(root.worldToLocal(pos).x)
      }
    })
    assert.equal(leds.length, 2)
    for (const x of leds) {
      assert.ok(Math.abs(x - portal.beltU) < portal.belt.w)
      assert.ok(Math.abs(x - portal.stepU) > portal.steps.w)
    }
  }
})

test('The four glazed enclosures close the back of each well but leave a covered aisle on both sides', () => {
  resetArt()
  installCanvasMock()
  const scene = new T.Scene()
  const update = umekitaLaboArt(scene)
  for (const p of umekitaPortals) {
    update(0, p.from)
    const point = (s, u) => localPoint(p.from.x, p.from.z, p.yaw, u, s)
    for (let s = 6.72; s < p.length; s += 0.3) {
      const [x,z] = point(s, 0)
      assert.equal(w.walkY(x, -12, z), undefined, 'through the machine room of ' + p.ref)
    }
    const [x, z] = point(p.length + 1.35, 0)
    assert.equal(w.walkY(x, -12, z), -12, 'across the end of ' + p.ref)
    assert.ok(raycast(scene, [x, -10.48, z], [-p.dx, 0, -p.dz], 1.45).length, 'missing return wall ' + p.ref)
    for (const d of [-1, 1]) {
      for (let s = 0; s < p.length; s += 0.5) {
        const [x, z] = point(s, d * (p.w + 0.9))
        assert.equal(w.walkY(x, -12, z, 0.32), -12, 'side aisle ' + [p.ref,d,s])
        assert.ok(raycast(scene, [x, -10.48, z], [0, 1, 0], 3.57).length, 'missing ceiling ' + [p.ref,d,s])
      }
    }
  }
})

test('Phase 4 Umekita B2: 16 structural piers, 94-97 glass smoke portals + blue LED skirts, Track 21 dynamic PSD & Track 22/23 buffer stops', () => {
  assert.equal(umekitaB2Piers.length, 16)
  assert.equal(umekitaB2Piers.filter((p) => p.platform === 21).length, 8)
  assert.equal(umekitaB2Piers.filter((p) => p.platform === 23).length, 8)
  assert.ok(umekitaB2Piers.some((p) => p.hasInfoBoard))
  assert.ok(umekitaB2Piers.some((p) => p.hasHydrant))
  for (const pier of umekitaB2Piers) {
    assert.equal(w.walkY(pier.x, -12, pier.z, 0.05), undefined, `B2 pier ${pier.id} must block walkY`)
  }

  // Inspect Track 21 full-height dynamic PSD + Track 22/23 hydraulic buffer stops via transport()
  resetArt()
  installCanvasMock()
  paintedTexts.length = 0
  const scene = new T.Scene()
  const tickTransport = transport(scene)
  const t21 = w.tracks.find((tr) => tr.number === 21)
  const p21 = w.places.find((p) => p.id === 'track21')
  tickTransport(0, { x: p21.x, y: -12, z: p21.z })

  const g21 = scene.getObjectByName('track-21')
  assert.ok(g21, 'missing track-21 group')
  let psdHeaderMat = null
  let psdPortraitMat = null
  let psdLampMat = null
  g21.traverse((o) => {
    if (!o.isMesh || !o.material) return
    const m = o.material
    if (m.userData?.signMeta?.role === 'umekita-psd-header') psdHeaderMat = m
    if (m.userData?.signMeta?.role === 'umekita-psd-portrait') psdPortraitMat = m
    if (m.name === 'Umekita Track 21 PSD door status lamp') psdLampMat = m
  })
  assert.ok(psdHeaderMat, 'Track 21 missing dynamic full-color PSD LED header')
  assert.ok(psdPortraitMat, 'Track 21 missing embedded 65" portrait LCD')
  assert.ok(psdLampMat, 'Track 21 missing dynamic door-status indicator lamp')
  const beforeVer = [psdHeaderMat.map.version, psdPortraitMat.map.version]
  const beforeColor = psdLampMat.color.getHex()
  // At t=0 Kuroshio 23 is stopped with doors open (green lamp); after departure (t=firstDeparture+60) Haruka 49 is next (red lamp)
  tickTransport(t21.firstDeparture + 60, { x: p21.x, y: -12, z: p21.z })
  const afterVer = [psdHeaderMat.map.version, psdPortraitMat.map.version]
  const afterColor = psdLampMat.color.getHex()
  assert.ok(
    afterVer[0] > beforeVer[0] && afterVer[1] > beforeVer[1],
    `Track 21 dynamic PSD displays must redraw as train state changes: ${beforeVer} -> ${afterVer}`,
  )
  assert.notEqual(afterColor, beforeColor, 'Track 21 PSD door status lamp must change color between boarding and closed')

  // Verify Track 22 and Track 23 both have west-end buffer stops (role: 'track-buffer-stop')
  for (const num of [22, 23]) {
    const pNum = w.places.find((p) => p.id === 'track' + num)
    tickTransport(0, { x: pNum.x, y: -12, z: pNum.z })
    const g = scene.getObjectByName('track-' + num)
    assert.ok(g, `missing track-${num}`)
    let hasBufferHazard = false
    g.traverse((o) => {
      if (o.isMesh && o.material?.userData?.signMeta?.role === 'track-buffer-stop') hasBufferHazard = true
    })
    assert.equal(hasBufferHazard, true, `Track ${num} missing west-end hydraulic buffer stop hazard beam`)
  }
})

test('Phase 4 B2 West Transfer: opposite-facing AB & AC hanging signs, distance plaques, fire hydrants, CCTV domes & B1 charcoal portal', () => {
  resetArt()
  installCanvasMock()
  paintedTexts.length = 0
  const scene = new T.Scene()
  const updateLink = westTransfer(scene)
  updateLink({ x: -183, y: -12, z: -90 })

  let doubleSided = 0
  scene.traverse((o) => {
    if (o.isMesh && o.material?.map && o.material.side === T.DoubleSide) doubleSided++
  })
  assert.equal(doubleSided, 0, 'westTransfer signage must never use DoubleSide')

  const text = paintedTexts.join('\n')
  for (const token of ['約60m', '約100m', '約80m', '消 火 栓', '非常通報装置', 'B2', '西口連絡通路']) {
    assert.ok(text.includes(token), `westTransfer missing expected text: ${token}`)
  }
  let hasPortalBadge = false
  scene.traverse((o) => {
    if (o.isMesh && o.material?.userData?.signMeta?.role === 'jr-portal-badge') hasPortalBadge = true
  })
  assert.equal(hasPortalBadge, true, 'westTransfer missing B1 charcoal portal jamb badge (B2 連絡通路)')

  // Raycast both sides of Lift AB (z=-63.05) and Lift AC (z=-115.25) hanging signs
  for (const [labelName, zSign] of [
    ['Lift AB', -63.05],
    ['Lift AC', -115.25],
  ]) {
    const hitFromSouth = raycast(scene, [-188.88, -8.7, zSign + 2.0], [0, 0, -1], 4.0).find((h) => h.object.material?.map)
    const hitFromNorth = raycast(scene, [-188.88, -8.7, zSign - 2.0], [0, 0, 1], 4.0).find((h) => h.object.material?.map)
    assert.ok(hitFromSouth, `${labelName} +Z face not hit`)
    assert.ok(hitFromNorth, `${labelName} -Z face not hit`)
    const southTxt = (hitFromSouth.object.material.map.image.texts ?? []).join(' ')
    const northTxt = (hitFromNorth.object.material.map.image.texts ?? []).join(' ')
    assert.notEqual(southTxt, northTxt, `${labelName} opposite-facing hanging sign faces must differ`)
    assert.ok(southTxt.includes('21') && northTxt.includes('1–11'), `${labelName} directional copy mismatch`)
  }

  // Verify B1 umekitaBank charcoal portal north fascia (z=-134.195) and corner wayfinding walls
  updateLink({ x: -183, y: -6, z: -136 })
  const portalHit = raycast(scene, [-183, -2.04, -137.0], [0, 0, 1], 4.0).find((h) => h.object.material?.map)
  assert.ok(portalHit, 'B1 umekitaBank north portal fascia not hit')
  const westCornerHit = raycast(scene, [-189.0, -4.15, -131.2], [1, 0, 0], 4.0).find((h) => h.object.material?.map)
  assert.ok(westCornerHit, 'B1 umekitaBank west corner wayfinding wall not hit')
  const eastCornerHit = raycast(scene, [-177.0, -4.15, -131.4], [-1, 0, 0], 4.0).find((h) => h.object.material?.map)
  assert.ok(eastCornerHit, 'B1 umekitaBank east corner wayfinding wall not hit')
})

test('Phase 4 M2 Mezzanines & Exit 9: 3 paid M2 restrooms, Option A no fictional north corridor, 23 exact B0 posters, A-1 Bakery, QB HOUSE, 11-track Carrara/2026 Tsuruga & Exit 9 14 posters', async (t) => {
  // 1. All 3 paid M2 restrooms + M2 amenities layout contracts
  assert.equal(m2Restrooms.length, 3)
  assert.deepEqual(
    m2Restrooms.map((r) => r.id),
    ['sakuraM2Restroom', 'centralM2WomenWC', 'centralM2MenWC'],
  )
  assert.deepEqual(m2LockerBanks.map(l=>l.ref).sort(),['S-1','S-2','S-3','U-1','U-2','V-1','V-2','X-1','X-2'])
  assert.equal(m2VendingBanks.length, 7)
  assert.equal(m2Benches.length, 9)
  assert.equal(sakuraBurgundyPiers.length, 3)
  assert.equal(centralStonePilasters.length, 2)
  assert.equal(m2CameraCeilings.length, 6)

  // Option A strict check: NO fictional north M2 cross-corridor between Sakurabashi & Central!
  for (const z of [-54, -45, -30, -10, 5]) {
    assert.equal(w.walkY(-72, 3, z, 0.25), undefined, `fictional M2 cross-corridor must not exist at z=${z}`)
  }
  // The cross-passage lies north of 3/4. Only the branch to 29 continues south.
  assert.equal(w.walkY(-72, 3, 11.6, 0.3), 3)
  assert.equal(w.paid({ x: -72, y: 3, z: 11.6 }), true)
  assert.equal(w.walkY(-75, 3, 27, 0.3), 3)
  assert.equal(w.walkY(-70, 3, 27, 0.3), undefined)

  // Paid M2 routing between Sakurabashi M2 Restroom, A-1 Bakery, and Central M2 Restroom
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  const m2Path = guide(pin('centralM2Restroom'))(pin('sakurabashiM2Restroom'))
  assert.ok(m2Path.length >= 2, 'missing paid M2 route Sakurabashi Restroom -> Central Restroom')
  for (const pt of m2Path) assert.equal(w.paid(pt), true, 'paid M2 route left paid zone')

  // 2. Render M2 art, Midosuji M2, A-1 Bakery & Exit 9 -> verify 23 exact Loop B0 posters, 0 pre-2024 金沢のりかえ, 0 DoubleSide
  resetArt()
  installCanvasMock()
  paintedTexts.length = 0
  const scene = new T.Scene()
  const tickM2 = m2AmenitiesArt(scene)
  jrCrossing(scene)
  const tickMido = midoLandingArt(scene)
  const tickExits = midoExits(scene)
  tickM2(0, { x: -70, y: 3, z: 27 })
  tickMido({ x: 86, y: 3, z: 38 })
  tickExits({ x: 148.2, y: 0, z: 16 })

  let doubleSided = 0
  let loop23AtSakuraCentral = 0
  const m2SceneTexts = []
  scene.traverse((o) => {
    if (!o.isMesh || !o.material) return
    if (o.material.map && o.material.side === T.DoubleSide) doubleSided++
    if (o.material.map?.image?.texts) m2SceneTexts.push(...o.material.map.image.texts)
    if (o.material.userData?.signMeta?.texts) m2SceneTexts.push(...o.material.userData.signMeta.texts)
    if (o.material.userData?.signMeta?.key?.startsWith('loop23-')) {
      loop23AtSakuraCentral += o.isInstancedMesh ? o.count : 1
    }
  })
  assert.equal(doubleSided, 0, 'M2 / Exit 9 signage must never use DoubleSide')
  assert.equal(loop23AtSakuraCentral, 8, `expected 8 Loop B0 posters in Sakurabashi/Central M2, got ${loop23AtSakuraCentral}`)

  // Count the 15 Midosuji Loop M2 B0 posters (8 on banks 44/46 cheeks + 4-wide backlit wall + 3 north wall)
  const midoGroup = scene.getObjectByName('Midosuji M2')
  assert.ok(midoGroup, 'missing Midosuji M2 group')
  midoGroup.updateMatrixWorld(true)
  let midoLoopB0Count = 0
  midoGroup.traverse((o) => {
    if (!o.isMesh || !o.material?.map?.isCanvasTexture) return
    const pos = o.geometry?.attributes?.position
    if (!pos) return
    for (let i = 0; i < pos.count; i += 4) {
      const box = new T.Box3().setFromPoints(
        [0, 1, 2, 3].map((k) => new T.Vector3().fromBufferAttribute(pos, i + k).applyMatrix4(o.matrixWorld)),
      )
      const sz = box.getSize(new T.Vector3())
      const c = box.getCenter(new T.Vector3())
      const span = Math.max(sz.x, sz.z)
      // Vertical B0 posters in Midosuji Loop M2 (z > 30): portrait height 1.0..1.52 m, width 0.70..1.18 m
      if (c.z > 30 && sz.y >= 1.0 && sz.y <= 1.52 && span >= 0.7 && span <= 1.18) {
        midoLoopB0Count++
      }
    }
  })
  // Verify exact 23 B0 posters total (15 in Midosuji Loop M2 + 8 at Sakurabashi/Central Loop stairs)
  assert.equal(
    midoLoopB0Count + loop23AtSakuraCentral,
    23,
    `expected exact 23 大阪環状線集中シート23 B0 posters (15 Midosuji + 8 Sakurabashi/Central), got ${midoLoopB0Count} + ${loop23AtSakuraCentral}`,
  )

  const allM2Text = [...paintedTexts, ...m2SceneTexts].join('\n')
  assert.equal(
    allM2Text.includes('金沢のりかえ'),
    false,
    'forbidden pre-2024 "金沢のりかえ" copy found in M2 / Exit 9 signage!',
  )
  for (const required of [
    '敦賀のりかえ 北陸新幹線',
    'A-1 BAKERY',
    'ご利用案内',
    'ICOCA',
    'お手洗',
    '女子お手洗',
    '男子お手洗',
    'Osaka Metro',
    '梅田駅',
    '御堂筋線',
    '1・2',
    '大阪環状線',
  ]) {
    assert.ok(allM2Text.includes(required), `M2 / Exit 9 missing expected 2026 text: ${required}`)
  }

  // 3. Dedicated exact count & geometry check for Midosuji Exit 9's 14 official framed wall posters
  //    (4 large H1.030×W1.456 m + 10 stepped medium H0.697×W0.977 m = 14 posters)
  const exit9Group = new T.Group()
  const shop = new Shop(exit9Group)
  midoExit9EscalatorPosters(shop, metro9.from.x, metro9.from.z, metro9.to.z, metro9.w)
  shop.compile()
  exit9Group.updateMatrixWorld(true)
  const posterDims = []
  for (const mesh of exit9Group.children) {
    if (!mesh.material?.map?.isCanvasTexture) continue
    const pos = mesh.geometry.attributes.position
    for (let i = 0; i < pos.count; i += 4) {
      const box = new T.Box3().setFromPoints(
        [0, 1, 2, 3].map((k) => new T.Vector3().fromBufferAttribute(pos, i + k)),
      )
      const sz = box.getSize(new T.Vector3())
      posterDims.push({ w: +sz.z.toFixed(3), h: +sz.y.toFixed(3) })
    }
  }
  assert.equal(posterDims.length, 14, `Exit 9 must have exactly 14 wall posters, got ${posterDims.length}`)
  const large = posterDims.filter((d) => Math.abs(d.w - 1.456) < 0.01 && Math.abs(d.h - 1.03) < 0.01)
  const medium = posterDims.filter((d) => Math.abs(d.w - 0.977) < 0.01 && Math.abs(d.h - 0.697) < 0.01)
  assert.equal(large.length, 4, `Exit 9 must have 4 large (1.456x1.030 m) posters, got ${large.length}`)
  assert.equal(medium.length, 10, `Exit 9 must have 10 medium (0.977x0.697 m) posters, got ${medium.length}`)
})

test('Phase 4 4K Survey Spots: all 19 spots exist, are walkable, and pass full shoulder-camera sightline audit', async (t) => {
  assert.equal(PHASE4_SURVEY_SPOTS.length, 19)
  const spots = PHASE4_SURVEY_SPOTS.map((name) => {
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
