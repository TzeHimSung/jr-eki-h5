import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { controller } from '../../../src/core/controller.ts'
import { overheard } from '../../../src/core/conversation.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { atDestination, liftMarkers, matchesPlace, routeSummary } from '../../../src/core/map.ts'
import { pedestrians } from '../../../src/core/pedestrians.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { seatAt } from '../../../src/core/seating.ts'
import { along, beltCenter, beltDirections, contains, localPoint, rampPoint } from '../../../src/core/world.ts'
import { keiyoMovingBelts } from '../../../src/stations/tokyo/districts/underground/deepLinesLayout.ts'
import { gates } from '../../../src/stations/tokyo/layout.ts'
import { paidLifts, publicLifts, tokyoLiftPlan, tokyoLifts } from '../../../src/stations/tokyo/lifts/index.ts'
import { TOKYO_FLEET, sampleTokyoTraffic, sotoboriSignal } from '../../../src/stations/tokyo/city/tokyoTrafficModel.ts'
import {
  PLATFORM_KIOSKS,
  STATION_CLOCKS,
  VENDING_MACHINES,
  WAITING_ROOMS,
  WAYFINDING_TOTEMS,
} from '../../../src/stations/tokyo/station/platformAmenitiesLayout.ts'
import { tokyoManifest } from '../../../src/stations/tokyo/manifest.ts'
import {
  undergroundTracks,
  undergroundTrainState,
} from '../../../src/stations/tokyo/rail/undergroundProfiles.ts'
import {
  formatDepClock,
  headlightEnd,
  installTokyoRailHooks,
  nextTokyoDepartures,
  paintTokyoBoard,
  tokyoBoardSize,
  tokyoClockText,
  tokyoTimetable,
  tokyoVariants,
  tracks as tokyoTracks,
  trainAudio,
  trainState,
} from '../../../src/stations/tokyo/rail/rail.ts'
import {
  nearestOnTrack,
  platformAt,
  platforms,
  trackAt,
  trackProfile,
  trackProfiles,
} from '../../../src/stations/tokyo/rail/railProfiles.ts'
import {
  CONCOURSE_ZONES,
  MARUNOUCHI_BUILDING,
  TOKYO_FLOOR_NAMES,
  TOKYO_LEVELS,
  TOKYO_SPAWN,
} from '../../../src/stations/tokyo/station/concourseLayout.ts'
import { surveySpots } from '../../../src/stations/tokyo/surveySpots.ts'
import * as w from '../../../src/stations/tokyo/world.ts'

const readNav = async (file) =>
  gunzipSync(await readFile(new URL('../../../public/stations/tokyo/' + file, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

const makePlayer = async (t, cam = new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350)) => {
  const root = new T.Group()
  const c = await controller({ root, animate() {} }, cam, w.tokyoWorld)
  t.after(() => c.dispose())
  return { c, root, cam }
}

test('Spatial core, Marunouchi 335 m brick bounds, default spawn, and Chuo 1F-to-3F floor labels', () => {
  assert.deepEqual(w.levels, [...TOKYO_LEVELS])
  assert.deepEqual(w.floorNames, [...TOKYO_FLOOR_NAMES])
  assert.deepEqual(w.levels, [-24, -18, -12, -6, 0, 6, 10, 22, 26])
  assert.deepEqual(w.floorNames, ['B5', 'B4', 'B2', 'B1', '1F', '2F', '3F', '6F', '7F'])

  // 335 m Tatsuno red-brick station building envelope & twin octagonal domes
  assert.equal(MARUNOUCHI_BUILDING.x0, -24)
  assert.equal(MARUNOUCHI_BUILDING.x1, 0)
  assert.equal(MARUNOUCHI_BUILDING.z1 - MARUNOUCHI_BUILDING.z0, 335)
  assert.equal(MARUNOUCHI_BUILDING.domeInteriorHeight, 22)
  assert.equal(MARUNOUCHI_BUILDING.domeTopHeight, 35)
  assert.equal(MARUNOUCHI_BUILDING.northDome.z, -108)
  assert.equal(MARUNOUCHI_BUILDING.southDome.z, 108)

  // Default spawn sits in public Marunouchi forecourt facing East toward the brick facade
  assert.deepEqual(w.start, TOKYO_SPAWN)
  assert.equal(w.start.x, -44)
  assert.equal(w.start.y, 0)
  assert.equal(w.start.z, 0)
  assert.equal(w.paid(w.start), false)
  assert.equal(w.walkY(w.start.x, w.start.y, w.start.z, 0.5), 0)
  assert.equal(w.floorLabel(w.start), '1F')
  assert.equal(w.zone(w.start).id, 'marunouchiPlaza')

  // Chuo 1F->3F ramp (y=0 to y=10) skips 2F (y=6) cleanly in floorIndex/floorLabel
  const chuoRamp = w.ramps.find((r) => r.from.y === 0 && r.to.y === 10)
  assert.ok(chuoRamp, 'expected 1F->3F Chuo platform ramp')
  const lowerMid = rampPoint(chuoRamp, chuoRamp.length * 0.45) // y = 4.5 (closer to 6 than 0!)
  const upperMid = rampPoint(chuoRamp, chuoRamp.length * 0.55) // y = 5.5
  assert.equal(w.floorLabel(lowerMid), '1F', 'lower half of 1F->3F flight must not flash 2F')
  assert.equal(w.floorLabel(upperMid), '3F', 'upper half of 1F->3F flight must report 3F, not 2F')

  // Manifest contracts
  assert.equal(tokyoManifest.id, 'tokyo')
  assert.equal(tokyoManifest.assets.navFull, 'stations/tokyo/station.nav')
  assert.equal(tokyoManifest.assets.navPublic, 'stations/tokyo/public.nav')
  assert.equal(tokyoManifest.assets.backdrop, 'stations/tokyo/backdrop.jpg')
  assert.match(tokyoManifest.audio.platformAnnouncement(14, '東海道新幹線'), /14番線/)
})

test('All 184 places have unique trilingual metadata, walkable footing, self-consistent zone(), and valid departures', () => {
  assert.equal(w.places.length, 184)
  const ids = new Set()
  const zhNames = new Set()
  const enNames = new Set()

  for (const p of w.places) {
    assert.ok(!ids.has(p.id), 'duplicate id: ' + p.id)
    ids.add(p.id)
    assert.ok(p.name['zh-CN']?.trim(), 'empty zh name: ' + p.id)
    assert.ok(p.name.en?.trim(), 'empty en name: ' + p.id)
    assert.ok(p.jp?.trim(), 'empty jp name: ' + p.id)
    assert.ok(p.info['zh-CN']?.trim() && p.info.en?.trim(), 'empty info: ' + p.id)
    assert.ok(!zhNames.has(p.name['zh-CN']), 'duplicate zh name: ' + p.name['zh-CN'])
    assert.ok(!enNames.has(p.name.en), 'duplicate en name: ' + p.name.en)
    zhNames.add(p.name['zh-CN'])
    enNames.add(p.name.en)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.3), p.y, 'unwalkable place: ' + p.id)
    assert.equal(w.zone(p).id, p.id, 'zone() mismatch at own pin: ' + p.id)
  }

  for (const id of w.miniLabels) {
    assert.ok(ids.has(id), 'miniLabel missing from places: ' + id)
  }

  // Ticket-zone coherence: public points never leak paid zones, paid points never leak public landmarks
  for (const p of [
    { x: -102, y: 0, z: 0 },
    { x: -50, y: 0, z: -80 },
    { x: 92, y: 0, z: -116 },
    { x: 205, y: 0, z: 60 },
    { x: 196, y: 6, z: 0 },
    { x: -120, y: -6, z: 0 },
    { x: -54, y: -6, z: 0 },
    { x: -24, y: -6, z: -60 },
    { x: -26, y: -6, z: 74 },
    { x: 170, y: -6, z: 0 },
    { x: 178, y: -6, z: -74 },
    { x: 178, y: -6, z: 74 },
    { x: 252, y: -6, z: 0 },
    { x: -104, y: -6, z: 106 },
    { x: -105, y: 0, z: 116 },
    { x: -84, y: 6, z: 116 },
    { x: -84, y: 22, z: 104 },
    { x: 305, y: 0, z: 0 },
    { x: 342, y: 0, z: -52 },
    { x: 342, y: -12, z: -52 },
    { x: 342, y: 6, z: 54 },
    { x: 342, y: -12, z: 54 },
    { x: 221, y: 0, z: -276 },
    { x: -158, y: 0, z: 0 },
    { x: -168, y: -6, z: -62 },
    { x: -148, y: 26, z: -62 },
    { x: -168, y: -6, z: -110 },
    { x: -168, y: 0, z: 48 },
    { x: -148, y: 22, z: 62 },
    { x: -204, y: 0, z: 0 },
    { x: -168, y: 0, z: -156 },
    { x: -187, y: 0, z: 209 },
    { x: -102, y: 0, z: 222 },
    { x: -102, y: -6, z: 222 },
    { x: 243, y: -6, z: -106 },
    { x: 242, y: 0, z: -112 },
    { x: 214, y: 6, z: -122 },
    { x: 255, y: 6, z: -96 },
    { x: -102, y: -6, z: 168 },
    { x: -114, y: -6, z: 154 },
    { x: -112, y: 0, z: 154 },
    { x: 240, y: 0, z: 86 },
    { x: 214, y: 6, z: 122 },
    { x: 258, y: 6, z: 84 },
    { x: -14, y: 0, z: -146 },
    { x: -12, y: 6, z: -136 },
    { x: -14, y: 6, z: -121.2 },
    { x: -14, y: 0, z: 146 },
    { x: -12, y: 6, z: 136 },
    { x: -14, y: 6, z: 121.2 },
    { x: -276, y: 0, z: 0 },
    { x: -339, y: 0, z: -14 },
    { x: -356, y: 0, z: 0 },
    { x: -226, y: 0, z: -74 },
    { x: -224, y: 0, z: 56 },
    { x: -42, y: -12, z: 226 },
    { x: 20, y: -12, z: 249 },
  ]) {
    assert.equal(w.paid(p), false)
    assert.equal(w.paid(w.zone(p)), false, 'public spot leaked paid zone: ' + JSON.stringify(p))
  }
  for (const p of [
    { x: 48, y: 0, z: 0 },
    { x: 98, y: 0, z: -83 },
    { x: 104, y: -6, z: 22 },
    { x: 42, y: -6, z: -20 },
    { x: 46.5, y: -12, z: 165 },
    { x: 20, y: -12, z: 226 },
    { x: -10, y: -18, z: 20 },
    { x: 28, y: -18, z: 213 },
    { x: -23, y: -24, z: 0 },
    { x: 9.5, y: 10, z: 0 },
    { x: 137, y: 6, z: 0 },
  ]) {
    assert.equal(w.paid(p), true)
    assert.equal(w.paid(w.zone(p)), true, 'paid spot leaked public zone: ' + JSON.stringify(p))
  }

  // Departures contract for all 20 tracks and non-track negative cases
  for (const t of trackProfiles) {
    const place = pin('track' + t.number)
    assert.ok(place, 'missing track place ' + t.number)
    for (const locale of ['zh-CN', 'en']) {
      const board = w.departures(place, 0, locale)
      assert.ok(board && board.heading.trim().length > 0, `${place.id} ${locale} heading`)
      assert.ok(board.rows.length >= 1, `${place.id} ${locale} rows`)
      assert.equal(board.rows[0].track, String(t.number))
      assert.match(board.rows[0].color, /^#[0-9a-f]{6}$/i)
      assert.ok(board.rows[0].service.trim() && board.rows[0].destination.trim())
    }
  }
  assert.equal(w.departures(pin('marunouchiPlaza'), 0, 'zh-CN'), undefined)
  assert.equal(w.departures(pin('silverBell'), 0, 'en'), undefined)

  // Map category filtering matches lifts, malls, rail, and views
  const liftPin = pin('chuoLift')
  const mallPin = pin('granstaB1')
  assert.equal(matchesPlace(liftPin, true, 'lift', 'chuo line lift', 'chuo'), true)
  assert.equal(matchesPlace(liftPin, true, 'mall', 'chuo line lift', ''), false)
  assert.equal(matchesPlace(mallPin, false, 'mall', 'gransta tokyo b1f', 'gransta'), true)
  assert.equal(matchesPlace(mallPin, false, 'lift', 'gransta tokyo b1f', ''), false)
})

test('All 12 JR ticket gates have 8 open lanes, 9 blocked housings, accurate paid sides, and zero fare-wall leaks', () => {
  assert.equal(gates.length, 12)
  assert.equal(gates.filter((g) => g.y === 0).length, 6)
  assert.equal(gates.filter((g) => g.y === -6).length, 4)
  assert.equal(gates.filter((g) => g.y === -12).length, 2)

  for (const g of gates) {
    const place = pin(g.id)
    assert.ok(place, 'missing gate place ' + g.id)
    assert.equal(w.paid(place), false, 'gate pin must lie on public side: ' + g.id)

    const at = (u, v) => {
      const [x, z] = localPoint(g.x, g.z, g.yaw, u, v)
      return { x, y: g.y, z }
    }
    for (let i = -4; i <= 4; i++) {
      const body = at(0, i * 1.62)
      assert.equal(w.walkY(body.x, body.y, body.z), undefined, `${g.id} housing ${i} must block`)
      if (i === 4) break
      const lane = at(0, (i + 0.5) * 1.62)
      assert.equal(w.walkY(lane.x, lane.y, lane.z), g.y, `${g.id} lane ${i} must be walkable`)
      assert.equal(w.ambience(lane, 0).gate, true, `${g.id} lane ${i} must trigger gate chime`)
    }
    // Tokyo TicketGate.sign: +1 means paid on +u, -1 means paid on -u
    assert.equal(w.paid(at(g.sign * 2, 0.81)), true, `${g.id} +sign side must be paid`)
    assert.equal(w.paid(at(-g.sign * 2, 0.81)), false, `${g.id} -sign side must be public`)
  }

  // Negative fare-boundary sweep: NO walkable breach anywhere along 1F, B1, or B2 fare lines outside gate lanes
  const leaks = []
  for (const x of [0, 184]) {
    for (let z = -93; z <= 93; z += 0.25) {
      if (w.walkY(x, 0, z, 0.3) === 0 && !w.ambience({ x, y: 0, z }, 0).gate) {
        leaks.push(['1F', x, z])
      }
    }
  }
  for (const [x, z0, z1] of [
    [-8, -90, 90],
    [134, -40, 40],
    [136, -92, -44],
  ]) {
    for (let z = z0; z <= z1; z += 0.25) {
      if (w.walkY(x, -6, z, 0.3) === -6 && !w.ambience({ x, y: -6, z }, 0).gate) {
        leaks.push(['B1', x, z])
      }
    }
  }
  for (const x of [-24, 68]) {
    for (let z = 212; z <= 240; z += 0.25) {
      if (w.walkY(x, -12, z, 0.3) === -12 && !w.ambience({ x, y: -12, z }, 0).gate) {
        leaks.push(['B2', x, z])
      }
    }
  }
  for (let x = -24; x <= 68; x += 0.5) {
    if (w.walkY(x, -12, 241, 0.3) === -12) {
      leaks.push(['B2-south', x, 241])
    }
  }
  assert.deepEqual(leaks, [], 'fare boundary must have zero leaks outside ticket gate lanes')
})

test('All 10 elevated island platforms and 20 tracks obey exact elevations, dead-end buffer directions, and track-bed exclusions', () => {
  assert.equal(platforms.length, 10)
  assert.equal(trackProfiles.length, 20)
  assert.deepEqual(
    trackProfiles.map((t) => t.number),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 21, 22, 23, 14, 15, 16, 17, 18, 19],
  )

  // Verify dead-end south (departing -Z North): Chuo 1-2 (3F y=10) & JR East Shinkansen 20-23 (2F y=6)
  for (const num of [1, 2, 20, 21, 22, 23]) {
    const t = trackProfile(num)
    assert.equal(t.endType, 'dead-end-south', `track ${num} endType`)
    assert.equal(t.direction, -1, `track ${num} must depart -Z North`)
    assert.ok(t.bufferZ !== undefined && t.bufferZ > t.end, `track ${num} south bufferZ > zTo`)
    assert.ok(t.samples[0].z <= -900, `track ${num} north approach extends to -900`)
    assert.ok(t.samples.at(-1).z <= t.end + 8.01, `track ${num} stops behind south buffer`)
    assert.equal(t.y, num <= 2 ? 10 : 6, `track ${num} elevation`)
  }

  // Verify dead-end north (departing +Z South): JR Central Tokaido/Sanyo Shinkansen 14-19 (2F y=6)
  for (const num of [14, 15, 16, 17, 18, 19]) {
    const t = trackProfile(num)
    assert.equal(t.endType, 'dead-end-north', `track ${num} endType`)
    assert.equal(t.direction, 1, `track ${num} must depart +Z South`)
    assert.ok(t.bufferZ !== undefined && t.bufferZ < t.start, `track ${num} north bufferZ < zFrom`)
    assert.ok(t.samples[0].z >= t.start - 8.01, `track ${num} stops behind north buffer`)
    assert.ok(t.samples.at(-1).z >= 900, `track ${num} south approach extends to +900`)
    assert.equal(t.y, 6, `track ${num} elevation`)
    assert.equal(t.shinkansen, true)
    assert.equal(t.carLength, 25)
  }

  // Verify through conventional lines 3-10 (2F y=6)
  const expectedThroughDir = { 3: -1, 4: -1, 5: 1, 6: 1, 7: -1, 8: -1, 9: 1, 10: 1 }
  for (const num of [3, 4, 5, 6, 7, 8, 9, 10]) {
    const t = trackProfile(num)
    assert.equal(t.endType, 'through', `track ${num} endType`)
    assert.equal(t.direction, expectedThroughDir[num], `track ${num} direction`)
    assert.equal(t.bufferZ, undefined, `track ${num} must not have bufferZ`)
    assert.ok(t.samples[0].z <= -900 && t.samples.at(-1).z >= 900, `track ${num} through approaches`)
    assert.equal(t.y, 6)
    assert.equal(t.carLength, 20)
  }

  // Track-to-track horizontal clearance on same level >= 4.0 m (exceeds 3.38 m Shinkansen body width)
  const sorted2F = trackProfiles.filter((t) => t.y === 6).sort((a, b) => a.x - b.x)
  for (let i = 1; i < sorted2F.length; i++) {
    assert.ok(
      sorted2F[i].x - sorted2F[i - 1].x >= 4.0,
      `tracks ${sorted2F[i - 1].number} and ${sorted2F[i].number} too close`,
    )
  }

  // Every platform has >= 4 ramps, track beds are non-walkable, boarding edges resolve to own track
  for (const p of platforms) {
    const banks = w.ramps.filter((r) => r.platform === p.number)
    assert.ok(banks.length >= 4, `platform ${p.number} ramp banks`)
    assert.ok(w.paid(platformAt(p, 0)), `platform ${p.number} must be paid`)
  }
  for (const t of trackProfiles) {
    for (const z of [t.start + 15, 0, t.end - 15]) {
      const rail = trackAt(t, z, 0)
      assert.equal(w.walkY(rail.x, t.y, rail.z), undefined, `track ${t.number} bed must not be walkable`)

      const wait = trackAt(t, z, t.side * 3.1)
      assert.equal(w.walkY(wait.x, t.y, wait.z, 0.35), t.y, `track ${t.number} boarding at z=${z}`)
      assert.equal(w.paid(wait), true, `track ${t.number} boarding must be paid`)
      assert.equal(w.zone(wait).id, 'track' + t.number, `track ${t.number} zone at z=${z}`)
      const amb = w.ambience(wait, 0)
      assert.equal(amb.platform, t.number, `track ${t.number} ambience`)
      assert.equal(amb.floor, 'platform')
      const proj = nearestOnTrack(t, wait.x, wait.z)
      assert.ok(proj.cross * t.side > 0, `track ${t.number} nearestOnTrack platform side sign`)
    }
  }
})

test('All 24 barrier-free lifts enforce single-fare-zone isolation, opening sides, and reject non-opening calls', () => {
  assert.equal(tokyoLifts.length, 24)
  assert.equal(publicLifts.length, 12)
  assert.equal(paidLifts.length, 12)
  assert.deepEqual(
    publicLifts.map((l) => l.id),
    [
      'marunouchiNorthLift',
      'marunouchiSouthLift',
      'yaesuCentralLift',
      'grandRoofNorthLift',
      'marunouchiMetroLift',
      'keiyoPublicLift',
      'kitteLift',
      'tofromLift',
      'midtownYaesuLift',
      'shinMaruLift',
      'maruBldgLift',
      'daimaruLift',
    ],
  )
  assert.deepEqual(
    paidLifts.map((l) => l.id),
    [
      'chuoLift',
      'platform34Lift',
      'platform56Lift',
      'platform78Lift',
      'platform910Lift',
      'tohokuShinkansenLift',
      'tokaidoShinkansenLift',
      'sobuLift',
      'sobuPlat12Lift',
      'keiyoTransferLift',
      'keiyoPlat12Lift',
      'keiyoPlat34Lift',
    ],
  )

  let expectedLandings = 0
  for (const lift of tokyoLifts) {
    assert.equal(lift.levels.length, lift.numbers.length, lift.id)
    assert.equal(lift.levels.length, lift.stops.length, lift.id)
    assert.equal(lift.levels.length, lift.shaft.sides.length, lift.id)
    expectedLandings += lift.levels.length

    for (const [i, y] of lift.levels.entries()) {
      const openPos = landing(lift, y)
      const side = lift.shaft.sides[i]
      // Single fare-zone isolation at EVERY served floor
      assert.equal(w.paid(openPos), lift.paid, `${lift.id} y=${y} crossed fare boundary`)
      // Walkable landing with safe apron and valid liftAt detection
      assert.equal(w.walkY(openPos.x, y, openPos.z, 0.5), y, `${lift.id} y=${y} landing unobstructed`)
      assert.equal(liftAt(w.tokyoWorld, openPos), lift, `${lift.id} y=${y} liftAt opening side`)
      // Closed shaft interior blocks walking
      assert.equal(w.walkY(lift.x, y, lift.z), undefined, `${lift.id} y=${y} shaft must block`)

      // Negative: non-opening side MUST NOT allow calling the lift
      const [ox, oz] = localPoint(
        lift.x,
        lift.z,
        lift.shaft.yaw,
        0,
        -side * (lift.shaft.depth / 2 + lift.shaft.approach),
      )
      assert.equal(liftAt(w.tokyoWorld, { x: ox, y, z: oz }), undefined, `${lift.id} y=${y} non-opening side`)

      // Negative: lateral off-shaft and far outside approach reach must NOT trigger liftAt
      const [lx, lz] = localPoint(
        lift.x,
        lift.z,
        lift.shaft.yaw,
        lift.shaft.width / 2 + 0.5,
        side * (lift.shaft.depth / 2 + lift.shaft.approach),
      )
      assert.equal(liftAt(w.tokyoWorld, { x: lx, y, z: lz }), undefined, `${lift.id} y=${y} lateral off-axis`)
      const [fx, fz] = localPoint(
        lift.x,
        lift.z,
        lift.shaft.yaw,
        0,
        side * (lift.shaft.depth / 2 + lift.shaft.approach + 1.6),
      )
      assert.equal(liftAt(w.tokyoWorld, { x: fx, y, z: fz }), undefined, `${lift.id} y=${y} beyond approach`)
    }

    // Negative: unserved floor levels must NOT match liftAt
    for (const unserved of w.levels.filter((y) => !lift.levels.includes(y))) {
      const ref = landing(lift, lift.levels[0])
      assert.equal(liftAt(w.tokyoWorld, { x: ref.x, y: unserved, z: ref.z }), undefined)
    }

    // Map pin arrival check: only true on the pin's served floor at its opening face
    const p = pin(lift.id)
    assert.ok(p && tokyoLiftPlan.pins.includes(p), 'missing lift pin ' + lift.id)
    assert.equal(w.paid(p), lift.paid, 'lift pin paid flag ' + lift.id)
    assert.equal(atDestination(w.tokyoWorld, p, p), true, 'atDestination at lift pin ' + lift.id)
    for (const otherY of lift.levels.filter((y) => y !== p.y)) {
      assert.equal(
        atDestination(w.tokyoWorld, landing(lift, otherY), p),
        false,
        `${lift.id} must not satisfy arrival on another floor y=${otherY}`,
      )
    }
    const pinIdx = lift.levels.indexOf(p.y)
    const [bx, bz] = localPoint(
      lift.x,
      lift.z,
      lift.shaft.yaw,
      0,
      -lift.shaft.sides[pinIdx] * (lift.shaft.depth / 2 + lift.shaft.approach),
    )
    assert.equal(
      atDestination(w.tokyoWorld, { x: bx, y: p.y, z: bz }, p),
      false,
      `${lift.id} must not satisfy arrival from non-opening side`,
    )
  }

  // 2D map liftMarkers exposes all 67 landings across the 9 levels with accurate paid flags
  const markers = w.levels.flatMap((y) => liftMarkers(w.tokyoWorld, y))
  assert.equal(markers.length, expectedLandings)
  assert.equal(markers.length, 67)
  assert.equal(markers.filter((m) => !m.paid).length, 35)
  assert.equal(markers.filter((m) => m.paid).length, 32)
})

test('Controller executes all 132 directed lift trips (through & reverse exit) and rejects invalid/non-opening calls', async (t) => {
  const { c, root, cam } = await makePlayer(t)
  c.toggleRun()

  let totalTrips = 0
  let throughTrips = 0
  let reverseTrips = 0

  for (const lift of tokyoLifts) {
    for (const [k, from] of lift.levels.entries()) {
      const fromSide = lift.shaft.sides[k]
      // Negative: standing on the non-opening side rejects takeLift for every destination
      const [ox, oz] = localPoint(
        lift.x,
        lift.z,
        lift.shaft.yaw,
        0,
        -fromSide * (lift.shaft.depth / 2 + lift.shaft.approach),
      )
      c.warp(ox, from, oz)
      for (const to of lift.levels) {
        if (to !== from) {
          assert.equal(c.takeLift(to), false, `${lift.id} non-opening side allowed call ${from}->${to}`)
        }
      }

      for (const [j, to] of lift.levels.entries()) {
        if (from === to) continue
        totalTrips++
        if (lift.shaft.sides[j] === fromSide) reverseTrips++
        else throughTrips++

        const a = landing(lift, from)
        const end = landing(lift, to)
        c.warp(a.x, a.y, a.z, 0.7)
        assert.equal(c.takeLift(from), false, `${lift.id} same-floor call must fail`)
        assert.equal(c.takeLift(99), false, `${lift.id} unserved-floor call must fail`)
        assert.equal(c.takeLift(to), true, `${lift.id} valid call ${from}->${to}`)

        const step = liftStep(w.tokyoWorld, a, end)
        assert.ok(step && step.lift === lift && step.from === from && step.to === to)

        let movingTicks = 0
        for (let tick = 0; tick < 600 && c.ride; tick++) {
          c.frame(1 / 30, tick / 30)
          const r = c.ride
          if (r?.moving) {
            movingTicks++
            assert.equal(r.open, 0, `${lift.id} doors must stay closed while moving`)
            assert.equal(cam.layers.mask, 2, `${lift.id} cabinLayer isolation while moving`)
            assert.equal(root.visible, false)
            assert.ok(Math.hypot(c.p.x - lift.x, c.p.z - lift.z) < 0.002)
          }
        }
        assert.ok(!c.ride && movingTicks > 20, `${lift.id} ${from}->${to} did not finish`)
        assert.ok(dist(c.p, end) < 0.01, `${lift.id} ${from}->${to} landed at ${c.p.toArray()}`)

        // Exit yaw must point outward from the destination opening side
        const outSide = lift.shaft.sides[j]
        const inNormal = (outSide === 1 ? 0 : Math.PI) - lift.shaft.yaw
        assert.ok(
          Math.cos(c.yaw - inNormal) < -0.99,
          `${lift.id} ${from}->${to} exit yaw not facing outward`,
        )

        c.frame(1 / 60, 20)
        assert.equal(cam.layers.mask, 1)
        assert.equal(root.visible, true)
        assert.equal(c.running, true, 'lift ride must preserve run mode')
        assert.equal(liftAt(w.tokyoWorld, c.p), lift)
      }
    }
  }

  assert.equal(totalTrips, 132)
  assert.equal(throughTrips, 58)
  assert.equal(reverseTrips, 74)

  // Mid-ride warp cancels cabin isolation cleanly without altering running mode
  const chuo = paidLifts[0]
  const startLanding = landing(chuo, -6)
  c.toggleRun() // back to walking
  assert.equal(c.running, false)
  c.warp(startLanding.x, startLanding.y, startLanding.z)
  assert.equal(c.takeLift(10), true)
  for (let i = 0; i < 150; i++) c.frame(1 / 30, i / 30)
  assert.equal(c.ride?.moving, true)
  assert.equal(cam.layers.mask, 2)
  c.warp(w.start.x, w.start.y, w.start.z)
  assert.equal(c.ride, undefined)
  assert.equal(cam.layers.mask, 1)
  assert.equal(root.visible, true)
  assert.equal(c.running, false)
})

test('Dual NavMesh routes enforce 0 gate crossings for same-zone pairs, 1 for cross-zone pairs, and strict public.nav isolation', async (t) => {
  const guide = await makeGuide(w.tokyoWorld, readNav)
  const publicGuide = await makeGuide({ ...w.tokyoWorld, paid: () => false }, readNav)
  t.after(() => {
    guide.dispose()
    publicGuide.dispose()
  })

  // 1. Key public-to-public journeys (including 2F GrandRoof Deck, First Ave/Yaechika, Metro M17, Gyoko, KITTE & Keiyo B2 public!)
  const publicLandmarks = [
    'marunouchiPlaza',
    'marunouchiCentralSquare',
    'marunouchiNorthDome',
    'marunouchiSouthDome',
    'northFreePassage',
    'grandRoof',
    'grandRoofDeck',
    'grandRoofGardenNorth',
    'daimaruTokyo2f',
    'yaesuCentralGate',
    'wheelPlaza',
    'marunouchiUgPassage',
    'metroMarunouchiM17',
    'gyokoUgGallery',
    'kitteMarunouchiB1',
    'kitteGrancheB1',
    'kitteAtrium1f',
    'kitteGallery2f',
    'kitteGarden6f',
    'yaesuUgCentralGate',
    'tokyoCharacterStreet',
    'tokyoRamenStreet',
    'yaechikaMainAve',
    'sotoboriPromenade',
    'tofromYaesu1f',
    'tofromYaesu2f',
    'busTerminalAreaAB1',
    'busTerminalAreaAB2',
    'midtownYaesu1f',
    'yaesuPublic2f',
    'busTerminalAreaBB1',
    'busTerminalAreaBB2',
    'yaesuCoreSite',
    'tekkoBuilding',
    'nihombashiExitSapia',
    'tokyoTorchPark',
    'torchTower2026Site',
    'keiyoMarunouchiGate',
    'keiyoYaesuGate',
    'marunouchiNorthLift',
    'yaesuCentralLift',
    'grandRoofNorthLift',
    'marunouchiMetroLift',
    'keiyoPublicLift',
    'kitteLift',
    'tofromLift',
    'midtownYaesuLift',
    'gyokoDoriWest',
    'shinMaruB1',
    'shinMaruAtrium1f',
    'shinMaruTerrace7f',
    'otemachiMetroHubB1',
    'maruBldgB1',
    'maruCube1f',
    'maruBldgTerrace5f',
    'marunouchiNakadori',
    'marunouchiOazo1f',
    'marunouchiOazoB1',
    'brickSquareIchigokan',
    'tokyoIntlForum1f',
    'tokyoIntlForumB1',
    'shinMaruLift',
    'maruBldgLift',
    'daimaruHoppeHall',
    'daimaruSweetsGallery1f',
    'daimaruSkybridge2f',
    'daimaruLuxury2f',
    'daimaruLift',
    'tokiaSunkenPlazaB1',
    'tokiaB1Dining',
    'tokiaGalleria1f',
    'granTokyoSouth1f',
    'granTokyoSkybridge2f',
    'granTokyoOverlook2f',
    'tokyoStationGallery1f',
    'tokyoStationGallery2f',
    'northDomeBalcony2f',
    'tokyoStationHotel1f',
    'tokyoStationHotel2f',
    'southDomeBalcony2f',
    'gyokoDoriImperialAxis',
    'wadakuraFountainPark',
    'wadakuraMoatOverlook',
    'marunouchiTerrace1f',
    'nijubashiSquare1f',
  ]
  for (const fromId of publicLandmarks) {
    for (const toId of publicLandmarks) {
      if (fromId === toId) continue
      const a = pin(fromId)
      const b = pin(toId)
      const path = guide(b)(a)
      assert.ok(path.length > 0, `public route failed: ${fromId} -> ${toId}`)
      assert.equal(routeSummary(w.tokyoWorld, path).gateCrossings, 0, `public route crossed gate: ${fromId} -> ${toId}`)
      assert.ok(path.every((p) => !w.paid(p)), `public route entered paid zone: ${fromId} -> ${toId}`)
    }
  }

  // 2. Key paid-to-paid journeys (Chuo 3F <-> Shinkansen 2F <-> B1 Silver Bell <-> Sobu B5F <-> Keiyo B4F)
  const paidLandmarks = [
    'centralPassage',
    'gransta1f',
    'shinkansenCentralTransfer',
    'granstaB1',
    'squareZero',
    'silverBell',
    'sobuGateLobby',
    'sobuB2Hall',
    'sobuB4Concourse',
    'sobuTrack1',
    'sobuTrack4',
    'keiyoMovingWalkway',
    'keiyoB2Concourse',
    'keiyoTrack1',
    'keiyoTrack4',
    'track1',
    'track14',
    'track20',
    'chuoLift',
    'sobuLift',
    'keiyoTransferLift',
  ]
  for (const fromId of paidLandmarks) {
    for (const toId of paidLandmarks) {
      if (fromId === toId) continue
      const a = pin(fromId)
      const b = pin(toId)
      const path = guide(b)(a)
      assert.ok(path.length > 0, `paid route failed: ${fromId} -> ${toId}`)
      assert.equal(routeSummary(w.tokyoWorld, path).gateCrossings, 0, `paid route crossed gate: ${fromId} -> ${toId}`)
      assert.ok(path.every((p) => w.paid(p)), `paid route exited paid zone: ${fromId} -> ${toId}`)
    }
  }

  // 3. Full all-pairs check across all 185 anchors (start + 184 places = 34,040 directed legs)
  const anchors = [{ id: 'start', ...w.start }, ...w.places]
  let legs = 0
  for (const a of anchors) {
    for (const b of anchors) {
      if (a.id === b.id) continue
      legs++
      const path = guide(b)(a)
      assert.ok(path.length > 0, `unreachable pair: ${a.id} -> ${b.id}`)
      const expected = Number(w.paid(a) !== w.paid(b))
      const crossings = routeSummary(w.tokyoWorld, path).gateCrossings
      assert.equal(crossings, expected, `gate crossings mismatch ${a.id} -> ${b.id}: got ${crossings}, want ${expected}`)
    }
  }
  assert.equal(legs, 34040)

  // 4. Every lift (11 public + 12 paid) has bidirectional off-mesh navigation links
  for (const lift of tokyoLifts) {
    for (const from of lift.levels) {
      for (const to of lift.levels) {
        if (from === to) continue
        const a = landing(lift, from)
        const b = landing(lift, to)
        const path = guide(b)(a)
        assert.ok(path.length > 0, `lift route failed: ${lift.id} ${from}->${to}`)
        assert.ok(
          path.every((p) => w.paid(p) === lift.paid),
          `lift route violated fare zone: ${lift.id} ${from}->${to}`,
        )
        const usedLift = path.slice(1).some((p, i) => liftStep(w.tokyoWorld, path[i], p)?.lift === lift)
        assert.ok(usedLift, `lift off-mesh link not used: ${lift.id} ${from}->${to}`)
      }
    }
  }

  // 5. Negative public.nav isolation: paid lifts & paid destinations must be unreachable on public.nav
  for (const lift of paidLifts) {
    const a = landing(lift, lift.levels[0])
    const b = landing(lift, lift.levels.at(-1))
    assert.equal(publicGuide(b)(a).length, 0, `paid lift leaked into public.nav: ${lift.id}`)
  }
  for (const id of ['centralPassage', 'silverBell', 'track1', 'track14', 'track20', 'sobuTrack1', 'keiyoTrack1']) {
    assert.equal(
      publicGuide(pin(id))(w.start).length,
      0,
      `paid destination ${id} must not be reachable on public.nav`,
    )
  }
})

test('All 64 surveySpots stand on valid walkable surfaces clear of obstacles with unobstructed camera booms and dome sightlines', async (t) => {
  assert.equal(surveySpots.length, 64)
  const names = new Set()
  const { c, root, cam } = await makePlayer(t)

  let prevDist = 4.85
  for (const [name, x, y, z, tx, tz, pitch = 0.02, d = 4.85] of surveySpots) {
    assert.ok(!names.has(name), 'duplicate surveySpot: ' + name)
    names.add(name)

    // Walkable at both default (0.3 m) and safe (0.5 m) clearances
    assert.equal(w.walkY(x, y, z, 0.3), y, `surveySpot ${name} unwalkable at 0.3m`)
    assert.equal(w.walkY(x, y, z, 0.5), y, `surveySpot ${name} too close to obstacle at 0.5m`)

    // Strictly outside all obstacles and fixtures on that floor
    for (const box of [...w.obstacles, ...w.fixtures]) {
      if (box.y !== y) continue
      assert.equal(contains(box, x, z, 0.3), false, `surveySpot ${name} intersects obstacle/fixture`)
    }

    // Camera boom settles cleanly at requested distance without collapsing into walls/ceilings
    const yaw = Math.atan2(tx - x, z - tz)
    c.warp(x, y, z, yaw)
    c.turn(0, (pitch - c.pitch) / 0.0025)
    c.zoom((d - prevDist) / 0.005)
    prevDist = d
    for (let i = 0; i < 60; i++) c.frame(1 / 60, i / 60)

    const aim = new T.Vector3(x, y + 1.38, z)
    const camDist = cam.position.distanceTo(aim)
    assert.ok(Math.abs(camDist - d) < 0.05, `surveySpot ${name} camera boom collapsed: ${camDist} vs ${d}`)
    assert.ok(cam.position.y > y + 0.5, `surveySpot ${name} camera dropped near floor`)
    assert.equal(root.visible, true, `surveySpot ${name} hid player`)
  }

  // Looking straight up inside the 22 m Marunouchi North/South Domes, open plazas, GrandRoof 2F Deck, KITTE 6F Garden, Shin-Maru 7F, Marubiru 5F, Nakadori, Intl Forum & platforms stays clear
  for (const id of [
    'marunouchiPlaza',
    'marunouchiCentralSquare',
    'marunouchiNorthDome',
    'marunouchiSouthDome',
    'grandRoofDeck',
    'kitteGarden6f',
    'shinMaruTerrace7f',
    'maruBldgTerrace5f',
    'marunouchiNakadori',
    'wadakuraFountainPark',
    'wadakuraMoatOverlook',
    'brickSquareIchigokan',
    'tokiaSunkenPlazaB1',
    'tokyoIntlForum1f',
    'otemachiForest1f',
    'tokyoTorchPark',
    'tokyoTorchTerrace2f',
    'track1',
  ]) {
    const p = pin(id)
    c.warp(p.x, p.y, p.z, Math.PI / 2)
    c.turn(0, -700)
    for (let i = 0; i < 60; i++) c.frame(1 / 60, i / 60)
    assert.ok(cam.position.y > p.y + 1, `${id} upward look must not drop camera to floor`)
    assert.ok(cam.getWorldDirection(new T.Vector3()).y > 0.95, `${id} must look freely up at dome/sky`)
  }
})

test('All 93 ramps & escalators stay single-zone, under 38 deg slope, traverse smoothly via Rapier, and crowd spawns stay walkable', async (t) => {
  assert.equal(w.ramps.length, 93)

  for (const [i, r] of w.ramps.entries()) {
    assert.equal(w.paid(r.from), w.paid(r.to), `ramp ${i} must not cross fare boundary`)
    const slopeDeg = (Math.atan2(r.to.y - r.from.y, r.length) * 180) / Math.PI
    assert.ok(slopeDeg > 0 && slopeDeg < 38, `ramp ${i} slope ${slopeDeg.toFixed(1)} deg exceeds 38 deg`)
  }

  const { c } = await makePlayer(t)
  // Persistent walking/running toggle contract
  assert.equal(c.running, false)
  c.toggleRun()
  c.reset()
  assert.equal(c.running, true)
  c.toggleRun()
  assert.equal(c.running, false)

  // Rapier walks & runs every ramp in all supported directions
  for (const fast of [false, true]) {
    if (fast !== c.running) c.toggleRun()
    for (const [i, r] of w.ramps.entries()) {
      for (const dir of r.direction ? [r.direction] : [1, -1]) {
        const side = r.paired ? (dir * r.w) / 2 : 0
        const a = rampPoint(r, dir > 0 ? 0 : r.length, side)
        const b = rampPoint(r, dir > 0 ? r.length : 0, side)
        c.warp(a.x, a.y, a.z, Math.atan2(b.x - a.x, a.z - b.z))
        c.keys.add('KeyW')
        const speed = (fast ? 5.8 : 2.5) + (r.paired || r.direction ? 1.03 : 0)
        for (let step = 0; step < Math.ceil(((r.length + 1) * 60) / speed); step++) {
          c.frame(1 / 60, step / 60)
        }
        assert.ok(
          Math.abs(c.p.y - b.y) < 0.05 &&
            c.p.distanceTo(b) < 1.5 &&
            (c.p.x - b.x) * r.dx * dir + (c.p.z - b.z) * r.dz * dir > 0.15,
          `ramp ${i} dir=${dir} fast=${fast} stalled at ${c.p.toArray()}`,
        )
      }
    }
  }

  // Every moving escalator belt boards & exits cleanly past its newels
  if (c.running) c.toggleRun()
  for (const [i, r] of w.ramps.entries()) {
    if (!r.moving) continue
    for (const direction of beltDirections(r)) {
      const side = beltCenter(r, direction)
      const from = rampPoint(r, direction > 0 ? -0.92 : r.length + 0.92, side)
      const startPt = direction > 0 ? r.from : r.to
      const endPt = direction > 0 ? r.to : r.from
      c.warp(from.x, startPt.y, from.z, Math.atan2(direction * r.dx, -direction * r.dz))
      c.keys.add('KeyW')
      for (let step = 0; step < Math.ceil(((r.length + 2.95) * 60) / 3.53); step++) {
        c.frame(1 / 60, step / 60)
      }
      const exit = along(r, c.p.x, c.p.z) - (direction > 0 ? r.length : 0)
      assert.ok(
        Math.abs(c.p.y - endPt.y) <= 0.05 && direction * exit >= 0.34,
        `escalator ${i} belt dir=${direction} wedged at exit=${exit}`,
      )
    }
  }

  // Pedestrians, queues, meetingPoints, and staff stand on valid walkable surfaces
  const { agents } = pedestrians(w.tokyoWorld)
  assert.ok(agents.length >= 500, 'expected busy Tokyo crowd: ' + agents.length)
  for (const a of agents) {
    if (a.role) continue
    const wy = w.walkY(a.x, a.y, a.z, 0.25)
    if (a.ramp) assert.notEqual(wy, undefined, 'escalator rider off ramp')
    else assert.equal(wy, a.y, `pedestrian obstructed at ${[a.x, a.y, a.z]}`)
  }
  assert.ok(w.queues.length >= trackProfiles.length * 4)
  for (const q of w.queues) {
    assert.equal(w.paid(q), true)
    assert.equal(w.walkY(q.x, q.y, q.z, 0.4), q.y)
  }
  assert.ok(w.meetingPoints.length >= 40)
  assert.ok(w.staff.length >= 6)
  assert.ok(CONCOURSE_ZONES.northFreePassage.z1 < CONCOURSE_ZONES.paid1f.z0)
})

test('All 20 tracks have 18:18 rush timetables and trainState() kinematics with zero dead-end buffer breaches', () => {
  assert.equal(tokyoTracks.length, 20)
  assert.equal(tokyoTimetable.size, 20)
  assert.equal(tokyoClockText(0), '18:18')
  assert.equal(tokyoClockText(600), '18:28')
  assert.equal(formatDepClock(18 * 3600 + 18 * 60 + 24), '18:18')

  let dwellingAtStart = 0
  for (const t of tokyoTracks) {
    const entries = tokyoTimetable.get(t.number)
    assert.ok(entries && entries.length >= 40, `track ${t.number} timetable entries`)
    for (let i = 1; i < entries.length; i++) {
      assert.ok(entries[i].depSec > entries[i - 1].depSec, `track ${t.number} depSec strictly increasing`)
    }
    const variants = tokyoVariants.get(t.number)
    assert.ok(variants && variants.length >= 1, `track ${t.number} variants`)
    const next4 = nextTokyoDepartures(t.number, 0, 4)
    assert.equal(next4.length, 4, `track ${t.number} next4`)
    for (let i = 1; i < next4.length; i++) {
      assert.ok(next4[i].departure >= next4[i - 1].departure, `track ${t.number} next4 sorted`)
    }

    if (trainState(t, 0).phase === 'stopped') dwellingAtStart++

    let sawStopped = false
    let sawDoorsOpen = false
    let sawApproach = false
    let sawDepart = false
    let sawApproachHeadlight = false
    let sawDepartHeadlight = false

    for (let time = 0; time <= 1800; time += 2) {
      const s = trainState(t, time)
      assert.ok(Number.isFinite(s.offset) && Number.isFinite(s.speed), `track ${t.number} finite state`)
      assert.ok(s.speed >= 0 && s.doors >= 0 && s.doors <= 1, `track ${t.number} valid bounds`)
      const halfConsist = (s.activeTrip.visualCars * t.carLength) / 2

      if (s.phase === 'stopped') {
        sawStopped = true
        assert.equal(s.offset, 0)
        assert.equal(s.speed, 0)
        if (s.doors > 0.9) sawDoorsOpen = true
      } else if (s.phase === 'approach') {
        sawApproach = true
        assert.equal(s.doors, 0)
        assert.ok(s.speed > 0)
        const hl = headlightEnd(t, time)
        if (t.endType === 'through') {
          assert.ok(s.offset * t.direction <= 0, `through track ${t.number} approaches from behind`)
          assert.equal(hl, t.direction)
        } else {
          assert.ok(s.offset * t.direction >= 0, `dead-end track ${t.number} approaches from open throat`)
          assert.equal(hl, -t.direction, `dead-end track ${t.number} headlight leads into buffer on approach`)
          sawApproachHeadlight = true
        }
      } else if (s.phase === 'depart') {
        sawDepart = true
        assert.equal(s.doors, 0)
        assert.ok(s.offset * t.direction >= 0, `track ${t.number} departs along direction`)
        assert.equal(headlightEnd(t, time), t.direction)
        sawDepartHeadlight = true
      }

      // Hard safety invariant: dead-end trains NEVER cross bufferZ in any phase
      if (t.endType === 'dead-end-south') {
        assert.ok(s.offset <= 0, `south dead-end track ${t.number} offset must be <= 0 (got ${s.offset})`)
        assert.ok(
          s.offset + halfConsist < t.bufferZ,
          `south dead-end track ${t.number} breached bufferZ=${t.bufferZ} at t=${time}`,
        )
      } else if (t.endType === 'dead-end-north') {
        assert.ok(s.offset >= 0, `north dead-end track ${t.number} offset must be >= 0 (got ${s.offset})`)
        assert.ok(
          s.offset - halfConsist > t.bufferZ,
          `north dead-end track ${t.number} breached bufferZ=${t.bufferZ} at t=${time}`,
        )
      }
    }

    assert.ok(sawStopped && sawDoorsOpen, `track ${t.number} must stop and open doors within 30 min`)
    assert.ok(sawApproach && sawDepart, `track ${t.number} must approach and depart within 30 min`)
    if (t.endType !== 'through') {
      assert.ok(sawApproachHeadlight && sawDepartHeadlight, `dead-end track ${t.number} flips headlights`)
    }
  }

  assert.ok(dwellingAtStart >= 10, `expected >= 10 live dwelling trains at 18:18, got ${dwellingAtStart}`)

  // trainAudio returns valid samples by track number and by platform position, and zero away from platforms
  const sampleNum = trainAudio(14, 0)
  assert.ok(Number.isFinite(sampleNum.speed) && sampleNum.doors >= 0 && sampleNum.doors <= 1)
  const plat14Pos = trackAt(trackProfile(14), 0, trackProfile(14).side * 3.1)
  const samplePos = trainAudio(plat14Pos, 0)
  assert.equal(samplePos.track, 14)
  const offPlatform = trainAudio(w.start, 0)
  assert.equal(offPlatform.speed, 0)
  assert.equal(offPlatform.doors, 0)
})

test('installTokyoRailHooks() wires live bilingual departures and platform train audio into tokyoWorld', () => {
  installTokyoRailHooks()
  installTokyoRailHooks() // idempotent

  // All 20 track places return 4 upcoming timed departures in both zh-CN and en
  for (const t of tokyoTracks) {
    const place = pin('track' + t.number)
    for (const locale of ['zh-CN', 'en']) {
      const board = w.departures(place, 0, locale)
      assert.ok(board && board.heading.trim().length > 0, `${place.id} ${locale} heading`)
      assert.equal(board.rows.length, 4, `${place.id} ${locale} should list 4 departures`)
      for (const row of board.rows) {
        assert.equal(row.track, String(t.number))
        assert.match(row.time, /^\d{2}:\d{2}$/, `${place.id} ${locale} time format: ${row.time}`)
        assert.match(row.color, /^#[0-9a-f]{6}$/i)
        assert.ok(row.service.trim().length > 0 && row.destination.trim().length > 0)
        assert.ok(row.cars >= 9 && row.cars <= 16)
        assert.ok(!/undefined|NaN/.test(row.service + row.destination))
      }
    }
  }

  // Concourse & Shinkansen transfer hubs return 6-row multi-track departure boards
  for (const hubId of [
    'centralPassage',
    'northPassage',
    'southPassage',
    'shinkansenNorthTransfer',
    'shinkansenCentralTransfer',
    'shinkansenSouthTransfer',
  ]) {
    const hub = pin(hubId)
    for (const locale of ['zh-CN', 'en']) {
      const board = w.departures(hub, 0, locale)
      assert.ok(board && board.heading.trim().length > 0, `${hubId} ${locale}`)
      assert.equal(board.rows.length, 6, `${hubId} ${locale} rows`)
      for (const row of board.rows) {
        assert.match(row.time, /^\d{2}:\d{2}$/)
        const trackNum = Number(row.track)
        if (hubId.startsWith('shinkansen')) assert.ok(trackNum >= 14 && trackNum <= 23)
        else assert.ok(trackNum >= 1 && trackNum <= 10)
      }
    }
  }

  // Non-rail landmarks remain undefined
  for (const id of ['marunouchiPlaza', 'silverBell', 'wheelPlaza', 'grandRoofDeck', 'tokyoCharacterStreet', 'yaechikaMainAve']) {
    assert.equal(w.departures(pin(id), 0, 'zh-CN'), undefined)
    assert.equal(w.departures(pin(id), 0, 'en'), undefined)
  }

  // Live trainAudio hook drives ambience() doors & speed on platform
  const track1 = tokyoTracks.find((t) => t.number === 1)
  const waitPos = trackAt(track1, 0, track1.side * 3.1)
  let sawLiveDoors = false
  let sawLiveSpeed = false
  for (let sec = 0; sec <= 420; sec += 4) {
    const amb = w.ambience(waitPos, sec)
    assert.equal(amb.platform, 1)
    if (amb.doors > 0.5) sawLiveDoors = true
    if (amb.speed > 1) sawLiveSpeed = true
  }
  assert.ok(sawLiveDoors && sawLiveSpeed, 'world.ambience must receive live doors & speed via rail hooks')
})

test('paintTokyoBoard and tokyoBoardSize render clean JP/EN output across all 5 departure board kinds', () => {
  const cases = [
    { kind: 'jreast-island', tracks: [1, 2], w: 1152, h: 480 },
    { kind: 'shinkansen-east', tracks: [20, 21], w: 1280, h: 512 },
    { kind: 'shinkansen-central', tracks: [14, 15], w: 1280, h: 512 },
    { kind: 'concourse-conv', tracks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], w: 1280, h: 640 },
    { kind: 'concourse-shk', tracks: [14, 15, 16, 17, 18, 19, 20, 21, 22, 23], w: 1280, h: 640 },
  ]

  function mockCanvas2D() {
    const texts = []
    const gradient = { addColorStop() {} }
    const ctx = new Proxy(
      {
        fillText(text) {
          texts.push(String(text))
        },
        measureText: (text) => ({ width: String(text).length * 14 }),
        createLinearGradient: () => gradient,
        createRadialGradient: () => gradient,
      },
      { get: (obj, key) => obj[key] ?? (() => ctx) },
    )
    return { ctx, texts }
  }

  for (const spec of cases) {
    assert.deepEqual(tokyoBoardSize(spec.kind), { w: spec.w, h: spec.h }, spec.kind + ' dimensions')
    const outputs = new Map()
    for (const face of [1, -1]) {
      for (const time of [0, 6]) {
        const { ctx, texts } = mockCanvas2D()
        paintTokyoBoard(ctx, { id: spec.kind, kind: spec.kind, tracks: spec.tracks, face, time })
        assert.ok(texts.length >= 12, `${spec.kind} face=${face} t=${time} emitted too few labels`)
        const joined = texts.join(' | ')
        assert.ok(joined.includes('18:18'), `${spec.kind} missing 18:18 clock`)
        assert.ok(!/undefined|NaN/.test(joined), `${spec.kind} rendered invalid text: ${joined}`)
        for (const tr of spec.tracks.slice(0, 2)) {
          if (spec.kind !== 'concourse-conv' && spec.kind !== 'concourse-shk') {
            assert.ok(joined.includes(String(tr)), `${spec.kind} missing track ${tr}`)
          }
        }
        outputs.set(`${face}:${time}`, joined)
      }
    }
    // JP/EN 6-second cycle should produce distinct text between t=0 and t=6
    assert.notEqual(outputs.get('1:0'), outputs.get('1:6'), `${spec.kind} must alternate JP/EN copy`)
  }
})

test('Tokyo train signs resolve and paint all 20 tracks, coupled Shinkansen splits, Green Cars and dynamic LED actors', async () => {
  const { paintTokyoSignSlot, resolveTokyoSigns, tokyoCarSignSlot } = await import(
    '../../../src/stations/tokyo/rail/trainSigns.ts'
  )

  function mockCtx() {
    const words = []
    const ctx = new Proxy(
      {
        fillText(text) {
          words.push(String(text))
        },
        createLinearGradient: () => ({ addColorStop() {} }),
      },
      { get: (o, k) => o[k] ?? (() => ctx) },
    )
    return { ctx, words }
  }

  const combos = new Set()
  for (const [trackNum, entries] of tokyoTimetable.entries()) {
    for (const trip of entries) {
      const key = `${trackNum}|${trip.service}|${trip.destination}|${trip.stock}|${trip.visualCars}`
      if (combos.has(key)) continue
      combos.add(key)
      const plan = resolveTokyoSigns(trip)
      for (const slot of [plan.slot0, plan.slot1]) {
        assert.ok(slot.serviceJp.trim() && slot.destJp.trim(), key)
        const { ctx, words } = mockCtx()
        paintTokyoSignSlot(ctx, 0, 0, 640, 140, slot)
        assert.ok(words.length >= 2, `${key} drew too few labels`)
        assert.ok(!/undefined|NaN/.test(words.join(' ')), `${key} invalid text`)
      }
    }
  }
  assert.ok(combos.size >= 50, 'expected >= 50 Tokyo service combos: ' + combos.size)

  // Coupled Shinkansen splits: Hayabusa/Komachi (Track 20) & Yamabiko/Tsubasa (Track 21)
  const hk = tokyoTimetable.get(20).find((t) => t.service === 'はやぶさ・こまち')
  assert.ok(hk)
  const hkPlan = resolveTokyoSigns(hk)
  assert.equal(hkPlan.split, true)
  assert.equal(hkPlan.slot0.serviceJp, 'はやぶさ')
  assert.equal(hkPlan.slot0.destJp, '新函館北斗')
  assert.equal(hkPlan.slot0.primaryColor, '#00805a')
  assert.equal(hkPlan.slot1.serviceJp, 'こまち')
  assert.equal(hkPlan.slot1.destJp, '秋田')
  assert.equal(hkPlan.slot1.primaryColor, '#e6007e')
  assert.equal(tokyoCarSignSlot('e5', 10, 2), 1)
  assert.equal(tokyoCarSignSlot('e5', 10, 7), 0)

  const yt = tokyoTimetable.get(21).find((t) => t.service === 'やまびこ・つばさ')
  assert.ok(yt)
  const ytPlan = resolveTokyoSigns(yt)
  assert.equal(ytPlan.split, true)
  assert.equal(ytPlan.slot0.serviceJp, 'やまびこ')
  assert.equal(ytPlan.slot1.serviceJp, 'つばさ')

  // E233-3000 Double-Deck Green Cars (indices 3 & 4) use slot1 (Green Car)
  const utl = tokyoTimetable.get(7)[0]
  assert.equal(resolveTokyoSigns(utl).slot1.seatJp, 'グリーン車')
  assert.equal(tokyoCarSignSlot('e233-3000', 14, 3), 1)
  assert.equal(tokyoCarSignSlot('e233-3000', 14, 4), 1)
  assert.equal(tokyoCarSignSlot('e233-3000', 14, 0), 0)

  // N700S Nozomi (Yellow), Hikari (Red), Kodama (Blue)
  assert.equal(resolveTokyoSigns(tokyoTimetable.get(14).find((t) => t.service === 'のぞみ')).slot0.primaryColor, '#f5c400')
  assert.equal(resolveTokyoSigns(tokyoTimetable.get(15).find((t) => t.service === 'ひかり')).slot0.primaryColor, '#e63946')
  assert.equal(resolveTokyoSigns(tokyoTimetable.get(17).find((t) => t.service === 'こだま')).slot0.primaryColor, '#0066cc')

  // Real buildTrainActor mounts dynamic 640x280 LED texture and updates when trip changes
  globalThis.document = {
    createElement() {
      const m = mockCtx()
      return { width: 0, height: 0, getContext: () => m.ctx }
    },
  }
  try {
    const { buildTrainActor, createTokyoCarPool } = await import('../../../src/stations/tokyo/rail/carriages.ts')
    const pool = createTokyoCarPool(false)
    const root = new T.Group()
    const t20 = tokyoTracks.find((t) => t.number === 20)
    const update20 = buildTrainActor(root, t20, pool)
    const [tripA, tripB] = [tokyoTimetable.get(20)[0], tokyoTimetable.get(20)[1]]
    update20({ phase: 'stopped', offset: 0, speed: 0, doors: 0, fade: 1, departure: 300, activeTrip: tripA }, -1, 0, 5)
    let ledMat
    root.traverse((o) => {
      if (o.isInstancedMesh && o.material?.map?.image?.width === 640 && o.material?.map?.image?.height === 280) {
        ledMat = o.material
      }
    })
    assert.ok(ledMat, 'expected dynamic 640x280 Shinkansen LED material on Track 20')
    const v1 = ledMat.map.version
    update20({ phase: 'stopped', offset: 0, speed: 0, doors: 0, fade: 1, departure: 600, activeTrip: tripB }, -1, 0, 5)
    assert.ok(ledMat.map.version > v1, 'LED texture must repaint when activeTrip changes')
  } finally {
    delete globalThis.document
  }
})

test('Phase 2 systems: Keiyo B2 moving walkways, interactive benches/seats, and Sobu B5F / Keiyo B4F underground rail', async (t) => {
  // 1. Keiyo B2 Moving Walkways (6 directional belts along x=37.5 southbound & x=55.5 northbound)
  assert.equal(keiyoMovingBelts.length, 6)
  for (const b of keiyoMovingBelts) {
    const cx = (b.x0 + b.x1) * 0.5
    const cz = (b.z0 + b.z1) * 0.5
    assert.equal(w.walkY(cx, b.y, cz, 0.3), b.y, `moving belt ${b.id} center must be walkable`)
    const [vx, vz] = w.walkwaySpeed({ x: cx, y: b.y, z: cz })
    assert.equal(vx, 0)
    assert.equal(vz, b.vz, `moving belt ${b.id} velocity`)
  }
  assert.deepEqual(w.walkwaySpeed({ x: 46.5, y: -12, z: 165 }), [0, 0], 'center promenade between belts must be stationary')
  assert.deepEqual(w.walkwaySpeed({ x: 37.5, y: -6, z: 140 }), [0, 0], 'walkwaySpeed must stay isolated to B2')

  // 2. Interactive seating across GrandRoof 2F, Marunouchi Plaza/Gyoko, First Ave/Yaechika, and Deep Concourses
  assert.ok(w.seats.length >= 50, 'expected >= 50 interactive seats, got ' + w.seats.length)
  const seatIds = new Set()
  for (const s of w.seats) {
    assert.ok(!seatIds.has(s.id), 'duplicate seat id: ' + s.id)
    seatIds.add(s.id)
    assert.equal(w.walkY(s.stand.x, s.stand.y, s.stand.z, 0.25), s.stand.y, `seat stand unwalkable: ${s.id}`)
    const found = seatAt(w.tokyoWorld, s.stand)
    assert.ok(found, `seatAt failed at stand of ${s.id}`)
  }
  const { c } = await makePlayer(t)
  const deckSeat = w.seats.find((s) => s.id.startsWith('granroof:'))
  assert.ok(deckSeat, 'expected GrandRoof 2F bench seat')
  c.warp(deckSeat.stand.x, deckSeat.stand.y, deckSeat.stand.z)
  assert.equal(c.toggleSeat(), true, 'player should sit down on GrandRoof 2F bench')
  for (let i = 0; i < 60; i++) c.frame(1 / 60, i / 60)
  assert.ok(c.seated, 'controller should report seated state')
  assert.equal(c.toggleSeat(), true, 'player should stand up cleanly from bench')
  for (let i = 60; i < 120; i++) c.frame(1 / 60, i / 60)
  assert.equal(c.seated, undefined)

  // 3. Deep Underground JR Rail: Sobu B5F (4 N-S through tracks) & Keiyo B4F (4 E-W dead-end west tracks)
  assert.equal(undergroundTracks.length, 8)
  for (const ut of undergroundTracks) {
    const place = pin(ut.placeId)
    assert.ok(place, 'missing underground track place ' + ut.placeId)
    for (const locale of ['zh-CN', 'en']) {
      const board = w.departures(place, 0, locale)
      assert.ok(board && board.rows.length === 4, `${ut.placeId} ${locale} departures`)
      for (const row of board.rows) {
        assert.equal(row.track, ut.trackLabel)
        assert.match(row.time, /^\d{2}:\d{2}$/)
        assert.match(row.color, /^#[0-9a-f]{6}$/i)
      }
    }
    // Kinematics & dead-end safety across full cycle
    let sawStopped = false
    let sawApproach = false
    let sawDepart = false
    for (let sec = 0; sec <= ut.cycleSec; sec += 4) {
      const st = undergroundTrainState(ut, sec)
      if (st.phase === 'stopped') sawStopped = true
      if (st.phase === 'approach') sawApproach = true
      if (st.phase === 'depart') sawDepart = true
      if (ut.deadEnd) {
        assert.ok(st.offset >= 0, `dead-end Keiyo ${ut.placeId} breached west buffer at t=${sec}: offset=${st.offset}`)
      }
    }
    assert.ok(sawStopped && sawApproach && sawDepart, `${ut.placeId} must stop, approach, and depart`)

    // Platform zone() and ambience() resolution on Sobu B5F & Keiyo B4F
    const waitPos =
      ut.axis === 'z'
        ? { x: ut.fixedCoord + ut.platformSide * 3.1, y: ut.y, z: 0 }
        : { x: 28, y: ut.y, z: ut.fixedCoord + ut.platformSide * 3.1 }
    assert.equal(w.walkY(waitPos.x, waitPos.y, waitPos.z, 0.35), ut.y, `${ut.placeId} boarding walkable`)
    assert.equal(w.zone(waitPos).id, ut.placeId, `${ut.placeId} zone resolution`)
    const amb = w.ambience(waitPos, 0)
    assert.equal(amb.floor, 'platform')
    assert.equal(amb.indoor, true)
    assert.equal(amb.line, ut.lineJp)
  }

  // Deep concourse hub departure boards (Sobu B4/B2/Lobby & Keiyo B2 Concourse/Moving Walkway)
  for (const hubId of ['sobuGateLobby', 'sobuB2Hall', 'sobuB4Concourse', 'keiyoMovingWalkway', 'keiyoB2Concourse']) {
    const board = w.departures(pin(hubId), 0, 'zh-CN')
    assert.ok(board && board.rows.length === 4, `deep hub ${hubId} departures`)
  }
})

test('Phase 3 complexes: KITTE B1-6F Garden, Bus Terminal Tokyo Yaesu Area A/B live schedules, TOFROM/Midtown, and TOKYO TORCH Park', async (t) => {
  // 1. 6F KITTE Garden Rooftop Observatory elevation, floorLabel & seating
  const garden = pin('kitteGarden6f')
  assert.equal(garden.y, 22)
  assert.equal(w.floorLabel(garden), '6F')
  assert.equal(w.paid(garden), false)
  assert.ok(w.seats.length >= 110, 'expected >= 110 interactive seats across Phases 2+3, got ' + w.seats.length)
  assert.ok(w.seats.some((s) => s.id.startsWith('kitte:')))
  assert.ok(w.seats.some((s) => s.id.startsWith('yaesueast:')))
  assert.ok(w.seats.some((s) => s.id.startsWith('torch:')))

  // 2. Bus Terminal Tokyo Yaesu Area A (TOFROM 2026) & Area B (Midtown Yaesu) live bilingual bus departure boards
  for (const id of ['busTerminalAreaAB1', 'busTerminalAreaAB2', 'busTerminalAreaBB1', 'busTerminalAreaBB2']) {
    const place = pin(id)
    assert.equal(w.paid(place), false)
    for (const locale of ['zh-CN', 'en']) {
      const board = w.departures(place, 0, locale)
      assert.ok(board && board.heading.trim().length > 0, `${id} ${locale} bus board heading`)
      assert.equal(board.rows.length, 4, `${id} ${locale} should list 4 highway bus departures`)
      for (const row of board.rows) {
        assert.match(row.time, /^\d{2}:\d{2}$/, `${id} ${locale} time format`)
        assert.match(row.color, /^#[0-9a-f]{6}$/i)
        assert.ok(row.service.trim() && row.destination.trim())
      }
    }
  }

  // 3. KITTE 6F Garden interactive bench sitting test
  const { c } = await makePlayer(t)
  const kitteSeat = w.seats.find((s) => s.id.startsWith('kitte:') && s.y === 22)
  assert.ok(kitteSeat, 'expected 6F KITTE Garden rooftop bench seat')
  c.warp(kitteSeat.stand.x, kitteSeat.stand.y, kitteSeat.stand.z)
  assert.equal(c.toggleSeat(), true)
  for (let i = 0; i < 60; i++) c.frame(1 / 60, i / 60)
  assert.ok(c.seated)
  assert.equal(c.toggleSeat(), true)
  for (let i = 60; i < 120; i++) c.frame(1 / 60, i / 60)
  assert.equal(c.seated, undefined)
})

test('Phase 4 Marunouchi West: Shin-Maru 7F & Marubiru 5F local floor labels, Nakadori Illumination, OAZO, Brick Square & Intl Forum', async (t) => {
  // 1. Local floor labels on 22 m shared level (KITTE 6F vs Marubiru 5F) and 26 m Shin-Maru 7F
  const shin7f = pin('shinMaruTerrace7f')
  const maru5f = pin('maruBldgTerrace5f')
  const kitte6f = pin('kitteGarden6f')
  assert.equal(shin7f.y, 26)
  assert.equal(w.floorLabel(shin7f), '7F')
  assert.equal(maru5f.y, 22)
  assert.equal(w.floorLabel(maru5f), '5F')
  assert.equal(kitte6f.y, 22)
  assert.equal(w.floorLabel(kitte6f), '6F')

  // 2. Expanded seating across Phase 4 terraces, Nakadori, Brick Square & International Forum
  assert.ok(w.seats.length >= 150, 'expected >= 150 interactive seats across Phases 2-4, got ' + w.seats.length)
  assert.ok(w.seats.some((s) => s.id.startsWith('marushinmaru:')))
  assert.ok(w.seats.some((s) => s.id.startsWith('nakadori:')))

  // 3. Interactive bench sitting on Shin-Maru 7F Terrace & Marunouchi Nakadori
  const { c } = await makePlayer(t)
  for (const prefix of ['marushinmaru:shinMaru7fNorth', 'nakadori:nakadoriCenter']) {
    const seat = w.seats.find((s) => s.id.startsWith(prefix))
    assert.ok(seat, 'missing seat ' + prefix)
    c.warp(seat.stand.x, seat.stand.y, seat.stand.z)
    assert.equal(c.toggleSeat(), true)
    for (let i = 0; i < 60; i++) c.frame(1 / 60, i / 60)
    assert.ok(c.seated)
    assert.equal(c.toggleSeat(), true)
    for (let i = 60; i < 120; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.seated, undefined)
  }
})

test('Phase 5 Living City: 2D city map envelopes/streets/parks, 24 bilingual conversations, and Daimaru Tokyo B1-2F', async (t) => {
  // 1. 2D Architectural City Map (buildings, avenues, parks & moat water)
  assert.ok(w.buildings.length >= 34, 'expected >= 34 building footprints, got ' + w.buildings.length)
  const bIds = new Set()
  for (const b of w.buildings) {
    assert.ok(!bIds.has(b.id), 'duplicate building id: ' + b.id)
    bIds.add(b.id)
    assert.ok(b.ring.length >= 4 && b.top > 10, `invalid building ${b.id}`)
    assert.ok(b.y > 24, `building ${b.id} base y must stay > 24 so camera boom never clips walkable interiors`)
  }
  assert.ok(w.streetMap.roads.length >= 10, 'expected >= 10 Tokyo avenues')
  assert.ok(w.streetMap.parks.length >= 8, 'expected >= 8 Tokyo parks & water bodies')
  assert.ok(w.streetMap.parks.some((p) => p.type === 'water'), 'expected Imperial Moat / Koi Pond water polygons')
  assert.ok(w.streetMap.parks.some((p) => p.type === 'park'), 'expected Marunouchi / KITTE / TORCH park polygons')

  // 2. 26 Bilingual Overheard Tokyo Conversations with walkable 4-person circles
  assert.equal(w.conversations.length, 26)
  const convIds = new Set()
  const hear = overheard(w.conversations)
  for (const group of w.conversations) {
    assert.ok(!convIds.has(group.id), 'duplicate conversation id: ' + group.id)
    convIds.add(group.id)
    assert.ok(group.lines.length >= 3, `conversation ${group.id} lines`)
    for (const ln of group.lines) {
      assert.ok(ln['zh-CN'].trim() && ln.en.trim(), `conversation ${group.id} bilingual line`)
    }
    const members = w.meetingPoints.filter((m) => m.conversation === group.id)
    assert.ok(members.length >= 3, `conversation ${group.id} expected >= 3 walkable speakers, got ${members.length}`)
    for (const m of members) {
      assert.equal(w.walkY(m.x, m.y, m.z, 0.45), m.y, `conversation ${group.id} speaker unwalkable`)
    }
    // Overheard helper emits valid bilingual line as visitor walks beside the circle
    let heard
    for (let sec = 0; sec <= 25 && !heard; sec += 0.25) {
      heard = hear({ x: group.x, y: group.y, z: group.z }, sec)
    }
    assert.ok(heard && heard['zh-CN'] && heard.en, `conversation ${group.id} never triggered overheard()`)
  }

  // 3. Daimaru Tokyo B1-2F interior benches & seating
  assert.ok(w.seats.length >= 165, 'expected >= 165 interactive seats across Phases 2-5, got ' + w.seats.length)
  assert.ok(w.seats.some((s) => s.id.startsWith('daimaru:')))
  const { c } = await makePlayer(t)
  const daimaruSeat = w.seats.find((s) => s.id.startsWith('daimaru:f2Skybridge'))
  assert.ok(daimaruSeat)
  c.warp(daimaruSeat.stand.x, daimaruSeat.stand.y, daimaruSeat.stand.z)
  assert.equal(c.toggleSeat(), true)
  for (let i = 0; i < 60; i++) c.frame(1 / 60, i / 60)
  assert.ok(c.seated)
  assert.equal(c.toggleSeat(), true)
  for (let i = 60; i < 120; i++) c.frame(1 / 60, i / 60)
  assert.equal(c.seated, undefined)
})

test('Phase 6 Civic & Soundscape: TOKIA B1-1F Sunken Plaza, GranTokyo South 1F-2F, and spatial audio cues', async (t) => {
  // 1. TOKIA B1 Open-Air Sunken Plaza acoustic & seating contracts
  const tokiaB1 = pin('tokiaSunkenPlazaB1')
  const tokiaAmb = w.ambience(tokiaB1, 0)
  assert.equal(tokiaAmb.indoor, false, 'TOKIA open-air sunken plaza must have outdoor acoustics')
  assert.ok(tokiaAmb.outside > 0.5, 'TOKIA open-air sunken plaza must report open sky ambience')
  assert.ok(tokiaAmb.dining > 0, 'TOKIA B1 dining courtyard should emit dining ambience')

  // 2. Tokyo spatial soundscape: water, dining, festive winter illumination & surface footstep materials
  assert.ok(w.ambience({ x: -94, y: 0, z: 0 }, 0).water > 0.5, 'Marunouchi Reflecting Pool water cue')
  assert.ok(w.ambience({ x: 221, y: 0, z: -290 }, 0).water > 0.4, 'TOKYO TORCH Koi Pond water cue')
  assert.ok(w.ambience(pin('tokyoRamenStreet'), 0).dining > 0, 'Tokyo Ramen Street dining cue')
  assert.ok(w.ambience(pin('yaesuPublic2f'), 0).dining > 0, 'Yaesu Public 2F dining cue')
  assert.ok(w.ambience(pin('shinMaruTerrace7f'), 0).dining > 0, 'Marunouchi House 7F dining cue')
  assert.ok(w.ambience(pin('marunouchiNakadori'), 0).festive > 0, 'Nakadori winter illumination festive cue')
  assert.ok(w.ambience(pin('maruCube1f'), 0).festive > 0, 'Maru Cube winter tree festive cue')
  assert.equal(w.ambience(pin('kitteGarden6f'), 0).floor, 'wood', 'KITTE 6F wooden deck footsteps')
  assert.equal(w.ambience(pin('shinMaruTerrace7f'), 0).floor, 'wood', 'Shin-Maru 7F wooden terrace footsteps')
  assert.equal(w.ambience(pin('brickSquareIchigokan'), 0).floor, 'park', 'Brick Square park footsteps')
  assert.equal(w.ambience(pin('tokyoTorchPark'), 0).floor, 'park', 'TOKYO TORCH Park footsteps')
  assert.equal(w.ambience({ x: 255, y: 0, z: 0 }, 0).floor, 'asphalt', 'Sotobori crosswalk asphalt footsteps')

  // 3. Expanded interactive seating in TOKIA & GranTokyo South Tower
  assert.ok(w.seats.length >= 185, 'expected >= 185 interactive seats across Phases 2-6, got ' + w.seats.length)
  assert.ok(w.seats.some((s) => s.id.startsWith('tokia:')))
  assert.ok(w.seats.some((s) => s.id.startsWith('grantokyo:')))
  const { c } = await makePlayer(t)
  for (const prefix of ['tokia:sunkenNorth', 'grantokyo:f2Skybridge']) {
    const seat = w.seats.find((s) => s.id.startsWith(prefix))
    assert.ok(seat, 'missing seat ' + prefix)
    c.warp(seat.stand.x, seat.stand.y, seat.stand.z)
    assert.equal(c.toggleSeat(), true)
    for (let i = 0; i < 60; i++) c.frame(1 / 60, i / 60)
    assert.ok(c.seated)
    assert.equal(c.toggleSeat(), true)
    for (let i = 60; i < 120; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.seated, undefined)
  }
})

test('Phase 7 Marunouchi 1914 Heritage Interiors: The Tokyo Station Hotel, Tokyo Station Gallery & 2F Dome Balconies', async (t) => {
  // 1. All 6 heritage interior places stay strictly public (paid: false) and resolve cleanly
  for (const id of [
    'tokyoStationGallery1f',
    'tokyoStationGallery2f',
    'northDomeBalcony2f',
    'tokyoStationHotel1f',
    'tokyoStationHotel2f',
    'southDomeBalcony2f',
  ]) {
    const p = pin(id)
    assert.ok(p, 'missing heritage place ' + id)
    assert.equal(w.paid(p), false, `${id} must be public`)
    assert.equal(w.ambience(p, 0).indoor, true, `${id} must have indoor acoustics`)
  }
  assert.equal(w.ambience(pin('tokyoStationGallery2f'), 0).floor, 'wood', 'Gallery 2F oak plank footsteps')
  assert.equal(w.ambience(pin('tokyoStationHotel2f'), 0).floor, 'wood', 'Hotel 2F parquet footsteps')
  assert.equal(w.ambience(pin('tokyoStationHotel1f'), 0).floor, 'stone', 'Hotel 1F travertine marble footsteps')

  // 2. Expanded seating across Hotel velvet sofas & Gallery oak museum benches (205+ total seats)
  assert.ok(w.seats.length >= 205, 'expected >= 205 interactive seats across Phases 2-7, got ' + w.seats.length)
  assert.ok(w.seats.some((s) => s.id.startsWith('hotel:')))
  assert.ok(w.seats.some((s) => s.id.startsWith('gallery:')))
  const { c } = await makePlayer(t)
  for (const prefix of ['hotel:hotel1fFireplace', 'gallery:gallery2fCenter']) {
    const seat = w.seats.find((s) => s.id.startsWith(prefix))
    assert.ok(seat, 'missing heritage seat ' + prefix)
    c.warp(seat.stand.x, seat.stand.y, seat.stand.z)
    assert.equal(c.toggleSeat(), true)
    for (let i = 0; i < 60; i++) c.frame(1 / 60, i / 60)
    assert.ok(c.seated)
    assert.equal(c.toggleSeat(), true)
    for (let i = 60; i < 120; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.seated, undefined)
  }
})

test('Phase 8 Imperial West: Wadakura Moat & Fountain Park, Gyoko-dori Royal Axis, Marunouchi Terrace & Nijubashi Square', async (t) => {
  // 1. Imperial Outer Garden waterfront soundscape & park footsteps
  const fountain = pin('wadakuraFountainPark')
  const moat = pin('wadakuraMoatOverlook')
  assert.equal(w.paid(fountain), false)
  assert.equal(w.ambience(fountain, 0).indoor, false)
  assert.equal(w.ambience(fountain, 0).floor, 'park')
  assert.ok(w.ambience(fountain, 0).water > 0.2, 'Wadakura Fountain Park water ambience')
  assert.ok(w.ambience(moat, 0).water > 0.3, 'Wadakura Moat waterfront ambience')
  assert.ok(w.ambience(pin('marunouchiTerrace1f'), 0).festive > 0, 'Marunouchi Terrace illumination cue')
  assert.equal(w.ambience(pin('nijubashiSquare1f'), 0).indoor, true, 'Nijubashi Square arcade indoor acoustics')

  // 2. Expanded seating across Imperial Moat, Marunouchi Terrace & Nijubashi Square (225+ total seats!)
  assert.ok(w.seats.length >= 225, 'expected >= 225 interactive seats across Phases 2-8, got ' + w.seats.length)
  assert.ok(w.seats.some((s) => s.id.startsWith('imperial:')))
  assert.ok(w.seats.some((s) => s.id.startsWith('terrace:')))
  assert.ok(w.seats.some((s) => s.id.startsWith('nijubashi:')))
  const { c } = await makePlayer(t)
  for (const prefix of ['imperial:wadakuraMoatNorth', 'terrace:pergolaSouth', 'nijubashi:arcadeEast']) {
    const seat = w.seats.find((s) => s.id.startsWith(prefix))
    assert.ok(seat, 'missing Phase 8 seat ' + prefix)
    c.warp(seat.stand.x, seat.stand.y, seat.stand.z)
    assert.equal(c.toggleSeat(), true)
    for (let i = 0; i < 60; i++) c.frame(1 / 60, i / 60)
    assert.ok(c.seated)
    assert.equal(c.toggleSeat(), true)
    for (let i = 60; i < 120; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.seated, undefined)
  }
})

test('Phase 9 Living Tokyo Traffic, 20-Platform Amenities & Iconic Plaza Street Furniture', async (t) => {
  // 1. Deterministic Tokyo traffic kinematics & zero overlap with ANY walkable 1F area at t = 0!
  const samplesT0 = sampleTokyoTraffic(0)
  assert.ok(samplesT0.length >= 45, 'expected >= 45 evening Tokyo vehicles, got ' + samplesT0.length)
  assert.equal(sotoboriSignal(0), 'red')
  assert.equal(sotoboriSignal(18), 'green')
  assert.equal(sotoboriSignal(34), 'amber')

  const f1Areas = w.areas.filter((a) => a.y === 0)
  for (const v of samplesT0) {
    const [vw, vl] = TOKYO_FLEET[v.kind]
    const rad = Math.max(vw, vl) * 0.5
    const sin = Math.sin(v.yaw)
    const cos = Math.cos(v.yaw)
    for (const [du, dv] of [
      [0, 0],
      [-vw * 0.48, -vl * 0.48],
      [vw * 0.48, -vl * 0.48],
      [-vw * 0.48, vl * 0.48],
      [vw * 0.48, vl * 0.48],
    ]) {
      const px = v.x + du * cos + dv * sin
      const pz = v.z - du * sin + dv * cos
      for (const a of f1Areas) {
        const inside = px >= a.x0 && px <= a.x1 && pz >= a.z0 && pz <= a.z1
        assert.equal(
          inside,
          false,
          `Vehicle ${v.id} at t=0 (${px.toFixed(1)}, ${pz.toFixed(1)}, rad=${rad.toFixed(1)}) overlaps walkable 1F area ${JSON.stringify(a)}`,
        )
      }
    }
  }

  // Live traffic advances smoothly during green wave (t = 0 -> 18 s)
  const samplesT18 = sampleTokyoTraffic(18)
  const movedCount = samplesT18.filter((v, i) => Math.hypot(v.x - samplesT0[i].x, v.z - samplesT0[i].z) > 2).length
  assert.equal(movedCount, samplesT0.length, 'every Tokyo vehicle should advance cleanly by t = 18 s')

  // 2. Platform amenities counts, waiting room indoor acoustics & plaza postbox/totem landmarks
  assert.equal(WAITING_ROOMS.length, 7)
  assert.equal(PLATFORM_KIOSKS.length, 9)
  assert.equal(VENDING_MACHINES.length, 12)
  assert.equal(STATION_CLOCKS.length, 13)
  assert.equal(WAYFINDING_TOTEMS.length, 4)

  const wr14 = pin('shinkansenWaitingRoom14')
  const wr20 = pin('tohokuWaitingRoom20')
  const postbox = pin('kitteHeritagePostbox')
  assert.equal(w.paid(wr14), true)
  assert.equal(w.paid(wr20), true)
  assert.equal(w.paid(postbox), false)
  assert.equal(w.ambience({ x: 140, y: 6, z: -46 }, 0).indoor, true)
  assert.equal(w.ambience({ x: 136.8, y: 6, z: -46 }, 0).indoor, false)

  // 3. Expanded interactive platform seating (262+ total seats across Phases 2-9!)
  assert.ok(w.seats.length >= 262, 'expected >= 262 interactive seats across Phases 2-9, got ' + w.seats.length)
  assert.ok(w.seats.some((s) => s.id.startsWith('plat:wait14N:')))
  assert.ok(w.seats.some((s) => s.id.startsWith('plat:chuo3fBench:')))
  const { c } = await makePlayer(t)
  for (const prefix of ['plat:wait14N:', 'plat:chuo3fBench:']) {
    const seat = w.seats.find((s) => s.id.startsWith(prefix))
    assert.ok(seat, 'missing Phase 9 platform seat ' + prefix)
    c.warp(seat.stand.x, seat.stand.y, seat.stand.z)
    assert.equal(c.toggleSeat(), true)
    for (let i = 0; i < 60; i++) c.frame(1 / 60, i / 60)
    assert.ok(c.seated)
    assert.equal(c.toggleSeat(), true)
    for (let i = 60; i < 120; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.seated, undefined)
  }
})

test('Phase 10 Tokyo Metro 6-Station Underground Network, Otemachi Forest & Walkable Tokiwabashi Terrace 1F-2F', async (t) => {
  // 1. All 8 new Metro interchange & Tokiwabashi places stay strictly public (paid: false)
  for (const id of [
    'otemachiMegaHubB1',
    'otemachiForest1f',
    'nijubashimaeC10B1',
    'yurakuchoMetroB1',
    'nihombashiMetroB1',
    'kyobashiMetroB1',
    'tokiwabashiTower1f',
    'tokyoTorchTerrace2f',
  ]) {
    const p = pin(id)
    assert.ok(p, 'missing Phase 10 place ' + id)
    assert.equal(w.paid(p), false, `${id} must be public`)
  }
  assert.equal(w.ambience(pin('otemachiForest1f'), 0).floor, 'park', 'Otemachi Forest park footsteps')
  assert.equal(w.ambience(pin('otemachiForest1f'), 0).indoor, false)
  assert.equal(w.ambience(pin('tokyoTorchTerrace2f'), 0).floor, 'wood', 'TOKYO TORCH Terrace 2F timber deck footsteps')
  assert.equal(w.ambience(pin('tokyoTorchTerrace2f'), 0).indoor, false)
  assert.ok(w.ambience(pin('tokyoTorchTerrace2f'), 0).dining > 0, 'TOKYO TORCH Terrace 2F dining ambience')

  // 2. Continuous 526 m Marunouchi West B1 underground route: Otemachi B1 -> Yurakucho B1 stays 100% public & zero gates!
  const publicGuide = await makeGuide({ ...w.tokyoWorld, paid: () => false }, readNav)
  t.after(() => publicGuide.dispose())
  const otemachiToYurakucho = publicGuide(pin('yurakuchoMetroB1'))(pin('otemachiMegaHubB1'))
  assert.ok(otemachiToYurakucho.length > 0, 'expected continuous public route Otemachi B1 -> Yurakucho B1')
  assert.equal(routeSummary(w.tokyoWorld, otemachiToYurakucho).gateCrossings, 0)
  // And Yaesu East B1 route: Nihombashi B1 -> Kyobashi B1 via TOFROM & Yaechika stays 100% public!
  const nihombashiToKyobashi = publicGuide(pin('kyobashiMetroB1'))(pin('nihombashiMetroB1'))
  assert.ok(nihombashiToKyobashi.length > 0, 'expected continuous public route Nihombashi B1 -> Kyobashi B1')
  assert.equal(routeSummary(w.tokyoWorld, nihombashiToKyobashi).gateCrossings, 0)

  // 3. Expanded interactive seating across Otemachi Forest, Metro hubs & Tokiwabashi 2F Terrace (292+ total seats!)
  assert.ok(w.seats.length >= 292, 'expected >= 292 interactive seats across Phases 2-10, got ' + w.seats.length)
  assert.ok(w.seats.some((s) => s.id.startsWith('metro:otemachiForestN:')))
  assert.ok(w.seats.some((s) => s.id.startsWith('tokiwabashi:terrace2fTorch:')))
  const { c } = await makePlayer(t)
  for (const prefix of ['metro:otemachiForestN:', 'tokiwabashi:terrace2fTorch:']) {
    const seat = w.seats.find((s) => s.id.startsWith(prefix))
    assert.ok(seat, 'missing Phase 10 seat ' + prefix)
    c.warp(seat.stand.x, seat.stand.y, seat.stand.z)
    assert.equal(c.toggleSeat(), true)
    for (let i = 0; i < 60; i++) c.frame(1 / 60, i / 60)
    assert.ok(c.seated)
    assert.equal(c.toggleSeat(), true)
    for (let i = 60; i < 120; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.seated, undefined)
  }
})

test('Phase 11 Marunouchi 1914 2F Grand Heritage Spine, Walkable 1F Shinkansen Waiting Lounge & 0 km Railway Milestones', async (t) => {
  // 1. All 5 Marunouchi 2F spine landmarks stay strictly public (paid: false) with wood/carpet indoor acoustics
  for (const id of [
    'hotelImperialLounge2f',
    'torayaTokyo2f',
    'barOakTokyo2f',
    'northDomeSouthBalcony2f',
    'southDomeNorthBalcony2f',
  ]) {
    const p = pin(id)
    assert.ok(p, 'missing Phase 11 public place ' + id)
    assert.equal(w.paid(p), false, `${id} must be public`)
    assert.equal(w.ambience(p, 0).indoor, true, `${id} indoor acoustics`)
    assert.equal(w.ambience(p, 0).floor, 'wood', `${id} parquet/carpet footsteps`)
  }
  assert.ok(w.ambience(pin('torayaTokyo2f'), 0).dining > 0, 'Toraya Tokyo 2F tea salon dining cue')
  assert.ok(w.ambience(pin('barOakTokyo2f'), 0).dining > 0, 'Bar Oak 2F lounge dining cue')

  // 2. Walkable 1F Tokaido Shinkansen Grand Waiting Lounge & Tokaido Shinkansen 0 km Monument stay strictly paid
  const lounge1f = pin('shinkansenWaitingLounge1f')
  const zeroKm = pin('zeroKmTokaidoMonument')
  assert.ok(lounge1f && zeroKm)
  assert.equal(w.paid(lounge1f), true)
  assert.equal(w.paid(zeroKm), true)
  assert.equal(w.zone(lounge1f).id, 'shinkansenWaitingLounge1f')
  assert.equal(w.zone(zeroKm).id, 'zeroKmTokaidoMonument')

  // 3. Continuous 186 m 2F heritage walk: North Dome South Balcony <-> Toraya <-> Imperial Lounge <-> Bar Oak <-> South Dome North Balcony (0 gates!)
  const publicGuide = await makeGuide({ ...w.tokyoWorld, paid: () => false }, readNav)
  t.after(() => publicGuide.dispose())
  const spineWalk = publicGuide(pin('southDomeNorthBalcony2f'))(pin('northDomeSouthBalcony2f'))
  assert.ok(spineWalk.length > 0, 'expected continuous 186 m 2F spine route between North and South Dome inner balconies')
  assert.equal(routeSummary(w.tokyoWorld, spineWalk).gateCrossings, 0)

  // 4. Expanded interactive seating across Toraya, Imperial Lounge, Bar Oak & 1F Shinkansen Lounge (316+ total seats!)
  assert.ok(w.seats.length >= 316, 'expected >= 316 interactive seats across Phases 2-11, got ' + w.seats.length)
  assert.ok(w.seats.some((s) => s.id.startsWith('spine:imperialNorth:')))
  assert.ok(w.seats.some((s) => s.id.startsWith('lounge:shk1fNorth:')))
  const { c } = await makePlayer(t)
  for (const prefix of ['spine:imperialNorth:', 'lounge:shk1fNorth:']) {
    const seat = w.seats.find((s) => s.id.startsWith(prefix))
    assert.ok(seat, 'missing Phase 11 seat ' + prefix)
    c.warp(seat.stand.x, seat.stand.y, seat.stand.z)
    assert.equal(c.toggleSeat(), true)
    for (let i = 0; i < 60; i++) c.frame(1 / 60, i / 60)
    assert.ok(c.seated)
    assert.equal(c.toggleSeat(), true)
    for (let i = 60; i < 120; i++) c.frame(1 / 60, i / 60)
    assert.equal(c.seated, undefined)
  }
})
