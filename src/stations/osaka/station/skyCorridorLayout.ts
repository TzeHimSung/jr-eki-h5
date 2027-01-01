import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { rampPoint, type Point } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { carillonSouth } from '../districts/north/carillonLayout.ts'
import { windJunction, windLanding } from '../districts/west/inogateLayout.ts'
import { atriumLift } from '../lifts/atriumLiftLayout.ts'
import { southGateBridgeLift } from '../lifts/southGateBridgeLiftLayout.ts'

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
carillonStair.centerRail = true

// Descending #1 from the west end of the gallery, turn right towards
// Wind Garden. The short parallel passage goes to lift A, not to the stair.
export const westStair = g.stairs(6, -127.4, -70.4, -127.4, -57.6, 1.82)
westStair.landings = { count: 1, length: 1.56 }
westStair.centerRail = true
// The two open stair flights cross the 2F perimeter above head height.
// Meet the ends of the steel deck panels; at #66 stop under the low stringer.
export const skyStairGuards = [
  { x0: -129.49, x1: -125.31, z: windLanding.south, y: westStair.from.y },
  { x0: 132.45, x1: 139.8, z: carillonSouth, y: carillonStair.from.y },
]
for (const { x0, x1, z, y } of skyStairGuards) g.block(y, (x0 + x1) / 2, z, x1 - x0, 0.15, 0, 1.12)
export const westStairSigns: Point[] = [
  [westStair.from.x - westStair.w - 0.38, westStair.from.z + 0.24],
  [westStair.to.x - westStair.w - 0.36, westStair.to.z + 0.25],
]
for (const [i, [x, z]] of westStairSigns.entries()) g.block(i ? 12 : 6, x, z, 0.32, 0.32, 0, 2.96)

// Section 3 of the O-Vision drawing: the west stair shares a well with
// a single upward belt. The other three banks each have two belts.
export const atriumSteps = g.stairs(6, -21.87, -82.4, -21.87, -70, 2.88)
export const atriumFlights = [
  g.stairs(6, -17.66, -82.4, -17.66, -70, 1.06, true),
  g.stairs(6, 11.05, -82.4, 11.05, -70, 1.96, 'pair'),
  ...[-14.15, 6.65].map((x) => g.stairs(0, x, -71.6, x, -82.4, 1.88, 'pair')),
]
atriumFlights[0].direction = 1

// The 2F slab continues under the uphill belts, beside the open 1F well.
// The automatic rim starts beyond the lower flights, so guard their length here.
export const atriumWell = { x0: -16.25, x1: 8.75, z0: -82.15, z1: -60, y: 6 }
for (const [x, lower] of [
  [atriumWell.x0, atriumFlights[2]],
  [atriumWell.x1, atriumFlights[3]],
] as const) {
  const { y, z0 } = atriumWell
  g.block(y, x, (z0 + lower.from.z) / 2, 0.15, lower.from.z - z0, 0, 1.12)
}

// Looking north from South Gate, the steps are west of both escalators.
export const southBridgeTransfer = [
  g.stairs(6, -2.13, 74, -2.13, 62, 1.87),
  g.stairs(6, 2.04, 74, 2.04, 62, 1.96, 'pair'),
]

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
export const westApron = { west: -130.6, south: -49.6, north: westStair.to.z }
export const westSpur = { west: -124.67, east: -120.3, north: -69.6 }
g.floor(12, westApron.west, westApron.north, -11.8, westApron.south, 'bridge')
g.floor(12, westSpur.west, westSpur.north, westSpur.east, -57.0, 'bridge')

// The route to J ends on the *outside* of the north wall of the paid
// restrooms. Only the west restroom opens onto the public gallery.
export const eastCoinLockers = { x0: 21.75, x1: 30.95, z0: -60.32, z1: -59.32, y: 12, height: 2.12 }
export const westRestrooms = { x0: -81.6, x1: -63.41, z0: -57.388, z1: -53.225, y: 12, height: 3.4 }
// Osaka Station City North Information Counter on the 3F North-South Bridge apron
// (clear of central tactile line x=-2, Atrium escalators at x=-18.55/11.05, and 5F escalator at z=-54).
export const oscInfoDesk = { x0: -8.4, x1: -4.0, z0: -65.3, z1: -63.7, y: 12, height: 2.45 }
const infoPoint: Point = [(oscInfoDesk.x0 + oscInfoDesk.x1) / 2, oscInfoDesk.z1 + 1.5]
const northLanding = landing(atriumLift, 12)
const southLanding = landing(southGateBridgeLift, 12)
const eastBelt = atriumFlights[1].to
const southStair = southBridgeTransfer[0]
southStair.centerRail = true
const branchZ = infoPoint[1]
const atDesk: Point = [infoPoint[0], -56]
export const eastJunction: Point = [northLanding.x, branchZ]

// Public west-end elevator serving 1F West Hall, 2F Wind Garden / LUCUA 1100
// west, and 3F West Sky Corridor (JR map Elevator A; letter kept internal).
export const westCorridorLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: -121.6,
  z: -67.55,
  offset: 0,
  levels: [0, 6, 12],
  numbers: [1, 2, 3],
  shaft: { yaw: Math.PI, width: 2.6, depth: 2.6, approach: 1.6, sides: [1, 1, -1] },
  name: { 'zh-CN': '北楼西侧电梯', en: 'North Gate West Lift' },
  stops: [
    { 'zh-CN': 'JR 西口北走廊 · 1F 公共大厅', en: 'West Gate North Concourse · 1F' },
    { 'zh-CN': '风向之庭 · LUCUA 1100 西 2F', en: 'Wind Garden · LUCUA 1100 West 2F' },
    { 'zh-CN': '北楼 3F 西侧空中连廊', en: 'North Gate 3F West Sky Corridor' },
  ],
}

const eastWarning = rampPoint(carillonStair, carillonStair.length + 0.62)
const westTop = landing(westCorridorLift, 12)
const westFoot = landing(westCorridorLift, 6)

// Public tactile guide: turn west around the opening at the oval rather
// than running a straight line under the 3F-5F escalator.
export const bridgeGuidance: Point[][] = [
  [eastJunction, [50.6, branchZ], [50.6, -56], [114, -56], [116, -53.2], [129.6, -53.2],
    [eastWarning.x, eastWarning.z]],
  [[-12,-56],[-58.2,-56],[-60.7,-52.017],[-84.1,-52.017],[-86.6,-56],
    [westTop.x,-56], [westStair.to.x,-56], [westStair.to.x,westApron.north+0.62]],
  [[westTop.x, -56], [westTop.x, westTop.z], [westTop.x, westTop.z - 1]],
  [[-12, -56], atDesk, infoPoint, [eastBelt.x, branchZ], [16, branchZ], eastJunction, [northLanding.x, northLanding.z]],
  [
    atDesk, [atDesk[0], -44], [-2, -44], [-2, 34], [-1, 37], [-1, 56],
    [southStair.to.x, 56], [southLanding.x, 56], [southLanding.x, southLanding.z],
  ],
  [[southStair.to.x, 56], [southStair.to.x, southStair.to.z - 0.62]],
  [infoPoint, [-12, branchZ], [-12, -68.45], [atriumSteps.to.x, -68.45], [atriumSteps.to.x, atriumSteps.to.z + 0.56]],
  [[eastBelt.x, branchZ], [eastBelt.x, eastBelt.z + 1.5]],
]
const southLower = landing(southGateBridgeLift, 6)
export const transferGuidance: Point[][] = [
  [windJunction, [westFoot.x, windJunction[1]], [westFoot.x, westFoot.z], [westFoot.x, westFoot.z + 1]],
  [windJunction, [westStair.from.x - 0.81, westStair.from.z - 0.62]],
  [[southLower.x, southLower.z], [southLower.x, 78], [southStair.from.x, 78], [southStair.from.x, southStair.from.z + 0.62]],
  [[atriumSteps.from.x, -87], [atriumSteps.from.x, atriumSteps.from.z - 0.54]],
]
for (const f of [eastCoinLockers, oscInfoDesk]) {
  g.block(f.y, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, f.x1 - f.x0, f.z1 - f.z0, 0, f.height)
}
g.pin(
  12, (eastCoinLockers.x0 + eastCoinLockers.x1) / 2, eastCoinLockers.z0 - 1.2,
  'skyEastLockers', 'rail', '连络桥东侧寄存柜 J 区', 'Bridge East Lockers J', '連絡橋口改札外 コインロッカー J',
  '沿连络桥口闸外北侧通道向东，右手边是 J 区白色寄存柜。背后的洗手间在检票口内。',
  'Follow the public passage east to the white lockers on the right. The restrooms behind them are inside the gates.',
  {
    arrival: [{ ...eastCoinLockers, z0: eastCoinLockers.z0 - 2, z1: eastCoinLockers.z0 }],
    aliases: ['J-1', '储物柜'],
  },
)
g.pin(
  12, (westRestrooms.x0 + westRestrooms.x1) / 2, westRestrooms.z1 + 1.2,
  'skyWestWC', 'rail', '连络桥西侧洗手间', 'Bridge West Restrooms', '連絡橋口改札外 西側 お手洗い',
  '沿连络桥口西侧观景连廊前行，入口在临商场的一侧，背向站台。',
  'On the building side of the west viewing gallery, opposite the trackside windows.',
  {
    arrival: [{
      y:westRestrooms.y, z0:westRestrooms.z1, z1:westRestrooms.z1+1.78,
      x0:(westRestrooms.x0+westRestrooms.x1)/2-2.384,
      x1:(westRestrooms.x0+westRestrooms.x1)/2+2.384,
    }],
    aliases: ['厕所', 'トイレ', 'WC'],
  },
)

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
  '沿 LUCUA 三楼南侧延伸的半室外高架连廊，西接 3F 连络桥口公共区、投币寄存柜，东至 3F 东观景平台与下往钟琴广场的楼梯。',
  'Semi-outdoor 3F deck along the south face of LUCUA, linking the public Bridge Gate concourse and coin lockers to the east viewing deck and Carillon Plaza stairs.',
)
g.pin(
  12,
  ...infoPoint,
  'oscInfo3f',
  'rail',
  '大阪站城 3F 综合问讯处',
  'Osaka Station City Information (3F)',
  '大阪ステーションシティ 北インフォメーション 3F',
  '南北连络桥北侧的问讯柜台，受理祈祷室申请。开场时已结束当日服务，旁边的楼层导览仍可查看。',
  'The north information counter also handles prayer room requests. Service has ended at the opening time of the walk; floor directories remain visible.',
  { arrival: [{ ...oscInfoDesk, z0: oscInfoDesk.z1, z1: oscInfoDesk.z1 + 1.95 }],
    aliases: ['祈祷室登记','祈祷室受付','Prayer room registration'] },
)
g.pin(
  12,
  -68.0,
  -51.98,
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
g.lane(12, -122.0, -52.1, -16.0, -52.1, 7)
