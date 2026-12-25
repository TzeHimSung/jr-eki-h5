import type { Point, Ramp, Wall } from '../../../core/world.ts'

// Metric geometry for all 10 elevated island platforms (20 tracks) at JR Tokyo Station.
// Coordinate system: Origin (0,0,0) = 1F Marunouchi East Brick Wall x Central Axis.
// -X = West (Marunouchi), +X = East (Yaesu), -Z = North (Ueno), +Z = South (Shinagawa).
// Track elevation y is the platform stepping plane; top of rail sits 1.075 m below it.
export type PlatformEnd = 'through' | 'dead-end-south' | 'dead-end-north'

export type Platform = {
  readonly number: number
  readonly tracks: readonly [number, number]
  readonly x: number
  readonly y: number
  readonly width: number
  readonly length: number
  readonly zFrom: number
  readonly zTo: number
  readonly from: number
  readonly to: number
  readonly endType: PlatformEnd
  readonly shinkansen: boolean
  readonly points: Point[]
  readonly path: Point[]
}

export type TrackMeta = {
  readonly number: number
  readonly platformNumber: number
  readonly line: string
  readonly lineZh: string
  readonly lineEn: string
  readonly service: string
  readonly destination: string
  readonly destinationZh: string
  readonly english: string
  readonly color: number
  readonly direction: 1 | -1
  readonly cars: number
  readonly carLength: number
  readonly barrier: 'sliding' | 'shinkansen-screen' | 'shinkansen-fence' | 'paint'
}

export type TrackProfile = TrackMeta & {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly side: 1 | -1
  readonly endType: PlatformEnd
  readonly shinkansen: boolean
  readonly bufferZ?: number
  readonly path: Point[]
  readonly samples: { readonly x: number; readonly z: number; readonly yaw: number; readonly s: number }[]
  readonly start: number
  readonly end: number
  readonly halfLength: number
}

type PlatformSpec = {
  readonly number: number
  readonly tracks: readonly [number, number]
  readonly x: number
  readonly y: number
  readonly width: number
  readonly length: number
  readonly endType: PlatformEnd
  readonly shinkansen: boolean
}

const platformSpecs: readonly PlatformSpec[] = [
  // JR East Conventional Elevated Platforms
  { number: 1, tracks: [1, 2], x: 12, y: 10, width: 9.5, length: 230, endType: 'dead-end-south', shinkansen: false },
  { number: 3, tracks: [3, 4], x: 30, y: 6, width: 9.5, length: 240, endType: 'through', shinkansen: false },
  { number: 5, tracks: [5, 6], x: 48, y: 6, width: 9.5, length: 240, endType: 'through', shinkansen: false },
  { number: 7, tracks: [7, 8], x: 66, y: 6, width: 10.0, length: 290, endType: 'through', shinkansen: false },
  { number: 9, tracks: [9, 10], x: 84, y: 6, width: 10.0, length: 290, endType: 'through', shinkansen: false },
  // JR East Tohoku / Joetsu / Hokuriku Shinkansen (dead-end south buffer, departs -Z North)
  { number: 20, tracks: [20, 21], x: 104, y: 6, width: 10.0, length: 310, endType: 'dead-end-south', shinkansen: true },
  { number: 22, tracks: [22, 23], x: 122, y: 6, width: 10.0, length: 310, endType: 'dead-end-south', shinkansen: true },
  // JR Central Tokaido / Sanyo Shinkansen (dead-end north buffer, departs +Z South)
  { number: 14, tracks: [14, 15], x: 140, y: 6, width: 10.0, length: 330, endType: 'dead-end-north', shinkansen: true },
  { number: 16, tracks: [16, 17], x: 158, y: 6, width: 10.0, length: 330, endType: 'dead-end-north', shinkansen: true },
  { number: 18, tracks: [18, 19], x: 176, y: 6, width: 10.0, length: 330, endType: 'dead-end-north', shinkansen: true },
]

function buildPlatform(spec: PlatformSpec): Platform {
  const halfW = spec.width / 2
  const zFrom = -spec.length / 2
  const zTo = spec.length / 2
  const n = Math.ceil(spec.length / 10)
  const path: Point[] = []
  for (let i = 0; i <= n; i++) path.push([spec.x, zFrom + (spec.length * i) / n])
  const points: Point[] = [
    [spec.x - halfW, zFrom],
    [spec.x + halfW, zFrom],
    [spec.x + halfW, zTo],
    [spec.x - halfW, zTo],
  ]
  return {
    ...spec,
    zFrom,
    zTo,
    from: zFrom,
    to: zTo,
    points,
    path,
  }
}

export const platforms: readonly Platform[] = platformSpecs.map(buildPlatform)

// Sample a point on an island platform at longitudinal coordinate z (clamped to platform span)
// and lateral X offset (+East, -West). Yaw = -PI/2 aligns local +X with +Z (South).
export function platformAt(p: Platform, z: number, lateral = 0) {
  const clampedZ = Math.min(p.zTo, Math.max(p.zFrom, z))
  return {
    x: p.x + lateral,
    y: p.y,
    z: clampedZ,
    yaw: -Math.PI / 2,
    width: p.width,
  }
}

const trackMetaList: readonly TrackMeta[] = [
  {
    number: 1,
    platformNumber: 1,
    line: '中央線快速',
    lineZh: '中央快速线',
    lineEn: 'Chuo Line Rapid',
    service: '快速',
    destination: '新宿・立川・高尾',
    destinationZh: '新宿·立川·高尾',
    english: 'Shinjuku / Takao',
    color: 0xf15a22,
    direction: -1,
    cars: 10,
    carLength: 20,
    barrier: 'sliding',
  },
  {
    number: 2,
    platformNumber: 1,
    line: '中央線快速',
    lineZh: '中央快速线',
    lineEn: 'Chuo Line Rapid',
    service: '中央特快',
    destination: '新宿・三鷹・高尾',
    destinationZh: '新宿·三鹰·高尾',
    english: 'Shinjuku / Mitaka / Takao',
    color: 0xf15a22,
    direction: -1,
    cars: 10,
    carLength: 20,
    barrier: 'sliding',
  },
  {
    number: 3,
    platformNumber: 3,
    line: '京浜東北線',
    lineZh: '京滨东北线（北行）',
    lineEn: 'Keihin-Tohoku Line Northbound',
    service: '快速',
    destination: '上野・赤羽・大宮',
    destinationZh: '上野·赤羽·大宫',
    english: 'Ueno / Omiya',
    color: 0x00b2e5,
    direction: -1,
    cars: 10,
    carLength: 20,
    barrier: 'sliding',
  },
  {
    number: 4,
    platformNumber: 3,
    line: '山手線',
    lineZh: '山手线（内环）',
    lineEn: 'Yamanote Line Inner Loop',
    service: '内回り',
    destination: '上野・池袋方面',
    destinationZh: '上野·池袋方向',
    english: 'Ueno / Ikebukuro',
    color: 0x9acd32,
    direction: -1,
    cars: 11,
    carLength: 20,
    barrier: 'sliding',
  },
  {
    number: 5,
    platformNumber: 5,
    line: '山手線',
    lineZh: '山手线（外环）',
    lineEn: 'Yamanote Line Outer Loop',
    service: '外回り',
    destination: '品川・渋谷方面',
    destinationZh: '品川·涩谷方向',
    english: 'Shinagawa / Shibuya',
    color: 0x9acd32,
    direction: 1,
    cars: 11,
    carLength: 20,
    barrier: 'sliding',
  },
  {
    number: 6,
    platformNumber: 5,
    line: '京浜東北線',
    lineZh: '京滨东北线（南行）',
    lineEn: 'Keihin-Tohoku Line Southbound',
    service: '快速',
    destination: '品川・横浜・大船',
    destinationZh: '品川·横滨·大船',
    english: 'Shinagawa / Yokohama / Ofuna',
    color: 0x00b2e5,
    direction: 1,
    cars: 10,
    carLength: 20,
    barrier: 'sliding',
  },
  {
    number: 7,
    platformNumber: 7,
    line: '上野東京ライン',
    lineZh: '上野东京线（宇都宫·高崎线）',
    lineEn: 'Ueno-Tokyo Line',
    service: '普通',
    destination: '上野・大宮・宇都宮',
    destinationZh: '上野·大宫·宇都宫',
    english: 'Ueno / Omiya / Utsunomiya',
    color: 0xf68b1e,
    direction: -1,
    cars: 12,
    carLength: 20,
    barrier: 'paint',
  },
  {
    number: 8,
    platformNumber: 7,
    line: '上野東京ライン',
    lineZh: '上野东京线（常磐线）',
    lineEn: 'Ueno-Tokyo / Joban Line',
    service: '特別快速',
    destination: '上野・水戸・高崎',
    destinationZh: '上野·水户·高崎',
    english: 'Ueno / Mito / Takasaki',
    color: 0xf68b1e,
    direction: -1,
    cars: 12,
    carLength: 20,
    barrier: 'paint',
  },
  {
    number: 9,
    platformNumber: 9,
    line: '東海道線',
    lineZh: '东海道线',
    lineEn: 'Tokaido Line',
    service: '普通',
    destination: '横浜・小田原・熱海',
    destinationZh: '横滨·小田原·热海',
    english: 'Yokohama / Odawara / Atami',
    color: 0xf68b1e,
    direction: 1,
    cars: 12,
    carLength: 20,
    barrier: 'paint',
  },
  {
    number: 10,
    platformNumber: 9,
    line: '東海道線・特急踊り子',
    lineZh: '东海道线 / 特急踊子号',
    lineEn: 'Tokaido Line / Ltd. Exp. Odoriko',
    service: '特急踊り子',
    destination: '横浜・熱海・伊豆急下田',
    destinationZh: '横滨·热海·伊豆急下田',
    english: 'Atami / Izukyu-Shimoda',
    color: 0xf68b1e,
    direction: 1,
    cars: 10,
    carLength: 20,
    barrier: 'paint',
  },
  {
    number: 20,
    platformNumber: 20,
    line: '東北・北海道・秋田新幹線',
    lineZh: '东北·北海道·秋田新干线',
    lineEn: 'Tohoku / Hokkaido / Akita Shinkansen',
    service: 'はやぶさ',
    destination: '仙台・盛岡・新函館北斗',
    destinationZh: '仙台·盛冈·新函馆北斗',
    english: 'Sendai / Morioka / Shin-Hakodate-Hokuto',
    color: 0x00805a,
    direction: -1,
    cars: 10,
    carLength: 25,
    barrier: 'shinkansen-fence',
  },
  {
    number: 21,
    platformNumber: 20,
    line: '東北・山形新幹線',
    lineZh: '东北·山形新干线',
    lineEn: 'Tohoku / Yamagata Shinkansen',
    service: 'やまびこ・つばさ',
    destination: '宇都宮・郡山・仙台・山形',
    destinationZh: '宇都宫·郡山·仙台·山形',
    english: 'Sendai / Yamagata',
    color: 0x00805a,
    direction: -1,
    cars: 10,
    carLength: 25,
    barrier: 'shinkansen-fence',
  },
  {
    number: 22,
    platformNumber: 22,
    line: '上越・北陸新幹線',
    lineZh: '上越·北陆新干线',
    lineEn: 'Joetsu / Hokuriku Shinkansen',
    service: 'かがやき',
    destination: '長野・富山・金沢・敦賀',
    destinationZh: '长野·富山·金泽·敦贺',
    english: 'Nagano / Kanazawa / Tsuruga',
    color: 0x1b4f9c,
    direction: -1,
    cars: 12,
    carLength: 25,
    barrier: 'shinkansen-fence',
  },
  {
    number: 23,
    platformNumber: 22,
    line: '上越・北陸新幹線',
    lineZh: '上越·北陆新干线',
    lineEn: 'Joetsu / Hokuriku Shinkansen',
    service: 'とき',
    destination: '高崎・越後湯沢・新潟',
    destinationZh: '高崎·越后汤泽·新潟',
    english: 'Takasaki / Niigata',
    color: 0x1b4f9c,
    direction: -1,
    cars: 12,
    carLength: 25,
    barrier: 'shinkansen-fence',
  },
  {
    number: 14,
    platformNumber: 14,
    line: '東海道・山陽新幹線',
    lineZh: '东海道·山阳新干线',
    lineEn: 'Tokaido / Sanyo Shinkansen',
    service: 'のぞみ',
    destination: '名古屋・京都・新大阪・博多',
    destinationZh: '名古屋·京都·新大阪·博多',
    english: 'Nagoya / Shin-Osaka / Hakata',
    color: 0x0066cc,
    direction: 1,
    cars: 12,
    carLength: 25,
    barrier: 'shinkansen-screen',
  },
  {
    number: 15,
    platformNumber: 14,
    line: '東海道・山陽新幹線',
    lineZh: '东海道·山阳新干线',
    lineEn: 'Tokaido / Sanyo Shinkansen',
    service: 'ひかり',
    destination: '静岡・名古屋・京都・新大阪',
    destinationZh: '静冈·名古屋·京都·新大阪',
    english: 'Shizuoka / Nagoya / Shin-Osaka',
    color: 0x0066cc,
    direction: 1,
    cars: 12,
    carLength: 25,
    barrier: 'shinkansen-screen',
  },
  {
    number: 16,
    platformNumber: 16,
    line: '東海道・山陽新幹線',
    lineZh: '东海道·山阳新干线',
    lineEn: 'Tokaido / Sanyo Shinkansen',
    service: 'のぞみ',
    destination: '名古屋・京都・新大阪・広島',
    destinationZh: '名古屋·京都·新大阪·广岛',
    english: 'Nagoya / Shin-Osaka / Hiroshima',
    color: 0x0066cc,
    direction: 1,
    cars: 12,
    carLength: 25,
    barrier: 'shinkansen-screen',
  },
  {
    number: 17,
    platformNumber: 16,
    line: '東海道新幹線',
    lineZh: '东海道新干线',
    lineEn: 'Tokaido Shinkansen',
    service: 'こだま',
    destination: '小田原・静岡・浜松・名古屋',
    destinationZh: '小田原·静冈·滨松·名古屋',
    english: 'Shizuoka / Hamamatsu / Nagoya',
    color: 0x0066cc,
    direction: 1,
    cars: 12,
    carLength: 25,
    barrier: 'shinkansen-screen',
  },
  {
    number: 18,
    platformNumber: 18,
    line: '東海道・山陽新幹線',
    lineZh: '东海道·山阳新干线',
    lineEn: 'Tokaido / Sanyo Shinkansen',
    service: 'のぞみ',
    destination: '名古屋・京都・新大阪・博多',
    destinationZh: '名古屋·京都·新大阪·博多',
    english: 'Nagoya / Shin-Osaka / Hakata',
    color: 0x0066cc,
    direction: 1,
    cars: 12,
    carLength: 25,
    barrier: 'shinkansen-screen',
  },
  {
    number: 19,
    platformNumber: 18,
    line: '東海道・山陽新幹線',
    lineZh: '东海道·山阳新干线',
    lineEn: 'Tokaido / Sanyo Shinkansen',
    service: 'のぞみ',
    destination: '名古屋・京都・新大阪',
    destinationZh: '名古屋·京都·新大阪',
    english: 'Nagoya / Kyoto / Shin-Osaka',
    color: 0x0066cc,
    direction: 1,
    cars: 12,
    carLength: 25,
    barrier: 'shinkansen-screen',
  },
]

const CONVENTIONAL_TRACK_OFFSET = 1.61
const SHINKANSEN_TRACK_OFFSET = 1.82
const APPROACH_EXTENT = 900

function buildTrackProfile(meta: TrackMeta): TrackProfile {
  const island = platforms.find((p) => p.number === meta.platformNumber)!
  // West track on island -> side = -1 (platform lies to +X East); East track -> side = +1 (platform lies to -X West).
  const isWest = island.tracks[0] === meta.number
  const side: 1 | -1 = isWest ? -1 : 1
  const edgeOffset = island.shinkansen ? SHINKANSEN_TRACK_OFFSET : CONVENTIONAL_TRACK_OFFSET
  const x = island.x + (isWest ? -1 : 1) * (island.width / 2 + edgeOffset)
  const yaw = -Math.PI / 2

  const minZ = island.endType === 'dead-end-north' ? island.zFrom - 8 : -APPROACH_EXTENT
  const maxZ = island.endType === 'dead-end-south' ? island.zTo + 8 : APPROACH_EXTENT
  const bufferZ =
    island.endType === 'dead-end-south'
      ? island.zTo + 4
      : island.endType === 'dead-end-north'
        ? island.zFrom - 4
        : undefined

  const samples: { x: number; z: number; yaw: number; s: number }[] = []
  const step = 10
  for (let z = minZ; z < maxZ; z += step) samples.push({ x, z, yaw, s: z })
  samples.push({ x, z: maxZ, yaw, s: maxZ })

  const path: Point[] = []
  const n = Math.ceil(island.length / 10)
  for (let i = 0; i <= n; i++) path.push([x, island.zFrom + (island.length * i) / n])

  return {
    ...meta,
    x,
    y: island.y,
    z: 0,
    side,
    endType: island.endType,
    shinkansen: island.shinkansen,
    bufferZ,
    path,
    samples,
    start: island.zFrom,
    end: island.zTo,
    halfLength: island.length / 2,
  }
}

export const trackProfiles: readonly TrackProfile[] = trackMetaList.map(buildTrackProfile)

export function trackProfile(number: number): TrackProfile {
  const found = trackProfiles.find((t) => t.number === number)
  if (!found) throw Error(`Unknown Tokyo track number: ${number}`)
  return found
}

// Sample a point along track `t` at longitudinal coordinate `metres` (0 = Central Axis, -Z North, +Z South)
// and lateral offset (matching Osaka convention: lateral * sin(yaw) -> -lateral in X, so t.side * d moves onto platform).
export function trackAt(t: TrackProfile, metres: number, lateral = 0) {
  const yaw = -Math.PI / 2
  return {
    x: t.x + lateral * Math.sin(yaw),
    y: t.y,
    z: metres,
    yaw,
  }
}

// Project world (x, z) onto track `t`. `along` = z coordinate; `cross * t.side > 0` indicates the platform side.
export function nearestOnTrack(t: TrackProfile, x: number, z: number) {
  return {
    along: z,
    cross: t.x - x,
  }
}

// Platform edge barriers (tracks on West & East sides, end fences on North & South ends).
export function platformEdges(list: readonly Platform[], _ramps: readonly Ramp[]): Wall[] {
  const limits: Wall[] = []
  for (const p of list) {
    const x0 = p.x - p.width / 2
    const x1 = p.x + p.width / 2
    const { zFrom, zTo, y } = p
    // Trackside safety barriers / platform screen doors (project 0.374 m inward from platform lip).
    limits.push(
      { x: x0, z: zFrom, X: x0, Z: zTo, y, h: 3, width: 0.748 },
      { x: x1, z: zFrom, X: x1, Z: zTo, y, h: 3, width: 0.748 },
    )
    // North & South end fences.
    limits.push(
      { x: x0, z: zFrom, X: x1, Z: zFrom, y, h: 1.23, width: 0.136 },
      { x: x0, z: zTo, X: x1, Z: zTo, y, h: 1.23, width: 0.136 },
    )
  }
  return limits
}
