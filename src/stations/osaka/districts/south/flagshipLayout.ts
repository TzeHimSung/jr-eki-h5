import { footprint, type Point } from '../../../../core/world.ts'
import { arcade, hankyu } from '../east/eastLayout.ts'
import { floorplan, curtain } from '../../../../kit/floorplan.ts'
import { shops } from '../interiors/retailRows.ts'

export const flagship = floorplan()
const a = flagship.at(arcade),
  k = flagship.at(hankyu),
  g = flagship.at()
const { row, rows: flagshipRows } = shops(flagship)
const { building, fronts: flagshipEdges } = curtain(flagship)
export { flagshipRows, flagshipEdges }

// The storefront is recessed behind the seven Hankyu windows. Their
// double-height volume stays entirely outside the 2F cosmetics floor.
export const department: Point[] = [
  [-69.4, 49.5],
  [-15.27, 14.83],
  [-15.27, 102.45],
  [9.36, 102.45],
  [11.9, 96],
  [42.7, 96.11],
  [35.72, 139.16],
  [31.4, 143.26],
  [-18.06, 149.3],
  [-23.41, 147.2],
  [-41.04, 124.7],
  [-48.52, 103.79],
  [-53.3, 94.61],
]
building(arcade, department, 0, [
  [0, -41.1, 6.9],
  [0, -29, 6.84],
  [1, 42.5, 5.08],
  [1, 94.9, 5.08],
  [2, 1.8, 7.58],
  [9, 145, 6.7],
  [10, 123.3, 6.61],
  [12, 56, 8.02],
])
building(arcade, department, 6, [
  [10, 123.1, 8.86],
  [12, 55.94, 8.72],
])
a.passage(
  0,
  [
    [-66, 36],
    [-61, 42],
    [-49, 36],
    [-18.32, 15.71],
    [-9.7, 8.17],
  ],
  6.78,
  'gallery',
)
a.passage(
  0,
  [
    [-17.3, 42.5],
    [-10.14, 42.5],
  ],
  5.38,
  'gallery',
)
a.passage(
  0,
  [
    [-17.3, 94.9],
    [-10.14, 94.9],
  ],
  5.38,
  'gallery',
)
a.passage(
  0,
  [
    [-47.21, 119.92],
    [-36.41, 124.01],
  ],
  9.11,
)
a.passage(
  0,
  [
    [-30.5, 147.51],
    [-18, 141],
  ],
  7.74,
)
a.passage(
  0,
  [
    [-70.53, 55.76],
    [-63.93, 55.84],
  ],
  8.12,
)
g.passage(
  0,
  [
    [190.9, 42.4],
    [187.3, 82],
    [180.2, 119.38],
    [177.66, 128.2],
    [181, 147.6],
    [190.1, 165.2],
    [216.03, 175.1],
    [240.42, 186],
  ],
  7.3,
)
g.passage(
  0,
  [
    [240.42, 186],
    [249, 182.08],
    [276, 151.42],
    [287, 141.82],
  ],
  5.25,
)
// The deck changes angle before the doors. Include the full level landing
// under the threshold, not just the two overlapping bridge centre lines.
g.passage(
  6,
  [
    [183.19, 122.6],
    [187.41, 122.63],
  ],
  6.73,
  'footbridge',
)
g.passage(6, [[182.3, 122.9], a.point(-44.72, 123.61), a.point(-36.48, 123.03)], 6.59, 'footbridge')
g.passage(6, [[197.2, 52.8], a.point(-60.26, 55.89)], 6.94, 'footbridge')
a.stairs(0, -22.41, 34.85, -22.41, 24.91, 2.021, true)
a.stairs(0, -42.72, 90.09, -42.72, 76, 2.41, true)
a.stairs(0, 10.73, 137.8, 24.92, 137.8, 2.31, true)
a.pin(
  6,
  -32.2,
  58.15,
  'hankyuBeauty',
  'mall',
  '阪急美妆馆',
  'Hankyu Beauty',
  '阪急うめだ本店  HANKYU BEAUTY',
  '由 JR 一侧和阪神一侧的两座步行桥进入二楼。楼下是首饰、配饰和箱包卖场。',
  'The second-floor cosmetics hall connects to two elevated walkways. The accessory, jewelry and bag departments are downstairs.',
)
a.pin(
  0,
  -30.57,
  57.9,
  'hankyuAccessories',
  'mall',
  '阪急配饰馆',
  'Hankyu Accessories',
  '阪急うめだ本店  アクセサリー',
  '穿过拱门就是阪急百货一楼，婚礼珠宝区在靠近 JR 大阪站的一侧。',
  'Inside the arched 1F entrances, the bridal jewelry gallery is on the side nearest JR Osaka Station.',
)
const w = -Math.PI / 2,
  e = Math.PI / 2
row(
  arcade,
  0,
  -20.11,
  59.42,
  21.32,
  w,
  4.41,
  [
    ['AHKAH', 'jewelry'],
    ['agete', 'jewelry'],
    ['COCOSHNIK', 'jewelry'],
  ],
  4.87,
)
row(
  arcade,
  0,
  -20.11,
  80.96,
  19.43,
  w,
  4.41,
  [
    ['Jouete', 'jewelry'],
    ['SWAROVSKI', 'jewelry'],
    ['MARIHA', 'jewelry'],
  ],
  4.87,
)
row(
  arcade,
  0,
  -28.17,
  35.48,
  16.09,
  w,
  3.31,
  [
    ['ヘアアクセサリー', 'lifestyle'],
    ['LOCCITANE', 'perfume'],
  ],
  4.9,
)
row(
  arcade,
  0,
  -51.38,
  68.01,
  24.65,
  e,
  5.22,
  [
    ['TIFFANY & CO.', 'jewelry', '#61c2ba', '#181f1f'],
    ['Cartier', 'jewelry', '#832525'],
  ],
  4.9,
)
row(
  arcade,
  0,
  -43.64,
  102.28,
  18.71,
  e + 0.363,
  4.13,
  [
    ['CHAUMET', 'jewelry', '#1d2e50'],
    ['PIAGET', 'jewelry'],
    ['GRAFF', 'jewelry'],
  ],
  4.9,
)
row(
  arcade,
  0,
  -41.91,
  41.16,
  13.62,
  0.565,
  4.84,
  [
    ['ハンカチ', 'lifestyle'],
    ['サングラス', 'glasses'],
  ],
  4.9,
)
row(
  arcade,
  0,
  -13.07,
  113.16,
  27.16,
  Math.PI,
  6.34,
  [
    ['COACH', 'bags'],
    ['FENDI', 'bags'],
    ['LONGCHAMP', 'bags'],
  ],
  5.12,
)
row(
  arcade,
  0,
  -25.4,
  128.56,
  21.6,
  0,
  6.54,
  [
    ['MULBERRY', 'bags'],
    ['BALENCIAGA', 'bags'],
    ['Chloé', 'bags'],
  ],
  4.94,
)
row(
  arcade,
  0,
  32.18,
  117.3,
  33.7,
  w,
  3.54,
  [
    ['LOEWE', 'bags', '#caaf8d', '#1b1819'],
    ['MARNI', 'bags'],
    ['Maison Margiela', 'bags'],
  ],
  5.01,
)
row(
  arcade,
  0,
  11.58,
  108.63,
  18.76,
  Math.PI,
  7.41,
  [
    ['SAINT LAURENT', 'bags'],
    ['CELINE', 'bags'],
  ],
  5.01,
)
row(
  arcade,
  6,
  -20.95,
  67.93,
  50.8,
  w,
  5.2,
  [
    ['M・A・C', 'perfume'],
    ['NARS', 'perfume'],
    ['SHISEIDO', 'perfume'],
    ['FANCL', 'perfume'],
    ['CLARINS', 'perfume'],
    ['ESTÉE LAUDER', 'perfume'],
  ],
  4.88,
)
row(
  arcade,
  6,
  -52.23,
  67.18,
  18.06,
  e,
  4.89,
  [
    ['CHANEL', 'perfume'],
    ['TOM FORD BEAUTY', 'perfume'],
  ],
  4.98,
)
row(
  arcade,
  6,
  -43.56,
  103.02,
  18.37,
  e + 0.36,
  4.19,
  [
    ['Dior', 'perfume'],
    ['SISLEY', 'perfume'],
    ['Guerlain', 'perfume'],
  ],
  4.98,
)
row(arcade, 6, -40.54, 45.67, 16.96, 0.55, 6.25, [['LOUIS VUITTON', 'bags', '#543526']], 4.94)
row(
  arcade,
  6,
  -12.26,
  116.43,
  28.79,
  0,
  9.84,
  [
    ['PRADA', 'bags', '#171719', '#fcfcf8'],
    ['Dior', 'bags'],
  ],
  5.03,
)
row(
  arcade,
  6,
  -12.7,
  137.89,
  23.41,
  Math.PI,
  5.02,
  [
    ['GUCCI', 'bags'],
    ['Valextra', 'bags'],
  ],
  5.09,
)
row(
  arcade,
  6,
  30.12,
  117.29,
  26.61,
  w,
  5.02,
  [
    ['RIMOWA', 'bags'],
    ['DELVAUX', 'bags'],
    ['THE ROW', 'bags'],
  ],
  5.18,
)

export const counters: { x: number; z: number; y: number; width: number; name: string }[] = []
for (const [y, names] of [
  [0, ['e.m.', 'KAORU', 'KAJA BIJOUX', 'hum', '4℃', 'STAR JEWELRY', 'acca', 'Swatch']],
  [6, ['RMK', 'CLINIQUE', 'IPSA', 'SK-II', 'KANEBO', 'SUQQU', 'THREE', 'LA MER']],
] as const) {
  for (const [i, [x, z]] of [
    [-36.53, 51.1],
    [-36.53, 64.96],
    [-36.53, 80.27],
    [-36.53, 94.02],
    [-26.92, 51.1],
    [-26.92, 64.96],
    [-26.92, 80.27],
    [-26.92, 94.02],
  ].entries()) {
    const width = 7.55
    a.block(y, x, z, 2.11, width)
    counters.push({ x, z, y, width, name: names[i] })
  }
}
export const shafts: Point[] = [
  [-62.6, 48.35],
  [-55.11, 56.55],
  [-33.43, 122.64],
  [11.6, 114.24],
]
for (const [x, z] of shafts) for (const y of [0, 6]) a.block(y, x, z, 3.22, 4.02)
export const columns: Point[] = [
  [-33.27, 34.51],
  [-59.48, 61.67],
  [-30.03, 71.99],
  [-39.72, 102.93],
  [-17.87, 122.51],
  [-8, 127.11],
  [20.9, 130.9],
  [15.5, 105.61],
]
for (const [x, z] of columns) for (const y of [0, 6]) a.block(y, x, z, 0.786, 0.784)
a.lane(0, -31.36, 34, -31.36, 109, 13)
a.lane(6, -31.36, 21, -31.36, 101, 16)
a.lane(0, 2, 42.5, -39, 42.5, 8)
a.lane(0, 1, 94.9, -24, 94.9, 6)
a.lane(0, -37, 120.61, 29.48, 120.61, 12)
a.lane(6, -38, 127.14, 29, 127.14, 12)
a.lane(6, -60.65, 54, -22.21, 54, 6)

// The 2025 survey still carries the now-closed Osaka New Hankyu Hotel.
// Keep the south end of the station concourse and its bridge clear of
// the covered worksite; the rebuilt successor is not yet a public building.
export const demolition: Point[] = [
  [-103.1, -141.6],
  [-103.5, -88.6],
  [-89.36, -88.2],
  [-89.3, -103.61],
  [-87.44, -103.61],
  [-87.1, -63],
  [-85.52, -61],
  [-85.46, -46.32],
  [-79.64, -46.36],
  [-79.52, -35.9],
  [-85.78, -35.78],
  [-89.06, -38.69],
  [-99.61, -38.61],
  [-99.6, -4.51],
  [-80.68, -4.51],
  [-78.6, -2.12],
  [-65.61, -2.12],
  [-65.61, -141.83],
]
// Snap the tarped bays to survey millimetres; parallel temporary fence
// returns otherwise differ only in the last binary digit after rotation.
const works = demolition.map((v): Point => k.point(...v).map((t) => Math.round(t * 1000) / 1000) as Point)
for (const y of [0, 6]) flagship.fixtures.push(footprint(y, works))
k.passage(
  0,
  [
    [-55.1, -14],
    [-54, -64],
    [-53.14, -145],
    [-49.07, -145],
  ],
  5.53,
)
k.passage(
  0,
  [
    [-52.71, -24],
    [-49.2, -24],
  ],
  5.29,
)
k.passage(
  0,
  [
    [-53.14, -145],
    [-65.23, -145],
  ],
  4.32,
)
k.passage(
  0,
  [
    [-65.62, -145.18],
    [-104.54, -145.18],
  ],
  6.81,
)
k.passage(
  0,
  [
    [-104, -6],
    [-104.3, -36.37],
    [-107.13, -48.07],
  ],
  5.81,
)
k.passage(
  0,
  [
    [-108.42, -147.81],
    [-105.92, -145.64],
    [-106.6, -105],
  ],
  5.12,
)
