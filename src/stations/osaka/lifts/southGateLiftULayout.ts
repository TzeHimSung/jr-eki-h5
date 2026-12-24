import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// South Gate Building / South Gate Plaza public glass-and-stainless lift
// (JR West Osaka Station premises map Elevator U; diagram letter kept internal
// and never printed on visible plaques or passenger controls).
// Connects B1 (South Gate / Daimaru diagonal underground corridor) <-> 1F (South
// Gate Plaza east of the Water Clock) <-> 2F (South Gate south concourse near
// Daimaru cosmetics and direct B1 escalator).
// Placed at (30.4, 107.7) facing West (-X, yaw = -PI/2), clear of p3-crost-b1's
// CROST<->Daimaru central corridor (x in [-16, 20]), all South Gate forepillars,
// Daimaru 2F south cosmetics (z <= 103.8), and crowd lanes on all 3 levels.
export const southGateLiftUYaw = -Math.PI / 2

export const southGateLiftU: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: 30.4,
  z: 107.7,
  offset: 0,
  levels: [-6, 0, 6],
  numbers: [-1, 1, 2],
  shaft: { yaw: southGateLiftUYaw, width: 2.46, depth: 2.46, approach: 1.45, sides: [1, 1, 1] },
  name: { 'zh-CN': '南门广场电梯', en: 'South Gate Plaza Lift' },
  stops: [
    { 'zh-CN': '地下一层 · 大丸地下食品馆 · 阪神 / 地铁通道', en: 'B1 · Daimaru Food Floor / Hanshin & Subway Link' },
    { 'zh-CN': '一层 · 南门广场 · 水之时钟 · 巴士站', en: '1F · South Gate Plaza / Water Clock / Bus Stops' },
    { 'zh-CN': '二层 · 南门连廊 · 大丸 2F · 步行天桥', en: '2F · South Gate Concourse / Daimaru 2F / Skywalk' },
  ],
}

export const southGateLiftUB1Vestibule = {
  x0: 26.0,
  z0: 104.2,
  x1: 34.0,
  z1: 111.2,
} as const

export const southGateLiftUPlan = floorplan()
const g = southGateLiftUPlan.at()

// Seamlessly seat the B1 elevator vestibule onto the east edge of the existing
// South Gate diagonal B1 concourse ([43, 68] -> [27, 111]). Using 'subway'
// style lets tools.ts include it automatically in soffits.json.
g.floor(
  -6,
  southGateLiftUB1Vestibule.x0,
  southGateLiftUB1Vestibule.z0,
  southGateLiftUB1Vestibule.x1,
  southGateLiftUB1Vestibule.z1,
  'subway',
)

// Solid shaft collision enclosures on B1 (y=-6), 1F (y=0), and 2F (y=6).
// Bounds: x in [29.17, 31.63], z in [106.47, 108.93].
for (const y of southGateLiftU.levels) {
  g.block(
    y,
    southGateLiftU.x,
    southGateLiftU.z,
    southGateLiftU.shaft.width,
    southGateLiftU.shaft.depth,
    southGateLiftUYaw,
    y < 0 ? 4.34 : y === 0 ? 4.86 : 4.92,
  )
}

const stopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  [-6]: [
    'southGatePlazaLiftB1',
    '南门广场电梯 B1',
    'South Gate Plaza Lift · B1',
    'サウスゲート・南ゲート広場エレベーター B1',
    '南门大楼地下一层斜向通道旁的玻璃观光电梯，连通大丸食品馆、阪神电车与地铁御堂筋线地下通路，可无障碍直达 1F 南门广场与 2F 南门连廊。',
    'B1 lobby along the South Gate diagonal underground passage linking Daimaru food floor, Hanshin Railway and Midosuji Line, giving step-free access up to 1F South Gate Plaza and the 2F concourse.',
  ],
  0: [
    'southGatePlazaLift1',
    '南门广场电梯 1F',
    'South Gate Plaza Lift · 1F',
    'サウスゲート・南ゲート広場エレベーター 1F',
    '1F 南门广场「水之时钟」东侧的公共无障碍电梯，可直下 B1 地下通道与阪神/地铁换乘层，或直上 2F 南门连廊与大丸梅田 2F。',
    '1F South Gate Plaza elevator east of the Water Clock, providing direct step-free service down to the B1 Hanshin and subway concourse or up to the 2F South Gate concourse and Daimaru 2F.',
  ],
  6: [
    'southGatePlazaLift2',
    '南门广场电梯 2F',
    'South Gate Plaza Lift · 2F',
    'サウスゲート・南ゲート広場エレベーター 2F',
    '2F 南门大厅南侧（大丸梅田 2F 美妆馆外侧、紧邻 B1 直通扶梯）的公共电梯，可无障碍直下 1F 南门广场与 B1 地下街。',
    '2F South Gate concourse lobby outside Daimaru 2F cosmetics beside the direct B1 escalator, offering step-free descent to 1F South Gate Plaza and the B1 underground network.',
  ],
}

for (const y of southGateLiftU.levels) {
  const p = landing(southGateLiftU, y)
  const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[y]
  const code = liftFloor(southGateLiftU.numbers[southGateLiftU.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp.includes(code) ? jp : `${jp} ${code}`, zhInfo, enInfo)
}
