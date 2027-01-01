import { floorplan } from '../../../../kit/floorplan.ts'
import { nextHankyuDepartures } from '../../rail/timetable.ts'

// Hankyu terminus (OSM w139168082) and the former ground-level station
// concourse run on two distinct alignments, not on the JR track axes.
export const hankyu = { x: 316, z: -30, yaw: -0.36 }
export const arcade = { x: 284, z: 39, yaw: -0.532 }
export const nu = { x: 482.9, z: -268.1, yaw: 0.115 }
export const east = floorplan()
// Real weekday departures for Hankyu Osaka-Umeda (2025-02-22 revision, active
// 2026-12-15), on the same 18:18 JST simulation clock as JR Osaka Station.
export function departures(line: number, t: number) {
  return nextHankyuDepartures(line, t, 3)
}
const k = east.at(hankyu),
  a = east.at(arcade),
  n = east.at(nu),
  g = east.at()

// Carillon to the south block via the diagonal pedestrian bridge. Separate
// 1F exits serve the west curb of Route 176 and the Hankyu Terminal side.
g.passage(
  6,
  [
    [118.2, -83.9],
    [142.9, -83.3],
    [159.5, -80.3],
    [182, -73],
    [239, -53.3],
    [271, -40.1],
    [280, -44],
  ],
  7.4,
  'footbridge',
)
g.passage(
  6,
  [
    [154.9, -81],
    [154.9, -76.3],
  ],
  10,
  'footbridge',
)
// w553431474 and w557024424 flank the two walking lines on the
// common centre staircase (w330561954 and w1313244364).
g.stairs(0, 151.3, -59.5, 154.75, -75.3, 4.1, true)
export const northFlight = east.ramps.at(-1)!
g.passage(
  0,
  [
    [144, -55],
    [152, -57],
    [161, -57],
  ],
  10,
)
g.stairs(0, 266.2, -37.6, 255.7, -42, 1.27)
g.passage(
  6,
  [
    [257, -46],
    [255.1, -42],
  ],
  4.2,
  'footbridge',
)
g.passage(
  0,
  [
    [263, -39],
    [274, -35],
    [290, -28],
  ],
  7,
)
export const bridgePiers = [
  [146, -83],
  [176, -74.8],
  [216, -61.4],
  [245, -50.3],
]
for (const [x, z] of bridgePiers) g.block(0, x, z, 1.137, 1.137, 0, 5.88)
g.lane(6, 117, -85, 159, -81, 7)
g.lane(6, 159, -81, 267, -42, 13)

export const terminalBays: {
  x: number
  z: number
  width: number
  opening: boolean
  eastEntrance: boolean
  side: number
  j: number
}[] = []
for (const side of [-1, 1])
  for (const [lo, hi] of [
    [-250, -174],
    [-148, -1],
  ]) {
    const x = lo === -250 ? (side === 1 ? 38 : -49) : side === 1 ? 50 : -49
    const n = Math.round((hi - lo) / 5),
      width = (hi - lo) / n
    for (let j = 0; j < n; j++) {
      const edge = hi - width * (j + 1),
        east = side === 1 && lo === -148
      const end = east ? Math.min(-7.36, hi - width * j) : hi - width * j
      if (end - edge < 0.1) continue
      const span = end - edge,
        z = (end + edge) * 0.5,
        eastEntrance = east && j >= 20 && j <= 23
      const opening = j === 0 || j === n - 1 || j === 4 || j === 16 || eastEntrance
      terminalBays.push({ x, z, width: span, opening, eastEntrance, side, j })
      if (!opening) k.block(0, x, z, 0.16, span, 0, 5.93)
      if (!eastEntrance) k.block(0, x, edge, 0.52, 0.43, 0, 5.93)
      if (side === -1 && lo === -148) k.block(6, x, z, 0.83, span, 0, 5.98)
    }
  }

// Public space outside the two 2F fare lines and the 3F terminal gates.
// The southeast frontage recedes roughly 7 m before meeting its east
// return (PLATEAU 8e4695fb). The JR viaduct passes close to that corner.
export const terminalFront = [
  [-46.62, 0],
  [-33.3, 0],
  [25.02, 0],
  [35.2, -1.89],
  [47.5, -6.336],
  [50, -7.36],
]
export const terminalSpans = terminalFront.slice(1).map(([u, v], j) => {
  const [x, z] = terminalFront[j]
  const width = Math.hypot(u - x, v - z),
    yaw = Math.atan2(z - v, u - x)
  return { x: (x + u) / 2, z: (z + v) / 2, yaw, width, entry: j === 0, street: j <= 1 }
})
k.polygon(
  6,
  [
    [-51, -108],
    [49, -108],
    [49, -7.36],
    [47.5, -6.336],
    [35.2, -1.89],
    [25.02, 0.38],
    [17.3, 2],
    [-51, 2],
  ],
  'gallery',
)
k.floor(6, -43, -209, 37, -172)
k.floor(12, -44, -63, 43, -8)
k.floor(0, -49, -151, 52, 5.5)
k.floor(0, -49, -252, 38, -173)
k.floor(0, -48, -173, 44, -151, 'square')
k.passage(
  0,
  [
    [-1, 0],
    [-3, 6],
    [-19, 18],
    [-17, 47],
  ],
  19,
  'gallery',
)
k.passage(
  0,
  [
    [21, 3],
    [15, 24],
    [9, 43],
  ],
  12,
  'gallery',
)
k.passage(
  0,
  [
    [44, 0],
    [53, -22],
    [53, -107],
    [49, -162],
    [45, -213],
    [37, -253],
  ],
  9,
)
g.passage(
  0,
  [
    [417, -160],
    [422, -154],
    [416, -146],
  ],
  6,
)
k.passage(
  0,
  [
    [-40, -248],
    [-38, -253],
    [-7, -252],
    [40, -254],
  ],
  9,
)
k.stairs(0, -19, -8, -19, -20, 3.05, true)
k.stairs(0, 15, -8, 15, -20, 3.05, true)
k.stairs(6, -19, -29, -19, -41, 2.84, true)
k.stairs(6, 15, -29, 15, -41, 2.84, true)
k.stairs(0, 23, -207, 23, -195, 2.87, true)
k.stairs(0, -28, -207, -28, -195, 1.9)
// Tickets and the information counter both project beyond the gate line.
export const hkGates = [
  { y: 6, x: 0, z: -107.2, width: 96, d: 1 },
  { y: 12, x: 0, z: -62.2, width: 86, d: 1 },
  { y: 6, x: -3, z: -172.8, width: 80, d: -1 },
]
for (const { y, x, z, width, d } of hkGates) {
  k.block(y, x, z, width, 1.84, 0, 3.91)
  k.block(y, -18.52, z + d * 1.166, 9.732, 0.516, 0, 1.98)
  k.block(y, 18.52, z + d * 1.304, 9.178, 0.833, 0, 2.384)
}
// Glazed south wall, except for the opening at the JR footbridge.
for (const f of terminalSpans) if (!f.entry) k.block(6, f.x, f.z, f.width, 0.533, f.yaw, 5.87)
k.block(6, 0, 0.534, 23.421, 0.72, 0, 3.37)
for (const x of [-13.4, 13.4]) {
  for (const z of [-20, -41, -64, -84, -137]) k.block(0, x, z, 1.03, 1.03)
  for (const z of [-48, -73, -94]) k.block(6, x, z, 1.03, 1.03)
}
export const terminalBlocks: readonly (readonly [y: number, u: number, v: number, w: number, d: number])[] = [
  [0, -39, -49, 18, 70],
  [0, 41, -56, 15, 72],
  [0, -39, -115, 18, 44],
  [0, 41, -123, 15, 40],
  [6, -44, -71, 12, 62],
  [6, 42, -66, 11, 70],
  [6, 3, -39, 8, 47],
  [0, -39, -221, 11, 48],
  [0, 33, -218, 9, 43],
  [0, -5, -217, 23, 53],
  [6, -35.8, -191, 9, 28],
  [6, 32, -191, 8, 28],
]
for (const [y, u, v, w, d] of terminalBlocks) k.block(y, u, v, w, d)
// BIGMAN is a 4.6 x 2.6 m suspended display over the floor maps.
// Kinokuniya has its own doorway, sales floor and bookshelves behind it.
k.block(0, -0.5, -86, 5.64, 1.12)
for (const [u, v, U, V, count] of [
  [-5, 2, -5, -82, 14],
  [8, -81, 8, 2, 12],
  [-24, -131, -24, -18, 12],
  [26, -147, 26, -25, 14],
  [-38, -91, 34, -91, 10],
  [-27, -144, 31, -144, 10],
  [15, -236, 15, -151, 9],
  [-19, -185, 19, -185, 8],
  [-37, -159, 45, -159, 12],
])
  k.lane(0, u, v, U, V, count)
k.lane(6, -28, -20, -28, -101, 13)
k.lane(6, 23, -96, 23, -11, 11)
k.lane(6, -29, -74, 30, -74, 8)
k.lane(6, -30, -182, 26, -182, 9)
k.lane(12, -38, -53, 36, -53, 10)

// Hankyu Main Store: seven full-height windows and two arched entrances.
export const windows = [12, 22, 32, 53, 63, 73, 83]
a.floor(0, -10, -4, 10.8, 104, 'gallery')
a.floor(0, -16, 35, -10, 51, 'gallery')
a.floor(0, -15, 89, -10, 102, 'gallery')
for (const z of windows) a.block(0, -11.59, z, 4.62, 9.95)
export const arcadeColumns = [6.5, 17, 27, 37, 48, 58, 68, 78, 88, 101]
for (const z of arcadeColumns) {
  a.block(0, 8.23, z, 1.15, 1.63)
  a.block(0, -10, z, 1.42, 1.61)
}
export const terminalPosts = [-7, 7, 8, 9, 10].map((i) => {
  const x = i * 4.44
  const j = terminalFront.findIndex(([u]) => u >= x)
  const [u, v] = terminalFront[j - 1],
    [X, Z] = terminalFront[j]
  return { x, z: v + ((Z - v) * (x - u)) / (X - u) + (i < 0 ? 1 : -0.37) }
})
for (const { x, z } of terminalPosts) for (const y of [0, 6]) k.block(y, x, z, 0.37, 0.43, 0, 6)
for (let j = 0; j < 10; j++)
  for (const x of [279, 313]) {
    const z = -32 + j * 7,
      d = x === 279 ? 1 : -1
    g.block(0, x, z, 0.42, 0.49)
    g.block(0, x + d * 0.2, z + 2.94, 0.108, 2.34)
  }
export const movingWalk = { x: 296.8, z: 4.8, yaw: -0.46 }
const walkway = east.at(movingWalk)
for (const x of [-1.78, 0, 1.78]) walkway.block(0, x, 0, 0.141, 44)
walkway.lane(0, -0.89, 21, -0.89, -21, 5)
walkway.lane(0, 0.89, -21, 0.89, 21, 5)
export const doorClear = 4.68
export const arches = [
  [42.5, 9.23],
  [94.9, 10.3],
] as const
for (const [z, w] of arches)
  for (const side of [-1, 1]) {
    a.block(0, -12.3, z + side * (w / 2 + 0.4), 5.02, 0.68)
    a.block(0, -14.63, z + (side * w) / 2, 0.74, 0.24)
    a.block(0, -14.63, z + (side * (w + doorClear)) / 4, 0.52, (w - doorClear) / 2)
  }
a.lane(0, 3.65, 1, 3.65, 100, 13)
a.lane(0, -4, 99, -4, 2, 13)
g.passage(
  0,
  [
    [223, 145],
    [231, 128],
    [246, 106],
  ],
  10,
  'gallery',
)
g.passage(
  0,
  [
    [284, 36],
    [297, 40],
    [310, 46],
  ],
  10,
  'gallery',
)
g.passage(
  0,
  [
    [308, 32],
    [317, 37],
    [327, 42],
  ],
  8,
  'sidewalk',
)
g.passage(
  0,
  [
    [273, 39],
    [242, 38],
    [206, 38],
  ],
  10,
  'gallery',
)
// Eastern approach to the underpass at the ABC-MART building.
g.passage(
  0,
  [
    [382, -28],
    [392, -35],
    [394.3, -43],
    [400.1, -59.1],
    [403.3, -67.1],
    [411, -95],
  ],
  4.7,
)
// w590008363 is a short stepped drop into a half-sunken arcade. Extend
// its western approach for the full six metres between simulated floors.
g.passage(
  0,
  [
    [394, -43],
    [390, -49],
    [400, -59],
  ],
  5,
)
g.floor(-6, 400, -50, 406, -43, 'underground')
g.stairs(-6, 401, -46.7, 392.7, -49.1, 1.21)
g.passage(
  0,
  [
    [366, -8],
    [393, -23],
    [422, -16],
    [434, -15],
    [456, -18],
    [481, -22],
    [506, -23],
  ],
  5.5,
)
g.passage(
  0,
  [
    [431, -21],
    [432, -14],
    [438, -13],
  ],
  5,
)
g.passage(
  0,
  [
    [453, -15],
    [455, -22],
    [457, -23],
  ],
  4,
)
g.passage(
  0,
  [
    [481, -22],
    [482, -27],
  ],
  4,
)
g.passage(
  0,
  [
    [366, -11],
    [350, -12],
    [297, -29],
  ],
  6.4,
)
g.passage(
  0,
  [
    [364, -12],
    [369, -24],
    [373, -34],
  ],
  4.6,
)

// NU Chayamachi's 1F arcade runs from the pedestrian shopping lane to
// the eastern street through the building (OSM w509396427 / 428).
export const nuTree = { u: 14, v: -3.0, r: 1.08 }
export const chayamachiLamps = [-16, -10.5, -5.5]
n.passage(
  0,
  [
    [-23, 0],
    [54, 0],
  ],
  6.2,
  'gallery',
)
n.floor(0, 0, -8, 52, 6, 'gallery')
n.lane(0, -17, 1, 48, 1, 10)
n.block(0, nuTree.u, nuTree.v, nuTree.r * 2, nuTree.r * 2, 0, 4.2)
for (const u of chayamachiLamps)
  for (const side of [-1, 1]) n.block(0, u, side * 3.38, 0.24, 0.24, 0, 4.9)
for (const u of [7, 21, 36, 49]) n.block(0, u, -5.8, 0.72, 0.72, 0, 5.22)
// Open NU Chayamachi 1F north vertical-core lobby portal cleanly across u ∈ [8.2, 19.8]
// (between columns u = 7 and u = 21) while preserving flanking north shops & south frontage.
n.block(0, 4.2, -9.093, 8.0, 5.193, 0, 5.22)
n.block(0, 35.8, -9.093, 32.0, 5.193, 0, 5.22)
n.block(0, 26, 8.593, 51.6, 5.193, 0, 5.22)
for (const [z, d] of [
  [-20, 20],
  [14, 11],
])
  n.block(0, 0.76, z, 1.764, d + 0.54, 0, 9.846)
g.passage(
  0,
  [
    [431, -251],
    [443, -255],
    [450, -262],
    [459, -265],
    [483, -268],
  ],
  5.4,
)
g.lane(0, 447, -261, 483, -268, 6)

k.pin(
  0,
  0,
  -73,
  'bigman',
  'view',
  '阪急 BIGMAN',
  'Hankyu BIGMAN',
  '阪急ターミナルビジョン BIG MAN',
  '阪急三番街南馆一楼的会合地点。屏幕下方是楼层图，前方通往纪伊国屋书店。',
  'A meeting point in Sanbangai South. The floor maps sit below the screen, near Kinokuniya.',
)
k.pin(
  0,
  25,
  -58.24,
  'sanbangaiSouth',
  'mall',
  '阪急三番街南馆',
  'Hankyu Sanbangai South',
  '阪急三番街 南館',
  '由中央通道经过 BIGMAN 到书店，再往北是两馆之间的地面通道。',
  'The central passage leads past BIGMAN and the bookshop to the link between the two buildings.',
)
k.pin(
  0,
  15,
  -220,
  'sanbangaiNorth',
  'mall',
  '阪急三番街北馆',
  'Hankyu Sanbangai North',
  '阪急三番街 北館',
  '阪急车站下方的北馆。东侧出口外是茶屋町，二楼通往茶屋町口。',
  'Under the railway terminal, with Chayamachi to the east and the Chayamachi Gate on 2F.',
)
k.pin(
  0,
  10.8,
  -204.5,
  'brickMuseum',
  'mall',
  '阪急积木博物馆',
  'Hankyu Brick Museum',
  'HANKYU BRICK MUSEUM',
  '阪急三番街北馆一楼常设积木艺术长廊，免费展出日本首位乐高认证专业拼砌大师三井淳平的立体大作。',
  'Permanent free-admission brick art gallery on Hankyu Sanbangai North 1F showcasing 3D sculptures by LEGO Certified Professional Jumpei Mitsui.',
)
k.pin(
  6,
  2,
  -182,
  'chayamachiGate',
  'rail',
  '阪急茶屋町口',
  'Chayamachi Gate',
  '茶屋町口改札口',
  '阪急大阪梅田站北侧的二楼检票口，经北馆一楼前往 NU 茶屋町。',
  'The northern gate of Hankyu Osaka-Umeda. Descend through the North Building for NU Chayamachi.',
)
k.pin(
  12,
  0,
  -51,
  'hankyuThird',
  'rail',
  '阪急三楼检票口',
  'Hankyu 3F Gate',
  '阪急大阪梅田駅 3階改札口',
  '三条线的站台在检票口后方，依次通往京都、宝塚和神户。',
  'The terminal platforms beyond these gates serve the Kyoto, Takarazuka and Kobe lines.',
)
n.pin(
  0,
  7,
  0,
  'nuChayamachi',
  'mall',
  'NU 茶屋町',
  'NU Chayamachi',
  'NU茶屋町',
  '从阪急茶屋町口向东穿过冬季灯饰步道即到一楼长廊广场，冬季展示 NU! CHRISTMAS! 2026 编织圣诞树。',
  'East of Hankyu Chayamachi Gate along the lit shopping lane; the 1F Corridor Plaza hosts the NU! CHRISTMAS! 2026 tufted tree.',
)
