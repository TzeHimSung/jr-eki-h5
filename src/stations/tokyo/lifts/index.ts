import { landing, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'

export type TokyoLift = LiftBank & {
  readonly id: string
  readonly paid: boolean
  readonly shaft: NonNullable<LiftBank['shaft']>
}

export const tokyoLiftPlan = floorplan()
const floor = tokyoLiftPlan.at()

type LiftSpec = {
  readonly id: string
  readonly paid: boolean
  readonly x: number
  readonly z: number
  readonly yaw: number
  readonly levels: number[]
  readonly numbers: number[]
  readonly sides: (1 | -1)[]
  readonly name: { readonly 'zh-CN': string; readonly en: string }
  readonly jp: string
  readonly stops: { readonly 'zh-CN': string; readonly en: string }[]
  readonly info: { readonly 'zh-CN': string; readonly en: string }
}

const liftSpecs: readonly LiftSpec[] = [
  // --- 3 Public Barrier-Free Lifts (strictly outside JR ticket gates, B1 <-> 1F) ---
  {
    id: 'marunouchiNorthLift',
    paid: false,
    x: -16.5,
    z: -88,
    yaw: Math.PI / 2,
    levels: [-6, 0],
    numbers: [-1, 1],
    sides: [-1, 1],
    name: { 'zh-CN': '丸之内北穹顶电梯', en: 'Marunouchi North Dome Lift' },
    jp: '丸の内北口 エレベーター',
    stops: [
      { 'zh-CN': 'B1 丸之内地下自由通路（北）', en: 'B1 Marunouchi UG Free Passage (North)' },
      { 'zh-CN': '1F 丸之内北穹顶・北自由通路', en: '1F Marunouchi North Dome & Free Passage' },
    ],
    info: {
      'zh-CN': '连接丸之内北穹顶 1F 公共区与 B1 丸之内地下自由通路，贯通双面开门，无须进闸。',
      en: 'Public through-car lift linking 1F Marunouchi North Dome and B1 Marunouchi Underground Free Passage outside the ticket gates.',
    },
  },
  {
    id: 'marunouchiSouthLift',
    paid: false,
    x: -16.5,
    z: 88,
    yaw: Math.PI / 2,
    levels: [-6, 0],
    numbers: [-1, 1],
    sides: [-1, 1],
    name: { 'zh-CN': '丸之内南穹顶・动轮广场电梯', en: 'Marunouchi South Dome & Wheel Plaza Lift' },
    jp: '丸の内南口・動輪の広場 エレベーター',
    stops: [
      { 'zh-CN': 'B1 动轮广场・丸之内地下南口', en: 'B1 Wheel Plaza & Marunouchi UG South' },
      { 'zh-CN': '1F 丸之内南穹顶・丸之内南口', en: '1F Marunouchi South Dome & South Gate' },
    ],
    info: {
      'zh-CN': '连接丸之内南穹顶 1F 公共区与 B1 动轮广场，贯通双面开门，无须进闸。',
      en: 'Public through-car lift linking 1F Marunouchi South Dome and B1 Wheel Plaza outside the ticket gates.',
    },
  },
  {
    id: 'yaesuCentralLift',
    paid: false,
    x: 196,
    z: -18,
    yaw: Math.PI / 2,
    levels: [-6, 0],
    numbers: [-1, 1],
    sides: [-1, 1],
    name: { 'zh-CN': '八重洲中央口电梯', en: 'Yaesu Central Public Lift' },
    jp: '八重洲中央口 エレベーター',
    stops: [
      { 'zh-CN': 'B1 八重洲地下中央口外厅', en: 'B1 Yaesu UG Central Forecourt' },
      { 'zh-CN': '1F 八重洲 GrandRoof 步廊', en: '1F Yaesu GrandRoof Promenade' },
    ],
    info: {
      'zh-CN': '连接八重洲 1F 公共步廊与 B1 八重洲地下中央口外厅，贯通双面开门，无须进闸。',
      en: 'Public through-car lift linking 1F Yaesu Promenade and B1 Yaesu Underground Central Forecourt outside the ticket gates.',
    },
  },
  // --- 7 Paid Barrier-Free Lifts (strictly inside JR paid zone) ---
  {
    id: 'chuoLift',
    paid: true,
    x: 12,
    z: 46,
    yaw: 0,
    levels: [-6, 0, 10],
    numbers: [-1, 1, 3],
    sides: [-1, 1, -1],
    name: { 'zh-CN': '中央线 1・2 番站台电梯', en: 'Chuo Line Platforms 1 & 2 Lift' },
    jp: '1・2番線 中央線エレベーター',
    stops: [
      { 'zh-CN': 'B1 GRANSTA TOKYO', en: 'B1 GRANSTA TOKYO' },
      { 'zh-CN': '1F 站内大厅', en: '1F Paid Concourse' },
      { 'zh-CN': '3F 1・2 番站台（中央快速线）', en: '3F Platforms 1 & 2 (Chuo Rapid)' },
    ],
    info: {
      'zh-CN': '直通 B1 GRANSTA、1F 站厅与 3F 高架中央快速线 1・2 番站台（闸内）。',
      en: 'Barrier-free lift inside the gates linking B1 GRANSTA, 1F Concourse, and 3F Chuo Line Platforms 1 & 2.',
    },
  },
  {
    id: 'platform34Lift',
    paid: true,
    x: 30,
    z: 46,
    yaw: 0,
    levels: [-6, 0, 6],
    numbers: [-1, 1, 2],
    sides: [-1, 1, -1],
    name: { 'zh-CN': '3・4 番站台电梯', en: 'Platforms 3 & 4 Lift' },
    jp: '3・4番線 エレベーター',
    stops: [
      { 'zh-CN': 'B1 GRANSTA TOKYO', en: 'B1 GRANSTA TOKYO' },
      { 'zh-CN': '1F 站内大厅', en: '1F Paid Concourse' },
      { 'zh-CN': '2F 3・4 番站台（京滨东北・山手线）', en: '2F Platforms 3 & 4 (Keihin-Tohoku / Yamanote)' },
    ],
    info: {
      'zh-CN': '直通 B1、1F 与 2F 京滨东北线北行（3 番）/ 山手线内环（4 番）站台（闸内）。',
      en: 'Barrier-free lift inside the gates serving B1, 1F, and 2F Platforms 3 & 4.',
    },
  },
  {
    id: 'platform56Lift',
    paid: true,
    x: 48,
    z: 46,
    yaw: 0,
    levels: [-6, 0, 6],
    numbers: [-1, 1, 2],
    sides: [-1, 1, -1],
    name: { 'zh-CN': '5・6 番站台电梯', en: 'Platforms 5 & 6 Lift' },
    jp: '5・6番線 エレベーター',
    stops: [
      { 'zh-CN': 'B1 GRANSTA TOKYO', en: 'B1 GRANSTA TOKYO' },
      { 'zh-CN': '1F 站内大厅', en: '1F Paid Concourse' },
      { 'zh-CN': '2F 5・6 番站台（山手・京滨东北线）', en: '2F Platforms 5 & 6 (Yamanote / Keihin-Tohoku)' },
    ],
    info: {
      'zh-CN': '直通 B1、1F 与 2F 山手线外环（5 番）/ 京滨东北线南行（6 番）站台（闸内）。',
      en: 'Barrier-free lift inside the gates serving B1, 1F, and 2F Platforms 5 & 6.',
    },
  },
  {
    id: 'platform78Lift',
    paid: true,
    x: 66,
    z: 46,
    yaw: 0,
    levels: [-6, 0, 6],
    numbers: [-1, 1, 2],
    sides: [-1, 1, -1],
    name: { 'zh-CN': '7・8 番站台电梯', en: 'Platforms 7 & 8 Lift' },
    jp: '7・8番線 エレベーター',
    stops: [
      { 'zh-CN': 'B1 GRANSTA TOKYO', en: 'B1 GRANSTA TOKYO' },
      { 'zh-CN': '1F 站内大厅', en: '1F Paid Concourse' },
      { 'zh-CN': '2F 7・8 番站台（上野东京线）', en: '2F Platforms 7 & 8 (Ueno-Tokyo Line)' },
    ],
    info: {
      'zh-CN': '直通 B1、1F 与 2F 上野东京线 7・8 番站台（闸内）。',
      en: 'Barrier-free lift inside the gates serving B1, 1F, and 2F Platforms 7 & 8.',
    },
  },
  {
    id: 'platform910Lift',
    paid: true,
    x: 84,
    z: 46,
    yaw: 0,
    levels: [-6, 0, 6],
    numbers: [-1, 1, 2],
    sides: [-1, 1, -1],
    name: { 'zh-CN': '9・10 番站台电梯', en: 'Platforms 9 & 10 Lift' },
    jp: '9・10番線 エレベーター',
    stops: [
      { 'zh-CN': 'B1 GRANSTA TOKYO', en: 'B1 GRANSTA TOKYO' },
      { 'zh-CN': '1F 站内大厅', en: '1F Paid Concourse' },
      { 'zh-CN': '2F 9・10 番站台（东海道线）', en: '2F Platforms 9 & 10 (Tokaido Line)' },
    ],
    info: {
      'zh-CN': '直通 B1、1F 与 2F 东海道线 9・10 番站台（闸内）。',
      en: 'Barrier-free lift inside the gates serving B1, 1F, and 2F Platforms 9 & 10.',
    },
  },
  {
    id: 'tohokuShinkansenLift',
    paid: true,
    x: 104,
    z: 46,
    yaw: 0,
    levels: [0, 6],
    numbers: [1, 2],
    sides: [1, -1],
    name: { 'zh-CN': '东北新干线 20–23 番电梯', en: 'Tohoku Shinkansen 20–23 Lift' },
    jp: '東北・上越・北陸新幹線 エレベーター',
    stops: [
      { 'zh-CN': '1F 新干线换乘大厅', en: '1F Shinkansen Transfer Concourse' },
      { 'zh-CN': '2F 20・21 番站台（东北新干线）', en: '2F Platforms 20 & 21 (Tohoku Shinkansen)' },
    ],
    info: {
      'zh-CN': '连接 1F 新干线换乘大厅与 2F 东北・北海道・秋田新干线站台（闸内）。',
      en: 'Barrier-free lift inside the gates linking 1F Shinkansen Concourse and 2F Tohoku Shinkansen Platforms 20 & 21.',
    },
  },
  {
    id: 'tokaidoShinkansenLift',
    paid: true,
    x: 158,
    z: 46,
    yaw: 0,
    levels: [0, 6],
    numbers: [1, 2],
    sides: [1, -1],
    name: { 'zh-CN': '东海道新干线 14–19 番电梯', en: 'Tokaido Shinkansen 14–19 Lift' },
    jp: '東海道・山陽新幹線 エレベーター',
    stops: [
      { 'zh-CN': '1F 东海道新干线大厅', en: '1F Tokaido Shinkansen Concourse' },
      { 'zh-CN': '2F 16・17 番站台（东海道新干线）', en: '2F Platforms 16 & 17 (Tokaido Shinkansen)' },
    ],
    info: {
      'zh-CN': '连接 1F 东海道新干线大厅与 2F 东海道・山阳新干线 16・17 番站台（闸内）。',
      en: 'Barrier-free lift inside the gates linking 1F Tokaido Shinkansen Concourse and 2F Platforms 16 & 17.',
    },
  },
]

export const tokyoLifts: TokyoLift[] = liftSpecs.map((spec) => {
  const shaft: TokyoLift['shaft'] = {
    yaw: spec.yaw,
    width: 2.6,
    depth: 3.0,
    approach: 1.55,
    sides: [...spec.sides],
  }
  const lift: TokyoLift = {
    id: spec.id,
    paid: spec.paid,
    x: spec.x,
    z: spec.z,
    offset: 0,
    levels: [...spec.levels],
    numbers: [...spec.numbers],
    name: spec.name,
    stops: spec.stops,
    shaft,
  }
  for (const [i, y] of lift.levels.entries()) {
    const nextY = lift.levels[i + 1]
    const h = nextY !== undefined ? nextY - y : 3.65
    floor.block(y, lift.x, lift.z, shaft.width, shaft.depth, shaft.yaw, h)
  }
  // Register a map-searchable pin on the 1F concourse landing of every lift bank.
  const primaryY = lift.levels.includes(0) ? 0 : lift.levels[0]
  const p = landing(lift, primaryY)
  floor.pin(
    p.y,
    p.x,
    p.z,
    spec.id,
    'rail',
    spec.name['zh-CN'],
    spec.name.en,
    spec.jp,
    spec.info['zh-CN'],
    spec.info.en,
  )
  return lift
})

export const publicLifts = tokyoLifts.filter((l) => !l.paid)
export const paidLifts = tokyoLifts.filter((l) => l.paid)
