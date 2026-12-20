import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// 42nd interactive lift: South Gate Building / Sun Plaza Passenger Lift
// (1F Daimaru Central-East <-> 2F South Gate Concourse <-> 14F LUCUA South Dining
// <-> 15F Sun Plaza & Gacha World <-> 16F LUCUA South Dining & East Terrace).
// Positioned at (10, 82) facing north (-Z, yaw = PI), cleanly aligned across all
// five public levels clear of escalators, dining booths and southwest static cores.
export const southLocalLiftYaw = Math.PI

export const southLocalLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: 10,
  z: 82,
  offset: 0,
  levels: [0, 6, 56, 60, 65],
  numbers: [1, 2, 14, 15, 16],
  shaft: { yaw: southLocalLiftYaw, width: 2.66, depth: 2.66, approach: 1.52, sides: [1, 1, 1, 1, 1] },
  name: { 'zh-CN': '南门太阳广场电梯', en: 'South Gate Sun Plaza Lift' },
  stops: [
    { 'zh-CN': '一层 · 南门广场西 · 大丸梅田', en: '1F · South Gate Plaza West & Daimaru' },
    { 'zh-CN': '二层 · 南门连廊 · 步行天桥', en: '2F · South Gate Terrace & Skywalk' },
    { 'zh-CN': '十四层 · LUCUA 南楼餐饮 14F', en: '14F · LUCUA South Dining 14F' },
    { 'zh-CN': '十五层 · 太阳广场 · 扭蛋世界', en: '15F · Sun Plaza & Gacha World' },
    { 'zh-CN': '十六层 · LUCUA 南楼餐饮 16F', en: '16F · LUCUA South Dining & East Terrace' },
  ],
}

export const southLocalLiftPlan = floorplan()
const g = southLocalLiftPlan.at()
for (const y of southLocalLift.levels) {
  g.block(
    y,
    southLocalLift.x,
    southLocalLift.z,
    southLocalLift.shaft.width,
    southLocalLift.shaft.depth,
    southLocalLiftYaw,
    y === 56 ? 3.66 : 4.46,
  )
}

const stopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  0: [
    'southSunLift1',
    '南门太阳广场电梯 1F',
    'South Gate Sun Plaza Lift · 1F',
    'サウスゲートビル 太陽の広場エレベーター 1F',
    '南门广场西侧、大丸梅田与水之时计旁的客运电梯，无障碍直达 2F、14F 餐饮层、15F 太阳广场与 16F 东露台。',
    '1F lobby on west South Gate Plaza near Daimaru and the Water Clock, offering direct step-free access to 2F, 14F, 15F Sun Plaza and 16F.',
  ],
  6: [
    'southSunLift2',
    '南门太阳广场电梯 2F',
    'South Gate Sun Plaza Lift · 2F',
    'サウスゲートビル 太陽の広場エレベーター 2F',
    '南门大厦二层露台西侧客运电梯厅，连通大丸 2F 美妆馆、KITTE 连廊与高区 14F–16F 餐饮及太阳广场。',
    '2F South Gate west terrace elevator lobby connecting the 2F skywalk and Daimaru cosmetics level straight up to 14F–16F and Sun Plaza.',
  ],
  56: [
    'southSunLift14',
    '南门太阳广场电梯 14F',
    'South Gate Sun Plaza Lift · 14F',
    'サウスゲートビル 太陽の広場エレベーター 14F',
    'LUCUA 南楼 14F 餐饮层西南侧电梯厅，可无障碍换乘至 15F 太阳广场、16F 餐饮层或返回 1F/2F 大丸。',
    '14F LUCUA South Dining southwest elevator lobby, serving 15F Sun Plaza, 16F Dining and the lower 1F/2F concourses.',
  ],
  60: [
    'southSunLift15',
    '南门太阳广场电梯 15F',
    'South Gate Sun Plaza Lift · 15F',
    'サウスゲートビル 太陽の広場エレベーター 15F',
    '直达 15F 太阳广场、太阳时钟、失物中心与扭蛋世界的无障碍电梯厅，免去东北直通梯 15F 不停靠的换乘绕行。',
    'Direct barrier-free elevator lobby on 15F opening right onto Sun Plaza, the Sun Clock, Lost Property and Gacha World.',
  ],
  65: [
    'southSunLift16',
    '南门太阳广场电梯 16F',
    'South Gate Sun Plaza Lift · 16F',
    'サウスゲートビル 太陽の広場エレベーター 16F',
    'LUCUA 南楼 16F 餐饮层与东露台西南侧电梯厅，可无障碍直下 15F 太阳广场、14F 餐饮层与 1F/2F 广场。',
    '16F LUCUA South Dining southwest elevator lobby, linking directly down to 15F Sun Plaza, 14F Dining and 1F/2F South Gate.',
  ],
}

for (const y of southLocalLift.levels) {
  const p = landing(southLocalLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[y]
  const code = liftFloor(southLocalLift.numbers[southLocalLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp.includes(code) ? jp : `${jp} ${code}`, zhInfo, enInfo)
}
