import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// East car of the 2-car INOGATE Osaka / BARCHICA03 commercial lift bank
// (2F Colour Walk <-> 3F BLUE YARD <-> 4F Restaurants <-> 5F Bar Alley).
// Centered directly inside the existing 6.33 m recessed lift alcove
// (x in [-259.89, -253.56], back door plane z = -60.15, alcove center -256.725).
export const inogateAlcoveX = -256.725
export const inogateAlcoveW = 6.33
export const inogateLiftX = -255.31
export const inogateLiftFrontZ = -60.15
export const inogateLiftDepth = 2.6
export const inogateLiftZ = inogateLiftFrontZ + inogateLiftDepth / 2 // -58.85

export const inogateLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: inogateLiftX,
  z: inogateLiftZ,
  offset: 0,
  levels: [6, 12, 15, 18],
  numbers: [2, 3, 4, 5],
  shaft: { yaw: Math.PI, width: 2.5, depth: inogateLiftDepth, approach: 1.55, sides: [1, 1, 1, 1] },
  name: { 'zh-CN': 'INOGATE 大阪・バルチカ03 电梯', en: 'INOGATE Osaka BARCHICA03 Lift' },
  stops: [
    { 'zh-CN': 'INOGATE 大阪 2F · 色彩通道', en: 'INOGATE Osaka 2F · Colour Walk' },
    { 'zh-CN': 'バルチカ03 3F · BLUE YARD', en: 'BARCHICA03 3F · BLUE YARD' },
    { 'zh-CN': 'バルチカ03 4F · 餐饮街', en: 'BARCHICA03 4F · Restaurants' },
    { 'zh-CN': 'バルチカ03 5F · 酒馆横丁', en: 'BARCHICA03 5F · Bar Alley' },
  ],
}

export const inogateLiftPlan = floorplan()
const g = inogateLiftPlan.at()

const stopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  6: [
    'inogateLift2',
    'INOGATE 大阪电梯 2F',
    'INOGATE BARCHICA03 Lift · 2F',
    'イノゲート大阪・バルチカ03 エレベーター 2F',
    'INOGATE 大阪二层色彩通道南侧的内凹电梯厅，可无障碍直达 3F BLUE YARD、4F 餐饮街与 5F バルチカ03 酒馆横丁。',
    'Recessed commercial elevator lobby on 2F Colour Walk of INOGATE Osaka, offering step-free service up to 3F BLUE YARD, 4F Restaurants and 5F Bar Alley.',
  ],
  12: [
    'inogateLift3',
    'バルチカ03 电梯 3F',
    'INOGATE BARCHICA03 Lift · 3F',
    'バルチカ03 エレベーター 3F',
    'バルチカ03 三层南侧电梯厅，紧邻鸭与葱拉面、XIRINGUITO Escriba 与 BLUE YARD，可乘梯往返 2F 色彩通道及 4F–5F 餐饮横丁。',
    '3F BARCHICA03 south elevator lobby beside Kamo to Negi, XIRINGUITO Escriba and BLUE YARD, connecting 2F Colour Walk with the 4F and 5F dining alleys.',
  ],
  15: [
    'inogateLift4',
    'バルチカ03 电梯 4F',
    'INOGATE BARCHICA03 Lift · 4F',
    'バルチカ03 エレベーター 4F',
    'バルチカ03 四层餐饮街中央电梯厅，北侧通向天妇罗大吉、福龙与 Stand Fuji，可无障碍直达 2F–5F 各层。',
    '4F BARCHICA03 restaurant floor central elevator lobby across from Tempura Daikichi, Fukuryu and Stand Fuji, with direct lift service across 2F to 5F.',
  ],
  18: [
    'inogateLift5',
    'バルチカ03 电梯 5F',
    'INOGATE BARCHICA03 Lift · 5F',
    'バルチカ03 エレベーター 5F',
    'バルチカ03 五层酒馆横丁电梯厅，紧邻铁板神社、Hirokawa Tailor 与立饮吧群落，可无障碍下至 2F 色彩通道与西口连廊。',
    '5F BARCHICA03 bar alley elevator lobby beside Teppan Jinja and Hirokawa Tailor, providing step-free descent back to 2F Colour Walk and the West Gate link.',
  ],
}

for (const y of inogateLift.levels) {
  const p = landing(inogateLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[y]
  const code = liftFloor(inogateLift.numbers[inogateLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
}
