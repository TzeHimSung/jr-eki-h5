import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// South Gate Building / 3F North-South Bridge public panoramic glass-shaft lift
// (JR West Osaka Station premises map Elevator I; diagram letter kept internal
// and never printed on visible plaques or passenger controls).
// Positioned at (-7.9, 63.0) on the west flank of the south escalator well,
// clear of the 2F South Gate north glass wall (z=61.32), the escalator notch
// glass wall (x=-5.12), Daimaru lift (x=-12, z=71.8), and the 3F 5F-escalator
// (z=54). Through-car: 2F South Gate opens south (+Z), 3F Bridge opens north (-Z).
export const southGateBridgeLiftYaw = 0

export const southGateBridgeLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: -7.9,
  z: 63.0,
  offset: 0,
  levels: [6, 12],
  numbers: [2, 3],
  shaft: { yaw: southGateBridgeLiftYaw, width: 2.5, depth: 2.8, approach: 1.4, sides: [1, -1] },
  name: { 'zh-CN': '南门连络桥电梯', en: 'South Gate Bridge Lift' },
  stops: [
    { 'zh-CN': '南门大厅 · 大丸梅田 / 格兰比亚大酒店', en: 'South Gate Concourse · Daimaru / Granvia' },
    { 'zh-CN': '南北连络桥 · JR 连络桥口 / 时空广场方向', en: 'North–South Bridge · JR Bridge Gate / Toki Plaza' },
  ],
}

export const southGateBridgeLiftPlan = floorplan()
const g = southGateBridgeLiftPlan.at()

// Solid shaft collision enclosures on 2F (y=6) and 3F (y=12).
// Bounds: x∈[-9.15, -6.65], z∈[61.60, 64.40].
g.block(
  6,
  southGateBridgeLift.x,
  southGateBridgeLift.z,
  southGateBridgeLift.shaft.width,
  southGateBridgeLift.shaft.depth,
  southGateBridgeLiftYaw,
  5.02,
)
g.block(
  12,
  southGateBridgeLift.x,
  southGateBridgeLift.z,
  southGateBridgeLift.shaft.width,
  southGateBridgeLift.shaft.depth,
  southGateBridgeLiftYaw,
  5.22,
)

const stopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  6: [
    'southGateBridgeLift2',
    '南门连络桥电梯 2F',
    'South Gate Bridge Lift · 2F',
    'サウスゲート・南北連絡橋エレベーター 2F',
    '南门大楼二层（对应实景サウスゲートビル 3F 联络平台）北侧的玻璃观光贯通电梯，紧邻大丸梅田与格兰比亚大酒店方向通道，可无障碍直上 3F 南北连络桥与 JR 连络桥口。',
    '2F South Gate concourse lobby of the panoramic through-car glass lift beside Daimaru Umeda and Hotel Granvia access (linking to the South Gate 3F transfer deck), providing step-free service up to the 3F North–South Bridge and JR Bridge Gate.',
  ],
  12: [
    'southGateBridgeLift3',
    '南门连络桥电梯 3F',
    'South Gate Bridge Lift · 3F',
    'サウスゲート・南北連絡橋エレベーター 3F',
    '3F 南北连络桥南端西侧的玻璃观光贯通电梯，紧邻下往南门大楼的扶梯，可无障碍直达 2F 南门大厅、大丸梅田店、格兰比亚大酒店及步行天桥。',
    '3F lobby at the south end of the North–South Bridge beside the descending South Gate escalators, giving step-free access down to the 2F South Gate concourse, Daimaru Umeda and Hotel Granvia Osaka.',
  ],
}

for (const y of southGateBridgeLift.levels) {
  const p = landing(southGateBridgeLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[y]
  const code = liftFloor(southGateBridgeLift.numbers[southGateBridgeLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp.includes(code) ? jp : `${jp} ${code}`, zhInfo, enInfo)
}
