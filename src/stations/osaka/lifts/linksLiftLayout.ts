import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// LINKS UMEDA / Yodobashi Multimedia Umeda central public passenger lift
// linking B1 Oishii Mono Yokocho & Metro Midosuji Umeda North Gate,
// 1F Yodobashi Mobile & Bus Terminal, and 2F Yodobashi Camera / UNIQLO /
// pedestrian bridges A & B.
export const linksLiftX = 166.0
export const linksLiftZ = -165.0
export const linksLiftWidth = 2.86
export const linksLiftDepth = 3.44

export const linksLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: linksLiftX,
  z: linksLiftZ,
  offset: 0,
  levels: [-6, 0, 6],
  numbers: [-1, 1, 2],
  shaft: { yaw: 0, width: linksLiftWidth, depth: linksLiftDepth, approach: 1.54, sides: [1, 1, 1] },
  name: { 'zh-CN': 'LINKS 梅田电梯', en: 'LINKS UMEDA Lift' },
  stops: [
    { 'zh-CN': '美食横丁 · 电脑卖场 · 地铁梅田站北口', en: 'Oishii Mono Yokocho · PC Hall · Umeda North Gate' },
    { 'zh-CN': '友都八喜手机卖场 · 梅田 5 号口', en: 'Yodobashi Mobile · Umeda Exit 5' },
    { 'zh-CN': '友都八喜相机卖场 · UNIQLO · A/B 连桥', en: 'Yodobashi Camera · UNIQLO · Bridges A & B' },
  ],
}

export const linksLiftPlan = floorplan()
const g = linksLiftPlan.at()

// Add matching shaft enclosures on B1 (ceiling 4.06 m), 1F (5.16 m), and 2F (5.16 m).
for (const [y, h] of [
  [-6, 4.02],
  [0, 5.12],
  [6, 5.12],
] as const) {
  g.block(y, linksLiftX, linksLiftZ, linksLiftWidth, linksLiftDepth, 0, h)
}

const stopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  [-6]: [
    'linksLiftB1',
    'LINKS 梅田电梯 B1',
    'LINKS UMEDA Lift · B1',
    'LINKS UMEDA・ヨドバシ梅田 エレベーター B1',
    'LINKS 梅田与友都八喜地下一层的中央电梯厅，邻近美食横丁、电脑卖场与大阪地铁御堂筋线梅田站北改札，可无障碍直达 1F 与 2F 连桥层。',
    'B1 central elevator lobby connecting Oishii Mono Yokocho, Yodobashi PC Hall and Osaka Metro Umeda North Gate with 1F and the 2F bridge deck.',
  ],
  0: [
    'linksLift1',
    'LINKS 梅田电梯 1F',
    'LINKS UMEDA Lift · 1F',
    'LINKS UMEDA・ヨドバシ梅田 エレベーター 1F',
    '友都八喜梅田一楼手机卖场与地铁 5 号口旁的中央电梯厅，无障碍直达 B1 美食横丁及 2F 相机卖场与步行连桥。',
    '1F central elevator lobby between Yodobashi Mobile and Umeda Exit 5, providing step-free access to B1 dining and the 2F pedestrian bridges.',
  ],
  6: [
    'linksLift2',
    'LINKS 梅田电梯 2F',
    'LINKS UMEDA Lift · 2F',
    'LINKS UMEDA・ヨドバシ梅田 エレベーター 2F',
    '友都八喜相机卖场与 UNIQLO 旁的二楼中央电梯厅，直通 A/B 步行连桥前往大阪站、Grand Front 与阪急方向，无障碍下至 1F 与 B1。',
    '2F central elevator lobby beside Yodobashi Camera and UNIQLO, linking pedestrian bridges A & B directly down to 1F and B1.',
  ],
}

for (const y of linksLift.levels) {
  const p = landing(linksLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[y]
  const code = liftFloor(linksLift.numbers[linksLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
}
