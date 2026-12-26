import {
  inRing,
  localPoint,
  type Area,
  type Lane,
  type Place,
  type Point,
  type Ramp,
  type Rect,
  type Spawn,
} from '../../../../core/world.ts'
import { floorplan, wallRuns } from '../../../../kit/floorplan.ts'
import type { SurveySpot } from '../../surveySpots.ts'
import {
  GFO_LEVELS,
  GFO_LIFT_SHAFTS,
  GFO_SLAB_METRICS,
  SOUTH_9F_TERRACE_RING,
  SOUTH_TOWER_A_RING,
  SOUTH_UPPER_RING,
  southWing,
} from './gfoCoreLayout.ts'

// ============================================================================
// Phase 2A — Grand Front Osaka South 7F–9F Pure-Node Spatial & Collision Contract
//   - 7F (y = 26.0, H = 3.5 m): うめきたダイニング (Umekita Dining) — caps the
//       Wishbone Atrium cleanly; walk-in THE CITY BAKERY BRASSERIE RUBIN,
//       open-front Bar Español LA BODEGA (curved wood valance + wrought-iron
//       rail), 鶴橋焼肉 白雲台 (vermilion noren), & 9 verified dining bays!
//   - 8F (y = 29.5, H = 3.5 m): うめきたダイニング Upscale Evening Gallery —
//       魚匠 銀平, JOE'S SHANGHAI NEW YORK, 寿しあや瀬, 神戸牛ステーキ 村かみ,
//       PIZZERIA e TRATTORIA DA BOCCIANO!, & BALILax THE GARDEN Umeda.
//   - 9F (y = 33.0):
//       * Indoor Tower A (SOUTH_TOWER_A_RING, ceiling y = 37.8 m):
//         THE COSMOPOLITAN GRILL | BAR | TERRACE (south glazed pavilion) +
//         Tower A Office Sky Lobby (ファミマ!!, 4 TELECUBE booths, reception &
//         10F–38F office security turnstiles) enclosing BOTH South lifts & 8F→9F!
//       * Outdoor 南館テラスガーデン (SOUTH_9F_TERRACE_RING, style: 'roofGarden'):
//         100% OPEN TWILIGHT SKY (ZERO roof/slab/ceiling!), curved solar-panel
//         outer rail, pale stone promenade, lawn berms, evergreen trees, warm
//         bollards/uplights & matte-brown central cylindrical pavilion!
//
// ZERO Three.js / core/art.ts imports — directly loadable under Node
// `--experimental-strip-types`. Baseline date: 2026-12-15 18:18 JST twilight.
// ============================================================================

export type GfoSouthTopFloorNum = 7 | 8 | 9
export type GfoSouthTopFloorY = 26 | 29.5 | 33
export type GfoFaceDir = '+u' | '-u' | '+v' | '-v'

export type GfoBoxUV = {
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
}

export type GfoSouthTopEscalatorSpec = {
  readonly id: 'esc6to7' | 'esc7to8' | 'esc8to9'
  readonly bank: 'south' | 'north'
  readonly fromFloor: 6 | 7 | 8
  readonly toFloor: 7 | 8 | 9
  readonly fromY: 22 | 26 | 29.5
  readonly toY: 26 | 29.5 | 33
  readonly rise: 4 | 3.5
  readonly from: readonly [u: number, v: number]
  readonly to: readonly [u: number, v: number]
  readonly w: number
  readonly well: GfoBoxUV
  readonly upJp: string
  readonly upEn: string
  readonly downJp: string
  readonly downEn: string
}

export type GfoSouthTopShopStyle =
  | 'kisuke'
  | 'ishizuki'
  | 'grillOmiya'
  | 'nishiya'
  | 'nurukanSato'
  | 'umaya'
  | 'pieno'
  | 'bincho'
  | 'omoni'
  | 'joesShanghai'
  | 'ayase'
  | 'murakami'
  | 'daBocciano'
  | 'balilax'
  | 'famima'
  | 'restroom'

export type GfoSouthTopShopSpec = {
  readonly id: string
  readonly floor: GfoSouthTopFloorNum
  readonly y: GfoSouthTopFloorY
  readonly name: string
  readonly sub: string
  readonly style: GfoSouthTopShopStyle
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
  readonly height: number
  readonly front: GfoFaceDir
  readonly secondaryFront?: GfoFaceDir
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly accent: string
}

export type GfoSouthTopFixtureKind =
  | 'diningGuideKiosk'
  | 'diningBench'
  | 'rubinWall'
  | 'rubinCounter'
  | 'rubinTable'
  | 'bodegaWall'
  | 'bodegaBar'
  | 'bodegaRailPier'
  | 'hakuundaiWall'
  | 'hakuundaiBooth'
  | 'hakuundaiCounter'
  | 'hakuundaiEasel'
  | 'gimpeiWall'
  | 'gimpeiCounter'
  | 'gimpeiTable'
  | 'lounge8fSofa'
  | 'lounge8fPlanter'
  | 'cosmoWall'
  | 'cosmoBarMain'
  | 'cosmoBarWing'
  | 'cosmoTable'
  | 'cosmoHostDesk'
  | 'towerATelecube'
  | 'towerAReception'
  | 'towerAGateBank'
  | 'towerALoungeBench'
  | 'terracePavilion'
  | 'terraceBerm'
  | 'terraceBench'
  | 'terracePlanter'

export type GfoSouthTopFixtureSpec = {
  readonly id: string
  readonly floor: GfoSouthTopFloorNum
  readonly y: GfoSouthTopFloorY
  readonly kind: GfoSouthTopFixtureKind
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly yaw: number
  readonly height: number
  readonly label?: string
  readonly sub?: string
  readonly variant?: number
}

export type GfoSouthTopStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

export type GfoSouthTopCameraCeiling = {
  readonly id: string
  readonly y: GfoSouthTopFloorY
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly holes: Point[][]
  readonly ramps: readonly Ramp[]
}

export type GfoDoorPortalSpec = {
  readonly id: 'southFoyerTerrace' | 'cosmopolitanTerrace' | 'westSkyLobbyTerrace'
  readonly edgeAxis: 'v' | 'u'
  readonly center: readonly [u: number, v: number]
  readonly width: number
  readonly bridgeBox: GfoBoxUV
  readonly labelJp: string
  readonly labelEn: string
}

// ----------------------------------------------------------------------------
// 1. Canonical Floor Elevations, Ceiling Metrics & Local <-> World Helpers
// ----------------------------------------------------------------------------

export const GFO_SOUTH_7F_Y: GfoSouthTopFloorY = GFO_LEVELS['7F'] // 26
export const GFO_SOUTH_8F_Y: GfoSouthTopFloorY = GFO_LEVELS['8F'] // 29.5
export const GFO_SOUTH_9F_Y: GfoSouthTopFloorY = GFO_LEVELS['9F'] // 33

export const GFO_SOUTH_9F_INDOOR_CEILING_Y = 37.8 as const
export const GFO_SOUTH_9F_INDOOR_CAMERA_CLEAR = 4.45 as const
export const GFO_SOUTH_9F_INDOOR_CAMERA_TOP = 38.2 as const
// Signal for Phase 2 integrator -> grandFront.ts: lift opaque towerACollar office panes
// cleanly above 9F Cosmopolitan & Sky Lobby ceiling (y >= 37.85) so 9F glazing stays 100% clear!
export const gfoSouth9fTowerACollarMinY = 37.85 as const

export const GFO_SOUTH_TOP_CEILINGS: Readonly<
  Record<
    7 | 8,
    {
      readonly y: 26 | 29.5
      readonly ceilingY: number
      readonly shopH: number
      readonly cameraClear: number
      readonly cameraTop: number
    }
  >
> = {
  7: {
    y: 26,
    ceilingY: GFO_SLAB_METRICS['7F'].ceilingY!, // 29.08
    shopH: 3.0,
    cameraClear: GFO_SLAB_METRICS['7F'].cameraClear!, // 2.86
    cameraTop: 29.5,
  },
  8: {
    y: 29.5,
    ceilingY: GFO_SLAB_METRICS['8F'].ceilingY!, // 32.58
    shopH: 3.0,
    cameraClear: GFO_SLAB_METRICS['8F'].cameraClear!, // 2.86
    cameraTop: 33.0,
  },
} as const

export function southToWorld(u: number, v: number): Point {
  return localPoint(southWing.x, southWing.z, southWing.yaw, u, v)
}

export function ringToWorld(ring: readonly Point[]): Point[] {
  return ring.map(([u, v]) => southToWorld(u, v))
}

export function boxToRingUV(b: GfoBoxUV, pad = 0): Point[] {
  return [
    [b.u0 - pad, b.v0 - pad],
    [b.u1 + pad, b.v0 - pad],
    [b.u1 + pad, b.v1 + pad],
    [b.u0 - pad, b.v1 + pad],
  ]
}

// ----------------------------------------------------------------------------
// 2. Stacked Paired Escalators (6F <-> 7F <-> 8F <-> 9F)
//    Exact alignment with gfoSouthMidLayout.ts (u = -27.75, w = 1.72) &
//    gfoCoreLayout.ts southCentralBankSouth / southCentralBankNorth!
// ----------------------------------------------------------------------------

const ESC_U = -27.75
const ESC_W = 1.72 // paired total width 3.44 m -> u in [-29.47, -26.03] inside [-30.5, -25.0]

export const GFO_SOUTH_TOP_ESCALATORS: readonly GfoSouthTopEscalatorSpec[] = [
  {
    id: 'esc6to7',
    bank: 'south',
    fromFloor: 6,
    toFloor: 7,
    fromY: 22,
    toY: 26,
    rise: 4,
    from: [ESC_U, -52.0],
    to: [ESC_U, -61.5],
    w: ESC_W,
    well: { u0: ESC_U - ESC_W, u1: ESC_U + ESC_W, v0: -61.5, v1: -52.0 },
    upJp: '7F うめきたダイニング・LA BODEGA・白雲台',
    upEn: '7F Umekita Dining · LA BODEGA · Hakuundai',
    downJp: '6F 紀伊國屋書店・伊東屋・西北展望ラウンジ',
    downEn: '6F Kinokuniya · Itoya · NW Overlook',
  },
  {
    id: 'esc7to8',
    bank: 'north',
    fromFloor: 7,
    toFloor: 8,
    fromY: 26,
    toY: 29.5,
    rise: 3.5,
    from: [ESC_U, -73.0],
    to: [ESC_U, -81.0],
    w: ESC_W,
    well: { u0: ESC_U - ESC_W, u1: ESC_U + ESC_W, v0: -81.0, v1: -73.0 },
    upJp: '8F うめきたダイニング・魚匠 銀平・村かみ',
    upEn: "8F Umekita Dining · Gimpei · Joe's Shanghai",
    downJp: '7F うめきたダイニング・THE CITY BAKERY RUBIN',
    downEn: '7F Umekita Dining · Brasserie Rubin',
  },
  {
    id: 'esc8to9',
    bank: 'south',
    fromFloor: 8,
    toFloor: 9,
    fromY: 29.5,
    toY: 33,
    rise: 3.5,
    from: [ESC_U, -61.0],
    to: [ESC_U, -52.5],
    w: ESC_W,
    well: { u0: ESC_U - ESC_W, u1: ESC_U + ESC_W, v0: -61.0, v1: -52.5 },
    upJp: '9F 南館テラスガーデン・THE COSMOPOLITAN・タワーA',
    upEn: '9F Terrace Garden · THE COSMOPOLITAN · Tower A',
    downJp: '8F うめきたダイニング・BALILax・銀平',
    downEn: '8F Umekita Dining · BALILax · Gimpei',
  },
] as const

// Exact 6F ceiling cutout polygon in southWing local coords for Phase 2 integrator -> gfoSouthMidArt.ts
export const gfoSouth6fSoffitCuts: readonly Point[][] = [boxToRingUV(GFO_SOUTH_TOP_ESCALATORS[0].well, 0.14)]

// Protected South dual-core lift shafts (B1–9F; 100% clear on 7F, 8F, 9F!)
export const GFO_SOUTH_TOP_LIFT_SHAFTS = [
  GFO_LIFT_SHAFTS.grandFrontSouthLift,
  GFO_LIFT_SHAFTS.gfoSouthEastLift,
] as const

// ----------------------------------------------------------------------------
// 3. Key Feature Zone Bounds & 9F Indoor <-> Open-Sky Terrace Doorway Portals
// ----------------------------------------------------------------------------

// 7F Hero Open Walk-In & Open-Front Dining Zones
export const GFO_SOUTH_7F_RUBIN_BOUNDS: GfoBoxUV = { u0: -1.0, u1: 13.5, v0: -14.0, v1: 6.0 }
export const GFO_SOUTH_7F_BODEGA_BOUNDS: GfoBoxUV = { u0: 12.5, u1: 27.5, v0: -45.5, v1: -27.5 }
export const GFO_SOUTH_7F_HAKUUNDAI_BOUNDS: GfoBoxUV = { u0: -49.5, u1: -36.0, v0: -88.5, v1: -73.0 }

// 8F Hero Open-Front Kappo Seafood Zone (魚匠 銀平)
export const GFO_SOUTH_8F_GIMPEI_BOUNDS: GfoBoxUV = { u0: -18.5, u1: -5.0, v0: -88.5, v1: -72.0 }

// 9F Indoor Zones (strictly inside SOUTH_TOWER_A_RING)
export const GFO_SOUTH_9F_COSMOPOLITAN_BOUNDS: GfoBoxUV = { u0: -18.5, u1: 18.2, v0: -62.5, v1: -45.4 }
export const GFO_SOUTH_9F_SKYLOBBY_BOUNDS: GfoBoxUV = { u0: -39.5, u1: 19.8, v0: -96.5, v1: -63.0 }
export const GFO_SOUTH_9F_OFFICE_GATES_V = -96.5 as const

// Three grand wide open glazed doorway portals bridging SOUTH_TOWER_A_RING <-> SOUTH_9F_TERRACE_RING
// (sealing the 0.45–0.55 m structural ring offset cleanly so bake pc.union welds 9F indoor & outdoor!).
export const GFO_SOUTH_9F_TERRACE_PORTALS: readonly GfoDoorPortalSpec[] = [
  {
    id: 'southFoyerTerrace',
    edgeAxis: 'v',
    center: [-26.0, -46.2],
    width: 7.0,
    bridgeBox: { u0: -29.5, u1: -22.5, v0: -48.0, v1: -44.2 },
    labelJp: '南館テラスガーデン（屋外）',
    labelEn: 'South Terrace Garden (Open-Sky)',
  },
  {
    id: 'cosmopolitanTerrace',
    edgeAxis: 'v',
    center: [1.5, -45.2],
    width: 7.0,
    bridgeBox: { u0: -2.0, u1: 5.0, v0: -47.0, v1: -43.2 },
    labelJp: 'THE COSMOPOLITAN テラス出口',
    labelEn: 'THE COSMOPOLITAN Terrace Exit',
  },
  {
    id: 'westSkyLobbyTerrace',
    edgeAxis: 'u',
    center: [-40.6, -68.0],
    width: 7.2,
    bridgeBox: { u0: -43.0, u1: -38.8, v0: -71.6, v1: -64.4 },
    labelJp: '西テラス展望デッキ（グラングリーン大阪方面）',
    labelEn: 'West Terrace Overlook (Grand Green Osaka)',
  },
] as const

// Central Matte-Brown Cylindrical Pavilion on 9F 南館テラスガーデン (day_04.jpg!)
export const GFO_SOUTH_9F_PAVILION = { u: -3.5, v: -21.5, radius: 4.3, height: 3.15 } as const

// ----------------------------------------------------------------------------
// 4. Verified 2026-12-15 Perimeter & Island Tenant Roster (7F, 8F, 9F)
// ----------------------------------------------------------------------------

export const GFO_SOUTH_TOP_SHOPS: readonly GfoSouthTopShopSpec[] = [
  // ========================== 7F うめきたダイニング (y = 26, H = 3.00 m) ==========================
  // (Plus walk-in THE CITY BAKERY BRASSERIE RUBIN, open-front LA BODEGA & 鶴橋焼肉 白雲台!)
  {
    id: 'g7_kisuke',
    floor: 7,
    y: 26,
    name: '味の牛たん 喜助',
    sub: 'SENDAI CHARCOAL-GRILLED GYUTAN · KISUKE',
    style: 'kisuke',
    u0: 14.5,
    u1: 29.0,
    v0: -24.0,
    v1: -7.0,
    height: 3.0,
    front: '-u',
    fasciaBg: '#33241a',
    fasciaFg: '#faf2e4',
    accent: '#c87236',
  },
  {
    id: 'g7_ishizuki',
    floor: 7,
    y: 26,
    name: '手打ちそば 石月',
    sub: 'ISHIZUKI · ARTISAN HANDMADE SOBA & SAKE',
    style: 'ishizuki',
    u0: 13.5,
    u1: 27.0,
    v0: -63.5,
    v1: -49.0,
    height: 3.0,
    front: '-u',
    secondaryFront: '-v',
    fasciaBg: '#ebe4d6',
    fasciaFg: '#282420',
    accent: '#8a7658',
  },
  {
    id: 'g7_grill_omiya',
    floor: 7,
    y: 26,
    name: 'グリル大宮',
    sub: 'ASAKUSA GRILL OMIYA · YOSHOKU BISTRO',
    style: 'grillOmiya',
    u0: 13.5,
    u1: 24.5,
    v0: -93.0,
    v1: -76.0,
    height: 3.0,
    front: '-u',
    fasciaBg: '#4c1e22',
    fasciaFg: '#fbf3e4',
    accent: '#d8aa64',
  },
  {
    id: 'g7_nishiya',
    floor: 7,
    y: 26,
    name: '心斎橋 にし家',
    sub: 'SHINSAIBASHI NISHIYA · OSAKA UDON & SHABU',
    style: 'nishiya',
    u0: 8.5,
    u1: 22.5,
    v0: -107.5,
    v1: -96.5,
    height: 3.0,
    front: '+v',
    secondaryFront: '-u',
    fasciaBg: '#232b38',
    fasciaFg: '#f8f4ea',
    accent: '#c8a66e',
  },
  {
    id: 'g7_nurukan_sato',
    floor: 7,
    y: 26,
    name: 'ぬる燗佐藤 大坂',
    sub: 'NURUKAN SATO · 100+ CRAFT SAKE & WASHOKU',
    style: 'nurukanSato',
    u0: -18.5,
    u1: -6.5,
    v0: -88.0,
    v1: -72.5,
    height: 3.0,
    front: '+u',
    secondaryFront: '+v',
    fasciaBg: '#2b221c',
    fasciaFg: '#f7efe0',
    accent: '#d6a45c',
  },
  {
    id: 'g7_umaya',
    floor: 7,
    y: 26,
    name: '赤坂うまや',
    sub: 'AKASAKA UMAYA · KYUSHU CHARCOAL GRILL',
    style: 'umaya',
    u0: -44.5,
    u1: -32.0,
    v0: -106.5,
    v1: -94.0,
    height: 3.0,
    front: '+v',
    secondaryFront: '+u',
    fasciaBg: '#30231b',
    fasciaFg: '#faf1e2',
    accent: '#cc5238',
  },
  {
    id: 'g7_pieno',
    floor: 7,
    y: 26,
    name: 'Italian Bar PIENO festa',
    sub: 'OSAKA ITALIAN BAR · WINE & PASTA',
    style: 'pieno',
    u0: -34.0,
    u1: -20.5,
    v0: -46.5,
    v1: -34.5,
    height: 3.0,
    front: '+u',
    fasciaBg: '#5a241e',
    fasciaFg: '#fdf6e8',
    accent: '#e2a644',
  },
  {
    id: 'g7_bincho',
    floor: 7,
    y: 26,
    name: 'ひつまぶし名古屋備長',
    sub: 'HITSUMABUSHI NAGOYA BINCHO · CHARCOAL UNAGI',
    style: 'bincho',
    u0: -18.5,
    u1: -6.5,
    v0: -63.0,
    v1: -52.5,
    height: 3.0,
    front: '+u',
    secondaryFront: '-v',
    fasciaBg: '#221d1a',
    fasciaFg: '#f6df9e',
    accent: '#d4a64a',
  },
  {
    id: 'g7_omoni',
    floor: 7,
    y: 26,
    name: '鶴橋 お好み焼き オモニ',
    sub: 'TSURUHASHI OKONOMIYAKI OMONI · TEPPAN',
    style: 'omoni',
    u0: -44.0,
    u1: -33.5,
    v0: -63.0,
    v1: -50.0,
    height: 3.0,
    front: '+u',
    fasciaBg: '#6e201a',
    fasciaFg: '#fff7e8',
    accent: '#e8b648',
  },
  {
    id: 'g7_restroom',
    floor: 7,
    y: 26,
    name: '化粧室 · 喫煙室',
    sub: 'RESTROOMS · SMOKING LOUNGE · 7F',
    style: 'restroom',
    u0: -24.0,
    u1: -6.0,
    v0: -109.5,
    v1: -101.0,
    height: 3.0,
    front: '+v',
    fasciaBg: '#322d28',
    fasciaFg: '#f5efe4',
    accent: '#c2a67c',
  },

  // ========================== 8F うめきたダイニング (y = 29.5, H = 3.00 m) ==========================
  // (Plus open-front 魚匠 銀平 flagship at [-18.5, -5.0] x [-88.5, -72.0]!)
  {
    id: 'g8_joes_shanghai',
    floor: 8,
    y: 29.5,
    name: "JOE'S SHANGHAI NEW YORK",
    sub: 'MODERN CHINESE FINE DINING & XIAOLONGBAO',
    style: 'joesShanghai',
    u0: 13.5,
    u1: 28.0,
    v0: -46.5,
    v1: -24.0,
    height: 3.0,
    front: '-u',
    fasciaBg: '#1d1816',
    fasciaFg: '#f6e1b2',
    accent: '#c89b54',
  },
  {
    id: 'g8_ayase',
    floor: 8,
    y: 29.5,
    name: '寿しあや瀬',
    sub: 'SUSHI AYASE · EDOMAE COUNTER & KAISEKI',
    style: 'ayase',
    u0: 13.5,
    u1: 27.0,
    v0: -63.5,
    v1: -49.0,
    height: 3.0,
    front: '-u',
    secondaryFront: '-v',
    fasciaBg: '#ece4d4',
    fasciaFg: '#28221d',
    accent: '#9c7c52',
  },
  {
    id: 'g8_murakami',
    floor: 8,
    y: 29.5,
    name: '神戸牛ステーキ 村かみ',
    sub: 'KOBE BEEF STEAK MURAKAMI · TEPPANYAKI',
    style: 'murakami',
    u0: 13.5,
    u1: 25.0,
    v0: -95.5,
    v1: -75.5,
    height: 3.0,
    front: '-u',
    fasciaBg: '#231f1e',
    fasciaFg: '#f7eedc',
    accent: '#b88b4e',
  },
  {
    id: 'g8_da_bocciano',
    floor: 8,
    y: 29.5,
    name: 'PIZZERIA e TRATTORIA DA BOCCIANO!',
    sub: 'NAPOLI WOOD-FIRED PIZZA & ITALIAN WINE',
    style: 'daBocciano',
    u0: -1.5,
    u1: 13.5,
    v0: -14.0,
    v1: 5.5,
    height: 3.0,
    front: '-v',
    secondaryFront: '-u',
    fasciaBg: '#742d1e',
    fasciaFg: '#fff6e6',
    accent: '#e2a648',
  },
  {
    id: 'g8_balilax',
    floor: 8,
    y: 29.5,
    name: 'BALILax THE GARDEN Umeda',
    sub: 'RESORT ASIAN DINING & TWILIGHT LOUNGE',
    style: 'balilax',
    u0: -49.5,
    u1: -35.5,
    v0: -92.0,
    v1: -72.5,
    height: 3.0,
    front: '+u',
    fasciaBg: '#2b241d',
    fasciaFg: '#f5e4be',
    accent: '#c48f45',
  },
  {
    id: 'g8_restroom',
    floor: 8,
    y: 29.5,
    name: '化粧室 · パウダールーム',
    sub: 'RESTROOMS · POWDER ROOM · 8F',
    style: 'restroom',
    u0: -24.0,
    u1: -6.0,
    v0: -109.5,
    v1: -101.0,
    height: 3.0,
    front: '+v',
    fasciaBg: '#322d28',
    fasciaFg: '#f5efe4',
    accent: '#c2a67c',
  },

  // ========================== 9F Tower A Office Sky Lobby (y = 33, H = 4.50 m) ==========================
  {
    id: 'g9_famima',
    floor: 9,
    y: 33,
    name: 'ファミマ!!',
    sub: 'Famima!! · TOWER A SKY LOBBY 9F',
    style: 'famima',
    u0: 11.5,
    u1: 19.6,
    v0: -91.5,
    v1: -76.5,
    height: 4.5,
    front: '-u',
    fasciaBg: '#241f1b',
    fasciaFg: '#f8f6f0',
    accent: '#00a040',
  },
] as const

// ----------------------------------------------------------------------------
// 5. Hero Interior & Open-Sky Rooftop Garden Fixtures (7F, 8F, 9F)
// ----------------------------------------------------------------------------

export const GFO_SOUTH_TOP_FIXTURES: readonly GfoSouthTopFixtureSpec[] = [
  // ---- 7F Centerpiece Wishbone-Cap Dining Directory Plaza (7f_8f_south_umekita_dining_corridor_01.jpg!) ----
  {
    id: 'g7_dining_guide',
    floor: 7,
    y: 26,
    kind: 'diningGuideKiosk',
    u: -4.0,
    v: -37.0,
    w: 2.8,
    d: 1.05,
    yaw: 0,
    height: 1.95,
    label: 'UMEKITA DINING 7F·8F·9F',
  },
  { id: 'g7_plaza_bench_w', floor: 7, y: 26, kind: 'diningBench', u: -8.8, v: -37.0, w: 0.9, d: 3.6, yaw: 0, height: 0.48 },
  { id: 'g7_plaza_bench_e', floor: 7, y: 26, kind: 'diningBench', u: 0.8, v: -37.0, w: 0.9, d: 3.6, yaw: 0, height: 0.48 },

  // ---- 7F HERO 1: Walk-In THE CITY BAKERY BRASSERIE RUBIN (u in [-1, 13.5], v in [-14, 6]) ----
  { id: 'g7_rubin_wall_e', floor: 7, y: 26, kind: 'rubinWall', u: 13.1, v: -4.3, w: 0.6, d: 19.0, yaw: 0, height: 3.0 },
  { id: 'g7_rubin_wall_s', floor: 7, y: 26, kind: 'rubinWall', u: 6.2, v: 5.6, w: 14.2, d: 0.6, yaw: 0, height: 3.0 },
  // Bakery & brasserie marble/walnut L-counter (staff stands strictly inside!)
  { id: 'g7_rubin_counter', floor: 7, y: 26, kind: 'rubinCounter', u: 9.2, v: 1.0, w: 6.4, d: 3.2, yaw: 0, height: 1.06 },
  // Warm walk-around bistro dining tables (generous >= 2.2 m aisles!)
  { id: 'g7_rubin_tbl_1', floor: 7, y: 26, kind: 'rubinTable', u: 2.8, v: -9.5, w: 2.1, d: 1.2, yaw: 0, height: 0.76, variant: 0 },
  { id: 'g7_rubin_tbl_2', floor: 7, y: 26, kind: 'rubinTable', u: 8.6, v: -9.5, w: 2.1, d: 1.2, yaw: 0, height: 0.76, variant: 1 },
  { id: 'g7_rubin_tbl_3', floor: 7, y: 26, kind: 'rubinTable', u: 2.8, v: -4.2, w: 2.1, d: 1.2, yaw: 0, height: 0.76, variant: 2 },
  { id: 'g7_rubin_tbl_4', floor: 7, y: 26, kind: 'rubinTable', u: 2.8, v: 1.2, w: 2.1, d: 1.2, yaw: 0, height: 0.76, variant: 0 },

  // ---- 7F HERO 2: Open-Front Bar Español LA BODEGA (7f_south_umekita_dining_labodega_03.jpg!) ----
  { id: 'g7_bodega_wall_e', floor: 7, y: 26, kind: 'bodegaWall', u: 27.1, v: -36.5, w: 0.6, d: 16.6, yaw: 0, height: 3.0 },
  { id: 'g7_bodega_wall_n', floor: 7, y: 26, kind: 'bodegaWall', u: 20.0, v: -45.2, w: 14.6, d: 0.55, yaw: 0, height: 3.0 },
  { id: 'g7_bodega_wall_s', floor: 7, y: 26, kind: 'bodegaWall', u: 20.0, v: -27.8, w: 14.6, d: 0.55, yaw: 0, height: 3.0 },
  // Iconic U-shaped curved wooden tapas bar island (bartender strictly inside!)
  { id: 'g7_bodega_bar', floor: 7, y: 26, kind: 'bodegaBar', u: 19.6, v: -36.5, w: 5.8, d: 8.4, yaw: 0, height: 1.06 },
  // Wrought-iron railing flanking piers framing the welcoming front bar promenade
  { id: 'g7_bodega_pier_s', floor: 7, y: 26, kind: 'bodegaRailPier', u: 13.0, v: -30.5, w: 0.36, d: 4.8, yaw: 0, height: 1.05 },
  { id: 'g7_bodega_pier_n', floor: 7, y: 26, kind: 'bodegaRailPier', u: 13.0, v: -42.5, w: 0.36, d: 4.8, yaw: 0, height: 1.05 },

  // ---- 7F HERO 3: Open-Front 鶴橋焼肉 白雲台 (7f_south_umekita_dining_hakuundai_04.jpg!) ----
  { id: 'g7_hak_wall_w', floor: 7, y: 26, kind: 'hakuundaiWall', u: -49.1, v: -80.75, w: 0.6, d: 14.2, yaw: 0, height: 3.0 },
  { id: 'g7_hak_wall_n', floor: 7, y: 26, kind: 'hakuundaiWall', u: -42.8, v: -88.2, w: 13.2, d: 0.55, yaw: 0, height: 3.0 },
  { id: 'g7_hak_wall_s', floor: 7, y: 26, kind: 'hakuundaiWall', u: -42.8, v: -73.3, w: 13.2, d: 0.55, yaw: 0, height: 3.0 },
  // Interior yakiniku counter & warm wood-and-vermilion grill booths
  { id: 'g7_hak_counter', floor: 7, y: 26, kind: 'hakuundaiCounter', u: -46.0, v: -80.75, w: 3.2, d: 7.4, yaw: 0, height: 1.04 },
  { id: 'g7_hak_booth_1', floor: 7, y: 26, kind: 'hakuundaiBooth', u: -40.4, v: -84.6, w: 3.6, d: 2.2, yaw: 0, height: 1.12 },
  { id: 'g7_hak_booth_2', floor: 7, y: 26, kind: 'hakuundaiBooth', u: -40.4, v: -76.8, w: 3.6, d: 2.2, yaw: 0, height: 1.12 },
  { id: 'g7_hak_easel', floor: 7, y: 26, kind: 'hakuundaiEasel', u: -36.4, v: -75.0, w: 0.68, d: 0.68, yaw: Math.PI / 2, height: 1.38 },

  // ---- 8F HERO: Open-Front 魚匠 銀平 (u in [-18.5, -5.0], v in [-88.5, -72.0]) + 8F Gallery Lounge ----
  { id: 'g8_gimpei_wall_w', floor: 8, y: 29.5, kind: 'gimpeiWall', u: -18.1, v: -79.95, w: 0.6, d: 15.6, yaw: 0, height: 3.0 },
  { id: 'g8_gimpei_wall_n', floor: 8, y: 29.5, kind: 'gimpeiWall', u: -11.75, v: -88.2, w: 13.2, d: 0.55, yaw: 0, height: 3.0 },
  { id: 'g8_gimpei_counter', floor: 8, y: 29.5, kind: 'gimpeiCounter', u: -14.8, v: -83.2, w: 3.6, d: 7.8, yaw: 0, height: 1.06 },
  { id: 'g8_gimpei_tbl_1', floor: 8, y: 29.5, kind: 'gimpeiTable', u: -9.4, v: -84.2, w: 2.6, d: 1.5, yaw: 0, height: 0.78 },
  { id: 'g8_gimpei_tbl_2', floor: 8, y: 29.5, kind: 'gimpeiTable', u: -9.4, v: -77.6, w: 2.6, d: 1.5, yaw: 0, height: 0.78 },
  // 8F Central Evening Waiting Lounge & Directory (above 7F plaza)
  { id: 'g8_dining_guide', floor: 8, y: 29.5, kind: 'diningGuideKiosk', u: -4.0, v: -37.0, w: 2.8, d: 1.05, yaw: 0, height: 1.95, label: 'UMEKITA DINING 8F·9F' },
  { id: 'g8_lounge_sofa_w', floor: 8, y: 29.5, kind: 'lounge8fSofa', u: -9.0, v: -37.0, w: 1.1, d: 4.2, yaw: 0, height: 0.82 },
  { id: 'g8_lounge_sofa_e', floor: 8, y: 29.5, kind: 'lounge8fSofa', u: 1.0, v: -37.0, w: 1.1, d: 4.2, yaw: 0, height: 0.82 },
  { id: 'g8_lounge_planter_n', floor: 8, y: 29.5, kind: 'lounge8fPlanter', u: -4.0, v: -44.2, w: 1.4, d: 1.4, yaw: 0, height: 1.8 },
  { id: 'g8_lounge_planter_s', floor: 8, y: 29.5, kind: 'lounge8fPlanter', u: -4.0, v: -29.8, w: 1.4, d: 1.4, yaw: 0, height: 1.8 },

  // ---- 9F HERO 1: THE COSMOPOLITAN GRILL | BAR | TERRACE (9f_south_cosmopolitan_interior_01/bar_02.jpg!) ----
  // Dark timber north feature wall separating Cosmopolitan from Tower A Sky Lobby (leaving wide west & NE doorways!)
  { id: 'g9_cosmo_wall_n1', floor: 9, y: 33, kind: 'cosmoWall', u: -4.5, v: -62.5, w: 24.0, d: 0.52, yaw: 0, height: 4.74 },
  { id: 'g9_cosmo_wall_n2', floor: 9, y: 33, kind: 'cosmoWall', u: 14.2, v: -62.5, w: 7.4, d: 0.52, yaw: 0, height: 4.74 },
  // Iconic L-shaped matte-black slate bar counter + backlit amber bottle wall (2 bartenders recessed inside!)
  { id: 'g9_cosmo_bar_main', floor: 9, y: 33, kind: 'cosmoBarMain', u: -4.6, v: -54.8, w: 10.6, d: 2.8, yaw: 0, height: 1.08 },
  { id: 'g9_cosmo_bar_wing', floor: 9, y: 33, kind: 'cosmoBarWing', u: -8.6, v: -51.5, w: 2.6, d: 3.6, yaw: 0, height: 1.08 },
  // Hostess podium at west entrance
  { id: 'g9_cosmo_host', floor: 9, y: 33, kind: 'cosmoHostDesk', u: -15.8, v: -58.6, w: 1.5, d: 0.9, yaw: 0, height: 1.12 },
  // Fine-dining white-tablecloth twilight tables along east & south panoramic glazing
  { id: 'g9_cosmo_tbl_1', floor: 9, y: 33, kind: 'cosmoTable', u: 8.6, v: -58.0, w: 2.4, d: 1.4, yaw: 0, height: 0.78, variant: 0 },
  { id: 'g9_cosmo_tbl_2', floor: 9, y: 33, kind: 'cosmoTable', u: 14.2, v: -58.0, w: 2.4, d: 1.4, yaw: 0, height: 0.78, variant: 1 },
  { id: 'g9_cosmo_tbl_3', floor: 9, y: 33, kind: 'cosmoTable', u: 8.6, v: -52.2, w: 2.4, d: 1.4, yaw: 0, height: 0.78, variant: 1 },
  { id: 'g9_cosmo_tbl_4', floor: 9, y: 33, kind: 'cosmoTable', u: 14.2, v: -52.2, w: 2.4, d: 1.4, yaw: 0, height: 0.78, variant: 0 },
  { id: 'g9_cosmo_tbl_5', floor: 9, y: 33, kind: 'cosmoTable', u: 11.4, v: -47.4, w: 2.4, d: 1.4, yaw: 0, height: 0.78, variant: 0 },

  // ---- 9F HERO 2: Tower A Office Sky Lobby (9f_south_tower_a_skylobby_01.webp!) ----
  // Row of 4 iconic blue-and-white TELECUBE glass work pods (145-01..04) along NW taupe stone wall!
  { id: 'g9_telecube_1', floor: 9, y: 33, kind: 'towerATelecube', u: -36.0, v: -86.2, w: 1.32, d: 1.32, yaw: 0, height: 2.34, label: '145-01' },
  { id: 'g9_telecube_2', floor: 9, y: 33, kind: 'towerATelecube', u: -34.2, v: -86.2, w: 1.32, d: 1.32, yaw: 0, height: 2.34, label: '145-02' },
  { id: 'g9_telecube_3', floor: 9, y: 33, kind: 'towerATelecube', u: -32.4, v: -86.2, w: 1.32, d: 1.32, yaw: 0, height: 2.34, label: '145-03' },
  { id: 'g9_telecube_4', floor: 9, y: 33, kind: 'towerATelecube', u: -30.6, v: -86.2, w: 1.32, d: 1.32, yaw: 0, height: 2.34, label: '145-04' },
  // Tower A Reception / Concierge Desk (staff strictly inside!)
  { id: 'g9_tower_a_reception', floor: 9, y: 33, kind: 'towerAReception', u: -11.5, v: -79.2, w: 6.2, d: 2.4, yaw: 0, height: 1.08, label: 'TOWER A RECEPTION' },
  // Sleek stainless & glass security turnstile gate barrier marking non-public 10F–38F office banks!
  { id: 'g9_office_gates_w', floor: 9, y: 33, kind: 'towerAGateBank', u: -21.0, v: GFO_SOUTH_9F_OFFICE_GATES_V, w: 18.0, d: 1.2, yaw: 0, height: 1.45, label: 'BANK A · 10F–24F' },
  { id: 'g9_office_gates_e', floor: 9, y: 33, kind: 'towerAGateBank', u: 0.5, v: GFO_SOUTH_9F_OFFICE_GATES_V, w: 18.0, d: 1.2, yaw: 0, height: 1.45, label: 'BANK B · 25F–38F' },
  // Warm stone & oak Sky Lobby waiting benches
  { id: 'g9_skylobby_bench_1', floor: 9, y: 33, kind: 'towerALoungeBench', u: -21.0, v: -72.0, w: 3.6, d: 0.9, yaw: 0, height: 0.48 },
  { id: 'g9_skylobby_bench_2', floor: 9, y: 33, kind: 'towerALoungeBench', u: -2.0, v: -72.0, w: 3.6, d: 0.9, yaw: 0, height: 0.48 },

  // ---- 9F HERO 3: Open-Sky 南館テラスガーデン (9f_south_terrace_garden_day_04 / night_01..03.jpg!) ----
  // Iconic central matte-grey/brown cylindrical architectural pavilion (day_04.jpg dead center!)
  {
    id: 'g9_terrace_pavilion',
    floor: 9,
    y: 33,
    kind: 'terracePavilion',
    u: GFO_SOUTH_9F_PAVILION.u,
    v: GFO_SOUTH_9F_PAVILION.v,
    w: GFO_SOUTH_9F_PAVILION.radius * 2,
    d: GFO_SOUTH_9F_PAVILION.radius * 2,
    yaw: 0,
    height: GFO_SOUTH_9F_PAVILION.height,
  },
  // Lush raised lawn & evergreen tree planter berms leaving generous >= 3.5 m promenade paths!
  { id: 'g9_berm_sw_curve', floor: 9, y: 33, kind: 'terraceBerm', u: -22.5, v: -28.0, w: 10.2, d: 6.4, yaw: -0.45, height: 0.52, variant: 0 },
  { id: 'g9_berm_south_main', floor: 9, y: 33, kind: 'terraceBerm', u: 7.5, v: -5.5, w: 13.5, d: 7.2, yaw: 0.08, height: 0.52, variant: 1 },
  { id: 'g9_berm_east_mid', floor: 9, y: 33, kind: 'terraceBerm', u: 17.8, v: -24.5, w: 9.2, d: 11.4, yaw: 0, height: 0.52, variant: 2 },
  { id: 'g9_berm_north_mid', floor: 9, y: 33, kind: 'terraceBerm', u: -13.0, v: -36.8, w: 8.6, d: 4.8, yaw: 0.12, height: 0.52, variant: 3 },
  { id: 'g9_berm_east_north', floor: 9, y: 33, kind: 'terraceBerm', u: 15.2, v: -38.0, w: 7.8, d: 4.6, yaw: -0.1, height: 0.52, variant: 4 },
  { id: 'g9_berm_west_north', floor: 9, y: 33, kind: 'terraceBerm', u: -45.4, v: -85.5, w: 4.4, d: 14.0, yaw: 0.05, height: 0.52, variant: 5 },
  { id: 'g9_berm_west_south', floor: 9, y: 33, kind: 'terraceBerm', u: -43.4, v: -55.0, w: 3.4, d: 7.5, yaw: -0.18, height: 0.52, variant: 6 },
  // Curved / linear pale-stone twilight viewing benches facing Osaka Station & Grand Green Osaka!
  { id: 'g9_bench_south_1', floor: 9, y: 33, kind: 'terraceBench', u: 0.5, v: 4.8, w: 4.2, d: 0.78, yaw: 0, height: 0.48 },
  { id: 'g9_bench_south_2', floor: 9, y: 33, kind: 'terraceBench', u: 15.0, v: 4.8, w: 4.2, d: 0.78, yaw: 0, height: 0.48 },
  { id: 'g9_bench_sw_view', floor: 9, y: 33, kind: 'terraceBench', u: -17.5, v: -15.5, w: 3.8, d: 0.78, yaw: -0.62, height: 0.48 },
  { id: 'g9_bench_pavilion_s', floor: 9, y: 33, kind: 'terraceBench', u: -3.5, v: -14.2, w: 4.4, d: 0.78, yaw: 0, height: 0.48 },
  { id: 'g9_bench_west_1', floor: 9, y: 33, kind: 'terraceBench', u: -49.5, v: -77.5, w: 0.78, d: 3.8, yaw: 0.06, height: 0.48 },
  { id: 'g9_bench_west_2', floor: 9, y: 33, kind: 'terraceBench', u: -50.2, v: -91.5, w: 0.78, d: 3.8, yaw: -0.04, height: 0.48 },
  // Flanked sculptural planters outside Cosmopolitan & South Foyer terrace portals
  { id: 'g9_planter_foyer_w', floor: 9, y: 33, kind: 'terracePlanter', u: -31.8, v: -43.0, w: 1.5, d: 1.5, yaw: 0, height: 0.65 },
  { id: 'g9_planter_cosmo_e', floor: 9, y: 33, kind: 'terracePlanter', u: 7.8, v: -39.6, w: 1.5, d: 1.5, yaw: 0, height: 0.65 },
] as const

// Structural gallery columns shared cleanly on 7F & 8F (100% clear of promenades, lifts, escalators & fixtures)
export const GFO_SOUTH_TOP_COLUMNS_UV: readonly (readonly [u: number, v: number])[] = [
  [-17.2, -26.5],
  [9.2, -26.5],
  [9.2, -48.5],
  [-17.2, -48.5],
  [9.2, -17.5],
  [-18.0, -17.5],
  [9.2, -93.5],
  [-33.0, -90.5],
] as const

// ----------------------------------------------------------------------------
// 6. Floorplan Registration: Slabs, Escalators, Perimeter Walls, Curtain Walls,
//    Balustrades, Shops, Fixtures, Crowd Lanes & 8 Trilingual Destination Pins
// ----------------------------------------------------------------------------

export const gfoSouthTopPlan = floorplan()
const s = gfoSouthTopPlan.at(southWing)
const pi = Math.PI
const halfPi = pi / 2

// 6A. Walkable Floor Slabs
// 7F & 8F: Solid full SOUTH_UPPER_RING (caps Wishbone Atrium cleanly on 7F!)
s.polygon(GFO_SOUTH_7F_Y, [...SOUTH_UPPER_RING], 'gallery')
s.polygon(GFO_SOUTH_8F_Y, [...SOUTH_UPPER_RING], 'gallery')

// 9F: Indoor Tower A (SOUTH_TOWER_A_RING -> 'gallery') + Open-Sky Terrace Garden
// (SOUTH_9F_TERRACE_RING -> 'roofGarden') + seamless doorway threshold bridge slabs!
s.polygon(GFO_SOUTH_9F_Y, [...SOUTH_TOWER_A_RING], 'gallery')
s.polygon(GFO_SOUTH_9F_Y, [...SOUTH_9F_TERRACE_RING], 'roofGarden')
for (const portal of GFO_SOUTH_9F_TERRACE_PORTALS) {
  const b = portal.bridgeBox
  s.floor(GFO_SOUTH_9F_Y, b.u0, b.v0, b.u1, b.v1, 'roofGarden')
}

// 6B. Stacked Paired Escalators (6F->7F, 7F->8F, 8F->9F)
for (const esc of GFO_SOUTH_TOP_ESCALATORS) {
  s.stairs(esc.fromY, esc.from[0], esc.from[1], esc.to[0], esc.to[1], esc.w, 'pair', esc.rise)
}

export const gfoSouth6fEscalatorRamps: readonly Ramp[] = [gfoSouthTopPlan.ramps[0]]
export const gfoSouth7fEscalatorRamps: readonly Ramp[] = [gfoSouthTopPlan.ramps[1]]
export const gfoSouth8fEscalatorRamps: readonly Ramp[] = [gfoSouthTopPlan.ramps[2]]

// 6C. Perimeter Collision Walls on 7F & 8F (inset 0.88 m cleanly inside grandFront.ts panes)
const PERIMETER_INSET = 0.88
for (const floor of [7, 8] as const) {
  const { y, shopH } = GFO_SOUTH_TOP_CEILINGS[floor]
  wallRuns([...SOUTH_UPPER_RING], (mx, mz, yaw, len) => {
    const nx = Math.sin(yaw)
    const nz = Math.cos(yaw)
    const sign = inRing([...SOUTH_UPPER_RING], mx - nx * PERIMETER_INSET, mz - nz * PERIMETER_INSET) ? -1 : 1
    s.block(y, mx + sign * nx * PERIMETER_INSET, mz + sign * nz * PERIMETER_INSET, len, 0.24, yaw, shopH)
  })
}

// 6D. 9F Tower A Glazed Curtain-Wall Perimeter (strictly leaving ALL 3 wide terrace doorway portals open!)
function addClippedWallSegments(
  y: GfoSouthTopFloorY,
  a: Point,
  b: Point,
  height: number,
  thickness: number,
  cutoutPortals: readonly GfoDoorPortalSpec[],
) {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const len = Math.hypot(dx, dz)
  if (len < 0.12) return
  const yaw = Math.atan2(-dz, dx)
  // Collect parameter intervals [t0, t1] in [0, 1] blocked by any doorway portal crossing this edge
  const cuts: [number, number][] = []
  for (const portal of cutoutPortals) {
    const [pu, pv] = portal.center
    // Distance from portal center to line segment
    const tProj = Math.max(0, Math.min(1, ((pu - a[0]) * dx + (pv - a[1]) * dz) / (len * len)))
    const closestU = a[0] + dx * tProj
    const closestV = a[1] + dz * tProj
    if (Math.hypot(closestU - pu, closestV - pv) < 1.35) {
      const halfT = (portal.width * 0.5) / len
      cuts.push([Math.max(0, tProj - halfT), Math.min(1, tProj + halfT)])
    }
  }
  cuts.sort((x, y2) => x[0] - y2[0])
  let cursor = 0
  const spans: [number, number][] = []
  for (const [c0, c1] of cuts) {
    if (c0 > cursor + 0.01) spans.push([cursor, c0])
    cursor = Math.max(cursor, c1)
  }
  if (cursor < 1 - 0.01) spans.push([cursor, 1])

  for (const [t0, t1] of spans) {
    const segLen = (t1 - t0) * len
    if (segLen < 0.15) continue
    const tMid = (t0 + t1) * 0.5
    s.block(y, a[0] + dx * tMid, a[1] + dz * tMid, segLen, thickness, yaw, height)
  }
}

for (let i = 0; i < SOUTH_TOWER_A_RING.length; i++) {
  const a = SOUTH_TOWER_A_RING[i]
  const b = SOUTH_TOWER_A_RING[(i + 1) % SOUTH_TOWER_A_RING.length]
  addClippedWallSegments(GFO_SOUTH_9F_Y, a, b, 4.74, 0.28, GFO_SOUTH_9F_TERRACE_PORTALS)
}

// 6E. 9F Open-Sky Terrace Garden Outer Parapet & Solar-Panel Rail Colliders
// Only edges on the outer open-sky rim (skipping the inner Tower A courtyard edges indices 6..13!)
export const GFO_SOUTH_9F_TERRACE_OUTER_EDGES: readonly (readonly [Point, Point])[] = (() => {
  const out: [Point, Point][] = []
  const n = SOUTH_9F_TERRACE_RING.length
  for (let i = 0; i < n; i++) {
    // Vertices 6..13 trace Tower A's east, south & west walls; skip edges 6..12 (inner Tower A boundary)
    if (i >= 6 && i <= 12) continue
    out.push([SOUTH_9F_TERRACE_RING[i], SOUTH_9F_TERRACE_RING[(i + 1) % n]])
  }
  return out
})()

for (const [a, b] of GFO_SOUTH_9F_TERRACE_OUTER_EDGES) {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const len = Math.hypot(dx, dz)
  if (len < 0.1) continue
  const yaw = Math.atan2(-dz, dx)
  const mx = (a[0] + b[0]) * 0.5
  const mz = (a[1] + b[1]) * 0.5
  // Inset 0.45 m inside the outer terrace rim to align with the solar-panel inner railing line
  const nx = Math.sin(yaw)
  const nz = Math.cos(yaw)
  const sign = inRing([...SOUTH_9F_TERRACE_RING], mx - nx * 0.45, mz - nz * 0.45) ? -1 : 1
  s.block(GFO_SOUTH_9F_Y, mx + sign * nx * 0.45, mz + sign * nz * 0.45, len, 0.24, yaw, 1.24)
}

// Close off the narrow non-public east maintenance service alley on 9F Terrace (u in [21.6, 26.6], v = -53.5)
// cleanly with a neat planted hedge gate so players stay in the lush South & West Terrace Garden!
s.block(GFO_SOUTH_9F_Y, 24.4, -53.0, 5.8, 0.85, 0, 1.25)

// 6F. Escalator Well Guardrail Colliders on Arriving Floors (7F, 8F, 9F)
// Sides + closed far end; exiting end strictly OPEN!
for (const esc of GFO_SOUTH_TOP_ESCALATORS) {
  const { u0, u1, v0, v1 } = esc.well
  const lenV = v1 - v0
  const midV = (v0 + v1) * 0.5
  const midU = (u0 + u1) * 0.5
  s.block(esc.toY, u0 - 0.1, midV, 0.16, lenV, 0, 1.16)
  s.block(esc.toY, u1 + 0.1, midV, 0.16, lenV, 0, 1.16)
  const closeV = esc.from[1] > esc.to[1] ? v1 + 0.1 : v0 - 0.1
  s.block(esc.toY, midU, closeV, u1 - u0 + 0.24, 0.16, 0, 1.16)
}

// 6G. Register All Shop, Hero Fixture & Gallery Column Colliders
for (const shop of GFO_SOUTH_TOP_SHOPS) {
  s.block(
    shop.y,
    (shop.u0 + shop.u1) * 0.5,
    (shop.v0 + shop.v1) * 0.5,
    shop.u1 - shop.u0,
    shop.v1 - shop.v0,
    0,
    shop.height,
  )
}

for (const fx of GFO_SOUTH_TOP_FIXTURES) {
  s.block(fx.y, fx.u, fx.v, fx.w, fx.d, fx.yaw, fx.height)
}

for (const floor of [7, 8] as const) {
  const { y, shopH } = GFO_SOUTH_TOP_CEILINGS[floor]
  for (const [cu, cv] of GFO_SOUTH_TOP_COLUMNS_UV) {
    s.block(y, cu, cv, 0.86, 0.86, 0, shopH)
  }
}

// ----------------------------------------------------------------------------
// 7. Eight Curated Trilingual Destination Pins (0 CJK in `en`!)
// ----------------------------------------------------------------------------

s.pin(
  GFO_SOUTH_7F_Y,
  -4.0,
  -33.5,
  'gfoSouth7fDining',
  'mall',
  'Grand Front 南馆 7F 梅北美食廊（うめきたダイニング）',
  'Grand Front South 7F · Umekita Dining',
  'グランフロント大阪 南館 7F うめきたダイニング',
  '汇聚东西日本料理与世界风味的南馆七层主题餐饮楼层，拥有暖色木格栅吊顶与灯光餐饮导览台，进驻 THE CITY BAKERY BRASSERIE RUBIN、LA BODEGA、鹤桥烤肉白云台、喜助牛舌与名古屋备长鳗鱼饭等名店。',
  'Seventh-floor warm timber-coffered dining gallery crowning the South Building Wishbone Atrium, anchored by THE CITY BAKERY BRASSERIE RUBIN, Bar Espanol LA BODEGA, Tsuruhashi Yakiniku Hakuundai, Kisuke Gyutan, Ishizuki Soba, Grill Omiya, and Hitsumabushi Nagoya Bincho.',
)

s.pin(
  GFO_SOUTH_7F_Y,
  2.5,
  -15.8,
  'gfoSouth7fRubin',
  'mall',
  'Grand Front 南馆 7F THE CITY BAKERY BRASSERIE RUBIN',
  'Grand Front South 7F · THE CITY BAKERY BRASSERIE RUBIN',
  'THE CITY BAKERY BRASSERIE RUBIN グランフロント大阪 7F',
  '纽约人气烘焙名店打造的开放步入式欧陆餐酒馆，以大理石与胡桃木烘焙吧台、现烤面包橱窗与暖光小酒馆餐桌营造轻松优雅的梅北晚餐氛围。',
  'Open walk-in brasserie and bakery flagship on South 7F pairing a marble-and-walnut bakery bar, artisan pastry vitrine, warm bistro tables, and industrial pendant lighting.',
)

s.pin(
  GFO_SOUTH_7F_Y,
  9.5,
  -36.5,
  'gfoSouth7fLaBodega',
  'mall',
  'Grand Front 南馆 7F Bar Español LA BODEGA 西班牙餐酒馆',
  'Grand Front South 7F · Bar Espanol LA BODEGA',
  'Bar Español LA BODEGA グランフロント大阪 7F',
  '以标志性弧形原木吊顶、背光重复 LABODEGA 灯带、鼠尾草绿嵌入式射灯棚顶、U 形西班牙小吃吧台与黑色铁艺花纹马赛克护栏著称的开放式西班牙餐酒馆。',
  'Signature open-front Spanish tapas bar on South 7F distinguished by its curved timber valance, backlit repeating LABODEGA frieze, sage-green spotlight soffit, U-shaped tapas counter, and ornate wrought-iron mosaic railing.',
)

s.pin(
  GFO_SOUTH_8F_Y,
  -4.0,
  -33.5,
  'gfoSouth8fDining',
  'mall',
  'Grand Front 南馆 8F 梅北精致餐饮廊',
  'Grand Front South 8F · Umekita Dining Fine Gallery',
  'グランフロント大阪 南館 8F うめきたダイニング',
  '汇聚高端晚宴与特色料理的南馆八层精致餐饮楼层，入驻鱼匠银平、JOE’S SHANGHAI NEW YORK、寿しあや瀬、神户牛铁板烧村かみ、DA BOCCIANO! 与 BALILax THE GARDEN Umeda。',
  "Eighth-floor upscale evening dining gallery featuring Uosho Gimpei, JOE'S SHANGHAI NEW YORK, Sushi Ayase, Kobe Beef Steak Murakami, PIZZERIA e TRATTORIA DA BOCCIANO!, and BALILax THE GARDEN Umeda.",
)

s.pin(
  GFO_SOUTH_8F_Y,
  -2.2,
  -80.5,
  'gfoSouth8fGimpei',
  'mall',
  'Grand Front 南馆 8F 鱼匠 银平 纪州海鲜料理',
  'Grand Front South 8F · Uosho Gimpei',
  '魚匠 銀平 グランフロント大阪店 8F',
  '源自和歌山的经典海鲜割烹名店，以温润桧木格栅、素雅暖帘、石灯笼造景与现炊鲷鱼饭享誉梅北美食廊八层。',
  'Celebrated Wakayama seafood kappo dining room on South 8F with pale hinoki timber latticework, classic noren curtains, warm stone lanterns, and signature clay-pot tai-meshi.',
)

s.pin(
  GFO_SOUTH_9F_Y,
  -3.5,
  -11.0,
  'gfoSouth9fTerrace',
  'view',
  'Grand Front 南馆 9F 露天屋顶花园（南馆テラスガーデン）',
  'Grand Front South 9F · Open-Sky Terrace Garden',
  'グランフロント大阪 南館 9F テラスガーデン',
  '环绕南馆塔楼 A 南西两侧的 100% 露天屋顶花园，设有弧形光伏太阳能护栏、浅色石材漫步道、暖光地灯与庭院矮灯、常绿乔木草坡、中央哑光棕色圆柱亭与暮色观景长椅，无遮挡俯瞰 JR 大阪站、梅北广场与 Grand Green 大阪。',
  'Open-sky rooftop garden wrapping the south and west decks of South Building 9F with zero overhead roof, featuring a curved solar-panel outer balustrade, pale stone walks, warm uplights and bollards, evergreen tree lawn berms, a matte-brown cylindrical pavilion, and twilight benches overlooking JR Osaka Station and Grand Green Osaka.',
)

s.pin(
  GFO_SOUTH_9F_Y,
  -13.5,
  -51.5,
  'gfoSouth9fCosmopolitan',
  'mall',
  'Grand Front 南馆 9F THE COSMOPOLITAN 暮色餐酒馆',
  'Grand Front South 9F · THE COSMOPOLITAN GRILL BAR TERRACE',
  'THE COSMOPOLITAN GRILL | BAR | TERRACE 南館 9F',
  '直通九层露天花园的标志性高挑空全景餐酒馆，白色高顶垂落数十盏哑光黑细管吊灯，中央设 L 形黑岩吧台与暖琥珀背光酒架，落地黑框玻璃窗将大阪暮色与花园树影尽收眼底。',
  'Showpiece glazed grill, bar, and terrace restaurant on South 9F linking Tower A Sky Lobby directly to the open-sky Terrace Garden, defined by a lofty white ceiling studded with matte-black tubular pendants, an L-shaped black slate bar with an amber-backlit bottle rack, white-linen tables, and floor-to-ceiling twilight windows.',
)

s.pin(
  GFO_SOUTH_9F_Y,
  -11.5,
  -70.5,
  'gfoSouth9fTowerA',
  'mall',
  'Grand Front 南馆 9F 塔楼 A 空中办公大堂',
  'Grand Front South 9F · Tower A Office Sky Lobby',
  'グランフロント大阪 南館 タワーA 9F オフィススカイロビー',
  '连接南馆双核公共电梯与高层办公区（10F–38F）的九层空中大堂，以暖灰褐石墙、木纹与深灰石材地面呈现现代商务质感，配套 ファミマ!! 便利店、四座蓝白 TELECUBE 静音办公舱、服务前台与玻璃翼闸机。',
  'Ninth-floor office sky lobby inside South Tower A linking both public elevator cores to the terrace doors, pairing warm taupe stone walls, timber-and-charcoal stone floors, Famima!! convenience store, four Telecube work booths, reception desk, and glazed turnstile gates marking the 10F-38F office banks.',
)

// ----------------------------------------------------------------------------
// 8. Pedestrian Crowd Lanes (100% Clear of Escalators, Lifts, Fixtures & Walls)
// ----------------------------------------------------------------------------

// 7F Lanes
s.lane(26, -15.0, -21.5, 11.2, -21.5, 8) // South dining plaza past RUBIN
s.lane(26, 7.4, -62.0, 7.4, -22.0, 9) // East promenade past LA BODEGA, Kisuke & Ishizuki
s.lane(26, -15.4, -50.0, -15.4, -22.0, 6) // West plaza promenade past PIENO
s.lane(26, -30.0, -68.0, 3.2, -68.0, 9) // Central E-W lift & escalator boulevard
s.lane(26, 2.0, -94.0, 2.0, -50.0, 9) // North-South dining spine
s.lane(26, -33.5, -89.0, -33.5, -72.0, 6) // West Hakuundai promenade

// 8F Lanes
s.lane(29.5, -14.0, -21.5, 10.5, -21.5, 7) // South upscale dining promenade past DA BOCCIANO!
s.lane(29.5, 7.4, -62.0, 7.4, -22.0, 8) // East promenade past Joe's Shanghai & Ayase
s.lane(29.5, -15.4, -52.0, -15.4, -22.0, 6) // West central lounge gallery
s.lane(29.5, -30.0, -68.0, 3.2, -68.0, 8) // Central lift & escalator boulevard
s.lane(29.5, 2.0, -95.0, 2.0, -52.0, 8) // North-South upscale spine past Gimpei & Murakami
s.lane(29.5, -33.5, -90.0, -33.5, -72.0, 6) // West BALILax promenade

// 9F Indoor + Outdoor Terrace Garden Lanes
s.lane(33, -29.5, -68.0, 4.0, -68.0, 8) // Tower A Sky Lobby central lift boulevard
s.lane(33, -24.0, -82.0, 7.5, -82.0, 6) // Tower A Reception, Telecube & Famima!! hall
s.lane(33, -24.0, -48.2, 4.0, -48.2, 7) // 9F Escalator foyer -> Cosmopolitan & South Terrace portals
s.lane(33, -26.0, -42.6, 12.0, -42.2, 8) // Terrace Garden north terrace walk outside Cosmopolitan
s.lane(33, -12.0, -11.5, 18.0, -11.5, 8) // Terrace Garden south central lawn & pavilion walk
s.lane(33, -1.0, 4.2, 24.0, 4.2, 7) // South outer rim Osaka Station twilight overlook walk
s.lane(33, -48.6, -96.0, -48.6, -64.0, 6) // West outer rim Grand Green Osaka twilight overlook walk

// ----------------------------------------------------------------------------
// 9. Recessed Behind-Counter Staff (Strictly Inside Colliders!) & Meeting Points
// ----------------------------------------------------------------------------

function spawnAt(y: GfoSouthTopFloorY, u: number, v: number, localYaw: number): Spawn {
  const [x, z] = southToWorld(u, v)
  return { x, y, z, yaw: southWing.yaw + localYaw }
}

export const gfoSouthTopStaff: readonly GfoSouthTopStaffSpec[] = [
  // 7F THE CITY BAKERY BRASSERIE RUBIN bakers/servers (inside g7_rubin_counter [6.0, 12.4] x [-0.6, 2.6])
  { ...spawnAt(26, 8.2, 1.0, pi), role: 'food' },
  { ...spawnAt(26, 10.6, 1.0, -halfPi), role: 'food' },
  // 7F Bar Español LA BODEGA bartenders (inside g7_bodega_bar [16.7, 22.5] x [-40.7, -32.3])
  { ...spawnAt(26, 19.6, -35.0, -halfPi), role: 'food' },
  { ...spawnAt(26, 19.6, -38.2, -halfPi), role: 'food' },
  // 7F 鶴橋焼肉 白雲台 host/grill chef (inside g7_hak_counter [-47.6, -44.4] x [-84.45, -77.05])
  { ...spawnAt(26, -46.0, -80.75, halfPi), role: 'food' },
  // 8F 魚匠 銀平 kappo chefs (inside g8_gimpei_counter [-16.6, -13.0] x [-87.1, -79.3])
  { ...spawnAt(29.5, -14.8, -81.8, halfPi), role: 'food' },
  { ...spawnAt(29.5, -14.8, -84.6, halfPi), role: 'food' },
  // 8F JOE'S SHANGHAI & DA BOCCIANO! hosts (inside shop colliders)
  { ...spawnAt(29.5, 15.2, -35.2, -halfPi), role: 'food' },
  { ...spawnAt(29.5, 6.0, -12.0, pi), role: 'food' },
  // 9F THE COSMOPOLITAN bartenders (inside g9_cosmo_bar_main [-9.9, +0.7] x [-56.2, -53.4])
  { ...spawnAt(33, -6.2, -54.8, 0), role: 'food' },
  { ...spawnAt(33, -2.4, -54.8, 0), role: 'food' },
  // 9F Tower A Office Reception concierge (inside g9_tower_a_reception [-14.6, -8.4] x [-80.4, -78.0])
  { ...spawnAt(33, -11.5, -79.2, 0), role: 'retail' },
  // 9F ファミマ!! clerk (inside g9_famima [11.5, 19.6] x [-91.5, -76.5])
  { ...spawnAt(33, 13.5, -84.0, -halfPi), role: 'retail' },
] as const

export const gfoSouthTopMeetingPoints: readonly Spawn[] = [
  spawnAt(26, -4.0, -33.5, pi), // 7F Umekita Dining central guide plaza
  spawnAt(26, 2.5, -15.8, 0), // 7F THE CITY BAKERY BRASSERIE RUBIN entrance
  spawnAt(26, 9.5, -36.5, halfPi), // 7F Bar Español LA BODEGA open-front bar
  spawnAt(26, -33.5, -80.75, -halfPi), // 7F 鶴橋焼肉 白雲台 vermilion noren entrance
  spawnAt(29.5, -2.2, -80.5, -halfPi), // 8F 魚匠 銀平 entrance
  spawnAt(29.5, 9.5, -35.0, halfPi), // 8F JOE'S SHANGHAI NEW YORK gallery
  spawnAt(33, -13.2, -51.5, halfPi), // 9F THE COSMOPOLITAN bar & tubular pendants
  spawnAt(33, -11.5, -71.5, pi), // 9F Tower A Office Sky Lobby & Reception
  spawnAt(33, -3.5, -11.0, 0), // 9F Terrace Garden south pavilion overlook (Osaka Station)
  spawnAt(33, -47.8, -77.5, -halfPi), // 9F Terrace Garden west twilight overlook (Grand Green Osaka)
] as const

// ----------------------------------------------------------------------------
// 10. Camera Ceilings & Outdoor Rings
//     CRITICAL: ZERO camera ceiling over outdoor SOUTH_9F_TERRACE_RING!
// ----------------------------------------------------------------------------

const SOUTH_UPPER_WORLD: Point[] = ringToWorld(SOUTH_UPPER_RING)
const SOUTH_TOWER_A_WORLD: Point[] = ringToWorld(SOUTH_TOWER_A_RING)
const SOUTH_9F_TERRACE_WORLD: Point[] = ringToWorld(SOUTH_9F_TERRACE_RING)

// Exported for Phase 2 integrator -> world.ts `indoor: false` outdoor rooftop check!
export const gfoSouth9fOutdoorRings: readonly Point[][] = [SOUTH_9F_TERRACE_WORLD]

export const gfoSouthTopCameraCeilings: readonly GfoSouthTopCameraCeiling[] = [
  {
    id: 'gfoSouth7fCeiling',
    y: GFO_SOUTH_7F_Y,
    clear: GFO_SOUTH_TOP_CEILINGS[7].cameraClear,
    top: GFO_SOUTH_TOP_CEILINGS[7].cameraTop,
    outline: SOUTH_UPPER_WORLD,
    holes: [],
    ramps: gfoSouth7fEscalatorRamps,
  },
  {
    id: 'gfoSouth8fCeiling',
    y: GFO_SOUTH_8F_Y,
    clear: GFO_SOUTH_TOP_CEILINGS[8].cameraClear,
    top: GFO_SOUTH_TOP_CEILINGS[8].cameraTop,
    outline: SOUTH_UPPER_WORLD,
    holes: [],
    ramps: gfoSouth8fEscalatorRamps,
  },
  {
    // 9F indoor ceiling STRICTLY bounded by SOUTH_TOWER_A_RING — ZERO ceiling over outdoor Terrace Garden!
    id: 'gfoSouth9fIndoorCeiling',
    y: GFO_SOUTH_9F_Y,
    clear: GFO_SOUTH_9F_INDOOR_CAMERA_CLEAR,
    top: GFO_SOUTH_9F_INDOOR_CAMERA_TOP,
    outline: SOUTH_TOWER_A_WORLD,
    holes: [],
    ramps: [],
  },
] as const

// ----------------------------------------------------------------------------
// 11. Ten Curated 4K Survey Spots (Ready for Phase 2 Integrator -> surveySpots.ts)
// ----------------------------------------------------------------------------

function spotAt(
  name: string,
  y: GfoSouthTopFloorY,
  u: number,
  v: number,
  tu: number,
  tv: number,
  pitch: number,
  d: number,
): SurveySpot {
  const [x, z] = southToWorld(u, v)
  const [tx, tz] = southToWorld(tu, tv)
  return [name, Number(x.toFixed(2)), y, Number(z.toFixed(2)), Number(tx.toFixed(2)), Number(tz.toFixed(2)), pitch, d]
}

export const gfoSouthTopSurveySpots: readonly SurveySpot[] = [
  // 1. 7F Umekita Dining central guide plaza & RUBIN south approach
  spotAt('gfo-south-7f-dining-plaza', 26, -4.0, -29.5, 4.5, -8.0, -0.03, 3.2),
  // 2. 7F Bar Español LA BODEGA curved wood valance, backlit LABODEGA & wrought-iron rail
  spotAt('gfo-south-7f-labodega', 26, 8.2, -36.5, 20.5, -36.5, -0.02, 3.0),
  // 3. 7F 鶴橋焼肉 白雲台 vermilion noren & warm timber dining hall
  spotAt('gfo-south-7f-hakuundai', 26, -32.2, -80.75, -45.5, -80.75, -0.02, 2.8),
  // 4. 8F Umekita Dining upscale gallery & 魚匠 銀平
  spotAt('gfo-south-8f-gimpei', 29.5, -0.5, -80.2, -14.5, -82.0, -0.02, 3.0),
  // 5. 8F JOE'S SHANGHAI NEW YORK & central evening lounge
  spotAt('gfo-south-8f-joes-shanghai', 29.5, 5.5, -35.2, 20.0, -35.2, -0.02, 3.0),
  // 6. 9F THE COSMOPOLITAN lofty white ceiling, matte-black tubular pendants, slate bar & twilight windows
  spotAt('gfo-south-9f-cosmopolitan', 33, -13.5, -51.0, 8.0, -54.5, -0.04, 3.4),
  // 7. 9F Open-Sky 南館テラスガーデン looking South over cylindrical pavilion, solar rail & JR Osaka Station
  spotAt('gfo-south-9f-terrace-south', 33, -3.5, -34.5, -3.5, 18.0, -0.04, 3.6),
  // 8. 9F Open-Sky 南館テラスガーデン West Deck looking WNW over Grand Green Osaka & Umeda Sky Building
  spotAt('gfo-south-9f-terrace-west', 33, -48.2, -74.0, -68.0, -82.0, -0.03, 3.4),
  // 9. 9F Tower A Office Sky Lobby (4 TELECUBE pods, reception, Famima!! & 10F–38F office security gates)
  spotAt('gfo-south-9f-tower-a-skylobby', 33, -14.5, -67.5, -22.0, -86.0, -0.03, 3.2),
  // 10. 9F South Dual-Core Lift Lobby & West Terrace Doorway view
  spotAt('gfo-south-9f-lift-lobby', 33, -22.5, -68.0, -38.0, -68.0, -0.02, 3.0),
] as const

// Canonical aliases matching OSC / GGO / GFO district layout conventions
export const gfoSouthTopAreas: readonly Area[] = gfoSouthTopPlan.areas
export const gfoSouthTopObstacles: readonly Rect[] = gfoSouthTopPlan.fixtures
export const gfoSouthTopRamps: readonly Ramp[] = gfoSouthTopPlan.ramps
export const gfoSouthTopLanes: readonly Lane[] = gfoSouthTopPlan.lanes
export const gfoSouthTopPlaces: readonly Place[] = gfoSouthTopPlan.pins
