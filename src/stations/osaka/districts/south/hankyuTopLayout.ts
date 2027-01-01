import {
  footprint,
  inRing,
  localPoint,
  orientedRect,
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
  HANKYU_12F_SE_CLOSED_UV,
  HANKYU_13F_INDOOR_OUTLINE,
  HANKYU_13F_INDOOR_OUTLINE_UV,
  HANKYU_ALL_LEVELS,
  HANKYU_ATRIUM_VOID,
  HANKYU_CEIL_SPECS,
  HANKYU_TOP_RAMPS,
  hankyuLocal,
  hankyuSite,
  hankyuUpperOutline,
  hankyuUpperOutlineUV,
  type LocalBox,
} from './hankyuMidCore.ts'

// ============================================================================
// Hankyu Department Store Umeda Main Store — Top Floors (11F, 12F & 13F)
// 2026-12-15 18:18 JST Verified Benchmark
// Pure Node-safe geometry & collision contract (ZERO Three.js / Canvas / DOM).
//
//   - 11F (y = 45, ceilY = 49.80): Baby & Kids Fashion (Kids International
//       Boutiques, KIDS CHARACTERS, Umehan Babies Collection, familiar,
//       BorneLund) + SE Kimono & Yuinou Salon (きもの・結納用品).
//       Open 4-storey atrium overlook around HANKYU_ATRIUM_VOID.
//   - 12F (y = 51, ceilY = 55.10): Shukusai Dining (祝祭ダイニング) — 17+
//       verified operating restaurants (8TH SEA OYSTER, All-Star Dining,
//       Cafe Locanda, Yabusoba, Dotonbori Imai, Seijuro, Ginza Aster,
//       Kishu Yaichi, Hon-Katsuki, Diamond Curry, Gion Yasaka Endo,
//       Din Tai Fung, Grill Capital Toyotei) + walk-in atrium dining seats;
//       SE closed wing sealed along HANKYU_12F_SE_CLOSED_UV.
//   - 13F (y = 56, ceilY = 60.20): U-shaped indoor dining gallery ONLY
//       (HANKYU_13F_INDOOR_OUTLINE_UV) with the 6 verified 2026-12-15
//       operating restaurants (Trattoria Al Pompiere, Oyasai Garden TIERRA,
//       Washo Nikuryori Matsuya, Saikabo, Kyo-Ryori & Unagi Minokichi,
//       Sushi Awabi — strictly excluding closed Chandelier Table),
//       1929 Historic Pine Foundation Piles museum showcase, signed 15F
//       Twin Towers North transfer vestibule, and floor-to-ceiling glass
//       walls framing the winter-closed open-air Rooftop Plaza.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

export const HANKYU_11F_Y = HANKYU_ALL_LEVELS.F11 // 45
export const HANKYU_12F_Y = HANKYU_ALL_LEVELS.F12 // 51
export const HANKYU_13F_Y = HANKYU_ALL_LEVELS.F13 // 56

export type HankyuFace = 'N' | 'S' | 'E' | 'W'
export type HankyuTopStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

export type Hankyu11fBoothStyle =
  | 'kidsLuxury'
  | 'kidsCharacter'
  | 'kidsApparel'
  | 'babySalon'
  | 'toys'
  | 'kimono'
  | 'restroom'

export type Hankyu11fBoothSpec = {
  readonly id: string
  readonly zone: 'intlKids' | 'characters' | 'apparel' | 'baby' | 'kimono' | 'service'
  readonly jp: string
  readonly en: string
  readonly sub: string
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly angle: number
  readonly height: number
  readonly face: HankyuFace
  readonly style: Hankyu11fBoothStyle
  readonly bg: string
  readonly fg: string
  readonly accent: string
}

export type Hankyu12fVenueStyle =
  | 'oyster'
  | 'allStar'
  | 'cafe'
  | 'soba'
  | 'washoku'
  | 'teppan'
  | 'chinese'
  | 'sushi'
  | 'tonkatsu'
  | 'curry'
  | 'tempura'
  | 'dinTaiFung'
  | 'yoshoku'
  | 'restroom'

export type Hankyu12fVenueSpec = {
  readonly id: string
  readonly jp: string
  readonly en: string
  readonly sub: string
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly angle: number
  readonly height: number
  readonly face: HankyuFace
  readonly style: Hankyu12fVenueStyle
  readonly bg: string
  readonly fg: string
  readonly accent: string
  readonly norenText?: string
}

export type Hankyu13fVenueStyle =
  | 'alPompiere'
  | 'tierra'
  | 'matsuya'
  | 'saikabo'
  | 'minokichi'
  | 'sushiAwabi'
  | 'pinePiles'
  | 'skyTransfer'
  | 'restroom'

export type Hankyu13fVenueSpec = {
  readonly id: string
  readonly jp: string
  readonly en: string
  readonly sub: string
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly height: number
  readonly face: HankyuFace
  readonly style: Hankyu13fVenueStyle
  readonly bg: string
  readonly fg: string
  readonly accent: string
  readonly norenText?: string
}

export type HankyuTopTableSpec = {
  readonly id: string
  readonly y: number
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly yaw: number
  readonly kind: 'oysterBanquette' | 'locandaCafe' | 'alPompiereCafe'
  readonly seatFaceYaw: number
}

export type HankyuTopBenchSpec = {
  readonly id: string
  readonly y: number
  readonly u: number
  readonly v: number
  readonly length: number
  readonly depth: number
  readonly yaw: number
  readonly seatCount: number
  readonly style: 'kidsMaple' | 'kimonoCedar' | 'diningOak' | 'galleryStone'
}

export type HankyuTopCameraCeiling = {
  readonly id: string
  readonly outline: readonly Point[]
  readonly y: number
  readonly clear: number
  readonly top: number
  readonly ramps: readonly Ramp[]
  readonly holes: readonly (readonly Point[])[]
}

// ============================================================================
// Exact Alignment Along North Diagonal Edge V0 [-69, 38] -> V14 [1, -7.2]
// ============================================================================

const NORTH_EDGE_DU = 70.0
const NORTH_EDGE_DV = -45.2
const NORTH_EDGE_LEN = Math.hypot(NORTH_EDGE_DU, NORTH_EDGE_DV)
const NORTH_TX = NORTH_EDGE_DU / NORTH_EDGE_LEN
const NORTH_TZ = NORTH_EDGE_DV / NORTH_EDGE_LEN
const NORTH_NX = -NORTH_TZ
const NORTH_NZ = NORTH_TX

export const HANKYU_TOP_NORTH_ANGLE = Math.atan2(-NORTH_EDGE_DV, NORTH_EDGE_DU)

export function northTopUV(s: number, inward: number): readonly [u: number, v: number] {
  return [-69.0 + s * NORTH_TX + inward * NORTH_NX, 38.0 + s * NORTH_TZ + inward * NORTH_NZ]
}

function north11f(
  id: string,
  zone: Hankyu11fBoothSpec['zone'],
  jp: string,
  en: string,
  sub: string,
  s0: number,
  s1: number,
  in0: number,
  in1: number,
  height: number,
  style: Hankyu11fBoothStyle,
  bg: string,
  fg: string,
  accent: string,
): Hankyu11fBoothSpec {
  const [u, v] = northTopUV((s0 + s1) / 2, (in0 + in1) / 2)
  return {
    id,
    zone,
    jp,
    en,
    sub,
    u,
    v,
    w: s1 - s0,
    d: in1 - in0,
    angle: HANKYU_TOP_NORTH_ANGLE,
    height,
    face: 'S',
    style,
    bg,
    fg,
    accent,
  }
}

function axis11f(
  id: string,
  zone: Hankyu11fBoothSpec['zone'],
  jp: string,
  en: string,
  sub: string,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  height: number,
  face: HankyuFace,
  style: Hankyu11fBoothStyle,
  bg: string,
  fg: string,
  accent: string,
): Hankyu11fBoothSpec {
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

function north12f(
  id: string,
  jp: string,
  en: string,
  sub: string,
  s0: number,
  s1: number,
  in0: number,
  in1: number,
  height: number,
  style: Hankyu12fVenueStyle,
  bg: string,
  fg: string,
  accent: string,
  norenText?: string,
): Hankyu12fVenueSpec {
  const [u, v] = northTopUV((s0 + s1) / 2, (in0 + in1) / 2)
  return {
    id,
    jp,
    en,
    sub,
    u,
    v,
    w: s1 - s0,
    d: in1 - in0,
    angle: HANKYU_TOP_NORTH_ANGLE,
    height,
    face: 'S',
    style,
    bg,
    fg,
    accent,
    norenText,
  }
}

function axis12f(
  id: string,
  jp: string,
  en: string,
  sub: string,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  height: number,
  face: HankyuFace,
  style: Hankyu12fVenueStyle,
  bg: string,
  fg: string,
  accent: string,
  norenText?: string,
): Hankyu12fVenueSpec {
  return {
    id,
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
    norenText,
  }
}

function axis13f(
  id: string,
  jp: string,
  en: string,
  sub: string,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  height: number,
  face: HankyuFace,
  style: Hankyu13fVenueStyle,
  bg: string,
  fg: string,
  accent: string,
  norenText?: string,
): Hankyu13fVenueSpec {
  return {
    id,
    jp,
    en,
    sub,
    u: (u0 + u1) / 2,
    v: (v0 + v1) / 2,
    w: u1 - u0,
    d: v1 - v0,
    height,
    face,
    style,
    bg,
    fg,
    accent,
    norenText,
  }
}

// ============================================================================
// 1. 11F (y = 45, maxShopH = 4.55) — Baby & Kids Fashion + SE Kimono & Yuinou
// ============================================================================

const H11 = HANKYU_CEIL_SPECS.F11.maxShopH // 4.55

export const hankyu11fBooths: readonly Hankyu11fBoothSpec[] = [
  // ---- NW Kids International Boutiques (North Diagonal Wall) ----
  north11f(
    'f11Bonpoint',
    'intlKids',
    'ボンポワン',
    'BONPOINT',
    'PARISIAN CHILDRENS COUTURE',
    6.5,
    15.5,
    0.7,
    7.2,
    4.1,
    'kidsLuxury',
    '#f4efe7',
    '#3e332c',
    '#c9a870',
  ),
  north11f(
    'f11GucciKids',
    'intlKids',
    'グッチ キッズ',
    'GUCCI KIDS',
    'ITALIAN LUXURY CHILDRENSWEAR',
    16.5,
    26.0,
    0.7,
    7.2,
    4.25,
    'kidsLuxury',
    '#2a3d34',
    '#f6f1e6',
    '#d2b278',
  ),
  north11f(
    'f11FendiKids',
    'intlKids',
    'フェンディ キッズ',
    'FENDI KIDS',
    'ROMA KIDS COLLECTION',
    27.0,
    37.0,
    0.7,
    7.2,
    4.25,
    'kidsLuxury',
    '#332d27',
    '#fff8ec',
    '#e4b94c',
  ),
  north11f(
    'f11BabyDior',
    'intlKids',
    'ベビー ディオール',
    'BABY DIOR',
    'MAISON DIOR PARIS',
    38.0,
    49.0,
    0.7,
    7.2,
    4.3,
    'kidsLuxury',
    '#edeae4',
    '#262423',
    '#b8a484',
  ),
  north11f(
    'f11MezzoPiano',
    'intlKids',
    'メゾピアノ・アナ スイ・ミニ',
    'MEZZO PIANO · ANNA SUI MINI',
    'GIRLS DRESS & ACCESSORIES',
    50.0,
    61.5,
    0.7,
    7.2,
    4.0,
    'kidsApparel',
    '#5e435a',
    '#fff7fb',
    '#e6bed8',
  ),
  north11f(
    'f11SugarPrincess',
    'intlKids',
    'シュガープリンセスルーム',
    'SUGAR PRINCESS ROOM',
    'JUNIOR FASHION SALON',
    62.5,
    73.5,
    0.7,
    7.2,
    4.0,
    'kidsApparel',
    '#f5e8eb',
    '#4f323d',
    '#d9a2b2',
  ),

  // ---- North Atrium Overlook Islands (north of v = 38, clear 5.2 m overlook promenade) ----
  axis11f(
    'f11RalphLauren',
    'intlKids',
    'ラルフローレン・モンクレール',
    'RALPH LAUREN · MONCLER ENFANT',
    'CLASSIC KIDS & OUTERWEAR',
    -36.5,
    -29.5,
    29.2,
    33.4,
    3.95,
    'S',
    'kidsLuxury',
    '#1e2e46',
    '#f7f3ea',
    '#d2b274',
  ),
  axis11f(
    'f11BurberryKids',
    'intlKids',
    'バーバリー・エンポリオ アルマーニ',
    'BURBERRY · EMPORIO ARMANI',
    'INTERNATIONAL KIDS BOUTIQUES',
    -27.5,
    -16.5,
    25.4,
    32.6,
    4.1,
    'S',
    'kidsLuxury',
    '#efe5d4',
    '#2a221c',
    '#b58d52',
  ),
  axis11f(
    'f11KidsShoes',
    'apparel',
    'こども靴・ランドセル',
    'KIDS SHOES & SCHOOL BAGS',
    'FITTING COUNTER · EYEWEAR',
    -13.6,
    -6.2,
    22.0,
    31.4,
    3.9,
    'S',
    'kidsApparel',
    '#4b5c66',
    '#faf7f2',
    '#dec084',
  ),
  axis11f(
    'f11Sanrio',
    'apparel',
    'サンリオ・ベビールーム',
    'SANRIO · BABY NURSING ROOM',
    'CHARACTER GOODS & CARE',
    0.4,
    6.4,
    6.8,
    18.5,
    4.0,
    'W',
    'babySalon',
    '#f5e6e8',
    '#4e2f38',
    '#e39ab0',
  ),
  axis11f(
    'f11NeRestroom',
    'service',
    '東北お手洗い・ベビールーム',
    'NE RESTROOMS & NURSING',
    'ACCESSIBLE · FAMILY CARE',
    1.0,
    6.4,
    -5.6,
    4.8,
    4.35,
    'W',
    'restroom',
    '#4a433d',
    '#faf6ee',
    '#cfb688',
  ),

  // ---- West Wing: KIDS CHARACTERS (clear of JR Lift Lobby v∈[56.2,65.8] & 10F->11F West Esc u∈[-44.8,-41.6],v∈[69,81]) ----
  axis11f(
    'f11BapeKids',
    'characters',
    'ベイプ キッズ',
    'BAPE KIDS',
    'KIDS CHARACTERS STREETWEAR',
    -61.2,
    -54.2,
    43.0,
    53.2,
    4.05,
    'E',
    'kidsCharacter',
    '#24332b',
    '#ffffff',
    '#e3a844',
  ),
  axis11f(
    'f11XlargeKids',
    'characters',
    'キッズキャラクターズ・XLARGE KIDS',
    'KIDS CHARACTERS · XLARGE',
    'X-GIRL STAGES · PLAYFUL WEAR',
    -50.8,
    -44.0,
    42.8,
    52.4,
    3.85,
    'E',
    'kidsCharacter',
    '#242a3c',
    '#ffffff',
    '#52b8d8',
  ),
  axis11f(
    'f11HystericMini',
    'characters',
    'ヒステリックミニ',
    'HYSTERIC MINI',
    'KIDS CHARACTERS POP ART',
    -52.8,
    -47.4,
    69.0,
    79.6,
    3.95,
    'E',
    'kidsCharacter',
    '#b82634',
    '#ffffff',
    '#ffd65c',
  ),

  // ---- East Concourse Corridor: Kids Apparel (clear of 11F->12F Concourse Esc u∈[-8.15,-4.85],v∈[38,50]) ----
  axis11f(
    'f11Jacadi',
    'apparel',
    'ジャカディ・ポール・スミス ジュニア',
    'JACADI · PAUL SMITH JUNIOR',
    'FRENCH & BRITISH KIDSWEAR',
    0.4,
    6.4,
    21.0,
    34.0,
    4.05,
    'W',
    'kidsApparel',
    '#2b3d54',
    '#faf7f2',
    '#d9be88',
  ),
  axis11f(
    'f11Kotokoto111',
    'apparel',
    'コトコトステージ 111・アニエスベー',
    'KOTOKOTO STAGE 111 · AGNES B.',
    'SEASONAL KIDS POP-UP STAGE',
    0.4,
    6.4,
    36.8,
    51.0,
    4.05,
    'W',
    'kidsApparel',
    '#eae2d3',
    '#2e2822',
    '#c69a5c',
  ),
  axis11f(
    'f11NorthFaceKids',
    'apparel',
    'ザ・ノース・フェイス キッズ・ケイトスペード',
    'THE NORTH FACE KIDS · KATE SPADE',
    'OUTDOOR & GIRLS BOUTIQUE',
    0.4,
    6.4,
    53.5,
    68.0,
    4.05,
    'W',
    'kidsApparel',
    '#2c3438',
    '#ffffff',
    '#67b87e',
  ),
  axis11f(
    'f11Mikihouse',
    'apparel',
    'ミキハウス・ベベ',
    'MIKI HOUSE · BEBE',
    'JAPANESE BABY & KIDS WEAR',
    0.4,
    6.4,
    70.5,
    85.5,
    4.05,
    'W',
    'babySalon',
    '#9e2b34',
    '#fff8f2',
    '#f0d090',
  ),
  axis11f(
    'f11PetitBateau',
    'apparel',
    'プチバトー・ダブルビー',
    'PETIT BATEAU · DOUBLE B',
    'ORGANIC COTTON & PLAYWEAR',
    -6.8,
    -2.2,
    56.5,
    82.0,
    3.75,
    'W',
    'kidsApparel',
    '#2d4868',
    '#ffffff',
    '#e4c890',
  ),

  // ---- South Wing: Umehan Babies Collection / familiar / BorneLund (clear of Hanshin Esc Spine u∈[-27.8,-22.2],v∈[92.5,128]) ----
  axis11f(
    'f11Maternity',
    'baby',
    'マタニティー・マールマール',
    'MATERNITY · MARLMARL',
    'WACOAL MATERNITY · BABY GIFTS',
    -20.2,
    -8.4,
    92.4,
    97.8,
    3.85,
    'N',
    'babySalon',
    '#f2ebe4',
    '#3b332d',
    '#cfa882',
  ),
  axis11f(
    'f11UmehanBabies',
    'baby',
    'うめはんベビーズコレクション',
    'UMEHAN BABIES COLLECTION',
    'STROLLERS · NURSERY · GELATO PIQUE',
    -18.8,
    -2.0,
    102.5,
    112.5,
    4.0,
    'N',
    'babySalon',
    '#f6efe6',
    '#3a312b',
    '#d4a878',
  ),
  axis11f(
    'f11BorneLund',
    'baby',
    'ボーネルンド ブレイニーストア',
    'BORNELUND BRAINY STORE',
    'EDUCATIONAL WOODEN TOYS',
    -19.0,
    -9.2,
    117.2,
    126.2,
    3.9,
    'N',
    'toys',
    '#236b8e',
    '#ffffff',
    '#f2c94c',
  ),
  axis11f(
    'f11Familiar',
    'baby',
    'ファミリア',
    'FAMILIAR',
    'KOBE HERITAGE BABY BOUTIQUE',
    -5.8,
    6.4,
    117.2,
    128.2,
    4.05,
    'N',
    'babySalon',
    '#1c3554',
    '#fffaf0',
    '#3a7d58',
  ),
  axis11f(
    'f11SouthRestroom',
    'service',
    '御堂筋側 お手洗い・キッズ休憩室',
    'MIDOSUJI RESTROOMS & LOUNGE',
    'FAMILY RESTROOMS',
    -10.0,
    4.5,
    135.5,
    145.5,
    4.35,
    'N',
    'restroom',
    '#ece6dc',
    '#2b2622',
    '#c6a874',
  ),

  // ---- SE Wing: Kimono & Yuinou Salon (きもの・結納用品 — cedar lattice & illuminated vitrines!) ----
  axis11f(
    'f11Yuinou',
    'kimono',
    '結納用品・風呂敷・こどもきもの',
    'YUINOU · FUROSHIKI · KIDS KIMONO',
    'CEREMONIAL GIFTS · SHICHI-GO-SAN',
    12.0,
    25.8,
    97.0,
    103.5,
    4.25,
    'S',
    'kimono',
    '#4a2e28',
    '#fbf4e6',
    '#d8b674',
  ),
  axis11f(
    'f11KimonoFormal',
    'kimono',
    '特選きもの・フォーマルきもの',
    'TOKUSEN & FORMAL KIMONO',
    'FURISODE · HOMONGI · MENS KIMONO',
    29.5,
    37.5,
    98.5,
    124.0,
    H11,
    'W',
    'kimono',
    '#2b262c',
    '#faf4e8',
    '#d8b672',
  ),
  axis11f(
    'f11KimonoEvent',
    'kimono',
    'きものイベント・京ごふく たかはし',
    'KIMONO SALON · KYOGOFUKU TAKAHASHI',
    'CASUAL KIMONO · OBI & SILK VITRINES',
    12.0,
    24.2,
    110.5,
    119.5,
    4.1,
    'W',
    'kimono',
    '#3c3028',
    '#fbf5e8',
    '#dfbe7a',
  ),
  axis11f(
    'f11KimonoAccessories',
    'kimono',
    '京都さんび・東レ シルックきもの',
    'KYOTO SANBI · TORAY SILLOOK',
    'OBIJIME · TABI · WASHABLE KIMONO',
    13.0,
    29.8,
    129.0,
    138.2,
    4.25,
    'N',
    'kimono',
    '#324242',
    '#faf6ec',
    '#d6b676',
  ),
] as const

// ============================================================================
// 2. 12F (y = 51, maxShopH = 3.92) — Shukusai Dining (祝祭ダイニング)
//    17 verified operating 2026-12-15 restaurants + walk-in atrium seating
// ============================================================================

const H12 = HANKYU_CEIL_SPECS.F12.maxShopH // 3.92

export const hankyu12fVenues: readonly Hankyu12fVenueSpec[] = [
  // ---- NW Corner & North Diagonal Dining Row ----
  axis12f(
    'f12GinzaAster',
    '銀座アスター',
    'GINZA ASTER',
    'FINE CHINESE CUISINE',
    -61.6,
    -54.2,
    42.2,
    52.8,
    H12,
    'E',
    'chinese',
    '#5e1d20',
    '#fff6e4',
    '#dfc074',
  ),
  north12f(
    'f12DotonboriImai',
    '道頓堀 今井',
    'DOTONBORI IMAI',
    'OSAKA HERITAGE DASHI UDON',
    9.0,
    20.2,
    0.7,
    7.4,
    H12,
    'washoku',
    '#2e2721',
    '#faf5ea',
    '#d6b274',
    '今井',
  ),
  north12f(
    'f12Aobaen',
    '牛たん・和牛焼き 青葉苑',
    'AOBAEN GRILL',
    'CHARCOAL BEEF TONGUE & WAGYU',
    21.2,
    31.2,
    0.7,
    7.4,
    H12,
    'teppan',
    '#2b221e',
    '#faf4e8',
    '#d69c58',
  ),
  north12f(
    'f12Seijuro',
    'お好み焼・鉄板焼 清十郎',
    'SEIJURO TEPPANYAKI',
    'OSAKA OKONOMIYAKI & IRON GRILL',
    32.2,
    43.2,
    0.7,
    7.4,
    H12,
    'teppan',
    '#221d1a',
    '#fff7e8',
    '#d85a38',
    '清十郎',
  ),
  north12f(
    'f12Kushinobo',
    '串の坊',
    'KUSHINOBO',
    'OSAKA ARTISAN KUSHIAGE',
    44.2,
    54.2,
    0.7,
    7.4,
    H12,
    'washoku',
    '#3d2f24',
    '#fbf4e4',
    '#d4a862',
    '串の坊',
  ),
  north12f(
    'f12AllStarDining',
    'オールスターダイニング',
    'ALL-STAR DINING',
    'CAFE · STEAK · PIZZA · SWEETS',
    55.2,
    73.2,
    0.7,
    8.4,
    H12,
    'allStar',
    '#2b3a34',
    '#fbf7ef',
    '#deb972',
  ),
  axis12f(
    'f12NeRestroom',
    '東北お手洗い・喫煙室',
    'NE RESTROOMS · SMOKING ROOM',
    'DINING CONCOURSE SERVICES',
    1.0,
    6.4,
    -5.6,
    5.2,
    H12,
    'W',
    'restroom',
    '#463e37',
    '#faf6ee',
    '#cfb688',
  ),

  // ---- North Atrium Overlook Row (facing S over 9F-12F Festival Plaza & Mirror Ball!) ----
  axis12f(
    'f12Tachibana',
    'しゃぶしゃぶ たちばな・鰻萬',
    'TACHIBANA · UNAMAN',
    'SHABU-SHABU · CHARCOAL UNAGI',
    -36.5,
    -30.2,
    29.4,
    33.4,
    3.85,
    'S',
    'washoku',
    '#322822',
    '#fbf5e8',
    '#d4b072',
    'たちばな',
  ),
  axis12f(
    'f12Yabusoba',
    'やぶそば',
    'YABUSOBA',
    'HANDCRAFTED EDO SOBA NOODLES',
    -28.6,
    -20.8,
    27.0,
    33.4,
    3.88,
    'S',
    'soba',
    '#1c1a18',
    '#ffffff',
    '#d8b878',
    'そば',
  ),
  axis12f(
    'f12CafeLocanda',
    'カフェ ロカンダ',
    'CAFE LOCANDA',
    'ATRIUM VIEW ITALIAN CAFE & CREPES',
    -19.0,
    -10.2,
    24.8,
    33.0,
    3.85,
    'S',
    'cafe',
    '#3d3128',
    '#fff8ee',
    '#dfb876',
  ),

  // ---- West Atrium-Edge Overlook: 8TH SEA OYSTER (south of JR Lift Lobby v=65.8!) ----
  axis12f(
    'f12OysterBar',
    'エイス シー オイスター',
    '8TH SEA OYSTER MARKET KITCHEN',
    'FRESH OYSTERS · SEAFOOD · WINE',
    -52.5,
    -45.8,
    69.5,
    82.5,
    H12,
    'E',
    'oyster',
    '#1b1b1d',
    '#ffffff',
    '#c8a96e',
  ),

  // ---- East Concourse Dining Row (strictly clear of 11F->12F Concourse Esc u∈[-8.15,-4.85],v∈[38,50]) ----
  axis12f(
    'f12KishuYaichi',
    '江戸前回転鮨 紀州 弥一',
    'KISHU YAICHI SUSHI',
    'WAKAYAMA SEASONAL SUSHI BAR',
    0.4,
    6.4,
    18.0,
    33.0,
    H12,
    'W',
    'sushi',
    '#232b38',
    '#faf6ee',
    '#d8b674',
    '弥一',
  ),
  axis12f(
    'f12HonKatsuki',
    '豚かつ 本かつ喜',
    'TONKATSU HON-KATSUKI',
    'CRISPY KUROBUTA PORK CUTLET',
    0.4,
    6.4,
    36.0,
    50.0,
    H12,
    'W',
    'tonkatsu',
    '#3b2a1e',
    '#fff7ea',
    '#e0b464',
    'かつ喜',
  ),
  axis12f(
    'f12Yamaneya',
    'やまねや生パスタ・博多鶏ソバ 華味鳥',
    'YAMANEYA PASTA · HANAMIDORI',
    'FRESH PASTA & CHICKEN NOODLES',
    0.4,
    6.4,
    53.0,
    69.0,
    H12,
    'W',
    'cafe',
    '#4d382c',
    '#fff8ee',
    '#deb570',
  ),
  axis12f(
    'f12DiamondCurry',
    'カレーとサラダ ダイヤモンドカリー',
    'DIAMOND CURRY',
    'UMEDA SPICE CURRY & SALAD BAR',
    0.4,
    6.4,
    72.0,
    84.5,
    H12,
    'W',
    'curry',
    '#52351e',
    '#fff7e6',
    '#e8b448',
  ),

  // ---- South Dining Wing (clear of Hanshin Esc u∈[-26.65,-23.35],v∈[96,108] & 12F->13F Esc u∈[-16.5,-5.5],v∈[89.85,93.15]) ----
  axis12f(
    'f12YasakaEndo',
    '京天ぷら 祇園八坂圓堂',
    'GION YASAKA ENDO TEMPURA',
    'KYOTO SEASONAL TEMPURA DINING',
    -19.5,
    -9.0,
    97.2,
    106.5,
    H12,
    'S',
    'tempura',
    '#2a241e',
    '#fbf4e4',
    '#d6b672',
    '圓堂',
  ),
  axis12f(
    'f12DinTaiFung',
    '鼎泰豐',
    'DIN TAI FUNG',
    'TAIWANESE XIAOLONGBAO & DIM SUM',
    -1.8,
    11.2,
    98.5,
    118.5,
    H12,
    'W',
    'dinTaiFung',
    '#1c1816',
    '#ffffff',
    '#c83228',
  ),
  axis12f(
    'f12Toyotei',
    'グリルキャピタル東洋亭',
    'GRILL CAPITAL TOYOTEI',
    'KYOTO HAMBURG STEAK SINCE 1897',
    -19.0,
    -8.5,
    112.5,
    127.0,
    H12,
    'E',
    'yoshoku',
    '#5a2422',
    '#fff8ee',
    '#dfb870',
  ),
  axis12f(
    'f12SouthRestroom',
    '御堂筋側 お手洗い・チャリティーガイド',
    'MIDOSUJI RESTROOMS & GUIDE',
    'ACCESSIBLE RESTROOMS',
    -10.5,
    5.0,
    135.5,
    145.5,
    H12,
    'N',
    'restroom',
    '#463e37',
    '#faf6ee',
    '#cfb688',
  ),
] as const

// ============================================================================
// 3. 13F (y = 56, maxShopH = 4.02) — ONLY the 6 Verified 2026-12-15 Operating
//    Restaurants + 1929 Pine Foundation Piles + 15F Twin Towers North Vestibule
//    (STRICTLY EXCLUDES closed Chandelier Table!)
// ============================================================================

const H13 = HANKYU_CEIL_SPECS.F13.maxShopH // 4.02

export const hankyu13fVenues: readonly Hankyu13fVenueSpec[] = [
  // 1. Trattoria Al Pompiere (East-North gallery facing glass rooftop courtyard!)
  axis13f(
    'f13AlPompiere',
    'トラットリア アル・ポンピエーレ',
    'TRATTORIA AL POMPIERE',
    'VERONA ITALIAN TRATTORIA & WINE',
    -6.8,
    6.4,
    18.0,
    48.0,
    H13,
    'W',
    'alPompiere',
    '#f2ebe0',
    '#234a2e',
    '#a88644',
  ),
  // 2. Oyasai Garden TIERRA (East-Mid botanical gallery facing glass courtyard!)
  axis13f(
    'f13Tierra',
    'おやさいガーデン TIERRA',
    'OYASAI GARDEN TIERRA',
    'SEASONAL BOTANICAL VEGETABLE DINING',
    -6.8,
    6.4,
    54.0,
    82.0,
    H13,
    'W',
    'tierra',
    '#c86444',
    '#fffaf2',
    '#6a8c4c',
  ),
  // 3. Washo Nikuryori Matsuya (South-East beside 12F->13F escalator arrival!)
  axis13f(
    'f13Matsuya',
    '和匠肉料理 松屋',
    'WASHO NIKURYORI MATSUYA',
    'AGED KUROGE WAGYU & YAKINIKU',
    1.5,
    11.2,
    97.5,
    114.5,
    H13,
    'W',
    'matsuya',
    '#221d1a',
    '#fbf4e6',
    '#cfa862',
    '松屋',
  ),
  // 4. Saikabo (South-Central Korean dining!)
  axis13f(
    'f13Saikabo',
    '妻家房',
    'SAIKABO KOREAN DINING',
    'AUTHENTIC KOREAN CUISINE & BBQ',
    -27.5,
    -15.0,
    98.5,
    109.5,
    H13,
    'S',
    'saikabo',
    '#3c2d26',
    '#fff7ea',
    '#cf8b46',
    '妻家房',
  ),
  // 5. Kyo-Ryori & Unagi Minokichi (South-West Kyoto bamboo-lattice facade!)
  axis13f(
    'f13Minokichi',
    '京料理・鰻 美濃吉',
    'KYO-RYORI & UNAGI MINOKICHI',
    'KYOTO KAISEKI & CHARCOAL UNAGI SINCE 1716',
    -42.5,
    -34.0,
    99.5,
    114.0,
    H13,
    'E',
    'minokichi',
    '#ece4d6',
    '#4a221c',
    '#b88c52',
    '美濃吉',
  ),
  // 6. Sushi Awabi (Far South-West hinoki sushi counter!)
  axis13f(
    'f13SushiAwabi',
    'すし淡鮃',
    'SUSHI AWABI',
    'HINOKI COUNTER EDOMAE SUSHI',
    -33.5,
    -24.5,
    120.0,
    129.5,
    H13,
    'E',
    'sushiAwabi',
    '#2b2824',
    '#fbf5e8',
    '#d4b67c',
    '淡鮃',
  ),
  // Historic 1929 Pine Foundation Piles museum showcase (south corridor v ≈ 90.4..91.8, clear of 12F->13F esc u∈[-16.5,-5.5]!)
  axis13f(
    'f13PinePiles',
    '旧本店の基礎松杭',
    '1929 ORIGINAL STORE PINE FOUNDATION PILES',
    'HISTORIC HERITAGE EXHIBIT · HANKYU UMEDA',
    -33.5,
    -22.5,
    90.4,
    91.8,
    H13,
    'S',
    'pinePiles',
    '#2a2622',
    '#f6efe2',
    '#cfa86c',
  ),
  // Signed 15F Twin Towers North Transfer Portal (closed decorative glazed vestibule on south wall!)
  axis13f(
    'f13TwinTowersPortal',
    '15F 大阪梅田ツインタワーズ・ノース スカイロビー 連絡通路',
    '15F OSAKA UMEDA TWIN TOWERS NORTH SKY LOBBY',
    'TRANSFER ESCALATOR VESTIBULE · 10:30–22:00',
    -12.0,
    -2.5,
    138.0,
    145.5,
    H13,
    'N',
    'skyTransfer',
    '#232830',
    '#faf6ee',
    '#d6b878',
  ),
  // 13F NE & South Restrooms
  axis13f(
    'f13NeRestroom',
    '東北お手洗い',
    '13F NORTH RESTROOMS',
    'ACCESSIBLE RESTROOMS',
    0.2,
    6.4,
    12.4,
    16.6,
    H13,
    'W',
    'restroom',
    '#463e37',
    '#faf6ee',
    '#cfb688',
  ),
  axis13f(
    'f13SouthRestroom',
    '御堂筋側 お手洗い',
    '13F SOUTH RESTROOMS',
    'ACCESSIBLE RESTROOMS',
    3.5,
    11.2,
    123.0,
    136.5,
    H13,
    'W',
    'restroom',
    '#463e37',
    '#faf6ee',
    '#cfb688',
  ),
] as const

// ============================================================================
// 4. Walk-In Dining Tables & Lounge Benches (Collision + Interactive Seats)
// ============================================================================

export const hankyuTopTables: readonly HankyuTopTableSpec[] = [
  // 12F 8TH SEA OYSTER West Atrium-Edge Overlook Banquette Tables (facing East into atrium!)
  { id: 'f12OysterTbl1', y: HANKYU_12F_Y, u: -41.8, v: 72.4, w: 1.35, d: 1.9, yaw: 0, kind: 'oysterBanquette', seatFaceYaw: halfPi },
  { id: 'f12OysterTbl2', y: HANKYU_12F_Y, u: -41.8, v: 76.2, w: 1.35, d: 1.9, yaw: 0, kind: 'oysterBanquette', seatFaceYaw: halfPi },
  { id: 'f12OysterTbl3', y: HANKYU_12F_Y, u: -41.8, v: 80.0, w: 1.35, d: 1.9, yaw: 0, kind: 'oysterBanquette', seatFaceYaw: halfPi },
  // 12F Cafe Locanda North Atrium-Overlook Bistro Tables (facing South toward Mirror Ball!)
  { id: 'f12LocandaTbl1', y: HANKYU_12F_Y, u: -16.8, v: 35.4, w: 1.4, d: 1.15, yaw: 0, kind: 'locandaCafe', seatFaceYaw: 0 },
  { id: 'f12LocandaTbl2', y: HANKYU_12F_Y, u: -13.2, v: 35.4, w: 1.4, d: 1.15, yaw: 0, kind: 'locandaCafe', seatFaceYaw: 0 },
  // 13F Al Pompiere / TIERRA Courtyard-View Bistro Alcove Tables (u∈[-5.6,-2.4], v=51.0, facing West to Diamond Hall!)
  { id: 'f13CourtyardTbl1', y: HANKYU_13F_Y, u: -4.2, v: 50.8, w: 1.35, d: 1.45, yaw: 0, kind: 'alPompiereCafe', seatFaceYaw: -halfPi },
  { id: 'f13CourtyardTbl2', y: HANKYU_13F_Y, u: -0.6, v: 50.8, w: 1.35, d: 1.45, yaw: 0, kind: 'alPompiereCafe', seatFaceYaw: -halfPi },
] as const

export const hankyuTopBenches: readonly HankyuTopBenchSpec[] = [
  // 11F Kids Atrium North & South Lounge Benches + SE Kimono Cedar Viewing Bench
  { id: 'f11NorthBench', y: HANKYU_11F_Y, u: -24.5, v: 34.0, length: 3.4, depth: 0.72, yaw: 0, seatCount: 3, style: 'kidsMaple' },
  { id: 'f11KimonoBench', y: HANKYU_11F_Y, u: 26.8, v: 115.0, length: 3.2, depth: 0.74, yaw: halfPi, seatCount: 3, style: 'kimonoCedar' },
  // 12F East Dining Lounge & South Dining Waiting Benches (strictly clear of escalators)
  { id: 'f12EastBench', y: HANKYU_12F_Y, u: -6.4, v: 66.0, length: 3.6, depth: 0.76, yaw: -halfPi, seatCount: 3, style: 'diningOak' },
  { id: 'f12SouthBench', y: HANKYU_12F_Y, u: -4.6, v: 118.0, length: 3.2, depth: 0.76, yaw: -halfPi, seatCount: 3, style: 'diningOak' },
  // 13F West & East Courtyard Glass-Gallery Viewing Benches (facing the winter-closed Rooftop Plaza!)
  { id: 'f13WestViewBench', y: HANKYU_13F_Y, u: -45.4, v: 76.5, length: 3.4, depth: 0.74, yaw: halfPi, seatCount: 3, style: 'galleryStone' },
  { id: 'f13EastViewBench', y: HANKYU_13F_Y, u: -8.6, v: 33.0, length: 3.2, depth: 0.74, yaw: -halfPi, seatCount: 3, style: 'galleryStone' },
  { id: 'f13SouthGalleryBench', y: HANKYU_13F_Y, u: -10.5, v: 116.5, length: 3.4, depth: 0.74, yaw: 0, seatCount: 3, style: 'galleryStone' },
] as const

// ============================================================================
// 5. Floorplan Assembly (Slabs, All 5 Top Escalators, Collision Fixtures, Pins, Lanes)
// ============================================================================

export const hankyuTopPlan = floorplan()
const atTop = hankyuTopPlan.at(hankyuSite)

// 5.1 Walkable Slabs
// 11F & 12F: full hankyuUpperOutlineUV (Stage 2 tools.ts automatically cuts HANKYU_ATRIUM_VOID at y = 45 & 51)
atTop.polygon(HANKYU_11F_Y, hankyuUpperOutlineUV as Point[], 'gallery')
atTop.polygon(HANKYU_12F_Y, hankyuUpperOutlineUV as Point[], 'gallery')
// 13F: U-shaped INDOOR slab ONLY — strictly excludes winter-closed Rooftop Plaza!
atTop.polygon(HANKYU_13F_Y, HANKYU_13F_INDOOR_OUTLINE_UV as Point[], 'gallery')

// 5.2 Register ALL 5 paired escalators from HANKYU_TOP_RAMPS (10F->11F->12F->13F)
export const hankyuTopRamps: Ramp[] = []
for (const r of HANKYU_TOP_RAMPS) {
  const flight = atTop.stairs(r.fromY, r.fromUV[0], r.fromUV[1], r.toUV[0], r.toUV[1], r.w, 'pair', r.toY - r.fromY)
  hankyuTopRamps.push(flight)
}

// 5.3 Collision Blocks for Every 11F Booth, 12F Venue & 13F Venue
for (const b of hankyu11fBooths) {
  atTop.block(HANKYU_11F_Y, b.u, b.v, b.w, b.d, b.angle, b.height)
}
for (const v of hankyu12fVenues) {
  atTop.block(HANKYU_12F_Y, v.u, v.v, v.w, v.d, v.angle, v.height)
}
for (const v of hankyu13fVenues) {
  atTop.block(HANKYU_13F_Y, v.u, v.v, v.w, v.d, 0, v.height)
}

// 5.4 Seal 12F SE Closed Wing (HANKYU_12F_SE_CLOSED_UV, non-enterable)
const f12SeClosedFixture = footprint(
  HANKYU_12F_Y,
  HANKYU_12F_SE_CLOSED_UV.map(([u, v]) => hankyuLocal(u, v)),
)
f12SeClosedFixture.height = HANKYU_CEIL_SPECS.F12.localCeilY - 0.02
hankyuTopPlan.fixtures.push(f12SeClosedFixture)

// 5.5 Dining Tables & Lounge Benches -> Collision Blocks + Interactive Seats
const seatList: Seat[] = []

for (const tbl of hankyuTopTables) {
  atTop.block(tbl.y, tbl.u, tbl.v, tbl.w, tbl.d, tbl.yaw, 0.84)
  if (tbl.kind === 'oysterBanquette') {
    // Player sits on west side of table facing East (+u) looking over the 12F atrium void!
    seatList.push(
      chair(hankyuSite, `${tbl.id}_s`, tbl.y, tbl.u - 0.92, tbl.v, tbl.seatFaceYaw, 0.46, tbl.u - 1.55, tbl.v),
    )
  } else if (tbl.kind === 'locandaCafe') {
    // Player sits on north side of table facing South (+v) looking across the atrium at Mirror Ball!
    seatList.push(
      chair(hankyuSite, `${tbl.id}_s`, tbl.y, tbl.u, tbl.v - 0.78, tbl.seatFaceYaw, 0.46, tbl.u, tbl.v - 1.35),
    )
  } else {
    // 13F courtyard-view cafe table: player sits on east side facing West (-u) looking out at Diamond Hall!
    seatList.push(
      chair(hankyuSite, `${tbl.id}_s`, tbl.y, tbl.u + 0.92, tbl.v, tbl.seatFaceYaw, 0.46, tbl.u + 1.52, tbl.v),
    )
  }
}

for (const bench of hankyuTopBenches) {
  atTop.block(bench.y, bench.u, bench.v, bench.length, bench.depth, bench.yaw, 0.56)
  for (let i = 0; i < bench.seatCount; i++) {
    const along = (i - (bench.seatCount - 1) / 2) * (bench.length / Math.max(2, bench.seatCount))
    const [su, sv] = localPoint(bench.u, bench.v, bench.yaw, along, bench.depth * 0.5 + 0.12)
    const [au, av] = localPoint(bench.u, bench.v, bench.yaw, along, bench.depth * 0.5 + 0.92)
    seatList.push(chair(hankyuSite, `${bench.id}_${i + 1}`, bench.y, su, sv, bench.yaw, 0.46, au, av))
  }
}

export const hankyuTopSeats: readonly Seat[] = seatList

// ============================================================================
// 6. Searchable Bilingual Destination Pins (EN strictly ZERO CJK/kana!)
//    11F, 12F & 13F each have a main floor-anchor pin WITHOUT `arrival`.
// ============================================================================

// ---- 11F Main Floor Anchor (NO arrival) ----
atTop.pin(
  HANKYU_11F_Y,
  -29.5,
  35.4,
  'hankyu11fKidsKimono',
  'mall',
  '阪急 11F 童装与和服沙龙',
  'Hankyu 11F Kids & Kimono',
  '阪急うめだ本店 11F ベビー・こども服・きもの',
  '阪急百货梅田本店十一层围绕四层挑空祝祭广场中庭的童装与和服楼层，北西侧集结 Baby Dior、Gucci Kids、Fendi Kids 与 Bonpoint 等国际童装名品，西侧设 BAPE KIDS 等潮流童装，南侧为梅阪婴儿馆与 BorneLund 玩具，东南区设有木格栅和服与结纳沙龙。',
  'Eleventh-floor gallery encircling the four-story Festival Plaza atrium in Hankyu Umeda Main Store, uniting Kids International Boutiques (Baby Dior, Gucci Kids, Fendi Kids, Burberry, Bonpoint), KIDS CHARACTERS, Umehan Babies Collection, BorneLund toys, and the southeastern Kimono & Yuinou salon.',
  {
    aliases: ['11F', 'こども服', 'ベビー', 'きもの', 'Baby Dior', 'Gucci Kids', 'familiar', 'BorneLund'],
  },
)

atTop.pin(
  HANKYU_11F_Y,
  18.0,
  106.5,
  'hankyu11fKimonoSalon',
  'mall',
  '阪急 11F 和服与结纳沙龙',
  'Hankyu 11F Kimono & Yuinou Salon',
  '阪急うめだ本店 11F きもの・結納用品',
  '位于阪急百货十一层东南区的传统和服与结纳专门区，采用温润杉木格栅与玻璃和服展柜陈列振袖、访问着、京都小物与风吕敷结纳礼品。',
  'Serene southeastern kimono and ceremonial yuinou gallery on Hankyu 11F finished with warm cedar lattice screens and illuminated silk kimono vitrines featuring furisode, formal homongi, obi textiles, and traditional wrapping cloths.',
  {
    arrival: [orientedRect(HANKYU_11F_Y, ...hankyuLocal(18.0, 106.5), 7.0, 4.5, hankyuSite.yaw)],
    aliases: ['きもの', '結納用品', '和服', 'Kimono', 'Yuinou'],
  },
)

// ---- 12F Main Floor Anchor (NO arrival) ----
atTop.pin(
  HANKYU_12F_Y,
  -25.0,
  35.4,
  'hankyu12fShukusaiDining',
  'mall',
  '阪急 12F 祝祭餐饮街',
  'Hankyu 12F Shukusai Dining',
  '阪急うめだ本店 12F 祝祭ダイニング',
  '阪急百货梅田本店十二层环绕祝祭广场挑空顶层的暖砂岩橡木美食走廊，正对中庭中央璀璨的银色镜球与下方九层圣诞集市，汇聚 8TH SEA OYSTER、鼎泰丰、东洋亭、薮荞麦、道顿堀今井、祇园八坂圆堂、清十郎与 All-Star Dining 等人气餐厅。',
  'Twelfth-floor warm sandstone and oak restaurant promenade crowning the four-story Festival Plaza atrium directly opposite the gleaming silver mirror ball, bringing together 8TH SEA OYSTER, Din Tai Fung, Grill Capital Toyotei, Yabusoba, Dotonbori Imai, Gion Yasaka Endo, Seijuro, and All-Star Dining.',
  {
    aliases: ['12F', '祝祭ダイニング', 'Shukusai Dining', 'レストラン街', 'Yabusoba', 'Toyotei'],
  },
)

atTop.pin(
  HANKYU_12F_Y,
  -43.8,
  76.2,
  'hankyu12fOysterBar',
  'mall',
  '阪急 12F 8TH SEA OYSTER 牡蛎餐厅',
  'Hankyu 12F 8TH SEA OYSTER',
  '12F エイス シー オイスター マーケット キッチン',
  '位于十二层祝祭餐饮街西侧中庭栏杆边的开放式生蚝与海鲜餐厅，黑色木框门头搭配落地玻璃与棕褐皮革观景雅座，可俯瞰四层挑空祝祭广场。',
  'Atrium-edge oyster and seafood kitchen on the west promenade of Hankyu 12F Shukusai Dining, pairing a matte-black timber portal and glazed wine bar with open cognac-leather banquette seats overlooking Festival Plaza.',
  {
    arrival: [orientedRect(HANKYU_12F_Y, ...hankyuLocal(-43.8, 76.2), 4.0, 8.0, hankyuSite.yaw)],
    aliases: ['8TH SEA OYSTER', 'エイスシーオイスター', 'オイスター', 'Oyster Bar'],
  },
)

atTop.pin(
  HANKYU_12F_Y,
  -4.6,
  108.5,
  'hankyu12fDinTaiFung',
  'mall',
  '阪急 12F 鼎泰丰',
  'Hankyu 12F Din Tai Fung',
  '12F 鼎泰豐（ディン タイ フォン）',
  '十二层祝祭餐饮街南区的人气点心名店，温润原木门楣悬挂黑底白字「鼎泰豐」灯箱，橱窗陈列三层蒸笼小笼包与特色佳肴模型，西邻京都老牌西餐厅东洋亭。',
  'Renowned Taiwanese xiaolongbao and dim sum restaurant in the south wing of Hankyu 12F Shukusai Dining, highlighted by warm oak cabinetry, a backlit calligraphy plaque, and a three-tier illuminated bamboo steamer showcase opposite Grill Capital Toyotei.',
  {
    arrival: [orientedRect(HANKYU_12F_Y, ...hankyuLocal(-4.6, 108.5), 5.0, 7.0, hankyuSite.yaw)],
    aliases: ['鼎泰豐', 'ディンタイフォン', 'Din Tai Fung', '小笼包'],
  },
)

// ---- 13F Main Floor Anchor (NO arrival) ----
atTop.pin(
  HANKYU_13F_Y,
  -9.2,
  86.0,
  'hankyu13fDining',
  'mall',
  '阪急 13F 顶层餐厅与屋上庭园回廊',
  'Hankyu 13F Dining & Courtyard Gallery',
  '阪急うめだ本店 13F 祝祭ダイニング・屋上広場回廊',
  '阪急百货梅田本店十三层 U 形全落地玻璃室内餐饮回廊，集结 Trattoria Al Pompiere、Oyasai Garden TIERRA、和匠肉料理松屋、妻家房、京料理鳗美浓吉与寿司淡鲆六家在营餐厅，并可隔窗欣赏冬季夜间闭场的屋上广场、八角银色钻石厅与朱红稻荷鸟居。',
  'Thirteenth-floor U-shaped indoor glass dining gallery in Hankyu Umeda Main Store featuring six operating restaurants (Trattoria Al Pompiere, Oyasai Garden TIERRA, Matsuya, Saikabo, Minokichi, and Sushi Awabi) wrapped around the winter-closed open-air Rooftop Plaza.',
  {
    aliases: ['13F', '祝祭ダイニング13F', '美濃吉', 'Minokichi', 'TIERRA', '松屋', '妻家房', 'すし淡鮃'],
  },
)

atTop.pin(
  HANKYU_13F_Y,
  -9.4,
  36.5,
  'hankyu13fAlPompiere',
  'mall',
  '阪急 13F Al Pompiere 意大利餐厅',
  'Hankyu 13F Trattoria Al Pompiere',
  '13F トラットリア アル・ポンピエーレ',
  '十三层东侧落地玻璃长廊北段的维罗纳老字号意大利餐厅，橡木酒墙与明亮玻璃立面正对屋上广场八角形钻石厅与绿茵庭园。',
  'Verona-born Italian trattoria lining the northern glass courtyard gallery on Hankyu 13F, pairing warm oak wine walls and green-and-gold signage with panoramic window views of Diamond Hall and the rooftop lawn.',
  {
    arrival: [orientedRect(HANKYU_13F_Y, ...hankyuLocal(-9.4, 36.5), 4.0, 9.0, hankyuSite.yaw)],
    aliases: ['アル・ポンピエーレ', 'Al Pompiere', 'Trattoria Al Pompiere', 'TIERRA'],
  },
)

atTop.pin(
  HANKYU_13F_Y,
  -28.0,
  94.8,
  'hankyu13fPinePiles',
  'view',
  '阪急 13F 旧本店基础松杭展陈',
  'Hankyu 13F Historic Pine Foundation Piles',
  '13F 旧本店の基礎松杭 展示',
  '十三层南廊的玻璃历史展柜，保存并展示自 1929 年阪急梅田旧本店落成起支撑大楼逾八十载的原木松杭实件，配中英日三语铭牌与暖光石墙照明。',
  'Illuminated glass museum exhibit along the south gallery of Hankyu 13F preserving aged timber pine foundation pilings that supported the original 1929 Hankyu Umeda store for over eight decades, accompanied by a bilingual heritage plaque.',
  {
    arrival: [orientedRect(HANKYU_13F_Y, ...hankyuLocal(-28.0, 94.8), 9.0, 4.0, hankyuSite.yaw)],
    aliases: ['旧本店の基礎松杭', '基礎松杭', '松杭', 'Pine Piles', '1929'],
  },
)

atTop.pin(
  HANKYU_13F_Y,
  -44.2,
  71.5,
  'hankyu13fRooftopView',
  'view',
  '阪急 13F 屋上广场玻璃观景廊',
  'Hankyu 13F Rooftop Plaza Glass Overlook',
  '13F 屋上広場 ガラス展望回廊（冬季夜間閉場）',
  '十三层西侧面向屋上广场的全通高透明玻璃观景长廊。冬夜 18:18 屋上广场已按冬季时令闭场，游客可在此暖融室内隔窗一览人工草坪、八角银面钻石厅、木构舞台与朱红鸟居稻荷神社。',
  'Full-height clear glass viewing corridor on Hankyu 13F overlooking the open-air Rooftop Plaza, which is closed outdoors during the winter evening (10:00-18:00), framing unobstructed views of the lawn, silver-faceted Diamond Hall, wooden stage, and vermilion Inari Shrine.',
  {
    arrival: [orientedRect(HANKYU_13F_Y, ...hankyuLocal(-44.2, 71.5), 4.5, 8.0, hankyuSite.yaw)],
    aliases: ['屋上広場', 'ダイヤモンドホール', 'Diamond Hall', '稲荷神社', 'Rooftop Plaza'],
  },
)

export const hankyuTopPlaces: readonly Place[] = hankyuTopPlan.pins

// ============================================================================
// 7. Pedestrian Circulation Lanes (Strictly Clear of Void, Lifts, Wells & Booths)
// ============================================================================

// 11F Lanes
atTop.lane(HANKYU_11F_Y, -41.2, 36.2, -10.5, 36.2, 10) // North atrium overlook
{
  const [u0, v0] = northTopUV(10.0, 9.8)
  const [u1, v1] = northTopUV(72.0, 9.8)
  atTop.lane(HANKYU_11F_Y, u0, v0, u1, v1, 12) // North Kids International boulevard
}
atTop.lane(HANKYU_11F_Y, -41.2, 35.4, -41.2, 54.0, 5) // NW gallery
atTop.lane(HANKYU_11F_Y, -40.4, 67.0, -40.4, 88.8, 5) // West atrium rim lane (east of 10F->11F west esc)
atTop.lane(HANKYU_11F_Y, -9.2, 53.5, -9.2, 89.2, 7) // East atrium rim lane
atTop.lane(HANKYU_11F_Y, -1.0, 35.0, -1.0, 88.5, 8) // East Concourse kids apparel lane
atTop.lane(HANKYU_11F_Y, -40.5, 89.2, 6.5, 89.2, 10) // South atrium balcony
atTop.lane(HANKYU_11F_Y, -20.5, 100.2, 8.5, 100.2, 8) // South babies north lane
atTop.lane(HANKYU_11F_Y, -20.5, 114.8, 9.5, 114.8, 8) // South babies / familiar central boulevard
atTop.lane(HANKYU_11F_Y, -20.5, 131.5, 9.5, 131.5, 7) // South Midosuji lane
atTop.lane(HANKYU_11F_Y, 9.2, 96.0, 9.2, 132.0, 7) // Kimono Salon West entry avenue
atTop.lane(HANKYU_11F_Y, 11.0, 106.8, 27.5, 106.8, 6) // Kimono Salon north cross-aisle
atTop.lane(HANKYU_11F_Y, 11.0, 124.2, 27.5, 124.2, 6) // Kimono Salon south cross-aisle

// 12F Lanes
atTop.lane(HANKYU_12F_Y, -41.2, 36.8, -10.5, 36.8, 10) // North atrium overlook (Locanda / Yabusoba)
{
  const [u0, v0] = northTopUV(10.0, 10.2)
  const [u1, v1] = northTopUV(72.0, 10.2)
  atTop.lane(HANKYU_12F_Y, u0, v0, u1, v1, 12) // North dining boulevard (Imai -> Seijuro -> All-Star)
}
atTop.lane(HANKYU_12F_Y, -43.8, 67.5, -43.8, 87.5, 8) // West 8TH SEA OYSTER promenade
atTop.lane(HANKYU_12F_Y, -9.2, 53.5, -9.2, 87.8, 7) // East atrium rim promenade
atTop.lane(HANKYU_12F_Y, -1.8, 35.0, -1.8, 87.8, 8) // East Concourse dining promenade
atTop.lane(HANKYU_12F_Y, -42.0, 87.8, 5.5, 87.8, 10) // South atrium balcony (north of 12F->13F esc)
atTop.lane(HANKYU_12F_Y, -21.2, 95.4, 5.0, 95.4, 7) // South dining transition north of Endo / Din Tai Fung
atTop.lane(HANKYU_12F_Y, -5.2, 95.4, -5.2, 132.0, 9) // South grand dining avenue (Din Tai Fung / Toyotei)
atTop.lane(HANKYU_12F_Y, -20.5, 109.5, -4.5, 109.5, 6) // Cross-aisle between Endo & Toyotei
atTop.lane(HANKYU_12F_Y, -20.5, 131.5, 6.0, 131.5, 7) // South Midosuji dining return

// 13F Lanes (strictly inside U-shaped HANKYU_13F_INDOOR_OUTLINE_UV!)
atTop.lane(HANKYU_13F_Y, -9.4, 15.0, -9.4, 87.0, 10) // East panoramic glass courtyard corridor (Al Pompiere & TIERRA)
atTop.lane(HANKYU_13F_Y, -44.2, 67.5, -44.2, 94.8, 8) // West panoramic glass courtyard corridor (south of JR Lift)
atTop.lane(HANKYU_13F_Y, -42.0, 95.0, -1.5, 95.0, 10) // South Pine Piles & 12F->13F arrival promenade
atTop.lane(HANKYU_13F_Y, -30.5, 95.0, -30.5, 117.0, 7) // Minokichi / Saikabo Kyoto stone avenue
atTop.lane(HANKYU_13F_Y, -30.5, 114.5, 0.5, 114.5, 8) // South dining court central cross-avenue
atTop.lane(HANKYU_13F_Y, -2.5, 95.0, -2.5, 134.5, 8) // Matsuya & 15F Transfer vestibule avenue
atTop.lane(HANKYU_13F_Y, -21.5, 115.0, -21.5, 134.5, 6) // Sushi Awabi east approach

// ============================================================================
// 8. Recessed Staff & Walkable Scenic Meeting Points
// ============================================================================

function spawnAt(y: number, u: number, v: number, localYaw: number): Spawn {
  const [x, z] = hankyuLocal(u, v)
  return { x, y, z, yaw: hankyuSite.yaw + localYaw }
}

export const hankyuTopStaff: readonly HankyuTopStaffSpec[] = [
  // 11F Retail Specialists (stationed cleanly inside booth service counters)
  { ...spawnAt(HANKYU_11F_Y, ...northTopUV(21.2, 5.4), HANKYU_TOP_NORTH_ANGLE), role: 'retail' }, // Gucci Kids
  { ...spawnAt(HANKYU_11F_Y, ...northTopUV(43.5, 5.4), HANKYU_TOP_NORTH_ANGLE), role: 'retail' }, // Baby Dior
  { ...spawnAt(HANKYU_11F_Y, -22.2, 30.8, 0), role: 'retail' }, // Burberry Kids
  { ...spawnAt(HANKYU_11F_Y, -55.8, 48.0, halfPi), role: 'retail' }, // BAPE KIDS
  { ...spawnAt(HANKYU_11F_Y, -49.0, 74.2, halfPi), role: 'retail' }, // HYSTERIC MINI
  { ...spawnAt(HANKYU_11F_Y, 2.2, 44.0, -halfPi), role: 'retail' }, // Kotokoto 111
  { ...spawnAt(HANKYU_11F_Y, 2.2, 78.0, -halfPi), role: 'retail' }, // Miki House
  { ...spawnAt(HANKYU_11F_Y, -10.4, 104.2, pi), role: 'retail' }, // Umehan Babies
  { ...spawnAt(HANKYU_11F_Y, -14.0, 118.8, pi), role: 'retail' }, // BorneLund
  { ...spawnAt(HANKYU_11F_Y, 0.2, 118.8, pi), role: 'retail' }, // familiar
  { ...spawnAt(HANKYU_11F_Y, 31.2, 111.0, -halfPi), role: 'retail' }, // Formal Kimono
  { ...spawnAt(HANKYU_11F_Y, 18.8, 102.0, 0), role: 'retail' }, // Yuinou

  // 12F Shukusai Dining Hosts & Chefs (stationed cleanly inside restaurant counters)
  { ...spawnAt(HANKYU_12F_Y, ...northTopUV(14.5, 5.6), HANKYU_TOP_NORTH_ANGLE), role: 'food' }, // Dotonbori Imai
  { ...spawnAt(HANKYU_12F_Y, ...northTopUV(37.5, 5.6), HANKYU_TOP_NORTH_ANGLE), role: 'food' }, // Seijuro
  { ...spawnAt(HANKYU_12F_Y, ...northTopUV(64.0, 6.4), HANKYU_TOP_NORTH_ANGLE), role: 'food' }, // All-Star Dining
  { ...spawnAt(HANKYU_12F_Y, -25.2, 31.2, 0), role: 'food' }, // Yabusoba
  { ...spawnAt(HANKYU_12F_Y, -14.5, 31.2, 0), role: 'food' }, // Cafe Locanda
  { ...spawnAt(HANKYU_12F_Y, -47.2, 76.0, halfPi), role: 'food' }, // 8TH SEA OYSTER
  { ...spawnAt(HANKYU_12F_Y, 2.2, 25.5, -halfPi), role: 'food' }, // Kishu Yaichi
  { ...spawnAt(HANKYU_12F_Y, 2.2, 43.0, -halfPi), role: 'food' }, // Hon-Katsuki
  { ...spawnAt(HANKYU_12F_Y, 2.2, 78.0, -halfPi), role: 'food' }, // Diamond Curry
  { ...spawnAt(HANKYU_12F_Y, -14.2, 104.8, 0), role: 'food' }, // Gion Yasaka Endo
  { ...spawnAt(HANKYU_12F_Y, 0.2, 108.5, -halfPi), role: 'food' }, // Din Tai Fung
  { ...spawnAt(HANKYU_12F_Y, -10.2, 119.5, halfPi), role: 'food' }, // Toyotei

  // 13F Dining Hosts (6 verified operating restaurants!)
  { ...spawnAt(HANKYU_13F_Y, -4.8, 33.0, -halfPi), role: 'food' }, // Al Pompiere
  { ...spawnAt(HANKYU_13F_Y, -4.8, 68.0, -halfPi), role: 'food' }, // TIERRA
  { ...spawnAt(HANKYU_13F_Y, 3.2, 106.0, -halfPi), role: 'food' }, // Matsuya
  { ...spawnAt(HANKYU_13F_Y, -21.2, 107.8, 0), role: 'food' }, // Saikabo
  { ...spawnAt(HANKYU_13F_Y, -35.8, 106.8, halfPi), role: 'food' }, // Minokichi
  { ...spawnAt(HANKYU_13F_Y, -26.2, 124.8, halfPi), role: 'food' }, // Sushi Awabi
] as const

export const hankyuTopMeetingPoints: readonly Spawn[] = [
  // 11F Atrium Overlooks, Kids Boutiques & Kimono Salon
  spawnAt(HANKYU_11F_Y, -35.0, 36.2, 0), // North balcony looking down at 9F Plaza
  spawnAt(HANKYU_11F_Y, -15.5, 36.2, 0),
  spawnAt(HANKYU_11F_Y, -9.2, 66.0, -halfPi), // East atrium overlook
  spawnAt(HANKYU_11F_Y, -34.0, 87.8, pi), // South atrium overlook
  spawnAt(HANKYU_11F_Y, -14.0, 115.0, 0), // BorneLund / Umehan Babies
  spawnAt(HANKYU_11F_Y, 18.0, 106.8, 0), // SE Kimono Salon
  spawnAt(HANKYU_11F_Y, 26.8, 123.5, halfPi), // Formal Kimono gallery

  // 12F Shukusai Dining Overlooks & Restaurant Entrances
  spawnAt(HANKYU_12F_Y, -34.5, 36.2, 0), // North overlook toward Mirror Ball
  spawnAt(HANKYU_12F_Y, -24.5, 36.2, 0), // Yabusoba front overlooking atrium
  spawnAt(HANKYU_12F_Y, -44.0, 74.0, halfPi), // 8TH SEA OYSTER promenade
  spawnAt(HANKYU_12F_Y, -9.2, 62.0, -halfPi), // East atrium overlook
  spawnAt(HANKYU_12F_Y, -9.2, 74.5, -halfPi),
  spawnAt(HANKYU_12F_Y, -34.2, 87.8, pi), // South balcony overlook
  spawnAt(HANKYU_12F_Y, -4.6, 106.5, halfPi), // Din Tai Fung waiting court
  spawnAt(HANKYU_12F_Y, -5.6, 120.0, -halfPi), // Toyotei bistro court

  // 13F Courtyard Glass Overlooks, Pine Piles & 6 Operating Restaurants
  spawnAt(HANKYU_13F_Y, -9.6, 31.0, -halfPi), // Al Pompiere glass wall viewing Inari Shrine & Diamond Hall
  spawnAt(HANKYU_13F_Y, -9.6, 51.0, -halfPi), // Mid-East glass overlook facing Diamond Hall
  spawnAt(HANKYU_13F_Y, -9.6, 68.5, -halfPi), // TIERRA glass wall viewing rooftop lawn
  spawnAt(HANKYU_13F_Y, -44.2, 71.5, halfPi), // West glass gallery viewing Diamond Hall
  spawnAt(HANKYU_13F_Y, -28.0, 94.5, pi), // Viewing 1929 Pine Foundation Piles exhibit
  spawnAt(HANKYU_13F_Y, -30.8, 107.0, -halfPi), // Minokichi Kyoto noren front
  spawnAt(HANKYU_13F_Y, -2.5, 106.0, halfPi), // Matsuya front
  spawnAt(HANKYU_13F_Y, -7.2, 134.0, 0), // 15F Twin Towers North transfer vestibule approach
] as const

// ============================================================================
// 9. Camera Ceilings (11F & 12F cut HANKYU_ATRIUM_VOID; 13F strictly indoor U)
// ============================================================================

export const hankyuTopCameraCeilings: readonly HankyuTopCameraCeiling[] = [
  {
    id: 'hankyu11fCeiling',
    outline: hankyuUpperOutline,
    y: HANKYU_CEIL_SPECS.F11.floorY,
    clear: HANKYU_CEIL_SPECS.F11.cameraClear,
    top: HANKYU_CEIL_SPECS.F11.topY,
    ramps: hankyuTopRamps.filter((r) => r.from.y === HANKYU_11F_Y),
    holes: [HANKYU_ATRIUM_VOID],
  },
  {
    id: 'hankyu12fCeiling',
    outline: hankyuUpperOutline,
    y: HANKYU_CEIL_SPECS.F12.floorY,
    clear: HANKYU_CEIL_SPECS.F12.cameraClear,
    top: HANKYU_CEIL_SPECS.F12.topY,
    ramps: hankyuTopRamps.filter((r) => r.from.y === HANKYU_12F_Y),
    holes: [HANKYU_ATRIUM_VOID],
  },
  {
    id: 'hankyu13fIndoorCeiling',
    outline: HANKYU_13F_INDOOR_OUTLINE,
    y: HANKYU_CEIL_SPECS.F13.floorY,
    clear: HANKYU_CEIL_SPECS.F13.cameraClear,
    top: HANKYU_CEIL_SPECS.F13.topY,
    ramps: [],
    holes: [],
  },
] as const

// Canonical aliases matching sibling district layouts
export const hankyuTopAreas: readonly Area[] = hankyuTopPlan.areas
export const hankyuTopObstacles: readonly Rect[] = hankyuTopPlan.fixtures
export const hankyuTopLanes: readonly Lane[] = hankyuTopPlan.lanes

// Helper exported for Art to check 12F closed wing cleanly
export const HANKYU_12F_SE_CLOSED_BOX_U = 11.8
export const HANKYU_13F_PINE_PILES_BOX: LocalBox = { u0: -33.5, u1: -22.5, v0: 90.4, v1: 91.8 }

export function inHankyu12fSeClosedUV(u: number, v: number): boolean {
  return inRing(HANKYU_12F_SE_CLOSED_UV as Point[], u, v)
}
