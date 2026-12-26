import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { localPoint } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { cores as greenCores } from '../districts/umekita/greenPlaceLayout.ts'
import { jamSite } from '../districts/umekita/ggoLayout.ts'

// 1. Umekita Green Place panoramic elevator (35th lift): integrates directly into
// the existing 3.5 m x 3.5 m Aoba Plaza glass core (cores[0] at [-181.2, -182.1])
// serving 1F (Park / Umekita Gate) <-> 2F (Aoba Plaza / Food Court) <-> 3F (Midoribe Hill).
const [gpx, gpz] = greenCores[0]
export const greenPlaceLiftYaw = 0.545 + Math.PI

export const greenPlaceLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: gpx,
  z: gpz,
  offset: 0,
  levels: [-6, 0, 6, 12],
  numbers: [-1, 1, 2, 3],
  shaft: { yaw: greenPlaceLiftYaw, width: 3.38, depth: 3.38, approach: 1.52, sides: [1, 1, 1, 1] },
  name: { 'zh-CN': '梅北绿境电梯', en: 'Umekita Green Place Lift' },
  stops: [
    { 'zh-CN': '地下一层 · 梅北地下口公共大厅', en: 'B1 · Umekita Gate Public Concourse' },
    { 'zh-CN': '一层 · 梅北地下口 · 公园层', en: '1F · Umekita Gate & Park Level' },
    { 'zh-CN': '二层 · 绿叶广场 · 美食广场', en: '2F · Aoba Plaza & Food Court' },
    { 'zh-CN': '三层 · 绿丘露台 · 餐饮层', en: '3F · Midoribe Hill Terrace' },
  ],
}

// 2. Grand Green Osaka North / JAM BASE elevator (36th lift, EV2): standalone 1F <-> 2F <-> 3F
// architectural travertine & cedar lift inside the North Building concourse connecting
// 1F re:Dine / Patagonia / Umekita Park, 2F Yurindo / Tully's / Grand Front North link,
// and 3F JAM BASE / Blooming Kitchen / Blooming Camp / J6 rooftop terrace.
const [jbx, jbz] = localPoint(jamSite.x, jamSite.z, jamSite.yaw, -28, -32)
export const jamBaseLiftYaw = jamSite.yaw - Math.PI / 2 // faces west (-u)

export const jamBaseLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: jbx,
  z: jbz,
  offset: 0,
  levels: [0, 6, 12],
  numbers: [1, 2, 3],
  shaft: { yaw: jamBaseLiftYaw, width: 2.66, depth: 2.66, approach: 1.56, sides: [1, 1, 1] },
  name: { 'zh-CN': 'Grand Green 北馆 · JAM BASE 电梯', en: 'Grand Green North JAM BASE Lift' },
  stops: [
    { 'zh-CN': '北馆一层 · re:Dine 大阪 · 梅北公园', en: 'North Building 1F · re:Dine & Park' },
    { 'zh-CN': '北馆二层 · 有隣堂 · Grand Front 连廊', en: 'North Building 2F · Yurindo & Skybridge' },
    { 'zh-CN': '北馆三层 · JAM BASE / Blooming Camp / 屋顶露台', en: 'North Building 3F · Blooming Kitchen & Camp' },
  ],
}

export const umekitaNorthLifts = [greenPlaceLift, jamBaseLift] as const

export const umekitaNorthLiftPlan = floorplan()
const g = umekitaNorthLiftPlan.at()
// Note: greenPlaceLift reuses the existing 3.5x3.5 collision block on 1F-3F
// in greenPlaceLayout.ts; add its matching B1 shaft enclosure inside the public Umekita concourse.
g.block(
  -6,
  greenPlaceLift.x,
  greenPlaceLift.z,
  greenPlaceLift.shaft.width,
  greenPlaceLift.shaft.depth,
  greenPlaceLiftYaw,
  4.34,
)
for (const y of jamBaseLift.levels) {
  g.block(y, jamBaseLift.x, jamBaseLift.z, jamBaseLift.shaft.width, jamBaseLift.shaft.depth, jamBaseLiftYaw, 5.25)
}

const stopCopy: Record<
  string,
  Record<number, [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]>
> = {
  green: {
    [-6]: [
      'greenPlaceLiftB1',
      '梅北绿境电梯 B1',
      'Umekita Green Place Lift · B1',
      'うめきたグリーンプレイス エレベーター B1',
      '梅北地下口闸外公共大厅的无障碍直梯，直通 1F 梅北公园地面、2F 绿叶广场美食廊与 3F 绿丘露台。',
      'B1 barrier-free elevator lobby outside Umekita Gate, connecting the underground public hall directly to 1F Umekita Park, 2F Food Court and 3F Terrace.',
    ],
    0: [
      'greenPlaceLift1',
      '梅北绿境电梯 1F',
      'Umekita Green Place Lift · 1F',
      'うめきたグリーンプレイス エレベーター 1F',
      '梅北绿境一层绿叶广场玻璃观光电梯，紧邻梅北地下口与南公园步道，可无障碍直达 2F 美食广场与 3F 绿丘露台。',
      '1F panoramic glass elevator in Umekita Green Place beside the park walk and Umekita Gate, connecting directly to the 2F Food Court and 3F Midoribe Hill Terrace.',
    ],
    6: [
      'greenPlaceLift2',
      '梅北绿境电梯 2F',
      'Umekita Green Place Lift · 2F',
      'うめきたグリーンプレイス エレベーター 2F',
      '梅北绿境二层绿叶广场电梯厅，连通 JR 大阪站步行天桥与 2F 美食广场，可乘梯上下 1F 公园层与 3F 露台。',
      '2F Aoba Plaza elevator lobby in Umekita Green Place linking the JR Osaka pedestrian deck and Food Court with 1F Umekita Park and the 3F terrace.',
    ],
    12: [
      'greenPlaceLift3',
      '梅北绿境电梯 3F',
      'Umekita Green Place Lift · 3F',
      'うめきたグリーンプレイス エレベーター 3F',
      '梅北绿境三层绿丘露台电梯厅，可俯瞰梅北公园与梅田天际线，无障碍下至 2F 美食广场与 1F 梅北地下口。',
      '3F Midoribe Hill terrace elevator lobby overlooking Umekita Park and the Umeda skyline, with step-free service down to 2F and 1F.',
    ],
  },
  jam: {
    0: [
      'jamBaseLift1',
      'Grand Green 北馆电梯 1F',
      'Grand Green North JAM BASE Lift · 1F',
      'グラングリーン大阪 北館 エレベーター 1F',
      'Grand Green 大阪北馆一层大厅电梯，紧邻 re:Dine 大阪、patagonia 与 gardens umekita，可无障碍直达 2F 有隣堂、Grand Front 连廊与 3F JAM BASE。',
      '1F elevator inside Grand Green Osaka North Building near re:Dine Osaka, patagonia and Umekita Park, providing step-free access to 2F Yurindo, the skybridge and 3F JAM BASE.',
    ],
    6: [
      'jamBaseLift2',
      'Grand Green 北馆电梯 2F',
      'Grand Green North JAM BASE Lift · 2F',
      'グラングリーン大阪 北館 エレベーター 2F',
      'Grand Green 大阪北馆二层 JAM BASE 电梯，紧邻罗森、大阪大学 hive 与有隣堂书店，可无障碍直达 1F 公园层与 3F Blooming Camp 露台。',
      '2F JAM BASE elevator in Grand Green Osaka North beside Lawson, Osaka University hive and Yurindo, linking directly to 1F Umekita Park and 3F Blooming Camp.',
    ],
    12: [
      'jamBaseLift3',
      'Grand Green 北馆电梯 3F',
      'Grand Green North JAM BASE Lift · 3F',
      'グラングリーン大阪 北館 エレベーター 3F',
      'Grand Green 大阪北馆三层 JAM BASE（EV2）电梯厅，紧邻 Blooming Kitchen、Blooming Camp 开放共创区与 J6 屋顶公园露台，可无障碍直达 1F–2F。',
      '3F JAM BASE (EV2) elevator lobby in Grand Green Osaka North beside Blooming Kitchen, Blooming Camp and the J6 park-overlook terrace, with step-free service down to 1F–2F.',
    ],
  },
}

for (const [key, lift] of [
  ['green', greenPlaceLift],
  ['jam', jamBaseLift],
] as const) {
  for (const y of lift.levels) {
    const p = landing(lift, y)
    const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[key][y]
    const code = liftFloor(lift.numbers[lift.levels.indexOf(y)])
    g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
  }
}
