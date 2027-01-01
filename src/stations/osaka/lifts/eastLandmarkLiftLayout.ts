import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { localPoint, type Point } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { nu } from '../districts/east/eastLayout.ts'
import { five, navio, sitePoint } from '../districts/umekita/landmarkLayout.ts'
import type { SurveySpot } from '../surveySpots.ts'

// Three Wave 5 commercial public elevator banks serving East Umeda Landmarks
// (2026-12-15 18:18 JST benchmark):
//   1. hepFiveGlassLift  — HEP FIVE Twin West Red-Hooded See-Through Glass Lifts (1F–7F)
//   2. hepNavioLift      — HEP NAVIO / Hankyu Men's Osaka SW Main Lift (B1–5F)
//   3. nuChayamachiLift  — NU Chayamachi NW Elevator Core Lift (B1–6F)

const normYaw = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

export type EastLandmarkLift = LiftBank & {
  readonly id: 'hepFiveGlass' | 'hepNavio' | 'nuChayamachi'
  readonly shaft: NonNullable<LiftBank['shaft']>
}

// Per-floor structural shaft & portal heights strictly below each building's
// ceiling underside (3F/4F clear height is 2.32 m; all other floors >= 3.12 m).
export function hepFiveLiftShaftHeight(y: number): number {
  if (y === 0 || y === 6) return 4.92
  if (y === 12 || y === 15) return 2.28
  if (y === 18 || y === 22) return 3.04
  if (y === 26) return 4.6
  return 3.04
}

export function hepNavioLiftShaftHeight(y: number): number {
  if (y === -6) return 4.06
  if (y === 0 || y === 6) return 4.92
  if (y === 12 || y === 15) return 2.28
  if (y === 18) return 3.12
  return 3.12
}

export function nuChayamachiLiftShaftHeight(y: number): number {
  if (y === -6) return 4.06
  if (y === 0 || y === 6) return 4.92
  if (y === 12 || y === 15) return 2.28
  if (y === 18) return 3.04
  if (y === 22) return 3.5
  return 3.04
}

// 1. HEP FIVE Twin West External Red-Hooded See-Through Glass Lifts (1F–7F):
// Located on the left (-u) side of HEP FIVE's west entrance facade matching
// real-world reference (1f_hep_five_osakainfo_01.jpg):
//   - Active Car A centered at five local (-10.20, -3.30), facing -v (SE) into 1F–7F galleries.
//   - Twin Companion Car B centered at five local (-12.80, -3.30), sharing the twin red-hooded
//     panoramic glass exterior shafts projecting cleanly on the west facade above 1F canopy.
export const HEP_FIVE_CAR_A_LOCAL: readonly [u: number, v: number] = [-10.2, -3.3]
export const HEP_FIVE_CAR_B_LOCAL: readonly [u: number, v: number] = [-12.8, -3.3]
export const hepFiveGlassLiftYaw = normYaw(five.yaw + Math.PI)
const [hfAx, hfAz] = sitePoint(five, HEP_FIVE_CAR_A_LOCAL[0], HEP_FIVE_CAR_A_LOCAL[1])
const [hfBx, hfBz] = sitePoint(five, HEP_FIVE_CAR_B_LOCAL[0], HEP_FIVE_CAR_B_LOCAL[1])

export const hepFiveTwinCompanion = {
  x: hfBx,
  z: hfBz,
  yaw: hepFiveGlassLiftYaw,
  width: 2.2,
  depth: 2.4,
} as const

export const hepFiveGlassLift: EastLandmarkLift = {
  id: 'hepFiveGlass',
  x: hfAx,
  z: hfAz,
  offset: 0,
  levels: [0, 6, 12, 15, 18, 22, 26],
  numbers: [1, 2, 3, 4, 5, 6, 7],
  shaft: {
    yaw: hepFiveGlassLiftYaw,
    width: 2.4,
    depth: 2.4,
    approach: 1.45,
    sides: [1, 1, 1, 1, 1, 1, 1],
  },
  name: { 'zh-CN': 'HEP FIVE 观光电梯', en: 'HEP FIVE Panoramic Glass Lift' },
  stops: [
    { 'zh-CN': '一层 · 红鲸中庭 · BEAMS STREET · 咨询台', en: '1F · Red Whale Atrium · BEAMS STREET · Info' },
    { 'zh-CN': '二层 · 潮流女装 · SUPER SPINNS · EMODA', en: '2F · Youth Fashion · SUPER SPINNS · EMODA' },
    { 'zh-CN': '三层 · 休闲时尚 · RAY CASSIN · BEIDELLI', en: '3F · Casual Fashion · RAY CASSIN · BEIDELLI' },
    { 'zh-CN': '四层 · 配饰杂货 · Lattice · niko and ...', en: '4F · Accessories & Fashion · Lattice · niko and ...' },
    { 'zh-CN': '五层 · 街头潮流 · Chikashitsu + · MELTING POT', en: '5F · Street Fashion · Chikashitsu + · MELTING POT' },
    { 'zh-CN': '六层 · 角色杂货 · Munyugurumi Patio · 红鲸俯瞰廊', en: '6F · Munyugurumi Patio · Top Red Whale Overlook' },
    { 'zh-CN': '七层 · TAMLO 美食区 · 红色摩天轮乘车大厅', en: '7F · TAMLO Dining Floor · Ferris Wheel Boarding Lobby' },
  ],
}

// 2. HEP NAVIO / Hankyu Men's Osaka SW Main Lift (B1–5F):
// Anchored inside HEP NAVIO's southwest pointed-tip elevator hall (navio local (52.0, -7.2),
// facing -u NE down the main luxury concourse; clear of B1 Whity North Mall 2 and 1F mallFacades).
export const hepNavioLiftYaw = normYaw(navio.yaw - Math.PI / 2)
const [hnx, hnz] = sitePoint(navio, 52.0, -7.2)

export const hepNavioLift: EastLandmarkLift = {
  id: 'hepNavio',
  x: hnx,
  z: hnz,
  offset: 0,
  levels: [-6, 0, 6, 12, 15, 18],
  numbers: [-1, 1, 2, 3, 4, 5],
  shaft: {
    yaw: hepNavioLiftYaw,
    width: 2.6,
    depth: 2.6,
    approach: 1.5,
    sides: [1, 1, 1, 1, 1, 1],
  },
  name: { 'zh-CN': 'HEP NAVIO · 阪急男士馆电梯', en: "HEP NAVIO · Hankyu Men's Lift" },
  stops: [
    { 'zh-CN': '地下一层 · 男士美妆香氛 · Paul Smith · Whity 连廊', en: "B1 · Men's Beauty · Contemporary · Whity Link" },
    { 'zh-CN': '一层 · 国际精品 · STAGE 1 · 男士配饰馆', en: '1F · Luxury Flagships · STAGE 1 · Accessories' },
    { 'zh-CN': '二层 · 国际顶奢专门店 · Saint Laurent · CELINE', en: '2F · International Luxury Boutiques' },
    { 'zh-CN': '三层 · 设计师定制 · JIMMY CHOO CAFÉ', en: '3F · Designer Tailoring · JIMMY CHOO CAFÉ' },
    { 'zh-CN': '四层 · 经典西服定制 · LONDON TEA ROOM', en: '4F · Classic Suiting · LONDON TEA ROOM' },
    { 'zh-CN': '五层 · GARAGE D.EDIT · 免税柜台 Tax Refund', en: '5F · GARAGE D.EDIT · Tax Refund Counter' },
  ],
}

// 3. NU Chayamachi NW Elevator Core Lift (B1–6F):
// Anchored inside NU Chayamachi's northwest elevator core off the 1F Corridor Plaza
// (nu local (11.2, -12.6), facing +v south into the 1F north lobby and B1–6F galleries;
// clear of nuTree (14, -3), 1F columns, west copper wall, and NW building chamfer).
export const nuChayamachiLiftYaw = normYaw(nu.yaw)
const [nux, nuz] = sitePoint(nu, 11.2, -12.6)

export const nuChayamachiLift: EastLandmarkLift = {
  id: 'nuChayamachi',
  x: nux,
  z: nuz,
  offset: 0,
  levels: [-6, 0, 6, 12, 15, 18, 22],
  numbers: [-1, 1, 2, 3, 4, 5, 6],
  shaft: {
    yaw: nuChayamachiLiftYaw,
    width: 2.6,
    depth: 2.6,
    approach: 1.5,
    sides: [1, 1, 1, 1, 1, 1, 1],
  },
  name: { 'zh-CN': 'NU 茶屋町电梯', en: 'NU Chayamachi Lift' },
  stops: [
    { 'zh-CN': '地下一层 · FEELCYCLE · jump one · 诊所', en: 'B1 · FEELCYCLE · jump one · Clinics' },
    { 'zh-CN': '一层 · 长廊广场 · Onitsuka Tiger · 茶屋町通', en: '1F · Corridor Plaza · Onitsuka Tiger · Chayamachi' },
    { 'zh-CN': '二层 · 潮流服饰 · BIG TIME · FRAPBOIS', en: '2F · Fashion & Lifestyle · BIG TIME · FRAPBOIS' },
    { 'zh-CN': '三层 · アニメイト梅田 (Animate) · Gratte', en: '3F · Animate Umeda · Animate Café Gratte' },
    { 'zh-CN': '四层 · TOWER VINYL 黑胶旗舰 · GiGO', en: '4F · TOWER VINYL Umeda · GiGO' },
    { 'zh-CN': '五层 · ムラサキスポーツ · 石桥乐器店', en: '5F · Murasaki Sports · Ishibashi Music' },
    { 'zh-CN': '六层 · TOWER RECORDS 旗舰店 · CAFE', en: '6F · TOWER RECORDS Flagship · TOWER RECORDS CAFE' },
  ],
}

export const eastLandmarkLifts: readonly EastLandmarkLift[] = [
  hepFiveGlassLift,
  hepNavioLift,
  nuChayamachiLift,
]

export const eastLandmarkLiftPlan = floorplan()
const world = eastLandmarkLiftPlan.at()

// 1:1 structural colliders on every served level (including HEP FIVE's twin companion glass shaft).
for (const y of hepFiveGlassLift.levels) {
  const h = hepFiveLiftShaftHeight(y)
  world.block(
    y,
    hepFiveGlassLift.x,
    hepFiveGlassLift.z,
    hepFiveGlassLift.shaft.width,
    hepFiveGlassLift.shaft.depth,
    hepFiveGlassLift.shaft.yaw,
    h,
  )
  world.block(
    y,
    hepFiveTwinCompanion.x,
    hepFiveTwinCompanion.z,
    hepFiveTwinCompanion.width,
    hepFiveTwinCompanion.depth,
    hepFiveTwinCompanion.yaw,
    h,
  )
}

for (const y of hepNavioLift.levels) {
  world.block(
    y,
    hepNavioLift.x,
    hepNavioLift.z,
    hepNavioLift.shaft.width,
    hepNavioLift.shaft.depth,
    hepNavioLift.shaft.yaw,
    hepNavioLiftShaftHeight(y),
  )
}

for (const y of nuChayamachiLift.levels) {
  world.block(
    y,
    nuChayamachiLift.x,
    nuChayamachiLift.z,
    nuChayamachiLift.shaft.width,
    nuChayamachiLift.shaft.depth,
    nuChayamachiLift.shaft.yaw,
    nuChayamachiLiftShaftHeight(y),
  )
}

type PinCopy = readonly [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]

const stopCopy: Record<EastLandmarkLift['id'], Record<number, PinCopy>> = {
  hepFiveGlass: {
    0: [
      'hepFiveLift1',
      'HEP FIVE 观光电梯 1F',
      'HEP FIVE Glass Lift · 1F',
      'HEP FIVE シースルーエレベーター 1F',
      'HEP FIVE 西侧双联红顶透明观光电梯一层大厅，毗邻红鲸大挑空中庭、咨询台与 BEAMS STREET，可无障碍直达 2F–6F 卖场及 7F TAMLO 美食区与红摩天轮乘车大厅。',
      '1F lobby of HEP FIVE’s iconic twin red-hooded see-through glass elevators beside the Red Whale Atrium and BEAMS STREET, rising step-free to 2F–6F and 7F TAMLO / Ferris Wheel.',
    ],
    6: [
      'hepFiveLift2',
      'HEP FIVE 观光电梯 2F',
      'HEP FIVE Glass Lift · 2F',
      'HEP FIVE シースルーエレベーター 2F',
      'HEP FIVE 二层潮流女装层双联透明观光电梯厅，紧邻 SUPER SPINNS、EMODA 与红鲸中庭环廊，直通 1F 及 3F–7F。',
      '2F panoramic glass elevator lobby beside SUPER SPINNS, EMODA and the Red Whale Atrium balcony, serving 1F–7F.',
    ],
    12: [
      'hepFiveLift3',
      'HEP FIVE 观光电梯 3F',
      'HEP FIVE Glass Lift · 3F',
      'HEP FIVE シースルーエレベーター 3F',
      'HEP FIVE 三层休闲时尚层观光电梯厅，步出即达 RAY CASSIN、BEIDELLI 与中庭回廊，可无障碍往返 1F–7F。',
      '3F panoramic glass elevator lobby serving RAY CASSIN, BEIDELLI and the Red Whale Atrium gallery across 1F–7F.',
    ],
    15: [
      'hepFiveLift4',
      'HEP FIVE 观光电梯 4F',
      'HEP FIVE Glass Lift · 4F',
      'HEP FIVE シースルーエレベーター 4F',
      'HEP FIVE 四层配饰与时尚层观光电梯厅，邻近 Lattice、niko and ... 与中庭红鲸平视廊道，可无障碍往返 1F–7F。',
      '4F panoramic glass elevator lobby beside Lattice, niko and ... and the eye-level Red Whale gallery, serving 1F–7F.',
    ],
    18: [
      'hepFiveLift5',
      'HEP FIVE 观光电梯 5F',
      'HEP FIVE Glass Lift · 5F',
      'HEP FIVE シースルーエレベーター 5F',
      'HEP FIVE 五层街头潮流层观光电梯厅，连通 Chikashitsu +、MELTING POT 与中庭环廊，直达 1F–7F。',
      '5F panoramic glass elevator lobby connecting Chikashitsu +, MELTING POT and the upper atrium balcony across 1F–7F.',
    ],
    22: [
      'hepFiveLift6',
      'HEP FIVE 观光电梯 6F',
      'HEP FIVE Glass Lift · 6F',
      'HEP FIVE シースルーエレベーター 6F',
      'HEP FIVE 六层角色杂货层观光电梯厅，毗邻 Munyugurumi Patio、LULUTI 与中庭顶沿红鲸俯瞰回廊，直通 1F–7F。',
      '6F panoramic glass elevator lobby near Munyugurumi Patio, LULUTI and the top balcony looking down over the red whale sculpture, serving 1F–7F.',
    ],
    26: [
      'hepFiveLift7',
      'HEP FIVE 观光电梯 7F',
      'HEP FIVE Glass Lift · 7F',
      'HEP FIVE シースルーエレベーター 7F',
      'HEP FIVE 七层 TAMLO 美食街与红色大摩天轮乘车大厅的双联透明观光电梯顶站，步出即达白瓷砖阶梯看台、BOX cafe&space 与摩天轮木甲板乘车厅。',
      'Top landing of HEP FIVE’s twin red-hooded glass elevators on 7F, opening directly onto the TAMLO dining floor and the red Ferris Wheel boarding lobby.',
    ],
  },
  hepNavio: {
    [-6]: [
      'hepNavioLiftB1',
      'HEP NAVIO 电梯 B1',
      'HEP NAVIO Lift · B1',
      '阪急メンズ大阪 エレベーター B1',
      '阪急男士馆 OSAKA（HEP NAVIO）地下一层西南主电梯厅，邻近男士美妆香氛、Paul Smith 与 Whity 梅田连廊，可无障碍直达 1F–5F 各层。',
      'B1 southwest main elevator hall of Hankyu Men’s Osaka (HEP NAVIO) near Men’s Beauty, Paul Smith and the Whity Umeda link, serving B1–5F.',
    ],
    0: [
      'hepNavioLift1',
      'HEP NAVIO 电梯 1F',
      'HEP NAVIO Lift · 1F',
      '阪急メンズ大阪 エレベーター 1F',
      '阪急男士馆 OSAKA（HEP NAVIO）一层西南尖角主电梯厅（7 号口旁），毗邻 STAGE 1、Louis Vuitton 与男士配饰馆，直通 B1 及 2F–5F。',
      '1F southwest elevator hall of Hankyu Men’s Osaka (HEP NAVIO) beside Entrance 7, STAGE 1 and luxury flagships, serving B1–5F.',
    ],
    6: [
      'hepNavioLift2',
      'HEP NAVIO 电梯 2F',
      'HEP NAVIO Lift · 2F',
      '阪急メンズ大阪 エレベーター 2F',
      '阪急男士馆 OSAKA 二层国际顶奢专门店层西南电梯厅，连通 Saint Laurent、CELINE、LOEWE 与中庭挑空回廊，直达 B1–5F。',
      '2F southwest elevator hall opening onto the international luxury boutique floor and 3-storey entrance atrium overlook, serving B1–5F.',
    ],
    12: [
      'hepNavioLift3',
      'HEP NAVIO 电梯 3F',
      'HEP NAVIO Lift · 3F',
      '阪急メンズ大阪 エレベーター 3F',
      '阪急男士馆 OSAKA 三层设计师定制层西南电梯厅，步出即通 Brunello Cucinelli、ZEGNA 与 JIMMY CHOO CAFÉ，直达 B1–5F。',
      '3F southwest elevator hall serving designer tailoring salons and JIMMY CHOO CAFÉ across B1–5F.',
    ],
    15: [
      'hepNavioLift4',
      'HEP NAVIO 电梯 4F',
      'HEP NAVIO Lift · 4F',
      '阪急メンズ大阪 エレベーター 4F',
      '阪急男士馆 OSAKA 四层经典西服定制层西南电梯厅，连通 Polo Ralph Lauren、KASHIYAMA PREMIUM 与东南角 LONDON TEA ROOM，直达 B1–5F。',
      '4F southwest elevator hall connecting classic suiting, bespoke salons and LONDON TEA ROOM across B1–5F.',
    ],
    18: [
      'hepNavioLift5',
      'HEP NAVIO 电梯 5F',
      'HEP NAVIO Lift · 5F',
      '阪急メンズ大阪 エレベーター 5F',
      '阪急男士馆 OSAKA 五层西南电梯厅，紧邻 Global Blue 免税柜台（TAX REFUND）与前卫潮流买手区 GARAGE D.EDIT，可无障碍下行至 B1–4F。',
      '5F southwest elevator hall right beside the Global Blue Tax Refund counter and GARAGE D.EDIT avant-garde gallery, descending step-free to B1–4F.',
    ],
  },
  nuChayamachi: {
    [-6]: [
      'nuChayamachiLiftB1',
      'NU 茶屋町电梯 B1',
      'NU Chayamachi Lift · B1',
      'NU茶屋町 エレベーター B1',
      'NU 茶屋町地下一层西北核心电梯厅，邻近 FEELCYCLE、jump one 与诊所服务区，可无障碍直达 1F 长廊广场及 2F–6F。',
      'B1 northwest elevator lobby in NU Chayamachi near FEELCYCLE, jump one and clinics, serving B1–6F step-free.',
    ],
    0: [
      'nuChayamachiLift1',
      'NU 茶屋町电梯 1F',
      'NU Chayamachi Lift · 1F',
      'NU茶屋町 エレベーター 1F',
      'NU 茶屋町一层长廊广场北侧入口内的西北核心电梯厅（对应西口 ← Elevator 导视），紧邻 Onitsuka Tiger 与编织圣诞树，直达 B1 及 2F–6F。',
      '1F northwest elevator lobby off the NU Chayamachi Corridor Plaza (following the west entrance ← Elevator sign), serving B1 through 6F.',
    ],
    6: [
      'nuChayamachiLift2',
      'NU 茶屋町电梯 2F',
      'NU Chayamachi Lift · 2F',
      'NU茶屋町 エレベーター 2F',
      'NU 茶屋町二层潮流服饰层西北电梯厅，邻近 BIG TIME、FRAPBOIS 与氧化铜百叶窗景，可无障碍往返 B1–6F。',
      '2F northwest elevator lobby serving BIG TIME, FRAPBOIS and lifestyle boutiques across B1–6F.',
    ],
    12: [
      'nuChayamachiLift3',
      'NU 茶屋町电梯 3F',
      'NU Chayamachi Lift · 3F',
      'NU茶屋町 エレベーター 3F',
      'NU 茶屋町三层西北电梯厅，步出即达 アニメイト梅田（Animate Umeda）旗舰卖场与 Animate Café Gratte，可无障碍直达 B1–6F。',
      '3F northwest elevator lobby opening straight onto Animate Umeda flagship and Animate Café Gratte, serving B1–6F.',
    ],
    15: [
      'nuChayamachiLift4',
      'NU 茶屋町电梯 4F',
      'NU Chayamachi Lift · 4F',
      'NU茶屋町 エレベーター 4F',
      'NU 茶屋町四层西北电梯厅，直通 2025 年迁址焕新的关西唯一黑胶旗舰 TOWER VINYL 梅田店与 GiGO NU 茶屋町，可无障碍直达 B1–6F。',
      '4F northwest elevator lobby opening onto TOWER VINYL Umeda (relocated to 4F in 2025) and GiGO NU Chayamachi, serving B1–6F.',
    ],
    18: [
      'nuChayamachiLift5',
      'NU 茶屋町电梯 5F',
      'NU Chayamachi Lift · 5F',
      'NU茶屋町 エレベーター 5F',
      'NU 茶屋町五层运动与乐器层西北电梯厅，邻近 ムラサキスポーツ 与石桥乐器店，可无障碍往返 B1–6F。',
      '5F northwest elevator lobby serving Murasaki Sports and Ishibashi Music across B1–6F.',
    ],
    22: [
      'nuChayamachiLift6',
      'NU 茶屋町电梯 6F',
      'NU Chayamachi Lift · 6F',
      'NU茶屋町 エレベーター 6F',
      'NU 茶屋町六层西日本最大唱片旗舰 TOWER RECORDS 梅田 NU 茶屋町店与 TOWER RECORDS CAFE 电梯厅，可无障碍下行至 B1–5F。',
      '6F northwest elevator lobby opening directly onto the West Japan flagship TOWER RECORDS Umeda NU Chayamachi and TOWER RECORDS CAFE, descending step-free to B1–5F.',
    ],
  },
}

for (const lift of eastLandmarkLifts) {
  for (const [idx, y] of lift.levels.entries()) {
    const p = landing(lift, y)
    const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[lift.id][y]
    const code = liftFloor(lift.numbers[idx])
    world.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
  }
}

// 4 curated 4K survey spots framing all 3 lift banks with both avatar & camera strictly inside
// each building's verified clear lobby apron:
//   1. HEP FIVE 1F twin red-hooded glass lift lobby (framing both Car A & Twin Car B)
//   2. HEP FIVE 7F TAMLO/Ferris Wheel twin red-hooded glass lift lobby
//   3. HEP NAVIO 1F SW dark-bronze & fluted-stone elevator hall
//   4. NU Chayamachi 1F NW oxidized-copper & charcoal elevator lobby
const [hfSpotX, hfSpotZ]: Point = sitePoint(five, -11.3, -6.1)
const [hfTgtX, hfTgtZ]: Point = sitePoint(five, -11.3, -3.3)
const [hnSpotX, hnSpotZ]: Point = localPoint(hepNavioLift.x, hepNavioLift.z, hepNavioLift.shaft.yaw, 0, 3.1)
const [nuSpotX, nuSpotZ]: Point = localPoint(nuChayamachiLift.x, nuChayamachiLift.z, nuChayamachiLift.shaft.yaw, 0, 3.1)

export const eastLandmarkLiftSurveySpots: readonly SurveySpot[] = [
  ['hep-five-glass-lift-1f', hfSpotX, 0, hfSpotZ, hfTgtX, hfTgtZ, -0.06, 1.9],
  ['hep-five-glass-lift-7f', hfSpotX, 26, hfSpotZ, hfTgtX, hfTgtZ, -0.06, 1.9],
  ['hep-navio-lift-1f', hnSpotX, 0, hnSpotZ, hepNavioLift.x, hepNavioLift.z, -0.05, 2.2],
  ['nu-chayamachi-lift-1f', nuSpotX, 0, nuSpotZ, nuChayamachiLift.x, nuChayamachiLift.z, -0.05, 2.1],
]
