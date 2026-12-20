import { localPoint, type Point } from '../../../../core/world.ts'
import { floorplan, type Site } from '../../../../kit/floorplan.ts'
import { shops } from '../interiors/retailRows.ts'
import type { Lease } from '../interiors/retail-print.ts'
import { arcade } from '../east/eastLayout.ts'
import { lockerBays } from '../east/depachikaLayout.ts'

// Ground frame from the paired rail alignments, not the axes of the
// street-level shops. Every gate faces local +Z towards the public side.
export const m16 = { x: 177.34, z: 26.36, yaw: -0.268 }
export const t20 = { x: 199.54, z: 357.4, yaw: -0.258 }
export const y11 = { x: -190.5, z: 263.8, yaw: -0.6132 }
export const jr44 = { x: -127.7, z: 444.8, yaw: -0.626 }
const origin = { x: 0, z: 0, yaw: 0 }
export const interchangeService = {
  M16: {
    name: '梅田',
    en: 'Umeda',
    line: '御堂筋線',
    lineZh: '御堂筋线',
    lineEn: 'Midosuji Line',
    color: '#e5171f',
  },
  T20: {
    name: '東梅田',
    en: 'Higashi-Umeda',
    line: '谷町線',
    lineZh: '谷町线',
    lineEn: 'Tanimachi Line',
    color: '#522886',
  },
  Y11: {
    name: '西梅田',
    en: 'Nishi-Umeda',
    line: '四つ橋線',
    lineZh: '四桥线',
    lineEn: 'Yotsubashi Line',
    color: '#0078ba',
  },
  HS01: {
    name: '大阪梅田',
    en: 'Osaka-Umeda',
    line: '阪神電車',
    lineZh: '阪神本线',
    lineEn: 'Hanshin Railway',
    color: '#005bac',
  },
  'JR-H44': {
    name: '北新地',
    en: 'Kitashinchi',
    line: 'JR東西線',
    lineZh: 'JR 东西线',
    lineEn: 'JR Tozai Line',
    color: '#e4007f',
  },
} as const
// Fixed directions rather than a departure board with fictitious live times.
export const interchangeTracks: Record<
  keyof typeof interchangeService,
  readonly [track: string, jp: string, zh: string, en: string][]
> = {
  M16: [
    ['1', 'なんば・天王寺・なかもず', '难波・天王寺・中百舌鸟', 'Namba, Tennoji, Nakamozu'],
    ['2', '新大阪・箕面萱野', '新大阪・箕面萱野', 'Shin-Osaka, Minoh-kayano'],
  ],
  T20: [
    ['1', '天満橋・天王寺・八尾南', '天满桥・天王寺・八尾南', 'Temmabashi, Tennoji, Yaominami'],
    ['2', '都島・大日', '都岛・大日', 'Miyakojima, Dainichi'],
  ],
  Y11: [['1·2', '本町・なんば・住之江公園', '本町・难波・住之江公园', 'Hommachi, Namba, Suminoekoen']],
  HS01: [['1-4', '尼崎・甲子園・神戸三宮', '尼崎・甲子园・神户三宫', 'Amagasaki, Koshien, Kobe-Sannomiya']],
  'JR-H44': [
    ['1', '尼崎・宝塚・三ノ宮', '尼崎・宝冢・三之宫', 'Amagasaki, Takarazuka, Sannomiya'],
    ['2', '京橋・四条畷・松井山手', '京桥・四条畷・松井山手', 'Kyobashi, Shijonawate, Matsuiyamate'],
  ],
}
const service = interchangeService
type Code = keyof typeof service
type Mode = 'out' | 'in' | 'both' | 'am'
export type TransferGate = Site &
  (typeof service)[Code] & { code: Code; y: number; exit: string; mode: Mode; width: number; lanes: number }
export const stations: TransferGate[] = []
export const transfers = floorplan()
const g = transfers.at(),
  m = transfers.at(m16),
  t = transfers.at(t20),
  n = transfers.at(y11),
  j = transfers.at(jr44)
const { row, rows: metroRows } = shops(transfers)
export { metroRows }
const pi = Math.PI
function gate(
  code: Code,
  base: Site,
  exit: string,
  u: number,
  v: number,
  a: number,
  width: number,
  lanes: number,
  mode: Mode = 'both',
  y = -6,
) {
  const [x, z] = localPoint(base.x, base.z, base.yaw, u, v)
  const s = { code, x, z, y, yaw: base.yaw + a, width, lanes, exit, mode, ...service[code] }
  stations.push(s)
  const at = transfers.at(s)
  at.floor(y, -width / 2, -7.51, width / 2, 5.68, y === -6 ? 'subway' : 'gallery')
  at.block(y, 0, -3.125, width, 8.75)
}

type Rank = 'north' | 'central' | 'tanimachi'
export const videoPiers: (Site & { hall: Rank; inch: number })[] = []
function pillar(base: Site, u: number, v: number, hall: Rank) {
  const [x, z] = localPoint(base.x, base.z, base.yaw, u, v)
  const yaw = base.yaw + (hall === 'tanimachi' ? 0 : pi / 2)
  const inch = hall === 'central' ? 65 : 55
  videoPiers.push({ x, z, yaw, hall, inch })
  g.block(-6, x, z, inch === 65 ? 1.18 : 1.012, 1.046, yaw)
}

export const closedCores: { site: Site; code: Code; x: number; z: number; width: number; depth: number }[] =
  []
function core(site: Site, code: Code, x: number, z: number, width: number, depth: number) {
  closedCores.push({ site, code, x, z, width, depth })
  transfers.at(site).block(-6, x, z, width, depth)
}

// Midosuji Line. The middle passage runs right across the railway,
// between two north-facing banks and the third bank opposite them.
m.floor(-6, -30.9, -131, 28, -109, 'subway')
m.floor(-6, -25.1, -10.7, 23.06, 11, 'subway')
m.floor(-6, -20.38, 88, 27.83, 117.7, 'subway')
gate('M16', m16, '北改札', 0, -110.32, pi, 29.41, 12)
gate('M16', m16, '中北西改札', -7.4, -9.38, 0, 14.36, 7)
gate('M16', m16, '中北東改札', 7.4, -9.38, 0, 14.36, 7)
gate('M16', m16, '中南改札', -2.46, 9.32, pi, 22.41, 10)
gate('M16', m16, '南改札', -1.4, 91.86, 0, 24.8, 11)
core(m16, 'M16', 0, -59.62, 29.07, 85.28)
core(m16, 'M16', -1.6, 50.44, 24.33, 67.82)
core(m16, 'M16', 0, -13.65, 0.492, 8.42)
for (const u of [-16.6, -9.98, -3.32, 3.32, 9.98, 16.6]) {
  for (const v of [-116.44, -123.98]) pillar(m16, u, v, 'north')
  pillar(m16, u, -0.11, 'central')
}
m.lane(-6, -25.4, -120.08, 24.8, -120.08, 10)
m.lane(-6, -22.2, -4.81, 18.52, -4.81, 11)
m.lane(-6, 20.73, 4.57, -23.02, 4.57, 11)
m.lane(-6, 23.2, 102.26, -11.9, 102.26, 11)
// 3-series west passage, the Hankyu approach and the two northern drugstores.
m.passage(
  -6,
  [
    [-28, -121.9],
    [-34.8, -121.9],
    [-53.7, -106],
    [-69.74, -91.7],
  ],
  10.94,
  'subway',
)
m.passage(
  -6,
  [
    [23.72, -120.07],
    [36, -120.14],
    [57.7, -123.51],
    [75.4, -134.55],
  ],
  9.57,
  'subway',
)
row(
  m16,
  -6,
  -22.91,
  -127.86,
  12.03,
  0,
  5.56,
  [['ココカラファイン地下鉄梅田駅前店', 'pharmacy', '#df5b24']],
  3.87,
)
row(m16, -6, 9.34, -127.67, 13.53, 0, 5.53, [['ココカラファイン梅田店', 'pharmacy', '#dd521c']], 3.84)
g.passage(
  -6,
  [
    [169, -88],
    [178, -98],
    [196.3, -107.4],
    [214.2, -95.66],
  ],
  11,
  'subway',
)
g.passage(
  -6,
  [
    [265, -84.37],
    [265.4, -60],
    [277.89, -34.7],
  ],
  9.66,
  'subway',
)
g.passage(
  -6,
  [
    [150.9, 22.3],
    [156.73, 49.52],
    [169.92, 54.33],
  ],
  8.1,
  'subway',
)

// ekimo is the single bank of shops along the passage between the
// middle and south concourses, east of the paid halls.
export const ekimo: Lease[] = [
  ['オーエスドラッグ', 'pharmacy', '#17416e'],
  ['LUNA EARTH', 'jewelry'],
  ['karendo', 'plants', '#513934'],
  ['メガネスーパーコンタクト', 'glasses'],
  ['ノムラクリーニング', 'dress', '#244c90'],
  ['MUJI com', 'lifestyle', '#781f2f'],
  ['UNIQLO', 'dress', '#b51d18'],
  ['JINS', 'glasses', '#181821'],
  ['三井住友銀行  ATM', 'atm', '#166345'],
  ['八天堂', 'bakery'],
  ['J・マーケット', 'exchange', '#2c5484'],
  ['ミスタードーナツ', 'donut', '#a6351b'],
]
m.polygon(
  -6,
  [
    [9, -0.11],
    [26.56, -0.11],
    [34.17, 109.37],
    [9, 109.37],
  ],
  'subway',
)
row(m16, -6, 23.92, 55.56, 88.36, -pi / 2 + 0.07, 6.62, ekimo, 3.94)
m.lane(-6, 15.84, 7.41, 22.42, 100.31, 22)
m.pin(
  -6,
  0.34,
  2.91,
  'metroUmeda',
  'rail',
  '地铁梅田站',
  'Metro Umeda',
  '御堂筋線 梅田駅 中改札付近 M16',
  '御堂筋线中北东、中北西与中南三个检票区之间，向西通往 JR 御堂筋口，东侧连通阪急百货。',
  'Between the three central gates of the Midosuji Line. JR is west and Hankyu Department Store is east.',
)
m.pin(
  -6,
  0.16,
  -120.02,
  'metroNorth',
  'rail',
  '梅田站北检票口',
  'Umeda North Gate',
  '御堂筋線 梅田駅 北改札',
  '两排竖屏之间是检票区外通道，西侧可去友都八喜，东侧通往阪急三番街。',
  'The passage between the two rows of screens leads to Yodobashi in the west and Hankyu Sanbangai in the east.',
)
m.pin(
  -6,
  -1.23,
  101.81,
  'metroSouth',
  'rail',
  '梅田站南检票口',
  'Umeda South Gate',
  '御堂筋線 梅田駅 南改札',
  '南侧接阪神大阪梅田站和 Whity 地下街，北侧沿 ekimo 前往中改札区。',
  'Near Hanshin Osaka-Umeda and the Whity galleries. Follow ekimo north to the central passage.',
)
m.pin(
  -6,
  18.6,
  56.19,
  'ekimo',
  'mall',
  'ekimo 梅田',
  'ekimo Umeda',
  'エキモ梅田',
  '御堂筋线检票区外，一排店铺连接中南改札和南改札。',
  'The shops on the public side of the Midosuji Line between the central and south ticket gates.',
)

// The Tanimachi Line curves at the north end. Its two small gates are
// both exit-only. The 14 digital pillars follow the single bent spine.
t.floor(-6, -8.53, -118.66, 8.54, 55.61, 'subway')
t.passage(
  -6,
  [
    [0, -92],
    [2.38, -112],
    [6.1, -130],
    [8.2, -155.42],
  ],
  13.44,
  'subway',
)
gate('T20', t20, '北東改札', 8.36, -88.32, -pi / 2, 13.12, 6, 'out')
gate('T20', t20, '北西改札', -8.36, -88.29, pi / 2, 13.03, 6, 'out')
gate('T20', t20, '中西改札', -8.36, -27.39, pi / 2, 19.84, 8)
gate('T20', t20, '中東改札', 8.36, -4.12, -pi / 2, 15.98, 7, 'am')
gate('T20', t20, '南改札', 0.02, 46.3, pi, 16.91, 7)
for (let i = 0; i < 14; i++) {
  const z = -115.36 + i * 5.58
  pillar(t20, Math.max(0, -z - 91.5) * 0.099, z, 'tanimachi')
}
// Osaka Metro currently closes entrances 6 and 7 on the east side.
export const eastClosures = [
  { number: 6, v: 6.44 },
  { number: 7, v: 17.11 },
]
for (const { v } of eastClosures) t.block(-6, 8.37, v, 0.48, 4.58)
t.lane(-6, 3.41, -110.2, 3.41, 39.3, 20)
t.lane(-6, -3.37, 36.9, -3.37, -110, 19)
row(
  t20,
  -6,
  7.93,
  -63.23,
  18.24,
  -pi / 2,
  5.06,
  [
    ['ハートアップ5mini', 'glasses', '#28558a'],
    ['エーワンベーカリー', 'bakery', '#612921'],
  ],
  3.82,
)
t.pin(
  -6,
  -1.98,
  -27.3,
  'higashi',
  'rail',
  '东梅田站',
  'Higashi-Umeda',
  '谷町線 東梅田駅 中西改札 T20',
  '谷町线中西改札外，沿显示屏走廊向北可达 Whity 梅田。北东和北西两处只供出站。',
  'The central west gate faces the public passage. Both northern gates are exit only; the screens lead towards Whity.',
)
t.pin(
  -6,
  2.94,
  -89.65,
  'higashiNorth',
  'rail',
  '东梅田站北通道',
  'Higashi-Umeda North Passage',
  '東梅田駅 北東・北西改札前',
  '两侧都是出站专用检票机。沿通道向南是中西改札。',
  'Both side gates are exit only. The central west gate is farther south along the passage.',
)
t.pin(
  -6,
  1.48,
  38.11,
  'higashiSouth',
  'rail',
  '东梅田站南检票口',
  'Higashi-Umeda South Gate',
  '東梅田駅 南改札',
  '邻近大阪站前第 4 大楼和谷町线南侧的出口。',
  'The south ticket gates face the passage from Osaka Ekimae Building 4.',
)

// The Yotsubashi terminal has separate entry and exit halls at its north
// end, rather than a single row of two-way gates.
n.floor(-6, -8.94, -85.05, 8.87, 93.17, 'subway')
gate('Y11', y11, '北改札', -9, -62.01, pi / 2, 15.91, 5, 'out')
gate('Y11', y11, '中改札', -9, -37.72, pi / 2, 19.48, 6, 'in')
gate('Y11', y11, '南改札', -9, 68.34, pi / 2, 23.31, 8)
n.passage(
  -6,
  [
    [1, 77],
    [-3, 94],
    [0.5, 115],
  ],
  10.23,
  'subway',
)
n.lane(-6, -2.54, -72.14, -2.54, 78.1, 18)
row(y11, -6, 8.25, -59.15, 12.83, -pi / 2, 4.46, [['ミスターミニット', 'repair', '#ae2333']], 3.81)
row(y11, -6, 8.34, 36.7, 9.25, -pi / 2, 4.02, [['Metro Opus', 'grocery', '#4c3340']], 3.87)
n.pin(
  -6,
  -2.48,
  -41.41,
  'nishi',
  'rail',
  '西梅田站',
  'Nishi-Umeda',
  '四つ橋線 西梅田駅 中改札 Y11',
  '四桥线中改札只进站，北改札只出站。北侧连通希尔顿广场和 HERBIS。',
  'The central gate is entrance only, the north gate exit only. Hilton Plaza and Herbis are to the north.',
)
n.pin(
  -6,
  -2.17,
  68.34,
  'nishiSouth',
  'rail',
  '西梅田站南检票口',
  'Nishi-Umeda South Gate',
  '西梅田駅 南改札',
  '南改札外可通往 JR 北新地站和大阪站前第 1 大楼。',
  'This end of the Yotsubashi Line connects with JR Kitashinchi and Osaka Ekimae Building 1.',
)

// JR-H44 lies on the paired w185737610 and w865638716 alignments.
j.floor(-6, -89, -14.82, 88, -5.66, 'subway')
j.floor(-6, -91, -15.18, -51.45, 14.61, 'subway')
j.floor(-6, 52, -15.4, 94, 15.13, 'subway')
gate('JR-H44', jr44, '西改札口', -63.51, 0, -pi / 2, 17.87, 7)
gate('JR-H44', jr44, '東改札口', 62.58, 0, pi / 2, 17.86, 6)
core(jr44, 'JR-H44', 0, 0, 112.2, 14.02)
j.lane(-6, -76, -11.04, 86, -11.04, 18)
j.pin(
  -6,
  71.2,
  0.49,
  'kitashinchi',
  'rail',
  '北新地站',
  'Kitashinchi',
  'JR東西線 北新地駅 東改札口 JR-H44',
  '东改札口位于大阪站前大楼南面，顺地下通道回到 DIAMOR。',
  'The JR Tozai Line east gate is south of the Osaka Ekimae buildings. The underground passage leads back to Diamor.',
)
j.pin(
  -6,
  -71.9,
  0.81,
  'kitashinchiWest',
  'rail',
  '北新地站西检票口',
  'Kitashinchi West Gate',
  '北新地駅 西改札口',
  '西改札口经站外地下通路连接四桥线西梅田站。',
  'The public corridor at the west ticket gates connects to Nishi-Umeda on the Yotsubashi Line.',
)

// Opposing B1 entrances share one closed paid core. The East Gate is
// at the end of the tracks a whole level lower, not in that B1 passage.
gate('HS01', origin, '西口', -66.87, 159.7, -pi / 2, 24.12, 6)
gate('HS01', origin, '百貨店口', -16.31, 162.26, pi / 2, 22.97, 6)
core(origin, 'HS01', -41.57, 160.24, 35.67, 20.7)
g.floor(-6, -96, 141.91, -64.3, 180.84, 'subway')
g.floor(-6, -20.1, 139.95, 12.24, 182.73, 'subway')
g.pin(
  -6,
  -76.18,
  159.49,
  'hanshinWest',
  'rail',
  '阪神大阪梅田站西口',
  'Hanshin West Gate',
  '阪神大阪梅田駅 西口',
  '沿车站西侧通路前往 JR 樱桥口、西梅田和 HERBIS。',
  'At the western gates, passages lead to JR Sakurabashi, Nishi-Umeda and Herbis.',
)
export const eastHall: Point[] = [
  [111.48, 129.4],
  [157.36, 129.4],
  [170.54, 141.16],
  [170.54, 178.81],
  [111.48, 178.81],
]
gate('HS01', origin, '東口', 119.6, 155.56, pi / 2, 32.71, 13, 'both', -12)
g.polygon(-12, eastHall, 'gallery')
g.floor(-6, 137.18, 128.36, 170.81, 181.74, 'subway')
g.stairs(-12, 144.16, 154.82, 144.16, 142.13, 2.19, true)
g.stairs(-12, 150.85, 162.14, 150.85, 174.07, 2.16, true)
g.lane(-12, 126.37, 141.16, 126.37, 172.46, 7)
g.lane(-12, 131.22, 157.63, 163.93, 157.63, 6)
g.pin(
  -12,
  130.32,
  155.3,
  'hanshinEast',
  'rail',
  '阪神大阪梅田站东口',
  'Hanshin East Gate',
  '阪神大阪梅田駅 東口',
  '东口与阪神电车站台同层。两组楼梯和扶梯分别通往御堂筋线一侧和百货店一侧的地下通道。',
  'At track level. Two banks of stairs and escalators rise to the Midosuji and department store passages above.',
)

// OSM entrances and open stepped ways. A mapped stair shorter than our
// normalised storey is extended on its lower end, keeping the exit fixed.
export const exits: [string, number, number, number, number, number, number][] = [
  ['M16', 142.4, -64, 132.3, -64, 1.81, 1],
  ['M16', 130.27, -76.62, 139.8, -76.3, 1.28, 0],
  ['9', 129.26, 354.84, 138.6, 357.3, 1.35, 0],
  ['F-34', 168.53, 263.72, 171.7, 273.1, 1.32, 0],
  ['D-57', -110.83, 406.04, -115.9, 414.1, 1.31, 0],
  ['D-58', -101.16, 411.68, -106.4, 420, 1.31, 0],
  ['D-51', -95.97, 382.81, -90.7, 374.3, 1.31, 0],
  ['11-4', -243.16, 342.46, -235, 348.2, 1.25, 0],
  ['11-21', -166.7, 435.72, -172.3, 443.9, 1.17, 0],
  ['11-23', -114.2, 473.97, -119.8, 482, 1.21, 0],
]
for (const [, x, z, X, Z, w, belt] of exits) {
  g.stairs(-6, x, z, X, Z, w, !!belt)
  g.passage(
    -6,
    [
      [x, z],
      [X, Z],
    ],
    w * 2 + 1.84,
    'subway',
  )
}
g.passage(
  -6,
  [
    [137, -83.21],
    [127, -76.83],
    [130.27, -76.62],
  ],
  5.91,
  'subway',
)
g.passage(
  -6,
  [
    [137, -66.3],
    [145.54, -64],
    [148.3, -68.1],
  ],
  6.94,
  'subway',
)
g.passage(
  -6,
  [
    [141, 362],
    [134.13, 355.64],
    [126.7, 354.43],
    [132.37, 348],
  ],
  6.56,
  'subway',
)
g.passage(
  -6,
  [
    [151, 253],
    [166.36, 258],
    [168.53, 263.72],
  ],
  5.39,
  'subway',
)
g.passage(
  -6,
  [
    [-166.7, 435.72],
    [-182.21, 425.73],
    [-191.04, 412.43],
    [-188, 402],
  ],
  5.96,
  'subway',
)
g.passage(
  -6,
  [
    [-114.2, 473.97],
    [-91.4, 490.71],
    [-82.72, 495.6],
    [-75, 492],
    [-66.14, 484.06],
  ],
  6.4,
  'subway',
)

// Facilities outside the fare lines use the operator's B1/B2 shop
// numbering. The old juice counter was moved with the East Gate works.
const stationStores = shops(transfers)
const stand = stationStores.row
export const transferShops = stationStores.rows
stand(origin, -12, 131.85, 135.31, 17.34, 0, 5.69, [['LAWSON', 'grocery', '#1677b7', '#ffffff']], 3.86)
stand(
  origin,
  -6,
  -78.29,
  174.44,
  19.76,
  pi,
  5.89,
  [
    ['ミスタードーナツ', 'donut'],
    ['ミンガス', 'bento', '#2f302b'],
  ],
  3.86,
)
stand(origin, -6, -10.04, 174.28, 11.62, pi, 6.92, [['ドトールコーヒー', 'coffee', '#393734']], 3.85)
stand(origin, -6, -9.96, 149.42, 11.85, 0, 5.64, [['ココカラファイン', 'pharmacy', '#d35823']], 3.85)
stand(jr44, -6, 82.62, -11.62, 15.09, 0, 3.48, [['7-ELEVEN Heart-in', 'grocery', '#f8f9ef', '#245938']], 3.55)
export const juice = { x: 166.81, z: 166.53, yaw: -pi / 2 }
export const juiceWidth = 5.71
const standAt = transfers.at(juice)
standAt.block(-12, 0, -1.84, juiceWidth, 3.72)
standAt.pin(
  -12,
  0.1,
  5.33,
  'mixJuice',
  'mall',
  '梅田混合果汁店',
  'Umeda Mix Juice',
  '元祖大阪梅田ミックスジュース 大阪梅田本店',
  '阪神大阪梅田站东口外的现调果汁柜台。收银机两侧排着六台搅拌机。',
  'This juice counter faces the Hanshin East Gate concourse. Six mixers flank the register.',
)
export const juiceStaff = [-0.68, 0.68].map((u) => {
  const [x, z] = standAt.point(u, -1.53)
  return { x, y: -12, z, yaw: juice.yaw, role: 'food' as const }
})
export const lanterns: Point[] = []
for (const x of [128.87, 137.96, 156.93, 165.12])
  for (const z of [139.83, 151.71, 164.16, 173.74]) {
    if ((x === 165.12 && z > 162) || (x === 128.87 && z === 139.83)) continue
    g.block(-12, x, z, 1.16, 1.22)
    lanterns.push([x, z])
  }

export const stationLockers: (Site & { y: number })[] = []
function lockers(base: Site, u: number, v: number, angle: number, n: number, y = -6) {
  const yaw = base.yaw + angle
  for (let i = 0; i < n; i++) {
    const pos = localPoint(base.x, base.z, base.yaw, u, v)
    const [x, z] = localPoint(...pos, yaw, (i + 0.5 - n * 0.5) * 2.59, 0)
    g.block(y, x, z, 2.56, 0.837, yaw)
    stationLockers.push({ x, y, z, yaw })
  }
}
lockers(m16, -20.58, -109.73, pi, 3)
lockers(m16, -20.37, 9.91, pi, 2)
lockers(t20, -7.92, -61.08, pi / 2, 2)
lockers(t20, 7.89, -29.11, -pi / 2, 3)
lockers(y11, -8.33, -22.09, pi / 2, 2)
lockers(y11, 8.25, 69.19, -pi / 2, 2)
lockers(jr44, -78.06, -14.36, 0, 2)
lockers(origin, 169.89, 154.76, -pi / 2, 3, -12)
for (const [u, v] of lockerBays) {
  const [x, z] = localPoint(arcade.x, arcade.z, arcade.yaw, u, v)
  stationLockers.push({ x, z, y: -6, yaw: arcade.yaw + pi })
}
