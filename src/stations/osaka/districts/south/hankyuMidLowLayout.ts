import {
  inRing,
  localPoint,
  onRamp,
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
import { chair } from '../../../../kit/seating.ts'
import {
  HANKYU_ALL_LEVELS,
  HANKYU_CEIL_SPECS,
  HANKYU_LIFT_CLEAR_9F,
  HANKYU_MID_COLUMNS_UV,
  HANKYU_MIDHIGH_RAMPS,
  HANKYU_MIDLOW_RAMPS,
  hankyuLocal,
  hankyuSite,
  hankyuUpperOutline,
  hankyuUpperOutlineUV,
  hankyuWellsOnFloor,
  inHankyuLiftClearUV,
  inHankyuUpperOutlineUV,
  inLocalBox,
  type HankyuMidRampSpec,
  type LocalBox,
} from './hankyuMidCore.ts'

// ============================================================================
// Wave 3 — Hankyu Department Store Umeda Main Store 3F–5F (y = 12, 15, 18)
// Pure Node-safe spatial, collision, seating, pin, camera & crowd contract
// (ZERO Three.js / Canvas / DOM imports; runnable under --experimental-strip-types).
//
// Verified 2026-12-15 18:18 JST reality (official 3F–5F floor maps,
// H2O 2025-03 BEYOND WORLD & 2026-03 HANKYU LUXURY design specs, and photos):
//   - 3F (y = 12, ceilY = 14.42, localCeilY = 2.42, maxShopH = 2.34):
//       * NW BEYOND WORLD (2025-04, 1,900 m² crisp white gallery, brushed-stainless
//         mushroom columns: AMI PARIS, Alexander Wang, Canada Goose, TOGA, Vivienne
//         Westwood, Marc Jacobs, KENZO, DIESEL, TAMBURINS, AMBUSH, ADERERROR,
//         Gentle Monster, NICE WEATHER).
//       * Central/South Mode designer zone (Rick Owens, Stella McCartney, Chloe,
//         D-LAB, Comme des Garcons, Maison Margiela, Balenciaga, Loewe, Moncler,
//         The Row, Givenchy, Burberry, Jil Sander) + walk-in Marni Flower Cafe.
//       * East HANKYU BEAUTY Fragrance Street (Jo Malone London, Diptyque, Aesop,
//         Le Labo).
//   - 4F (y = 15, ceilY = 17.42, localCeilY = 2.42, maxShopH = 2.34):
//       * North/Central Contemporary Fashion (Grace Continental, agnes b., SNIDEL,
//         Lily Brown, ANAYI, Maison m-i-d 1985, Polo Ralph Lauren, Paul Smith,
//         Enfold, Theory, FRAY I.D, CELFORD, Kotokoto Stage 41, Blue Label, Tatras,
//         CLANE, Tory Burch, Salon 23ku, Tomorrowland) + walk-in Al Bicerin cafe.
//       * South/East Shoes Gallery (Christian Louboutin, Manolo Blahnik, Hermes
//         Shoes, Prada/Dior Shoes, Chanel/Gucci Shoes, Jimmy Choo, Roger Vivier,
//         Valentino, Sneaker Edit, Ferragamo, Gianvito Rossi + shoe fitting poufs).
//   - 5F (y = 18, ceilY = 21.40, localCeilY = 3.40, maxShopH = 3.28):
//       * HANKYU LUXURY (2026-03 Teruhiro Yanagihara grand renovation: honed
//         travertine stone portals, champagne-bronze reveals, warm limestone).
//       * International Boutiques (Chanel, Louis Vuitton, Dior, Prada, Fendi,
//         Celine, Saint Laurent, Valentino, Gucci, Brunello Cucinelli, Loro Piana,
//         Max Mara, Miu Miu, Armani, Tom Ford, Etro, Akris, Tod's, Ferragamo).
//       * Jewelry Gallery (Harry Winston, Tiffany & Co., Graff, Cartier,
//         Van Cleef & Arpels, Bvlgari).
//       * NW walk-in BVLGARI OSAKA CAFE beside JR Lift (black-and-gold marble
//         lintel, Roman travertine columns, amber vitrine, fluted walnut salon).
// ============================================================================

export type HankyuMidLowFloorY = 12 | 15 | 18
export type HankyuFaceDir = 'N' | 'S' | 'E' | 'W'

export const HANKYU_MIDLOW_FLOORS: readonly HankyuMidLowFloorY[] = [
  HANKYU_ALL_LEVELS.F3,
  HANKYU_ALL_LEVELS.F4,
  HANKYU_ALL_LEVELS.F5,
] as const

export const HANKYU_MIDLOW_CEIL_BY_Y: Readonly<
  Record<
    HankyuMidLowFloorY,
    {
      readonly floorY: number
      readonly ceilY: number
      readonly localCeilY: number
      readonly cameraClear: number
      readonly topY: number
      readonly maxShopH: number
    }
  >
> = {
  12: HANKYU_CEIL_SPECS.F3,
  15: HANKYU_CEIL_SPECS.F4,
  18: HANKYU_CEIL_SPECS.F5,
}

export type HankyuShopStyle =
  | 'beyondWhite'
  | 'beyondMetal'
  | 'beyondDark'
  | 'beyondCobalt'
  | 'beyondCrimson'
  | 'modeGallery'
  | 'modeObsidian'
  | 'modeWarm'
  | 'fragranceCream'
  | 'fragranceApothecary'
  | 'contemporaryIvory'
  | 'contemporaryHeritage'
  | 'contemporaryMinimal'
  | 'shoesLuxury'
  | 'shoesCrimson'
  | 'shoesHermes'
  | 'shoesNoir'
  | 'luxuryTravertine'
  | 'luxuryMonochrome'
  | 'luxuryNoir'
  | 'luxuryDior'
  | 'luxuryPrada'
  | 'luxuryWalnut'
  | 'jewelryTiffany'
  | 'jewelryCartier'
  | 'jewelryGold'
  | 'jewelryObsidian'

export type HankyuMidLowShopSpec = {
  readonly id: string
  readonly y: HankyuMidLowFloorY
  readonly zone: 'beyond' | 'mode' | 'fragrance' | 'contemporary' | 'shoes' | 'luxury' | 'jewelry'
  readonly jp: string
  readonly en: string
  readonly sub: string
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly angle: number
  readonly height: number
  readonly face: HankyuFaceDir
  readonly secondaryFace?: HankyuFaceDir
  readonly style: HankyuShopStyle
  readonly bg: string
  readonly fg: string
  readonly subColor: string
  readonly accent: string
  readonly lowIsland?: boolean
  readonly staffed?: boolean
}

export type HankyuCafeZone = 'marni' | 'bicerin' | 'bvlgari'

export type HankyuCafeCounterSpec = {
  readonly id: string
  readonly y: HankyuMidLowFloorY
  readonly zone: HankyuCafeZone
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
  readonly height: number
  readonly face: HankyuFaceDir
  readonly title: string
  readonly jp: string
  readonly sub: string
  readonly bg: string
  readonly fg: string
  readonly accent: string
}

export type HankyuCafeTableSpec = {
  readonly id: string
  readonly y: HankyuMidLowFloorY
  readonly zone: HankyuCafeZone
  readonly u: number
  readonly v: number
  readonly axis: 'u' | 'v'
}

export type HankyuLoungeBenchSpec = {
  readonly id: string
  readonly y: HankyuMidLowFloorY
  readonly style: 'shoePouf' | 'luxuryBench'
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly face: 'N' | 'S'
}

export type HankyuPortalPierSpec = {
  readonly id: string
  readonly y: HankyuMidLowFloorY
  readonly zone: 'bvlgari' | 'bicerin'
  readonly u: number
  readonly v: number
  readonly size: number
  readonly height: number
}

export type HankyuGuideMonolithSpec = {
  readonly id: string
  readonly y: HankyuMidLowFloorY
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly height: number
  readonly face: HankyuFaceDir
}

export type HankyuMidLowStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

const pi = Math.PI
const halfPi = pi / 2

// Exact alignment along North sloped outer edge V0 [-69, 38] -> V14 [1, -7.2]
const NORTH_EDGE_DU = 70.0
const NORTH_EDGE_DV = -45.2
const NORTH_EDGE_LEN = Math.hypot(NORTH_EDGE_DU, NORTH_EDGE_DV) // 83.325 m
const NORTH_TX = NORTH_EDGE_DU / NORTH_EDGE_LEN
const NORTH_TZ = NORTH_EDGE_DV / NORTH_EDGE_LEN
const NORTH_NX = -NORTH_TZ // +0.54245 (inward into floor)
const NORTH_NZ = NORTH_TX // +0.84008 (inward into floor)

export const HANKYU_MIDLOW_NORTH_ANGLE = Math.atan2(-NORTH_EDGE_DV, NORTH_EDGE_DU) // +0.57343 rad

export function hankyuNorthRowUV(s: number, inward: number): readonly [u: number, v: number] {
  return [
    -69.0 + s * NORTH_TX + inward * NORTH_NX,
    38.0 + s * NORTH_TZ + inward * NORTH_NZ,
  ]
}

function northShop(
  id: string,
  y: HankyuMidLowFloorY,
  zone: HankyuMidLowShopSpec['zone'],
  jp: string,
  en: string,
  sub: string,
  s0: number,
  s1: number,
  inward0: number,
  inward1: number,
  style: HankyuShopStyle,
  bg: string,
  fg: string,
  subColor: string,
  accent: string,
  staffed = false,
): HankyuMidLowShopSpec {
  const [u, v] = hankyuNorthRowUV((s0 + s1) / 2, (inward0 + inward1) / 2)
  return {
    id,
    y,
    zone,
    jp,
    en,
    sub,
    u,
    v,
    w: s1 - s0,
    d: inward1 - inward0,
    angle: HANKYU_MIDLOW_NORTH_ANGLE,
    height: HANKYU_MIDLOW_CEIL_BY_Y[y].maxShopH,
    face: 'S',
    style,
    bg,
    fg,
    subColor,
    accent,
    staffed,
  }
}

function axisShop(
  id: string,
  y: HankyuMidLowFloorY,
  zone: HankyuMidLowShopSpec['zone'],
  jp: string,
  en: string,
  sub: string,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  face: HankyuFaceDir,
  style: HankyuShopStyle,
  bg: string,
  fg: string,
  subColor: string,
  accent: string,
  opts?: { readonly secondaryFace?: HankyuFaceDir; readonly lowIsland?: boolean; readonly staffed?: boolean },
): HankyuMidLowShopSpec {
  const maxH = HANKYU_MIDLOW_CEIL_BY_Y[y].maxShopH
  return {
    id,
    y,
    zone,
    jp,
    en,
    sub,
    u: (u0 + u1) / 2,
    v: (v0 + v1) / 2,
    w: u1 - u0,
    d: v1 - v0,
    angle: 0,
    height: opts?.lowIsland ? Math.min(maxH, y === 18 ? 2.88 : 2.26) : maxH,
    face,
    secondaryFace: opts?.secondaryFace,
    style,
    bg,
    fg,
    subColor,
    accent,
    lowIsland: opts?.lowIsland,
    staffed: opts?.staffed,
  }
}

// ============================================================================
// 1. Floorplan Registration: 3 Floor Slabs & All 8 HANKYU_MIDLOW_RAMPS
// ============================================================================

export const hankyuMidLowPlan = floorplan()
const g = hankyuMidLowPlan.at(hankyuSite)

for (const y of HANKYU_MIDLOW_FLOORS) {
  g.polygon(y, hankyuUpperOutlineUV as Point[], 'gallery')
}

// Register all 8 paired escalators (2F->3F, 3F->4F, 4F->5F) from hankyuMidCore.ts
for (const r of HANKYU_MIDLOW_RAMPS) {
  g.stairs(r.fromY, r.fromUV[0], r.fromUV[1], r.toUV[0], r.toUV[1], r.w, 'pair', r.toY - r.fromY)
}
export const hankyuMidLowRamps: readonly Ramp[] = hankyuMidLowPlan.ramps

function specToWorldRamp(r: HankyuMidRampSpec): Ramp {
  const [x0, z0] = hankyuLocal(r.fromUV[0], r.fromUV[1])
  const [x1, z1] = hankyuLocal(r.toUV[0], r.toUV[1])
  const length = Math.hypot(x1 - x0, z1 - z0)
  return {
    from: { x: x0, y: r.fromY, z: z0 },
    to: { x: x1, y: r.toY, z: z1 },
    dx: (x1 - x0) / length,
    dz: (z1 - z0) / length,
    w: r.w,
    length,
    moving: true,
    paired: r.paired,
  }
}

// Outgoing 5F->6F escalators (needed for 5F camera ceiling holes & 5F visual ceiling cuts)
export const hankyu5fOutgoingRamps: readonly Ramp[] = HANKYU_MIDHIGH_RAMPS.filter((r) => r.fromY === 18).map(
  specToWorldRamp,
)

export const hankyuMidLowCameraCeilings: readonly {
  readonly id: string
  readonly outline: readonly Point[]
  readonly y: number
  readonly clear: number
  readonly top: number
  readonly ramps: readonly Ramp[]
}[] = [
  {
    id: 'hankyu3fCeiling',
    outline: hankyuUpperOutline,
    y: HANKYU_CEIL_SPECS.F3.floorY,
    clear: HANKYU_CEIL_SPECS.F3.cameraClear,
    top: HANKYU_CEIL_SPECS.F3.topY,
    ramps: hankyuMidLowRamps.filter((r) => r.from.y === 12),
  },
  {
    id: 'hankyu4fCeiling',
    outline: hankyuUpperOutline,
    y: HANKYU_CEIL_SPECS.F4.floorY,
    clear: HANKYU_CEIL_SPECS.F4.cameraClear,
    top: HANKYU_CEIL_SPECS.F4.topY,
    ramps: hankyuMidLowRamps.filter((r) => r.from.y === 15),
  },
  {
    id: 'hankyu5fCeiling',
    outline: hankyuUpperOutline,
    y: HANKYU_CEIL_SPECS.F5.floorY,
    clear: HANKYU_CEIL_SPECS.F5.cameraClear,
    top: HANKYU_CEIL_SPECS.F5.topY,
    ramps: hankyu5fOutgoingRamps,
  },
]

// ============================================================================
// 2. OBB Tracking & Shared Structural Columns (0.78 x 0.78 on 3F / 4F / 5F)
// ============================================================================

type TrackedUVObb = {
  readonly id: string
  readonly y: HankyuMidLowFloorY
  readonly u: number
  readonly v: number
  readonly hw: number
  readonly hd: number
  readonly angle: number
  readonly kind: 'column' | 'shop' | 'counter' | 'table' | 'bench' | 'pier' | 'guide'
}

const trackedObbs: TrackedUVObb[] = []

function registerUVBlock(
  id: string,
  y: HankyuMidLowFloorY,
  u: number,
  v: number,
  w: number,
  d: number,
  angle: number,
  height: number,
  kind: TrackedUVObb['kind'],
) {
  trackedObbs.push({ id, y, u, v, hw: w / 2, hd: d / 2, angle, kind })
  g.block(y, u, v, w, d, angle, height)
}

for (const y of HANKYU_MIDLOW_FLOORS) {
  const colH = HANKYU_MIDLOW_CEIL_BY_Y[y].localCeilY - 0.02
  for (const [idx, [cu, cv]] of HANKYU_MID_COLUMNS_UV.entries()) {
    registerUVBlock(`col-${y}-${idx}`, y, cu, cv, 0.78, 0.78, 0, colH, 'column')
  }
}

// ============================================================================
// 3. Authentic 3F–5F Shops & Luxury Boutiques (2026-12-15 Official Maps)
// ============================================================================

export const hankyuMidLowShops: readonly HankyuMidLowShopSpec[] = [
  // ==========================================================================
  // 3F (y = 12, localCeilY = 2.42, maxShopH = 2.34)
  // NW BEYOND WORLD (2025-04) + Central/South Mode + East HANKYU BEAUTY Fragrance
  // ==========================================================================
  // --- 3F North Diagonal BEYOND WORLD Row ---
  northShop(
    '3f-ami-paris',
    12,
    'beyond',
    'アミ パリス',
    'AMI PARIS',
    'BEYOND WORLD · PARISIAN GALLERY',
    7.5,
    18.5,
    1.1,
    6.4,
    'beyondWhite',
    '#f6f5f2',
    '#151618',
    '#b81e2d',
    '#c81d2c',
    true,
  ),
  northShop(
    '3f-alexander-wang',
    12,
    'beyond',
    'アレキサンダーワン',
    'ALEXANDER WANG',
    'BEYOND WORLD · NEW YORK',
    20.0,
    31.5,
    1.1,
    6.4,
    'beyondDark',
    '#141518',
    '#ffffff',
    '#bfc4cc',
    '#d0d4da',
  ),
  northShop(
    '3f-canada-goose',
    12,
    'beyond',
    'カナダグース',
    'CANADA GOOSE',
    'PERFORMANCE LUXURY OUTERWEAR',
    33.0,
    44.5,
    1.1,
    6.4,
    'beyondWhite',
    '#20242a',
    '#ffffff',
    '#d4dae2',
    '#c82828',
    true,
  ),
  northShop(
    '3f-toga-vivienne',
    12,
    'beyond',
    'トーガ・ヴィヴィアン・ウエストウッド',
    'TOGA · VIVIENNE WESTWOOD',
    'AVANT-GARDE · BRITISH MODE',
    46.0,
    57.5,
    1.1,
    6.4,
    'beyondMetal',
    '#e8eaee',
    '#181a1e',
    '#5c6068',
    '#1e2024',
  ),
  northShop(
    '3f-marc-jacobs',
    12,
    'beyond',
    'マーク ジェイコブス',
    'MARC JACOBS',
    'BEYOND WORLD · BAGS & READY-TO-WEAR',
    59.0,
    72.0,
    1.1,
    6.4,
    'beyondDark',
    '#16171a',
    '#ffe01a',
    '#eae6d8',
    '#ffe01a',
    true,
  ),

  // --- 3F NW BEYOND WORLD Interior Islands & West Gallery ---
  axisShop(
    '3f-kenzo',
    12,
    'beyond',
    'ケンゾー',
    'KENZO',
    'BEYOND WORLD · PARIS',
    -60.5,
    -53.5,
    42.5,
    53.0,
    'E',
    'beyondWhite',
    '#f4f5f7',
    '#16181c',
    '#565c66',
    '#d4382c',
    { staffed: true },
  ),
  axisShop(
    '3f-diesel',
    12,
    'beyond',
    'ディーゼル',
    'DIESEL',
    'FOR SUCCESSFUL LIVING · DENIM',
    -31.0,
    -21.5,
    26.2,
    32.8,
    'S',
    'beyondCrimson',
    '#c8102e',
    '#ffffff',
    '#ffe4e8',
    '#ffffff',
    { secondaryFace: 'N', lowIsland: true, staffed: true },
  ),
  axisShop(
    '3f-tamburins-ambush',
    12,
    'beyond',
    'タンバリンズ・アンブッシュ',
    'TAMBURINS · AMBUSH',
    'SCULPTURAL FRAGRANCE & JEWELRY',
    -44.5,
    -33.5,
    41.5,
    49.5,
    'S',
    'beyondWhite',
    '#f7f6f2',
    '#1b1c1f',
    '#66686e',
    '#b8bec6',
    { secondaryFace: 'N', lowIsland: true, staffed: true },
  ),
  axisShop(
    '3f-adererror',
    12,
    'beyond',
    'アーダーエラー',
    'ADERERROR',
    'SEOUL CREATIVE COLLECTIVE',
    -30.0,
    -21.5,
    39.5,
    47.5,
    'S',
    'beyondCobalt',
    '#1234bc',
    '#ffffff',
    '#cfe0ff',
    '#ffffff',
    { secondaryFace: 'N', lowIsland: true },
  ),
  axisShop(
    '3f-gentle-monster',
    12,
    'beyond',
    'ジェントルモンスター',
    'GENTLE MONSTER',
    'EXPERIMENTAL EYEWEAR GALLERY',
    -30.0,
    -21.5,
    50.5,
    59.5,
    'W',
    'beyondMetal',
    '#1e2024',
    '#f6f7f9',
    '#b4bac4',
    '#d6dbe2',
    { secondaryFace: 'E', lowIsland: true, staffed: true },
  ),
  axisShop(
    '3f-nice-weather',
    12,
    'beyond',
    'ナイスウェザー・イベントスペース',
    'NICE WEATHER · EVENT',
    'BEYOND WORLD POP-UP ARCHIVE',
    -13.5,
    -4.0,
    24.2,
    32.2,
    'S',
    'beyondWhite',
    '#f8f9fb',
    '#1a46a8',
    '#4c5666',
    '#1a46a8',
    { secondaryFace: 'W', lowIsland: true },
  ),

  // --- 3F East HANKYU BEAUTY Fragrance Street (Concourse side) ---
  axisShop(
    '3f-jomalone',
    12,
    'fragrance',
    'ジョー マローン ロンドン',
    'JO MALONE LONDON',
    'HANKYU BEAUTY · FRAGRANCE',
    0.2,
    5.8,
    12.0,
    23.0,
    'W',
    'fragranceCream',
    '#f5efe0',
    '#1a1816',
    '#6a6054',
    '#1a1816',
    { staffed: true },
  ),
  axisShop(
    '3f-diptyque',
    12,
    'fragrance',
    'ディプティック・サボン',
    'DIPTYQUE · SABON',
    'PARFUMERIE PARIS · BOTANICALS',
    0.2,
    5.8,
    25.5,
    36.5,
    'W',
    'fragranceCream',
    '#f7f5f0',
    '#18181a',
    '#605c56',
    '#282624',
    { staffed: true },
  ),
  axisShop(
    '3f-aesop',
    12,
    'fragrance',
    'イソップ・シロ',
    'AESOP · SHIRO',
    'APOTHECARY SKINCARE & FRAGRANCE',
    0.2,
    5.8,
    56.5,
    67.0,
    'W',
    'fragranceApothecary',
    '#342921',
    '#f6efe2',
    '#d2c2a8',
    '#c49a68',
    { staffed: true },
  ),
  axisShop(
    '3f-lelabo',
    12,
    'fragrance',
    'ル ラボ・キールズ',
    'LE LABO · KIEHL\'S',
    'FINE FRAGRANCE LAB · GRASSE / NYC',
    0.2,
    5.8,
    69.5,
    79.0,
    'W',
    'fragranceApothecary',
    '#282624',
    '#f2ede2',
    '#bfb6a4',
    '#b8a890',
    { staffed: true },
  ),

  // --- 3F Central & South Mode Designer Zone ---
  axisShop(
    '3f-rick-stella-chloe',
    12,
    'mode',
    'リック・オウエンス / ステラ / クロエ',
    'RICK OWENS · STELLA · CHLOE',
    'MODE · INTERNATIONAL DESIGNERS',
    -52.5,
    -43.5,
    69.0,
    85.0,
    'E',
    'modeObsidian',
    '#1c1c1e',
    '#f4f2ec',
    '#bfb9ad',
    '#c8b48e',
    { staffed: true },
  ),
  axisShop(
    '3f-dlab',
    12,
    'mode',
    'D-ラボ・アンダーカバー・MM6',
    'D-LAB · UNDERCOVER · MM6',
    'CURATED CONTEMPORARY MODE',
    -13.0,
    -4.0,
    66.5,
    79.0,
    'W',
    'modeGallery',
    '#f3f0ea',
    '#1d1d20',
    '#6a6660',
    '#2a2a2e',
    { secondaryFace: 'E', lowIsland: true, staffed: true },
  ),
  axisShop(
    '3f-cdg',
    12,
    'mode',
    'コム デ ギャルソン',
    'COMME des GARCONS',
    'PLAY · GIRL · HOMME PLUS · POCKET',
    -11.5,
    -1.5,
    97.5,
    106.0,
    'N',
    'modeObsidian',
    '#151517',
    '#ffffff',
    '#cccccc',
    '#e6e4de',
    { secondaryFace: 'S', staffed: true },
  ),
  axisShop(
    '3f-maison-margiela',
    12,
    'mode',
    'メゾン マルジェラ',
    'MAISON MARGIELA',
    'PARIS · REPLICA FRAGRANCES',
    2.0,
    13.5,
    97.5,
    106.0,
    'N',
    'modeGallery',
    '#f7f6f2',
    '#1a1a1c',
    '#686662',
    '#d0ccc4',
    { secondaryFace: 'S', staffed: true },
  ),
  axisShop(
    '3f-balenciaga',
    12,
    'mode',
    'バレンシアガ・ヨウジヤマモト',
    'BALENCIAGA · YOHJI YAMAMOTO',
    'AVANT-GARDE COUTURE & MODE',
    -11.5,
    1.5,
    110.5,
    119.0,
    'N',
    'modeObsidian',
    '#24262a',
    '#f4f5f7',
    '#b8bec8',
    '#9aa2ac',
    { secondaryFace: 'S', staffed: true },
  ),
  axisShop(
    '3f-loewe',
    12,
    'mode',
    'ロエベ・ドリス ヴァン ノッテン',
    'LOEWE · DRIES VAN NOTEN',
    'MADRID LEATHER CRAFT & MODE',
    -31.0,
    -20.5,
    119.5,
    129.0,
    'E',
    'modeWarm',
    '#efe7d8',
    '#282018',
    '#74624e',
    '#c69e68',
    { secondaryFace: 'N', staffed: true },
  ),
  axisShop(
    '3f-moncler',
    12,
    'mode',
    'モンクレール',
    'MONCLER',
    'ALPINE LUXURY & GENIUS',
    22.5,
    37.5,
    97.5,
    106.0,
    'S',
    'modeObsidian',
    '#1b1e24',
    '#ffffff',
    '#c8d0dc',
    '#c82834',
    { secondaryFace: 'W', staffed: true },
  ),
  axisShop(
    '3f-the-row',
    12,
    'mode',
    'ザ・ロウ・ジバンシィ',
    'THE ROW · GIVENCHY',
    'QUIET LUXURY · TAILORING',
    22.5,
    37.5,
    111.5,
    120.5,
    'W',
    'modeWarm',
    '#ece4d6',
    '#26221e',
    '#70665c',
    '#b89c72',
    { secondaryFace: 'N', staffed: true },
  ),
  axisShop(
    '3f-burberry',
    12,
    'mode',
    'バーバリー・ジル サンダー・マルニ',
    'BURBERRY · JIL SANDER · MARNI',
    'MIDOSUJI MODE BOUTIQUES',
    -12.0,
    12.0,
    137.0,
    143.0,
    'N',
    'modeWarm',
    '#e8dcc8',
    '#241e18',
    '#6a5c4c',
    '#b89660',
    { staffed: true },
  ),

  // ==========================================================================
  // 4F (y = 15, localCeilY = 2.42, maxShopH = 2.34)
  // North/Central Contemporary Fashion + Walk-in Al Bicerin + South/East Shoes Gallery
  // ==========================================================================
  // --- 4F North Diagonal Contemporary Row ---
  northShop(
    '4f-grace-agnesb',
    15,
    'contemporary',
    'グレースコンチネンタル・アニエスベー',
    'GRACE CONTINENTAL · agnes b.',
    'CONTEMPORARY WOMENSWEAR',
    11.0,
    24.0,
    1.1,
    6.4,
    'contemporaryIvory',
    '#f4efe6',
    '#221e1a',
    '#726658',
    '#c4a472',
  ),
  northShop(
    '4f-snidel',
    15,
    'contemporary',
    'スナイデル・リリーブラウン',
    'SNIDEL · LILY BROWN',
    'TOKYO STREET FORMAL',
    25.5,
    42.0,
    1.1,
    6.4,
    'contemporaryIvory',
    '#f7f1ea',
    '#2e2624',
    '#8c726c',
    '#d8b4a4',
    true,
  ),
  northShop(
    '4f-anayi',
    15,
    'contemporary',
    'エッセンス オブ アナイ',
    'ESSENCE OF ANAYI',
    'ELEGANT DRESS & BRIDAL SALON',
    43.5,
    57.5,
    1.1,
    6.4,
    'contemporaryIvory',
    '#f5f2ec',
    '#282522',
    '#7c746a',
    '#cbb284',
  ),
  northShop(
    '4f-maison-mid',
    15,
    'contemporary',
    'メゾン エムアイディー 1985',
    'MAISON m-i-d 1985',
    'REFINED MONOTONE COUTURE',
    59.0,
    72.0,
    1.1,
    6.4,
    'contemporaryMinimal',
    '#222224',
    '#f8f6f0',
    '#cfc8bc',
    '#d4ba88',
    true,
  ),

  // --- 4F East Concourse Contemporary Boutiques ---
  axisShop(
    '4f-polo-ralph',
    15,
    'contemporary',
    'ポロ ラルフローレン',
    'POLO RALPH LAUREN',
    'HERITAGE AMERICAN STYLE',
    0.2,
    5.8,
    12.0,
    24.0,
    'W',
    'contemporaryHeritage',
    '#163829',
    '#f8f2e4',
    '#d4bc88',
    '#c9a864',
    { staffed: true },
  ),
  axisShop(
    '4f-paul-smith',
    15,
    'contemporary',
    'ポール・スミス',
    'PAUL SMITH',
    'BRITISH TAILORING & SIGNATURE STRIPE',
    0.2,
    5.8,
    26.5,
    36.5,
    'W',
    'contemporaryMinimal',
    '#22252b',
    '#ffffff',
    '#d8d2c6',
    '#d85a3a',
    { staffed: true },
  ),
  axisShop(
    '4f-enfold',
    15,
    'contemporary',
    'エンフォルド・ナゴンスタンス',
    'ENFOLD · nagonstans',
    'ARCHITECTURAL TOKYO SILHOUETTES',
    0.2,
    5.8,
    56.5,
    67.0,
    'W',
    'contemporaryMinimal',
    '#eceae6',
    '#1e2024',
    '#66686e',
    '#323438',
    { staffed: true },
  ),
  axisShop(
    '4f-theory',
    15,
    'contemporary',
    'セオリー・ランバン オン ブルー',
    'THEORY · LANVIN en Bleu',
    'MODERN NEW YORK WARDROBE',
    0.2,
    5.8,
    69.5,
    79.0,
    'W',
    'contemporaryMinimal',
    '#f5f4f0',
    '#1b1c1e',
    '#62666e',
    '#26282c',
    { staffed: true },
  ),

  // --- 4F Central & West Contemporary Fashion ---
  axisShop(
    '4f-frayid-celford',
    15,
    'contemporary',
    'フレイ アイディー・セルフォード',
    'FRAY I.D · CELFORD · Mila Owen',
    'CONTEMPORARY MODE SALON',
    -33.0,
    -21.5,
    39.5,
    50.0,
    'S',
    'contemporaryIvory',
    '#f4ede4',
    '#2a2420',
    '#7c6e62',
    '#c8a676',
    { secondaryFace: 'N', lowIsland: true, staffed: true },
  ),
  axisShop(
    '4f-kotokoto41',
    15,
    'contemporary',
    'コトコトステージ41',
    'KOTOKOTO STAGE 41',
    'SEASONAL FASHION POP-UP',
    -33.0,
    -21.5,
    54.0,
    62.0,
    'S',
    'contemporaryIvory',
    '#e8dac0',
    '#282018',
    '#6c5c46',
    '#b89254',
    { secondaryFace: 'E', lowIsland: true },
  ),
  axisShop(
    '4f-blue-tatras',
    15,
    'contemporary',
    'ブルーレーベル・タトラス・マッカージュ',
    'BLUE LABEL · TATRAS · MACKAGE',
    'OUTERWEAR & BRITISH CHECK',
    -52.5,
    -43.5,
    69.0,
    85.0,
    'E',
    'contemporaryHeritage',
    '#2b2420',
    '#f7f1e6',
    '#d6c4a4',
    '#b88e5a',
    { staffed: true },
  ),
  axisShop(
    '4f-clane-tory',
    15,
    'contemporary',
    'クラネ・トリーバーチ',
    'CLANE · TORY BURCH',
    'CONTEMPORARY READY-TO-WEAR',
    -33.0,
    -21.5,
    67.0,
    79.0,
    'E',
    'contemporaryIvory',
    '#f3ece0',
    '#28201a',
    '#7a6c5e',
    '#c89c62',
    { secondaryFace: 'W', lowIsland: true, staffed: true },
  ),
  axisShop(
    '4f-salon23-tomorrowland',
    15,
    'contemporary',
    'サロン23区・トゥモローランド',
    'SALON 23KU · TOMORROWLAND',
    'SELECT CONTEMPORARY BOUTIQUE',
    -13.0,
    -4.0,
    66.5,
    81.0,
    'W',
    'contemporaryIvory',
    '#efeae0',
    '#24201c',
    '#6e665c',
    '#baa074',
    { secondaryFace: 'E', lowIsland: true, staffed: true },
  ),

  // --- 4F South & East SHOES GALLERY ---
  axisShop(
    '4f-manolo-louboutin',
    15,
    'shoes',
    'クリスチャン ルブタン・マノロ ブラニク',
    'CHRISTIAN LOUBOUTIN · MANOLO BLAHNIK',
    'SHOES GALLERY · PARIS & LONDON',
    -11.5,
    12.5,
    97.5,
    105.0,
    'S',
    'shoesCrimson',
    '#20181a',
    '#ffffff',
    '#f0ccd0',
    '#c41428',
    { secondaryFace: 'N', lowIsland: true, staffed: true },
  ),
  axisShop(
    '4f-hermes-shoes',
    15,
    'shoes',
    'エルメス シューズ ブティック',
    'HERMES SHOES BOUTIQUE',
    'SHOES GALLERY · PARIS',
    22.5,
    38.5,
    97.0,
    105.5,
    'S',
    'shoesHermes',
    '#f2e8da',
    '#2b2016',
    '#8c5a32',
    '#d4622a',
    { secondaryFace: 'W', staffed: true },
  ),
  axisShop(
    '4f-prada-dior-shoes',
    15,
    'shoes',
    'プラダ・ディオール シューズ',
    'PRADA · DIOR SHOES',
    'SHOES GALLERY · HAUTE FOOTWEAR',
    22.5,
    38.0,
    111.0,
    120.0,
    'W',
    'shoesLuxury',
    '#f4f0e8',
    '#201e1c',
    '#746c60',
    '#c8ae7a',
    { secondaryFace: 'N', staffed: true },
  ),
  axisShop(
    '4f-gucci-chanel-shoes',
    15,
    'shoes',
    'シャネル・グッチ シューズ ブティック',
    'CHANEL · GUCCI SHOES BOUTIQUE',
    'SHOES GALLERY · FLAGSHIP SALON',
    22.5,
    35.5,
    125.0,
    135.5,
    'W',
    'shoesNoir',
    '#18181a',
    '#faf6ee',
    '#d2c4a6',
    '#d4b67c',
    { secondaryFace: 'N', staffed: true },
  ),
  axisShop(
    '4f-jimmy-choo',
    15,
    'shoes',
    'ジミー チュウ・ロジェ ヴィヴィエ・ヴァレンティノ',
    'JIMMY CHOO · ROGER VIVIER · VALENTINO',
    'ILLUMINATED SHOE VITRINES & SALON',
    -11.5,
    12.5,
    111.5,
    119.0,
    'N',
    'shoesLuxury',
    '#f5efe6',
    '#24201c',
    '#786c5e',
    '#cfa86c',
    { secondaryFace: 'S', lowIsland: true, staffed: true },
  ),
  axisShop(
    '4f-sneaker-edit',
    15,
    'shoes',
    'スニーカー エディット・アグ',
    'SNEAKER EDIT · UGG · CAMPER',
    'SHOES GALLERY · CASUAL & COMFORT',
    -31.0,
    -20.5,
    119.5,
    129.0,
    'E',
    'shoesLuxury',
    '#eee8de',
    '#242220',
    '#6e6860',
    '#b89c70',
    { secondaryFace: 'N', lowIsland: true, staffed: true },
  ),
  axisShop(
    '4f-ferragamo-rossi',
    15,
    'shoes',
    'フェラガモ・ジャンヴィト ロッシ',
    'FERRAGAMO · GIANVITO ROSSI',
    'SHOES GALLERY · ITALIAN CRAFTSMANSHIP',
    -12.0,
    12.0,
    137.0,
    143.0,
    'N',
    'shoesLuxury',
    '#efe7da',
    '#26201a',
    '#786858',
    '#c49c64',
    { staffed: true },
  ),

  // ==========================================================================
  // 5F (y = 18, localCeilY = 3.40, maxShopH = 3.28)
  // HANKYU LUXURY (2026-03 Teruhiro Yanagihara Grand Renovation)
  // International Boutiques + Jewelry Gallery + Walk-in BVLGARI OSAKA CAFE
  // ==========================================================================
  // --- 5F North Grand Flagships ---
  northShop(
    '5f-chanel',
    18,
    'luxury',
    'シャネル',
    'CHANEL',
    'HANKYU LUXURY · PARIS',
    11.0,
    38.0,
    1.1,
    6.8,
    'luxuryMonochrome',
    '#141416',
    '#ffffff',
    '#d8d2c6',
    '#d4bc8c',
    true,
  ),
  northShop(
    '5f-harry-winston',
    18,
    'jewelry',
    'ハリー・ウィンストン',
    'HARRY WINSTON',
    'JEWELRY GALLERY · NEW YORK',
    40.5,
    54.5,
    1.1,
    6.8,
    'jewelryObsidian',
    '#1c2028',
    '#f6f2e8',
    '#cfc6b2',
    '#d2bc8c',
    true,
  ),
  northShop(
    '5f-louis-vuitton',
    18,
    'luxury',
    'ルイ・ヴィトン',
    'LOUIS VUITTON',
    'HANKYU LUXURY · MAISON PARIS',
    56.5,
    72.5,
    1.1,
    6.8,
    'luxuryTravertine',
    '#e8dcc8',
    '#2c2218',
    '#7a644a',
    '#c29d60',
    true,
  ),

  // --- 5F NW BVLGARI Boutique (directly north of BVLGARI OSAKA CAFE) ---
  axisShop(
    '5f-bvlgari-boutique',
    18,
    'jewelry',
    'ブルガリ',
    'BVLGARI',
    'JEWELRY GALLERY · ROMA',
    -58.5,
    -45.5,
    41.5,
    46.5,
    'E',
    'luxuryTravertine',
    '#241d18',
    '#f5e6c8',
    '#d4b682',
    '#d2a860',
    { staffed: true },
  ),

  // --- 5F East Concourse Jewelry Gallery (Tiffany, Cartier, Van Cleef & Arpels) ---
  axisShop(
    '5f-tiffany',
    18,
    'jewelry',
    'ティファニー',
    'TIFFANY & CO.',
    'JEWELRY GALLERY · FIFTH AVENUE',
    0.2,
    5.8,
    12.0,
    35.5,
    'W',
    'jewelryTiffany',
    '#eef7f6',
    '#1a2626',
    '#347872',
    '#72cfc4',
    { staffed: true },
  ),
  axisShop(
    '5f-cartier',
    18,
    'jewelry',
    'カルティエ',
    'CARTIER',
    'JEWELRY GALLERY · MAISON PARIS',
    0.2,
    5.8,
    56.5,
    67.5,
    'W',
    'jewelryCartier',
    '#f5efe4',
    '#281d18',
    '#8c1824',
    '#9a1c28',
    { staffed: true },
  ),
  axisShop(
    '5f-vancleef',
    18,
    'jewelry',
    'ヴァン クリーフ＆アーペル',
    'VAN CLEEF & ARPELS',
    'HAUTE JOAILLERIE · PLACE VENDOME',
    0.2,
    5.8,
    70.0,
    79.5,
    'W',
    'jewelryGold',
    '#f3eee4',
    '#28231e',
    '#80725c',
    '#c9ae72',
    { staffed: true },
  ),

  // --- 5F Central Luxury & Jewelry Pavilions ---
  axisShop(
    '5f-graff',
    18,
    'jewelry',
    'グラフ',
    'GRAFF',
    'JEWELRY GALLERY · LONDON',
    -13.5,
    -4.0,
    24.0,
    33.0,
    'S',
    'jewelryObsidian',
    '#18241e',
    '#f6f1e4',
    '#c8be9e',
    '#cfa864',
    { secondaryFace: 'W', staffed: true },
  ),
  axisShop(
    '5f-fendi',
    18,
    'luxury',
    'フェンディ',
    'FENDI',
    'HANKYU LUXURY · ROMA',
    -33.0,
    -21.5,
    39.5,
    52.5,
    'E',
    'luxuryTravertine',
    '#ede2ce',
    '#241d16',
    '#7c6648',
    '#d2a44a',
    { secondaryFace: 'S', staffed: true },
  ),
  axisShop(
    '5f-dior',
    18,
    'luxury',
    'ディオール',
    'DIOR',
    'HANKYU LUXURY · AVENUE MONTAIGNE',
    -52.5,
    -43.5,
    68.5,
    79.5,
    'E',
    'luxuryDior',
    '#f6f3ee',
    '#22201e',
    '#7c746a',
    '#d0bc92',
    { staffed: true },
  ),
  axisShop(
    '5f-prada',
    18,
    'luxury',
    'プラダ',
    'PRADA',
    'HANKYU LUXURY · MILANO',
    -50.0,
    -42.0,
    82.5,
    93.5,
    'E',
    'luxuryPrada',
    '#d8e5da',
    '#1c2420',
    '#4c5e54',
    '#242628',
    { staffed: true },
  ),
  axisShop(
    '5f-celine',
    18,
    'luxury',
    'セリーヌ',
    'CELINE',
    'HANKYU LUXURY · PARIS',
    -33.0,
    -21.5,
    67.0,
    81.5,
    'E',
    'luxuryMonochrome',
    '#f4f2ec',
    '#18181a',
    '#666460',
    '#c6ae7e',
    { secondaryFace: 'W', staffed: true },
  ),
  axisShop(
    '5f-saint-laurent',
    18,
    'luxury',
    'サンローラン・ヴァレンティノ',
    'SAINT LAURENT · VALENTINO',
    'HANKYU LUXURY · PARIS & ROMA',
    -13.0,
    -4.0,
    67.0,
    81.5,
    'W',
    'luxuryNoir',
    '#18181c',
    '#ffffff',
    '#ccc6bc',
    '#d2c4a6',
    { secondaryFace: 'E', staffed: true },
  ),

  // --- 5F South & SE International Boutiques ---
  axisShop(
    '5f-gucci',
    18,
    'luxury',
    'グッチ',
    'GUCCI',
    'HANKYU LUXURY · FIRENZE',
    -11.5,
    13.5,
    97.5,
    105.5,
    'N',
    'luxuryWalnut',
    '#24221e',
    '#f6efe0',
    '#cfbc94',
    '#b89458',
    { secondaryFace: 'S', staffed: true },
  ),
  axisShop(
    '5f-brunello-loropiana',
    18,
    'luxury',
    'ブルネロ クチネリ・ロロ・ピアーナ',
    'BRUNELLO CUCINELLI · LORO PIANA',
    'ITALIAN CASHMERE & TAILORING',
    -11.5,
    1.5,
    110.5,
    119.0,
    'N',
    'luxuryTravertine',
    '#ece3d4',
    '#2b231c',
    '#7a6a58',
    '#b89868',
    { secondaryFace: 'S', staffed: true },
  ),
  axisShop(
    '5f-maxmara',
    18,
    'luxury',
    'マックスマーラ',
    'MAX MARA',
    'HANKYU LUXURY · REGGIO EMILIA',
    4.5,
    14.0,
    110.5,
    119.0,
    'N',
    'luxuryTravertine',
    '#e8dac4',
    '#2b2218',
    '#7a644e',
    '#c29c64',
    { secondaryFace: 'S', staffed: true },
  ),
  axisShop(
    '5f-miumiu',
    18,
    'luxury',
    'ミュウミュウ・ドルチェ＆ガッバーナ',
    'MIU MIU · DOLCE&GABBANA',
    'HANKYU LUXURY · MILANO',
    -31.0,
    -20.5,
    119.5,
    129.0,
    'E',
    'luxuryDior',
    '#f2ebe0',
    '#26201c',
    '#7c6c60',
    '#cba874',
    { secondaryFace: 'N', staffed: true },
  ),
  axisShop(
    '5f-armani-tomford',
    18,
    'luxury',
    'ジョルジオ アルマーニ・トム フォード',
    'GIORGIO ARMANI · TOM FORD',
    'HANKYU LUXURY · TAILORING SALON',
    22.5,
    38.5,
    97.0,
    106.0,
    'S',
    'luxuryNoir',
    '#1f1f22',
    '#f5f0e6',
    '#c8c0b4',
    '#b89e72',
    { secondaryFace: 'W', staffed: true },
  ),
  axisShop(
    '5f-etro-akris',
    18,
    'luxury',
    'エトロ・アクリス',
    'ETRO · AKRIS',
    'HANKYU LUXURY · MILANO & ST. GALLEN',
    22.5,
    37.5,
    111.0,
    120.5,
    'W',
    'luxuryWalnut',
    '#34261e',
    '#f7efe2',
    '#d8c29e',
    '#cf9e58',
    { secondaryFace: 'N', staffed: true },
  ),
  axisShop(
    '5f-maxmara-cube',
    18,
    'luxury',
    'マックスマーラ ザ・キューブ',
    'MAX MARA THE CUBE',
    'CONTEMPORARY OUTERWEAR SALON',
    22.5,
    35.5,
    125.0,
    135.5,
    'W',
    'luxuryTravertine',
    '#ebe1d2',
    '#26201a',
    '#746658',
    '#c4a26e',
    { secondaryFace: 'N' },
  ),
  axisShop(
    '5f-tods-ferragamo',
    18,
    'luxury',
    'トッズ・フェラガモ',
    'TOD\'S · FERRAGAMO',
    'ITALIAN LEATHER GOODS & FOOTWEAR',
    -12.0,
    12.0,
    137.0,
    143.0,
    'N',
    'luxuryTravertine',
    '#ece2d2',
    '#282018',
    '#786652',
    '#c29c62',
    { staffed: true },
  ),
]

for (const s of hankyuMidLowShops) {
  registerUVBlock(s.id, s.y, s.u, s.v, s.w, s.d, s.angle, s.height, 'shop')
}

// ============================================================================
// 4. Three Walk-In Signature Cafes (Marni Flower Cafe, Al Bicerin, Bvlgari Cafe)
//    + Portal Piers + Floor Directory Monoliths
// ============================================================================

export const hankyuMidLowCafeCounters: readonly HankyuCafeCounterSpec[] = [
  // 3F Marni Flower Cafe (Central-West Mode zone, floral accent back wall & espresso bar)
  {
    id: '3f-marni-counter',
    y: 12,
    zone: 'marni',
    u0: -33.2,
    u1: -21.8,
    v0: 65.5,
    v1: 68.4,
    height: 2.32,
    face: 'S',
    title: 'MARNI FLOWER CAFE',
    jp: 'マルニ フラワー カフェ',
    sub: 'ITALIAN ESPRESSO · PASTRIES · FLORAL MARKET',
    bg: '#f7f1e8',
    fg: '#24201c',
    accent: '#d6523c',
  },
  // 4F Al Bicerin (NW historic Turin cafe directly north of JR Lift, walnut/oak & brass fascia)
  {
    id: '4f-bicerin-counter',
    y: 15,
    zone: 'bicerin',
    u0: -59.5,
    u1: -55.0,
    v0: 42.5,
    v1: 53.5,
    height: 2.32,
    face: 'E',
    title: 'AL BICERIN',
    jp: 'カフェ ビチェリン',
    sub: 'TORINO 1763 · BICERIN & PASTRY SALON',
    bg: '#1c1816',
    fg: '#f6eedc',
    accent: '#c8a468',
  },
  // 5F BVLGARI OSAKA CAFE (NW beside JR Lift, black marble + Roman travertine + amber vitrine)
  {
    id: '5f-bvlgari-counter',
    y: 18,
    zone: 'bvlgari',
    u0: -58.5,
    u1: -54.5,
    v0: 48.0,
    v1: 54.0,
    height: 3.22,
    face: 'E',
    title: 'BVLGARI OSAKA CAFE',
    jp: 'ブルガリ オオサカ カフェ',
    sub: 'IL CIOCCOLATO · DOLCI & APERITIVO',
    bg: '#141312',
    fg: '#e8cfa0',
    accent: '#c9a462',
  },
]

for (const c of hankyuMidLowCafeCounters) {
  registerUVBlock(
    c.id,
    c.y,
    (c.u0 + c.u1) / 2,
    (c.v0 + c.v1) / 2,
    c.u1 - c.u0,
    c.v1 - c.v0,
    0,
    c.height,
    'counter',
  )
}

// Architectural portal piers framing walk-in Al Bicerin (4F) & Bvlgari Osaka Cafe (5F)
export const hankyuMidLowPortalPiers: readonly HankyuPortalPierSpec[] = [
  // 4F Al Bicerin east timber-framed portal piers flanking wide 5.2 m entrance opening
  { id: '4f-bicerin-pier-n', y: 15, zone: 'bicerin', u: -44.2, v: 44.2, size: 0.72, height: 2.34 },
  { id: '4f-bicerin-pier-s', y: 15, zone: 'bicerin', u: -44.2, v: 52.6, size: 0.72, height: 2.34 },
  // 5F BVLGARI OSAKA CAFE Roman travertine columns flanking wide 4.8 m entrance beneath black-marble lintel
  { id: '5f-bvlgari-pier-n', y: 18, zone: 'bvlgari', u: -43.2, v: 48.3, size: 0.78, height: 3.22 },
  { id: '5f-bvlgari-pier-s', y: 18, zone: 'bvlgari', u: -43.2, v: 53.9, size: 0.78, height: 3.22 },
]

for (const p of hankyuMidLowPortalPiers) {
  registerUVBlock(p.id, p.y, p.u, p.v, p.size, p.size, 0, p.height, 'pier')
}

// Floor Directory Guide Monoliths (2 per floor: near JR Lift threshold & Concourse Plaza)
export const hankyuMidLowGuides: readonly HankyuGuideMonolithSpec[] = [
  { id: '3f-guide-jr', y: 12, u: -39.5, v: 57.5, w: 0.44, d: 1.12, height: 2.08, face: 'E' },
  { id: '3f-guide-conc', y: 12, u: -10.4, v: 52.8, w: 1.12, d: 0.44, height: 2.08, face: 'S' },
  { id: '4f-guide-jr', y: 15, u: -39.5, v: 57.5, w: 0.44, d: 1.12, height: 2.08, face: 'E' },
  { id: '4f-guide-conc', y: 15, u: -10.8, v: 54.0, w: 1.12, d: 0.44, height: 2.08, face: 'S' },
  { id: '5f-guide-jr', y: 18, u: -39.5, v: 57.5, w: 0.44, d: 1.12, height: 2.28, face: 'E' },
  { id: '5f-guide-conc', y: 18, u: -10.8, v: 55.2, w: 1.12, d: 0.44, height: 2.28, face: 'S' },
]

for (const gm of hankyuMidLowGuides) {
  registerUVBlock(gm.id, gm.y, gm.u, gm.v, gm.w, gm.d, 0, gm.height, 'guide')
}

// ============================================================================
// 5. Walk-In Cafe Tables, Shoes Gallery Fitting Poufs & 5F Luxury Benches
//    (All paired with matching solid collision blocks & walkable Seat.stand!)
// ============================================================================

export const hankyuMidLowCafeTables: readonly HankyuCafeTableSpec[] = [
  // 3F Marni Flower Cafe (3 bistro tables in front of floral counter, v = 72.4)
  { id: '3f-marni-t1', y: 12, zone: 'marni', u: -31.8, v: 72.4, axis: 'v' },
  { id: '3f-marni-t2', y: 12, zone: 'marni', u: -27.5, v: 72.4, axis: 'v' },
  { id: '3f-marni-t3', y: 12, zone: 'marni', u: -23.2, v: 72.4, axis: 'v' },
  // 4F Al Bicerin (3 Turin emerald-cloth cafe tables inside oak/walnut salon)
  { id: '4f-bicerin-t1', y: 15, zone: 'bicerin', u: -51.4, v: 45.2, axis: 'u' },
  { id: '4f-bicerin-t2', y: 15, zone: 'bicerin', u: -51.4, v: 48.6, axis: 'u' },
  { id: '4f-bicerin-t3', y: 15, zone: 'bicerin', u: -51.4, v: 52.0, axis: 'u' },
  // 5F BVLGARI OSAKA CAFE (3 white-marble tables inside fluted walnut lounge)
  { id: '5f-bvlgari-t1', y: 18, zone: 'bvlgari', u: -51.2, v: 49.4, axis: 'u' },
  { id: '5f-bvlgari-t2', y: 18, zone: 'bvlgari', u: -47.2, v: 49.4, axis: 'u' },
  { id: '5f-bvlgari-t3', y: 18, zone: 'bvlgari', u: -49.2, v: 52.6, axis: 'u' },
]

export const hankyuMidLowBenches: readonly HankyuLoungeBenchSpec[] = [
  // 4F Shoes Gallery upholstered velvet fitting poufs (wide central footwear court, v = 108.2)
  { id: '4f-shoes-pouf-w', y: 15, style: 'shoePouf', u: -6.5, v: 108.2, w: 2.2, d: 0.96, face: 'N' },
  { id: '4f-shoes-pouf-e', y: 15, style: 'shoePouf', u: 6.5, v: 108.2, w: 2.2, d: 0.96, face: 'S' },
  // 5F HANKYU LUXURY travertine & walnut gallery lounge benches
  { id: '5f-luxury-bench-c', y: 18, style: 'luxuryBench', u: -27.2, v: 59.5, w: 2.2, d: 0.96, face: 'S' },
  { id: '5f-luxury-bench-s', y: 18, style: 'luxuryBench', u: -4.5, v: 91.5, w: 2.2, d: 0.96, face: 'N' },
]

const seats: Seat[] = []

for (const t of hankyuMidLowCafeTables) {
  const w = t.axis === 'u' ? 1.96 : 0.96
  const d = t.axis === 'u' ? 0.96 : 1.96
  registerUVBlock(t.id, t.y, t.u, t.v, w, d, 0, 0.92, 'table')
  if (t.axis === 'u') {
    // West chair facing East (+halfPi), stand to west outside collider; East chair facing West (-halfPi)
    seats.push(chair(hankyuSite, `${t.id}-w`, t.y, t.u - 0.62, t.v, halfPi, 0.46, t.u - 1.46, t.v))
    seats.push(chair(hankyuSite, `${t.id}-e`, t.y, t.u + 0.62, t.v, -halfPi, 0.46, t.u + 1.46, t.v))
  } else {
    // North chair facing South (0), stand to north; South chair facing North (pi), stand to south
    seats.push(chair(hankyuSite, `${t.id}-n`, t.y, t.u, t.v - 0.62, 0, 0.46, t.u, t.v - 1.46))
    seats.push(chair(hankyuSite, `${t.id}-s`, t.y, t.u, t.v + 0.62, pi, 0.46, t.u, t.v + 1.46))
  }
}

for (const b of hankyuMidLowBenches) {
  registerUVBlock(b.id, b.y, b.u, b.v, b.w, b.d, 0, 0.56, 'bench')
  const faceYaw = b.face === 'S' ? 0 : pi
  const standOffV = b.face === 'S' ? b.d / 2 + 0.48 : -(b.d / 2 + 0.48)
  seats.push(chair(hankyuSite, `${b.id}-l`, b.y, b.u - 0.52, b.v, faceYaw, 0.46, b.u - 0.52, b.v + standOffV))
  seats.push(chair(hankyuSite, `${b.id}-r`, b.y, b.u + 0.52, b.v, faceYaw, 0.46, b.u + 0.52, b.v + standOffV))
}

export const hankyuMidLowSeats: readonly Seat[] = seats

// ============================================================================
// 6. Searchable Destination Pins (EN zero CJK/kana; 1 anchor/floor WITHOUT arrival!)
// ============================================================================

// --- 3F Pins ---
g.pin(
  12,
  -33.5,
  36.0,
  'hankyu3fBeyondWorld',
  'mall',
  '阪急 3F BEYOND WORLD',
  'Hankyu 3F BEYOND WORLD',
  '阪急うめだ本店 3F BEYOND WORLD',
  '2025年4月新设于阪急百货梅田本店三层西北翼的1,900平方米无白美术馆风跨界潮奢区，以雕塑感拉丝不锈钢蘑菇柱串联 AMI PARIS、Gentle Monster、TAMBURINS、ADERERROR、DIESEL、Canada Goose 与 Marc Jacobs 等先锋品牌。',
  'Crisp white gallery-style fashion and culture zone occupying 1,900 square meters in the northwest wing of Hankyu Umeda Main Store 3F, framed by sculpted brushed-stainless mushroom columns with AMI PARIS, Gentle Monster, TAMBURINS, ADERERROR, DIESEL, Canada Goose, and Marc Jacobs.',
)

g.pin(
  12,
  -27.5,
  75.5,
  'hankyu3fMarniCafe',
  'mall',
  '阪急 3F Marni 花卉咖啡',
  'Hankyu 3F Marni Flower Cafe',
  'マルニ フラワー カフェ',
  '位于阪急百货三层模式设计师区中心的意大利时尚品牌主题咖啡馆，以绚丽花卉马赛克背景墙、意式浓缩甜点吧台与开放式卡座闻名。',
  'Colorful Italian fashion cafe in the heart of Hankyu Umeda Main Store 3F Mode zone, featuring a botanical mosaic accent wall, espresso and pastry bar, and walk-in bistro tables.',
  { aliases: ['Marni Flower Cafe', 'Marni Cafe', 'マルニカフェ'] },
)

g.pin(
  12,
  -3.5,
  62.0,
  'hankyu3fModeBeauty',
  'mall',
  '阪急 3F 设计师时尚与香氛街',
  'Hankyu 3F Mode & Fragrance Street',
  '阪急うめだ本店 3F モード・フレグランス',
  '串联东侧 HANKYU BEAUTY 精品香氛街（Jo Malone London、Diptyque、Aesop、Le Labo）与中南翼国际设计师殿堂（Comme des Garcons、Maison Margiela、Balenciaga、Loewe、Moncler、The Row 与 D-LAB）。',
  'Designer fashion galleries and east Concourse-side Fragrance Street on Hankyu Umeda Main Store 3F, bringing together Jo Malone London, Diptyque, Aesop, Le Labo, D-LAB, Comme des Garcons, Maison Margiela, Balenciaga, Loewe, Moncler, and The Row.',
)

// --- 4F Pins ---
g.pin(
  15,
  0.0,
  108.2,
  'hankyu4fShoesGallery',
  'mall',
  '阪急 4F 鞋履画廊',
  'Hankyu 4F Shoes Gallery',
  '阪急うめだ本店 4F シューズギャラリー',
  '覆盖阪急百货梅田本店四层南翼与东南翼的西日本旗舰女鞋殿堂，汇集爱马仕、香奈儿、迪奥、古驰、普拉达鞋履专柜，以及 Christian Louboutin、Manolo Blahnik、Jimmy Choo 与明亮鞋履展柜及试鞋软凳。',
  'Expansive flagship women footwear gallery spanning the south and southeast wings of Hankyu Umeda Main Store 4F, uniting Hermes, Chanel, Dior, Gucci, and Prada shoe salons alongside Christian Louboutin, Manolo Blahnik, Jimmy Choo, illuminated vitrines, and fitting poufs.',
)

g.pin(
  15,
  -46.8,
  48.6,
  'hankyu4fBicerin',
  'mall',
  '阪急 4F Al Bicerin 咖啡厅',
  'Hankyu 4F Al Bicerin Cafe',
  'カフェ ビチェリン 阪急うめだ本店',
  '源自1763年意大利都灵的老字号咖啡沙龙，位于阪急四层JR侧电梯北邻，以深胡桃木与黄铜复古门楣、玻璃甜点柜、祖母绿布艺餐桌与招牌分层巧克力咖啡闻名。',
  'Historic Turin cafe salon founded in 1763, tucked beside the JR-side elevators on Hankyu Umeda Main Store 4F with oak-and-walnut framing, brass fascia, glass pastry display, and walk-in emerald-cloth tables.',
  { aliases: ['Al Bicerin', 'Bicerin', 'ビチェリン'] },
)

g.pin(
  15,
  -16.5,
  54.5,
  'hankyu4fContemporary',
  'mall',
  '阪急 4F 当代女装',
  'Hankyu 4F Contemporary Fashion',
  '阪急うめだ本店 4F 婦人服コンテンポラリー',
  '阪急百货梅田本店四层北中部当代女装卖场，汇聚 SNIDEL、Theory、Enfold、Polo Ralph Lauren、Paul Smith、FRAY I.D、CLANE 与 Kotokoto Stage 41 快闪展台。',
  'North and central contemporary womenswear floor on Hankyu Umeda Main Store 4F featuring SNIDEL, Theory, Enfold, Polo Ralph Lauren, Paul Smith, FRAY I.D, CLANE, and Kotokoto Stage 41.',
)

// --- 5F Pins ---
g.pin(
  18,
  -16.5,
  57.0,
  'hankyu5fLuxury',
  'mall',
  '阪急 5F 顶奢殿堂',
  'Hankyu 5F HANKYU LUXURY',
  '阪急うめだ本店 5F HANKYU LUXURY',
  '2026年3月由设计师柳原照弘操刀大改装启幕的顶奢旗舰层，以温润洞石石门、香槟古铜收边与石灰岩长廊呈现 Chanel、Louis Vuitton、Dior、Prada、Fendi、Celine、Saint Laurent、Gucci、Max Mara、Loro Piana 与 Brunello Cucinelli 等国际名品。',
  'Grand luxury flagship floor renovated in March 2026 by Teruhiro Yanagihara with honed travertine stone portals, champagne-bronze reveals, and warm limestone galleries uniting Chanel, Louis Vuitton, Dior, Prada, Fendi, Celine, Saint Laurent, Gucci, Max Mara, Loro Piana, and Brunello Cucinelli.',
  { aliases: ['HANKYU LUXURY', 'Hankyu Luxury 5F'] },
)

g.pin(
  18,
  -44.8,
  51.2,
  'hankyu5fBvlgariCafe',
  'mall',
  '阪急 5F 宝格丽大阪咖啡厅',
  'Hankyu 5F Bvlgari Osaka Cafe',
  'ブルガリ オオサカ カフェ',
  '位于阪急百货五层JR侧电梯北邻的高奢意式沙龙，黑金大理石门楣搭配罗马洞石圆柱、琥珀色手工巧克力展柜、胡桃木竖纹墙面与白色大理石餐桌，氛围静谧雅致。',
  'Italian luxury cafe beside the JR-side elevators on Hankyu Umeda Main Store 5F, distinguished by a black-and-gold veined marble lintel, Roman travertine entry columns, amber chocolate vitrine, fluted walnut salon walls, and white marble tables.',
  { aliases: ['Bvlgari Cafe', 'Bvlgari Osaka Cafe', 'ブルガリカフェ'] },
)

g.pin(
  18,
  -3.5,
  62.0,
  'hankyu5fJewelryGallery',
  'mall',
  '阪急 5F 顶级珠宝画廊',
  'Hankyu 5F Jewelry Gallery',
  '阪急うめだ本店 5F ジュエリーギャラリー',
  '环绕五层东侧与中北部的世界顶级高级珠宝殿堂，集结 Harry Winston、Tiffany & Co.、Cartier、Van Cleef & Arpels、Graff 与 Bvlgari 旗舰精品店。',
  'High-jewelry gallery lining the north-central and east Concourse promenade of Hankyu Umeda Main Store 5F with Harry Winston, Tiffany & Co., Cartier, Van Cleef & Arpels, Graff, and Bvlgari.',
)

// ============================================================================
// 7. Staff (Strictly >= 0.30 m Inside Solid Colliders) & Meeting Points
// ============================================================================

function uvSpawn(y: HankyuMidLowFloorY, u: number, v: number, localYaw: number): Spawn {
  const [x, z] = hankyuLocal(u, v)
  return { x, y, z, yaw: hankyuSite.yaw + localYaw }
}

function faceToLocalYaw(face: HankyuFaceDir): number {
  if (face === 'S') return 0
  if (face === 'N') return pi
  if (face === 'E') return halfPi
  return -halfPi
}

const staffList: HankyuMidLowStaffSpec[] = []

for (const s of hankyuMidLowShops) {
  if (!s.staffed) continue
  const localYaw = s.angle + faceToLocalYaw(s.face)
  staffList.push({ ...uvSpawn(s.y, s.u, s.v, localYaw), role: 'retail' })
}

// Signature cafe baristas & pastry staff inside each cafe counter collider
staffList.push(
  { ...uvSpawn(12, -29.5, 67.0, 0), role: 'food' },
  { ...uvSpawn(12, -25.5, 67.0, 0), role: 'food' },
  { ...uvSpawn(15, -57.2, 46.5, halfPi), role: 'food' },
  { ...uvSpawn(15, -57.2, 50.5, halfPi), role: 'food' },
  { ...uvSpawn(18, -56.5, 49.8, halfPi), role: 'food' },
  { ...uvSpawn(18, -56.5, 52.2, halfPi), role: 'food' },
)

export const hankyuMidLowStaff: readonly HankyuMidLowStaffSpec[] = staffList

export const hankyuMidLowMeetingPoints: readonly Spawn[] = [
  // 3F evening shoppers (BEYOND WORLD, Marni Flower Cafe, Fragrance Street, Mode)
  uvSpawn(12, -33.0, 38.0, pi), // Admiring BEYOND WORLD sculpted stainless mushroom columns
  uvSpawn(12, -20.0, 54.5, -halfPi), // Browsing Gentle Monster eyewear vitrines
  uvSpawn(12, -2.5, 31.0, halfPi), // Sampling Diptyque & Jo Malone fragrances
  uvSpawn(12, -27.5, 70.0, pi), // Ordering at Marni Flower Cafe counter
  uvSpawn(12, 8.0, 95.0, 0), // Viewing Maison Margiela & Comme des Garcons
  uvSpawn(12, 20.5, 116.0, halfPi), // Entering The Row & Moncler SE gallery
  // 4F evening shoppers (Contemporary Fashion, Al Bicerin, Shoes Gallery)
  uvSpawn(15, -26.5, 37.5, 0), // Viewing FRAY I.D & SNIDEL contemporary fashion
  uvSpawn(15, -2.0, 62.0, halfPi), // Browsing Enfold & Theory on Concourse side
  uvSpawn(15, -45.5, 48.6, -halfPi), // Stepping into Al Bicerin Turin cafe
  uvSpawn(15, -1.0, 107.8, pi), // Admiring Louboutin & Manolo Blahnik shoe vitrines
  uvSpawn(15, 20.5, 102.0, halfPi), // Entering Hermes Shoes Boutique
  uvSpawn(15, 20.5, 130.0, halfPi), // Viewing Chanel & Gucci Shoes salon
  // 5F evening shoppers (HANKYU LUXURY, Jewelry Gallery, Bvlgari Osaka Cafe)
  uvSpawn(18, -32.0, 36.5, pi), // Admiring Chanel flagship under 5F stone portal
  uvSpawn(18, -2.5, 24.0, halfPi), // Viewing Tiffany & Co. Jewelry Gallery
  uvSpawn(18, -45.2, 51.0, -halfPi), // Entering BVLGARI OSAKA CAFE
  uvSpawn(18, -40.8, 74.0, -halfPi), // Visiting Dior & Prada luxury boutiques
  uvSpawn(18, -2.5, 62.5, halfPi), // Browsing Cartier & Van Cleef & Arpels
  uvSpawn(18, 2.0, 94.8, 0), // Visiting Gucci & Brunello Cucinelli south wing
]

// ============================================================================
// 8. Pedestrian Crowd Lanes (Strictly Clear of All Solids, Wells & Lifts!)
// ============================================================================

for (const y of HANKYU_MIDLOW_FLOORS) {
  // 1. North Diagonal Boulevard running parallel to North shopfronts (inward = 8.6 m)
  {
    const [u0, v0] = hankyuNorthRowUV(10.0, 8.6)
    const [u1, v1] = hankyuNorthRowUV(70.0, 8.6)
    g.lane(y, u0, v0, u1, v1, 10)
  }
  // 2. Central Grand N-S Cathedral Avenue (u = -16.0 clear of [-18,*] and [-15.5,*]? No: use u = -15.5?
  //    Wait: columns are at u = -18.0 (v=26,44,62,80) and u = -15.5 (v=102,120).
  //    So u = -15.2 is 2.8 m east of [-18,*], and shifts to u = -13.2 south of v=86!)
  g.lane(y, -15.2, 20.0, -15.2, 86.0, 10)
  g.lane(y, -13.2, 86.0, -13.2, 134.0, 10)
  // 3. West Spine Promenade (east of JR Lift Clear u1=-41.2, west of column [-36.5, 76/92])
  g.lane(y, -39.5, 67.5, -39.5, 94.0, 7)
  // 4. East Concourse Promenade (west of East wall shops u0=0.2, south & north of Concourse escalators)
  g.lane(y, -2.0, 13.0, -2.0, 37.0, 6)
  g.lane(y, -1.8, 56.5, -1.8, 86.5, 8)
  // 5. Cross-Building E-W Boulevards
  //    North-Mid E-W (v = 35.8, between North islands & Concourse/Fendi/Bicerin)
  g.lane(y, -42.0, 35.8, -2.5, 35.8, 7)
  //    JR-Lift South Threshold E-W (v = 64.0, cleanly south of column [-18,62] & JR Lift, north of Marni/Dior/Celine!)
  g.lane(y, -39.0, 64.0, -2.0, 64.0, 8)
  //    Mid-South Grand E-W Boulevard (v = 87.5, cleanly south of columns [-18,80]/[2.5,82], north of [-36.5,92]!)
  g.lane(y, -38.5, 87.5, 3.0, 87.5, 9)
  //    South Wing North Promenade (v = 95.0, connecting West -> Central -> SE Wing!)
  g.lane(y, -19.0, 95.0, 38.0, 95.0, 10)
  //    South Wing Mid Promenade (v = 108.2 on 3F/5F; split around 4F Shoes Gallery poufs at v = 108.2!)
  if (y === 15) {
    g.lane(y, -13.5, 106.5, 16.2, 106.5, 8)
    g.lane(y, -13.5, 110.0, 38.0, 110.0, 8)
  } else {
    g.lane(y, -13.5, 108.2, 38.0, 108.2, 9)
  }
  //    South Wing Lower Promenade (v = 122.2, cleanly east of SW boutiques u1=-20.5 & north of Midosuji escalators!)
  g.lane(y, -18.5, 122.2, 16.0, 122.2, 8)
  //    SE Wing Vertical Gallery (u = 20.6, cleanly east of columns [18.5, 106/124] & west of SE boutiques u0=22.5!)
  g.lane(y, 20.6, 95.5, 20.6, 136.0, 8)
  //    South Midosuji Promenade (v = 135.6, cleanly south of Midosuji escalators v<=134.15 & north of south wall v>=137.0!)
  g.lane(y, -18.0, 135.6, 19.5, 135.6, 7)
}

// ============================================================================
// 9. Load-Time Geometric Integrity Assertions (Self-Verifying Single Source)
//    Verifies EVERY OBB, column, seat, staff, pin, meeting point & lane:
//      - Strictly >= 0.80 m inside hankyuUpperOutlineUV
//      - Strictly outside HANKYU_LIFT_CLEAR_9F
//      - Strictly outside EVERY ramp well + 2.6 m longitudinal approach!
//      - Zero OBB-OBB overlaps on the same floor (exact 2D SAT)
// ============================================================================

function distToOutlineUV(u: number, v: number): number {
  let minD = Infinity
  for (let i = 0; i < hankyuUpperOutlineUV.length; i++) {
    const [au, av] = hankyuUpperOutlineUV[i]
    const [bu, bv] = hankyuUpperOutlineUV[(i + 1) % hankyuUpperOutlineUV.length]
    const du = bu - au
    const dv = bv - av
    const t = Math.max(0, Math.min(1, ((u - au) * du + (v - av) * dv) / (du * du + dv * dv)))
    const d = Math.hypot(u - (au + t * du), v - (av + t * dv))
    if (d < minD) minD = d
  }
  return minD
}

const ALL_RELEVANT_RAMP_SPECS: readonly HankyuMidRampSpec[] = [
  ...HANKYU_MIDLOW_RAMPS,
  ...HANKYU_MIDHIGH_RAMPS.filter((r) => r.fromY === 18),
]

function rampApproachBoxUV(r: HankyuMidRampSpec, approachAlong = 2.6, padSide = 0.45): LocalBox {
  const alongV = Math.abs(r.toUV[0] - r.fromUV[0]) < 0.01
  if (alongV) {
    return {
      u0: r.wellUV.u0 - padSide,
      u1: r.wellUV.u1 + padSide,
      v0: r.wellUV.v0 - approachAlong,
      v1: r.wellUV.v1 + approachAlong,
    }
  }
  return {
    u0: r.wellUV.u0 - approachAlong,
    u1: r.wellUV.u1 + approachAlong,
    v0: r.wellUV.v0 - padSide,
    v1: r.wellUV.v1 + padSide,
  }
}

function inAnyRampApproach(y: HankyuMidLowFloorY, u: number, v: number, approachAlong = 2.6, padSide = 0.45): string | null {
  for (const r of ALL_RELEVANT_RAMP_SPECS) {
    if (r.fromY !== y && r.toY !== y) continue
    if (inLocalBox(rampApproachBoxUV(r, approachAlong, padSide), u, v)) return r.id
  }
  return null
}

function obbCornersUV(o: TrackedUVObb, pad = 0): readonly Point[] {
  const c = Math.cos(o.angle)
  const s = Math.sin(o.angle)
  const hw = o.hw + pad
  const hd = o.hd + pad
  return [
    [o.u - hw * c - hd * s, o.v + hw * s - hd * c],
    [o.u + hw * c - hd * s, o.v - hw * s - hd * c],
    [o.u + hw * c + hd * s, o.v - hw * s + hd * c],
    [o.u - hw * c + hd * s, o.v + hw * s + hd * c],
  ]
}

function obbOverlapSatUV(a: TrackedUVObb, b: TrackedUVObb, pad = 0.04): boolean {
  const ca = obbCornersUV(a, pad / 2)
  const cb = obbCornersUV(b, pad / 2)
  const axes: readonly Point[] = [
    [Math.cos(a.angle), -Math.sin(a.angle)],
    [Math.sin(a.angle), Math.cos(a.angle)],
    [Math.cos(b.angle), -Math.sin(b.angle)],
    [Math.sin(b.angle), Math.cos(b.angle)],
  ]
  for (const [ax, av] of axes) {
    let minA = Infinity
    let maxA = -Infinity
    for (const [pu, pv] of ca) {
      const p = pu * ax + pv * av
      if (p < minA) minA = p
      if (p > maxA) maxA = p
    }
    let minB = Infinity
    let maxB = -Infinity
    for (const [pu, pv] of cb) {
      const p = pu * ax + pv * av
      if (p < minB) minB = p
      if (p > maxB) maxB = p
    }
    if (maxA <= minB || maxB <= minA) return false
  }
  return true
}

function pointInObbUV(o: TrackedUVObb, pu: number, pv: number, pad = 0): boolean {
  const du = pu - o.u
  const dv = pv - o.v
  const c = Math.cos(o.angle)
  const s = Math.sin(o.angle)
  const lu = du * c - dv * s
  const lv = du * s + dv * c
  return Math.abs(lu) <= o.hw + pad && Math.abs(lv) <= o.hd + pad
}

const allWorldRamps: readonly Ramp[] = [...hankyuMidLowRamps, ...hankyu5fOutgoingRamps]

// 9A. Verify every OBB against outline, HANKYU_LIFT_CLEAR_9F, ramps (+2.6 m approach) & pairwise SAT
for (const [i, box] of trackedObbs.entries()) {
  const c = Math.cos(box.angle)
  const s = Math.sin(box.angle)
  const stepsU = Math.max(2, Math.ceil((box.hw * 2) / 2.0))
  const stepsV = Math.max(2, Math.ceil((box.hd * 2) / 2.0))
  for (let iu = 0; iu <= stepsU; iu++) {
    const lu = -box.hw + (iu / stepsU) * (box.hw * 2)
    for (let iv = 0; iv <= stepsV; iv++) {
      const lv = -box.hd + (iv / stepsV) * (box.hd * 2)
      const su = box.u + lu * c + lv * s
      const sv = box.v - lu * s + lv * c
      if (!inHankyuUpperOutlineUV(su, sv) || distToOutlineUV(su, sv) < 0.8) {
        throw Error(
          `hankyuMidLowLayout: box "${box.id}" (y=${box.y}) UV (${su.toFixed(2)}, ${sv.toFixed(2)}) violates >=0.80 m outline margin (dist=${distToOutlineUV(su, sv).toFixed(2)})`,
        )
      }
      if (inHankyuLiftClearUV(su, sv, 0.1)) {
        throw Error(
          `hankyuMidLowLayout: box "${box.id}" (y=${box.y}) UV (${su.toFixed(2)}, ${sv.toFixed(2)}) intrudes on HANKYU_LIFT_CLEAR_9F`,
        )
      }
      if (box.kind !== 'column') {
        const hitRamp = inAnyRampApproach(box.y, su, sv, 2.6, 0.45)
        if (hitRamp) {
          throw Error(
            `hankyuMidLowLayout: box "${box.id}" (y=${box.y}) UV (${su.toFixed(2)}, ${sv.toFixed(2)}) intrudes on ramp "${hitRamp}" + 2.6 m approach`,
          )
        }
      }
      const [wx, wz] = hankyuLocal(su, sv)
      for (const r of allWorldRamps) {
        if (r.from.y !== box.y && r.to.y !== box.y) continue
        if (onRamp(r, wx, wz, 0.45)) {
          throw Error(`hankyuMidLowLayout: box "${box.id}" (y=${box.y}) intrudes on escalator ramp`)
        }
      }
    }
  }
  for (let j = i + 1; j < trackedObbs.length; j++) {
    const other = trackedObbs[j]
    if (other.y !== box.y) continue
    if (obbOverlapSatUV(box, other, 0.04)) {
      throw Error(`hankyuMidLowLayout: boxes "${box.id}" and "${other.id}" overlap on y=${box.y}`)
    }
  }
}

const cosHk = Math.cos(hankyuSite.yaw)
const sinHk = Math.sin(hankyuSite.yaw)
function toUV(x: number, z: number): Point {
  const dx = x - hankyuSite.x
  const dz = z - hankyuSite.z
  return [cosHk * dx - sinHk * dz, sinHk * dx + cosHk * dz]
}

function assertWalkableWorld(labelName: string, x: number, y: HankyuMidLowFloorY, z: number, clear: number) {
  const [u, v] = toUV(x, z)
  if (!inHankyuUpperOutlineUV(u, v) || distToOutlineUV(u, v) < 0.8) {
    throw Error(`hankyuMidLowLayout: ${labelName} UV (${u.toFixed(2)}, ${v.toFixed(2)}) y=${y} violates outline margin`)
  }
  if (inHankyuLiftClearUV(u, v, 0.1)) {
    throw Error(`hankyuMidLowLayout: ${labelName} UV (${u.toFixed(2)}, ${v.toFixed(2)}) y=${y} intrudes on lift clear`)
  }
  const hitRamp = inAnyRampApproach(y, u, v, 2.6, clear)
  if (hitRamp) {
    throw Error(`hankyuMidLowLayout: ${labelName} UV (${u.toFixed(2)}, ${v.toFixed(2)}) y=${y} intrudes on ramp ${hitRamp}`)
  }
  for (const box of trackedObbs) {
    if (box.y !== y) continue
    if (pointInObbUV(box, u, v, clear)) {
      throw Error(
        `hankyuMidLowLayout: ${labelName} UV (${u.toFixed(2)}, ${v.toFixed(2)}) y=${y} collides with "${box.id}" (clear=${clear})`,
      )
    }
  }
}

// 9B. Verify all 26 Seats
const seenSeatIds = new Set<string>()
for (const [i, s] of hankyuMidLowSeats.entries()) {
  if (seenSeatIds.has(s.id)) throw Error(`hankyuMidLowLayout: duplicate seat id "${s.id}"`)
  seenSeatIds.add(s.id)
  const fy = s.y as HankyuMidLowFloorY
  const [su, sv] = toUV(s.x, s.z)
  const insideSolid = trackedObbs.some((b) => b.y === fy && pointInObbUV(b, su, sv, -0.14))
  if (!insideSolid) {
    throw Error(`hankyuMidLowLayout: seat "${s.id}" cushion must sit >=0.14 m inside its solid collider`)
  }
  assertWalkableWorld(`seat.stand(${s.id})`, s.stand.x, fy, s.stand.z, 0.42)
  const dStand = Math.hypot(s.stand.x - s.x, s.stand.z - s.z)
  if (dStand > 1.2) {
    throw Error(`hankyuMidLowLayout: seat "${s.id}" stand distance ${dStand.toFixed(2)} m > 1.2 m`)
  }
  for (let j = i + 1; j < hankyuMidLowSeats.length; j++) {
    const o = hankyuMidLowSeats[j]
    if (o.y !== s.y) continue
    const sep = Math.hypot(o.stand.x - s.stand.x, o.stand.z - s.stand.z)
    if (sep < 0.85) {
      throw Error(`hankyuMidLowLayout: seat stands "${s.id}" and "${o.id}" too close (${sep.toFixed(2)} m < 0.85 m)`)
    }
  }
}

// 9C. Verify all Staff strictly >= 0.30 m inside solid colliders
for (const [i, st] of hankyuMidLowStaff.entries()) {
  const fy = st.y as HankyuMidLowFloorY
  const [su, sv] = toUV(st.x, st.z)
  const inside = trackedObbs.some((b) => b.y === fy && pointInObbUV(b, su, sv, -0.3))
  if (!inside) {
    throw Error(`hankyuMidLowLayout: staff #${i} UV (${su.toFixed(2)}, ${sv.toFixed(2)}) y=${st.y} not >=0.30 m inside a collider`)
  }
}

// 9D. Verify all MeetingPoints, Pins & Main Floor Anchors
for (const [i, mp] of hankyuMidLowMeetingPoints.entries()) {
  assertWalkableWorld(`meetingPoint #${i}`, mp.x, mp.y as HankyuMidLowFloorY, mp.z, 0.45)
}
const cjkRe = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/
const seenPinIds = new Set<string>()
for (const pin of hankyuMidLowPlan.pins) {
  if (seenPinIds.has(pin.id)) throw Error(`hankyuMidLowLayout: duplicate pin id "${pin.id}"`)
  seenPinIds.add(pin.id)
  assertWalkableWorld(`pin "${pin.id}"`, pin.x, pin.y as HankyuMidLowFloorY, pin.z, 0.55)
  if (cjkRe.test(pin.name.en) || cjkRe.test(pin.info.en)) {
    throw Error(`hankyuMidLowLayout: pin "${pin.id}" English copy contains CJK/kana characters`)
  }
}
for (const anchorId of ['hankyu3fBeyondWorld', 'hankyu4fShoesGallery', 'hankyu5fLuxury'] as const) {
  const anchor = hankyuMidLowPlan.pins.find((p) => p.id === anchorId)
  if (!anchor || anchor.arrival) {
    throw Error(`hankyuMidLowLayout: main floor anchor "${anchorId}" must exist WITHOUT arrival`)
  }
}

// 9E. Verify every crowd lane stays strictly clear along its entire run
for (const [idx, [ly, x0, z0, x1, z1]] of hankyuMidLowPlan.lanes.entries()) {
  const fy = ly as HankyuMidLowFloorY
  const steps = Math.max(8, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.65))
  for (let k = 0; k <= steps; k++) {
    const t = k / steps
    const lx = x0 + (x1 - x0) * t
    const lz = z0 + (z1 - z0) * t
    assertWalkableWorld(`lane #${idx} t=${t.toFixed(2)}`, lx, fy, lz, 0.48)
  }
}

// Suppress unused imports checked via core contract
void inRing
void localPoint
void HANKYU_LIFT_CLEAR_9F
void hankyuWellsOnFloor

// Canonical export aliases
export const hankyuMidLowAreas: readonly Area[] = hankyuMidLowPlan.areas
export const hankyuMidLowObstacles: readonly Rect[] = hankyuMidLowPlan.fixtures
export const hankyuMidLowLanes: readonly Lane[] = hankyuMidLowPlan.lanes
export const hankyuMidLowPlaces: readonly Place[] = hankyuMidLowPlan.pins
