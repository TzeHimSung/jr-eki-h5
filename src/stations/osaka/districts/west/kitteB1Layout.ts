import type { Lane, Place, Rect, Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import type { SurveySpot } from '../../surveySpots.ts'

// ============================================================================
// Phase 2 — KITTE Osaka B1F「うめよこ (UMENISHI YOKOCHO)」, Daily & Sweets Mall
// & SE「サンクンガーデン (Sunken Garden)」+ Garden Avenue Fluted-Glass Portal.
//
// Pure-Node spatial & collision contract (ZERO Three.js / core/art.ts imports;
// directly loadable under Node --experimental-strip-types).
//
// Verified 2026-12-15 18:18 JST reality (official KITTE Osaka B1 floor guide,
// Elevator Journal No.52, and archived B1 field photos under
// references/osaka/05_west-nishi-umeda/kitte-osaka/photos/):
//   - Operates on y = -6 inside westLayout.ts's existing B1 slab
//     [-299, -189] x [68, 120] (floor polygon is NOT duplicated here).
//   - Preserves 100% open walkable clearances for:
//       * kitteLift B1 landing: x in [-233.2, -228.5] x z in [95.5, 103.5]
//         (shaft [-236.48, -233.12] x [98.08, 100.92])
//       * kitteSunkenLift B1 landing: x in [-203.0, -196.0] x z in [98.0, 103.7]
//         (glass shaft [-201.0, -198.0] x [103.5, 106.5])
//       * B1 -> 1F SE escalator: x in [-196.8, -191.2] x z in [104.0, 119.5]
//       * East B1 concourse passage: x = -189, z in [96, 118]
//       * South Garden Avenue passages: SE x in [-200, -189], z = 120
//         and SW x in [-292, -274], z = 120
//       * Central east-west spine: x in [-296, -189] x z in [92.5, 97.5]
//   - All 27 verified 2026-12-15 B1 tenants (17 うめよこ + 10 Daily & Sweets;
//     closed カンテグランデ バル excluded).
// ============================================================================

export const KITTE_B1_Y = -6

export type KitteB1Bounds = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type KitteB1Face = 'north' | 'south' | 'east' | 'west'

export type KitteB1NorenStyle = 'sashisu' | 'sharin' | 'potama' | 'indigo' | 'warm' | 'none'

export type KitteB1ShopZone = 'umeyoko' | 'daily'

export type KitteB1FixtureKind =
  | 'umeyokoShop'
  | 'dailyShop'
  | 'umeyokoWestCore'
  | 'umeyokoWestFeatureWall'
  | 'sunkenRetainingCore'
  | 'sunkenMegaPillar'
  | 'sunkenBenchWall'
  | 'gardenAveGlassWing'
  | 'gardenAvePortalCol'

export type KitteB1TenantVisual = {
  readonly jp: string
  readonly en: string
  readonly sub: string
  readonly bg: string
  readonly fg: string
  readonly accent: string
  readonly timber: 'cedar' | 'oak' | 'walnut' | 'charcoal' | 'stone'
  readonly noren: KitteB1NorenStyle
  readonly openBar?: boolean
  readonly bladeId?: string
  readonly bladeText?: string
  readonly bladeBg?: string
  readonly bladeFg?: string
}

export type KitteB1FixtureSpec = {
  readonly id: string
  readonly kind: KitteB1FixtureKind
  readonly zone?: KitteB1ShopZone
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front: KitteB1Face
  readonly tenant?: KitteB1TenantVisual
  readonly bannerVariant?: 0 | 1
  readonly hasUplight?: boolean
}

export type KitteB1StaffSpec = Spawn & { readonly role: 'food' | 'retail' }

/** Exact B1 footprint bounds (owned by westLayout.ts). */
export const KITTE_B1_FOOTPRINT: KitteB1Bounds = {
  x0: -299,
  x1: -189,
  z0: 68,
  z1: 120,
}

/** Protected shaft & landing clearance zones kept 100% open & fixture-free. */
export const KITTE_B1_LIFT_SHAFT_CLEARANCE: KitteB1Bounds = {
  x0: -237.0,
  x1: -232.9,
  z0: 97.6,
  z1: 101.4,
}

export const KITTE_B1_LIFT_LANDING_CLEARANCE: KitteB1Bounds = {
  x0: -233.2,
  x1: -228.5,
  z0: 95.5,
  z1: 103.5,
}

export const KITTE_B1_SUNKEN_LIFT_SHAFT_CLEARANCE: KitteB1Bounds = {
  x0: -201.2,
  x1: -197.8,
  z0: 103.4,
  z1: 106.8,
}

export const KITTE_B1_SUNKEN_LIFT_LANDING_CLEARANCE: KitteB1Bounds = {
  x0: -203.0,
  x1: -196.0,
  z0: 98.0,
  z1: 103.7,
}

export const KITTE_B1_ESCALATOR_CLEARANCE: KitteB1Bounds = {
  x0: -196.8,
  x1: -191.2,
  z0: 104.0,
  z1: 119.5,
}

/** Iconic suspended glowing circular metal-mesh うめよこ ring sign center. */
export const UMEYOKO_RING_CENTER = {
  x: -239.5,
  y: -2.62,
  z: 95.0,
  radius: 2.15,
} as const

// ----------------------------------------------------------------------------
// 1. Structured B1 Fixtures — Zone 1 (17 うめよこ), Zone 2 (10 Daily/Sweets),
//    and Zone 3 (SE Sunken Garden & Garden Avenue Ribbed-Glass Portal)
// ----------------------------------------------------------------------------

export const kitteB1Fixtures: readonly KitteB1FixtureSpec[] = [
  // ==========================================================================
  // ZONE 1: WEST / CENTER うめよこ (UMENISHI YOKOCHO) — 17 Verified Tenants
  // ==========================================================================

  // ---- 1A. North Yokocho Wall Row (z in [68.8, 76.5], facing SOUTH into z in [77, 83]) ----
  {
    id: 'umeyokoAizuya',
    kind: 'umeyokoShop',
    zone: 'umeyoko',
    x0: -296.5,
    x1: -287.5,
    z0: 68.8,
    z1: 76.5,
    height: 3.95,
    front: 'south',
    tenant: {
      jp: 'たこ焼き発祥の店 大阪玉出 会津屋',
      en: 'AIZUYA TAKOYAKI',
      sub: '元祖たこ焼き · OSAKA TAMADE',
      bg: '#232735',
      fg: '#fff7e6',
      accent: '#c8422b',
      timber: 'oak',
      noren: 'indigo',
      openBar: true,
      bladeId: 'bladeAizuya',
      bladeText: '会津屋',
      bladeBg: '#fff8ec',
      bladeFg: '#242938',
    },
  },
  {
    id: 'umeyokoNewTsurumatsu',
    kind: 'umeyokoShop',
    zone: 'umeyoko',
    x0: -287.5,
    x1: -278.5,
    z0: 68.8,
    z1: 76.5,
    height: 3.95,
    front: 'south',
    tenant: {
      jp: '肉と魚がうまい酒場 ニューツルマツ',
      en: 'NEW TSURUMATSU',
      sub: '大衆酒場 · MEAT & SEAFOOD',
      bg: '#38251a',
      fg: '#ffefc7',
      accent: '#d99838',
      timber: 'walnut',
      noren: 'warm',
      openBar: true,
    },
  },
  {
    id: 'umeyokoOnonoHanare',
    kind: 'umeyokoShop',
    zone: 'umeyoko',
    x0: -278.5,
    x1: -269.5,
    z0: 68.8,
    z1: 76.5,
    height: 3.95,
    front: 'south',
    tenant: {
      jp: '角打ち 小野の離れ',
      en: 'ONONO HANARE',
      sub: '博多角打ち · SAKE & SEAFOOD',
      bg: '#242b33',
      fg: '#f6efe0',
      accent: '#a98e62',
      timber: 'cedar',
      noren: 'indigo',
      openBar: true,
    },
  },
  {
    id: 'umeyokoOdanna',
    kind: 'umeyokoShop',
    zone: 'umeyoko',
    x0: -269.5,
    x1: -260.5,
    z0: 68.8,
    z1: 76.5,
    height: 3.95,
    front: 'south',
    tenant: {
      jp: '大旦那',
      en: 'ODANNA IZAKAYA',
      sub: '酒場 · OSAKA IZAKAYA',
      bg: '#2d2420',
      fg: '#fff3dc',
      accent: '#cf6432',
      timber: 'oak',
      noren: 'warm',
      openBar: true,
    },
  },
  {
    id: 'umeyokoSashisu',
    kind: 'umeyokoShop',
    zone: 'umeyoko',
    x0: -260.5,
    x1: -251.5,
    z0: 68.8,
    z1: 76.5,
    height: 3.95,
    front: 'south',
    tenant: {
      jp: 'すし酒場さしす',
      en: 'SUSHI SAKABA SASHISU',
      sub: '寿司 · 酒場 · STANDING SUSHI BAR',
      bg: '#d9b584',
      fg: '#211c18',
      accent: '#b82a24',
      timber: 'cedar',
      noren: 'sashisu',
      openBar: true,
      bladeId: 'bladeSashisu',
      bladeText: 'さしす',
      bladeBg: '#fffdf7',
      bladeFg: '#b82a24',
    },
  },
  {
    id: 'umeyokoSharin',
    kind: 'umeyokoShop',
    zone: 'umeyoko',
    x0: -251.5,
    x1: -242.5,
    z0: 68.8,
    z1: 76.5,
    height: 3.95,
    front: 'south',
    tenant: {
      jp: '舎鈴',
      en: 'TSUKEMEN SHARIN',
      sub: 'らーめん・つけめん · RAMEN & TSUKEMEN',
      bg: '#c79e6c',
      fg: '#ffffff',
      accent: '#a92a22',
      timber: 'oak',
      noren: 'sharin',
      openBar: true,
      bladeId: 'bladeSharin',
      bladeText: 'つけめん',
      bladeBg: '#f6d860',
      bladeFg: '#2c2214',
    },
  },

  // ---- 1B. West Central Island (x in [-285.5, -267.0] x z in [83.4, 92.2]) ----
  // North half facing North Yokocho Alley (z = 83.4)
  {
    id: 'umeyokoSawada',
    kind: 'umeyokoShop',
    zone: 'umeyoko',
    x0: -285.5,
    x1: -276.25,
    z0: 83.4,
    z1: 87.8,
    height: 3.95,
    front: 'north',
    tenant: {
      jp: '中華バルサワダ',
      en: 'CHUKA BAR SAWADA',
      sub: '中華バル · CHINESE TAPAS BAR',
      bg: '#591e1c',
      fg: '#fff3de',
      accent: '#d8aa64',
      timber: 'walnut',
      noren: 'warm',
      openBar: true,
    },
  },
  {
    id: 'umeyokoAgehachi',
    kind: 'umeyokoShop',
    zone: 'umeyoko',
    x0: -276.25,
    x1: -267.0,
    z0: 83.4,
    z1: 87.8,
    height: 3.95,
    front: 'north',
    tenant: {
      jp: '串カツ・発酵おばんざい 揚八',
      en: 'AGEHACHI KUSHIKATSU',
      sub: '串カツ・発酵おばんざい · OBANZAI',
      bg: '#3f3228',
      fg: '#fbf3e4',
      accent: '#d09b54',
      timber: 'oak',
      noren: 'warm',
      openBar: true,
    },
  },
  // South half facing Central Spine (z = 92.2)
  {
    id: 'umeyokoGraco',
    kind: 'umeyokoShop',
    zone: 'umeyoko',
    x0: -285.5,
    x1: -276.25,
    z0: 87.8,
    z1: 92.2,
    height: 3.95,
    front: 'south',
    tenant: {
      jp: 'GRACO Apéro Stand',
      en: 'GRACO APERO STAND',
      sub: 'アペロスタンド · WINE & SMALL PLATES',
      bg: '#2a332e',
      fg: '#f8f2e4',
      accent: '#d4a35e',
      timber: 'charcoal',
      noren: 'none',
      openBar: true,
    },
  },
  {
    id: 'umeyokoKawakita',
    kind: 'umeyokoShop',
    zone: 'umeyoko',
    x0: -276.25,
    x1: -267.0,
    z0: 87.8,
    z1: 92.2,
    height: 3.95,
    front: 'south',
    tenant: {
      jp: '川北商店',
      en: 'KAWAKITA SHOTEN',
      sub: 'ミンチ・かわ串 · YAKITORI STAND',
      bg: '#3b2b1e',
      fg: '#ffefd4',
      accent: '#d87630',
      timber: 'cedar',
      noren: 'indigo',
      openBar: true,
    },
  },

  // ---- 1C. East Central Island (x in [-261.0, -242.5] x z in [83.4, 92.2]) ----
  // North half facing North Yokocho Alley directly opposite Sashisu & Sharin!
  {
    id: 'umeyokoNikaino',
    kind: 'umeyokoShop',
    zone: 'umeyoko',
    x0: -261.0,
    x1: -251.75,
    z0: 83.4,
    z1: 87.8,
    height: 3.95,
    front: 'north',
    tenant: {
      jp: 'ニカイノオアシス',
      en: 'NIKAINO OASIS',
      sub: '炭火バル · CHARCOAL BAR & IZAKAYA',
      bg: '#484a4c',
      fg: '#ffffff',
      accent: '#d8a65a',
      timber: 'charcoal',
      noren: 'none',
      openBar: true,
      bladeId: 'bladeNikaino',
      bladeText: 'ニカイノ',
      bladeBg: '#f6f8fa',
      bladeFg: '#2a343d',
    },
  },
  {
    id: 'umeyokoYamani',
    kind: 'umeyokoShop',
    zone: 'umeyoko',
    x0: -251.75,
    x1: -242.5,
    z0: 83.4,
    z1: 87.8,
    height: 3.95,
    front: 'north',
    tenant: {
      jp: '水炊きおでん ヤマニ',
      en: 'MIZUTAKI ODEN YAMANI',
      sub: '鶏白湯おでん · ODEN & SAKE',
      bg: '#2b323b',
      fg: '#faf4e8',
      accent: '#c8a66e',
      timber: 'oak',
      noren: 'indigo',
      openBar: true,
    },
  },
  // South half facing Central Spine right at the うめよこ Ring entrance!
  {
    id: 'umeyokoBlarney',
    kind: 'umeyokoShop',
    zone: 'umeyoko',
    x0: -261.0,
    x1: -251.75,
    z0: 87.8,
    z1: 92.2,
    height: 3.95,
    front: 'south',
    tenant: {
      jp: 'BLARNEY IRISH PUB & CAFÉ',
      en: 'BLARNEY IRISH PUB & CAFE',
      sub: 'アイリッシュパブ · CRAFT BEER & CAFE',
      bg: '#1c4034',
      fg: '#f7ebd1',
      accent: '#cfa456',
      timber: 'walnut',
      noren: 'none',
      openBar: true,
      bladeId: 'bladeBlarney',
      bladeText: 'BLARNEY',
      bladeBg: '#1c4034',
      bladeFg: '#f5dc9b',
    },
  },
  {
    id: 'umeyokoKigushi',
    kind: 'umeyokoShop',
    zone: 'umeyoko',
    x0: -251.75,
    x1: -242.5,
    z0: 87.8,
    z1: 92.2,
    height: 3.95,
    front: 'south',
    tenant: {
      jp: '仙台牛たん串 きぐし',
      en: 'SENDAI GYUTAN KIGUSHI',
      sub: '炭火牛たん串 · CHARCOAL SKEWERS',
      bg: '#2d231d',
      fg: '#fff2d8',
      accent: '#c95c2e',
      timber: 'cedar',
      noren: 'warm',
      openBar: true,
      bladeId: 'bladeKigushi',
      bladeText: 'きぐし',
      bladeBg: '#2d231d',
      bladeFg: '#ffe4a8',
    },
  },

  // ---- 1D. South Yokocho Wall Row (x in [-269.5, -242.5] x z in [98.2, 119.2], facing NORTH) ----
  // Leaves SW Garden Avenue exit x in [-292, -270] x z in [97.5, 120] 100% wide open!
  {
    id: 'umeyokoIkishima',
    kind: 'umeyokoShop',
    zone: 'umeyoko',
    x0: -269.5,
    x1: -260.5,
    z0: 98.2,
    z1: 119.2,
    height: 3.95,
    front: 'north',
    tenant: {
      jp: '壱岐島',
      en: 'IKISHIMA SEAFOOD BAR',
      sub: '長崎壱岐の海鮮酒場 · SHOCHU & FISH',
      bg: '#1f3142',
      fg: '#f7f3e8',
      accent: '#7aa5bf',
      timber: 'oak',
      noren: 'indigo',
      openBar: true,
    },
  },
  {
    id: 'umeyokoColosseo',
    kind: 'umeyokoShop',
    zone: 'umeyoko',
    x0: -260.5,
    x1: -251.5,
    z0: 98.2,
    z1: 119.2,
    height: 3.95,
    front: 'north',
    tenant: {
      jp: 'コロッセオ バル',
      en: 'COLOSSEO BAR',
      sub: 'イタリアンバル · ITALIAN WINE BAR',
      bg: '#612a22',
      fg: '#fff5e4',
      accent: '#dba864',
      timber: 'walnut',
      noren: 'none',
      openBar: true,
    },
  },
  {
    id: 'umeyokoLuvFish',
    kind: 'umeyokoShop',
    zone: 'umeyoko',
    x0: -251.5,
    x1: -242.5,
    z0: 98.2,
    z1: 119.2,
    height: 3.95,
    front: 'north',
    tenant: {
      jp: 'Luv.Fish？大阪',
      en: 'LUV.FISH? OSAKA',
      sub: '魚バル · SEAFOOD STAND & WINE',
      bg: '#1c3540',
      fg: '#f6f2e8',
      accent: '#e08b46',
      timber: 'charcoal',
      noren: 'none',
      openBar: true,
    },
  },

  // ---- 1E. West Boundary Architectural Cores (cleanly framing SW exit & West Cross-Alley) ----
  {
    id: 'umeyokoWestCore',
    kind: 'umeyokoWestCore',
    x0: -298.4,
    x1: -293.0,
    z0: 98.2,
    z1: 118.8,
    height: 3.95,
    front: 'east',
  },
  {
    id: 'umeyokoWestFeatureWall',
    kind: 'umeyokoWestFeatureWall',
    x0: -298.4,
    x1: -296.8,
    z0: 77.0,
    z1: 92.0,
    height: 3.95,
    front: 'east',
  },

  // ==========================================================================
  // ZONE 2: EAST-CENTER DAILY & SWEETS MALL — 10 Verified Tenants
  // (Replaces legacy shoppingLanes.ts KITTE rows cleanly; clears kitteLift!)
  // ==========================================================================

  // ---- 2A. North Daily & Sweets Wall Row (x in [-237.0, -206.0] x z in [68.8, 78.2], facing SOUTH) ----
  {
    id: 'dailyPotama',
    kind: 'dailyShop',
    zone: 'daily',
    x0: -237.0,
    x1: -230.8,
    z0: 68.8,
    z1: 78.2,
    height: 3.95,
    front: 'south',
    tenant: {
      jp: 'ポーたま',
      en: 'PORK TAMAGO ONIGIRI',
      sub: '沖縄ソウルフード · OKINAWA ONIGIRI',
      bg: '#f5f1e8',
      fg: '#22211f',
      accent: '#d6a468',
      timber: 'oak',
      noren: 'potama',
      openBar: true,
    },
  },
  {
    id: 'dailyYotsuba',
    kind: 'dailyShop',
    zone: 'daily',
    x0: -230.8,
    x1: -224.6,
    z0: 68.8,
    z1: 78.2,
    height: 3.95,
    front: 'south',
    tenant: {
      jp: 'よつ葉ホワイトコージ',
      en: 'YOTSUBA WHITE COSY',
      sub: '北海道ミルク＆パフェ · MILK PARFAIT',
      bg: '#f4f6f8',
      fg: '#1f4f73',
      accent: '#5998c2',
      timber: 'stone',
      noren: 'none',
    },
  },
  {
    id: 'dailyMilkDo',
    kind: 'dailyShop',
    zone: 'daily',
    x0: -224.6,
    x1: -218.4,
    z0: 68.8,
    z1: 78.2,
    height: 3.95,
    front: 'south',
    tenant: {
      jp: 'MILK DO dore iku?',
      en: 'MILK DO DORE IKU?',
      sub: '北海道生仕立てドーナツ · FRESH DONUTS',
      bg: '#f5dc78',
      fg: '#25324a',
      accent: '#2a4168',
      timber: 'oak',
      noren: 'none',
    },
  },
  {
    id: 'dailyDelicaKitchen',
    kind: 'dailyShop',
    zone: 'daily',
    x0: -218.4,
    x1: -212.2,
    z0: 68.8,
    z1: 78.2,
    height: 3.95,
    front: 'south',
    tenant: {
      jp: 'デリカキッチン',
      en: 'DELICA KITCHEN',
      sub: '手作り弁当・惣菜 · FRESH DELI & BENTO',
      bg: '#8a3e28',
      fg: '#fff7eb',
      accent: '#e0a960',
      timber: 'oak',
      noren: 'none',
    },
  },
  {
    id: 'dailyCrispSalad',
    kind: 'dailyShop',
    zone: 'daily',
    x0: -212.2,
    x1: -206.0,
    z0: 68.8,
    z1: 78.2,
    height: 3.95,
    front: 'south',
    tenant: {
      jp: 'CRISP SALAD WORKS',
      en: 'CRISP SALAD WORKS',
      sub: 'カスタムチョップドサラダ · CRAFT SALAD',
      bg: '#233028',
      fg: '#f7f9f5',
      accent: '#6fa86f',
      timber: 'stone',
      noren: 'none',
    },
  },

  // ---- 2B. Central Concourse Food Island (x in [-226.5, -210.5] x z in [85.0, 91.2]) ----
  // Leaves 10.5 m open plaza east of うめよこ ring & 6.3 m wide Central Spine south!
  {
    id: 'dailyFreshness',
    kind: 'dailyShop',
    zone: 'daily',
    x0: -226.5,
    x1: -218.5,
    z0: 85.0,
    z1: 91.2,
    height: 3.95,
    front: 'south',
    tenant: {
      jp: 'フレッシュネスバーガー',
      en: 'FRESHNESS BURGER',
      sub: 'ハンドクラフトバーガー · BURGER & CAFE',
      bg: '#2f5938',
      fg: '#fff8ea',
      accent: '#d49a42',
      timber: 'oak',
      noren: 'none',
      openBar: true,
    },
  },
  {
    id: 'dailyAbsinthe',
    kind: 'dailyShop',
    zone: 'daily',
    x0: -218.5,
    x1: -210.5,
    z0: 85.0,
    z1: 91.2,
    height: 3.95,
    front: 'south',
    tenant: {
      jp: 'absinthe org. Salad & Grill',
      en: 'ABSINTHE ORG. SALAD & GRILL',
      sub: '地中海グリル＆サラダ · MEDITERRANEAN CAFE',
      bg: '#3c2e28',
      fg: '#faf0de',
      accent: '#c98850',
      timber: 'walnut',
      noren: 'none',
      openBar: true,
    },
  },

  // ---- 2C. South Daily Anchor Row (x in [-237.0, -206.0] x z in [106.5, 119.2], facing NORTH) ----
  // 100% clear of kitteLift shaft [-236.48, -233.12] x [98.08, 100.92] & landing z in [95.5, 103.5]!
  {
    id: 'dailyTullys',
    kind: 'dailyShop',
    zone: 'daily',
    x0: -237.0,
    x1: -226.7,
    z0: 106.5,
    z1: 119.2,
    height: 3.95,
    front: 'north',
    tenant: {
      jp: 'タリーズコーヒー',
      en: "TULLY'S COFFEE",
      sub: 'スペシャルティコーヒー · SPECIALTY COFFEE',
      bg: '#3b2418',
      fg: '#fbf2e0',
      accent: '#236347',
      timber: 'walnut',
      noren: 'none',
      openBar: true,
    },
  },
  {
    id: 'dailySugiPharmacy',
    kind: 'dailyShop',
    zone: 'daily',
    x0: -226.7,
    x1: -216.4,
    z0: 106.5,
    z1: 119.2,
    height: 3.95,
    front: 'north',
    tenant: {
      jp: 'スギ薬局',
      en: 'SUGI PHARMACY',
      sub: 'ドラッグストア・免税 · DRUG & COSMETICS',
      bg: '#f7f8f9',
      fg: '#b81f24',
      accent: '#c9252c',
      timber: 'stone',
      noren: 'none',
    },
  },
  {
    id: 'dailyFamilyMart',
    kind: 'dailyShop',
    zone: 'daily',
    x0: -216.4,
    x1: -206.0,
    z0: 106.5,
    z1: 119.2,
    height: 3.95,
    front: 'north',
    tenant: {
      jp: 'ファミリーマート',
      en: 'FamilyMart',
      sub: 'コンビニエンスストア · 24H CONVENIENCE',
      bg: '#008c45',
      fg: '#ffffff',
      accent: '#0096d6',
      timber: 'stone',
      noren: 'none',
    },
  },

  // ==========================================================================
  // ZONE 3: SE サンクンガーデン (SUNKEN GARDEN) & GARDEN AVENUE PORTAL
  // ==========================================================================

  // NE travertine retaining wall core overlooking Sunken Garden (north of north mega-pillars z=91.25)
  {
    id: 'sunkenNorthRetainingCore',
    kind: 'sunkenRetainingCore',
    x0: -203.0,
    x1: -189.6,
    z0: 68.8,
    z1: 91.2,
    height: 3.95,
    front: 'south',
  },

  // Fluted travertine mega-pillars with warm base uplights & vertical KITTE banners
  // Placed strictly outside kitteSunkenLift, SE escalator, Central Spine & Garden Ave paths!
  {
    id: 'sunkenPillarWestNorth',
    kind: 'sunkenMegaPillar',
    x0: -204.95,
    x1: -203.85,
    z0: 103.95,
    z1: 105.05,
    height: 4.0,
    front: 'east',
    bannerVariant: 0,
    hasUplight: true,
  },
  {
    id: 'sunkenPillarWestSouth',
    kind: 'sunkenMegaPillar',
    x0: -204.95,
    x1: -203.85,
    z0: 110.95,
    z1: 112.05,
    height: 4.0,
    front: 'east',
    bannerVariant: 1,
    hasUplight: true,
  },
  {
    id: 'sunkenPillarNorthMid',
    kind: 'sunkenMegaPillar',
    x0: -197.35,
    x1: -196.25,
    z0: 91.25,
    z1: 92.35,
    height: 4.0,
    front: 'south',
    bannerVariant: 0,
    hasUplight: true,
  },
  {
    id: 'sunkenPillarNorthEast',
    kind: 'sunkenMegaPillar',
    x0: -191.55,
    x1: -190.45,
    z0: 91.25,
    z1: 92.35,
    height: 4.0,
    front: 'south',
    bannerVariant: 1,
    hasUplight: true,
  },

  // Warm-lit stone retaining bench walls along west Sunken Garden flank (x ~ -205.5)
  {
    id: 'sunkenWestBenchA',
    kind: 'sunkenBenchWall',
    x0: -205.9,
    x1: -205.05,
    z0: 106.0,
    z1: 110.2,
    height: 0.92,
    front: 'east',
  },
  {
    id: 'sunkenWestBenchB',
    kind: 'sunkenBenchWall',
    x0: -205.9,
    x1: -205.05,
    z0: 112.8,
    z1: 117.4,
    height: 0.92,
    front: 'east',
  },

  // Glowing vertical-ribbed glass Garden Avenue Portal wings & slender matte-black columns
  // Strictly clear of SE Garden Avenue passage x in [-200.0, -189.0], z = 120 & SE escalator!
  {
    id: 'gardenAveGlassWestWing',
    kind: 'gardenAveGlassWing',
    x0: -205.8,
    x1: -202.2,
    z0: 118.4,
    z1: 119.55,
    height: 3.92,
    front: 'north',
  },
  {
    id: 'gardenAvePortalColWest',
    kind: 'gardenAvePortalCol',
    x0: -202.15,
    x1: -201.65,
    z0: 118.95,
    z1: 119.45,
    height: 3.92,
    front: 'north',
  },
  {
    id: 'gardenAvePortalColEast',
    kind: 'gardenAvePortalCol',
    x0: -190.85,
    x1: -190.35,
    z0: 118.95,
    z1: 119.45,
    height: 3.92,
    front: 'north',
  },
  {
    id: 'gardenAveGlassEastWing',
    kind: 'gardenAveGlassWing',
    x0: -190.2,
    x1: -189.3,
    z0: 118.2,
    z1: 119.55,
    height: 3.92,
    front: 'west',
  },
] as const

// ----------------------------------------------------------------------------
// 2. Floorplan Registration: Fixtures, Crowd Lanes & 2 Curated Pins
//    (Does NOT re-add the [-299, -189] x [68, 120] floor polygon from westLayout)
// ----------------------------------------------------------------------------

export const kitteB1Plan = floorplan()
const at = kitteB1Plan.at()
const pi = Math.PI
const halfPi = pi / 2

for (const f of kitteB1Fixtures) {
  at.block(KITTE_B1_Y, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, f.x1 - f.x0, f.z1 - f.z0, 0, f.height)
}

// Curated B1 destination pins (complete zh-CN / en / jp copy, 0 CJK in en)
at.pin(
  KITTE_B1_Y,
  -252.0,
  95.0,
  'kitteUmeyoko',
  'mall',
  'KITTE 大阪 B1 うめよこ（梅西横丁）',
  'KITTE Osaka B1 Umeyoko (Umenishi Yokocho)',
  'KITTE大阪 B1 うめよこ',
  'KITTE 大阪地下一层西侧的「うめよこ」横丁美食街，入口悬吊发光环形标志，汇集すし酒場さしす、舎鈴、大阪玉出会津屋、ニカイノオアシス、ニューツルマツ等 17 家大阪名店与立饮酒场。',
  'Lively B1 dining alley in western KITTE Osaka marked by its suspended glowing ring sign, gathering 17 Osaka izakaya, standing bars, sushi, takoyaki and ramen counters including Sushi Sakaba Sashisu, Sharin, Aizuya and Nikaino Oasis.',
)

at.pin(
  KITTE_B1_Y,
  -201.5,
  100.2,
  'kitteSunkenGarden',
  'view',
  'KITTE 大阪 B1 下沉广场（サンクンガーデン）',
  'KITTE Osaka B1 Sunken Garden',
  'KITTE大阪 B1 サンクンガーデン',
  'KITTE 大阪东南侧的地下下沉广场，米白洞石巨柱配底部洗墙上照与 KITTE 竖幅吊旗，衔接玻璃观光电梯、直达 1F 的扶梯以及通往花园大道的发光竖纹玻璃廊道。',
  'Southeast sunken garden plaza in KITTE Osaka B1 framed by up-lit travertine mega-pillars and KITTE banners, connecting the panoramic glass lift, 1F escalator, and the luminous ribbed-glass portal to Garden Avenue.',
)

// Pedestrian crowd lanes complementing westLayout.ts central spine (-291,95)->(-198,95)
at.lane(KITTE_B1_Y, -290.0, 80.0, -239.5, 80.0, 8) // North Yokocho izakaya alley
at.lane(KITTE_B1_Y, -239.5, 81.5, -208.0, 81.5, 6) // Daily & Sweets north concourse
at.lane(KITTE_B1_Y, -264.0, 80.5, -264.0, 95.0, 4) // Center Yokocho cross-alley
at.lane(KITTE_B1_Y, -239.8, 80.5, -239.8, 103.5, 5) // East Yokocho ring-sign cross-axis
at.lane(KITTE_B1_Y, -288.2, 80.5, -288.2, 118.0, 5) // West cross-alley to SW Garden Avenue
at.lane(KITTE_B1_Y, -228.0, 103.8, -206.0, 103.8, 5) // South Daily Mall promenade
at.lane(KITTE_B1_Y, -202.3, 95.0, -202.3, 118.2, 5) // SE Sunken Garden west promenade to Garden Ave
at.lane(KITTE_B1_Y, -202.0, 96.2, -190.0, 96.2, 5) // Sunken Garden -> East B1 concourse

// ----------------------------------------------------------------------------
// 3. Behind-Counter Chefs & Bartenders (Strictly Inside Shop Colliders!)
// ----------------------------------------------------------------------------

export const kitteB1Staff: KitteB1StaffSpec[] = [
  // すし酒場さしす sushi chef (inside [-260.5, -251.5] x [68.8, 76.5], facing south +Z)
  { x: -256.0, y: KITTE_B1_Y, z: 75.5, yaw: 0, role: 'food' },
  // 舎鈴 ramen chef (inside [-251.5, -242.5] x [68.8, 76.5], facing south +Z)
  { x: -247.0, y: KITTE_B1_Y, z: 75.5, yaw: 0, role: 'food' },
  // 大阪玉出 会津屋 takoyaki chef (inside [-296.5, -287.5] x [68.8, 76.5], facing south +Z)
  { x: -292.0, y: KITTE_B1_Y, z: 75.5, yaw: 0, role: 'food' },
  // ニカイノオアシス bartender (inside [-261.0, -251.75] x [83.4, 87.8], facing north -Z)
  { x: -256.4, y: KITTE_B1_Y, z: 84.4, yaw: pi, role: 'food' },
  // 仙台牛たん串 きぐし grill chef (inside [-251.75, -242.5] x [87.8, 92.2], facing south +Z)
  { x: -247.1, y: KITTE_B1_Y, z: 91.2, yaw: 0, role: 'food' },
  // Luv.Fish？大阪 seafood bar host (inside [-251.5, -242.5] x [98.2, 119.2], facing north -Z)
  { x: -247.0, y: KITTE_B1_Y, z: 99.2, yaw: pi, role: 'food' },
  // ポーたま onigiri chef (inside [-237.0, -230.8] x [68.8, 78.2], facing south +Z)
  { x: -233.9, y: KITTE_B1_Y, z: 77.2, yaw: 0, role: 'food' },
  // タリーズコーヒー barista (inside [-237.0, -226.7] x [106.5, 119.2], facing north -Z)
  { x: -231.8, y: KITTE_B1_Y, z: 107.5, yaw: pi, role: 'food' },
]

// ----------------------------------------------------------------------------
// 4. Walkable Standing Meeting Points (6 Spots across Umeyoko & Sunken Garden)
// ----------------------------------------------------------------------------

export const kitteB1MeetingPoints: Spawn[] = [
  { x: -239.5, y: KITTE_B1_Y, z: 95.0, yaw: -halfPi }, // Beneath glowing うめよこ ring sign
  { x: -264.0, y: KITTE_B1_Y, z: 80.5, yaw: halfPi }, // North Yokocho alley center facing Sashisu
  { x: -288.2, y: KITTE_B1_Y, z: 95.0, yaw: halfPi }, // West Yokocho SW Garden Avenue junction
  { x: -229.8, y: KITTE_B1_Y, z: 99.5, yaw: -halfPi }, // Daily Mall forecourt beside kitteLift B1
  { x: -201.5, y: KITTE_B1_Y, z: 100.2, yaw: 0 }, // SE Sunken Garden plaza facing glass lift
  { x: -198.8, y: KITTE_B1_Y, z: 117.6, yaw: pi }, // Garden Avenue fluted-glass portal threshold
]

// ----------------------------------------------------------------------------
// 5. Curated 4K Survey Spots (4 Hero Sightlines)
// ----------------------------------------------------------------------------

export const kitteB1SurveySpots: readonly SurveySpot[] = [
  ['kitte-b1-umeyoko-ring', -233.6, -6, 95.0, -244.0, 95.0, -0.04, 2.8],
  ['kitte-b1-umeyoko-alley', -246.0, -6, 80.2, -266.0, 79.6, -0.02, 2.8],
  ['kitte-b1-daily-mall', -223.8, -6, 96.4, -236.5, 97.6, -0.02, 2.8],
  ['kitte-b1-sunken-garden', -201.4, -6, 97.2, -199.2, 114.0, -0.03, 2.8],
] as const

// Canonical aliases matching OSC / INOGATE layout conventions
export const kitteB1Obstacles: readonly Rect[] = kitteB1Plan.fixtures
export const kitteB1Lanes: readonly Lane[] = kitteB1Plan.lanes
export const kitteB1Places: readonly Place[] = kitteB1Plan.pins
