import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// ============================================================================
// Pure-Node Layout Specification for the 3 North Gate Interior Wing Lift Banks
// (LUCUA 1100 うめきた側, LUCUA 1100 アトリウム側, LUCUA 東館 アトリウム側).
//
// Strictly preserves PR #17 B2F / B1F locked boundaries (starts at 1F/2F),
// clears all existing 1F/2F fixtures, shop obstacles, colonnade piers, and
// crowd lanes, and stays cleanly inside the Phase 1 interior wing envelopes:
//   - LUCUA 1100: x ∈ [-119.0, -27.2], z ∈ [-103.2, -58.6] (3F–4F) / [-103.2, -52.2] (5F–6F)
//   - LUCUA East: NW x ∈ [20.2, 40.6], z ∈ [-103.2, -65.4] (3F–4F) / [-103.2, -52.2] (5F–6F)
//                 Main x ∈ [40.6, 115.8], z ∈ [-82.6, -58.6] (3F–4F) / [-82.6, -52.2] (5F–6F)
// ZERO Three.js / core/art.ts imports so tools/bake.mjs loads this directly.
// ============================================================================

export type LucuaInteriorLift = LiftBank & {
  readonly id: 'lucua1100Umekita' | 'lucua1100Atrium' | 'lucuaEastAtrium'
  readonly wing: 'lucua1100' | 'lucuaEast'
  readonly jpTitle: string
  readonly enTitle: string
  readonly rangeLabel: string
  readonly shaft: NonNullable<LiftBank['shaft']>
}

// 1. LUCUA 1100 Umekita-side Elevator Bank (うめきた側 · Hitachi)
//    Stops 2F–6F (skips 1F just like the real Hitachi bank; Phase 2 extends to 7F–10F).
//    Shaft box: x ∈ [-89.9, -87.1], z ∈ [-97.0, -94.0]; opens South (+Z) at z = -94.0
//    (flush south of 2F northWestCosmetics z1 = -97.0, 4.5 m north of 2F z=-88 lane).
export const lucua1100UmekitaLift: LucuaInteriorLift = {
  id: 'lucua1100Umekita',
  wing: 'lucua1100',
  jpTitle: 'ルクア イーレ うめきた側エレベーター',
  enTitle: 'LUCUA 1100 Umekita-side Lift',
  rangeLabel: '2F–6F',
  x: -88.5,
  z: -95.5,
  offset: 0,
  levels: [6, 12, 15, 18, 22],
  numbers: [2, 3, 4, 5, 6],
  shaft: { yaw: 0, width: 2.8, depth: 3.0, approach: 1.5, sides: [1, 1, 1, 1, 1] },
  name: { 'zh-CN': 'LUCUA 1100 梅北侧电梯', en: 'LUCUA 1100 Umekita-side Lift' },
  stops: [
    { 'zh-CN': 'LUCUA 1100 2F · 伊势丹美妆与市集', en: 'LUCUA 1100 2F · isetan Cosmetics & Urban Market' },
    { 'zh-CN': 'LUCUA 1100 3F · 西侧服饰与美妆', en: 'LUCUA 1100 3F · West Fashion & Beauty' },
    { 'zh-CN': 'LUCUA 1100 4F · isetan Closet', en: 'LUCUA 1100 4F · isetan Closet' },
    { 'zh-CN': 'LUCUA 1100 5F · 休闲服饰与咖啡', en: 'LUCUA 1100 5F · Casual Fashion & Cafes' },
    { 'zh-CN': 'LUCUA 1100 6F · LUCUA OUTDOOR', en: 'LUCUA 1100 6F · LUCUA OUTDOOR from ALBi' },
  ],
}

// 2. LUCUA 1100 Atrium-side Elevator Bank (アトリウム側 · Toshiba)
//    Stops 1F–6F (Phase 2 extends to 7F–10F).
//    Shaft box: x ∈ [-30.5, -27.5], z ∈ [-80.9, -78.1]; opens West (-X) at x = -30.5
//    (clears 1F z=-77 colonnade pillars, 1F z=-85 lane, 2F [-29,-73..-70] equipment,
//    and 2F Atrium stair [-24.8,-20.7] cleanly).
export const lucua1100AtriumLift: LucuaInteriorLift = {
  id: 'lucua1100Atrium',
  wing: 'lucua1100',
  jpTitle: 'ルクア イーレ アトリウム側エレベーター',
  enTitle: 'LUCUA 1100 Atrium-side Lift',
  rangeLabel: '1F–6F',
  x: -29.0,
  z: -79.5,
  offset: 0,
  levels: [0, 6, 12, 15, 18, 22],
  numbers: [1, 2, 3, 4, 5, 6],
  shaft: { yaw: -Math.PI / 2, width: 2.8, depth: 3.0, approach: 1.5, sides: [1, 1, 1, 1, 1, 1] },
  name: { 'zh-CN': 'LUCUA 1100 中庭侧电梯', en: 'LUCUA 1100 Atrium-side Lift' },
  stops: [
    { 'zh-CN': 'LUCUA 1100 1F · 伊势丹精选', en: 'LUCUA 1100 1F · isetan Seasonal Selection' },
    { 'zh-CN': 'LUCUA 1100 2F · 中庭广场西侧', en: 'LUCUA 1100 2F · Atrium Plaza West' },
    { 'zh-CN': 'LUCUA 1100 3F · @cosme OSAKA', en: 'LUCUA 1100 3F · @cosme OSAKA' },
    { 'zh-CN': 'LUCUA 1100 4F · isetan Accessories', en: 'LUCUA 1100 4F · isetan Accessories' },
    { 'zh-CN': 'LUCUA 1100 5F · Disney Store / 时空广场', en: 'LUCUA 1100 5F · Disney Store & Toki Plaza' },
    { 'zh-CN': 'LUCUA 1100 6F · LUCUA OUTDOOR', en: 'LUCUA 1100 6F · LUCUA OUTDOOR from ALBi' },
  ],
}

// 3. LUCUA East Atrium-side Elevator Bank (アトリウム側 · Mitsubishi)
//    Stops 2F–6F (serves 4F & 6F skipped by atriumLift; Phase 2 extends to 7F–10F).
//    Shaft box: x ∈ [24.7, 27.7], z ∈ [-85.0, -82.1]; opens West (-X) at x = 24.7
//    (clears 2F lucuaFacing z0=-82.03, 2F z=-88 lane, and aligns into NW Lobe on 3F–6F
//    and the open cross-aisle on 10F).
export const lucuaEastAtriumLift: LucuaInteriorLift = {
  id: 'lucuaEastAtrium',
  wing: 'lucuaEast',
  jpTitle: 'ルクア アトリウム側エレベーター',
  enTitle: 'LUCUA East Atrium-side Lift',
  rangeLabel: '2F–6F',
  x: 26.2,
  z: -83.55,
  offset: 0,
  levels: [6, 12, 15, 18, 22],
  numbers: [2, 3, 4, 5, 6],
  shaft: { yaw: -Math.PI / 2, width: 2.9, depth: 3.0, approach: 1.5, sides: [1, 1, 1, 1, 1] },
  name: { 'zh-CN': 'LUCUA 东馆中庭侧电梯', en: 'LUCUA East Atrium-side Lift' },
  stops: [
    { 'zh-CN': 'LUCUA 东馆 2F · 中庭广场东侧', en: 'LUCUA East 2F · Atrium Plaza East' },
    { 'zh-CN': 'LUCUA 东馆 3F · BEAMS / 精品服饰', en: 'LUCUA East 3F · BEAMS & Select Shops' },
    { 'zh-CN': 'LUCUA 东馆 4F · TOMORROWLAND', en: 'LUCUA East 4F · TOMORROWLAND' },
    { 'zh-CN': 'LUCUA 东馆 5F · 潮流服饰 / 时空广场', en: 'LUCUA East 5F · Fashion & Toki Plaza' },
    { 'zh-CN': 'LUCUA 东馆 6F · PLAZA / 生活杂货', en: 'LUCUA East 6F · PLAZA & Lifestyle' },
  ],
}

export const lucuaInteriorLifts: readonly LucuaInteriorLift[] = [
  lucua1100UmekitaLift,
  lucua1100AtriumLift,
  lucuaEastAtriumLift,
] as const

// Exported exact shaft AABBs and landing clear aprons so LUCUA 1100 & LUCUA East
// floor layouts align to the millimeter with zero collision overlap.
export const LUCUA_INTERIOR_LIFT_BOXES = {
  lucua1100Umekita: {
    shaft: { x0: -89.9, x1: -87.1, z0: -97.0, z1: -94.0 },
    landingApron: { x0: -90.4, x1: -86.6, z0: -94.0, z1: -91.0 },
    landing: { x: -88.5, z: -92.5 },
  },
  lucua1100Atrium: {
    shaft: { x0: -30.5, x1: -27.5, z0: -80.9, z1: -78.1 },
    landingApron: { x0: -33.5, x1: -30.5, z0: -81.4, z1: -77.6 },
    landing: { x: -32.0, z: -79.5 },
  },
  lucuaEastAtrium: {
    shaft: { x0: 24.7, x1: 27.7, z0: -85.0, z1: -82.1 },
    landingApron: { x0: 21.7, x1: 24.7, z0: -85.4, z1: -81.7 },
    landing: { x: 23.2, z: -83.55 },
  },
} as const

export function lucuaLiftShaftHeight(y: number): number {
  if (y === 0) return 5.08
  if (y === 6) return 4.96
  if (y === 12 || y === 15) return 2.74
  if (y === 18) return 3.56
  return 3.24
}

export const lucuaInteriorLiftsPlan = floorplan()
const g = lucuaInteriorLiftsPlan.at()

for (const lift of lucuaInteriorLifts) {
  for (const y of lift.levels) {
    g.block(
      y,
      lift.x,
      lift.z,
      lift.shaft.width,
      lift.shaft.depth,
      lift.shaft.yaw,
      lucuaLiftShaftHeight(y),
    )
  }
}

const stopCopy: Record<
  LucuaInteriorLift['id'],
  Record<number, [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]>
> = {
  lucua1100Umekita: {
    6: [
      'lucua1100UmekitaLift2',
      'LUCUA 1100 梅北侧电梯 2F',
      'LUCUA 1100 Umekita Lift · 2F',
      'ルクア イーレ うめきた側エレベーター 2F',
      'LUCUA 1100 二层北侧（伊势丹美妆区旁）的梅北侧电梯厅，可无障碍直达 3F–6F 各零售层（不停靠 1F）。',
      '2F Umekita-side elevator lobby along the north cosmetics aisle of LUCUA 1100, providing step-free service across 2F-6F (bypasses 1F).',
    ],
    12: [
      'lucua1100UmekitaLift3',
      'LUCUA 1100 梅北侧电梯 3F',
      'LUCUA 1100 Umekita Lift · 3F',
      'ルクア イーレ うめきた側エレベーター 3F',
      'LUCUA 1100 三层西北角梅北侧电梯厅，毗邻 CA4LA 与西侧精品廊道，直通 2F 及 4F–6F。',
      '3F northwest Umekita-side elevator lobby inside LUCUA 1100 near CA4LA and the west boutiques, serving 2F-6F.',
    ],
    15: [
      'lucua1100UmekitaLift4',
      'LUCUA 1100 梅北侧电梯 4F',
      'LUCUA 1100 Umekita Lift · 4F',
      'ルクア イーレ うめきた側エレベーター 4F',
      'LUCUA 1100 四层西北角梅北侧电梯厅，毗邻 isetan Closet 与甜品咖啡区，直通 2F–6F。',
      '4F northwest Umekita-side elevator lobby inside LUCUA 1100 beside isetan Closet and cafes, serving 2F-6F.',
    ],
    18: [
      'lucua1100UmekitaLift5',
      'LUCUA 1100 梅北侧电梯 5F',
      'LUCUA 1100 Umekita Lift · 5F',
      'ルクア イーレ うめきた側エレベーター 5F',
      'LUCUA 1100 五层西北角梅北侧电梯厅，临近 JINS、JOURNAL STANDARD relume 与咖啡座，直通 2F–6F。',
      '5F northwest Umekita-side elevator lobby in LUCUA 1100 near JINS and JOURNAL STANDARD relume, serving 2F-6F.',
    ],
    22: [
      'lucua1100UmekitaLift6',
      'LUCUA 1100 梅北侧电梯 6F',
      'LUCUA 1100 Umekita Lift · 6F',
      'ルクア イーレ うめきた側エレベーター 6F',
      'LUCUA 1100 六层 LUCUA OUTDOOR from ALBi 西北角梅北侧电梯厅，紧邻 Snow Peak 与 KEEN，直通 2F–6F。',
      '6F northwest Umekita-side elevator lobby in LUCUA OUTDOOR from ALBi beside Snow Peak and KEEN, serving 2F-6F.',
    ],
  },
  lucua1100Atrium: {
    0: [
      'lucua1100AtriumLift1',
      'LUCUA 1100 中庭侧电梯 1F',
      'LUCUA 1100 Atrium Lift · 1F',
      'ルクア イーレ アトリウム側エレベーター 1F',
      'LUCUA 1100 一层东端（中央北口西侧、isetan Seasonal Selection 旁）的中庭侧电梯厅，可无障碍直达 2F–6F。',
      '1F Atrium-side elevator lobby at the east end of LUCUA 1100 beside isetan Seasonal Selection, serving 1F-6F.',
    ],
    6: [
      'lucua1100AtriumLift2',
      'LUCUA 1100 中庭侧电梯 2F',
      'LUCUA 1100 Atrium Lift · 2F',
      'ルクア イーレ アトリウム側エレベーター 2F',
      'LUCUA 1100 二层东侧（紧邻中庭广场与自动扶梯）的中庭侧电梯厅，无障碍直达 1F 及 3F–6F。',
      '2F Atrium-side elevator lobby on the east edge of LUCUA 1100 beside Atrium Plaza, serving 1F-6F.',
    ],
    12: [
      'lucua1100AtriumLift3',
      'LUCUA 1100 中庭侧电梯 3F',
      'LUCUA 1100 Atrium Lift · 3F',
      'ルクア イーレ アトリウム側エレベーター 3F',
      'LUCUA 1100 三层东侧中庭电梯厅，紧邻 @cosme OSAKA 旗舰店与 3F 连络桥入口，直达 1F–6F。',
      '3F Atrium-side elevator lobby inside LUCUA 1100 right beside @cosme OSAKA and the 3F Bridge entrance, serving 1F-6F.',
    ],
    15: [
      'lucua1100AtriumLift4',
      'LUCUA 1100 中庭侧电梯 4F',
      'LUCUA 1100 Atrium Lift · 4F',
      'ルクア イーレ アトリウム側エレベーター 4F',
      'LUCUA 1100 四层东侧中庭电梯厅，直通 isetan Accessories 与四层中庭景廊，服务 1F–6F。',
      '4F Atrium-side elevator lobby inside LUCUA 1100 next to isetan Accessories, serving 1F-6F.',
    ],
    18: [
      'lucua1100AtriumLift5',
      'LUCUA 1100 中庭侧电梯 5F',
      'LUCUA 1100 Atrium Lift · 5F',
      'ルクア イーレ アトリウム側エレベーター 5F',
      'LUCUA 1100 五层东侧中庭电梯厅，邻近时空广场 5F 入口与 Disney Store，无障碍直达 1F–6F。',
      '5F Atrium-side elevator lobby inside LUCUA 1100 near the Toki-no-Hiroba entrance and Disney Store, serving 1F-6F.',
    ],
    22: [
      'lucua1100AtriumLift6',
      'LUCUA 1100 中庭侧电梯 6F',
      'LUCUA 1100 Atrium Lift · 6F',
      'ルクア イーレ アトリウム側エレベーター 6F',
      'LUCUA 1100 六层东侧中庭电梯厅，毗邻 mont-bell 与 OSHMANS 户外区，无障碍直达 1F–6F。',
      '6F Atrium-side elevator lobby inside LUCUA 1100 beside mont-bell and OSHMANS, serving 1F-6F.',
    ],
  },
  lucuaEastAtrium: {
    6: [
      'lucuaEastAtriumLift2',
      'LUCUA 东馆中庭侧电梯 2F',
      'LUCUA East Atrium Lift · 2F',
      'ルクア アトリウム側エレベーター 2F',
      'LUCUA 东馆二层西北角（lululemon 与中庭广场东侧）的馆内电梯厅，可无障碍直达 3F–6F（含 4F 与 6F）。',
      '2F Atrium-side elevator lobby in the northwest lobe of LUCUA East near lululemon and Atrium Plaza, serving 2F-6F including 4F and 6F.',
    ],
    12: [
      'lucuaEastAtriumLift3',
      'LUCUA 东馆中庭侧电梯 3F',
      'LUCUA East Atrium Lift · 3F',
      'ルクア アトリウム側エレベーター 3F',
      'LUCUA 东馆三层西北角（BEAMS 旁）的中庭侧电梯厅，可无障碍直达 2F 及 4F–6F。',
      '3F Atrium-side elevator lobby in the northwest lobe of LUCUA East beside BEAMS, serving 2F-6F.',
    ],
    15: [
      'lucuaEastAtriumLift4',
      'LUCUA 东馆中庭侧电梯 4F',
      'LUCUA East Atrium Lift · 4F',
      'ルクア アトリウム側エレベーター 4F',
      'LUCUA 东馆四层西北角（TOMORROWLAND 旁）的中庭侧电梯厅，服务 2F–6F。',
      '4F Atrium-side elevator lobby in the northwest lobe of LUCUA East beside TOMORROWLAND, serving 2F-6F.',
    ],
    18: [
      'lucuaEastAtriumLift5',
      'LUCUA 东馆中庭侧电梯 5F',
      'LUCUA East Atrium Lift · 5F',
      'ルクア アトリウム側エレベーター 5F',
      'LUCUA 东馆五层西北角中庭侧电梯厅，紧邻时空广场 5F 东侧入口，服务 2F–6F。',
      '5F Atrium-side elevator lobby in the northwest lobe of LUCUA East near the Toki-no-Hiroba entrance, serving 2F-6F.',
    ],
    22: [
      'lucuaEastAtriumLift6',
      'LUCUA 东馆中庭侧电梯 6F',
      'LUCUA East Atrium Lift · 6F',
      'ルクア アトリウム側エレベーター 6F',
      'LUCUA 东馆六层西北角中庭侧电梯厅，毗邻 PLAZA 与 SANRIO HOUSE，无障碍直达 2F–6F。',
      '6F Atrium-side elevator lobby in the northwest lobe of LUCUA East beside PLAZA and SANRIO HOUSE, serving 2F-6F.',
    ],
  },
}

for (const lift of lucuaInteriorLifts) {
  for (const y of lift.levels) {
    const p = landing(lift, y)
    const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[lift.id][y]
    const code = liftFloor(lift.numbers[lift.levels.indexOf(y)])
    g.pin(y, p.x, p.z, id, 'rail', zh, en, jp.includes(code) ? jp : `${jp} ${code}`, zhInfo, enInfo)
  }
}
