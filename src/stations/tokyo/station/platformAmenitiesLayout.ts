import type { Place, Rect, Seat } from '../../../core/world.ts'
import { chair } from '../../../kit/seating.ts'
import { platforms } from '../rail/railProfiles.ts'

// Phase 9: 20-Platform Station Amenities & Iconic Tokyo Plaza Street Furniture
// - 7 Walkable Climate-Controlled Glass Platform Waiting Rooms (待合室) on Platforms 7-10 & 14-23
//   with interactive interior oak seating (28 seats!)
// - Open viewing benches on Chuo 3F (1-2) & Yamanote/Keihin-Tohoku (3-6) (9 seats!)
// - 5 Shinkansen DELICA STATION Ekiben Kiosks + 4 JR East NewDays Platform Shops
// - 10 JR East acure Smart Beverage Vending Machines + 2 Suica Green Car Ticket Machines
// - 1931 KITTE Red Cylindrical Post Box (丸型郵便ポスト) + 4 Illuminated City Wayfinding Monoliths
// - 13 Synchronized Suspended Tokyo Station Clocks (overhead only, zero floor footprint)

export type WaitingRoomSpec = {
  readonly id: string
  readonly platformNumber: number
  readonly tracks: readonly [number, number]
  readonly x: number
  readonly y: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly doorHalfD: number
  readonly shinkansen: boolean
  readonly jrCentral: boolean
}

export type PlatformKioskSpec = {
  readonly id: string
  readonly kind: 'delica' | 'newdays'
  readonly platformNumber: number
  readonly x: number
  readonly y: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
}

export type VendingMachineSpec = {
  readonly id: string
  readonly kind: 'acure' | 'green-car'
  readonly x: number
  readonly y: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
}

export type WayfindingTotemSpec = {
  readonly id: string
  readonly x: number
  readonly y: number
  readonly z: number
  readonly yaw: number
  readonly titleJp: string
  readonly titleEn: string
}

export type PlatformBenchSpec = {
  readonly id: string
  readonly y: number
  readonly x: number
  readonly z: number
  readonly yaw: number
  readonly halfLen: number
  readonly offsets: readonly number[]
}

export const WAITING_ROOMS: readonly WaitingRoomSpec[] = platforms
  .filter((p) => p.number >= 7)
  .map((p) => ({
    id: `wait${p.number}`,
    platformNumber: p.number,
    tracks: p.tracks,
    x: p.x,
    y: p.y,
    z: -46,
    w: 2.8,
    d: 9.0,
    h: 3.05,
    doorHalfD: 1.4,
    shinkansen: p.shinkansen,
    jrCentral: p.number >= 14 && p.number <= 19,
  }))

export const PLATFORM_KIOSKS: readonly PlatformKioskSpec[] = [
  // 5 Shinkansen DELICA STATION Ekiben & Coffee Kiosks (north centerline bay z = -96)
  ...platforms
    .filter((p) => p.shinkansen)
    .map((p) => ({
      id: `delica-${p.number}`,
      kind: 'delica' as const,
      platformNumber: p.number,
      x: p.x,
      y: p.y,
      z: -96,
      w: 2.4,
      d: 6.2,
      h: 2.85,
    })),
  // 4 JR East Conventional NewDays KIOSK shops (south centerline bay z = +95)
  ...platforms
    .filter((p) => !p.shinkansen && p.number >= 3)
    .map((p) => ({
      id: `newdays-${p.number}`,
      kind: 'newdays' as const,
      platformNumber: p.number,
      x: p.x,
      y: p.y,
      z: 95,
      w: 2.1,
      d: 4.6,
      h: 2.75,
    })),
]

export const VENDING_MACHINES: readonly VendingMachineSpec[] = [
  // 10 JR East acure Smart Beverage Vending Machines (one per elevated platform island!)
  ...platforms.map((p) => ({
    id: `acure-${p.number}`,
    kind: 'acure' as const,
    x: p.x,
    y: p.y,
    z: p.y === 10 ? 38.5 : 32.5,
    w: 1.35,
    d: 0.85,
    h: 1.95,
  })),
  // 2 Suica Green Car Ticket Machines on Ueno-Tokyo (7-8) & Tokaido (9-10) platforms
  { id: 'greencar-7', kind: 'green-car', x: 66, y: 6, z: -94, w: 1.45, d: 0.88, h: 2.05 },
  { id: 'greencar-9', kind: 'green-car', x: 84, y: 6, z: -94, w: 1.45, d: 0.88, h: 2.05 },
]

export const KITTE_RED_POSTBOX = {
  x: -65.5,
  y: 0,
  z: 112.0,
  w: 0.76,
  d: 0.76,
  h: 1.52,
} as const

export const WAYFINDING_TOTEMS: readonly WayfindingTotemSpec[] = [
  { id: 'marunouchi-north', x: -56.0, y: 0, z: -98.0, yaw: Math.PI / 2, titleJp: '丸の内北口 周辺案内', titleEn: 'Marunouchi North Area Map' },
  { id: 'marunouchi-south', x: -56.0, y: 0, z: 98.0, yaw: Math.PI / 2, titleJp: '丸の内南口・KITTE 案内', titleEn: 'Marunouchi South & KITTE Map' },
  { id: 'yaesu-central', x: 201.5, y: 0, z: -14.0, yaw: Math.PI / 2, titleJp: '八重洲中央・外堀通 案内', titleEn: 'Yaesu & GrandRoof Area Map' },
  { id: 'wadakura-east', x: -321.5, y: 0, z: -15.5, yaw: -Math.PI / 2, titleJp: '皇居外苑・和田倉噴水公園', titleEn: 'Imperial Palace & Wadakura Map' },
]

export const STATION_CLOCKS: readonly {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly ceilingY: number
  readonly rot: number
}[] = [
  // 1F Central Passage synchronized clocks (strictly clear of LED boards at x = 34 & 104)
  { x: 18, y: 3.65, z: 0, ceilingY: 4.6, rot: Math.PI / 2 },
  { x: 62, y: 3.65, z: 0, ceilingY: 4.6, rot: Math.PI / 2 },
  { x: 148, y: 3.65, z: 0, ceilingY: 4.6, rot: Math.PI / 2 },
  // 10 Elevated Platform clocks centered at z = 0 between Central-North & Central-South stairs
  ...platforms.map((p) => ({
    x: p.x,
    y: p.y + 3.55,
    z: 0,
    ceilingY: p.y === 10 ? p.y + 5.05 : p.shinkansen ? 11.45 : p.y + 4.82,
    rot: 0,
  })),
]

export const platformAmenitiesFixtures: Rect[] = []
export const platformAmenitiesSeats: Seat[] = []
export const platformBenches: PlatformBenchSpec[] = []

// 1. Register Waiting Room glazed perimeter walls (leaving 2.8 m open E/W doors!) & interior benches
for (const room of WAITING_ROOMS) {
  const x0 = room.x - room.w / 2
  const x1 = room.x + room.w / 2
  const z0 = room.z - room.d / 2
  const z1 = room.z + room.d / 2
  const wallT = 0.18
  // North & South solid glazed end walls
  platformAmenitiesFixtures.push(
    { y: room.y, x0, x1, z0, z1: z0 + 0.22, height: room.h },
    { y: room.y, x0, x1, z0: z1 - 0.22, z1, height: room.h },
  )
  // West & East glazed side panels flanking the open 2.8 m central sliding doorway
  const doorZ0 = room.z - room.doorHalfD
  const doorZ1 = room.z + room.doorHalfD
  for (const [wx0, wx1] of [
    [x0, x0 + wallT],
    [x1 - wallT, x1],
  ] as const) {
    platformAmenitiesFixtures.push(
      { y: room.y, x0: wx0, x1: wx1, z0, z1: doorZ0, height: room.h },
      { y: room.y, x0: wx0, x1: wx1, z0: doorZ1, z1, height: room.h },
    )
  }
  // North & South interior warm oak benches (2 seats each = 4 seats per waiting room!)
  platformBenches.push(
    { id: `${room.id}N`, y: room.y, x: room.x, z: z0 + 0.82, yaw: 0, halfLen: 0.78, offsets: [-0.42, 0.42] },
    { id: `${room.id}S`, y: room.y, x: room.x, z: z1 - 0.82, yaw: Math.PI, halfLen: 0.78, offsets: [-0.42, 0.42] },
  )
}

// 2. Open viewing benches on Chuo 3F (facing Marunouchi Red-Brick roofs!) & Yamanote/Keihin-Tohoku
platformBenches.push(
  { id: 'chuo3fBench', y: 10, x: 12, z: -46, yaw: -Math.PI / 2, halfLen: 1.7, offsets: [-1.05, 0, 1.05] },
  { id: 'yamanote34Bench', y: 6, x: 30, z: -46, yaw: Math.PI / 2, halfLen: 1.7, offsets: [-1.05, 0, 1.05] },
  { id: 'yamanote56Bench', y: 6, x: 48, z: -46, yaw: -Math.PI / 2, halfLen: 1.7, offsets: [-1.05, 0, 1.05] },
)

for (const bench of platformBenches) {
  const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
  platformAmenitiesFixtures.push({
    y: bench.y,
    x0: bench.x - (alongX ? bench.halfLen : 0.34),
    x1: bench.x + (alongX ? bench.halfLen : 0.34),
    z0: bench.z - (alongX ? 0.34 : bench.halfLen),
    z1: bench.z + (alongX ? 0.34 : bench.halfLen),
    height: 0.46,
  })
  const site = { x: bench.x, z: bench.z, yaw: bench.yaw }
  for (const [idx, u] of bench.offsets.entries()) {
    platformAmenitiesSeats.push(chair(site, `plat:${bench.id}:${idx}`, bench.y, u, 0, 0, 0.46, u, 0.94))
  }
}

// 3. Register Platform Kiosks, Vending Machines, Red Postbox & City Wayfinding Totems
for (const k of PLATFORM_KIOSKS) {
  platformAmenitiesFixtures.push({
    y: k.y,
    x0: k.x - k.w / 2,
    x1: k.x + k.w / 2,
    z0: k.z - k.d / 2,
    z1: k.z + k.d / 2,
    height: k.h,
  })
}

for (const v of VENDING_MACHINES) {
  platformAmenitiesFixtures.push({
    y: v.y,
    x0: v.x - v.w / 2,
    x1: v.x + v.w / 2,
    z0: v.z - v.d / 2,
    z1: v.z + v.d / 2,
    height: v.h,
  })
}

platformAmenitiesFixtures.push({
  y: KITTE_RED_POSTBOX.y,
  x0: KITTE_RED_POSTBOX.x - KITTE_RED_POSTBOX.w / 2,
  x1: KITTE_RED_POSTBOX.x + KITTE_RED_POSTBOX.w / 2,
  z0: KITTE_RED_POSTBOX.z - KITTE_RED_POSTBOX.d / 2,
  z1: KITTE_RED_POSTBOX.z + KITTE_RED_POSTBOX.d / 2,
  height: KITTE_RED_POSTBOX.h,
})

for (const t of WAYFINDING_TOTEMS) {
  const alongZ = Math.abs(Math.sin(t.yaw)) > 0.5
  const hw = alongZ ? 0.24 : 0.52
  const hd = alongZ ? 0.52 : 0.24
  platformAmenitiesFixtures.push({
    y: t.y,
    x0: t.x - hw,
    x1: t.x + hw,
    z0: t.z - hd,
    z1: t.z + hd,
    height: 2.28,
  })
}

function place(
  id: string,
  y: number,
  x: number,
  z: number,
  kind: Place['kind'],
  zh: string,
  en: string,
  jp: string,
  infoZh: string,
  infoEn: string,
): Place {
  return {
    id,
    x,
    y,
    z,
    kind,
    jp,
    name: { 'zh-CN': zh, en },
    info: { 'zh-CN': infoZh, en: infoEn },
  }
}

export const platformAmenitiesPlaces: Place[] = [
  place(
    'shinkansenWaitingRoom14',
    6,
    136.8,
    -46,
    'rail',
    '东海道新干线 14・15 番线空调候车室',
    'Tokaido Shinkansen 14-15 Platform Waiting Room',
    '東海道新幹線 14・15番線 待合室',
    '位于东海道新干线 14・15 番线站台中央的全通透玻璃空调候车室，内设暖木座椅，毗邻 DELICA STATION 驿便亭与 acure 智能贩卖机。',
    'Climate-controlled glazed waiting pavilion on Tokaido Shinkansen Platform 14-15 with warm oak benches beside DELICA STATION ekiben kiosks.',
  ),
  place(
    'tohokuWaitingRoom20',
    6,
    100.8,
    -46,
    'rail',
    '东北・北海道新干线 20・21 番线空调候车室',
    'Tohoku Shinkansen 20-21 Platform Waiting Room',
    '東北・北海道新幹線 20・21番線 待合室',
    'JR 东日本 20・21 番线新干线站台候车室，可透过玻璃近距离观赏 E5 隼号与 E7 浅间号进出站台。',
    'Glazed JR East Shinkansen waiting pavilion on Platform 20-21 offering close-up views of E5 Hayabusa and E7 trains.',
  ),
  place(
    'kitteHeritagePostbox',
    0,
    -63.5,
    112,
    'view',
    '旧东京中央邮局・复古红色圆筒邮筒',
    'Former Tokyo Central Post Office Red Postbox',
    '旧東京中央郵便局・丸型郵便ポスト',
    '矗立于 1931 年旧东京中央邮局（KITTE 丸之内）正门外的经典日式朱红铸铁圆筒邮筒与丸之内南口导览柱。',
    'Classic Japanese vermilion cast-iron cylindrical postbox standing outside the 1931 Former Tokyo Central Post Office (KITTE Marunouchi).',
  ),
]
