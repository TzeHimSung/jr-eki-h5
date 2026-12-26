import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { localPoint } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { GGO_PARK_LIFT_LOCAL, southSite } from '../districts/umekita/ggoLayout.ts'

// 1. Standalone architectural elevator core in Grand Green Osaka South Gate Tower (東)
// connecting B1 Time Out Market Osaka <-> 1F Sunken Garden <-> 2F Promenade <-> 3F Umekita Onsen Ren.
// Positioned in the clear 10.9 m alcove between BIO-RAL and Time Out Market on B1,
// directly inside the 1F north entrance lobby, 2F glazed park gallery, and 3F S1 Ren foyer.
export const ggoLiftLocal = { u: -21.8, v: 12.1 } as const
const [gx, gz] = localPoint(southSite.x, southSite.z, southSite.yaw, ggoLiftLocal.u, ggoLiftLocal.v)
export const ggoLiftYaw = southSite.yaw + Math.PI // faces north (-v in southSite frame)

export const ggoLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: gx,
  z: gz,
  offset: 0,
  levels: [-6, 0, 6, 12],
  numbers: [-1, 1, 2, 3],
  shaft: { yaw: ggoLiftYaw, width: 2.66, depth: 2.66, approach: 1.56, sides: [1, 1, 1, 1] },
  name: { 'zh-CN': 'Grand Green 南馆电梯', en: 'Grand Green South Lift' },
  stops: [
    { 'zh-CN': 'Time Out 美食市场 · BIO-RAL', en: 'Time Out Market Osaka · BIO-RAL' },
    { 'zh-CN': '南馆一层 · 下沉庭院 · 梅北公园', en: 'South Building 1F · Sunken Garden' },
    { 'zh-CN': '南馆二层 · 公园连廊 · INOGATE 方向', en: 'South Building 2F · Park Promenade' },
    { 'zh-CN': '南馆三层 · うめきた温泉 蓮 · 3F 天桥', en: 'South Building 3F · Umekita Onsen Ren & Skybridge' },
  ],
}

// 2. 55th interactive lift: Grand Green Osaka South Park Tower West-1 lift (西1)
// connecting B1 Park Tower Vestibule (Time Out Market link) <-> 1F Park Tower / Waldorf approach
// <-> 2F Park Tower Office Lobby & Skybridges <-> 3F UMEKITA GRANDTABLES dining.
export const ggoParkTowerLiftLocal = GGO_PARK_LIFT_LOCAL
const [px, pz] = localPoint(
  southSite.x,
  southSite.z,
  southSite.yaw,
  ggoParkTowerLiftLocal.u,
  ggoParkTowerLiftLocal.v,
)
export const ggoParkTowerLiftYaw = southSite.yaw // faces south (+v in southSite frame, landing u=-42.0, v=-27.11)

export const ggoParkTowerLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: px,
  z: pz,
  offset: 0,
  levels: [-6, 0, 6, 12],
  numbers: [-1, 1, 2, 3],
  shaft: { yaw: ggoParkTowerLiftYaw, width: 2.66, depth: 2.66, approach: 1.56, sides: [1, 1, 1, 1] },
  name: { 'zh-CN': 'Grand Green 公园塔电梯（西1）', en: 'Grand Green Park Tower Lift (West 1)' },
  stops: [
    { 'zh-CN': 'B1 · 公园塔电梯厅 · Time Out 美食市场', en: 'B1 · Park Tower Vestibule · Time Out Market' },
    { 'zh-CN': '公园塔一层 · 梅北公园 · 华尔道夫入口方向', en: 'Park Tower 1F · Umekita Park & Waldorf' },
    { 'zh-CN': '公园塔二层 · 办公大堂 · 跨中庭连桥', en: 'Park Tower 2F · Office Lobby & Skybridge' },
    { 'zh-CN': '公园塔三层 · UMEKITA GRANDTABLES 餐饮层', en: 'Park Tower 3F · UMEKITA GRANDTABLES' },
  ],
}

export const ggoLifts = [ggoLift, ggoParkTowerLift] as const

export const ggoLiftPlan = floorplan()
const g = ggoLiftPlan.at()
for (const lift of ggoLifts) {
  for (const y of lift.levels) {
    g.block(y, lift.x, lift.z, lift.shaft.width, lift.shaft.depth, lift.shaft.yaw, y === -6 ? 4.2 : 5.25)
  }
}

const ggoStopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  [-6]: [
    'ggoLiftB1',
    'Grand Green 南馆电梯 B1',
    'Grand Green South Lift · B1',
    'グラングリーン大阪 南館 エレベーター B1',
    'Time Out Market Osaka 地下一层东侧入口旁电梯厅，紧邻 BIO-RAL 与共用长桌区，可无障碍直达南馆 1F 下沉庭院、2F 公园连廊及 3F うめきた温泉 蓮。',
    'B1 elevator lobby beside BIO-RAL and the east entrance of Time Out Market Osaka, offering barrier-free access up to 1F Sunken Garden, 2F Park Promenade and 3F Umekita Onsen Ren.',
  ],
  0: [
    'ggoLift1',
    'Grand Green 南馆电梯 1F',
    'Grand Green South Lift · 1F',
    'グラングリーン大阪 南館 エレベーター 1F',
    'Grand Green 大阪南馆一层北门大堂电梯，向北直通露天庭院与梅北公园，可无障碍换乘至 B1 Time Out 美食市场、2F 步道与 3F うめきた温泉 蓮。',
    '1F north lobby elevator inside Grand Green Osaka South Building near the courtyard and Umekita Park, connecting B1 Time Out Market with the 2F promenade and 3F Umekita Onsen Ren.',
  ],
  6: [
    'ggoLift2',
    'Grand Green 南馆电梯 2F',
    'Grand Green South Lift · 2F',
    'グラングリーン大阪 南館 エレベーター 2F',
    'Grand Green 大阪南馆二层景廊电梯厅，通往 INOGATE 大阪空中连廊与品牌精选区，可无障碍直达 B1 美食市场、1F 公园层与 3F うめきた温泉 蓮。',
    '2F glazed gallery elevator lobby in Grand Green Osaka South linking the Inogate skybridge and boutiques with B1 Time Out Market, 1F Umekita Park and 3F Umekita Onsen Ren.',
  ],
  12: [
    'ggoLift3',
    'Grand Green 南馆电梯 3F',
    'Grand Green South Lift · 3F',
    'グラングリーン大阪 南館 エレベーター 3F',
    'Grand Green 大阪南馆三层（门楼东侧）电梯厅，直通 うめきた温泉 蓮 Wellbeing Park 公共前厅与跨中庭 3F 空中连桥，可无障碍直达 B1–2F。',
    '3F Gate Tower elevator lobby in Grand Green Osaka South opening into the Umekita Onsen Ren public foyer and 3F skybridge, with step-free service down to B1–2F.',
  ],
}

for (const y of ggoLift.levels) {
  const p = landing(ggoLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = ggoStopCopy[y]
  const code = liftFloor(ggoLift.numbers[ggoLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
}

// Curated P1 pin budget: expose ONLY 1F and 3F pins for ggoParkTowerLift
// (all 4 stops B1–3F remain fully callable via liftAt / landing() / E-key).
const parkTowerPins: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  0: [
    'ggoParkTowerLift1',
    'Grand Green 公园塔电梯 1F',
    'Grand Green Park Tower Lift · 1F',
    'グラングリーン大阪 パークタワー 西1 エレベーター 1F',
    'Grand Green 大阪南馆公园塔一层西1电梯厅，连通梅北公园、中庭入口与大阪华尔道夫酒店一层门厅方向，可无障碍直达 B1 美食市场、2F 办公大堂及 3F 餐饮层。',
    '1F West-1 elevator lobby in Grand Green Osaka Park Tower linking Umekita Park, the courtyard and Waldorf Astoria Osaka approach with B1 Time Out Market, 2F Office Lobby and 3F dining.',
  ],
  12: [
    'ggoParkTowerLift3',
    'Grand Green 公园塔电梯 3F',
    'Grand Green Park Tower Lift · 3F',
    'グラングリーン大阪 パークタワー 西1 エレベーター 3F',
    'Grand Green 大阪南馆公园塔三层西1电梯厅，直通 UMEKITA GRANDTABLES 精致餐饮廊与跨中庭 3F 空中连桥，可无障碍下至 B1–2F。',
    '3F West-1 elevator lobby in Grand Green Osaka Park Tower opening directly onto UMEKITA GRANDTABLES fine dining and the 3F skybridge, with step-free service down to B1–2F.',
  ],
}

for (const y of [0, 12] as const) {
  const p = landing(ggoParkTowerLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = parkTowerPins[y]
  const code = liftFloor(ggoParkTowerLift.numbers[ggoParkTowerLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
}
