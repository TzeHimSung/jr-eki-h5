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

// 43rd interactive lift: INOGATE Osaka 1F Water Walk <-> 2F Colour Walk shuttle
// elevator, activating the center car of the existing 1F 3-car bank at x = -245.89
// (facing north -Z, opening cleanly onto 1F Water Walk and 2F Colour Walk).
export const inogateShuttleLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: -245.89,
  z: -69.53,
  offset: 0,
  levels: [0, 6],
  numbers: [1, 2],
  shaft: { yaw: Math.PI, width: 2.6, depth: 2.66, approach: 1.52, sides: [1, 1] },
  name: { 'zh-CN': 'INOGATE 大阪 1F–2F 电梯', en: 'INOGATE Osaka 1F–2F Shuttle Lift' },
  stops: [
    { 'zh-CN': 'INOGATE 大阪 1F · 水之路', en: 'INOGATE Osaka 1F · Water Walk' },
    { 'zh-CN': 'INOGATE 大阪 2F · 色彩通道', en: 'INOGATE Osaka 2F · Colour Walk' },
  ],
}

// 53rd interactive lift: INOGATE Osaka 1F Water Walk <-> 2F Colour Walk <-> 6F Sky Lobby
// office shuttle elevator bank (EV3-EV6), activating the center car (EV5) at x = -219.60,
// z = -62.28 (facing north -Z, north door plane z = -63.61, landing (-219.60, y, -65.13)).
export const inogateOfficeShuttleLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: -219.6,
  z: -62.28,
  offset: 0,
  levels: [0, 6, 22],
  numbers: [1, 2, 6],
  shaft: { yaw: Math.PI, width: 2.6, depth: 2.66, approach: 1.52, sides: [1, 1, 1] },
  name: { 'zh-CN': 'INOGATE 大阪 6F 空中大堂直通梯', en: 'INOGATE Osaka 6F Sky Lobby Shuttle Lift' },
  stops: [
    { 'zh-CN': 'INOGATE 大阪 1F · 水之路 (Exit A)', en: 'INOGATE Osaka 1F · Water Walk (Exit A)' },
    { 'zh-CN': 'INOGATE 大阪 2F · 色彩通道', en: 'INOGATE Osaka 2F · Colour Walk' },
    {
      'zh-CN': 'INOGATE 大阪 6F · 空中大堂 / TSUTAYA / SHARE LOUNGE',
      en: 'INOGATE Osaka 6F · Sky Lobby / TSUTAYA / SHARE LOUNGE',
    },
  ],
}

export const inogateLifts = [inogateLift, inogateShuttleLift, inogateOfficeShuttleLift] as const

export const inogateLiftPlan = floorplan()
const g = inogateLiftPlan.at()
// 1F shaft sits inside existing cores1[0] in inogateLayout.ts; add 2F shaft enclosure.
g.block(
  6,
  inogateShuttleLift.x,
  inogateShuttleLift.z,
  inogateShuttleLift.shaft.width,
  inogateShuttleLift.shaft.depth,
  inogateShuttleLift.shaft.yaw,
  4.6,
)
// 6F EV3-EV6 office shuttle bank enclosure (1F sits inside shuttleCore1f[0];
// 2F sits inside cores2[1] + liftFronts[1] threshold in inogateLayout.ts).
g.block(
  22,
  inogateOfficeShuttleLift.x,
  inogateOfficeShuttleLift.z,
  inogateOfficeShuttleLift.shaft.width,
  inogateOfficeShuttleLift.shaft.depth,
  inogateOfficeShuttleLift.shaft.yaw,
  5.8,
)
// Flanking decorative shuttle cars (EV4 west, EV6 east) stay solid strictly
// inside [-224.01, -215.19] x [-63.61, -60.95] so 6F approach apron remains clear.
g.block(22, -222.455, -62.28, 3.11, 2.66, Math.PI, 5.8)
g.block(22, -216.745, -62.28, 3.11, 2.66, Math.PI, 5.8)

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

const shuttleCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  0: [
    'inogateShuttleLift1',
    'INOGATE 1F–2F 电梯 1F',
    'INOGATE Shuttle Lift · 1F',
    'イノゲート大阪 1F–2F エレベーター 1F',
    'INOGATE 大阪一层水之路北侧电梯厅，可无障碍直上 2F 色彩通道并换乘バルチカ03 电梯至 3F–5F。',
    '1F Water Walk elevator lobby in INOGATE Osaka offering step-free access up to 2F Colour Walk and BARCHICA03 lifts.',
  ],
  6: [
    'inogateShuttleLift2',
    'INOGATE 1F–2F 电梯 2F',
    'INOGATE Shuttle Lift · 2F',
    'イノゲート大阪 1F–2F エレベーター 2F',
    'INOGATE 大阪二层色彩通道电梯厅，紧邻猿田彦咖啡与バルチカ03 电梯厅，可无障碍直下 1F 水之路与 JR 西口。',
    '2F Colour Walk shuttle elevator lobby in INOGATE Osaka beside Sarutahiko Coffee, leading down to 1F Water Walk and West Gate.',
  ],
}

for (const y of inogateShuttleLift.levels) {
  const p = landing(inogateShuttleLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = shuttleCopy[y]
  const code = liftFloor(inogateShuttleLift.numbers[inogateShuttleLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
}

// Single curated place pin on 6F (1F/2F already have westArt & inogate right beside the portals).
const officeShuttle6f = landing(inogateOfficeShuttleLift, 22)
g.pin(
  22,
  officeShuttle6f.x,
  officeShuttle6f.z,
  'inogateOfficeShuttle6f',
  'rail',
  'INOGATE 大阪 6F 空中大堂直通梯',
  'INOGATE Osaka 6F Sky Lobby Shuttle Lift',
  'イノゲート大阪 6F シャトルエレベーター (EV3–EV6)',
  'INOGATE 大阪 6F 空中大堂南侧的公共直通电梯厅（EV3–EV6），无门禁直达 1F 水之路（JR 西口 Exit A）与 2F 色彩通道，北面正对 UMEKITA SCOPE，东西连接 TSUTAYA BOOKSTORE 与 SHARE LOUNGE。',
  'Public shuttle elevator bank (EV3-EV6) on the south side of INOGATE Osaka 6F Sky Lobby, offering non-stop step-free access between 1F Water Walk (Exit A), 2F Colour Walk and 6F facing UMEKITA SCOPE, TSUTAYA BOOKSTORE and SHARE LOUNGE.',
)
