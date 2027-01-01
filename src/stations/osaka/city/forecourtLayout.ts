import { floorplan } from '../../../kit/floorplan.ts'
import { chair } from '../../../kit/seating.ts'

export const forecourt = floorplan()
const g = forecourt.at()

// Osaka Metro April 2026 platform plan, over the OSM stop points in
// front of the south building. Bay 0 has no departing service.
const bays: [number, number, string[], string][] = [
  [97.7, 60, ['8', '53'], 'なんば・船津橋'],
  [80.3, 66.9, ['88'], '天保山'],
  [68.7, 82.1, ['62', '75'], '住吉車庫前・なんば'],
  [66.7, 102.1, ['36', '55'], '地下鉄門真南・鶴町四丁目'],
  [101.1, 116.2, ['69', '97'], '榎木橋・加島駅前'],
  [119.1, 109.9, ['37', '93'], '井高野車庫前'],
  [129.9, 95.8, ['78', '83'], '守口車庫前・花博記念公園北口'],
  [133.3, 81, ['41', '56', '59'], '榎木橋・酉島車庫前・北港ヨットハーバー'],
  [148.1, 93.9, ['34'], '守口車庫前'],
  [160.6, 28.2, ['42', '92'], '中島二丁目・福町'],
  [163.8, 15.4, ['43', '58'], '酉島車庫前・野田阪神前'],
]
export const cityBays = bays.map(([x, z, lines, destination], i) => ({
  number: i + 1,
  x,
  z,
  lines,
  destination,
  yaw: i >= 8 ? -Math.PI - 0.205 : Math.atan2((88 - z) / 29, (x - 100) / 35),
}))
// Outer diameters, not the scale factors of the old radius-one road mesh.
// The island is in the closed carriageway, never a pedestrian surface.
export const cityIsland = { x: 99, z: 88, width: 17.64, depth: 12.52, height: 0.38 }
g.passage(
  0,
  [
    [143, 55],
    [128, 54],
    [105, 57],
    [96, 58.6],
    [79, 65.1],
    [66.7, 81],
    [64.7, 102.3],
    [64, 110],
  ],
  8,
)
g.polygon(
  0,
  [
    [57, 61],
    [85, 61],
    [80.8, 65],
    [67, 81],
    [57, 87],
  ],
  'sidewalk',
)
g.passage(
  0,
  [
    [47, 78],
    [66, 82],
  ],
  8,
)
g.passage(
  0,
  [
    [58.8, 85],
    [58.5, 107.2],
  ],
  5.9,
)
g.passage(
  0,
  [
    [56, 107],
    [65, 107],
  ],
  6,
)
g.passage(
  0,
  [
    [87, 120],
    [100, 118],
    [119.6, 111.6],
    [132, 96],
    [135, 80],
    [135, 69],
    [126, 58],
  ],
  7,
)
g.passage(
  0,
  [
    [137, 55],
    [144, 66],
    [153, 73],
    [149, 94],
    [141, 109],
    [131, 122],
    [113, 133],
  ],
  7,
)
g.passage(
  0,
  [
    [136, 95],
    [148, 94],
  ],
  8,
)
g.passage(
  0,
  [
    [157, 40],
    [160, 24],
    [165, 2],
  ],
  6.8,
)
export const cityKiosk = { x: 75.85, z: 62.12, width: 3.28, height: 2.53 }
g.block(0, cityKiosk.x, cityKiosk.z, cityKiosk.width, 0.46, 0, cityKiosk.height)

// Local +X backs onto the windscreen. Fit the last two under the viaduct
// lighting trays, stopping short of the pier north of 11. The tactile
// offsets follow the oblique kerb, not the park position of a bus.
const standard = { screen: 3.31, width: 3.82, height: 3.83, start: -4.75, end: 3.95, count: 5 }
const slim = { screen: 2.91, width: 3.16, height: 3.82, start: -3.95, end: 3.15, count: 4 }
const sections = [
  ...[-1.61, -1.32, -1.32, -0.92, -1.24, -1.41, -0.91, -0.95].map(tactile => ({ ...standard, tactile })),
  { ...slim, tactile: -0.56 },
  { ...slim, screen: 2.47, width: 2.82, height: 3.54, tactile: -1.23 },
  { ...slim, screen: 3.02, width: 3.2, height: 3.54, end: 2.8, tactile: -0.58 },
]
export const cityShelters = cityBays.map((bay, i) => {
  const frame = forecourt.at(bay)
  const { screen, width, height, start, end, count, tactile } = sections[i]
  const canopy = { x: screen + 0.12 - width / 2, z: (start + end) / 2, length: end - start }
  const pitch = 0.644, center = -1, seatX = screen - 0.57, span = count * pitch + 0.39
  frame.block(0, 1.47, 2.31, 0.192, 0.976, 0, height - 0.04)
  const glass = frame.block(0, screen, center, 0.14, span, 0, height)
  const bench = frame.block(0, seatX, center, 0.62, count * pitch, 0, 0.99)
  const pads = Array.from({ length: count }, (_, j) => center + (j - (count - 1) / 2) * pitch)
  const seats = pads.map((v, j) =>
    chair(bay, 'perimeter:cityBus:' + bay.number + ':' + j, 0, seatX, v, -Math.PI / 2, 0.47, seatX - 0.97, v))
  return { bay, screen, width, height, canopy, seatX, pitch, span, center, glass, bench, pads, seats, tactile }
})
g.passage(
  6,
  [
    [56.5, 116.6],
    [133.1, 124.7],
    [182.3, 122.9],
  ],
  5.3,
  'footbridge',
)
g.passage(
  6,
  [
    [124, 181],
    [136.7, 122.9],
    [157.2, 126.9],
    [172.1, 56.3],
    [157.9, 53.3],
  ],
  6,
  'footbridge',
)
g.passage(
  6,
  [
    [151.8, 75.4],
    [160.2, 61.6],
    [197.2, 52.8],
  ],
  7,
  'footbridge',
)
g.passage(
  6,
  [
    [188, 54],
    [197.2, 52.8],
  ],
  6,
  'footbridge',
)
g.passage(
  0,
  [
    [146.25, 44.29],
    [148, 46],
  ],
  6.12,
)
// Mean of w879781078 (ascending) and w879781079 (descending). The
// separate stair on their southwest side has its own landing and grade.
g.stairs(0, 148.5, 46.6, 157.35, 53.95, 1.552, 'pair')
export const southBelts = forecourt.ramps.at(-1)!
g.stairs(0, 149.4, 86.7, 151.8, 75.4, 1.68)
g.stairs(0, 138.6, 109.3, 136.7, 122.9, 1.9)
g.stairs(0, 110.6, 180.3, 120.6, 181.6, 1.66)
g.passage(
  0,
  [
    [91, 180],
    [105, 181],
    [124, 182],
    [139, 188],
  ],
  8,
)
g.passage(
  6,
  [
    [120.6, 181.6],
    [124, 182],
    [133, 188],
  ],
  6.7,
  'footbridge',
)
g.lane(0, 122.4, 59.94, 91, 59.94, 5)
g.lane(6, 65, 117, 133, 124, 8)
// Valid bidirectional crowd lanes along the true East Elevated Skywalk centerlines
// and Hanshin / Hankyu 2F branches (replacing the off-floor diagonal lane).
g.lane(6, 158.0, 123.0, 171.4, 59.5, 12)
g.lane(6, 161.5, 61.3, 196.0, 53.1, 8)
g.lane(6, 139.5, 124.4, 181.5, 122.9, 8)
g.lane(6, 124.8, 177.5, 135.8, 126.5, 10)
g.lane(6, 153.2, 73.1, 159.5, 62.7, 4)
g.lane(6, 139.5, 123.5, 155.5, 126.6, 4)
g.pin(
  0,
  83,
  64.3,
  'cityBus',
  'rail',
  '大阪站前巴士总站',
  'Osaka City Bus Terminal',
  '大阪駅前バスのりば',
  '御堂筋南口外的环形巴士站。经空中步道可至南侧站台和阪神百货方向。',
  'Local bus bays outside Midosuji South Exit. The elevated walk serves the southern stops and the Hanshin side.',
)

// The west taxi and drop-off loop is separated from the city bus loop.
g.passage(
  0,
  [
    [-132, 50],
    [-121, 57],
    [-102, 60],
    [-78, 60],
    [-51, 60],
  ],
  9,
)
g.passage(
  0,
  [
    [-129, 57],
    [-120, 74],
    [-113, 83],
    [-114, 107],
  ],
  6,
)
g.passage(
  0,
  [
    [-82, 56],
    [-80, 69],
    [-79, 84],
  ],
  6,
)
export const SAKURA_ENCLOSURE_HEIGHT = 4.05

export type SakuraEnclosureWall = {
  readonly id: string
  readonly kind: 'southClerestory' | 'southReturn' | 'westPier'
  readonly x: number
  readonly z: number
  readonly width: number
  readonly depth: number
  readonly yaw: number
  readonly height: number
}

export type SakuraEnclosurePortal = {
  readonly id: 'westTaxiExit' | 'mainTaxiExit' | 'westPortal1' | 'westPortal2'
  readonly x: number
  readonly z: number
  readonly yaw: number
  readonly width: number
  readonly doorHeight: number
  readonly topHeight: number
  readonly headerBand: number
  readonly depth: number
}

// Solid full-height (0..4.05 m) Sakurabashi South & West architectural enclosure walls.
// Verified roadClear > 0 north of service roads w1306069557 / w553268884, leaving
// groundLockerH12 (-114.26, 61.65) and all 5 ground exits 100% open.
const returnAngle = Math.atan2(62.96 - 63.71, -113.15 - -114.95)
export const sakuraEnclosureWalls: readonly SakuraEnclosureWall[] = [
  // SW south enclosure wall: x in [-138.22, -130.0], z in [60.78, 61.22] (roadClear >= 0.18 m)
  { id: 'sakuraSouthWest', kind: 'southClerestory', x: -134.11, z: 61.0, width: 8.22, depth: 0.44, yaw: 0, height: SAKURA_ENCLOSURE_HEIGHT },
  // B1-stair south enclosure wall: x in [-121.8, -114.95], z in [61.26, 61.66] (1.62 m south of B1 stair head, roadClear >= 0.18 m)
  { id: 'sakuraSouthStair', kind: 'southClerestory', x: -118.375, z: 61.46, width: 6.85, depth: 0.4, yaw: 0, height: SAKURA_ENCLOSURE_HEIGHT },
  // Short north-south return west of Locker H-12 aisle: x in [-115.10, -114.80], z in [61.46, 62.96]
  { id: 'sakuraSouthReturnNS', kind: 'southReturn', x: -114.95, z: 62.21, width: 0.3, depth: 1.5, yaw: 0, height: SAKURA_ENCLOSURE_HEIGHT },
  // Angled return closing behind Locker H-12 alcove from (-114.95, 62.96) to taxiShelter backing (-113.15, 63.71)
  { id: 'sakuraSouthReturnAngled', kind: 'southReturn', x: -114.05, z: 63.335, width: 2.04, depth: 0.14, yaw: returnAngle, height: SAKURA_ENCLOSURE_HEIGHT },
  // West entrance portal piers along x = -138.0 (thickness 0.44 m -> x in [-138.22, -137.78])
  { id: 'sakuraWestNorthPier', kind: 'westPier', x: -138.0, z: 38.4, width: 0.44, depth: 2.8, yaw: 0, height: SAKURA_ENCLOSURE_HEIGHT },
  { id: 'sakuraWestCenterPier', kind: 'westPier', x: -138.0, z: 47.8, width: 0.44, depth: 3.2, yaw: 0, height: SAKURA_ENCLOSURE_HEIGHT },
  { id: 'sakuraWestSouthPier', kind: 'westPier', x: -138.0, z: 58.91, width: 0.44, depth: 4.62, yaw: 0, height: SAKURA_ENCLOSURE_HEIGHT },
]

// Open ground-level architectural portal openings (ZERO floor collision blocks).
// yaw = -Math.PI/2 on x = -138.0 aligns local -v toward +X (Sakurabashi interior) so open-in leaves park inside.
export const sakuraEnclosurePortals: readonly SakuraEnclosurePortal[] = [
  { id: 'westTaxiExit', x: -125.9, z: 61.23, yaw: 0, width: 8.2, doorHeight: 2.95, topHeight: SAKURA_ENCLOSURE_HEIGHT, headerBand: 0.56, depth: 0.38 },
  { id: 'mainTaxiExit', x: -79.65, z: 63.71, yaw: 0, width: 5.7, doorHeight: 2.95, topHeight: SAKURA_ENCLOSURE_HEIGHT, headerBand: 0.56, depth: 0.34 },
  { id: 'westPortal1', x: -138.0, z: 43.0, yaw: -Math.PI / 2, width: 6.4, doorHeight: 2.95, topHeight: SAKURA_ENCLOSURE_HEIGHT, headerBand: 0.62, depth: 0.44 },
  { id: 'westPortal2', x: -138.0, z: 53.0, yaw: -Math.PI / 2, width: 7.2, doorHeight: 2.95, topHeight: SAKURA_ENCLOSURE_HEIGHT, headerBand: 0.62, depth: 0.44 },
]

export const taxiShelter = { x: -95, z: 62, pitch: 5, glassZ: 63.71, depth: 4.42, height: 3.43 }
// Full-height (4.05 m) backing wall spanning [-113.15, -82.55] at z = 63.71, joining the H-12 return with zero gap
// while keeping the Main Taxi Stand exit [-82.5, -76.8] and x in [-73.94, -59.0] completely open.
g.block(0, -97.85, taxiShelter.glassZ, 30.6, 0.13, 0, SAKURA_ENCLOSURE_HEIGHT)
for (const wall of sakuraEnclosureWalls) {
  g.block(0, wall.x, wall.z, wall.width, wall.depth, wall.yaw, wall.height)
}
// Exterior low greenery planter box behind G-1..G-2 windbreak glazing (locker_g_sakura.jpg).
g.block(0, taxiShelter.x + taxiShelter.pitch, taxiShelter.glassZ + 0.38, taxiShelter.pitch - 0.28, 0.58, 0, 1.08)
g.lane(0, -120, 57, -69, 57, 7)
g.pin(
  0,
  -95,
  60,
  'taxiStand',
  'rail',
  '樱桥口出租车站',
  'Sakurabashi Taxi Stand',
  '桜橋口 タクシーのりば',
  '面向大阪格兰比亚大酒店和西梅田的车辆回转区，沿站舍回到樱桥口。',
  'The taxi loop beside Hotel Granvia faces Nishi-Umeda. The station frontage leads back to Sakurabashi Gate.',
)

// JR highway buses run along the north face. The two pedestrian passages
// across the carriageway are kept between bays and off the stopping lanes.
export const terminalSouthZ = -82.15
export const jrBays = [-111, -89, -68, -48, -20, 4, 28, 47, 78, 99].map((x, i) => ({
  x,
  z: -86.4,
  yaw: -Math.PI / 2,
  number: i + 1,
  alighting: i >= 8,
  occupied: [1, 3, 6, 9, 10].includes(i + 1),
}))
export const busCrossings = [{ x: -36, width: 5 }, { x: 57.5, width: 5.8 }]
const [west, east] = busCrossings
export const busGlass = [
  [-120, west.x - west.width / 2 - 0.5],
  [west.x + west.width / 2 + 0.5, east.x - east.width / 2 - 0.5],
  [east.x + east.width / 2 + 0.5, 115],
]
g.floor(0, -121, -91, 119, -75.7, 'gallery')
g.passage(
  0,
  [
    [116, -80],
    [130, -82],
    [142, -78],
    [144, -58],
  ],
  10,
)
g.passage(
  0,
  [
    [west.x, -89],
    [west.x, -105],
  ],
  west.width,
  'cross',
)
g.passage(
  0,
  [
    [east.x, -89],
    [east.x, -105],
    [55, -111],
  ],
  east.width,
  'cross',
)
g.passage(
  0,
  [
    [-110, -106],
    [-36, -107],
    [18, -106],
    [68, -107],
    [118, -105],
  ],
  6,
)
g.passage(
  0,
  [
    [-36, -107],
    [-36, -117],
  ],
  5,
)
g.lane(0, -115, -84, -43, -84, 11)
g.lane(0, -40, -85, 104, -85, 19)
g.pin(
  0,
  -99,
  -84,
  'jrBus',
  'rail',
  'JR 高速巴士总站',
  'JR Highway Bus Terminal',
  '大阪駅 JR高速バスターミナル',
  '北楼一层，1 号站台前设有高速巴士售票中心。沿站台向东可回到中央北口。',
  'On 1F of the North Gate Building. The coach ticket centre is opposite bay 1. Walk east for the Central North Exit.',
)

export const parked: [
  kind: 'Coach' | 'Taxi' | 'Bus' | 'LowFloor',
  x: number,
  z: number,
  yaw: number,
  display: string,
][] = [
  ...jrBays.filter(p => p.occupied)
    .map((p): ['Coach', number, number, number, string] =>
      ['Coach', p.x + 4.72, -94.25, p.yaw, p.alighting ? '回送' : 'JR 高速バス']),
  ...[-101, -93, -85].map((x): ['Taxi', number, number, number, string] => [
    'Taxi',
    x,
    69,
    Math.PI / 2,
    'TAXI',
  ]),
  ['Taxi', -105, 84, Math.PI, 'TAXI'],
]
for (const i of [0, 2, 4, 6]) {
  const p = cityBays[i],
    s = forecourt.at(p)
  const [x, z] = s.point(-4.64, -0.85)
  parked.push([i % 4 ? 'Bus' : 'LowFloor', x, z, p.yaw, p.lines[0] + '   ' + p.destination.split('・')[0]])
}
for (const [name, x, z, yaw] of parked)
  forecourt
    .at({ x, z, yaw })
    .block(0, 0, 0, name === 'Taxi' ? 1.8 : 2.43, name === 'Coach' ? 11.94 : name === 'Taxi' ? 4.64 : 10.62)
