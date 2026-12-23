import { localPoint, type Place, type Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import {
  ATRIUM_LIFT_B2_CLEAR,
  CARILLON_LIFT_B2_CLEAR,
  LUCUA_B2_BARCHICA_ALLEY_BOUNDS,
  LUCUA_B2_BARCHICA_EAST_FLARE,
  LUCUA_B2_BARCHICA_WIDE_BOUNDS,
  LUCUA_B2_Y,
} from './lucuaUndergroundLinks.ts'

// ============================================================================
// LUCUA Osaka B2F Central-East & East Wing — LUCUA バルチカ (Barchica)
// Verified 2026-12-15 official floor plan (26 restaurants & izakayas,
// 2 smoking rooms, restrooms + SE accessible/baby care alcove).
// West edge (x = -16) stays 100% open to LUCUA Food Hall.
// ============================================================================

export type BarchicaStyle =
  | 'kohaku'
  | 'matsuba'
  | 'ebisu'
  | 'craftBeer'
  | 'manno'
  | 'izakayaNoren'
  | 'ramenModern'
  | 'ramenHinoki'
  | 'retroTrain'
  | 'bistroWine'
  | 'asianBistro'
  | 'koreanPocha'
  | 'sushiBar'
  | 'yakinikuDark'

export type BarchicaDish =
  | 'drinks'
  | 'noodles'
  | 'fish'
  | 'fried'
  | 'dumplings'
  | 'grill'
  | 'curry'
  | 'takoyaki'

export type BarchicaShop = {
  readonly id: string
  readonly name: string
  readonly sub: string
  readonly category: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  /** Outward facing yaw of primary frontage: 0 = +Z (south), π = -Z (north), π/2 = +X (east), -π/2 = -X (west). */
  readonly yaw: number
  readonly style: BarchicaStyle
  readonly dish: BarchicaDish
  readonly accent: string
  readonly norenColor?: number
  readonly ropeColor?: 'red' | 'blue'
  readonly returnFaces?: readonly ('west' | 'north' | 'south')[]
  readonly staffed?: boolean
}

export type BarchicaAlcove = {
  readonly id: string
  readonly kind: 'smoking' | 'restroom' | 'guide'
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly yaw: number
  readonly jp: string
  readonly en: string
}

const pi = Math.PI
const halfPi = pi / 2
const Y = LUCUA_B2_Y

export const lucuaBarchicaPlan = floorplan()
const g = lucuaBarchicaPlan.at()

// 1. Contiguous B2F gallery floor slabs (West x = -16 joins LUCUA Food Hall seamlessly)
g.floor(
  Y,
  LUCUA_B2_BARCHICA_WIDE_BOUNDS.x0,
  LUCUA_B2_BARCHICA_WIDE_BOUNDS.z0,
  LUCUA_B2_BARCHICA_WIDE_BOUNDS.x1,
  LUCUA_B2_BARCHICA_WIDE_BOUNDS.z1,
  'gallery',
)
g.floor(
  Y,
  LUCUA_B2_BARCHICA_ALLEY_BOUNDS.x0,
  LUCUA_B2_BARCHICA_ALLEY_BOUNDS.z0,
  LUCUA_B2_BARCHICA_ALLEY_BOUNDS.x1,
  LUCUA_B2_BARCHICA_ALLEY_BOUNDS.z1,
  'gallery',
)
g.floor(
  Y,
  LUCUA_B2_BARCHICA_EAST_FLARE.x0,
  LUCUA_B2_BARCHICA_EAST_FLARE.z0,
  LUCUA_B2_BARCHICA_EAST_FLARE.x1,
  LUCUA_B2_BARCHICA_EAST_FLARE.z1,
  'gallery',
)

// 2. All 26 verified 2026 LUCUA Barchica tenants
// Every shop collision footprint includes a 0.45 m front queue-stanchion strip
// (storefront recessed inside the footprint so stanchions & menus never intrude
// into walkable grid clearance).
export const lucuaBarchicaShops: readonly BarchicaShop[] = [
  // ---- Wide West Section (x ∈ [-16, 24], z ∈ [-104, -64]): 10 tenants ----
  // North Row (facing South +Z, backed against z = -104)
  {
    id: 'toraji',
    name: '焼肉トラジ',
    sub: 'YAKINIKU TORAJI',
    category: '焼肉',
    x0: -15.0,
    x1: -6.4,
    z0: -103.9,
    z1: -97.6,
    yaw: 0,
    style: 'yakinikuDark',
    dish: 'grill',
    accent: '#281e1c',
    ropeColor: 'red',
    returnFaces: ['west'],
    staffed: true,
  },
  {
    id: 'tokuda',
    name: '創業明治23年 徳田酒店',
    sub: 'TOKUDA SAKETEN',
    category: '大衆酒場・京橋名物',
    x0: -6.4,
    x1: 2.2,
    z0: -103.9,
    z1: -97.6,
    yaw: 0,
    style: 'izakayaNoren',
    dish: 'drinks',
    accent: '#202d42',
    norenColor: 0x1d2b44,
    ropeColor: 'red',
    staffed: true,
  },
  {
    id: 'kokkio',
    name: '韓国酒場 コッキオ',
    sub: 'KOREAN BAR KOKKIO',
    category: '韓国料理・居酒屋',
    x0: 2.2,
    x1: 10.4,
    z0: -103.9,
    z1: -97.6,
    yaw: 0,
    style: 'koreanPocha',
    dish: 'grill',
    accent: '#98261d',
    ropeColor: 'red',
  },
  // NE Corner (facing West -X toward central cross-aisle, flush with Alley north row at z = -89.4)
  {
    id: 'gonbe',
    name: '炭火焼鳥 権兵衛',
    sub: 'SUMIBI YAKITORI GONBE',
    category: '炭火焼鳥・鶏料理',
    x0: 17.6,
    x1: 23.9,
    z0: -98.0,
    z1: -89.4,
    yaw: -halfPi,
    style: 'izakayaNoren',
    dish: 'grill',
    accent: '#2c221d',
    norenColor: 0x2a2420,
    ropeColor: 'red',
    returnFaces: ['south'],
    staffed: true,
  },

  // Central Island (x ∈ [-9.6, 9.6], z ∈ [-91.0, -79.4] — strictly north/west of ATRIUM_LIFT_B2_CLEAR)
  {
    id: 'yamachan',
    name: 'あべのたこやき やまちゃん',
    sub: 'ABENO TAKOYAKI YAMACHAN',
    category: 'たこ焼き・明石焼',
    x0: -9.6,
    x1: 2.2,
    z0: -91.0,
    z1: -85.2,
    yaw: pi,
    style: 'izakayaNoren',
    dish: 'takoyaki',
    accent: '#9d2c1e',
    norenColor: 0xa22b1c,
    ropeColor: 'red',
    returnFaces: ['west'],
    staffed: true,
  },
  {
    id: 'jackMatilda',
    name: 'となりのジャックとマチルダ',
    sub: 'JACK & MATILDA',
    category: '立呑み居酒屋',
    x0: -9.6,
    x1: 2.2,
    z0: -85.2,
    z1: -79.4,
    yaw: 0,
    style: 'izakayaNoren',
    dish: 'drinks',
    accent: '#2f3d36',
    norenColor: 0xe9dec4,
    ropeColor: 'blue',
    returnFaces: ['west'],
    staffed: true,
  },
  {
    id: 'manno',
    name: 'やきにく萬野',
    sub: 'YAKINIKU MANNO',
    category: '黒毛和牛・ホルモン焼肉',
    x0: 2.2,
    x1: 9.6,
    z0: -91.0,
    z1: -79.4,
    yaw: halfPi,
    style: 'manno',
    dish: 'grill',
    accent: '#18181b',
    ropeColor: 'red',
    returnFaces: ['north', 'south'],
    staffed: true,
  },

  // South Row (strictly west of ATRIUM_LIFT_B2_CLEAR x0 = 13.5, facing North -Z)
  {
    id: 'izumo',
    name: 'うなぎ 串焼き いづも',
    sub: 'UNAGI KUSHIYAKI IZUMO',
    category: 'うなぎ・串焼き',
    x0: -15.0,
    x1: -6.0,
    z0: -70.6,
    z1: -64.1,
    yaw: pi,
    style: 'izakayaNoren',
    dish: 'grill',
    accent: '#30241c',
    norenColor: 0x3b2a1e,
    ropeColor: 'red',
    returnFaces: ['west'],
  },
  {
    id: 'fujiko',
    name: '魚屋スタンドふじ子',
    sub: 'SAKANAYA STAND FUJIKO',
    category: '海鮮・魚介酒場',
    x0: -6.0,
    x1: 3.2,
    z0: -70.6,
    z1: -64.1,
    yaw: pi,
    style: 'izakayaNoren',
    dish: 'fish',
    accent: '#1b3854',
    norenColor: 0x1d3c5c,
    ropeColor: 'blue',
    staffed: true,
  },
  {
    id: 'rantei',
    name: 'チャイニーズ ビストロ 蘭亭',
    sub: 'CHINESE BISTRO RANTEI',
    category: '創作中華・点心',
    x0: 3.2,
    x1: 12.2,
    z0: -70.6,
    z1: -64.1,
    yaw: pi,
    style: 'asianBistro',
    dish: 'dumplings',
    accent: '#7a1f1b',
    ropeColor: 'red',
  },

  // ---- East Narrow Alley (x ∈ [24, 118], z ∈ [-96, -72]): 16 tenants ----
  // North Row (west -> east, facing South +Z, collision front at z = -89.4)
  {
    id: 'matsuba',
    name: '松葉',
    sub: 'KUSHIKATSU MATSUBA',
    category: '串かつ・大阪名物',
    x0: 24.0,
    x1: 36.5,
    z0: -95.9,
    z1: -89.4,
    yaw: 0,
    style: 'matsuba',
    dish: 'fried',
    accent: '#1b3423',
    norenColor: 0x183020,
    ropeColor: 'red',
    staffed: true,
  },
  {
    id: 'gaudente',
    name: 'オステリア・ガウダンテ',
    sub: 'OSTERIA GAUDENTE',
    category: 'イタリアン・ワイン',
    x0: 36.5,
    x1: 49.5,
    z0: -95.9,
    z1: -89.4,
    yaw: 0,
    style: 'bistroWine',
    dish: 'drinks',
    accent: '#5c2820',
    ropeColor: 'blue',
  },
  {
    id: 'hoshuku',
    name: '梅田麹室 豊祝',
    sub: 'UMEDA KOJIMURO HOSHUKU',
    category: '日本酒・蔵元直営バル',
    x0: 49.5,
    x1: 62.5,
    z0: -95.9,
    z1: -89.4,
    yaw: 0,
    style: 'izakayaNoren',
    dish: 'drinks',
    accent: '#2c303a',
    norenColor: 0xf0e4ca,
    ropeColor: 'blue',
    staffed: true,
  },
  {
    id: 'kyuyamu',
    name: '旧ヤム鐵道',
    sub: 'KYU-YAMU TETSUDO',
    category: 'スパイスカレー・食堂車',
    x0: 62.5,
    x1: 75.5,
    z0: -95.9,
    z1: -89.4,
    yaw: 0,
    style: 'retroTrain',
    dish: 'curry',
    accent: '#243a2d',
    ropeColor: 'red',
    staffed: true,
  },
  {
    id: 'hibiHarebare',
    name: '鮨ト酒 日々晴々',
    sub: 'SUSHI TO SAKE HIBI HAREBARE',
    category: '鮨・和食酒場',
    x0: 75.5,
    x1: 89.0,
    z0: -95.9,
    z1: -89.4,
    yaw: 0,
    style: 'sushiBar',
    dish: 'fish',
    accent: '#223244',
    norenColor: 0xf4ead4,
    ropeColor: 'blue',
    staffed: true,
  },
  {
    id: 'gyokuro',
    name: 'ハモネリアベジョータ ギョクロ',
    sub: 'JAMONERIA BELLOTA GYOKURO',
    category: 'スペインバル・生ハム',
    x0: 89.0,
    x1: 102.5,
    z0: -95.9,
    z1: -89.4,
    yaw: 0,
    style: 'bistroWine',
    dish: 'drinks',
    accent: '#4a1d1f',
    ropeColor: 'blue',
  },
  {
    id: 'kohaku',
    name: 'フレンチおでん「赤白」コウハク',
    sub: 'BIENVENU EN KOHAKU · LE VIN',
    category: 'フレンチおでん・ワイン',
    x0: 102.5,
    x1: 118.0,
    z0: -95.9,
    z1: -89.4,
    yaw: 0,
    style: 'kohaku',
    dish: 'drinks',
    accent: '#141926',
    ropeColor: 'blue',
    staffed: true,
  },

  // South Row (west -> east, facing North -Z, collision front at z = -79.6, strictly east of x = 24.5)
  {
    id: 'craftBeerMarket',
    name: 'クラフトビア マーケット',
    sub: 'CRAFT BEER MARKET',
    category: 'クラフトビール・パブ',
    x0: 24.6,
    x1: 35.5,
    z0: -79.6,
    z1: -72.1,
    yaw: pi,
    style: 'craftBeer',
    dish: 'drinks',
    accent: '#2a3332',
    ropeColor: 'red',
    staffed: true,
  },
  {
    id: 'kagari',
    name: '銀座 篝',
    sub: 'GINZA KAGARI',
    category: '鶏白湯SOBA・ラーメン',
    x0: 35.5,
    x1: 45.0,
    z0: -79.6,
    z1: -72.1,
    yaw: pi,
    style: 'ramenHinoki',
    dish: 'noodles',
    accent: '#46382c',
    norenColor: 0xf4ecd8,
    ropeColor: 'red',
    staffed: true,
  },
  {
    id: 'krungTep',
    name: 'クンテープ',
    sub: 'THAI RESTAURANT KRUNG TEP',
    category: 'タイ国政府認定レストラン',
    x0: 45.0,
    x1: 54.5,
    z0: -79.6,
    z1: -72.1,
    yaw: pi,
    style: 'asianBistro',
    dish: 'curry',
    accent: '#1f4f3e',
    ropeColor: 'red',
  },
  {
    id: 'honmachiTen',
    name: '本町製麺所 天',
    sub: 'HONMACHI SEIMENSHO TEN',
    category: '自家製麺うどん・天ぷら',
    x0: 54.5,
    x1: 64.0,
    z0: -79.6,
    z1: -72.1,
    yaw: pi,
    style: 'ramenHinoki',
    dish: 'noodles',
    accent: '#3e2d20',
    norenColor: 0x263242,
    ropeColor: 'blue',
  },
  {
    id: 'tamachan',
    name: 'お好み たまちゃん',
    sub: 'OKONOMI TAMACHAN',
    category: 'お好み焼き・鉄板焼',
    x0: 64.0,
    x1: 73.5,
    z0: -79.6,
    z1: -72.1,
    yaw: pi,
    style: 'izakayaNoren',
    dish: 'grill',
    accent: '#6b291d',
    norenColor: 0x8d2b1d,
    ropeColor: 'red',
    staffed: true,
  },
  {
    id: 'utchan',
    name: 'もつ焼 ウッチャン',
    sub: 'MOTSUYAKI UTCHAN',
    category: 'もつ焼・大衆酒場',
    x0: 73.5,
    x1: 83.0,
    z0: -79.6,
    z1: -72.1,
    yaw: pi,
    style: 'izakayaNoren',
    dish: 'grill',
    accent: '#38241d',
    norenColor: 0x292522,
    ropeColor: 'red',
  },
  {
    id: 'dins',
    name: "羽根つき焼小籠包 鼎's",
    sub: "DIN'S XIAOLONGBAO",
    category: '羽根つき焼小籠包・台湾点心',
    x0: 83.0,
    x1: 92.5,
    z0: -79.6,
    z1: -72.1,
    yaw: pi,
    style: 'asianBistro',
    dish: 'dumplings',
    accent: '#8c221b',
    ropeColor: 'red',
  },
  // x ∈ [92.5, 97.5] is the East Alley Smoking Room alcove (below)
  {
    id: 'jinruiMinaMenrui',
    name: '人類みな麺類 Premium',
    sub: 'JINRUI MINA MENRUI PREMIUM',
    category: '醤油ラーメン・名店',
    x0: 97.5,
    x1: 108.0,
    z0: -79.6,
    z1: -72.1,
    yaw: pi,
    style: 'ramenModern',
    dish: 'noodles',
    accent: '#1a1b1f',
    ropeColor: 'red',
    staffed: true,
  },
  {
    id: 'ebisu',
    name: '宮崎酒場 ゑびす',
    sub: 'MIYAZAKI SAKABA EBISU',
    category: '宮崎郷土料理・焼酎酒場',
    x0: 108.0,
    x1: 118.0,
    z0: -79.6,
    z1: -72.1,
    yaw: pi,
    style: 'ebisu',
    dish: 'grill',
    accent: '#1e2c42',
    norenColor: 0x1d2d45,
    ropeColor: 'red',
    staffed: true,
  },
] as const

// 3. Service alcoves (Smoking Rooms, Restrooms, East Directory/Kiosk Niche)
// All positioned strictly outside ATRIUM_LIFT_B2_CLEAR and CARILLON_LIFT_B2_CLEAR.
export const lucuaBarchicaAlcoves: readonly BarchicaAlcove[] = [
  {
    id: 'wideSmoking',
    kind: 'smoking',
    x0: 10.4,
    x1: 13.4,
    z0: -103.9,
    z1: -98.0,
    yaw: 0,
    jp: '喫煙室',
    en: 'SMOKING ROOM',
  },
  {
    id: 'wideRestroom',
    kind: 'restroom',
    x0: 13.4,
    x1: 23.9,
    z0: -103.9,
    z1: -98.0,
    yaw: 0,
    jp: 'お手洗',
    en: 'RESTROOMS',
  },
  {
    id: 'alleySmoking',
    kind: 'smoking',
    x0: 92.5,
    x1: 97.5,
    z0: -79.6,
    z1: -72.1,
    yaw: pi,
    jp: '喫煙室',
    en: 'SMOKING ROOM',
  },
  {
    id: 'eastGuideNiche',
    kind: 'guide',
    x0: 118.0,
    x1: 125.9,
    z0: -95.9,
    z1: -89.4,
    yaw: 0,
    jp: 'バルチカ フロアガイド',
    en: 'LUCUA BARCHICA DIRECTORY',
  },
] as const

// Register collision blocks for all 26 shops + 4 service alcoves (height 4.25 m)
for (const s of lucuaBarchicaShops) {
  g.block(Y, (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.x1 - s.x0, s.z1 - s.z0, 0, 4.25)
}
for (const a of lucuaBarchicaAlcoves) {
  g.block(Y, (a.x0 + a.x1) / 2, (a.z0 + a.z1) / 2, a.x1 - a.x0, a.z1 - a.z0, 0, 4.25)
}

// Guard check at module load: assert no Barchica fixture intrudes on lift clear boxes
function overlapsBox(
  a: { x0: number; x1: number; z0: number; z1: number },
  b: { x0: number; x1: number; z0: number; z1: number },
) {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0
}
for (const f of lucuaBarchicaPlan.fixtures) {
  if (overlapsBox(f, ATRIUM_LIFT_B2_CLEAR)) {
    throw Error(`Barchica fixture overlaps ATRIUM_LIFT_B2_CLEAR: ${JSON.stringify(f)}`)
  }
  if (overlapsBox(f, CARILLON_LIFT_B2_CLEAR)) {
    throw Error(`Barchica fixture overlaps CARILLON_LIFT_B2_CLEAR: ${JSON.stringify(f)}`)
  }
}

// 4. Searchable B2 destination pins (unique IDs, rich bilingual + Japanese copy)
g.pin(
  Y,
  13.4,
  -84.5,
  'lucuaBarchica',
  'mall',
  'LUCUA バルチカ美食街',
  'LUCUA Barchica',
  'ルクア B2F バルチカ',
  '大阪站北门大厦 LUCUA 地下二层的横丁风情美食酒馆街，汇集德田酒店、烤肉万野、炭火烧鸟权兵卫、法式关东煮赤白等 26 家大阪人气居酒屋与餐厅。',
  'Lively Osaka-style yokocho dining and bar street on LUCUA B2F featuring 26 restaurants and izakayas including Tokuda Saketen, Yakiniku Manno, Gonbe, and French Oden Kohaku.',
)
g.pin(
  Y,
  108.0,
  -84.5,
  'lucuaBarchicaEast',
  'mall',
  'バルチカ东小巷 · 赤白',
  'Barchica East Alley',
  'バルチカ東小路・フレンチおでん赤白',
  'バルチカ东侧的微醺美食小巷，聚集法式关东煮「赤白」コウハク、人类皆面类 Premium、宫崎酒场ゑびす、松叶串炸与银座篝等名店，东端可乘御堂筋侧电梯直通 B1 与御堂筋线。',
  'Intimate east dining alley of LUCUA Barchica lined with French Oden Kohaku, Jinrui Mina Menrui Premium, Miyazaki Sakaba Ebisu, Matsuba, and Ginza Kagari, leading to the Midosuji-side lift.',
)

export const lucuaBarchicaPlaces: Place[] = lucuaBarchicaPlan.pins

// 5. Counter & kitchen staff positioned behind recessed shop bars
export const lucuaBarchicaStaff: (Spawn & { role: 'food' })[] = []
for (const s of lucuaBarchicaShops) {
  if (!s.staffed) continue
  const cx = (s.x0 + s.x1) / 2
  const cz = (s.z0 + s.z1) / 2
  const halfDepth = Math.abs(Math.sin(s.yaw)) > 0.5 ? (s.x1 - s.x0) / 2 : (s.z1 - s.z0) / 2
  const [fx, fz] = localPoint(cx, cz, s.yaw, 0, halfDepth)
  const [sx, sz] = localPoint(fx, fz, s.yaw, 0, -1.82)
  lucuaBarchicaStaff.push({ x: sx, y: Y, z: sz, yaw: s.yaw, role: 'food' })
}

// 6. Queueing & browsing evening diners on verified obstacle-free walkable floor
// (all ≥ 0.7 m outside shop collision fronts, ≥ 2.4 m clear of escalators & lifts)
export const lucuaBarchicaMeetingPoints: Spawn[] = [
  // Wide Section queues (Tokuda Saketen, Yakiniku Toraji, Yamachan, Manno, Fujiko, Gonbe)
  { x: -11.2, y: Y, z: -96.8, yaw: pi },
  { x: -3.2, y: Y, z: -96.8, yaw: pi },
  { x: -1.6, y: Y, z: -96.8, yaw: pi },
  { x: -5.2, y: Y, z: -91.8, yaw: 0 },
  { x: -3.6, y: Y, z: -78.6, yaw: pi },
  { x: 10.4, y: Y, z: -86.6, yaw: -halfPi },
  { x: 10.4, y: Y, z: -84.2, yaw: -halfPi },
  { x: 16.8, y: Y, z: -93.6, yaw: halfPi },
  { x: -2.0, y: Y, z: -71.4, yaw: 0 },
  { x: 0.4, y: Y, z: -71.4, yaw: 0 },
  // East Narrow Alley queues (Matsuba, Craft Beer Market, Kagari, Kyu-Yamu, Kohaku, Jinrui, Ebisu)
  { x: 29.0, y: Y, z: -88.7, yaw: pi },
  { x: 31.2, y: Y, z: -88.7, yaw: pi },
  { x: 29.5, y: Y, z: -80.3, yaw: 0 },
  { x: 31.4, y: Y, z: -80.3, yaw: 0 },
  { x: 39.8, y: Y, z: -80.3, yaw: 0 },
  { x: 41.4, y: Y, z: -80.3, yaw: 0 },
  { x: 68.5, y: Y, z: -88.7, yaw: pi },
  { x: 82.0, y: Y, z: -88.7, yaw: pi },
  { x: 106.5, y: Y, z: -88.7, yaw: pi },
  { x: 109.2, y: Y, z: -88.7, yaw: pi },
  { x: 112.4, y: Y, z: -88.7, yaw: pi },
  { x: 101.8, y: Y, z: -80.3, yaw: 0 },
  { x: 103.6, y: Y, z: -80.3, yaw: 0 },
  { x: 112.5, y: Y, z: -80.3, yaw: 0 },
  { x: 114.2, y: Y, z: -80.3, yaw: 0 },
]

// 7. Continuous evening crowd lanes (clear of islands, escalators, and both lifts)
g.lane(Y, -14.5, -94.3, 14.5, -94.3, 10)
g.lane(Y, -14.5, -75.0, 11.5, -75.0, 8)
g.lane(Y, -13.0, -95.0, -13.0, -74.0, 8)
g.lane(Y, 12.2, -95.0, 12.2, -74.0, 8)
g.lane(Y, 13.0, -84.5, 30.5, -84.5, 8)
g.lane(Y, 26.0, -87.8, 116.0, -87.8, 18)
g.lane(Y, 26.0, -81.2, 116.0, -81.2, 18)
g.lane(Y, 50.0, -84.5, 79.0, -84.5, 10)
g.lane(Y, 99.0, -84.5, 120.0, -84.5, 10)
g.lane(Y, 119.6, -86.5, 119.6, -73.0, 6)
