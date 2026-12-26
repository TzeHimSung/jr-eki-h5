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
  atriumEdge,
  GFO_ESCALATOR_WELLS,
  GFO_LEVELS,
  GFO_LIFT_SHAFTS,
  GFO_SLAB_METRICS,
  NORTH_UPPER_RING,
  northWing,
} from './gfoCoreLayout.ts'

// ============================================================================
// Phase 3B — Grand Front Osaka North 3F–5F Pure-Node Spatial & Collision Contract
//   - 3F (y = 12, H = 3.0 m): Walk-In 無印良品 3F (Living, Food & MUJI Coffee),
//       The Lab. Active Lab 3F (white helical sculptural pavilion + lime rug),
//       Walk-In ASICS GRAND FRONT OSAKA (2025-12 renewal w/ indoor running lane),
//       ボーネルンド あそびのせかい / KID-O-KID, 池田屋, マルホン,
//       エナレッジ・mineo大阪 & KASHIWA OSAKA.
//   - 4F (y = 15, H = 3.0 m): Walk-In 無印良品 4F, Café&Meal MUJI & MUJI INFILL 0
//       timber model apartment showcase, ナレッジシアター (Knowledge Theater
//       marquee foyer), Walk-In SHIMANO SQUARE cycling lifestyle café, HIDA大阪店,
//       & ダイキンソリューションプラザ「フーハ大阪」.
//   - 5F (y = 18, H = 4.0 m): Knowledge Plaza honey pale oak gallery w/ continuous
//       vermilion-red balustrade trim, HDC大阪 (Walk-In C terrace + JUST CURTAIN,
//       Miratap, Toclas, Woodone, Takara Standard), Walk-In 好日山荘 (birch
//       pegboard + indoor grey gravel boot-testing trail), Walk-In 島村楽器
//       クラシック (Steinway grand piano recital salon), & HMV.
//   - Real Walkable Knowledge Plaza Criss-Cross Escalators: 2F→3F (East Bank),
//       3F→4F (West Bank), 4F→5F (East Bank); 5F West Bank reserved for Phase 4.
//
// ZERO Three.js / core/art.ts imports — directly loadable under Node
// `--experimental-strip-types`. Baseline date: 2026-12-15 18:18 JST twilight.
// ============================================================================

export type GfoNorthMidFloorNum = 3 | 4 | 5
export type GfoNorthMidFloorY = 12 | 15 | 18
export type GfoFaceDir = '+u' | '-u' | '+v' | '-v'

export type GfoBoxUV = {
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
}

export type GfoNorthMidEscalatorSpec = {
  readonly id: 'esc2to3' | 'esc3to4' | 'esc4to5'
  readonly bank: 'east' | 'west'
  readonly fromFloor: 2 | 3 | 4
  readonly toFloor: 3 | 4 | 5
  readonly fromY: 6 | 12 | 15
  readonly toY: 12 | 15 | 18
  readonly rise: 3 | 6
  readonly from: readonly [u: number, v: number]
  readonly to: readonly [u: number, v: number]
  readonly w: number
  readonly well: GfoBoxUV
  readonly upJp: string
  readonly upEn: string
  readonly downJp: string
  readonly downEn: string
}

export type GfoNorthMidShopStyle =
  | 'bornelund'
  | 'ikedaya'
  | 'maruhon'
  | 'mineo'
  | 'kashiwa'
  | 'hida'
  | 'daikin'
  | 'mujiWest'
  | 'toclas'
  | 'takara'
  | 'justCurtain'
  | 'miratap'
  | 'woodone'
  | 'hmv'
  | 'restroom'
  | 'towerCCore'

export type GfoNorthMidShopSpec = {
  readonly id: string
  readonly floor: GfoNorthMidFloorNum
  readonly y: GfoNorthMidFloorY
  readonly name: string
  readonly sub: string
  readonly style: GfoNorthMidShopStyle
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

export type GfoNorthMidFixtureKind =
  | 'mujiWall'
  | 'mujiShelf'
  | 'mujiCoffeeCounter'
  | 'mujiLivingTable'
  | 'mujiLivingSofa'
  | 'theLabWall'
  | 'theLabPavilionCore'
  | 'theLabTotem'
  | 'theLabDemoDesk'
  | 'asicsWall'
  | 'asicsBench'
  | 'asicsPier'
  | 'asicsOttoman'
  | 'asicsCounter'
  | 'infillTimberPost'
  | 'infillModelPlinth'
  | 'infillModelBay'
  | 'cafeMujiPlankWall'
  | 'cafeMujiDeliCounter'
  | 'cafeMujiTable'
  | 'theaterCoreWall'
  | 'theaterSideWall'
  | 'theaterTicketDesk'
  | 'shimanoWall'
  | 'shimanoCafeCounter'
  | 'shimanoTable'
  | 'shimanoBikePlinth'
  | 'hdcWall'
  | 'hdcMosaicPier'
  | 'hdcReceptionDesk'
  | 'hdcLoungeTable'
  | 'kojiWall'
  | 'kojiPegboardWall'
  | 'kojiBootTrail'
  | 'kojiGearTable'
  | 'kojiCounter'
  | 'shimamuraWall'
  | 'shimamuraPianoStage'
  | 'shimamuraVitrine'
  | 'shimamuraCounter'

export type GfoNorthMidFixtureSpec = {
  readonly id: string
  readonly floor: GfoNorthMidFloorNum
  readonly y: GfoNorthMidFloorY
  readonly kind: GfoNorthMidFixtureKind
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

export type GfoNorthMidStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

export type GfoNorthMidCameraCeiling = {
  readonly id: string
  readonly y: GfoNorthMidFloorY
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly holes: Point[][]
  readonly ramps: readonly Ramp[]
}

// ----------------------------------------------------------------------------
// 1. Canonical Floor Elevations, Ceiling Metrics & Local <-> World Helpers
// ----------------------------------------------------------------------------

export const GFO_NORTH_3F_Y: GfoNorthMidFloorY = GFO_LEVELS['3F'] // 12
export const GFO_NORTH_4F_Y: GfoNorthMidFloorY = GFO_LEVELS['4F'] // 15
export const GFO_NORTH_5F_Y: GfoNorthMidFloorY = GFO_LEVELS['5F'] // 18

export const GFO_NORTH_MID_FLOORS: readonly GfoNorthMidFloorNum[] = [3, 4, 5] as const

export const GFO_NORTH_MID_CEILINGS: Readonly<
  Record<
    GfoNorthMidFloorNum,
    {
      readonly y: GfoNorthMidFloorY
      readonly ceilingY: number
      readonly ceilingTopY: number
      readonly shopH: number
      readonly cameraClear: number
      readonly cameraTop: number
    }
  >
> = {
  3: {
    y: 12,
    ceilingY: GFO_SLAB_METRICS['3F'].ceilingY!, // 14.62
    ceilingTopY: 14.66, // <= slabBottomY 14.68
    shopH: 2.56,
    cameraClear: GFO_SLAB_METRICS['3F'].cameraClear!, // 2.46
    cameraTop: 15.0,
  },
  4: {
    y: 15,
    ceilingY: GFO_SLAB_METRICS['4F'].ceilingY!, // 17.62
    ceilingTopY: 17.66, // <= slabBottomY 17.68
    shopH: 2.56,
    cameraClear: GFO_SLAB_METRICS['4F'].cameraClear!, // 2.46
    cameraTop: 18.0,
  },
  5: {
    y: 18,
    ceilingY: GFO_SLAB_METRICS['5F'].ceilingY!, // 21.56
    ceilingTopY: 21.62, // <= slabBottomY 21.64
    shopH: 3.48,
    cameraClear: GFO_SLAB_METRICS['5F'].cameraClear!, // 3.32
    cameraTop: 22.0,
  },
} as const

export function northToWorld(u: number, v: number): Point {
  return localPoint(northWing.x, northWing.z, northWing.yaw, u, v)
}

export function ringToWorld(ring: readonly Point[]): Point[] {
  return ring.map(([u, v]) => northToWorld(u, v))
}

export function boxToRingUV(b: GfoBoxUV, pad = 0): Point[] {
  return [
    [b.u0 - pad, b.v0 - pad],
    [b.u1 + pad, b.v0 - pad],
    [b.u1 + pad, b.v1 + pad],
    [b.u0 - pad, b.v1 + pad],
  ]
}

// Four iconic Knowledge Plaza full-height drum columns (rendered in grandFront.ts y=0..34.8;
// registered here for 3F–5F collision so visitors never walk through them on upper floors).
export const GFO_NORTH_DRUM_COLUMNS_UV: readonly (readonly [u: number, v: number])[] = [
  [-26, -108],
  [-23, -80],
  [8, -78],
  [8, -104],
] as const

// Protected lift shaft envelopes on North 3F–5F (single source from gfoCoreLayout.ts).
// Note: interContinentalLift (-6, -160) has NO 3F–5F doors and sits inside the solid Tower C BOH core.
export const GFO_NORTH_MID_LIFT_SHAFTS = [
  GFO_LIFT_SHAFTS.grandFrontNorthLift,
  GFO_LIFT_SHAFTS.gfoNorthWestLift,
  GFO_LIFT_SHAFTS.interContinentalLift,
] as const

// ----------------------------------------------------------------------------
// 2. Real Walkable Knowledge Plaza Criss-Cross Escalators (2F <-> 3F <-> 4F <-> 5F)
//    Strictly inside GFO_ESCALATOR_WELLS.northKnowledgePlazaEast & West!
//    - 2F->3F: East Bank (u=22.5, v: -102.5 -> -90.5), 100% clear of 2F rows,
//              1F->2F escalator (15.6,-109..-97) & grandFrontNorthLift (12,-92)!
//    - 3F->4F: West Bank (u=-39.5, v: -90.5 -> -100.0), clear of gfoNorthWestLift (-42,-78)!
//    - 4F->5F: East Bank (u=22.5, v: -100.0 -> -90.5)
//    - 5F West Bank (u in [-42.5, -36.5], v in [-104.0, -88.0]) reserved OPEN for Phase 4 (5F->6F)!
// ----------------------------------------------------------------------------

const ESC_W = 1.72 // paired total width 3.44 m -> +/- 1.72 m inside 6.0 m wells

export const GFO_NORTH_MID_ESCALATORS: readonly GfoNorthMidEscalatorSpec[] = [
  {
    id: 'esc2to3',
    bank: 'east',
    fromFloor: 2,
    toFloor: 3,
    fromY: 6,
    toY: 12,
    rise: 6,
    from: [22.5, -102.5],
    to: [22.5, -90.5],
    w: ESC_W,
    well: { u0: 22.5 - ESC_W, u1: 22.5 + ESC_W, v0: -102.5, v1: -90.5 },
    upJp: '3F 無印良品・The Lab.・ASICS・ボーネルンド',
    upEn: '3F MUJI · The Lab. · ASICS · Bornelund',
    downJp: '2F ナレッジプラザ・連絡デッキ・無印良品',
    downEn: '2F Knowledge Plaza · Decks · MUJI',
  },
  {
    id: 'esc3to4',
    bank: 'west',
    fromFloor: 3,
    toFloor: 4,
    fromY: 12,
    toY: 15,
    rise: 3,
    from: [-39.5, -90.5],
    to: [-39.5, -100.0],
    w: ESC_W,
    well: { u0: -39.5 - ESC_W, u1: -39.5 + ESC_W, v0: -100.0, v1: -90.5 },
    upJp: '4F Café&Meal MUJI・ナレッジシアター・SHIMANO SQUARE',
    upEn: '4F Cafe&Meal MUJI · Knowledge Theater · SHIMANO SQUARE',
    downJp: '3F 無印良品・The Lab.・ASICS・ボーネルンド',
    downEn: '3F MUJI · The Lab. · ASICS · Bornelund',
  },
  {
    id: 'esc4to5',
    bank: 'east',
    fromFloor: 4,
    toFloor: 5,
    fromY: 15,
    toY: 18,
    rise: 3,
    from: [22.5, -100.0],
    to: [22.5, -90.5],
    w: ESC_W,
    well: { u0: 22.5 - ESC_W, u1: 22.5 + ESC_W, v0: -100.0, v1: -90.5 },
    upJp: '5F HDC大阪・好日山荘・島村楽器 クラシック',
    upEn: '5F HDC Osaka · Kojitusanso · Shimamura Music',
    downJp: '4F SHIMANO SQUARE・ナレッジシアター・MUJI',
    downEn: '4F SHIMANO SQUARE · Knowledge Theater · MUJI',
  },
] as const

// Reserved Phase 4 (5F -> 6F) escalator envelope in northKnowledgePlazaWest so 5F stays 100% future-proof.
export const GFO_NORTH_5F_FUTURE_ESC_WELL: GfoBoxUV = GFO_ESCALATOR_WELLS.northKnowledgePlazaWest.well

// Exact 2F soffit cutout ring in northWing local coords for Phase 3 integrator -> grandFront.ts
// (Strictly over the East Bank 2F->3F well u in [20.56, 24.44], v in [-102.72, -90.28] —
// >= 26 m away from MUJI 2F (-5.5, -25.8) so MUJI 2F's vertical ray stays 100% unobstructed!)
export const gfoNorth2fSoffitCuts: readonly Point[][] = [boxToRingUV(GFO_NORTH_MID_ESCALATORS[0].well, 0.22)]

// ----------------------------------------------------------------------------
// 3. Exact Floor Ring Decomposition Around atriumEdge (u in [-23,+7], v in [-112,-78])
//    4 clean slabs whose pc.union in bakeOsaka equals NORTH_UPPER_RING \ atriumEdge
//    so the 7-story Knowledge Plaza void stays 100% OPEN from 1F to y = 35.1 skylight!
// ----------------------------------------------------------------------------

const NORTH_RING_SLAB_SOUTH: Point[] = [
  [-49, 4],
  [30, 4],
  [30, -78],
  [-49, -78],
]

const NORTH_RING_SLAB_NORTH: Point[] = [
  [-49, -112],
  [29, -112],
  [28, -113],
  [28, -182],
  [-32, -182],
  [-32, -188],
  [-49, -188],
]

// Exact west & east Knowledge Plaza flanking slabs with 0.02 m weld overlap strictly OUTSIDE atriumEdge
const NORTH_RING_SLAB_MID_WEST: Point[] = [
  [-49, -77.98],
  [-17, -77.98],
  [-17, -78],
  [-23, -84],
  [-23, -112.02],
  [-49, -112.02],
]

const NORTH_RING_SLAB_MID_EAST: Point[] = [
  [5, -77.98],
  [30, -77.98],
  [30, -111],
  [28.98, -112.02],
  [5, -112.02],
  [5, -112],
  [7, -110],
  [7, -80],
  [5, -78],
]

export const GFO_NORTH_ATRIUM_RING_SLABS_UV: readonly Point[][] = [
  NORTH_RING_SLAB_SOUTH,
  NORTH_RING_SLAB_NORTH,
  NORTH_RING_SLAB_MID_WEST,
  NORTH_RING_SLAB_MID_EAST,
]

// ----------------------------------------------------------------------------
// 4. Hero Walk-In Flagship Envelopes (3F–5F)
// ----------------------------------------------------------------------------

// 3F Hero Walk-In Zones
export const GFO_NORTH_3F_MUJI_BOUNDS: GfoBoxUV = { u0: -45.8, u1: -6.0, v0: -47.5, v1: -4.0 }
export const GFO_NORTH_3F_THELAB_BOUNDS: GfoBoxUV = { u0: -46.5, u1: -25.5, v0: -138.0, v1: -114.0 }
export const GFO_NORTH_3F_ASICS_BOUNDS: GfoBoxUV = { u0: -24.5, u1: -6.0, v0: -69.5, v1: -51.0 }

// 4F Hero Walk-In Zones
export const GFO_NORTH_4F_INFILL_BOUNDS: GfoBoxUV = { u0: -25.0, u1: -6.0, v0: -47.5, v1: -4.0 }
export const GFO_NORTH_4F_CAFEMUJI_BOUNDS: GfoBoxUV = { u0: -45.8, u1: -25.0, v0: -47.5, v1: -11.0 }
export const GFO_NORTH_4F_THEATER_FOYER_BOUNDS: GfoBoxUV = { u0: -46.5, u1: -14.0, v0: -160.0, v1: -146.5 }
export const GFO_NORTH_4F_SHIMANO_BOUNDS: GfoBoxUV = { u0: -18.0, u1: 10.0, v0: -135.5, v1: -120.5 }

// 5F Hero Walk-In Zones
export const GFO_NORTH_5F_HDC_CTERRACE_BOUNDS: GfoBoxUV = { u0: -24.5, u1: -6.0, v0: -69.5, v1: -52.5 }
export const GFO_NORTH_5F_KOJITUSANSO_BOUNDS: GfoBoxUV = { u0: 10.0, u1: 27.8, v0: -68.5, v1: -12.0 }
export const GFO_NORTH_5F_SHIMAMURA_BOUNDS: GfoBoxUV = { u0: -45.8, u1: -6.0, v0: -47.5, v1: -14.0 }

// ----------------------------------------------------------------------------
// 5. Verified 2026-12-15 Perimeter & Island Tenant Roster (3F–5F)
//    (All hero walk-in zones above are open walkable interiors built via fixtures!)
// ----------------------------------------------------------------------------

export const GFO_NORTH_MID_SHOPS: readonly GfoNorthMidShopSpec[] = [
  // ========================== 3F (y = 12, H = 2.56 m) ==========================
  {
    id: 'gn3_bornelund',
    floor: 3,
    y: 12,
    name: 'ボーネルンド あそびのせかい',
    sub: 'BORNELUND · KID-O-KID INDOOR PLAYGROUND',
    style: 'bornelund',
    u0: -46.5,
    u1: -26.0,
    v0: -185.0,
    v1: -152.0,
    height: 2.56,
    front: '+u',
    secondaryFront: '+v',
    fasciaBg: '#f8f5ec',
    fasciaFg: '#1f4e8c',
    accent: '#e84828',
  },
  {
    id: 'gn3_ikedaya',
    floor: 3,
    y: 12,
    name: '池田屋',
    sub: 'IKEDAYA · HANDMADE RANDOSERU & LEATHER',
    style: 'ikedaya',
    u0: -46.5,
    u1: -28.0,
    v0: -69.5,
    v1: -54.0,
    height: 2.56,
    front: '+u',
    secondaryFront: '-v',
    fasciaBg: '#3c2d22',
    fasciaFg: '#f8f2e6',
    accent: '#d6a45c',
  },
  {
    id: 'gn3_maruhon',
    floor: 3,
    y: 12,
    name: 'マルホン 大阪ショールーム',
    sub: 'MARUHON · SOLID HARDWOOD FLOORING STUDIO',
    style: 'maruhon',
    u0: -16.0,
    u1: 4.0,
    v0: -135.0,
    v1: -121.0,
    height: 2.56,
    front: '+v',
    fasciaBg: '#46372a',
    fasciaFg: '#faf4e8',
    accent: '#c89e68',
  },
  {
    id: 'gn3_mineo',
    floor: 3,
    y: 12,
    name: 'エナレッジ・mineo大阪',
    sub: 'ENOWLEDGE · MINEO OSAKA DIGITAL STUDIO',
    style: 'mineo',
    u0: 14.0,
    u1: 27.8,
    v0: -74.0,
    v1: -50.0,
    height: 2.56,
    front: '-u',
    fasciaBg: '#f2f7f4',
    fasciaFg: '#1f5442',
    accent: '#44b868',
  },
  {
    id: 'gn3_kashiwa',
    floor: 3,
    y: 12,
    name: 'KASHIWA OSAKA',
    sub: 'HIDA TAKAYAMA · CRAFTED WOOD FURNITURE',
    style: 'kashiwa',
    u0: 10.0,
    u1: 27.8,
    v0: -46.0,
    v1: -8.0,
    height: 2.56,
    front: '-u',
    secondaryFront: '-v',
    fasciaBg: '#2e2620',
    fasciaFg: '#f7f1e6',
    accent: '#b88f5c',
  },
  {
    id: 'gn3_restroom',
    floor: 3,
    y: 12,
    name: '化粧室 · 授乳室',
    sub: 'RESTROOMS · NURSING ROOM · NORTH 3F',
    style: 'restroom',
    u0: 10.0,
    u1: 26.2,
    v0: -135.0,
    v1: -121.0,
    height: 2.56,
    front: '+v',
    fasciaBg: '#322f2c',
    fasciaFg: '#f5efe4',
    accent: '#c2a67c',
  },
  // Solid Tower C BOH Core enclosing interContinentalLift (-6, -160) — NO 3F hotel shuttle doors!
  {
    id: 'gn3_tower_c_core',
    floor: 3,
    y: 12,
    name: 'TOWER C · KNOWLEDGE CAPITAL',
    sub: 'OFFICE & HOTEL EXPRESS CORE (NO 3F ACCESS)',
    style: 'towerCCore',
    u0: -11.5,
    u1: 26.2,
    v0: -179.5,
    v1: -142.0,
    height: 2.56,
    front: '-u',
    fasciaBg: '#2a2c30',
    fasciaFg: '#d6d2c8',
    accent: '#8c7e6a',
  },

  // ========================== 4F (y = 15, H = 2.56 m) ==========================
  {
    id: 'gn4_hida',
    floor: 4,
    y: 15,
    name: 'HIDA大阪店',
    sub: 'HIDA SANGYO · JAPANESE TIMBER FURNITURE',
    style: 'hida',
    u0: 14.0,
    u1: 27.8,
    v0: -74.0,
    v1: -48.0,
    height: 2.56,
    front: '-u',
    fasciaBg: '#3b3128',
    fasciaFg: '#faf3e6',
    accent: '#c49b66',
  },
  {
    id: 'gn4_daikin',
    floor: 4,
    y: 15,
    name: 'ダイキンソリューションプラザ「フーハ大阪」',
    sub: 'DAIKIN FUHA OSAKA · AIR & CLIMATE EXPERIENCE',
    style: 'daikin',
    u0: 10.0,
    u1: 27.8,
    v0: -44.0,
    v1: -6.0,
    height: 2.56,
    front: '-u',
    secondaryFront: '-v',
    fasciaBg: '#f0f7fc',
    fasciaFg: '#006fb8',
    accent: '#009fe3',
  },
  {
    id: 'gn4_muji_west',
    floor: 4,
    y: 15,
    name: 'MUJI BOOKS · IDÉE',
    sub: 'LIFE IN ART · BOOKS & INTERIOR STUDIO',
    style: 'mujiWest',
    u0: -46.5,
    u1: -28.0,
    v0: -69.5,
    v1: -52.0,
    height: 2.56,
    front: '+u',
    secondaryFront: '-v',
    fasciaBg: '#f3eee4',
    fasciaFg: '#322b24',
    accent: '#7f0019',
  },
  {
    id: 'gn4_restroom',
    floor: 4,
    y: 15,
    name: '化粧室 · パウダールーム',
    sub: 'RESTROOMS · POWDER ROOM · NORTH 4F',
    style: 'restroom',
    u0: 13.0,
    u1: 26.2,
    v0: -135.5,
    v1: -120.5,
    height: 2.56,
    front: '+v',
    fasciaBg: '#322f2c',
    fasciaFg: '#f5efe4',
    accent: '#c2a67c',
  },
  // Solid Tower C BOH Core enclosing interContinentalLift (-6, -160) — NO 4F hotel shuttle doors!
  {
    id: 'gn4_tower_c_core',
    floor: 4,
    y: 15,
    name: 'TOWER C · KNOWLEDGE CAPITAL',
    sub: 'OFFICE & HOTEL EXPRESS CORE (NO 4F ACCESS)',
    style: 'towerCCore',
    u0: -11.5,
    u1: 26.2,
    v0: -179.5,
    v1: -142.0,
    height: 2.56,
    front: '-u',
    fasciaBg: '#2a2c30',
    fasciaFg: '#d6d2c8',
    accent: '#8c7e6a',
  },

  // ========================== 5F (y = 18, H = 3.48 m) ==========================
  {
    id: 'gn5_toclas',
    floor: 5,
    y: 18,
    name: 'トクラス大阪ショールーム',
    sub: 'TOCLAS · HDC OSAKA KITCHEN & BATH',
    style: 'toclas',
    u0: -46.5,
    u1: -28.0,
    v0: -69.5,
    v1: -52.5,
    height: 3.48,
    front: '+u',
    secondaryFront: '-v',
    fasciaBg: '#f4f2ec',
    fasciaFg: '#283642',
    accent: '#3e849e',
  },
  {
    id: 'gn5_takara',
    floor: 5,
    y: 18,
    name: 'タカラ大阪HDCショールーム',
    sub: 'TAKARA STANDARD · ENAMEL KITCHEN STUDIO',
    style: 'takara',
    u0: -46.5,
    u1: -27.5,
    v0: -135.5,
    v1: -114.0,
    height: 3.48,
    front: '+u',
    secondaryFront: '+v',
    fasciaBg: '#2b323a',
    fasciaFg: '#f8f6f0',
    accent: '#5ca4be',
  },
  {
    id: 'gn5_just_curtain',
    floor: 5,
    y: 18,
    name: 'JUST CURTAIN',
    sub: 'HDC OSAKA · BESPOKE DRAPERY & TEXTILE SALON',
    style: 'justCurtain',
    u0: -20.5,
    u1: -2.0,
    v0: -135.5,
    v1: -120.5,
    height: 3.48,
    front: '+v',
    fasciaBg: '#f7f6f2',
    fasciaFg: '#24272c',
    accent: '#4a8ea6',
  },
  {
    id: 'gn5_woodone',
    floor: 5,
    y: 18,
    name: 'ウッドワンプラザ大阪',
    sub: 'WOODONE · SOLID TIMBER KITCHEN & DOORS',
    style: 'woodone',
    u0: 8.5,
    u1: 26.2,
    v0: -135.5,
    v1: -120.5,
    height: 3.48,
    front: '+v',
    fasciaBg: '#4a3828',
    fasciaFg: '#faf4e8',
    accent: '#cfa46a',
  },
  {
    id: 'gn5_miratap',
    floor: 5,
    y: 18,
    name: 'ミラタップ大阪ショールーム',
    sub: 'MIRATAP · MINIMALIST ARCHITECTURAL LIVING',
    style: 'miratap',
    u0: -46.5,
    u1: -15.5,
    v0: -185.0,
    v1: -150.0,
    height: 3.48,
    front: '+u',
    secondaryFront: '+v',
    fasciaBg: '#1c1e22',
    fasciaFg: '#ffffff',
    accent: '#98a6b2',
  },
  {
    id: 'gn5_hmv',
    floor: 5,
    y: 18,
    name: 'HMV グランフロント大阪',
    sub: 'MUSIC, VINYL RECORDS & POP CULTURE',
    style: 'hmv',
    u0: -45.8,
    u1: -10.0,
    v0: -11.5,
    v1: 1.5,
    height: 3.48,
    front: '+u',
    secondaryFront: '-v',
    fasciaBg: '#19191d',
    fasciaFg: '#ffffff',
    accent: '#e6007e',
  },
  // Solid Tower C BOH Core enclosing interContinentalLift (-6, -160) — NO 5F hotel shuttle doors!
  {
    id: 'gn5_tower_c_core',
    floor: 5,
    y: 18,
    name: 'HDC OSAKA · TOWER C CORE',
    sub: 'HOUSING DESIGN CENTER · HOTEL EXPRESS CORE',
    style: 'towerCCore',
    u0: -10.5,
    u1: 25.5,
    v0: -179.5,
    v1: -144.0,
    height: 3.48,
    front: '-u',
    fasciaBg: '#2e3238',
    fasciaFg: '#e8e4da',
    accent: '#4a8ea6',
  },
] as const

// ----------------------------------------------------------------------------
// 6. Hero Walk-In Interior Fixtures (3F MUJI/The Lab/ASICS, 4F Café&Meal MUJI/
//    INFILL 0/Theater/SHIMANO SQUARE, 5F HDC C terrace/好日山荘/島村楽器)
// ----------------------------------------------------------------------------

export const GFO_NORTH_MID_FIXTURES: readonly GfoNorthMidFixtureSpec[] = [
  // ---- 3F: Walk-In 無印良品 3F (Living, Food & MUJI Coffee) ----
  { id: 'gn3_muji_wall_s', floor: 3, y: 12, kind: 'mujiWall', u: -25.9, v: -4.4, w: 39.6, d: 0.55, yaw: 0, height: 2.56 },
  { id: 'gn3_muji_wall_w', floor: 3, y: 12, kind: 'mujiWall', u: -45.4, v: -25.8, w: 0.55, d: 43.2, yaw: 0, height: 2.56 },
  { id: 'gn3_muji_wall_nw', floor: 3, y: 12, kind: 'mujiWall', u: -34.0, v: -47.2, w: 23.0, d: 0.55, yaw: 0, height: 2.56 },
  // Portal flank piers along u = -6.0 leaving wide 16 m walk-in mouth (v in [-34, -18])
  { id: 'gn3_muji_pier_s', floor: 3, y: 12, kind: 'mujiWall', u: -6.2, v: -11.0, w: 0.5, d: 13.4, yaw: 0, height: 2.56 },
  { id: 'gn3_muji_pier_n', floor: 3, y: 12, kind: 'mujiWall', u: -6.2, v: -41.0, w: 0.5, d: 12.6, yaw: 0, height: 2.56 },
  // Raw cedar MUJI shelving bays (generous >= 3.4 m walkable aisles!)
  { id: 'gn3_muji_shelf_1', floor: 3, y: 12, kind: 'mujiShelf', u: -15.5, v: -36.5, w: 7.4, d: 1.0, yaw: 0, height: 1.85, variant: 0 },
  { id: 'gn3_muji_shelf_2', floor: 3, y: 12, kind: 'mujiShelf', u: -15.5, v: -30.5, w: 7.4, d: 1.0, yaw: 0, height: 1.85, variant: 1 },
  { id: 'gn3_muji_shelf_3', floor: 3, y: 12, kind: 'mujiShelf', u: -26.5, v: -36.5, w: 7.4, d: 1.0, yaw: 0, height: 1.85, variant: 2 },
  { id: 'gn3_muji_shelf_4', floor: 3, y: 12, kind: 'mujiShelf', u: -26.5, v: -30.5, w: 7.4, d: 1.0, yaw: 0, height: 1.85, variant: 0 },
  { id: 'gn3_muji_shelf_5', floor: 3, y: 12, kind: 'mujiShelf', u: -26.5, v: -15.5, w: 7.4, d: 1.0, yaw: 0, height: 1.85, variant: 1 },
  // Living showcase vignette (pale oak dining table + blue bolster sofa matching 2f_4f_north_muji_renewal_02.webp!)
  { id: 'gn3_muji_living_tbl', floor: 3, y: 12, kind: 'mujiLivingTable', u: -14.5, v: -13.5, w: 2.6, d: 1.2, yaw: 0, height: 0.78 },
  { id: 'gn3_muji_living_sofa', floor: 3, y: 12, kind: 'mujiLivingSofa', u: -14.5, v: -19.2, w: 2.5, d: 1.0, yaw: 0, height: 0.84 },
  // MUJI Coffee Roastery Counter along west interior (staff stands strictly inside!)
  { id: 'gn3_muji_coffee', floor: 3, y: 12, kind: 'mujiCoffeeCounter', u: -40.2, v: -24.5, w: 4.4, d: 10.6, yaw: 0, height: 1.08, label: 'MUJI Coffee' },

  // ---- 3F: Open Walk-In The Lab. Active Lab 3F (white helical pavilion + lime rug!) ----
  { id: 'gn3_thelab_wall_w', floor: 3, y: 12, kind: 'theLabWall', u: -46.2, v: -126.0, w: 0.55, d: 23.6, yaw: 0, height: 2.56 },
  { id: 'gn3_thelab_wall_n', floor: 3, y: 12, kind: 'theLabWall', u: -36.0, v: -137.6, w: 20.4, d: 0.55, yaw: 0, height: 2.56 },
  // Central sculptural white helical pavilion core + 3D "The Lab." front plinth (centered at -35.5, -125.5)
  { id: 'gn3_thelab_core', floor: 3, y: 12, kind: 'theLabPavilionCore', u: -35.5, v: -125.5, w: 4.8, d: 4.8, yaw: 0, height: 2.48, label: 'The Lab.' },
  // Vertical glowing digital kiosk totem on front-east rim of helical pavilion
  { id: 'gn3_thelab_totem', floor: 3, y: 12, kind: 'theLabTotem', u: -32.2, v: -122.4, w: 0.95, d: 0.45, yaw: 0.48, height: 2.24 },
  // Interactive university / research partner demo desks along north lab wall
  { id: 'gn3_thelab_demo_1', floor: 3, y: 12, kind: 'theLabDemoDesk', u: -41.0, v: -135.2, w: 4.2, d: 1.4, yaw: 0, height: 1.05, variant: 0 },
  { id: 'gn3_thelab_demo_2', floor: 3, y: 12, kind: 'theLabDemoDesk', u: -31.0, v: -135.2, w: 4.2, d: 1.4, yaw: 0, height: 1.05, variant: 1 },

  // ---- 3F: Walk-In ASICS GRAND FRONT OSAKA (2025-12 Renewal!) ----
  { id: 'gn3_asics_wall_w', floor: 3, y: 12, kind: 'asicsWall', u: -24.2, v: -60.2, w: 0.5, d: 18.2, yaw: 0, height: 2.56 },
  { id: 'gn3_asics_wall_s', floor: 3, y: 12, kind: 'asicsWall', u: -15.2, v: -51.3, w: 18.2, d: 0.5, yaw: 0, height: 2.56 },
  // Mirrored chrome structural center pier (3f_north_asics_renewal_2025_01.webp!)
  { id: 'gn3_asics_pier', floor: 3, y: 12, kind: 'asicsPier', u: -16.8, v: -60.5, w: 1.5, d: 1.5, yaw: 0, height: 2.52 },
  // Pale-oak shoe-fitting benches flanking the indoor grey running lane (lane at u = -9.4)
  { id: 'gn3_asics_bench_1', floor: 3, y: 12, kind: 'asicsBench', u: -12.4, v: -56.0, w: 1.35, d: 0.62, yaw: 0, height: 0.48 },
  { id: 'gn3_asics_bench_2', floor: 3, y: 12, kind: 'asicsBench', u: -12.4, v: -60.5, w: 1.35, d: 0.62, yaw: 0, height: 0.48 },
  { id: 'gn3_asics_bench_3', floor: 3, y: 12, kind: 'asicsBench', u: -12.4, v: -65.0, w: 1.35, d: 0.62, yaw: 0, height: 0.48 },
  // Teal-blue sculptural low lounge ottomans in the open shoe trial plaza
  { id: 'gn3_asics_otto_1', floor: 3, y: 12, kind: 'asicsOttoman', u: -19.8, v: -57.2, w: 1.4, d: 0.82, yaw: 0.22, height: 0.46 },
  { id: 'gn3_asics_otto_2', floor: 3, y: 12, kind: 'asicsOttoman', u: -19.8, v: -63.8, w: 1.4, d: 0.82, yaw: -0.22, height: 0.46 },
  // ASICS Running Lab & checkout counter at south-west corner (recessed staff inside!)
  { id: 'gn3_asics_counter', floor: 3, y: 12, kind: 'asicsCounter', u: -21.0, v: -53.4, w: 4.8, d: 2.2, yaw: 0, height: 1.04 },

  // ---- 4F: Walk-In 無印良品 4F, MUJI INFILL 0 & Café&Meal MUJI ----
  { id: 'gn4_muji_wall_s', floor: 4, y: 15, kind: 'mujiWall', u: -25.9, v: -4.4, w: 39.6, d: 0.55, yaw: 0, height: 2.56 },
  { id: 'gn4_muji_wall_w', floor: 4, y: 15, kind: 'mujiWall', u: -45.4, v: -29.2, w: 0.55, d: 36.2, yaw: 0, height: 2.56 },
  { id: 'gn4_muji_wall_n', floor: 4, y: 15, kind: 'mujiWall', u: -35.5, v: -47.2, w: 20.4, d: 0.55, yaw: 0, height: 2.56 },
  // MUJI INFILL 0 timber post-and-beam frame posts (4f_north_muji_infill0_model_02.jpg!)
  { id: 'gn4_infill_post_1', floor: 4, y: 15, kind: 'infillTimberPost', u: -11.5, v: -17.5, w: 0.34, d: 0.34, yaw: 0, height: 2.52 },
  { id: 'gn4_infill_post_2', floor: 4, y: 15, kind: 'infillTimberPost', u: -11.5, v: -26.5, w: 0.34, d: 0.34, yaw: 0, height: 2.52 },
  { id: 'gn4_infill_post_3', floor: 4, y: 15, kind: 'infillTimberPost', u: -19.5, v: -17.5, w: 0.34, d: 0.34, yaw: 0, height: 2.52 },
  { id: 'gn4_infill_post_4', floor: 4, y: 15, kind: 'infillTimberPost', u: -19.5, v: -26.5, w: 0.34, d: 0.34, yaw: 0, height: 2.52 },
  // Glazed MUJI INFILL 0 architectural white house model display plinth (centered at -15.5, -22.0)
  { id: 'gn4_infill_model', floor: 4, y: 15, kind: 'infillModelPlinth', u: -15.5, v: -22.0, w: 4.8, d: 2.6, yaw: 0, height: 1.98, label: 'MUJI INFILL 0' },
  // Full-scale timber apartment mockup showcase bay along south MUJI wall
  { id: 'gn4_infill_bay', floor: 4, y: 15, kind: 'infillModelBay', u: -15.5, v: -8.2, w: 12.6, d: 5.2, yaw: 0, height: 2.48 },
  // Café&Meal MUJI rustic timber-plank entry feature wall (flanking open walk-in mouth at u = -25.0)
  { id: 'gn4_cafemuji_plank_s', floor: 4, y: 15, kind: 'cafeMujiPlankWall', u: -25.2, v: -19.5, w: 0.55, d: 8.4, yaw: 0, height: 2.56, variant: 0 },
  { id: 'gn4_cafemuji_plank_n', floor: 4, y: 15, kind: 'cafeMujiPlankWall', u: -25.2, v: -39.5, w: 0.55, d: 9.2, yaw: 0, height: 2.56, variant: 1 },
  // Illuminated glass deli showcase & warm timber service counter (recessed food staff inside!)
  { id: 'gn4_cafemuji_deli', floor: 4, y: 15, kind: 'cafeMujiDeliCounter', u: -41.4, v: -29.0, w: 4.4, d: 13.6, yaw: 0, height: 1.12, label: 'Café&Meal MUJI' },
  // Walkable oak dining tables & chairs inside Café&Meal MUJI (>= 3.0 m clear aisles!)
  { id: 'gn4_cafemuji_tbl_1', floor: 4, y: 15, kind: 'cafeMujiTable', u: -32.8, v: -21.0, w: 2.4, d: 1.1, yaw: 0, height: 0.76 },
  { id: 'gn4_cafemuji_tbl_2', floor: 4, y: 15, kind: 'cafeMujiTable', u: -32.8, v: -29.0, w: 2.4, d: 1.1, yaw: 0, height: 0.76 },
  { id: 'gn4_cafemuji_tbl_3', floor: 4, y: 15, kind: 'cafeMujiTable', u: -32.8, v: -37.0, w: 2.4, d: 1.1, yaw: 0, height: 0.76 },

  // ---- 4F: ナレッジシアター (Knowledge Theater, NW Marquee & Acoustic Foyer) ----
  // Acoustic auditorium hall core behind the glazed entrance doors (v in [-185.0, -160.0])
  { id: 'gn4_theater_hall', floor: 4, y: 15, kind: 'theaterCoreWall', u: -30.2, v: -172.5, w: 32.4, d: 25.0, yaw: 0, height: 2.56 },
  // Ribbed acoustic timber foyer flank walls (v in [-160.0, -146.5])
  { id: 'gn4_theater_side_w', floor: 4, y: 15, kind: 'theaterSideWall', u: -46.1, v: -153.2, w: 0.7, d: 13.4, yaw: 0, height: 2.56, variant: 0 },
  { id: 'gn4_theater_side_e', floor: 4, y: 15, kind: 'theaterSideWall', u: -14.4, v: -153.2, w: 0.7, d: 13.4, yaw: 0, height: 2.56, variant: 1 },
  // Theater ticket & reception desk inside foyer (recessed theater staff inside!)
  { id: 'gn4_theater_desk', floor: 4, y: 15, kind: 'theaterTicketDesk', u: -20.5, v: -153.2, w: 4.8, d: 2.4, yaw: 0, height: 1.06, label: 'TICKETS · RECEPTION' },

  // ---- 4F: Walk-In SHIMANO SQUARE (Cycling Lifestyle Café & Hanging Road Bikes!) ----
  { id: 'gn4_shimano_wall_n', floor: 4, y: 15, kind: 'shimanoWall', u: -4.0, v: -135.2, w: 27.6, d: 0.55, yaw: 0, height: 2.56 },
  { id: 'gn4_shimano_wall_w', floor: 4, y: 15, kind: 'shimanoWall', u: -17.7, v: -128.0, w: 0.55, d: 14.8, yaw: 0, height: 2.56 },
  { id: 'gn4_shimano_wall_e', floor: 4, y: 15, kind: 'shimanoWall', u: 9.7, v: -128.0, w: 0.55, d: 14.8, yaw: 0, height: 2.56 },
  // Cycling café barista counter on west interior (recessed food staff inside!)
  { id: 'gn4_shimano_counter', floor: 4, y: 15, kind: 'shimanoCafeCounter', u: -13.2, v: -131.6, w: 6.4, d: 2.6, yaw: 0, height: 1.06 },
  // Café seating tables & road bike display plinths inside open glazed frontage
  { id: 'gn4_shimano_tbl_1', floor: 4, y: 15, kind: 'shimanoTable', u: -12.5, v: -124.2, w: 1.5, d: 1.1, yaw: 0, height: 0.76 },
  { id: 'gn4_shimano_tbl_2', floor: 4, y: 15, kind: 'shimanoTable', u: -5.5, v: -124.2, w: 1.5, d: 1.1, yaw: 0, height: 0.76 },
  { id: 'gn4_shimano_bike_1', floor: 4, y: 15, kind: 'shimanoBikePlinth', u: 3.2, v: -126.8, w: 3.4, d: 1.2, yaw: 0, height: 1.75, variant: 0 },
  { id: 'gn4_shimano_bike_2', floor: 4, y: 15, kind: 'shimanoBikePlinth', u: 3.2, v: -131.6, w: 3.4, d: 1.2, yaw: 0, height: 1.75, variant: 1 },

  // ---- 5F: Walk-In HDC大阪 C terrace (Teal Mosaic Column + Oak Walls + Lime Chairs!) ----
  { id: 'gn5_hdc_wall_s', floor: 5, y: 18, kind: 'hdcWall', u: -15.2, v: -52.8, w: 18.2, d: 0.55, yaw: 0, height: 3.48 },
  { id: 'gn5_hdc_wall_w', floor: 5, y: 18, kind: 'hdcWall', u: -24.2, v: -61.0, w: 0.55, d: 16.4, yaw: 0, height: 3.48 },
  // Iconic teal-blue horizontal glass-mosaic accent pier (5f_north_hdc_osaka_01.jpg!)
  { id: 'gn5_hdc_mosaic_pier', floor: 5, y: 18, kind: 'hdcMosaicPier', u: -11.5, v: -58.5, w: 4.6, d: 1.05, yaw: 0, height: 3.44, label: 'C terrace' },
  // Warm oak HDC reception desk right in front of the teal mosaic pier (recessed concierge staff inside!)
  { id: 'gn5_hdc_desk', floor: 5, y: 18, kind: 'hdcReceptionDesk', u: -11.5, v: -61.2, w: 3.8, d: 2.1, yaw: 0, height: 1.06 },
  // Lime-green lounge chairs & crisp white round consultation tables
  { id: 'gn5_hdc_lounge_1', floor: 5, y: 18, kind: 'hdcLoungeTable', u: -18.5, v: -62.5, w: 2.2, d: 2.2, yaw: 0, height: 0.78, variant: 0 },
  { id: 'gn5_hdc_lounge_2', floor: 5, y: 18, kind: 'hdcLoungeTable', u: -18.5, v: -57.2, w: 2.2, d: 2.2, yaw: 0, height: 0.78, variant: 1 },

  // ---- 5F: Walk-In 好日山荘 グランフロント大阪店 (Pegboard Wall + Gravel Boot Trail!) ----
  { id: 'gn5_koji_wall_e', floor: 5, y: 18, kind: 'kojiWall', u: 27.5, v: -40.2, w: 0.55, d: 56.2, yaw: 0, height: 3.48 },
  { id: 'gn5_koji_wall_s', floor: 5, y: 18, kind: 'kojiWall', u: 18.9, v: -12.3, w: 17.6, d: 0.55, yaw: 0, height: 3.48 },
  { id: 'gn5_koji_wall_n', floor: 5, y: 18, kind: 'kojiWall', u: 18.9, v: -68.2, w: 17.6, d: 0.55, yaw: 0, height: 3.48 },
  // Iconic perforated birch pegboard gear display wall facing west gallery (5f_north_kojitusanso_01.jpg!)
  { id: 'gn5_koji_pegboard', floor: 5, y: 18, kind: 'kojiPegboardWall', u: 10.6, v: -21.5, w: 0.6, d: 13.0, yaw: 0, height: 2.82, label: '関西の山を遊びつくそう' },
  // Signature indoor grey gravel & rock boot-testing trail ramp (5f_north_kojitusanso_02.jpg!)
  { id: 'gn5_koji_boot_trail', floor: 5, y: 18, kind: 'kojiBootTrail', u: 18.2, v: -36.0, w: 2.6, d: 6.2, yaw: 0, height: 1.18 },
  // Alpine pack & mountaineering gear tables
  { id: 'gn5_koji_tbl_1', floor: 5, y: 18, kind: 'kojiGearTable', u: 17.5, v: -23.0, w: 3.2, d: 1.6, yaw: 0, height: 0.94, variant: 0 },
  { id: 'gn5_koji_tbl_2', floor: 5, y: 18, kind: 'kojiGearTable', u: 17.5, v: -52.5, w: 3.2, d: 1.6, yaw: 0, height: 0.94, variant: 1 },
  // Mountaineering gear counter & boot fitting bar (recessed outdoor staff inside!)
  { id: 'gn5_koji_counter', floor: 5, y: 18, kind: 'kojiCounter', u: 24.4, v: -45.5, w: 3.8, d: 8.6, yaw: 0, height: 1.06 },

  // ---- 5F: Walk-In 島村楽器 グランフロント大阪店（クラシック / Steinway Flagship!） ----
  { id: 'gn5_shima_wall_w', floor: 5, y: 18, kind: 'shimamuraWall', u: -45.4, v: -30.8, w: 0.55, d: 33.2, yaw: 0, height: 3.48 },
  { id: 'gn5_shima_wall_n', floor: 5, y: 18, kind: 'shimamuraWall', u: -25.9, v: -47.2, w: 39.4, d: 0.55, yaw: 0, height: 3.48 },
  { id: 'gn5_shima_wall_s', floor: 5, y: 18, kind: 'shimamuraWall', u: -25.9, v: -14.3, w: 39.4, d: 0.55, yaw: 0, height: 3.48 },
  // Glazed Grand Piano Recital Showcase Stage (ebony Steinway concert grand on raised stage!)
  { id: 'gn5_shima_piano', floor: 5, y: 18, kind: 'shimamuraPianoStage', u: -18.5, v: -31.0, w: 6.4, d: 5.4, yaw: 0, height: 2.45, label: 'STEINWAY & SONS' },
  // Violin, Cello & Brass/Wind display vitrines along north & south acoustic wood-slat walls
  { id: 'gn5_shima_vitrine_n', floor: 5, y: 18, kind: 'shimamuraVitrine', u: -24.0, v: -44.8, w: 14.0, d: 1.5, yaw: 0, height: 2.65, variant: 0 },
  { id: 'gn5_shima_vitrine_s', floor: 5, y: 18, kind: 'shimamuraVitrine', u: -24.0, v: -16.8, w: 14.0, d: 1.5, yaw: 0, height: 2.65, variant: 1 },
  // Classical salon reception & sheet-music counter (recessed music specialist inside!)
  { id: 'gn5_shima_counter', floor: 5, y: 18, kind: 'shimamuraCounter', u: -38.8, v: -31.0, w: 4.2, d: 8.8, yaw: 0, height: 1.06 },
] as const

// Subtle structural gallery columns outside Knowledge Plaza (100% clear of all promenades,
// lifts, escalators, shops, hero sightlines & the 4 main drum columns!)
export const GFO_NORTH_MID_COLUMNS_UV: readonly (readonly [u: number, v: number])[] = [
  [5.8, -18.0],
  [5.8, -42.0],
  [5.8, -62.0],
  [-44.5, -141.5],
  [-13.0, -141.5],
] as const

// ----------------------------------------------------------------------------
// 7. Floorplan Registration: Slabs, Escalators, Perimeter Walls, Atrium Rails,
//    Drum Columns, Shops, Hero Fixtures, Crowd Lanes & 10 Trilingual Pins
// ----------------------------------------------------------------------------

export const gfoNorthMidPlan = floorplan()
const n = gfoNorthMidPlan.at(northWing)
const pi = Math.PI
const halfPi = pi / 2

// 7A. Walkable Floor Slabs on 3F, 4F, 5F (strictly decomposed around atriumEdge!)
for (const y of [GFO_NORTH_3F_Y, GFO_NORTH_4F_Y, GFO_NORTH_5F_Y] as const) {
  for (const slab of GFO_NORTH_ATRIUM_RING_SLABS_UV) {
    n.polygon(y, slab, 'gallery')
  }
}

// 7B. Stacked Criss-Cross Paired Escalators (2F->3F East, 3F->4F West, 4F->5F East)
for (const esc of GFO_NORTH_MID_ESCALATORS) {
  n.stairs(esc.fromY, esc.from[0], esc.from[1], esc.to[0], esc.to[1], esc.w, 'pair', esc.rise)
}

export const gfoNorth2fEscalatorRamps: readonly Ramp[] = [gfoNorthMidPlan.ramps[0]]
export const gfoNorth3fEscalatorRamps: readonly Ramp[] = [gfoNorthMidPlan.ramps[1]]
export const gfoNorth4fEscalatorRamps: readonly Ramp[] = [gfoNorthMidPlan.ramps[2]]

// 7C. Perimeter Collision Walls Inset Cleanly Inside grandFront.ts Exterior Panes (-0.71 m)
const PERIMETER_INSET = 0.88
for (const floor of GFO_NORTH_MID_FLOORS) {
  const { y, shopH } = GFO_NORTH_MID_CEILINGS[floor]
  wallRuns([...NORTH_UPPER_RING], (mx, mz, yaw, len) => {
    const nx = Math.sin(yaw)
    const nz = Math.cos(yaw)
    const testIn = inRing([...NORTH_UPPER_RING], mx - nx * PERIMETER_INSET, mz - nz * PERIMETER_INSET)
    const sign = testIn ? -1 : 1
    n.block(y, mx + sign * nx * PERIMETER_INSET, mz + sign * nz * PERIMETER_INSET, len, 0.24, yaw, shopH)
  })
}

// 7D. Knowledge Plaza Atrium Glass Balustrade Colliders on 3F, 4F & 5F
for (const y of [GFO_NORTH_3F_Y, GFO_NORTH_4F_Y, GFO_NORTH_5F_Y] as const) {
  wallRuns([...atriumEdge], (mx, mz, yaw, len) => {
    const nx = Math.sin(yaw)
    const nz = Math.cos(yaw)
    const testOut = !inRing([...atriumEdge], mx + nx * 0.14, mz + nz * 0.14)
    const sign = testOut ? 1 : -1
    n.block(y, mx + sign * nx * 0.14, mz + sign * nz * 0.14, len, 0.18, yaw, 1.18)
  })
}

// 7E. Register 4 Knowledge Plaza Drum Columns + Gallery Columns on 3F–5F
for (const floor of GFO_NORTH_MID_FLOORS) {
  const { y, shopH } = GFO_NORTH_MID_CEILINGS[floor]
  for (const [du, dv] of GFO_NORTH_DRUM_COLUMNS_UV) {
    n.block(y, du, dv, 1.66, 1.66, 0, shopH)
  }
  for (const [cu, cv] of GFO_NORTH_MID_COLUMNS_UV) {
    n.block(y, cu, cv, 0.82, 0.82, 0, shopH)
  }
}

// 7F. Register All Shop & Hero Fixture Colliders
for (const shop of GFO_NORTH_MID_SHOPS) {
  n.block(
    shop.y,
    (shop.u0 + shop.u1) * 0.5,
    (shop.v0 + shop.v1) * 0.5,
    shop.u1 - shop.u0,
    shop.v1 - shop.v0,
    0,
    shop.height,
  )
}

for (const fx of GFO_NORTH_MID_FIXTURES) {
  n.block(fx.y, fx.u, fx.v, fx.w, fx.d, fx.yaw, fx.height)
}

// ----------------------------------------------------------------------------
// 8. Ten Curated Trilingual Destination Pins (ZERO CJK in `en`!)
// ----------------------------------------------------------------------------

n.pin(
  GFO_NORTH_3F_Y,
  -2.5,
  -26.0,
  'gfoNorth3fMuji',
  'mall',
  '无印良品 北馆 3F（家居・食品・MUJI Coffee）',
  'MUJI Grand Front North 3F (Living, Food & MUJI Coffee)',
  '無印良品 グランフロント大阪 北館 3F',
  'Grand Front 大阪北馆三层开放步入式无印良品旗舰卖场，衔接二层服饰区，以浅橡木地板、白色明装设备天花、原色杉木货架呈现家居收纳、食品与 MUJI Coffee 现磨烘焙吧台。',
  'Expansive walk-in third-floor MUJI flagship directly above 2F MUJI, featuring pale bleached oak flooring, white exposed-MEP ceilings, raw cedar shelving bays for living and food essentials, and a MUJI Coffee roastery counter.',
)

n.pin(
  GFO_NORTH_3F_Y,
  -27.0,
  -118.0,
  'gfoNorth3fTheLab',
  'view',
  'The Lab. 3F Active Lab 互动展厅',
  'The Lab. Active Lab 3F',
  'The Lab. アクティブラボ 北館 3F',
  '知识之都核心互动体验空间三层展区，炭黑工业顶棚下矗立着标志性白色螺旋丝带雕塑展亭与亮柠檬绿圆形地毯，呈现高校与企业前沿科技展示。',
  'Third-floor interactive innovation showcase inside Knowledge Capital, anchored by its iconic white helical ribbed sculptural pavilion resting on a vivid lime-green circular rug beneath a dark charcoal studio ceiling.',
)

n.pin(
  GFO_NORTH_3F_Y,
  -4.0,
  -60.5,
  'gfoNorth3fAsics',
  'mall',
  'ASICS Grand Front 大阪 3F 旗舰店',
  'ASICS Grand Front Osaka 3F Flagship',
  'ASICS GRAND FRONT OSAKA 北館 3F',
  '2025 年 12 月焕新升级的亚瑟士关西旗舰店，全铺白色水磨石地面、室内深灰测试跑道、巨幅发光吊顶灯箱、镜面不锈钢立柱与橡木试鞋长凳。',
  'Renewed December 2025 ASICS flagship on North 3F featuring bright white terrazzo flooring, an indoor dark-grey running test lane with oak fitting benches, giant backlit ceiling lightboxes, and mirrored steel piers.',
)

n.pin(
  GFO_NORTH_3F_Y,
  -22.5,
  -168.0,
  'gfoNorth3fBornelund',
  'mall',
  '博乐宝 游乐世界 / KID-O-KID 北馆 3F',
  'Bornelund Play World / KID-O-KID North 3F',
  'ボーネルンド あそびのせかい キドキド 北館 3F',
  '北馆三层西北端的亲子室内游乐与益智玩具旗舰空间，透过明亮彩色木框落地玻璃可一览球池穹顶与体感攀爬区。',
  'Family indoor playground and educational toy flagship at the northwest end of North 3F, with a bright glazed birch storefront revealing its dome ball-pit and soft-play climbing area.',
)

n.pin(
  GFO_NORTH_4F_Y,
  -21.0,
  -28.5,
  'gfoNorth4fCafeMuji',
  'mall',
  '无印良品 4F · Café&Meal MUJI 与 MUJI INFILL 0',
  'MUJI 4F · Cafe&Meal MUJI & MUJI INFILL 0',
  '無印良品 4F・Café&Meal MUJI・MUJI INFILL 0',
  '北馆四层步入式 Café&Meal MUJI 餐厅与 MUJI INFILL 0 住宅样板展示区：深李炭灰招牌、原木板入口墙、暖光熟食吧台与全尺度杉木框架住宅模型交相辉映。',
  'Walk-in fourth-floor MUJI culinary and housing showcase combining Cafe&Meal MUJI (deep plum-charcoal fascia, timber-plank entry wall, oak dining tables, illuminated deli showcase) with the timber-framed MUJI INFILL 0 model apartment.',
)

n.pin(
  GFO_NORTH_4F_Y,
  -29.5,
  -144.0,
  'gfoNorth4fTheater',
  'view',
  '知识剧场 北馆 4F（Knowledge Theater）',
  'Knowledge Theater North 4F',
  'ナレッジシアター 北館 4F',
  'Grand Front 北馆四层西北侧多功能演艺剧场门厅，设宽幅剧场灯箱门头、横纹暖木吸音墙、发光演出海报廊、玻璃剧场入口门与票务接待台。',
  'Multi-purpose performing arts theater foyer on North 4F northwest, welcoming visitors beneath a wide illuminated marquee with horizontal-ribbed warm acoustic timber walls, backlit showbill posters, glass hall doors, and ticket desk.',
)

n.pin(
  GFO_NORTH_4F_Y,
  -4.0,
  -118.0,
  'gfoNorth4fShimano',
  'mall',
  'SHIMANO SQUARE 骑行生活馆 北馆 4F',
  'SHIMANO SQUARE Cycling Lifestyle Cafe 4F',
  'SHIMANO SQUARE 北館 4F',
  '面向知识广场四层北回廊的禧玛诺骑行与户外生活概念馆，哑光深炭灰发光招牌下是通透玻璃暖木咖啡区与悬挂公路自行车展示。',
  'Shimano cycling and outdoor lifestyle cafe facing the North 4F Knowledge Plaza promenade, combining a dark-charcoal glowing fascia, floor-to-ceiling glazing, warm horizontal wood shelving, cafe seating, and suspended road bikes.',
)

n.pin(
  GFO_NORTH_5F_Y,
  -12.5,
  -73.0,
  'gfoNorth5fHdc',
  'mall',
  'HDC 大阪 居住设计中心 北馆 5F（C terrace）',
  'HDC Osaka Housing Design Center North 5F',
  'HDC大阪（ハウジング・デザイン・センター大阪）北館 5F',
  '横跨北馆五层中北部的大型家装与厨卫设计中心，以标志性青蓝马赛克柱面、暖橡木墙与莱姆绿休闲椅构筑 C terrace，并汇聚 JUST CURTAIN、Miratap、Toclas、Woodone 与 Takara Standard。',
  'Housing Design Center Osaka spanning central and north 5F beside the honey-oak and vermilion-trimmed Knowledge Plaza atrium, anchored by C terrace (teal-blue glass mosaic pier, warm oak walls, lime chairs) plus JUST CURTAIN, Miratap, Toclas, Woodone, and Takara Standard.',
)

n.pin(
  GFO_NORTH_5F_Y,
  7.0,
  -36.0,
  'gfoNorth5fKojitusanso',
  'mall',
  '好日山庄 Grand Front 大阪店 北馆 5F',
  'Kojitusanso Mountaineering Flagship North 5F',
  '好日山荘 グランフロント大阪店 北館 5F',
  '1924 年创立的老牌登山户外旗舰店，哑光黑门头配白色书法「好日山荘 since 1924」，店内设白桦木洞洞板装备展示墙与室内灰色碎石登山靴试走坡道。',
  'Flagship Japanese mountaineering outfitter established in 1924 on North 5F southeast, distinguished by its matte-black calligraphy fascia, birch pegboard gear wall, and indoor grey-gravel boot-testing trail ramp.',
)

n.pin(
  GFO_NORTH_5F_Y,
  -2.5,
  -31.0,
  'gfoNorth5fShimamura',
  'mall',
  '岛村乐器 古典音乐沙龙（施坦威旗舰）北馆 5F',
  'Shimamura Music Classical Salon (Steinway) North 5F',
  '島村楽器 グランフロント大阪店 クラシック 北館 5F',
  '北馆五层西南侧古典乐器与钢琴旗舰沙龙，以温润木格栅吸音空间环绕玻璃音乐会三角钢琴展示台（乌木施坦威三角钢琴）及小提琴管乐陈列壁橱。',
  'Classical music flagship and Steinway salon on North 5F southwest, pairing warm acoustic wood-slat walls with a glazed recital stage showcasing an ebony concert grand piano alongside illuminated violin and wind instrument vitrines.',
)

// ----------------------------------------------------------------------------
// 9. Pedestrian Crowd Lanes (100% Clear of Voids, Escalators, Lifts, Columns & Fixtures)
// ----------------------------------------------------------------------------

// 3F Lanes
n.lane(12, 0.5, -72.0, 0.5, -8.0, 10) // Central N-S Sozo spine between MUJI/ASICS & Kashiwa/mineo
n.lane(12, -35.0, -73.0, 11.5, -73.0, 9) // Knowledge Plaza South Promenade (clear of drum columns & lifts)
n.lane(12, -32.0, -110.0, -32.0, -82.0, 6) // Knowledge Plaza West Promenade (east of esc3to4, west of atrium)
n.lane(12, 16.5, -110.0, 16.5, -80.0, 6) // Knowledge Plaza East Promenade (between lift & esc2to3)
n.lane(12, -35.0, -116.5, 22.0, -116.5, 9) // Knowledge Plaza North Promenade
n.lane(12, -19.5, -176.0, -19.5, -118.0, 7) // NW Cultural & Bornelund Gallery
n.lane(12, -16.0, -24.5, -34.0, -24.5, 5) // Inside MUJI 3F main aisle toward MUJI Coffee

// 4F Lanes
n.lane(15, 0.5, -72.0, 0.5, -8.0, 10) // Central N-S gallery between MUJI 4F & Daikin/HIDA
n.lane(15, -35.0, -73.0, 11.5, -73.0, 9) // Knowledge Plaza 4F South Promenade
n.lane(15, -32.0, -110.0, -32.0, -82.0, 6) // Knowledge Plaza 4F West Promenade
n.lane(15, 16.5, -110.0, 16.5, -80.0, 6) // Knowledge Plaza 4F East Promenade
n.lane(15, -35.0, -116.5, 22.0, -116.5, 9) // Knowledge Plaza 4F North Promenade (SHIMANO SQUARE front!)
n.lane(15, -24.0, -148.0, -24.0, -118.0, 7) // NW Knowledge Theater approach promenade
n.lane(15, -28.0, -36.0, -28.0, -20.0, 4) // Inside Café&Meal MUJI browsing aisle

// 5F Lanes
n.lane(18, 0.5, -72.0, 0.5, -12.0, 10) // Central N-S gallery between Shimamura/HDC & Kojitusanso
n.lane(18, -35.0, -73.5, 11.5, -73.5, 9) // Knowledge Plaza 5F South Promenade (C terrace & vermilion trim!)
n.lane(18, -32.0, -110.0, -32.0, -82.0, 6) // Knowledge Plaza 5F West Promenade (clear of future 5F->6F bank)
n.lane(18, 16.5, -110.0, 16.5, -80.0, 6) // Knowledge Plaza 5F East Promenade
n.lane(18, -24.5, -116.5, 22.0, -116.5, 9) // Knowledge Plaza 5F North Promenade (JUST CURTAIN / Woodone)
n.lane(18, -24.0, -148.0, -24.0, -116.5, 6) // NW HDC Miratap Gallery (between Takara & JUST CURTAIN)

// ----------------------------------------------------------------------------
// 10. Recessed Behind-Counter Staff (Strictly Inside Colliders!) & Meeting Points
// ----------------------------------------------------------------------------

function spawnAt(y: GfoNorthMidFloorY, u: number, v: number, localYaw: number): Spawn {
  const [x, z] = northToWorld(u, v)
  return { x, y, z, yaw: northWing.yaw + localYaw }
}

export const gfoNorthMidStaff: readonly GfoNorthMidStaffSpec[] = [
  // 3F MUJI Coffee roastery baristas (inside gn3_muji_coffee [-42.4,-38.0] x [-29.8,-19.2])
  { ...spawnAt(12, -40.2, -22.5, halfPi), role: 'food' },
  { ...spawnAt(12, -40.2, -26.8, halfPi), role: 'food' },
  // 3F ASICS Running Lab specialist (inside gn3_asics_counter [-23.4,-18.6] x [-54.5,-52.3])
  { ...spawnAt(12, -21.0, -53.4, pi), role: 'retail' },
  // 3F Bornelund play leader (inside gn3_bornelund [-46.5,-26.0] x [-185,-152])
  { ...spawnAt(12, -27.8, -168.0, halfPi), role: 'retail' },
  // 4F Café&Meal MUJI deli chefs/servers (inside gn4_cafemuji_deli [-43.6,-39.2] x [-35.8,-22.2])
  { ...spawnAt(15, -41.4, -26.5, halfPi), role: 'food' },
  { ...spawnAt(15, -41.4, -31.5, halfPi), role: 'food' },
  // 4F Knowledge Theater ticket receptionist (inside gn4_theater_desk [-22.9,-18.1] x [-154.4,-152.0])
  { ...spawnAt(15, -20.5, -153.2, 0), role: 'retail' },
  // 4F SHIMANO SQUARE cycling café barista (inside gn4_shimano_counter [-16.4,-10.0] x [-132.9,-130.3])
  { ...spawnAt(15, -13.2, -131.6, 0), role: 'food' },
  // 5F HDC大阪 C terrace concierge (inside gn5_hdc_desk [-13.4,-9.6] x [-62.25,-60.15])
  { ...spawnAt(18, -11.5, -61.2, pi), role: 'retail' },
  // 5F 好日山荘 mountaineering gear specialist (inside gn5_koji_counter [22.5,26.3] x [-49.8,-41.2])
  { ...spawnAt(18, 24.4, -45.5, -halfPi), role: 'retail' },
  // 5F 島村楽器 classical salon concierge (inside gn5_shima_counter [-40.9,-36.7] x [-35.4,-26.6])
  { ...spawnAt(18, -38.8, -31.0, halfPi), role: 'retail' },
] as const

export const gfoNorthMidMeetingPoints: readonly Spawn[] = [
  spawnAt(12, -2.5, -26.0, -halfPi), // 3F MUJI portal
  spawnAt(12, -4.0, -60.5, -halfPi), // 3F ASICS running lane entrance
  spawnAt(12, -25.0, -116.5, -2.35), // 3F The Lab. helical pavilion view
  spawnAt(12, -21.0, -168.0, -halfPi), // 3F Bornelund KID-O-KID gallery
  spawnAt(15, -19.5, -28.5, -halfPi), // 4F Café&Meal MUJI & INFILL 0 hub
  spawnAt(15, -4.0, -116.5, pi), // 4F SHIMANO SQUARE north atrium promenade
  spawnAt(15, -29.5, -142.5, pi), // 4F Knowledge Theater marquee foyer
  spawnAt(18, -12.5, -73.8, 0), // 5F HDC大阪 C terrace & vermilion atrium rim
  spawnAt(18, 6.5, -36.0, halfPi), // 5F 好日山荘 flagship & gravel boot trail
  spawnAt(18, -2.5, -31.0, -halfPi), // 5F 島村楽器 Steinway classical salon
] as const

// ----------------------------------------------------------------------------
// 11. Camera Ceilings (World Coords — atriumEdge Void OPEN on ALL 3F–5F!)
// ----------------------------------------------------------------------------

const NORTH_UPPER_WORLD: Point[] = ringToWorld(NORTH_UPPER_RING)
const ATRIUM_VOID_WORLD: Point[] = ringToWorld(atriumEdge)

export const gfoNorthMidCameraCeilings: readonly GfoNorthMidCameraCeiling[] = [
  {
    id: 'gfoNorth3fCeiling',
    y: GFO_NORTH_3F_Y,
    clear: GFO_NORTH_MID_CEILINGS[3].cameraClear,
    top: GFO_NORTH_MID_CEILINGS[3].cameraTop,
    outline: NORTH_UPPER_WORLD,
    holes: [ATRIUM_VOID_WORLD],
    ramps: gfoNorth3fEscalatorRamps,
  },
  {
    id: 'gfoNorth4fCeiling',
    y: GFO_NORTH_4F_Y,
    clear: GFO_NORTH_MID_CEILINGS[4].cameraClear,
    top: GFO_NORTH_MID_CEILINGS[4].cameraTop,
    outline: NORTH_UPPER_WORLD,
    holes: [ATRIUM_VOID_WORLD],
    ramps: gfoNorth4fEscalatorRamps,
  },
  {
    id: 'gfoNorth5fCeiling',
    y: GFO_NORTH_5F_Y,
    clear: GFO_NORTH_MID_CEILINGS[5].cameraClear,
    top: GFO_NORTH_MID_CEILINGS[5].cameraTop,
    outline: NORTH_UPPER_WORLD,
    holes: [ATRIUM_VOID_WORLD],
    ramps: [],
  },
] as const

// ----------------------------------------------------------------------------
// 12. Ten Curated 4K Survey Spots (Ready for Phase 3 Integrator -> surveySpots.ts)
// ----------------------------------------------------------------------------

function spotAt(
  name: string,
  y: GfoNorthMidFloorY,
  u: number,
  v: number,
  tu: number,
  tv: number,
  pitch: number,
  d: number,
): SurveySpot {
  const [x, z] = northToWorld(u, v)
  const [tx, tz] = northToWorld(tu, tv)
  return [name, Number(x.toFixed(2)), y, Number(z.toFixed(2)), Number(tx.toFixed(2)), Number(tz.toFixed(2)), pitch, d]
}

export const gfoNorthMidSurveySpots: readonly SurveySpot[] = [
  spotAt('gfo-north-3f-muji', 12, 1.5, -26.0, -28.0, -26.0, -0.02, 3.0),
  spotAt('gfo-north-3f-asics', 12, -1.5, -60.5, -20.0, -60.5, -0.02, 2.8),
  spotAt('gfo-north-3f-thelab', 12, -24.2, -117.2, -37.8, -124.2, -0.02, 2.6),
  spotAt('gfo-north-3f-bornelund', 12, -18.5, -168.0, -36.0, -168.0, -0.02, 2.8),
  spotAt('gfo-north-4f-cafemeal-muji', 15, -18.5, -29.3, -41.0, -29.3, -0.02, 2.6),
  spotAt('gfo-north-4f-shimano', 15, -4.0, -116.8, -4.0, -130.5, -0.02, 2.6),
  spotAt('gfo-north-4f-theater', 15, -29.5, -140.5, -29.5, -158.0, -0.02, 2.8),
  spotAt('gfo-north-5f-hdc', 18, -2.5, -73.0, -16.5, -62.0, -0.02, 2.8),
  spotAt('gfo-north-5f-kojitusanso', 18, 4.0, -36.0, 22.0, -36.0, -0.02, 2.8),
  spotAt('gfo-north-5f-shimamura', 18, 1.0, -31.0, -22.0, -31.0, -0.02, 2.8),
] as const

// Canonical aliases matching OSC / GFO South district layout conventions
export const gfoNorthMidAreas: readonly Area[] = gfoNorthMidPlan.areas
export const gfoNorthMidObstacles: readonly Rect[] = gfoNorthMidPlan.fixtures
export const gfoNorthMidRamps: readonly Ramp[] = gfoNorthMidPlan.ramps
export const gfoNorthMidLanes: readonly Lane[] = gfoNorthMidPlan.lanes
export const gfoNorthMidPlaces: readonly Place[] = gfoNorthMidPlan.pins
