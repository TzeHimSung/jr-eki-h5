import { localPoint, type Point } from '../../../../core/world.ts'
import { floorplan, curtain, wallRuns } from '../../../../kit/floorplan.ts'
import { shops, type Dish } from '../interiors/retailRows.ts'
import type { Lease } from '../interiors/retail-print.ts'

export const ggo = floorplan()
export const southSite = { x: -264, z: -218, yaw: 0.38 }
export const jamSite = { x: 1.9, z: -434.7, yaw: -0.39 }
const s = ggo.at(southSite),
  n = ggo.at(jamSite),
  p = ggo.at()
const { rows: ggoRows, row } = shops(ggo)
export { ggoRows }

// Shared single-source-of-truth escalator well cutouts and Park Tower West-1 lift anchor
// in southSite / jamSite local (u, v) coordinates (consumed by grandGreen.ts, ggoLiftLayout.ts,
// ggoSouthUpperLayout.ts, and ggoNorthUpperLayout.ts).
export const GGO_GATE_ESC_2TO3 = {
  u0: -33.5,
  v0: 15.8,
  u1: -45.5,
  v1: 15.8,
  half: 1.72,
  hole: [
    [-46.2, 13.6],
    [-32.8, 13.6],
    [-32.8, 18.0],
    [-46.2, 18.0],
  ] as Point[],
} as const

export const GGO_PARK_ESC_1TO2 = {
  u0: -38.0,
  v0: -36.5,
  u1: -50.8,
  v1: -36.5,
  half: 1.72,
  hole: [
    [-51.6, -38.7],
    [-37.2, -38.7],
    [-37.2, -34.3],
    [-51.6, -34.3],
  ] as Point[],
} as const

export const GGO_PARK_ESC_2TO3 = {
  u0: -38.0,
  v0: -42.0,
  u1: -50.8,
  v1: -42.0,
  half: 1.72,
  hole: [
    [-51.6, -44.2],
    [-37.2, -44.2],
    [-37.2, -39.8],
    [-51.6, -39.8],
  ] as Point[],
} as const

export const GGO_NORTH_ESC_2TO3 = {
  u0: -34.0,
  v0: -36.5,
  u1: -34.0,
  v1: -49.3,
  half: 1.72,
  hole: [
    [-36.2, -50.0],
    [-31.8, -50.0],
    [-31.8, -35.8],
    [-36.2, -35.8],
  ] as Point[],
} as const

export const GGO_PARK_LIFT_LOCAL = { u: -42.0, v: -30.0 } as const

// Local coordinates projected from the individual 2025 building rings,
// including the offset between the hotel and the office podium.
// PLATEAU 2ed9445d
export const gateTower: Point[] = [
  [-103.56, 24.74],
  [-143.58, 28.25],
  [-140.89, 58.89],
  [-126.57, 57.64],
  [-126.54, 61.27],
  [-89.14, 61.15],
  [-89.14, 59.96],
  [-69.67, 51.98],
  [-70.04, 61.89],
  [-10.29, 64.19],
  [-10.16, 60.89],
  [-7.16, 61.48],
  [-1.77, 34.32],
  [-0.5, 34.58],
  [2.47, 19.62],
  [1.2, 19.37],
  [3.06, 10.03],
  [-31.1, 3.27],
  [-32.62, 10.94],
  [-68.08, 9.57],
  [-68.33, 16.21],
  [-102.54, 30.24],
  [-102.6, 30.1],
  [-103.09, 30.11],
]
// PLATEAU f0c33738
export const parkTower: Point[] = [
  [-124.12, -40.62],
  [-153.14, -28.64],
  [-152.54, -27.16],
  [-166.23, -21.44],
  [-156.76, 1.22],
  [-166.05, 4.9],
  [-165.34, 8.04],
  [-155.53, 4.16],
  [-151.15, 14.62],
  [-137.63, 8.97],
  [-133.89, 18.06],
  [-107.03, 6.98],
  [-103.81, 14.78],
  [-54.74, -5.55],
  [-56.04, -8.72],
  [-44.45, -13.66],
  [-42.79, -10.91],
  [-40.48, -7.1],
  [-28.65, -14.27],
  [-28.72, -12.69],
  [7.25, -11.21],
  [8.58, -43.63],
  [2.62, -43.88],
  [3.81, -44.6],
  [2.01, -47.59],
  [11.07, -51],
  [-1.67, -84.77],
  [-6.91, -82.79],
  [-10.46, -92.03],
  [-76.6, -66.68],
  [-75.76, -64.51],
  [-123.53, -39.2],
]
// PLATEAU e5c9ed82
export const canopy: Point[] = [
  [-38.61, 4.56],
  [-30.77, 2.56],
  [-30.41, 9.27],
  [1.39, 7.55],
  [-0.31, -23.87],
  [-7.6, -23.47],
  [-10.14, -33.42],
  [2.5, -32.9],
  [3.98, -69.81],
  [-33, -71.3],
  [-33.17, -67.13],
  [-41.68, -75.85],
  [-38.33, -83.11],
  [-71.51, -98.4],
  [-86.79, -65.22],
  [-53.62, -49.92],
  [-50.8, -56.02],
  [-44.75, -49.81],
  [-51.43, -27.33],
  [-46.36, -25.81],
]
export const westBridge: Point[] = [
  [-265.4, -69.67],
  [-298.13, -68.73],
  [-298.85, -76.82],
  [-292.35, -110.45],
  [-288.83, -128.73],
  s.point(-47.75, 57),
]
export const northBridge: Point[] = [
  [60, -410],
  [49.9, -414],
  [1.9, -434.7],
  n.point(-2, -3.6),
  n.point(-34, -3.6),
  n.point(-42, -15.5),
  [-56.5, -480.8],
]
export const eastLanding: Point[] = [[-231.9, -187.3], [-254.4, -193.7], s.point(-13, 26.3)]
p.passage(6, westBridge, 5.81, 'footbridge')
p.passage(6, northBridge, 6.36, 'footbridge')
p.passage(6, eastLanding, 7.38, 'footbridge')
export const spans = [
  { path: westBridge.slice(1), width: 5.62, white: true },
  { path: northBridge.slice(1, 3), width: 6.79, white: false },
]
for (const { path, width, white } of spans) {
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [X, Z] = path[i]
    const length = Math.hypot(X - x, Z - z),
      yaw = Math.atan2(X - x, Z - z)
    const n = Math.ceil(length / 4.12)
    for (const dir of [-1, 1]) {
      if (!white) {
        const [a, c] = localPoint(x, z, yaw, (dir * width) / 2, length / 2)
        p.block(6, a, c, 0.14, length, yaw)
      } else
        for (let j = 0; j < n; j++) {
          const [a, c] = localPoint(x, z, yaw, (dir * width) / 2, (length * (j + 0.5)) / n)
          p.block(6, a, c, 0.135, 0.156, yaw)
        }
    }
  }
}
// The mapped park stops at the plot boundary, short of the lobby glass.
p.passage(
  0,
  [
    [-25.85, -438.46],
    [-28.53, -430.77],
  ],
  5.86,
)
p.passage(
  0,
  [
    [2.41, -437.54],
    [11.64, -434.28],
  ],
  5.73,
)
p.polygon(
  0,
  [
    [1.28, -436.07],
    [10.51, -433.66],
    [9.41, -426.11],
    [-1.54, -430.62],
  ],
  'sidewalk',
)
p.passage(
  0,
  [
    [-39.89, -515.56],
    [-43.91, -511.75],
  ],
  5.15,
)
p.passage(
  0,
  [
    [-32.12, -460.06],
    [-39.33, -461.14],
  ],
  10.21,
)
p.passage(0, [[-76, -436], [-53, -441], [-41, -448], n.point(-33, -8)], 6.8)
p.passage(0, [[-38, -476], [-38, -456], n.point(-35, -14)], 5.4)
p.passage(0, [[-229, -202], [-247, -214], s.point(-40, -1.5), s.point(-88, 10.1), s.point(-147, 29)], 15.6)
p.passage(
  0,
  [
    [-242, -161],
    [-242, -173],
    [-250, -196],
    [-259, -229],
    [-265, -249],
    [-271, -261],
  ],
  9.2,
)
p.passage(
  0,
  [
    [-264, -249],
    [-256, -288],
    [-265, -321],
    [-269, -335],
  ],
  6.4,
)
// The public descent branches east on the Green Place side of the road.
p.passage(
  6,
  [
    [-288.83, -128.73],
    [-285.94, -131.35],
    [-282.9, -133],
  ],
  5.5,
  'footbridge',
)
p.stairs(0, -263.53, -143.5, -282.9, -133, 1.86)
p.passage(
  0,
  [
    [-282.9, -133],
    [-263.53, -143.5],
    [-246.8, -151.4],
  ],
  5.44,
)
p.lane(6, -298.12, -80, -289.11, -129, 8)
p.lane(6, -226.5, -185.5, -255, -193, 6)

// Only the 1F and 2F public concourses are opened up. At each doorway
// the glazing, wall collision and frame gaps refer to one measured edge.
const { building, fronts } = curtain(ggo)
export { fronts }
for (const y of [0, 6]) {
  building(
    southSite,
    gateTower,
    y,
    y === 6
      ? [
          [8, -50, 7.5],
          [13, 26, 9.8],
          [18, -36.1, 6.91],
          [18, -58.86, 6.5],
          [20, -85, 6.9],
        ]
      : [
          [13, 28.8, 6.2],
          [16, -24.6, 6.17],
          [18, -52.1, 6.26],
          [20, -95.2, 8.51],
          [8, -51, 6.1],
        ],
  )
  building(
    southSite,
    parkTower,
    y,
    y === 6
      ? [
          [14, -54.08, 3.8],
          [14, -48.5, 5.0],
        ]
      : [
          [0, -138.6, 7.6],
          [14, -49.5, 6.8],
          [17, -34.6, 6.4],
          [20, -35.0, 7.2],
          [30, -99.6, 7.2],
        ],
  )
  building(
    jamSite,
    canopy,
    y,
    y === 6
      ? [
          [3, 0, 9],
          [19, -15.5, 8.29],
        ]
      : [
          [19, -10.2, 11],
          [2, -27, 5.5],
          [3, -2.9, 5.45],
          [14, -70, 4.4],
        ],
  )
}
export const courts: Point[][] = [
  [
    [-39.1, 10.6],
    [-32.7, 10.8],
    [-45.9, -12.9],
    [-51.1, -10.6],
  ],
  [
    [-56.5, 9.9],
    [-52, -10.3],
    [-55.9, -8.6],
    [-54.7, -5.5],
    [-58.3, -3.9],
    [-61.5, 9.7],
  ],
]
export const courtPosts: Point[][] = courts.map((ring) => {
  s.polygon(6, ring, 'footbridge')
  const posts: Point[] = []
  wallRuns(ring, (x, z, yaw, w) => {
    if (w < 11) return
    for (let i = 0; i < w; i += 4.95) {
      const offset = i - w / 2,
        a = x + Math.cos(yaw) * offset,
        b = z - Math.sin(yaw) * offset
      posts.push([a, b])
      s.block(6, a, b, 0.16, 0.16)
    }
  })
  return posts
})
s.passage(
  6,
  [
    [-36.1, 13.4],
    [-36.1, 8.7],
  ],
  5.91,
  'footbridge',
)
s.passage(
  6,
  [
    [-58.86, 12],
    [-58.86, 8],
  ],
  5.5,
  'footbridge',
)
s.passage(
  6,
  [
    [-85, 26],
    [-85, 11.4],
  ],
  6.72,
  'footbridge',
)
// Park Tower 2F skybridge threshold stitches across Edge 14 (courts[0] & courts[1]).
s.passage(
  6,
  [
    [-47.5, -9.5],
    [-49.7, -14.8],
  ],
  4.4,
  'footbridge',
)
s.passage(
  6,
  [
    [-53.2, -7.2],
    [-54.6, -12.0],
  ],
  3.8,
  'footbridge',
)
// Park Tower 1F outdoor approaches: NW Waldorf Astoria porte-cochere (Edge 0),
// courtyard entrances (Edges 14 & 17), east park portal (Edge 20), and north portal (Edge 30).
s.passage(
  0,
  [
    [-138.0, -33.0],
    [-142.5, -44.2],
  ],
  7.2,
)
s.passage(
  0,
  [
    [-50.5, -13.8],
    [-47.2, -4.2],
  ],
  6.6,
)
s.passage(
  0,
  [
    [-35.6, -12.4],
    [-33.6, -8.6],
  ],
  6.0,
)
s.passage(
  0,
  [
    [6.2, -35.0],
    [10.4, -35.0],
  ],
  7.0,
)
s.passage(
  0,
  [
    [-98.6, -50.2],
    [-104.4, -60.8],
  ],
  6.8,
)
s.passage(
  6,
  [
    [-99, 17.9],
    [-82, 11.1],
    [-54, -0.51],
    [-44, -4],
    [-22, -7.2],
    [6, -7.9],
  ],
  8.2,
  'footbridge',
)
s.passage(
  0,
  [
    [-99, 17.9],
    [-82, 11.1],
    [-54, -0.51],
    [-44, -4],
  ],
  8.2,
)
s.passage(
  0,
  [
    [-56, 8],
    [-77, 17.3],
    [-91, 21.51],
  ],
  7.62,
)
s.passage(
  0,
  [
    [-102, 23],
    [-86, 15],
    [-80, 12],
    [-58, 2],
    [-30, -5],
    [9, -4],
  ],
  14.5,
)
s.passage(
  0,
  [
    [-30, -5],
    [-23.5, 6],
    [-24.6, 22],
  ],
  8.2,
)
s.passage(
  0,
  [
    [-51.8, 3],
    [-51.8, 18],
  ],
  7.1,
)
s.passage(
  0,
  [
    [-83.7, 11],
    [-84, 33],
  ],
  8.6,
)
s.passage(
  0,
  [
    [-50, 54],
    [-50, 75],
  ],
  6.9,
)
s.stairs(0, -12.3, 29.64, -25.7, 29.64, 1.82, true)
s.stairs(0, -76.6, 33.17, -88.8, 33.17, 1.89, true)
s.pin(
  6,
  -25.2,
  23.8,
  'grandGreenSouth',
  'mall',
  'Grand Green 南馆',
  'Grand Green South',
  'グラングリーン大阪 南館',
  '二层可以直接通往 Inogate 大阪和梅北公园。商场一层的南北两栋之间是露天庭院。',
  'The second-floor promenade links Inogate Osaka and Umekita Park. The two wings face an open garden at street level.',
)
s.pin(
  0,
  1,
  -1,
  'grandGarden',
  'view',
  '南馆下沉庭院',
  'Sunken Garden',
  'サンクンガーデン',
  '南馆入口旁的下沉式花园，沿阶梯可下到地下一层的美食广场。',
  'Stairs beside the entrance to the South Building lead down into the sunken garden and B1 food market.',
)
n.pin(
  6,
  -31.8,
  -3.52,
  'jamBase',
  'mall',
  'Grand Green 北馆连廊',
  'Grand Green North Link',
  '北館 連絡通路',
  '从 Grand Front 北馆经空中连廊进入，有隣堂和餐饮店分列两侧，西面通往梅北公园。',
  'The Grand Front North bridge leads to Yurindo and the restaurant gallery, with Umekita Park to the west.',
)
n.pin(
  0,
  -31.21,
  -12.32,
  'grandGreenNorth',
  'mall',
  'Grand Green 北馆',
  'Grand Green North',
  'グラングリーン大阪 北館',
  '北馆连接梅北公园和 JAM BASE，一层有户外用品店及共享美食区。',
  'The North Building links Umekita Park to JAM BASE, its outdoor shops and a shared dining hall.',
)
n.stairs(0, -34, -11.83, -34, -25.8, 1.68, true)
n.stairs(0, -4.49, -18.3, -4.48, -6.4, 1.83, true)
n.lane(6, -33, -3.6, -3, -3.6, 10)
n.lane(0, -31.3, -14.1, -31, -3.6, 4)
n.lane(0, -34, -33, -32, -58, 6)
s.lane(0, -5, -2, -52, 2, 7)
s.lane(0, -52, 21, -6, 24, 10)
s.lane(6, -10, 24.1, -54, 23.5, 11)
s.lane(6, -50, 55, -48, 22, 8)
s.lane(6, -36.2, 10.7, -47.9, -9.61, 6)
export const plantedEdges = [
  [7, -6, 11.82, 1.87, 0.91],
  [-60, 9.15, 11.68, 1.58, 0.39],
  [-105.7, 22.1, 8.16, 1.73, 0.33],
  [-28, -6.45, 7.8, 1.36, 0.06],
  [-111.4, 34.6, 10.1, 1.72, 0.27],
]
for (const [x, z, width, depth, yaw] of plantedEdges) s.block(0, x, z, width, depth, yaw)
export const hotelCores = [
  [-116.1, 44.6, 41.5, 23.2, 0.074],
  [-88.13, 45.52, 6.3, 9.71, 0.1],
  [-29.61, 53.3, 21.3, 12.51, -0.026],
]
export const jamCores = [
  [-16.1, -62.07, 25.4, 12.22, 0.04],
  [-65.6, -78.4, 21, 17.7, -0.426],
]
for (const y of [0, 6]) {
  for (const [x, z, width, depth, yaw] of hotelCores) s.block(y, x, z, width, depth, yaw)
  for (const [x, z, width, depth, yaw] of jamCores) n.block(y, x, z, width, depth, yaw)
}
export const lobbyPillars: Point[] = [
  [-16.7, 13.22],
  [-9.16, 27.68],
  [-36.2, 43.17],
  [-57.2, 54.1],
  [-62.17, 15.7],
  [-94.97, 39.6],
]
export const northPillars: Point[] = [
  [-36.37, 1.91],
  [-31.1, -10.4],
  [-30.18, -21.91],
  [-12.38, -29.62],
  [-36.21, -54.33],
]
for (const y of [0, 6]) {
  for (const [x, z] of lobbyPillars) s.block(y, x, z, 1.01, 1.01)
  for (const [x, z] of northPillars) n.block(y, x, z, 1.01, 1.01)
}

// Facing order is taken from each floor's directory. The re:Dine level
// and the Yurindo / coffee level are intentionally not interchangeable.
const pi = Math.PI,
  e = pi / 2,
  w = -pi / 2
row(
  jamSite,
  6,
  -16.76,
  -0.55,
  23.71,
  pi,
  7.2,
  [
    ['CRAFT BEER BASE leaf', 'spirits', '#293322'],
    ['蛸之徹', 'bento'],
    ['WARAYAKI bistro W', 'bento'],
    ['A dining', 'bento'],
  ],
  4.53,
)
row(
  jamSite,
  6,
  -18.8,
  -7.2,
  21.8,
  0,
  9.8,
  [
    ['有隣堂', 'books', '#e7d8ba', '#403e30'],
    ['TULLY’S COFFEE', 'coffee', '#4c3426'],
  ],
  4.61,
)
row(jamSite, 6, -39.8, -33.9, 20, e, 4.2, [['ローソン JAM BASE', 'grocery', '#047ab1']], 4.98)
row(jamSite, 6, -15.87, -37.27, 19.7, 0, 14.21, [['大阪大学 みらい創発hive', 'exhibit', '#1e4559']], 4.81)
row(
  jamSite,
  0,
  -15.7,
  -17.5,
  16.4,
  0,
  5.42,
  [
    ['paw’s living', 'lifestyle'],
    ['KEEPGREEN OSAKA', 'plants', '#365432'],
  ],
  4.74,
)
row(jamSite, 0, -14.1, -7.1, 15.1, pi, 12, [['patagonia', 'knit', '#3c354b']], 5.1)
row(jamSite, 0, -25.56, -13.6, 16, w, 3.64, [['Bean there, UMEDA', 'coffee']], 5.04)
row(jamSite, 0, -40.1, -31.8, 18.5, e, 4.18, [['re:Dine 大阪', 'bento', '#2b2823']], 4.86)
row(jamSite, 0, -48.6, -64.6, 28.71, e - 0.47, 13.62, [['gardens umekita', 'plants', '#335341']], 4.75)
row(jamSite, 0, -18.6, -46.7, 22.8, w, 19.26, [['JAM BASE', 'exhibit', '#202329']], 4.73)
row(southSite, 0, -4.72, 17.72, 15.5, e + 0.18, 9.17, [['Nike Umeda', 'shoes', '#131316']], 5)
row(
  southSite,
  0,
  -35.5,
  15.5,
  25.7,
  pi,
  5.49,
  [
    ['SLOWEAR VENEZIA', 'tailor'],
    ['Paul Smith', 'tailor'],
    ['Theory', 'dress'],
  ],
  5.13,
)
row(
  southSite,
  0,
  -45.49,
  41.81,
  37.8,
  0,
  8.84,
  [
    ['COLE HAAN', 'shoes'],
    ['MARGARET HOWELL', 'dress'],
    ['MARGARET HOWELL CAFÉ', 'coffee'],
  ],
  4.91,
)
row(southSite, 0, -70.9, 21.67, 23.43, pi - 0.242, 4.29, [['丸福珈琲店 THE COFFEE PARLOUR', 'coffee']], 4.84)
row(
  southSite,
  6,
  -20.64,
  19.19,
  20.71,
  0,
  5.41,
  [
    ['ete bijoux', 'watches'],
    ['MidiUmi', 'dress'],
    ['agnès b.', 'dress'],
    ['AbHerï', 'watches'],
  ],
  5.05,
)
row(
  southSite,
  6,
  -37.6,
  27.01,
  14.2,
  pi,
  6.6,
  [
    ['VIVAIA', 'shoes'],
    ['XEXYMIX', 'knit'],
  ],
  5.05,
)
row(
  southSite,
  6,
  -65,
  20.3,
  23.64,
  pi,
  6.52,
  [
    ['MY ONLY FRAGRANCE', 'perfume'],
    ['VRANJES FIRENZE', 'perfume'],
  ],
  4.94,
)
row(
  southSite,
  6,
  -69.81,
  44.5,
  28.62,
  0,
  8.77,
  [
    ['Royal Garden Cafe', 'coffee'],
    ['TENTIAL', 'knit'],
    ['鞄工房山本', 'bags'],
  ],
  4.97,
)
row(
  southSite,
  6,
  -16.3,
  39.6,
  19.7,
  w - 0.21,
  8.14,
  [
    ['Ron Herman', 'dress'],
    ['Ron Herman cafe', 'coffee'],
  ],
  5.06,
)
row(southSite, 0, -9.64, -11.237, 31, -0.041, 15, [['ZARA', 'dress', '#1e2227']], 5.16)
row(southSite, 6, -9.64, -11.237, 31, -0.041, 15, [['ZARA', 'dress', '#1e2227']], 5.19)
row(
  southSite,
  0,
  -76.4,
  4.32,
  42.6,
  0.39,
  12,
  [
    ['Café Kitsuné', 'coffee', '#d4bd9a', '#32271b'],
    ['SeeP EYEVAN', 'glasses'],
    ['CFCL OSAKA', 'dress'],
  ],
  4.99,
)
row(
  southSite,
  6,
  -76.4,
  4.32,
  42.6,
  0.39,
  12,
  [
    ['三陽山長 粋', 'shoes'],
    ['999.9', 'glasses'],
    ['SOMÈS SADDLE', 'bags'],
  ],
  5.08,
)
row(southSite, 6, -31.47, -8.83, 9.25, 0.56, 5.72, [['TULLY’S COFFEE', 'coffee']], 4.89)

// B1 is reached directly from the unpaid side of the underground gate.
// The entry stays east of the ticket line until it has passed its north end.
export const gardenLink: Point[] = [
  [-174.2, -180.6],
  [-185.5, -199.2],
  [-196, -204],
  [-221, -204.5],
  [-237, -210],
  s.point(9, 3),
  s.point(-24, 1),
]
p.passage(-6, gardenLink, 9.8, 'subway')
s.floor(-6, -100.8, -25.1, -16.3, 16.7, 'subway')
s.floor(-6, -19.6, -15.4, 2, 15.89, 'subway')
// B1 Park Tower West-1 Lift Vestibule joining Time Out Market across open east bay u in [-28.2, -20.5]
// (strictly clear of markets[8] PIZZA TIMEWARP ending at u = -28.625, v = -24.51).
s.floor(-6, -46.5, -34.5, -20.5, -24.8, 'subway')
s.block(-6, -33.5, -34.38, 26.0, 0.24, 0, 4.2)
s.block(-6, -46.38, -29.65, 0.24, 9.7, 0, 4.2)
s.block(-6, -20.62, -29.65, 0.24, 9.7, 0, 4.2)
s.block(-6, -37.5, -24.95, 18.0, 0.24, 0, 4.2)
s.passage(
  -6,
  [
    [-26.5, -9],
    [-9.5, -7],
    [1, 3],
  ],
  14,
  'subway',
)
s.stairs(-6, -21.62, -0.95, -6.4, -0.95, 2.52)
export const marketFlight = { x: -95.2, z: 8.02, end: 29.77, half: 1.62 }
s.stairs(-6, marketFlight.x, marketFlight.z, marketFlight.x, marketFlight.end, marketFlight.half, true)
s.passage(
  -6,
  [
    [-95.2, 7.8],
    [-95.2, 29.77],
  ],
  6.36,
  'subway',
)
s.pin(
  -6,
  -23.2,
  -4.65,
  'timeOutMarket',
  'mall',
  'Time Out 美食市场',
  'Time Out Market Osaka',
  'タイムアウトマーケット大阪',
  '位于南馆地下一层。高脚凳、共用长桌和两座吧台之间，有通道直达大阪站梅北地下口外。',
  'Long communal tables and two bars occupy the B1 food hall. A public corridor leads to JR Osaka’s Umekita Gate.',
)
s.lane(-6, -16.4, -5, -91.2, -4.8, 19)
s.lane(-6, -91.4, -18.64, -25.3, -18.69, 11)
s.lane(-6, -88.6, 7.94, -26.3, 7.9, 13)
s.lane(-6, -58.4, -16.71, -58.4, 9.33, 7)
row(
  southSite,
  -6,
  -9.8,
  -10.3,
  23,
  0,
  4.4,
  [
    ['鶴松 新', 'bento'],
    ['鉄板焼き 桃太郎', 'bento'],
    ['七囲炉', 'bento'],
  ],
  4.16,
)
row(
  southSite,
  -6,
  -9,
  9.5,
  17.1,
  pi,
  5.8,
  [
    ['TOM CAT BAKERY', 'bakery'],
    ['BIO-RAL', 'grocery'],
  ],
  4.15,
)

// Keep the two bays without a named tenant (S11 and S23) unbranded.
const directory: ([string, Dish] | null)[] = [
  ['#肉といえば松田', 'steak'],
  ['Le Chef du Mois', 'chef'],
  ['クンテープ', 'thai'],
  null,
  ['まにぽぽ', 'korean'],
  ['天命', 'ramen'],
  ['CRITTERS BURGER', 'critters'],
  ['覇王樹 タケリア', 'tacos'],
  ['PIZZA TIMEWARP', 'pizza'],
  ['Mel Coffee Roasters', 'coffee'],
  ['JULIAN SUCRÉ ACID', 'ice'],
  ['堂島KITAGAWA', 'matcha'],
  ['CELEBRITE', 'cakes'],
  ['くれおーる', 'takoyaki'],
  ['渡邊咖喱', 'curry'],
  null,
  ['FURAI GUYS', 'fish'],
]
export const markets = directory.map((tenant, i) => {
  const north = i < 9
  const x = north ? -91.1 + 7.35 * i : -32.2 - 7.35 * (i - 9)
  const z = north ? -20.22 : 10.17
  const yaw = north ? 0 : pi
  if (!tenant) s.block(-6, x, z + (north ? -2 : 2), 7.25, 4)
  return { tenant, x, z, yaw, unit: i + 8 }
})
for (const strip of [markets.slice(0, 3), markets.slice(4, 9), markets.slice(9, 15), markets.slice(16)]) {
  const x = (strip[0].x + strip.at(-1)!.x) / 2
  const leases = strip.map(({ tenant }): Lease => [tenant![0], 'bento', '#1f1f1c', '#fff7df'])
  row(
    southSite,
    -6,
    x,
    strip[0].z,
    strip.length * 7.35,
    strip[0].yaw,
    4.29,
    leases,
    4.252,
    strip.map((m) => m.tenant![1]),
  )
}
row(southSite, -6, -49.25, -6.56, 12.5, 0, 3.12, [['Time Out Bar', 'coffee', '#1f1f1c']], 4.25, ['beer'])
row(southSite, -6, -94.1, -5.12, 22.03, e, 5.82, [['Time Out Bar', 'coffee', '#1f1f1c']], 4.25, ['beer'])
export const tables: { x: number; z: number; n: number; high: boolean }[] = []
export const seats: Point[] = []
for (const [j, z] of [-15, -11.2, -7.4, -2.15, 1.65, 5.45].entries()) {
  for (const x of [-86.5, -78.8, -71.1, -63.4, -53.1, -45.4, -37.7, -30]) {
    if (j === 2 && (x === -53.1 || x === -45.4)) continue
    const high = j === 1 || j === 3 || j === 5
    const n = high ? 9 : 8
    tables.push({ x, z, n, high })
    s.block(-6, x, z, 6.22, 2.12)
    for (let i = 0; i < n; i++)
      for (const d of [-1, 1]) seats.push([x + ((i + 0.5 - n / 2) * 6.07) / n, z + d * 0.77])
  }
}
