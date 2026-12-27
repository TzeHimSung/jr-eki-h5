import { rampPoint, runAtRise, type Place, type Point, type Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import { crossing, loopArm, mezzanineBanks, sakuraFlights, sakuraHall } from '../../station/jrMezzanine.ts'

// ============================================================================
// Eki Marche Osaka 1F (x in [-82, -48], z in [-60, 46], y = 0),
// Eki Marche Osaka Gate Paid-Side Vestibule (x in [-47.2, -44.0]),
// and Sakurabashi Gate Paid Hall (x in [-122, -82], z in [-60, 37], y = 0).
//
// Pure-Node data contract (ZERO three / core/art.ts imports).
// Verified 2026-12-15 tenant directory (49 tenants + facilities) aligned with
// official floor_1f_ekimarche_osaka.png and 2025-2026 Osaka Station surveys.
//
// Clearances guaranteed:
// - All walkable indoor shopping aisles >= 2.7 m wide.
// - Zero overlap with existing x=-54 structural piers (z=-38,-25,-12,14,27,40),
//   x=-55 hanging direction boards, x=-56 tactile guide, Eki Marche Gate
//   (x=-48, z=4), Sakurabashi Gate (x=-102, z=37), Sakurabashi M2 stair
//   (51), north paid WC/fare banks (z=-59.2), or the JR mezzanine above.
// - Public Eki Marche floor stays strictly within x in [-81.8, -48.2] so
//   public-to-public navigation never bleeds into JR paid zones.
// ============================================================================

export const EKI_Y = 0
export const ekiSoffitY = 2.814
export const ekiLowFront = 2.74 // clear the recessed JR lights as well as the deck

type Bounds = { x0: number; x1: number; z0: number; z1: number }
export const ekiLowDeck = [sakuraHall, crossing, loopArm]

function underDeck(b: EkiBox): EkiBox {
  const low = ekiLowDeck.some((f) => b.x0 < f.x1 && b.x1 > f.x0 && b.z0 < f.z1 && b.z1 > f.z0)
  return low && b.height > ekiLowFront ? { ...b, height: ekiLowFront } : b
}

export type EkiBox = {
  readonly id: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
}

export type EkiFace = 'N' | 'S' | 'E' | 'W'
export type EkiZoneKind = 'kitchen' | 'deli' | 'retail' | 'cafe' | 'service' | 'supermarket' | 'donki' | 'seven'

export type EkiTenant = {
  readonly code: string
  readonly jp: string
  readonly en: string
  readonly sub: string
  readonly zone: EkiZoneKind
  readonly bg: string
  readonly fg: string
  readonly accent: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly faces: readonly EkiFace[]
}

export type SakuraColumn = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly wingDir: 'both' | 'west' | 'east'
}

export type SakuraBench = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
}

// ----------------------------------------------------------------------------
// 1. Eki Marche Osaka 1F Structural & Retail Collision Footprint Blocks
// ----------------------------------------------------------------------------
export const ekiMarcheBlocks: readonly EkiBox[] = [
  // West Wing flush against x=-82 Sakurabashi fare wall (z in [-56.0, 23.2] + SW R01)
  { id: 'nwFacilities', x0: -81.8, x1: -76.8, z0: -56.0, z1: -44.8, height: 3.85 },
  { id: 'westDiningNorth', x0: -81.8, x1: -76.8, z0: -44.8, z1: 0.8, height: 3.85 },
  { id: 'westDiningSouth', x0: -81.8, x1: -76.8, z0: 0.8, z1: 7.8, height: 3.85 },
  { id: 'g01EkiDonki', x0: -81.8, x1: -76.8, z0: 7.8, z1: 23.2, height: 3.85 },
  // SW corner R01 under the branch serving the Loop Line
  { id: 'r01Starbucks', x0: -81.8, x1: -75.2, z0: 30.4, z1: 36.8, height: 3.85 },

  // West-Central Kitchen Marche & Deli/South Islands (x in [-73.8, -67.8])
  { id: 'r24Haisai', x0: -73.8, x1: -67.8, z0: -55.8, z1: -48.2, height: 3.85 },
  { id: 'kitchenIslandA', x0: -73.8, x1: -67.8, z0: -44.8, z1: -33.8, height: 3.85 },
  { id: 'kitchenIslandB', x0: -73.8, x1: -67.8, z0: -30.6, z1: -17.6, height: 3.85 },
  { id: 'r12WithGreen', x0: -73.8, x1: -68.4, z0: -13.6, z1: -4.4, height: 3.85 },
  { id: 'deliIslandC', x0: -73.8, x1: -67.8, z0: 10.8, z1: 23.2, height: 3.85 },
  { id: 'southIslandD', x0: -71.8, x1: -64.0, z0: 30.6, z1: 42.2, height: 3.85 },

  // East-Central Deli, Eki Maru Hiroba Plaza & F17 BIO-RAL Walk-Through Supermarket
  { id: 'northEastIsland', x0: -64.8, x1: -57.6, z0: -55.8, z1: -48.2, height: 3.85 },
  { id: 'deliIslandA', x0: -64.8, x1: -57.6, z0: -44.8, z1: -33.8, height: 3.85 },
  { id: 'deliIslandB', x0: -64.8, x1: -57.6, z0: -30.6, z1: -17.6, height: 3.85 },
  // Central Eki Maru Hiroba feature column + surrounding cafe tables, chairs & monstera planters
  { id: 'hirobaPlazaIsland', x0: -64.2, x1: -59.6, z0: -10.4, z1: -3.8, height: 3.85 },
  // F17 BIO-RAL dual-aisle walk-through natural supermarket (west chiller wall + center produce/deli island)
  { id: 'bioralWestWall', x0: -65.0, x1: -63.8, z0: 11.8, z1: 23.0, height: 2.85 },
  { id: 'bioralCenterIsland', x0: -61.0, x1: -59.2, z0: 13.8, z1: 21.0, height: 2.85 },

  // East Promenade Wall Strip flush against x=-48.2 fare partition (>= 2.7 m east of x=-54 piers)
  { id: 'eastNorthRetail', x0: -50.8, x1: -48.3, z0: -55.8, z1: -47.4, height: 3.85 },
  { id: 'g03Coca', x0: -50.8, x1: -48.3, z0: -44.6, z1: -34.0, height: 3.85 },
  // G02 7-Eleven Heart-in wide open walk-in convenience store (chiller walls + south ATM/FX/checkout bay)
  { id: 'g02BackChillers', x0: -49.3, x1: -48.3, z0: -30.6, z1: -15.4, height: 2.8 },
  { id: 'g02NorthReturn', x0: -50.8, x1: -49.3, z0: -30.6, z1: -29.6, height: 2.6 },
  { id: 'g02SouthCheckout', x0: -50.8, x1: -49.3, z0: -17.6, z1: -15.4, height: 2.6 },
  // Woven-wood illuminated "?" Eki Marche Info Counter + Wall AED + ATM immediately north of Gate
  { id: 'gateInfoCounter', x0: -50.4, x1: -48.72, z0: -10.2, z1: -4.1, height: 2.6 },
  // F17 BIO-RAL east beverage & bakery chiller wall immediately south of Gate
  { id: 'bioralEastChillers', x0: -50.4, x1: -48.72, z0: 12.0, z1: 23.2, height: 2.85 },
  // SE corner S04 Pokemon Stand + G05 Megane Super
  { id: 'sePokemonAndGlasses', x0: -50.8, x1: -48.3, z0: 31.2, z1: 43.4, height: 3.6 },
].map(underDeck)

// ----------------------------------------------------------------------------
// 2. Eki Marche Osaka Gate Paid-Side Portal Cheek Walls (x in [-47.2, -44.0])
//    Aligned strictly with existing gate pillars (z=-3.27, 11.27); full 14.2 m
//    turnstile throat z in [-3.1, 11.1] stays 100% open.
// ----------------------------------------------------------------------------
export const gatePaidCheeks: readonly EkiBox[] = [
  { id: 'gatePaidNorthCheek', x0: -47.2, x1: -44.0, z0: -5.6, z1: -3.1, height: 3.6 },
  { id: 'gatePaidSouthCheek', x0: -47.2, x1: -44.0, z0: 11.1, z1: 13.6, height: 3.6 },
].map(underDeck)

// ----------------------------------------------------------------------------
// 3. Sakurabashi Gate Paid Hall (x in [-122, -82], z in [-60, 37], y = 0)
// ----------------------------------------------------------------------------
export const sakuraPaidBlocks: readonly EkiBox[] = [
  // West dark-framed glass staffed station office + travertine wall + AED/ICOCA bay
  { id: 'sakuraWestOffice', x0: -121.8, x1: -119.4, z0: 22.0, z1: 36.0, height: 3.85 },
  // NW travertine station operations enclosure (replaces empty warehouse north-west edge)
  { id: 'sakuraWestOpsWall', x0: -121.8, x1: -118.4, z0: -56.0, z1: 16.0, height: 3.85 },
  // Verified 2026 Eki Maru Sweets Osaka inside Sakurabashi Gate paid hall
  { id: 'ekiMaruSweets', x0: -86.8, x1: -82.2, z0: 4.0, z1: 16.0, height: 3.85 },
  // East paid-hall travertine architectural poster & JR map wall
  { id: 'sakuraEastWallArt', x0: -84.8, x1: -82.2, z0: -24.0, z1: -4.0, height: 3.85 },
  // CURICO vending machine + recycling banks flush against east fare wall
  { id: 'sakuraCuricoSouth', x0: -83.4, x1: -82.2, z0: 18.6, z1: 23.4, height: 2.05 },
  { id: 'sakuraCuricoNorth', x0: -83.4, x1: -82.2, z0: -38.0, z1: -33.2, height: 2.05 },
].map(underDeck)

// Iconic west colonnade columns with sloped frosted glowing light wings & sky-blue ICOCA wraps
// (x=-115.0 clears M2 Sakurabashi overhang x=-113.0 by 1.3 m for flared wings, >= 2.7 m to west walls)
export const sakuraPaidColumns: readonly SakuraColumn[] = [
  { id: 'sakuraColW1', x: -115.0, z: 31.0, w: 1.4, d: 1.4, h: 3.88, wingDir: 'both' },
  // Keep the full light wings south of the westbound flight to platforms 3/4.
  { id: 'sakuraColW2', x: -115.0, z: 23.2, w: 1.4, d: 1.4, h: 3.88, wingDir: 'both' },
  { id: 'sakuraColW3', x: -115.0, z: 5.0, w: 1.4, d: 1.4, h: 3.88, wingDir: 'both' },
  { id: 'sakuraColW4', x: -115.0, z: -11.0, w: 1.4, d: 1.4, h: 3.88, wingDir: 'both' },
  { id: 'sakuraColW5', x: -115.0, z: -27.0, w: 1.4, d: 1.4, h: 3.88, wingDir: 'both' },
  { id: 'sakuraColE1', x: -91.8, z: 33.2, w: 1.3, d: 1.3, h: 3.88, wingDir: 'west' },
] as const

export const sakuraPaidBenches: readonly SakuraBench[] = [
  { id: 'sakuraBenchS', x: -96.2, z: 10.0, w: 1.1, d: 4.6, h: 0.88 },
  { id: 'sakuraBenchMid', x: -96.2, z: -14.0, w: 1.1, d: 4.6, h: 0.88 },
  { id: 'sakuraBenchN', x: -96.2, z: -36.0, w: 1.1, d: 4.6, h: 0.88 },
] as const

// ----------------------------------------------------------------------------
// 4. Verified 2026 49-Tenant Directory of Eki Marche Osaka 1F
//    (All R01-R24, F01-F19 active units, G01-G05, S01-S04)
// ----------------------------------------------------------------------------
export const ekiMarcheTenants: readonly EkiTenant[] = [
  // West Wing (S01, R05, R06, R04, R07, R03, R08, R02, G01, R01)
  {
    code: 'S01',
    jp: 'ドリームショップ',
    en: 'Dream Shop Lottery',
    sub: 'LOTTERY & SERVICE',
    zone: 'service',
    bg: '#1c5394',
    fg: '#fffdf5',
    accent: '#f4c532',
    x0: -81.8,
    x1: -76.8,
    z0: -44.8,
    z1: -40.8,
    faces: ['E'],
  },
  {
    code: 'R05',
    jp: '博多もつ鍋 やまや',
    en: 'HAKATA MOTSUNABE YAMAYA',
    sub: 'MOTSUNABE & MENTAIKO',
    zone: 'kitchen',
    bg: '#5e231e',
    fg: '#fff6e8',
    accent: '#d8a65a',
    x0: -81.8,
    x1: -76.8,
    z0: -40.8,
    z1: -33.2,
    faces: ['E'],
  },
  {
    code: 'R06',
    jp: '回転寿司がんこ',
    en: 'GANKO SUSHI',
    sub: 'OSAKA KAITEN SUSHI',
    zone: 'kitchen',
    bg: '#21354e',
    fg: '#fff8ec',
    accent: '#d5a858',
    x0: -81.8,
    x1: -76.8,
    z0: -33.2,
    z1: -25.6,
    faces: ['E'],
  },
  {
    code: 'R04',
    jp: '牛たん炭焼 利久',
    en: 'GYUTAN RIKYU',
    sub: 'CHARCOAL GRILLED BEEF TONGUE',
    zone: 'kitchen',
    bg: '#342620',
    fg: '#fff4e2',
    accent: '#c84a32',
    x0: -81.8,
    x1: -76.8,
    z0: -25.6,
    z1: -18.8,
    faces: ['E'],
  },
  {
    code: 'R07',
    jp: '上海バール',
    en: 'SHANGHAI BAR',
    sub: 'DIM SUM & NOODLE BAR',
    zone: 'kitchen',
    bg: '#7d1e24',
    fg: '#fff5e5',
    accent: '#e4be70',
    x0: -81.8,
    x1: -76.8,
    z0: -18.8,
    z1: -12.0,
    faces: ['E'],
  },
  {
    code: 'R03',
    jp: '二代目一幸舎',
    en: 'NIDAIME IKKOUSHA',
    sub: 'HAKATA TONKOTSU RAMEN',
    zone: 'kitchen',
    bg: '#232022',
    fg: '#fffaf0',
    accent: '#d03a2c',
    x0: -81.8,
    x1: -76.8,
    z0: -12.0,
    z1: -5.6,
    faces: ['E'],
  },
  {
    code: 'R08',
    jp: 'こなな',
    en: 'CONANA',
    sub: 'JAPANESE PASTA & SWEETS',
    zone: 'cafe',
    bg: '#efe6d5',
    fg: '#3a2d24',
    accent: '#9c7852',
    x0: -81.8,
    x1: -76.8,
    z0: -5.6,
    z1: 0.8,
    faces: ['E'],
  },
  {
    code: 'R02',
    jp: '昼酒場こみち',
    en: 'HIRUSAKABA KOMICHI',
    sub: 'DAYTIME IZAKAYA & TAPAS',
    zone: 'kitchen',
    bg: '#4b3324',
    fg: '#fff3dc',
    accent: '#e0a548',
    x0: -81.8,
    x1: -76.8,
    z0: 0.8,
    z1: 7.8,
    faces: ['E'],
  },
  {
    code: 'G01',
    jp: 'エキドンキ',
    en: 'EKI DONKI',
    sub: 'DON QUIJOTE STATION MARKET',
    zone: 'donki',
    bg: '#162d52',
    fg: '#ffdf38',
    accent: '#e0332b',
    x0: -81.8,
    x1: -76.8,
    z0: 7.8,
    z1: 23.2,
    faces: ['E', 'S'],
  },
  {
    code: 'R01',
    jp: 'スターバックス コーヒー',
    en: 'STARBUCKS COFFEE',
    sub: 'ESPRESSO & FRAPPUCCINO',
    zone: 'cafe',
    bg: '#006241',
    fg: '#ffffff',
    accent: '#d8c5a3',
    x0: -81.8,
    x1: -75.2,
    z0: 30.4,
    z1: 36.8,
    faces: ['N', 'E', 'S'],
  },

  // North Anchor Row (R24, S02, F19, G04, S03)
  {
    code: 'R24',
    jp: '沖縄食堂ハイサイ',
    en: 'OKINAWA SHOKUDO HAISAI',
    sub: 'OKINAWAN DINING & ORION DRAFT',
    zone: 'kitchen',
    bg: '#2b2826',
    fg: '#ffffff',
    accent: '#e35b2a',
    x0: -73.8,
    x1: -67.8,
    z0: -55.8,
    z1: -48.2,
    faces: ['N', 'W', 'S', 'E'],
  },
  {
    code: 'S02',
    jp: 'JTB',
    en: 'JTB TRAVEL',
    sub: 'TRAVEL AGENCY & TICKETS',
    zone: 'service',
    bg: '#c81d25',
    fg: '#ffffff',
    accent: '#f5f2eb',
    x0: -64.8,
    x1: -61.0,
    z0: -55.8,
    z1: -48.2,
    faces: ['N', 'W', 'S'],
  },
  {
    code: 'F19',
    jp: 'EXPO2025 オフィシャルポップアップ',
    en: 'EXPO2025 OFFICIAL POPUP STORE',
    sub: 'OFFICIAL GOODS & SOUVENIRS',
    zone: 'deli',
    bg: '#0056a8',
    fg: '#ffffff',
    accent: '#e6232f',
    x0: -61.0,
    x1: -57.6,
    z0: -55.8,
    z1: -48.2,
    faces: ['N', 'E', 'S'],
  },
  {
    code: 'G04',
    jp: 'iicot',
    en: 'iicot OSAKA',
    sub: 'LIFESTYLE & GIFTS',
    zone: 'retail',
    bg: '#f2ece0',
    fg: '#2c2724',
    accent: '#8f7254',
    x0: -50.8,
    x1: -48.3,
    z0: -55.8,
    z1: -51.6,
    faces: ['W'],
  },
  {
    code: 'S03',
    jp: 'ACCEA CAFÉ',
    en: 'ACCEA CAFE',
    sub: 'COWORKING CAFE & PRINT',
    zone: 'service',
    bg: '#23364d',
    fg: '#ffffff',
    accent: '#54b4d3',
    x0: -50.8,
    x1: -48.3,
    z0: -51.6,
    z1: -47.4,
    faces: ['W'],
  },

  // Kitchen Marche Island A (R21, R20, R19, R22, R23)
  {
    code: 'R21',
    jp: '出汁 小林',
    en: 'DASHI KOBAYASHI',
    sub: 'DASHI & JAPANESE DINING',
    zone: 'kitchen',
    bg: '#2f2924',
    fg: '#fff9ed',
    accent: '#cfa468',
    x0: -73.8,
    x1: -70.8,
    z0: -44.8,
    z1: -40.2,
    faces: ['N', 'W'],
  },
  {
    code: 'R20',
    jp: '博多ぐるぐるとりかわ 竹乃屋',
    en: 'HAKATA TAKENOYA',
    sub: 'CRISPY TORIKAWA SKEWERS',
    zone: 'kitchen',
    bg: '#38221d',
    fg: '#fff6e4',
    accent: '#d4502b',
    x0: -73.8,
    x1: -70.8,
    z0: -40.2,
    z1: -37.0,
    faces: ['W'],
  },
  {
    code: 'R19',
    jp: '漁師酒場 あらき',
    en: 'RYOSHI SAKABA ARAKI',
    sub: 'KOCHI SEAFOOD & IZAKAYA',
    zone: 'kitchen',
    bg: '#1c334a',
    fg: '#fffaf0',
    accent: '#e0b05c',
    x0: -73.8,
    x1: -70.8,
    z0: -37.0,
    z1: -33.8,
    faces: ['W', 'S'],
  },
  {
    code: 'R22',
    jp: '山中酒の店',
    en: 'YAMANAKA SAKE BAR',
    sub: 'CRAFT SAKE & STANDING BAR',
    zone: 'kitchen',
    bg: '#263440',
    fg: '#fff8ec',
    accent: '#c8a369',
    x0: -70.8,
    x1: -67.8,
    z0: -44.8,
    z1: -39.3,
    faces: ['N', 'E'],
  },
  {
    code: 'R23',
    jp: 'コーヒーギャラリーヒロ',
    en: 'COFFEE GALLERY HIRO',
    sub: 'SPECIALTY ROASTED COFFEE',
    zone: 'cafe',
    bg: '#36271f',
    fg: '#fff4e0',
    accent: '#c89458',
    x0: -70.8,
    x1: -67.8,
    z0: -39.3,
    z1: -33.8,
    faces: ['E', 'S'],
  },

  // Deli & Sweets Island A (F01, F02, F06, F05)
  {
    code: 'F01',
    jp: 'SUBWAY',
    en: 'SUBWAY SANDWICHES',
    sub: 'FRESH MADE SANDWICHES',
    zone: 'deli',
    bg: '#006837',
    fg: '#ffffff',
    accent: '#ffc40c',
    x0: -64.8,
    x1: -60.6,
    z0: -44.8,
    z1: -39.3,
    faces: ['N', 'W'],
  },
  {
    code: 'F02',
    jp: 'ゴンチャ',
    en: 'GONG CHA',
    sub: 'BREW TEA & MILK TEA',
    zone: 'deli',
    bg: '#9e1925',
    fg: '#fff8f0',
    accent: '#231f21',
    x0: -60.6,
    x1: -57.6,
    z0: -44.8,
    z1: -33.8,
    faces: ['N', 'E', 'S'],
  },
  {
    code: 'F06',
    jp: '浪芳庵',
    en: 'NAMIYOSHIAN',
    sub: 'ABURI MITARASHI WAGASHI',
    zone: 'deli',
    bg: '#4e3326',
    fg: '#fff6e8',
    accent: '#d5a86c',
    x0: -64.8,
    x1: -62.7,
    z0: -39.3,
    z1: -33.8,
    faces: ['W', 'S'],
  },
  {
    code: 'F05',
    jp: 'STANDARD DONUTS',
    en: 'STANDARD DONUTS',
    sub: 'CRAFT OSAKA DONUTS',
    zone: 'deli',
    bg: '#2a4536',
    fg: '#fff8ec',
    accent: '#e3b366',
    x0: -62.7,
    x1: -60.6,
    z0: -39.3,
    z1: -33.8,
    faces: ['S'],
  },

  // East Promenade Mid-North (G03)
  {
    code: 'G03',
    jp: 'coca',
    en: 'coca FASHION',
    sub: 'DAILY APPAREL & GOODS',
    zone: 'retail',
    bg: '#f0ece4',
    fg: '#222120',
    accent: '#8a7c6c',
    x0: -50.8,
    x1: -48.3,
    z0: -44.6,
    z1: -34.0,
    faces: ['W'],
  },

  // Kitchen Marche Flagship Island B (R16, R17, R18, R15, R13)
  {
    code: 'R16',
    jp: '大坂かしわ飯 ロマン亭',
    en: 'KASHIWAMESHI ROMANTEI',
    sub: 'OSAKA GRILLED CHICKEN RICE',
    zone: 'kitchen',
    bg: '#231f1e',
    fg: '#ffffff',
    accent: '#e07a32',
    x0: -73.8,
    x1: -70.8,
    z0: -30.6,
    z1: -24.1,
    faces: ['N', 'W'],
  },
  {
    code: 'R17',
    jp: '麺つるり',
    en: 'MEN TSURURI',
    sub: 'FRESH UDON & DASHI',
    zone: 'kitchen',
    bg: '#382f26',
    fg: '#fff8ea',
    accent: '#cfa462',
    x0: -73.8,
    x1: -70.8,
    z0: -24.1,
    z1: -17.6,
    faces: ['W', 'S'],
  },
  {
    code: 'R18',
    jp: '大衆食堂 ROOKIE',
    en: 'TAISHU SHOKUDO ROOKIE',
    sub: 'TEISHOKU & BAR DINING',
    zone: 'kitchen',
    bg: '#2d3b46',
    fg: '#fff9ed',
    accent: '#d99e48',
    x0: -70.8,
    x1: -67.8,
    z0: -30.6,
    z1: -24.1,
    faces: ['N', 'E'],
  },
  {
    code: 'R15',
    jp: '洋食 北極星',
    en: 'YOSHOKU HOKKYOKUSEI',
    sub: 'ORIGINAL OSAKA OMURICE',
    zone: 'kitchen',
    bg: '#742327',
    fg: '#fff6e4',
    accent: '#e4be72',
    x0: -70.8,
    x1: -67.8,
    z0: -24.1,
    z1: -20.8,
    faces: ['E'],
  },
  {
    code: 'R13',
    jp: '麺ゃ マルショウ',
    en: 'MENYA MARUSHO',
    sub: 'TAIWAN MAZESOBA & RAMEN',
    zone: 'kitchen',
    bg: '#262120',
    fg: '#fff6e8',
    accent: '#d6452a',
    x0: -70.8,
    x1: -67.8,
    z0: -20.8,
    z1: -17.6,
    faces: ['E', 'S'],
  },

  // Deli & Pop-up Island B (F07, F11, F10, F09, F08)
  {
    code: 'F07',
    jp: 'Flying Tiger Copenhagen',
    en: 'FLYING TIGER POPUP STORE',
    sub: 'DANISH DESIGN & GOODS',
    zone: 'retail',
    bg: '#f5f2eb',
    fg: '#222428',
    accent: '#e03556',
    x0: -64.8,
    x1: -57.6,
    z0: -30.6,
    z1: -23.6,
    faces: ['N', 'W', 'E'],
  },
  {
    code: 'F11',
    jp: 'エキマルシェ デリ',
    en: 'EKI MARCHE SEASONAL DELI',
    sub: 'LIMITED POP-UP SWEETS',
    zone: 'deli',
    bg: '#68242e',
    fg: '#fff8ec',
    accent: '#dfc180',
    x0: -64.8,
    x1: -63.0,
    z0: -23.6,
    z1: -17.6,
    faces: ['W', 'S'],
  },
  {
    code: 'F10',
    jp: '第一楼',
    en: 'DAIICHIRO KOBE',
    sub: 'DIM SUM & PORK BUNS',
    zone: 'deli',
    bg: '#6e1e26',
    fg: '#fff6e6',
    accent: '#e4c274',
    x0: -63.0,
    x1: -61.2,
    z0: -23.6,
    z1: -17.6,
    faces: ['S'],
  },
  {
    code: 'F09',
    jp: 'タイ料理 チャンロイ',
    en: 'CHANROY THAI DELI',
    sub: 'THAI BENTO & CURRY',
    zone: 'deli',
    bg: '#234a3a',
    fg: '#fff8e8',
    accent: '#e6b13c',
    x0: -61.2,
    x1: -59.4,
    z0: -23.6,
    z1: -17.6,
    faces: ['S'],
  },
  {
    code: 'F08',
    jp: '韓国海苔巻き専門店 麦の家',
    en: 'MUGINOIE KIMBAP',
    sub: 'KOREAN KIMBAP & DELI',
    zone: 'deli',
    bg: '#2c3d35',
    fg: '#fff7e8',
    accent: '#d9763c',
    x0: -59.4,
    x1: -57.6,
    z0: -23.6,
    z1: -17.6,
    faces: ['E', 'S'],
  },

  // Central Plaza Anchor R12 With Green / With CAFE (beside Eki Maru Hiroba)
  {
    code: 'R12',
    jp: 'With Green / With CAFE',
    en: 'WITH GREEN SALAD BOWLS',
    sub: 'CRAFT SALAD BOWLS & CAFE',
    zone: 'cafe',
    bg: '#3f3a34',
    fg: '#ffffff',
    accent: '#78b848',
    x0: -73.8,
    x1: -68.4,
    z0: -13.6,
    z1: -4.4,
    faces: ['N', 'E', 'S', 'W'],
  },

  // East Promenade Flagship G02 7-Eleven Heart-in (walk-in open front)
  {
    code: 'G02',
    jp: 'セブン‐イレブン ハートイン',
    en: '7-ELEVEN HEART-IN',
    sub: 'ATM · CURRENCY EXCHANGE',
    zone: 'seven',
    bg: '#f7f8f6',
    fg: '#127349',
    accent: '#ec6c20',
    x0: -53.2,
    x1: -48.3,
    z0: -30.6,
    z1: -15.4,
    faces: ['W'],
  },

  // South-Central Deli & Kitchen Street Island C (R14, F12, F13, F14, F15, F16, R11, R10)
  {
    code: 'R14',
    jp: 'だし茶漬け えん',
    en: 'DASHI CHAZUKE EN',
    sub: 'DASHI CHAZUKE & NIKU UDON',
    zone: 'kitchen',
    bg: '#dfd2ba',
    fg: '#2b241d',
    accent: '#7a5d42',
    x0: -73.8,
    x1: -70.8,
    z0: 10.8,
    z1: 14.0,
    faces: ['N', 'W'],
  },
  {
    code: 'F12',
    jp: 'ジラフクレープ',
    en: 'GIRAFFE CREPE',
    sub: 'CRISPY CREPES & SWEETS',
    zone: 'deli',
    bg: '#5c3c28',
    fg: '#fff6e4',
    accent: '#f0bc42',
    x0: -70.8,
    x1: -67.8,
    z0: 10.8,
    z1: 14.0,
    faces: ['N', 'E'],
  },
  {
    code: 'F13',
    jp: '今日のごはん 和saiの国',
    en: 'WASAI NO KUNI',
    sub: 'JAPANESE DELI & BENTO',
    zone: 'deli',
    bg: '#2b4738',
    fg: '#fff8ec',
    accent: '#d8b46c',
    x0: -73.8,
    x1: -70.8,
    z0: 14.0,
    z1: 16.8,
    faces: ['W'],
  },
  {
    code: 'F14',
    jp: '舞昆のこうはら',
    en: 'MAIKON NO KOHARA',
    sub: 'OSAKA FERMENTED KONBU',
    zone: 'deli',
    bg: '#6d785e',
    fg: '#fffaf0',
    accent: '#b6863c',
    x0: -70.8,
    x1: -67.8,
    z0: 14.0,
    z1: 16.8,
    faces: ['E'],
  },
  {
    code: 'F15',
    jp: '京美〜Vegetable style〜',
    en: 'KYOBI VEGETABLE STYLE',
    sub: 'KYOTO VEGETABLE DELI',
    zone: 'deli',
    bg: '#34523a',
    fg: '#fff8ec',
    accent: '#a2c868',
    x0: -73.8,
    x1: -70.8,
    z0: 16.8,
    z1: 20.0,
    faces: ['W'],
  },
  {
    code: 'F16',
    jp: '健康咲かせる手づくり惣菜 咲菜',
    en: 'SAKANA HANDMADE DELI',
    sub: 'HOMESTYLE DELI & RICE',
    zone: 'deli',
    bg: '#5b3a29',
    fg: '#fff7e8',
    accent: '#d99a4e',
    x0: -70.8,
    x1: -67.8,
    z0: 16.8,
    z1: 20.0,
    faces: ['E'],
  },
  {
    code: 'R11',
    jp: 'ビフテキ重・肉飯 ロマン亭',
    en: 'BEEFSTEAK ROMANTEI',
    sub: 'GRILLED BEEFSTEAK BOWL',
    zone: 'kitchen',
    bg: '#251f1f',
    fg: '#fff6e4',
    accent: '#d6a450',
    x0: -73.8,
    x1: -70.8,
    z0: 20.0,
    z1: 23.2,
    faces: ['W', 'S'],
  },
  {
    code: 'R10',
    jp: 'とんかつ・洋食 さくら亭',
    en: 'SAKURATEI TONKATSU',
    sub: 'TONKATSU & WESTERN GRILL',
    zone: 'kitchen',
    bg: '#662822',
    fg: '#fff6e8',
    accent: '#e2b666',
    x0: -70.8,
    x1: -67.8,
    z0: 20.0,
    z1: 23.2,
    faces: ['E', 'S'],
  },

  // F17 BIO-RAL Dual-Aisle Walk-Through Natural Supermarket (beside Eki Marche Gate)
  {
    code: 'F17',
    jp: 'BIO-RAL エキマルシェ大阪店',
    en: 'Natural Supermarket BIO-RAL',
    sub: 'ORGANIC PRODUCE · DELI · BAKERY',
    zone: 'supermarket',
    bg: '#365438',
    fg: '#ffffff',
    accent: '#c9a672',
    x0: -65.0,
    x1: -48.6,
    z0: 11.8,
    z1: 23.2,
    faces: ['N', 'S', 'E', 'W'],
  },

  // South Island D (F18, R09) & SE Retail (S04, G05)
  {
    code: 'F18',
    jp: 'fiveran osaka coffee BASE',
    en: 'FIVERAN OSAKA COFFEE BASE',
    sub: 'ARTISAN BAKERY & COFFEE',
    zone: 'deli',
    bg: '#e5dbc9',
    fg: '#2e2620',
    accent: '#8a6442',
    x0: -71.8,
    x1: -67.8,
    z0: 30.6,
    z1: 42.2,
    faces: ['N', 'W', 'S'],
  },
  {
    code: 'R09',
    jp: 'こだわりおにぎり ひとにぎり',
    en: 'ONIGIRI HITONIGIRI',
    sub: 'HANDCRAFTED RICE BALLS',
    zone: 'kitchen',
    bg: '#4b3828',
    fg: '#fff7e8',
    accent: '#d8b06a',
    x0: -67.8,
    x1: -64.0,
    z0: 30.6,
    z1: 42.2,
    faces: ['N', 'E', 'S'],
  },
  {
    code: 'S04',
    jp: 'ポケモンスタンド',
    en: 'POKEMON STAND',
    sub: 'POKEMON CARD & GOODS STAND',
    zone: 'service',
    bg: '#d92d27',
    fg: '#ffffff',
    accent: '#ffd426',
    x0: -50.8,
    x1: -48.3,
    z0: 31.2,
    z1: 37.2,
    faces: ['W'],
  },
  {
    code: 'G05',
    jp: 'メガネスーパー',
    en: 'MEGANE SUPER',
    sub: 'EYEWEAR & CONTACT LENSES',
    zone: 'retail',
    bg: '#1c4478',
    fg: '#ffffff',
    accent: '#6dc4ee',
    x0: -50.8,
    x1: -48.3,
    z0: 37.2,
    z1: 43.4,
    faces: ['W', 'S'],
  },
] as const

// ----------------------------------------------------------------------------
// 5. High bays and stair returns. The baked JR deck owns its own low soffit.
// ----------------------------------------------------------------------------
const [entrance] = mezzanineBanks.get(51)!
export const sakuraWell = {
  x0: entrance.to.x - entrance.w - 0.16, x1: entrance.to.x + entrance.w + 0.16,
  z0: entrance.to.z, z1: entrance.from.z + 0.16,
}

// A platform flight clears the high bay once both its treads and its
// 0.56 m underframe have risen above it. Include the slight rail curvature.
export const ekiStairPockets = Array.from(sakuraFlights, (r) => {
  const end = rampPoint(r, runAtRise(r, 1.56))
  return {
    x0: Math.min(end.x, r.from.x), x1: Math.max(end.x, r.from.x),
    z0: Math.min(end.z, r.from.z) - r.w - 0.12, z1: Math.max(end.z, r.from.z) + r.w + 0.12,
    direction: Math.sign(r.dx),
  }
})

function outside(bay: Bounds, holes: Bounds[]) {
  let parts = [bay]
  for (const h of holes) {
    parts = parts.flatMap((p) => {
      const x0 = Math.max(h.x0, p.x0), x1 = Math.min(h.x1, p.x1)
      const z0 = Math.max(h.z0, p.z0), z1 = Math.min(h.z1, p.z1)
      if (x0 >= x1 || z0 >= z1) return [p]
      const keep: Bounds[] = []
      if (x0 > p.x0) keep.push({ ...p, x1: x0 })
      if (x1 < p.x1) keep.push({ ...p, x0: x1 })
      if (z0 > p.z0) keep.push({ x0, x1, z0: p.z0, z1: z0 })
      if (z1 < p.z1) keep.push({ x0, x1, z0: z1, z1: p.z1 })
      return keep
    })
  }
  return parts
}

const ducts = { x0: -65.2, x1: -50.2, z0: 11.4, z1: 23.8 }
const cuts = [...ekiLowDeck, sakuraWell, ...ekiStairPockets]
export const ekiHighBays = {
  sakura: outside({ x0: -121.9, x1: -82, z0: -60, z1: 36.9 }, cuts),
  oak: outside({ x0: -82, x1: -48, z0: -60, z1: 46 }, [...cuts, ducts]),
  bioral: outside(ducts, cuts),
  portal: outside({ x0: -48, x1: -46.06, z0: -2.9, z1: 10.9 }, cuts),
}

function caps(boxes: Bounds[], clear: number, top = 4.05) {
  return boxes.map(({ x0, x1, z0, z1 }) => {
    const outline: Point[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
    return { outline, y: EKI_Y, clear, top }
  })
}
export const ekiMarcheCameraCeilings = [
  ...caps(ekiHighBays.sakura, 3.76),
  ...caps(ekiHighBays.oak, 3.72),
  ...caps(ekiHighBays.bioral, 3.36),
  ...caps(ekiHighBays.portal, 3.72),
  ...caps(ekiLowDeck, ekiSoffitY - 0.08, 3),
  ...caps(ekiStairPockets, 2.36, 2.98),
]

// ----------------------------------------------------------------------------
// 6. Floorplan Construction (Pure-Node Walkable Floors, Collisions, Lanes, Pins)
// ----------------------------------------------------------------------------
export const ekiMarchePlan = floorplan()
const g = ekiMarchePlan.at()

// Public walkable floor inside Eki Marche Osaka 1F (strictly public: x in [-81.8, -48.2],
// zero bleed across x=-48 into JR Central paid zone or across x=-82 into Sakurabashi paid zone).
// Uses style 'gallery' so halls.ts / borders() do not generate duplicate outer walls or roofs.
g.floor(EKI_Y, -81.8, -60.0, -48.2, 46.0, 'gallery')

// Register all collision solids across Eki Marche, Gate paid cheeks, and Sakurabashi paid hall
for (const box of [...ekiMarcheBlocks, ...gatePaidCheeks, ...sakuraPaidBlocks]) {
  g.block(
    EKI_Y,
    (box.x0 + box.x1) / 2,
    (box.z0 + box.z1) / 2,
    box.x1 - box.x0,
    box.z1 - box.z0,
    0,
    box.height,
  )
}
for (const col of sakuraPaidColumns) {
  g.block(EKI_Y, col.x, col.z, col.w, col.d, 0, col.h)
}
for (const bench of sakuraPaidBenches) {
  g.block(EKI_Y, bench.x, bench.z, bench.w, bench.d, 0, bench.h)
}

// Walkable public crowd lanes inside Eki Marche Osaka 1F (every lane centered in >= 2.8 m aisles)
g.lane(EKI_Y, -75.3, -57.0, -75.3, 27.0, 12) // West Dining & G01 Eki Donki Avenue
g.lane(EKI_Y, -66.3, -57.0, -66.3, 27.0, 14) // Central Kitchen Marche & Deli Street
g.lane(EKI_Y, -62.4, 11.5, -62.4, 24.5, 6) // F17 BIO-RAL West Walk-Through Aisle
g.lane(EKI_Y, -58.2, 11.5, -58.2, 24.5, 8) // F17 BIO-RAL East Walk-Through Aisle
g.lane(EKI_Y, -75.5, -46.5, -52.5, -46.5, 8) // North Cross-Street (R24 / S02 / F19)
g.lane(EKI_Y, -75.5, -32.2, -52.5, -32.2, 8) // Mid-North Cross-Street (to G02 7-Eleven)
g.lane(EKI_Y, -75.5, -16.0, -52.5, -16.0, 8) // Kitchen Marche to Hiroba Cross-Street
g.lane(EKI_Y, -75.5, 4.0, -50.5, 4.0, 14) // Grand Gate Axis (Eki Marche Gate <-> Hiroba)
g.lane(EKI_Y, -78.0, 25.4, -52.5, 25.4, 10) // South Cross-Avenue under M2 (clears x=-54 z=27 pier)
g.lane(EKI_Y, -80.0, 44.2, -52.5, 44.2, 10) // SW Sakurabashi Entrance <-> South Concourse

// Paid-hall pedestrian lanes inside Sakurabashi Gate Paid Hall (strictly paid side)
g.lane(EKI_Y, -110.5, -50.0, -110.5, 31.0, 10) // West paid promenade beside ICOCA light-wing columns
g.lane(EKI_Y, -90.5, -50.0, -90.5, 28.0, 10) // East paid promenade past Eki Maru Sweets
g.lane(EKI_Y, -110.5, 19.0, -90.5, 19.0, 6) // Cross flow north of M2 stairs & Eki Maru Sweets

// Searchable destination pins (all placed in wide open aisles, zero overlap with fixtures/existing pins)
g.pin(
  EKI_Y,
  -66.3,
  -7.0,
  'ekiMaruHiroba',
  'mall',
  'Eki Marche 大阪 · 广场区',
  'Eki Maru Hiroba Plaza',
  'エキマルシェ大阪 エキマルひろば',
  '位于 Eki Marche 大阪中央的自由休憩与美食广场，标志性原木酒红斜纹柱周围环绕 With Green 沙拉吧、厨房餐饮街与熟食甜点区。',
  'Central indoor cafe plaza in Eki Marche Osaka anchored by the signature diagonal oak-and-burgundy feature column, surrounded by With Green, Kitchen Marche dining, and deli streets.',
)

g.pin(
  EKI_Y,
  -62.4,
  17.5,
  'ekiMarcheBioral',
  'mall',
  'BIO-RAL 自然超市',
  'BIO-RAL Natural Supermarket',
  'ビオラル エキマルシェ大阪店',
  '紧邻 Eki Marche 大阪口的双通道开放式有机自然超市，木质天花与明装风管下陈列有机蔬果、手作熟食与烘焙食品。',
  'Walk-through dual-aisle natural supermarket right beside Eki Marche Osaka Gate featuring organic produce barrels, chilled deli cases, and timber floors under exposed white ductwork.',
)

g.pin(
  EKI_Y,
  -75.3,
  16.0,
  'ekiDonki',
  'mall',
  'Eki Donki 车站唐吉诃德',
  'Eki Donki (Don Quijote)',
  'エキドンキ エキマルシェ大阪',
  '位于 Eki Marche 大阪西南角、紧邻樱桥通道的车站型唐吉诃德便利百货，南侧毗邻星巴克与樱桥出口。',
  'Station-format Don Quijote in the southwest corner of Eki Marche Osaka beside the Sakurabashi entrance and Starbucks.',
)

g.pin(
  EKI_Y,
  -89.5,
  10.0,
  'ekiMaruSweets',
  'rail',
  'Eki Maru Sweets 大阪（樱桥闸内）',
  'Eki Maru Sweets Osaka (Sakurabashi Paid)',
  'エキマルスイーツ 大阪店（桜橋口改札内）',
  '位于 JR 大阪站 1F 樱桥口检票区内的期间限定人气甜品店，周边设有候车长椅、CURICO 售货机与有人站务室。',
  'Rotating pop-up patisserie counter inside the 1F Sakurabashi Gate paid concourse, near waiting benches, CURICO vending machines, and the staffed station office.',
)

export const ekiMarchePlaces: readonly Place[] = ekiMarchePlan.pins

// Counter staff standing cleanly inside shop footprints facing the shopping streets
const pi = Math.PI
export const ekiMarcheStaff: readonly (Spawn & { role: 'food' | 'retail' })[] = [
  { x: -49.5, y: EKI_Y, z: -6.8, yaw: -pi / 2, role: 'retail' }, // Gate "?" Info Counter
  { x: -50.1, y: EKI_Y, z: -16.5, yaw: -pi / 2, role: 'retail' }, // G02 7-Eleven checkout
  { x: -69.5, y: EKI_Y, z: -8.8, yaw: pi / 2, role: 'food' }, // R12 With Green
  { x: -72.2, y: EKI_Y, z: -27.2, yaw: -pi / 2, role: 'food' }, // R16 Romantei
  { x: -69.4, y: EKI_Y, z: -22.4, yaw: pi / 2, role: 'food' }, // R15 Hokkyokusei
  { x: -70.8, y: EKI_Y, z: -51.8, yaw: 0, role: 'food' }, // R24 Haisai
  { x: -69.4, y: EKI_Y, z: 15.4, yaw: pi / 2, role: 'food' }, // F14 Maikon no Kohara
  { x: -78.2, y: EKI_Y, z: 33.6, yaw: pi / 2, role: 'food' }, // R01 Starbucks
  { x: -84.6, y: EKI_Y, z: 10.0, yaw: -pi / 2, role: 'food' }, // Eki Maru Sweets (Sakurabashi paid)
  { x: -120.4, y: EKI_Y, z: 31.6, yaw: pi / 2, role: 'retail' }, // Sakurabashi staffed office
]

// Evening shoppers & diners standing cleanly in wide open aisles (>= 1.0 m clear of all solids)
export const ekiMarcheMeetingPoints: readonly Spawn[] = [
  { x: -51.6, y: EKI_Y, z: -6.8, yaw: pi / 2 }, // Asking at Gate Info Counter
  { x: -51.4, y: EKI_Y, z: -23.0, yaw: pi / 2 }, // Browsing G02 7-Eleven Heart-in
  { x: -62.4, y: EKI_Y, z: 15.6, yaw: pi / 2 }, // Browsing F17 BIO-RAL produce
  { x: -57.8, y: EKI_Y, z: 18.4, yaw: -pi / 2 }, // Browsing F17 BIO-RAL deli
  { x: -66.4, y: EKI_Y, z: -8.8, yaw: -pi / 2 }, // Ordering at R12 With Green
  { x: -58.4, y: EKI_Y, z: -7.0, yaw: -pi / 2 }, // Pausing at Eki Maru Hiroba
  { x: -66.3, y: EKI_Y, z: 15.4, yaw: -pi / 2 }, // Shopping at F14 Maikon
  { x: -75.3, y: EKI_Y, z: -27.2, yaw: pi / 2 }, // Viewing R16 Romantei menu
  { x: -75.3, y: EKI_Y, z: 15.5, yaw: -pi / 2 }, // Outside G01 Eki Donki
  { x: -73.6, y: EKI_Y, z: 33.6, yaw: -pi / 2 }, // Outside R01 Starbucks
  { x: -88.2, y: EKI_Y, z: 10.0, yaw: pi / 2 }, // Buying at Eki Maru Sweets (paid)
]
