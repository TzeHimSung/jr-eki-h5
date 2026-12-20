import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { localPoint } from '../../../core/world.ts'
import { hankyu } from '../districts/east/eastLayout.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// Hankyu Sanbangai North Building public passenger lift in the east concourse
// bay (hankyu local u = 26, v = -164, facing west -u into the central mall
// avenue) linking B2 UMEDA FOOD HALL, B1 KIDDY LAND / Popondetta, and 1F
// HANKYU BRICK MUSEUM / Chayamachi Gate.
export const [sanbangaiLiftX, sanbangaiLiftZ] = localPoint(hankyu.x, hankyu.z, hankyu.yaw, 26, -164)
export const sanbangaiLiftYaw = hankyu.yaw - Math.PI / 2
export const sanbangaiLiftWidth = 2.86
export const sanbangaiLiftDepth = 3.44

export const sanbangaiLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: sanbangaiLiftX,
  z: sanbangaiLiftZ,
  offset: 0,
  levels: [-12, -6, 0],
  numbers: [-2, -1, 1],
  shaft: {
    yaw: sanbangaiLiftYaw,
    width: sanbangaiLiftWidth,
    depth: sanbangaiLiftDepth,
    approach: 1.54,
    sides: [1, 1, 1],
  },
  name: { 'zh-CN': '阪急三番街北馆电梯', en: 'Hankyu Sanbangai North Lift' },
  stops: [
    { 'zh-CN': 'UMEDA FOOD HALL 美食广场', en: 'UMEDA FOOD HALL' },
    { 'zh-CN': 'KIDDY LAND · 铁道模型街', en: 'KIDDY LAND · Popondetta' },
    { 'zh-CN': 'HANKYU BRICK MUSEUM · 茶屋町口', en: 'HANKYU BRICK MUSEUM · Chayamachi Gate' },
  ],
}

export const sanbangaiLiftPlan = floorplan()
const g = sanbangaiLiftPlan.at()

for (const [y, h] of [
  [-12, 4.3],
  [-6, 4.3],
  [0, 5.16],
] as const) {
  g.block(y, sanbangaiLiftX, sanbangaiLiftZ, sanbangaiLiftWidth, sanbangaiLiftDepth, sanbangaiLiftYaw, h)
}

const stopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  [-12]: [
    'sanbangaiLiftB2',
    '阪急三番街北馆电梯 B2',
    'Sanbangai North Lift · B2',
    '阪急三番街 北館エレベーター B2',
    '阪急三番街北馆地下二层 UMEDA FOOD HALL 东侧的电梯厅，无障碍直达 B1 KIDDY LAND 角色模型街与 1F 阪急积木博物馆。',
    'B2 UMEDA FOOD HALL east-side elevator lobby, providing barrier-free access up to B1 KIDDY LAND and 1F HANKYU BRICK MUSEUM.',
  ],
  [-6]: [
    'sanbangaiLiftB1',
    '阪急三番街北馆电梯 B1',
    'Sanbangai North Lift · B1',
    '阪急三番街 北館エレベーター B1',
    '阪急三番街北馆地下一层角色与兴趣街东侧电梯厅，邻近 KIDDY LAND、ポポンデッタ铁道模型与南馆通道，直通 B2 美食厅与 1F。',
    'B1 character & hobby avenue elevator lobby near KIDDY LAND and Popondetta, linking B2 UMEDA FOOD HALL with 1F.',
  ],
  0: [
    'sanbangaiLift1',
    '阪急三番街北馆电梯 1F',
    'Sanbangai North Lift · 1F',
    '阪急三番街 北館エレベーター 1F',
    '阪急三番街北馆一楼、HANKYU BRICK MUSEUM 积木展廊旁的电梯厅，可无障碍下至 B1 KIDDY LAND 与 B2 UMEDA FOOD HALL。',
    '1F elevator lobby beside HANKYU BRICK MUSEUM and Chayamachi Gate, serving B1 KIDDY LAND and B2 UMEDA FOOD HALL.',
  ],
}

for (const y of sanbangaiLift.levels) {
  const p = landing(sanbangaiLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[y]
  const code = liftFloor(sanbangaiLift.numbers[sanbangaiLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
}
