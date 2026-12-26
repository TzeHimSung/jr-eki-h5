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
  SOUTH_B1_CELLAR_PORTAL,
  SOUTH_B1_RING,
  southWing,
} from './gfoCoreLayout.ts'

// ============================================================================
// Phase 1A — Grand Front Osaka South Building B1F (y = -6)
//   - Seamless Umekita Cellar <-> South B1 direct underground connection
//   - Paired B1 <-> 1F escalators inside GFO_ESCALATOR_WELLS.southB1To1f
//   - Walk-in hero flagship #1: りくろーおじさんの店 / 陸カフェfika (2026-09-24)
//   - Walk-in hero flagship #2: KEYUCA グランフロント大阪店 (312-tsubo flagship)
//   - Verified 2026-12-15 South B1 retail & dining: 堀内果実園, パティスリー
//     GIN NO MORI, 治一郎, fiveran osaka coffee BASE, マルモキッチン, 郵便局・ATM
//     (Excludes closed Panasonic Center Osaka & post-12/15 ブコ・ディ・ムーロ)
//   - Strictly isolated from Grand Front North B1 (world z >= -285)
//   - 100% clear of grandFrontSouthLift (-33, -68) & gfoSouthEastLift (8.2, -70)
//
// Pure-Node spatial & collision contract (ZERO Three.js / core/art.ts imports;
// directly loadable under Node --experimental-strip-types).
// Baseline date: 2026-12-15 18:18 JST.
// ============================================================================

export const GFO_SOUTH_B1_Y = GFO_LEVELS.B1 // -6

export type GfoSouthB1Face = '+u' | '-u' | '+v' | '-v'

export type GfoSouthB1BoundsUV = {
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
}

export type GfoSouthB1FixtureKind =
  | 'rikuroKitchen'
  | 'rikuroBakeCounter'
  | 'rikuroTreeTrunk'
  | 'rikuroEspressoBar'
  | 'rikuroCafeEastBack'
  | 'rikuroCafeEastBanquette'
  | 'rikuroCafeNorthBanquette'
  | 'rikuroTable'
  | 'rikuroEntryPier'
  | 'keyucaBackWall'
  | 'keyucaGlassWall'
  | 'keyucaVestibuleCol'
  | 'keyucaWoodCol'
  | 'keyucaLivingVignette'
  | 'keyucaDiningVignette'
  | 'keyucaApparelTable'
  | 'keyucaHomewareRack'
  | 'keyucaCheckout'
  | 'boutiqueShop'
  | 'postOffice'
  | 'northDirectoryWall'

export type GfoSouthB1BoutiqueStyle =
  | 'horiuchi'
  | 'ginNoMori'
  | 'jiichiro'
  | 'fiveran'
  | 'marumo'
  | 'postOffice'

export type GfoSouthB1TenantSpec = {
  readonly jp: string
  readonly en: string
  readonly sub: string
  readonly style: GfoSouthB1BoutiqueStyle
  readonly bg: string
  readonly fg: string
  readonly accent: string
  readonly bladeText?: string
  readonly bladeBg?: string
  readonly bladeFg?: string
}

export type GfoSouthB1FixtureSpec = {
  readonly id: string
  readonly kind: GfoSouthB1FixtureKind
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
  readonly height: number
  readonly front: GfoSouthB1Face
  readonly tenant?: GfoSouthB1TenantSpec
}

export type GfoSouthB1StaffSpec = Spawn & {
  readonly role: 'food' | 'retail'
}

export type GfoSouthB1CameraCeiling = {
  readonly id: string
  readonly y: number
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly holes: Point[][]
  readonly ramps: readonly Ramp[]
}

// ----------------------------------------------------------------------------
// 1. Canonical Footprint, Umekita Cellar Portal Seam & Protected Envelopes
// ----------------------------------------------------------------------------

export { SOUTH_B1_CELLAR_PORTAL, SOUTH_B1_RING }

/**
 * Interior architectural outline in southWing local (u, v), clipped cleanly
 * along Umekita Cellar's east boundary (-15.2, -7.0) -> (4.25, 6.44) -> (4.68, 10.5).
 * Used for South B1 floor tiles, ceiling soffit, non-portal perimeter walls, and
 * camera ceilings so there is zero double-floor or double-soffit overlap with
 * Umekita Cellar's subway slab while SOUTH_B1_RING overlaps cleanly for bake weld.
 */
export const SOUTH_B1_INTERIOR_RING: readonly Point[] = [
  [4.68, 10.5],
  [31.5, 10.5],
  [31.5, -28.0],
  [30.0, -52.0],
  [27.5, -54.0],
  [25.5, -104.0],
  [24.5, -107.5],
  [21.0, -110.0],
  [-47.0, -111.5],
  [-51.0, -110.5],
  [-53.0, -106.5],
  [-54.5, -99.0],
  [-54.5, -88.0],
  [-52.5, -73.0],
  [-50.5, -63.0],
  [-47.5, -54.0],
  [-45.0, -47.0],
  [-41.5, -40.0],
  [-34.5, -32.0],
  [-28.5, -24.0],
  [-21.0, -15.0],
  [-15.2, -7.0],
  [4.25, 6.44],
]

/** Edge indices on SOUTH_B1_INTERIOR_RING that open seamlessly into Umekita Cellar. */
export const SOUTH_B1_OPEN_PORTAL_EDGES: readonly number[] = [21, 22]

/** Canonical B1 <-> 1F paired escalator strictly inside GFO_ESCALATOR_WELLS.southB1To1f. */
export const GFO_SOUTH_B1_ESCALATOR = {
  id: 'southB1To1f',
  fromY: GFO_SOUTH_B1_Y,
  toY: GFO_LEVELS['1F'],
  u0: -10.2,
  v0: -57.5,
  u1: -10.2,
  v1: -45.5,
  halfWidth: 1.72,
  well: GFO_ESCALATOR_WELLS.southB1To1f.well,
} as const

/** Protected vertical-circulation envelopes kept 100% free of fixtures & walls. */
export const GFO_SOUTH_B1_PROTECTED_ZONES = {
  southLiftShaft: GFO_LIFT_SHAFTS.grandFrontSouthLift.shaftBox,
  southLiftLanding: GFO_LIFT_SHAFTS.grandFrontSouthLift.landingBox,
  southLiftLobby: { u0: -36.5, u1: -24.0, v0: -73.0, v1: -63.0 } satisfies GfoSouthB1BoundsUV,
  eastLiftShaft: GFO_LIFT_SHAFTS.gfoSouthEastLift.shaftBox,
  eastLiftLanding: GFO_LIFT_SHAFTS.gfoSouthEastLift.landingBox,
  eastLiftLobby: { u0: 2.0, u1: 11.5, v0: -74.0, v1: -66.0 } satisfies GfoSouthB1BoundsUV,
  escalatorWell: GFO_ESCALATOR_WELLS.southB1To1f.well,
  escalatorNorthApron: { u0: -15.5, u1: -5.0, v0: -64.5, v1: -58.0 } satisfies GfoSouthB1BoundsUV,
} as const

/** Rikuro & KEYUCA flagship zone envelopes (in southWing local u, v). */
export const RIKURO_ZONE_BOUNDS: GfoSouthB1BoundsUV = {
  u0: 5.2,
  u1: 28.6,
  v0: -44.2,
  v1: 2.2,
}

export const RIKURO_TREE_COLUMN_CENTER = { u: 9.4, v: -20.2 } as const

export const KEYUCA_ZONE_BOUNDS: GfoSouthB1BoundsUV = {
  u0: -51.4,
  u1: -17.3,
  v0: -105.6,
  v1: -73.4,
}

export const KEYUCA_VESTIBULE_CENTER = { u: -19.8, v: -75.8, radius: 3.15 } as const

// ----------------------------------------------------------------------------
// 2. Structured B1 Fixtures (Single Source of Truth for Colliders & 4K Art)
//    - Every box is strictly inside SOUTH_B1_RING with >= 0.8 m perimeter margin.
//    - Every box pair is strictly disjoint (>= 0.04 m gap -> 0 coplanar faces).
//    - Behind-counter staff stand on dedicated open floor strips INSIDE their
//      counter/shop collider (0 player intrusion, 0 waist clipping with meshes!).
// ----------------------------------------------------------------------------

export const gfoSouthB1Fixtures: readonly GfoSouthB1FixtureSpec[] = [
  // ==========================================================================
  // HERO FLAGSHIP #1: りくろーおじさんの店 / 陸カフェfika (SE / East-Central)
  // Opened 2026-09-24 — Walk-in bakery forecourt + 4-oven glass kitchen +
  // branching solid-wood tree column + Nordic wood cafe lounge!
  // ==========================================================================
  {
    id: 'rikuroSouthEntryPier',
    kind: 'rikuroEntryPier',
    u0: 5.2,
    u1: 6.4,
    v0: 0.8,
    v1: 2.2,
    height: 4.05,
    front: '-u',
  },
  {
    id: 'rikuroNorthEntryPier',
    kind: 'rikuroEntryPier',
    u0: 5.2,
    u1: 6.4,
    v0: -44.2,
    v1: -42.8,
    height: 4.05,
    front: '-u',
  },
  {
    id: 'rikuroKitchen',
    kind: 'rikuroKitchen',
    u0: 16.5,
    u1: 28.5,
    v0: -18.5,
    v1: 2.0,
    height: 4.05,
    front: '-u',
  },
  {
    // Visual pastry counter occupies u in [11.4, 13.0]; behind-counter clerks
    // stand on clear floor at u = 14.35 inside this collider (0 waist clip!).
    id: 'rikuroBakeCounter',
    kind: 'rikuroBakeCounter',
    u0: 11.4,
    u1: 15.8,
    v0: -16.5,
    v1: -1.5,
    height: 1.08,
    front: '-u',
  },
  {
    // Iconic branching solid-wood tree column & circular weathered-plank base
    id: 'rikuroTreeTrunk',
    kind: 'rikuroTreeTrunk',
    u0: 8.0,
    u1: 10.8,
    v0: -21.6,
    v1: -18.8,
    height: 4.05,
    front: '-u',
  },
  {
    // Curved espresso bar behind/north of tree trunk; barista stands cleanly at u = 13.25
    id: 'rikuroEspressoBar',
    kind: 'rikuroEspressoBar',
    u0: 10.85,
    u1: 14.6,
    v0: -25.2,
    v1: -19.0,
    height: 1.08,
    front: '-u',
  },
  {
    id: 'rikuroCafeEastBack',
    kind: 'rikuroCafeEastBack',
    u0: 24.5,
    u1: 28.5,
    v0: -41.15,
    v1: -18.55,
    height: 4.05,
    front: '-u',
  },
  {
    id: 'rikuroCafeEastBanquette',
    kind: 'rikuroCafeEastBanquette',
    u0: 22.0,
    u1: 24.45,
    v0: -40.2,
    v1: -26.8,
    height: 1.15,
    front: '-u',
  },
  {
    id: 'rikuroCafeNorthBanquette',
    kind: 'rikuroCafeNorthBanquette',
    u0: 7.2,
    u1: 28.5,
    v0: -44.2,
    v1: -41.2,
    height: 4.05,
    front: '+v',
  },
  // Four walk-around Nordic pale-oak cafe seating islands (>= 2.4 m aisles!)
  {
    id: 'rikuroTableA',
    kind: 'rikuroTable',
    u0: 11.2,
    u1: 14.0,
    v0: -32.8,
    v1: -30.0,
    height: 0.92,
    front: '-u',
  },
  {
    id: 'rikuroTableB',
    kind: 'rikuroTable',
    u0: 16.8,
    u1: 19.6,
    v0: -32.8,
    v1: -30.0,
    height: 0.92,
    front: '-u',
  },
  {
    id: 'rikuroTableC',
    kind: 'rikuroTable',
    u0: 11.2,
    u1: 14.0,
    v0: -38.4,
    v1: -35.6,
    height: 0.92,
    front: '-u',
  },
  {
    id: 'rikuroTableD',
    kind: 'rikuroTable',
    u0: 16.8,
    u1: 19.6,
    v0: -38.4,
    v1: -35.6,
    height: 0.92,
    front: '-u',
  },

  // ==========================================================================
  // HERO FLAGSHIP #2: KEYUCA グランフロント大阪店 (West 312-Tsubo Flagship)
  // Curved glazed vestibule, backlit white grid KEYUCA fascia, pale oak floor,
  // cylindrical wood-clad columns, grey plaster backdrops & ring chandeliers!
  // ==========================================================================
  {
    id: 'keyucaWestWall',
    kind: 'keyucaBackWall',
    u0: -51.4,
    u1: -49.6,
    v0: -103.75,
    v1: -74.25,
    height: 4.05,
    front: '+u',
  },
  {
    id: 'keyucaNorthWall',
    kind: 'keyucaBackWall',
    u0: -51.4,
    u1: -17.3,
    v0: -105.6,
    v1: -103.8,
    height: 4.05,
    front: '+v',
  },
  {
    id: 'keyucaSouthGlassWest',
    kind: 'keyucaGlassWall',
    u0: -49.55,
    u1: -23.0,
    v0: -74.2,
    v1: -73.4,
    height: 4.05,
    front: '+v',
  },
  {
    id: 'keyucaEastGlassSouth',
    kind: 'keyucaGlassWall',
    u0: -18.1,
    u1: -17.3,
    v0: -89.4,
    v1: -78.2,
    height: 4.05,
    front: '+u',
  },
  {
    id: 'keyucaEastGlassNorth',
    kind: 'keyucaGlassWall',
    u0: -18.1,
    u1: -17.3,
    v0: -103.75,
    v1: -94.6,
    height: 4.05,
    front: '+u',
  },
  {
    // Slender white structural column inside curved glass entrance vestibule
    id: 'keyucaVestibuleCol',
    kind: 'keyucaVestibuleCol',
    u0: -22.35,
    u1: -21.85,
    v0: -74.85,
    v1: -74.35,
    height: 4.05,
    front: '+v',
  },
  // Four signature large cylindrical oak-clad showroom columns
  {
    id: 'keyucaColSE',
    kind: 'keyucaWoodCol',
    u0: -26.8,
    u1: -25.2,
    v0: -82.8,
    v1: -81.2,
    height: 4.05,
    front: '+u',
  },
  {
    id: 'keyucaColSW',
    kind: 'keyucaWoodCol',
    u0: -39.8,
    u1: -38.2,
    v0: -82.8,
    v1: -81.2,
    height: 4.05,
    front: '+u',
  },
  {
    id: 'keyucaColNE',
    kind: 'keyucaWoodCol',
    u0: -26.8,
    u1: -25.2,
    v0: -95.8,
    v1: -94.2,
    height: 4.05,
    front: '+u',
  },
  {
    id: 'keyucaColNW',
    kind: 'keyucaWoodCol',
    u0: -39.8,
    u1: -38.2,
    v0: -95.8,
    v1: -94.2,
    height: 4.05,
    front: '+u',
  },
  // Curated walk-around furniture, homeware & apparel islands (>= 2.8 m aisles!)
  {
    id: 'keyucaLivingVignette',
    kind: 'keyucaLivingVignette',
    u0: -35.2,
    u1: -29.2,
    v0: -84.6,
    v1: -79.4,
    height: 1.05,
    front: '+v',
  },
  {
    id: 'keyucaDiningVignette',
    kind: 'keyucaDiningVignette',
    u0: -23.8,
    u1: -20.6,
    v0: -87.6,
    v1: -82.4,
    height: 1.05,
    front: '+u',
  },
  {
    id: 'keyucaApparelTableA',
    kind: 'keyucaApparelTable',
    u0: -35.4,
    u1: -29.6,
    v0: -95.2,
    v1: -91.2,
    height: 1.12,
    front: '+v',
  },
  {
    id: 'keyucaApparelTableB',
    kind: 'keyucaApparelTable',
    u0: -46.8,
    u1: -42.2,
    v0: -91.2,
    v1: -86.6,
    height: 1.12,
    front: '+u',
  },
  {
    id: 'keyucaHomewareRack',
    kind: 'keyucaHomewareRack',
    u0: -46.8,
    u1: -42.2,
    v0: -100.6,
    v1: -95.6,
    height: 1.65,
    front: '+u',
  },
  {
    // Oak checkout counter along v in [-101.2, -100.2]; clerk stands cleanly at v = -102.3
    id: 'keyucaCheckout',
    kind: 'keyucaCheckout',
    u0: -34.8,
    u1: -29.2,
    v0: -103.6,
    v1: -100.2,
    height: 1.08,
    front: '+v',
  },

  // ==========================================================================
  // VERIFIED 2026-12-15 SOUTH B1 SPECIALTY BOUTIQUES, CAFES & POST OFFICE
  // (SW Curved Arcade facing +u east & East-North Concourse facing -u west)
  // ==========================================================================
  {
    id: 'shopHoriuchi',
    kind: 'boutiqueShop',
    u0: -29.2,
    u1: -21.8,
    v0: -35.5,
    v1: -26.5,
    height: 4.05,
    front: '+u',
    tenant: {
      jp: '堀内果実園',
      en: 'HORIUCHI FRUIT FARM',
      sub: '奈良・果物農家のパーラー · FRUIT PARLOR',
      style: 'horiuchi',
      bg: '#f7f5ef',
      fg: '#2e2a25',
      accent: '#d8a83c',
      bladeText: '堀内果実園',
      bladeBg: '#ffffff',
      bladeFg: '#2e2a25',
    },
  },
  {
    id: 'shopGinNoMori',
    kind: 'boutiqueShop',
    u0: -38.0,
    u1: -30.0,
    v0: -46.0,
    v1: -37.2,
    height: 4.05,
    front: '+u',
    tenant: {
      jp: 'パティスリー GIN NO MORI',
      en: 'PATISSERIE GIN NO MORI',
      sub: '森の恵みの洋菓子 · FOREST PATISSERIE',
      style: 'ginNoMori',
      bg: '#1c3a32',
      fg: '#f6eedc',
      accent: '#cba668',
      bladeText: 'GIN NO MORI',
      bladeBg: '#1c3a32',
      bladeFg: '#f5e4bc',
    },
  },
  {
    id: 'shopJiichiro',
    kind: 'boutiqueShop',
    u0: -44.2,
    u1: -36.2,
    v0: -56.5,
    v1: -47.6,
    height: 4.05,
    front: '+u',
    tenant: {
      jp: '治一郎',
      en: 'JIICHIRO',
      sub: 'バウムクーヘン・洋菓子 · BAUMKUCHEN',
      style: 'jiichiro',
      bg: '#2b221c',
      fg: '#f7eee0',
      accent: '#d4ae6a',
      bladeText: '治一郎',
      bladeBg: '#2b221c',
      bladeFg: '#f6dfaf',
    },
  },
  {
    id: 'shopFiveran',
    kind: 'boutiqueShop',
    u0: 12.6,
    u1: 25.0,
    v0: -64.5,
    v1: -53.0,
    height: 4.05,
    front: '-u',
    tenant: {
      jp: 'fiveran osaka coffee BASE',
      en: 'FIVERAN OSAKA COFFEE BASE',
      sub: '京都ベーカリー＆スペシャルティコーヒー · BAKERY CAFE',
      style: 'fiveran',
      bg: '#262320',
      fg: '#f7f3eb',
      accent: '#c7975c',
      bladeText: 'fiveran',
      bladeBg: '#f6f2e8',
      bladeFg: '#24211e',
    },
  },
  {
    id: 'shopMarumo',
    kind: 'boutiqueShop',
    u0: 12.6,
    u1: 23.8,
    v0: -86.5,
    v1: -75.0,
    height: 4.05,
    front: '-u',
    tenant: {
      jp: 'マルモキッチン',
      en: 'MARUMO KITCHEN',
      sub: 'どんぶり・おだしカフェ · DONBURI & CAFE',
      style: 'marumo',
      bg: '#382a20',
      fg: '#fbf3e4',
      accent: '#d6a45e',
      bladeText: 'マルモキッチン',
      bladeBg: '#fff8ec',
      bladeFg: '#382a20',
    },
  },
  {
    id: 'shopPostOffice',
    kind: 'postOffice',
    u0: 12.6,
    u1: 23.4,
    v0: -104.5,
    v1: -88.0,
    height: 4.05,
    front: '-u',
    tenant: {
      jp: 'グランフロント大阪郵便局・ATM',
      en: 'POST OFFICE & ATM',
      sub: '郵便・ゆうちょ銀行 ATM · JAPAN POST',
      style: 'postOffice',
      bg: '#c62026',
      fg: '#ffffff',
      accent: '#ffffff',
      bladeText: '〒 郵便局・ATM',
      bladeBg: '#c62026',
      bladeFg: '#ffffff',
    },
  },
  {
    // Architectural north directory & vertical-circulation wall (strictly South B1 only!)
    id: 'gfoSouthB1NorthDirWall',
    kind: 'northDirectoryWall',
    u0: -14.0,
    u1: 9.0,
    v0: -109.6,
    v1: -107.6,
    height: 4.05,
    front: '+v',
  },
] as const

// ----------------------------------------------------------------------------
// 3. Floorplan Registration: Walkable 'mall' Slab, Paired Escalator, Walls,
//    Fixtures, Curated Pins & Pedestrian Crowd Lanes
// ----------------------------------------------------------------------------

export const gfoSouthB1Plan = floorplan()
const s = gfoSouthB1Plan.at(southWing)
const pi = Math.PI
const halfPi = pi / 2

function toWorld(u: number, v: number): Point {
  return localPoint(southWing.x, southWing.z, southWing.yaw, u, v)
}

function spawnAt(u: number, v: number, localYaw: number): Spawn {
  const [x, z] = toWorld(u, v)
  return { x, y: GFO_SOUTH_B1_Y, z, yaw: southWing.yaw + localYaw }
}

// 3A. Walkable B1 slab using canonical SOUTH_B1_RING with style: 'mall' so:
//     - bake pc.union/difference welds Umekita Cellar <-> South B1 cleanly
//     - halls.ts & soffits.json skip it (0 generic subway tiles or coplanar soffits!)
s.polygon(GFO_SOUTH_B1_Y, [...SOUTH_B1_RING], 'mall')

// 3B. Paired bidirectional B1 <-> 1F escalators strictly inside southB1To1f well
s.stairs(
  GFO_SOUTH_B1_ESCALATOR.fromY,
  GFO_SOUTH_B1_ESCALATOR.u0,
  GFO_SOUTH_B1_ESCALATOR.v0,
  GFO_SOUTH_B1_ESCALATOR.u1,
  GFO_SOUTH_B1_ESCALATOR.v1,
  GFO_SOUTH_B1_ESCALATOR.halfWidth,
  'pair',
  GFO_SOUTH_B1_ESCALATOR.toY - GFO_SOUTH_B1_ESCALATOR.fromY,
)

export const gfoSouthB1EscalatorRamps: readonly Ramp[] = [...gfoSouthB1Plan.ramps]

// 3C. Perimeter enclosure wall colliders along non-portal exterior edges ONLY
//     (Edges 21 & 22 remain 100% open for the seamless Umekita Cellar link!)
wallRuns([...SOUTH_B1_INTERIOR_RING], (mx, mz, yaw, len, edgeIdx) => {
  if (SOUTH_B1_OPEN_PORTAL_EDGES.includes(edgeIdx)) return
  s.block(GFO_SOUTH_B1_Y, mx, mz, len, 0.22, yaw, 4.15)
})

// 3D. Register all structured fixture & storefront colliders
for (const f of gfoSouthB1Fixtures) {
  s.block(
    GFO_SOUTH_B1_Y,
    (f.u0 + f.u1) * 0.5,
    (f.v0 + f.v1) * 0.5,
    f.u1 - f.u0,
    f.v1 - f.v0,
    0,
    f.height,
  )
}
// KEYUCA built-in oak cabinetry (west wall, u1 + 0.43) and north oak sideboards
// (v1 + 0.46) stand proud of the plaster walls; keep walkers off their faces.
s.block(GFO_SOUTH_B1_Y, -49.6 + 0.24, -84.0, 0.48, 11.4, 0, 2.95)
s.block(GFO_SOUTH_B1_Y, -49.6 + 0.24, -97.5, 0.48, 9.6, 0, 2.95)
for (const mu of [-42.0, -32.0, -23.0]) s.block(GFO_SOUTH_B1_Y, mu, -103.8 + 0.25, 5.2, 0.5, 0, 1.0)

// 3E. Curated Wayfinding Pins (Bilingual zh-CN + en + jp; 0 CJK in en!)
s.pin(
  GFO_SOUTH_B1_Y,
  -4.0,
  -24.0,
  'gfoSouthB1Mall',
  'mall',
  'Grand Front 大阪 南馆 B1（梅北地下连通廊）',
  'Grand Front Osaka South B1 Concourse',
  'グランフロント大阪 南館 B1F',
  '与梅北广场地下「うめきたセラー」无缝相连的南馆地下一层商廊，汇聚りくろー老爷爷芝士蛋糕与陆咖啡 fika、KEYUCA 西日本旗舰店、堀内果実園、GIN NO MORI、治一郎、fiveran 咖啡与邮局 ATM，并设直达 1F 扶梯与双核心电梯。',
  'Underground retail promenade in Grand Front Osaka South Building seamlessly linked to Umekita Cellar, featuring Rikuro Cheesecake & Cafe fika, KEYUCA West Japan Flagship, Horiuchi Fruit Farm, Patisserie GIN NO MORI, Jiichiro, fiveran coffee, Post Office & ATM, paired 1F escalators, and dual lift cores.',
)

s.pin(
  GFO_SOUTH_B1_Y,
  8.4,
  -11.5,
  'gfoSouthB1Rikuro',
  'mall',
  '老爷爷芝士蛋糕 · 陆咖啡 fika（南馆 B1）',
  "Rikuro's Cheesecake & Cafe fika (Grand Front South B1)",
  'りくろーおじさんの店 / 陸カフェfika',
  '2026 年 9 月 24 日在 Grand Front 大阪南馆 B1 新开的旗舰烘焙坊与北欧原木风「陸カフェfika」咖啡馆，拥有清水混凝土暖光灯槽门头、四联双层现烤芝士蛋糕玻璃工房与标志性树枝状实木巨柱。',
  'Flagship bakery and Nordic wood Cafe fika opened September 2026 in Grand Front Osaka South B1, showcasing an exposed concrete cove fascia, a glass-fronted four-oven freshly baked cheesecake kitchen, and its signature branching timber tree column.',
)

s.pin(
  GFO_SOUTH_B1_Y,
  -25.0,
  -77.5,
  'gfoSouthB1Keyuca',
  'mall',
  'KEYUCA Grand Front 大阪店（南馆 B1 旗舰店）',
  'KEYUCA Grand Front Osaka Flagship (South B1)',
  'KEYUCA グランフロント大阪店',
  '位于 Grand Front 大阪南馆 B1 西侧的西日本最大级 KEYUCA 生活方式旗舰店，以弧形通高玻璃门厅、白色发光网格招牌、浅橡木地板、原木包覆圆柱与环形吊灯呈现家具、餐具与日常服饰。',
  'West Japan flagship of KEYUCA lifestyle and homeware in western Grand Front Osaka South B1, highlighted by a curved glazed entrance vestibule, backlit white grid KEYUCA sign, pale oak flooring, cylindrical wood-clad columns, and circular ring pendants.',
)

s.pin(
  GFO_SOUTH_B1_Y,
  -2.0,
  -62.0,
  'gfoSouthB1Concourse',
  'mall',
  'Grand Front 大阪 南馆 B1 中央商廊',
  'Grand Front Osaka South B1 Central Concourse',
  'グランフロント大阪 南館 B1F 中央コンコース',
  '南馆地下一层中段商廊广场，串联 fiveran 咖啡烘焙、マルモキッチン、KEYUCA 西日本旗舰店入口以及直达 1F 扶梯与东西双核心电梯。',
  'Central concourse of Grand Front Osaka South B1 linking fiveran coffee bakery, Marumo Kitchen, the KEYUCA West Japan Flagship entrance, paired 1F escalators, and the South West and South East lift cores.',
)

s.pin(
  GFO_SOUTH_B1_Y,
  6.5,
  -96.0,
  'gfoSouthB1PostOffice',
  'mall',
  'Grand Front 大阪邮局 · ATM（南馆 B1）',
  'Grand Front Osaka Post Office & ATM (South B1)',
  'グランフロント大阪郵便局・ATM',
  '位于南馆 B1 东北廊道旁的日本邮政窗口与ゆうちょ银行 ATM 服务区，紧邻东侧观光电梯核心与マルモキッチン。',
  'Japan Post counter and Japan Post Bank ATM alcove along the northeast concourse of Grand Front Osaka South B1 beside the South East lift core and Marumo Kitchen.',
)

// 3F. Pedestrian Crowd Lanes (100% Clear of Fixtures, Lifts & Escalator Well)
s.lane(GFO_SOUTH_B1_Y, -6.5, 4.5, -1.5, -18.0, 7) // Umekita Cellar portal -> South B1 central gallery
s.lane(GFO_SOUTH_B1_Y, -1.5, -18.0, -1.5, -101.0, 12) // Main north-south central promenade (Sozo-no-michi B1 spine)
s.lane(GFO_SOUTH_B1_Y, -12.0, -6.0, -24.5, -62.0, 7) // SW curved arcade past Horiuchi, GIN NO MORI & Jiichiro
s.lane(GFO_SOUTH_B1_Y, -24.5, -62.0, -10.5, -62.0, 5) // grandFrontSouthLift plaza -> B1->1F escalator mouth
s.lane(GFO_SOUTH_B1_Y, -25.0, -70.5, 3.5, -70.5, 6) // Cross-gallery linking South West & South East lifts
s.lane(GFO_SOUTH_B1_Y, 8.2, -2.5, 8.2, -16.5, 4) // Walk-in Rikuro cheesecake bakery queue
s.lane(GFO_SOUTH_B1_Y, 8.2, -27.5, 8.2, -39.5, 4) // Walk-in Rikuro Cafe fika aisle
s.lane(GFO_SOUTH_B1_Y, -28.0, -76.5, -28.0, -99.0, 4) // Walk-in KEYUCA east-central showroom gallery
s.lane(GFO_SOUTH_B1_Y, -36.7, -76.5, -36.7, -99.0, 4) // Walk-in KEYUCA west-central showroom aisle
s.lane(GFO_SOUTH_B1_Y, -41.0, -89.2, -21.0, -89.2, 4) // Walk-in KEYUCA cross-showroom vista

// ----------------------------------------------------------------------------
// 4. Behind-Counter Staff (Strictly Inside Colliders, 0 Waist Clipping!)
// ----------------------------------------------------------------------------

export const gfoSouthB1Staff: readonly GfoSouthB1StaffSpec[] = [
  // Rikuro bakery clerks behind pastry counter u in [11.4, 13.0] -> open staff floor u = 14.35
  { ...spawnAt(14.35, -5.8, -halfPi), role: 'food' },
  { ...spawnAt(14.35, -12.2, -halfPi), role: 'food' },
  // Rikuro Cafe fika barista behind curved espresso bar -> open floor u = 13.25
  { ...spawnAt(13.25, -22.2, -halfPi), role: 'food' },
  // KEYUCA checkout clerk behind oak counter v in [-101.2, -100.2] -> open floor v = -102.35
  { ...spawnAt(-32.0, -102.35, 0), role: 'retail' },
  // Horiuchi Fruit Farm clerk inside SW boutique behind front counter u = -23.15
  { ...spawnAt(-23.15, -31.0, halfPi), role: 'food' },
  // Patisserie GIN NO MORI clerk behind front counter u = -31.35
  { ...spawnAt(-31.35, -41.6, halfPi), role: 'food' },
  // Jiichiro Baumkuchen clerk behind front counter u = -37.55
  { ...spawnAt(-37.55, -52.0, halfPi), role: 'food' },
  // fiveran osaka coffee BASE barista behind front counter u = 14.0
  { ...spawnAt(14.0, -58.8, -halfPi), role: 'food' },
  // Marumo Kitchen host behind front counter u = 14.0
  { ...spawnAt(14.0, -80.8, -halfPi), role: 'food' },
  // Japan Post counter clerk behind postal window u = 14.2
  { ...spawnAt(14.2, -98.5, -halfPi), role: 'retail' },
] as const

// ----------------------------------------------------------------------------
// 5. Walkable Standing Meeting Points (8 Verified Open Spots)
// ----------------------------------------------------------------------------

export const gfoSouthB1MeetingPoints: readonly Spawn[] = [
  spawnAt(-4.5, 2.5, pi), // Umekita Cellar -> South B1 grand portal threshold
  spawnAt(8.4, -11.5, halfPi), // Inside Rikuro bakery facing glowing 4-oven kitchen
  spawnAt(15.4, -34.2, -halfPi), // Inside Rikuro Cafe fika Nordic wood lounge
  spawnAt(-19.5, -31.0, -halfPi), // SW curved arcade facing Horiuchi Fruit Farm
  spawnAt(-10.2, -62.0, 0), // B1 -> 1F paired escalator arrival forecourt
  spawnAt(-26.0, -68.0, -halfPi), // Grand Front South West lift lobby plaza
  spawnAt(-25.0, -77.5, pi), // Inside KEYUCA flagship entrance vestibule & showroom
  spawnAt(3.0, -70.0, halfPi), // Grand Front South East lift lobby & Marumo/fiveran vista
] as const

// ----------------------------------------------------------------------------
// 6. Camera Ceilings (World Coords — Escalator Well Cut Automatically!)
// ----------------------------------------------------------------------------

export const gfoSouthB1CameraCeilings: readonly GfoSouthB1CameraCeiling[] = [
  {
    id: 'gfoSouthB1MainCeiling',
    y: GFO_SOUTH_B1_Y,
    clear: GFO_SLAB_METRICS.B1.cameraClear!, // 3.56 -> plane at y = -2.44 cleanly below -1.82 soffit
    top: GFO_LEVELS['1F'],
    outline: SOUTH_B1_INTERIOR_RING.map(([u, v]) => toWorld(u, v)),
    holes: [],
    ramps: gfoSouthB1EscalatorRamps,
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
  const [x, z] = toWorld(u, v)
  const [tx, tz] = toWorld(tu, tv)
  return [name, +x.toFixed(2), GFO_SOUTH_B1_Y, +z.toFixed(2), +tx.toFixed(2), +tz.toFixed(2), pitch, dist]
}

export const gfoSouthB1SurveySpots: readonly SurveySpot[] = [
  surveySpot('gfo-south-b1-cellar-link', -4.5, 3.5, 8.5, -18.0, -0.02, 2.8),
  surveySpot('gfo-south-b1-rikuro', 6.8, -28.0, 15.5, -13.5, -0.02, 2.8),
  surveySpot('gfo-south-b1-keyuca', -16.5, -71.5, -33.0, -87.0, -0.02, 2.8),
  surveySpot('gfo-south-b1-concourse', -4.0, -64.0, 8.0, -48.0, -0.02, 2.8),
] as const

// Canonical aliases matching district layout conventions
export const gfoSouthB1Obstacles: readonly Rect[] = gfoSouthB1Plan.fixtures
export const gfoSouthB1Lanes: readonly Lane[] = gfoSouthB1Plan.lanes
export const gfoSouthB1Places: readonly Place[] = gfoSouthB1Plan.pins
