import { footprint, localPoint, type Point } from '../../../../core/world.ts'
import { floorplan, curtain } from '../../../../kit/floorplan.ts'
import { shops } from '../interiors/retailRows.ts'
import { stationLeases } from '../../station/stationLeases.ts'
import { fountainBoySpec } from '../../station/westGateLayout.ts'

export const ino = floorplan()
const origin = { x: 0, z: 0, yaw: 0 }
const p = ino.at()
const { building, fronts: inoFronts } = curtain(ino)
const { row, rows: coffee } = shops(ino)
export { inoFronts, coffee }

// PLATEAU 4fbf020a and the 1F/2F plans in Osaka Prefecture's Inogate
// presentation. The north wall is oblique; the former platform is not.
export const inogateRing: Point[] = [
  [-305.67, -72.39],
  [-185.44, -85.23],
  [-181.27, -85.3],
  [-181.41, -61.17],
  [-183.76, -61.16],
  [-183.76, -57.73],
  [-198.77, -57.73],
  [-198.76, -51.99],
  [-292.98, -51.96],
  [-292.98, -52.37],
  [-308.59, -52.29],
  [-308.68, -70.5],
  [-305.68, -70.51],
]
export const liftFronts = [
  { x: -245.89, y: 0, z: -71.032, count: 3 },
  { x: -219.6, y: 6, z: -63.61, count: 3 },
]
for (const { x, y, z, count } of liftFronts) p.block(y, x, z - 0.12, 2.94 * count, 0.282)
export const northLine = (x: number) => -72.39 - ((x + 305.67) * 12.84) / 120.23

// Water Walk: the station portico and a public lift lobby flank the doors.
// The striped service wall west of the entrance is not another mall.
p.polygon(0, inogateRing, 'gallery')
p.floor(0, -240, -60.03, -227, -45.2, 'gallery')
p.passage(
  0,
  [
    [-298.65, -76.52],
    [-274, -79.18],
    [-248, -81.68],
    [-226, -81.55],
  ],
  5.37,
)
p.passage(
  0,
  [
    [-234.4, -49.61],
    [-227.88, -48.7],
    [-211.36, -44.09],
  ],
  8.71,
  'gallery',
)
export const serviceRing: Point[] = [
  [-305.67, -72.39],
  [-253.47, northLine(-253.47)],
  [-253.47, -52.13],
  [-292.98, -52.13],
  [-308.59, -52.29],
  [-308.68, -70.5],
]
ino.fixtures.push(footprint(0, serviceRing))
// 1F cores: the former east-center solid core [-225.03, -71.9, -211.45, -54.35]
// is carved into perimeter solids leaving an open walkable ribbed-stone 1F
// Shuttle EV Hall (x in [-225.03, -214.0] x z in [-68.90, -63.61]) that opens
// WEST (z in [-68.6, -64.4]) into the Exit A foyer and NORTH (x in [-223.8, -215.4])
// onto 1F Water Walk, serving the 1F-2F-6F EV3-EV6 shuttle bank at (-219.60, -62.28).
export const shuttleHall1f = {
  x0: -225.03,
  x1: -214.0,
  z0: -68.9,
  z1: -63.61,
  northX0: -223.8,
  northX1: -215.4,
  westZ0: -68.6,
  westZ1: -64.4,
} as const
export const shuttleCore1f: readonly [number, number, number, number][] = [
  [-225.03, -63.61, -211.45, -54.35], // south core behind EV3-EV6 shafts
  [-214.0, -68.9, -211.45, -63.61], // east flank wall of 1F EV vestibule
  [-215.4, -71.9, -211.45, -68.9], // north-east archway pier
  [-225.03, -71.9, -223.8, -68.9], // north-west archway pier (meets lobbyDoors)
  [-225.03, -64.4, -224.85, -63.61], // west portal south glazed sidelight (6F sign)
  [-225.03, -68.9, -224.85, -68.6], // west portal north jamb return
]
export const cores1 = [
  [-253.47, -70.93, -238.87, -52.12],
  [-210.61, -71.83, -202.08, -61.41],
  [-200.79, -72.15, -191.79, -61.4],
]
for (const [x, z, X, Z] of [...cores1, ...shuttleCore1f]) p.block(0, (x + X) / 2, (z + Z) / 2, X - x, Z - z)
export const glassDisc = { ...fountainBoySpec, diameter: fountainBoySpec.discDiameter }
const sphereWidth = 2 * glassDisc.sphereRadius
p.block(0, glassDisc.x, glassDisc.z, sphereWidth + 0.08, sphereWidth + 0.08, 0, sphereWidth)
export const pillars1: Point[] = []
for (const x of [-248.4, -240.1, -232.6, -225.6, -219.8, -214, -208.1, -202.34, -196.1, -189.47]) {
  const z = northLine(x) + 1.46
  // Keep the clear space down the middle of the mapped public arcade.
  if (x > -215 && x < -209) continue
  pillars1.push([x, z])
  p.block(0, x, z, 0.77, 0.77)
}
// West Art Project: six double-sided column displays, a light well between
// public levels, and two pieces along the second floor pedestrian gallery.
export const artPillars: Point[] = [-43.4, -36.8, -30.2, -23.6, 16.1, 22.7].map((z) => [-215, z])
for (const [x, z] of artPillars) p.block(0, x, z, 1.892, 1.914)
export const artVoid: Point[] = [
  [-231.7, -68.03],
  [-225.08, -68.03],
  [-225.08, -63.94],
  [-231.7, -63.94],
]
ino.fixtures.push(footprint(6, artVoid))
export const portrait = { x: -202.63, z: -76.36 }
export const timeSigns = { x: -207.28, z: -62.82 }
p.block(6, portrait.x, portrait.z, 1.27, 1.27)
p.block(6, timeSigns.x, timeSigns.z, 2.456, 1.086)

export const lobbyDoors = [
  [-238.87, -236.78],
  [-231.86, -231.18],
  [-226.14, -225.03],
]
for (const [x, X] of lobbyDoors) p.block(0, (x + X) / 2, -69.05, X - x, 0.214)
p.stairs(0, -234.32, -55.32, -234.32, -66.71, 1.845, true)
p.pin(
  0,
  -229.51,
  -71.22,
  'westArt',
  'view',
  '西口彩色玻璃',
  'West Gate Stained Glass',
  'イノゲート大阪  水の路',
  '西口检票口北侧的门廊。圆形彩窗旁的玻璃门通向二层扶梯和电梯厅。',
  'The portico north of the JR West Gate. Beside the round glass installation, the doors lead to the 2F escalators and lift halls.',
)
p.lane(0, -247, -74.62, -191.64, -78.22, 9)
p.lane(0, -228.56, -74.4, -228.56, -43.5, 6)

// Colour Walk on 2F. Sarutahiko occupies 201 at the east end. The
// operator lists 202 as vacant; keep the shutter, not a fictitious tenant.
building(origin, inogateRing, 6, [
  [0, -298.7, 8.4],
  [2, -69.32, 8.31],
])
export const cores2 = [
  [-305.47, -63.45, -259.89, -52.68],
  [-230.65, -63.49, -211.25, -52.34],
  [-201.05, -63.81, -184.15, -58.21],
  [-273.29, -66.71, -264.77, -63.37],
  [-253.56, -63.45, -238.6, -52.68],
  [-259.89, -60.15, -253.56, -52.68],
]
for (const [x, z, X, Z] of cores2) p.block(6, (x + X) / 2, (z + Z) / 2, X - x, Z - z)
row(origin, 6, -192.45, -77.68, 12.7, 0, 5.76, stationLeases.barchica.stores, 5.03, ['coffee'])
export const posts2: Point[] = []
for (const x of [-267.82, -260.13, -251.56, -243.28, -237.16, -231.86, -225.71, -218.15, -211.71, -205.29]) {
  const z = northLine(x) + 1.18
  posts2.push([x, z])
  p.block(6, x, z, 0.717, 0.717)
}
export const seatBeds = [
  [-209.16, -65.88, 2.31, 2.13],
  [-205.62, -72.84, 2.31, 2.09],
  [-272.78, -74.32, 5.13, 1.31],
  [-221.63, -78.71, 9.03, 1.14],
  [-285.58, -73.14, 8.13, 1.12],
]
for (const [x, z, w, d] of seatBeds) p.block(6, x, z, w, d)
p.stairs(6, -216.11, -70.37, -228.61, -70.37, 1.87, true)
p.lane(6, -183.77, -68.09, -212.85, -68.09, 6)
p.lane(6, -202.18, -75.62, -235.26, -75.62, 6)
p.lane(6, -234.1, -69.86, -243.4, -69.86, 3)
p.lane(6, -248.4, -69.86, -294.0, -69.86, 10)

// Wind Garden follows w1347368421. Keep a covered lane, a planted
// outdoor lane and the separate landing at the western end of LUCUA.
export const windJunction: Point = [-128.21, -72.32]
export const windPath: Point[] = [
  [-180.88, -69.4],
  [-141.7, -69.2],
  [-131.22, -68.7],
  [-131.22, windJunction[1]],
  windJunction,
  [-125.41, -76.7],
  [-125.41, -85.1],
  [-129.7, -87.4],
]
export const windBeds = [
  [-172.14, -64.13, 9.1, 1.53],
  [-155, -64.04, 14.68, 1.53],
  [-132.23, -79.52, 3.16, 6.49],
  [-135.12, -65.37, 9.45, 1.31],
]
p.polygon(
  6,
  [
    [-181.86, -77.49],
    [-141.7, -77.31],
    [-141.7, -61.59],
    [-181.86, -61.79],
  ],
  'footbridge',
)
export const windLanding = { north: -89.22, south: -62.05 }
p.polygon(
  6,
  [
    [-142.13, windLanding.north],
    [-119.67, windLanding.north],
    [-119.67, windLanding.south],
    [-142.13, windLanding.south],
  ],
  'footbridge',
)
for (const [x, z, width, depth] of windBeds) p.block(6, x, z, width, depth)
export const canopyPosts: Point[] = []
for (let i = 0; i <= 9; i++) {
  for (const d of [-1, 1]) {
    const [x, z] = localPoint(-180.5, -69.4, -0.005, 4.7 * i, 2.91 * d)
    if (i === 9) continue
    canopyPosts.push([x, z])
    p.block(6, x, z, 0.22, 0.224)
  }
}
p.pin(
  6,
  -163.8,
  -69.31,
  'windGarden',
  'view',
  '风向之庭',
  'Wind Garden',
  'イノゲート大阪  風向の庭',
  '利用旧铁路高架桥改造的步道。东端连接 LUCUA 1100，向西穿过玻璃门是 INOGATE 大阪二层。',
  'A walkway on the former railway bridge. LUCUA 1100 is east and the glass doors to Inogate Osaka are west.',
)
p.lane(6, -178.6, -69.1, -140.7, -69.1, 8)
p.lane(6, -125.23, -83.91, -125.23, -73.3, 4)
