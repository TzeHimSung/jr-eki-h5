import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { localPoint } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { northWing, southWing } from '../districts/umekita/grandLayout.ts'

// Two standalone 1F <-> 2F architectural public elevators in Grand Front Osaka:
// 1. South Building (southWing local -33, -68 facing east +u into the main shopping gallery)
// 2. North Building / Knowledge Plaza (northWing local 12, -92 facing west -u toward the 7-storey atrium & Evergreen Forest Tree)
const [sx, sz] = localPoint(southWing.x, southWing.z, southWing.yaw, -33, -68)
const [nx, nz] = localPoint(northWing.x, northWing.z, northWing.yaw, 12, -92)
export const grandFrontSouthYaw = southWing.yaw + Math.PI / 2 // faces +u (east)
export const grandFrontNorthYaw = northWing.yaw - Math.PI / 2 // faces -u (west into Knowledge Plaza)

export const grandFrontSouthLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: sx,
  z: sz,
  offset: 0,
  levels: [0, 6],
  numbers: [1, 2],
  shaft: { yaw: grandFrontSouthYaw, width: 2.66, depth: 2.66, approach: 1.56, sides: [1, 1] },
  name: { 'zh-CN': 'Grand Front 南馆电梯', en: 'Grand Front South Lift' },
  stops: [
    { 'zh-CN': '南馆一层 · AUX BACCHANALES · 银杏并木', en: 'South Building 1F · Shopping Gallery' },
    { 'zh-CN': '南馆二层 · 主廊 · 空中连桥', en: 'South Building 2F · Promenade & Skybridges' },
  ],
}

export const grandFrontNorthLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: nx,
  z: nz,
  offset: 0,
  levels: [0, 6],
  numbers: [1, 2],
  shaft: { yaw: grandFrontNorthYaw, width: 2.66, depth: 2.66, approach: 1.56, sides: [1, 1] },
  name: { 'zh-CN': 'Grand Front 北馆电梯', en: 'Grand Front North Lift' },
  stops: [
    { 'zh-CN': '北馆一层 · 知识广场中庭 · 森林圣诞树', en: 'North Building 1F · Knowledge Plaza Atrium' },
    { 'zh-CN': '北馆二层 · 知识之都 · 连廊', en: 'North Building 2F · Knowledge Capital & Links' },
  ],
}

export const grandFrontLifts = [grandFrontSouthLift, grandFrontNorthLift] as const

export const grandFrontLiftPlan = floorplan()
const g = grandFrontLiftPlan.at()
for (const lift of grandFrontLifts) {
  for (const y of lift.levels) {
    g.block(y, lift.x, lift.z, lift.shaft.width, lift.shaft.depth, lift.shaft.yaw, 5.42)
  }
}

const stopCopy: Record<
  string,
  Record<number, [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]>
> = {
  south: {
    0: [
      'gfoSouthLift1',
      'Grand Front 南馆电梯 1F',
      'Grand Front South Lift · 1F',
      'グランフロント大阪 南館 エレベーター 1F',
      'Grand Front 大阪南馆一层西侧回廊电梯，紧邻 AUX BACCHANALES 与西侧入口，可无障碍直达 2F 精品长廊与大阪站/北馆连桥。',
      '1F west gallery elevator inside Grand Front Osaka South Building near AUX BACCHANALES, offering step-free service to the 2F promenade and station skybridges.',
    ],
    6: [
      'gfoSouthLift2',
      'Grand Front 南馆电梯 2F',
      'Grand Front South Lift · 2F',
      'グランフロント大阪 南館 エレベーター 2F',
      'Grand Front 大阪南馆二层精品长廊电梯厅，通往 COACH、BEAMS HOUSE 与南北空中连桥，可无障碍下至 1F 街面广场。',
      '2F boutique gallery elevator lobby in Grand Front Osaka South connecting COACH, BEAMS HOUSE and the skybridges directly with the 1F street concourse.',
    ],
  },
  north: {
    0: [
      'gfoNorthLift1',
      'Grand Front 北馆电梯 1F',
      'Grand Front North Lift · 1F',
      'グランフロント大阪 北館 エレベーター 1F',
      'Grand Front 大阪北馆一层知识广场东侧电梯，正对 7 层挑空中庭与 12.8 米 Evergreen Forest Tree 圣诞树，可无障碍直达 2F 知识之都回廊。',
      '1F Knowledge Plaza east elevator in Grand Front Osaka North facing the seven-storey atrium and Evergreen Forest Tree, with step-free service to the 2F gallery.',
    ],
    6: [
      'gfoNorthLift2',
      'Grand Front 北馆电梯 2F',
      'Grand Front North Lift · 2F',
      'グランフロント大阪 北館 エレベーター 2F',
      'Grand Front 大阪北馆二层知识广场俯瞰回廊电梯，可眺望中庭圣诞树并直通南馆连桥、Grand Green 北馆连廊与知识之都。',
      '2F Knowledge Plaza overlook gallery elevator in Grand Front Osaka North, linking the skybridges and Knowledge Capital directly down to the 1F atrium.',
    ],
  },
}

for (const [key, lift] of [
  ['south', grandFrontSouthLift],
  ['north', grandFrontNorthLift],
] as const) {
  for (const y of lift.levels) {
    const p = landing(lift, y)
    const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[key][y]
    const code = liftFloor(lift.numbers[lift.levels.indexOf(y)])
    g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
  }
}
