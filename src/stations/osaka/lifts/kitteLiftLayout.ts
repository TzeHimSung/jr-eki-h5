import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// KITTE Osaka (JP Tower Osaka) commercial passenger elevator aligned with the
// 1F bronze architectural core beside the historic 1939 Osaka Central Post
// Office atrium cube (x = -234.80, z = 99.50, east doors at x = -233.12).
// Connects all seven walkable KITTE levels: B1 Umeyoko / Garden Avenue,
// 1F Atrium / Post Office, 2F Feel JAPAN Journey, 3F Craft & Lifestyle,
// 4F Dining / AxCROSS, 5F Fine Dining, and 6F Sky Theater MBS / GiGO.
export const kitteLiftX = -234.8
export const kitteLiftZ = 99.5
export const kitteLiftWidth = 2.84
export const kitteLiftDepth = 3.36

export const kitteLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: kitteLiftX,
  z: kitteLiftZ,
  offset: 0,
  levels: [-6, 0, 6, 12, 18, 22, 26],
  numbers: [-1, 1, 2, 3, 4, 5, 6],
  shaft: {
    yaw: Math.PI / 2,
    width: kitteLiftWidth,
    depth: kitteLiftDepth,
    approach: 1.54,
    sides: [1, 1, 1, 1, 1, 1, 1],
  },
  name: { 'zh-CN': 'KITTE 大阪电梯', en: 'KITTE Osaka Lift' },
  stops: [
    { 'zh-CN': 'うめよこ美食街 · 花园大道', en: 'Umeyoko Dining · Garden Avenue' },
    { 'zh-CN': '中庭广场 · 大阪中央邮局 · JR 西口', en: 'Atrium · Central Post Office · JR West Gate' },
    { 'zh-CN': '地方特产街 Feel JAPAN Journey', en: 'Feel JAPAN Journey · Regional Shops' },
    { 'zh-CN': '日本工艺生活 · 杂货', en: 'Japanese Craft & Lifestyle' },
    { 'zh-CN': '4F 美食餐饮 · AxCROSS', en: '4F Dining · AxCROSS' },
    { 'zh-CN': '5F 精品餐饮 · 高端料理', en: '5F Fine Dining' },
    { 'zh-CN': '6F SkyシアターMBS · GiGO', en: '6F Sky Theater MBS · GiGO' },
  ],
}

// 54th interactive lift: KITTE Osaka SE Sunken Garden panoramic glass lift
// (B1 Sunken Garden <-> 1F SE Colonnade <-> 2F SE Skyway Balcony Deck).
// Positioned at (-199.5, 105.0), opening north (-Z) onto (-199.5, y, 102.20).
export const kitteSunkenLiftX = -199.5
export const kitteSunkenLiftZ = 105.0
export const kitteSunkenLiftWidth = 2.5
export const kitteSunkenLiftDepth = 2.6

export const kitteSunkenLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: kitteSunkenLiftX,
  z: kitteSunkenLiftZ,
  offset: 0,
  levels: [-6, 0, 6],
  numbers: [-1, 1, 2],
  shaft: {
    yaw: Math.PI,
    width: kitteSunkenLiftWidth,
    depth: kitteSunkenLiftDepth,
    approach: 1.5,
    sides: [1, 1, 1],
  },
  name: { 'zh-CN': 'KITTE 下沉广场观光电梯', en: 'KITTE Sunken Garden Glass Lift' },
  stops: [
    { 'zh-CN': '东南下沉广场 · 花园大道 · うめよこ', en: 'SE Sunken Garden · Garden Avenue · Umeyoko' },
    { 'zh-CN': '1F 东南柱廊 · 大阪中央邮局', en: '1F SE Colonnade · Central Post Office' },
    { 'zh-CN': '2F 东南露台 · JR 南口天桥', en: '2F SE Balcony Deck · JR South Gate Skyway' },
  ],
}

export const kitteLifts = [kitteLift, kitteSunkenLift] as const

export const kitteLiftPlan = floorplan()
const g = kitteLiftPlan.at()

// 1F (y = 0) already carries the 5.9 x 10 m bronze core block at (-236, 99) in
// westLayout.ts. Add matching kitteLift shaft enclosures on B1, 2F-6F.
for (const [y, h] of [
  [-6, 4.35],
  [6, 5.45],
  [12, 5.45],
  [18, 3.87],
  [22, 3.74],
  [26, 5.71],
] as const) {
  g.block(y, kitteLiftX, kitteLiftZ, kitteLiftWidth, kitteLiftDepth, Math.PI / 2, h)
}

// 2F SE outdoor balcony bridge deck connecting kitteSunkenLift's 2F landing
// (-199.5, 6, 102.20) north to the KITTE 2F South Gate skyway doorway
// (x in [-201.49, -195.31], z = 98.0) and east to the South Gate skyway bridge.
g.floor(6, -203.0, 97.8, -195.0, 107.2, 'gallery')

// kitteSunkenLift glass shaft enclosure blocks on B1, 1F, and 2F
for (const [y, h] of [
  [-6, 5.95],
  [0, 5.95],
  [6, 5.8],
] as const) {
  g.block(y, kitteSunkenLiftX, kitteSunkenLiftZ, kitteSunkenLiftWidth, kitteSunkenLiftDepth, Math.PI, h)
}

// Slim perimeter guardrail fixtures on the 2F SE balcony edges (leaving the
// north doorway z = 98.0 and east South Gate skyway opening z in [97.8, 104.52] open).
g.block(6, -199.0, 107.14, 8.0, 0.12, 0, 1.15)
g.block(6, -195.06, 105.84, 0.12, 2.6, 0, 1.15)
g.block(6, -202.92, 102.6, 0.14, 9.0, 0, 1.15)
// 2F glass perimeter partition stub along z = 98.0 west of the SE doorway ([-203, -201.49])
g.block(6, -202.25, 98.0, 1.54, 0.24, 0, 5.8)

const stopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  [-6]: [
    'kitteLiftB1',
    'KITTE 大阪电梯 B1',
    'KITTE Osaka Lift · B1',
    'KITTE大阪 エレベーター B1',
    'KITTE 大阪地下一层「うめよこ」餐饮街与花园大道连通口附近的电梯厅，无障碍直达 1F 中庭、2F–5F 商铺餐饮与 6F 剧场层。',
    'B1 Umeyoko dining floor elevator lobby near the Garden Avenue connection, serving 1F Atrium, 2F-5F galleries and 6F theater level.',
  ],
  0: [
    'kitteLift1',
    'KITTE 大阪电梯 1F',
    'KITTE Osaka Lift · 1F',
    'KITTE大阪 エレベーター 1F',
    'KITTE 大阪一楼旧大阪中央邮局保存中庭西侧的古铜色电梯厅，邻近大阪中央邮局窗口，无障碍直达 B1 及 2F–6F。',
    '1F bronze-clad elevator lobby beside the preserved 1939 Osaka Central Post Office atrium cube and postal counters, serving B1 and 2F-6F.',
  ],
  6: [
    'kitteLift2',
    'KITTE 大阪电梯 2F',
    'KITTE Osaka Lift · 2F',
    'KITTE大阪 エレベーター 2F',
    'KITTE 大阪二楼「Feel JAPAN Journey」日本各地特产回廊南西侧电梯厅，可无障碍往返 B1、1F 中庭与 3F–6F。',
    '2F Feel JAPAN Journey regional gallery elevator lobby, offering step-free access across B1, 1F Atrium and 3F-6F.',
  ],
  12: [
    'kitteLift3',
    'KITTE 大阪电梯 3F',
    'KITTE Osaka Lift · 3F',
    'KITTE大阪 エレベーター 3F',
    'KITTE 大阪三楼日本工艺生活层电梯厅，邻近今治浴巾、石见银山群言堂与园艺文创店铺，无障碍直达 B1–2F 及 4F–6F。',
    '3F Japanese Craft & Lifestyle gallery elevator lobby near Imabari towel, botanical and craft boutiques, serving B1-2F and 4F-6F.',
  ],
  26: [
    'kitteLift6',
    'KITTE 大阪电梯 6F',
    'KITTE Osaka Lift · 6F',
    'KITTE大阪 エレベーター 6F',
    'KITTE 大阪六楼剧场与休闲层电梯厅，邻近 SkyシアターMBS、GiGO Arcade Café 与星巴克，可无障碍直达 B1–5F 各层。',
    '6F theater and leisure elevator lobby near Sky Theater MBS, GiGO Arcade Cafe and Starbucks, providing step-free access across B1-5F.',
  ],
}

for (const y of kitteLift.levels) {
  const entry = stopCopy[y]
  if (!entry) continue
  const p = landing(kitteLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = entry
  const code = liftFloor(kitteLift.numbers[kitteLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
}

// Single curated pin for the 54th lift at its B1 SE Sunken Garden landing (-199.5, -6, 102.20).
const sunkenB1 = landing(kitteSunkenLift, -6)
g.pin(
  -6,
  sunkenB1.x,
  sunkenB1.z,
  'kitteSunkenLiftB1',
  'rail',
  'KITTE 下沉广场观光电梯 B1',
  'KITTE Sunken Garden Glass Lift · B1',
  'KITTE大阪 サンクンガーデン 展望エレベーター B1',
  'KITTE 大阪东南下沉广场的黑钢框全透明观光电梯，无障碍直连 B1 花园大道与うめよこ、1F 东南柱廊及 2F JR 大阪站南口天桥露台。',
  'Full-height black steel-framed panoramic glass elevator in the KITTE Osaka SE Sunken Garden, connecting B1 Garden Avenue and Umeyoko with the 1F colonnade and 2F South Gate skyway deck.',
)
