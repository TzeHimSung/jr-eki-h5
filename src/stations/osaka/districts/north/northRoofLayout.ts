import { type Point, type Seat } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import { chair } from '../../../../kit/seating.ts'

export const northRoof = floorplan()
const g = northRoof.at()
export const flightX = -13.57
export const escalatorSigns: Point[] = [
  [18, -56.45],
  [26, -74.68],
]
for (const [y, z] of escalatorSigns) g.block(y, flightX - 2.26, z, 0.283, 0.287)
export const stoneClock = { x: 8.68, z: -110.46 }
export const roseClock = { x: -59.76, z: -96.13 }
export const gardenBed = { x: 4.84, z: -112.16, w: 33.74, d: 4.84 }
export const terraceSeats: Point[] = [
  [-74.35, -112.73],
  [-65.31, -112.73],
  [-56.27, -112.73],
]
export const deckPlanters: Point[] = [
  [-80.28, -104.25],
  [-69.57, -104.25],
  [-56.36, -107.61],
  [-46.12, -114.47],
]
export const windPool = { x: -45.91, z: -109.24, w: 6.713, d: 5.12 }
export const windMonument = { x: -36.02, z: -104.68, w: 4.38 }
export const windLamps: Point[] = [
  [-83, -98.8],
  [-80.4, -98.8],
  [-38.81, -98.8],
  [-33.6, -98.8],
]

export type KazeEastMastBench = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly yaw: number
  readonly standZ: number
  readonly mast: boolean
}

// 11F Kaze-no-Hiroba east forecourt silver banner-masts with timber bench bases
// (matching 11f_kaze_plaza_osc_02.jpg & 03.jpg), flanking the Cinema doorway
// (x∈[-1.2, 8.0], z=-86.4) and keeping >= 2.0 m clear of the z=-91.21 crowd lane.
export const kazeEastMastBenches: readonly KazeEastMastBench[] = [
  // South Cinema promenade banner-mast benches (facing north -Z into forecourt)
  { id: 'south-1', x: -27.5, z: -87.55, w: 2.5, d: 0.86, yaw: Math.PI, standZ: -88.65, mast: true },
  { id: 'south-2', x: -20.0, z: -87.55, w: 2.5, d: 0.86, yaw: Math.PI, standZ: -88.65, mast: true },
  { id: 'south-3', x: -12.5, z: -87.55, w: 2.5, d: 0.86, yaw: Math.PI, standZ: -88.65, mast: true },
  { id: 'south-4', x: -5.0, z: -87.55, w: 2.5, d: 0.86, yaw: Math.PI, standZ: -88.65, mast: true },
  { id: 'south-5', x: 12.2, z: -87.55, w: 2.5, d: 0.86, yaw: Math.PI, standZ: -88.65, mast: true },
  // North overlook promenade timber benches + banner-masts (facing south +Z into forecourt)
  { id: 'north-1', x: -24.5, z: -96.4, w: 2.8, d: 0.92, yaw: 0, standZ: -95.25, mast: true },
  { id: 'north-2', x: -13.5, z: -96.4, w: 2.8, d: 0.92, yaw: 0, standZ: -95.25, mast: true },
  { id: 'north-3', x: -2.5, z: -96.4, w: 2.8, d: 0.92, yaw: 0, standZ: -95.25, mast: true },
  { id: 'north-4', x: 8.5, z: -96.4, w: 2.8, d: 0.92, yaw: 0, standZ: -95.25, mast: true },
] as const

// The deck is a horseshoe around the visible double-height opening.
// Keep the inclined sides of the handrail on the opening side.
export const northApron: Point[] = [
  [-26, -72],
  [19, -72],
  [19, -41.5],
  [11.14, -41.5],
]
for (let i = 0; i <= 32; i++) {
  const a = (Math.PI * i) / 32
  northApron.push([11.14 * Math.cos(a), -55 - 9.54 * Math.sin(a)])
}
northApron.push([-11.14, -41.5], [-26, -41.5])
g.polygon(18, northApron, 'gallery')
g.floor(18, 17.7, -76.0, 19.86, -68.5, 'gallery')
g.block(18, 15.85, -76.5, 3.9, 9.5)
g.stairs(18, flightX, -58, flightX, -71.24, 1.79, 'pair', 8)
g.lane(18, -14.47, -40.8, -14.65, -56.31, 6)
g.lane(18, 14.55, -39, 14.55, -67.84, 8)
g.lane(18, 11.43, -67.87, -19.02, -67.87, 7)

// The east end turns around the observation lift before reaching LUCUA.
g.floor(26, -26.57, -76, 13.83, -71.24)
g.floor(26, 6.5, -72.32, 13.85, -65.43)
g.floor(26, 10.52, -71.39, 31.23, -65.43)
g.floor(26, -42.89, -84.47, -26.42, -62.17)
g.floor(26, 19.47, -78.32, 34.71, -58.66)
g.floor(26, 17.7, -76.0, 20.4, -70.6, 'gallery')
g.block(26, 15.85, -76.5, 3.9, 9.5)
g.stairs(26, flightX, -76, flightX, -98.8, 1.79, 'pair', 13)
g.pin(
  26,
  -4.8,
  -73.78,
  'gateGallery',
  'view',
  '北楼七层连廊',
  'North Gate 7F Gallery',
  'ノースゲートビルディング 7F アトリウム連絡通路',
  '跨过中庭的连廊，连接 LUCUA 和 LUCUA 1100。西侧有从 5F 换到 10F 的长扶梯。',
  'This gallery crosses the atrium between LUCUA and LUCUA 1100. Change here from the fifth-floor escalator to the long ride up to 10F.',
)
g.lane(26, -36.33, -73.52, 10.53, -73.52, 10)
g.lane(26, 8.29, -68.47, 27.45, -68.47, 5)

// The northern edges follow PLATEAU bldg_a7a0f325 roof faces 98 and
// 11/33/34. Heights are in the same normalized section as Toki Plaza.
export const diningEdge: Point[] = [
  [-120, -104],
  [-20.93, -104],
  [-20.93, -99.73],
  [29.21, -99.73],
  [29.21, -105.92],
  [40.95, -105.92],
  [40.95, -83.2],
  [116.16, -83.2],
  [116.16, -51.98],
  [-120, -51.98],
]
g.polygon(39, diningEdge, 'gallery')
g.block(39, 15.85, -76.5, 3.9, 9.5)
g.floor(39, -20.93, -114.71, 29.21, -99, 'roofGarden')
g.floor(39, -34.73, -113.42, -18.91, -106.11, 'roofGarden')
g.stairs(39, -21.55, -109.11, -33.31, -109.11, 1.84, 'pair')
g.stairs(39, -76.23, -90.81, -76.23, -78.63, 1.77, 'pair')
g.stairs(39, 1, -63.6, 1, -76.2, 1.92, 'pair')
g.block(39, gardenBed.x, gardenBed.z, gardenBed.w, gardenBed.d)
for (const x of [-9.12, 0.15, 10.36, 19.63]) g.block(39, x, -109.48, 2.691, 0.68)
g.pin(
  39,
  4.81,
  -106.47,
  'yawaragi',
  'view',
  '和之庭',
  'Yawaragi Garden',
  '和らぎの庭',
  '在 LUCUA 餐饮层北面，石钟、白砂和修剪成波纹的灌木朝向梅北。西侧扶梯通往风之广场。',
  'A stone clock stands beside raked gravel and wave-shaped shrubs on the Umekita side of LUCUA Dining. The west escalator leads up to Wind Plaza.',
)
g.pin(
  39,
  29.08,
  -61.19,
  'lucuaDining',
  'mall',
  'LUCUA 餐饮层',
  'LUCUA Dining',
  'ルクアダイニング 10F',
  '十层的餐厅从东楼延伸到 LUCUA 1100。中央一组扶梯上去是大阪站城影院。',
  'The tenth-floor dining street stretches across both wings. The central escalators go up to Osaka Station City Cinema.',
)
g.lane(39, -16.4, -106.36, 23.8, -106.36, 11)
// Clear crowd lanes on 10F Yawaragi West Escalator Landing ([-34.7,-18.9]×[-113.4,-106.1])
g.lane(39, -33.2, -109.8, -27.4, -109.8, 3)
g.lane(39, -19.0, -112.4, -19.0, -106.4, 3)

// The lobby connects the lawn on the west with the cinema on the east.
export const windEdge: Point[] = [
  [-86.14, -116.45],
  [-32.08, -116.45],
  [-32.08, -102.15],
  [18.01, -102.15],
  [18.01, -86.4],
  [-31.97, -86.4],
  [-31.97, -95.21],
  [-86.14, -95.21],
]
g.polygon(45, windEdge, 'roofGarden')
g.floor(45, -90.55, -95.59, -31.67, -72.36)
g.block(45, roseClock.x, roseClock.z, 1.43, 0.818)
for (const [x, z] of terraceSeats) g.block(45, x, z, 7.7, 2.79)
for (const [x, z] of deckPlanters) g.block(45, x, z, 4.364, 2.89)
g.block(45, windPool.x, windPool.z, windPool.w, windPool.d)
g.block(45, windMonument.x, windMonument.z, 0.437, windMonument.w)
for (const [x, z] of windLamps) g.block(45, x, z, 0.201, 0.201)
for (const mb of kazeEastMastBenches) g.block(45, mb.x, mb.z, mb.w, mb.d, 0, mb.mast ? 4.5 : 0.48)

const roofOrigin = { x: 0, z: 0, yaw: 0 }
export const kazeEastSeats: Seat[] = kazeEastMastBenches.flatMap((mb) => {
  const seatZ = mb.yaw === 0 ? mb.z + 0.14 : mb.z - 0.14
  return [-0.72, 0.72].map((dx, idx) =>
    chair(
      roofOrigin,
      `kazeEast:${mb.id}:${idx}`,
      45,
      mb.x + dx,
      seatZ,
      mb.yaw,
      0.48,
      mb.x + dx,
      mb.standZ,
    ),
  )
})

g.pin(
  45,
  -52.28,
  -103.51,
  'kaze',
  'view',
  '风之广场',
  'Wind Plaza',
  '風の広場',
  '从这里能眺望梅北广场和 Grand Green。屋顶农园的楼梯在这层，农园在 18:00 关闭。',
  'Look out over Umekita Plaza and Grand Green from the roof garden. The stairs to the rooftop farm start here; the farm closes at 18:00.',
)
g.lane(45, -80.87, -99.44, -31.46, -99.44, 10)
g.lane(45, -69.23, -91.21, 12.15, -91.21, 13)

type Finish = 'windbreak' | 'door' | 'facing' | 'rail' | 'farm' | 'balcony'
export const upperEdges: { x: number; z: number; width: number; y: number; yaw: number; finish: Finish }[] =
  []
function edge(y: number, x: number, z: number, X: number, Z: number, finish: Finish = 'facing') {
  const width = Math.hypot(X - x, Z - z),
    yaw = Math.atan2(z - Z, X - x)
  const u = (x + X) * 0.5,
    v = (z + Z) * 0.5
  upperEdges.push({ x: u, z: v, width, yaw, y, finish })
  if (finish !== 'door') g.block(y, u, v, width, finish === 'facing' ? 0.166 : 0.119, yaw)
}

// Apex of the garden. There are doors straight ahead of the long pair,
// and at the eastern restaurant aisle. The other panes are fixed.
edge(39, -120, -104, -20.93, -104)
edge(39, -20.93, -104, -20.93, -106.11, 'windbreak')
edge(39, -20.93, -113.42, -20.93, -114.71, 'windbreak')
edge(39, -20.93, -114.71, 29.21, -114.71, 'windbreak')
edge(39, 29.21, -114.71, 29.21, -105.92, 'windbreak')
edge(39, 29.21, -105.92, 40.95, -105.92)
edge(39, 40.95, -105.92, 40.95, -83.2)
edge(39, 40.95, -83.2, 116.16, -83.2)
// Split around the 2.8 m wide 10F Carillon elevator hall doorway (z ∈ [-63.3, -60.5]),
// strictly south of the 10F directory board (z ∈ [-66.78, -63.44]) and north of
// エキ ポンテベッキオ (z0 = -60.34).
edge(39, 116.16, -83.2, 116.16, -63.3)
edge(39, 116.16, -60.5, 116.16, -51.98)
edge(39, 116.16, -51.98, -120, -51.98)
edge(39, -120, -51.98, -120, -104)
edge(39, -20.93, -99.73, -17.66, -99.73)
edge(39, -17.66, -99.73, -8.83, -99.73, 'door')
edge(39, -8.83, -99.73, 12.69, -99.73, 'balcony')
edge(39, 12.69, -99.73, 23.48, -99.73, 'door')
edge(39, 23.48, -99.73, 29.21, -99.73, 'balcony')
edge(39, 29.21, -99.73, 29.21, -105.92)
edge(39, -34.73, -106.11, -20.93, -106.11, 'rail')
edge(39, -34.73, -113.42, -20.93, -113.42, 'rail')
edge(39, -34.73, -106.11, -34.73, -113.42, 'facing')

// Atrium-side edges on the 7F crossing. Leave the escalator landing in the atrium,
// the turn beside the glass lift, and both Phase 2 7F retail wings open cleanly.
edge(26, -26.42, -84.47, -26.42, -76)
edge(26, -26.42, -71.24, -26.42, -62.17)
edge(26, 19.47, -58.66, 19.47, -65.43)
// Leave z∈[-76.0, -71.39] open so the 7F observation lift lobby joins LUCUA 7F cleanly.
edge(26, 19.47, -76.0, 19.47, -78.32)
// Behind the glass, stone reveals project into the ends of the 7F gallery (capped at y=29.22 below 8F).
for (const [x, z, Z] of [
  [-26.743, -84.47, -76],
  [-26.743, -71.24, -62.17],
  [19.718, -78.32, -76.0],
  [19.718, -65.43, -62],
])
  g.block(26, x, (z + Z) / 2, x < 0 ? 0.634 : 0.482, Z - z, 0, 3.22)
edge(26, 6.5, -71.24, 6.5, -65.43, 'rail')
edge(26, 6.5, -65.43, 19.47, -65.43, 'rail')
edge(26, 13.85, -71.39, 17.85, -71.39, 'rail')
edge(26, 17.85, -76.0, 19.47, -76.0, 'rail')

// Roof glass and the public doors under the Support Plaza canopy.
// Interrupt the east windbreak at the top of the outdoor escalator.
edge(45, -86.14, -116.45, -32.08, -116.45, 'windbreak')
edge(45, -32.08, -116.45, -32.08, -111.05, 'windbreak')
edge(45, -32.08, -107.17, -32.08, -102.15, 'windbreak')
edge(45, -32.08, -102.15, 18.01, -102.15, 'windbreak')
edge(45, 18.01, -102.15, 18.01, -86.4)
edge(45, -31.67, -86.4, -13.6, -86.4)
edge(45, -90.55, -95.59, -86.14, -95.59)
edge(45, -90.55, -72.36, -90.55, -95.59)
edge(45, -31.67, -72.36, -90.55, -72.36)
edge(45, -31.67, -86.4, -31.67, -72.36)
edge(45, -86.14, -116.45, -86.14, -105.64, 'facing')
edge(45, -86.14, -105.64, -86.14, -100.38, 'farm')
edge(45, -86.14, -100.38, -86.14, -95.56, 'facing')
for (const [lo, hi, open] of [
  [-86.14, -80.63, 0],
  [-80.63, -74.2, 1],
  [-74.2, -68.2, 0],
  [-68.2, -62.2, 1],
  [-62.2, -46.45, 0],
  [-46.45, -40.21, 1],
  [-40.21, -32.08, 0],
])
  edge(45, lo, -95.23, hi, -95.23, open ? 'door' : 'balcony')

// These suspended blades are shared by the rendering and camera sweep.
type Face = readonly [name: string, en: string, arrow: string]
export type Blade = {
  x: number
  y: number
  z: number
  width: number
  yaw: number
  front: Face
  back?: Face
  accent?: string
}
const dining: Face = ['ルクアダイニング', 'LUCUA Dining   10F', '']
export const blades: Blade[] = [
  {
    x: 1.04,
    y: 29.19,
    z: -73.56,
    width: 3.375,
    yaw: Math.PI / 2,
    front: ['ルクア  イーレ', 'LUCUA 1100', '↑'],
    back: ['ルクア', 'LUCUA', '↑'],
    accent: '#e5809d',
  },
  {
    x: 1.01,
    y: 42.26,
    z: -61.79,
    width: 4.62,
    yaw: 0,
    front: ['大阪ステーションシティシネマ', 'OSAKA STATION CITY CINEMA    11F', '↑'],
    back: dining,
  },
  {
    x: -76.23,
    y: 42.19,
    z: -92.28,
    width: 5.114,
    yaw: Math.PI,
    front: ['風の広場 ・ サポートプラザ', 'Wind Plaza   /   Support Plaza    11F', '↑'],
    back: dining,
  },
  {
    x: -92.32,
    y: 42.234,
    z: -68.55,
    width: 4.765,
    yaw: -Math.PI / 2,
    front: ['ルクア イーレ', 'LUCUA 1100', ''],
  },
  {
    x: 31.01,
    y: 42.202,
    z: -65.23,
    width: 5.094,
    yaw: Math.PI / 2,
    front: ['和らぎの庭 ・ シネマ', 'Yawaragi Garden   /   Cinema', '↑'],
    back: ['ルクアダイニング', 'LUCUA Dining', '↑'],
    accent: '#f0d5ae',
  },
  {
    x: -67.54,
    y: 48.101,
    z: -78.007,
    width: 3.764,
    yaw: -Math.PI / 2,
    front: ['コナミスポーツクラブ', 'KONAMI SPORTS CLUB', '↑'],
    back: ['JTB  トラベルゲート', 'JTB Travel Gate', '↑'],
  },
]
