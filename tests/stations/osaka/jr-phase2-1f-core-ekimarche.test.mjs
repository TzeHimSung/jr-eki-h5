import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { cameraClip } from '../../../src/core/cameraClip.ts'
import { controller } from '../../../src/core/controller.ts'
import { atDestination } from '../../../src/core/map.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { inRing, rampPoint } from '../../../src/core/world.ts'
import { crossing, loopArm, mezzanineBanks, sakuraHall } from '../../../src/stations/osaka/station/jrMezzanine.ts'
import {
  COURT_BOUNDS,
  EAST_PASSAGE_BOUNDS,
  SERVICE_BOUNDS,
  centralServicePlan,
  centralServiceStaff,
} from '../../../src/stations/osaka/station/centralServiceLayout.ts'
import {
  ekiMarcheCameraCeilings,
  ekiMarcheMeetingPoints,
  ekiMarchePlan,
  ekiMarcheStaff,
  ekiMarcheTenants,
  sakuraPaidBenches,
  sakuraPaidColumns,
} from '../../../src/stations/osaka/districts/station/ekiMarcheLayout.ts'
import { stationLeases } from '../../../src/stations/osaka/station/stationLeases.ts'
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
const { centralServiceHall } = await import('../../../src/stations/osaka/station/centralServiceHall.ts')
const { centralCourtArcades } = await import('../../../src/stations/osaka/station/centralCourtArcades.ts')
const { ekiMarcheArt } = await import('../../../src/stations/osaka/districts/station/ekiMarcheArt.ts')
const { jrIcLanes } = await import('../../../src/stations/osaka/station/jrTurnstiles.ts')

const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

function gateCrossings(path) {
  let count = 0
  let prev = w.paid(path[0])
  for (let i = 1; i < path.length; i++) {
    const cur = w.paid(path[i])
    if (cur !== prev) {
      count++
      prev = cur
    }
  }
  return count
}

const PHASE2_SURVEY_SPOTS = [
  'central-service-west-facade',
  'central-midori-interior',
  'central-north-crosta',
  'central-concourse-vault',
  'central-entree-interior',
  'central-east-passage',
  'central-paid-hall',
  'ekimarche-gate-hiroba',
  'ekimarche-gate-paid-approach',
  'ekimarche-bioral-aisle',
  'ekimarche-kitchen-marche',
  'ekimarche-sw-donki',
  'sakurabashi-paid-hall',
]

test('Phase 2 Monolith Removal & Place Contracts: removed 5 old leases, unique pin IDs, zero CJK in en', () => {
  for (const removed of ['stationService', 'entreMarche', 'ekiNorth', 'ekiMarket', 'sakura', 'umest', 'crost']) {
    assert.equal(Object.hasOwn(stationLeases, removed), false, `legacy lease ${removed} must be removed`)
    assert.equal(
      w.obstacles.some((o) => o.directory === removed),
      false,
      `legacy monolith obstacle ${removed} must be removed`,
    )
  }

  const ids = new Set(w.places.map((p) => p.id))
  assert.equal(ids.size, w.places.length, 'duplicate place IDs detected')
  for (const p of [...centralServicePlan.pins, ...ekiMarchePlan.pins]) {
    assert.ok(pin(p.id), `missing integrated pin ${p.id}`)
    assert.doesNotMatch(p.name.en + ' ' + p.info.en, /\p{Script=Han}/u, `CJK found in en for ${p.id}`)
  }
  for (const id of ['travelServiceCenter', 'entreMarche', 'ekiMarche', 'ekiMarcheGate']) {
    const p = pin(id)
    assert.ok(p, `missing polished pin ${id}`)
    assert.doesNotMatch(p.name.en + ' ' + p.info.en, /\p{Script=Han}/u, `CJK found in en for ${id}`)
  }
  assert.ok(centralServiceStaff.length >= 6)
  assert.ok(ekiMarcheStaff.length >= 10)
  for (const mp of ekiMarcheMeetingPoints) {
    assert.equal(w.walkY(mp.x, mp.y, mp.z, 0.35), mp.y, `meeting point not walkable: ${JSON.stringify(mp)}`)
  }
})

test('Phase 2 Central Service Core: walk-in Midori & Crosta aisles, public-only routing, and Central Gate public stamp desk', async (t) => {
  // Walkable aisles inside former solid stationService footprint (x in [10,46], z in [-43,-13])
  for (const [x, z, label] of [
    [16.2, -38.0, 'TiS Osaka lobby'],
    [16.2, -28.0, 'Travel Service Center OSAKA interior'],
    [16.2, -16.2, 'West ticket machine interior corridor'],
    [30.8, -16.2, 'Walk-in Midori-no-Madoguchi center aisle'],
    [22.0, -20.5, 'Midori west hall, south of the tourist information partition'],
    [41.5, -21.5, 'Midori east hall'],
    [35.2, -40.2, 'Crosta Osaka baggage counter apron'],
    [42.66, -40.16, 'Washbasin aisle on the north side of the accessible restroom'],
  ]) {
    assert.ok(
      x >= SERVICE_BOUNDS.x0 && x <= SERVICE_BOUNDS.x1 && z >= SERVICE_BOUNDS.z0 && z <= SERVICE_BOUNDS.z1,
      `${label} should lie inside SERVICE_BOUNDS`,
    )
    assert.equal(w.walkY(x, 0, z, 0.35), 0, `${label} (${x}, ${z}) must be walkable`)
    assert.equal(w.paid({ x, y: 0, z }), false, `${label} must stay outside JR paid zone`)
  }

  for (const id of ['centralMidori', 'centralCrosta', 'travelServiceCenter']) {
    const p = pin(id)
    assert.ok(p, `missing pin ${id}`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.3), p.y, `pin ${id} not walkable`)
    assert.equal(w.paid(p), false, `pin ${id} must stay public`)
  }

  const stamp = pin('centralStationStamp')
  assert.ok(stamp, 'missing centralStationStamp pin')
  assert.equal(w.walkY(stamp.x, stamp.y, stamp.z, 0.3), 0)
  assert.equal(w.paid(stamp), false, 'Central stamp belongs on the public side of the northern gate')

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['travelServiceCenter', 'centralMidori'],
    ['centralMidori', 'centralCrosta'],
    ['centralGate', 'centralMidori'],
    ['centralCrosta', 'centralCourtHorai'],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `missing public route ${fromId} -> ${toId}`)
    for (const pt of path) assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} entered paid zone`)
  }

  // Verify rendered Central Service Core art carries key 2026 signage
  resetArt()
  installCanvasMock()
  paintedTexts.length = 0
  const scene = new T.Scene()
  centralServiceHall(scene)
  const text = paintedTexts.join('\n')
  assert.ok(text.includes('みどりの窓口'), 'missing Midori-no-Madoguchi signage')
  assert.ok(text.includes('Crosta'), 'missing Crosta Osaka signage')
  assert.ok(text.includes('駅スタンプ'), 'missing Central Gate station stamp signage')
})

test('Central Court: the cross-aisle and actual entrances do not cut through the shops', async (t) => {
  for(let x=8; x<49.7; x+=0.5) {
    assert.equal(w.walkY(x,0,37.54,0.37),0,'east-west aisle '+x)
    assert.equal(w.paid({x,y:0,z:37.54}),false)
  }
  // The north block has no shared lobby and no door through the south of Entrée.
  for(let x=COURT_BOUNDS.x0+0.19; x<31.15; x+=0.18)
    assert.equal(w.walkY(x,0,33.84,0.3),undefined,'south window, not a door '+x)
  for(let z=9.24; z<34; z+=0.16)
    for(const x of [25.82,38.46]) assert.equal(w.walkY(x,0,z,0.3),undefined,'tenant partition '+[x,z])
  // The facing seats are against the bento window. Walk west from
  // the north bakery door into the south aisle, not through the glass.
  for (const x of [35.43,35.94])
    for(let z=6.2; z<10.96; z+=0.16) assert.equal(w.walkY(x,0,z,0.35),0,'DELI north '+[x,z])
  for(let x=32.4; x<36.1; x+=0.15)assert.equal(w.walkY(x,0,11.012,0.35),0,'DELI north traverse '+x)
  for (const x of [32.36,32.52]) {
    assert.equal(w.walkY(x,0,9.11,0.35),undefined,'fixed panes behind the terrace')
    for(let z=11; z<36; z+=0.16) assert.equal(w.walkY(x,0,z,0.35),0,'DELI south '+[x,z])
  }
  assert.equal(w.walkY(42.9,0,9.71,0.15),undefined,'north parfait display depth')
  assert.equal(w.walkY(45.84,0,17.4,0.35),0)
  assert.equal(w.walkY(43,0,9.12,0.32),undefined,'Karafuneya display only')

  // Activated East 7 m Passage (x=49.5 along z in [-56, 44])
  assert.equal(EAST_PASSAGE_BOUNDS.x1 - EAST_PASSAGE_BOUNDS.x0, 7)
  for (let z = -56.0; z <= 44.0; z += 2.0) {
    assert.equal(w.walkY(49.5, 0, z, 0.35), 0, `East 7 m passage blocked at z=${z}`)
    assert.equal(w.paid({ x: 49.5, y: 0, z }), false)
  }

  const horai = pin('centralCourtHorai')
  assert.ok(horai && horai.x<-5 && horai.z>=24 && horai.z<31)
  assert.equal(w.walkY(horai.x,0,horai.z,0.36),0)
  assert.equal(w.paid(horai),false)

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['entreMarche', 'centralCourtHorai'],
    ['centralCourtHorai', 'midosujiGate'],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `missing route ${fromId} -> ${toId}`)
    for (const pt of path) assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} entered paid zone`)
  }

  // Strictly verify 0 forbidden Manneken / Eki Maru Sweets inside Central Court / Entree Marche
  resetArt()
  installCanvasMock()
  paintedTexts.length = 0
  const scene = new T.Scene()
  centralCourtArcades(scene)
  const courtText = paintedTexts.join('\n')
  assert.doesNotMatch(courtText,/551|HORAI/i,'the chilled counter is not in the block')
  assert.match(courtText,/DELI CAFE/i)
  assert.match(courtText,/からふね屋/)
  assert.match(courtText,/旅弁当/)
  assert.ok(courtText.includes('アントレマルシェ') || courtText.includes('Entrée Marché'), 'missing Entree Marche signage')
  assert.equal(/マネケン|Manneken/i.test(courtText), false, 'forbidden マネケン / Manneken found in Central Court')
  assert.equal(
    /エキマルスイーツ|Eki\s*Maru\s*Sweets/i.test(courtText),
    false,
    'EkiMaru Sweets is not in the Central Court',
  )
})

test('Phase 2 EKI MARCHE: 50 plotted bays, 49 current listings, walk-through BIO-RAL & Hiroba and public routes', async (t) => {
  assert.equal(ekiMarcheTenants.length, 50, 'all numbered spaces on the floor plan')
  assert.equal(ekiMarcheTenants.filter(t=>t.state==='listed').length,49)
  assert.equal(ekiMarcheTenants.find(t=>t.code==='F11').state,'unlisted')
  const codes = new Set(ekiMarcheTenants.map((u) => u.code))
  assert.equal(codes.size, 50, 'duplicate Eki Marche tenant codes')
  for (const required of ['R01', 'R12', 'R15', 'R16', 'R24', 'F01', 'F02', 'F17', 'G01', 'G02', 'S04']) {
    assert.ok(codes.has(required), `missing required 2026 tenant ${required}`)
  }

  // Verify relocated SW Eki Donki & Starbucks sit inside SW Eki Marche (not old sakura x=-141..-135)
  const donkiUnit = ekiMarcheTenants.find((u) => u.code === 'G01')
  const sbuxUnit = ekiMarcheTenants.find((u) => u.code === 'R01')
  assert.ok(donkiUnit.x0 >= -82 && donkiUnit.x1 <= -75 && donkiUnit.z0 >= 5, 'G01 Eki Donki must be in SW Eki Marche')
  assert.ok(sbuxUnit.x0 >= -82 && sbuxUnit.x1 <= -74 && sbuxUnit.z0 >= 30, 'R01 Starbucks must be in SW Eki Marche')

  // Verify walk-through dual aisles inside F17 BIO-RAL and main Eki Marche streets
  for (const x of [-62.4, -58.2]) {
    for (let z = 11.5; z <= 24.5; z += 1.5) {
      assert.equal(w.walkY(x, 0, z, 0.35), 0, `BIO-RAL aisle x=${x} blocked at z=${z}`)
      assert.equal(w.paid({ x, y: 0, z }), false)
    }
  }
  for (const x of [-75.3, -66.3]) {
    for (let z = -55.0; z <= 26.0; z += 2.0) {
      assert.equal(w.walkY(x, 0, z, 0.35), 0, `Eki Marche N-S street x=${x} blocked at z=${z}`)
      assert.equal(w.paid({ x, y: 0, z }), false)
    }
  }

  for (const id of ['ekiMaruHiroba', 'ekiMarcheBioral', 'ekiDonki', 'ekiMarche']) {
    const p = pin(id)
    assert.ok(p, `missing pin ${id}`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.3), 0, `pin ${id} not walkable`)
    assert.equal(w.paid(p), false, `pin ${id} must stay strictly public`)
  }

  // Strictly public routes inside Eki Marche & to Central / Sakurabashi must NEVER cross x=-48 into JR paid zone
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['ekiMaruHiroba', 'ekiMarcheBioral'],
    ['ekiMarcheBioral', 'ekiDonki'],
    ['ekiDonki', 'sakurabashiGate'],
    ['ekiMaruHiroba', 'centralGate'],
    ['centralMidori', 'ekiMarcheBioral'],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `missing public route ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} leaked into paid zone at ${JSON.stringify(pt)}`)
    }
  }
})

test('M2 undercroft: 1F roofs, beams and light boxes clear the crossing, loop arm and all stair mouths', () => {
  installCanvasMock()
  const scene = new T.Scene()
  ekiMarcheArt(scene)
  scene.updateMatrixWorld(true)
  const cast = (a, b) => {
    const line = new T.Vector3().subVectors(b, a)
    return new T.Raycaster(a, line.clone().normalize(), 0, line.length()).intersectObject(scene)[0]
  }
  const clear = (a, b, label) => {
    const hit = cast(a, b)
    assert.ok(!hit, `${label} blocked by 1F art at ${JSON.stringify(hit?.point)}`)
  }
  for (const y of [2.83, 3.05, 3.28, 3.67, 3.91, 4.62]) {
    for (const z of [crossing.z0 + 0.04, 8.5, 11.6, 14.5, crossing.z1 - 0.04]) {
      clear(new T.Vector3(crossing.x0, y, z), new T.Vector3(crossing.x1, y, z), 'M2 crossing')
    }
    for (const f of [sakuraHall, loopArm]) {
      for (const x of [f.x0 + 0.04, (f.x0 + f.x1) / 2, f.x1 - 0.04]) {
        clear(new T.Vector3(x, y, f.z0 + 0.02), new T.Vector3(x, y, f.z1 - 0.02), 'M2 spine')
      }
    }
  }
  for (const [ref, flights] of mezzanineBanks) {
    for (const r of flights) {
      for (const offset of [-r.w + 0.1, 0, r.w - 0.1]) {
        for (const h of [0.05, 0.62, 1.8]) {
          const point = (s) => {
            const p = rampPoint(r, s, offset)
            return new T.Vector3(p.x, p.y + h, p.z)
          }
          clear(point(0), point(r.length), `stair ${ref}`)
        }
      }
    }
  }

  for (const [x, z, X, Z] of [
    [-75.3, -55, -75.3, 26], [-66.3, -55, -66.3, 26],
    [-62.4, 11.5, -62.4, 24.5], [-58.2, 11.5, -58.2, 24.5],
    [-79, 25.4, -52.5, 25.4], [-75.5, 4, -43.5, 4], [-110.5, 19, -90.5, 19],
  ]) {
    clear(new T.Vector3(x, 2, z), new T.Vector3(X, 2, Z), '1F aisle')
  }
  for (const [x, y, z, dx, dz, key] of [
    [-75.3, 2.38, 15.5, -2, 0, 'eki-tenant-G01'],
    [-62.4, 2.35, 15.5, -2, 0, 'eki-f17-bioral-sign'],
    [-89.5, 2.38, 10, 3, 0, 'sakura-concourse-guide'],
    [-44.95, 2.36, 8, 0, 3.2, 'eki-paid-overhead-led'],
    [-43.5, 3.2, 4, -3, 0, 'eki-gate-frosted-portal'],
  ]) {
    const hit = cast(new T.Vector3(x, y, z), new T.Vector3(x + dx, y, z + dz))
    assert.ok(hit?.object.material.userData.signMeta?.key.startsWith(key), `obscured light box: ${key}`)
  }
  const sw = cast(new T.Vector3(-79.65, 1.65, 37.5), new T.Vector3(-79.65, 2.61, 42.2))
  assert.ok(
    sw?.object.material.userData.signMeta?.texts?.some((s) => s.includes('Starbucks')),
    'the stair 29 cheek masks the top line of the southwest sign from the shopping aisle',
  )
  // Open bays under the JR metal soffit must not get a second lid from the shops.
  for (const [x, z] of [[-107, -38], [-92, 10], [-75, 27]]) {
    clear(new T.Vector3(x, 2.1, z), new T.Vector3(x, 4, z), 'JR soffit')
  }
  // A removed M2 crossing must be replaced by a finished high bay, not a view into the plenum.
  for (const [x, z] of [[-91, 27.36], [-67, 27.36], [-115, 19.9], [-79, 40]]) {
    const hit = cast(new T.Vector3(x, 2.1, z), new T.Vector3(x, 4, z))
    assert.ok(hit, `hole in 1F ceiling at ${x},${z}`)
  }
})

test('M2 undercroft: collisions and camera closures follow the low deck and spare stair 51', () => {
  for (const f of [sakuraHall, crossing, loopArm]) {
    for (const o of ekiMarchePlan.fixtures) {
      if (o.x0 < f.x1 && o.x1 > f.x0 && o.z0 < f.z1 && o.z1 > f.z0) {
        assert.ok(o.height <= 2.814, `1F solid crosses JR soffit: ${JSON.stringify(o)}`)
      }
    }
  }
  const at = (x, z) => ekiMarcheCameraCeilings.filter((c) => inRing(c.outline, x, z))
  for (const [x, z] of [[-107, -38], [-92, 10], [-66.3, 13], [-75, 27], [-75, 42]]) {
    const caps = at(x, z)
    assert.ok(caps.length && caps.every((c) => c.clear <= 2.814 && c.top <= 3), `M2 cap at ${x},${z}`)
  }
  for (const x of [-91, -67]) {
    assert.ok(at(x, 27.36).some((c) => c.clear > 3.5), `old crossing retained at ${x}`)
  }
  const [entry] = mezzanineBanks.get(51)
  for (let s = 0.2; s < entry.length; s += 0.5) {
    const p = rampPoint(entry, s)
    assert.deepEqual(at(p.x, p.z), [], '1F camera cap crosses the Sakurabashi stairwell')
  }
})

test('Sakurabashi station office is not reached at the adjacent fare adjustment machines', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  const office = pin('sakuraPaidWindow')
  for (const fare of [pin('sakuraFare1'), pin('sakuraFare2')]) {
    assert.equal(atDestination(w, fare, office), false, fare.id)
    for (const [from, to] of [[fare, office], [office, fare]]) {
      const route = guide(to)(from)
      assert.ok(route.length > 1)
      assert.equal(gateCrossings(route), 0)
      const first = route.find(p => atDestination(w, p, to))
      assert.ok(first)
      assert.equal(atDestination(w, first, from), false)
      assert.equal(w.zone(first).id, to.id)
    }
  }
})

test('Phase 2 EKI MARCHE IC lanes and Sakurabashi hall: keep saved destinations, not the former tenant', async (t) => {
  const ekiGate = w.gates.find((g) => g.name === 'エキマルシェ大阪口')
  assert.ok(ekiGate, 'missing Eki Marche Osaka Gate')
  assert.equal(jrIcLanes(ekiGate).length, 2, 'Eki Marche has two IC-only passages')

  assert.equal(sakuraPaidColumns.length, 6)
  assert.equal(sakuraPaidBenches.length, 3)
  const guideWall = pin('ekiMaruSweets')
  assert.ok(guideWall, 'historical Sakurabashi anchor lost')
  assert.ok(guideWall.x > -122 && guideWall.x < -82 && guideWall.z > -60 && guideWall.z < 37)
  assert.equal(w.walkY(guideWall.x, 0, guideWall.z, 0.3), 0)
  assert.equal(w.paid(guideWall), true, 'Sakurabashi guide must remain in the paid hall')
  assert.match(guideWall.jp,/構内案内/)
  assert.doesNotMatch([guideWall.jp, ...Object.values(guideWall.name),...Object.values(guideWall.info)].join(' '),
    /エキマルスイーツ|Sweets|甜品|甜点/i)
  assert.ok(!ekiMarcheStaff.some(s=>s.y===0&&s.x>=-86.8&&s.x<=-82.2&&s.z>=4&&s.z<=16))
  const scene = new T.Scene()
  ekiMarcheArt(scene)
  scene.traverse(o=>{
    const meta=o.material?.userData?.signMeta
    if(meta) assert.doesNotMatch([meta.name,meta.key,...(meta.texts??[])].join(' '),/エキマルスイーツ|Eki.?Maru.?Sweets/i)
  })

  const guide = await makeGuide(w, read)
  t.after(guide.dispose)

  // Paid-to-Eki-Marche route crosses fare boundary exactly once
  const paidToEki = guide(pin('ekiMaruHiroba'))(pin('southStationStamp'))
  assert.ok(paidToEki.length >= 2, 'missing paid -> Eki Marche route')
  assert.equal(gateCrossings(paidToEki), 1, 'paid -> Eki Marche route must cross fare gate exactly once')

  // Paid-to-paid routing between platforms / Central Paid Hall / Sakurabashi Paid Hall never leaves JR paid zone
  for (const [fromId, toId] of [
    ['track1', 'ekiMaruSweets'],
    ['southStationStamp', 'ekiMaruSweets'],
    ['ekiMaruSweets', 'track7'],
  ]) {
    const path = guide(pin(toId))(pin(fromId))
    assert.ok(path.length >= 2, `missing paid route ${fromId} -> ${toId}`)
    assert.equal(gateCrossings(path), 0, `paid route ${fromId} -> ${toId} must not re-gate`)
    for (const pt of path) assert.equal(w.paid(pt), true, `paid route ${fromId} -> ${toId} left paid zone`)
  }
})

test('Phase 2 4K Survey Spots: all 13 spots exist, are walkable, and pass full shoulder-camera sightline audit', async (t) => {
  assert.equal(PHASE2_SURVEY_SPOTS.length, 13)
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

test('G02 north return meets the first fridge without covering its six rows of drinks', () => {
  installCanvasMock()
  const scene = new T.Scene()
  ekiMarcheArt(scene)({ x: -50.18, y: 0, z: -28.85 })
  scene.updateMatrixWorld(true)
  for (const z of [-29.3545, -29.2515, -28.0155])
    for (let row = 0; row < 6; row++) {
      const origin = new T.Vector3(-50.18, 0.436 + row * 0.311, z)
      const hits = new T.Raycaster(origin, new T.Vector3(1, 0, 0), 0, 1.3).intersectObject(scene)
      assert.ok(hits[0]?.object.material.userData.glazing, 'door ' + [z, row])
      const bottle = hits.find((hit) => !hit.object.material.transparent)
      assert.ok(bottle && bottle.point.x > -49.16 && bottle.point.x < -49.12, 'drink ' + [z, row])
    }
  for (const z of [-29.555, -29.513, -29.508]) {
    const origin = new T.Vector3(-49.66, 1.36, z)
    const first = new T.Raycaster(origin, new T.Vector3(1, 0, 0), 0, 0.52).intersectObject(scene)[0]
    assert.ok(first && first.point.x >= -49.301, 'end trim ' + z)
  }
  for (const x of [-50.05, -49.304, -49.296]) {
    const origin = new T.Vector3(x, 1.25, -28.85)
    const first = new T.Raycaster(origin, new T.Vector3(0, 0, -1), 0, 0.81).intersectObject(scene)[0]
    assert.ok(first && first.point.z <= -29.5, 'corner return ' + x)
  }
})

test('F17 fruit barrels flank the produce steps inside the island, clear of both aisles', () => {
  installCanvasMock()
  const scene = new T.Scene()
  ekiMarcheArt(scene)({ x: -61.69, y: 0, z: 13.1 })
  scene.updateMatrixWorld(true)
  for (const side of [-1, 1])
    for (const z of [14.09, 14.54]) {
      const x = -60.1 + side * 1.53
      assert.equal(w.walkY(x, 0, z, 0.296), 0)
      for (const [y, type] of [[0.42, 'CylinderGeometry'], [0.8, 'SphereGeometry']]) {
        const ray = new T.Raycaster(new T.Vector3(x, y, z), new T.Vector3(-side, 0, 0), 0, 1)
        const first = ray.intersectObject(scene)[0]
        assert.equal(first?.object.geometry.type, type, [side, z, y].join())
        assert.ok(Math.abs(first.point.x + 60.1) <= 0.9, 'produce outside the island')
      }
    }
  for (const side of [-1, 1]) {
    const origin = new T.Vector3(-60.1 + side * 1.53, 0.54, 17.4)
    assert.ok(new T.Raycaster(origin, new T.Vector3(-side, 0, 0), 0, 1).intersectObject(scene).length, 'deli joint')
  }
})
