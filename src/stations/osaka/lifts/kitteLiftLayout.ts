import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// KITTE Osaka (JP Tower Osaka) commercial passenger elevator aligned with the
// 1F bronze architectural core beside the historic 1939 Osaka Central Post
// Office atrium cube (x = -234.80, z = 99.50, east doors at x = -233.12).
// Connects all four walkable KITTE levels: B1 Umayoko / Garden Avenue,
// 1F Atrium / Post Office, 2F Feel JAPAN Journey, and 3F Craft & Lifestyle.
export const kitteLiftX = -234.8
export const kitteLiftZ = 99.5
export const kitteLiftWidth = 2.84
export const kitteLiftDepth = 3.36

export const kitteLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: kitteLiftX,
  z: kitteLiftZ,
  offset: 0,
  levels: [-6, 0, 6, 12],
  numbers: [-1, 1, 2, 3],
  shaft: { yaw: Math.PI / 2, width: kitteLiftWidth, depth: kitteLiftDepth, approach: 1.54, sides: [1, 1, 1, 1] },
  name: { 'zh-CN': 'KITTE 大阪电梯', en: 'KITTE Osaka Lift' },
  stops: [
    { 'zh-CN': 'うめよこ美食街 · 花园大道', en: 'Umayoko Dining · Garden Avenue' },
    { 'zh-CN': '中庭广场 · 大阪中央邮局 · JR 西口', en: 'Atrium · Central Post Office · JR West Gate' },
    { 'zh-CN': '地方特产街 Feel JAPAN Journey', en: 'Feel JAPAN Journey · Regional Shops' },
    { 'zh-CN': '日本工艺生活 · 杂货', en: 'Japanese Craft & Lifestyle' },
  ],
}

export const kitteLiftPlan = floorplan()
const g = kitteLiftPlan.at()

// 1F (y = 0) already carries the 5.9 × 10 m bronze core block at (-236, 99) in
// westLayout.ts. Add matching shaft enclosures on B1, 2F, and 3F.
for (const [y, h] of [
  [-6, 4.35],
  [6, 5.45],
  [12, 5.45],
] as const) {
  g.block(y, kitteLiftX, kitteLiftZ, kitteLiftWidth, kitteLiftDepth, Math.PI / 2, h)
}

const stopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  [-6]: [
    'kitteLiftB1',
    'KITTE 大阪电梯 B1',
    'KITTE Osaka Lift · B1',
    'KITTE大阪 エレベーター B1',
    'KITTE 大阪地下一层「うめよこ」餐饮街与花园大道连通口附近的电梯厅，无障碍直达 1F 中庭、2F 地方特产街与 3F 工艺生活层。',
    'B1 Umayoko dining floor elevator lobby near the Garden Avenue connection, serving 1F Atrium, 2F Feel JAPAN Journey and 3F Craft.',
  ],
  0: [
    'kitteLift1',
    'KITTE 大阪电梯 1F',
    'KITTE Osaka Lift · 1F',
    'KITTE大阪 エレベーター 1F',
    'KITTE 大阪一楼旧大阪中央邮局保存中庭西侧的古铜色电梯厅，邻近大阪中央邮局窗口，无障碍直达 B1、2F 与 3F。',
    '1F bronze-clad elevator lobby beside the preserved 1939 Osaka Central Post Office atrium cube and postal counters, serving B1, 2F and 3F.',
  ],
  6: [
    'kitteLift2',
    'KITTE 大阪电梯 2F',
    'KITTE Osaka Lift · 2F',
    'KITTE大阪 エレベーター 2F',
    'KITTE 大阪二楼「Feel JAPAN Journey」日本各地特产回廊南西侧电梯厅，可无障碍往返 B1、1F 中庭与 3F 工艺层。',
    '2F Feel JAPAN Journey regional gallery elevator lobby, offering step-free access across B1, 1F Atrium and 3F.',
  ],
  12: [
    'kitteLift3',
    'KITTE 大阪电梯 3F',
    'KITTE Osaka Lift · 3F',
    'KITTE大阪 エレベーター 3F',
    'KITTE 大阪三楼日本工艺生活层电梯厅，邻近今治浴巾、石见银山群言堂与园艺文创店铺，无障碍直达 B1–2F。',
    '3F Japanese Craft & Lifestyle gallery elevator lobby near Imabari towel, botanical and craft boutiques, serving B1–2F.',
  ],
}

for (const y of kitteLift.levels) {
  const p = landing(kitteLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[y]
  const code = liftFloor(kitteLift.numbers[kitteLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
}
