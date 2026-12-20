import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { localPoint } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { arcade } from '../districts/east/eastLayout.ts'
import { publicElevators } from '../districts/south/hanshinLayout.ts'

// 1. Hankyu Department Store Umeda Main Store 4-storey elevator (37th lift):
// B2 Fresh Market <-> B1 Depachika Food Hall <-> 1F Accessories <-> 2F Beauty.
// Placed at arcade local (-49, 61) facing +u (east) where all 4 floors are open and lane-free.
const [hkx, hkz] = localPoint(arcade.x, arcade.z, arcade.yaw, -49, 61)
export const hankyuDeptLiftYaw = arcade.yaw + Math.PI / 2 // faces +u

export const hankyuDeptLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: hkx,
  z: hkz,
  offset: 0,
  levels: [-12, -6, 0, 6],
  numbers: [-2, -1, 1, 2],
  shaft: { yaw: hankyuDeptLiftYaw, width: 2.66, depth: 2.66, approach: 1.56, sides: [1, 1, 1, 1] },
  name: { 'zh-CN': '阪急百货梅田本店电梯', en: 'Hankyu Department Store Lift' },
  stops: [
    { 'zh-CN': '地下二层 · 生鲜市场 · 木村水果', en: 'B2 · Fresh Market & Kimura Fruit' },
    { 'zh-CN': '地下一层 · 食品馆 Depachika', en: 'B1 · Depachika Food Hall' },
    { 'zh-CN': '一层 · 配饰馆 · 主大堂', en: '1F · Accessories & Main Concourse' },
    { 'zh-CN': '二层 · 美妆馆 · 连廊', en: '2F · Cosmetics & Skybridge' },
  ],
}

// 2. Hanshin Department Store Umeda Main Store 3-storey elevator (38th lift):
// Reuses the surveyed publicElevators[1] core at [104.2, 195.5] facing north (-z)
// connecting B1 Hanshin Store / Snack Park <-> 1F Shokusai Terrace <-> 2F Hanshin Deck.
const [hsx, hsz] = publicElevators[1]
export const hanshinDeptLiftYaw = Math.PI // faces north (-z)

export const hanshinDeptLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: hsx,
  z: hsz,
  offset: 0,
  levels: [-6, 0, 6],
  numbers: [-1, 1, 2],
  shaft: { yaw: hanshinDeptLiftYaw, width: 4.298, depth: 3.29, approach: 1.55, sides: [1, 1, 1] },
  name: { 'zh-CN': '阪神梅田本店电梯', en: 'Hanshin Department Store Lift' },
  stops: [
    { 'zh-CN': '地下一层 · 阪神食品馆 · Snack Park', en: 'B1 · Hanshin Food Hall & Snack Park' },
    { 'zh-CN': '一层 · 食祭露台 · 御堂筋口', en: '1F · Shokusai Terrace & Midosuji' },
    { 'zh-CN': '二层 · 阪神百货二楼 · 步行天桥', en: '2F · Hanshin 2F & Pedestrian Deck' },
  ],
}

export const deptStoreLifts = [hankyuDeptLift, hanshinDeptLift] as const

export const deptStoreLiftPlan = floorplan()
const g = deptStoreLiftPlan.at()
for (const y of hankyuDeptLift.levels) {
  const h = y === -12 ? 4.04 : y === -6 ? 4.24 : 5.36
  g.block(y, hankyuDeptLift.x, hankyuDeptLift.z, hankyuDeptLift.shaft.width, hankyuDeptLift.shaft.depth, hankyuDeptLiftYaw, h)
}
// Hanshin 1F & 2F already carry the 4.3 x 3.29 collision block in hanshinLayout.ts; add B1 only.
g.block(-6, hanshinDeptLift.x, hanshinDeptLift.z, 4.3, 3.29, 0, 4.02)

const stopCopy: Record<
  string,
  Record<number, [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]>
> = {
  hankyu: {
    [-12]: [
      'hankyuDeptLiftB2',
      '阪急百货电梯 B2',
      'Hankyu Department Store Lift · B2',
      '阪急うめだ本店 エレベーター B2',
      '阪急百货梅田本店地下二层生鲜市场电梯厅，紧邻木村水果与生鲜柜台，可无障碍直达 B1 食品馆、1F 配饰馆与 2F 美妆馆。',
      'B2 Fresh Market elevator lobby inside Hankyu Department Store Umeda beside Kimura Fruit, connecting directly to B1 Depachika, 1F Accessories and 2F Beauty.',
    ],
    [-6]: [
      'hankyuDeptLiftB1',
      '阪急百货电梯 B1',
      'Hankyu Department Store Lift · B1',
      '阪急うめだ本店 エレベーター B1',
      '阪急百货梅田本店地下一层 Depachika 食品馆电梯厅，可无障碍换乘至 B2 生鲜市场、1F 主大堂与 2F 美妆馆。',
      'B1 Depachika Food Hall elevator lobby in Hankyu Department Store Umeda, offering step-free travel across B2 Fresh Market, 1F and 2F.',
    ],
    0: [
      'hankyuDeptLift1',
      '阪急百货电梯 1F',
      'Hankyu Department Store Lift · 1F',
      '阪急うめだ本店 エレベーター 1F',
      '阪急百货梅田本店一层配饰馆电梯厅，毗邻 1F 南北丝带灯通廊与圣诞橱窗，直通地下食品层与 2F 美妆馆。',
      '1F Accessories lobby elevator inside Hankyu Department Store Umeda near the Lumiere Ribbon concourse and Christmas windows, serving B2 to 2F.',
    ],
    6: [
      'hankyuDeptLift2',
      '阪急百货电梯 2F',
      'Hankyu Department Store Lift · 2F',
      '阪急うめだ本店 エレベーター 2F',
      '阪急百货梅田本店二层美妆馆电梯厅，可无障碍直下 1F 主层、B1 食品馆与 B2 生鲜市场，并衔接二层步行连桥。',
      '2F Cosmetics gallery elevator lobby in Hankyu Department Store Umeda linking the pedestrian bridge with 1F, B1 Depachika and B2 Fresh Market.',
    ],
  },
  hanshin: {
    [-6]: [
      'hanshinDeptLiftB1',
      '阪神百货电梯 B1',
      'Hanshin Department Store Lift · B1',
      '阪神梅田本店 エレベーター B1',
      '阪神梅田本店地下一层电梯厅，直通 Snack Park 立食广场、百货食品馆与阪神大阪梅田站地下街，可无障碍直达 1F 与 2F。',
      'B1 elevator lobby in Hanshin Department Store Umeda connecting Snack Park, the food hall and underground passages directly to 1F and 2F.',
    ],
    0: [
      'hanshinDeptLift1',
      '阪神百货电梯 1F',
      'Hanshin Department Store Lift · 1F',
      '阪神梅田本店 エレベーター 1F',
      '阪神梅田本店一层食祭露台电梯厅，紧邻御堂筋冬夜灯饰街景，可无障碍直达 B1 食品馆 / Snack Park 与 2F 步行连桥。',
      '1F Shokusai Terrace elevator lobby in Hanshin Department Store Umeda along Midosuji, connecting B1 Snack Park directly with the 2F deck.',
    ],
    6: [
      'hanshinDeptLift2',
      '阪神百货电梯 2F',
      'Hanshin Department Store Lift · 2F',
      '阪神梅田本店 エレベーター 2F',
      '阪神梅田本店二层步道电梯厅，连通 JR 大阪站南口与阪急百货天桥，可乘梯下至 1F 食祭露台与 B1 地下街。',
      '2F Hanshin Department Store deck elevator lobby linking the JR Osaka South Gate and Hankyu footbridges with 1F and B1.',
    ],
  },
}

for (const [key, lift] of [
  ['hankyu', hankyuDeptLift],
  ['hanshin', hanshinDeptLift],
] as const) {
  for (const y of lift.levels) {
    const p = landing(lift, y)
    const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[key][y]
    const code = liftFloor(lift.numbers[lift.levels.indexOf(y)])
    g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
  }
}
