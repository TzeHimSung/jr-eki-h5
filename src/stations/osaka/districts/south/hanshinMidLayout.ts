import {
  contains,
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
  HANSHIN_CEIL_SPECS,
  HANSHIN_LEVELS,
  HANSHIN_MID_OUTLINE,
  HANSHIN_MID_RAMPS,
  HANSHIN_UPPER_PIERS,
  HANSHIN_UPPER_RAMPS,
  inHanshinCoreClearance,
  inHanshinOutline,
  type Box2D,
} from './hanshinUpperCore.ts'

// ============================================================================
// Wave 1 — Hanshin Department Store Umeda Main Store 3F–7F Mid Retail Floors
// Pure Node-safe spatial, collision, seating, pin & crowd contract
// (ZERO Three.js / Canvas / DOM imports; runnable under --experimental-strip-types).
//
// Verified 2026-12-15 18:18 JST reality (official 3F–7F floor maps + photos):
//   - 3F (y = 12, ceil 14.66): Shoes, Bags & Wellness Cosmetics — Biople,
//     NIHONDO, L'Occitane, ETVOS, SABON, OSAJI, walk-in NE Cosme Kitchen
//     Adaptation, Motherhouse, COACH, FURLA, Ginza Kanematsu, Camper, Regal, ASICS.
//   - 4F (y = 15, ceil 17.66): Ladies' Fashion — Onward Closet Select, Pink House,
//     agnès b., Mila Owen, Lingerie Marché, walk-in NE Cafe Fruits, UNTITLED,
//     INDIVI, Jiyuku, 23区, Leilian, indoor greenery planter islands.
//   - 5F (y = 18, ceil 21.60): Ladies', Men's & Golf Fashion — Crystal Salon,
//     PLEATS PLEASE ISSEY MIYAKE, MARGARET HOWELL, agnès b., walk-in NE Cafe
//     Morozov, Polo Ralph Lauren, TUMI, PORTER, Samsonite, Descente Golf,
//     PEARLY GATES.
//   - 6F (y = 22, ceil 25.60): Baby, Kids, Family & Umeda Loft (May 2025 flagship)
//     — THE NORTH FACE, Columbia, MIKI HOUSE, petit main, walk-in NE Sesame Street
//     Market (Dec 2025 Kansai flagship w/ retro mosaic & yellow newsstand), and
//     walk-in East/South Umeda Loft (yellow metal mesh grids, stationery, beauty,
//     Loft Market & Loft Forum).
//   - 7F (y = 26, ceil 29.15): Living & MUJI — walk-in NW Afternoon Tea TEAROOM,
//     Quatre Saisons, Tree of Life, Towel Museum, Afternoon Tea LIVING, CLASKA,
//     walk-in NE Koholo Cafe, Laura Ashley, and walk-in South Wing flagship MUJI
//     (pale oak shelving rows, apparel, food, storage & living furniture).
// ============================================================================

export type HanshinMidFloorY = 12 | 15 | 18 | 22 | 26
export type HanshinFaceDir = 'north' | 'south' | 'east' | 'west'

export const HANSHIN_MID_FLOORS: readonly HanshinMidFloorY[] = [
  HANSHIN_LEVELS.F3,
  HANSHIN_LEVELS.F4,
  HANSHIN_LEVELS.F5,
  HANSHIN_LEVELS.F6,
  HANSHIN_LEVELS.F7,
] as const

export const HANSHIN_MID_CEIL_BY_Y: Readonly<
  Record<HanshinMidFloorY, { readonly ceilY: number; readonly topY: number; readonly maxShopH: number }>
> = {
  12: { ceilY: HANSHIN_CEIL_SPECS.F3.ceilY, topY: HANSHIN_CEIL_SPECS.F3.topY, maxShopH: 2.54 },
  15: { ceilY: HANSHIN_CEIL_SPECS.F4.ceilY, topY: HANSHIN_CEIL_SPECS.F4.topY, maxShopH: 2.54 },
  18: { ceilY: HANSHIN_CEIL_SPECS.F5.ceilY, topY: HANSHIN_CEIL_SPECS.F5.topY, maxShopH: 3.38 },
  22: { ceilY: HANSHIN_CEIL_SPECS.F6.ceilY, topY: HANSHIN_CEIL_SPECS.F6.topY, maxShopH: 3.38 },
  26: { ceilY: HANSHIN_CEIL_SPECS.F7.ceilY, topY: HANSHIN_CEIL_SPECS.F7.topY, maxShopH: 2.98 },
}

export type HanshinShopTheme =
  | 'wellnessBotanical'
  | 'wellnessIvory'
  | 'provenceYellow'
  | 'luxuryWalnut'
  | 'champagneBoutique'
  | 'redShoe'
  | 'athleticBlue'
  | 'blushSalon'
  | 'parisianMono'
  | 'minimalStone'
  | 'heritageGreen'
  | 'darkLuggage'
  | 'porterOrange'
  | 'silverLuggage'
  | 'golfNavy'
  | 'outdoorWood'
  | 'kidsPastel'
  | 'mikiRed'
  | 'loftWhite'
  | 'mujiOak'
  | 'livingWarm'
  | 'restroom'

export type HanshinMidShopSpec = {
  readonly id: string
  readonly y: HanshinMidFloorY
  readonly title: string
  readonly jp: string
  readonly sub: string
  readonly theme: HanshinShopTheme
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front: HanshinFaceDir
  readonly secondaryFront?: HanshinFaceDir
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly fasciaSub?: string
  readonly accent?: string
  /** Low island counter (display height <= 1.55 m) vs tall boutique bay. */
  readonly lowIsland?: boolean
  readonly staffed?: boolean
}

export type HanshinMidPropKind =
  | 'cafeCounter'
  | 'sesameNewsstand'
  | 'sesamePillarTree'
  | 'loftGridRack'
  | 'loftCashier'
  | 'loftMarketStage'
  | 'mujiGondola'
  | 'mujiCashier'
  | 'mujiShowroom'
  | 'greeneryPlanter'
  | 'guideMonolith'

export type HanshinMidPropSpec = {
  readonly id: string
  readonly y: HanshinMidFloorY
  readonly kind: HanshinMidPropKind
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front: HanshinFaceDir
  readonly label?: string
  readonly sub?: string
  readonly theme?: string
  readonly staffed?: boolean
  readonly staffRole?: 'food' | 'retail'
}

export type HanshinCafeTableSpec = {
  readonly id: string
  readonly y: HanshinMidFloorY
  readonly zone: 'cosmeKitchen' | 'cafeFruits' | 'cafeMorozov' | 'sesameStreet' | 'afternoonTea' | 'koholo'
  readonly x: number
  readonly z: number
  /** Orientation of chair pair: 'ew' puts chairs West & East; 'ns' puts chairs North & South. */
  readonly axis: 'ew' | 'ns'
  /** Optional single-chair window counter mode ('west' | 'east' | 'south' | 'north'). */
  readonly singleSide?: HanshinFaceDir
}

export type HanshinBenchSpec = {
  readonly id: string
  readonly y: HanshinMidFloorY
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly yaw: number
  readonly style: 'oak' | 'greenery' | 'loftYellow' | 'mujiOak'
  readonly seatCount: 2
}

export type HanshinMidStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

const pi = Math.PI
const halfPi = pi / 2

// ============================================================================
// 1. Floorplan Registration: 5 Boomerang Floor Slabs & 15 Stacked Escalators
// ============================================================================

export const hanshinMidPlan = floorplan()
const g = hanshinMidPlan.at()

for (const y of HANSHIN_MID_FLOORS) {
  g.polygon(y, HANSHIN_MID_OUTLINE as Point[], 'mall')
}

// Register all 15 stacked paired escalators (2F->3F, 3F->4F, 4F->5F, 5F->6F, 6F->7F)
for (const r of HANSHIN_MID_RAMPS) {
  g.stairs(r.fromY, r.x0, r.z0, r.x1, r.z1, r.w, r.paired ? 'pair' : true, r.toY - r.fromY)
}
export const hanshinMidRamps: readonly Ramp[] = hanshinMidPlan.ramps

// Structural columns aligned with 1F/2F HANSHIN_UPPER_PIERS, skipping any pier
// that falls inside an active lift or escalator clearance zone (notably [51.21, 195.7]
// which lies inside HANSHIN_WEST_LIFT.clearBox).
export const hanshinMidPiersByY: Readonly<Record<HanshinMidFloorY, readonly Point[]>> = {
  12: HANSHIN_UPPER_PIERS.filter(([x, z]) => !inHanshinCoreClearance(x, z, 12, 0.5)),
  15: HANSHIN_UPPER_PIERS.filter(([x, z]) => !inHanshinCoreClearance(x, z, 15, 0.5)),
  18: HANSHIN_UPPER_PIERS.filter(([x, z]) => !inHanshinCoreClearance(x, z, 18, 0.5)),
  22: HANSHIN_UPPER_PIERS.filter(([x, z]) => !inHanshinCoreClearance(x, z, 22, 0.5)),
  26: HANSHIN_UPPER_PIERS.filter(([x, z]) => !inHanshinCoreClearance(x, z, 26, 0.5)),
}

// Track all registered boxes for load-time geometric verification
type TrackedBox = {
  readonly id: string
  readonly y: HanshinMidFloorY
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly isPier?: boolean
}
const trackedBoxes: TrackedBox[] = []

function addAxisBox(
  id: string,
  y: HanshinMidFloorY,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  height: number,
  isPier = false,
) {
  trackedBoxes.push({ id, y, x0, x1, z0, z1, isPier })
  g.block(y, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, height)
}

for (const y of HANSHIN_MID_FLOORS) {
  const pierH = HANSHIN_MID_CEIL_BY_Y[y].ceilY - y - 0.04
  for (const [idx, [px, pz]] of hanshinMidPiersByY[y].entries()) {
    addAxisBox(`pier-${y}-${idx}`, y, px - 0.48, px + 0.48, pz - 0.48, pz + 0.48, pierH, true)
  }
}

// ============================================================================
// 2. Authentic 3F–7F Anchor Shops & Boutiques (2026-12-15 Official Maps)
// ============================================================================

export const hanshinMidShops: readonly HanshinMidShopSpec[] = [
  // --------------------------- 3F (y = 12): Shoes, Bags & Wellness ---------------------------
  {
    id: '3f-biople',
    y: 12,
    title: 'Biople',
    jp: 'ビープル',
    sub: 'ORGANIC WELLNESS & BEAUTY',
    theme: 'wellnessBotanical',
    x0: 24.0,
    x1: 37.0,
    z0: 188.4,
    z1: 194.2,
    height: 2.52,
    front: 'south',
    fasciaBg: '#2e4a38',
    fasciaFg: '#faf6ee',
    fasciaSub: '#c8d8be',
    accent: '#90b476',
    staffed: true,
  },
  {
    id: '3f-nihondo',
    y: 12,
    title: 'NIHONDO KAMPO',
    jp: 'ニホンドウ漢方ブティック',
    sub: 'HERBAL WELLNESS & TEA',
    theme: 'wellnessIvory',
    x0: 84.0,
    x1: 96.5,
    z0: 188.4,
    z1: 193.0,
    height: 2.52,
    front: 'south',
    fasciaBg: '#f4efe4',
    fasciaFg: '#352b22',
    fasciaSub: '#7b6c5a',
    accent: '#8a6b44',
  },
  {
    id: '3f-osaji',
    y: 12,
    title: 'OSAJI',
    jp: 'オサジ',
    sub: 'SENSITIVE SKINCARE & FRAGRANCE',
    theme: 'wellnessIvory',
    x0: 24.0,
    x1: 33.5,
    z0: 204.2,
    z1: 211.0,
    height: 2.5,
    front: 'east',
    fasciaBg: '#f5f2eb',
    fasciaFg: '#262422',
    fasciaSub: '#736d66',
    accent: '#b4a898',
  },
  {
    id: '3f-sabon',
    y: 12,
    title: 'SABON',
    jp: 'サボン',
    sub: 'BODY CARE · WATER WELL BAR',
    theme: 'wellnessBotanical',
    x0: 24.0,
    x1: 33.5,
    z0: 213.2,
    z1: 221.0,
    height: 2.5,
    front: 'east',
    fasciaBg: '#2e2926',
    fasciaFg: '#f8f2e6',
    fasciaSub: '#d0bc98',
    accent: '#c8a66c',
    staffed: true,
  },
  {
    id: '3f-etvos',
    y: 12,
    title: 'ETVOS',
    jp: 'エトヴォス',
    sub: 'MINERAL COSMETICS · CERAMIDE',
    theme: 'wellnessIvory',
    x0: 44.5,
    x1: 55.5,
    z0: 204.5,
    z1: 211.5,
    height: 2.48,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#eee7db',
    fasciaFg: '#2a2622',
    fasciaSub: '#786e62',
    accent: '#bda684',
    lowIsland: true,
  },
  {
    id: '3f-loccitane',
    y: 12,
    title: "L'OCCITANE",
    jp: 'ロクシタン',
    sub: 'EN PROVENCE · BOTANICAL CARE',
    theme: 'provenceYellow',
    x0: 63.5,
    x1: 79.5,
    z0: 204.5,
    z1: 211.5,
    height: 2.48,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#f4cc3c',
    fasciaFg: '#241c14',
    fasciaSub: '#5a441e',
    accent: '#c48618',
    lowIsland: true,
    staffed: true,
  },
  {
    id: '3f-hiroko-admj',
    y: 12,
    title: 'HIROKO HAYASHI · ADMJ',
    jp: 'ヒロコハヤシ・ADMJ',
    sub: 'SMALL LEATHER GOODS & WALLETS',
    theme: 'champagneBoutique',
    x0: 84.5,
    x1: 95.5,
    z0: 204.5,
    z1: 211.5,
    height: 2.48,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#f2ece2',
    fasciaFg: '#2c2520',
    fasciaSub: '#766b5e',
    accent: '#bfa06e',
    lowIsland: true,
  },
  {
    id: '3f-restroom-w',
    y: 12,
    title: 'RESTROOMS',
    jp: 'お手洗い',
    sub: 'ACCESSIBLE · POWDER ROOM',
    theme: 'restroom',
    x0: 24.0,
    x1: 33.5,
    z0: 226.5,
    z1: 235.5,
    height: 2.54,
    front: 'east',
    fasciaBg: '#463f38',
    fasciaFg: '#faf6ee',
    fasciaSub: '#cfc4b2',
    accent: '#c4a674',
  },
  {
    id: '3f-coach',
    y: 12,
    title: 'COACH',
    jp: 'コーチ',
    sub: 'NEW YORK · LEATHER HANDBAGS',
    theme: 'luxuryWalnut',
    x0: 47.5,
    x1: 61.5,
    z0: 226.5,
    z1: 235.0,
    height: 2.52,
    front: 'north',
    fasciaBg: '#271e18',
    fasciaFg: '#faf5ea',
    fasciaSub: '#cbb896',
    accent: '#c8a05e',
    staffed: true,
  },
  {
    id: '3f-furla',
    y: 12,
    title: 'FURLA',
    jp: 'フルラ',
    sub: 'ITALY · BAGS & ACCESSORIES',
    theme: 'champagneBoutique',
    x0: 64.5,
    x1: 79.5,
    z0: 226.5,
    z1: 235.0,
    height: 2.52,
    front: 'north',
    fasciaBg: '#f6f1e8',
    fasciaFg: '#282320',
    fasciaSub: '#786e64',
    accent: '#c4a87e',
  },
  {
    id: '3f-motherhouse',
    y: 12,
    title: 'MOTHERHOUSE',
    jp: 'マザーハウス',
    sub: 'ARTISAN LEATHER BAGS & JEWELRY',
    theme: 'luxuryWalnut',
    x0: 120.5,
    x1: 129.0,
    z0: 221.0,
    z1: 226.5,
    height: 2.5,
    front: 'north',
    secondaryFront: 'west',
    fasciaBg: '#463428',
    fasciaFg: '#faf4ea',
    fasciaSub: '#d6bfa0',
    accent: '#c69458',
    lowIsland: true,
  },
  {
    id: '3f-kanematsu',
    y: 12,
    title: 'GINZA KANEMATSU',
    jp: '銀座かねまつ',
    sub: 'LADIES SHOES & BAGS',
    theme: 'champagneBoutique',
    x0: 125.0,
    x1: 131.5,
    z0: 243.5,
    z1: 255.0,
    height: 2.52,
    front: 'east',
    fasciaBg: '#f3eee4',
    fasciaFg: '#2c2520',
    fasciaSub: '#7a6c5e',
    accent: '#b99664',
  },
  {
    id: '3f-camper',
    y: 12,
    title: 'CAMPER',
    jp: 'カンペール',
    sub: 'MALLORCA · FOOTWEAR',
    theme: 'redShoe',
    x0: 141.5,
    x1: 149.0,
    z0: 245.5,
    z1: 257.5,
    height: 2.52,
    front: 'west',
    fasciaBg: '#c82024',
    fasciaFg: '#ffffff',
    fasciaSub: '#f8d8d6',
    accent: '#ffffff',
    staffed: true,
  },
  {
    id: '3f-regal',
    y: 12,
    title: 'REGAL',
    jp: 'リーガル',
    sub: 'CLASSIC LEATHER SHOES',
    theme: 'luxuryWalnut',
    x0: 144.5,
    x1: 153.5,
    z0: 262.0,
    z1: 274.5,
    height: 2.52,
    front: 'west',
    fasciaBg: '#32241c',
    fasciaFg: '#faf5ea',
    fasciaSub: '#d2bd9a',
    accent: '#c4985a',
  },
  {
    id: '3f-colehaan-ecco',
    y: 12,
    title: 'COLE HAAN · ECCO',
    jp: 'コールハーン・エコー',
    sub: 'COMFORT & DRESS FOOTWEAR',
    theme: 'minimalStone',
    x0: 146.5,
    x1: 156.5,
    z0: 278.0,
    z1: 290.5,
    height: 2.52,
    front: 'west',
    fasciaBg: '#2b2d32',
    fasciaFg: '#f8f8f6',
    fasciaSub: '#c2c6cc',
    accent: '#a8b0ba',
  },
  {
    id: '3f-kitamura',
    y: 12,
    title: 'KITAMURA · FITFIT',
    jp: 'キタムラ・フィットフィット',
    sub: 'YOKOHAMA BAGS & SHOES',
    theme: 'champagneBoutique',
    x0: 125.0,
    x1: 128.6,
    z0: 264.0,
    z1: 281.0,
    height: 2.5,
    front: 'east',
    fasciaBg: '#263854',
    fasciaFg: '#faf7f0',
    fasciaSub: '#c8d2e2',
    accent: '#d6b676',
  },
  {
    id: '3f-asics',
    y: 12,
    title: 'ASICS WALKING',
    jp: 'アシックス ウォーキング',
    sub: 'RUNWALK · PEDALA · FIT STUDIO',
    theme: 'athleticBlue',
    x0: 151.5,
    x1: 160.5,
    z0: 299.0,
    z1: 314.0,
    height: 2.52,
    front: 'west',
    fasciaBg: '#0c2864',
    fasciaFg: '#ffffff',
    fasciaSub: '#bed2f6',
    accent: '#4da2f0',
    staffed: true,
  },

  // --------------------------- 4F (y = 15): Ladies' Fashion ---------------------------
  {
    id: '4f-restroom-w',
    y: 15,
    title: 'RESTROOMS',
    jp: 'お手洗い',
    sub: 'LADIES · ACCESSIBLE',
    theme: 'restroom',
    x0: 24.0,
    x1: 33.5,
    z0: 188.4,
    z1: 195.0,
    height: 2.54,
    front: 'south',
    fasciaBg: '#463f38',
    fasciaFg: '#faf6ee',
    fasciaSub: '#cfc4b2',
    accent: '#c4a674',
  },
  {
    id: '4f-onward',
    y: 15,
    title: 'ONWARD CLOSET SELECT',
    jp: 'オンワードクローゼットセレクト',
    sub: 'LADIES FASHION · CLICK & TRY',
    theme: 'minimalStone',
    x0: 84.0,
    x1: 96.5,
    z0: 188.4,
    z1: 193.0,
    height: 2.52,
    front: 'south',
    fasciaBg: '#f6f4ee',
    fasciaFg: '#222426',
    fasciaSub: '#6e7278',
    accent: '#a69680',
    staffed: true,
  },
  {
    id: '4f-pinkhouse',
    y: 15,
    title: 'PINK HOUSE',
    jp: 'ピンクハウス',
    sub: 'ROMANTIC FLORAL FASHION',
    theme: 'blushSalon',
    x0: 24.0,
    x1: 33.5,
    z0: 204.2,
    z1: 217.5,
    height: 2.52,
    front: 'east',
    fasciaBg: '#f6e8ea',
    fasciaFg: '#4c262e',
    fasciaSub: '#8e5e68',
    accent: '#d68c9a',
  },
  {
    id: '4f-agnesb',
    y: 15,
    title: 'To b. by agnès b.',
    jp: 'トゥービー バイ アニエスベー',
    sub: 'PARIS · MODERN CASUAL',
    theme: 'parisianMono',
    x0: 44.5,
    x1: 55.5,
    z0: 204.5,
    z1: 211.5,
    height: 2.48,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#1c1d20',
    fasciaFg: '#ffffff',
    fasciaSub: '#cfd2d8',
    accent: '#e8e8e6',
    lowIsland: true,
    staffed: true,
  },
  {
    id: '4f-override',
    y: 15,
    title: 'override · BARNYARDSTORM',
    jp: 'オーバーライド・バンヤードストーム',
    sub: 'MILLINERY & CONTEMPORARY STYLE',
    theme: 'minimalStone',
    x0: 63.5,
    x1: 79.5,
    z0: 204.5,
    z1: 211.5,
    height: 2.48,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#f0ece4',
    fasciaFg: '#282522',
    fasciaSub: '#746c64',
    accent: '#b89d74',
    lowIsland: true,
  },
  {
    id: '4f-something',
    y: 15,
    title: 'SOMETHING · SWEET CAMEL',
    jp: 'サムシング・スウィートキャメル',
    sub: 'DENIM & EVERYDAY WEAR',
    theme: 'minimalStone',
    x0: 84.5,
    x1: 95.5,
    z0: 204.5,
    z1: 211.5,
    height: 2.48,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#273850',
    fasciaFg: '#f8f8f6',
    fasciaSub: '#c0cedc',
    accent: '#9eb6d4',
    lowIsland: true,
  },
  {
    id: '4f-lingerie',
    y: 15,
    title: 'LINGERIE MARCHÉ',
    jp: 'ランジェリーマルシェ（ワコール・トリンプ）',
    sub: 'INTIMATE APPAREL SALON',
    theme: 'blushSalon',
    x0: 24.5,
    x1: 42.0,
    z0: 226.5,
    z1: 235.0,
    height: 2.52,
    front: 'north',
    fasciaBg: '#f6eee9',
    fasciaFg: '#443230',
    fasciaSub: '#866c68',
    accent: '#cfa49e',
  },
  {
    id: '4f-milaowen',
    y: 15,
    title: 'Mila Owen',
    jp: 'ミラオーウェン',
    sub: 'NEXT BASIC · TOKYO LADIES',
    theme: 'champagneBoutique',
    x0: 63.0,
    x1: 79.5,
    z0: 226.5,
    z1: 235.0,
    height: 2.52,
    front: 'north',
    fasciaBg: '#f5f2ec',
    fasciaFg: '#222120',
    fasciaSub: '#726c66',
    accent: '#baa078',
    staffed: true,
  },
  {
    id: '4f-untitled',
    y: 15,
    title: 'UNTITLED',
    jp: 'アンタイトル',
    sub: 'MODERN CAREER WARDROBE',
    theme: 'champagneBoutique',
    x0: 125.0,
    x1: 131.5,
    z0: 243.5,
    z1: 255.0,
    height: 2.52,
    front: 'east',
    fasciaBg: '#f1ebe0',
    fasciaFg: '#28231e',
    fasciaSub: '#786b5e',
    accent: '#be9a64',
    staffed: true,
  },
  {
    id: '4f-indivi',
    y: 15,
    title: 'INDIVI',
    jp: 'インディヴィ',
    sub: 'SHARP CONTEMPORARY FASHION',
    theme: 'minimalStone',
    x0: 125.0,
    x1: 131.5,
    z0: 257.5,
    z1: 269.0,
    height: 2.52,
    front: 'east',
    fasciaBg: '#f4f3ef',
    fasciaFg: '#1e2024',
    fasciaSub: '#6a6e74',
    accent: '#30343a',
  },
  {
    id: '4f-jiyuku',
    y: 15,
    title: '自由区  JIYUKU',
    jp: '自由区',
    sub: 'ADULT RELAXED ELEGANCE',
    theme: 'livingWarm',
    x0: 125.0,
    x1: 130.5,
    z0: 271.5,
    z1: 282.5,
    height: 2.52,
    front: 'east',
    fasciaBg: '#f2ece2',
    fasciaFg: '#322922',
    fasciaSub: '#7d6e60',
    accent: '#b48c5e',
  },
  {
    id: '4f-sybilla',
    y: 15,
    title: 'Sybilla · VIVIENNE TAM',
    jp: 'シビラ・ヴィヴィアン タム',
    sub: 'DESIGNER COLOR & SILK',
    theme: 'wellnessBotanical',
    x0: 141.5,
    x1: 148.8,
    z0: 244.0,
    z1: 254.5,
    height: 2.52,
    front: 'west',
    fasciaBg: '#274238',
    fasciaFg: '#f8f5ec',
    fasciaSub: '#bdd0c6',
    accent: '#c8a868',
  },
  {
    id: '4f-leilian',
    y: 15,
    title: 'Leilian',
    jp: 'レリアン',
    sub: 'ELEGANT LADIES TAILORING',
    theme: 'champagneBoutique',
    x0: 144.5,
    x1: 153.5,
    z0: 258.5,
    z1: 271.0,
    height: 2.52,
    front: 'west',
    fasciaBg: '#2a2420',
    fasciaFg: '#faf5ea',
    fasciaSub: '#d2bc94',
    accent: '#d0ae6a',
  },
  {
    id: '4f-23ku',
    y: 15,
    title: '23区  NIJYUSANKU',
    jp: '23区',
    sub: 'TOKYO TIMELESS WARDROBE',
    theme: 'luxuryWalnut',
    x0: 146.5,
    x1: 156.5,
    z0: 275.0,
    z1: 290.0,
    height: 2.52,
    front: 'west',
    fasciaBg: '#f3ede3',
    fasciaFg: '#28221e',
    fasciaSub: '#7a6c5e',
    accent: '#826248',
    staffed: true,
  },
  {
    id: '4f-lsize',
    y: 15,
    title: '23区 L · HIROKO BIS',
    jp: '大きいサイズの婦人服',
    sub: 'EXTENDED SIZE SALON',
    theme: 'minimalStone',
    x0: 151.5,
    x1: 160.5,
    z0: 299.0,
    z1: 314.0,
    height: 2.52,
    front: 'west',
    fasciaBg: '#f2eee6',
    fasciaFg: '#2a2622',
    fasciaSub: '#787066',
    accent: '#b4986a',
  },

  // --------------------------- 5F (y = 18): Ladies', Men's & Golf ---------------------------
  {
    id: '5f-crystal',
    y: 18,
    title: 'CRYSTAL SALON',
    jp: 'クリスタルサロン',
    sub: 'MEMBERS LOUNGE · RESTROOMS',
    theme: 'luxuryWalnut',
    x0: 24.0,
    x1: 36.0,
    z0: 188.4,
    z1: 197.0,
    height: 3.36,
    front: 'south',
    fasciaBg: '#32261e',
    fasciaFg: '#f8f2e4',
    fasciaSub: '#cfb88c',
    accent: '#d4b272',
  },
  {
    id: '5f-margaret',
    y: 18,
    title: 'MARGARET HOWELL',
    jp: 'マーガレット・ハウエル',
    sub: 'LONDON · MODERN BRITISH STYLE',
    theme: 'minimalStone',
    x0: 84.0,
    x1: 96.5,
    z0: 188.4,
    z1: 193.0,
    height: 3.36,
    front: 'south',
    fasciaBg: '#f4f2ec',
    fasciaFg: '#222220',
    fasciaSub: '#706e68',
    accent: '#8a867c',
    staffed: true,
  },
  {
    id: '5f-zucca',
    y: 18,
    title: 'ZUCCa · CONSULTING',
    jp: 'ズッカ・ファッションコンサルティング',
    sub: 'CONTEMPORARY DESIGN STUDIO',
    theme: 'parisianMono',
    x0: 24.0,
    x1: 33.5,
    z0: 204.2,
    z1: 219.5,
    height: 3.34,
    front: 'east',
    fasciaBg: '#25262a',
    fasciaFg: '#ffffff',
    fasciaSub: '#bfc3ca',
    accent: '#9ea4ae',
  },
  {
    id: '5f-pleats',
    y: 18,
    title: 'PLEATS PLEASE ISSEY MIYAKE',
    jp: 'プリーツ プリーズ イッセイ ミヤケ',
    sub: 'TOKYO · ARCHITECTURAL PLEATS',
    theme: 'minimalStone',
    x0: 44.5,
    x1: 56.0,
    z0: 204.5,
    z1: 212.0,
    height: 3.3,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#fafafa',
    fasciaFg: '#16181c',
    fasciaSub: '#686c74',
    accent: '#202226',
    staffed: true,
  },
  {
    id: '5f-agnesb-fh',
    y: 18,
    title: 'agnès b. FEMME & HOMME',
    jp: 'アニエスベー ファム＆オム',
    sub: 'PARIS · LADIES & MENS',
    theme: 'parisianMono',
    x0: 84.5,
    x1: 96.0,
    z0: 204.5,
    z1: 212.5,
    height: 3.3,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#1b1c20',
    fasciaFg: '#ffffff',
    fasciaSub: '#d2d5dc',
    accent: '#f0f0ec',
  },
  {
    id: '5f-mizuiro',
    y: 18,
    title: "mizuiro ind · Pal'las Palace",
    jp: 'ミディウミ・パラスパレス',
    sub: 'NATURAL JAPANESE TEXTILES',
    theme: 'livingWarm',
    x0: 47.5,
    x1: 62.0,
    z0: 226.5,
    z1: 235.0,
    height: 3.34,
    front: 'north',
    fasciaBg: '#efe9dd',
    fasciaFg: '#322922',
    fasciaSub: '#7a6c5e',
    accent: '#9a7e5a',
  },
  {
    id: '5f-pasdecalais',
    y: 18,
    title: 'pas de calais · kagure',
    jp: 'パドカレ・かぐれ',
    sub: 'BOTANICAL LINEN & KNITS',
    theme: 'livingWarm',
    x0: 65.0,
    x1: 79.5,
    z0: 226.5,
    z1: 235.0,
    height: 3.34,
    front: 'north',
    fasciaBg: '#eae4d8',
    fasciaFg: '#2e2a24',
    fasciaSub: '#746c60',
    accent: '#8c9476',
  },
  {
    id: '5f-polo',
    y: 18,
    title: 'POLO RALPH LAUREN',
    jp: 'ポロ ラルフ ローレン',
    sub: 'MEN & WOMEN · AMERICAN HERITAGE',
    theme: 'heritageGreen',
    x0: 125.0,
    x1: 132.0,
    z0: 243.5,
    z1: 260.0,
    height: 3.36,
    front: 'east',
    fasciaBg: '#193528',
    fasciaFg: '#f8f3e6',
    fasciaSub: '#c9b486',
    accent: '#c8a258',
    staffed: true,
  },
  {
    id: '5f-tumi',
    y: 18,
    title: 'TUMI',
    jp: 'トゥミ',
    sub: 'BUSINESS & TRAVEL LUGGAGE',
    theme: 'darkLuggage',
    x0: 141.5,
    x1: 148.6,
    z0: 243.5,
    z1: 254.0,
    height: 3.34,
    front: 'west',
    fasciaBg: '#202226',
    fasciaFg: '#ffffff',
    fasciaSub: '#aeb4bc',
    accent: '#c82026',
  },
  {
    id: '5f-porter',
    y: 18,
    title: 'PORTER',
    jp: 'ポーター（吉田カバン）',
    sub: 'YOSHIDA & CO. · TOKYO BAGS',
    theme: 'porterOrange',
    x0: 143.5,
    x1: 152.5,
    z0: 257.0,
    z1: 267.5,
    height: 3.34,
    front: 'west',
    fasciaBg: '#191a1c',
    fasciaFg: '#ffffff',
    fasciaSub: '#f0b884',
    accent: '#ea641c',
    staffed: true,
  },
  {
    id: '5f-samsonite',
    y: 18,
    title: 'Samsonite',
    jp: 'サムソナイト',
    sub: 'SUITCASES & CARRY-ON TRAVEL',
    theme: 'silverLuggage',
    x0: 145.5,
    x1: 155.5,
    z0: 270.5,
    z1: 281.0,
    height: 3.34,
    front: 'west',
    fasciaBg: '#222b38',
    fasciaFg: '#f8fafc',
    fasciaSub: '#b8c4d4',
    accent: '#5ea0dc',
  },
  {
    id: '5f-mackintosh',
    y: 18,
    title: 'MACKINTOSH · TOMMY HILFIGER',
    jp: 'マッキントッシュ・トミー ヒルフィガー',
    sub: 'MENS TAILORING & CASUAL',
    theme: 'golfNavy',
    x0: 125.0,
    x1: 131.5,
    z0: 263.5,
    z1: 283.0,
    height: 3.34,
    front: 'east',
    fasciaBg: '#1c2a42',
    fasciaFg: '#faf6ee',
    fasciaSub: '#c8b896',
    accent: '#b8322c',
  },
  {
    id: '5f-descente',
    y: 18,
    title: 'DESCENTE GOLF · Munsingwear',
    jp: 'デサントゴルフ・マンシングウェア',
    sub: 'PERFORMANCE GOLF APPAREL',
    theme: 'golfNavy',
    x0: 147.0,
    x1: 158.0,
    z0: 284.5,
    z1: 296.0,
    height: 3.34,
    front: 'west',
    fasciaBg: '#1a2844',
    fasciaFg: '#ffffff',
    fasciaSub: '#b6c8e4',
    accent: '#4ea878',
  },
  {
    id: '5f-pearlygates',
    y: 18,
    title: 'PEARLY GATES',
    jp: 'パーリーゲイツ・ジャックバニー',
    sub: 'GOLF FASHION FLAGSHIP',
    theme: 'golfNavy',
    x0: 151.0,
    x1: 160.5,
    z0: 299.0,
    z1: 314.5,
    height: 3.34,
    front: 'west',
    fasciaBg: '#162448',
    fasciaFg: '#ffffff',
    fasciaSub: '#f6d860',
    accent: '#f2c836',
    staffed: true,
  },

  // --------------------------- 6F (y = 22): Kids, Family & Umeda Loft ---------------------------
  {
    id: '6f-columbia',
    y: 22,
    title: 'Columbia',
    jp: 'コロンビア',
    sub: 'OUTDOOR FAMILY APPAREL',
    theme: 'outdoorWood',
    x0: 24.0,
    x1: 36.5,
    z0: 188.4,
    z1: 194.2,
    height: 3.34,
    front: 'south',
    fasciaBg: '#1d4464',
    fasciaFg: '#ffffff',
    fasciaSub: '#bed8ec',
    accent: '#7ab4dc',
  },
  {
    id: '6f-northface',
    y: 22,
    title: 'THE NORTH FACE · HELLY HANSEN',
    jp: 'ザ・ノースフェイス',
    sub: 'KIDS & FAMILY OUTDOOR GEAR',
    theme: 'outdoorWood',
    x0: 84.0,
    x1: 96.5,
    z0: 188.4,
    z1: 193.0,
    height: 3.34,
    front: 'south',
    fasciaBg: '#1c1e20',
    fasciaFg: '#ffffff',
    fasciaSub: '#d2c6b0',
    accent: '#c89a64',
    staffed: true,
  },
  {
    id: '6f-petitmain',
    y: 22,
    title: 'petit main · DADWAY',
    jp: 'プティマイン・ダッドウェイ',
    sub: 'BABY & KIDS BOUTIQUE',
    theme: 'kidsPastel',
    x0: 44.5,
    x1: 55.5,
    z0: 204.5,
    z1: 212.5,
    height: 2.6,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#fbf1d8',
    fasciaFg: '#4c3c2e',
    fasciaSub: '#8e7458',
    accent: '#f0c45c',
    lowIsland: true,
  },
  {
    id: '6f-moimoln',
    y: 22,
    title: 'moimoln · MARKEY’S',
    jp: 'モイモルン・マーキーズ',
    sub: 'SCANDINAVIAN & KIDS WEAR',
    theme: 'kidsPastel',
    x0: 63.5,
    x1: 79.0,
    z0: 204.5,
    z1: 212.0,
    height: 2.6,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#eaf4f0',
    fasciaFg: '#2e443c',
    fasciaSub: '#688276',
    accent: '#f2b8c6',
    lowIsland: true,
  },
  {
    id: '6f-babyroom',
    y: 22,
    title: 'BABY ROOM & LOUNGE',
    jp: 'ベビールーム・お手洗い',
    sub: 'NURSING · STROLLER CARE',
    theme: 'restroom',
    x0: 24.0,
    x1: 33.5,
    z0: 224.0,
    z1: 235.0,
    height: 3.34,
    front: 'east',
    fasciaBg: '#4c544e',
    fasciaFg: '#faf8f2',
    fasciaSub: '#d2dcd4',
    accent: '#a8ceb8',
  },
  {
    id: '6f-mikihouse',
    y: 22,
    title: 'MIKI HOUSE',
    jp: 'ミキハウス',
    sub: 'JAPANESE BABY & KIDS WEAR',
    theme: 'mikiRed',
    x0: 47.0,
    x1: 62.0,
    z0: 226.5,
    z1: 235.0,
    height: 3.32,
    front: 'north',
    fasciaBg: '#cc1e28',
    fasciaFg: '#ffffff',
    fasciaSub: '#fde2d8',
    accent: '#f8d24c',
    staffed: true,
  },
  {
    id: '6f-loft-variety',
    y: 22,
    title: 'UMEDA LOFT · VARIETY',
    jp: '梅田ロフト バラエティ雑貨',
    sub: 'GIFT · CHARACTER · LIFESTYLE',
    theme: 'loftWhite',
    x0: 84.5,
    x1: 95.5,
    z0: 204.5,
    z1: 212.5,
    height: 2.7,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#f4c400',
    fasciaFg: '#161616',
    fasciaSub: '#383420',
    accent: '#181818',
    lowIsland: true,
  },

  // --------------------------- 7F (y = 26): Living & MUJI ---------------------------
  {
    id: '7f-kurihara',
    y: 26,
    title: 'Quatre Saisons · Kurihara Harumi',
    jp: 'キャトル・セゾン / 栗原はるみ',
    sub: 'KITCHENWARE & TABLE LIVING',
    theme: 'livingWarm',
    x0: 84.0,
    x1: 96.5,
    z0: 188.4,
    z1: 193.0,
    height: 2.94,
    front: 'south',
    fasciaBg: '#f4efe6',
    fasciaFg: '#322922',
    fasciaSub: '#7a6c5e',
    accent: '#b48c60',
  },
  {
    id: '7f-towel',
    y: 26,
    title: 'TOWEL MUSEUM',
    jp: 'タオル美術館',
    sub: 'IMABARI COTTON TOWELS & LINENS',
    theme: 'livingWarm',
    x0: 45.0,
    x1: 56.0,
    z0: 204.5,
    z1: 212.0,
    height: 2.6,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#f6f3ec',
    fasciaFg: '#2c3038',
    fasciaSub: '#6e7682',
    accent: '#8ca8c4',
    lowIsland: true,
  },
  {
    id: '7f-treeoflife',
    y: 26,
    title: 'TREE OF LIFE',
    jp: '生活の木',
    sub: 'AROMATHERAPY · HERBS · WELLNESS',
    theme: 'wellnessBotanical',
    x0: 63.5,
    x1: 79.5,
    z0: 204.5,
    z1: 211.5,
    height: 2.6,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#365238',
    fasciaFg: '#faf6ee',
    fasciaSub: '#cadcc6',
    accent: '#a2c484',
    lowIsland: true,
    staffed: true,
  },
  {
    id: '7f-claska',
    y: 26,
    title: 'CLASKA Gallery & Shop "DO"',
    jp: 'クラスカ ギャラリー＆ショップ"ドー"',
    sub: 'JAPANESE CRAFT & CERAMICS',
    theme: 'livingWarm',
    x0: 84.5,
    x1: 96.0,
    z0: 204.5,
    z1: 212.5,
    height: 2.6,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#f4f0e8',
    fasciaFg: '#242220',
    fasciaSub: '#726c64',
    accent: '#9c8668',
    lowIsland: true,
  },
  {
    id: '7f-nishikawa',
    y: 26,
    title: 'SHOWA NISHIKAWA · FEILER',
    jp: '昭和西川・フェイラー',
    sub: 'SLEEPING & TEXTILE STUDIO',
    theme: 'livingWarm',
    x0: 47.0,
    x1: 61.0,
    z0: 226.5,
    z1: 235.0,
    height: 2.94,
    front: 'north',
    fasciaBg: '#f2ede4',
    fasciaFg: '#2c2824',
    fasciaSub: '#766e64',
    accent: '#98a6b4',
  },
  {
    id: '7f-at-living',
    y: 26,
    title: 'Afternoon Tea LIVING',
    jp: 'アフタヌーンティー・リビング',
    sub: 'TABLEWARE · HOME GIFTS',
    theme: 'blushSalon',
    x0: 64.0,
    x1: 80.5,
    z0: 226.5,
    z1: 235.0,
    height: 2.94,
    front: 'north',
    fasciaBg: '#f6eee6',
    fasciaFg: '#4c3228',
    fasciaSub: '#8e6b5c',
    accent: '#d08e7c',
    staffed: true,
  },
  {
    id: '7f-laura',
    y: 26,
    title: 'LAURA ASHLEY',
    jp: 'ローラ アシュレイ',
    sub: 'BRITISH HOME & FLORAL LIVING',
    theme: 'blushSalon',
    x0: 120.5,
    x1: 129.0,
    z0: 221.0,
    z1: 226.5,
    height: 2.6,
    front: 'north',
    secondaryFront: 'west',
    fasciaBg: '#f4f0ea',
    fasciaFg: '#323a32',
    fasciaSub: '#727c72',
    accent: '#9cb298',
    lowIsland: true,
  },
  {
    id: '7f-restroom-w',
    y: 26,
    title: 'RESTROOMS',
    jp: 'お手洗い',
    sub: 'ACCESSIBLE · LIVING FLOOR',
    theme: 'restroom',
    x0: 24.0,
    x1: 33.5,
    z0: 226.5,
    z1: 235.5,
    height: 2.94,
    front: 'east',
    fasciaBg: '#463f38',
    fasciaFg: '#faf6ee',
    fasciaSub: '#cfc4b2',
    accent: '#c4a674',
  },
] as const

for (const s of hanshinMidShops) {
  addAxisBox(s.id, s.y, s.x0, s.x1, s.z0, s.z1, s.height)
}

// ============================================================================
// 3. Flagship Walk-In Counters, Loft Yellow Mesh Grids, Sesame Street Market,
//    MUJI Oak Long-Row Shelving, Greenery Planters & Floor Guide Monoliths
// ============================================================================

export const hanshinMidProps: readonly HanshinMidPropSpec[] = [
  // ---- 3F: Walk-in Cosme Kitchen Adaptation counter & floor guide ----
  {
    id: '3f-cka-counter',
    y: 12,
    kind: 'cafeCounter',
    x0: 112.0,
    x1: 117.5,
    z0: 201.5,
    z1: 210.5,
    height: 2.48,
    front: 'east',
    label: 'Cosme Kitchen Adaptation',
    sub: 'ORGANIC SALAD BAR & CAFE',
    theme: 'cosmeKitchen',
    staffed: true,
    staffRole: 'food',
  },
  {
    id: '3f-guide-mid',
    y: 12,
    kind: 'guideMonolith',
    x0: 96.5,
    x1: 97.6,
    z0: 214.0,
    z1: 215.1,
    height: 2.05,
    front: 'north',
  },

  // ---- 4F: Walk-in Cafe Fruits counter, signature 4F greenery planters & guide ----
  {
    id: '4f-fruits-counter',
    y: 15,
    kind: 'cafeCounter',
    x0: 112.0,
    x1: 117.5,
    z0: 201.5,
    z1: 210.5,
    height: 2.48,
    front: 'east',
    label: 'Cafe Fruits',
    sub: 'SEASONAL PARFAITS & COFFEE',
    theme: 'cafeFruits',
    staffed: true,
    staffRole: 'food',
  },
  {
    id: '4f-planter-west',
    y: 15,
    kind: 'greeneryPlanter',
    x0: 44.5,
    x1: 50.5,
    z0: 216.0,
    z1: 218.2,
    height: 1.25,
    front: 'south',
  },
  {
    id: '4f-planter-mid',
    y: 15,
    kind: 'greeneryPlanter',
    x0: 84.5,
    x1: 90.5,
    z0: 216.0,
    z1: 218.2,
    height: 1.25,
    front: 'south',
  },
  {
    id: '4f-guide-mid',
    y: 15,
    kind: 'guideMonolith',
    x0: 96.5,
    x1: 97.6,
    z0: 214.0,
    z1: 215.1,
    height: 2.05,
    front: 'north',
  },

  // ---- 5F: Walk-in Cafe Morozov counter & guide ----
  {
    id: '5f-morozov-counter',
    y: 18,
    kind: 'cafeCounter',
    x0: 112.0,
    x1: 117.5,
    z0: 201.5,
    z1: 210.5,
    height: 3.1,
    front: 'east',
    label: 'Cafe Morozov',
    sub: 'KOBE WAFFLES · PUDDING · COFFEE',
    theme: 'cafeMorozov',
    staffed: true,
    staffRole: 'food',
  },
  {
    id: '5f-guide-mid',
    y: 18,
    kind: 'guideMonolith',
    x0: 96.5,
    x1: 97.6,
    z0: 214.0,
    z1: 215.1,
    height: 2.05,
    front: 'north',
  },

  // ---- 6F: Walk-in Sesame Street Market (Dec 2025 flagship) + Walk-in Umeda Loft (May 2025 flagship) ----
  {
    id: '6f-sesame-newsstand',
    y: 22,
    kind: 'sesameNewsstand',
    x0: 112.0,
    x1: 117.6,
    z0: 202.0,
    z1: 209.2,
    height: 2.82,
    front: 'east',
    label: 'SESAME STREET MARKET',
    sub: 'OFFICIAL SHOP & CAFE · OSAKA',
    staffed: true,
    staffRole: 'food',
  },
  {
    id: '6f-sesame-pillar-tree',
    y: 22,
    kind: 'sesamePillarTree',
    x0: 119.8,
    x1: 122.4,
    z0: 208.2,
    z1: 211.0,
    height: 3.35,
    front: 'west',
  },
  // Umeda Loft walk-in flagship racks & vivid yellow metal mesh partitions (East & South Wing!)
  {
    id: '6f-loft-grid-beauty-w',
    y: 22,
    kind: 'loftGridRack',
    x0: 125.0,
    x1: 129.6,
    z0: 243.5,
    z1: 256.0,
    height: 3.1,
    front: 'east',
    label: 'HEALTH & BEAUTY',
    sub: 'コスメ・ボディケア',
  },
  {
    id: '6f-loft-grid-beauty-e',
    y: 22,
    kind: 'loftGridRack',
    x0: 138.0,
    x1: 146.5,
    z0: 245.0,
    z1: 254.0,
    height: 3.1,
    front: 'west',
    label: 'UMEDA LOFT',
    sub: '梅田ロフト · HEALTH & COSME',
  },
  {
    id: '6f-loft-cashier',
    y: 22,
    kind: 'loftCashier',
    x0: 146.5,
    x1: 152.4,
    z0: 257.0,
    z1: 266.0,
    height: 2.9,
    front: 'west',
    label: 'LOFT CASHIER',
    sub: 'レジカウンター · TAX-FREE',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: '6f-loft-grid-stat-w',
    y: 22,
    kind: 'loftGridRack',
    x0: 125.0,
    x1: 129.6,
    z0: 263.5,
    z1: 280.5,
    height: 2.85,
    front: 'east',
    label: 'STATIONERY',
    sub: '文具雑貨・ダイアリー',
  },
  {
    id: '6f-loft-grid-stat-e1',
    y: 22,
    kind: 'loftGridRack',
    x0: 144.0,
    x1: 154.5,
    z0: 270.0,
    z1: 276.0,
    height: 2.85,
    front: 'west',
    label: 'HOME & LIVING',
    sub: '生活雑貨・キッチン',
  },
  {
    id: '6f-loft-grid-stat-e2',
    y: 22,
    kind: 'loftGridRack',
    x0: 146.0,
    x1: 157.0,
    z0: 280.5,
    z1: 287.5,
    height: 2.85,
    front: 'west',
    label: 'STATIONERY & CRAFT',
    sub: 'ペン・ノート・クラフト',
  },
  {
    id: '6f-loft-market',
    y: 22,
    kind: 'loftMarketStage',
    x0: 150.5,
    x1: 160.5,
    z0: 296.5,
    z1: 311.5,
    height: 3.15,
    front: 'west',
    label: 'LOFT MARKET · FORUM',
    sub: 'ロフトマーケット・催事',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: '6f-guide-mid',
    y: 22,
    kind: 'guideMonolith',
    x0: 96.5,
    x1: 97.6,
    z0: 214.0,
    z1: 215.1,
    height: 2.05,
    front: 'north',
  },

  // ---- 7F: Walk-in NW Afternoon Tea TEAROOM, NE Koholo Cafe & South Wing Flagship MUJI ----
  {
    id: '7f-attea-counter',
    y: 26,
    kind: 'cafeCounter',
    x0: 24.2,
    x1: 30.2,
    z0: 189.0,
    z1: 196.5,
    height: 2.9,
    front: 'east',
    label: 'Afternoon Tea TEAROOM',
    sub: 'TEA · SCONES · PASTA',
    theme: 'afternoonTea',
    staffed: true,
    staffRole: 'food',
  },
  {
    id: '7f-koholo-counter',
    y: 26,
    kind: 'cafeCounter',
    x0: 112.0,
    x1: 117.5,
    z0: 201.5,
    z1: 210.5,
    height: 2.86,
    front: 'east',
    label: '喫茶室コホロ  KOHOLO CAFE',
    sub: 'HAND-DRIP COFFEE & CERAMICS',
    theme: 'koholo',
    staffed: true,
    staffRole: 'food',
  },
  // South Wing Large Walk-In MUJI (無印良品): pale natural oak shelving aisles!
  {
    id: '7f-muji-apparel-w',
    y: 26,
    kind: 'mujiGondola',
    x0: 125.0,
    x1: 130.0,
    z0: 243.5,
    z1: 260.0,
    height: 2.1,
    front: 'east',
    label: '無印良品  MUJI APPAREL',
    sub: '婦人服・紳士服・インナー',
  },
  {
    id: '7f-muji-apparel-e',
    y: 26,
    kind: 'mujiGondola',
    x0: 138.0,
    x1: 146.5,
    z0: 245.5,
    z1: 254.5,
    height: 2.1,
    front: 'west',
    label: '無印良品  MUJI',
    sub: 'DAILY WEAR · NATURAL LINEN',
  },
  {
    id: '7f-muji-health',
    y: 26,
    kind: 'mujiGondola',
    x0: 146.0,
    x1: 152.5,
    z0: 257.5,
    z1: 267.0,
    height: 2.1,
    front: 'west',
    label: 'HEALTH & BEAUTY',
    sub: 'スキンケア・掃除洗濯用品',
  },
  {
    id: '7f-muji-travel',
    y: 26,
    kind: 'mujiGondola',
    x0: 125.0,
    x1: 129.6,
    z0: 265.0,
    z1: 282.0,
    height: 2.1,
    front: 'east',
    label: 'BAGS & TRAVEL',
    sub: 'トラベル・靴下・雑貨',
  },
  {
    id: '7f-muji-food',
    y: 26,
    kind: 'mujiGondola',
    x0: 145.5,
    x1: 156.5,
    z0: 271.5,
    z1: 287.5,
    height: 2.2,
    front: 'west',
    label: 'MUJI FOOD & KITCHEN',
    sub: '食品・レトルトカレー・キッチン用品',
  },
  {
    id: '7f-muji-cashier',
    y: 26,
    kind: 'mujiCashier',
    x0: 125.0,
    x1: 128.4,
    z0: 294.5,
    z1: 306.0,
    height: 2.3,
    front: 'east',
    label: 'MUJI CASHIER',
    sub: 'お会計カウンター',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: '7f-muji-showroom',
    y: 26,
    kind: 'mujiShowroom',
    x0: 150.5,
    x1: 160.5,
    z0: 296.5,
    z1: 311.5,
    height: 2.25,
    front: 'west',
    label: 'LIVING & STORAGE',
    sub: '家具・寝具・収納用品・文房具',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: '7f-guide-mid',
    y: 26,
    kind: 'guideMonolith',
    x0: 96.5,
    x1: 97.6,
    z0: 214.0,
    z1: 215.1,
    height: 2.05,
    front: 'north',
  },
] as const

for (const prop of hanshinMidProps) {
  addAxisBox(prop.id, prop.y, prop.x0, prop.x1, prop.z0, prop.z1, prop.height)
}

// ============================================================================
// 4. Walk-In Window Cafe Tables & Lounge Benches -> 56 Sittable Seats (hsMid:)
// ============================================================================

export const hanshinMidCafeTables: readonly HanshinCafeTableSpec[] = [
  // 3F Cosme Kitchen Adaptation (4 tables x 2 seats = 8 seats)
  { id: '3f-cka-t1', y: 12, zone: 'cosmeKitchen', x: 122.0, z: 204.2, axis: 'ew' },
  { id: '3f-cka-t2', y: 12, zone: 'cosmeKitchen', x: 122.0, z: 209.2, axis: 'ew' },
  { id: '3f-cka-t3', y: 12, zone: 'cosmeKitchen', x: 127.8, z: 209.2, axis: 'ew' },
  { id: '3f-cka-t4', y: 12, zone: 'cosmeKitchen', x: 127.8, z: 214.2, axis: 'ew' },

  // 4F Cafe Fruits (4 tables x 2 seats = 8 seats)
  { id: '4f-fr-t1', y: 15, zone: 'cafeFruits', x: 122.0, z: 204.2, axis: 'ew' },
  { id: '4f-fr-t2', y: 15, zone: 'cafeFruits', x: 122.0, z: 209.2, axis: 'ew' },
  { id: '4f-fr-t3', y: 15, zone: 'cafeFruits', x: 127.8, z: 209.2, axis: 'ew' },
  { id: '4f-fr-t4', y: 15, zone: 'cafeFruits', x: 127.8, z: 214.2, axis: 'ew' },

  // 5F Cafe Morozov (4 tables x 2 seats = 8 seats)
  { id: '5f-mz-t1', y: 18, zone: 'cafeMorozov', x: 122.0, z: 204.2, axis: 'ew' },
  { id: '5f-mz-t2', y: 18, zone: 'cafeMorozov', x: 122.0, z: 209.2, axis: 'ew' },
  { id: '5f-mz-t3', y: 18, zone: 'cafeMorozov', x: 127.8, z: 209.2, axis: 'ew' },
  { id: '5f-mz-t4', y: 18, zone: 'cafeMorozov', x: 127.8, z: 214.2, axis: 'ew' },

  // 6F Sesame Street Market Cafe (4 tables x 2 seats = 8 seats; clears pillar-tree at [119.8..122.4, 208.2..211.0]!)
  { id: '6f-ss-t1', y: 22, zone: 'sesameStreet', x: 121.6, z: 204.0, axis: 'ew' },
  { id: '6f-ss-t2', y: 22, zone: 'sesameStreet', x: 127.4, z: 207.8, axis: 'ew' },
  { id: '6f-ss-t3', y: 22, zone: 'sesameStreet', x: 127.4, z: 212.6, axis: 'ew' },
  { id: '6f-ss-t4', y: 22, zone: 'sesameStreet', x: 122.0, z: 214.6, axis: 'ew' },

  // 7F NW Afternoon Tea TEAROOM (3 tables x 2 seats = 6 seats)
  { id: '7f-at-t1', y: 26, zone: 'afternoonTea', x: 35.8, z: 192.5, axis: 'ew' },
  { id: '7f-at-t2', y: 26, zone: 'afternoonTea', x: 28.0, z: 205.5, axis: 'ew' },
  { id: '7f-at-t3', y: 26, zone: 'afternoonTea', x: 35.0, z: 205.5, axis: 'ew' },

  // 7F NE Koholo Cafe (3 tables x 2 seats = 6 seats)
  { id: '7f-kh-t1', y: 26, zone: 'koholo', x: 122.0, z: 204.2, axis: 'ew' },
  { id: '7f-kh-t2', y: 26, zone: 'koholo', x: 127.8, z: 209.2, axis: 'ew' },
  { id: '7f-kh-t3', y: 26, zone: 'koholo', x: 127.8, z: 214.2, axis: 'ew' },
] as const

export const hanshinMidBenches: readonly HanshinBenchSpec[] = [
  // 3F Lounge Bench (2 seats)
  { id: '3f-bench-1', y: 12, x: 136.5, z: 279.0, w: 1.92, d: 0.64, yaw: halfPi, style: 'oak', seatCount: 2 },
  // 4F Greenery Lounge Bench (2 seats)
  { id: '4f-bench-1', y: 15, x: 136.5, z: 279.0, w: 1.92, d: 0.64, yaw: halfPi, style: 'greenery', seatCount: 2 },
  // 5F Lounge Bench (2 seats)
  { id: '5f-bench-1', y: 18, x: 136.5, z: 279.0, w: 1.92, d: 0.64, yaw: halfPi, style: 'oak', seatCount: 2 },
  // 6F Kids & Loft Rest Benches (4 seats)
  { id: '6f-bench-kids', y: 22, x: 38.0, z: 229.5, w: 1.92, d: 0.64, yaw: pi, style: 'oak', seatCount: 2 },
  { id: '6f-bench-loft', y: 22, x: 136.5, z: 279.0, w: 1.92, d: 0.64, yaw: halfPi, style: 'loftYellow', seatCount: 2 },
  // 7F MUJI Oak Lounge Bench (2 seats)
  { id: '7f-bench-muji', y: 26, x: 136.5, z: 279.0, w: 1.92, d: 0.64, yaw: halfPi, style: 'mujiOak', seatCount: 2 },
] as const

export const hanshinMidSeats: Seat[] = []

// Register café table blocks + 2 sittable chairs per table
for (const t of hanshinMidCafeTables) {
  // Collider covers table (0.76x0.76) + two tucked chairs (+/-0.56 m): 1.72 m x 0.88 m
  const w = t.axis === 'ew' ? 1.72 : 0.88
  const d = t.axis === 'ew' ? 0.88 : 1.72
  addAxisBox(t.id, t.y, t.x - w / 2, t.x + w / 2, t.z - d / 2, t.z + d / 2, 0.92)
  const site = { x: t.x, z: t.z, yaw: 0 }
  if (t.axis === 'ew') {
    // West chair faces East (+halfPi); East chair faces West (-halfPi)
    // Cushion at +/-0.56 (0.30 m inside +/-0.86 collider edge); stand at +/-1.40 (0.54 m clear of collider!)
    hanshinMidSeats.push(
      chair(site, `hsMid:${t.id}:w`, t.y, -0.56, 0, halfPi, 0.48, -1.4, 0),
      chair(site, `hsMid:${t.id}:e`, t.y, 0.56, 0, -halfPi, 0.48, 1.4, 0),
    )
  } else {
    hanshinMidSeats.push(
      chair(site, `hsMid:${t.id}:n`, t.y, 0, -0.56, 0, 0.48, 0, -1.4),
      chair(site, `hsMid:${t.id}:s`, t.y, 0, 0.56, pi, 0.48, 0, 1.4),
    )
  }
}

// Register lounge benches + 2 sittable bench cushions each
for (const b of hanshinMidBenches) {
  // Axis-aligned bounding calculation for yaw = 0 or halfPi
  const isRotated = Math.abs(Math.sin(b.yaw)) > 0.5
  const bw = isRotated ? b.d : b.w
  const bd = isRotated ? b.w : b.d
  addAxisBox(b.id, b.y, b.x - bw / 2, b.x + bw / 2, b.z - bd / 2, b.z + bd / 2, 0.52)
  const site = { x: b.x, z: b.z, yaw: b.yaw }
  for (const [j, u] of [-0.48, 0.48].entries()) {
    // Stand sits 0.88 m forward along local +Z (0.56 m clear of bench front edge d/2=0.32!)
    hanshinMidSeats.push(chair(site, `hsMid:${b.id}:${j}`, b.y, u, 0, 0, 0.47, u, 0.88))
  }
}

// ============================================================================
// 5. Twenty-Two Searchable Destination Pins (ID prefixes hanshin3f..hanshin7f)
//    Strictly bilingual; ZERO CJK characters in English copy!
// ============================================================================

// ---- 3F (4 pins) ----
g.pin(
  12,
  58.5,
  201.5,
  'hanshin3fWellness',
  'mall',
  '阪神 3F 健康美妆区',
  'Hanshin 3F Wellness Cosmetics',
  '阪神梅田本店 3F ウェルネスコスメ',
  '阪神百货三层北西健康美妆区，汇集 Biople、L’Occitane、ETVOS、SABON 与 OSAJI，米白裸顶与星光吊灯相映。',
  'Northwest wellness and botanical beauty zone on Hanshin Umeda 3F, featuring Biople, L’Occitane, ETVOS, SABON and OSAJI beneath starlight pendants.',
)
g.pin(
  12,
  119.5,
  204.2,
  'hanshin3fCosmeKitchen',
  'mall',
  '阪神 3F Cosme Kitchen Adaptation',
  'Hanshin 3F Cosme Kitchen Adaptation',
  '3F コスメキッチン アダプテーション',
  '三层东北观景窗边的步入式有机沙拉轻食咖啡餐厅，提供季节蔬果餐点并可临窗远眺御堂筋冬夜灯火。',
  'Walk-in organic cafe and salad restaurant along the northeast panoramic window of Hanshin 3F overlooking Midosuji.',
)
g.pin(
  12,
  62.0,
  220.0,
  'hanshin3fCoachFurla',
  'mall',
  '阪神 3F 名品箱包（COACH / FURLA）',
  'Hanshin 3F Handbags (COACH · FURLA · Motherhouse)',
  '3F バッグ（コーチ・フルラ・マザーハウス）',
  '三层中南手袋与皮具精品区，汇聚 COACH、FURLA 与东翼匠心皮具品牌 Motherhouse。',
  'Handbag and leather goods gallery on Hanshin 3F anchoring COACH, FURLA and Motherhouse.',
)
g.pin(
  12,
  136.5,
  260.0,
  'hanshin3fShoes',
  'mall',
  '阪神 3F 鞋履专区（Camper / Regal / ASICS）',
  'Hanshin 3F Footwear (Camper · Regal · ASICS)',
  '3F シューズ（カンペール・リーガル・アシックス）',
  '贯穿三层南翼的男女鞋履长廊，集结银座兼松、Camper、Regal、Cole Haan 与 ASICS Walking 试穿专柜。',
  'Full south-wing footwear gallery on Hanshin 3F featuring Ginza Kanematsu, Camper, Regal, Cole Haan and ASICS Walking.',
)

// ---- 4F (4 pins) ----
g.pin(
  15,
  58.5,
  201.5,
  'hanshin4fOnwardAgnes',
  'mall',
  '阪神 4F 女装北区（Onward / agnès b. / Mila Owen）',
  'Hanshin 4F North Ladies (Onward · agnès b. · Mila Owen)',
  '阪神梅田本店 4F レディース（オンワード・アニエスベー）',
  '四层北翼时尚女装空间，汇集 Onward Closet Select、Pink House、agnès b.、Mila Owen 及绿植岛台。',
  'North-wing ladies fashion floor on Hanshin 4F with Onward Closet Select, Pink House, agnès b., Mila Owen and indoor greenery planter islands.',
)
g.pin(
  15,
  119.5,
  204.2,
  'hanshin4fCafeFruits',
  'mall',
  '阪神 4F Cafe Fruits 鲜果咖啡馆',
  'Hanshin 4F Cafe Fruits',
  '4F カフェ フルーツ',
  '四层东北窗边主打时令鲜果芭菲与手工甜点的步入式咖啡馆，视野直面大阪站方向街景。',
  'Walk-in seasonal fruit parlor and window cafe on the northeast curve of Hanshin 4F.',
)
g.pin(
  15,
  136.5,
  256.0,
  'hanshin4fUntitledIndivi',
  'mall',
  '阪神 4F 都市女装（UNTITLED / INDIVI / 自由区）',
  'Hanshin 4F Career Fashion (UNTITLED · INDIVI · Jiyuku)',
  '4F アンタイトル・インディヴィ・自由区',
  '四层南翼西侧的通勤与现代女装长廊，囊括 UNTITLED、INDIVI 与自由区三大日系主力品牌。',
  'Contemporary career-wear avenue along the west side of the Hanshin 4F south wing, featuring UNTITLED, INDIVI and Jiyuku.',
)
g.pin(
  15,
  141.5,
  278.0,
  'hanshin4f23kuLeilian',
  'mall',
  '阪神 4F 经典女装（23区 / Leilian）',
  'Hanshin 4F Classic Ladies (23ku · Leilian)',
  '4F 23区・レリアン',
  '四层南翼东侧的经典剪裁与多尺码女装区，涵盖 23区、Leilian 与 Sybilla 等优雅专柜。',
  'East south-wing classic tailoring and extended-size ladies boutiques on Hanshin 4F including 23ku, Leilian and Sybilla.',
)

// ---- 5F (4 pins) ----
g.pin(
  18,
  58.5,
  201.5,
  'hanshin5fDesigner',
  'mall',
  '阪神 5F 设计师女装（PLEATS PLEASE / MARGARET HOWELL）',
  'Hanshin 5F Designer Fashion (PLEATS PLEASE · MARGARET HOWELL)',
  '阪神梅田本店 5F デザイナーズ（プリーツプリーズ・マーガレットハウエル）',
  '五层北翼设计师服饰区，汇聚 PLEATS PLEASE ISSEY MIYAKE、MARGARET HOWELL 与 agnès b. 男女装。',
  'North-wing designer floor on Hanshin 5F anchoring PLEATS PLEASE ISSEY MIYAKE, MARGARET HOWELL and agnès b. Femme & Homme.',
)
g.pin(
  18,
  119.5,
  204.2,
  'hanshin5fMorozov',
  'mall',
  '阪神 5F Cafe Morozov 摩洛索夫咖啡馆',
  'Hanshin 5F Cafe Morozov',
  '5F カフェ モロゾフ',
  '五层东北窗边的神户老字号步入式咖啡馆，以现烤华夫饼、布丁圣代与暖胡桃木雅座著称。',
  'Classic Kobe-style walk-in waffle and coffee cafe along the northeast curved glass of Hanshin 5F.',
)
g.pin(
  18,
  136.5,
  258.0,
  'hanshin5fMensBags',
  'mall',
  '阪神 5F 男装与箱包（Polo / TUMI / PORTER / Samsonite）',
  'Hanshin 5F Mens & Luggage (Polo · TUMI · PORTER · Samsonite)',
  '5F メンズ・バッグ（ポロ ラルフローレン・トゥミ・ポーター）',
  '五层南翼深木格调的绅士与商务旅行区，云集 Polo Ralph Lauren、TUMI、吉田 PORTER 与新秀丽。',
  'South-wing menswear and business travel gallery on Hanshin 5F showcasing Polo Ralph Lauren, TUMI, PORTER and Samsonite.',
)
g.pin(
  18,
  144.0,
  304.0,
  'hanshin5fGolf',
  'mall',
  '阪神 5F 高尔夫时尚（PEARLY GATES / Descente Golf）',
  'Hanshin 5F Golf Fashion (PEARLY GATES · Descente Golf)',
  '5F ゴルフファッション（パーリーゲイツ・デサントゴルフ）',
  '五层南端专设的高尔夫服饰与装备旗舰区，汇聚 PEARLY GATES、Descente Golf 与 Munsingwear。',
  'Dedicated south-end golf apparel and equipment hall on Hanshin 5F featuring PEARLY GATES, Descente Golf and Munsingwear.',
)

// ---- 6F (5 pins) ----
g.pin(
  22,
  58.5,
  201.5,
  'hanshin6fKidsOutdoor',
  'mall',
  '阪神 6F 亲子户外（THE NORTH FACE / MIKI HOUSE）',
  'Hanshin 6F Kids & Family Outdoor',
  '阪神梅田本店 6F ベビー＆キッズ・ファミリー',
  '六层北西亲子与户外家庭区，彩色球灯下集结 THE NORTH FACE、Columbia、MIKI HOUSE、petit main 与育婴室。',
  'Northwest family outdoor and children floor on Hanshin 6F under pastel globe lights, with THE NORTH FACE, Columbia, MIKI HOUSE and petit main.',
)
g.pin(
  22,
  119.5,
  204.2,
  'hanshin6fSesameStreet',
  'mall',
  '阪神 6F 芝麻街市集咖啡馆',
  'Hanshin 6F Sesame Street Market',
  '6F セサミストリートマーケット',
  '2025 年 12 月开业的关西首家官方芝麻街旗舰店与咖啡厅，拥有复古黑白马赛克地砖、明黄报亭架与窗景咖啡席。',
  'Walk-in official Sesame Street Market flagship shop and cafe on Hanshin 6F northeast window, featuring retro mosaic trim, a bright yellow newsstand and cafe seating.',
)
g.pin(
  22,
  134.0,
  248.0,
  'hanshin6fUmedaLoft',
  'mall',
  '阪神 6F 梅田洛夫特（梅田ロフト 主入口）',
  'Hanshin 6F Umeda Loft Flagship',
  '6F 梅田ロフト（メインエントランス）',
  '2025 年 5 月从茶屋町整体迁入的梅田洛夫特旗舰卖场，以标志性明黄金属网格隔断、白色轨道灯阵列与步入式美妆生活区迎接访客。',
  'Relocated May 2025 Umeda Loft flagship occupying the east and south wings of Hanshin 6F, framed by iconic vivid yellow metal mesh grids and white track lighting.',
)
g.pin(
  22,
  137.0,
  273.0,
  'hanshin6fLoftStationery',
  'mall',
  '阪神 6F 梅田ロフト 文具与生活杂货区',
  'Hanshin 6F Umeda Loft Stationery & Home',
  '6F 梅田ロフト 文具雑貨・生活雑貨',
  '梅田洛夫特南翼中段步入式文具、手账、家居与生活美学货架通道。',
  'Walk-in stationery, planner, craft and home goods aisles in the heart of Umeda Loft on Hanshin 6F.',
)
g.pin(
  22,
  144.0,
  304.0,
  'hanshin6fLoftMarket',
  'mall',
  '阪神 6F 梅田ロフト Loft Market / Forum',
  'Hanshin 6F Umeda Loft Market & Forum',
  '6F 梅田ロフト ロフトマーケット・フォーラム',
  '位于梅田洛夫特南端的明黄网架快闪市集与主题特展区，持续呈现季节限定创意杂货。',
  'South-end pop-up exhibition arena and yellow-grid market showcase inside Umeda Loft on Hanshin 6F.',
)

// ---- 7F (5 pins) ----
g.pin(
  26,
  31.5,
  199.5,
  'hanshin7fAfternoonTea',
  'mall',
  '阪神 7F Afternoon Tea TEAROOM 茶室',
  'Hanshin 7F Afternoon Tea TEAROOM',
  '7F アフタヌーンティー・ティールーム',
  '七层西北角步入式英式红茶与司康茶室，温暖木质护墙与宽敞茶座营造静谧午后氛围。',
  'Walk-in tea room at the northwest corner of Hanshin 7F serving seasonal teas, scones and light plates in a warm timber setting.',
)
g.pin(
  26,
  58.5,
  218.5,
  'hanshin7fLiving',
  'mall',
  '阪神 7F 居家生活（生活の木 / タオル美術館 / CLASKA）',
  'Hanshin 7F Living & Home Goods',
  '阪神梅田本店 7F リビング（生活の木・タオル美術館・クラスカ）',
  '七层北翼居家美学空间，汇聚生活之木香薰、今治毛巾美术馆、Afternoon Tea LIVING 与 CLASKA 工艺器物。',
  'North-wing home and craft lifestyle floor on Hanshin 7F featuring Tree of Life, Towel Museum, Afternoon Tea LIVING and CLASKA Gallery & Shop DO.',
)
g.pin(
  26,
  119.5,
  204.2,
  'hanshin7fKoholo',
  'mall',
  '阪神 7F 喫茶室コホロ Koholo Cafe',
  'Hanshin 7F Koholo Cafe',
  '7F 喫茶室コホロ',
  '七层东北观景窗边的日式器物手冲咖啡馆，以原木吧台与手工陶杯带来温润静雅的休憩体验。',
  'Serene Japanese craft-pottery cafe along the northeast window of Hanshin 7F serving hand-drip coffee.',
)
g.pin(
  26,
  134.0,
  248.0,
  'hanshin7fMuji',
  'mall',
  '阪神 7F 無印良品 MUJI 主入口',
  'Hanshin 7F MUJI Flagship',
  '7F 無印良品（メインエントランス）',
  '占据七层整个南翼的大型步入式无印良品旗舰店，原木地板与浅橡木长排货架展现自然极简亚麻美学。',
  'Expansive walk-in MUJI flagship spanning the entire south wing of Hanshin 7F with pale natural oak shelving, linen apparel and calm lighting.',
)
g.pin(
  26,
  144.0,
  304.0,
  'hanshin7fMujiLiving',
  'mall',
  '阪神 7F 無印良品 食品・收纳・家居区',
  'Hanshin 7F MUJI Food, Storage & Living',
  '7F 無印良品 食品・収納・インテリア',
  '无印良品南端步入式食品咖喱墙、收纳系统、文具与原木家具样板体验区。',
  'South-end MUJI food pantry, storage systems, stationery and oak living-room furniture showcase on Hanshin 7F.',
)

// ============================================================================
// 6. Store Staff (Strictly INSIDE Solid Colliders >= 0.35 m from Edges!)
// ============================================================================

const staffList: HanshinMidStaffSpec[] = []

function frontYaw(dir: HanshinFaceDir): number {
  if (dir === 'south') return 0
  if (dir === 'north') return pi
  if (dir === 'east') return halfPi
  return -halfPi
}

for (const s of hanshinMidShops) {
  if (!s.staffed) continue
  staffList.push({
    x: (s.x0 + s.x1) / 2,
    y: s.y,
    z: (s.z0 + s.z1) / 2,
    yaw: frontYaw(s.front),
    role: 'retail',
  })
}

for (const prop of hanshinMidProps) {
  if (!prop.staffed) continue
  // Position barista/clerk cleanly inside the back half of counter collider so visual front counter never clips!
  let sx = (prop.x0 + prop.x1) / 2
  let sz = (prop.z0 + prop.z1) / 2
  if (prop.front === 'east') sx = prop.x0 + 1.15
  else if (prop.front === 'west') sx = prop.x1 - 1.15
  else if (prop.front === 'south') sz = prop.z0 + 1.15
  else sz = prop.z1 - 1.15
  staffList.push({
    x: sx,
    y: prop.y,
    z: sz,
    yaw: frontYaw(prop.front),
    role: prop.staffRole ?? 'retail',
  })
}

export const hanshinMidStaff: readonly HanshinMidStaffSpec[] = staffList

// ============================================================================
// 7. Standing Shoppers / Meeting Points (Strictly on Clear Walkable Floor!)
// ============================================================================

export const hanshinMidMeetingPoints: readonly Spawn[] = [
  // 3F (4 shoppers)
  { x: 58.0, y: 12, z: 207.5, yaw: halfPi }, // Browsing L'Occitane
  { x: 119.5, y: 12, z: 206.5, yaw: -halfPi }, // Entering Cosme Kitchen Adaptation
  { x: 71.0, y: 12, z: 222.5, yaw: 0 }, // Viewing FURLA
  { x: 136.5, y: 12, z: 251.5, yaw: halfPi }, // Viewing Camper
  // 4F (4 shoppers)
  { x: 58.0, y: 15, z: 207.5, yaw: -halfPi }, // Browsing agnès b.
  { x: 119.5, y: 15, z: 206.5, yaw: -halfPi }, // Entering Cafe Fruits
  { x: 136.0, y: 15, z: 250.0, yaw: -halfPi }, // Viewing UNTITLED
  { x: 141.0, y: 15, z: 282.0, yaw: halfPi }, // Viewing 23ku
  // 5F (4 shoppers)
  { x: 58.5, y: 18, z: 208.0, yaw: -halfPi }, // Viewing PLEATS PLEASE
  { x: 119.5, y: 18, z: 206.5, yaw: -halfPi }, // Entering Cafe Morozov
  { x: 137.0, y: 18, z: 262.0, yaw: halfPi }, // Viewing PORTER
  { x: 145.0, y: 18, z: 306.0, yaw: halfPi }, // Viewing PEARLY GATES
  // 6F (5 shoppers)
  { x: 58.0, y: 22, z: 208.0, yaw: halfPi }, // Browsing kids floor
  { x: 118.8, y: 22, z: 206.0, yaw: -halfPi }, // Admiring Sesame Street yellow newsstand
  { x: 134.0, y: 22, z: 250.0, yaw: halfPi }, // Entering Umeda Loft yellow grid portal
  { x: 136.5, y: 22, z: 272.5, yaw: halfPi }, // Browsing Loft Stationery
  { x: 145.5, y: 22, z: 303.5, yaw: halfPi }, // Browsing Loft Market
  // 7F (5 shoppers)
  { x: 31.8, y: 26, z: 193.0, yaw: -halfPi }, // Entering Afternoon Tea TEAROOM
  { x: 71.5, y: 26, z: 218.5, yaw: pi }, // Browsing Tree of Life
  { x: 119.5, y: 26, z: 206.5, yaw: -halfPi }, // Entering Koholo Cafe
  { x: 134.0, y: 26, z: 250.0, yaw: halfPi }, // Entering MUJI Flagship
  { x: 145.5, y: 26, z: 303.5, yaw: halfPi }, // Browsing MUJI Living showroom
] as const

// ============================================================================
// 8. Pedestrian Crowd Lanes (Strictly Clear of All Solids, Wells & Lifts!)
// ============================================================================

for (const y of HANSHIN_MID_FLOORS) {
  // North E-W Grand Boulevard (z = 201.4, south of West Lift z1=197.2 & West Esc z1=199.3 & Central Lift z1=199.0)
  g.lane(y, 29.0, 201.4, 108.5, 201.4, 9)
  // Central E-W Promenade (z = 220.4, cleanly between mid islands z1=212.5 and south row z0=226.5, south of 4F planters z1=218.2)
  g.lane(y, 38.0, 220.4, 92.5, 220.4, 8)
  // West-Central N-S Gallery (x = 59.5, strictly between ETVOS/agnès b./PLEATS x1=56.0 & L'Occitane/override x0=63.5)
  g.lane(y, 59.5, 201.4, 59.5, 220.4, 4)
  // Mid-Central N-S Gallery (x = 82.0, strictly between x1=79.5 & x0=84.5)
  g.lane(y, 82.0, 201.4, 82.0, 220.4, 4)
  // East-Central N-S Spine connecting NE Cafes -> East Lift Foyer -> South Wing (x = 134.0, z = 240.0..286.0)
  g.lane(y, 134.2, 241.0, 134.2, 285.0, 7)
  // Far-South East Avenue past South Escalator clear zone (x = 144.2, z = 278.0..316.0, west of pier [148.22, 314.41])
  g.lane(y, 144.2, 278.0, 144.2, 316.0, 5)
}

// ============================================================================
// 9. Load-Time Geometric Integrity Assertions (Self-Verifying Single Source)
// ============================================================================

function boxesOverlap(a: Box2D, b: Box2D, pad = 0): boolean {
  return a.x0 < b.x1 + pad && a.x1 > b.x0 - pad && a.z0 < b.z1 + pad && a.z1 > b.z0 - pad
}

function pointInBox(b: Box2D, x: number, z: number, pad = 0): boolean {
  return x >= b.x0 - pad && x <= b.x1 + pad && z >= b.z0 - pad && z <= b.z1 + pad
}

const allRelevantRamps: readonly Ramp[] = [
  ...hanshinMidRamps,
  ...HANSHIN_UPPER_RAMPS.map((r) => {
    const len = Math.hypot(r.x1 - r.x0, r.z1 - r.z0)
    return {
      from: { x: r.x0, y: r.fromY, z: r.z0 },
      to: { x: r.x1, y: r.toY, z: r.z1 },
      dx: (r.x1 - r.x0) / len,
      dz: (r.z1 - r.z0) / len,
      w: r.w,
      length: len,
      moving: true,
      paired: r.paired,
    }
  }),
]

// 9A. Every registered box stays strictly inside HANSHIN_MID_OUTLINE, avoids core clearance (pad=0.8),
//     and never overlaps another box on the same floor!
for (const [i, box] of trackedBoxes.entries()) {
  const samplePts: Point[] = [
    [box.x0, box.z0],
    [box.x1, box.z0],
    [box.x1, box.z1],
    [box.x0, box.z1],
    [(box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2],
    [(box.x0 + box.x1) / 2, box.z0],
    [(box.x0 + box.x1) / 2, box.z1],
    [box.x0, (box.z0 + box.z1) / 2],
    [box.x1, (box.z0 + box.z1) / 2],
  ]
  for (const [sx, sz] of samplePts) {
    if (!inHanshinOutline(HANSHIN_MID_OUTLINE, sx, sz)) {
      throw Error(`hanshinMidLayout: box "${box.id}" (y=${box.y}) point (${sx.toFixed(2)}, ${sz.toFixed(2)}) lies outside HANSHIN_MID_OUTLINE`)
    }
    if (!box.isPier && inHanshinCoreClearance(sx, sz, box.y, 0.8)) {
      throw Error(`hanshinMidLayout: box "${box.id}" (y=${box.y}) point (${sx.toFixed(2)}, ${sz.toFixed(2)}) intrudes on core clearance (pad=0.8)`)
    }
  }
  for (let j = i + 1; j < trackedBoxes.length; j++) {
    const other = trackedBoxes[j]
    if (other.y !== box.y) continue
    if (boxesOverlap(box, other, 0.02)) {
      throw Error(`hanshinMidLayout: boxes "${box.id}" and "${other.id}" overlap on y=${box.y}`)
    }
  }
}

// Helper: verify a walkable point is inside HANSHIN_MID_OUTLINE, clear of every box by `clear`,
// and clear of every escalator well & core clearance on its floor.
function assertWalkable(labelName: string, x: number, y: HanshinMidFloorY, z: number, clear: number) {
  for (const [dx, dz] of [
    [0, 0],
    [clear, 0],
    [-clear, 0],
    [0, clear],
    [0, -clear],
  ] as const) {
    if (!inHanshinOutline(HANSHIN_MID_OUTLINE, x + dx, z + dz)) {
      throw Error(`hanshinMidLayout: ${labelName} (${x.toFixed(2)}, ${z.toFixed(2)}) y=${y} too close to outline edge`)
    }
  }
  for (const box of trackedBoxes) {
    if (box.y !== y) continue
    if (pointInBox(box, x, z, clear)) {
      throw Error(`hanshinMidLayout: ${labelName} (${x.toFixed(2)}, ${z.toFixed(2)}) y=${y} collides with "${box.id}" (clear=${clear})`)
    }
  }
  for (const r of allRelevantRamps) {
    if (r.from.y !== y && r.to.y !== y) continue
    if (onRamp(r, x, z, clear + 0.35)) {
      throw Error(`hanshinMidLayout: ${labelName} (${x.toFixed(2)}, ${z.toFixed(2)}) y=${y} intrudes on escalator well`)
    }
  }
}

// 9B. Verify every Seat: cushion inside collider, stand walkable (>=0.42 m), distance <= 1.25 m, pairwise stand >= 0.85 m
const seenSeatIds = new Set<string>()
for (const [i, s] of hanshinMidSeats.entries()) {
  if (seenSeatIds.has(s.id)) throw Error(`hanshinMidLayout: duplicate seat id "${s.id}"`)
  seenSeatIds.add(s.id)
  const fy = s.y as HanshinMidFloorY
  const insideSolid = trackedBoxes.some((b) => b.y === fy && pointInBox(b, s.x, s.z, -0.16))
  if (!insideSolid) {
    throw Error(`hanshinMidLayout: seat "${s.id}" cushion (${s.x.toFixed(2)}, ${s.z.toFixed(2)}) must sit >=0.16 m inside a solid collider`)
  }
  assertWalkable(`seat.stand(${s.id})`, s.stand.x, fy, s.stand.z, 0.42)
  if (inHanshinCoreClearance(s.stand.x, s.stand.z, fy, 0.4)) {
    throw Error(`hanshinMidLayout: seat.stand(${s.id}) intrudes on core clearance`)
  }
  const dStand = Math.hypot(s.stand.x - s.x, s.stand.z - s.z)
  if (dStand > 1.25) {
    throw Error(`hanshinMidLayout: seat "${s.id}" stand distance ${dStand.toFixed(2)} m > 1.25 m`)
  }
  for (let j = i + 1; j < hanshinMidSeats.length; j++) {
    const o = hanshinMidSeats[j]
    if (o.y !== s.y) continue
    const sep = Math.hypot(o.stand.x - s.stand.x, o.stand.z - s.stand.z)
    if (sep < 0.85) {
      throw Error(`hanshinMidLayout: seat stands "${s.id}" and "${o.id}" too close (${sep.toFixed(2)} m < 0.85 m)`)
    }
  }
}

// 9C. Verify every Staff stands strictly INSIDE a solid block (>= 0.30 m inset so walkY(x,y,z,0.25) === undefined!)
for (const [i, st] of hanshinMidStaff.entries()) {
  const fy = st.y as HanshinMidFloorY
  const inside = trackedBoxes.some((b) => b.y === fy && pointInBox(b, st.x, st.z, -0.3))
  if (!inside) {
    throw Error(`hanshinMidLayout: staff #${i} (${st.x.toFixed(2)}, ${st.z.toFixed(2)}) y=${st.y} is not >=0.30 m inside a solid block`)
  }
}

// 9D. Verify every MeetingPoint & Pin sits cleanly on walkable floor!
for (const [i, mp] of hanshinMidMeetingPoints.entries()) {
  assertWalkable(`meetingPoint #${i}`, mp.x, mp.y as HanshinMidFloorY, mp.z, 0.42)
}
const cjkRe = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/
for (const pin of hanshinMidPlan.pins) {
  assertWalkable(`pin "${pin.id}"`, pin.x, pin.y as HanshinMidFloorY, pin.z, 0.55)
  if (cjkRe.test(pin.name.en) || cjkRe.test(pin.info.en)) {
    throw Error(`hanshinMidLayout: pin "${pin.id}" English text contains CJK characters`)
  }
}

// 9E. Verify every crowd lane segment stays >= 0.50 m clear of every box, edge & escalator well!
for (const [idx, [ly, x0, z0, x1, z1]] of hanshinMidPlan.lanes.entries()) {
  const fy = ly as HanshinMidFloorY
  const steps = Math.max(8, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.5))
  for (let k = 0; k <= steps; k++) {
    const t = k / steps
    const lx = x0 + (x1 - x0) * t
    const lz = z0 + (z1 - z0) * t
    assertWalkable(`lane #${idx} t=${t.toFixed(2)}`, lx, fy, lz, 0.5)
  }
}

// Keep unused imports clean (contains, inRing, localPoint used indirectly or exposed via core)
void contains
void inRing
void localPoint

// Canonical aliases
export const hanshinMidAreas: readonly Area[] = hanshinMidPlan.areas
export const hanshinMidObstacles: readonly Rect[] = hanshinMidPlan.fixtures
export const hanshinMidLanes: readonly Lane[] = hanshinMidPlan.lanes
export const hanshinMidPlaces: readonly Place[] = hanshinMidPlan.pins
