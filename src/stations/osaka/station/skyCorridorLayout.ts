import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { rampPoint, type Point } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// North Gate Building 3F exterior sky corridor (JR Osaka Station premises map
// 0610130.pdf p. 2, Osaka Station City 3F_north_f_ja/en.png, OSM w557024427,
// w496684943, w1313244353, w1313244354, w1313495258, w1352517423).
// Connects 2F Carillon Plaza via the open-air southeast staircase (#66), runs
// west along LUCUA 3F overlooking Platform 11 & the Great Roof past the public
// coin lockers and restrooms north of 3F Bridge Gate, crosses the public 3F
// North-South Bridge, and continues west along LUCUA 1100 3F to the west
// outdoor staircase (#1) and public west lift (A, 1F-2F-3F) at Wind Garden.
export const skyCorridor = floorplan()
const g = skyCorridor.at()

// East outdoor staircase from 2F Carillon Plaza rounded southeast landing bow
// up to the 3F East Viewing Corner (5-12-13 Pythagorean run: 13.0 m, 24.8 deg).
g.stairs(6, 143.0, -58.2, 131.0, -53.2, 1.75)
export const carillonStair = skyCorridor.ramps[0]

// West outdoor staircase from 2F Wind Garden landing up to the 3F West Corner
// Deck beside LUCUA 1100 west (12.8 m, 25.1 deg, stairs-only per 0610130.pdf).
g.floor(6, -142.13, -62.35, -138.8, -59.0, 'footbridge')
g.stairs(6, -139.0, -61.2, -126.2, -61.2, 1.65)
export const westStair = skyCorridor.ramps[1]

const topNorth = rampPoint(carillonStair, carillonStair.length, -carillonStair.w)
const topSouth = rampPoint(carillonStair, carillonStair.length, carillonStair.w)

// 3F East Viewing Corner (open-air terrace at the top of the Carillon stairs).
export const eastCornerRing: Point[] = [
  [127.4, -55.4],
  [130.15, -55.4],
  [topNorth.x, topNorth.z],
  [topSouth.x, topSouth.z],
  [132.15, -49.6],
  [127.4, -49.6],
]
g.polygon(12, eastCornerRing, 'bridge')

// 3F East Sky Corridor: arcade beneath LUCUA's southeast curtain wall corner,
// main trackside sky deck along LUCUA 3F, elbow east of Paid P11 escalator,
// and public junction strictly north of the 3F Bridge Gate paid barrier (z=-59).
g.floor(12, 116.2, -54.6, 127.6, -49.6, 'bridge')
g.floor(12, 47.5, -57.6, 116.4, -49.6, 'bridge')
g.floor(12, 47.5, -65.0, 55.5, -57.0, 'bridge')
g.floor(12, 15.8, -65.0, 52.0, -59.25, 'bridge')

// 3F West Sky Corridor: straight trackside deck along LUCUA 1100 3F joining
// the 3F Public North-South Bridge (x=-12), plus the west corner deck for the
// Wind Garden stairs and west public elevator.
g.floor(12, -126.5, -57.6, -11.8, -49.6, 'bridge')
g.floor(12, -126.5, -69.6, -120.3, -57.0, 'bridge')

// Public coin locker bank & restroom partitions on the 3F sky corridor
// (0610130.pdf p. 2 & 3F_north_f_ja.png: lockers + WC on east junction, WC on west arm).
export const eastCoinLockers = { x0: 36.0, x1: 45.2, z0: -65.0, z1: -63.95, y: 12, height: 2.32 }
export const eastRestrooms = { x0: 23.5, x1: 33.5, z0: -65.0, z1: -64.35, y: 12, height: 3.4 }
export const westRestrooms = { x0: -76.0, x1: -66.0, z0: -57.6, z1: -56.95, y: 12, height: 3.4 }
// Osaka Station City North Information Counter on the 3F North-South Bridge apron
// (clear of central tactile line x=-2, Atrium escalators at x=-18.55/11.05, and 5F escalator at z=-54).
export const oscInfoDesk = { x0: -8.4, x1: -4.0, z0: -65.3, z1: -63.7, y: 12, height: 2.45 }
for (const f of [eastCoinLockers, eastRestrooms, westRestrooms, oscInfoDesk]) {
  g.block(f.y, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, f.x1 - f.x0, f.z1 - f.z0, 0, f.height)
}

// Public west-end elevator serving 1F West Hall, 2F Wind Garden / LUCUA 1100
// west, and 3F West Sky Corridor (JR map Elevator A; letter kept internal).
export const westCorridorLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: -121.6,
  z: -64.8,
  offset: 0,
  levels: [0, 6, 12],
  numbers: [1, 2, 3],
  shaft: { yaw: Math.PI, width: 2.6, depth: 2.6, approach: 1.6, sides: [1, 1, 1] },
  name: { 'zh-CN': '北楼西侧电梯', en: 'North Gate West Lift' },
  stops: [
    { 'zh-CN': 'JR 西口北走廊 · 1F 公共大厅', en: 'West Gate North Concourse · 1F' },
    { 'zh-CN': '风向之庭 · LUCUA 1100 西 2F', en: 'Wind Garden · LUCUA 1100 West 2F' },
    { 'zh-CN': '北楼 3F 西侧空中连廊', en: 'North Gate 3F West Sky Corridor' },
  ],
}

export const westCorridorLiftPlan = floorplan()
const wl = westCorridorLiftPlan.at()
for (const y of westCorridorLift.levels) {
  wl.block(
    y,
    westCorridorLift.x,
    westCorridorLift.z,
    westCorridorLift.shaft.width,
    westCorridorLift.shaft.depth,
    westCorridorLift.shaft.yaw,
    y === 0 ? 4.02 : 4.6,
  )
}

const westLiftCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  0: [
    'northWestLift1',
    '北楼西侧电梯 1F',
    'North Gate West Lift · 1F',
    'ノースゲートビル西側エレベーター 1F',
    '北门大厦西端公共电梯一楼梯厅，连通 1F 公共大厅、2F 风向之庭与 3F 西侧空中连廊。',
    '1F lobby of the public elevator at the west end of North Gate Building, serving 2F Wind Garden and the 3F West Sky Corridor.',
  ],
  6: [
    'northWestLift2',
    '北楼西侧电梯 2F',
    'North Gate West Lift · 2F',
    'ノースゲートビル西側エレベーター 2F',
    '风向之庭东侧、LUCUA 1100 二楼西口旁的无障碍电梯，直达 1F 西大厅与 3F 西侧空中连廊。',
    '2F lobby beside Wind Garden and LUCUA 1100 west, with barrier-free access to 1F and the 3F West Sky Corridor.',
  ],
  12: [
    'northWestLift3',
    '北楼西侧电梯 3F',
    'North Gate West Lift · 3F',
    'ノースゲートビル西側エレベーター 3F',
    '北楼 3F 西侧空中连廊西端电梯厅，紧邻下往风向之庭的室外楼梯，向东直通 3F 连络桥口。',
    '3F lobby at the west end of the North Gate sky corridor beside the Wind Garden outdoor stairs, leading east to Bridge Gate.',
  ],
}

for (const y of westCorridorLift.levels) {
  const p = landing(westCorridorLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = westLiftCopy[y]
  const code = liftFloor(westCorridorLift.numbers[westCorridorLift.levels.indexOf(y)])
  wl.pin(y, p.x, p.z, id, 'rail', zh, en, jp.includes(code) ? jp : `${jp} ${code}`, zhInfo, enInfo)
}

// Searchable 3F sky corridor destinations.
g.pin(
  12,
  128.4,
  -52.4,
  'eastSkyDeck',
  'view',
  '大阪站 3F 东观景平台',
  'Osaka Station 3F East Viewing Deck',
  'ノースゲートビル 3F 東側デッキ',
  '由钟琴广场 2F 东南侧开放式楼梯直达的 3F 东侧平台，可俯瞰 11 番站台、列车与车站大屋顶，向西经 3F 空中连廊直通连络桥口。',
  'Open-air 3F terrace above the southeast stairs from Carillon Plaza, overlooking Platform 11, trains and the Great Roof with direct west access along the 3F sky corridor to Bridge Gate.',
)
g.pin(
  12,
  84.0,
  -53.6,
  'eastSkyCorridor',
  'view',
  '北楼 3F 东侧空中连廊',
  'North Gate 3F East Sky Corridor',
  'ノースゲートビル 3F 東側通路',
  '沿 LUCUA 三楼南侧延伸的半室外高架连廊，西接 3F 连络桥口公共区、投币寄存柜与洗手间，东至 3F 东观景平台与下往钟琴广场的楼梯。',
  'Semi-outdoor 3F deck along the south face of LUCUA, linking the public Bridge Gate concourse, coin lockers and restrooms to the east viewing deck and Carillon Plaza stairs.',
)
g.pin(
  12,
  -6.2,
  -62.2,
  'oscInfo3f',
  'rail',
  '大阪站城 3F 综合问讯处',
  'Osaka Station City Information (3F)',
  '大阪ステーションシティ 北インフォメーション 3F',
  '位于 3F 南北连络桥北侧中庭前厅的大阪站城综合问讯处，提供站内设施、商铺楼层与无障碍换乘导览。',
  'Osaka Station City North Information Counter on the 3F North-South Bridge apron, offering bilingual floor guides, shop directions and barrier-free assistance.',
)
g.pin(
  12,
  -68.0,
  -53.6,
  'westSkyCorridor',
  'view',
  '北楼 3F 西侧空中连廊',
  'North Gate 3F West Sky Corridor',
  'ノースゲートビル 3F 西側通路',
  '沿 LUCUA 1100 三楼南侧延伸的半室外观景连廊，东接 3F 南北连络桥与大阪站城问讯处，西端经室外楼梯与西侧电梯下接 2F 风向之庭及 INOGATE 大阪。',
  'Semi-outdoor 3F deck along the south face of LUCUA 1100, linking the 3F North-South Bridge to the west outdoor stairs and lift down to 2F Wind Garden and INOGATE Osaka.',
)

// Quiet evening pedestrian flow along both arms of the 3F sky corridor.
g.lane(12, 54.0, -53.2, 125.0, -52.2, 3)
g.lane(12, 19.0, -61.8, 50.0, -61.8, 2)
g.lane(12, -122.0, -53.2, -16.0, -53.2, 3)
