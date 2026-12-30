import { orientedRect, type Place, type Point, type Ramp, type Spawn } from '../../../../core/world.ts'
import { floorplan, jointOpenings } from '../../../../kit/floorplan.ts'
import { chair } from '../../../../kit/seating.ts'
import { room } from '../interiors/room.ts'
import { southReturn } from '../../station/southPassageLayout.ts'
import { southGateLiftUB1Vestibule as plazaLift } from '../../lifts/southGateLiftULayout.ts'
import { innerStairs, plaza73, steps70, steps71, steps72 } from '../../station/southPlazaLayout.ts'
import { crostRetail } from './crostRetailLayout.ts'
import { crostDining } from './crostDiningLayout.ts'

// Align the three public descents with the 1F cross-passage (JR plan pp. 5-6)
// and the openings between storefronts in the operator's CROST floor plan.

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

// JR floor-plan references are not printed on the building signs. All three
// upper landings face the concourse. Viewed descending towards the south,
// the east belt goes down and the west belt goes up, between two stairs.
export const CROST_FRONT = 51.8
export const CROST_AISLE = CROST_FRONT + 4.6
// The commercial plan replaces OSM paths w1010195576/72 in this strip
// only. Keep the real cross-aisle and the eastern passage below it.
export const crostOutline = { x0: -111.2, x1: 124, z0: 34.9, z1: CROST_FRONT + 0.9 }
const { passage } = southReturn
const shirtsBack = 48.776
const eastPartition = 74.1
const watchPartition = 51.165
const approaches = [
  {
    ref: 68, x: -73.5, top: 44.0, foot: CROST_FRONT + 1.2,
    tracks: [[0, 1.27, false]],
    down: ['クロスト西・桜橋アベニュー', 'CROST West / Sakurabashi Ave'],
    up: ['桜橋口', 'Sakurabashi Gate'],
  },
  {
    ref: 67, x: -3.1, top: 41.0, foot: CROST_FRONT + 1.2,
    tracks: [[-3.52, 1.44, false], [0, 1.72, 'pair'], [3.52, 1.44, false]],
    down: ['クロスト・大丸梅田店', 'CROST / Daimaru Umeda'],
    up: ['JR大阪駅 中央口', 'JR Osaka Central Gate'],
  },
  {
    ref: 69, x: 39.9, top: 42.6, foot: CROST_FRONT + 1.2,
    tracks: [[0, 1.22, false]],
    down: ['クロスト東・地下鉄御堂筋線', 'CROST East / Midosuji Line'],
    up: ['南口・御堂筋南口', 'South Gate / Midosuji South'],
  },
] as const

// ----------------------------------------------------------------------------
// 2. CROST B1F Full 15-Tenant Verified 2026 Directory (West 15 -> East 1)
// The front line follows the foot of the stairs, south of the JR halls.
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
    x0: -119.03,
    x1: -114.05,
    z0: 31.12,
    z1: 48.45,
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
    z0: 37.55,
    z1: CROST_FRONT - 0.2,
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
    z0: 36.88,
    z1: CROST_FRONT - 0.2,
  },
  // Stair 68 opens in the gap between shops 13 and 12.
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
    z0: CROST_FRONT - 8.21,
    z1: CROST_FRONT,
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
    z0: CROST_FRONT - 6.2,
    z1: CROST_FRONT,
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
    z0: CROST_FRONT - 9.56,
    z1: CROST_FRONT,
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
    x1: 30.2,
    z0: CROST_FRONT - 9.05,
    z1: CROST_FRONT,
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
    x0: 30.2,
    x1: 35.6,
    z0: CROST_FRONT - 8.735,
    z1: CROST_FRONT,
  },
  // AED alcove and stair 69 share the gap between shops 8 and 7.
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
    x1: 44.877,
    z0: CROST_FRONT - 9.372,
    z1: CROST_FRONT,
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
    x0: 44.877,
    x1: 48.054,
    z0: CROST_FRONT - 8.716,
    z1: CROST_FRONT,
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
    x0: 48.054,
    x1: watchPartition,
    z0: CROST_FRONT - 8.701,
    z1: CROST_FRONT,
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
    x0: watchPartition,
    x1: passage.x0,
    z0: CROST_FRONT - 10.62,
    z1: CROST_FRONT,
  },
  // QB HOUSE opens west into the side passage, behind TOKYO SHIRTS.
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
    x0: passage.x1,
    x1: eastPartition,
    z0: passage.z0,
    z1: shirtsBack,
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
    x0: passage.x1,
    x1: eastPartition,
    z0: shirtsBack,
    z1: CROST_FRONT,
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
    x0: eastPartition,
    x1: 92.2,
    z0: CROST_FRONT - 7.895,
    z1: CROST_FRONT,
  },
] as const

export const CROST_AED_ALCOVE: Bounds2D = { x0: 35.6, x1: 38.4, z0: CROST_FRONT - 0.55, z1: CROST_FRONT }
export const CROST_AED_BACK_SOLID = { ...CROST_AED_ALCOVE, z0: CROST_FRONT - 6.2, z1: CROST_FRONT - 0.04 }

// The central opening separates two solid service returns. The steps by
// 12/13 and the AED at 7/8 land directly in the public aisle.
export const CROST_NORTH_ALCOVES = [
  { id: 'crostCentralNorthWall', backSolid: { x0: -16.2, x1: -8.42, z0: CROST_FRONT - 6.2, z1: CROST_FRONT - 0.8 } },
  { id: 'crostCentralEastWall', backSolid: { x0: 2.22, x1: 10.2, z0: CROST_FRONT - 6.2, z1: CROST_FRONT - 0.8 } },
] as const

// Pale gray/beige stone columns with backlit WESTER/CROST ad lightboxes
// Placed cleanly along the south curb (z=44.65) outside every escalator & connector mouth
export const crostAdColumns: readonly { readonly id: string; readonly x: number; readonly z: number }[] = [
  { id: 'crostColW1', x: -84.0, z: CROST_FRONT + 8.25 },
  { id: 'crostColW2', x: -68.0, z: CROST_FRONT + 8.25 },
  { id: 'crostColW3', x: -52.0, z: CROST_FRONT + 8.25 },
  { id: 'crostColW4', x: -36.0, z: CROST_FRONT + 8.25 },
  { id: 'crostColW5', x: -22.0, z: CROST_FRONT + 8.25 },
  { id: 'crostColE1', x: 24.5, z: CROST_FRONT + 8.25 },
  { id: 'crostColE2', x: 31.8, z: CROST_FRONT + 8.25 },
  { id: 'crostColE3', x: 58.0, z: CROST_FRONT + 8.25 },
] as const

// ----------------------------------------------------------------------------
// Public connector to the south hall, clear of the existing South Gate well.
export const CONNECTOR_FLOOR: Bounds2D = { x0: -15.8, x1: 10, z0: CROST_FRONT + 9, z1: 74.6 }

// Signature square stone directory column topped with LUCUA SOUTH / DAIMARU box
// (b1_crost_escalator67_southgate_entry_2026.jpg): >= 6.3 m clear on all 4 sides!
export const SOUTH_GATE_DIRECTORY_COLUMN = {
  id: 'southGateB1DirectoryCol',
  x: -2.4,
  z: 59.55,
  w: 1.8,
  d: 1.8,
  h: 3.72,
} as const

// Connector side storefront trim strips (inset 0.15 m inside x=-15.8 / x=10.0 so zero
// coplanar contact with halls.ts 0.14 m boundary walls; East Boulevard 7.75 m wide!)
export const CONNECTOR_WEST_TRIM: Bounds2D = { x0: -15.65, x1: -14.65, z0: 61.4, z1: 69.8 }
export const CONNECTOR_EAST_TRIM: Bounds2D = { x0: 8.85, x1: 9.85, z0: 61.4, z1: 74.4 }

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
    z1: steps70.z0,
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
    z0: steps70.z1,
    z1: plazaLift.z0,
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
    z0: plazaLift.exitEnd,
    z1: 118.35,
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
    z0: 118.35,
    z1: 123.65,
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
    z0: 123.65,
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
    z1: steps71.z0,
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
    z0: steps71.z1,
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
  { id: 'dmPier3', x: -10.8, z: 105.6, w: 1.4, d: 2.0, themeIdx: 2 },
  { id: 'dmPier4', x: -10.8, z: 112.0, w: 1.4, d: 2.0, themeIdx: 0 },
  { id: 'dmPier5', x: -6.65, z: 122.0, w: 1.4, d: 2.0, themeIdx: 1 },
] as const

// At the bend the public escalator hall takes over the ceiling.
export const DIAGONAL_CORRIDOR_PATH: readonly Point[] = [
  [76.0, CROST_AISLE],
  [43.0, 68.0],
  [27.0, 111.0],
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
export const SAKURA_SHOWCASE_BAYS = 7
export const SAKURA_SHOWCASE_BAY_W = 42.448 / 7 // 6.064 m each -> total 42.448 m
export const SAKURA_SHOWCASE_H = 2.06
export const SAKURA_SHOWCASE_START_Z = CROST_FRONT + 9.4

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

// The last gallery bay extends past the old paving edge into the wider passage.
const revealZ = SAKURA_EAST_WALL_END[1] - 0.4
const endZ = SAKURA_SHOWCASE_START_Z + SAKURA_SHOWCASE_BAYS * SAKURA_SHOWCASE_BAY_W + 0.4
const revealX = sakuraEastX(revealZ)
const endX = sakuraEastX(endZ)
g.block(CROST_B1_Y, (revealX + endX) / 2, (revealZ + endZ) / 2, 0.44,
  Math.hypot(endX - revealX, endZ - revealZ), Math.atan2(endX - revealX, endZ - revealZ), SAKURA_AVE_CEIL_LOCAL_Y)

// 6a. Walkable B1 'subway' floors (strictly public; zero overlap with JR paid areas)
g.floor(CROST_B1_Y, -111, CROST_FRONT - 2, 92.6, CROST_FRONT + 9, 'subway')
g.floor(CROST_B1_Y, -15.8, CROST_AISLE, 9.9, 70, 'underground')
g.floor(CROST_B1_Y, -8.2, 70, 10, 74, 'underground')

export const crostEntrances = approaches.map(({ tracks, ...a }) => {
  const flights = tracks.map(([offset, halfWidth, mode]) => {
    const x = a.x + offset
    return g.stairs(CROST_B1_Y, x, a.foot, x, a.top, halfWidth, mode)
  })
  return { ...a, flights }
})
export type CrostEntrance = (typeof crostEntrances)[number]

// This is a separate bank at Sakurabashi, not the stairs between shops 12 and 13.
// On the westbound descent the adjacent escalator is exit-only at street level.
g.floor(CROST_B1_Y, -119.3, 38.6, -96.94, CROST_AISLE, 'subway')
export const sakuraLanding = {
  steps: g.stairs(CROST_B1_Y, -108.34, 46.25, -97.1, 46.25, 1.49),
  up: g.stairs(CROST_B1_Y, -108.34, 48.98, -97.1, 48.98, 0.91, true),
  taxi: g.stairs(CROST_B1_Y, -116.25, 50.75, -116.25, 59.64, 1.32),
}
sakuraLanding.up.direction = 1
export const crostFlights: readonly Ramp[] = crostPlan.ramps
export const crostWells = [
  ...crostEntrances.flatMap(({ flights }) => jointOpenings(flights)),
  ...jointOpenings([sakuraLanding.steps, sakuraLanding.up]),
]
const burgerUnit=crostTenants.find(a=>a.num===15)!
export const crostNorthReturn: Bounds2D = { x0: burgerUnit.x1, x1: -97, z0: burgerUnit.z0, z1: 43.6 }

// 6c. Collision solids on B1 (every shop, wall, alcove back, column & pier cleanly enclosed)
function addSolidBox(box: Bounds2D, h: number) {
  g.block(CROST_B1_Y, (box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2, box.x1 - box.x0, box.z1 - box.z0, 0, h)
}

// The pharmacy opens onto the arcade. In its local frame v = 0 is the shopfront.
function pharmacy(shop: CrostTenantSpec) {
  const x = (shop.x0 + shop.x1) / 2, z = shop.z1
  const w = shop.x1 - shop.x0, d = z - shop.z0
  const r = room(crostPlan, shop.id, x, CROST_B1_Y, z, 0, w - 0.22, d, 3.58)
  const at = crostPlan.at(r.site)
  // Return the subway border behind the rear wall, not across the adjacent shop's face.
  at.floor(r.y, -w / 2, -d - 0.08, w / 2, 0, 'subway')
  r.front(w - 2.6)
  const columns = [-10, -3, 3, 10].map((u) => r.block(u, -0.35, 0.68, 0.64, 0, r.h))
  const stands = [-14.3, -11.4, -8.5, -5.6, -2.7, 2.7, 5.6, 8.5, 11.4].map((u) =>
    r.block(u, -2.74, 2.02, 0.86, Math.PI / 2, 1.38),
  )
  const stock = r.block(0, -d + 0.64, w - 0.62, 0.78, 0, 2.48)
  const checkout = r.block(14.8, -3.5, 3.34, 3.15, 0, 1.04)
  const inside = orientedRect(r.y, x, z - d / 2, w - 0.48, d - 0.68, 0)
  at.pin(
    r.y, 0, -2.1, shop.id, 'mall', '松本清 · CROST 大阪站店', 'Matsumoto Kiyoshi · CROST Osaka',
    shop.jp + ' クロスト大阪駅店', '樱桥口与中央南口之间的地下一层药妆店，入口面向 CROST 西街。',
    'Drugstore on the west side of the public B1 arcade between Sakurabashi and Central South.',
    {
      arrival: [{ ...inside, exclude: r.solids }],
      aliases: [shop.jp, 'matsukiyo', 'Matsumotokiyoshi', '松本清'],
    },
  )
  return { room: r, columns, stands, stock, checkout, inside }
}
export const crostPharmacy = pharmacy(crostTenants.find((s) => s.style === 'matsukiyo')!)

function cornerShop(style: 'qbHouse' | 'shirts') {
  const shop = crostTenants.find(s => s.style === style)!
  const { x0, x1, z0, z1 } = shop
  const side = style === 'qbHouse'
  const width = side ? z1-z0 : x1-x0, depth = side ? x1-x0 : z1-z0
  const r = room(crostPlan, shop.id, side ? x0 : (x0+x1)/2, CROST_B1_Y, side ? (z0+z1)/2 : z1,
    side ? -Math.PI/2 : 0, width-0.04, depth-0.02, side ? 2.62 : 3.25)
  const at = crostPlan.at(r.site)
  g.floor(r.y, x0-0.05, z0-0.06, x1+0.05, z1+0.02, 'subway')
  r.front(side ? 1.91 : width-1.18)
  // Only the reception/waiting area is public; a glazed divider separates the chairs.
  const fittings = side ? [
    r.block(-1.08,-1.311,0.61,0.59,0,1.61),
    r.block(1.159,-3.625,0.63,4.39,0,1.15),
    r.block(0,-(depth+6.58)/2,width-0.36,depth-6.58,0,2.52),
  ] : [
    r.block(0,-depth+0.516,width-0.58,0.512,0,2.49),
    ...[-5.84,-2.735,2.735,5.84].map(u => r.block(u,-0.576,1.48,0.584,0,1.34)),
  ]
  const end = side ? 6.58 : depth-0.3
  const [x,z] = at.point(0,-(end+0.3)/2)
  const arrival = [{...orientedRect(r.y,x,z,width-0.5,end-0.3,r.site.yaw), exclude:r.solids}]
  if (side) {
    at.pin(r.y, 0, -2.16, shop.id, 'mall','QB HOUSE 快剪 · CROST 等候区','QB House · CROST Reception',
      'QBハウス クロスト大阪駅店 受付','从南口华夫饼柜旁下楼，左侧是快剪店。理发操作区不开放。',
      'The waiting area is on the left at the foot of the stairs from Manneken. The cutting area is private.',
      { arrival, aliases:['QB HOUSE CROST','QBハウス クロスト大阪駅店','CROST 快剪','QB HOUSE クロスト大阪駅店'] })
  } else {
    at.pin(r.y,0,-1.42,shop.id,'mall','东京衬衫 · CROST 大阪店','TOKYO SHIRTS · CROST Osaka',
      'TOKYO SHIRTS クロスト大阪駅店','面向地下东街的衬衫店。从店外西侧支廊可走到南口楼梯。',
      'The shirt shop faces the east arcade. The passage along its west side leads to the South Gate stairs.',
      { arrival, aliases:['TOKYO SHIRTS','東京シャツ','东京衬衫','BRICK HOUSE'] })
  }
  return { room:r, fittings, shop, inside:arrival[0] }
}
export const crostQb = cornerShop('qbHouse')
export const crostShirts = cornerShop('shirts')
const { room: barber, shop: booth, fittings: [, waiting, staffArea] } = crostQb
export const qbSeats = Array.from({length:6}, (_,i) => {
  const v = waiting.z+(i-2.5)*waiting.d/6
  const seat = chair(barber.site,barber.id+':'+(i+1),barber.y,waiting.x,v,-Math.PI/2,0.486,0.128,v)
  const end = booth.x0-staffArea.z-staffArea.d/2
  seat.enclosure = [[booth.x0,booth.z0],[end,booth.z0],[end,booth.z1],[booth.x0,booth.z1]]
  return seat
})
export const crostRetailRooms = crostRetail(crostPlan,crostTenants,CROST_B1_Y)
export const crostDiners = crostDining(crostPlan,crostTenants,CROST_B1_Y,crostNorthReturn)
// Accept the sign and directory number formats, but never attach a bare
// number to a shop: track and elevator searches share this same index.
for (const { id, num } of crostTenants) {
  const pin = crostPlan.pins.find((p) => p.id === id)!
  const numbers = num < 10 ? [String(num), '0' + num] : [String(num)]
  pin.aliases = [
    ...(pin.aliases ?? []),
    ...numbers.flatMap((n) => ['CROST ' + n, 'CROST' + n, 'クロスト ' + n, 'クロスト' + n]),
  ]
}
export const crostSeats = [...crostRetailRooms.flatMap(r=>r.seats),...crostDiners.seats]
export const crostCustomerRooms = [
  ...crostRetailRooms.map(r=>r.inside),...crostDiners.plates,
  crostPharmacy.inside,crostQb.inside,crostShirts.inside,
]
const aedX = (CROST_AED_ALCOVE.x0+CROST_AED_ALCOVE.x1)/2
g.pin(CROST_B1_Y,aedX,CROST_FRONT+1.042,'crostAed','rail','CROST 东街 · AED 急救柜','CROST East · AED',
  'クロスト AED','八百富相机店与楼梯口之间的绿色壁龛。','Green recess between Yaotomi Camera and the staircase.',
  {arrival:[orientedRect(CROST_B1_Y,aedX,CROST_FRONT+1.042,1.769,1.44,0)],aliases:['AED','自动体外除颤器','自動体外式除細動器']})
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
// Four shop portals and a separate, short public passage into the plaza lift lobby.
addSolidBox({ x0: -15.9, x1: -14.55, z0: 76.5, z1: 78.0 }, 3.76)
addSolidBox({ x0: -15.9, x1: -14.55, z0: 81.6, z1: 97.8 }, 3.76)
addSolidBox({ x0: -15.9, x1: -14.55, z0: 101.4, z1: steps70.z0 }, 3.76)
addSolidBox({ x0: -15.9, x1: -14.55, z0: steps70.z1, z1: plazaLift.z0 }, 3.76)
addSolidBox({ x0: -15.9, x1: -14.55, z0: steps70.z0, z1: steps70.z1 }, 1.98)
addSolidBox({ x0: -15.9, x1: -14.55, z0: plazaLift.exitEnd, z1: 129.0 }, 3.76)
addSolidBox({ x0: 8.55, x1: 9.9, z0: 76.0, z1: 77.5 }, 3.76)
addSolidBox({ x0: 8.55, x1: 9.9, z0: 81.1, z1: 90.8 }, 3.76)
addSolidBox({ x0: 8.55, x1: 9.9, z0: 94.4, z1: steps71.z0 }, 3.76)
addSolidBox({ x0: 8.55, x1: 9.9, z0: steps71.z1, z1: 102.6 }, 3.76)
addSolidBox({ x0: 8.55, x1: 9.9, z0: 108.0, z1: 124.2 }, 3.76)
for (const pier of daimaruAdPiers) {
  g.block(CROST_B1_Y, pier.x, pier.z, pier.w, pier.d, 0, 3.76)
}

// 6d. Walkable public pedestrian crowd lanes (all centered in >= 3.0 m clear aisles)
g.lane(CROST_B1_Y, -108.0, CROST_AISLE, 88.0, CROST_AISLE, 26) // Full CROST B1 East-West retail promenade
g.lane(CROST_B1_Y, 4.6, CROST_AISLE, 4.6, 132.0, 18) // CROST -> Central South Connector -> Daimaru B1 East Boulevard
g.lane(CROST_B1_Y, -12.6, 78.0, -12.6, steps70.z0 - 0.7, 8) // West Sweets Promenade
g.lane(CROST_B1_Y, -111.85, 45.4, -112.4, 96.0, 12) // Sakurabashi Underground Avenue (north-south)
g.lane(CROST_B1_Y, 72.0, CROST_AISLE + 1.5, 43.0, 68.0, 8) // Diagonal Corridor North Leg
g.lane(CROST_B1_Y, 43.0, 68.0, 27.0, 111.0, 8) // Diagonal Corridor Mid Leg

// 6e. Searchable destination pins (all in wide open walkways, zero CJK in en strings)
g.pin(
  CROST_B1_Y,
  28.0,
  CROST_AISLE,
  'crostEast',
  'mall',
  'CROST 大阪东街（Anker・SUIT SELECT）',
  'CROST Osaka East Arcade',
  'クロスト大阪 東エリア（B1F）',
  'JR 大阪站地下一层 CROST 东半段商业街，汇聚 7-Eleven Heart-in、Anker Store、八百富写真机店、AED 急救壁柜、SUIT SELECT、QB HOUSE、TOKYO SHIRTS 与 BUYSELL，可循楼梯前往南口及御堂筋口。',
  'East wing of CROST Osaka B1F arcade featuring 7-Eleven Heart-in, Anker Store, Yaotomi Camera, wall AED station, Refresh Hands, Suit Select, QB House, Tokyo Shirts and BuySell with stairs to the South Gate.',
)

g.pin(
  CROST_B1_Y,
  -96.0,
  CROST_AISLE,
  'crostWest',
  'mall',
  'CROST 大阪西餐饮街（樱桥口楼梯）',
  'CROST Osaka West Dining',
  'クロスト大阪 西飲食エリア（桜橋口）',
  '位于 CROST 西端与樱桥地下通路交汇处的地下餐饮与药妆区，汇集麦当劳、あらうま堂拉面、五郎っぺ食堂、Hack le berry 与松本清，邻近通往 JR 樱桥口的楼梯。',
  'West dining and drugstore end of CROST Osaka B1F joining Sakurabashi Underground Avenue, home to McDonalds, Arauma-do, Goroppe Shokudo, Hack le berry and Matsumotokiyoshi with stairs to the Sakurabashi concourse.',
)

g.pin(
  CROST_B1_Y,
  4.6,
  65.0,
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
  // CROST B1 full east-west arcade & #68/#67/#69 stair openings
  {
    outline: [
      [-119.35, burgerUnit.z0-.05],
      [92.8, burgerUnit.z0-.05],
      [92.8, CROST_FRONT + 9],
      [-119.35, CROST_FRONT + 9],
    ],
    y: CROST_B1_Y,
    clear: 3.29,
    top: -2.2,
    ramps: crostFlights,
  },
  // Return from the arcade to the south lift lobby.
  {
    outline: [
      [-15.9, CROST_FRONT + 9],
      [10.0, CROST_FRONT + 9],
      [10.0, 74.8],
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
    ramps: [plaza73, steps72.lower, ...innerStairs.map(s => s.r)],
  },
  // Sakurabashi Underground Avenue (trapezoid matching east showcase wall slope)
  {
    outline: [
      [SAKURA_WEST_X, CROST_FRONT + 9],
      [sakuraEastX(CROST_FRONT + 9), CROST_FRONT + 9],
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
  ...crostDiners.staff,
  ...crostRetailRooms.flatMap(a=>a.staff),
  { x: crostPharmacy.room.site.x + crostPharmacy.checkout.x, y: CROST_B1_Y, z: crostPharmacy.room.site.z - 3.2, yaw: 0, role: 'retail' },
  { x: -15.2, y: CROST_B1_Y, z: 77.25, yaw: pi / 2, role: 'food' }, // Daimaru B1 Rikuro's north showcase
  { x: 9.2, y: CROST_B1_Y, z: 76.75, yaw: -pi / 2, role: 'food' }, // Daimaru B1 551 Horai north showcase
  { x: 9.2, y: CROST_B1_Y, z: 121.4, yaw: -pi / 2, role: 'food' }, // Daimaru B1 Starbucks Reserve
]

// Every meeting point sits >= 1.2 m clear of all walls, shops, columns, and escalators
export const crostMeetingPoints: readonly Spawn[] = [
  { x: -112.3, y: CROST_B1_Y, z: 45.5, yaw: -pi / 2 }, // Outside #15 McDonald's
  { x: -81.0, y: CROST_B1_Y, z: CROST_FRONT + 2.2, yaw: pi }, // Outside #13 Goroppe Shokudo
  { x: -42.0, y: CROST_B1_Y, z: CROST_FRONT + 2.2, yaw: pi }, // Shopping #11 Matsumotokiyoshi
  { x: -24.5, y: CROST_B1_Y, z: CROST_FRONT + 2.4, yaw: pi }, // East end of #11 Matsumotokiyoshi
  { x: -2.4, y: CROST_B1_Y, z: 57.4, yaw: 0 }, // Checking LUCUA SOUTH / DAIMARU directory
  { x: 4.8, y: CROST_B1_Y, z: 58.3, yaw: -pi / 2 }, // Stepping off #67 Central South escalator
  { x: 16.5, y: CROST_B1_Y, z: CROST_FRONT + 2.2, yaw: pi }, // Outside #10 7-Eleven Heart-in
  { x: 27.5, y: CROST_B1_Y, z: CROST_FRONT + 2.2, yaw: pi }, // Window-shopping #9 Anker Store
  { x: 37, y: CROST_B1_Y, z: CROST_FRONT + 2.2, yaw: pi }, // Near wall AED & #8 Yaotomi Camera
  { x: 53.6, y: CROST_B1_Y, z: CROST_FRONT + 2.2, yaw: pi }, // Outside #4 SUIT SELECT
  { x: crostShirts.room.site.x, y: CROST_B1_Y, z: CROST_FRONT + 2.2, yaw: pi }, // #2 TOKYO SHIRTS
  { x: 6.4, y: CROST_B1_Y, z: 80.0, yaw: pi / 2 }, // Queueing at Daimaru B1 551 Horai
  { x: -12.8, y: CROST_B1_Y, z: 86.4, yaw: -pi / 2 }, // Browsing Daimaru B1 west sweets
  { x: 6.2, y: CROST_B1_Y, z: 118.0, yaw: pi / 2 }, // Near Daimaru B1 Starbucks Reserve
  { x: -112.4, y: CROST_B1_Y, z: 72.0, yaw: pi / 2 }, // Viewing Sakurabashi Ave 42.45 m showcase wall
]
