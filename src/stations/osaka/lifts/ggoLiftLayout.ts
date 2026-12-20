import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { localPoint } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { southSite } from '../districts/umekita/ggoLayout.ts'

// Standalone architectural elevator core in Grand Green Osaka South Building
// connecting B1 Time Out Market Osaka <-> 1F South Building & Sunken Garden <-> 2F Promenade.
// Positioned in the clear 10.9 m alcove between BIO-RAL and Time Out Market on B1,
// directly inside the 1F north entrance lobby and 2F glazed park gallery.
export const ggoLiftLocal = { u: -21.8, v: 12.1 } as const
const [gx, gz] = localPoint(southSite.x, southSite.z, southSite.yaw, ggoLiftLocal.u, ggoLiftLocal.v)
export const ggoLiftYaw = southSite.yaw + Math.PI // faces north (-v in southSite frame)

export const ggoLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: gx,
  z: gz,
  offset: 0,
  levels: [-6, 0, 6],
  numbers: [-1, 1, 2],
  shaft: { yaw: ggoLiftYaw, width: 2.66, depth: 2.66, approach: 1.56, sides: [1, 1, 1] },
  name: { 'zh-CN': 'Grand Green 南馆电梯', en: 'Grand Green South Lift' },
  stops: [
    { 'zh-CN': 'Time Out 美食市场 · BIO-RAL', en: 'Time Out Market Osaka · BIO-RAL' },
    { 'zh-CN': '南馆一层 · 下沉庭院 · 梅北公园', en: 'South Building 1F · Sunken Garden' },
    { 'zh-CN': '南馆二层 · 公园连廊 · INOGATE 方向', en: 'South Building 2F · Park Promenade' },
  ],
}

export const ggoLiftPlan = floorplan()
const g = ggoLiftPlan.at()
for (const y of ggoLift.levels) {
  g.block(y, ggoLift.x, ggoLift.z, ggoLift.shaft.width, ggoLift.shaft.depth, ggoLiftYaw, y === -6 ? 4.2 : 5.25)
}

const stopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  [-6]: [
    'ggoLiftB1',
    'Grand Green 南馆电梯 B1',
    'Grand Green South Lift · B1',
    'グラングリーン大阪 南館 エレベーター B1',
    'Time Out Market Osaka 地下一层东侧入口旁电梯厅，紧邻 BIO-RAL 与共用长桌区，可无障碍直达南馆 1F 下沉庭院及 2F 公园连廊。',
    'B1 elevator lobby beside BIO-RAL and the east entrance of Time Out Market Osaka, offering barrier-free access up to 1F Sunken Garden and 2F Park Promenade.',
  ],
  0: [
    'ggoLift1',
    'Grand Green 南馆电梯 1F',
    'Grand Green South Lift · 1F',
    'グラングリーン大阪 南館 エレベーター 1F',
    'Grand Green 大阪南馆一层北门大堂电梯，向北直通露天庭院与梅北公园，可无障碍换乘至 B1 Time Out 美食市场与 2F 步道。',
    '1F north lobby elevator inside Grand Green Osaka South Building near the courtyard and Umekita Park, connecting B1 Time Out Market with the 2F promenade.',
  ],
  6: [
    'ggoLift2',
    'Grand Green 南馆电梯 2F',
    'Grand Green South Lift · 2F',
    'グラングリーン大阪 南館 エレベーター 2F',
    'Grand Green 大阪南馆二层景廊电梯厅，通往 INOGATE 大阪空中连廊与品牌精选区，可无障碍直达 1F 公园层与 B1 美食市场。',
    '2F glazed gallery elevator lobby in Grand Green Osaka South linking the Inogate skybridge and boutiques with 1F Umekita Park and B1 Time Out Market.',
  ],
}

for (const y of ggoLift.levels) {
  const p = landing(ggoLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[y]
  const code = liftFloor(ggoLift.numbers[ggoLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
}
