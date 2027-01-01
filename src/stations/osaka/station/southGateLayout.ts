import { localPoint, orientedRect, type Point } from '../../../core/world.ts'
import { curtain, floorplan } from '../../../kit/floorplan.ts'
import { shops } from '../districts/interiors/retailRows.ts'
import { stationLeases } from './stationLeases.ts'
import { centralSouthDoorOpening } from './centralSouthDoorLayout.ts'
import { southExitPin, steps70, steps71 } from './southPlazaLayout.ts'
import { localMinutes } from '../rail/rail.ts'
import { prayerLanding } from './southCornerStairs.ts'

export const south = floorplan()
const g = south.at(),
  origin = { x: 0, z: 0, yaw: 0 }
const { building, fronts: southEdges } = curtain(south)
const { row, rows: daimaruRows } = shops(south)
export { southEdges, daimaruRows }

// The exterior line of w161450829 is the canopy, not the 1F glazing.
// The central door is recessed to z=96.5 beneath the projecting front.
export const envelope: Point[] = [
  [-63.9, 121.6],
  [42.3, 121.7],
  [46.7, 121.5],
  [50.1, 120.5],
  [53.2, 118.9],
  [56.5, 116.6],
  [58.4, 113.8],
  [60, 110.1],
  [60.2, 106.1],
  [59.4, 96.4],
  [58.3, 95.5],
  [58.3, 90.5],
  [60.6, 86.4],
  [60.8, 59],
  [42.2, 59.3],
  [42.2, 61],
  [-63.4, 61.1],
  [-63.1, 95.7],
  [-64, 95.7],
]
export const doors: Point[] = [
  [-59, 61.9],
  [54, 61.9],
  [54, 94.61],
  [48.7, 100.13],
  [24.64, 100.13],
  [24.64, steps71.z0 - 0.12],
  [7.06, steps71.z0 - 0.12],
  [7.06, centralSouthDoorOpening.z],
  [-18.4, centralSouthDoorOpening.z],
  [-18.4, steps70.z0 - 0.12],
  [-23.32, steps70.z0 - 0.12],
  [-23.32, 103.83],
  [-59.08, 103.83],
]
const { x: centralX, outerHinge: outer, z: threshold } = centralSouthDoorOpening
export const southExitAisle = {
  area: { x0: centralX - outer, x1: centralX + outer, z0: doors[0][1], z1: threshold, y: 0 },
  pin: southExitPin,
}
export const upper: Point[] = [
  [-63.81, 61.22],
  [-5.12, 61.22],
  [-5.12, 74],
  [5.09, 74],
  [5.09, 61.22],
  [55.4, 61.22],
  [55.4, 96.4],
  [55.61, 109.81],
  [53.8, 119.24],
  [48.2, 121.07],
  [-63.9, 121.6],
]
const westThreshold = { z: 78.5, width: 6.11 }
building(origin, doors, 0, [
  [0, -7.4, 24.37],
  [0, 13.86, 12.8],
  [0, -50.5, 7.16],
  [0, 43.2, 7.93],
  [1, 86.38, 5.22],
  [3, 40.3, 5.32],
  [7, centralSouthDoorOpening.x, centralSouthDoorOpening.width],
  [11, -35.34, 8.16],
  [12, westThreshold.z, westThreshold.width],
])
// Keep the actual (slightly skew) facade normal for the sliding tracks.
export const granviaWest = southEdges.find(p => p.open && p.z === westThreshold.z)!
building(origin, upper, 6, [
  [2, 0, 10.21],
  [7, 115.01, 8.47],
  [9, (prayerLanding.x0 + prayerLanding.x1) / 2, prayerLanding.x1 - prayerLanding.x0],
  [10, 113.6, 8.24],
])
// Both glazed perimeters rise to the transom, not the default 2.4 m.
for (const pane of south.fixtures) pane.height = 4.63
export const westArcade = [65.72, 70.91, 86.53, 93.26, 100.24].map(z =>
  ({ x: -59.244, z, width: 0.48, depth: 0.78, height: 4.62 }))
for (const p of westArcade) g.block(0, p.x, p.z, p.width, p.depth, 0, p.height)
g.polygon(0, envelope, 'square')
g.floor(0, -64.3, 114.2, 58.1, 138, 'square')
g.passage(
  0,
  [
    [-69, 114.7],
    [-37.3, 114.2],
    [-5.8, 110.9],
    [44.4, 111.5],
    [61.9, 110.2],
  ],
  8.94,
)
g.passage(
  0,
  [
    [-61.45, 60.77],
    [-61.5, 103.7],
    [-61.6, 116.3],
  ],
  7.62,
)
g.passage(
  0,
  [
    [-5.5, 96.5],
    [-5.8, 121.9],
    [-6, 138.2],
  ],
  14,
)
g.passage(
  0,
  [
    [-107.1, 131.77],
    [-66, 130.68],
    [-35.8, 124.35],
    [-6, 123.9],
    [30, 127.4],
    [58, 125.51],
  ],
  9.92,
)
g.passage(
  0,
  [
    [60, 110.1],
    [44.4, 111.5],
    [43, 126.1],
    [30, 127.4],
  ],
  7.91,
)
// North ends of w330561971/2. The tactile spine at -6 ends in the
// plaza; it is not a third painted crossing.
export const hanshinApproaches = [{ x: -20.6, z: 138.2 }, { x: 8, z: 138.2 }]
const [westApproach, eastApproach] = hanshinApproaches
g.passage(0, [[8, 124.11], [eastApproach.x, eastApproach.z]], 10)
g.passage(0, [[-20.4, 123.5], [westApproach.x, westApproach.z]], 9.6)
g.passage(
  0,
  [
    [-66, 130.5],
    [-69.7, 138.2],
    [-22, 138.3],
    [7.8, 138.2],
    [56, 136.1],
    [83.2, 132.2],
  ],
  11.71,
)
g.passage(
  6,
  [
    [54.6, 110.35],
    [56.5, 116.6],
    [61.3, 118.4],
    [75.1, 118.2],
  ],
  7.41,
  'footbridge',
)
export const skyway: Point[] = [
  [-198.42, 101.21],
  [-193.9, 101.2],
  [-110.4, 101.5],
  [-63.9, 113.6],
  [-55, 114.1],
]
g.passage(6, skyway, 6.62, 'footbridge')
export const skyPosts: { x: number; z: number; yaw: number }[] = []
for (let i = 1; i < skyway.length; i++) {
  const [x, z] = skyway[i - 1],
    [X, Z] = skyway[i]
  const yaw = Math.atan2(X - x, Z - z),
    len = Math.hypot(X - x, Z - z),
    n = Math.ceil(len / 4.51)
  for (let j = 0; j < n; j++)
    for (const d of [-1, 1]) {
      const [a, c] = localPoint(x, z, yaw, d * 3.083, (len * (j + 0.5)) / n)
      g.block(6, a, c, 0.121, 0.17, yaw)
      skyPosts.push({ x: a, z: c, yaw })
    }
}
g.block(6, -187.405, 98, 15.81, 0.19)
g.passage(
  6,
  [
    [-198.42, 101.21],
    [-198.42, 93],
  ],
  5.73,
  'footbridge',
)
g.passage(
  0,
  [
    [54, 86.36],
    [58.8, 88.9],
    [58.5, 107.2],
  ],
  6.88,
)
g.stairs(0, 58.8, 88.9, 58.5, 107.2, 1.51)
g.passage(
  6,
  [
    [58.5, 107.2],
    [58.54, 112.1],
    [56.5, 116.6],
  ],
  5.68,
  'footbridge',
)
g.passage(
  -6,
  [
    [49.6, 141.5],
    [50.9, 126.4],
    [41.1, 126.14],
  ],
  5.7,
  'subway',
)
g.stairs(-6, 50.9, 126.4, 41.1, 126.14, 1.33)

export const waterFrame = { x: 18.1, z: 100.75, width: 6.5, height: 3.9 }
export const waterBacking = { x0: 12.85, x1: steps71.r.to.x, z: 100.167 }
export const waterOn = (time: number) => localMinutes(time) >= 6 * 60
g.block(0, waterFrame.x, waterFrame.z, 6.54, 1.251)
g.block(0, (waterBacking.x0 + waterBacking.x1)/2, waterBacking.z, waterBacking.x1 - waterBacking.x0, 0.16, 0, 4.7)
g.pin(
  0,
  waterFrame.x,
  107.91,
  'waterClock',
  'view',
  '水之时钟',
  'Water Clock',
  '水の時計',
  '位于南侧出口以东的墙面上。落下的水线在深色画框中排成时间和图案。',
  'Mounted east of the south exit, the falling water draws the time and changing motifs inside a broad metal frame.',
)
g.pin(
  0,
  -35.3,
  106.82,
  'granvia',
  'mall',
  '大阪格兰比亚大酒店入口',
  'Hotel Granvia Osaka Entrance',
  'ホテルグランヴィア大阪  1階入口',
  '中央南口西侧，沿有顶广场可以走到大丸和樱桥口。',
  'The street-level entrance west of the Central South Exit. The covered plaza continues to Daimaru and Sakurabashi.',
)
// The entrance faces the covered west bay. The pebble roof is below
// the 2F parapet. Registration is on the 3F bridge, not behind this door.
export const prayer = { x:-53.9, z:121.78, yaw: Math.PI, w:9.12, d:3.99, h:4.65 }
g.block(0,prayer.x,prayer.z+prayer.d/2,prayer.w,prayer.d,0,prayer.h)
const prayerStep = prayer.z-1.63
g.pin(0,prayer.x,prayerStep,'southPrayer','rail',
  '南门广场祈祷室（门外）','South Gate Plaza Prayer Room (entrance)','南ゲート広場 祈祷室',
  '南门广场西端，格兰比亚酒店一侧。3F 综合问讯处 17:30 停止受理，祈祷室 18:00 关闭。门上方的屋顶以黑白石子拼出南门标志。',
  'At the west end of the plaza by Hotel Granvia. Registration at the 3F information desk ends at 17:30. The room closes at 18:00. Black and white pebbles form the South Gate emblem on its roof.',
  {arrival:[orientedRect(0,prayer.x,prayerStep,4.3,2.35,0)],aliases:['礼拜室','礼拝室','Prayer space','祈禱室']})

// 12 x 7.8 m grid and 1.5 m stone-clad columns from the south plaza
// event plan. Keep the line of w555438802 between the two centre rows.
export const forepillars: Point[] = []
for (const x of [-59.9, -47.9, -23.9, 12.1, 24.1, 36.1, 48.1]) {
  for (const z of [105.15, 112.95, 120.75]) {
    if ((x > 47 && z > 117) || (x < -59 && z < 118) || (x > 11 && x < 13 && z === 120.75)) continue
    g.block(0, x, z, 1.5, 1.5, 0, 5.07)
    forepillars.push([x, z])
  }
}
export const arcPillars: Point[] = [
  [-55, 71.8],
  [-43, 71.8],
  [-18.47, 71.8],
  [5.28, 71.8],
  [-43, 91.66],
  [-18.47, 91.66],
  [5.28, 91.66],
  [43.68, 91.66],
  [50.73, 71.8],
]
for (const [x, z] of arcPillars) for (const y of [0, 6]) g.block(y, x, z, 0.91, 0.91, 0, y === 0 ? 6 : 5.06)
export const beds = [
  [-89.7, 120.66, 13.94, 2.72],
  [-77.23, 120.6, 7.41, 2.69],
  [-83.4, 127.23, 27.83, 1.47],
  [48.21, 121.78, 10.4, 1.75],
  [-48, 131.15, 11.41, 1.87],
  [32.27, 121.18, 6.07, 1.24],
]
for (const [x, z, w, d] of beds) g.block(0, x, z, w, d)
// The two road spans bear on the verges. The one in the middle of
// the taxi loop gets a raised, non-walkable island, not a new shortcut.
function bearing(x: number): Point {
  const i = skyway.findIndex(p => p[0] >= x)
  const [a, b] = skyway[i - 1], [c, d] = skyway[i]
  return [x, b + (d - b) * (x - a) / (c - a)]
}
export const taxiBearing = bearing(-89.56)
export const bearingIsland = g.block(0, ...taxiBearing, 3.31, 2.52, 0, 0.24)
export const roofPiers = [bearing(-174.1), bearing(-139.12), bearing(-115.46), taxiBearing, bearing(-70.34)]
for (const [x, z] of roofPiers) g.block(0, x, z, 1.39, 1.23, 0, 5.44)

const watches = stationLeases.southTimepieces.stores
const cosmetics = stationLeases.southCosmetics.stores
// The watch salon is split across the central free passage: Rolex east,
// Omega and Cartier west. 2F has cosmetics rather than another watch row.
row(origin, 0, 30.24, 72.8, 19.83, 0, 9.82, [watches[0]], 4.61)
row(origin, 0, 43.72, 83.47, 15.89, -Math.PI / 2, 6.83, [watches[2], watches[3]], 4.73)
row(origin, 0, 22.4, 91.98, 20.39, Math.PI, 5.29, [watches[5]], 4.63)
row(origin, 0, -27.41, 72.86, 17.4, 0, 9.87, [watches[4]], 4.58)
row(origin, 0, -25.31, 91.94, 11.7, Math.PI, 9.29, [watches[1]], 4.78)
g.block(0, -52.645, 90.31, 11.75, 14.28)
g.lane(0, -35.3, 112.05, -35.3, 88.47, 5)
g.lane(0, -45.41, 89.25, -35.61, 89.25, 3)
row(origin, 6, -34.15, 82.24, 39.89, 0, 8.66, cosmetics.slice(0, 5), 4.76)
row(origin, 6, 36.8, 81.35, 30.4, 0, 12.91, cosmetics.slice(5, 8), 4.81)
row(origin, 6, 21.65, 95.86, 31.6, Math.PI, 7.91, cosmetics.slice(8), 4.84)
row(
  origin,
  6,
  -28.07,
  95.61,
  28.16,
  Math.PI,
  8.08,
  [
    ['Guerlain', 'perfume'],
    ['コスメデコルテ', 'perfume'],
    ['ESTÉE LAUDER', 'perfume'],
    ['Clé de Peau Beauté', 'perfume'],
  ],
  4.93,
)
row(origin, 6, -51.84, 104.1, 13.96, 0, 5.12, [['STARBUCKS COFFEE', 'coffee', '#18513d']], 4.83)

export const beautyIslands: Point[] = [
  [-27.13, 91.12],
  [-40.13, 91.12],
  [23.41, 90.3],
  [37.17, 90.3],
  [46.71, 90.3],
]
for (const [x, z] of beautyIslands) g.block(6, x, z, 6.77, 1.96)
export const watchIslands: Point[] = [
  [-26.71, 83.15],
  [-37.9, 83.18],
  [24.1, 83.16],
  [35.34, 83.16],
]
for (const [x, z] of watchIslands) g.block(0, x, z, 6.38, 1.89)
g.lane(0, -5.76, 85, -5.76, 133, 12)
g.lane(0, 7.2, 63.0, 7.2, 95.8, 8)
g.lane(0, -54.47, 110.86, 57.4, 111.4, 18)
g.lane(0, -22.41, 123.9, -21.07, 138.87, 7)
g.lane(0, -57.47, 78.97, 42.0, 79, 10)
g.lane(6, 1, 83, 1, 116.45, 13)
g.lane(6, -54.1, 86.43, 49, 86.27, 15)
g.lane(6, -56, 110.8, -3.5, 110.8, 6)
g.lane(6, 1.5, 110.8, 15.0, 110.8, 3)
g.lane(6, 20.5, 114.5, 53.0, 114.5, 5)
g.lane(6, -191.34, 101.21, -111, 101.41, 10)
g.lane(6, -110.73, 101.43, -66.31, 112.49, 6)
