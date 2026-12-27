import { landing, liftDisplay, type LiftBank } from '../../../core/lift.ts'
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
  displayCodes: { 2: '3L', 3: '3H' },
  shaft: { yaw: southGateBridgeLiftYaw, width: 2.5, depth: 2.8, approach: 1.4, sides: [1, -1] },
  name: { 'zh-CN': '南门连络桥电梯', en: 'South Gate Bridge Lift' },
  stops: [
    { 'zh-CN': '南门大楼 · 大丸梅田 / 格兰比亚', en: 'South Gate Bldg. · Daimaru / Granvia' },
    { 'zh-CN': '南北连络桥 · JR 连络桥口 / 北门大楼', en: 'North–South Bridge · JR Gates / North Gate Bldg.' },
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
    '南门连络桥电梯 · 南门大楼侧',
    'Bridge Lift · South Gate Building',
    '南北連絡橋エレベーター サウスゲートビル側',
    '南门大楼联络平台一侧，地图标高为 2F。上行在另一侧出轿，通往南北连络桥与 JR 连络桥口。',
    'South Gate landing on map level 2F. Exit through the opposite doors upstairs for the bridge and JR ticket gates.',
  ],
  12: [
    'southGateBridgeLift3',
    '南门连络桥电梯 · 连络桥口侧',
    'Bridge Lift · JR Bridge Gate',
    '南北連絡橋エレベーター 連絡橋口側',
    '南北连络桥南端，地图标高为 3F。下行从对侧出轿，通往南门大楼、大丸梅田店和格兰比亚大酒店。',
    'Bridge landing on map level 3F. Exit through the far doors downstairs for South Gate, Daimaru and Hotel Granvia.',
  ],
}

for (const y of southGateBridgeLift.levels) {
  const p = landing(southGateBridgeLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[y]
  const code = liftDisplay(southGateBridgeLift, southGateBridgeLift.numbers[southGateBridgeLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh + ' ' + code, en + ' ' + code, jp + ' ' + code, zhInfo, enInfo, {
    aliases: ['南门连络桥电梯 ' + (y === 6 ? '2F' : '3F'), 'South Gate Bridge Lift'],
  })
}
