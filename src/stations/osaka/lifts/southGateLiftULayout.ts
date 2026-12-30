import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// JR diagram U marks the public approach to the South bank. Keep the
// three public stops distinct from the through-car's shop-side buttons.
// The north-facing bank centre follows the plaza's surveyed lift node.
export const southGateLiftUYaw = Math.PI

export const southGateLiftU: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: -18.8,
  z: 114.4,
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

// The public lobby opens east into the underground passage, not through
// the sales floor behind it. Both partitions use the same opening.
export const southGateLiftUB1Vestibule = {
  x0: -22.1, x1: -15.94, z0: 109.8, z1: 116.6, exitEnd: 113.47,
} as const

export const southGateLiftUPlan = floorplan()
const g = southGateLiftUPlan.at()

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
    '地下中央通道西侧的南电梯候梯厅，从南门广场或二层连廊可乘梯下至阪神、地铁换乘通道。',
    'The public lift lobby west of the B1 central passage. Step-free connection to the plaza and the 2F promenade.',
  ],
  0: [
    'southGatePlazaLift1',
    '南门广场电梯 1F',
    'South Gate Plaza Lift · 1F',
    'サウスゲート・南ゲート広場エレベーター 1F',
    '中央南口右前方，广场西侧的公共电梯。可前往 B1 地下通道和 2F 南连廊。',
    'On the right as you leave the South Central Gate. Ride down to B1 or up to the 2F promenade.',
  ],
  6: [
    'southGatePlazaLift2',
    '南门广场电梯 2F',
    'South Gate Plaza Lift · 2F',
    'サウスゲート・南ゲート広場エレベーター 2F',
    '南连廊西段，靠近一层扶梯。向西通往 KITTE 大阪，乘梯可至 1F 广场与 B1 地下通道。',
    'West of the 1F escalator on the way to KITTE Osaka. The public lift goes to the plaza on 1F and the passage on B1.',
  ],
}

for (const y of southGateLiftU.levels) {
  const p = landing(southGateLiftU, y)
  const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[y]
  const code = liftFloor(southGateLiftU.numbers[southGateLiftU.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp.includes(code) ? jp : `${jp} ${code}`, zhInfo, enInfo)
}
