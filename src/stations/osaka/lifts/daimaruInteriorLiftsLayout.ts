import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import type { Place } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// ============================================================================
// Pure-Node Layout Specification for the 3 Daimaru Umeda Interior Lift Banks
// (Phases 3–4: B2F–3F + skip-stop 6F–8F across renovating 4F–5F, aligned 0/0/0
// up to 14F–16F for Phase 5):
//   1. daimaruEastLift      (East Bank #7-10)    : B2F, B1F, 1F, 2F, 3F, 6F, 7F, 8F
//                                                  (opens -X; skips renovating 4F–5F)
//   2. daimaruSouthExtLift  (South Ext #31-33)   : B1F, 1F, 2F, 3F, 6F, 7F, 8F
//                                                  (through-car: B1F/3F/6F–8F open -Z,
//                                                  1F/2F open +Z; absent on B2F per map)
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

// 1. Daimaru East Bank (#7-10)
//    Shaft AABB: x in [46.00, 48.40], z in [93.80, 96.20]; opens West (-X) -> landing (44.55, 95.00).
export const daimaruEastLift: DaimaruInteriorLift = {
  id: 'daimaruEast',
  jpTitle: '大丸梅田店 東エレベーター',
  jpShort: '東エレベーター',
  enTitle: 'Daimaru East Elevator',
  rangeLabel: 'B2F–8F',
  x: 47.2,
  z: 95.0,
  offset: 0,
  levels: [-12, -6, 0, 6, 12, 18, 22, 26],
  numbers: [-2, -1, 1, 2, 3, 6, 7, 8],
  shaft: { yaw: -Math.PI / 2, width: 2.4, depth: 2.4, approach: 1.45, sides: [1, 1, 1, 1, 1, 1, 1, 1] },
  name: { 'zh-CN': '大丸梅田店 东电梯', en: 'Daimaru Umeda East Elevator' },
  stops: [
    { 'zh-CN': '大丸 B2F · ヤマダストアー大阪梅田店', en: 'Daimaru B2F · Yamada Store Osaka Umeda' },
    { 'zh-CN': '大丸 B1F · 美食天堂 / 星巴克臻选', en: 'Daimaru B1F · Gochiso Paradise & Starbucks Reserve' },
    { 'zh-CN': '大丸 1F · 东区精品配饰 / 劳力士', en: 'Daimaru 1F · East Accessories & Watch Salon' },
    { 'zh-CN': '大丸 2F · 化妆品大厅东侧', en: 'Daimaru 2F · Cosmetics Grand Hall East' },
    { 'zh-CN': '大丸 3F · 免税柜台 / 珠宝精品', en: 'Daimaru 3F · Tax-Free Counter & Fine Jewelry' },
    { 'zh-CN': '大丸 6F · 女士时尚 / EXPO 2025 / HARBS', en: 'Daimaru 6F · Ladies · EXPO 2025 · HARBS' },
    { 'zh-CN': '大丸 7F · 艺术画廊 / 包袋 / 卡卡奥桑帕卡', en: 'Daimaru 7F · Art Gallery · Bags · Cacao Sampaka' },
    { 'zh-CN': '大丸 8F · 男装 / 高尔夫 / 户外 / 兰馆', en: "Daimaru 8F · Men's · Golf · Outdoor · Rankan" },
  ],
}

// 2. Daimaru South Extension Bank (#31-33)
//    Shaft AABB: x in [-19.55, -17.35], z in [104.07, 106.43].
//    Through-car: B1F, 3F & 6F–8F open North (-Z) -> (-18.45, 102.62);
//                 1F & 2F open South (+Z) -> (-18.45, 107.88).
//    Absent on B2F per official Daimaru Umeda floor map.
export const daimaruSouthExtLift: DaimaruInteriorLift = {
  id: 'daimaruSouthExt',
  jpTitle: '大丸梅田店 南エレベーター',
  jpShort: '南エレベーター',
  enTitle: 'Daimaru South Elevator',
  rangeLabel: 'B1F–8F',
  x: -18.45,
  z: 105.25,
  offset: 0,
  levels: [-6, 0, 6, 12, 18, 22, 26],
  numbers: [-1, 1, 2, 3, 6, 7, 8],
  shaft: { yaw: 0, width: 2.2, depth: 2.36, approach: 1.45, sides: [-1, 1, 1, -1, -1, -1, -1] },
  name: { 'zh-CN': '大丸梅田店 南电梯', en: 'Daimaru Umeda South Elevator' },
  stops: [
    { 'zh-CN': '大丸 B1F · 西侧和洋果子大厅', en: 'Daimaru B1F · West Sweets Hall' },
    { 'zh-CN': '大丸 1F · 南门广场 / 阪神侧出口', en: 'Daimaru 1F · South Gate Plaza' },
    { 'zh-CN': '大丸 2F · 化妆品 / 南侧连廊', en: 'Daimaru 2F · Cosmetics & South Terrace' },
    { 'zh-CN': '大丸 3F · 南侧扩建馆 / 国际精品', en: 'Daimaru 3F · South Expansion Wing & Luxury Boutiques' },
    { 'zh-CN': '大丸 6F · 女士时尚 / EXPO 2025 / HARBS', en: 'Daimaru 6F · Ladies · EXPO 2025 · HARBS' },
    { 'zh-CN': '大丸 7F · 艺术画廊 / 包袋 / 卡卡奥桑帕卡', en: 'Daimaru 7F · Art Gallery · Bags · Cacao Sampaka' },
    { 'zh-CN': '大丸 8F · 男装 / 高尔夫 / 户外 / 兰馆', en: "Daimaru 8F · Men's · Golf · Outdoor · Rankan" },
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
// 3F: 17.14 (5.14 clear), 6F: 21.62 (3.62 clear), 7F: 25.62 (3.62 clear), 8F: 29.66 (3.66 clear).
export function daimaruLiftShaftHeight(y: number): number {
  if (y === -12) return 3.6
  if (y === -6) return 3.68
  if (y === 0) return 4.82
  if (y === 6) return 4.86
  if (y === 12) return 5.1
  if (y === 18) return 3.58
  if (y === 22) return 3.58
  if (y === 26) return 3.62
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
      '大丸梅田店 8F 东侧（高尔夫户外区与东南曲面玻璃观景廊旁）的馆内电梯厅，可无障碍往返 B2F–3F 与 6F–8F（4F・5F 改装中不停靠）。',
      '8F east elevator lobby beside the Golf and Outdoor zone and the SE curved glass panoramic gallery, serving B2F-3F and 6F-8F (4F and 5F under renovation).',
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
      '大丸梅田店 8F 南侧扩建馆（男鞋男装区与西南咖啡沙龙兰馆廊道旁）的贯通式南电梯厅（本层朝北开门），可无障碍往返 B1F–3F 与 6F–8F。',
      "8F north-facing lobby of the Daimaru South through-car elevator beside Men's Shoes and the SW Coffee Salon Rankan corridor, serving B1F-3F and 6F-8F.",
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
