import {
  localPoint,
  orientedRect,
  type Point,
  type Seat,
  type Spawn,
} from '../../../../core/world.ts'
import { floorplan, type Site } from '../../../../kit/floorplan.ts'
import { chair } from '../../../../kit/seating.ts'
import type { SurveySpot } from '../../surveySpots.ts'
import { fashionable, market, variety } from './shoppingLanes.ts'

// ============================================================================
// Wave 4 — DIAMOR Osaka Underground Architectural Depth (2026-12-15 18:18 JST)
// Pure-Node layout & data contract (ZERO Three.js / core/art.ts imports).
//
// Strictly honors 2026-12-15 real-world ground truth:
//   - NO DIAMOR FIORE (permanently closed 2023-01-10; DT Tower B2F is now DAISO).
//   - NO "DIAMOR Valeria" (non-existent misnomer).
//   - Clears all existing shopRuns, diamorGalleryWells, diamorColumns, ekimae
//     corridors, d31/d33/d39/d41 stairs, and w4-underground-lifts EV-1/3/4 zones.
// ============================================================================

export const DIAMOR_B1_Y = -6

/**
 * East Wing Dining Arcade continuation axis running ESE between
 * Osaka Ekimae Building 4 (north, -v) and Osaka Ekimae Building 3 (south, +v)
 * along the existing B1 corridor [67, 424] -> [134, 457] toward Midosuji.
 */
export const diamorEastWing: Site = {
  x: 67,
  z: 424,
  yaw: Math.atan2(-(457 - 424), 134 - 67),
}

export type DiamorZoneKey = 'market' | 'variety' | 'fashionable' | 'eastWing'

export function diamorZoneSite(zone: DiamorZoneKey): Site {
  switch (zone) {
    case 'market':
      return market
    case 'variety':
      return variety
    case 'fashionable':
      return fashionable
    case 'eastWing':
      return diamorEastWing
  }
}

export type DiamorUnitTheme =
  | 'musiVege'
  | 'saintMarc'
  | 'watanabeEye'
  | 'familyMart'
  | 'sojibou'
  | 'eastRestroom'
  | 'zetteria'
  | 'toTheHerbs'
  | 'fini'
  | 'docomo'
  | 'koban'
  | 'market31'
  | 'marketFlowerFm'
  | 'orihica'
  | 'aceBagsShopIn'
  | 'histoire'
  | 'chanceCenter'
  | 'milanRestrooms'
  | 'desigual'

export interface DiamorUnitBay {
  readonly id: string
  readonly unitNo: string
  readonly zone: DiamorZoneKey
  readonly u0: number
  readonly u1: number
  /** Corridor edge v coordinate (negative = north/east side, positive = south/west side). */
  readonly edge: number
  /** Recessed shop depth behind edge (always > 0, extends outward from corridor). */
  readonly depth: number
  readonly theme: DiamorUnitTheme
  readonly title: string
  readonly jp: string
  readonly sub: string
  readonly bg: string
  readonly fg: string
  readonly accent: string
}

export interface DiamorBenchSpec {
  readonly id: string
  readonly zone: DiamorZoneKey
  readonly u: number
  readonly v: number
  /** Bench local rotation: 0 faces +v (south), Math.PI faces -v (north). */
  readonly faceSign: 1 | -1
  readonly width: number
  readonly depth: number
}

export interface DiamorBladeSignSpec {
  readonly id: string
  readonly zone: DiamorZoneKey
  readonly u: number
  readonly edge: number
  readonly title: string
  readonly sub?: string
  readonly bg: string
  readonly fg: string
  readonly accent: string
}

export interface DiamorPortalPierSpec {
  readonly id: string
  readonly zone: DiamorZoneKey
  readonly u: number
  readonly v: number
  readonly width: number
  readonly depth: number
  readonly height: number
}

export type DiamorStaffSpec = Spawn & { readonly role: 'food' | 'retail' }

// ----------------------------------------------------------------------------
// 1. Verified 2026-12-15 Recessed Architectural Bays (VOID Alcoves Only)
//    Each bay reserves a flush 'subway' floor slab 3.2 m behind `edge` (pushing
//    auto-generated tunnel lining behind our back wall) + a 2.8 m solid volume
//    collider (height 4.18 m) matching the crystal-clear shopfront glazing.
// ----------------------------------------------------------------------------

export const diamorUnitBays: readonly DiamorUnitBay[] = [
  // ---- DIAMOR East Wing Dining Arcade (61–69 + Diamond Police Box) ----
  {
    id: 'ew61MusiVege',
    unitNo: '61',
    zone: 'fashionable',
    u0: 105.6,
    u1: 114.4,
    edge: -5.0,
    depth: 2.8,
    theme: 'musiVege',
    title: 'musi-vege+cafe',
    jp: 'ムシベジプラスカフェ',
    sub: 'STEAMED VEGE & CAFE · 61',
    bg: '#2f4534',
    fg: '#f7f3e6',
    accent: '#9db87e',
  },
  {
    id: 'ew62SaintMarc',
    unitNo: '62',
    zone: 'fashionable',
    u0: 123.8,
    u1: 135.8,
    edge: -5.0,
    depth: 2.8,
    theme: 'saintMarc',
    title: 'サンマルクカフェ +R',
    jp: 'サンマルクカフェ +R',
    sub: 'SAINT-MARC CAFÉ +R · CHOCO CRO · 62',
    bg: '#262220',
    fg: '#f9f1e4',
    accent: '#e8a898',
  },
  {
    id: 'ew63WatanabeEye',
    unitNo: '63',
    zone: 'fashionable',
    u0: 135.8,
    u1: 142.4,
    edge: -5.0,
    depth: 2.8,
    theme: 'watanabeEye',
    title: 'ワタナベ眼科',
    jp: 'ワタナベ眼科',
    sub: 'WATANABE EYE CLINIC · 63',
    bg: '#f2f5f7',
    fg: '#1f4463',
    accent: '#5d9ec4',
  },
  {
    id: 'ew67ToTheHerbs',
    unitNo: '67',
    zone: 'fashionable',
    u0: 140.8,
    u1: 150.2,
    edge: 5.0,
    depth: 2.8,
    theme: 'toTheHerbs',
    title: 'TO THE HERBS',
    jp: 'トゥ・ザ・ハーブズ',
    sub: 'PIZZA & PASTA · 67',
    bg: '#3f281d',
    fg: '#f7e9d2',
    accent: '#788f54',
  },
  {
    id: 'ew64FamilyMart',
    unitNo: '64',
    zone: 'eastWing',
    u0: 10.6,
    u1: 15.8,
    edge: -5.0,
    depth: 2.8,
    theme: 'familyMart',
    title: 'FamilyMart',
    jp: 'ファミリーマート ディアモール東店',
    sub: 'FAMIMA CAFÉ · ATM · 64',
    bg: '#f8fafb',
    fg: '#007a3d',
    accent: '#008ed4',
  },
  {
    id: 'ew65Sojibou',
    unitNo: '65',
    zone: 'eastWing',
    u0: 25.6,
    u1: 34.4,
    edge: -5.0,
    depth: 2.8,
    theme: 'sojibou',
    title: '信州そば処 そじ坊',
    jp: 'そじ坊 ディアモール大阪店',
    sub: 'SHINSHU SOBA NOODLES · 65',
    bg: '#2c231c',
    fg: '#f4e7cf',
    accent: '#c4985a',
  },
  {
    id: 'ewEastRestroom',
    unitNo: 'WC',
    zone: 'eastWing',
    u0: 34.4,
    u1: 39.2,
    edge: -5.0,
    depth: 2.6,
    theme: 'eastRestroom',
    title: 'RESTROOMS · トイレ',
    jp: '東翼トイレ・多機能トイレ',
    sub: 'BARRIER-FREE · EAST WING',
    bg: '#2b322e',
    fg: '#f2eadb',
    accent: '#c8a96e',
  },
  {
    id: 'ew66Zetteria',
    unitNo: '66',
    zone: 'eastWing',
    u0: 6.2,
    u1: 18.8,
    edge: 5.0,
    depth: 2.8,
    theme: 'zetteria',
    title: 'ZETTERIA',
    jp: 'ゼッテリア ディアモール大阪店',
    sub: 'ZEPPIN BURGER & CAFÉ · 66',
    bg: '#241b16',
    fg: '#f7d996',
    accent: '#c76838',
  },
  {
    id: 'ew68Fini',
    unitNo: '68',
    zone: 'eastWing',
    u0: 39.6,
    u1: 45.4,
    edge: 5.0,
    depth: 2.8,
    theme: 'fini',
    title: 'fini',
    jp: 'フィニ ディアモール大阪店',
    sub: 'LADIES SHAVING SALON · 68',
    bg: '#f2ebe0',
    fg: '#5a4638',
    accent: '#caa672',
  },
  {
    id: 'ew69Docomo',
    unitNo: '69',
    zone: 'eastWing',
    u0: 45.4,
    u1: 53.2,
    edge: 5.0,
    depth: 2.8,
    theme: 'docomo',
    title: 'docomo',
    jp: 'ドコモショップ ディアモール大阪店',
    sub: 'NTT DOCOMO SHOP · 69',
    bg: '#c80032',
    fg: '#ffffff',
    accent: '#f5f6f8',
  },
  {
    id: 'ewDiamondKoban',
    unitNo: '交番',
    zone: 'eastWing',
    u0: 63.8,
    u1: 72.2,
    edge: 5.0,
    depth: 2.8,
    theme: 'koban',
    title: 'ダイヤモンド地下街交番',
    jp: '大阪府警 ダイヤモンド地下街交番',
    sub: 'KOBAN · OSAKA PREFECTURAL POLICE',
    bg: '#1c2b40',
    fg: '#f7f4eb',
    accent: '#d9b55c',
  },

  // ---- Market Street Verified Gap Accent Bays (30/31 & 42/43) ----
  {
    id: 'mkt30IceCream',
    unitNo: '30',
    zone: 'market',
    u0: 89.6,
    u1: 96.4,
    edge: -5.45,
    depth: 2.8,
    theme: 'market31',
    title: '31 ICE CREAM',
    jp: 'サーティワンアイスクリーム',
    sub: 'BASKIN-ROBBINS · MARKET ST. · 30',
    bg: '#f8eef4',
    fg: '#d92678',
    accent: '#1a5ba8',
  },
  {
    id: 'mkt42FlowerFm',
    unitNo: '42-43',
    zone: 'market',
    u0: 76.8,
    u1: 85.2,
    edge: 5.45,
    depth: 2.8,
    theme: 'marketFlowerFm',
    title: 'Aoyama Flower Market',
    jp: '青山フラワーマーケット · FamilyMart',
    sub: 'LIVING WITH FLOWERS EVERY DAY · 42/43',
    bg: '#233628',
    fg: '#f4efe3',
    accent: '#78a66a',
  },

  // ---- Variety Street Authentic 2026 Flagship Bays (44, 50/53, 54, 60) ----
  {
    id: 'var50AceBags',
    unitNo: '50-53',
    zone: 'variety',
    u0: 3.6,
    u1: 8.6,
    edge: -5.22,
    depth: 2.8,
    theme: 'aceBagsShopIn',
    title: 'ACE BAGS & shop in',
    jp: 'エースバッグス＆ラゲージ · ショップイン',
    sub: 'LUGGAGE & COSMETICS · 50 / 53',
    bg: '#2a2623',
    fg: '#f2e8d6',
    accent: '#c29963',
  },
  {
    id: 'var54Orihica',
    unitNo: '54',
    zone: 'variety',
    u0: 8.6,
    u1: 16.4,
    edge: -5.22,
    depth: 2.8,
    theme: 'orihica',
    title: 'ORIHICA',
    jp: 'オリヒカ ディアモール大阪店',
    sub: 'MENS & LADIES · THE SHIRTS SHOP · 54',
    bg: '#25272b',
    fg: '#eef6ff',
    accent: '#2c4c78',
  },
  {
    id: 'var44Histoire',
    unitNo: '44',
    zone: 'variety',
    u0: 3.6,
    u1: 11.4,
    edge: 5.23,
    depth: 2.8,
    theme: 'histoire',
    title: 'Histoire',
    jp: 'イストワール ディアモール大阪',
    sub: 'ACCESSORIES & JEWELRY · 44',
    bg: '#f4ede2',
    fg: '#4c3b30',
    accent: '#c9a66b',
  },
  {
    id: 'var60ChanceCenter',
    unitNo: '60',
    zone: 'variety',
    u0: 75.8,
    u1: 81.2,
    edge: -5.22,
    depth: 2.6,
    theme: 'chanceCenter',
    title: 'チャンスセンター',
    jp: 'ディアモール チャンスセンター',
    sub: 'DIAMOR LOTTERY COUNTER · 60',
    bg: '#e5b828',
    fg: '#2c1d12',
    accent: '#c92a2a',
  },

  // ---- Fashionable Street 2026-11-02 Milan West Restrooms & 79 Desigual ----
  {
    id: 'fashMilanRestrooms',
    unitNo: 'WC',
    zone: 'fashionable',
    u0: 11.2,
    u1: 19.6,
    edge: -5.0,
    depth: 2.8,
    theme: 'milanRestrooms',
    title: 'RESTROOMS · トイレ',
    jp: '西側レストルーム (Urban Chic at Milan)',
    sub: 'URBAN CHIC AT MILAN · RENEWED 2026.11.02',
    bg: '#1b3a31',
    fg: '#f5e8cc',
    accent: '#d4b274',
  },
  {
    id: 'fash79Desigual',
    unitNo: '79',
    zone: 'fashionable',
    u0: 10.4,
    u1: 17.4,
    edge: 5.0,
    depth: 2.8,
    theme: 'desigual',
    title: 'Desigual.',
    jp: 'デシグアル ディアモール大阪',
    sub: 'BARCELONA FASHION · 79',
    bg: '#1e1c1d',
    fg: '#ffffff',
    accent: '#d95436',
  },
] as const

// ----------------------------------------------------------------------------
// 2. Market Street East Mouth Arched Portal Piers (u = 144.5)
//    Flanking polygonal limestone piers leave 8.40 m clear central mouth.
// ----------------------------------------------------------------------------

export const marketEastPortalPiers: readonly DiamorPortalPierSpec[] = [
  { id: 'marketPortalNorthPier', zone: 'market', u: 144.5, v: -4.82, width: 0.92, depth: 1.24, height: 4.16 },
  { id: 'marketPortalSouthPier', zone: 'market', u: 144.5, v: 4.82, width: 0.92, depth: 1.24, height: 4.16 },
] as const

// ----------------------------------------------------------------------------
// 3. Sculpted Italian Travertine & Warm-Oak Rest Benches (8 double benches)
//    Strictly positioned on wide promenades (>6.0 m center walkway remains open)
//    and clear of Snow Fantasy tree (u=60), junctions, and EV-1/3/4 zones.
// ----------------------------------------------------------------------------

export const diamorBenches: readonly DiamorBenchSpec[] = [
  // Fashionable Street (Milan Galleria promenades)
  { id: 'diamorFashBench1', zone: 'fashionable', u: 34, v: -3.45, faceSign: 1, width: 2.2, depth: 0.62 },
  { id: 'diamorFashBench2', zone: 'fashionable', u: 48, v: -3.45, faceSign: 1, width: 2.2, depth: 0.62 },
  { id: 'diamorFashBench3', zone: 'fashionable', u: 40, v: 3.45, faceSign: -1, width: 2.2, depth: 0.62 },
  { id: 'diamorFashBench4', zone: 'fashionable', u: 122, v: 3.45, faceSign: -1, width: 2.2, depth: 0.62 },
  // Market Street
  { id: 'diamorMktBench1', zone: 'market', u: 54, v: -3.65, faceSign: 1, width: 2.2, depth: 0.62 },
  { id: 'diamorMktBench2', zone: 'market', u: 108, v: 3.65, faceSign: -1, width: 2.2, depth: 0.62 },
  // East Wing Dining Arcade (clear of Saint-Marc & Sojibou doorways and EV-4 at u=56)
  { id: 'diamorEwBench1', zone: 'fashionable', u: 125.4, v: -3.55, faceSign: 1, width: 2.2, depth: 0.62 },
  { id: 'diamorEwBench2', zone: 'eastWing', u: 36.6, v: -3.55, faceSign: 1, width: 2.2, depth: 0.62 },
] as const

// ----------------------------------------------------------------------------
// 4. Wrought-Iron Hanging Shop Blade Signs across Market, Variety,
//    Fashionable & East Wing (strictly mounted overhead at y_local = 2.94 m)
// ----------------------------------------------------------------------------

export const diamorBladeSigns: readonly DiamorBladeSignSpec[] = [
  // Market Street North (-5.45)
  { id: 'bladeMktTullys', zone: 'market', u: 27, edge: -5.45, title: "TULLY'S", sub: 'COFFEE', bg: '#263829', fg: '#f7f1e3', accent: '#c9a058' },
  { id: 'bladeMktAmos', zone: 'market', u: 41, edge: -5.45, title: "AMO'S STYLE", sub: 'by Triumph', bg: '#6e2d40', fg: '#fff6f8', accent: '#e8b4c4' },
  { id: 'bladeMktMisugi', zone: 'market', u: 68, edge: -5.45, title: '美スギ · SK-II', sub: 'COSMETICS', bg: '#5a1e28', fg: '#fff8f0', accent: '#d8b46a' },
  { id: 'bladeMkt31', zone: 'market', u: 106, edge: -5.45, title: '31 ICE CREAM', sub: 'サーティワン', bg: '#d62872', fg: '#ffffff', accent: '#3d8ee0' },
  { id: 'bladeMktJins', zone: 'market', u: 127, edge: -5.45, title: 'JINS', sub: 'EYEWEAR', bg: '#222428', fg: '#ffffff', accent: '#d44638' },
  // Market Street South (+5.45)
  { id: 'bladeMktKrispy', zone: 'market', u: 36, edge: 5.45, title: 'Krispy Kreme', sub: 'DOUGHNUTS', bg: '#1c5a37', fg: '#ffffff', accent: '#d6323a' },
  { id: 'bladeMktUcc', zone: 'market', u: 54, edge: 5.45, title: 'COFFEE STYLE', sub: 'UCC', bg: '#452b1f', fg: '#f7ebd8', accent: '#c9985a' },
  { id: 'bladeMktKuze', zone: 'market', u: 94, edge: 5.45, title: '久世福商店', sub: 'KUZEFUKU', bg: '#3b2e26', fg: '#f5ebdc', accent: '#b89460' },
  { id: 'bladeMktDoutor', zone: 'market', u: 110, edge: 5.45, title: 'DOUTOR', sub: 'COFFEE', bg: '#2b2420', fg: '#f7d44a', accent: '#f7d44a' },
  { id: 'bladeMktFlower', zone: 'market', u: 126, edge: 5.45, title: 'Aoyama Flower', sub: 'FamilyMart', bg: '#244530', fg: '#f4f0e4', accent: '#7ab86c' },

  // Variety Street
  { id: 'bladeVarOrihica', zone: 'variety', u: 12.5, edge: -5.22, title: 'ORIHICA', sub: 'MENS & LADIES', bg: '#1f2836', fg: '#f0f6ff', accent: '#62a4e8' },
  { id: 'bladeVarSamansa', zone: 'variety', u: 25, edge: -5.22, title: 'Samansa Mos2', sub: 'FASHION', bg: '#5a4636', fg: '#f7efe3', accent: '#cbb08e' },
  { id: 'bladeVarHeart', zone: 'variety', u: 49, edge: -5.22, title: 'Heartdance', sub: 'ACCESSORIES', bg: '#6e3a4a', fg: '#fff4f7', accent: '#e0b8c4' },
  { id: 'bladeVarHistoire', zone: 'variety', u: 7.5, edge: 5.23, title: 'Histoire', sub: 'JEWELRY', bg: '#4e3e34', fg: '#f7eedf', accent: '#d2ae72' },
  { id: 'bladeVarRanda', zone: 'variety', u: 21, edge: 5.23, title: 'RANDA', sub: 'SHOES', bg: '#302926', fg: '#f6eee4', accent: '#c9a675' },
  { id: 'bladeVarZoff', zone: 'variety', u: 54, edge: 5.23, title: 'Zoff', sub: 'EYEWEAR', bg: '#124c8c', fg: '#ffffff', accent: '#74b8f0' },

  // Fashionable Street North (-5.0) — verified 2026 tenants
  { id: 'bladeFashWithGreen', zone: 'fashionable', u: 26, edge: -5.0, title: 'WithGreen', sub: 'SALAD BOWL · 71', bg: '#2c4a32', fg: '#f4f2e8', accent: '#8fc07a' },
  { id: 'bladeFashMuji', zone: 'fashionable', u: 37, edge: -5.0, title: 'MUJIcom', sub: '無印良品 · 72', bg: '#7f1a24', fg: '#fff8f2', accent: '#e8ddd0' },
  { id: 'bladeFashRope', zone: 'fashionable', u: 47, edge: -5.0, title: 'Rope picnic', sub: 'ロペピクニック · 73', bg: '#3c2e38', fg: '#f9f0f4', accent: '#d89ab4' },
  { id: 'bladeFashOsakaSvc', zone: 'fashionable', u: 59, edge: -5.0, title: '大阪市梅田', sub: 'サービスカウンター · 75', bg: '#1a4272', fg: '#ffffff', accent: '#7cc0f2' },
  { id: 'bladeFashKeyuca', zone: 'fashionable', u: 70, edge: -5.0, title: 'KEYUCA', sub: 'DIANA · 77/78', bg: '#3d3630', fg: '#f5eee3', accent: '#c7a976' },
  // Fashionable Street South (+5.0)
  { id: 'bladeFashDesigual', zone: 'fashionable', u: 14, edge: 5.0, title: 'Desigual.', sub: '79', bg: '#1e1c1d', fg: '#ffffff', accent: '#d95436' },
  { id: 'bladeFashTea18', zone: 'fashionable', u: 68, edge: 5.0, title: 'TEA18', sub: '台湾茶 · 84', bg: '#2d473a', fg: '#f6efe0', accent: '#d8b464' },
  { id: 'bladeFashHarbs', zone: 'fashionable', u: 109, edge: 5.0, title: 'HARBS', sub: 'CAKE & CAFE · 85', bg: '#3e2d22', fg: '#f7ebd8', accent: '#d6b372' },
  { id: 'bladeFashAntico', zone: 'fashionable', u: 121, edge: 5.0, title: 'ANTICOCAFFÈ', sub: 'ALAVIS · SUBWAY · 86/87', bg: '#2c221b', fg: '#f5e4c8', accent: '#c89252' },
  { id: 'bladeFashHerbs', zone: 'fashionable', u: 145, edge: 5.0, title: 'TO THE HERBS', sub: 'PIZZA & PASTA · 67', bg: '#452a1e', fg: '#f7ead6', accent: '#809b58' },

  // East Wing
  { id: 'bladeEwSaintMarc', zone: 'fashionable', u: 136, edge: -5.0, title: '+R', sub: 'サンマルクカフェ', bg: '#24201e', fg: '#f5c2b4', accent: '#e8a898' },
  { id: 'bladeEwZetteria', zone: 'eastWing', u: 12.5, edge: 5.0, title: 'ZETTERIA', sub: 'ゼッテリア · 66', bg: '#291e18', fg: '#f7d996', accent: '#c76838' },
  { id: 'bladeEwSojibou', zone: 'eastWing', u: 30, edge: -5.0, title: 'そじ坊', sub: '信州そば · 65', bg: '#2c231c', fg: '#f4e7cf', accent: '#c4985a' },
  { id: 'bladeEwDocomo', zone: 'eastWing', u: 49, edge: 5.0, title: 'docomo', sub: 'ドコモショップ · 69', bg: '#c80032', fg: '#ffffff', accent: '#ffffff' },
  { id: 'bladeEwKoban', zone: 'eastWing', u: 68, edge: 5.0, title: '交番 KOBAN', sub: 'ダイヤモンド地下街', bg: '#1c2b40', fg: '#ffffff', accent: '#e0bc62' },
] as const

// ----------------------------------------------------------------------------
// 5. Floorplan Assembly (East Wing Slabs, Recessed Bay Alcoves, Colliders,
//    Curated Pins, and Clear Bidirectional Crowd Lanes)
// ----------------------------------------------------------------------------

export const diamorDepthPlan = floorplan()

// Reserve recessed 'subway' floor alcoves & solid shop interior volume colliders
// for every verified 2026 bay (mirrors shoppingLanes.ts row() pattern so
// exposedEdges pushes generic subway walls behind our 2.8 m shop interiors).
for (const bay of diamorUnitBays) {
  const site = diamorZoneSite(bay.zone)
  const p = diamorDepthPlan.at(site)
  const sign = Math.sign(bay.edge)
  const zInner = sign < 0 ? Math.min(bay.edge - (bay.depth + 0.35), -4.0) : 4.0
  const zOuter = sign < 0 ? -4.0 : Math.max(bay.edge + (bay.depth + 0.35), 4.0)
  p.floor(DIAMOR_B1_Y, bay.u0 - 0.35, zInner, bay.u1 + 0.35, zOuter, 'subway')
  p.block(
    DIAMOR_B1_Y,
    (bay.u0 + bay.u1) * 0.5,
    bay.edge + sign * (bay.depth * 0.5),
    bay.u1 - bay.u0,
    bay.depth,
    0,
    4.18,
  )
}

// Market Street East Mouth Portal polygonal limestone piers
for (const pier of marketEastPortalPiers) {
  const p = diamorDepthPlan.at(diamorZoneSite(pier.zone))
  p.block(DIAMOR_B1_Y, pier.u, pier.v, pier.width, pier.depth, 0, pier.height)
}

// Bench colliders (low height = 0.48 m so third-person camera clears smoothly)
for (const bench of diamorBenches) {
  const p = diamorDepthPlan.at(diamorZoneSite(bench.zone))
  p.block(DIAMOR_B1_Y, bench.u, bench.v, bench.width, bench.depth, 0, 0.48)
}

// Bidirectional Crowd Lanes across East Wing & Fashionable/Variety/Market
const fashPlan = diamorDepthPlan.at(fashionable)
const ewPlan = diamorDepthPlan.at(diamorEastWing)
const mktPlan = diamorDepthPlan.at(market)
const varPlan = diamorDepthPlan.at(variety)

// Market Street bidirectional promenade lanes (clear of v = ±3.65 benches)
mktPlan.lane(DIAMOR_B1_Y, 26, -1.65, 143, -1.65, 16)
mktPlan.lane(DIAMOR_B1_Y, 143, 1.65, 26, 1.65, 16)
// Variety Street bidirectional lanes
varPlan.lane(DIAMOR_B1_Y, 8, -1.5, 82, -1.5, 10)
varPlan.lane(DIAMOR_B1_Y, 82, 1.5, 8, 1.5, 10)
// Fashionable Street bidirectional lanes (clearing Snow Fantasy tree u=60 r=1.44 & benches v=±3.45)
fashPlan.lane(DIAMOR_B1_Y, 12, -2.15, 152, -2.15, 18)
fashPlan.lane(DIAMOR_B1_Y, 152, 2.15, 12, 2.15, 18)
// East Wing Dining Arcade bidirectional lanes toward Midosuji (clearing EV-4 landing at u=56, v=-2.07)
ewPlan.lane(DIAMOR_B1_Y, 2, -0.95, 72, -0.95, 12)
ewPlan.lane(DIAMOR_B1_Y, 72, 1.85, 2, 1.85, 12)

// Curated Bilingual Pins (all placed on verified walkable promenade centers!)
fashPlan.pin(
  DIAMOR_B1_Y,
  129.8,
  -1.8,
  'diamorSaintMarc',
  'mall',
  '圣摩珂咖啡 +R (DIAMOR 东翼)',
  'Saint-Marc Café +R (Diamor East Wing)',
  'サンマルクカフェ +R ディアモール大阪店',
  '位于大阪站前第 3、4 大楼之间的 DIAMOR 东翼餐饮长廊（62 号），以深砖门头、圆形 +R 标志与招牌巧克力可颂闻名。',
  'Flagship Saint-Marc Café +R on the Diamor East Wing dining arcade between Osaka Ekimae Buildings 3 & 4.',
  { aliases: ['Saint-Marc', 'サンマルクカフェ', '东翼', 'East Wing'] },
)

ewPlan.pin(
  DIAMOR_B1_Y,
  12.5,
  1.6,
  'diamorZetteria',
  'mall',
  'ZETTERIA 泽特里亚汉堡咖啡',
  'ZETTERIA Diamor Osaka',
  'ゼッテリア ディアモール大阪店',
  'DIAMOR 东翼餐饮街（66 号）的精品汉堡咖啡馆，相邻 65 号信州荞麦面そじ坊与 64 号全家便利店。',
  'Gourmet burger café on the Diamor East Wing dining arcade opposite Sojibou soba and FamilyMart.',
  { aliases: ['ゼッテリア', 'Lotteria', 'Zetteria'] },
)

ewPlan.pin(
  DIAMOR_B1_Y,
  68.0,
  1.6,
  'diamorPoliceBox',
  'view',
  '钻石地下街交番',
  'Diamond Underground Police Box',
  '大阪府警 ダイヤモンド地下街交番',
  '位于 DIAMOR 东翼东端往御堂筋方向的地下街交番，门口悬有红色交番灯与大阪府警旭日章。',
  'Osaka Prefectural Police box (Koban) at the east end of Diamor East Wing toward Midosuji.',
  { aliases: ['Koban', '交番', '警察', 'Police'] },
)

mktPlan.pin(
  DIAMOR_B1_Y,
  141.0,
  0.0,
  'diamorMarketPortal',
  'view',
  'DIAMOR 市场街东入口拱廊',
  'Diamor Market Street East Portal',
  'ディアモール大阪 マーケットストリート 東入口',
  '连接阪神百货与东梅田方向的市场街入口，以深棕拱形门梁、多边形石灰岩柱面与墨绿发光钢拱肋为标志。',
  'East entrance portal of Market Street featuring the dark-brown Italian arch lintel, polygonal limestone piers, and illuminated green steel ribs.',
  { aliases: ['Market Street', 'マーケットストリート', '市场街'] },
)

varPlan.pin(
  DIAMOR_B1_Y,
  12.5,
  -1.4,
  'diamorVarietyOrihica',
  'mall',
  'DIAMOR 百货街 · ORIHICA',
  'Diamor Variety Street / ORIHICA',
  'ディアモール大阪 バラエティストリート · ORIHICA',
  '以暖红砖拱柱、高处垂挂绿植与意式波浪石材镶边地坪闻名的百货街，沿街汇聚 ORIHICA、Histoire、RANDA 与 Zoff。',
  'Terracotta-brick Variety Street lined with elevated ivy planters, wavy terrazzo inlays, and ORIHICA menswear.',
  { aliases: ['Variety Street', 'バラエティストリート', 'ORIHICA', 'オリヒカ'] },
)

fashPlan.pin(
  DIAMOR_B1_Y,
  15.4,
  -1.6,
  'diamorMilanRestrooms',
  'view',
  'DIAMOR 米兰风西侧洗手间 · MUJIcom',
  'Diamor Milan Restrooms & West Fashionable St.',
  'ディアモール大阪 西側レストルーム (Urban Chic at Milan)',
  '2026 年 11 月 2 日焕新开放的「Urban Chic at Milan」主题西侧洗手间拱门，向东衔接 WithGreen、MUJIcom 与时尚街采光廊。',
  'Newly renovated Urban Chic at Milan west restroom portal (reopened Nov 2, 2026) beside WithGreen and MUJIcom on Fashionable Street.',
  { aliases: ['MUJIcom', 'WithGreen', 'Urban Chic at Milan', 'トイレ', 'Restrooms'] },
)

// ----------------------------------------------------------------------------
// 6. Interactive Rest Bench Seating (diamorDepthSeats: 16 seats across 8 benches)
// ----------------------------------------------------------------------------

export const diamorDepthSeats: Seat[] = diamorBenches.flatMap((b) => {
  const site = diamorZoneSite(b.zone)
  const localYaw = b.faceSign > 0 ? 0 : Math.PI
  return [-0.54, 0.54].map((du, i) =>
    chair(
      site,
      `${b.id}_${i + 1}`,
      DIAMOR_B1_Y,
      b.u + du,
      b.v + b.faceSign * 0.04,
      localYaw,
      0.45,
      b.u + du,
      b.v + b.faceSign * 0.88,
    ),
  )
})

// ----------------------------------------------------------------------------
// 7. Staff & Evening Visitors (diamorDepthStaff & diamorDepthMeetingPoints)
// ----------------------------------------------------------------------------

function staffAt(
  zone: DiamorZoneKey,
  u: number,
  v: number,
  localYaw: number,
  role: 'food' | 'retail',
): DiamorStaffSpec {
  const site = diamorZoneSite(zone)
  const [x, z] = localPoint(site.x, site.z, site.yaw, u, v)
  return { x, y: DIAMOR_B1_Y, z, yaw: site.yaw + localYaw, role }
}

function visitorAt(zone: DiamorZoneKey, u: number, v: number, localYaw: number): Spawn {
  const site = diamorZoneSite(zone)
  const [x, z] = localPoint(site.x, site.z, site.yaw, u, v)
  return { x, y: DIAMOR_B1_Y, z, yaw: site.yaw + localYaw }
}

export const diamorDepthStaff: DiamorStaffSpec[] = [
  // Diamond Underground Police Box officer stationed inside Koban counter bay (edge +5.0)
  staffAt('eastWing', 67.8, 5.65, Math.PI, 'retail'),
  // East Wing Saint-Marc Café +R barista inside counter bay (edge -5.0)
  staffAt('fashionable', 129.6, -5.65, 0, 'food'),
  // East Wing ZETTERIA burger café staff inside counter bay (edge +5.0)
  staffAt('eastWing', 12.6, 5.65, Math.PI, 'food'),
  // East Wing Sojibou soba staff inside counter bay (edge -5.0)
  staffAt('eastWing', 29.8, -5.65, 0, 'food'),
  // Variety Street ORIHICA menswear stylist inside shop bay (edge -5.22)
  staffAt('variety', 12.4, -5.88, 0, 'retail'),
  // Market Street Aoyama Flower Market florist inside flower stall bay (edge +5.45)
  staffAt('market', 81.2, 6.1, Math.PI, 'retail'),
]

export const diamorDepthMeetingPoints: Spawn[] = [
  // Market Street East Portal & mid-street evening shoppers
  visitorAt('market', 139.0, -2.4, 0.45),
  visitorAt('market', 136.5, 2.3, -2.65),
  visitorAt('market', 92.8, -3.5, Math.PI),
  visitorAt('market', 81.0, 3.4, 0.15),
  visitorAt('market', 64.0, -2.8, 1.35),
  // Variety Street window-shoppers outside ORIHICA, Histoire & Zoff
  visitorAt('variety', 12.8, -3.3, Math.PI),
  visitorAt('variety', 14.2, -2.9, -2.85),
  visitorAt('variety', 7.4, 3.3, 0.12),
  visitorAt('variety', 54.5, 2.8, 0.25),
  // Fashionable Street Milan Restrooms, MUJIcom & Galleria strollers
  visitorAt('fashionable', 15.6, -3.2, Math.PI),
  visitorAt('fashionable', 14.2, 3.2, 0.18),
  visitorAt('fashionable', 38.0, -2.6, Math.PI),
  visitorAt('fashionable', 71.0, 2.7, -0.22),
  // East Wing Dining Arcade evening diners (Saint-Marc +R, ZETTERIA, Sojibou, docomo, Police Box)
  visitorAt('fashionable', 127.8, -3.3, Math.PI),
  visitorAt('fashionable', 132.2, -3.1, -2.9),
  visitorAt('fashionable', 145.5, 3.1, 0.15),
  visitorAt('eastWing', 11.4, 3.1, 0.1),
  visitorAt('eastWing', 14.6, -3.1, Math.PI),
  visitorAt('eastWing', 28.4, -3.0, Math.PI),
  visitorAt('eastWing', 48.5, 3.1, 0.2),
  visitorAt('eastWing', 65.8, 2.7, 0.45),
]

// ----------------------------------------------------------------------------
// 8. Curated 4K Survey Spots (6 unobstructed views across all 4 DIAMOR zones)
// ----------------------------------------------------------------------------

function spotAt(
  name: string,
  zone: DiamorZoneKey,
  u: number,
  v: number,
  tu: number,
  tv: number,
  pitch = -0.05,
  d = 3.4,
): SurveySpot {
  const site = diamorZoneSite(zone)
  const [x, z] = localPoint(site.x, site.z, site.yaw, u, v)
  const [tx, tz] = localPoint(site.x, site.z, site.yaw, tu, tv)
  return [name, +x.toFixed(2), DIAMOR_B1_Y, +z.toFixed(2), +tx.toFixed(2), +tz.toFixed(2), pitch, d]
}

export const diamorDepthSurveySpots: readonly SurveySpot[] = [
  // 1. Market Street East Mouth dark-brown arch portal + green illuminated ribs looking west
  spotAt('diamor-market-east-portal', 'market', 152.5, 0.2, 124.0, 0.0, -0.06, 3.6),
  // 2. Variety Street warm terracotta-brick pilasters, elevated ivy planters, wavy terrazzo & ORIHICA flagship
  spotAt('diamor-variety-orihica', 'variety', 21.5, 1.6, 12.0, -4.8, -0.04, 3.3),
  // 3. Fashionable Street 2026-11-02 Urban Chic at Milan West Restrooms portal, Desigual & Galleria banners
  spotAt('diamor-fashionable-milan-wc', 'fashionable', 23.5, 1.6, 15.0, -4.6, -0.05, 3.4),
  // 4. East Wing Dining Arcade — Saint-Marc Café +R flagship facade & terracotta/white mosaic floor
  spotAt('diamor-east-saintmarc', 'fashionable', 124.2, 2.1, 130.5, -4.8, -0.04, 3.3),
  // 5. East Wing Dining Arcade — ZETTERIA burger café, FamilyMart, Sojibou & travertine arcade
  spotAt('diamor-east-zetteria', 'eastWing', 4.5, -1.6, 14.5, 4.6, -0.04, 3.3),
  // 6. East Wing East End — Diamond Underground Police Box (Koban red globe lamp & crest) & docomo
  spotAt('diamor-east-police-box', 'eastWing', 60.5, -1.4, 68.0, 4.8, -0.04, 3.3),
] as const

// Exported bounding box helper for collision/lift clearance verification
export function diamorDepthFixtureRects() {
  return diamorDepthPlan.fixtures
}

// Sanity helper for any bay's world AABB (used in coordination & verification)
export function bayWorldRect(bay: DiamorUnitBay) {
  const site = diamorZoneSite(bay.zone)
  const sign = Math.sign(bay.edge)
  const [x, z] = localPoint(site.x, site.z, site.yaw, (bay.u0 + bay.u1) * 0.5, bay.edge + sign * (bay.depth * 0.5))
  return orientedRect(DIAMOR_B1_Y, x, z, bay.u1 - bay.u0, bay.depth, site.yaw)
}

export const diamorDepthBounds = {
  y: DIAMOR_B1_Y,
  x0: -70,
  x1: 162,
  z0: 238,
  z1: 468,
} as const

export const diamorDepthInfoPoints: readonly Point[] = [
  localPoint(market.x, market.z, market.yaw, 144.5, 0),
  localPoint(variety.x, variety.z, variety.yaw, 12.5, 0),
  localPoint(fashionable.x, fashionable.z, fashionable.yaw, 15.4, 0),
  localPoint(fashionable.x, fashionable.z, fashionable.yaw, 129.8, 0),
  localPoint(diamorEastWing.x, diamorEastWing.z, diamorEastWing.yaw, 68.0, 0),
]
