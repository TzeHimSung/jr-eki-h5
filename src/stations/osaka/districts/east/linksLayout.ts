import { localPoint, type Point } from '../../../../core/world.ts'
import { floorplan, curtain } from '../../../../kit/floorplan.ts'
import { shops } from '../interiors/retailRows.ts'
import { stationLeases } from '../../station/stationLeases.ts'

export const linksPlan = floorplan()
const { building, fronts: linksEdges } = curtain(linksPlan)
const { row, rows: linksRows } = shops(linksPlan)
export { linksEdges, linksRows }
const p = linksPlan.at()
const origin = { x: 0, z: 0, yaw: 0 }
const pi = Math.PI
// The long northern curtain wall and the shop aisle share a tangent.
// +u runs from the hotel corner towards Shibata; +v points indoors.
export const linksC = { x: 101.72, z: -235.08, yaw: Math.atan2(-40.48, 94.98) }
const avenue = linksPlan.at(linksC)
const northDoor = (u: number) => avenue.point(u, 0)[0]
export const aDeck = { x: 143, z: -119.464568, yaw: Math.atan2(0.1, 93.7) }

// South edge from PLATEAU 30063c01, north tangent from the tower survey.
// 2F glazing is recessed behind the public promenade (w766957710).
export const southOutline: Point[] = [
  [68.11, -138.6],
  [68.45, -131.7],
  [69.3, -129.2],
  [70.6, -126.8],
  [72.5, -124.3],
  [74.6, -122.5],
  [76.9, -121.2],
  [79.5, -120.1],
  [82.5, -119.4],
  [176.2, -119.5],
  [182.1, -120.5],
  [186.2, -122],
  [190.8, -124.6],
  [195.2, -128.3],
  [198.6, -132.4],
  [201.8, -137],
  [205.6, -143.4],
  [208.8, -149.9],
  [210.7, -154.6],
  [211.5, -157.3],
  [211.7, -160],
  [210.9, -163.4],
  [209.2, -166.5],
  [207.3, -168.4],
  [204.9, -169.9],
  [202, -170.8],
  [198.3, -170.8],
  [194, -169.8],
  [192.8, -169.5],
  [157.6, -169.3],
  [121.4, -184.8],
  [86, -184.7],
  [80.9, -184.7],
  [78.5, -183.3],
  [77.6, -181.4],
  [72, -158.7],
  [71.7, -151.6],
]
export const newFront: Point[] = [
  [194, -169.8],
  [194.7, -175],
  [199.8, -176.2],
  [203.2, -178.4],
  [205.8, -182],
  [207.1, -185.4],
  [207.3, -189],
  [206, -194.9],
  [203.9, -198.1],
  [199.2, -201],
  [107.6, -239.4],
  [103.3, -240.6],
  [100.7, -239.8],
  [96.4, -236.4],
  [92.8, -231],
  [89.4, -223.9],
  [81.1, -190.2],
  [83.1, -186.8],
  [86, -184.7],
  [121.4, -184.8],
  [157.6, -169.3],
  [192.8, -169.5],
]
export const groundOutline: Point[] = [
  ...southOutline.slice(0, 28),
  [194.7, -175],
  [199.8, -176.2],
  [203.2, -178.4],
  [204.44, -183.1],
  [204.81, -188.7],
  [201.92, -192.2],
  [196.7, -194.6],
  [linksC.x, linksC.z],
  avenue.point(-7.87, -0.36),
  avenue.point(-7.89, 6.63),
  [92.04, -224.25],
  [82.1, -190.2],
  [78.5, -183.3],
  [77.6, -181.4],
  [72, -158.7],
  [71.7, -151.6],
]
for (const y of [-6, 0, 6]) {
  const walls: Point[] =
    y === -6
      ? [
          ...groundOutline.slice(0, 22),
          [213.45, -167.32],
          [215.17, -183.8],
          [214, -191.73],
          // Harves and the food alley extend below the northern setback.
          avenue.point(108.33, -5.758),
          avenue.point(3.752, -5.62),
          ...groundOutline.slice(35),
        ]
      : y === 0
        ? [
            ...groundOutline.slice(0, 18),
            [210.426, -153.767],
            [211.579, -158.201],
            ...groundOutline.slice(20),
          ]
        : groundOutline
  building(
    origin,
    walls,
    y,
    y === -6
      ? [
          [8, 130, 11.7],
          [9, 179.15, 6.04],
          [10, 184.15, 4.43],
        ]
      : y === 6
        ? [
            // Enter at the end of B or by the east corner. The 2F face
            // opposite the A bridge is an advertising wall, not a door.
            [0, -133.4, 5.74],
            [11, 187.7, 4.84],
            // Stop before the shallow return into the Shibata corner.
            [27, -172.737, 4.37],
            [34, northDoor(101.31), 4.22],
            [34, northDoor(1.83), 3.55],
            [38, -202.64, 8.5],
          ]
        : [
            [3, -125.7, 3.52],
            [8, 173.3, 3.204],
            [12, 193.4, 4.52],
            [18, -155.96, 4.438],
            [34, northDoor(6.08), 4.11],
            [36, -236.747, 3.371],
            [38, -202.64, 8.5],
          ],
  )
}
// Reserve the screen, side direction panels and plinth in front of the mullions.
linksPlan.at(aDeck).block(6, 0, 0.236, 9.79, 0.452, 0, 3.37)
p.pin(
  6,
  143,
  -116.82,
  'linksA',
  'mall',
  '友都八喜 A 连桥',
  'Yodobashi Bridge A',
  'ヨドバシ梅田 Aデッキ',
  '从钟琴广场过桥，正面是横屏。沿外廊左转到西侧入口和 B 连桥，右转到东侧入口。',
  'Cross from Carillon Plaza to the screen, then turn left for the west entrance and Bridge B or right for the east entrance.',
)
export const hoshi = { x: 146.86, z: -204.65, yaw: -0.398 }
export const hotelHeight = 149.34
export const roofLine: Point[] = [
  [-40.5, -11.7],
  [41, -11.7],
  [42.8, -9.1],
  [42.8, 10.81],
  [-41.8, 10.81],
  [-41.8, -10],
]

export const linksDeck: Point[] = [
  [65.3, -137.5],
  [65.3, -132.8],
  [66.4, -128.9],
  [67.9, -125.8],
  [69.8, -123],
  [73, -120.4],
  [76.4, -118.5],
  [81.5, -117],
  [143, -116.9],
  [177.9, -116.5],
  [183.7, -117.9],
  [188.7, -120],
  [195.3, -124.6],
  [198.8, -128],
  [206.2, -139],
  [211.6, -149],
  [214.9, -156.4],
  [216.2, -161.4],
  [213.6, -167.3],
  [208.3, -171.3],
  [207, -174.6],
  [213.4, -190.7],
  [197.7, -198.1],
  [93.2, -242.5],
  [78.3, -188],
  [76.7, -185.3],
  [69.6, -158.9],
  [69.1, -153],
  [65.3, -137.5],
]
export const yodoBridges: Point[][] = [
  [
    [4.7, -128.1],
    [35.6, -127.9],
    [68.1, -133.4],
  ], // w850399264
  [
    [142.9, -83.3],
    [143.3, -87.2],
    [143, -116.9],
  ], // w1313244355
]
for (const approach of yodoBridges) p.passage(6, approach, 6.1, 'footbridge')
// Adjacent sides share an exact mitre. Square caps on every short map
// segment would turn the two rounded corners into a jagged sawtooth.
const normals = linksDeck.slice(1).map(([x, z], i) => {
  const dx = x - linksDeck[i][0],
    dz = z - linksDeck[i][1],
    len = Math.hypot(dx, dz)
  return [dz / len, -dx / len]
})
export const deckEdges = linksDeck.map(([x, z], i) => {
  const [a, b] = normals[(i + normals.length - 1) % normals.length]
  const [u, v] = normals[i % normals.length]
  const scale = 3.38 / Math.max(0.82, 1 + a * u + b * v)
  return [-1, 1].map((side): Point => [x + side * scale * (a + u), z + side * scale * (b + v)])
})
for (let j = 1; j < deckEdges.length; j++) {
  const [a, b] = deckEdges[j - 1],
    [u, v] = deckEdges[j]
  p.polygon(6, [a, b, v, u], 'footbridge')
}
// The northern deck bends away from the straight curtain by up to
// 31 cm. Carry the paving across both doorways before extracting rails.
for (const door of linksEdges.filter((f) => f.open && f.y === 6 && f.z < -191 && f.yaw > 2.7)) {
  const half = door.length * 0.5 + 0.38
  linksPlan.at(door).floor(6, -half, -0.61, half, 2.362, 'footbridge')
}
p.passage(0, linksDeck, 10.32)
p.passage(
  0,
  [
    [123, -112.65],
    [164, -112.21],
  ],
  8.21,
)
p.passage(
  0,
  [
    [75.3, -188.9],
    [78, -207],
    [84.2, -231.5],
    [92.4, -245.8],
  ],
  7.08,
)
p.passage(
  0,
  [
    [186.1, -117],
    [201.5, -126.2],
    [210.4, -134],
    [218.3, -151.9],
  ],
  8.66,
)
p.passage(
  0,
  [
    [67.1, -144.3],
    [59.4, -118.2],
    [54, -107],
  ],
  5.94,
)
p.passage(
  0,
  [
    [186, -116],
    [221, -182],
    [231, -197],
  ],
  7.2,
)
p.passage(
  6,
  [
    [77.8, -203.2],
    [90.6, -201.1],
  ],
  6.61,
  'footbridge',
)
p.passage(
  6,
  [
    [75.3, -188.9],
    [81.3, -187.3],
  ],
  5.8,
  'footbridge',
)
p.passage(
  6,
  [
    [207, -174.6],
    [192.8, -171.7],
  ],
  5.74,
  'footbridge',
)
p.passage(
  6,
  [
    [93.2, -242.5],
    [99.3, -242.3],
    [103.1, -237.8],
  ],
  6.2,
  'footbridge',
)
p.passage(
  6,
  [
    [217.9, -191.3],
    [213.4, -190.7],
  ],
  5.71,
  'footbridge',
)
p.polygon(
  0,
  [
    [82, -236],
    [84, -252],
    [96, -255],
    [112, -242],
    [112, -225],
    [93, -226],
  ],
  'sidewalk',
)
p.passage(
  0,
  [
    [78.44, -199.1],
    [80.3, -206],
    [91, -238],
  ],
  7.4,
)
p.passage(
  -6,
  [
    [175.2, -108.6],
    [190.9, -136.6],
    [193, -141.2],
    [183.4, -157.34],
  ],
  8.86,
  'subway',
)
p.passage(
  -6,
  [
    [130.4, -110.81],
    [130.3, -126.9],
    [130.1, -136.6],
  ],
  8.8,
  'subway',
)
p.stairs(0, 77.79, -198.4, 75.3, -188.9, 1.43)
// Grid stair 3-2 emerges on the southern pavement. The shop wall
// returns along the well, leaving the top approach on the street side.
p.stairs(-6, 173.16, -128.689, 173.3, -119.1, 1.597)
export const exitFour = linksPlan.ramps.at(-1)!
export const fourHead = { x: exitFour.to.x, z: exitFour.to.z, yaw: Math.atan2(exitFour.dx, exitFour.dz) }
const four = linksPlan.at(fourHead)
for (const d of [-1, 1]) four.block(0, d * 1.784, -exitFour.length * 0.5, 0.337, exitFour.length, 0, 3.681)
four.block(0, 0, -exitFour.length - 0.146, 3.88, 0.315, 0, 3.683)
four.pin(
  0,
  0,
  1.21,
  'metro4',
  'rail',
  '梅田站 4 号口',
  'Umeda Exit 4',
  '地下鉄梅田駅 4号出入口',
  '友都八喜南侧的固定楼梯，通往地下铁御堂筋线北检票口。',
  'Stairs on the south side of Yodobashi to the Midosuji Line North Gate.',
)

// At 3-4, street node n5916069662 locates the fixed steps, not the
// centre of the much wider opening. Facing up, both belts are to the left.
const [vx, vz] = localPoint(202.7, -153.4, linksC.yaw, -1.987, 13.61)
export const visionSite = { x: vx, z: vz, yaw: linksC.yaw }
const entrance = linksPlan.at(visionSite)
export const linksVoid = [
  [-5.56, -13.55],
  [5.56, -13.55],
  [5.56, 1.37],
  [-5.56, 1.37],
].map(([x, z]) => entrance.point(x, z))
entrance.stairs(-6, -2.102, -1.36, -2.102, -13.61, 1.936, 'pair')
export const visionBelts = linksPlan.ramps.at(-1)!
entrance.stairs(-6, 1.987, -1.36, 1.987, -13.61, 1.921)
export const exitFive = linksPlan.ramps.at(-1)!
entrance.pin(
  0,
  1.91,
  -16.066,
  'metro5',
  'rail',
  '梅田站 5 号口',
  'Umeda Exit 5',
  '地下鉄梅田駅 5号出入口',
  'LINKS 东侧中庭的楼梯与双向扶梯，下至地下美食街和梅田站北检票口。',
  'Stairs and paired escalators inside the LINKS east atrium, above the food alley approach and Umeda North Gate.',
)
export const glassCore = { u: 4.808, v: -11.308, w: 1.164, d: 3.117 }
for (const y of [-6, 0]) entrance.block(y, glassCore.u, glassCore.v, glassCore.w, glassCore.d, 0, 5.9)
entrance.lane(-6, -2.898, 2.166, -1.393, 13.77, 4)
entrance.lane(0, -2.763, -15.914, 8.012, -16.085, 4)

for (const d of [-1, 1]) entrance.block(0, d * 5.56, -6.09, 0.17, 14.92)
entrance.block(0, 0, 1.37, 11.28, 0.17)
export const wellEnds = [
  [-5.568, -4.038],
  [3.908, 5.568],
]
for (const [lo, hi] of wellEnds) entrance.block(0, (lo + hi) * 0.5, -13.637, hi - lo, 0.124, 0, 1.124)
p.stairs(0, 143.3, -137.8, 143.3, -153.24, 2.7, true)
p.stairs(-6, 114, -202.1, 114, -188.5, 2.61, true)
p.stairs(0, 120.26, -188.83, 120.26, -203.1, 2.6, true)
p.stairs(-6, 185, -180.4, 185, -168.6, 1.89, true)
p.stairs(0, 185, -166.62, 185, -154.2, 2.51, true)

p.pin(
  6,
  112.6,
  -158.06,
  'yodobashiCamera',
  'mall',
  '友都八喜相机卖场',
  'Yodobashi Camera',
  'ヨドバシカメラ マルチメディア梅田',
  '二层的相机和镜头柜台。东侧通往钟表区，北边接 LINKS UMEDA。',
  'Cameras and lenses on 2F. The east side leads to watch displays and the north aisle to LINKS UMEDA.',
)
p.pin(
  0,
  124.3,
  -156.59,
  'phoneHall',
  'mall',
  '友都八喜手机卖场',
  'Yodobashi Mobile',
  'ヨドバシカメラ  携帯電話',
  '一层有手机、配件和文具。沿扶梯上楼到相机卖场，下楼到电脑卖场。',
  'The ground-floor mobile and stationery departments sit between the PC department downstairs and cameras above.',
)
p.pin(
  6,
  88.71,
  -201.16,
  'respire',
  'mall',
  '阪急龙仕柏酒店入口',
  'Hotel Hankyu Respire Entrance',
  'ホテル阪急レスパイア大阪  2階入口',
  '穿过西侧木格组子门廊进入酒店入口大厅，可乘阪急龙仕柏酒店直通穿梭电梯直达 8F 或 9F 空中大堂、Grigliato CUÓCA 餐厅与日式空中庭园。',
  'Enter through the west kumiko portal into the hotel foyer and ride the Hotel Hankyu RESPIRE Express Shuttle Lift directly to 8F or the 9F Sky Lobby, Grigliato CUÓCA & Japanese Sky Garden.',
)
const [ox, oz] = avenue.point(115.614, 15.43)
export const oishii = { x: ox, z: oz, yaw: -0.295 }
const stalls = linksPlan.at(oishii)
stalls.pin(
  -6,
  4.29,
  2,
  'oishii',
  'mall',
  'LINKS 地下美食横丁',
  'Oishii Mono Yokocho',
  'オイシイもの横丁',
  '商场地下一层的餐饮街，南侧通往御堂筋线梅田站。',
  'The B1 dining street connects to the Midosuji Line at Umeda via the south exit.',
)

// Three distinct sales floors. Keep the southern circulation aisle and
// the two broad cross connections to the neighbouring tower continuous.
export const demoTables: {
  x: number
  y: number
  z: number
  type: 'phone' | 'camera' | 'computer'
  w: number
}[] = []
export const columns: Point[] = []
for (const x of [85.2, 99.8, 112.6, 125.4, 137.8, 150.9, 169.06, 180.36]) {
  for (const z of [-134.56, -169.86]) {
    columns.push([x, z])
    for (const y of [-6, 0, 6]) p.block(y, x, z, 0.972, 0.972)
  }
}
for (const y of [-6, 0, 6]) {
  const type = y === 6 ? 'camera' : y < 0 ? 'computer' : 'phone'
  for (const x of [93.4, 106.2, 119, 131.8, 157.86, 173.6]) {
    for (const z of [-141.46, -150.07, -161.84, -170.5]) {
      if (
        (z === -170.5 && x > 145) ||
        (x === 173.6 && z === -161.84) ||
        (x === 173.6 && z === -141.46 && y === -6)
      )
        continue
      const w = x > 145 ? 8.04 : 8.75
      // Reserve the angled landing next to the large curved screen.
      const center = y === 0 && x === 173.6 && z === -141.46 ? 170.42 : x
      p.block(y, center, z, w, 1.422)
      demoTables.push({ x: center, y, z, w, type })
    }
  }
  p.lane(y, 81.6, -156.86, 174.34, -156.86, 12)
  p.lane(y, 94, -130, 149, -130, 9)
  p.lane(y, 102, -179.51, 170, -179.51, 8)
  p.lane(y, 127.54, -133, 127.54, -177, 6)
}
p.lane(6, 9, -128, 34, -128, 7)
p.lane(6, 35, -128, 64, -132.7, 9)
p.lane(6, 143, -85.6, 143, -116.95, 6)
p.lane(6, 80.6, -117.03, 139, -117, 8)
p.lane(6, 108, -116.8, 178, -116.62, 9)
p.lane(6, 111, -195, 173.2, -181, 9)

const [ainz, uniqlo, burger] = stationLeases.links.stores
// Leave a full-width aisle inside the northern glazing. The old rows
// tapered to a dead end at Shibata and looked through their stock rooms.
export const cWindows = [
  { y: 6, start: -0.28, end: 18.13, store: ainz[0] },
  { y: 6, start: 32.68, end: 82.21, store: uniqlo[0] },
  { y: 0, start: 32.68, end: 48.13, store: 'PLST' },
  { y: 0, start: 48.13, end: 82.21, store: uniqlo[0] },
]
export const shopLine = 6.06
const stock = 8.94
for (const { start, end, y } of cWindows)
  avenue.block(y, (start + end) * 0.5, (shopLine + stock) * 0.5, end - start, stock - shopLine, 0, 4.73)
row(linksC, 6, 8.925, 20.97, 18.41, 0, 20.97 - stock, [ainz], 4.73)
row(linksC, 6, 57.445, 19.63, 49.53, 0, 19.63 - stock, [uniqlo], 4.97)
row(origin, 6, 194.17, -165.97, 11.2, pi, 5.09, [burger], 4.73)
row(
  linksC,
  0,
  57.445,
  19.63,
  49.53,
  0,
  19.63 - stock,
  [
    ['PLST', 'dress', '#f7f4f2', '#333'],
    ['UNIQLO', 'dress', '#bd2125', '#fff'],
  ],
  4.94,
)
row(linksC, 0, 4.51, 18.55, 13.62, 0, 8.25, [['FamilyMart', 'grocery', '#18826a']], 4.62)
export const marion = { x: 5.01, z: shopLine, yaw: pi, w: 5.331, depth: 10.3 - shopLine }
avenue.block(0, marion.x, marion.z + 0.5 * marion.depth, marion.w, marion.depth, 0, 3.942)
export const atm = { x: -6.612, z: 4.111, yaw: pi / 2 }
avenue.block(0, atm.x, atm.z, 0.998, 1.573, 0, 2.407)

export const cPiers = [0, 6].flatMap((y) =>
  Array.from({ length: y === 0 ? 8 : 12 }, (_, k) => {
    const u = y === 0 ? 9.28 + k * 7.53 : 4.986 + k * 5.224
    const v = 0.847
    const sides = y === 6 && k === 11 ? [-1] : [-1, 1]
    avenue.block(y, u, v, 1.768, 1.546, 0, 3.763)
    return { u, v, y, sides }
  }),
)
for (const y of [0, 6]) {
  avenue.lane(y, 1.86, 3.437, 89.31, 3.437, 11)
  avenue.lane(y, 23.53, 3.46, 23.53, 21.74, 4)
}
avenue.pin(
  0,
  36.69,
  3.297,
  'linksC',
  'mall',
  'LINKS 北侧连廊',
  'LINKS North Passage',
  'リンクス梅田 C連絡通路',
  '北面玻璃幕墙内的连廊。沿着柱屏经过 PLST 和优衣库，向西可到可丽饼柜台与便利店。',
  'Follow the digital pillars inside the north windows past PLST and UNIQLO. The crepe counter and convenience store are at the west end.',
)
row(
  origin,
  0,
  80.56,
  -156.98,
  29,
  pi / 2 - 0.06,
  5.65,
  [
    ['スマートフォン', 'electronics'],
    ['携帯電話', 'electronics'],
    ['SIMカード', 'electronics'],
  ],
  4.7,
)
row(
  visionSite,
  0,
  -10.118,
  -5.991,
  11.68,
  -pi / 2,
  3.17,
  [
    ['文房具', 'books'],
    ['日用品', 'grocery'],
  ],
  4.67,
)
row(origin, 6, 80.81, -157.2, 28.12, pi / 2 - 0.055, 5.13, stationLeases.yodobashi.stores, 4.77)
row(
  origin,
  6,
  190.18,
  -145.54,
  22.78,
  -pi / 2,
  6.09,
  [
    ['腕時計', 'watches'],
    ['時計修理・電池交換', 'watches'],
  ],
  4.77,
)
row(
  origin,
  6,
  105.83,
  -183.36,
  29.2,
  0,
  9.08,
  [
    ['理美容家電', 'electronics'],
    ['ヨドブルーム SAKE', 'spirits'],
  ],
  4.57,
)
row(
  origin,
  -6,
  81.36,
  -155.4,
  29,
  pi / 2,
  6.28,
  [
    ['ノートパソコン', 'electronics'],
    ['周辺機器', 'electronics'],
  ],
  4.21,
)
row(
  origin,
  -6,
  146.5,
  -195.9,
  48.57,
  -0.358,
  14.21,
  [
    ['スギ薬局', 'perfume'],
    ['マクドナルド', 'takeaway'],
    ['ハーベス', 'grocery'],
  ],
  4.06,
)
row(
  origin,
  -6,
  104.5,
  -212,
  21,
  0,
  9.87,
  [
    ['わしたショップ', 'grocery'],
    ['みどりの雑貨屋', 'plants'],
  ],
  4.12,
)
row(
  oishii,
  -6,
  6.612,
  -1.186,
  21.687,
  -pi / 2,
  3.281,
  [
    ['漁師酒場あらき', 'bento'],
    ['竹乃屋', 'bento', '#591a21'],
    ['中華そば 桐麺', 'bento'],
    ['くれおーる', 'bento'],
  ],
  4.19,
)
row(
  visionSite,
  -6,
  -8.921,
  -6.336,
  18.581,
  pi / 2,
  4.22,
  [
    ['貢茶', 'coffee'],
    ['青山フラワーマーケット', 'plants'],
    ['Starbucks Coffee', 'coffee'],
  ],
  4.19,
)
row(
  oishii,
  -6,
  2.82,
  -1.66,
  17.26,
  pi / 2,
  2.774,
  [
    ['堂山食堂', 'bento', '#54372b'],
    ['ボトルバード', 'spirits', '#812c1f'],
    ['ニューすしセンター200', 'bento', '#252729'],
  ],
  4.15,
)
row(
  oishii,
  -6,
  -2.82,
  -1.66,
  17.26,
  -pi / 2,
  2.774,
  [
    ['ODD', 'spirits', '#37291d'],
    ['函館函太郎', 'bento'],
    ['ビストロ酒場 ウオスケ', 'bento', '#40332c'],
  ],
  4.15,
)
row(
  oishii,
  -6,
  0.088,
  -13.936,
  19.882,
  0,
  3.714,
  [
    ['肉処 大阪ブラウン', 'bento', '#591e20'],
    ['うまいもん酒場 源喜', 'bento', '#734434'],
    ['焼肉ジャパン', 'bento', '#83241c'],
    ['大衆中華酒場 若林', 'bento', '#933727'],
  ],
  4.13,
  ['grill', 'seafood', 'grill', 'chinese'],
)
row(oishii, -6, -17.111, -12.883, 9.62, 0, 3.721, [['鈴音', 'bento', '#23424b']], 4.11, ['seafood'])
row(oishii, -6, -10.714, 0.128, 7.96, pi / 2, 2.887, [['ポンパドウル', 'takeaway', '#a21925']], 4.11, [
  'cakes',
])
for (const u of [-4.48, 4.19]) stalls.lane(-6, u, -12.555, u, 11.98, 9)
export const pubCrates: Point[] = [
  [5.59, 10.81],
  [5.7, 4.64],
  [5.62, -6.58],
  [-6.18, 2.56],
  [-6.16, 10.74],
]
for (const [x, z] of pubCrates) stalls.block(-6, x, z, 0.47, 1.16)
row(
  origin,
  -6,
  145.13,
  -173.95,
  25,
  0.183,
  5.57,
  [
    ['Apple shop', 'electronics', '#212325'],
    ['タブレット', 'electronics'],
  ],
  4.16,
)
export const roundScreen = { x: 180.59, z: -125.97 }
p.block(-6, roundScreen.x, roundScreen.z, 1.98, 1.98)
export const curveSite = { x: 174.462, z: -132.112, yaw: 0.302 }
linksPlan.at(curveSite).block(-6, 0, -0.727, 10.43, 1.77, 0)
export const atriumPosts = [
  [-5.88, -1.71, 3],
  [-5.88, -6.62, 2],
  [5.88, -3.22, 1],
  [5.88, -8.41, 1],
]
for (const [x, z] of atriumPosts) for (const y of [-6, 0]) entrance.block(y, x, z, 1.29, 1.29)
export const hotelDoor = { x: 93.12, z: -202.12, yaw: -pi / 2 + 0.247 }
for (const y of [0, 6])
  for (const s of [-1, 1])
    p.block(y, ...localPoint(hotelDoor.x, hotelDoor.z, hotelDoor.yaw, s * 4.115, 0), 3.83, 0.23, hotelDoor.yaw)
export const tunnelSupports: Point[] = []
for (const approach of yodoBridges) {
  for (let i = 1; i < approach.length; i++) {
    const [x, z] = approach[i - 1],
      [X, Z] = approach[i]
    const l = Math.hypot(X - x, Z - z),
      a = Math.atan2(X - x, Z - z)
    const n = Math.ceil(l / 4.8)
    for (let j = 0; j < n; j++)
      for (const side of [-1, 1]) {
        if (i === 2 && j === n - 1 && approach === yodoBridges[0]) continue
        const q = localPoint(x, z, a, side * 2.83, (l * (j + 0.5)) / n)
        p.block(6, ...q, 0.18, 0.19, a)
        tunnelSupports.push(q)
      }
  }
}
