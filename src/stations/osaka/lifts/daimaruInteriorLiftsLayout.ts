import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import type { Place } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// ============================================================================
// Pure-Node Layout Specification for the 3 Daimaru Umeda / LUCUA SOUTH
// Interior Lift Banks (Phases 3–5: B2F–3F, skip-stop 6F–8F across renovating
// 4F–5F, skip-stop 10F–14F/16F across renovating 9F):
//   1. daimaruEastLift      (East Bank #7-10)    : B2F, B1F, 1F–3F, 6F–8F, 10F–14F
//                                                  (13 stops, opens -X; skips 4F–5F & 9F)
//   2. daimaruSouthExtLift  (South Ext #31-33)   : B1F, 1F–3F, 6F–8F, 10F–16F
//                                                  (14 stops, through-car: B1F/3F/6F–16F open -Z,
//                                                  1F/2F open +Z; skips B2F, 4F–5F & 9F)
//   3. daimaruShuttle34Lift (2F-3F Shuttle #34)  : 2F, 3F (opens -Z)
//
// ZERO Three.js / core/art.ts imports so tools/bake.mjs loads this directly
// under Node --experimental-strip-types.
// ============================================================================

export type Box2D = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type DaimaruInteriorLift = LiftBank & {
  readonly id: 'daimaruEast' | 'daimaruSouthExt' | 'daimaruShuttle34'
  readonly jpTitle: string
  readonly jpShort: string
  readonly enTitle: string
  readonly rangeLabel: string
  readonly shaft: NonNullable<LiftBank['shaft']>
}

// 1. Daimaru / LUCUA SOUTH East Bank (#7-10)
//    Shaft AABB: x in [46.00, 48.40], z in [93.80, 96.20]; opens West (-X) -> landing (44.55, 95.00).
export const daimaruEastLift: DaimaruInteriorLift = {
  id: 'daimaruEast',
  jpTitle: '大丸梅田店 東エレベーター',
  jpShort: '東エレベーター',
  enTitle: 'Daimaru East Elevator',
  rangeLabel: 'B2F–14F',
  x: 47.2,
  z: 95.0,
  offset: 0,
  levels: [-12, -6, 0, 6, 12, 18, 22, 26, 33, 39, 45, 51, 56],
  numbers: [-2, -1, 1, 2, 3, 6, 7, 8, 10, 11, 12, 13, 14],
  shaft: { yaw: -Math.PI / 2, width: 2.4, depth: 2.4, approach: 1.45, sides: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
  name: { 'zh-CN': '大丸・LUCUA 南楼 东电梯', en: 'Daimaru / LUCUA South East Elevator' },
  stops: [
    { 'zh-CN': '大丸 B2F · ヤマダストアー大阪梅田店', en: 'Daimaru B2F · Yamada Store Osaka Umeda' },
    { 'zh-CN': '大丸 B1F · 美食天堂 / 星巴克臻选', en: 'Daimaru B1F · Gochiso Paradise & Starbucks Reserve' },
    { 'zh-CN': '大丸 1F · 东区精品配饰 / 劳力士', en: 'Daimaru 1F · East Accessories & Watch Salon' },
    { 'zh-CN': '大丸 2F · 化妆品大厅东侧', en: 'Daimaru 2F · Cosmetics Grand Hall East' },
    { 'zh-CN': '大丸 3F · 免税柜台 / 珠宝精品', en: 'Daimaru 3F · Tax-Free Counter & Fine Jewelry' },
    { 'zh-CN': '大丸 6F · 女士时尚 / EXPO 2025 / HARBS', en: 'Daimaru 6F · Ladies · EXPO 2025 · HARBS' },
    { 'zh-CN': '大丸 7F · 艺术画廊 / 包袋 / 卡卡奥桑帕卡', en: 'Daimaru 7F · Art Gallery · Bags · Cacao Sampaka' },
    { 'zh-CN': '大丸 8F · 男装 / 高尔夫 / 户外 / 兰馆', en: "Daimaru 8F · Men's · Golf · Outdoor · Rankan" },
    { 'zh-CN': 'LUCUA SOUTH 10F · JOJO WORLD / namco / 高达', en: 'LUCUA SOUTH 10F · JOJO WORLD · namco · Gundam' },
    { 'zh-CN': 'LUCUA SOUTH 11F · 吉伊卡哇 / 三丽鸥 / TAMASHII', en: 'LUCUA SOUTH 11F · Chiikawa · Sanrio · TAMASHII' },
    { 'zh-CN': 'LUCUA SOUTH 12F · JUMP SHOP / LEGO / 星战', en: 'LUCUA SOUTH 12F · JUMP SHOP · LEGO · Star Wars' },
    { 'zh-CN': 'LUCUA SOUTH 13F · 宝可梦中心 / Nintendo OSAKA', en: 'LUCUA SOUTH 13F · Pokemon Center · Nintendo OSAKA' },
    { 'zh-CN': 'LUCUA 南楼 14F · 美食餐厅街', en: 'LUCUA South 14F · Dining Floor' },
  ],
}

// 2. Daimaru / LUCUA SOUTH South Extension Bank (#31-33)
//    Shaft AABB: x in [-19.55, -17.35], z in [104.07, 106.43].
//    Through-car: B1F, 3F, 6F–8F & 10F–16F open North (-Z) -> (-18.45, 102.62);
//                 1F & 2F open South (+Z) -> (-18.45, 107.88).
//    Absent on B2F per official Daimaru Umeda floor map.
export const daimaruSouthExtLift: DaimaruInteriorLift = {
  id: 'daimaruSouthExt',
  jpTitle: '大丸梅田店 南エレベーター',
  jpShort: '南エレベーター',
  enTitle: 'Daimaru South Elevator',
  rangeLabel: 'B1F–16F',
  x: -18.45,
  z: 105.25,
  offset: 0,
  levels: [-6, 0, 6, 12, 18, 22, 26, 33, 39, 45, 51, 56, 60, 65],
  numbers: [-1, 1, 2, 3, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16],
  shaft: {
    yaw: 0,
    width: 2.2,
    depth: 2.36,
    approach: 1.45,
    sides: [-1, 1, 1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1],
  },
  name: { 'zh-CN': '大丸・LUCUA 南楼 南电梯', en: 'Daimaru / LUCUA South Elevator' },
  stops: [
    { 'zh-CN': '大丸 B1F · 西侧和洋果子大厅', en: 'Daimaru B1F · West Sweets Hall' },
    { 'zh-CN': '大丸 1F · 南门广场 / 阪神侧出口', en: 'Daimaru 1F · South Gate Plaza' },
    { 'zh-CN': '大丸 2F · 化妆品 / 南侧连廊', en: 'Daimaru 2F · Cosmetics & South Terrace' },
    { 'zh-CN': '大丸 3F · 南侧扩建馆 / 国际精品', en: 'Daimaru 3F · South Expansion Wing & Luxury Boutiques' },
    { 'zh-CN': '大丸 6F · 女士时尚 / EXPO 2025 / HARBS', en: 'Daimaru 6F · Ladies · EXPO 2025 · HARBS' },
    { 'zh-CN': '大丸 7F · 艺术画廊 / 包袋 / 卡卡奥桑帕卡', en: 'Daimaru 7F · Art Gallery · Bags · Cacao Sampaka' },
    { 'zh-CN': '大丸 8F · 男装 / 高尔夫 / 户外 / 兰馆', en: "Daimaru 8F · Men's · Golf · Outdoor · Rankan" },
    { 'zh-CN': 'LUCUA SOUTH 10F · JOJO WORLD / namco / 高达', en: 'LUCUA SOUTH 10F · JOJO WORLD · namco · Gundam' },
    { 'zh-CN': 'LUCUA SOUTH 11F · TAMASHII / 吉伊卡哇 / 三丽鸥', en: 'LUCUA SOUTH 11F · TAMASHII · Chiikawa · Sanrio' },
    { 'zh-CN': 'LUCUA SOUTH 12F · JUMP SHOP / LEGO / 星战', en: 'LUCUA SOUTH 12F · JUMP SHOP · LEGO · Star Wars' },
    { 'zh-CN': 'LUCUA SOUTH 13F · 哈利波特 / 宝可梦 / Nintendo', en: 'LUCUA SOUTH 13F · Harry Potter · Pokemon · Nintendo' },
    { 'zh-CN': 'LUCUA 南楼 14F · 美食餐厅街', en: 'LUCUA South 14F · Dining Floor' },
    { 'zh-CN': '太阳广场 15F · 扭蛋世界 / 失物招领', en: 'Sun Plaza 15F · Gacha World · Lost & Found' },
    { 'zh-CN': 'LUCUA 南楼 16F · 餐饮层 / 太阳广场东露台', en: 'LUCUA South 16F · Dining Floor · East Terrace' },
  ],
}

// 3. Daimaru Central 2F-3F Shuttle Lift (#34)
//    Shaft AABB: x in [-5.40, -3.00], z in [96.30, 98.70]; opens North (-Z) -> (-4.20, 94.85).
export const daimaruShuttle34Lift: DaimaruInteriorLift = {
  id: 'daimaruShuttle34',
  jpTitle: '大丸梅田店 2F・3F シャトル',
  jpShort: '2F・3F シャトル',
  enTitle: 'Daimaru 2F-3F Shuttle Lift',
  rangeLabel: '2F–3F',
  x: -4.2,
  z: 97.5,
  offset: 0,
  levels: [6, 12],
  numbers: [2, 3],
  shaft: { yaw: Math.PI, width: 2.4, depth: 2.4, approach: 1.45, sides: [1, 1] },
  name: { 'zh-CN': '大丸梅田店 2F・3F 穿梭电梯', en: 'Daimaru Umeda 2F-3F Shuttle Lift' },
  stops: [
    { 'zh-CN': '大丸 2F · 中央化妆品大厅', en: 'Daimaru 2F · Central Cosmetics Hall' },
    { 'zh-CN': '大丸 3F · 中央国际精品廊道', en: 'Daimaru 3F · Central Luxury Promenade' },
  ],
}

export const daimaruInteriorLifts: readonly DaimaruInteriorLift[] = [
  daimaruEastLift,
  daimaruSouthExtLift,
  daimaruShuttle34Lift,
] as const

// Exact shaft AABBs and served landing clear aprons (Phase 3 B2F-3F & aligned for Phases 4-5).
export const DAIMARU_INTERIOR_LIFT_BOXES = {
  daimaruEast: {
    shaft: { x0: 46.0, x1: 48.4, z0: 93.8, z1: 96.2 },
    landingApron: { x0: 43.1, x1: 46.0, z0: 93.4, z1: 96.6 },
    landing: { x: 44.55, z: 95.0 },
  },
  daimaruSouthExt: {
    shaft: { x0: -19.55, x1: -17.35, z0: 104.07, z1: 106.43 },
    landingApronNorth: { x0: -20.0, x1: -16.9, z0: 101.2, z1: 104.07 },
    landingApronSouth: { x0: -20.0, x1: -16.9, z0: 106.43, z1: 109.3 },
    landingNorth: { x: -18.45, z: 102.62 },
    landingSouth: { x: -18.45, z: 107.88 },
  },
  daimaruShuttle34: {
    shaft: { x0: -5.4, x1: -3.0, z0: 96.3, z1: 98.7 },
    landingApron: { x0: -5.8, x1: -2.6, z0: 93.4, z1: 96.3 },
    landing: { x: -4.2, z: 94.85 },
  },
} as const

// Shared 2F ceiling / soffit cutouts applied to BOTH station.ts (y=11.57 slab, ribs ±0.28 m,
// lights) and southElevation.ts (y=11.29 ceiling.holes) so all 3 2F->3F paired escalators
// and all 3 Daimaru interior lift shafts pass cleanly from 2F to 3F.
export const daimaruSoffit2Cuts: readonly Box2D[] = [
  { x0: 17.4, x1: 30.2, z0: 81.9, z1: 85.3 }, // East_2F_3F paired escalator
  { x0: -37.5, x1: -25.0, z0: 82.4, z1: 85.6 }, // West_2F_3F paired escalator
  { x0: -12.5, x1: -0.5, z0: 90.1, z1: 93.5 }, // Cent_2F_3F paired escalator
  { x0: 45.8, x1: 48.6, z0: 93.6, z1: 96.4 }, // daimaruEastLift (#7-10)
  { x0: -19.75, x1: -17.15, z0: 103.87, z1: 106.63 }, // daimaruSouthExtLift (#31-33)
  { x0: -5.6, x1: -2.8, z0: 96.1, z1: 98.9 }, // daimaruShuttle34Lift (#34)
] as const

// Shaft casing heights flush beneath each floor ceiling underside:
// B2F: -8.35 (3.65 clear), B1F: -2.28 (3.72 clear), 1F: 4.851, 2F: 10.912 (4.912 clear),
// 3F: 17.14 (5.14 clear), 6F: 21.62, 7F: 25.62, 8F: 29.66, 10F: 38.48 (5.48 clear),
// 11F: 44.48 (5.48 clear), 12F: 50.48 (5.48 clear), 13F: 55.45 (4.45 clear),
// 14F: 59.657 (3.657 clear), 15F: 64.463 (4.463 clear), 16F: 69.541 (4.541 clear).
export function daimaruLiftShaftHeight(y: number): number {
  if (y === -12) return 3.6
  if (y === -6) return 3.68
  if (y === 0) return 4.82
  if (y === 6) return 4.86
  if (y === 12) return 5.1
  if (y === 18) return 3.58
  if (y === 22) return 3.58
  if (y === 26) return 3.62
  if (y === 33) return 5.42
  if (y === 39) return 5.42
  if (y === 45) return 5.42
  if (y === 51) return 4.4
  if (y === 56) return 3.58
  if (y === 60) return 4.4
  if (y === 65) return 4.46
  return 3.58
}

export const daimaruInteriorLiftsPlan = floorplan()
const g = daimaruInteriorLiftsPlan.at()

for (const lift of daimaruInteriorLifts) {
  for (const y of lift.levels) {
    g.block(
      y,
      lift.x,
      lift.z,
      lift.shaft.width,
      lift.shaft.depth,
      lift.shaft.yaw,
      daimaruLiftShaftHeight(y),
    )
  }
}

const stopCopy: Record<
  DaimaruInteriorLift['id'],
  Record<number, [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]>
> = {
  daimaruEast: {
    [-12]: [
      'daimaruEastLiftB2',
      '大丸梅田店 东电梯 B2F',
      'Daimaru East Elevator · B2F',
      '大丸梅田店 東エレベーター B2F',
      '大丸梅田店 B2F 东侧（ヤマダストアー大阪梅田店・富泽商店及结账区旁）的馆内电梯厅，可无障碍直达 B1F–3F 与 6F–8F（4F・5F 改装中不停靠）。',
      'B2F east elevator lobby inside Yamada Store Osaka Umeda near Tomizawa Shoten and the checkout bank, providing step-free service across B2F-3F and 6F-8F.',
    ],
    [-6]: [
      'daimaruEastLiftB1',
      '大丸梅田店 东电梯 B1F',
      'Daimaru East Elevator · B1F',
      '大丸梅田店 東エレベーター B1F',
      '大丸梅田店 B1F 东侧（星巴克臻选咖啡及东斜向通道旁）的馆内电梯厅，无障碍连通 B2F 地下超市、1F–3F 与 6F–8F。',
      'B1F east elevator lobby beside Starbucks Reserve Cafe and the east underground passage, linking B2F-3F and 6F-8F step-free.',
    ],
    0: [
      'daimaruEastLift1',
      '大丸梅田店 东电梯 1F',
      'Daimaru East Elevator · 1F',
      '大丸梅田店 東エレベーター 1F',
      '大丸梅田店 1F 东侧（名表沙龙与配饰廊道旁）的馆内电梯厅，可无障碍前往 B2F–B1F 食品馆、2F–3F 及 6F–8F。',
      '1F east elevator lobby near the watch salon and east accessories gallery inside Daimaru Umeda, serving B2F-3F and 6F-8F.',
    ],
    6: [
      'daimaruEastLift2',
      '大丸梅田店 东电梯 2F',
      'Daimaru East Elevator · 2F',
      '大丸梅田店 東エレベーター 2F',
      '大丸梅田店 2F 化妆品大厅东端的馆内电梯厅，无障碍直达 B2F–1F、3F 免税柜台及 6F–8F。',
      '2F east elevator lobby at the east end of the Daimaru Cosmetics Grand Hall, serving B2F-3F and 6F-8F.',
    ],
    12: [
      'daimaruEastLift3',
      '大丸梅田店 东电梯 3F',
      'Daimaru East Elevator · 3F',
      '大丸梅田店 東エレベーター 3F',
      '大丸梅田店 3F 东侧（免税柜台与高级珠宝沙龙旁）的馆内电梯厅，可无障碍往返 B2F–2F 与 6F–8F（4F・5F 改装中不停靠）。',
      '3F east elevator lobby beside the Tax-Free Counter and fine jewelry salon in Daimaru Umeda, serving B2F-3F and 6F-8F (4F and 5F under renovation).',
    ],
    18: [
      'daimaruEastLift6',
      '大丸梅田店 东电梯 6F',
      'Daimaru East Elevator · 6F',
      '大丸梅田店 東エレベーター 6F',
      '大丸梅田店 6F 东侧（女士时尚区、TOP TOY 及休息区旁）的馆内电梯厅，可无障碍往返 B2F–3F 与 6F–8F（4F・5F 改装中不停靠）。',
      '6F east elevator lobby beside Ladies Fashion, TOP TOY, and the east rest lounge in Daimaru Umeda, serving B2F-3F and 6F-8F (4F and 5F under renovation).',
    ],
    22: [
      'daimaruEastLift7',
      '大丸梅田店 东电梯 7F',
      'Daimaru East Elevator · 7F',
      '大丸梅田店 東エレベーター 7F',
      '大丸梅田店 7F 东侧（艺术画廊梅田与特设会场旁）的馆内电梯厅，可无障碍往返 B2F–3F 与 6F–8F（4F・5F 改装中不停靠）。',
      '7F east elevator lobby beside Art Gallery Umeda and the East Event Hall, serving B2F-3F and 6F-8F (4F and 5F under renovation).',
    ],
    26: [
      'daimaruEastLift8',
      '大丸梅田店 东电梯 8F',
      'Daimaru East Elevator · 8F',
      '大丸梅田店 東エレベーター 8F',
      '大丸梅田店 8F 东侧（高尔夫户外区与东南曲面玻璃观景廊旁）的馆内电梯厅，可无障碍往返 B2F–3F、6F–8F 及 10F–14F（4F・5F・9F 改装中不停靠）。',
      '8F east elevator lobby beside the Golf and Outdoor zone and the SE curved glass panoramic gallery, serving B2F-3F, 6F-8F, and 10F-14F (4F-5F and 9F under renovation).',
    ],
    33: [
      'daimaruEastLift10',
      'LUCUA 南楼 东电梯 10F',
      'LUCUA South East Elevator · 10F',
      'ルクア サウス 東エレベーター 10F',
      'LUCUA SOUTH 10F 东侧（万代卡游・一番赏专区与东南曲面玻璃休息区旁）的馆内电梯厅，无障碍直达 B2F–8F 大丸百货与 10F–14F（9F 改装中不停靠）。',
      '10F east elevator lobby inside LUCUA SOUTH beside the Bandai hobby cluster and SE glass overlook, linking B2F-8F Daimaru and 10F-14F step-free (9F under renovation).',
    ],
    39: [
      'daimaruEastLift11',
      'LUCUA 南楼 东电梯 11F',
      'LUCUA South East Elevator · 11F',
      'ルクア サウス 東エレベーター 11F',
      'LUCUA SOUTH 11F 东侧（角色世界东廊道与东南曲面玻璃观景廊旁）的馆内电梯厅，无障碍连通 B2F–8F 大丸百货、10F–13F 角色世界及 14F 餐饮层。',
      '11F east elevator lobby inside LUCUA SOUTH linking the east concourse and SE glass overlook with B2F-8F Daimaru, 10F-13F Character World, and 14F dining.',
    ],
    45: [
      'daimaruEastLift12',
      'LUCUA 南楼 东电梯 12F',
      'LUCUA South East Elevator · 12F',
      'ルクア サウス 東エレベーター 12F',
      'LUCUA SOUTH 12F 东侧（刀剑乱舞万屋本铺・奥特曼商店旁）的馆内电梯厅，无障碍连通 B2F–8F 大丸百货与 10F–14F。',
      '12F east elevator lobby inside LUCUA SOUTH beside Token Ranbu Yorozuya Honpo and Ultraman Store, serving B2F-8F Daimaru and 10F-14F step-free.',
    ],
    51: [
      'daimaruEastLift13',
      'LUCUA 南楼 东电梯 13F',
      'LUCUA South East Elevator · 13F',
      'ルクア サウス 東エレベーター 13F',
      'LUCUA SOUTH 13F 东侧（宝可梦中心大阪与 Nintendo OSAKA 之间）的馆内电梯厅，无障碍连通 B2F–8F 大丸百货、10F–13F 及 14F 餐饮层。',
      '13F east elevator lobby between Pokemon Center OSAKA and Nintendo OSAKA, linking B2F-8F Daimaru, 10F-13F Character World, and 14F dining step-free.',
    ],
    56: [
      'daimaruEastLift14',
      'LUCUA 南楼 东电梯 14F',
      'LUCUA South East Elevator · 14F',
      'ルクア サウス 東エレベーター 14F',
      'LUCUA 南楼 14F 美食餐厅街东侧（赞岐乌冬粂屋与洗手间廊道旁）的馆内电梯厅，可无障碍下行至 10F–13F 角色世界与 B2F–8F 大丸梅田店。',
      '14F east elevator lobby along the LUCUA South dining concourse beside Kumeya udon, descending step-free to 10F-13F Character World and B2F-8F Daimaru Umeda.',
    ],
  },
  daimaruSouthExt: {
    [-6]: [
      'daimaruSouthExtLiftB1',
      '大丸梅田店 南电梯 B1F',
      'Daimaru South Elevator · B1F',
      '大丸梅田店 南エレベーター B1F',
      '大丸梅田店 B1F 西侧和洋果子大厅南端的贯通式电梯厅（本层朝北开门），可无障碍直达 1F–3F 与 6F–8F（不停靠 B2F 及改装中的 4F・5F）。',
      'B1F south elevator lobby at the south end of the West Sweets Hall (opens north on B1F, 3F, and 6F-8F; south on 1F and 2F; bypasses B2F and renovating 4F-5F).',
    ],
    0: [
      'daimaruSouthExtLift1',
      '大丸梅田店 南电梯 1F',
      'Daimaru South Elevator · 1F',
      '大丸梅田店 南エレベーター 1F',
      '大丸梅田店 1F 南门广场西侧的贯通式南电梯厅（本层朝南开门），紧邻南侧有顶广场，无障碍直达 B1F、2F–3F 与 6F–8F。',
      '1F south-facing lobby of the Daimaru South through-car elevator along South Gate Plaza, linking B1F-3F and 6F-8F step-free.',
    ],
    6: [
      'daimaruSouthExtLift2',
      '大丸梅田店 南电梯 2F',
      'Daimaru South Elevator · 2F',
      '大丸梅田店 南エレベーター 2F',
      '大丸梅田店 2F 南侧扩建翼的贯通式南电梯厅（本层朝南开门），可无障碍往返 B1F 甜品馆、1F 广场、3F 精品层及 6F–8F。',
      '2F south-facing lobby of the Daimaru South through-car elevator beside the cosmetics terrace, connecting B1F-3F and 6F-8F.',
    ],
    12: [
      'daimaruSouthExtLift3',
      '大丸梅田店 南电梯 3F',
      'Daimaru South Elevator · 3F',
      '大丸梅田店 南エレベーター 3F',
      '大丸梅田店 3F 南侧扩建馆的贯通式南电梯厅（本层朝北开门），直通国际精品沙龙并无障碍连通 B1F–2F 与 6F–8F。',
      '3F north-facing lobby of the Daimaru South through-car elevator in the South Expansion Wing, serving B1F-3F and 6F-8F.',
    ],
    18: [
      'daimaruSouthExtLift6',
      '大丸梅田店 南电梯 6F',
      'Daimaru South Elevator · 6F',
      '大丸梅田店 南エレベーター 6F',
      '大丸梅田店 6F 南侧扩建馆（女士时尚区与西南 HARBS 咖啡厅廊道旁）的贯通式南电梯厅（本层朝北开门），可无障碍往返 B1F–3F 与 6F–8F。',
      '6F north-facing lobby of the Daimaru South through-car elevator beside Ladies Fashion and the SW HARBS corridor, serving B1F-3F and 6F-8F.',
    ],
    22: [
      'daimaruSouthExtLift7',
      '大丸梅田店 南电梯 7F',
      'Daimaru South Elevator · 7F',
      '大丸梅田店 南エレベーター 7F',
      '大丸梅田店 7F 南侧扩建馆（包袋童装区与西南 Cacao Sampaka 咖啡廊道旁）的贯通式南电梯厅（本层朝北开门），可无障碍往返 B1F–3F 与 6F–8F。',
      '7F north-facing lobby of the Daimaru South through-car elevator beside Bags, Kids, and the SW Cacao Sampaka cafe corridor, serving B1F-3F and 6F-8F.',
    ],
    26: [
      'daimaruSouthExtLift8',
      '大丸梅田店 南电梯 8F',
      'Daimaru South Elevator · 8F',
      '大丸梅田店 南エレベーター 8F',
      '大丸梅田店 8F 南侧扩建馆（男鞋男装区与西南咖啡沙龙兰馆廊道旁）的贯通式南电梯厅（本层朝北开门），可无障碍往返 B1F–3F、6F–8F 及 10F–16F。',
      "8F north-facing lobby of the Daimaru South through-car elevator beside Men's Shoes and the SW Coffee Salon Rankan corridor, serving B1F-3F, 6F-8F, and 10F-16F.",
    ],
    33: [
      'daimaruSouthExtLift10',
      'LUCUA 南楼 南电梯 10F',
      'LUCUA South Elevator · 10F',
      'ルクア サウス 南エレベーター 10F',
      'LUCUA SOUTH 10F 南侧（namco 主厅与南扶梯西侧）的贯通式南电梯厅（本层朝北开门），无障碍直达 B1F–8F 大丸百货、10F–13F 角色世界及 14F–16F 餐饮与太阳广场。',
      '10F north-facing lobby of the LUCUA South through-car elevator west of the South escalators and namco hall, serving B1F-8F Daimaru, 10F-13F, and 14F-16F.',
    ],
    39: [
      'daimaruSouthExtLift11',
      'LUCUA 南楼 南电梯 11F',
      'LUCUA South Elevator · 11F',
      'ルクア サウス 南エレベーター 11F',
      'LUCUA SOUTH 11F 南侧（TAMASHII NATIONS STORE OSAKA 与三丽鸥哈喽舞台旁）的贯通式南电梯厅（本层朝北开门），无障碍连通 B1F–8F 与 10F–16F。',
      '11F north-facing lobby of the LUCUA South through-car elevator beside TAMASHII NATIONS STORE OSAKA and Sanrio Hello Stage, serving B1F-8F and 10F-16F.',
    ],
    45: [
      'daimaruSouthExtLift12',
      'LUCUA 南楼 南电梯 12F',
      'LUCUA South Elevator · 12F',
      'ルクア サウス 南エレベーター 12F',
      'LUCUA SOUTH 12F 南侧（乐高商店与 NHK 角色商店旁）的贯通式南电梯厅（本层朝北开门），无障碍连通 B1F–8F 大丸百货与 10F–16F。',
      '12F north-facing lobby of the LUCUA South through-car elevator beside the LEGO Store and NHK Character Shop, serving B1F-8F Daimaru and 10F-16F.',
    ],
    51: [
      'daimaruSouthExtLift13',
      'LUCUA 南楼 南电梯 13F',
      'LUCUA South Elevator · 13F',
      'ルクア サウス 南エレベーター 13F',
      'LUCUA SOUTH 13F 南侧（哈利波特魔法之地与航海王草帽商店旁）的贯通式南电梯厅（本层朝北开门），无障碍连通 B1F–8F 大丸百货与 10F–16F。',
      '13F north-facing lobby of the LUCUA South through-car elevator beside Harry Potter Mahoudokoro and ONE PIECE Mugiwara Store, serving B1F-8F and 10F-16F.',
    ],
    56: [
      'daimaruSouthExtLift14',
      'LUCUA 南楼 南电梯 14F',
      'LUCUA South Elevator · 14F',
      'ルクア サウス 南エレベーター 14F',
      'LUCUA 南楼 14F 美食餐厅街南侧（综合问讯处与南扶梯西侧）的贯通式南电梯厅（本层朝北开门），无障碍往返 B1F–8F、10F–13F 及 15F–16F 太阳广场。',
      '14F north-facing lobby of the LUCUA South through-car elevator beside the dining information desk and South escalators, serving B1F-8F, 10F-13F, and 15F-16F.',
    ],
    60: [
      'daimaruSouthExtLift15',
      '太阳广场 南电梯 15F',
      'Sun Plaza South Elevator · 15F',
      '太陽の広場 南エレベーター 15F',
      '南门大厦 15F 室内厅南侧（失物招领中心与太阳广场入口旁）的贯通式南电梯厅（本层朝北开门），无障碍直达 B1F–8F、10F–14F 及 16F。',
      '15F north-facing lobby of the South through-car elevator beside the Lost and Found counter and Sun Plaza entrance doors, serving B1F-8F, 10F-14F, and 16F.',
    ],
    65: [
      'daimaruSouthExtLift16',
      'LUCUA 南楼 南电梯 16F',
      'LUCUA South Elevator · 16F',
      'ルクア サウス 南エレベーター 16F',
      'LUCUA 南楼 16F 美食餐厅街南侧（石臼挽荞麦弦与 17F 太阳广场西露台阶梯旁）的贯通式南电梯厅（本层朝北开门），无障碍下行至 10F–15F 及 B1F–8F 大丸梅田店。',
      '16F north-facing lobby of the LUCUA South through-car elevator beside Gen Soba and the 17F West Terrace stairs, descending step-free to 10F-15F and B1F-8F.',
    ],
  },
  daimaruShuttle34: {
    6: [
      'daimaruShuttle34Lift2',
      '大丸梅田店 2F・3F 穿梭电梯 2F',
      'Daimaru 2F-3F Shuttle Lift · 2F',
      '大丸梅田店 2F・3F シャトル 2F',
      '大丸梅田店 2F 中央化妆品大厅（中央扶梯旁）的 2F–3F 专用穿梭电梯，快捷无障碍直上 3F 国际精品廊道。',
      '2F central cosmetics hall lobby of the dedicated 2F-3F shuttle elevator beside the central escalators, rising directly to 3F luxury boutiques.',
    ],
    12: [
      'daimaruShuttle34Lift3',
      '大丸梅田店 2F・3F 穿梭电梯 3F',
      'Daimaru 2F-3F Shuttle Lift · 3F',
      '大丸梅田店 2F・3F シャトル 3F',
      '大丸梅田店 3F 中央国际精品廊道的 2F–3F 专用穿梭电梯，快捷无障碍直下 2F 化妆品大厅。',
      '3F central luxury promenade lobby of the dedicated 2F-3F shuttle elevator, descending directly to the 2F Cosmetics Grand Hall.',
    ],
  },
}

for (const lift of daimaruInteriorLifts) {
  for (const y of lift.levels) {
    const p = landing(lift, y)
    const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[lift.id][y]
    const code = liftFloor(lift.numbers[lift.levels.indexOf(y)])
    g.pin(y, p.x, p.z, id, 'rail', zh, en, jp.includes(code) ? jp : `${jp} ${code}`, zhInfo, enInfo)
  }
}

export const daimaruInteriorLiftPlans = [daimaruInteriorLiftsPlan] as const
export const daimaruInteriorLiftPlaces: readonly Place[] = daimaruInteriorLiftsPlan.pins
