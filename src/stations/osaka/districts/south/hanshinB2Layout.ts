import {
  localPoint,
  type Area,
  type Lane,
  type Place,
  type Point,
  type Ramp,
  type Rect,
  type Seat,
  type Spawn,
} from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import {
  HANSHIN_B2_EAST_PORTAL,
  HANSHIN_B2_OUTLINE,
  HANSHIN_B2_RAMPS,
  HANSHIN_CEIL_SPECS,
  HANSHIN_CENTRAL_LIFT,
  HANSHIN_LEVELS,
  inBox2D,
  type Box2D,
} from './hanshinUpperCore.ts'

// ============================================================================
// Wave 1 — Hanshin Department Store Umeda Main Store B2F: 阪神バル横丁
//          (Hanshin Bar Yokocho — 2026-12-15 18:18 JST verified floor plan)
//
// Pure Node-safe geometry & gameplay contract (ZERO Three.js / Canvas / DOM).
//
// Architectural Invariants:
//   1. Main slab (HANSHIN_B2_OUTLINE) & NE Gate ① connector (HANSHIN_B2_EAST_PORTAL)
//      strictly use style: 'gallery' (NEVER 'subway') to avoid generic soffit clash.
//   2. Ceiling underside sits at HANSHIN_CEIL_SPECS.B2.ceilY = -7.6 (4.40 m clear),
//      cut cleanly over both HANSHIN_B2_RAMPS paired B2 <-> B1 escalators.
//   3. Zero obstacles inside HANSHIN_CENTRAL_LIFT.clearBox or within 2.5 m of
//      either escalator landing.
//   4. All 22 real 2026 tenants (9 Bar Zone east + 13 Gourmet & Cafe west/center),
//      15 curated searchable pins with disjoint arrival zones, 42 interactive
//      bar/cafe/waiting seats (prefix 'hsB2:', height 0.46–0.50 m, clear open stands),
//      store staff, crowd lanes, and evening meeting points.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

export const HANSHIN_B2_Y = HANSHIN_LEVELS.B2 // -12
export const HANSHIN_B2_CEIL_Y = HANSHIN_CEIL_SPECS.B2.ceilY // -7.6
export const HANSHIN_B2_CLEAR_H = HANSHIN_B2_CEIL_Y - HANSHIN_B2_Y // 4.4

// Exact rectangular bounds matching HANSHIN_B2_OUTLINE ([22.5, 143.5] x [187.2, 237.2])
export const HANSHIN_B2_BOUNDS: Box2D = {
  x0: 22.5,
  x1: 143.5,
  z0: 187.2,
  z1: 237.2,
}

// Gourmet Zone (west, x < 92.8) vs Bar Zone (east, x >= 92.8) split line
export const HANSHIN_B2_ZONE_SPLIT_X = 92.8

// Escalator ceiling cutout wells & 2.5 m+ endpoint clearance envelopes
export type HanshinB2WellSpec = {
  readonly id: string
  readonly fromX: number
  readonly toX: number
  readonly z: number
  readonly w: number
  readonly wellBox: Box2D
  readonly clearBox: Box2D
}

export const hanshinB2EscalatorWells: readonly HanshinB2WellSpec[] = HANSHIN_B2_RAMPS.map((r) => {
  const minX = Math.min(r.x0, r.x1)
  const maxX = Math.max(r.x0, r.x1)
  return {
    id: r.id,
    fromX: r.x0,
    toX: r.x1,
    z: r.z0,
    w: r.w,
    wellBox: {
      x0: minX - 0.35,
      x1: maxX + 0.35,
      z0: r.z0 - r.w - 0.2,
      z1: r.z0 + r.w + 0.2,
    },
    clearBox: {
      x0: minX - 2.6,
      x1: maxX + 2.6,
      z0: r.z0 - r.w - 0.85,
      z1: r.z0 + r.w + 0.85,
    },
  }
})

/** Exact axis-aligned rectangle subtraction (zero-coplanar ceiling cutouts). */
export function subtractB2Rects(base: readonly Box2D[], holes: readonly Box2D[]): Box2D[] {
  let rects: Box2D[] = [...base]
  for (const h of holes) {
    const next: Box2D[] = []
    for (const r of rects) {
      if (h.x1 <= r.x0 + 0.01 || h.x0 >= r.x1 - 0.01 || h.z1 <= r.z0 + 0.01 || h.z0 >= r.z1 - 0.01) {
        next.push(r)
        continue
      }
      const ix0 = Math.max(r.x0, h.x0)
      const ix1 = Math.min(r.x1, h.x1)
      const iz0 = Math.max(r.z0, h.z0)
      const iz1 = Math.min(r.z1, h.z1)
      if (ix0 > r.x0 + 0.02) next.push({ x0: r.x0, x1: ix0, z0: r.z0, z1: r.z1 })
      if (r.x1 > ix1 + 0.02) next.push({ x0: ix1, x1: r.x1, z0: r.z0, z1: r.z1 })
      if (iz0 > r.z0 + 0.02) next.push({ x0: ix0, x1: ix1, z0: r.z0, z1: iz0 })
      if (r.z1 > iz1 + 0.02) next.push({ x0: ix0, x1: ix1, z0: iz1, z1: r.z1 })
    }
    rects = next
  }
  return rects
}

// ----------------------------------------------------------------------------
// 1. Perimeter Walls, Structural Columns & Service Alcoves
// ----------------------------------------------------------------------------
export type HanshinB2Wall = {
  readonly id: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly zone: 'bar' | 'gourmet' | 'portal'
}

export const hanshinB2PerimeterWalls: readonly HanshinB2Wall[] = [
  // Main perimeter walls (inset 0.04 m from slab edges for zero-coplanar joins)
  { id: 'b2WallWest', x0: 22.54, x1: 22.86, z0: 187.56, z1: 236.84, height: HANSHIN_B2_CLEAR_H, zone: 'gourmet' },
  { id: 'b2WallEast', x0: 143.14, x1: 143.46, z0: 187.56, z1: 236.84, height: HANSHIN_B2_CLEAR_H, zone: 'bar' },
  { id: 'b2WallSouthWest', x0: 22.54, x1: HANSHIN_B2_ZONE_SPLIT_X, z0: 236.84, z1: 237.16, height: HANSHIN_B2_CLEAR_H, zone: 'gourmet' },
  { id: 'b2WallSouthEast', x0: HANSHIN_B2_ZONE_SPLIT_X, x1: 143.46, z0: 236.84, z1: 237.16, height: HANSHIN_B2_CLEAR_H, zone: 'bar' },
  { id: 'b2WallNorthWest', x0: 22.54, x1: HANSHIN_B2_ZONE_SPLIT_X, z0: 187.24, z1: 187.56, height: HANSHIN_B2_CLEAR_H, zone: 'gourmet' },
  { id: 'b2WallNorthMid', x0: HANSHIN_B2_ZONE_SPLIT_X, x1: HANSHIN_B2_EAST_PORTAL.x0 + 0.04, z0: 187.24, z1: 187.56, height: HANSHIN_B2_CLEAR_H, zone: 'bar' },
  { id: 'b2WallNorthEast', x0: HANSHIN_B2_EAST_PORTAL.x1 - 0.04, x1: 143.46, z0: 187.24, z1: 187.56, height: HANSHIN_B2_CLEAR_H, zone: 'bar' },
  // NE Gate ① Connector Portal side walls (strictly inside portal slab x in [119.5, 126.5], leaving 6.28 m clear width!)
  { id: 'b2PortalWest', x0: 119.54, x1: 119.86, z0: 178.81, z1: 187.56, height: 4.04, zone: 'portal' },
  { id: 'b2PortalEast', x0: 126.14, x1: 126.46, z0: 178.81, z1: 187.56, height: 4.04, zone: 'portal' },
]

export type HanshinB2Column = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly zone: 'bar' | 'gourmet'
}

export const hanshinB2Columns: readonly HanshinB2Column[] = [
  { id: 'colWest1', x: 40.2, z: 204.2, w: 1.05, d: 1.05, zone: 'gourmet' },
  { id: 'colWest2', x: 58.0, z: 204.2, w: 1.05, d: 1.05, zone: 'gourmet' },
  { id: 'colMid1', x: 89.2, z: 204.2, w: 1.05, d: 1.05, zone: 'gourmet' },
  { id: 'colMid2', x: 89.2, z: 216.6, w: 1.05, d: 1.05, zone: 'gourmet' },
  { id: 'colBar1', x: 115.6, z: 204.2, w: 1.05, d: 1.05, zone: 'bar' },
  { id: 'colBar2', x: 131.0, z: 204.2, w: 1.05, d: 1.05, zone: 'bar' },
]

export type HanshinB2Alcove = {
  readonly id: string
  readonly kind: 'restroom' | 'directory'
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly face: 'N' | 'S' | 'E' | 'W'
}

export const hanshinB2Alcoves: readonly HanshinB2Alcove[] = [
  // Restrooms & Smoking Room between Grill Ron and Central Lift (strictly west of lift clearBox x0 = 100.8)
  {
    id: 'b2Restrooms',
    kind: 'restroom',
    x0: 94.0,
    x1: 99.2,
    z0: 187.56,
    z1: 192.6,
    height: 4.15,
    face: 'S',
  },
  // Illuminated B2F Floor Guide Monolith inside the NE Gate ① entry concourse
  {
    id: 'b2FloorGuide',
    kind: 'directory',
    x0: 129.8,
    x1: 131.0,
    z0: 192.4,
    z1: 194.2,
    height: 2.35,
    face: 'W',
  },
]

// ----------------------------------------------------------------------------
// 2. All 22 Verified 2026 Hanshin Bar Yokocho Shops (9 Bar + 13 Gourmet/Cafe)
// ----------------------------------------------------------------------------
export type HanshinB2ShopStyle =
  | 'barMarbleNeon' // うめさくら — white/veined marble bar + backlit textured wall + glowing sakura neon
  | 'barGalloDiner' // ギャロダイナー — natural stacked fieldstone low wall + white halo marquee + red neon
  | 'barCraftBeer' // CRAFT BEER BASE — warm wood open bar + black iron overhead rack with trailing greenery
  | 'barSpainStone' // ラ クッチャーラ / コメル — natural fieldstone low wall + marble pintxos counter + glass rack
  | 'barIzakayaWood' // ぽんしゅ杉 / CHIKICHIKI — hinoki/oak open bar + warm charcoal noren & iron rack
  | 'barItalianBistro' // スタンドましか — dark iron bistro frame + wine shelf + warm marble counter
  | 'barGyozaNeon' // 溢彩流香 — tiled open gyoza counter + crimson/amber neon accent
  | 'gourmetGrillRon' // グリルロン — dark walnut mullions + embossed reeded glass + red brick inner wall
  | 'gourmetWalnutBrick' // なにわ麺次郎 / インデアンカレー / エペ / 糖朝 — dark walnut & reeded glass + brick wall
  | 'gourmetRedHorai' // 551蓬莱 — signature crimson fascia + walnut glass frame
  | 'gourmetNaturalOak' // 玄三庵 / クラビ — warm oak slats + greenery + textured glass
  | 'gourmetSushiHinoki' // 髭寿司 — pale hinoki counter + deep indigo noren
  | 'cafeStarbucks' // Starbucks — open-island warm walnut cafe bar + forest-green siren signage
  | 'cafeMilkStand' // おこっぺミルクスタンド — bright cream-and-oak open milk-sweets island bar
  | 'cafeMatchaTea' // 茶寮 伊藤園 — matcha green & oak lattice Japanese tea cafe
  | 'cafeParisBakery' // ル・プチメック — jet-black Parisian boulangerie frame + burgundy accent

export type HanshinB2ShopSpec = {
  readonly id: string
  readonly zone: 'bar' | 'gourmet'
  readonly jp: string
  readonly en: string
  readonly categoryJp: string
  readonly categoryEn: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  /** Primary customer frontage direction: 'S' (+Z), 'N' (-Z), 'E' (+X), 'W' (-X). */
  readonly face: 'N' | 'S' | 'E' | 'W'
  readonly island?: boolean
  readonly style: HanshinB2ShopStyle
  readonly bg: string
  readonly fg: string
  readonly accent: string
  readonly height: number
  readonly staffed?: boolean
}

export const hanshinB2Shops: readonly HanshinB2ShopSpec[] = [
  // ==========================================================================
  // EAST: バルゾーン (Bar Zone — 9 Real Tenants)
  // ==========================================================================
  {
    id: 'umesakura',
    zone: 'bar',
    jp: 'うめさくら',
    en: 'UMESAKURA SAKE BAR',
    categoryJp: '季節の和とお酒',
    categoryEn: 'JAPANESE SAKE & SEASONAL BAR',
    x0: 94.4,
    x1: 109.2,
    z0: 200.4,
    z1: 206.8,
    face: 'S',
    island: true,
    style: 'barMarbleNeon',
    bg: '#231f21',
    fg: '#fff6f0',
    accent: '#f09ba8',
    height: 3.1,
    staffed: true,
  },
  {
    id: 'craftBeer',
    zone: 'bar',
    jp: 'CRAFT BEER BASE BRANCH',
    en: 'CRAFT BEER BASE BRANCH',
    categoryJp: 'クラフトビール',
    categoryEn: 'LOCAL OSAKA CRAFT BEER',
    x0: 98.0,
    x1: 109.8,
    z0: 212.8,
    z1: 220.4,
    face: 'S',
    island: true,
    style: 'barCraftBeer',
    bg: '#1c1d1f',
    fg: '#f7f3ea',
    accent: '#d99330',
    height: 3.15,
    staffed: true,
  },
  {
    id: 'ponshuSugi',
    zone: 'bar',
    jp: 'ぽんしゅ杉',
    en: 'PONSHU SUGI',
    categoryJp: '京のおばんざい・日本酒バル',
    categoryEn: 'KYOTO OBANZAI & SAKE BAR',
    x0: 109.8,
    x1: 121.6,
    z0: 212.8,
    z1: 220.4,
    face: 'S',
    island: true,
    style: 'barIzakayaWood',
    bg: '#272c34',
    fg: '#f8f2e4',
    accent: '#cfa462',
    height: 3.15,
    staffed: true,
  },
  {
    id: 'laCuchara',
    zone: 'bar',
    jp: 'ラ クッチャーラ',
    en: 'LA CUCHARA DE DONOSTIA',
    categoryJp: 'スペインバル・ピンチョス',
    categoryEn: 'BASQUE PINTXOS & SPAIN BAR',
    x0: 121.6,
    x1: 133.4,
    z0: 212.8,
    z1: 220.4,
    face: 'N',
    island: true,
    style: 'barSpainStone',
    bg: '#242120',
    fg: '#fff8ec',
    accent: '#d45a36',
    height: 3.15,
    staffed: true,
  },
  {
    id: 'chikichiki',
    zone: 'bar',
    jp: 'CHIKICHIKI',
    en: 'YAKITORI BAR CHIKICHIKI',
    categoryJp: '焼鳥バル チキチキ',
    categoryEn: 'CHARCOAL YAKITORI BAR',
    x0: 137.4,
    x1: 143.14,
    z0: 197.8,
    z1: 220.4,
    face: 'W',
    style: 'barIzakayaWood',
    bg: '#281f1b',
    fg: '#fff6e8',
    accent: '#d87a38',
    height: 4.15,
    staffed: true,
  },
  {
    id: 'galloDiner',
    zone: 'bar',
    jp: 'ギャロダイナー',
    en: 'GALLO DINER',
    categoryJp: '肉バル・アメリカンダイナー',
    categoryEn: 'MEAT BISTRO & DINER BAR',
    x0: 92.8,
    x1: 106.0,
    z0: 227.0,
    z1: 236.84,
    face: 'N',
    style: 'barGalloDiner',
    bg: '#1c191a',
    fg: '#fff6f0',
    accent: '#e03a32',
    height: 4.15,
    staffed: true,
  },
  {
    id: 'standMashika',
    zone: 'bar',
    jp: 'スタンドましか',
    en: 'STAND MASHIKA',
    categoryJp: '酒屋食堂・イタリアンバル',
    categoryEn: 'ITALIAN WINE & BISTRO BAR',
    x0: 106.0,
    x1: 118.4,
    z0: 227.0,
    z1: 236.84,
    face: 'N',
    style: 'barItalianBistro',
    bg: '#1e2724',
    fg: '#f6f2e8',
    accent: '#c8a45c',
    height: 4.15,
    staffed: true,
  },
  {
    id: 'issairyuko',
    zone: 'bar',
    jp: '溢彩流香 餃子小厨',
    en: 'ISSAIRYUKO GYOZA',
    categoryJp: '餃子・中華バル',
    categoryEn: 'ARTISAN GYOZA & CHINESE BAR',
    x0: 118.4,
    x1: 130.8,
    z0: 227.0,
    z1: 236.84,
    face: 'N',
    style: 'barGyozaNeon',
    bg: '#381918',
    fg: '#fff4e2',
    accent: '#e65838',
    height: 4.15,
    staffed: true,
  },
  {
    id: 'comer',
    zone: 'bar',
    jp: 'コメル。ドノスティア',
    en: 'COMER DONOSTIA',
    categoryJp: 'スペインバル・パエリア',
    categoryEn: 'BASQUE RICE & TAPAS BAR',
    x0: 130.8,
    x1: 143.14,
    z0: 227.0,
    z1: 236.84,
    face: 'N',
    style: 'barSpainStone',
    bg: '#2b201c',
    fg: '#fff5e6',
    accent: '#d98a3c',
    height: 4.15,
    staffed: true,
  },

  // ==========================================================================
  // CENTER & WEST: グルメゾーン & カフェ (Gourmet Zone & Cafe — 13 Real Tenants)
  // ==========================================================================
  {
    id: 'menjiro',
    zone: 'gourmet',
    jp: 'なにわ麺次郎・然',
    en: 'NANIWA MENJIRO ZEN',
    categoryJp: 'ラーメン・黄金貝出汁',
    categoryEn: 'OSAKA RAMEN & SHELLFISH BROTH',
    x0: 22.86,
    x1: 35.4,
    z0: 187.56,
    z1: 194.2,
    face: 'S',
    style: 'gourmetWalnutBrick',
    bg: '#2b211b',
    fg: '#fbf3e2',
    accent: '#d4a656',
    height: 4.15,
    staffed: true,
  },
  {
    id: 'indianCurry',
    zone: 'gourmet',
    jp: 'インデアンカレー',
    en: 'INDIAN CURRY',
    categoryJp: '大阪名物カレー',
    categoryEn: 'ICONIC OSAKA SPICY CURRY',
    x0: 35.4,
    x1: 47.9,
    z0: 187.56,
    z1: 194.2,
    face: 'S',
    style: 'gourmetWalnutBrick',
    bg: '#4e2818',
    fg: '#fff6e4',
    accent: '#e09a3a',
    height: 4.15,
    staffed: true,
  },
  {
    id: 'epais',
    zone: 'gourmet',
    jp: '北新地とんかつ エペ',
    en: 'KITASHINCHI TONKATSU EPAIS',
    categoryJp: 'とんかつ・ビブグルマン',
    categoryEn: 'ARTISAN PORK CUTLET',
    x0: 47.9,
    x1: 60.4,
    z0: 187.56,
    z1: 194.2,
    face: 'S',
    style: 'gourmetWalnutBrick',
    bg: '#26211e',
    fg: '#f9f2e4',
    accent: '#c4985a',
    height: 4.15,
    staffed: true,
  },
  {
    id: 'grillRon',
    zone: 'gourmet',
    jp: 'グリルロン',
    en: 'GRILL RON',
    categoryJp: '洋食・ハンバーグ',
    categoryEn: 'CLASSIC OSAKA YOSHOKU GRILL',
    x0: 82.6,
    x1: 94.0,
    z0: 187.56,
    z1: 194.2,
    face: 'S',
    style: 'gourmetGrillRon',
    bg: '#38251a',
    fg: '#fbf2e0',
    accent: '#c8a262',
    height: 4.15,
    staffed: true,
  },
  {
    id: 'starbucks',
    zone: 'gourmet',
    jp: 'スターバックス コーヒー',
    en: 'STARBUCKS COFFEE',
    categoryJp: 'スペシャルティ コーヒーストア',
    categoryEn: 'SPECIALTY COFFEE STORE',
    x0: 62.0,
    x1: 84.0,
    z0: 200.4,
    z1: 206.8,
    face: 'S',
    island: true,
    style: 'cafeStarbucks',
    bg: '#1c3b30',
    fg: '#f7f3ea',
    accent: '#00704a',
    height: 3.1,
    staffed: true,
  },
  {
    id: 'horai551',
    zone: 'gourmet',
    jp: '551蓬莱',
    en: '551 HORAI RESTAURANT',
    categoryJp: 'チャイニーズレストラン',
    categoryEn: 'OSAKA CHINESE RESTAURANT',
    x0: 22.86,
    x1: 34.4,
    z0: 199.6,
    z1: 211.0,
    face: 'E',
    style: 'gourmetRedHorai',
    bg: '#a81c26',
    fg: '#ffffff',
    accent: '#f2cc78',
    height: 4.15,
    staffed: true,
  },
  {
    id: 'genmian',
    zone: 'gourmet',
    jp: '玄三庵',
    en: 'GENMIAN',
    categoryJp: '季節のごはんと野菜食堂',
    categoryEn: 'SEASONAL VEGETABLE DINING',
    x0: 22.86,
    x1: 34.4,
    z0: 211.0,
    z1: 222.0,
    face: 'E',
    style: 'gourmetNaturalOak',
    bg: '#3f352a',
    fg: '#f7f2e6',
    accent: '#86a868',
    height: 4.15,
    staffed: true,
  },
  {
    id: 'okoppeMilk',
    zone: 'gourmet',
    jp: 'おこっぺミルクスタンド',
    en: 'OKOPPE MILK STAND',
    categoryJp: 'オホーツク ミルクスイーツ',
    categoryEn: 'HOKKAIDO SOFT SERVE & MILK CAFE',
    x0: 42.0,
    x1: 54.0,
    z0: 212.8,
    z1: 220.2,
    face: 'N',
    island: true,
    style: 'cafeMilkStand',
    bg: '#f2ece0',
    fg: '#382a20',
    accent: '#c48d46',
    height: 2.95,
    staffed: true,
  },
  {
    id: 'lePetitMec',
    zone: 'gourmet',
    jp: 'ル・プチメック',
    en: 'LE PETIT MEC',
    categoryJp: 'ベーカリーカフェ',
    categoryEn: 'PARISIAN BAKERY CAFE',
    x0: 22.86,
    x1: 38.0,
    z0: 227.0,
    z1: 236.84,
    face: 'N',
    style: 'cafeParisBakery',
    bg: '#17171a',
    fg: '#faf6ee',
    accent: '#b42c32',
    height: 4.15,
    staffed: true,
  },
  {
    id: 'saryoItoEn',
    zone: 'gourmet',
    jp: '茶寮 伊藤園',
    en: 'SARYO ITO EN',
    categoryJp: '和カフェ・抹茶スイーツ',
    categoryEn: 'JAPANESE MATCHA TEA CAFE',
    x0: 38.0,
    x1: 51.0,
    z0: 227.0,
    z1: 236.84,
    face: 'N',
    style: 'cafeMatchaTea',
    bg: '#23422b',
    fg: '#f6f2e4',
    accent: '#a2bf68',
    height: 4.15,
    staffed: true,
  },
  {
    id: 'krabi',
    zone: 'gourmet',
    jp: 'クラビ バイ チェディルアン',
    en: 'KRABI BY CHEDI LUANG',
    categoryJp: 'タイ料理・カフェ',
    categoryEn: 'THAI CUISINE & CAFE',
    x0: 51.0,
    x1: 65.0,
    z0: 227.0,
    z1: 236.84,
    face: 'N',
    style: 'gourmetNaturalOak',
    bg: '#243c36',
    fg: '#f9f2e2',
    accent: '#d6a452',
    height: 4.15,
    staffed: true,
  },
  {
    id: 'sweetDynasty',
    zone: 'gourmet',
    jp: '糖朝',
    en: 'SWEET DYNASTY',
    categoryJp: '飲茶・香港スイーツ',
    categoryEn: 'HONG KONG DIM SUM & DESSERTS',
    x0: 65.0,
    x1: 79.0,
    z0: 227.0,
    z1: 236.84,
    face: 'N',
    style: 'gourmetWalnutBrick',
    bg: '#3f291c',
    fg: '#fbf2df',
    accent: '#e0b356',
    height: 4.15,
    staffed: true,
  },
  {
    id: 'higezushi',
    zone: 'gourmet',
    jp: '髭寿司',
    en: 'HIGEZUSHI',
    categoryJp: '大阪寿司・にぎり',
    categoryEn: 'TRADITIONAL OSAKA SUSHI',
    x0: 79.0,
    x1: 92.8,
    z0: 227.0,
    z1: 236.84,
    face: 'N',
    style: 'gourmetSushiHinoki',
    bg: '#202b3d',
    fg: '#f8f3e8',
    accent: '#d4b472',
    height: 4.15,
    staffed: true,
  },
]

// ----------------------------------------------------------------------------
// 3. Floorplan Registration (Gallery Slabs, Escalators, Collision Solids, Lanes)
// ----------------------------------------------------------------------------
export const hanshinB2Plan = floorplan()
const g = hanshinB2Plan.at()

// 3a. Walkable Slabs — STRICTLY style: 'gallery' (NEVER 'subway'!)
g.polygon(HANSHIN_B2_Y, [...HANSHIN_B2_OUTLINE], 'gallery')
g.floor(
  HANSHIN_B2_Y,
  HANSHIN_B2_EAST_PORTAL.x0,
  HANSHIN_B2_EAST_PORTAL.z0,
  HANSHIN_B2_EAST_PORTAL.x1,
  HANSHIN_B2_EAST_PORTAL.z1,
  'gallery',
)

// 3b. Both Paired B2 <-> B1 Escalators from HANSHIN_B2_RAMPS (moving: true, paired: true)
for (const r of HANSHIN_B2_RAMPS) {
  g.stairs(r.fromY, r.x0, r.z0, r.x1, r.z1, r.w, r.paired ? 'pair' : true, r.toY - r.fromY)
}

// 3c. Collision Solids (perimeter walls, columns, alcoves, and all 22 shop footprints)
for (const w of hanshinB2PerimeterWalls) {
  g.block(HANSHIN_B2_Y, (w.x0 + w.x1) / 2, (w.z0 + w.z1) / 2, w.x1 - w.x0, w.z1 - w.z0, 0, w.height)
}
for (const col of hanshinB2Columns) {
  g.block(HANSHIN_B2_Y, col.x, col.z, col.w, col.d, 0, HANSHIN_B2_CLEAR_H)
}
for (const alc of hanshinB2Alcoves) {
  g.block(HANSHIN_B2_Y, (alc.x0 + alc.x1) / 2, (alc.z0 + alc.z1) / 2, alc.x1 - alc.x0, alc.z1 - alc.z0, 0, alc.height)
}
for (const s of hanshinB2Shops) {
  g.block(HANSHIN_B2_Y, (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.x1 - s.x0, s.z1 - s.z0, 0, s.height)
}

// 3d. Pedestrian Circulation Lanes (centered in wide open corridors, strictly clear of obstacles)
g.lane(HANSHIN_B2_Y, 123.0, 179.0, 123.0, 209.6, 10) // NE Gate ① Portal -> Bar Zone Entry Plaza
g.lane(HANSHIN_B2_Y, 123.0, 190.0, 104.2, 190.0, 6) // Gate ① -> Central Lift B2 Apron
g.lane(HANSHIN_B2_Y, 27.0, 197.2, 92.0, 197.2, 14) // North Gourmet Corridor (Menjiro..Grill Ron)
g.lane(HANSHIN_B2_Y, 37.6, 197.2, 37.6, 224.2, 10) // West Gourmet Spine (551 / Genmian / Gate ②)
g.lane(HANSHIN_B2_Y, 37.6, 209.8, 135.4, 209.8, 22) // Primary East-West Main Boulevard
g.lane(HANSHIN_B2_Y, 27.0, 223.8, 135.4, 223.8, 22) // South Gourmet & Bar Yokocho Alley
g.lane(HANSHIN_B2_Y, 92.0, 197.2, 92.0, 223.8, 8) // Gourmet <-> Bar Transition Cross-Aisle
g.lane(HANSHIN_B2_Y, 58.0, 209.8, 58.0, 223.8, 6) // Central-West Cross Aisle
g.lane(HANSHIN_B2_Y, 135.4, 195.0, 135.4, 223.8, 8) // East Bar Alley (Chikichiki / La Cuchara / Comer)

// ----------------------------------------------------------------------------
// 4. 42 Interactive Seats (ID prefix 'hsB2:', height 0.46–0.50 m, open stands)
// ----------------------------------------------------------------------------
export type HanshinB2SeatStyle = 'barStool' | 'cafeStool' | 'waitStool'

export type HanshinB2SeatMeta = Seat & {
  readonly shopId: string
  readonly style: HanshinB2SeatStyle
}

function makeShopSeat(
  shopId: string,
  index: number,
  x: number,
  z: number,
  yaw: number,
  standX: number,
  standZ: number,
  height: number,
  style: HanshinB2SeatStyle,
): HanshinB2SeatMeta {
  return {
    id: `hsB2:${shopId}:${index}`,
    shopId,
    style,
    x,
    y: HANSHIN_B2_Y,
    z,
    yaw,
    height,
    stand: { x: standX, y: HANSHIN_B2_Y, z: standZ },
  }
}

export const hanshinB2SeatSpecs: readonly HanshinB2SeatMeta[] = [
  // ---- Bar Zone (25 counter stools) ----
  // うめさくら (south marble bar counter, facing -Z north into counter)
  ...[97.6, 100.4, 103.2, 106.0].map((x, i) =>
    makeShopSeat('umesakura', i, x, 206.54, pi, x, 207.42, 0.5, 'barStool'),
  ),
  // CRAFT BEER BASE BRANCH (south wood bar counter, facing -Z north)
  ...[100.6, 103.9, 107.2].map((x, i) =>
    makeShopSeat('craftBeer', i, x, 220.14, pi, x, 221.02, 0.5, 'barStool'),
  ),
  // ぽんしゅ杉 (south sake bar counter, facing -Z north)
  ...[112.4, 115.7, 119.0].map((x, i) =>
    makeShopSeat('ponshuSugi', i, x, 220.14, pi, x, 221.02, 0.49, 'barStool'),
  ),
  // ラ クッチャーラ (north pintxos counter, facing +Z south)
  ...[124.2, 127.5, 130.8].map((x, i) =>
    makeShopSeat('laCuchara', i, x, 213.06, 0, x, 212.18, 0.5, 'barStool'),
  ),
  // CHIKICHIKI (west yakitori bar counter, facing +X east)
  ...[203.0, 208.5, 214.0].map((z, i) =>
    makeShopSeat('chikichiki', i, 137.66, z, halfPi, 136.78, z, 0.5, 'barStool'),
  ),
  // ギャロダイナー (north marble diner bar, facing +Z south)
  ...[96.0, 99.4, 102.8].map((x, i) =>
    makeShopSeat('galloDiner', i, x, 227.26, 0, x, 226.38, 0.5, 'barStool'),
  ),
  // スタンドましか (north Italian wine bar, facing +Z south)
  ...[110.2, 114.2].map((x, i) =>
    makeShopSeat('standMashika', i, x, 227.26, 0, x, 226.38, 0.5, 'barStool'),
  ),
  // 溢彩流香 餃子小厨 (north gyoza counter, facing +Z south)
  ...[122.6, 126.6].map((x, i) =>
    makeShopSeat('issairyuko', i, x, 227.26, 0, x, 226.38, 0.49, 'barStool'),
  ),
  // コメル。ドノスティア (north tapas counter, facing +Z south)
  ...[134.8, 138.8].map((x, i) =>
    makeShopSeat('comer', i, x, 227.26, 0, x, 226.38, 0.5, 'barStool'),
  ),

  // ---- Gourmet Zone & Cafe (17 cafe stools & iconic corridor waiting stools) ----
  // スターバックス コーヒー (south island coffee bar, facing -Z north)
  ...[66.0, 70.6, 75.2, 79.8].map((x, i) =>
    makeShopSeat('starbucks', i, x, 206.54, pi, x, 207.42, 0.48, 'cafeStool'),
  ),
  // グリルロン (iconic round walnut waiting stools outside reeded glass, facing +Z south into corridor)
  ...[85.4, 88.3, 91.2].map((x, i) =>
    makeShopSeat('grillRon', i, x, 193.94, 0, x, 194.82, 0.46, 'waitStool'),
  ),
  // なにわ麺次郎・然 (corridor waiting stools facing +Z south)
  ...[27.0, 31.0].map((x, i) =>
    makeShopSeat('menjiro', i, x, 193.94, 0, x, 194.82, 0.46, 'waitStool'),
  ),
  // インデアンカレー (corridor waiting stools facing +Z south)
  ...[39.6, 43.6].map((x, i) =>
    makeShopSeat('indianCurry', i, x, 193.94, 0, x, 194.82, 0.47, 'waitStool'),
  ),
  // おこっぺミルクスタンド (north milk-sweets counter stools facing +Z south)
  ...[46.0, 50.0].map((x, i) =>
    makeShopSeat('okoppeMilk', i, x, 213.06, 0, x, 212.18, 0.48, 'cafeStool'),
  ),
  // 茶寮 伊藤園 (north matcha cafe counter stools facing +Z south)
  ...[42.5, 46.5].map((x, i) =>
    makeShopSeat('saryoItoEn', i, x, 227.26, 0, x, 226.38, 0.47, 'cafeStool'),
  ),
  // ル・プチメック (north Parisian bakery cafe counter stools facing +Z south)
  ...[28.4, 32.8].map((x, i) =>
    makeShopSeat('lePetitMec', i, x, 227.26, 0, x, 226.38, 0.47, 'cafeStool'),
  ),
]

export const hanshinB2Seats: Seat[] = hanshinB2SeatSpecs.map(({ shopId: _s, style: _t, ...seat }) => seat)

// ----------------------------------------------------------------------------
// 5. 15 Searchable Destination Pins (Disjoint Arrival Boxes, ZERO CJK in en)
// ----------------------------------------------------------------------------
const arrivalBox = (x0: number, x1: number, z0: number, z1: number): Rect => ({
  x0,
  x1,
  z0,
  z1,
  y: HANSHIN_B2_Y,
})

g.pin(
  HANSHIN_B2_Y,
  115.0,
  209.6,
  'hanshinBarYokocho',
  'mall',
  '阪神百货 B2F 阪神酒吧横丁',
  'Hanshin B2F Bar Yokocho',
  '阪神梅田本店 B2F 阪神バル横丁',
  '阪神梅田本店地下二层的美食酒吧街，东侧汇集 9 家开放式人气小酒馆，中西侧分布 13 家大阪名店餐厅与咖啡烘焙馆，经东北 ① 口直连阪神大阪梅田站东改札。',
  'Underground dining and bar district on Hanshin Umeda B2F pairing nine open-counter bars in the east Bar Zone with thirteen Osaka restaurants and cafes in the Gourmet Zone, linked directly to Hanshin East Gate.',
  {
    aliases: ['阪神バル横丁', '阪神酒吧横丁', 'Bar Yokocho', 'バル横丁', '阪神B2', '阪神B2F'],
  },
)

g.pin(
  HANSHIN_B2_Y,
  123.0,
  185.0,
  'hanshinB2EastGateLink',
  'mall',
  '阪神酒吧横丁 · 阪神东改札连廊①',
  'Hanshin Bar Yokocho · East Gate Link 1',
  '阪神バル横丁 ①口（阪神電車 東改札直結）',
  '连接阪神大阪梅田站 B2 东改札大厅与阪神酒吧横丁的同层直通出入口，无需过闸即可步入东侧酒吧区与中央电梯厅。',
  'Direct B2F public connector linking the Hanshin Osaka-Umeda Station East Gate concourse into the Bar Zone and central elevator hall with zero fare gates.',
  {
    arrival: [arrivalBox(120.2, 125.8, 181.0, 188.5)],
    aliases: ['阪神バル横丁 ①口', '阪神东改札直连', 'Hanshin B2 Link', '東改札連絡口'],
  },
)

g.pin(
  HANSHIN_B2_Y,
  123.0,
  203.0,
  'hanshinB2BarZone',
  'mall',
  '阪神酒吧横丁 · 酒吧区',
  'Hanshin B2F Bar Zone',
  '阪神バル横丁 バルゾーン',
  '裸露工业风吊顶配毛石矮墙、黑铁挂架绿植与大理石吧台的微醺街区，集合梅樱和酒、CRAFT BEER BASE、ぽんしゅ杉、拉库查拉、CHIKICHIKI 与 Gallo Diner 等 9 家小酒馆。',
  'Exposed-ceiling bar quarter styled with fieldstone walls, iron plant racks and marble counters, gathering nine venues including Umesakura, Craft Beer Base, Ponshu Sugi, La Cuchara, Chikichiki and Gallo Diner.',
  {
    arrival: [arrivalBox(118.0, 129.0, 199.0, 207.0)],
    aliases: ['バルゾーン', 'Bar Zone', '酒吧区', 'CHIKICHIKI', 'ぽんしゅ杉', 'ラ クッチャーラ', 'コメル', 'スタンドましか'],
  },
)

g.pin(
  HANSHIN_B2_Y,
  58.0,
  209.8,
  'hanshinB2GourmetZone',
  'mall',
  '阪神酒吧横丁 · 美食区',
  'Hanshin B2F Gourmet Zone',
  '阪神バル横丁 グルメゾーン',
  '深胡桃木框压花玻璃与红砖内装的美食名店区，汇集浪花面次郎、Indian Curry、北新地炸猪排 Epais、Grill Ron、551蓬莱、玄三庵、糖朝与髭寿司。',
  'Walnut-framed, reeded-glass restaurant district housing Naniwa Menjiro Zen, Indian Curry, Tonkatsu Epais, Grill Ron, 551 Horai, Genmian, Krabi, Sweet Dynasty and Higezushi.',
  {
    arrival: [arrivalBox(54.8, 61.5, 207.2, 212.2)],
    aliases: ['グルメゾーン', 'Gourmet Zone', '美食区', '玄三庵', 'クラビ', '糖朝', '髭寿司', '茶寮 伊藤園', 'おこっぺミルクスタンド'],
  },
)

g.pin(
  HANSHIN_B2_Y,
  101.8,
  209.4,
  'hanshinB2Umesakura',
  'mall',
  '梅樱和酒 · 阪神 B2F',
  'Umesakura Sake Bar · Hanshin B2F',
  '季節の和とお酒 うめさくら',
  '酒吧区西北角标志性大理石长吧台和食酒馆，背光水波墙面与暖白樱花霓虹灯牌相映。',
  'Signature Japanese sake and seasonal small-plates bar anchored by a long veined-marble counter, backlit textured wall and glowing sakura neon.',
  {
    arrival: [arrivalBox(95.0, 109.0, 207.2, 212.2)],
    aliases: ['うめさくら', '季節の和とお酒 うめさくら', 'Umesakura', '梅樱'],
  },
)

g.pin(
  HANSHIN_B2_Y,
  103.9,
  222.2,
  'hanshinB2CraftBeer',
  'mall',
  'CRAFT BEER BASE · 阪神 B2F',
  'CRAFT BEER BASE BRANCH · Hanshin B2F',
  'クラフトビア ベースブランチ',
  '大阪本土精酿品牌直营酒吧，原木开放吧台上方悬吊黑铁酒架与垂挂绿植。',
  'Osaka local craft brewery taproom with an open timber bar counter beneath black-iron bottle racks and trailing greenery.',
  {
    arrival: [arrivalBox(98.5, 109.2, 220.8, 223.8)],
    aliases: ['CRAFT BEER BASE', 'クラフトビア ベースブランチ', '精酿啤酒'],
  },
)

g.pin(
  HANSHIN_B2_Y,
  99.4,
  225.4,
  'hanshinB2GalloDiner',
  'mall',
  'Gallo Diner 肉吧 · 阪神 B2F',
  'Gallo Diner · Hanshin B2F',
  '肉バル ギャロダイナー',
  '神户人气肉吧打造的美式复古餐厅酒吧，毛石矮墙、环形发光英文标语灯箱与红霓虹极为醒目。',
  'Kobe meat bistro and retro American diner bar marked by stacked fieldstone dwarf walls, an illuminated circular marquee and red neon.',
  {
    arrival: [arrivalBox(93.5, 105.5, 224.2, 226.7)],
    aliases: ['ギャロダイナー', 'GALLO DINER', 'Gallo Diner', '肉バル'],
  },
)

g.pin(
  HANSHIN_B2_Y,
  124.6,
  225.4,
  'hanshinB2Issairyuko',
  'mall',
  '溢彩流香 饺子小厨 · 阪神 B2F',
  'Issairyuko Gyoza · Hanshin B2F',
  '溢彩流香 餃子小厨',
  '大阪预约困难名店「溢彩流香」在阪神酒吧横丁开设的现包水晶饺与中华小酒馆。',
  'Casual gyoza and Chinese bar offshoot of Osaka cult favorite Issairyuko serving handmade dumplings at an open tiled counter.',
  {
    arrival: [arrivalBox(119.0, 130.2, 224.2, 226.7)],
    aliases: ['溢彩流香', '餃子小厨', 'Issairyuko', '饺子小厨'],
  },
)

g.pin(
  HANSHIN_B2_Y,
  29.2,
  196.4,
  'hanshinB2Menjiro',
  'mall',
  '浪花面次郎・然 · 阪神 B2F',
  'Naniwa Menjiro Zen · Hanshin B2F',
  'なにわ麺次郎・然',
  '大阪人气黄金贝出汁拉面名店，胡桃木格栅玻璃立面配走廊候位木凳。',
  'Celebrated Osaka shellfish-broth ramen shop framed in dark walnut mullions with wooden waiting stools along the north gourmet corridor.',
  {
    arrival: [arrivalBox(23.8, 34.8, 194.6, 198.6)],
    aliases: ['なにわ麺次郎', 'なにわ麺次郎・然', 'Menjiro', '浪花面次郎'],
  },
)

g.pin(
  HANSHIN_B2_Y,
  41.6,
  196.4,
  'hanshinB2IndianCurry',
  'mall',
  'Indian Curry 咖喱 · 阪神 B2F',
  'Indian Curry · Hanshin B2F',
  'インデアンカレー',
  '大阪经典先甜后辣风味咖喱老字号，位于北侧美食走廊中段。',
  'Beloved Osaka institution famed for its sweet-then-fiery curry rice along the north gourmet promenade.',
  {
    arrival: [arrivalBox(35.8, 47.4, 194.6, 198.6)],
    aliases: ['インデアンカレー', 'Indian Curry', '印度咖喱'],
  },
)

g.pin(
  HANSHIN_B2_Y,
  54.0,
  196.4,
  'hanshinB2Epais',
  'mall',
  '北新地炸猪排 Epais · 阪神 B2F',
  'Kitashinchi Tonkatsu Epais · Hanshin B2F',
  '北新地とんかつ エペ',
  '入选米其林必比登的北新地厚切炸猪排专门店，紧邻西侧 B2 扶梯口。',
  'Michelin Bib Gourmand tonkatsu specialist from Kitashinchi situated immediately west of the B2-B1 escalator bank.',
  {
    arrival: [arrivalBox(48.4, 59.8, 194.6, 198.6)],
    aliases: ['北新地とんかつ エペ', 'とんかつ エペ', 'Epais', '炸猪排'],
  },
)

g.pin(
  HANSHIN_B2_Y,
  88.3,
  196.4,
  'hanshinB2GrillRon',
  'mall',
  'Grill Ron 西餐 · 阪神 B2F',
  'Grill Ron · Hanshin B2F',
  '洋食 グリルロン',
  '深胡桃木大格窗、下半压花玻璃与红砖内墙构成的经典大阪洋食名店，门前排着标志性圆形候位凳。',
  'Classic Osaka yoshoku restaurant recognizable by its dark walnut window grid, frosted reeded lower panes, red-brick interior wall and row of round waiting stools.',
  {
    arrival: [arrivalBox(83.2, 93.4, 194.6, 198.6)],
    aliases: ['グリルロン', 'Grill Ron', '洋食 グリルロン', 'Grill RON'],
  },
)

g.pin(
  HANSHIN_B2_Y,
  73.0,
  209.6,
  'hanshinB2Starbucks',
  'mall',
  '星巴克咖啡 · 阪神 B2F',
  'Starbucks Coffee · Hanshin B2F',
  'スターバックス コーヒー 阪神梅田本店B2店',
  '坐落于西侧双扶梯之间的中岛式星巴克精品咖啡吧，贯穿美食区与酒吧区主干道。',
  'Central island Starbucks specialty coffee bar positioned between the paired B2-B1 escalators on the main B2F boulevard.',
  {
    arrival: [arrivalBox(62.5, 83.5, 207.2, 212.2)],
    aliases: ['スターバックス', 'Starbucks Hanshin B2', '阪神星巴克'],
  },
)

g.pin(
  HANSHIN_B2_Y,
  37.2,
  205.2,
  'hanshinB2Horai551',
  'mall',
  '551蓬莱 餐厅 · 阪神 B2F',
  '551 Horai Restaurant · Hanshin B2F',
  'チャイニーズレストラン 551蓬莱',
  '阪神梅田本店地下二层的 551 蓬莱堂食中餐厅，红底白字店招醒目。',
  'Sit-down Chinese restaurant branch of Osaka icon 551 Horai anchoring the west gourmet promenade.',
  {
    arrival: [arrivalBox(34.8, 39.0, 200.2, 210.4)],
    aliases: ['551蓬莱 阪神B2', 'チャイニーズレストラン 551蓬莱', '551 Horai Hanshin'],
  },
)

g.pin(
  HANSHIN_B2_Y,
  30.5,
  224.8,
  'hanshinB2PetitMec',
  'mall',
  'Le Petit Mec 法式烘焙 · 阪神 B2F',
  'Le Petit Mec Bakery Cafe · Hanshin B2F',
  'ベーカリーカフェ ル・プチメック',
  '源自京都的人气黑红法式面包咖啡馆，毗邻西南 ② 口与茶寮伊藤园。',
  'Kyoto-born Parisian bakery cafe in signature black-and-crimson trim beside the southwest Diamor-side corridor and Saryo Ito En.',
  {
    arrival: [arrivalBox(24.5, 37.5, 222.8, 226.7)],
    aliases: ['ル・プチメック', 'Le Petit Mec', '法式面包', '茶寮 伊藤園'],
  },
)

// ----------------------------------------------------------------------------
// 6. Store Staff (Inside Shop Counter Envelopes) & Walkable Evening Diners
// ----------------------------------------------------------------------------
function faceYaw(face: HanshinB2ShopSpec['face']): number {
  if (face === 'S') return 0
  if (face === 'N') return pi
  if (face === 'E') return halfPi
  return -halfPi
}

export const hanshinB2Staff: (Spawn & { role: 'food' | 'retail' })[] = hanshinB2Shops
  .filter((s) => s.staffed)
  .map((s) => {
    const cx = (s.x0 + s.x1) / 2
    const cz = (s.z0 + s.z1) / 2
    const yaw = faceYaw(s.face)
    const halfSpan = s.face === 'E' || s.face === 'W' ? (s.x1 - s.x0) / 2 : (s.z1 - s.z0) / 2
    const [fx, fz] = localPoint(cx, cz, yaw, 0, halfSpan)
    const [sx, sz] = localPoint(fx, fz, yaw, 0, -1.65)
    return { x: sx, y: HANSHIN_B2_Y, z: sz, yaw, role: 'food' as const }
  })

export const hanshinB2MeetingPoints: Spawn[] = [
  // NE Gate ① Entry & Bar Zone Plaza
  { x: 122.4, y: HANSHIN_B2_Y, z: 193.5, yaw: 0 },
  { x: 128.4, y: HANSHIN_B2_Y, z: 193.3, yaw: halfPi }, // Reading Floor Guide monolith
  { x: 112.0, y: HANSHIN_B2_Y, z: 196.0, yaw: -halfPi }, // Near Central Lift lobby
  { x: 102.0, y: HANSHIN_B2_Y, z: 209.2, yaw: pi }, // Admiring Umesakura marble bar
  { x: 127.0, y: HANSHIN_B2_Y, z: 210.4, yaw: 0 }, // Entering La Cuchara Spain Bar
  { x: 135.4, y: HANSHIN_B2_Y, z: 208.5, yaw: halfPi }, // Stopping by Chikichiki yakitori
  { x: 103.5, y: HANSHIN_B2_Y, z: 222.8, yaw: pi }, // Chatting by Craft Beer Base
  { x: 115.6, y: HANSHIN_B2_Y, z: 222.8, yaw: pi }, // Browsing Ponshu Sugi sake menu
  { x: 99.4, y: HANSHIN_B2_Y, z: 225.0, yaw: 0 }, // Looking into Gallo Diner neon counter
  { x: 124.6, y: HANSHIN_B2_Y, z: 225.0, yaw: 0 }, // Queueing for Issairyuko Gyoza
  { x: 136.0, y: HANSHIN_B2_Y, z: 225.0, yaw: 0 }, // Browsing Comer Donostia tapas
  // Gourmet Zone & Cafes
  { x: 29.0, y: HANSHIN_B2_Y, z: 196.2, yaw: pi }, // Queueing at Naniwa Menjiro Zen
  { x: 41.6, y: HANSHIN_B2_Y, z: 196.2, yaw: pi }, // Waiting outside Indian Curry
  { x: 54.0, y: HANSHIN_B2_Y, z: 196.2, yaw: pi }, // Waiting outside Tonkatsu Epais
  { x: 88.3, y: HANSHIN_B2_Y, z: 196.2, yaw: pi }, // Watching Grill Ron kitchen through reeded glass
  { x: 73.0, y: HANSHIN_B2_Y, z: 209.4, yaw: pi }, // Ordering at Starbucks Coffee island
  { x: 36.8, y: HANSHIN_B2_Y, z: 205.2, yaw: -halfPi }, // Entering 551 Horai restaurant
  { x: 36.8, y: HANSHIN_B2_Y, z: 216.4, yaw: -halfPi }, // Browsing Genmian seasonal menu
  { x: 48.0, y: HANSHIN_B2_Y, z: 210.6, yaw: 0 }, // Ordering Hokkaido soft serve at Okoppe Milk Stand
  { x: 30.6, y: HANSHIN_B2_Y, z: 224.8, yaw: 0 }, // Choosing baguettes at Le Petit Mec
  { x: 44.5, y: HANSHIN_B2_Y, z: 224.8, yaw: 0 }, // Ordering matcha sweets at Saryo Ito En
  { x: 72.0, y: HANSHIN_B2_Y, z: 224.8, yaw: 0 }, // Browsing Sweet Dynasty dim sum menu
  { x: 86.0, y: HANSHIN_B2_Y, z: 224.8, yaw: 0 }, // Admiring Higezushi hinoki counter
]

// ----------------------------------------------------------------------------
// 7. Canonical Exports & Camera Ceiling Descriptor
// ----------------------------------------------------------------------------
export const hanshinB2Areas: readonly Area[] = hanshinB2Plan.areas
export const hanshinB2Obstacles: readonly Rect[] = hanshinB2Plan.fixtures
export const hanshinB2Ramps: readonly Ramp[] = hanshinB2Plan.ramps
export const hanshinB2Lanes: readonly Lane[] = hanshinB2Plan.lanes
export const hanshinB2Places: readonly Place[] = hanshinB2Plan.pins

export const hanshinB2CameraCeilings: readonly {
  readonly id: string
  readonly outline: readonly Point[]
  readonly y: number
  readonly clear: number
  readonly top: number
  readonly ramps: readonly Ramp[]
}[] = [
  {
    id: 'hanshinB2BarYokocho',
    outline: HANSHIN_B2_OUTLINE,
    y: HANSHIN_CEIL_SPECS.B2.floorY,
    clear: HANSHIN_CEIL_SPECS.B2.cameraClear,
    top: HANSHIN_CEIL_SPECS.B2.topY,
    ramps: hanshinB2Ramps,
  },
  {
    id: 'hanshinB2EastPortal',
    outline: [
      [HANSHIN_B2_EAST_PORTAL.x0, HANSHIN_B2_EAST_PORTAL.z0],
      [HANSHIN_B2_EAST_PORTAL.x1, HANSHIN_B2_EAST_PORTAL.z0],
      [HANSHIN_B2_EAST_PORTAL.x1, HANSHIN_B2_EAST_PORTAL.z1],
      [HANSHIN_B2_EAST_PORTAL.x0, HANSHIN_B2_EAST_PORTAL.z1],
    ],
    y: HANSHIN_CEIL_SPECS.B2.floorY,
    clear: 3.65,
    top: HANSHIN_CEIL_SPECS.B2.topY,
    ramps: [],
  },
]

// ----------------------------------------------------------------------------
// 8. Module-Load Spatial Safety Guardrails
// ----------------------------------------------------------------------------
function rectsOverlap(a: Box2D, b: Box2D): boolean {
  return a.x0 < b.x1 - 0.001 && a.x1 > b.x0 + 0.001 && a.z0 < b.z1 - 0.001 && a.z1 > b.z0 + 0.001
}

// Guard 1: Zero obstacles inside HANSHIN_CENTRAL_LIFT.clearBox or either escalator's 2.5 m clearance zone
for (const f of hanshinB2Plan.fixtures) {
  if (rectsOverlap(f, HANSHIN_CENTRAL_LIFT.clearBox)) {
    throw new Error(`hanshinB2Layout: obstacle overlaps HANSHIN_CENTRAL_LIFT.clearBox: ${JSON.stringify(f)}`)
  }
  for (const w of hanshinB2EscalatorWells) {
    // North perimeter wall z in [187.24, 187.56] sits strictly north of hs-b2-west clearBox (z0=188.1)
    if (rectsOverlap(f, w.clearBox)) {
      throw new Error(`hanshinB2Layout: obstacle overlaps escalator ${w.id} clearBox: ${JSON.stringify(f)}`)
    }
  }
}

// Guard 2: Every seat stand is strictly clear (>= 0.50 m) of every obstacle, lift & escalator, and >= 1.2 m from sibling stands
for (let i = 0; i < hanshinB2Seats.length; i++) {
  const s = hanshinB2Seats[i]
  const distToSeat = Math.hypot(s.stand.x - s.x, s.stand.z - s.z)
  if (distToSeat > 1.25) {
    throw new Error(`hanshinB2Layout: seat ${s.id} stand too far from seat (${distToSeat.toFixed(2)} m)`)
  }
  for (const f of hanshinB2Plan.fixtures) {
    if (inBox2D(f, s.stand.x, s.stand.z, 0.48)) {
      throw new Error(`hanshinB2Layout: seat ${s.id} stand collides with obstacle ${JSON.stringify(f)}`)
    }
  }
  if (inBox2D(HANSHIN_CENTRAL_LIFT.clearBox, s.stand.x, s.stand.z, 0.3)) {
    throw new Error(`hanshinB2Layout: seat ${s.id} stand intrudes on Central Lift clearBox`)
  }
  for (const w of hanshinB2EscalatorWells) {
    if (inBox2D(w.clearBox, s.stand.x, s.stand.z, 0.3)) {
      throw new Error(`hanshinB2Layout: seat ${s.id} stand intrudes on escalator ${w.id} clearBox`)
    }
  }
  for (let j = i + 1; j < hanshinB2Seats.length; j++) {
    const o = hanshinB2Seats[j]
    if (Math.hypot(s.stand.x - o.stand.x, s.stand.z - o.stand.z) < 1.2) {
      throw new Error(`hanshinB2Layout: seat stands ${s.id} and ${o.id} too close (< 1.2 m)`)
    }
  }
}
