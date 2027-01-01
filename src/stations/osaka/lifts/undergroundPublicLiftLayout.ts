import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { localPoint, type Point } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import type { SurveySpot } from '../surveySpots.ts'

// Four real-world barrier-free public B1F (-6) <-> 1F (0) street-level elevators
// serving Whity Umeda and DIAMOR Osaka (2026-12-15 18:18 JST benchmark):
//   1. Whity #7  (Izumi-no-Hiroba SE surface EV, beside M-14, 05:00-24:00)
//   2. DIAMOR EV-1 / #20 (Variety St x Fashionable St NW, WWS / DIANA, 05:00-23:45)
//   3. DIAMOR EV-3 / #23 (Fashionable St south / Ekimae Bldg 2 NW, D-52, 05:00-23:45)
//   4. DIAMOR EV-4 / #21 (East Wing north between Ekimae Bldg 3 & 4, 05:00-23:45)
//
// Strictly excluded: DIAMOR #22 (Casual St between Te chichi & KASHIYAMA), which
// serves B1F <-> B2F underground public parking only and does NOT reach 1F.

export type UndergroundPublicLift = LiftBank & {
  readonly id: 'whityIzumi' | 'diamorEv1' | 'diamorEv3' | 'diamorEv4'
  readonly ref: string
  readonly district: 'whity' | 'diamor'
  readonly hours: string
  readonly shaft: NonNullable<LiftBank['shaft']>
}

const yawToward = (dx: number, dz: number) => Math.atan2(dx, dz)

export const UNDERGROUND_LIFT_B1_HEIGHT = 4.24
export const UNDERGROUND_LIFT_1F_HEIGHT = 3.6

// 1. Whity #7: Izumi-no-Hiroba surface elevator on the SE Ogimachi-dori / Shin-Midosuji
// sidewalk beside exit M-14 (open 05:00-24:00), linked to Izumi SE via a flush B1 alcove.
export const whityIzumiLift: UndergroundPublicLift = {
  id: 'whityIzumi',
  ref: '#7',
  district: 'whity',
  hours: '05:00–24:00',
  x: 465.4,
  z: 338.8,
  offset: 0,
  levels: [-6, 0],
  numbers: [-1, 1],
  shaft: {
    yaw: yawToward(-0.42, -0.91),
    width: 2.6,
    depth: 3.0,
    approach: 1.5,
    sides: [1, 1],
  },
  name: {
    'zh-CN': 'Whity 泉之广场地上电梯 (#7)',
    en: 'Whity Izumi-no-Hiroba Surface Lift (#7)',
  },
  stops: [
    { 'zh-CN': '泉之广场 · NOMOKA · M-13/M-14', en: 'Izumi no Hiroba · NOMOKA · Exits M-13/M-14' },
    { 'zh-CN': '扇町通 · 新御堂筋地面人行道', en: 'Ogimachi-dori / Shin-Midosuji Sidewalk' },
  ],
}

// 2. DIAMOR EV-1 (#20): Through-car lift at Variety St x Fashionable St NW corner
// beside 48 WWS / 78 DIANA. Opens SE (+1) into B1 junction and NW (-1) onto wide 1F sidewalk.
export const diamorEv1Lift: UndergroundPublicLift = {
  id: 'diamorEv1',
  ref: 'EV-1',
  district: 'diamor',
  hours: '05:00–23:45',
  x: 13.0,
  z: 379.4,
  offset: 0,
  levels: [-6, 0],
  numbers: [-1, 1],
  shaft: {
    yaw: yawToward(0.84, 0.54),
    width: 2.6,
    depth: 3.0,
    approach: 1.5,
    sides: [1, -1],
  },
  name: {
    'zh-CN': 'DIAMOR 地上电梯 EV-1 (#20)',
    en: 'DIAMOR Surface Lift EV-1 (#20)',
  },
  stops: [
    { 'zh-CN': '百货街 × 时尚街 · WWS / DIANA', en: 'Variety × Fashionable St. · WWS / DIANA' },
    { 'zh-CN': '大阪站前地面人行道 (E-13/E-17)', en: 'Ekimae Street Sidewalk (Exits E-13/E-17)' },
  ],
}

// 3. DIAMOR EV-3 (#23): Through-car lift at Fashionable St south / Osaka Ekimae Bldg 2
// NW corner near D-52 / 79 Desigual / 80 HIMIKO. Opens NNW (+1) into B1 and SSE (-1) onto 1F sidewalk.
export const diamorEv3Lift: UndergroundPublicLift = {
  id: 'diamorEv3',
  ref: 'EV-3',
  district: 'diamor',
  hours: '05:00–23:45',
  x: -65.2,
  z: 365.4,
  offset: 0,
  levels: [-6, 0],
  numbers: [-1, 1],
  shaft: {
    yaw: yawToward(-0.55, -0.835),
    width: 2.6,
    depth: 3.0,
    approach: 1.5,
    sides: [1, -1],
  },
  name: {
    'zh-CN': 'DIAMOR 地上电梯 EV-3 (#23)',
    en: 'DIAMOR Surface Lift EV-3 (#23)',
  },
  stops: [
    { 'zh-CN': '时尚街南口 · 站前第2大楼西北角 (D-52)', en: 'Fashionable St. South · Ekimae Bldg 2 NW (D-52)' },
    { 'zh-CN': '大阪站前第2大楼北侧地面人行道', en: 'Osaka Ekimae Bldg 2 North Sidewalk' },
  ],
}

// 4. DIAMOR EV-4 (#21): East Wing lift between Osaka Ekimae Bldg 3 & 4 toward Midosuji
// near 65 Sojibou, 66 ZETTERIA, and Diamond Underground Police Box.
export const diamorEv4Lift: UndergroundPublicLift = {
  id: 'diamorEv4',
  ref: 'EV-4',
  district: 'diamor',
  hours: '05:00–23:45',
  x: 119.5,
  z: 444.2,
  offset: 0,
  levels: [-6, 0],
  numbers: [-1, 1],
  shaft: {
    yaw: yawToward(-0.44, 0.9),
    width: 2.6,
    depth: 3.0,
    approach: 1.5,
    sides: [1, 1],
  },
  name: {
    'zh-CN': 'DIAMOR 东翼地上电梯 EV-4 (#21)',
    en: 'DIAMOR East Wing Surface Lift EV-4 (#21)',
  },
  stops: [
    { 'zh-CN': 'DIAMOR 东翼餐饮街 · そじ坊 / ZETTERIA / 交番', en: 'DIAMOR East Wing · Sojibou / ZETTERIA / Police Box' },
    { 'zh-CN': '站前第3・第4大楼间 · 御堂筋地面人行道', en: 'Ekimae Bldg 3–4 · Midosuji Sidewalk' },
  ],
}

export const undergroundPublicLifts: readonly UndergroundPublicLift[] = [
  whityIzumiLift,
  diamorEv1Lift,
  diamorEv3Lift,
  diamorEv4Lift,
]

export const undergroundPublicLiftPlan = floorplan()
const world = undergroundPublicLiftPlan.at()

// Flush B1 ('subway') vestibule alcoves and minimal 1F ('sidewalk') base collars
// welding every lift landing seamlessly into existing walkable surfaces with zero
// gap and full clearance from PLATEAU building envelopes, carriageways, and stairs.
function addAprons() {
  // 1. Whity #7: B1 vestibule pad + 4.0 m corridor joining Izumi SE between columns 1 & 2,
  // staying >= 3.0 m east of M-14 ramp. (1F landing & shaft perimeter are already paved.)
  const izumiAt = undergroundPublicLiftPlan.at({
    x: whityIzumiLift.x,
    z: whityIzumiLift.z,
    yaw: whityIzumiLift.shaft.yaw,
  })
  izumiAt.floor(-6, -2.2, -1.6, 2.2, 4.4, 'subway')
  const izumiB1 = landing(whityIzumiLift, -6)
  world.passage(
    -6,
    [
      [459.4, 323.0],
      [izumiB1.x, izumiB1.z],
    ],
    4.0,
    'subway',
  )

  // 2. DIAMOR EV-1: B1 vestibule pad + 4.6 m link into Variety x Fashionable junction
  // (strictly clear of WWS/DIANA shopfronts and gallery skylight wells) + small flush
  // 1F sidewalk collar on the NW flank.
  const ev1At = undergroundPublicLiftPlan.at({
    x: diamorEv1Lift.x,
    z: diamorEv1Lift.z,
    yaw: diamorEv1Lift.shaft.yaw,
  })
  ev1At.floor(-6, -2.2, -1.6, 2.6, 5.4, 'subway')
  const ev1B1 = landing(diamorEv1Lift, -6)
  world.passage(
    -6,
    [
      [ev1B1.x, ev1B1.z],
      [19.6, 383.2],
    ],
    4.6,
    'subway',
  )
  const ev1StreetAt = undergroundPublicLiftPlan.at({
    x: diamorEv1Lift.x,
    z: diamorEv1Lift.z,
    yaw: diamorEv1Lift.shaft.yaw + Math.PI,
  })
  ev1StreetAt.floor(0, -2.1, -1.6, 2.1, 4.1, 'sidewalk')

  // 3. DIAMOR EV-3: B1 vestibule pad + 4.8 m link into Casual x Fashionable B1 corridor
  // + flush 1F sidewalk collar beneath the pavilion joining the Ekimae 2 NW sidewalk.
  const ev3At = undergroundPublicLiftPlan.at({
    x: diamorEv3Lift.x,
    z: diamorEv3Lift.z,
    yaw: diamorEv3Lift.shaft.yaw,
  })
  ev3At.floor(-6, -2.2, -1.6, 2.6, 5.2, 'subway')
  const ev3B1 = landing(diamorEv3Lift, -6)
  world.passage(
    -6,
    [
      [ev3B1.x, ev3B1.z],
      [-68.8, 360.2],
    ],
    4.8,
    'subway',
  )
  const ev3StreetAt = undergroundPublicLiftPlan.at({
    x: diamorEv3Lift.x,
    z: diamorEv3Lift.z,
    yaw: diamorEv3Lift.shaft.yaw + Math.PI,
  })
  ev3StreetAt.floor(0, -2.2, -1.6, 2.2, 4.2, 'sidewalk')

  // 4. DIAMOR EV-4: Both B1 and 1F landings are already fully walkable; add only a tight
  // flush 1F base collar directly beneath the pavilion footprint so all 4 corners sit on paving.
  const ev4At = undergroundPublicLiftPlan.at({
    x: diamorEv4Lift.x,
    z: diamorEv4Lift.z,
    yaw: diamorEv4Lift.shaft.yaw,
  })
  ev4At.floor(0, -1.8, -1.6, 1.8, 2.8, 'sidewalk')
}

addAprons()

// 1:1 structural shaft colliders matching the visual B1 portal (4.24 m) and 1F glass pavilion (3.60 m).
for (const lift of undergroundPublicLifts) {
  world.block(-6, lift.x, lift.z, lift.shaft.width, lift.shaft.depth, lift.shaft.yaw, UNDERGROUND_LIFT_B1_HEIGHT)
  world.block(0, lift.x, lift.z, lift.shaft.width, lift.shaft.depth, lift.shaft.yaw, UNDERGROUND_LIFT_1F_HEIGHT)
}

type PinCopy = readonly [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]

const pinCopy: Record<UndergroundPublicLift['id'], Record<number, PinCopy>> = {
  whityIzumi: {
    [-6]: [
      'whityIzumiLiftB1',
      'Whity 泉之广场电梯 B1 (#7)',
      'Whity Izumi Surface Lift · B1 (#7)',
      'ホワイティうめだ 泉の広場 地上エレベーター B1',
      'Whity 梅田泉之广场东端 M-13・M-14 出口旁的自有直通路面公共无障碍电梯（#7，05:00–24:00），无需转乘即可直达扇町通・新御堂筋地面人行道。',
      'Whity Umeda’s dedicated barrier-free surface elevator (#7, 05:00–24:00) at the east end of Izumi-no-Hiroba beside exits M-13/M-14, rising directly to the Ogimachi-dori sidewalk.',
    ],
    0: [
      'whityIzumiLift1F',
      'Whity 泉之广场电梯 1F (#7)',
      'Whity Izumi Surface Lift · 1F (#7)',
      'ホワイティうめだ 泉の広場 地上エレベーター 1F',
      '扇町通与新御堂筋东南角人行道上的玻璃电梯亭（Whity #7，紧邻 M-14 出口，05:00–24:00），无障碍直降 B1 泉之广场、WATER TREE 与 NOMOKA 餐饮街。',
      'Street-level glass elevator pavilion (Whity #7, 05:00–24:00) on the SE Ogimachi-dori / Shin-Midosuji sidewalk beside exit M-14, descending step-free to Izumi-no-Hiroba and NOMOKA.',
    ],
  },
  diamorEv1: {
    [-6]: [
      'diamorEv1LiftB1',
      'DIAMOR 电梯 EV-1 · B1 (#20)',
      'DIAMOR Lift EV-1 · B1 (#20)',
      'ディアモール大阪 地上エレベーター EV-1 B1',
      'DIAMOR 大阪百货街与时尚街交汇处（48 WWS・78 DIANA 旁）的自有无障碍路面电梯（EV-1 / #20，05:00–23:45），贯通轿厢直达大阪站前 1F 人行道。',
      'DIAMOR Osaka’s public barrier-free lift (EV-1 / #20, 05:00–23:45) at the Variety × Fashionable Street junction by WWS and DIANA, with through-car access up to the 1F Ekimae sidewalk.',
    ],
    0: [
      'diamorEv1Lift1F',
      'DIAMOR 电梯 EV-1 · 1F (#20)',
      'DIAMOR Lift EV-1 · 1F (#20)',
      'ディアモール大阪 地上エレベーター EV-1 1F',
      '大阪站前地面人行道（E-13・E-17 出口旁）的 DIAMOR EV-1 玻璃电梯亭（#20，05:00–23:45），可无障碍直达 B1 百货街与时尚街采光廊。',
      'Glass street-level elevator pavilion for DIAMOR EV-1 (#20, 05:00–23:45) on the Ekimae sidewalk near exits E-13/E-17, descending step-free to Variety and Fashionable Streets.',
    ],
  },
  diamorEv3: {
    [-6]: [
      'diamorEv3LiftB1',
      'DIAMOR 电梯 EV-3 · B1 (#23)',
      'DIAMOR Lift EV-3 · B1 (#23)',
      'ディアモール大阪 地上エレベーター EV-3 B1',
      'DIAMOR 时尚街南端与大阪站前第2大楼西北角（D-52・79 Desigual・80 HIMIKO 旁）的自有路面无障碍电梯（EV-3 / #23，05:00–23:45），直达 1F 站前人行道。',
      'DIAMOR Osaka public surface lift (EV-3 / #23, 05:00–23:45) at the south mouth of Fashionable Street by Osaka Ekimae Bldg 2 NW corner (D-52 / Desigual / HIMIKO).',
    ],
    0: [
      'diamorEv3Lift1F',
      'DIAMOR 电梯 EV-3 · 1F (#23)',
      'DIAMOR Lift EV-3 · 1F (#23)',
      'ディアモール大阪 地上エレベーター EV-3 1F',
      '大阪站前第2大楼北侧人行道上的 DIAMOR EV-3 玻璃电梯亭（#23，05:00–23:45），无障碍下行至 B1 时尚街南口、休闲街及 JR 北新地站方向。',
      'Street-level glass elevator pavilion for DIAMOR EV-3 (#23, 05:00–23:45) along the north sidewalk of Osaka Ekimae Bldg 2, serving B1 Fashionable Street, Casual Street and Kitashinchi.',
    ],
  },
  diamorEv4: {
    [-6]: [
      'diamorEv4LiftB1',
      'DIAMOR 电梯 EV-4 · B1 (#21)',
      'DIAMOR Lift EV-4 · B1 (#21)',
      'ディアモール大阪 東翼エレベーター EV-4 B1',
      'DIAMOR 东翼餐饮街（大阪站前第3・第4大楼间、65 そじ坊・66 ZETTERIA 与钻石地下街交番旁）的自有路面无障碍电梯（EV-4 / #21，05:00–23:45），直通御堂筋侧 1F 人行道。',
      'DIAMOR East Wing public surface lift (EV-4 / #21, 05:00–23:45) between Osaka Ekimae Bldgs 3 & 4 near Sojibou, ZETTERIA and Diamond Police Box, rising directly to the Midosuji-side sidewalk.',
    ],
    0: [
      'diamorEv4Lift1F',
      'DIAMOR 电梯 EV-4 · 1F (#21)',
      'DIAMOR Lift EV-4 · 1F (#21)',
      'ディアモール大阪 東翼エレベーター EV-4 1F',
      '大阪站前第3・第4大楼间靠御堂筋一侧的 DIAMOR EV-4 玻璃电梯亭（#21，05:00–23:45），无障碍直降 B1 东翼餐饮街与钻石地下街交番。',
      'Glass street-level pavilion for DIAMOR EV-4 (#21, 05:00–23:45) on the Midosuji-side sidewalk between Osaka Ekimae Bldgs 3 & 4, descending step-free to the East Wing dining arcade.',
    ],
  },
}

for (const lift of undergroundPublicLifts) {
  for (const [idx, y] of lift.levels.entries()) {
    const p = landing(lift, y)
    const [id, zh, en, jp, zhInfo, enInfo] = pinCopy[lift.id][y]
    const code = liftFloor(lift.numbers[idx])
    world.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
  }
}

// Helper computing an unobstructed camera spot offset from the lift's active door face.
function liftSpot(
  name: string,
  lift: UndergroundPublicLift,
  y: -6 | 0,
  u: number,
  v: number,
  pitch: number,
  d: number,
): SurveySpot {
  const side = lift.shaft.sides[lift.levels.indexOf(y)]
  const [cx, cz]: Point = localPoint(lift.x, lift.z, lift.shaft.yaw, u, side * v)
  return [name, cx, y, cz, lift.x, lift.z, pitch, d]
}

// 6 curated 4K survey spots covering both B1 lobbies and 1F glass surface pavilions across all 4 lifts.
export const undergroundPublicLiftSurveySpots: readonly SurveySpot[] = [
  liftSpot('whity-izumi-lift-b1', whityIzumiLift, -6, 0.2, 4.4, -0.05, 3.0),
  liftSpot('whity-izumi-lift-1f', whityIzumiLift, 0, 1.5, 3.4, -0.06, 3.4),
  liftSpot('diamor-ev1-lift-b1', diamorEv1Lift, -6, 0.4, 4.5, -0.05, 3.1),
  liftSpot('diamor-ev1-lift-1f', diamorEv1Lift, 0, 1.4, 4.3, -0.06, 3.5),
  liftSpot('diamor-ev3-lift-1f', diamorEv3Lift, 0, -1.4, 4.4, -0.06, 3.5),
  liftSpot('diamor-ev4-lift-b1', diamorEv4Lift, -6, -0.4, 4.6, -0.05, 3.2),
]
