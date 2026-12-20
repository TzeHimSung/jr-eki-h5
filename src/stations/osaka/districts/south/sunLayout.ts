import type { LiftBank } from '../../../../core/lift.ts'
import { footprint, type Point } from '../../../../core/world.ts'
import type { Blade } from '../north/northRoofLayout.ts'
import { diningFloor } from '../north/northDiningLayout.ts'
import { floorplan } from '../../../../kit/floorplan.ts'

export const sunDecks = floorplan()
const a = sunDecks.at()
export const southExpress: LiftBank = {
  x: 50.54,
  z: 65.36,
  offset: 1.64,
  levels: [0, 56, 65],
  numbers: [1, 14, 16],
  name: { 'zh-CN': '南楼餐厅直达电梯', en: 'South Dining Express Lift' },
  stops: [
    { 'zh-CN': 'JR 大阪站 · 大丸梅田店', en: 'JR Osaka Station · Daimaru' },
    { 'zh-CN': 'LUCUA 南楼餐饮层', en: 'LUCUA South Dining' },
    { 'zh-CN': '太阳广场 · 餐饮层', en: 'Sun Plaza · South Dining' },
  ],
}
for (const y of southExpress.levels) a.block(y, southExpress.x, southExpress.z - 1.528, 6.6, 3.138, 0, 4.28)
a.pin(
  0,
  50.54,
  67.64,
  'southLift',
  'rail',
  '南楼东北直达电梯',
  'South Gate Northeast Lift',
  '北東レストランフロア直通エレベーター',
  '靠近 JR 大阪站南口，11、12 号电梯直达 LUCUA 南楼的 14F 和 16F。',
  'The northeast bank beside the JR South Gate links 1F to the restaurants on 14F and 16F.',
)

// The north setback and the curved southeastern addition are distinct
// on each floor. The upper eastern wing of 15F is an open atrium.
export const south14: Point[] = [
  [-62.22, 111.36],
  [-50.61, 111.36],
  [-50.61, 97.18],
  [-34.11, 97.18],
  [-34.11, 69.66],
  [-18.78, 69.66],
  [-18.78, 60.4],
  [57.32, 60.4],
  [57.32, 85.68],
  [58.82, 91.11],
  [58.53, 106.44],
  [56.76, 112.81],
  [52.64, 117.14],
  [46.71, 119.42],
  [37.91, 119.51],
  [37.24, 119.98],
  [-62.22, 119.98],
]
export const south15: Point[] = [
  [-29.85, 63.6],
  [-13.91, 63.6],
  [-13.91, 61.5],
  [10.31, 61.5],
  [10.31, 67.22],
  [34.42, 67.22],
  [34.42, 90.67],
  [23.04, 90.67],
  [23.04, 103.17],
  [18.41, 103.17],
  [18.41, 105.32],
  [-17.04, 105.32],
  [-17.04, 111.04],
  [-24.29, 111.04],
  [-24.29, 103.88],
  [-30.07, 103.88],
  [-30.07, 94.37],
  [-22.31, 94.37],
  [-22.31, 86.27],
  [-29.85, 86.27],
]
export const south16: Point[] = [
  [-61.88, 61.57],
  [58.18, 61.57],
  [58.18, 101.36],
  [57.34, 101.36],
  [57.34, 104.6],
  [22.24, 104.6],
  [22.24, 109.13],
  [-19.46, 109.13],
  [-19.46, 117.21],
  [-29.81, 117.21],
  [-29.81, 109.42],
  [-38.02, 109.42],
  [-38.02, 106.83],
  [-61.88, 106.83],
]
export const terraces: { y: number; ring: Point[] }[] = [
  {
    y: 60,
    ring: [
      [-28.28, 104.75],
      [17.97, 104.75],
      [17.97, 111.42],
      [19.51, 111.42],
      [19.74, 116.76],
      [-16.66, 116.91],
      [-16.66, 117.98],
      [-28.28, 117.98],
    ],
  },
  {
    y: 65,
    ring: [
      [17.89, 101.36],
      [57.34, 101.36],
      [57.03, 106.61],
      [55.38, 111.12],
      [51.27, 114.58],
      [45.73, 116.84],
      [17.89, 116.84],
    ],
  },
  {
    y: 70,
    ring: [
      [-61.35, 100.39],
      [-38, 100.39],
      [-38, 103.37],
      [-30.56, 103.37],
      [-30.56, 118.17],
      [-58.41, 118.17],
      [-58.41, 116.48],
      [-61.35, 116.48],
    ],
  },
]
for (const [y, ring] of [
  [56, south14],
  [60, south15],
  [65, south16],
] as const)
  a.polygon(y, ring, 'gallery')
for (const { y, ring } of terraces) a.polygon(y, ring, 'roofGarden')
a.stairs(56, -14.64, 100.92, -4.13, 100.92, 1.864, 'pair', 4)
a.stairs(60, -14.64, 100.92, -4.13, 100.92, 1.864, 'pair', 5)
a.stairs(56, 29.26, 78.78, 18.36, 78.78, 1.821, 'pair', 4)
a.stairs(60, 29.26, 78.78, 18.36, 78.78, 1.821, 'pair', 5)
a.stairs(60, 10.93, 112.79, 19.54, 112.79, 1.193, false, 5)
a.stairs(65, -24.82, 105.91, -35.72, 105.91, 1.53, false, 5)
a.pin(
  56,
  -6.36,
  75.11,
  'southDining14',
  'mall',
  'LUCUA 南楼餐饮层 14F',
  'LUCUA South Dining 14F',
  'ルクア サウス ダイニング 14F',
  '从东北侧的直达电梯进入。南侧餐厅临近阪神方向。',
  'Arrive by the northeast express lifts. The southern dining rooms face Hanshin.',
)
a.pin(
  65,
  34.96,
  73.33,
  'southDining16',
  'mall',
  'LUCUA 南楼餐饮层 16F',
  'LUCUA South Dining 16F',
  'ルクア サウス ダイニング 16F',
  '楼层中间是日式和西式餐厅，向南通往露天平台。',
  'The Japanese and Western restaurants open onto a passage to the southern terrace.',
)
a.pin(
  60,
  -0.37,
  112.71,
  'sunPlaza',
  'view',
  '太阳广场',
  'Sun Plaza',
  '太陽の広場',
  '南门大厦 15F 到 17F 的阶梯式庭院，木平台朝向梅田的南部街区。',
  'The stepped courtyards of South Gate Building extend from 15F to 17F above southern Umeda.',
)
a.pin(
  60,
  4.63,
  109.97,
  'sunClock',
  'view',
  '太阳时钟',
  'Sun Clock',
  '太陽の時計',
  '在白色的庭院墙面找金色放射状的时钟。',
  'A gold sunburst clock marks the white wall of the patio.',
)
export const sunDial = { x: 17.68, y: 63.31, z: 108.3 }
a.pin(
  65,
  34.26,
  111.48,
  'sunEast',
  'view',
  '太阳广场东侧露台',
  'Sun Plaza East Terrace',
  '太陽の広場 東デッキ',
  '沿南门大厦的弧形玻璃边缘眺望阪神百货和大阪站前大楼。',
  'The glass edge curves around the southeast corner above Hanshin and Osaka Ekimae.',
)
a.pin(
  70,
  -46.21,
  111.09,
  'sunWest',
  'view',
  '太阳广场西侧露台',
  'Sun Plaza West Terrace',
  '太陽の広場 西デッキ',
  '西侧较高的木平台，面向西梅田和希尔顿广场。',
  'The upper timber deck overlooks Nishi-Umeda and Hilton Plaza.',
)
a.pin(
  60,
  8.93,
  86.15,
  'capsules',
  'mall',
  '扭蛋世界',
  'Gacha World',
  'ガチャワールド',
  '十五层东侧扶梯附近的扭蛋店，邻近失物招领中心。',
  'The capsule shop on 15F is between the eastern escalator and the lost property counter.',
)

// LUCUA SOUTH publishes separate restaurant plans for 14F and 16F.
// Vacant and unfinished units on 14F are hoarded, not filled with
// future tenants from a later phase.
const east = Math.PI / 2,
  west = -east,
  north = Math.PI
export const lower = diningFloor(sunDecks, 56),
  upper = diningFloor(sunDecks, 65)
lower.run(-25.83, 80.36, east, 19.69, 8.01, [['青冥', 'chinese', '中国料理', 0x71312a]])
lower.run(-25.83, 96.64, east, 10.49, 8.05, [['牛たん焼き 仙台辺見', 'grill', '牛たん焼き', 0x474339]])
lower.run(-6.42, 72.81, 0, 15.84, 11.84, [['築地寿司清', 'sushi', '江戸前寿司', 0x4e3525]])
lower.run(20.91, 69.18, 0, 20.66, 8.31, [['カフェ グランシェ スイーツメゾン', 'cafe', 'スイーツ', 0x91444f]])
lower.run(13.31, 83.61, north, 20.69, 9.83, [
  ['江戸前うなぎ かわ祥', 'eel', 'うな重', 0x204b38],
  ['とんかつ 鶴群', 'fried', 'とんかつ', 0x87441e],
])
lower.run(13.31, 103.41, 0, 20.69, 9.91, [['与太呂', 'fried', '天ぷら', 0x38393a]])
lower.run(22.41, 112.12, west, 11.25, 6.28, [['本さち福や', 'western', '定食', 0x954331]])
lower.run(40.37, 108.65, north, 22.26, 8.72, [['GRILL＆BAR DINING 燦', 'grill', 'グリル', 0x231938]])
lower.run(33.27, 77.91, west, 12.23, 8.6, [['香りそばと手づくり豆冨 かさね', 'noodles', '蕎麦', 0x675138]])
lower.run(33.27, 94.1, west, 12.17, 9.48, [
  ['讃岐うどん しゃぶしゃぶ 粂屋', 'noodles', '讃岐うどん', 0x3c5561],
])
export const unoccupied = [
  { x: -8.47, z: 86.38, w: 20.78, d: 17.49 },
  { x: -46.57, z: 115.59, w: 30.36, d: 7.47 },
  { x: -5.56, z: 112.81, w: 33.54, d: 12.28 },
]
for (const { x, z, w, d } of unoccupied) a.block(56, x, z, w, d, 0, 3.72)

upper.run(-43.41, 72.88, 0, 26.91, 10.97, [
  ['宮崎しゃぶしゃぶ霧峰', 'hotpot', 'しゃぶしゃぶ', 0x6c2638],
  ['匠とんかつ まるかつ', 'fried', 'とんかつ', 0x1a3753],
])
upper.run(-9.99, 71.58, 0, 23.84, 9.63, [
  ['あ・らん', 'pancake', 'お好み焼き', 0x963226],
  ['大阪竹葉亭', 'eel', 'うな重', 0x483229],
])
upper.run(30.54, 71.68, 0, 31.64, 9.56, [
  ['浪速うを佐', 'sushi', '寿司', 0x982d27],
  ['銀座ハゲ天', 'fried', '天ぷら', 0x40371d],
])
upper.run(-35.33, 77.32, north, 13.65, 6.21, [['洋麺屋 五右衛門', 'italian', 'スパゲッティ', 0x5c4c2b]])
upper.run(-35.33, 90.92, 0, 13.65, 7.36, [['オムライスの店 卵と私', 'western', 'オムライス', 0x984525]])
upper.run(-26.1, 83.83, east, 13.21, 2.34, [['都野菜賀茂', 'western', 'ビュッフェ', 0x3e633a]])
upper.run(-2.63, 90.83, 0, 21.91, 13.54, [
  ['ベーカリーレストランサンマルク', 'western', 'ベーカリーレストラン', 0x473a30],
  ['がんこ 魚美酒進', 'seafood', '魚料理', 0x48222c],
])
upper.run(23.98, 90.85, 0, 16.68, 7.83, [['カフェ英國屋', 'cafe', '珈琲', 0x483018]])
upper.run(-40.47, 96.75, north, 41.15, 6.17, [
  ['石臼挽蕎麦 弦', 'noodles', '石臼挽蕎麦', 0x454e43],
  ['肉の匠 永田屋', 'grill', '焼肉', 0x663343],
])
upper.run(24.28, 96.75, north, 43.08, 7.38, [
  ['中国料理ロドス', 'chinese', '中国料理', 0x912b22],
  ['PIER30GRILL', 'grill', 'ハンバーグ', 0x263526],
  ['豆富料理と吟醸せいろ蒸し 八かく庵', 'hotpot', '豆富料理', 0x756445],
])

export const work15: Point[] = [
  [-29.67, 63.9],
  [-13.75, 63.9],
  [-13.75, 61.62],
  [2.12, 61.62],
  [2.12, 94.22],
  [-22.13, 94.22],
  [-22.13, 86.08],
  [-29.67, 86.08],
]
sunDecks.fixtures.push({ ...footprint(60, work15), height: 4.6 })
export const capsuleRows = [
  [12.25, 91.94, 12, Math.PI / 2],
  [21.35, 83.9, 12.54, Math.PI],
  [19.45, 86.37, 8.71, 0],
]
for (const [x, z, w, yaw] of capsuleRows) a.block(60, x, z, w, 1.13, yaw)
export const lostProperty = { x: -24.62, z: 98.85 }
a.block(60, lostProperty.x, lostProperty.z, 8.27, 3.62, east, 4.51)
a.block(60, 27.94, 70.73, 12.51, 6.52, 0, 4.59)
a.block(60, 33.25, 80.89, 12.64, 2.08, west, 4.59)
// The east well has a planted wall on the descending side, not a
// freestanding screen at the end of a belt.
export const showCabinets = [
  { x: 23.69, z: 82.31, w: 4.317, d: 1.07, yaw: north, seat: true },
  { x: 33.95, z: 79.25, w: 3.482, d: 0.616, yaw: west, seat: false },
]
for (const c of showCabinets) a.block(65, c.x, c.z, c.w, c.d, c.yaw, 1.912)
for (const y of [60, 65]) a.block(y, 23.81, 76.57, 10.68, 0.488, 0, y === 60 ? 5 : 3.37)
for (const y of [56, 65]) {
  const end = y === 56 ? 57.21 : 58.07,
    back = y === 56 ? 60.504 : 61.664
  a.block(y, (53.865 + end) / 2, 68.081, end - 53.865, 11.638, 0, y === 56 ? 3.65 : 4.45)
  a.block(y, (47.24 + end) / 2, (back + 62.262) / 2, end - 47.24, 62.262 - back, 0, 4.28)
}
export const restSeat = { x: 41.832, z: 80.718, r: 1.956 }
const bench: Point[] = Array.from({ length: 24 }, (_, i) => {
  const { x, z, r } = restSeat
  return [
    +(x + r * Math.cos((i * Math.PI) / 12)).toFixed(3),
    +(z + r * Math.sin((i * Math.PI) / 12)).toFixed(3),
  ]
})
sunDecks.fixtures.push({ ...footprint(65, bench), height: 2.84 })
export const wallFlowers = [81.67, 93.18]
for (const z of wallFlowers) a.block(65, 50.795, z, 0.624, 3.971, 0, 2.446)
a.lane(56, 45.32, 71.78, 45.32, 107.97, 7)
a.lane(56, -21.65, 75.03, 16.33, 75.03, 10)
a.lane(56, -19.97, 94.31, -20.28, 105.21, 4)
a.lane(60, 6.42, 72.56, 6.42, 99.67, 7)
a.lane(60, -16.57, 104.08, 15.19, 104.08, 7)
a.lane(65, -52.21, 74.86, 48.67, 74.86, 19)
a.lane(65, -51.85, 93.29, 49.13, 93.29, 22)
a.lane(65, 11.22, 74.86, 11.22, 94.1, 6)
a.lane(65, -18.14, 74.26, -18.1, 102.8, 8)
a.lane(60, -13.25, 112.92, 9.63, 112.92, 5)
a.lane(65, 22.32, 111.86, 52.31, 111.86, 6)
a.lane(70, -56.28, 110.68, -36.7, 110.68, 5)

// Glass windscreens follow the actual stepped deck. Enclose each public
// outline only once; leave the two outdoor flights and the gallery doors open.
type Finish = 'door' | 'wall' | 'glass' | 'rail' | 'clock'
export const screens: { y: number; x: number; z: number; yaw: number; width: number; finish: Finish }[] = []
function screen(y: number, x1: number, z1: number, x2: number, z2: number, finish: Finish = 'wall') {
  const yaw = Math.atan2(z1 - z2, x2 - x1),
    width = Math.hypot(x2 - x1, z2 - z1)
  const x = (x1 + x2) / 2,
    z = (z1 + z2) / 2
  screens.push({ x, y, z, yaw, width, finish })
  if (finish !== 'door')
    a.block(
      y,
      x,
      z,
      width,
      finish === 'clock' ? 0.32 : 0.163,
      yaw,
      finish === 'rail' ? 1.78 : y === 56 ? 3.87 : 4.87,
    )
}
for (const [y, outline] of [
  [56, south14],
  [60, south15],
  [65, south16],
] as const) {
  for (const i of outline.keys()) {
    if ((y === 60 && i === 10) || (y === 65 && (i === 4 || i === 6))) continue
    const u = outline[i],
      v = outline[(i + 1) % outline.length]
    const pane =
      (y === 56 && i >= 8) || (y === 60 && [8, 11, 12].includes(i)) || (y === 65 && [5, 10].includes(i))
    screen(y, ...u, ...v, pane ? 'glass' : 'wall')
  }
}
screen(60, -17.04, 105.32, -16.22, 105.32, 'glass')
screen(60, -16.22, 105.32, -11.58, 105.32, 'door')
screen(60, -11.58, 105.32, -3.15, 105.32, 'glass')
screen(60, -3.15, 105.32, 3.15, 105.32, 'door')
screen(60, 3.15, 105.32, 17.97, 105.32, 'glass')
screen(60, -28.28, 104.75, -24.29, 104.75, 'wall')
screen(60, 17.97, 105.32, 17.97, 111.42, 'clock')
screen(60, 17.97, 111.42, 19.51, 111.42, 'wall')
screen(60, 19.63, 114.16, 19.74, 116.76, 'rail')
screen(65, 22.24, 104.6, 47.62, 104.6, 'glass')
screen(65, 47.62, 104.6, 52.41, 104.6, 'door')
screen(65, 52.41, 104.6, 57.34, 104.6, 'glass')
screen(65, -19.46, 109.13, 18.54, 109.13, 'glass')
screen(65, 18.54, 109.13, 21.87, 109.13, 'door')
screen(65, 21.87, 109.13, 22.24, 109.13, 'glass')
screen(65, 57.34, 104.6, 57.03, 106.61, 'rail')
screen(65, 17.89, 109.13, 17.89, 111.43, 'rail')
screen(65, 17.89, 114.14, 17.89, 116.84, 'rail')
for (const [j, { y, ring }] of terraces.entries()) {
  for (let i = 0; i < ring.length; i++) {
    if ((!j && i < 4) || (j === 1 && (i < 2 || i === ring.length - 1))) continue
    screen(y, ...ring[i], ...ring[(i + 1) % ring.length], j === 2 && i <= 3 ? 'wall' : 'rail')
  }
}

// Ancillary rooms and the local (non-express) banks complete the ends
// of the galleries. Their doors are not shortcuts into adjacent floors.
type Counter = 'lift' | 'wc' | 'baby' | 'smoke' | 'info'
export const stations: {
  x: number
  y: number
  z: number
  yaw: number
  w: number
  d: number
  type: Counter
}[] = []
function service(y: number, x: number, z: number, w: number, d: number, yaw: number, type: Counter) {
  stations.push({ x, y, z, w, d, yaw, type })
  a.block(y, x, z, w, d, yaw, y === 56 ? 3.66 : 4.47)
}
service(56, -16.54, 66.12, 4.05, 6.82, 0, 'lift')
service(56, 6.35, 64.91, 8.02, 8.49, 0, 'lift')
service(56, 36.66, 64.93, 10.52, 8.51, 0, 'baby')
service(56, 54.17, 81.43, 11.23, 5.94, west, 'lift')
service(56, 55.35, 95.61, 14.53, 5.44, west, 'wc')
service(56, -42.4, 104.49, 13.1, 15.74, east, 'smoke')
service(56, -17.91, 100.643, 2.274, 1.34, west, 'info')
service(56, -26.8, 115.44, 7.78, 7.89, north, 'lift')
service(60, -25.436, 114.484, 5.872, 5.286, east, 'lift')
service(60, 7.91, 64.07, 4.47, 4.58, 0, 'lift')
service(60, 28.16, 89.02, 9.94, 3.03, north, 'wc')
service(65, -25.89, 66.65, 7.56, 9.57, 0, 'lift')
service(65, 9.97, 66.42, 8.71, 9.31, 0, 'lift')
service(65, -51.98, 84.11, 19.11, 13.37, 0, 'wc')
service(65, 54.52, 87.43, 15.72, 6.82, west, 'wc')
service(65, -18.24, 96.79, 2.37, 1.34, north, 'info')
service(65, -24.73, 114.34, 9.83, 5.47, north, 'lift')

export const furniture: {
  x: number
  y: number
  z: number
  size: number
  kind: 'tree' | 'bed' | 'banner' | 'table'
}[] = []
function item(y: number, x: number, z: number, size: number, kind: (typeof furniture)[number]['kind']) {
  furniture.push({ x, y, z, size, kind })
  const ring: Point[] = []
  const sides = kind === 'table' || kind === 'banner' ? 12 : 8
  for (let i = 0; i < sides; i++) {
    const angle = ((i + 0.5) * Math.PI * 2) / sides
    ring.push([+(x + Math.sin(angle) * size).toFixed(3), +(z + Math.cos(angle) * size).toFixed(3)])
  }
  sunDecks.fixtures.push({
    ...footprint(y, ring),
    height: kind === 'banner' ? 4.41 : kind === 'tree' ? 4.19 : kind === 'bed' ? 2.03 : 1.09,
  })
}
for (const x of [-14, -9.82, -5.64, -1.46, 2.72, 6.9]) {
  item(60, x, 114.41, 0.33, 'banner')
  item(60, x, 109.08, 0.33, 'banner')
  item(60, x + 1.74, 115.12, 1.036, 'table')
}
for (const x of [-11.74, -7.56, -3.38, 0.8]) item(60, x, 108.82, 1.07, 'table')
for (const [y, x, z, r] of [
  [60, -18.13, 115.62, 1.64],
  [65, 24.71, 107.56, 2.27],
  [65, 32.01, 107.41, 2.15],
  [65, 41.68, 107.67, 2.32],
  [65, 46.98, 113.92, 1.93],
  [65, 53.66, 108.21, 2.079],
  [65, 28.14, 114.51, 1.81],
  [70, -56.97, 104.82, 2.34],
  [70, -46.8, 104.77, 2.32],
  [70, -34.08, 113.89, 2.22],
  [70, -54.1, 114.02, 2.07],
  [70, -40.51, 114.89, 1.97],
])
  item(y, x, z, r, 'tree')
for (const [y, x, z] of [
  [65, 36.51, 114.98],
  [65, 45.94, 108.11],
  [70, -59.31, 111.72],
  [70, -40.02, 102.62],
]) {
  item(y, x, z, 1.527, 'bed')
}

const express = ['1F 直通エレベーター', 'Express Elevators to 1F', '↑'] as const
const southDining = ['ルクア サウス ダイニング', 'LUCUA SOUTH DINING', '↑'] as const
export const southBlades: Blade[] = [
  { x: 43.63, y: 58.875, z: 70.692, width: 3.09, yaw: east, front: southDining, back: express },
  {
    x: -21.68,
    y: 58.875,
    z: 95.72,
    width: 4.615,
    yaw: 0,
    front: southDining,
    back: ['エスカレーター  ・  太陽の広場', 'Escalator   /   Taiyo Plaza   15F', '←'],
  },
  {
    x: 30.73,
    y: 58.875,
    z: 103.61,
    width: 4.19,
    yaw: 0,
    front: ['北東エレベーター', 'Northeast Elevators', '↑'],
    back: southDining,
  },
  {
    x: 8.32,
    y: 63.256,
    z: 99.537,
    width: 4.645,
    yaw: 0,
    front: ['ガチャワールド', 'Gacha World', '↑'],
    back: ['太陽の広場', 'Taiyo-no-hiroba Plaza', '↑'],
  },
  {
    x: -17.759,
    y: 63.256,
    z: 98.82,
    width: 4.077,
    yaw: east,
    front: ['お忘れ物センター', 'Lost & Found', '↑'],
    back: ['エスカレーター', 'Escalators    14F  /  16F', ''],
  },
  { x: 38.56, y: 68.307, z: 74.702, width: 4.633, yaw: east, front: southDining, back: express },
  {
    x: 15.74,
    y: 68.308,
    z: 93.837,
    width: 4.721,
    yaw: east,
    front: ['太陽の広場    15F・17F', 'Taiyo Plaza   /   Escalators', '↑'],
    back: ['お手洗い    ・   太陽の広場', 'Restrooms   /   Taiyo Plaza', '↑'],
  },
  {
    x: -21.99,
    y: 68.271,
    z: 105.876,
    width: 3.873,
    yaw: east,
    front: ['太陽の広場    17F', 'Taiyo-no-hiroba Plaza', '↑'],
    back: southDining,
  },
]

export const lowerDirectories = [
  [-2.43, 77.59, north],
  [41.884, 74.369, east],
  [-5.2, 106.62, north],
]
export const upperDirectories = [
  [58.072, 76.661, west],
  [-0.874, 109.024, north],
  [-59.213, 61.662, 0],
]
