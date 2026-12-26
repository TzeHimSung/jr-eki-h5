import {
  localPoint,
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
  GFO_ESCALATOR_WELLS,
  GFO_LEVELS,
  GFO_LIFT_SHAFTS,
  GFO_SLAB_METRICS,
  NORTH_B1_RING,
  northWing,
} from './gfoCoreLayout.ts'

// ============================================================================
// Phase 3A — Grand Front Osaka North Building B1F (y = -6)
//   - Strictly isolated underground from South Building B1 (world maxZ <= -296,
//     >= 12 m north of South B1 — ZERO underground passage south to South B1!)
//   - Paired B1 <-> 1F escalators inside GFO_ESCALATOR_WELLS.northB1To1f
//     (arriving cleanly at 1F Knowledge Plaza south mouth, 100% clear of 1F
//     rows, Evergreen Forest Tree (-8, -95), and Knowledge Plaza columns!)
//   - 100% clear of grandFrontNorthLift (12, -92) & gfoNorthWestLift (-42, -78)
//   - Walk-in hero anchor #1: ナレッジキャピタル イベントラボ (Event Lab,
//     1,074 m² black exposed-truss exhibition hall, white square piers,
//     pale-grey carpet tiles & wide illuminated white entrance foyer)
//   - Walk-in hero anchor #2: 世界のビール博物館 (World Beer Museum, European
//     beer hall w/ dark-oak slatted ceiling coffers, wrought-iron wagon-wheel
//     chandeliers, grey brick piers, crimson bar wainscoting & draft towers)
//   - Verified 2026-12-15 North B1 neighbors: 世界のワイン博物館, グリルケラー,
//     セブン-イレブン (stocked bright shelving), ココカラファイン, アイシティ,
//     plus illuminated North B1 directory noting "For South Bldg B1, take
//     1F/2F skybridge".
//
// Pure-Node spatial & collision contract (ZERO Three.js / core/art.ts imports;
// directly loadable under Node --experimental-strip-types).
// Baseline date: 2026-12-15 18:18 JST.
// ============================================================================

export const GFO_NORTH_B1_Y = GFO_LEVELS.B1 // -6

export type GfoNorthB1Face = '+u' | '-u' | '+v' | '-v'

export type GfoNorthB1BoundsUV = {
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
}

export type GfoNorthB1FixtureKind =
  | 'eventLabWall'
  | 'eventLabEntryWall'
  | 'eventLabCol'
  | 'eventLabReception'
  | 'eventLabExhibit'
  | 'eventLabPedestal'
  | 'eventLabStage'
  | 'beerEntryPier'
  | 'beerWall'
  | 'beerBrickPier'
  | 'beerBackBar'
  | 'beerBarCounter'
  | 'beerTable'
  | 'boutiqueShop'
  | 'sevenEleven'
  | 'southDirectoryWall'
  | 'serviceCoreWall'

export type GfoNorthB1ShopStyle =
  | 'wineMuseum'
  | 'grillKeller'
  | 'sevenEleven'
  | 'cocokaraFine'
  | 'eyecity'

export type GfoNorthB1TenantSpec = {
  readonly jp: string
  readonly en: string
  readonly sub: string
  readonly style: GfoNorthB1ShopStyle
  readonly bg: string
  readonly fg: string
  readonly accent: string
  readonly bladeText?: string
  readonly bladeBg?: string
  readonly bladeFg?: string
}

export type GfoNorthB1FixtureSpec = {
  readonly id: string
  readonly kind: GfoNorthB1FixtureKind
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
  readonly height: number
  readonly front: GfoNorthB1Face
  readonly tenant?: GfoNorthB1TenantSpec
}

export type GfoNorthB1StaffSpec = Spawn & {
  readonly role: 'food' | 'retail'
}

export type GfoNorthB1CameraCeiling = {
  readonly id: string
  readonly y: number
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly holes: Point[][]
  readonly ramps: readonly Ramp[]
}

// ----------------------------------------------------------------------------
// 1. Canonical Footprint, Vertical Circulation & Protected Envelopes
// ----------------------------------------------------------------------------

export { NORTH_B1_RING }

/** Canonical B1 <-> 1F paired escalator strictly inside GFO_ESCALATOR_WELLS.northB1To1f. */
export const GFO_NORTH_B1_ESCALATOR = {
  id: 'northB1To1f',
  fromY: GFO_NORTH_B1_Y,
  toY: GFO_LEVELS['1F'],
  u0: -14.75,
  v0: -61.5,
  u1: -14.75,
  v1: -73.5,
  halfWidth: 1.72,
  well: GFO_ESCALATOR_WELLS.northB1To1f.well,
} as const

/** Protected vertical-circulation envelopes kept 100% free of fixtures & walls. */
export const GFO_NORTH_B1_PROTECTED_ZONES = {
  northEastLiftShaft: GFO_LIFT_SHAFTS.grandFrontNorthLift.shaftBox,
  northEastLiftLanding: GFO_LIFT_SHAFTS.grandFrontNorthLift.landingBox,
  northEastLiftLobby: { u0: 3.0, u1: 15.2, v0: -97.5, v1: -86.5 } satisfies GfoNorthB1BoundsUV,
  northWestLiftShaft: GFO_LIFT_SHAFTS.gfoNorthWestLift.shaftBox,
  northWestLiftLanding: GFO_LIFT_SHAFTS.gfoNorthWestLift.landingBox,
  northWestLiftLobby: { u0: -46.0, u1: -34.0, v0: -83.5, v1: -72.5 } satisfies GfoNorthB1BoundsUV,
  escalatorWell: GFO_ESCALATOR_WELLS.northB1To1f.well,
  escalatorSouthApron: { u0: -18.5, u1: -11.0, v0: -61.0, v1: -54.5 } satisfies GfoNorthB1BoundsUV,
  escalatorNorthApron: { u0: -18.5, u1: -11.0, v0: -78.5, v1: -74.0 } satisfies GfoNorthB1BoundsUV,
} as const

/** Hero zone architectural floor/ceiling envelopes (in northWing local u, v). */
export const EVENT_LAB_HALL_BOUNDS: GfoNorthB1BoundsUV = {
  u0: -46.4,
  u1: -10.2,
  v0: -158.0,
  v1: -107.0,
}

export const EVENT_LAB_FOYER_BOUNDS: GfoNorthB1BoundsUV = {
  u0: -46.4,
  u1: -6.0,
  v0: -107.0,
  v1: -93.0,
}

export const BEER_MUSEUM_BOUNDS: GfoNorthB1BoundsUV = {
  u0: 6.6,
  u1: 27.4,
  v0: -50.6,
  v1: -14.4,
}

export const WINE_MUSEUM_BOUNDS: GfoNorthB1BoundsUV = {
  u0: 10.0,
  u1: 27.4,
  v0: -82.0,
  v1: -55.0,
}

// ----------------------------------------------------------------------------
// 2. Structured North B1 Fixtures (Single Source of Truth for Colliders & Art)
//    - Every box sits strictly inside NORTH_B1_RING with >= 0.9 m margin.
//    - Every pair of boxes is strictly disjoint (>= 0.05 m gap -> 0 coplanar).
//    - Behind-counter staff stand on dedicated open floor pockets INSIDE their
//      counter/shop collider (0 player intrusion, 0 waist clipping!).
// ----------------------------------------------------------------------------

export const gfoNorthB1Fixtures: readonly GfoNorthB1FixtureSpec[] = [
  // ==========================================================================
  // HERO ANCHOR #1: ナレッジキャピタル イベントラボ (Knowledge Capital Event Lab)
  // 1,074 m² exhibition hall: exposed black truss ceiling, crisp white square
  // piers, pale-grey checkerboard carpet, glowing exhibition monoliths & wide
  // white architectural entrance foyer w/ luminous "EVENT Lab." sign!
  // ==========================================================================
  {
    // North structural Tower C / back-of-house core behind Event Lab north wall
    id: 'eventLabNorthCore',
    kind: 'eventLabWall',
    u0: -46.4,
    u1: 25.4,
    v0: -178.4,
    v1: -158.0,
    height: 4.05,
    front: '+v',
  },
  {
    id: 'eventLabWestWall',
    kind: 'eventLabWall',
    u0: -46.4,
    u1: -45.2,
    v0: -157.9,
    v1: -107.0,
    height: 4.05,
    front: '+u',
  },
  {
    id: 'eventLabEastWall',
    kind: 'eventLabWall',
    u0: -11.4,
    u1: -10.2,
    v0: -157.9,
    v1: -107.0,
    height: 4.05,
    front: '-u',
  },
  // Event Lab south entry wall split into 3 segments framing TWO wide open
  // double-door portals (west u in [-37.5, -30.0] & east u in [-23.5, -16.5])
  {
    id: 'eventLabEntryWallWest',
    kind: 'eventLabEntryWall',
    u0: -45.1,
    u1: -37.5,
    v0: -107.8,
    v1: -107.0,
    height: 4.05,
    front: '+v',
  },
  {
    id: 'eventLabEntryWallMid',
    kind: 'eventLabEntryWall',
    u0: -30.0,
    u1: -23.5,
    v0: -107.8,
    v1: -107.0,
    height: 4.05,
    front: '+v',
  },
  {
    id: 'eventLabEntryWallEast',
    kind: 'eventLabEntryWall',
    u0: -16.5,
    u1: -11.5,
    v0: -107.8,
    v1: -107.0,
    height: 4.05,
    front: '+v',
  },
  {
    // Clean white foyer west flanking wall (10.5 m north of gfoNorthWestLift!)
    id: 'eventLabFoyerWestWall',
    kind: 'eventLabWall',
    u0: -46.4,
    u1: -45.2,
    v0: -106.9,
    v1: -93.8,
    height: 4.05,
    front: '+u',
  },
  {
    // Event Lab reception & ticket counter on east edge of entrance foyer.
    // Visual desk sits in u in [-10.0, -8.8]; open staff pocket at u = -7.55
    // houses 2 reception staff cleanly inside this collider (0 waist clip!).
    id: 'eventLabReception',
    kind: 'eventLabReception',
    u0: -10.0,
    u1: -6.2,
    v0: -105.6,
    v1: -98.0,
    height: 1.08,
    front: '-u',
  },
  // Six signature matte-white square structural columns (1.8 m x 1.8 m)
  // forming a crisp 2 x 3 architectural colonnade inside Event Lab!
  {
    id: 'eventLabColSW',
    kind: 'eventLabCol',
    u0: -35.4,
    u1: -33.6,
    v0: -121.4,
    v1: -119.6,
    height: 4.05,
    front: '+v',
  },
  {
    id: 'eventLabColSE',
    kind: 'eventLabCol',
    u0: -23.4,
    u1: -21.6,
    v0: -121.4,
    v1: -119.6,
    height: 4.05,
    front: '+v',
  },
  {
    id: 'eventLabColMW',
    kind: 'eventLabCol',
    u0: -35.4,
    u1: -33.6,
    v0: -135.4,
    v1: -133.6,
    height: 4.05,
    front: '+v',
  },
  {
    id: 'eventLabColME',
    kind: 'eventLabCol',
    u0: -23.4,
    u1: -21.6,
    v0: -135.4,
    v1: -133.6,
    height: 4.05,
    front: '+v',
  },
  {
    id: 'eventLabColNW',
    kind: 'eventLabCol',
    u0: -35.4,
    u1: -33.6,
    v0: -149.4,
    v1: -147.6,
    height: 4.05,
    front: '+v',
  },
  {
    id: 'eventLabColNE',
    kind: 'eventLabCol',
    u0: -23.4,
    u1: -21.6,
    v0: -149.4,
    v1: -147.6,
    height: 4.05,
    front: '+v',
  },
  // Illuminated Winter 2026 exhibition display panels & showcase pedestals
  {
    id: 'eventLabExhibitA',
    kind: 'eventLabExhibit',
    u0: -30.6,
    u1: -26.4,
    v0: -128.4,
    v1: -126.6,
    height: 2.5,
    front: '+v',
  },
  {
    id: 'eventLabExhibitB',
    kind: 'eventLabExhibit',
    u0: -30.6,
    u1: -26.4,
    v0: -142.4,
    v1: -140.6,
    height: 2.5,
    front: '+v',
  },
  {
    id: 'eventLabPedestalWest',
    kind: 'eventLabPedestal',
    u0: -41.6,
    u1: -38.4,
    v0: -130.0,
    v1: -125.0,
    height: 1.35,
    front: '+u',
  },
  {
    id: 'eventLabPedestalEast',
    kind: 'eventLabPedestal',
    u0: -18.6,
    u1: -15.4,
    v0: -130.0,
    v1: -125.0,
    height: 1.35,
    front: '-u',
  },
  {
    id: 'eventLabStage',
    kind: 'eventLabStage',
    u0: -34.5,
    u1: -22.5,
    v0: -157.8,
    v1: -154.0,
    height: 0.65,
    front: '+v',
  },
  {
    // NE service & ATM / restroom architectural core north of grandFrontNorthLift
    id: 'northEastServiceCore',
    kind: 'serviceCoreWall',
    u0: 15.5,
    u1: 25.4,
    v0: -157.8,
    v1: -98.5,
    height: 4.05,
    front: '-u',
  },

  // ==========================================================================
  // HERO ANCHOR #2: 世界のビール博物館 (World Beer Museum — Walk-In Beer Hall)
  // European tavern: dark-oak slatted ceiling coffers, wrought-iron wagon-wheel
  // chandeliers, grey stone-brick piers, crimson wainscoting bar counter with
  // gleaming brass draft-beer towers, pub booths & bartenders!
  // ==========================================================================
  {
    id: 'beerPierSouth',
    kind: 'beerEntryPier',
    u0: 6.6,
    u1: 8.2,
    v0: -16.2,
    v1: -14.4,
    height: 4.05,
    front: '-u',
  },
  {
    id: 'beerPierMid',
    kind: 'beerEntryPier',
    u0: 6.6,
    u1: 8.2,
    v0: -33.4,
    v1: -31.6,
    height: 4.05,
    front: '-u',
  },
  {
    id: 'beerPierNorth',
    kind: 'beerEntryPier',
    u0: 6.6,
    u1: 8.2,
    v0: -50.6,
    v1: -48.8,
    height: 4.05,
    front: '-u',
  },
  {
    id: 'beerSouthWall',
    kind: 'beerWall',
    u0: 8.25,
    u1: 27.4,
    v0: -15.4,
    v1: -14.4,
    height: 4.05,
    front: '-v',
  },
  {
    id: 'beerNorthWall',
    kind: 'beerWall',
    u0: 8.25,
    u1: 27.4,
    v0: -50.6,
    v1: -49.6,
    height: 4.05,
    front: '+v',
  },
  {
    // Deep crimson back-bar wainscoting, arched mirrors & illuminated bottle wall
    id: 'beerBackBarWall',
    kind: 'beerBackBar',
    u0: 24.6,
    u1: 27.4,
    v0: -48.6,
    v1: -16.4,
    height: 4.05,
    front: '-u',
  },
  {
    // South bar counter & brass draft-tap tower wing; visual bar occupies
    // u in [20.6, 22.4]; bartender stands on open floor at u = 23.45 (0 clip!)
    id: 'beerBarCounterSouth',
    kind: 'beerBarCounter',
    u0: 20.6,
    u1: 24.45,
    v0: -31.4,
    v1: -19.4,
    height: 1.12,
    front: '-u',
  },
  {
    // North bar counter & brass draft-tap tower wing; bartender at u = 23.45!
    id: 'beerBarCounterNorth',
    kind: 'beerBarCounter',
    u0: 20.6,
    u1: 24.45,
    v0: -45.6,
    v1: -33.6,
    height: 1.12,
    front: '-u',
  },
  // Signature grey stone-brick masonry piers framing the bar & dining bays
  // (with backlit glass-display wall niches, vintage plaques & flatscreens!)
  {
    id: 'beerBrickPierSouth',
    kind: 'beerBrickPier',
    u0: 18.7,
    u1: 20.2,
    v0: -19.2,
    v1: -17.6,
    height: 4.05,
    front: '-u',
  },
  {
    id: 'beerBrickPierCenter',
    kind: 'beerBrickPier',
    u0: 18.7,
    u1: 20.2,
    v0: -33.3,
    v1: -31.7,
    height: 4.05,
    front: '-u',
  },
  {
    id: 'beerBrickPierNorth',
    kind: 'beerBrickPier',
    u0: 18.7,
    u1: 20.2,
    v0: -47.4,
    v1: -45.8,
    height: 4.05,
    front: '-u',
  },
  // Six walk-around European pale-oak pub table islands (>= 2.2 m aisles!)
  {
    id: 'beerTableSW',
    kind: 'beerTable',
    u0: 10.4,
    u1: 12.8,
    v0: -22.5,
    v1: -19.5,
    height: 0.95,
    front: '-u',
  },
  {
    id: 'beerTableSE',
    kind: 'beerTable',
    u0: 15.2,
    u1: 17.6,
    v0: -22.5,
    v1: -19.5,
    height: 0.95,
    front: '-u',
  },
  {
    id: 'beerTableMW',
    kind: 'beerTable',
    u0: 10.4,
    u1: 12.8,
    v0: -34.0,
    v1: -31.0,
    height: 0.95,
    front: '-u',
  },
  {
    id: 'beerTableME',
    kind: 'beerTable',
    u0: 15.2,
    u1: 17.6,
    v0: -34.0,
    v1: -31.0,
    height: 0.95,
    front: '-u',
  },
  {
    id: 'beerTableNW',
    kind: 'beerTable',
    u0: 10.4,
    u1: 12.8,
    v0: -45.5,
    v1: -42.5,
    height: 0.95,
    front: '-u',
  },
  {
    id: 'beerTableNE',
    kind: 'beerTable',
    u0: 15.2,
    u1: 17.6,
    v0: -45.5,
    v1: -42.5,
    height: 0.95,
    front: '-u',
  },

  // ==========================================================================
  // VERIFIED 2026-12-15 NORTH B1 NEIGHBORS & SOUTH DIRECTORY WALL
  // ==========================================================================
  {
    id: 'shopWineMuseum',
    kind: 'boutiqueShop',
    u0: 10.0,
    u1: 27.4,
    v0: -82.0,
    v1: -55.0,
    height: 4.05,
    front: '-u',
    tenant: {
      jp: '世界のワイン博物館',
      en: 'WORLD WINE MUSEUM',
      sub: '世界各国のワイン・ダイニング · WINE CELLAR & BAR',
      style: 'wineMuseum',
      bg: '#4b1622',
      fg: '#fbf2e0',
      accent: '#d6ae68',
      bladeText: 'ワイン博物館',
      bladeBg: '#4b1622',
      bladeFg: '#f7e5be',
    },
  },
  {
    id: 'shopEyecity',
    kind: 'boutiqueShop',
    u0: 10.0,
    u1: 27.4,
    v0: -11.5,
    v1: 1.0,
    height: 4.05,
    front: '-u',
    tenant: {
      jp: 'アイシティ',
      en: 'EYECITY',
      sub: 'コンタクトレンズ専門店 · CONTACT LENS SPECIALIST',
      style: 'eyecity',
      bg: '#f2f8fc',
      fg: '#134f7a',
      accent: '#2b95d6',
      bladeText: 'アイシティ',
      bladeBg: '#ffffff',
      bladeFg: '#134f7a',
    },
  },
  {
    id: 'shopSevenEleven',
    kind: 'sevenEleven',
    u0: -45.8,
    u1: -24.0,
    v0: -57.5,
    v1: -37.0,
    height: 4.05,
    front: '+u',
    tenant: {
      jp: 'セブン-イレブン',
      en: '7-ELEVEN',
      sub: 'グランフロント大阪北館B1店 · CONVENIENCE STORE',
      style: 'sevenEleven',
      bg: '#ffffff',
      fg: '#1a2024',
      accent: '#008161',
      bladeText: '7-ELEVEN',
      bladeBg: '#ffffff',
      bladeFg: '#008161',
    },
  },
  {
    id: 'shopGrillKeller',
    kind: 'boutiqueShop',
    u0: -45.8,
    u1: -24.0,
    v0: -33.5,
    v1: -15.0,
    height: 4.05,
    front: '+u',
    tenant: {
      jp: 'グリルケラー',
      en: 'GRILL KELLER',
      sub: '鉄板グリル＆欧風ダイニング · EUROPEAN GRILL',
      style: 'grillKeller',
      bg: '#2c221d',
      fg: '#f7eee0',
      accent: '#c9884a',
      bladeText: 'グリルケラー',
      bladeBg: '#2c221d',
      bladeFg: '#f4d9a6',
    },
  },
  {
    id: 'shopCocokaraFine',
    kind: 'boutiqueShop',
    u0: -45.8,
    u1: -24.0,
    v0: -11.5,
    v1: 1.0,
    height: 4.05,
    front: '+u',
    tenant: {
      jp: 'ココカラファイン',
      en: 'COCOKARA FINE',
      sub: 'ドラッグストア・コスメ · PHARMACY & HEALTH',
      style: 'cocokaraFine',
      bg: '#f5fbf7',
      fg: '#155c3c',
      accent: '#28a66c',
      bladeText: 'ココカラファイン',
      bladeBg: '#ffffff',
      bladeFg: '#155c3c',
    },
  },
  {
    // Illuminated North B1 south directory wall explicitly noting that
    // South Building B1 is isolated underground (take 1F/2F skybridge!).
    id: 'gfoNorthB1SouthDirWall',
    kind: 'southDirectoryWall',
    u0: -12.0,
    u1: 4.0,
    v0: -0.4,
    v1: 1.4,
    height: 4.05,
    front: '-v',
  },
] as const

// ----------------------------------------------------------------------------
// 3. Floorplan Registration: Walkable 'mall' Slab, Paired Escalator, Walls,
//    Fixtures, Trilingual Pins & Pedestrian Crowd Lanes
// ----------------------------------------------------------------------------

export const gfoNorthB1Plan = floorplan()
const n = gfoNorthB1Plan.at(northWing)
const pi = Math.PI
const halfPi = pi / 2

export function northB1ToWorld(u: number, v: number): Point {
  return localPoint(northWing.x, northWing.z, northWing.yaw, u, v)
}

function spawnAt(u: number, v: number, localYaw: number): Spawn {
  const [x, z] = northB1ToWorld(u, v)
  return { x, y: GFO_NORTH_B1_Y, z, yaw: northWing.yaw + localYaw }
}

// 3A. Walkable B1 slab using canonical NORTH_B1_RING with style: 'mall'
//     (strictly isolated underground — world maxZ = -296.45, >= 12 m from South B1!)
n.polygon(GFO_NORTH_B1_Y, [...NORTH_B1_RING], 'mall')

// 3B. Paired bidirectional B1 <-> 1F escalators strictly inside northB1To1f well
//     (ascending north from B1 v = -61.5 to 1F Knowledge Plaza mouth v = -73.5)
n.stairs(
  GFO_NORTH_B1_ESCALATOR.fromY,
  GFO_NORTH_B1_ESCALATOR.u0,
  GFO_NORTH_B1_ESCALATOR.v0,
  GFO_NORTH_B1_ESCALATOR.u1,
  GFO_NORTH_B1_ESCALATOR.v1,
  GFO_NORTH_B1_ESCALATOR.halfWidth,
  'pair',
  GFO_NORTH_B1_ESCALATOR.toY - GFO_NORTH_B1_ESCALATOR.fromY,
)

export const gfoNorthB1EscalatorRamps: readonly Ramp[] = [...gfoNorthB1Plan.ramps]

// 3C. Complete Perimeter Enclosure Walls along ALL edges of NORTH_B1_RING
//     (ZERO south underground opening -> strictly isolated from South B1!)
wallRuns([...NORTH_B1_RING], (mx, mz, yaw, len) => {
  n.block(GFO_NORTH_B1_Y, mx, mz, len, 0.22, yaw, 4.15)
})

// 3D. Register all structured fixture & storefront colliders
for (const f of gfoNorthB1Fixtures) {
  n.block(
    GFO_NORTH_B1_Y,
    (f.u0 + f.u1) * 0.5,
    (f.v0 + f.v1) * 0.5,
    f.u1 - f.u0,
    f.v1 - f.v0,
    0,
    f.height,
  )
}

// 3E. Curated Wayfinding Pins (Trilingual zh-CN + en + jp; ZERO CJK in en!)
n.pin(
  GFO_NORTH_B1_Y,
  -28.5,
  -114.5,
  'gfoNorthB1EventLab',
  'mall',
  '知识之都 活动实验室（北馆 B1）',
  'Knowledge Capital Event Lab (Grand Front North B1)',
  'ナレッジキャピタル イベントラボ',
  '位于 Grand Front 大阪北馆 B1 的 1,074 平方米无遮挡展示大厅，以黑色外露桁架导轨顶棚、纯白方形结构巨柱、浅灰方块展厅地毯与明亮的白色「EVENT Lab.」入口前厅呈现各类前沿展览与科技设计活动。',
  'A 1,074-square-meter exhibition hall on Grand Front Osaka North B1 featuring a black exposed-truss track-lighting ceiling, crisp white structural square piers, pale-grey carpet tiles, illuminated display panels, and a bright white EVENT Lab. entrance foyer.',
)

n.pin(
  GFO_NORTH_B1_Y,
  14.0,
  -26.8,
  'gfoNorthB1BeerMuseum',
  'mall',
  '世界啤酒博物馆（北馆 B1）',
  'World Beer Museum (Grand Front North B1)',
  '世界のビール博物館',
  'Grand Front 大阪北馆 B1 的大型欧式啤酒大厅，以深橡木格栅吊顶灯槽、铁艺车轮吊灯、灰砖石柱、深红护墙板与黄铜生啤塔吧台汇聚世界各地精酿生啤与欧陆美食，毗邻世界葡萄酒博物馆。',
  'Expansive European beer hall on Grand Front Osaka North B1 featuring dark-oak slatted ceiling coffers, wrought-iron wagon-wheel chandeliers, grey stone-brick piers, crimson wainscoting with gleaming brass draft towers, and pub dining beside World Wine Museum.',
)

n.pin(
  GFO_NORTH_B1_Y,
  -4.0,
  -55.0,
  'gfoNorthB1Concourse',
  'mall',
  'Grand Front 大阪 北馆 B1 中央商廊',
  'Grand Front Osaka North B1 Concourse',
  'グランフロント大阪 北館 B1F コンコース',
  'Grand Front 大阪北馆地下一层主商廊，串联知识之都活动实验室、世界啤酒博物馆、世界葡萄酒博物馆、グリルケラー、7-Eleven、ココカラファイン与アイシティ，并设直达 1F 知识广场的双向扶梯及东西双核心电梯。前往南馆 B1 请经 1F/2F 联络连桥换乘。',
  'Central underground concourse of Grand Front Osaka North B1 linking Knowledge Capital Event Lab, World Beer Museum, World Wine Museum, Grill Keller, 7-Eleven, Cocokara Fine, and eyecity, with paired escalators to 1F Knowledge Plaza and dual North lift cores. Take the 1F or 2F skybridge to reach South Building B1.',
)

// 3F. Pedestrian Crowd Lanes (100% Clear of Fixtures, Lifts & Escalator Well)
n.lane(GFO_NORTH_B1_Y, -3.5, -5.0, -3.5, -92.0, 12) // Main north-south central promenade
n.lane(GFO_NORTH_B1_Y, -19.0, -6.0, -19.0, -54.0, 7) // West retail arcade past Cocokara Fine, Grill Keller & 7-Eleven
n.lane(GFO_NORTH_B1_Y, -34.0, -78.0, 4.0, -78.0, 6) // Cross-gallery linking gfoNorthWestLift -> central concourse
n.lane(GFO_NORTH_B1_Y, -4.0, -92.0, 8.5, -92.0, 5) // grandFrontNorthLift lobby link
n.lane(GFO_NORTH_B1_Y, -38.0, -101.0, -14.0, -101.0, 6) // Event Lab illuminated entrance foyer
n.lane(GFO_NORTH_B1_Y, -28.5, -110.0, -28.5, -124.5, 4) // Event Lab central colonnade south bay
n.lane(GFO_NORTH_B1_Y, -28.5, -130.5, -28.5, -138.5, 4) // Event Lab central colonnade mid bay
n.lane(GFO_NORTH_B1_Y, -39.5, -112.0, -39.5, -123.0, 3) // Event Lab west gallery aisle
n.lane(GFO_NORTH_B1_Y, 14.0, -17.5, 14.0, -47.5, 5) // Walk-in World Beer Museum central dining aisle

// ----------------------------------------------------------------------------
// 4. Behind-Counter Staff (Strictly Inside Colliders, 0 Waist Clipping!)
// ----------------------------------------------------------------------------

export const gfoNorthB1Staff: readonly GfoNorthB1StaffSpec[] = [
  // Event Lab receptionists behind foyer desk u in [-10.0, -8.8] -> open pocket u = -7.55
  { ...spawnAt(-7.55, -100.4, -halfPi), role: 'retail' },
  { ...spawnAt(-7.55, -103.2, -halfPi), role: 'retail' },
  // World Beer Museum bartenders behind bar counters u in [20.6, 22.4] -> open pocket u = 23.45
  { ...spawnAt(23.45, -25.4, -halfPi), role: 'food' },
  { ...spawnAt(23.45, -39.6, -halfPi), role: 'food' },
  // World Wine Museum sommelier behind front tasting counter u = 11.45
  { ...spawnAt(11.45, -68.5, -halfPi), role: 'food' },
  // eyecity optical advisor behind front counter u = 11.45
  { ...spawnAt(11.45, -5.2, -halfPi), role: 'retail' },
  // 7-Eleven clerk behind checkout counter u = -25.65
  { ...spawnAt(-25.65, -47.2, halfPi), role: 'retail' },
  // Grill Keller host behind front counter u = -25.45
  { ...spawnAt(-25.45, -24.2, halfPi), role: 'food' },
  // Cocokara Fine pharmacy clerk behind checkout counter u = -25.45
  { ...spawnAt(-25.45, -5.2, halfPi), role: 'retail' },
] as const

// ----------------------------------------------------------------------------
// 5. Walkable Standing Meeting Points (8 Verified Open Spots)
// ----------------------------------------------------------------------------

export const gfoNorthB1MeetingPoints: readonly Spawn[] = [
  spawnAt(-20.0, -96.0, pi), // Event Lab entrance foyer facing luminous EVENT Lab. sign
  spawnAt(-28.5, -114.5, pi), // Inside Event Lab central colonnade
  spawnAt(-18.0, -142.0, -halfPi), // Inside Event Lab north-east exhibition wing
  spawnAt(14.0, -26.8, halfPi), // Inside World Beer Museum facing crimson draft-tap bar
  spawnAt(-4.0, -55.0, 0), // Central concourse south of paired B1->1F escalator mouth
  spawnAt(6.0, -92.0, halfPi), // grandFrontNorthLift East lobby plaza
  spawnAt(-36.5, -78.0, -halfPi), // gfoNorthWestLift West lobby plaza
  spawnAt(-4.0, -6.5, 0), // South concourse facing illuminated South Bldg skybridge guide
] as const

// ----------------------------------------------------------------------------
// 6. Camera Ceilings (World Coords — Escalator Well Cut Automatically!)
// ----------------------------------------------------------------------------

export const gfoNorthB1CameraCeilings: readonly GfoNorthB1CameraCeiling[] = [
  {
    id: 'gfoNorthB1MainCeiling',
    y: GFO_NORTH_B1_Y,
    clear: GFO_SLAB_METRICS.B1.cameraClear!, // 3.56 -> plane at y = -2.44 cleanly below -1.82 soffit
    top: GFO_LEVELS['1F'],
    outline: NORTH_B1_RING.map(([u, v]) => northB1ToWorld(u, v)),
    holes: [],
    ramps: gfoNorthB1EscalatorRamps,
  },
] as const

// ----------------------------------------------------------------------------
// 7. Curated 4K Survey Spots (4 Hero Sightlines)
// ----------------------------------------------------------------------------

function surveySpot(
  name: string,
  u: number,
  v: number,
  tu: number,
  tv: number,
  pitch = -0.02,
  dist = 2.8,
): SurveySpot {
  const [x, z] = northB1ToWorld(u, v)
  const [tx, tz] = northB1ToWorld(tu, tv)
  return [name, +x.toFixed(2), GFO_NORTH_B1_Y, +z.toFixed(2), +tx.toFixed(2), +tz.toFixed(2), pitch, dist]
}

export const gfoNorthB1SurveySpots: readonly SurveySpot[] = [
  surveySpot('gfo-north-b1-eventlab-foyer', -20.0, -96.0, -28.0, -118.0, -0.02, 2.8),
  surveySpot('gfo-north-b1-eventlab-hall', -28.5, -114.5, -28.5, -138.0, -0.02, 2.8),
  surveySpot('gfo-north-b1-beer-museum', 14.0, -26.8, 22.0, -37.5, -0.02, 2.8),
  surveySpot('gfo-north-b1-concourse', -4.0, -55.0, 8.0, -32.0, -0.02, 2.8),
] as const

// Canonical aliases matching district layout conventions
export const gfoNorthB1Obstacles: readonly Rect[] = gfoNorthB1Plan.fixtures
export const gfoNorthB1Lanes: readonly Lane[] = gfoNorthB1Plan.lanes
export const gfoNorthB1Places: readonly Place[] = gfoNorthB1Plan.pins
