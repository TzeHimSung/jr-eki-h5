import { localPoint, rampPoint, type Point, type Ramp } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import type { SurveySpot } from '../../surveySpots.ts'
import { shops } from '../interiors/retailRows.ts'

export const greenPlace = floorplan()
export const hill = { x: -137.6, z: -209, yaw: 0.817 }
export const foodWing = { x: -190.5, z: -159.8, yaw: 0.48 }
const s = greenPlace.at(),
  n = greenPlace.at(hill),
  f = greenPlace.at(foodWing)
const { rows, row } = shops(greenPlace)
export { rows as greenPlaceRows }

// The deck aligns with w1388246368 then w1347368424. It crosses the
// dual carriageway *east* of the Green Place station entrance.
export const bridge: Point[] = [
  [-129.7, -84],
  [-129.7, -87.4],
  [-128, -108.6],
  [-127.5, -111.6],
  [-163.6, -142.2],
  [-168.8, -148.2],
  [-194.8, -193],
]
s.passage(6, bridge, 7.38, 'footbridge')
s.passage(
  6,
  [
    [-175.2, -133.8],
    [-171.3, -135.9],
    [-165.6, -139.8],
    [-163.6, -142.2],
  ],
  6.52,
  'footbridge',
)
s.passage(
  6,
  [
    [-194.8, -193],
    [-198.9, -190.8],
  ],
  5.8,
  'footbridge',
)
s.stairs(0, -192.8, -123.9, -175.2, -133.8, 1.89)
s.stairs(0, -87.8, -261.4, -103.1, -244.9, 4.04)
n.floor(6, 46.9, -4.16, 50.71, 5.21, 'footbridge')
s.passage(
  0,
  [
    [-101, -242],
    [-87.8, -261.4],
    [-92, -274],
  ],
  11.4,
)
s.lane(6, -129.4, -86.6, -128, -110.1, 5)
s.lane(6, -129.3, -112.9, -164.1, -142.6, 11)
s.lane(6, -168.1, -146.2, -194.8, -193, 11)

// Roofs of w1314389104 and w1371178367. Shops are inset, leaving
// public viewing terraces at the park edge, not a solid PLATEAU block.
export const hillEdge: Point[] = [
  [-33.7, 16.2],
  [-16, 14.18],
  [24.1, 10.28],
  [45.81, 7.89],
  [48.88, 6.92],
  [49.94, 4.83],
  [49.79, 0.58],
  [49.62, -5.44],
  [48.56, -7.73],
  [45.49, -8.96],
  [-1.32, -14.12],
  [-31.14, -17.68],
  [-34, -16.68],
  [-36, -13.21],
  [-38, 10.4],
  [-37, 14.26],
]
export const summit: Point[] = [
  ...hillEdge.slice(0, 3),
  [28.5, 9.55],
  [29.82, 7.32],
  [29.74, 4.06],
  [29.74, -3.39],
  [29.4, -8.19],
  [28.2, -10.84],
  ...hillEdge.slice(10),
]
export const foodEdge: Point[] = [
  [9.39, 22.03],
  [7.61, -22.42],
  [-9.61, -22.25],
  [-11.58, -21.93],
  [-13.71, -20.44],
  [-14.54, -18.84],
  [-16.12, 11.9],
  [-15.62, 14.42],
  [-13.91, 16.55],
  [-11.96, 17.78],
  [-2.51, 19.33],
  [3.88, 19.61],
]
export const aobaEdge: Point[] = [
  [-163.6, -145.5],
  [-147.2, -172.3],
  [-170.9, -201.3],
  [-196.1, -186.3],
  [-175.8, -143.3],
  [-169.6, -139.1],
]
for (const y of [6, 12]) {
  n.polygon(y, y === 6 ? hillEdge : summit, 'footbridge')
  f.polygon(y, foodEdge, 'footbridge')
  s.polygon(y, aobaEdge, 'footbridge')
}
n.stairs(6, 47.64, 0.64, 28.6, 0.66, 3.24)
n.stairs(6, -27.8, 0.25, -40.5, 0.25, 1.676, true)
s.stairs(0, -172.94, -180.2, -164.13, -167, 1.58, true)
s.stairs(0, -178.35, -176.56, -169.54, -163.36, 1.58, true)
export const lowerVoid: Point[] = [
  [-173.13, -179.89],
  [-164.42, -166.82],
  [-169.3, -163.58],
  [-178.04, -176.7],
]
for (const r of greenPlace.ramps.slice(1, 3)) {
  // The first flights have full-depth sitting steps and planters outside
  // the walking stairs. Their low ends cannot be crossed underneath.
  const d = (r.length * 10) / 18
  for (const dir of [-1, 1]) {
    const { x, z } = rampPoint(r, d / 2, dir * (r.w + 0.88))
    s.block(r.from.y, x, z, 1.58, d, Math.atan2(r.dx, r.dz))
  }
}
for (let i = 2; i <= 4; i++) {
  const [x, z] = bridge[i - 1],
    [X, Z] = bridge[i]
  const yaw = Math.atan2(X - x, Z - z),
    length = Math.hypot(X - x, Z - z),
    n = Math.ceil(length / 4.9)
  for (let j = 0; j < n; j++)
    for (const d of [-1, 1]) {
      const [a, c] = localPoint(x, z, yaw, d * 2.48, (length * (j + 0.5)) / n)
      s.block(6, a, c, 0.149, 0.149, yaw)
    }
}
export const lobbyMasts: Point[] = [
  [-167.19, -183.5],
  [-184.8, -170.6],
  [-156.35, -164.63],
  [-175.74, -152.9],
]
for (const [x, z] of lobbyMasts) for (const y of [0, 6, 12]) s.block(y, x, z, 1.36, 1.36)
export const cores: Point[] = [
  [-181.2, -182.1],
  [-157.8, -158.34],
]
export const aobaVoid: Point[] = Array.from({ length: 36 }, (_, i) => {
  const t = (i * Math.PI) / 18
  return [-172 + 8 * Math.cos(t), -168 + 10 * Math.sin(t)]
})
for (const [x, z] of cores) for (const y of [0, 6, 12]) s.block(y, x, z, 3.5, 3.5, 0.545)
n.lane(0, -28, -16.3, 28, -11.1, 9)
n.lane(6, -29, -14.1, 20, -8.65, 8)
n.lane(6, -32, 13.1, 21, 8.14, 7)
n.lane(12, -23, -12.4, 19, -7.47, 6)
n.lane(12, -24, 1, 24, 1, 5)
s.lane(0, -186.2, -189.4, -171.5, -173, 7)
// Clear bidirectional crowd lanes on Umekita Green Place 2F & 3F Food Wing & Aoba Decks
f.lane(6, -4.8, -18.5, -4.8, 16.5, 8)
f.lane(6, -5.0, 0.2, 5.2, 0.2, 4)
f.lane(12, -1.5, -18.5, -1.5, 16.5, 8)
f.lane(12, 3.0, -18.5, 3.0, 16.5, 7)
s.lane(6, -174.0, -191.5, -163.0, -186.0, 5)
s.lane(6, -161.5, -178.0, -153.5, -168.0, 5)
s.lane(12, -174.0, -191.5, -163.0, -186.0, 5)
s.lane(12, -161.5, -178.0, -153.5, -168.0, 5)

// Store numbers follow the official 101–108, 201–215 and 301–307 list.
// The temporary closure at 107 is a shutter, not a fully stocked shop.
const park = Math.PI - 0.112
row(hill, 0, -2.8, -10.57, 50.4, park, 9.25, [
  ['LE PINEAU', 'patisserie', '#453127'],
  ['KITH TREATS OSAKA', 'patisserie', '#ddd8ce', '#332720'],
])
row(hill, 0, -2.8, 9.85, 50.4, 0.106, 9.23, [
  ['7-ELEVEN Heart-in', 'grocery', '#fff', '#18644a'],
  ['KITH KIDS OSAKA', 'knit', '#ece9e1', '#1e2222'],
])
row(hill, 0, 34.81, -6.38, 20.4, Math.PI, 12.65, [['KITH OSAKA', 'tailor', '#eae7df', '#232321']])
row(hill, 6, -14.85, -9.45, 28.4, park, 6.32, [['STARBUCKS COFFEE', 'coffee', '#194332']])
row(hill, 6, -13.41, 9.02, 30.6, 0.105, 5.46, [
  ['R Baker', 'bakery', '#39291d'],
  ['まるや本店', 'bento'],
])
row(hill, 6, 15, -6.1, 20.62, park, 4.8, [['Eggs ’n Things', 'patisserie', '#fffbe7', '#865e30']])
row(hill, 6, 15, 6.08, 20.62, 0.105, 4.3, [['VOLTA', 'coffee', '#362b20']])
row(hill, 12, -10.3, 7.75, 34.08, 0.105, 4.04, [['THE PUBLIC PLUM', 'coffee', '#3f443e']])
row(hill, 12, -13.2, -8.14, 24.81, park, 4.7, [['LA BODEGA – CUCHAREO', 'bento', '#5a3027']])
row(hill, 12, 18, -5.1, 13, park, 9.12, [['skai', 'coffee', '#f8f1ea', '#4a3428']])
row(
  foodWing,
  6,
  -6.81,
  -0.48,
  29.7,
  Math.PI / 2,
  6.21,
  [
    ['丸亀製麺', 'bento', '#faf4d3', '#482c24'],
    ['モスバーガー', 'bakery', '#24523d'],
    ['ケンタッキー', 'bakery', '#9d2427'],
    ['吉野家', 'bento', '#c55721'],
  ],
  5.17,
  ['udon', 'burger', 'chicken', 'rice'],
)
row(
  foodWing,
  6,
  2.32,
  -15.14,
  8.53,
  0,
  5.79,
  [['ミスタードーナツ', 'patisserie', '#f9eddc', '#8e2d25']],
  5.17,
  ['donut'],
)
row(foodWing, 12, -5.44, -1.32, 33, Math.PI / 2, 7.18, [
  ['なにわ麺次郎　雅', 'bento'],
  ['焼肉うしごろ', 'bento', '#2e2927'],
  ['サクレフルール', 'bento', '#4a3828'],
])

// Food-court glazing is broken at its public entries. Long tables leave
// two through aisles to the ordering counter, plus a cross aisle.
export const diningTables: Point[] = []
for (const z of [-10.25, -6.89, -3.53, 3.57, 7.18, 10.79]) {
  for (const x of [-1.72, 2.92]) {
    f.block(6, x, z, 2.28, 1.97)
    diningTables.push([x, z])
  }
}
for (const y of [6, 12]) f.block(y, -13.37, -1.65, 0.46, 33.9)
for (const [z, d] of [
  [-13, 12],
  [0, 7],
  [12.9, 9.2],
])
  f.block(6, 6.91, z, 0.18, d)
export const hillPosts: Point[] = [
  [-29, -13.23],
  [-29, 12.29],
  [4, -10.54],
  [4, 10.29],
  [23, -8.07],
  [23, 8.07],
  [45, -6.18],
  [45, 6.18],
]
export const foodPosts: Point[] = [
  [-12, -18.3],
  [-12, 12.8],
  [6.9, -18.3],
  [6.91, 17.4],
  [5.4, -6.85],
  [5.4, 7.11],
]
export const terraces = [
  [6, -16, -15.08, 24, -0.112],
  [6, 18, -11, 17, -0.112],
  [6, 34.95, -8.98, 12.9, -0.112],
  [6, 37.8, 7.84, 10.5, 0.105],
  [12, -9.8, -14.11, 32.7, -0.112],
  [12, 19.4, -10.17, 14, -0.112],
  [12, 13.9, 10.1, 17, 0.105],
  [12, -13.2, 12.8, 26, 0.105],
]
for (const [y, x, z, length, yaw] of terraces) n.block(y, x, z, length, 1.21, yaw)
for (const [x, z] of foodPosts) {
  for (const y of [0, 6, 12]) f.block(y, x, z, 0.65, 0.65)
}
for (const [x, z] of hillPosts) {
  for (const y of [0, 6, 12]) n.block(y, x, z, 0.66, 0.66)
}
f.pin(
  6,
  0.48,
  0.28,
  'greenFoodCourt',
  'mall',
  '梅北 Green Place 美食广场',
  'Green Place Food Court',
  'うめきたグリーンプレイス フードコート',
  '二层西侧的餐饮区，隔着玻璃可以看到梅北公园方向的步行廊桥。',
  'The west wing’s five food counters face the second-floor gallery and park approach.',
)
n.pin(
  12,
  26.58,
  0.71,
  'midoribe',
  'view',
  '绿缘之丘',
  'Midoribe Hill',
  '緑辺の丘',
  '从东北角上来的大阶梯分两段通往三层露台。',
  'The broad outdoor staircase climbs in two flights from the northeast corner to a planted third-floor terrace.',
)

// Covered west-wing 3F roof outline in hill local coordinates (shared with
// greenPlace.ts hillTerrace(); leaves the east Midoribe Hill summit & Aoba
// Plaza skylight 100% open to twilight sky).
export const hillRoofEdge: Point[] = [
  [-36, 13.55],
  [14.23, 9.82],
  [22.9, 8.87],
  [25.1, 7.2],
  [26.4, 4.14],
  [26.4, -4.76],
  [24.2, -7.8],
  [20.2, -9.34],
  [-33.9, -15.91],
  [-36.06, -14.6],
  [-38, -12.1],
  [-39.4, 7.31],
]

// 3F 301 skai terrace bistro table & parasol anchors cleanly tucked in front
// of skai's storefront (keeping the 3.18 m north walking lane & stairs clear).
export const skaiTerraceSpots = [-3.8, 0, 3.8].map((s) => {
  const [u, v] = localPoint(18, -5.1, park, s, 1.02)
  return { u, v, yaw: park }
})
for (const spot of skaiTerraceSpots) {
  n.block(12, spot.u, spot.v, 1.74, 0.84, spot.yaw, 0.85)
}

export type GreenPlaceCameraCeiling = {
  readonly id: string
  readonly y: 6 | 12
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly ramps: readonly Ramp[]
}

export const greenPlaceCameraCeilings: readonly GreenPlaceCameraCeiling[] = [
  {
    id: 'greenPlaceFoodCourt2fCeiling',
    y: 6,
    clear: 4.8,
    top: 12.0,
    outline: foodEdge.map(([u, v]) => f.point(u, v)),
    ramps: [],
  },
  {
    id: 'greenPlaceFoodWing3fCeiling',
    y: 12,
    clear: 4.8,
    top: 17.6,
    outline: foodEdge.map(([u, v]) => f.point(u, v)),
    ramps: [],
  },
  {
    id: 'greenPlaceHill3fWestCeiling',
    y: 12,
    clear: 4.9,
    top: 17.6,
    outline: hillRoofEdge.map(([u, v]) => n.point(u, v)),
    ramps: [],
  },
] as const

const [fcX, fcZ] = f.point(2.4, 0.2)
const [fcTx, fcTz] = f.point(-5.8, -2.5)
const [midX, midZ] = n.point(16.8, -8.1)
const [midTx, midTz] = n.point(-12.0, -9.8)

export const greenPlaceExtraSurveySpots: readonly SurveySpot[] = [
  [
    'green-place-food-court',
    Number(fcX.toFixed(2)),
    6,
    Number(fcZ.toFixed(2)),
    Number(fcTx.toFixed(2)),
    Number(fcTz.toFixed(2)),
    -0.03,
    2.8,
  ],
  [
    'green-place-3f-midoribe',
    Number(midX.toFixed(2)),
    12,
    Number(midZ.toFixed(2)),
    Number(midTx.toFixed(2)),
    Number(midTz.toFixed(2)),
    -0.02,
    3.2,
  ],
  ['green-place-lift-3f', -184.39, 12, -187.36, -181.2, -182.1, -0.05, 3.6],
] as const
