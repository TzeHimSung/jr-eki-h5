import {
  across,
  along,
  contains,
  indexAt,
  inRing,
  localPoint,
  onRamp,
  railMargin,
  rampY,
  underpassHeight,
  wallBounds,
  within,
  type Ambience,
  type Area,
  type CityEnvelope,
  type DepartureBoard,
  type Place,
  type Point,
  type Pos,
  type Rect,
  type Spawn,
  type StreetMap,
  type Surface,
  type WalkMap,
} from '../../core/world.ts'
import { liftAt } from '../../core/lift.ts'
import { exposedEdges, floorLookup } from '../../kit/edges.ts'
import baked from './generated/floors.json' with { type: 'json' }
import { areas, fixtures, floorNames, gates, lanes, levels, lifts, obstacles, ramps, seats, start } from './layout.ts'
import { tokyoBuildings, tokyoStreetMap } from './city/cityMapData.ts'
import { deepPlatformEdges, deepWalkwaySpeed } from './districts/underground/deepLinesLayout.ts'
import { busTerminalDepartures } from './districts/yaesu/yaesuEastLayout.ts'
import { paidLifts, publicLifts, tokyoLiftPlan } from './lifts/index.ts'
import { marunouchiPlaza, northFreePassage, places } from './places.ts'
import { nearestOnTrack, platforms, trackAt, trackProfiles } from './rail/railProfiles.ts'
import {
  nearestUndergroundTrack,
  undergroundDepartures,
  undergroundTrainState,
  undergroundTracks,
} from './rail/undergroundProfiles.ts'
import { cameraCeilings } from './station/cameraCeilings.ts'
import { tokyoTalk } from './station/conversations.ts'
import { landingEdges, platformEdges } from './station/flightEdges.ts'
import { WAITING_ROOMS } from './station/platformAmenitiesLayout.ts'

export * from './layout.ts'
export { places, cameraCeilings }

export const surfaces: Surface[] = baked as Surface[]
export const buildings: CityEnvelope[] = tokyoBuildings
export const streetMap: StreetMap = {
  roads: [...tokyoStreetMap.roads],
  parks: [...tokyoStreetMap.parks],
}

export const tracks: WalkMap['tracks'] = trackProfiles.map((t) => ({
  x: t.x,
  y: t.y,
  z: t.z,
  number: t.number,
  path: t.path,
}))

export const localRamps = indexAt(ramps, (r) => ({
  x0: Math.min(r.from.x, r.to.x) - r.w,
  z0: Math.min(r.from.z, r.to.z) - r.w,
  x1: Math.max(r.from.x, r.to.x) + r.w,
  z1: Math.max(r.from.z, r.to.z) + r.w,
  y: r.from.y,
}))

export function floorIndex(y: number, at?: Pick<Pos, 'x' | 'z'>) {
  if (at) {
    const r = localRamps(at.x, at.z).find(
      (r) => onRamp(r, at.x, at.z, 0.002) && Math.abs(rampY(r, at.x, at.z) - y) < 0.05,
    )
    if (r) y = y < (r.from.y + r.to.y) / 2 ? r.from.y : r.to.y
  }
  let best = 0
  for (let i = 1; i < levels.length; i++) {
    if (Math.abs(y - levels[i]) < Math.abs(y - levels[best])) best = i
  }
  return best
}

export function floorLabel(p: Pos) {
  const i = floorIndex(p.y, p)
  // Local storey label: Marunouchi Building's 5F Observatory shares the 22 m level with KITTE 6F Garden!
  if (levels[i] === 22 && p.x <= -140 && p.z >= 32 && p.z <= 92) return '5F'
  return floorNames[i] ?? '1F'
}

const paidArea = indexAt(
  areas.filter((a) => a.paid),
  (a) => a,
  0.1,
)

const paidLevel = (p: Pos) =>
  paidArea(p.x, p.z).some((a) => Math.abs(p.y - a.y) < 0.001 && contains(a, p.x, p.z, 0.001))

export function paid(p: Pos) {
  return (
    paidLevel(p) ||
    localRamps(p.x, p.z).some(
      (r) => onRamp(r, p.x, p.z) && Math.abs(p.y - rampY(r, p.x, p.z)) < 0.2 && paidLevel(r.from),
    )
  )
}

const pavingAt = floorLookup(surfaces, levels)
export function surfaceAt(x: number, y: number, z: number) {
  return pavingAt(floorIndex(y), x, z)
}

export const exposed = exposedEdges(surfaces, ramps, surfaceAt, 'panels', [-24, -18, -12, -6])
const galleryRims = exposedEdges(surfaces, ramps, surfaceAt, 'rims', [-24, -18, -12, -6])
const kerbs = exposedEdges(surfaces, ramps, surfaceAt, 'street', [-24, -18, -12, -6])
const wells = landingEdges(ramps, surfaceAt)
export const upperRails = wells.top
export const wallEdges = [
  ...exposed,
  ...upperRails,
  ...galleryRims,
  ...platformEdges(platforms, ramps),
  ...deepPlatformEdges(),
]

const borders = [...wallEdges, ...kerbs, ...wells.bottom].map(wallBounds)
export const solidLevels: Rect[][] = levels.map((y) =>
  [...fixtures, ...obstacles, ...borders].filter((s) => s.y === y),
)
const solids = solidLevels.map((list) => indexAt(list, (s) => s, 3))

export function walkY(x: number, y: number, z: number, clearance = 0.3): number | undefined {
  for (const r of localRamps(x, z)) {
    if (!onRamp(r, x, z, 0.00012)) continue
    const h = rampY(r, x, z)
    const lane = Math.abs(across(r, x, z))
    const margin = clearance + railMargin(r)
    if (
      r.moving &&
      !r.direction &&
      Math.abs(y - h) < 0.45 &&
      Math.abs(lane - (r.paired ? 0 : r.w / 2)) < margin
    )
      return
    if (
      Math.abs(y - h) < 0.45 &&
      lane < r.w - margin &&
      along(r, x, z) >= -0.00012 &&
      along(r, x, z) <= r.length + 0.00012
    )
      return Math.max(r.from.y, Math.min(h, r.to.y))
    if (y < r.to.y + 0.1 && y >= r.from.y - 0.1 && h - y < underpassHeight && h - y > -0.42) return
  }
  const i = floorIndex(y)
  const floor = levels[i]
  if (Math.abs(floor - y) > 0.45 || solids[i](x, z).some((s) => contains(s, x, z, clearance))) return
  if (pavingAt(i, x, z)) return floor
}

export function walkwaySpeed(p: Pos): Point {
  return deepWalkwaySpeed(p)
}

export const mapLabels: WalkMap['mapLabels'] = [
  [{ 'zh-CN': '皇居外苑・和田仓喷水公园', en: 'Imperial Palace · Wadakura' }, -340, 0],
  [{ 'zh-CN': '丸之内露台 · 二重桥广场', en: 'Terrace · Nijubashi Sq' }, -232, -64],
  [{ 'zh-CN': '丸之内仲通', en: 'Marunouchi Nakadori' }, -204, 0],
  [{ 'zh-CN': '丸之内 OAZO · 大手町之森', en: 'OAZO · Otemachi Forest' }, -168, -196],
  [{ 'zh-CN': '新丸大厦 · 7F 露台', en: 'Shin-Maru · 7F Terrace' }, -168, -62],
  [{ 'zh-CN': '丸大厦 · Maru Cube', en: 'Marubiru · Maru Cube' }, -168, 62],
  [{ 'zh-CN': '三菱一号馆 · 国际论坛', en: 'Ichigokan · Intl Forum' }, -136, 218],
  [{ 'zh-CN': '丸之内 · 行幸通', en: 'Marunouchi · Gyoko' }, -88, -64],
  [{ 'zh-CN': 'KITTE · TOKIA', en: 'KITTE · TOKIA' }, -104, 142],
  [{ 'zh-CN': '东京站', en: 'Tokyo Station' }, 54, 0],
  [{ 'zh-CN': '新干线', en: 'Shinkansen' }, 140, 0],
  [{ 'zh-CN': '八重洲 · GrandRoof', en: 'Yaesu · GrandRoof' }, 204, -20],
  [{ 'zh-CN': '大丸东京店', en: 'Daimaru Tokyo' }, 255, -100],
  [{ 'zh-CN': 'GranTokyo 南塔', en: 'GranTokyo South' }, 255, 100],
  [{ 'zh-CN': '八重洲地下街', en: 'Yaechika Mall' }, 258, -28],
  [{ 'zh-CN': 'TOFROM · 中城八重洲', en: 'TOFROM · Midtown Yaesu' }, 342, 0],
  [{ 'zh-CN': 'TOKYO TORCH · 常盘桥', en: 'TOKYO TORCH · Tokiwabashi' }, 240, -300],
  [{ 'zh-CN': '京叶线（地下）', en: 'Keiyo Line (UG)' }, 22, 226],
]

export const miniLabels: string[] = [
  'marunouchiNorthDome',
  'marunouchiCentralGate',
  'marunouchiSouthDome',
  'yaesuCentralGate',
  'silverBell',
  'wheelPlaza',
]

// Platform boarding queues, landmark meeting crowds, and retail staff
export const queues: Spawn[] = []
export const meetingPoints: Spawn[] = []
export const staff: WalkMap['staff'] = []

function addMeeting(x: number, y: number, z: number, yaw: number) {
  if (walkY(x, y, z, 0.45) === y) meetingPoints.push({ x, y, z, yaw })
}

// Waiting passengers near Silver Bell, Square Zero, Wheel Plaza, Domes, Marunouchi Plaza, KITTE 6F, Midtown 2F & TOKYO TORCH
for (const [cx, y, cz, r, n] of [
  [108, -6, 22, 3.8, 8],
  [42, -6, -20, 4.5, 6],
  [-32, -6, 74, 3.8, 6],
  [-14, 0, -108, 5.2, 6],
  [-14, 0, 108, 5.2, 6],
  [-42, 0, 0, 5.5, 6],
  [-84, 22, 114, 4.2, 6],
  [-148, 26, -62, 4.0, 6],
  [-204, 0, 0, 4.5, 6],
  [-102, 0, 220, 4.8, 6],
  [330, 6, 52, 4.2, 6],
  [221, 0, -278, 4.5, 6],
  [-339, 0, -14, 4.5, 6],
] as const) {
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n + 0.3
    addMeeting(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a)))
  }
}

export const conversations = tokyoTalk
for (const { x, y, z, id: conversation } of conversations) {
  for (let i = 0; i < 4; i++) {
    const u = x + 0.87 * Math.cos((i * Math.PI) / 2)
    const v = z + 0.87 * Math.sin((i * Math.PI) / 2)
    if (walkY(u, y, v, 0.45) === y) {
      meetingPoints.push({ x: u, y, z: v, yaw: Math.atan2(x - u, z - v), conversation })
    }
  }
}

// Commuters pausing beside each JR ticket gate
for (const g of gates) {
  for (const side of [-1, 1]) {
    const [x, z] = localPoint(g.x, g.z, g.yaw, -g.sign * 3.2, side * 5.2)
    addMeeting(x, g.y, z, g.yaw + (g.sign > 0 ? Math.PI / 2 : -Math.PI / 2))
  }
}

// Platform boarding queues aligned along each of the 20 elevated tracks + 8 underground tracks
for (const t of trackProfiles) {
  for (let z = t.start + 24; z <= t.end - 24; z += 36) {
    const p = trackAt(t, z, t.side * 3.1)
    if (walkY(p.x, t.y, p.z, 0.45) === t.y && paid(p)) {
      queues.push({ x: p.x, y: t.y, z: p.z, yaw: t.side < 0 ? -Math.PI / 2 : Math.PI / 2 })
    }
  }
}
for (const ut of undergroundTracks) {
  const coords = ut.axis === 'z' ? [-66, -34, 6, 38, 70] : [-36, -6, 34, 68, 96]
  for (const c of coords) {
    const x = ut.axis === 'z' ? ut.fixedCoord + ut.platformSide * 3.1 : c
    const z = ut.axis === 'z' ? c : ut.fixedCoord + ut.platformSide * 3.1
    if (walkY(x, ut.y, z, 0.45) === ut.y && paid({ x, y: ut.y, z })) {
      const yaw =
        ut.axis === 'z'
          ? ut.platformSide < 0
            ? -Math.PI / 2
            : Math.PI / 2
          : ut.platformSide < 0
            ? 0
            : Math.PI
      queues.push({ x, y: ut.y, z, yaw })
    }
  }
}

// GRANSTA 1F & B1F shop attendants (standing neatly outside retail fronts)
for (const [x, y, z, yaw, role] of [
  [51.4, 0, -40, -Math.PI / 2, 'food'],
  [69.4, 0, -40, -Math.PI / 2, 'retail'],
  [51.4, 0, 46, -Math.PI / 2, 'retail'],
  [60.8, -6, -40, -Math.PI / 2, 'food'],
  [94.8, -6, -44, -Math.PI / 2, 'retail'],
  [104, -6, 44.8, Math.PI, 'food'],
] as const) {
  if (walkY(x, y, z, 0.45) === y) staff.push({ x, y, z, yaw, role })
}

function nearestPlatform(p: Pos) {
  let best: number | undefined
  let distance = 11
  let alongDist = 0
  for (const [i, t] of trackProfiles.entries()) {
    if (Math.abs(t.y - p.y) > 2.6) continue
    const q = nearestOnTrack(t, p.x, p.z)
    if (q.along < t.start || q.along > t.end || q.cross * t.side < 0) continue
    const d = Math.abs(q.cross) + Math.abs(t.y - p.y) * 2
    if (d < distance) {
      best = i
      distance = d
      alongDist = q.along
    }
  }
  if (best !== undefined) return { track: trackProfiles[best], along: alongDist }
}

// Pluggable rail telemetry & departures hooks so the upcoming rail worker can connect
// live 18:18 timetables & approaching train audio without refactoring world.ts.
export type TokyoTrainAudioSample = {
  readonly speed: number
  readonly doors: number
  readonly offset: number
  readonly destination?: string
}

let departuresProvider: WalkMap['departures'] | undefined
let trainAudioProvider: ((trackNumber: number, time: number) => TokyoTrainAudioSample) | undefined

export function registerRailHooks(hooks: {
  departures?: WalkMap['departures']
  trainAudio?: (trackNumber: number, time: number) => TokyoTrainAudioSample
}) {
  if (hooks.departures) departuresProvider = hooks.departures
  if (hooks.trainAudio) trainAudioProvider = hooks.trainAudio
}

export function departures(
  place: Place,
  time: number,
  locale: 'zh-CN' | 'en',
): DepartureBoard | undefined {
  const bus = busTerminalDepartures(place, time, locale)
  if (bus) return bus
  const ug = undergroundDepartures(place, time, locale)
  if (ug) return ug
  if (departuresProvider) return departuresProvider(place, time, locale)
  if (!place.id.startsWith('track')) return undefined
  const num = Number(place.id.slice(5))
  const t = trackProfiles.find((track) => track.number === num)
  if (!t) return undefined
  return {
    heading: locale === 'zh-CN' ? `${t.number} 番线 · ${t.lineZh}` : `Platform ${t.number} · ${t.lineEn}`,
    rows: [
      {
        track: String(t.number),
        service: t.service,
        destination: locale === 'zh-CN' ? t.destinationZh : t.english,
        cars: t.cars,
        color: '#' + t.color.toString(16).padStart(6, '0'),
      },
    ],
  }
}

export function ambience(p: Pos, time: number, yaw = 0): Ambience {
  const gate = gates.some((g) => {
    if (Math.abs(g.y - p.y) > 0.5) return false
    const [u, v] = localPoint(0, 0, -g.yaw, p.x - g.x, p.z - g.z)
    return Math.abs(u) < 0.44 && Math.abs(v) < 6.6
  })
  const inTokiaOpenWell =
    p.y <= -4 && p.y >= -8 && p.x >= -106 && p.x <= -86 && p.z >= 159 && p.z <= 177
  const inWaitingRoom =
    p.y === 6 &&
    WAITING_ROOMS.some(
      (r) => Math.abs(p.x - r.x) < r.w * 0.5 && Math.abs(p.z - r.z) < r.d * 0.5,
    )
  const indoor =
    inWaitingRoom ||
    (!inTokiaOpenWell &&
      (p.y < 0 ||
        areas.some(
          (a) =>
            a.y === p.y &&
            contains(a, p.x, p.z) &&
            ['paid', 'hall', 'underground'].includes(a.style),
        )))
  const atRamp = localRamps(p.x, p.z).some(
    (r) => onRamp(r, p.x, p.z) && Math.abs(rampY(r, p.x, p.z) - p.y) < 0.2,
  )
  const style = surfaceAt(p.x, p.y, p.z)?.style
  const isWood =
    p.y >= 21 ||
    (p.y === 0 && p.x <= -172 && p.z <= -130 && p.z >= -184) ||
    (p.y === 6 && p.x >= 314 && p.z >= 28) ||
    (p.y === 6 && p.x >= 246 && p.x <= 262 && p.z <= -280) ||
    (p.y === 6 && p.x >= -24 && p.x <= 0 && Math.abs(p.z) >= 119) ||
    (p.y === 6 && p.x >= -22 && p.x <= -2 && Math.abs(p.z) <= 97)
  const isPark =
    p.y === 0 &&
    ((p.x >= -194 && p.x <= -136 && p.z >= 182 && p.z <= 236) ||
      (p.x >= -194 && p.x <= -142 && p.z <= -184) ||
      (p.x >= 196 && p.x <= 246 && p.z <= -242) ||
      p.x <= -318)
  const isCrosswalk = p.y === 0 && p.x >= 214 && p.x <= 296 && Math.abs(p.z) < 66
  const floor: Ambience['floor'] = atRamp
    ? 'steps'
    : style === 'platform'
      ? 'platform'
      : isWood
        ? 'wood'
        : isPark
          ? 'park'
          : isCrosswalk
            ? 'asphalt'
            : 'stone'
  const side = (x: number, z: number) =>
    Math.tanh(((x - p.x) * Math.cos(yaw) + (z - p.z) * Math.sin(yaw)) / 12)
  // Reflecting Pool (-94, 0, 0), TOKYO TORCH Koi Pond (221, 0, -298), Wadakura Grand Fountain (-339, 0, -39) & Moat (x=-365)
  const dReflect = p.y === 0 ? Math.hypot(p.x + 94, p.z) : 999
  const dKoi = p.y === 0 || p.y === 6 ? Math.hypot(p.x - 221, p.z + 298) + (p.y === 6 ? 12 : 0) : 999
  const dFountain = p.y === 0 ? Math.hypot(p.x + 339, p.z + 39) : 999
  const dMoat = p.y === 0 && Math.abs(p.z) <= 90 ? Math.max(0, p.x + 365) : 999
  const water = Math.max(
    0,
    Math.min(1, Math.max(1 - dReflect / 20, 0) * 0.72),
    Math.max(1 - dKoi / 24, 0) * 0.85,
    Math.max(1 - dFountain / 34, 0) * 0.92,
    Math.max(1 - dMoat / 18, 0) * 0.65,
  )
  // Bustling Tokyo dining corridors: Ramen Street, Kurobei, Yaechika Curry, Daimaru Hoppe Town, KITTE B1, TOKIA B1, Yaesu Public 2F, Toraya/Bar Oak 2F & Marunouchi House 7F
  const dining =
    (p.y === -6 &&
      ((p.x >= 138 && p.x <= 264 && (p.z >= 14 || p.z <= -44)) ||
        (p.x >= -130 && p.x <= -68 && p.z >= 84 && p.z <= 186))) ||
    (p.y === 6 && p.x >= 314 && p.z >= 28 && p.z <= 80) ||
    (p.y === 6 && p.x >= 246 && p.x <= 290 && p.z >= -328 && p.z <= -280) ||
    (p.y === 6 && p.x >= -22 && p.x <= -2 && Math.abs(p.z) >= 48 && Math.abs(p.z) <= 80) ||
    p.y === 26
      ? 0.65
      : 0
  // Winter Champagne-Gold Illumination along Marunouchi Nakadori, Terrace, Nijubashi Square & Maru Cube 1F
  const festive =
    p.y === 0 &&
    ((p.x >= -246 && p.x <= -194) || (p.x >= -194 && p.x <= -142 && p.z >= 36 && p.z <= 88))
      ? 0.55
      : 0
  const local = {
    gate,
    indoor,
    floor,
    traffic: indoor ? 0.04 : isCrosswalk ? 0.42 : 0.22,
    trafficPan: p.x < 0 ? -0.5 : 0.5,
    water,
    dining,
    festive,
    outside: inTokiaOpenWell ? 0.75 : indoor ? 0 : 1,
  }
  const adjacent = nearestPlatform(p)
  if (!adjacent) {
    const ug = nearestUndergroundTrack(p)
    if (!ug) return { ...local, speed: 0, doors: 0, pan: 0 }
    const st = undergroundTrainState(ug.spec, time)
    const sx = ug.spec.axis === 'z' ? ug.spec.fixedCoord : 28 + st.offset
    const sz = ug.spec.axis === 'z' ? st.offset : ug.spec.fixedCoord
    return {
      ...local,
      platform: Number(ug.spec.placeId.slice(-1)),
      line: ug.spec.lineJp,
      speed: st.speed / (1 + Math.abs(ug.along - st.offset) / 110),
      doors: st.doors,
      pan: side(sx, sz),
    }
  }
  const { track, along: alongDist } = adjacent
  const live = trainAudioProvider?.(track.number, time)
  if (!live) {
    return {
      ...local,
      platform: track.number,
      line: track.line,
      speed: 0,
      doors: 0,
      pan: side(track.x, alongDist),
    }
  }
  const relative = live.offset - alongDist
  const source = trackAt(track, alongDist + Math.max(-24, Math.min(24, relative)))
  return {
    ...local,
    platform: track.number,
    line: live.destination ?? track.line,
    speed: live.speed / (1 + Math.abs(relative) / 125),
    doors: live.doors,
    pan: side(source.x, source.z),
  }
}

export function enclosure(a: Area) {
  if (a.style === 'platform' || a.style === 'square' || a.style === 'deck') return
  const indoor = ['underground', 'hall', 'paid'].includes(a.style)
  if (!indoor) return
  // Marunouchi North & South Domes (x in [-28,0], |z| >= 93) and Yaesu GrandRoof (x >= 184) are tall open spaces.
  const isDome = a.y === 0 && a.x0 === -28 && a.x1 === 0 && (a.z1 <= -93 || a.z0 >= 93)
  const isGrandRoof = a.y === 0 && a.x0 >= 184
  if (isGrandRoof) return
  const atrium = isDome
  const height = isDome ? 22 : a.y < 0 ? 4.2 : 4.8
  return { indoor, height, atrium }
}

export function boundary(
  a: Area,
  callback: (x: number, z: number, X: number, Z: number, rotation: number) => void,
) {
  if (a.ring) {
    for (let i = 0; i < a.ring.length; i++) {
      const [x, z] = a.ring[i]
      const [X, Z] = a.ring[(i + 1) % a.ring.length]
      const dx = X - x
      const dz = Z - z
      const len = Math.hypot(dx, dz)
      const n = Math.ceil(len * 2)
      let begin = -1
      for (let j = 0; j <= n; j++) {
        const u = x + (dx * (j + 0.5)) / n + (0.25 * dz) / len
        const v = z + (dz * (j + 0.5)) / n - (0.25 * dx) / len
        if (
          j < n &&
          !areas.some((o) => o !== a && o.y === a.y && contains(o, u, v)) &&
          !ramps.some((r) => (a.y === r.from.y || a.y === r.to.y) && onRamp(r, u, v, 0.28)) &&
          walkY(u, a.y, v, 0) == null
        ) {
          if (begin < 0) begin = j
        } else if (begin >= 0) {
          callback(
            x + (dx * begin) / n,
            z + (dz * begin) / n,
            x + (dx * j) / n,
            z + (dz * j) / n,
            Math.atan2(-dz, dx),
          )
          begin = -1
        }
      }
    }
    return
  }
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2
    const dx = Math.round(Math.sin(angle))
    const dz = Math.round(Math.cos(angle))
    const length = i % 2 ? a.z1 - a.z0 : a.x1 - a.x0
    const x = i === 1 ? a.x1 : a.x0
    const z = i === 0 ? a.z1 : a.z0
    const n = Math.ceil(length * 2)
    let startIdx = -1
    for (let j = 0; j <= n; j++) {
      const t = ((j + 0.5) * length) / n
      const u = x + Math.abs(dz) * t + dx * 0.25
      const v = z + Math.abs(dx) * t + dz * 0.25
      if (
        j < n &&
        !areas.some((o) => o.y === a.y && within(o, u, v) && (!o.ring || inRing(o.ring, u, v))) &&
        !ramps.some((r) => (a.y === r.from.y || a.y === r.to.y) && onRamp(r, u, v, 0.28)) &&
        walkY(u, a.y, v, 0) == null &&
        walkY(u - 0.38 * Math.abs(dz), a.y, v - 0.38 * Math.abs(dx), 0) == null &&
        walkY(u + 0.38 * Math.abs(dz), a.y, v + 0.38 * Math.abs(dx), 0) == null
      ) {
        if (startIdx < 0) startIdx = j
      } else if (startIdx >= 0) {
        callback(
          x + (Math.abs(dz) * startIdx * length) / n,
          z + (Math.abs(dx) * startIdx * length) / n,
          x + (Math.abs(dz) * j * length) / n,
          z + (Math.abs(dx) * j * length) / n,
          angle,
        )
        startIdx = -1
      }
    }
  }
}

const liftPins = new Set(tokyoLiftPlan.pins)
const publicLiftBanks = { lifts: publicLifts }
const paidLiftBanks = { lifts: paidLifts }
const publicLiftDoors = [...liftPins]
  .map((pin) => ({ pin, bank: liftAt(publicLiftBanks, pin) }))
  .filter((e) => e.bank)
const paidLiftDoors = [...liftPins]
  .map((pin) => ({ pin, bank: liftAt(paidLiftBanks, pin) }))
  .filter((e) => e.bank)
const gateIds = new Set(gates.map((g) => g.id))
const paidPin = new Map(places.map((a) => [a, paid(a)]))

export function zone(p: Pos): Place {
  const floor = levels[floorIndex(p.y, p)]
  const inPaid = paid(p)
  if (inPaid) {
    const lift = liftAt(paidLiftBanks, p)
    if (lift) {
      const door = paidLiftDoors.find(({ bank }) => bank === lift)
      if (door) return door.pin
    }
    if (floor === 6 || floor === 10) {
      if (floor === 6 && Math.abs(p.z + 46) <= 4.6) {
        if (Math.abs(p.x - 140) <= 3.6) {
          const wr = places.find((a) => a.id === 'shinkansenWaitingRoom14')
          if (wr) return wr
        }
        if (Math.abs(p.x - 104) <= 3.6) {
          const wr = places.find((a) => a.id === 'tohokuWaitingRoom20')
          if (wr) return wr
        }
      }
      if (floor === 6 && Math.abs(p.z - 112) <= 4.5 && Math.abs(p.x - 140) <= 4.5) {
        const km0 = places.find((a) => a.id === 'zeroKmTokaidoMonument')
        if (km0) return km0
      }
      const platform = nearestPlatform(p.y === floor ? p : { x: p.x, y: floor, z: p.z })
      if (platform) return places.find((a) => a.id === 'track' + platform.track.number) ?? marunouchiPlaza
    }
    if (floor === -24 || floor === -18) {
      const ug = nearestUndergroundTrack(p.y === floor ? p : { x: p.x, y: floor, z: p.z })
      if (ug) return places.find((a) => a.id === ug.spec.placeId) ?? marunouchiPlaza
    }
  } else {
    const pubLift = liftAt(publicLiftBanks, p)
    if (pubLift) {
      const door = publicLiftDoors.find(({ bank }) => bank === pubLift)
      if (door) return door.pin
    }
    if (floor === 0 && p.x >= 0 && p.x <= 184 && p.z >= -124 && p.z <= -108) {
      return northFreePassage
    }
  }
  let best = marunouchiPlaza
  let dist = Infinity
  for (const a of places) {
    if (a.y !== floor) continue
    if (liftPins.has(a) || a.id.startsWith('track') || a.id.startsWith('sobuTrack') || a.id.startsWith('keiyoTrack')) continue
    const aPaid = paidPin.get(a) ?? false
    if (!inPaid && aPaid) continue
    if (inPaid && !aPaid && !gateIds.has(a.id)) continue
    const d = Math.hypot(a.x - p.x, a.z - p.z)
    if (d < dist) {
      dist = d
      best = a
    }
  }
  return best
}

// Compile-time check ensuring this module satisfies WalkMap.
export const tokyoWorld: WalkMap & { readonly solidLevels: Rect[][] } = {
  start,
  seats,
  lifts,
  levels,
  floorNames,
  floorLabel,
  places,
  areas,
  surfaces,
  wallEdges,
  cameraCeilings,
  obstacles,
  fixtures,
  ramps,
  lanes,
  mapLabels,
  miniLabels,
  tracks,
  queues,
  meetingPoints,
  conversations,
  staff,
  buildings,
  streetMap,
  solidLevels,
  floorIndex,
  zone,
  paid,
  walkY,
  walkwaySpeed,
  ambience,
  enclosure,
  boundary,
  departures,
}
