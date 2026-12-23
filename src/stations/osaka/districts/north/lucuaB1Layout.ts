import { type Place, type Point, type Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import {
  ATRIUM_LIFT_B1_CLEAR,
  CARILLON_LIFT_B1_CLEAR,
  LUCUA_B1_EAST_BOUNDS,
  LUCUA_B1_EAST_NORTH_STRIP,
  LUCUA_B1_WEST_BOUNDS,
  LUCUA_B1_WEST_EAST_NORTH_SEAM,
  LUCUA_B1_WEST_EAST_SOUTH_SEAM,
  LUCUA_B1_WEST_NORTH_LINK,
  LUCUA_B1_Y,
} from './lucuaUndergroundLinks.ts'

// ============================================================================
// LUCUA & LUCUA 1100 B1F Shopping Concourses (y = -6, style: 'subway')
// 2026-12-15 official floor plan roster:
//   West Wing (LUCUA 1100 B1F): GU, UNIQLO, NATURAL KITCHEN &, McDonald's +
//     west accessible restroom alcove, direct Grand Front B1 north connector.
//   East Wing (LUCUA East B1F): 22 verified sweets, bakery, cafe, lifestyle &
//     beauty boutiques across NW strip + main east-west arcade + restroom/ATM/
//     Perfumatic alcove.
// Note: B2->B1 escalators (lucuaB2Ramps) are registered by lucuaUndergroundLinksPlan.
// ============================================================================

export type LucuaB1Wing = 'lucua1100' | 'lucuaEast'

export type LucuaB1ShopStyle =
  | 'gu'
  | 'uniqlo'
  | 'uniqloShowcase'
  | 'naturalKitchen'
  | 'mcdonalds'
  | 'restroomWest'
  | 'munchen'
  | 'raffine'
  | 'lindt'
  | 'galleryWall'
  | 'bensCookies'
  | 'bagel'
  | 'sweetsBox'
  | 'boosKitchen'
  | 'pressButter'
  | 'soupStock'
  | 'sanwa'
  | 'ringo'
  | 'cinnabon'
  | 'tuhacci'
  | 'hbPlace'
  | 'biople'
  | 'alcoveEast'
  | 'kiehls'
  | 'orbis'
  | 'akomeya'
  | 'maisonKayser'
  | 'albion'
  | 'threeCoins'

export type LucuaB1FaceDir = 'north' | 'south' | 'east' | 'west'

export type LucuaB1ShopSpec = {
  readonly id: string
  readonly wing: LucuaB1Wing
  readonly name: string
  readonly en: string
  readonly sub: string
  readonly style: LucuaB1ShopStyle
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front: LucuaB1FaceDir
  readonly secondaryFront?: LucuaB1FaceDir
  readonly publicBack?: boolean
}

export type Lucua1100TableSpec = {
  readonly id: string
  readonly brand: 'gu' | 'uniqlo'
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
}

export type LucuaB1PortalSpec = {
  readonly id: 'westPortal' | 'eastPortal'
  readonly x: number
  readonly z0: number
  readonly z1: number
  readonly jambZ: readonly [number, number]
}

export type LucuaB1StaffSpec = Spawn & { readonly role: 'food' | 'retail' }

export const lucuaB1Plan = floorplan()
const b1 = lucuaB1Plan.at()
const pi = Math.PI
const halfPi = pi / 2

// ----------------------------------------------------------------------------
// 1. Walkable 'subway' Floor Slabs (y = -6)
//    Overlaps existing Central North south (z=-72), north (z=-97), central
//    N-S spine (x=-4) and Grand Front (z=-120) corridors cleanly so baked
//    floors.json & exposedEdges dissolve internal seams automatically.
// ----------------------------------------------------------------------------

// West Wing — LUCUA 1100 B1F + Grand Front North Link + East Seams
b1.floor(
  LUCUA_B1_Y,
  LUCUA_B1_WEST_BOUNDS.x0,
  LUCUA_B1_WEST_BOUNDS.z0,
  LUCUA_B1_WEST_BOUNDS.x1,
  LUCUA_B1_WEST_BOUNDS.z1,
  'subway',
)
b1.floor(
  LUCUA_B1_Y,
  LUCUA_B1_WEST_NORTH_LINK.x0,
  LUCUA_B1_WEST_NORTH_LINK.z0,
  LUCUA_B1_WEST_NORTH_LINK.x1,
  LUCUA_B1_WEST_NORTH_LINK.z1,
  'subway',
)
b1.floor(
  LUCUA_B1_Y,
  LUCUA_B1_WEST_EAST_SOUTH_SEAM.x0,
  LUCUA_B1_WEST_EAST_SOUTH_SEAM.z0,
  LUCUA_B1_WEST_EAST_SOUTH_SEAM.x1,
  LUCUA_B1_WEST_EAST_SOUTH_SEAM.z1,
  'subway',
)
// Extend 1.0 m into existing x∈[-7.5, 124.5] north corridor to avoid a hairline butt seam
b1.floor(
  LUCUA_B1_Y,
  LUCUA_B1_WEST_EAST_NORTH_SEAM.x0,
  LUCUA_B1_WEST_EAST_NORTH_SEAM.z0,
  LUCUA_B1_WEST_EAST_NORTH_SEAM.x1 + 1.0,
  LUCUA_B1_WEST_EAST_NORTH_SEAM.z1,
  'subway',
)

// East Wing — Central North -> LUCUA East West Entrance Foyer (strictly north of ATRIUM_LIFT_B1_CLEAR)
b1.floor(LUCUA_B1_Y, 4.0, LUCUA_B1_EAST_BOUNDS.z0, LUCUA_B1_EAST_BOUNDS.x0 + 0.5, -77.5, 'subway')

// East Wing — LUCUA East B1F Main Arcade
// South edge extended 0.6 m (to -75.4) so it cleanly overlaps the angled z=-72 corridor
// all the way to x=118 (where the south corridor's north edge reaches z=-75.93).
b1.floor(
  LUCUA_B1_Y,
  LUCUA_B1_EAST_BOUNDS.x0,
  LUCUA_B1_EAST_BOUNDS.z0,
  LUCUA_B1_EAST_BOUNDS.x1,
  LUCUA_B1_EAST_BOUNDS.z1 + 0.6,
  'subway',
)

// East Wing — NW Corner & North Showcase Strip along existing z=-97 corridor
b1.floor(
  LUCUA_B1_Y,
  LUCUA_B1_EAST_NORTH_STRIP.x0,
  LUCUA_B1_EAST_NORTH_STRIP.z0,
  LUCUA_B1_EAST_NORTH_STRIP.x1,
  LUCUA_B1_EAST_NORTH_STRIP.z1,
  'subway',
)

// Keep explicit references so exclusion-zone bounds remain verifiable at import time.
export const lucuaB1ExclusionZones = {
  atriumLift: ATRIUM_LIFT_B1_CLEAR,
  carillonLift: CARILLON_LIFT_B1_CLEAR,
} as const

// ----------------------------------------------------------------------------
// 2. Shop Volumes (Single Source of Truth for Collisions & Art)
//    - Every West Wing solid strictly satisfies x1 <= -24.8 (well clear of -18.65
//      B1->1F escalator well and (-18, -60.6) banner).
//    - Every East Wing arcade row leaves z∈[-88.8, -80.2] completely open
//      (>= 2.58 m clear on BOTH sides of midEast & east B2->B1 escalators).
//    - Every perimeter block stays inset >= 0.20 m from outer 'subway' edges so
//      it never overlaps exposedEdges walls coplanarly.
// ----------------------------------------------------------------------------

export const lucuaB1Shops: readonly LucuaB1ShopSpec[] = [
  // === WEST WING: LUCUA 1100 B1F ===
  {
    id: 'lucua1100-wc-west',
    wing: 'lucua1100',
    name: '多機能トイレ・お手洗',
    en: 'Accessible & Public Restrooms',
    sub: 'RESTROOM · AED',
    style: 'restroomWest',
    x0: -111.6,
    x1: -105.0,
    z0: -103.6,
    z1: -91.8,
    height: 4.02,
    front: 'east',
  },
  {
    id: 'lucua1100-gu-west-core',
    wing: 'lucua1100',
    name: 'GU',
    en: 'GU Denim & Shoes',
    sub: 'WOMEN · MEN · SHOES',
    style: 'gu',
    x0: -111.6,
    x1: -105.0,
    z0: -77.5,
    z1: -64.4,
    height: 4.02,
    front: 'east',
  },
  {
    id: 'lucua1100-gu-north',
    wing: 'lucua1100',
    name: 'ジーユー',
    en: 'GU',
    sub: 'YOUR FREEDOM · WOMEN & MEN',
    style: 'gu',
    x0: -103.2,
    x1: -65.5,
    z0: -103.6,
    z1: -99.4,
    height: 4.02,
    front: 'south',
  },
  {
    id: 'lucua1100-gu-south',
    wing: 'lucua1100',
    name: 'ジーユー',
    en: 'GU',
    sub: 'CASUAL · LOUNGE · ACCESSORIES',
    style: 'gu',
    x0: -103.2,
    x1: -65.5,
    z0: -68.8,
    z1: -64.4,
    height: 4.02,
    front: 'north',
  },
  {
    id: 'lucua1100-uniqlo-north',
    wing: 'lucua1100',
    name: 'ユニクロ',
    en: 'UNIQLO',
    sub: 'LifeWear · WOMEN & MEN',
    style: 'uniqlo',
    x0: -49.2,
    x1: -27.5,
    z0: -103.6,
    z1: -99.4,
    height: 4.02,
    front: 'south',
  },
  {
    id: 'lucua1100-uniqlo-south',
    wing: 'lucua1100',
    name: 'ユニクロ',
    en: 'UNIQLO',
    sub: 'HEATTECH · ULTRA LIGHT DOWN',
    style: 'uniqlo',
    x0: -63.5,
    x1: -45.5,
    z0: -68.8,
    z1: -64.4,
    height: 4.02,
    front: 'north',
  },
  {
    id: 'lucua1100-east-showcase',
    wing: 'lucua1100',
    name: 'UNIQLO · GU',
    en: 'LUCUA 1100 B1F',
    sub: 'FLAGSHIP SHOWCASE',
    style: 'uniqloShowcase',
    x0: -29.0,
    x1: -25.0,
    z0: -90.8,
    z1: -79.2,
    height: 4.02,
    front: 'east',
    secondaryFront: 'west',
  },
  {
    id: 'lucua1100-natural-kitchen',
    wing: 'lucua1100',
    name: 'ナチュラルキッチン アンド',
    en: 'NATURAL KITCHEN &',
    sub: 'TABLEWARE & CRAFT',
    style: 'naturalKitchen',
    x0: -43.2,
    x1: -34.2,
    z0: -68.8,
    z1: -64.4,
    height: 4.02,
    front: 'north',
  },
  {
    id: 'lucua1100-mcdonalds',
    wing: 'lucua1100',
    name: 'マクドナルド',
    en: "McDonald's",
    sub: 'BURGERS & McCAFÉ',
    style: 'mcdonalds',
    x0: -34.0,
    x1: -24.8,
    z0: -68.8,
    z1: -64.4,
    height: 4.02,
    front: 'north',
    secondaryFront: 'east',
  },

  // === EAST WING: NW CORNER & NORTH STRIP (inside LUCUA_B1_EAST_NORTH_STRIP) ===
  {
    id: 'lucua-b1-munchen',
    wing: 'lucuaEast',
    name: 'キュッヒェ ニューミュンヘン',
    en: 'Küche New Munchen',
    sub: 'BEER HALL & DELI',
    style: 'munchen',
    x0: 22.4,
    x1: 33.4,
    z0: -104.3,
    z1: -101.55,
    height: 4.0,
    front: 'south',
  },
  {
    id: 'lucua-b1-raffine',
    wing: 'lucuaEast',
    name: 'ラフィネ',
    en: 'Raffine',
    sub: 'RELAXATION SPACE',
    style: 'raffine',
    x0: 33.6,
    x1: 41.2,
    z0: -104.3,
    z1: -101.55,
    height: 4.0,
    front: 'south',
  },
  {
    id: 'lucua-b1-lindt',
    wing: 'lucuaEast',
    name: 'リンツ ショコラ ブティック＆カフェ',
    en: 'Lindt Chocolat Boutique & Café',
    sub: 'SWISS CHOCOLATIER',
    style: 'lindt',
    x0: 41.4,
    x1: 50.8,
    z0: -104.3,
    z1: -101.55,
    height: 4.0,
    front: 'south',
  },
  {
    id: 'lucua-b1-north-gallery-w',
    wing: 'lucuaEast',
    name: 'LUCUA OSAKA B1F',
    en: 'SEASONAL VITRINE & FLOOR GUIDE',
    sub: 'B2F BARCHICA · FOOD HALL',
    style: 'galleryWall',
    x0: 59.5,
    x1: 85.2,
    z0: -104.3,
    z1: -101.55,
    height: 4.0,
    front: 'south',
  },
  {
    id: 'lucua-b1-north-gallery-e',
    wing: 'lucuaEast',
    name: 'LUCUA OSAKA',
    en: 'OSAKA STATION CITY NORTH GATE',
    sub: 'MIDOSUJI LINE · LINKS UMEDA',
    style: 'galleryWall',
    x0: 85.4,
    x1: 111.6,
    z0: -104.3,
    z1: -101.55,
    height: 4.0,
    front: 'south',
  },

  // === EAST WING: MAIN ARCADE NORTH ROW (z ∈ [-92.8, -88.8], facing south) ===
  {
    id: 'lucua-b1-bens-cookies',
    wing: 'lucuaEast',
    name: 'ベンズクッキーズ',
    en: "Ben's Cookies",
    sub: 'FRESH BAKED COOKIES',
    style: 'bensCookies',
    x0: 24.2,
    x1: 30.4,
    z0: -92.8,
    z1: -88.8,
    height: 4.0,
    front: 'south',
    publicBack: true,
  },
  {
    id: 'lucua-b1-bagel',
    wing: 'lucuaEast',
    name: 'ベーグル＆ベーグル',
    en: 'BAGEL & BAGEL',
    sub: 'BAGEL & MUFFIN CAFE',
    style: 'bagel',
    x0: 30.6,
    x1: 37.0,
    z0: -92.8,
    z1: -88.8,
    height: 4.0,
    front: 'south',
    publicBack: true,
  },
  {
    id: 'lucua-b1-sweets-box',
    wing: 'lucuaEast',
    name: 'スイーツボックス',
    en: 'SWEETS BOX',
    sub: 'WEEKLY PATISSERIE',
    style: 'sweetsBox',
    x0: 37.2,
    x1: 43.6,
    z0: -92.8,
    z1: -88.8,
    height: 4.0,
    front: 'south',
    publicBack: true,
  },
  {
    id: 'lucua-b1-boos-kitchen',
    wing: 'lucuaEast',
    name: "boo's kitchen",
    en: "boo's kitchen",
    sub: 'DELI & BENTO',
    style: 'boosKitchen',
    x0: 43.8,
    x1: 50.0,
    z0: -92.8,
    z1: -88.8,
    height: 4.0,
    front: 'south',
    publicBack: true,
  },
  // Cross-opening #1: x ∈ [50.0, 56.2] (6.2 m wide)
  {
    id: 'lucua-b1-press-butter',
    wing: 'lucuaEast',
    name: 'プレスバターサンド',
    en: 'PRESS BUTTER SAND',
    sub: 'BAKE CONFECTIONERY',
    style: 'pressButter',
    x0: 56.2,
    x1: 63.2,
    z0: -92.8,
    z1: -88.8,
    height: 4.0,
    front: 'south',
    publicBack: true,
  },
  {
    id: 'lucua-b1-soup-stock',
    wing: 'lucuaEast',
    name: 'スープストックトーキョー',
    en: 'Soup Stock Tokyo',
    sub: 'EAT IN & TAKEOUT SOUP',
    style: 'soupStock',
    x0: 63.4,
    x1: 77.4,
    z0: -92.8,
    z1: -88.8,
    height: 4.0,
    front: 'south',
    publicBack: true,
  },
  // Cross-opening #2: x ∈ [77.4, 83.2] (5.8 m wide)
  {
    id: 'lucua-b1-sanwa',
    wing: 'lucuaEast',
    name: '鶏三和',
    en: 'TORI SANWA',
    sub: 'NAGOYA COCHIN OYAKODON',
    style: 'sanwa',
    x0: 83.2,
    x1: 97.6,
    z0: -92.8,
    z1: -88.8,
    height: 4.0,
    front: 'south',
    publicBack: true,
  },
  {
    id: 'lucua-b1-ringo',
    wing: 'lucuaEast',
    name: 'リンゴ',
    en: 'RINGO',
    sub: 'CUSTARD APPLE PIE',
    style: 'ringo',
    x0: 97.8,
    x1: 112.4,
    z0: -92.8,
    z1: -88.8,
    height: 4.0,
    front: 'south',
    publicBack: true,
  },

  // === EAST WING: MAIN ARCADE SOUTH ROW (z ∈ [-80.2, -76.2], facing north) ===
  {
    id: 'lucua-b1-cinnabon',
    wing: 'lucuaEast',
    name: 'シナボン・シアトルズベストコーヒー',
    en: "CINNABON · Seattle's Best",
    sub: 'BAKERY & COFFEE',
    style: 'cinnabon',
    x0: 24.2,
    x1: 31.4,
    z0: -80.2,
    z1: -76.2,
    height: 4.0,
    front: 'north',
    publicBack: true,
  },
  {
    id: 'lucua-b1-tuhacci',
    wing: 'lucuaEast',
    name: 'ツーハッチ',
    en: 'tu-hacci',
    sub: 'INNERWEAR BOUTIQUE',
    style: 'tuhacci',
    x0: 31.6,
    x1: 37.2,
    z0: -80.2,
    z1: -76.2,
    height: 4.0,
    front: 'north',
    publicBack: true,
  },
  {
    id: 'lucua-b1-hb-place',
    wing: 'lucuaEast',
    name: 'H&B プレイス',
    en: 'H&B PLACE',
    sub: 'HEALTH & BEAUTY SELECT',
    style: 'hbPlace',
    x0: 37.4,
    x1: 50.0,
    z0: -80.2,
    z1: -76.2,
    height: 4.0,
    front: 'north',
    publicBack: true,
  },
  // Cross-opening #1: x ∈ [50.0, 56.2] (6.2 m wide)
  {
    id: 'lucua-b1-biople',
    wing: 'lucuaEast',
    name: 'ビープル',
    en: 'Biople',
    sub: 'ORGANIC BEAUTY & FOOD',
    style: 'biople',
    x0: 56.2,
    x1: 61.8,
    z0: -80.2,
    z1: -76.2,
    height: 4.0,
    front: 'north',
    publicBack: true,
  },
  {
    id: 'lucua-b1-alcove',
    wing: 'lucuaEast',
    name: 'パフューマティック',
    en: 'Restroom · ATM · PERFUMATIC',
    sub: 'お手洗 · ATM · FRAGRANCE',
    style: 'alcoveEast',
    x0: 62.0,
    x1: 66.8,
    z0: -78.4,
    z1: -76.2,
    height: 4.0,
    front: 'north',
    publicBack: true,
  },
  {
    id: 'lucua-b1-kiehls',
    wing: 'lucuaEast',
    name: 'キールズ',
    en: "Kiehl's",
    sub: 'SINCE 1851 · NEW YORK',
    style: 'kiehls',
    x0: 67.0,
    x1: 72.2,
    z0: -80.2,
    z1: -76.2,
    height: 4.0,
    front: 'north',
    publicBack: true,
  },
  {
    id: 'lucua-b1-orbis',
    wing: 'lucuaEast',
    name: 'オルビス',
    en: 'ORBIS',
    sub: 'SKINCARE & COSMETICS',
    style: 'orbis',
    x0: 72.4,
    x1: 77.4,
    z0: -80.2,
    z1: -76.2,
    height: 4.0,
    front: 'north',
    publicBack: true,
  },
  // Cross-opening #2: x ∈ [77.4, 83.2] (5.8 m wide)
  {
    id: 'lucua-b1-akomeya',
    wing: 'lucuaEast',
    name: 'アコメヤ トウキョウ',
    en: 'AKOMEYA TOKYO',
    sub: 'RICE · TABLEWARE · GIFT',
    style: 'akomeya',
    x0: 83.2,
    x1: 90.2,
    z0: -80.2,
    z1: -76.2,
    height: 4.0,
    front: 'north',
    publicBack: true,
  },
  {
    id: 'lucua-b1-maison-kayser',
    wing: 'lucuaEast',
    name: 'メゾンカイザー',
    en: 'MAISON KAYSER',
    sub: 'PARIS · ARTISAN BAKERY',
    style: 'maisonKayser',
    x0: 90.4,
    x1: 97.6,
    z0: -80.2,
    z1: -76.2,
    height: 4.0,
    front: 'north',
    publicBack: true,
  },
  {
    id: 'lucua-b1-albion',
    wing: 'lucuaEast',
    name: 'アルビオン ドレッサー',
    en: 'ALBION DRESSER',
    sub: 'COSMETICS & BEAUTY',
    style: 'albion',
    x0: 97.8,
    x1: 105.0,
    z0: -80.2,
    z1: -76.2,
    height: 4.0,
    front: 'north',
    publicBack: true,
  },
  {
    id: 'lucua-b1-3coins',
    wing: 'lucuaEast',
    name: 'スリーコインズ ウープス',
    en: '3COINS OOOPS!',
    sub: 'LIFESTYLE & ACCESSORIES',
    style: 'threeCoins',
    x0: 105.2,
    x1: 112.4,
    z0: -80.2,
    z1: -76.2,
    height: 4.0,
    front: 'north',
    publicBack: true,
  },
] as const

for (const s of lucuaB1Shops) {
  b1.block(LUCUA_B1_Y, (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.x1 - s.x0, s.z1 - s.z0, 0, s.height)
}

// ----------------------------------------------------------------------------
// 3. LUCUA 1100 Low Garment Display Tables, Stone Columns & LUCUA East Portals
// ----------------------------------------------------------------------------

export const lucua1100Tables: readonly Lucua1100TableSpec[] = [
  { id: 'gu-table-nw', brand: 'gu', x0: -97.5, x1: -88.5, z0: -94.8, z1: -92.6, height: 1.18 },
  { id: 'gu-table-ne', brand: 'gu', x0: -76.5, x1: -67.5, z0: -94.8, z1: -92.6, height: 1.18 },
  { id: 'gu-table-sw', brand: 'gu', x0: -97.5, x1: -88.5, z0: -75.0, z1: -72.8, height: 1.18 },
  { id: 'gu-table-se', brand: 'gu', x0: -76.5, x1: -67.5, z0: -75.0, z1: -72.8, height: 1.18 },
  { id: 'uniqlo-table-ne', brand: 'uniqlo', x0: -47.0, x1: -37.5, z0: -94.8, z1: -92.6, height: 1.18 },
  { id: 'uniqlo-table-se', brand: 'uniqlo', x0: -58.0, x1: -49.0, z0: -75.0, z1: -72.8, height: 1.18 },
] as const

for (const t of lucua1100Tables) {
  b1.block(LUCUA_B1_Y, (t.x0 + t.x1) / 2, (t.z0 + t.z1) / 2, t.x1 - t.x0, t.z1 - t.z0, 0, t.height)
}

// Rough-hewn warm-grey stone structural piers framing LUCUA 1100 concourse aisles
// (strictly >= 4.2 m clear of B2->B1 escalator wells and clear of all pedestrian lanes)
export const lucua1100Columns: readonly Point[] = [
  [-101.5, -90.4],
  [-82.0, -90.4],
  [-64.5, -90.4],
  [-34.5, -90.4],
  [-101.5, -77.6],
  [-82.0, -77.6],
  [-64.5, -77.6],
  [-34.5, -77.6],
] as const

for (const [cx, cz] of lucua1100Columns) {
  b1.block(LUCUA_B1_Y, cx, cz, 0.92, 0.92, 0, 4.12)
}

// LUCUA East West & East Portal jamb piers aligned outside the z∈[-88.8, -80.2] walkway
export const lucuaB1Portals: readonly LucuaB1PortalSpec[] = [
  { id: 'westPortal', x: 20.6, z0: -88.8, z1: -80.2, jambZ: [-89.4, -79.6] },
  { id: 'eastPortal', x: 113.2, z0: -88.8, z1: -80.2, jambZ: [-89.4, -79.6] },
] as const

for (const p of lucuaB1Portals) {
  for (const jz of p.jambZ) {
    b1.block(LUCUA_B1_Y, p.x, jz, 0.96, 0.88, 0, 4.02)
  }
}

// ----------------------------------------------------------------------------
// 4. Destination Pins (Unique IDs, Bilingual zh-CN/en + Authentic ja)
// ----------------------------------------------------------------------------

b1.pin(
  LUCUA_B1_Y,
  64.0,
  -84.5,
  'lucuaB1',
  'mall',
  'LUCUA 地下一楼商街',
  'LUCUA East B1F',
  'ルクア B1F',
  '大阪站北楼东馆地下一层穿行商街，汇集 PRESS BUTTER SAND、Soup Stock Tokyo、Kiehl’s、MAISON KAYSER、3COINS OOOPS! 等 22 家甜品、烘焙与美妆精品店，向东直通御堂筋线梅田站北改札，中段双组扶梯直下 B2F バルチカ。',
  'East-wing B1F shopping arcade of LUCUA Osaka lined with 22 sweets, bakery, cafe and beauty boutiques including PRESS BUTTER SAND, Soup Stock Tokyo, Kiehl’s, MAISON KAYSER and 3COINS OOOPS!, linking eastward to Midosuji Line Umeda Station and down via twin escalators to B2F Barchica.',
)

b1.pin(
  LUCUA_B1_Y,
  -68.0,
  -84.0,
  'lucua1100B1',
  'mall',
  'LUCUA 1100 地下一楼',
  'LUCUA 1100 B1F',
  'ルクア イーレ B1F',
  '大阪站北楼西馆地下一层开敞旗舰卖场，坐拥 UNIQLO 与 GU 大型旗舰店，东南外廊设有麦当劳与 NATURAL KITCHEN &，北侧直连 Grand Front 大阪与梅北地下通道，两组扶梯直下 B2F LUCUA 美食大厅。',
  'Spacious west-wing B1F flagship concourse of LUCUA 1100 anchored by UNIQLO and GU, with McDonald’s and NATURAL KITCHEN & at the southeast pocket, direct north access to Grand Front Osaka and twin escalators down to B2F LUCUA Food Hall.',
)

export const lucuaB1Places: readonly Place[] = lucuaB1Plan.pins

// ----------------------------------------------------------------------------
// 5. Pedestrian Circulation Lanes (strictly clear of escalators, tables & piers)
// ----------------------------------------------------------------------------

// LUCUA 1100 B1F
b1.lane(LUCUA_B1_Y, -101.0, -96.8, -10.0, -96.8, 14)
b1.lane(LUCUA_B1_Y, -101.0, -70.8, -21.0, -70.8, 14)
b1.lane(LUCUA_B1_Y, -57.0, -115.5, -57.0, -89.5, 8)
b1.lane(LUCUA_B1_Y, -80.5, -84.0, -59.5, -84.0, 8)
b1.lane(LUCUA_B1_Y, -36.0, -96.5, -36.0, -71.0, 7)

// LUCUA East B1F (flanking aisles bypass both B2->B1 escalators cleanly)
b1.lane(LUCUA_B1_Y, 14.0, -87.5, 115.0, -87.5, 16)
b1.lane(LUCUA_B1_Y, 14.0, -81.5, 115.0, -81.5, 16)
b1.lane(LUCUA_B1_Y, 50.0, -84.5, 78.5, -84.5, 8)
b1.lane(LUCUA_B1_Y, 53.1, -96.0, 53.1, -73.0, 6)
b1.lane(LUCUA_B1_Y, 80.3, -96.0, 80.3, -73.0, 6)
b1.lane(LUCUA_B1_Y, 115.2, -96.0, 115.2, -73.0, 5)

// ----------------------------------------------------------------------------
// 6. Store Staff & Standing Shopper Meeting Points
// ----------------------------------------------------------------------------

export const lucuaB1Staff: readonly LucuaB1StaffSpec[] = [
  // LUCUA 1100 B1F
  { x: -92.0, y: LUCUA_B1_Y, z: -100.8, yaw: 0, role: 'retail' },
  { x: -78.0, y: LUCUA_B1_Y, z: -66.0, yaw: pi, role: 'retail' },
  { x: -38.5, y: LUCUA_B1_Y, z: -100.8, yaw: 0, role: 'retail' },
  { x: -54.5, y: LUCUA_B1_Y, z: -66.0, yaw: pi, role: 'retail' },
  { x: -38.7, y: LUCUA_B1_Y, z: -66.0, yaw: pi, role: 'retail' },
  { x: -29.4, y: LUCUA_B1_Y, z: -66.0, yaw: pi, role: 'food' },

  // LUCUA East B1F (NW strip + main arcade)
  { x: 27.9, y: LUCUA_B1_Y, z: -102.8, yaw: 0, role: 'food' },
  { x: 46.1, y: LUCUA_B1_Y, z: -102.8, yaw: 0, role: 'food' },
  { x: 27.3, y: LUCUA_B1_Y, z: -90.4, yaw: 0, role: 'food' },
  { x: 59.7, y: LUCUA_B1_Y, z: -90.4, yaw: 0, role: 'food' },
  { x: 70.4, y: LUCUA_B1_Y, z: -90.4, yaw: 0, role: 'food' },
  { x: 90.4, y: LUCUA_B1_Y, z: -90.4, yaw: 0, role: 'food' },
  { x: 105.1, y: LUCUA_B1_Y, z: -90.4, yaw: 0, role: 'food' },
  { x: 27.8, y: LUCUA_B1_Y, z: -77.8, yaw: pi, role: 'food' },
  { x: 43.7, y: LUCUA_B1_Y, z: -77.8, yaw: pi, role: 'retail' },
  { x: 69.6, y: LUCUA_B1_Y, z: -77.8, yaw: pi, role: 'retail' },
  { x: 86.7, y: LUCUA_B1_Y, z: -77.8, yaw: pi, role: 'retail' },
  { x: 94.0, y: LUCUA_B1_Y, z: -77.8, yaw: pi, role: 'food' },
  { x: 101.4, y: LUCUA_B1_Y, z: -77.8, yaw: pi, role: 'retail' },
  { x: 108.8, y: LUCUA_B1_Y, z: -77.8, yaw: pi, role: 'retail' },
] as const

// Evening shoppers browsing storefronts & meeting near flagship entrances
// (every point verified >= 0.9 m clear of shops, tables, piers & escalator wells)
export const lucuaB1MeetingPoints: readonly Spawn[] = [
  // LUCUA 1100 B1F: GU, UNIQLO, NATURAL KITCHEN &, McDonald's
  { x: -91.0, y: LUCUA_B1_Y, z: -98.2, yaw: pi },
  { x: -72.0, y: LUCUA_B1_Y, z: -98.2, yaw: pi },
  { x: -42.0, y: LUCUA_B1_Y, z: -98.2, yaw: pi },
  { x: -38.8, y: LUCUA_B1_Y, z: -69.9, yaw: 0 },
  { x: -30.2, y: LUCUA_B1_Y, z: -69.9, yaw: 0 },
  { x: -28.6, y: LUCUA_B1_Y, z: -70.2, yaw: 0.2 },
  { x: -23.5, y: LUCUA_B1_Y, z: -82.5, yaw: -halfPi },
  { x: -57.0, y: LUCUA_B1_Y, z: -102.0, yaw: 0 },

  // LUCUA East B1F: Munchen, Lindt, PRESS BUTTER SAND, Soup Stock, Kiehl's, MAISON KAYSER, RINGO, 3COINS
  { x: 27.8, y: LUCUA_B1_Y, z: -100.4, yaw: pi },
  { x: 46.0, y: LUCUA_B1_Y, z: -100.4, yaw: pi },
  { x: 59.6, y: LUCUA_B1_Y, z: -87.7, yaw: pi },
  { x: 69.5, y: LUCUA_B1_Y, z: -87.7, yaw: pi },
  { x: 69.6, y: LUCUA_B1_Y, z: -81.3, yaw: 0 },
  { x: 95.8, y: LUCUA_B1_Y, z: -81.3, yaw: 0 },
  { x: 104.5, y: LUCUA_B1_Y, z: -87.7, yaw: pi },
  { x: 108.6, y: LUCUA_B1_Y, z: -81.3, yaw: 0 },
] as const
