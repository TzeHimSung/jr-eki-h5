import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { localPoint } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { hankyu } from '../districts/east/eastLayout.ts'

// 1. Hankyu Osaka-Umeda Station Terminal 3-storey elevator (39th lift):
// 1F BIGMAN / Sanbangai South <-> 2F Central Gate <-> 3F Platform Concourse Gate.
// Placed at hankyu local (-20, -48) facing +u (east) just north of the west escalator bank.
const [htx, htz] = localPoint(hankyu.x, hankyu.z, hankyu.yaw, -20, -48)
export const hankyuTerminalLiftYaw = hankyu.yaw + Math.PI / 2 // faces +u

export const hankyuTerminalLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: htx,
  z: htz,
  offset: 0,
  levels: [0, 6, 12],
  numbers: [1, 2, 3],
  shaft: { yaw: hankyuTerminalLiftYaw, width: 2.66, depth: 2.66, approach: 1.56, sides: [1, 1, 1] },
  name: { 'zh-CN': '阪急大阪梅田站电梯', en: 'Hankyu Osaka-Umeda Station Lift' },
  stops: [
    { 'zh-CN': '一层 · BIGMAN 广场 · 纪伊国屋', en: '1F · BIGMAN Plaza & Kinokuniya' },
    { 'zh-CN': '二层 · 中央检票口 · 站厅连廊', en: '2F · Central Ticket Gate & Concourse' },
    { 'zh-CN': '三层 · 3F 中央检票口 · 站台层', en: '3F · 3F Central Gate & Platforms' },
  ],
}

// 2. Daimaru Umeda / South Gate Building 2-storey elevator (40th lift):
// Aligned on the South Gate arcPillars line at (-12, 71.8) facing south (+Z)
// connecting 1F Daimaru Watch Salon concourse <-> 2F South Gate Cosmetics concourse.
export const daimaruLiftYaw = 0 // faces south (+Z)

export const daimaruLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: -12,
  z: 71.8,
  offset: 0,
  levels: [-6, 0, 6],
  numbers: [-1, 1, 2],
  shaft: { yaw: daimaruLiftYaw, width: 2.66, depth: 2.66, approach: 1.56, sides: [1, 1, 1] },
  name: { 'zh-CN': '大丸梅田・南门电梯', en: 'Daimaru Umeda · South Gate Lift' },
  stops: [
    { 'zh-CN': '地下一层 · 大丸食品馆・中央南地下', en: 'B1 · Daimaru Food Hall & South Underground' },
    { 'zh-CN': '一层 · 大丸梅田店 · 南口主厅', en: '1F · Daimaru Umeda & South Concourse' },
    { 'zh-CN': '二层 · 南门连廊 · 美妆馆', en: '2F · South Gate Concourse & Cosmetics' },
  ],
}

export const terminalLifts = [hankyuTerminalLift, daimaruLift] as const

export const terminalLiftPlan = floorplan()
const g = terminalLiftPlan.at()
for (const y of hankyuTerminalLift.levels) {
  g.block(
    y,
    hankyuTerminalLift.x,
    hankyuTerminalLift.z,
    hankyuTerminalLift.shaft.width,
    hankyuTerminalLift.shaft.depth,
    hankyuTerminalLiftYaw,
    5.3,
  )
}
// Extend Central South B1 concourse slightly north to seat the Daimaru B1 lift shaft & vestibule.
g.floor(-6, -15.8, 70.0, -8.2, 75.0, 'underground')
for (const y of daimaruLift.levels) {
  g.block(
    y,
    daimaruLift.x,
    daimaruLift.z,
    daimaruLift.shaft.width,
    daimaruLift.shaft.depth,
    daimaruLiftYaw,
    y < 0 ? 4.34 : 4.86,
  )
}

const stopCopy: Record<
  string,
  Record<number, [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]>
> = {
  hankyuTerminal: {
    0: [
      'hankyuTerminalLift1',
      '阪急梅田站电梯 1F',
      'Hankyu Osaka-Umeda Lift · 1F',
      '阪急大阪梅田駅 エレベーター 1F',
      '阪急大阪梅田站一层电梯厅，紧邻 BIGMAN 广场、纪伊国屋书店与三番街南馆，可无障碍直达 2F 中央检票口与 3F 检票层。',
      '1F concourse elevator lobby at Hankyu Osaka-Umeda Station near BIGMAN and Kinokuniya, giving step-free access to the 2F and 3F ticket gates.',
    ],
    6: [
      'hankyuTerminalLift2',
      '阪急梅田站电梯 2F',
      'Hankyu Osaka-Umeda Lift · 2F',
      '阪急大阪梅田駅 エレベーター 2F',
      '阪急大阪梅田站二层中央检票口大厅电梯，连接 1F BIGMAN 商业层与 3F 高架检票层，方便携带行李乘客无障碍换乘。',
      '2F Central Gate concourse elevator at Hankyu Osaka-Umeda Station connecting the 1F BIGMAN hall with the 3F upper ticket gate.',
    ],
    12: [
      'hankyuTerminalLift3',
      '阪急梅田站电梯 3F',
      'Hankyu Osaka-Umeda Lift · 3F',
      '阪急大阪梅田駅 エレベーター 3F',
      '阪急大阪梅田站三层检票口电梯厅，直达 3F 中央检票口与九线头端站台层，可无障碍下行至 2F 与 1F。',
      '3F upper ticket gate elevator lobby at Hankyu Osaka-Umeda Station serving the 3F Central Gate and connecting step-free down to 2F and 1F.',
    ],
  },
  daimaru: {
    [-6]: [
      'daimaruLiftB1',
      '大丸梅田电梯 B1',
      'Daimaru Umeda Lift · B1',
      '大丸梅田店・サウスゲート エレベーター B1',
      '大丸梅田店地下一层「ごちそうパラダイス」食品馆与中央南口地下通道旁的电梯厅，可无障碍直上 1F 与 2F 连廊。',
      'B1 elevator lobby beside Daimaru Gochiso Paradise food floor and the Central South underground passage, giving step-free access to 1F and 2F.',
    ],
    0: [
      'daimaruLift1',
      '大丸梅田电梯 1F',
      'Daimaru Umeda Lift · 1F',
      '大丸梅田店・サウスゲート エレベーター 1F',
      '大丸梅田店与南门大楼一层中央电梯厅，紧邻南侧精品腕表区与格兰比亚大酒店通道，可无障碍直上 2F 南门连廊。',
      '1F central elevator lobby inside Daimaru Umeda and the South Gate Building, offering direct step-free access up to the 2F South Gate concourse.',
    ],
    6: [
      'daimaruLift2',
      '大丸梅田电梯 2F',
      'Daimaru Umeda Lift · 2F',
      '大丸梅田店・サウスゲート エレベーター 2F',
      '大丸梅田店二层美妆馆与南门连廊电梯厅，衔接阪神百货天桥、KITTE 方向通道与 1F 大丸主厅。',
      '2F South Gate Building elevator lobby beside the Daimaru cosmetics floor, linking the pedestrian decks directly down to 1F.',
    ],
  },
}

for (const [key, lift] of [
  ['hankyuTerminal', hankyuTerminalLift],
  ['daimaru', daimaruLift],
] as const) {
  for (const y of lift.levels) {
    const p = landing(lift, y)
    const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[key][y]
    const code = liftFloor(lift.numbers[lift.levels.indexOf(y)])
    g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
  }
}
