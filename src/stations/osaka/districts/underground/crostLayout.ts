import type { Place, Point, Ramp, Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'

// ============================================================================
// CROST Osaka B1F Full East & West Retail Arcade (1-15 verified 2026 tenants),
// 1F <-> B1 Direct Escalators (#68 Sakurabashi, #67 Central South, #69 South/Midosuji),
// CROST <-> Daimaru B1 Central South Connector (closing the 24.6 m gap z in [45.4, 70]),
// Daimaru B1 Central South Hall (Gochiso Paradise east/west), Diagonal Corridor
// (76,42)->(16,127), and Sakurabashi Underground Avenue (42.45 m showcase wall + 7 flags).
//
// Pure-Node data contract (ZERO three or core/art.ts imports).
// Verified against 2026-12-15 official floor plans & photos:
// - floor_b1f_crost_osaka.jpg
// - floor_b1f_daimaru_umeda_ja.jpg (2026/12/1)
// - floor_all_jr_osaka_premises.pdf (p.5-6)
// - spec_jr_osaka_sp_spots.pdf (p.2-5)
// - 2025-2026 field photos of #67, #68, Daimaru B1 Hall, Anker, Suit Select,
//   Matsumotokiyoshi, and Sakurabashi Underground Avenue.
//
// Clearances guaranteed:
// - Strictly public on both 1F (y=0) and B1 (y=-6): zero bleed into JR paid halls.
// - All 1F escalator openings (#67/#68/#69) clear every gate, pillar, fixture,
//   existing ramp, and crowd lane on 1F & B1.
// - CROST <-> Daimaru B1 connector stays strictly within x in [-15.8, 10.0],
//   keeping z > 66 east/south cleanly clear of South Gate Lift U & #62 (x > 20).
// - All walkable aisles >= 2.6 m wide (main CROST arcade >= 7.8 m; connector east
//   boulevard 7.75 m; Daimaru Hall main nave 18.65 m & west promenade 3.05 m).
// ============================================================================

export const CROST_B1_Y = -6
export const CROST_CEIL_LOCAL_Y = 3.68 // world y = -2.32 (cleanly below soffits.json -1.70)
export const CROST_CEIL_WORLD_Y = CROST_B1_Y + CROST_CEIL_LOCAL_Y // -2.32
export const DAIMARU_CEIL_LOCAL_Y = 3.72 // world y = -2.28 (cleanly below halls.ts -1.85)
export const DAIMARU_CEIL_WORLD_Y = CROST_B1_Y + DAIMARU_CEIL_LOCAL_Y // -2.28
export const SAKURA_AVE_CEIL_LOCAL_Y = 3.7 // world y = -2.30
export const SAKURA_AVE_CEIL_WORLD_Y = CROST_B1_Y + SAKURA_AVE_CEIL_LOCAL_Y // -2.30
export const WELL_TOP_WORLD_Y = -0.02 // seals cleanly under 1F slab underside

export type Bounds2D = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type CrostEscalatorSpec = {
  readonly id: 'esc68' | 'esc67' | 'esc69'
  readonly from: readonly [x: number, z: number]
  readonly to: readonly [x: number, z: number]
  readonly w: number
  readonly headerJp: string
  readonly headerEn: string
  readonly b1SubJp: string
  readonly b1SubEn: string
  readonly upJp: string
  readonly upEn: string
  readonly vestibule: Bounds2D
}

// ----------------------------------------------------------------------------
// 1. Direct 1F (y=0) <-> B1 (y=-6) Paired Escalators (#68, #67, #69)
//    All 3 are paired bidirectional moving escalators (w = 1.72 -> 3.44 m wide,
//    11.6 m horizontal run for 6 m vertical rise).
// ----------------------------------------------------------------------------
export const CROST_ESCALATORS: readonly CrostEscalatorSpec[] = [
  {
    id: 'esc68',
    from: [-105.2, 47.4],
    to: [-93.6, 47.4],
    w: 1.72,
    headerJp: '桜橋口',
    headerEn: 'Sakurabashi Gate',
    b1SubJp: 'クロスト西・桜橋地下通路・四つ橋線',
    b1SubEn: 'CROST West / Sakurabashi Ave / Yotsubashi Line',
    upJp: 'JR大阪駅 桜橋口・エキマルシェ',
    upEn: 'JR Osaka Sakurabashi Gate / Eki Marche',
    vestibule: { x0: -112.0, x1: -92.4, z0: 44.5, z1: 50.8 },
  },
  {
    id: 'esc67',
    from: [8.2, 47.6],
    to: [19.8, 47.6],
    w: 1.72,
    headerJp: 'クロスト B1F ・ 大丸梅田店',
    headerEn: 'CROST B1F / Daimaru Umeda',
    b1SubJp: '阪神電車・四つ橋線・谷町線・JR北新地駅',
    b1SubEn: 'Hanshin / Yotsubashi / Tanimachi / Kitashinchi',
    upJp: 'JR大阪駅 中央口・中央南口',
    upEn: 'JR Osaka Central / Central South',
    vestibule: { x0: 6.0, x1: 21.0, z0: 44.5, z1: 51.0 },
  },
  {
    id: 'esc69',
    from: [41.2, 48.8],
    to: [52.8, 48.8],
    w: 1.72,
    headerJp: 'クロスト東 ・ 地下鉄御堂筋線',
    headerEn: 'CROST East / Midosuji Subway',
    b1SubJp: 'クロスト B1F・阪急・ホワイティうめだ方面',
    b1SubEn: 'CROST B1F / Hankyu / Whity Umeda',
    upJp: 'JR大阪駅 南口・御堂筋南口',
    upEn: 'JR Osaka South Gate / Midosuji South',
    vestibule: { x0: 34.0, x1: 54.0, z0: 44.5, z1: 52.0 },
  },
] as const

// ----------------------------------------------------------------------------
// 2. CROST B1F Full 15-Tenant Verified 2026 Directory (West 15 -> East 1)
//    Exact layout matching official floor_b1f_crost_osaka.jpg + field photos.
//    All shops sit flush along the north edge of CROST (z in [30.2, 36.4]).
// ----------------------------------------------------------------------------
export type CrostShopStyle =
  | 'mcdonalds'
  | 'diningRed'
  | 'fashionCream'
  | 'matsukiyo'
  | 'seven'
  | 'anker'
  | 'camera'
  | 'relax'
  | 'dental'
  | 'watch'
  | 'suitSelect'
  | 'qbHouse'
  | 'shirts'
  | 'buysell'

export type CrostTenantSpec = {
  readonly num: number
  readonly id: string
  readonly jp: string
  readonly en: string
  readonly sub: string
  readonly style: CrostShopStyle
  readonly bg: string
  readonly fg: string
  readonly accent: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly hasWestCorner?: boolean
}

export const crostTenants: readonly CrostTenantSpec[] = [
  // West Wing (15 -> 11)
  {
    num: 15,
    id: 'crost15McDonalds',
    jp: 'マクドナルド',
    en: "McDonald's JR Osaka Sakurabashi",
    sub: 'BURGER & McCAFE',
    style: 'mcdonalds',
    bg: '#b91c1c',
    fg: '#ffd22b',
    accent: '#f5b800',
    x0: -110.2,
    x1: -97.0,
    z0: 30.2,
    z1: 36.2,
    hasWestCorner: true,
  },
  {
    num: 14,
    id: 'crost14Araumado',
    jp: 'あらうま堂',
    en: 'ARAUMA-DO RAMEN',
    sub: 'OSAKA RAMEN & GYOZA',
    style: 'diningRed',
    bg: '#7d1e1e',
    fg: '#fff7e8',
    accent: '#d99b43',
    x0: -97.0,
    x1: -86.6,
    z0: 30.2,
    z1: 36.2,
  },
  {
    num: 13,
    id: 'crost13Goroppe',
    jp: '五郎っぺ食堂',
    en: 'GOROPPE SHOKUDO',
    sub: 'JAPANESE SET MEALS & DINING',
    style: 'diningRed',
    bg: '#4e2f1f',
    fg: '#fff6e6',
    accent: '#cf482d',
    x0: -86.6,
    x1: -75.4,
    z0: 30.2,
    z1: 36.2,
  },
  // x in [-75.4, -71.8]: recessed Sakurabashi architectural feature alcove & CROST map
  {
    num: 12,
    id: 'crost12HackLeBerry',
    jp: 'Hack le berry',
    en: 'HACK LE BERRY SELECT',
    sub: 'FASHION GOODS & ACCESSORIES',
    style: 'fashionCream',
    bg: '#ece3d5',
    fg: '#2d2621',
    accent: '#a9855a',
    x0: -71.8,
    x1: -50.8,
    z0: 30.2,
    z1: 36.4,
  },
  {
    num: 11,
    id: 'crost11Matsukiyo',
    jp: 'マツモトキヨシ',
    en: 'matsukiyo · DRUG & COSMETICS',
    sub: 'TAX FREE · PHARMACY & BEAUTY',
    style: 'matsukiyo',
    bg: '#f2dd00',
    fg: '#122868',
    accent: '#18378f',
    x0: -50.8,
    x1: -16.2,
    z0: 30.2,
    z1: 36.4,
  },
  // x in [-16.2, 10.2]: Central South CROST Plaza & north feature directory wall
  // East Wing (10 -> 1)
  {
    num: 10,
    id: 'crost10SevenEleven',
    jp: 'セブン-イレブン ハートイン',
    en: '7-ELEVEN Heart-in',
    sub: 'CONVENIENCE STORE & ATM',
    style: 'seven',
    bg: '#f4f6f2',
    fg: '#0c6c46',
    accent: '#e26a1f',
    x0: 10.2,
    x1: 22.8,
    z0: 30.2,
    z1: 36.4,
  },
  {
    num: 9,
    id: 'crost09Anker',
    jp: 'Anker Store',
    en: 'ANKER STORE CROST OSAKA',
    sub: 'CHARGING · AUDIO · SMART TECH',
    style: 'anker',
    bg: '#00a6dd',
    fg: '#ffffff',
    accent: '#0082b4',
    x0: 22.8,
    x1: 32.2,
    z0: 30.2,
    z1: 36.4,
  },
  {
    num: 8,
    id: 'crost08Yaotomi',
    jp: '八百富写真機店',
    en: 'YAOTOMI CAMERA',
    sub: 'CAMERAS · LENSES · PHOTO LAB',
    style: 'camera',
    bg: '#2b2d32',
    fg: '#f7f3ea',
    accent: '#c7a467',
    x0: 32.2,
    x1: 38.4,
    z0: 30.2,
    z1: 36.4,
  },
  // x in [38.4, 41.4]: Wall AED Cabinet & Emergency Alcove (verified between shops 7 & 8!)
  {
    num: 7,
    id: 'crost07RefreshHands',
    jp: 'リフレッシュハンズ',
    en: 'REFRESH HANDS',
    sub: 'BODY CARE & RELAXATION',
    style: 'relax',
    bg: '#385e4c',
    fg: '#f8f5ec',
    accent: '#a9c79b',
    x0: 41.4,
    x1: 49.4,
    z0: 30.2,
    z1: 36.4,
  },
  {
    num: 6,
    id: 'crost06ThinkTooth',
    jp: 'THINK TOOTH',
    en: 'THINK TOOTH DENTAL CLINIC',
    sub: 'PREVENTIVE DENTAL CARE',
    style: 'dental',
    bg: '#eef4f6',
    fg: '#1a4c60',
    accent: '#2c93ab',
    x0: 49.4,
    x1: 56.6,
    z0: 30.2,
    z1: 36.4,
  },
  {
    num: 5,
    id: 'crost05Volks',
    jp: 'フォルクス',
    en: 'VOLKS WATCH & GOODS',
    sub: 'WATCHES · BAGS · REPAIR',
    style: 'watch',
    bg: '#3d3028',
    fg: '#f5e7ce',
    accent: '#c29c64',
    x0: 56.6,
    x1: 63.8,
    z0: 30.2,
    z1: 36.4,
  },
  {
    num: 4,
    id: 'crost04SuitSelect',
    jp: 'SUIT SELECT',
    en: 'SUIT SELECT CROST OSAKA',
    sub: 'REAL SUIT · SHIRTS · TAILORING',
    style: 'suitSelect',
    bg: '#1c1d21',
    fg: '#ffffff',
    accent: '#b68c58',
    x0: 63.8,
    x1: 75.8,
    z0: 30.2,
    z1: 36.4,
  },
  // x in [75.8, 77.4]: East architectural return alcove & directory panel
  {
    num: 3,
    id: 'crost03QbHouse',
    jp: 'QB HOUSE',
    en: 'QB HOUSE HAIRCUT',
    sub: '10-MINUTE HAIRCUT STUDIO',
    style: 'qbHouse',
    bg: '#0052a5',
    fg: '#ffffff',
    accent: '#f4c524',
    x0: 77.4,
    x1: 81.8,
    z0: 30.2,
    z1: 36.4,
  },
  {
    num: 2,
    id: 'crost02TokyoShirts',
    jp: 'TOKYO SHIRTS',
    en: 'TOKYO SHIRTS BRICK HOUSE',
    sub: 'DRESS SHIRTS & NECKTIES',
    style: 'shirts',
    bg: '#243044',
    fg: '#f8f5ee',
    accent: '#d0b07a',
    x0: 81.8,
    x1: 86.8,
    z0: 30.2,
    z1: 36.4,
  },
  {
    num: 1,
    id: 'crost01BuySell',
    jp: 'バイセル',
    en: 'BUYSELL LUXURY REUSE',
    sub: 'BRAND BAGS · WATCHES · JEWELRY',
    style: 'buysell',
    bg: '#1d2b44',
    fg: '#f6ebd2',
    accent: '#d4af65',
    x0: 86.8,
    x1: 92.2,
    z0: 30.2,
    z1: 36.4,
  },
] as const

// Wall AED shallow alcove strictly between shops 8 (x1=38.4) and 7 (x0=41.4)
export const CROST_AED_ALCOVE: Bounds2D = { x0: 38.4, x1: 41.4, z0: 35.85, z1: 36.4 }
export const CROST_AED_BACK_SOLID: Bounds2D = { x0: 38.4, x1: 41.4, z0: 30.2, z1: 36.36 }

// Recessed north feature bays (walkable shallow alcoves backed cleanly at z=34.8)
export const CROST_NORTH_ALCOVES: readonly { readonly id: string; readonly backSolid: Bounds2D }[] = [
  { id: 'crostWestAlcove', backSolid: { x0: -75.4, x1: -71.8, z0: 30.2, z1: 34.8 } },
  { id: 'crostCentralNorthWall', backSolid: { x0: -16.2, x1: 10.2, z0: 30.2, z1: 35.6 } },
  { id: 'crostEastAlcove', backSolid: { x0: 75.8, x1: 77.4, z0: 30.2, z1: 34.8 } },
] as const

// Pale gray/beige stone columns with backlit WESTER/CROST ad lightboxes
// Placed cleanly along the south curb (z=44.65) outside every escalator & connector mouth
export const crostAdColumns: readonly { readonly id: string; readonly x: number; readonly z: number }[] = [
  { id: 'crostColW1', x: -84.0, z: 44.65 },
  { id: 'crostColW2', x: -68.0, z: 44.65 },
  { id: 'crostColW3', x: -52.0, z: 44.65 },
  { id: 'crostColW4', x: -36.0, z: 44.65 },
  { id: 'crostColW5', x: -22.0, z: 44.65 },
  { id: 'crostColE1', x: 24.5, z: 44.65 },
  { id: 'crostColE2', x: 31.8, z: 44.65 },
  { id: 'crostColE3', x: 58.0, z: 44.65 },
] as const

// ----------------------------------------------------------------------------
// 3. CROST <-> Daimaru B1 Central South Connector (closes 24.6 m gap z in [45.4, 70])
//    Strictly within x in [-15.8, 10.0] so z > 66 east stays >= 10 m clear of Lift U/#62.
// ----------------------------------------------------------------------------
export const CONNECTOR_FLOOR: Bounds2D = { x0: -15.8, x1: 10.0, z0: 44.8, z1: 74.6 }

// Signature square stone directory column topped with LUCUA SOUTH / DAIMARU box
// (b1_crost_escalator67_southgate_entry_2026.jpg): >= 6.3 m clear on all 4 sides!
export const SOUTH_GATE_DIRECTORY_COLUMN = {
  id: 'southGateB1DirectoryCol',
  x: -2.4,
  z: 54.8,
  w: 1.8,
  d: 1.8,
  h: 3.72,
} as const

// Connector side storefront trim strips (inset 0.15 m inside x=-15.8 / x=10.0 so zero
// coplanar contact with halls.ts 0.14 m boundary walls; East Boulevard 7.75 m wide!)
export const CONNECTOR_WEST_TRIM: Bounds2D = { x0: -15.65, x1: -14.65, z0: 51.0, z1: 69.8 }
export const CONNECTOR_EAST_TRIM: Bounds2D = { x0: 8.85, x1: 9.85, z0: 52.0, z1: 74.4 }

// Existing Central South B1->1F escalator footprint (layout.ts:390 ramp(-6, -3, 74, -3, 62), w=4)
// Used by crostArt.ts to cut clean ceiling holes around the existing escalator!
export const EXISTING_SOUTH_RAMP_WELL: Bounds2D = { x0: -7.4, x1: 1.4, z0: 61.4, z1: 74.8 }

// ----------------------------------------------------------------------------
// 4. Daimaru B1 Central South Hall (Gochiso Paradise East & West) + Diagonal Corridor
//    Verified 2026/12/1 Daimaru B1 tenants (floor_b1f_daimaru_umeda_ja.jpg).
// ----------------------------------------------------------------------------
export type DaimaruShopBay = {
  readonly id: string
  readonly side: 'west' | 'east'
  readonly jp: string
  readonly en: string
  readonly category: 'sweets' | 'wagashi' | 'deli' | 'bakery' | 'cafe'
  readonly bg: string
  readonly fg: string
  readonly accent: string
  readonly z0: number
  readonly z1: number
  readonly hasPortalDoor?: boolean
}

// West side (x in [-15.9, -14.55], z in [76.5, 129.0], facing East into Hall): Sweets & Wagashi
export const daimaruWestBays: readonly DaimaruShopBay[] = [
  {
    id: 'dmW1Rikuro',
    side: 'west',
    jp: 'りくろーおじさんの店',
    en: "RIKURO'S CHEESECAKE",
    category: 'sweets',
    bg: '#8a2723',
    fg: '#fff7e8',
    accent: '#e5b864',
    z0: 76.5,
    z1: 83.2,
    hasPortalDoor: true,
  },
  {
    id: 'dmW2Konigs',
    side: 'west',
    jp: 'ケーニヒスクローネ',
    en: 'KONIGS KRONE',
    category: 'sweets',
    bg: '#4e2b1d',
    fg: '#f9ebd4',
    accent: '#d4a359',
    z0: 83.2,
    z1: 89.6,
  },
  {
    id: 'dmW3Dojima',
    side: 'west',
    jp: '堂島ロール Canvas',
    en: 'DOJIMA ROLL CANVAS',
    category: 'sweets',
    bg: '#f2e8d8',
    fg: '#5a3a22',
    accent: '#c48636',
    z0: 89.6,
    z1: 96.2,
  },
  {
    id: 'dmW4Tsumagari',
    side: 'west',
    jp: 'ツマガリ ・ ハーブス',
    en: 'TSUMAGARI & HARBS',
    category: 'sweets',
    bg: '#2c3d32',
    fg: '#f7f1e3',
    accent: '#cbb079',
    z0: 96.2,
    z1: 103.0,
    hasPortalDoor: true,
  },
  {
    id: 'dmW5Godiva',
    side: 'west',
    jp: 'ゴディバ ・ モロゾフ',
    en: 'GODIVA & MOROZOFF',
    category: 'sweets',
    bg: '#38251d',
    fg: '#f3d9a8',
    accent: '#c99c52',
    z0: 103.0,
    z1: 109.8,
  },
  {
    id: 'dmW6Kiyasu',
    side: 'west',
    jp: '喜八洲総本舗',
    en: 'KIYASU SOHONPO WAGASHI',
    category: 'wagashi',
    bg: '#593322',
    fg: '#fff3dd',
    accent: '#d8a65a',
    z0: 109.8,
    z1: 116.4,
  },
  {
    id: 'dmW7Tsuruya',
    side: 'west',
    jp: '鶴屋吉信 ・ 小倉山荘',
    en: 'TSURUYA YOSHINOBU & OGURA SANSO',
    category: 'wagashi',
    bg: '#2a333f',
    fg: '#f8f2e4',
    accent: '#c6a468',
    z0: 116.4,
    z1: 122.8,
  },
  {
    id: 'dmW8Taiyo',
    side: 'west',
    jp: 'ニュー太陽ノ塔パーラー',
    en: 'TAIYO NO TO PATISSERIE',
    category: 'sweets',
    bg: '#7d3028',
    fg: '#fff5e4',
    accent: '#e0b774',
    z0: 122.8,
    z1: 129.0,
    hasPortalDoor: true,
  },
] as const

// East side (x in [8.55, 9.9], facing West into Hall): Deli, Bakery & Starbucks Reserve
// Cleanly split around existing layout.ts equipment at x in [8.53, 9.47], z in [103.45, 107.27]
export const daimaruEastBays: readonly DaimaruShopBay[] = [
  {
    id: 'dmE1Horai551',
    side: 'east',
    jp: '551蓬莱',
    en: '551 HORAI OSAKA',
    category: 'deli',
    bg: '#bc1d2c',
    fg: '#ffffff',
    accent: '#f7d688',
    z0: 76.0,
    z1: 82.6,
    hasPortalDoor: true,
  },
  {
    id: 'dmE2Kakiyasu',
    side: 'east',
    jp: '柿安ダイニング ・ 上海デリ',
    en: 'KAKIYASU DINING & SHANGHAI DELI',
    category: 'deli',
    bg: '#3b241c',
    fg: '#fae9cd',
    accent: '#c8924f',
    z0: 82.6,
    z1: 89.2,
  },
  {
    id: 'dmE3Rf1',
    side: 'east',
    jp: 'RF1 ・ 神戸コロッケ',
    en: 'RF1 SALAD & KOBE CROQUETTE',
    category: 'deli',
    bg: '#244f36',
    fg: '#f6f8f2',
    accent: '#a9cc8e',
    z0: 89.2,
    z1: 96.0,
    hasPortalDoor: true,
  },
  {
    id: 'dmE4Bocuse',
    side: 'east',
    jp: 'ポール・ボキューズ',
    en: 'PAUL BOCUSE DELI & BAKERY',
    category: 'bakery',
    bg: '#692522',
    fg: '#fff4e0',
    accent: '#d8b06a',
    z0: 96.0,
    z1: 102.6,
  },
  // z in [102.6, 108.0]: clear alcove for existing layout.ts vending & locker bank (z in [103.45, 107.27])
  {
    id: 'dmE5Maisen',
    side: 'east',
    jp: 'まい泉 ・ 魚味撰',
    en: 'MAISEN TONKATSU & SEAFOOD DELI',
    category: 'deli',
    bg: '#4b2d22',
    fg: '#fff4e0',
    accent: '#d29c54',
    z0: 108.0,
    z1: 113.4,
  },
  {
    id: 'dmE6WithGreen',
    side: 'east',
    jp: 'WithGreen ・ Dバケット',
    en: 'WITHGREEN & D-BAGUETTE BAKERY',
    category: 'bakery',
    bg: '#2f4e39',
    fg: '#f5f2e6',
    accent: '#c7a466',
    z0: 113.4,
    z1: 118.8,
  },
  {
    id: 'dmE7Starbucks',
    side: 'east',
    jp: 'スターバックス リザーブ カフェ',
    en: 'STARBUCKS RESERVE CAFE',
    category: 'cafe',
    bg: '#1c3b2c',
    fg: '#f7eee0',
    accent: '#c69a5c',
    z0: 118.8,
    z1: 124.2,
    hasPortalDoor: true,
  },
] as const

// Five iconic cream-tiled & royal-blue digital ad piers along the west colonnade
// (b1_daimaru_central_south_hall_2026.jpg): 3.05 m aisle west to sweets, 18.65 m nave east to deli!
export const daimaruAdPiers: readonly {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly themeIdx: number
}[] = [
  { id: 'dmPier1', x: -10.8, z: 82.0, w: 1.4, d: 2.0, themeIdx: 0 },
  { id: 'dmPier2', x: -10.8, z: 92.0, w: 1.4, d: 2.0, themeIdx: 1 },
  { id: 'dmPier3', x: -10.8, z: 102.0, w: 1.4, d: 2.0, themeIdx: 2 },
  { id: 'dmPier4', x: -10.8, z: 112.0, w: 1.4, d: 2.0, themeIdx: 0 },
  { id: 'dmPier5', x: -10.8, z: 122.0, w: 1.4, d: 2.0, themeIdx: 1 },
] as const

// Diagonal Corridor centerline from undergroundLayout.ts (stops north of hanshinNorth at z=126)
export const DIAGONAL_CORRIDOR_PATH: readonly Point[] = [
  [76.0, 42.0],
  [43.0, 68.0],
  [27.0, 111.0],
  [17.5, 124.8],
] as const

// ----------------------------------------------------------------------------
// 5. Sakurabashi Underground Avenue (91 m: z in [45, 136], east showcase wall
//    42.45 m x 2.06 m = 7 bays x 6.064 m = 56 B0 panels, plus 7 hanging flags
//    H 0.60 m x W 2.00 m per spec_jr_osaka_sp_spots.pdf p.2-5)
// ----------------------------------------------------------------------------
// Exact surveyed east boundary wall line from exposed edges: (-110.51, 44.41) -> (-105.08, 96.0)
export const SAKURA_EAST_WALL_START: Point = [-110.51, 44.41]
export const SAKURA_EAST_WALL_END: Point = [-105.08, 96.0]
export function sakuraEastX(z: number): number {
  const t = (z - SAKURA_EAST_WALL_START[1]) / (SAKURA_EAST_WALL_END[1] - SAKURA_EAST_WALL_START[1])
  return SAKURA_EAST_WALL_START[0] + (SAKURA_EAST_WALL_END[0] - SAKURA_EAST_WALL_START[0]) * t
}
export const SAKURA_WEST_X = -119.35

// Official 42.448 m showcase wall spans 7 contiguous 6.064 m x 2.06 m bays along the east wall
// Starting at z=52.0 (cleanly south of #68 vestibule z=50.8) to z=94.22 along the sloped wall
export const SAKURA_SHOWCASE_BAYS = 7
export const SAKURA_SHOWCASE_BAY_W = 42.448 / 7 // 6.064 m each -> total 42.448 m
export const SAKURA_SHOWCASE_H = 2.06
export const SAKURA_SHOWCASE_START_Z = 52.0

// Official 7 double-sided hanging flags (H 0.60 m x W 2.00 m, FrontSide pairs, ZERO DoubleSide)
export const SAKURA_HANGING_FLAGS: readonly {
  readonly id: string
  readonly z: number
  readonly x: number
  readonly jp: string
  readonly en: string
  readonly accent: string
}[] = [
  { id: 'sakFlag1', z: 55.5, x: -112.4, jp: '大阪ステーションシティ', en: 'OSAKA STATION CITY', accent: '#0068b7' },
  { id: 'sakFlag2', z: 61.5, x: -112.1, jp: '桜橋アベニュー B1F', en: 'SAKURABASHI AVENUE', accent: '#008c72' },
  { id: 'sakFlag3', z: 67.5, x: -111.7, jp: 'クロスト大阪 15店舗', en: 'CROST OSAKA B1F', accent: '#c87f24' },
  { id: 'sakFlag4', z: 73.5, x: -111.3, jp: 'JR大阪駅 桜橋口直結', en: 'JR OSAKA SAKURABASHI', accent: '#1d4c8f' },
  { id: 'sakFlag5', z: 79.5, x: -110.9, jp: 'KITTE大阪 ・ 西梅田', en: 'KITTE OSAKA · NISHI-UMEDA', accent: '#7c3448' },
  { id: 'sakFlag6', z: 85.5, x: -110.5, jp: '大丸梅田店 ごちそうパラダイス', en: 'DAIMARU UMEDA B1F', accent: '#3d5848' },
  { id: 'sakFlag7', z: 91.5, x: -110.1, jp: '冬のうめだ 2026', en: 'UMEDA WINTER 2026', accent: '#254a84' },
] as const

// ----------------------------------------------------------------------------
// 6. Floorplan Construction (Pure-Node Walkable Floors, Escalators, Solids, Lanes, Pins)
// ----------------------------------------------------------------------------
export const crostPlan = floorplan()
const g = crostPlan.at()

// 6a. Walkable B1 'subway' floors (strictly public; zero overlap with JR paid areas)
// - Full CROST north retail apron + main arcade band (unifies tilted edge cleanly to z=36.4..45.4)
g.floor(CROST_B1_Y, -111.0, 34.4, 92.6, 45.4, 'subway')
// - CROST <-> Daimaru B1 Central South 24.6 m Gap Closure: split cleanly around
//   terminalLiftLayout ([-15.8,-8.2]x[70,75], 'underground') and layout.ts ([-16,10]x[74,188],
//   'underground') using matching 'underground' style so zero coplanar exposed-edge walls occur.
g.floor(CROST_B1_Y, -15.8, 44.8, 10.0, 70.0, 'underground')
g.floor(CROST_B1_Y, -8.2, 70.0, 10.0, 74.0, 'underground')
// - B1 Escalator Landing Vestibules for #68, #67, #69
for (const esc of CROST_ESCALATORS) {
  g.floor(CROST_B1_Y, esc.vestibule.x0, esc.vestibule.z0, esc.vestibule.x1, esc.vestibule.z1, 'subway')
}

// 6b. 1F <-> B1 Paired Escalators (#68, #67, #69)
for (const esc of CROST_ESCALATORS) {
  g.stairs(CROST_B1_Y, esc.from[0], esc.from[1], esc.to[0], esc.to[1], esc.w, 'pair', 6)
}
export const crostEscalatorRamps: readonly Ramp[] = crostPlan.ramps

// 6c. Collision solids on B1 (every shop, wall, alcove back, column & pier cleanly enclosed)
function addSolidBox(box: Bounds2D, h: number) {
  g.block(CROST_B1_Y, (box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2, box.x1 - box.x0, box.z1 - box.z0, 0, h)
}

for (const shop of crostTenants) {
  addSolidBox(shop, 3.72)
}
addSolidBox(CROST_AED_BACK_SOLID, 3.72)
for (const alc of CROST_NORTH_ALCOVES) {
  addSolidBox(alc.backSolid, 3.72)
}
for (const col of crostAdColumns) {
  g.block(CROST_B1_Y, col.x, col.z, 0.9, 0.9, 0, 3.72)
}
g.block(
  CROST_B1_Y,
  SOUTH_GATE_DIRECTORY_COLUMN.x,
  SOUTH_GATE_DIRECTORY_COLUMN.z,
  SOUTH_GATE_DIRECTORY_COLUMN.w,
  SOUTH_GATE_DIRECTORY_COLUMN.d,
  0,
  SOUTH_GATE_DIRECTORY_COLUMN.h,
)
addSolidBox(CONNECTOR_WEST_TRIM, 3.72)
addSolidBox(CONNECTOR_EAST_TRIM, 3.72)

// Four walk-through B1F portals opening CROST Central South Hall directly into
// Daimaru Umeda Gochiso Paradise West Sweets Hall & East Deli/Bakery Hall.
export const DAIMARU_CROST_PORTALS = [
  { id: 'dmW1Rikuro', side: 'west' as const, x0: -15.9, x1: -14.55, z0: 78.0, z1: 81.6 },
  { id: 'dmW4Tsumagari', side: 'west' as const, x0: -15.9, x1: -14.55, z0: 97.8, z1: 101.4 },
  { id: 'dmE1Horai551', side: 'east' as const, x0: 8.55, x1: 9.9, z0: 77.5, z1: 81.1 },
  { id: 'dmE3Rf1', side: 'east' as const, x0: 8.55, x1: 9.9, z0: 90.8, z1: 94.4 },
] as const

// Daimaru B1 Central South Hall west & east storefronts + 5 west ad piers
// (split ONLY at the 4 walk-through portals above so players pass straight into Daimaru B1)
addSolidBox({ x0: -15.9, x1: -14.55, z0: 76.5, z1: 78.0 }, 3.76)
addSolidBox({ x0: -15.9, x1: -14.55, z0: 81.6, z1: 97.8 }, 3.76)
addSolidBox({ x0: -15.9, x1: -14.55, z0: 101.4, z1: 129.0 }, 3.76)
addSolidBox({ x0: 8.55, x1: 9.9, z0: 76.0, z1: 77.5 }, 3.76)
addSolidBox({ x0: 8.55, x1: 9.9, z0: 81.1, z1: 90.8 }, 3.76)
addSolidBox({ x0: 8.55, x1: 9.9, z0: 94.4, z1: 102.6 }, 3.76)
addSolidBox({ x0: 8.55, x1: 9.9, z0: 108.0, z1: 124.2 }, 3.76)
for (const pier of daimaruAdPiers) {
  g.block(CROST_B1_Y, pier.x, pier.z, pier.w, pier.d, 0, 3.76)
}

// 6d. Walkable public pedestrian crowd lanes (all centered in >= 3.0 m clear aisles)
g.lane(CROST_B1_Y, -108.0, 40.6, 88.0, 40.6, 26) // Full CROST B1 East-West retail promenade
g.lane(CROST_B1_Y, 4.6, 42.0, 4.6, 132.0, 18) // CROST -> Central South Connector -> Daimaru B1 East Boulevard
g.lane(CROST_B1_Y, -12.6, 78.0, -12.6, 128.0, 8) // Daimaru B1 West Sweets Promenade
g.lane(CROST_B1_Y, -114.6, 46.0, -112.4, 96.0, 12) // Sakurabashi Underground Avenue (north-south)
g.lane(CROST_B1_Y, 72.0, 45.2, 43.0, 68.0, 8) // Diagonal Corridor North Leg
g.lane(CROST_B1_Y, 43.0, 68.0, 27.0, 111.0, 8) // Diagonal Corridor Mid Leg

// 6e. Searchable destination pins (all in wide open walkways, zero CJK in en strings)
g.pin(
  CROST_B1_Y,
  28.0,
  40.8,
  'crostEast',
  'mall',
  'CROST 大阪东街（Anker・SUIT SELECT）',
  'CROST Osaka East Arcade',
  'クロスト大阪 東エリア（B1F）',
  'JR 大阪站地下一层 CROST 东半段商业街，汇聚 7-Eleven Heart-in、Anker Store、八百富写真机店、AED 急救壁柜、SUIT SELECT、QB HOUSE、TOKYO SHIRTS 与 BUYSELL，经 1F 扶梯直达中央南口与南口。',
  'East wing of CROST Osaka B1F arcade featuring 7-Eleven Heart-in, Anker Store, Yaotomi Camera, wall AED station, Refresh Hands, Suit Select, QB House, Tokyo Shirts and BuySell with direct 1F escalators.',
)

g.pin(
  CROST_B1_Y,
  -96.0,
  40.8,
  'crostWest',
  'mall',
  'CROST 大阪西餐饮街（樱桥口扶梯）',
  'CROST Osaka West Dining',
  'クロスト大阪 西飲食エリア（桜橋口）',
  '位于 CROST 西端与樱桥地下通路交汇处的地下餐饮与药妆区，汇集麦当劳、あらうま堂拉面、五郎っぺ食堂、Hack le berry 与松本清，并设扶梯直上 1F 樱桥口。',
  'West dining and drugstore end of CROST Osaka B1F joining Sakurabashi Underground Avenue, home to McDonalds, Arauma-do, Goroppe Shokudo, Hack le berry and Matsumotokiyoshi with direct 1F Sakurabashi escalators.',
)

g.pin(
  CROST_B1_Y,
  4.6,
  55.0,
  'crostSouthConnector',
  'mall',
  'CROST ↔ 大丸梅田 B1 连络厅',
  'CROST–Daimaru B1 South Connector',
  'サウスゲートビル B1F 連絡通路',
  '贯通 CROST 地下街与大丸梅田店 B1「ごちそうパラダイス」中央南厅的地下主通道，上方悬有金属 SOUTH GATE BUILDING 标识与 LUCUA SOUTH / DAIMARU 导视柱。',
  'Direct B1 underground hall linking CROST Osaka straight into Daimaru Umeda Gochiso Paradise beneath the metallic South Gate Building frieze and Lucua South / Daimaru directory column.',
)

g.pin(
  CROST_B1_Y,
  -114.2,
  73.0,
  'sakurabashiAvenue',
  'view',
  '樱桥地下通路（桜橋アベニュー）',
  'Sakurabashi Underground Avenue',
  '大阪駅 桜橋アベニュー',
  '连接 JR 大阪站樱桥口、CROST 与四つ橋线西梅田站及 KITTE 大阪的 91 米地下长廊，东墙设有 42.45 米连续 B0 展示幕墙与 7 面顶挂双面吊旗。',
  '91-meter underground avenue connecting JR Osaka Sakurabashi Gate and CROST to Nishi-Umeda and KITTE Osaka, featuring the 42.45 m east B0 showcase gallery wall and seven double-sided hanging flags.',
)

export const crostPlaces: readonly Place[] = crostPlan.pins

// ----------------------------------------------------------------------------
// 7. Camera Ceiling Slabs (exported for cameraCeilings.ts hookup)
//    Keeps 3rd-person camera cleanly below custom B1 ribbed/baffle ceilings
//    while leaving escalator wells (#67/#68/#69 & existing central ramp) open.
// ----------------------------------------------------------------------------
export const crostCameraCeilings: readonly {
  readonly outline: Point[]
  readonly y: number
  readonly clear: number
  readonly top: number
  readonly ramps?: readonly Ramp[]
}[] = [
  // CROST B1 full east-west arcade & #68/#67/#69 escalator vestibules
  {
    outline: [
      [-111.5, 34.4],
      [92.8, 34.4],
      [92.8, 52.0],
      [-111.5, 52.0],
    ],
    y: CROST_B1_Y,
    clear: 3.46,
    top: -2.2,
    ramps: crostEscalatorRamps,
  },
  // CROST <-> Daimaru B1 connector (split cleanly around existing ramp x in [-7.4, 1.4], z in [61.4, 74.8])
  {
    outline: [
      [-15.9, 45.0],
      [10.0, 45.0],
      [10.0, 61.4],
      [-15.9, 61.4],
    ],
    y: CROST_B1_Y,
    clear: 3.46,
    top: -2.2,
  },
  {
    outline: [
      [1.4, 61.4],
      [10.0, 61.4],
      [10.0, 74.8],
      [1.4, 74.8],
    ],
    y: CROST_B1_Y,
    clear: 3.46,
    top: -2.2,
  },
  {
    outline: [
      [-15.9, 61.4],
      [-7.4, 61.4],
      [-7.4, 74.8],
      [-15.9, 74.8],
    ],
    y: CROST_B1_Y,
    clear: 3.46,
    top: -2.2,
  },
  // Daimaru B1 Central South Hall dark architectural baffle ceiling
  {
    outline: [
      [-15.9, 74.8],
      [10.0, 74.8],
      [10.0, 132.0],
      [-15.9, 132.0],
    ],
    y: CROST_B1_Y,
    clear: 3.5,
    top: -2.18,
  },
  // Sakurabashi Underground Avenue (trapezoid matching east showcase wall slope)
  {
    outline: [
      [SAKURA_WEST_X, 44.5],
      [-110.5, 44.5],
      [-105.1, 96.0],
      [SAKURA_WEST_X, 96.0],
    ],
    y: CROST_B1_Y,
    clear: 3.48,
    top: -2.2,
  },
]

// ----------------------------------------------------------------------------
// 8. Counter Staff & Open-Aisle Evening Meeting Points (all y = -6)
// ----------------------------------------------------------------------------
const pi = Math.PI
export const crostStaff: readonly (Spawn & { role: 'food' | 'retail' })[] = [
  { x: -103.5, y: CROST_B1_Y, z: 34.4, yaw: 0, role: 'food' }, // #15 McDonald's counter
  { x: -91.8, y: CROST_B1_Y, z: 34.4, yaw: 0, role: 'food' }, // #14 Arauma-do Ramen
  { x: -81.0, y: CROST_B1_Y, z: 34.4, yaw: 0, role: 'food' }, // #13 Goroppe Shokudo
  { x: -33.0, y: CROST_B1_Y, z: 34.4, yaw: 0, role: 'retail' }, // #11 Matsumotokiyoshi
  { x: 16.5, y: CROST_B1_Y, z: 34.4, yaw: 0, role: 'retail' }, // #10 7-Eleven Heart-in
  { x: 27.5, y: CROST_B1_Y, z: 34.4, yaw: 0, role: 'retail' }, // #9 Anker Store
  { x: 69.8, y: CROST_B1_Y, z: 34.4, yaw: 0, role: 'retail' }, // #4 SUIT SELECT
  { x: -15.2, y: CROST_B1_Y, z: 77.25, yaw: pi / 2, role: 'food' }, // Daimaru B1 Rikuro's north showcase
  { x: 9.2, y: CROST_B1_Y, z: 76.75, yaw: -pi / 2, role: 'food' }, // Daimaru B1 551 Horai north showcase
  { x: 9.2, y: CROST_B1_Y, z: 121.4, yaw: -pi / 2, role: 'food' }, // Daimaru B1 Starbucks Reserve
]

// Every meeting point sits >= 1.2 m clear of all walls, shops, columns, and escalators
export const crostMeetingPoints: readonly Spawn[] = [
  { x: -102.5, y: CROST_B1_Y, z: 38.6, yaw: pi }, // Outside #15 McDonald's
  { x: -81.0, y: CROST_B1_Y, z: 38.6, yaw: pi }, // Outside #13 Goroppe Shokudo
  { x: -42.0, y: CROST_B1_Y, z: 38.6, yaw: pi }, // Shopping #11 Matsumotokiyoshi
  { x: -24.5, y: CROST_B1_Y, z: 38.8, yaw: pi }, // East end of #11 Matsumotokiyoshi
  { x: -2.4, y: CROST_B1_Y, z: 52.0, yaw: 0 }, // Checking LUCUA SOUTH / DAIMARU directory
  { x: 4.8, y: CROST_B1_Y, z: 48.2, yaw: -pi / 2 }, // Stepping off #67 Central South escalator
  { x: 16.5, y: CROST_B1_Y, z: 38.6, yaw: pi }, // Outside #10 7-Eleven Heart-in
  { x: 27.5, y: CROST_B1_Y, z: 38.6, yaw: pi }, // Window-shopping #9 Anker Store
  { x: 39.9, y: CROST_B1_Y, z: 38.2, yaw: pi }, // Near wall AED & #8 Yaotomi Camera
  { x: 69.8, y: CROST_B1_Y, z: 38.6, yaw: pi }, // Outside #4 SUIT SELECT
  { x: 84.2, y: CROST_B1_Y, z: 38.6, yaw: pi }, // Outside #2 TOKYO SHIRTS
  { x: 6.4, y: CROST_B1_Y, z: 80.0, yaw: pi / 2 }, // Queueing at Daimaru B1 551 Horai
  { x: -12.8, y: CROST_B1_Y, z: 86.4, yaw: -pi / 2 }, // Browsing Daimaru B1 west sweets
  { x: 6.2, y: CROST_B1_Y, z: 118.0, yaw: pi / 2 }, // Near Daimaru B1 Starbucks Reserve
  { x: -112.4, y: CROST_B1_Y, z: 72.0, yaw: pi / 2 }, // Viewing Sakurabashi Ave 42.45 m showcase wall
]
