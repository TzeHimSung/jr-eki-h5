import { footprint, type Place, type Point, type Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import {
  HANKYU_10F_Y,
  hankyuLocal,
  hankyuSite,
  hankyuUpperOutlineUV,
} from './hankyuUpperLinks.ts'

// ============================================================================
// Hankyu Department Store Umeda Main Store 10F (y = 39, style: 'gallery')
// Verified 2026-12-15 layout & tenants:
//   - North & East: うめだスーク (Umeda SOUQ) — SPECIALTY COFFEE UNIR,
//     伊東屋 (ITOYA 2025-10 wood-framed stationery flagship), フェイラー,
//     阪急ハロードッグ, 楽歩堂, スークパーク, スークイベント 1/2/3,
//     アッツ&クロニクル, テディベアーズクラブ, コッカ, ホビーラホビーレ,
//     セッセ・ミシン (SESSE), M.&キョウコ
//   - Northwest: ギフトサロン (Gift Salon), 阪急友の会・ペルソナカード
//   - Northeast: 補聴器・仏壇・東北お手洗い alcove
//   - South: HANKYU BEAUTY MAISON (2026-11-11 grand renovation) —
//     クレ・ド・ポー ボーテ, エスティ ローダー, コスメデコルテ, シャネル,
//     ラ・メール, ランコム, アルビオン, ラ・プレリー, シスレー, ミキモト,
//     ポーラ (POLA), SUQQU, リファ (ReFa), ゲラン (GUERLAIN), 御堂筋側お手洗い
//   - Southeast: クリスタルサロン (会員専用 — solid closed members-only wing)
//
// Shared vertical links (Grand Staircase, 2 paired escalators, 2 plum guide
// pillars, and hankyuDeptLift) are registered centrally by hankyuUpperLinksPlan
// and deptStoreLiftLayout.ts. Stage 2 tools.ts automatically cuts the central
// HANKYU_ATRIUM_VOID and escalator wells from the 10F slab.
// ============================================================================

export type Hankyu10fBoothStyle =
  | 'itoya'
  | 'coffee'
  | 'woodGable'
  | 'souqBooth'
  | 'giftSalon'
  | 'beautyMarble'
  | 'beautyDark'
  | 'restroom'
  | 'bench'

export type Hankyu10fBooth = {
  readonly id: string
  readonly zone: 'souq' | 'gift' | 'beauty' | 'service'
  readonly jp: string
  readonly en: string
  readonly sub: string
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly angle: number
  readonly height: number
  readonly face: 'N' | 'S' | 'E' | 'W'
  readonly style: Hankyu10fBoothStyle
  readonly bg: string
  readonly fg: string
  readonly accent: string
}

// Exact alignment along north sloped outer edge V0 [-69, 38] -> V14 [1, -7.2]
const NORTH_EDGE_DU = 70.0
const NORTH_EDGE_DV = -45.2
const NORTH_EDGE_LEN = Math.hypot(NORTH_EDGE_DU, NORTH_EDGE_DV)
const NORTH_TX = NORTH_EDGE_DU / NORTH_EDGE_LEN // +0.84008
const NORTH_TZ = NORTH_EDGE_DV / NORTH_EDGE_LEN // -0.54245
const NORTH_NX = -NORTH_TZ // +0.54245 (inward into floor)
const NORTH_NZ = NORTH_TX // +0.84008 (inward into floor)

export const HANKYU_10F_NORTH_ANGLE = Math.atan2(-NORTH_EDGE_DV, NORTH_EDGE_DU) // +0.57343 rad

export function northRowUV(s: number, inward: number): readonly [u: number, v: number] {
  return [
    -69.0 + s * NORTH_TX + inward * NORTH_NX,
    38.0 + s * NORTH_TZ + inward * NORTH_NZ,
  ]
}

function northBooth(
  id: string,
  zone: Hankyu10fBooth['zone'],
  jp: string,
  en: string,
  sub: string,
  s0: number,
  s1: number,
  inward0: number,
  inward1: number,
  height: number,
  style: Hankyu10fBoothStyle,
  bg: string,
  fg: string,
  accent: string,
): Hankyu10fBooth {
  const [u, v] = northRowUV((s0 + s1) / 2, (inward0 + inward1) / 2)
  return {
    id,
    zone,
    jp,
    en,
    sub,
    u,
    v,
    w: s1 - s0,
    d: inward1 - inward0,
    angle: HANKYU_10F_NORTH_ANGLE,
    height,
    face: 'S',
    style,
    bg,
    fg,
    accent,
  }
}

function axisBooth(
  id: string,
  zone: Hankyu10fBooth['zone'],
  jp: string,
  en: string,
  sub: string,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  height: number,
  face: Hankyu10fBooth['face'],
  style: Hankyu10fBoothStyle,
  bg: string,
  fg: string,
  accent: string,
): Hankyu10fBooth {
  return {
    id,
    zone,
    jp,
    en,
    sub,
    u: (u0 + u1) / 2,
    v: (v0 + v1) / 2,
    w: u1 - u0,
    d: v1 - v0,
    angle: 0,
    height,
    face,
    style,
    bg,
    fg,
    accent,
  }
}

// Closed SE Members-Only Crystal Salon (クリスタルサロン・会員専用) solid boundary polygon
// Strictly inset inside V11..V7 SE wing; west facade sits at u = 11.8 behind CHANEL/LA MER/LANCOME.
export const HANKYU_CRYSTAL_SALON_UV: readonly Point[] = [
  [11.8, 94.2],
  [44.0, 94.2],
  [44.0, 98.4],
  [37.1, 137.7],
  [30.8, 143.5],
  [13.0, 146.0],
  [11.8, 146.0],
]

export const hankyu10fBooths: readonly Hankyu10fBooth[] = [
  // ---- 1. North Diagonal Wall Row (Gift Salon, Tomonokai, Itoya North, Hello Dog, Rakuhodou) ----
  northBooth(
    'giftSalonNorth',
    'gift',
    'ギフトサロン・商品券',
    'GIFT SALON & CERTIFICATES',
    'GIFT CONSULTING · ENVELOPES',
    6.5,
    18.0,
    0.7,
    7.3,
    3.85,
    'giftSalon',
    '#2f4b52',
    '#faf6ee',
    '#d8bc86',
  ),
  northBooth(
    'tomonokai',
    'gift',
    '阪急友の会・ペルソナカード',
    'HANKYU TOMONOKAI · PERSONA',
    'MEMBERSHIP & CARD COUNTER',
    19.0,
    33.5,
    0.7,
    7.3,
    3.85,
    'giftSalon',
    '#344c44',
    '#faf6ee',
    '#d5ba84',
  ),
  northBooth(
    'itoyaNorth',
    'souq',
    '伊東屋  ROMEO・高級筆記具',
    'ITOYA FINE PENS & PAPER',
    'FOUNTAIN PENS · STAMP · PAPER',
    34.5,
    49.5,
    0.7,
    7.3,
    3.9,
    'itoya',
    '#232120',
    '#ffffff',
    '#d4a85c',
  ),
  northBooth(
    'helloDog',
    'souq',
    '阪急ハロードッグ',
    'HANKYU HELLO DOG',
    'PET BOUTIQUE & ACCESSORIES',
    50.5,
    62.5,
    0.7,
    7.3,
    3.75,
    'woodGable',
    '#5c4433',
    '#fff8ec',
    '#deb978',
  ),
  northBooth(
    'rakuhodou',
    'souq',
    '楽歩堂',
    'RAKUHODOU',
    'COMFORT FOOTWEAR STUDIO',
    63.5,
    73.5,
    0.7,
    7.3,
    3.75,
    'woodGable',
    '#4c3c31',
    '#fff8ec',
    '#d2b075',
  ),

  // ---- 2. Northwest Gift Salon West Counter & FEILER Boutique (north of JR Lift Lobby) ----
  axisBooth(
    'giftSalonWest',
    'gift',
    'ギフトサロン・贈答品',
    'GIFT SALON · CONCIERGE',
    'FORMAL GIFTS & WRAPPING',
    -63.2,
    -57.8,
    43.5,
    52.8,
    3.85,
    'E',
    'giftSalon',
    '#304d54',
    '#faf6ee',
    '#d9be88',
  ),
  axisBooth(
    'feiler',
    'souq',
    'フェイラー',
    'FEILER',
    'GERMAN CHENILLE TEXTILES',
    -53.2,
    -45.2,
    42.0,
    49.0,
    3.6,
    'E',
    'souqBooth',
    '#382f3b',
    '#faf5ef',
    '#d9b583',
  ),

  // ---- 3. North-Central Umeda SOUQ Flagships (directly north of Grand Staircase top landing) ----
  axisBooth(
    'unirCoffee',
    'souq',
    'スペシャルティコーヒー ウニール',
    'SPECIALTY COFFEE UNIR',
    'ESPRESSO · POUR OVER STAND',
    -29.2,
    -22.2,
    26.2,
    31.4,
    3.55,
    'S',
    'coffee',
    '#2a221d',
    '#fff8ec',
    '#d4a054',
  ),
  axisBooth(
    'itoyaMain',
    'souq',
    '伊東屋',
    'ITOYA UMEDA FLAGSHIP',
    'STATIONERY · WRITING · CRAFT',
    -19.0,
    -9.6,
    20.2,
    31.4,
    3.9,
    'S',
    'itoya',
    '#1f1e1d',
    '#ffffff',
    '#d9b066',
  ),
  axisBooth(
    'souqParkWest',
    'souq',
    'スークパーク',
    'SOUQ PARK',
    'CREATORS POP-UP & WORKSHOPS',
    -5.4,
    -0.4,
    15.5,
    29.8,
    3.65,
    'W',
    'woodGable',
    '#664c36',
    '#fff8ee',
    '#e0ba78',
  ),
  axisBooth(
    'souqParkEast',
    'souq',
    'スークパーク ギャラリー',
    'SOUQ PARK GALLERY',
    'HANDMADE GOODS & SEASONAL FAIR',
    2.6,
    6.4,
    11.0,
    29.8,
    3.85,
    'W',
    'woodGable',
    '#524034',
    '#fff8ee',
    '#d8b474',
  ),
  axisBooth(
    'neRestroom',
    'service',
    '東北お手洗い・補聴器・仏具',
    'NE RESTROOMS · HEARING AIDS',
    'ACCESSIBLE RESTROOMS',
    1.2,
    6.4,
    -5.6,
    5.2,
    4.25,
    'W',
    'restroom',
    '#4a433d',
    '#faf6ee',
    '#cfb688',
  ),

  // ---- 4. East Concourse Corridor — Umeda SOUQ Craft & Sewing Village ----
  axisBooth(
    'souqEvent1',
    'souq',
    'スークイベント 1',
    'SOUQ EVENT 1',
    'ARTISAN POP-UP MARKET',
    0.8,
    6.4,
    34.5,
    42.5,
    3.75,
    'W',
    'woodGable',
    '#5a4536',
    '#fff8ee',
    '#dbb572',
  ),
  axisBooth(
    'atsChronicle',
    'souq',
    'アッツ&クロニクル',
    "AT'S & CHRONICLE",
    'ANTIQUE FURNITURE & DECOR',
    0.8,
    6.4,
    42.5,
    52.0,
    3.75,
    'W',
    'souqBooth',
    '#3b312a',
    '#faf4ea',
    '#cfa86c',
  ),
  axisBooth(
    'souqEvent3',
    'souq',
    'スークイベント 3',
    'SOUQ EVENT 3',
    'CRAFT STUDIO & EXHIBITION',
    0.8,
    6.4,
    52.0,
    59.5,
    3.75,
    'W',
    'woodGable',
    '#5e4b3c',
    '#fff8ee',
    '#dcb776',
  ),
  axisBooth(
    'teddyBears',
    'souq',
    'テディベアーズクラブ',
    "TEDDY BEAR'S CLUB",
    'COLLECTIBLE PLUSH & GIFTS',
    0.8,
    6.4,
    61.5,
    68.5,
    3.75,
    'W',
    'souqBooth',
    '#693b32',
    '#fff7ee',
    '#e3bd7d',
  ),
  axisBooth(
    'cocca',
    'souq',
    'コッカ',
    'COCCA',
    'JAPANESE TEXTILES & FABRICS',
    0.8,
    6.4,
    68.5,
    76.5,
    3.75,
    'W',
    'woodGable',
    '#344f5c',
    '#faf7f0',
    '#d8b87b',
  ),
  axisBooth(
    'hobbyraHobbyre',
    'souq',
    'ホビーラホビーレ',
    'HOBBYRA HOBBYRE',
    'NEEDLEWORK · KNITTING · QUILT',
    0.8,
    6.4,
    76.5,
    86.5,
    3.75,
    'W',
    'woodGable',
    '#6e4950',
    '#fff8f2',
    '#e4c490',
  ),
  // East Central Craft Island (4.6 m clear from atrium void, 3.2 m east craft lane)
  axisBooth(
    'souqEvent2',
    'souq',
    'スークイベント 2',
    'SOUQ EVENT 2',
    'SEASONAL CREATORS SHOWCASE',
    -6.4,
    -2.4,
    56.5,
    64.0,
    3.6,
    'W',
    'woodGable',
    '#594435',
    '#fff8ee',
    '#ddb97a',
  ),
  axisBooth(
    'sesse',
    'souq',
    'セッセ・ミシン',
    'SESSE SEWING MACHINE',
    'SEWING · EMBROIDERY · WORKSHOP',
    -6.4,
    -2.4,
    64.0,
    75.0,
    3.6,
    'W',
    'woodGable',
    '#465445',
    '#faf8f0',
    '#d9bd82',
  ),
  axisBooth(
    'mKyoko',
    'souq',
    'M.&キョウコ',
    'M.&KYOKO',
    'ARTISAN KNITWEAR & YARN',
    -6.4,
    -2.4,
    75.0,
    84.5,
    3.6,
    'W',
    'souqBooth',
    '#4a3a46',
    '#faf5f0',
    '#d6b482',
  ),

  // ---- 5. South Wing — HANKYU BEAUTY MAISON (2026-11-11 Grand Renovation) ----
  // Atrium-South Prestige Beauty Row (6.0 m clear south of atrium void v = 86)
  axisBooth(
    'cosmeDecorte',
    'beauty',
    'コスメデコルテ',
    'COSME DECORTE',
    'SKINCARE · FRAGRANCE',
    -18.2,
    -11.4,
    92.0,
    96.8,
    3.65,
    'N',
    'beautyDark',
    '#1f1d1f',
    '#faf5ec',
    '#d4b882',
  ),
  axisBooth(
    'esteeLauder',
    'beauty',
    'エスティ ローダー',
    'ESTEE LAUDER',
    'ADVANCED SKINCARE & MAKEUP',
    -11.4,
    -4.6,
    92.0,
    96.8,
    3.65,
    'N',
    'beautyMarble',
    '#1c2a42',
    '#faf7f0',
    '#d6b87d',
  ),
  axisBooth(
    'cleDePeau',
    'beauty',
    'クレ・ド・ポー ボーテ',
    'CLE DE PEAU BEAUTE',
    'RADIANCE SKINCARE & COUTURE',
    -4.6,
    3.2,
    92.0,
    96.8,
    3.65,
    'N',
    'beautyDark',
    '#1b1e29',
    '#faf6ec',
    '#dfb973',
  ),

  // Beauty Maison Central-West Island
  axisBooth(
    'pola',
    'beauty',
    'ポーラ',
    'POLA',
    'B.A SKINCARE & BEAUTY CARE',
    -18.2,
    -13.5,
    102.0,
    108.2,
    3.55,
    'N',
    'beautyMarble',
    '#f5f2ec',
    '#23201e',
    '#c9a96e',
  ),
  axisBooth(
    'suqqu',
    'beauty',
    'スック',
    'SUQQU',
    'JAPANESE COLOR & COMPLEXION',
    -13.5,
    -8.8,
    102.0,
    108.2,
    3.55,
    'E',
    'beautyDark',
    '#1b191a',
    '#f9f4eb',
    '#d1b178',
  ),
  axisBooth(
    'fasAcseine',
    'beauty',
    'ファス・アクセーヌ',
    'FAS · ACSEINE',
    'FERMENTED & SENSITIVE CARE',
    -18.2,
    -13.5,
    108.2,
    114.5,
    3.55,
    'S',
    'beautyMarble',
    '#f4f0e8',
    '#292522',
    '#c4a672',
  ),
  axisBooth(
    'covermark',
    'beauty',
    'カバーマーク',
    'COVERMARK',
    'FOUNDATION & BASE MAKEUP',
    -13.5,
    -8.8,
    108.2,
    114.5,
    3.55,
    'S',
    'beautyMarble',
    '#f6f2eb',
    '#252220',
    '#c7a974',
  ),

  // Beauty Maison Central-East Island
  axisBooth(
    'albion',
    'beauty',
    'アルビオン',
    'ALBION',
    'EMULSION & EXCIA SALON',
    -4.6,
    -0.7,
    102.0,
    108.2,
    3.55,
    'W',
    'beautyMarble',
    '#f6f3ee',
    '#22201e',
    '#c8ab74',
  ),
  axisBooth(
    'laPrairie',
    'beauty',
    'ラ・プレリー',
    'LA PRAIRIE',
    'SWISS CELLULAR LUXURY',
    -0.7,
    3.2,
    102.0,
    108.2,
    3.55,
    'E',
    'beautyDark',
    '#20252e',
    '#f6f7fa',
    '#c9d0dc',
  ),
  axisBooth(
    'mikimoto',
    'beauty',
    'ミキモト ビューティー',
    'MIKIMOTO BEAUTY',
    'PEARL ESSENCE SKINCARE',
    -4.6,
    -0.7,
    108.2,
    114.5,
    3.55,
    'S',
    'beautyMarble',
    '#f5f2eb',
    '#262321',
    '#d0b37d',
  ),
  axisBooth(
    'sisley',
    'beauty',
    'シスレー',
    'SISLEY PARIS',
    'PHYTO-COSMETOLOGY · PARIS',
    -0.7,
    3.2,
    108.2,
    114.5,
    3.55,
    'S',
    'beautyMarble',
    '#f4f0e8',
    '#232120',
    '#c8a66a',
  ),

  // Beauty Maison East Prestige Wall (flush against closed Crystal Salon wall u = 11.8)
  axisBooth(
    'chanel',
    'beauty',
    'シャネル',
    'CHANEL',
    'FRAGRANCE & BEAUTY BOUTIQUE',
    7.4,
    11.8,
    95.0,
    107.0,
    3.95,
    'W',
    'beautyDark',
    '#161618',
    '#ffffff',
    '#d9c192',
  ),
  axisBooth(
    'laMer',
    'beauty',
    'ラ・メール',
    'LA MER',
    'MIRACLE BROTH LUXURY CARE',
    7.4,
    11.8,
    107.0,
    119.0,
    3.95,
    'W',
    'beautyMarble',
    '#f2f4f0',
    '#1d2a24',
    '#b8a376',
  ),
  axisBooth(
    'lancome',
    'beauty',
    'ランコム',
    'LANCOME',
    'PARIS SKINCARE & PERFUME',
    7.4,
    11.8,
    119.0,
    131.0,
    3.95,
    'W',
    'beautyDark',
    '#1c191e',
    '#faf5ee',
    '#deb878',
  ),

  // Beauty Maison South Island
  axisBooth(
    'refa',
    'beauty',
    'リファ・ヤーマン',
    'ReFa · YA-MAN',
    'BEAUTY DEVICES & HAIR TECH',
    -18.2,
    -8.8,
    120.5,
    127.5,
    3.55,
    'N',
    'beautyMarble',
    '#f4f2ef',
    '#202226',
    '#c7ae7c',
  ),
  axisBooth(
    'guerlain',
    'beauty',
    'ゲラン・ヘレナ ルビンスタイン',
    'GUERLAIN · HELENA RUBINSTEIN',
    'HAUTE PARFUMERIE & SKINCARE',
    -4.6,
    3.2,
    120.5,
    127.5,
    3.55,
    'N',
    'beautyDark',
    '#1e1a18',
    '#fbf4e6',
    '#deb566',
  ),

  // South Midosuji Restrooms & Beauty Lounge Alcove + SW Lounge Bench
  axisBooth(
    'southRestroom',
    'service',
    '御堂筋側 お手洗い・レストスペース',
    'MIDOSUJI RESTROOMS & LOUNGE',
    'POWDER ROOM · REST LOUNGE',
    -10.0,
    4.5,
    135.5,
    146.0,
    4.25,
    'N',
    'restroom',
    '#ece6dc',
    '#2b2622',
    '#c6a874',
  ),
  axisBooth(
    'swBeautyBench',
    'service',
    'ビューティーラウンジ',
    'HANSHIN LOUNGE',
    'REST SEATING',
    -36.5,
    -32.0,
    116.0,
    120.5,
    1.25,
    'E',
    'bench',
    '#f2ede5',
    '#342d28',
    '#c9ae7e',
  ),
] as const

export const hankyu10fSouqPlan = floorplan()
const at10 = hankyu10fSouqPlan.at(hankyuSite)

// 1. Single full 10F floor slab (style: 'gallery'); Stage 2 tools.ts cuts HANKYU_ATRIUM_VOID & escalator wells
at10.polygon(HANKYU_10F_Y, hankyuUpperOutlineUV as Point[], 'gallery')

// 2. Collision blocks matching every 10F booth, counter, restroom alcove & lounge bench
for (const b of hankyu10fBooths) {
  at10.block(HANKYU_10F_Y, b.u, b.v, b.w, b.d, b.angle, b.height)
}

// 3. Solid closed polygon fixture sealing SE members-only クリスタルサロン (non-enterable)
const crystalFixture = footprint(
  HANKYU_10F_Y,
  HANKYU_CRYSTAL_SALON_UV.map(([u, v]) => hankyuLocal(u, v)),
)
crystalFixture.height = 4.78
hankyu10fSouqPlan.fixtures.push(crystalFixture)

// 4. Searchable 10F destination pins (strictly in wide open intersections, EN zero CJK/kana)
at10.pin(
  HANKYU_10F_Y,
  -16.0,
  34.8,
  'hankyuUmedaSouq',
  'mall',
  '阪急 10F 梅田集市',
  'Hankyu 10F Umeda Souq',
  '阪急うめだ本店 10F うめだスーク',
  '阪急百货梅田本店十层围绕祝祭广场四层挑空中庭的手作生活集市，汇集木质装潢的伊东屋文具旗舰店、Unir 精品咖啡、SEWING SESSE 与布艺手作工坊，并可从无框玻璃回廊俯瞰大阶梯与中庭圣诞树。',
  'Tenth-floor craft and lifestyle gallery wrapping the four-story Festival Plaza atrium inside Hankyu Umeda Main Store, featuring the birch-framed Itoya stationery flagship, Specialty Coffee Unir, Sesse sewing workshops, and glass balcony views over the Grand Staircase.',
)

at10.pin(
  HANKYU_10F_Y,
  -6.8,
  117.5,
  'hankyuBeautyMaison',
  'mall',
  '阪急 10F 美妆沙龙',
  'Hankyu Beauty Maison',
  '阪急うめだ本店 10F HANKYU BEAUTY MAISON',
  '位于阪急百货梅田本店十层南区的白大理石与香槟金美妆殿堂，集结肌肤之钥、香奈儿、黛珂、雅诗兰黛、娇兰、兰蔻、SUQQU、POLA 与 ReFa 等旗舰专柜，东邻会员制水晶沙龙。',
  'Luminous white-marble and champagne-gold cosmetics sanctuary occupying the south wing of Hankyu Umeda Main Store 10F, bringing together Cle de Peau Beaute, Chanel, Cosme Decorte, Estee Lauder, Guerlain, Lancome, SUQQU, POLA, and ReFa beside the members-only Crystal Salon.',
)

export const hankyu10fSouqPlaces: readonly Place[] = hankyu10fSouqPlan.pins

// 5. Walkable 10F pedestrian flow lanes (clear of void, escalators, lift lobby, and all booths)
// North atrium overlook balcony & staircase arrival court
at10.lane(HANKYU_10F_Y, -41.0, 34.8, -11.5, 34.8, 12)
// North diagonal boulevard (Gift Salon -> Itoya -> Hello Dog -> SOUQ Park)
{
  const [u0, v0] = northRowUV(10.0, 9.6)
  const [u1, v1] = northRowUV(72.0, 9.6)
  at10.lane(HANKYU_10F_Y, u0, v0, u1, v1, 14)
}
// West atrium overlook gallery (North -> JR Lift Lobby -> West Daylight Gallery -> South)
at10.lane(HANKYU_10F_Y, -41.4, 34.8, -41.4, 54.0, 6)
at10.lane(HANKYU_10F_Y, -43.0, 67.5, -43.0, 90.0, 8)
// East atrium overlook promenade & Concourse craft boulevard
at10.lane(HANKYU_10F_Y, -8.8, 53.5, -8.8, 89.2, 8)
at10.lane(HANKYU_10F_Y, -1.8, 34.5, -1.8, 54.5, 6)
at10.lane(HANKYU_10F_Y, -0.8, 55.5, -0.8, 88.5, 8)
// South atrium overlook balcony
at10.lane(HANKYU_10F_Y, -41.5, 89.0, 4.5, 89.0, 12)
// HANKYU BEAUTY MAISON marble boulevards
at10.lane(HANKYU_10F_Y, -20.6, 99.4, 5.2, 99.4, 10)
at10.lane(HANKYU_10F_Y, -20.6, 117.5, 5.2, 117.5, 12)
at10.lane(HANKYU_10F_Y, -20.6, 131.5, 5.2, 131.5, 8)
at10.lane(HANKYU_10F_Y, -6.7, 99.0, -6.7, 132.0, 10)
at10.lane(HANKYU_10F_Y, 5.3, 95.0, 5.3, 132.0, 8)
at10.lane(HANKYU_10F_Y, -20.8, 91.0, -20.8, 127.0, 8)

// Helper for world-space Spawn at arcade-local (u, v, localYaw)
function spawn10(u: number, v: number, localYaw: number): Spawn {
  const [x, z] = hankyuLocal(u, v)
  return { x, y: HANKYU_10F_Y, z, yaw: hankyuSite.yaw + localYaw }
}

const pi = Math.PI
const halfPi = pi / 2

// 6. Uniformed 10F staff stationed cleanly behind service counters inside booth footprints
export const hankyu10fStaff: readonly (Spawn & { role: 'food' | 'retail' })[] = [
  // SPECIALTY COFFEE UNIR baristas facing south toward Grand Staircase landing
  { ...spawn10(-26.8, 29.8, 0), role: 'food' },
  { ...spawn10(-24.2, 29.8, 0), role: 'food' },
  // ITOYA flagship stationery specialists (main & north salon)
  { ...spawn10(-15.5, 29.8, 0), role: 'retail' },
  { ...spawn10(-12.0, 29.8, 0), role: 'retail' },
  { ...spawn10(...northRowUV(42.0, 5.6), HANKYU_10F_NORTH_ANGLE), role: 'retail' },
  // Gift Salon, Tomonokai, Hello Dog, FEILER, SOUQ Park & East Craft studios
  { ...spawn10(...northRowUV(12.2, 5.6), HANKYU_10F_NORTH_ANGLE), role: 'retail' },
  { ...spawn10(...northRowUV(26.2, 5.6), HANKYU_10F_NORTH_ANGLE), role: 'retail' },
  { ...spawn10(-59.2, 48.0, halfPi), role: 'retail' },
  { ...spawn10(-46.8, 45.5, halfPi), role: 'retail' },
  { ...spawn10(-3.8, 22.5, -halfPi), role: 'retail' },
  { ...spawn10(-4.6, 69.5, -halfPi), role: 'retail' },
  { ...spawn10(2.4, 47.2, -halfPi), role: 'retail' },
  { ...spawn10(2.4, 81.5, -halfPi), role: 'retail' },
  // HANKYU BEAUTY MAISON beauty advisors (Cle de Peau, Cosme Decorte, Estee Lauder, Chanel, La Mer, Lancome, SUQQU, POLA, Guerlain, ReFa)
  { ...spawn10(-14.8, 93.4, pi), role: 'retail' },
  { ...spawn10(-8.0, 93.4, pi), role: 'retail' },
  { ...spawn10(-0.8, 93.4, pi), role: 'retail' },
  { ...spawn10(-15.8, 103.6, pi), role: 'retail' },
  { ...spawn10(-10.4, 105.2, halfPi), role: 'retail' },
  { ...spawn10(-3.0, 105.2, -halfPi), role: 'retail' },
  { ...spawn10(8.8, 101.0, -halfPi), role: 'retail' },
  { ...spawn10(8.8, 113.0, -halfPi), role: 'retail' },
  { ...spawn10(8.8, 125.0, -halfPi), role: 'retail' },
  { ...spawn10(-13.5, 122.0, pi), role: 'retail' },
  { ...spawn10(-0.8, 122.0, pi), role: 'retail' },
]

// 7. Evening 10F visitors admiring Festival Plaza from the glass overlook balconies
//    and browsing Umeda Souq & HANKYU BEAUTY MAISON.
//    Every spawn verified >= 1.4 m outside HANKYU_ATRIUM_VOID_BOX_UV, >= 2.5 m from
//    HANKYU_LIFT_LANDING_UV (-46.11, 61), and >= 1.1 m clear of all booths & ramps.
export const hankyu10fMeetingPoints: readonly Spawn[] = [
  // Looking south over Festival Plaza Christmas tree from North Overlook Balcony (v = 36.2, 1.8 m from void v = 38)
  spawn10(-35.2, 36.2, 0),
  spawn10(-32.4, 36.2, 0),
  spawn10(-17.8, 36.2, 0),
  spawn10(-14.2, 36.2, 0),
  // Looking east over Festival Plaza from West Overlook Balcony (u = -40.8, 1.8 m from void u = -39)
  spawn10(-40.8, 43.0, halfPi),
  spawn10(-40.8, 50.5, halfPi),
  spawn10(-40.8, 70.5, halfPi),
  spawn10(-40.8, 76.5, halfPi),
  spawn10(-40.8, 82.0, halfPi),
  // Looking west over Festival Plaza from East Overlook Balcony (u = -9.2, 1.8 m from void u = -11)
  spawn10(-9.2, 60.0, -halfPi),
  spawn10(-9.2, 68.5, -halfPi),
  spawn10(-9.2, 78.0, -halfPi),
  // Looking north over Festival Plaza from South Overlook Balcony (v = 87.8, 1.8 m from void v = 86)
  spawn10(-34.5, 87.8, pi),
  spawn10(-31.2, 87.8, pi),
  spawn10(-12.6, 87.8, pi),
  // Ordering at SPECIALTY COFFEE UNIR & browsing ITOYA flagship
  spawn10(-27.0, 32.8, pi),
  spawn10(-24.4, 32.8, pi),
  spawn10(-16.2, 32.8, pi),
  spawn10(-12.2, 32.8, pi),
  // Browsing SOUQ Park, SESSE & East Craft booths
  spawn10(-7.0, 22.5, halfPi),
  spawn10(-0.8, 69.5, -halfPi),
  spawn10(-0.8, 80.5, halfPi),
  spawn10(-43.2, 45.5, -halfPi),
  // Consulting at HANKYU BEAUTY MAISON counters
  spawn10(-14.8, 90.4, 0),
  spawn10(-8.0, 90.4, 0),
  spawn10(-0.8, 90.4, 0),
  spawn10(-6.8, 105.2, -halfPi),
  spawn10(5.6, 101.0, halfPi),
  spawn10(5.6, 113.0, halfPi),
  spawn10(5.6, 125.0, halfPi),
  spawn10(-13.5, 118.8, 0),
  spawn10(-0.8, 118.8, 0),
]
