import { type Place, type Point, type Ramp, type Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import { LUCUA_INTERIOR_LIFT_BOXES } from '../../lifts/lucuaInteriorLiftsLayout.ts'

// ============================================================================
// Pure-Node Layout & Collision Specification for LUCUA 1100 (West Wing) 1F–6F
// and its Central Criss-Cross Paired Escalator Core (1F -> 2F -> 3F -> 4F ->
// 5F -> 6F), aligned to 2026-12-15 official LUCUA 1100 floor maps & Stage 1A
// hollow envelopes (#212, #231, #232).
//
// ZERO Three.js / core/art.ts imports so tools/bake.mjs loads this directly.
// All new walkable floor slabs strictly use style: 'gallery'.
// ============================================================================

export type Box2D = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type Lucua1100FloorNum = 1 | 2 | 3 | 4 | 5 | 6
export type Lucua1100FaceDir = 'north' | 'south' | 'east' | 'west'

export type Lucua1100EscalatorSpec = {
  readonly id: 'esc1to2' | 'esc2to3' | 'esc3to4' | 'esc4to5' | 'esc5to6'
  readonly fromFloor: Lucua1100FloorNum
  readonly toFloor: Lucua1100FloorNum
  readonly fromY: number
  readonly toY: number
  readonly from: readonly [x: number, z: number]
  readonly to: readonly [x: number, z: number]
  readonly w: number
  readonly bank: 'south' | 'north'
  readonly well: Box2D
}

export type Lucua1100VoidSpec = {
  readonly id: 'centralVoid' | 'westVoid3f'
  readonly box: Box2D
  readonly floors: readonly (3 | 4)[]
  readonly topCeilingY: number
}

export type Lucua1100ShopTheme =
  | 'seasonal'
  | 'starbucks'
  | 'bakery'
  | 'dior'
  | 'shiro'
  | 'sabon'
  | 'iyemon'
  | 'sweets'
  | 'cosme'
  | 'casetify'
  | 'uka'
  | 'margiela'
  | 'fashion'
  | 'aesop'
  | 'barbour'
  | 'baum'
  | 'officeLobby'
  | 'restroom'
  | 'closet'
  | 'accessories'
  | 'pathfinder'
  | 'largo'
  | 'llbean'
  | 'noseShop'
  | 'disney'
  | 'chanoma'
  | 'tullys'
  | 'jins'
  | 'shopin'
  | 'ragtag'
  | 'charlesKeith'
  | 'qpot'
  | 'montbell'
  | 'snowpeak'
  | 'oshmans'
  | 'outdoor'
  | 'abcmart'
  | 'lakole'

export type Lucua1100ShopSpec = {
  readonly id: string
  readonly floor: Lucua1100FloorNum
  readonly y: number
  readonly name: string
  readonly sub: string
  readonly theme: Lucua1100ShopTheme
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front: Lucua1100FaceDir
  readonly secondaryFront?: Lucua1100FaceDir
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly accent: string
  /** Optional open-counter/island flag (low counter or pavilion rather than full-height wall). */
  readonly lowCounter?: boolean
  /** Optional walk-in flagship shell flag (collision split into perimeter walls instead of solid box). */
  readonly walkIn?: boolean
}

export type Lucua1100BladeSpec = {
  readonly id: string
  readonly floor: Lucua1100FloorNum
  readonly y: number
  readonly mountY: number
  readonly x: number
  readonly z: number
  readonly w: number
  readonly h: number
  readonly rotY: number
  readonly bg: string
  readonly fg: string
  readonly accent: string
  readonly frontJp: string
  readonly frontEn: string
  readonly backJp: string
  readonly backEn: string
}

export type Lucua1100HoardingSpec = {
  readonly id: string
  readonly floor: Lucua1100FloorNum
  readonly y: number
  readonly box: Box2D
  readonly height: number
  readonly brand: string
  readonly title: string
  readonly subtitle: string
  readonly note: string
}

export type Lucua1100CameraCeilingSpec = {
  readonly id: string
  readonly y: number
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly ramps: readonly Ramp[]
}

export type Lucua1100MidStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

// ----------------------------------------------------------------------------
// 1. Exact Envelopes, Ceiling Heights & Opened Portal Contracts (#232)
// ----------------------------------------------------------------------------

export const LUCUA1100_MID_Y = {
  1: 0,
  2: 6,
  3: 12,
  4: 15,
  5: 18,
  6: 22,
} as const satisfies Record<Lucua1100FloorNum, number>

// Ceilings strictly <= y_above - 0.22 m and cleanly below station.ts 2F/7F plates (11.255 / 25.33)
export const LUCUA1100_MID_CEILINGS = {
  1: { underside: 5.64, top: 5.72, clear: 5.56, nextFloorY: 6 },
  2: { underside: 10.9, top: 10.98, clear: 4.86, nextFloorY: 12 },
  3: { underside: 14.7, top: 14.76, clear: 2.66, nextFloorY: 15 },
  4: { underside: 17.7, top: 17.76, clear: 2.66, nextFloorY: 18 },
  5: { underside: 21.54, top: 21.62, clear: 3.48, nextFloorY: 22 },
  6: { underside: 25.22, top: 25.3, clear: 3.16, nextFloorY: 26 },
} as const

export const LUCUA1100_MID_ENVELOPES: Readonly<Record<3 | 4 | 5 | 6, Box2D>> = {
  3: { x0: -119.0, x1: -27.2, z0: -103.2, z1: -58.6 },
  4: { x0: -119.0, x1: -27.2, z0: -103.2, z1: -58.6 },
  5: { x0: -119.0, x1: -27.2, z0: -103.2, z1: -52.2 },
  6: { x0: -119.0, x1: -27.2, z0: -103.2, z1: -52.2 },
}

// Opened walk-through portals from Stage 1A (#232) with threshold connector slabs
export const LUCUA1100_MID_PORTALS = {
  skyWest3fA: { floor: 3 as const, y: 12, slab: { x0: -108.05, x1: -104.95, z0: -58.7, z1: -57.5 } },
  skyWest3fB: { floor: 3 as const, y: 12, slab: { x0: -41.75, x1: -38.65, z0: -58.7, z1: -57.5 } },
  atriumWest3f: { floor: 3 as const, y: 12, slab: { x0: -27.3, x1: -25.9, z0: -68.15, z1: -65.75 } },
  tokiWest5f: { floor: 5 as const, y: 18, slab: { x0: -27.3, x1: -25.75, z0: -61.45, z1: -56.55 } },
  // Central clear doorway inside atriumGallery.ts addPortalFrame([-69.4,-64.8]) between 0.65 m side-leaves
  atriumNorthWest5f: { floor: 5 as const, y: 18, slab: { x0: -27.3, x1: -25.85, z0: -68.5, z1: -65.7 } },
} as const

// Mandatory interior lift shaft & clear apron exclusion boxes (imported from Stage 1A single source)
export const LUCUA1100_LIFT_EXCLUSIONS = {
  umekita: LUCUA_INTERIOR_LIFT_BOXES.lucua1100Umekita,
  atrium: LUCUA_INTERIOR_LIFT_BOXES.lucua1100Atrium,
} as const

// ----------------------------------------------------------------------------
// 2. Central Criss-Cross Paired Escalator Core (1F -> 6F) & Double/Triple Voids
// ----------------------------------------------------------------------------
// South bank (z = -72.20, w = 1.72 -> z ∈ [-73.92, -70.48]) rises East (+X): 1F->2F, 3F->4F, 5F->6F.
// North bank (z = -76.20, w = 1.72 -> z ∈ [-77.92, -74.48]) rises West (-X): 2F->3F, 4F->5F.
// Sleek 0.36 m central spine divider occupies z ∈ [-74.38, -74.02] between banks.
// Every flight keeps 25–28 deg slope, >= 2.84 m slab headroom, and >= 4.0 m landing throats.

export const LUCUA1100_ESC_SOUTH_Z = -72.2
export const LUCUA1100_ESC_NORTH_Z = -76.2
export const LUCUA1100_ESC_W = 1.72

export const LUCUA1100_MID_ESCALATORS: readonly Lucua1100EscalatorSpec[] = [
  {
    id: 'esc1to2',
    fromFloor: 1,
    toFloor: 2,
    fromY: 0,
    toY: 6,
    from: [-76.0, LUCUA1100_ESC_SOUTH_Z],
    to: [-64.4, LUCUA1100_ESC_SOUTH_Z],
    w: LUCUA1100_ESC_W,
    bank: 'south',
    well: { x0: -76.0, x1: -64.4, z0: -73.92, z1: -70.48 },
  },
  {
    id: 'esc2to3',
    fromFloor: 2,
    toFloor: 3,
    fromY: 6,
    toY: 12,
    from: [-64.4, LUCUA1100_ESC_NORTH_Z],
    to: [-76.0, LUCUA1100_ESC_NORTH_Z],
    w: LUCUA1100_ESC_W,
    bank: 'north',
    well: { x0: -76.0, x1: -64.4, z0: -77.92, z1: -74.48 },
  },
  {
    id: 'esc3to4',
    fromFloor: 3,
    toFloor: 4,
    fromY: 12,
    toY: 15,
    from: [-74.0, LUCUA1100_ESC_SOUTH_Z],
    to: [-67.6, LUCUA1100_ESC_SOUTH_Z],
    w: LUCUA1100_ESC_W,
    bank: 'south',
    well: { x0: -74.0, x1: -67.6, z0: -73.92, z1: -70.48 },
  },
  {
    id: 'esc4to5',
    fromFloor: 4,
    toFloor: 5,
    fromY: 15,
    toY: 18,
    from: [-67.6, LUCUA1100_ESC_NORTH_Z],
    to: [-74.0, LUCUA1100_ESC_NORTH_Z],
    w: LUCUA1100_ESC_W,
    bank: 'north',
    well: { x0: -74.0, x1: -67.6, z0: -77.92, z1: -74.48 },
  },
  {
    id: 'esc5to6',
    fromFloor: 5,
    toFloor: 6,
    fromY: 18,
    toY: 22,
    from: [-74.0, LUCUA1100_ESC_SOUTH_Z],
    to: [-66.0, LUCUA1100_ESC_SOUTH_Z],
    w: LUCUA1100_ESC_W,
    bank: 'south',
    well: { x0: -74.0, x1: -66.0, z0: -73.92, z1: -70.48 },
  },
] as const

// Iconic 2F–4F Central Triple-Height Void & 2F–3F West Double-Height Void (吹抜)
export const LUCUA1100_MID_VOIDS: readonly Lucua1100VoidSpec[] = [
  {
    id: 'centralVoid',
    box: { x0: -77.5, x1: -59.5, z0: -91.0, z1: -81.8 },
    floors: [3, 4],
    topCeilingY: LUCUA1100_MID_CEILINGS[4].underside,
  },
  {
    id: 'westVoid3f',
    box: { x0: -101.0, x1: -92.0, z0: -89.5, z1: -83.5 },
    floors: [3],
    topCeilingY: LUCUA1100_MID_CEILINGS[3].underside,
  },
] as const

function boxToRing(b: Box2D): Point[] {
  return [
    [b.x0, b.z0],
    [b.x1, b.z0],
    [b.x1, b.z1],
    [b.x0, b.z1],
  ]
}

// Rectangular cutouts needed on existing layout.ts y=6 floor (1F->2F arriving well only;
// 2F->3F rises UP from y=6 and 2F is the bottom marble floor of the 2F–4F central void).
export const lucua1100Floor2Cuts: readonly Point[][] = [boxToRing(LUCUA1100_MID_ESCALATORS[0].well)]

// Exact cutouts for station.ts y=11.57 2F ceiling soffit (2F->3F well + both 吹抜 voids)
// so osc1-integrator punches clean apertures overhead on 2F without soffit clipping.
export const lucua1100Soffit2Cuts: readonly Box2D[] = [
  { x0: -76.2, x1: -64.2, z0: -78.1, z1: -74.3 },
  LUCUA1100_MID_VOIDS[0].box,
  LUCUA1100_MID_VOIDS[1].box,
]

// Exact axis-aligned rectangle subtraction helper (shared by walkable floors, ceilings & cameraCeilings)
export function subtractBoxes(outer: Box2D, holes: readonly Box2D[]): Box2D[] {
  let rects: Box2D[] = [outer]
  for (const h of holes) {
    const next: Box2D[] = []
    for (const r of rects) {
      if (r.x1 <= h.x0 + 0.01 || r.x0 >= h.x1 - 0.01 || r.z1 <= h.z0 + 0.01 || r.z0 >= h.z1 - 0.01) {
        next.push(r)
        continue
      }
      if (r.x0 < h.x0 - 0.01) next.push({ x0: r.x0, x1: h.x0, z0: r.z0, z1: r.z1 })
      if (r.x1 > h.x1 + 0.01) next.push({ x0: h.x1, x1: r.x1, z0: r.z0, z1: r.z1 })
      const mx0 = Math.max(r.x0, h.x0)
      const mx1 = Math.min(r.x1, h.x1)
      if (mx1 - mx0 > 0.02) {
        if (r.z0 < h.z0 - 0.01) next.push({ x0: mx0, x1: mx1, z0: r.z0, z1: h.z0 })
        if (r.z1 > h.z1 + 0.01) next.push({ x0: mx0, x1: mx1, z0: h.z1, z1: r.z1 })
      }
    }
    rects = next
  }
  return rects
}

export function floorHolesFor(floor: 3 | 4 | 5 | 6): Box2D[] {
  const holes: Box2D[] = []
  for (const esc of LUCUA1100_MID_ESCALATORS) {
    if (esc.toFloor === floor) holes.push(esc.well)
  }
  for (const v of LUCUA1100_MID_VOIDS) {
    if (v.floors.includes(floor as 3 | 4)) holes.push(v.box)
  }
  return holes
}

export function ceilingHolesFor(floor: 3 | 4 | 5 | 6): Box2D[] {
  const holes: Box2D[] = []
  for (const esc of LUCUA1100_MID_ESCALATORS) {
    if (esc.fromFloor === floor) holes.push(esc.well)
  }
  if (floor === 3) {
    // Central 吹抜 rises continuously through 3F ceiling into 4F
    holes.push(LUCUA1100_MID_VOIDS[0].box)
  }
  if (floor === 6) {
    // Phase 2 ascending esc6to7 well (6F -> 7F, North bank z = -76.2)
    holes.push({ x0: -74.0, x1: -66.0, z0: -77.92, z1: -74.48 })
  }
  // Keep lift shaft cavities clear of interior ceiling slabs (zero z-fighting w/ shaft caps)
  holes.push(LUCUA1100_LIFT_EXCLUSIONS.umekita.shaft)
  holes.push(LUCUA1100_LIFT_EXCLUSIONS.atrium.shaft)
  return holes
}

// ----------------------------------------------------------------------------
// 3. Verified 2026-12-15 LUCUA 1100 1F–6F Shop, Hoarding & Wayfinding Roster
// ----------------------------------------------------------------------------

export const LUCUA1100_MID_SHOPS: readonly Lucua1100ShopSpec[] = [
  // ---- 1F (y = 0): Interior pocket beside lucua1100Atrium lift (zero overlap w/ ground pavilions!) ----
  {
    id: '1f-tezukurichiba',
    floor: 1,
    y: 0,
    name: '手作市場 / isetan',
    sub: 'SEASONAL SELECTION · HANDMADE',
    theme: 'seasonal',
    x0: -41.8,
    x1: -34.8,
    z0: -81.2,
    z1: -78.2,
    height: 3.96,
    front: 'south',
    secondaryFront: 'east',
    fasciaBg: '#272422',
    fasciaFg: '#fff8ec',
    accent: '#c8a674',
  },

  // ---- 2F (y = 6): isetan Urban Market / Cosmetics / Sweets Zone (strictly clear of z=-88 & z=-81 lanes!) ----
  {
    id: '2f-starbucks-marche',
    floor: 2,
    y: 6,
    name: 'STARBUCKS',
    sub: 'GRAND MARCHE · COFFEE & ROASTERY',
    theme: 'starbucks',
    x0: -115.0,
    x1: -106.8,
    z0: -76.8,
    z1: -72.4,
    height: 3.2,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#1c3c2f',
    fasciaFg: '#f9f5eb',
    accent: '#c89b62',
    lowCounter: true,
  },
  {
    id: '2f-truffle-kaldi',
    floor: 2,
    y: 6,
    name: 'TRUFFLE mini · KALDI',
    sub: 'ARTISAN BAKERY & COFFEE MARKET',
    theme: 'bakery',
    x0: -103.4,
    x1: -96.0,
    z0: -76.8,
    z1: -72.4,
    height: 2.9,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#25354a',
    fasciaFg: '#fff7e8',
    accent: '#d4a45a',
    lowCounter: true,
  },
  {
    id: '2f-urban-market-gazebo',
    floor: 2,
    y: 6,
    name: 'isetan Urban Market',
    sub: 'POP-UP GIFTS & DESIGN MARKET',
    theme: 'seasonal',
    x0: -75.4,
    x1: -65.0,
    z0: -84.8,
    z1: -82.2,
    height: 2.75,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#f6f3ee',
    fasciaFg: '#222124',
    accent: '#c9a46c',
    lowCounter: true,
  },
  {
    id: '2f-dior-shiro',
    floor: 2,
    y: 6,
    name: 'Dior BACKSTAGE · SHIRO',
    sub: 'isetan Cosmetics · LUXURY BEAUTY',
    theme: 'dior',
    x0: -54.5,
    x1: -42.5,
    z0: -84.2,
    z1: -79.6,
    height: 2.85,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#18181b',
    fasciaFg: '#ffffff',
    accent: '#d8c5a0',
    lowCounter: true,
  },
  {
    id: '2f-sabon-island',
    floor: 2,
    y: 6,
    name: 'SABON',
    sub: 'DEAD SEA BATH & BODY · WATER STAND',
    theme: 'sabon',
    x0: -49.5,
    x1: -45.5,
    z0: -95.2,
    z1: -92.6,
    height: 1.18,
    front: 'south',
    fasciaBg: '#575951',
    fasciaFg: '#f4e6be',
    accent: '#d2b46b',
    lowCounter: true,
  },
  {
    id: '2f-starbucks-atrium',
    floor: 2,
    y: 6,
    name: 'STARBUCKS',
    sub: 'ATRIUM GARDEN · 2F EAST',
    theme: 'starbucks',
    x0: -37.6,
    x1: -33.4,
    z0: -95.6,
    z1: -92.2,
    height: 2.95,
    front: 'south',
    secondaryFront: 'west',
    fasciaBg: '#1f3a2e',
    fasciaFg: '#fff8ec',
    accent: '#b78952',
    lowCounter: true,
  },
  {
    id: '2f-sweets-andthefriet',
    floor: 2,
    y: 6,
    name: 'AND THE FRIET · G Butters',
    sub: '2F SWEETS ZONE & GIFT COUNTER',
    theme: 'sweets',
    x0: -52.0,
    x1: -42.6,
    z0: -75.0,
    z1: -72.0,
    height: 1.38,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#f4f0e8',
    fasciaFg: '#242220',
    accent: '#d49a4c',
    lowCounter: true,
  },
  {
    id: '2f-iyemon-lounge',
    floor: 2,
    y: 6,
    name: '伊右衛門カフェ',
    sub: 'IYEMON CAFE · MATCHA & TEA LOUNGE',
    theme: 'iyemon',
    x0: -38.4,
    x1: -32.2,
    z0: -75.6,
    z1: -72.8,
    height: 2.65,
    front: 'west',
    secondaryFront: 'south',
    fasciaBg: '#3a342f',
    fasciaFg: '#f9efe2',
    accent: '#cf8e63',
    lowCounter: true,
  },

  // ---- 3F (y = 12, H = 2.68 m): @cosme OSAKA Flagship + Perimeter Boutiques + Office Tower Lobby ----
  {
    id: '3f-cosme-north-west',
    floor: 3,
    y: 12,
    name: '@cosme OSAKA',
    sub: 'BEAUTY FLAGSHIP · BEST COSMETICS',
    theme: 'cosme',
    x0: -77.5,
    x1: -54.5,
    z0: -102.6,
    z1: -95.2,
    height: 2.68,
    front: 'south',
    fasciaBg: '#8b7f70',
    fasciaFg: '#ffffff',
    accent: '#98c73a',
  },
  {
    id: '3f-cosme-north-east',
    floor: 3,
    y: 12,
    name: '@cosme OSAKA',
    sub: 'THE BEST COSMETICS AWARDS WALL',
    theme: 'cosme',
    x0: -54.5,
    x1: -27.8,
    z0: -102.6,
    z1: -93.0,
    height: 2.68,
    front: 'south',
    fasciaBg: '#8b7f70',
    fasciaFg: '#ffffff',
    accent: '#98c73a',
  },
  {
    id: '3f-cosme-east-flank',
    floor: 3,
    y: 12,
    name: '@cosme OSAKA',
    sub: 'BRAND EVENT & FRAGRANCE ZONE',
    theme: 'cosme',
    x0: -35.2,
    x1: -27.8,
    z0: -93.0,
    z1: -82.2,
    height: 2.68,
    front: 'west',
    fasciaBg: '#8b7f70',
    fasciaFg: '#ffffff',
    accent: '#f0df5e',
  },
  {
    id: '3f-cosme-island-w',
    floor: 3,
    y: 12,
    name: '@cosme TESTER BAR',
    sub: 'SKINCARE & MAKEUP TRY-ON',
    theme: 'cosme',
    x0: -51.6,
    x1: -47.4,
    z0: -88.8,
    z1: -86.6,
    height: 1.06,
    front: 'south',
    fasciaBg: '#f6f6f2',
    fasciaFg: '#2a2824',
    accent: '#98c73a',
    lowCounter: true,
  },
  {
    id: '3f-cosme-island-e',
    floor: 3,
    y: 12,
    name: '@cosme RANKING',
    sub: 'WEEKLY TRENDING PICKS',
    theme: 'cosme',
    x0: -43.2,
    x1: -39.0,
    z0: -88.8,
    z1: -86.6,
    height: 1.06,
    front: 'south',
    fasciaBg: '#f6f6f2',
    fasciaFg: '#2a2824',
    accent: '#f0df5e',
    lowCounter: true,
  },
  {
    id: '3f-uka',
    floor: 3,
    y: 12,
    name: 'uka store',
    sub: 'TOTAL BEAUTY & NAIL CARE',
    theme: 'uka',
    x0: -56.0,
    x1: -48.6,
    z0: -77.2,
    z1: -72.8,
    height: 2.68,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#f1ede6',
    fasciaFg: '#2f2c28',
    accent: '#b49a7a',
  },
  {
    id: '3f-casetify',
    floor: 3,
    y: 12,
    name: 'CASETiFY STUDiO',
    sub: 'TECH ACCESSORIES · CUSTOM LAB',
    theme: 'casetify',
    x0: -48.4,
    x1: -40.2,
    z0: -77.2,
    z1: -72.8,
    height: 2.68,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#1c1d21',
    fasciaFg: '#ffffff',
    accent: '#ff5277',
  },
  {
    id: '3f-margiela',
    floor: 3,
    y: 12,
    name: 'Maison Margiela',
    sub: 'FRAGRANCES · REPLICA',
    theme: 'margiela',
    x0: -34.4,
    x1: -27.8,
    z0: -75.4,
    z1: -70.6,
    height: 2.68,
    front: 'west',
    secondaryFront: 'south',
    fasciaBg: '#f6f5f2',
    fasciaFg: '#1b1b1d',
    accent: '#cfc9be',
  },
  {
    id: '3f-office-lobby',
    floor: 3,
    y: 12,
    name: 'OFFICE TOWER 14F–27F',
    sub: 'ノースゲートビル オフィスタワー入口',
    theme: 'officeLobby',
    x0: -35.6,
    x1: -27.8,
    z0: -63.4,
    z1: -59.0,
    height: 2.68,
    front: 'north',
    fasciaBg: '#232022',
    fasciaFg: '#fbf6ea',
    accent: '#c8ad7a',
  },
  {
    id: '3f-spick-span',
    floor: 3,
    y: 12,
    name: 'Spick & Span',
    sub: 'LADIES FASHION · SELECT',
    theme: 'fashion',
    x0: -55.5,
    x1: -43.4,
    z0: -64.6,
    z1: -59.0,
    height: 2.68,
    front: 'north',
    fasciaBg: '#f4efe7',
    fasciaFg: '#282522',
    accent: '#b99b76',
  },
  {
    id: '3f-three',
    floor: 3,
    y: 12,
    name: 'THREE',
    sub: 'HOLISTIC SKINCARE & COSMETICS',
    theme: 'uka',
    x0: -64.5,
    x1: -58.5,
    z0: -64.6,
    z1: -59.0,
    height: 2.68,
    front: 'north',
    fasciaBg: '#e4e2dd',
    fasciaFg: '#232325',
    accent: '#8a857c',
  },
  {
    id: '3f-baum',
    floor: 3,
    y: 12,
    name: 'BAUM',
    sub: 'WOODLAND SKINCARE · OAK',
    theme: 'baum',
    x0: -71.5,
    x1: -65.5,
    z0: -64.6,
    z1: -59.0,
    height: 2.68,
    front: 'north',
    fasciaBg: '#b89468',
    fasciaFg: '#fffbf2',
    accent: '#596e4b',
  },
  {
    id: '3f-barbour',
    floor: 3,
    y: 12,
    name: 'Barbour',
    sub: 'BRITISH HERITAGE OUTERWEAR',
    theme: 'barbour',
    x0: -82.0,
    x1: -73.0,
    z0: -64.6,
    z1: -59.0,
    height: 2.68,
    front: 'north',
    fasciaBg: '#243a2e',
    fasciaFg: '#f5ead2',
    accent: '#c4a46a',
  },
  {
    id: '3f-elendeek',
    floor: 3,
    y: 12,
    name: 'ELENDEEK · TEN.',
    sub: 'CONTEMPORARY FASHION & JEWELRY',
    theme: 'fashion',
    x0: -102.0,
    x1: -86.5,
    z0: -64.6,
    z1: -59.0,
    height: 2.68,
    front: 'north',
    fasciaBg: '#ebe4d8',
    fasciaFg: '#2a2623',
    accent: '#a99072',
  },
  {
    id: '3f-whim-gazette',
    floor: 3,
    y: 12,
    name: 'Whim Gazette',
    sub: 'MODERN FEMININE STYLE',
    theme: 'fashion',
    x0: -101.0,
    x1: -92.0,
    z0: -80.4,
    z1: -74.8,
    height: 2.68,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#f3ede3',
    fasciaFg: '#312a24',
    accent: '#c5aa84',
  },
  {
    id: '3f-ca4la',
    floor: 3,
    y: 12,
    name: 'CA4LA',
    sub: 'HAT & HEADWEAR DESIGN',
    theme: 'fashion',
    x0: -106.0,
    x1: -92.5,
    z0: -102.6,
    z1: -94.0,
    height: 2.68,
    front: 'south',
    fasciaBg: '#272526',
    fasciaFg: '#fff8ec',
    accent: '#d6bc8b',
  },
  {
    id: '3f-restroom',
    floor: 3,
    y: 12,
    name: 'お手洗い · RESTROOMS',
    sub: '3F WEST · ACCESSIBLE WC',
    theme: 'restroom',
    x0: -118.4,
    x1: -109.5,
    z0: -102.6,
    z1: -95.0,
    height: 2.68,
    front: 'south',
    fasciaBg: '#2b2724',
    fasciaFg: '#faf4e8',
    accent: '#c8ab78',
  },
  {
    id: '3f-marcourt',
    floor: 3,
    y: 12,
    name: 'MARcourt DESIGNEYE',
    sub: 'MINIMALIST WARDROBE',
    theme: 'fashion',
    x0: -118.4,
    x1: -111.0,
    z0: -91.5,
    z1: -83.0,
    height: 2.68,
    front: 'east',
    fasciaBg: '#e8e4dc',
    fasciaFg: '#242426',
    accent: '#7c766e',
  },
  {
    id: '3f-apc',
    floor: 3,
    y: 12,
    name: 'A.P.C.',
    sub: 'PARIS · READY-TO-WEAR & DENIM',
    theme: 'fashion',
    x0: -118.4,
    x1: -111.0,
    z0: -82.2,
    z1: -74.0,
    height: 2.68,
    front: 'east',
    fasciaBg: '#f2eee7',
    fasciaFg: '#1d1d20',
    accent: '#8d7a65',
  },
  {
    id: '3f-aesop',
    floor: 3,
    y: 12,
    name: 'Aesop',
    sub: 'BOTANICAL SKIN, HAIR & BODY',
    theme: 'aesop',
    x0: -118.4,
    x1: -111.0,
    z0: -73.2,
    z1: -64.0,
    height: 2.68,
    front: 'east',
    fasciaBg: '#46382b',
    fasciaFg: '#f5ead6',
    accent: '#b68c5a',
  },

  // ---- 4F (y = 15, H = 2.68 m): isetan Closet / isetan Accessories / Pathfinder / East Hoarding ----
  {
    id: '4f-isetan-closet',
    floor: 4,
    y: 15,
    name: 'isetan Closet',
    sub: 'CONTEMPORARY SELECT & EDITION',
    theme: 'closet',
    x0: -82.5,
    x1: -60.0,
    z0: -102.6,
    z1: -96.2,
    height: 2.68,
    front: 'south',
    fasciaBg: '#faf8f4',
    fasciaFg: '#1f1e22',
    accent: '#cbb594',
  },
  {
    id: '4f-llbean',
    floor: 4,
    y: 15,
    name: 'L.L.Bean',
    sub: 'OUTDOOR HERITAGE & TOTE',
    theme: 'llbean',
    x0: -58.5,
    x1: -42.0,
    z0: -102.6,
    z1: -97.2,
    height: 2.68,
    front: 'south',
    fasciaBg: '#274636',
    fasciaFg: '#fff8ec',
    accent: '#c9a66c',
  },
  {
    id: '4f-beauty-face',
    floor: 4,
    y: 15,
    name: 'MAISON BEAUTY',
    sub: 'FACE & EYELASH SALON',
    theme: 'closet',
    x0: -40.5,
    x1: -28.0,
    z0: -102.6,
    z1: -97.2,
    height: 2.68,
    front: 'south',
    fasciaBg: '#f3ece2',
    fasciaFg: '#3a302b',
    accent: '#d0b08a',
  },
  {
    id: '4f-pathfinder',
    floor: 4,
    y: 15,
    name: 'PATHFINDER XNOBU',
    sub: 'MELBOURNE SPECIALTY COFFEE',
    theme: 'pathfinder',
    x0: -84.6,
    x1: -80.4,
    z0: -88.8,
    z1: -84.0,
    height: 1.08,
    front: 'east',
    secondaryFront: 'south',
    fasciaBg: '#f7f5f0',
    fasciaFg: '#282522',
    accent: '#b99352',
    lowCounter: true,
  },
  {
    id: '4f-largo',
    floor: 4,
    y: 15,
    name: 'Parfait & Gelato LARGO',
    sub: 'DESSERT CAFE & PARFAITERIE',
    theme: 'largo',
    x0: -106.0,
    x1: -93.0,
    z0: -102.6,
    z1: -95.0,
    height: 2.68,
    front: 'south',
    fasciaBg: '#463332',
    fasciaFg: '#fff4e6',
    accent: '#e2a898',
  },
  {
    id: '4f-restroom',
    floor: 4,
    y: 15,
    name: 'お手洗い · RESTROOMS',
    sub: '4F WEST · ACCESSIBLE WC',
    theme: 'restroom',
    x0: -118.4,
    x1: -109.5,
    z0: -102.6,
    z1: -95.0,
    height: 2.68,
    front: 'south',
    fasciaBg: '#2b2724',
    fasciaFg: '#faf4e8',
    accent: '#c8ab78',
  },
  {
    id: '4f-space',
    floor: 4,
    y: 15,
    name: 'SPACE. · COMMON GAL',
    sub: 'CREATOR POP-UP & APPAREL',
    theme: 'closet',
    x0: -118.4,
    x1: -110.5,
    z0: -91.5,
    z1: -79.0,
    height: 2.68,
    front: 'east',
    fasciaBg: '#ebe7e1',
    fasciaFg: '#1f2024',
    accent: '#9c8f80',
  },
  {
    id: '4f-pamm',
    floor: 4,
    y: 15,
    name: 'PAMM',
    sub: 'HOMEWEAR & TEXTILE ART',
    theme: 'closet',
    x0: -118.4,
    x1: -110.5,
    z0: -78.2,
    z1: -67.5,
    height: 2.68,
    front: 'east',
    fasciaBg: '#dfd7cc',
    fasciaFg: '#282524',
    accent: '#c48674',
  },
  {
    id: '4f-harvest-201lab',
    floor: 4,
    y: 15,
    name: 'THE HARVEST KITCHEN · 201LAB',
    sub: 'TABLEWARE & LIFESTYLE GOODS',
    theme: 'closet',
    x0: -104.0,
    x1: -92.5,
    z0: -88.0,
    z1: -76.5,
    height: 2.68,
    front: 'east',
    secondaryFront: 'west',
    fasciaBg: '#f3ede3',
    fasciaFg: '#2c2722',
    accent: '#b69062',
  },
  {
    id: '4f-nose-shop',
    floor: 4,
    y: 15,
    name: 'NOSE SHOP',
    sub: 'NICHE PERFUME GALLERY',
    theme: 'noseShop',
    x0: -104.0,
    x1: -91.0,
    z0: -65.0,
    z1: -59.0,
    height: 2.68,
    front: 'north',
    fasciaBg: '#232028',
    fasciaFg: '#fff8ec',
    accent: '#e26a8b',
  },
  {
    id: '4f-pandora',
    floor: 4,
    y: 15,
    name: 'PANDORA',
    sub: 'isetan Accessories · 12/1 NEW',
    theme: 'accessories',
    x0: -86.5,
    x1: -76.5,
    z0: -65.0,
    z1: -59.0,
    height: 2.68,
    front: 'north',
    fasciaBg: '#f9f2f4',
    fasciaFg: '#242024',
    accent: '#e49db4',
  },
  {
    id: '4f-daylily-kenele',
    floor: 4,
    y: 15,
    name: 'DAYLILY · KENELE STAND',
    sub: '12/1 NEW · WELLNESS & MINIATURE',
    theme: 'accessories',
    x0: -74.5,
    x1: -62.5,
    z0: -65.0,
    z1: -59.0,
    height: 2.68,
    front: 'north',
    fasciaBg: '#f5ede5',
    fasciaFg: '#322620',
    accent: '#d27358',
  },
  {
    id: '4f-siena-rose',
    floor: 4,
    y: 15,
    name: 'SIENA ROSE',
    sub: 'isetan Accessories · 12/1 NEW',
    theme: 'accessories',
    x0: -60.5,
    x1: -49.5,
    z0: -65.0,
    z1: -59.0,
    height: 2.68,
    front: 'north',
    fasciaBg: '#f4ede4',
    fasciaFg: '#362d26',
    accent: '#c9a672',
  },
  {
    id: '4f-festaria',
    floor: 4,
    y: 15,
    name: 'festaria bijou SOPHIA',
    sub: 'FINE JEWELRY · 12/1 NEW',
    theme: 'accessories',
    x0: -47.5,
    x1: -36.5,
    z0: -65.0,
    z1: -59.0,
    height: 2.68,
    front: 'north',
    fasciaBg: '#22222a',
    fasciaFg: '#fff7e8',
    accent: '#d6b779',
  },
  {
    id: '4f-the-kiss',
    floor: 4,
    y: 15,
    name: 'THE KISS+',
    sub: 'isetan Accessories · 12/1 NEW',
    theme: 'accessories',
    x0: -34.5,
    x1: -28.0,
    z0: -72.5,
    z1: -66.5,
    height: 2.68,
    front: 'west',
    secondaryFront: 'south',
    fasciaBg: '#f9f0f3',
    fasciaFg: '#34242b',
    accent: '#d97898',
  },

  // ---- 5F (y = 18, H = 3.50 m): Disney Store Flagship + chano-ma + Direct Toki-no-Hiroba Entry ----
  {
    id: '5f-disney-store',
    floor: 5,
    y: 18,
    name: 'Disney store',
    sub: 'LUCUA 1100 5F FLAGSHIP CASTLE',
    theme: 'disney',
    x0: -92.0,
    x1: -72.0,
    z0: -64.5,
    z1: -52.8,
    height: 3.5,
    front: 'north',
    fasciaBg: '#faf3e4',
    fasciaFg: '#4c3824',
    accent: '#d8b464',
    walkIn: true,
  },
  {
    id: '5f-chanoma',
    floor: 5,
    y: 18,
    name: 'chano-ma',
    sub: 'CONTEMPORARY TEA & LOUNGE CAFE',
    theme: 'chanoma',
    x0: -42.5,
    x1: -28.0,
    z0: -102.6,
    z1: -86.8,
    height: 3.5,
    front: 'west',
    secondaryFront: 'south',
    fasciaBg: '#f7f3eb',
    fasciaFg: '#423932',
    accent: '#d8c2a0',
    walkIn: true,
  },
  {
    id: '5f-js-relume',
    floor: 5,
    y: 18,
    name: 'JOURNAL STANDARD relume',
    sub: 'CASUAL & CALIFORNIA STYLE',
    theme: 'fashion',
    x0: -106.5,
    x1: -92.5,
    z0: -102.6,
    z1: -94.5,
    height: 3.5,
    front: 'south',
    fasciaBg: '#3d3732',
    fasciaFg: '#f8f2e7',
    accent: '#c2a47c',
  },
  {
    id: '5f-restroom',
    floor: 5,
    y: 18,
    name: 'お手洗い · RESTROOMS',
    sub: '5F WEST · ACCESSIBLE WC',
    theme: 'restroom',
    x0: -118.4,
    x1: -109.5,
    z0: -102.6,
    z1: -95.0,
    height: 3.5,
    front: 'south',
    fasciaBg: '#2b2724',
    fasciaFg: '#faf4e8',
    accent: '#c8ab78',
  },
  {
    id: '5f-nano-universe',
    floor: 5,
    y: 18,
    name: 'nano・universe',
    sub: 'TOKYO MODERN SELECT SHOP',
    theme: 'fashion',
    x0: -78.0,
    x1: -56.5,
    z0: -102.6,
    z1: -94.0,
    height: 3.5,
    front: 'south',
    fasciaBg: '#232428',
    fasciaFg: '#ffffff',
    accent: '#b4a288',
  },
  {
    id: '5f-natural-beauty',
    floor: 5,
    y: 18,
    name: 'NATURAL BEAUTY BASIC',
    sub: 'EVERYDAY REFINED WARDROBE',
    theme: 'fashion',
    x0: -76.0,
    x1: -60.5,
    z0: -89.5,
    z1: -83.5,
    height: 3.5,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#ebe4da',
    fasciaFg: '#2b2724',
    accent: '#bfa68a',
  },
  {
    id: '5f-slobe-iena',
    floor: 5,
    y: 18,
    name: 'SLOBE IÉNA · COCO DEAL',
    sub: 'FRENCH CHIC & FEMININE CASUAL',
    theme: 'fashion',
    x0: -54.5,
    x1: -42.0,
    z0: -87.5,
    z1: -76.5,
    height: 3.5,
    front: 'west',
    secondaryFront: 'south',
    fasciaBg: '#f4efe7',
    fasciaFg: '#282524',
    accent: '#c9a482',
  },
  {
    id: '5f-tullys',
    floor: 5,
    y: 18,
    name: "TULLY'S COFFEE & TEA",
    sub: 'SPECIALTY COFFEE & LEAF TEA',
    theme: 'tullys',
    x0: -118.4,
    x1: -110.0,
    z0: -91.5,
    z1: -81.5,
    height: 3.5,
    front: 'east',
    fasciaBg: '#4c3e35',
    fasciaFg: '#f5e8d4',
    accent: '#c87e3c',
  },
  {
    id: '5f-ragtag',
    floor: 5,
    y: 18,
    name: 'RAGTAG',
    sub: 'DESIGNER ARCHIVE & CURATED',
    theme: 'ragtag',
    x0: -118.4,
    x1: -110.0,
    z0: -80.5,
    z1: -64.5,
    height: 3.5,
    front: 'east',
    fasciaBg: '#25262a',
    fasciaFg: '#ffffff',
    accent: '#d6c6a8',
  },
  {
    id: '5f-jins',
    floor: 5,
    y: 18,
    name: 'JINS',
    sub: 'EYEWEAR · MAGNIFY LIFE',
    theme: 'jins',
    x0: -104.5,
    x1: -91.0,
    z0: -89.0,
    z1: -83.5,
    height: 3.5,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#9a938b',
    fasciaFg: '#6c1824',
    accent: '#6c1824',
  },
  {
    id: '5f-shopin',
    floor: 5,
    y: 18,
    name: 'Shop in',
    sub: 'SELECT COSMETICS & BEAUTY',
    theme: 'shopin',
    x0: -104.5,
    x1: -91.0,
    z0: -79.5,
    z1: -72.5,
    height: 3.5,
    front: 'north',
    secondaryFront: 'east',
    fasciaBg: '#efe3e6',
    fasciaFg: '#32282c',
    accent: '#d98ca4',
  },
  {
    id: '5f-arpege',
    floor: 5,
    y: 18,
    name: 'Arpege story',
    sub: 'ELEGANT DAILY FASHION',
    theme: 'fashion',
    x0: -69.5,
    x1: -59.5,
    z0: -60.5,
    z1: -52.8,
    height: 3.5,
    front: 'north',
    fasciaBg: '#f6f1eb',
    fasciaFg: '#312b28',
    accent: '#cfb094',
  },
  {
    id: '5f-rose-bud',
    floor: 5,
    y: 18,
    name: 'ROSE BUD',
    sub: 'TREND APPAREL & SHOES',
    theme: 'fashion',
    x0: -58.5,
    x1: -49.0,
    z0: -60.5,
    z1: -52.8,
    height: 3.5,
    front: 'north',
    fasciaBg: '#2e2a2c',
    fasciaFg: '#faf4ec',
    accent: '#d87a8c',
  },
  {
    id: '5f-charles-keith',
    floor: 5,
    y: 18,
    name: 'CHARLES & KEITH',
    sub: '11/28 NEW · BAGS & FOOTWEAR',
    theme: 'charlesKeith',
    x0: -48.0,
    x1: -37.5,
    z0: -60.5,
    z1: -52.8,
    height: 3.5,
    front: 'north',
    secondaryFront: 'east',
    fasciaBg: '#1c1c1f',
    fasciaFg: '#ffffff',
    accent: '#d5c7b2',
  },
  {
    id: '5f-qpot',
    floor: 5,
    y: 18,
    name: 'Q-pot.',
    sub: 'SWEETS INSPIRED ACCESSORIES',
    theme: 'qpot',
    x0: -48.0,
    x1: -39.5,
    z0: -74.0,
    z1: -69.5,
    height: 3.5,
    front: 'south',
    secondaryFront: 'east',
    fasciaBg: '#5c3c2e',
    fasciaFg: '#fff5e4',
    accent: '#f0b8c8',
  },

  // ---- 6F (y = 22, H = 3.18 m): LUCUA OUTDOOR from ALBi + ABC-MART GRAND STAGE ----
  {
    id: '6f-montbell',
    floor: 6,
    y: 22,
    name: 'mont-bell',
    sub: 'LUCUA OUTDOOR · FUNCTION IS BEAUTY',
    theme: 'montbell',
    x0: -58.0,
    x1: -28.0,
    z0: -102.6,
    z1: -92.0,
    height: 3.18,
    front: 'south',
    fasciaBg: '#6c4830',
    fasciaFg: '#f4ffff',
    accent: '#3098d8',
  },
  {
    id: '6f-keen',
    floor: 6,
    y: 22,
    name: 'KEEN',
    sub: 'HYBRID OUTDOOR FOOTWEAR',
    theme: 'outdoor',
    x0: -84.5,
    x1: -60.0,
    z0: -102.6,
    z1: -94.0,
    height: 3.18,
    front: 'south',
    fasciaBg: '#3b3834',
    fasciaFg: '#ffcf38',
    accent: '#f0b428',
  },
  {
    id: '6f-snowpeak',
    floor: 6,
    y: 22,
    name: 'Snow Peak',
    sub: 'CAMPING GEAR & OUTDOOR APPAREL',
    theme: 'snowpeak',
    x0: -106.5,
    x1: -92.5,
    z0: -102.6,
    z1: -90.5,
    height: 3.18,
    front: 'east',
    secondaryFront: 'south',
    fasciaBg: '#2e2b28',
    fasciaFg: '#f5f2ec',
    accent: '#b68c5e',
  },
  {
    id: '6f-foxfire',
    floor: 6,
    y: 22,
    name: 'Foxfire',
    sub: 'NATURE FIELDWEAR',
    theme: 'outdoor',
    x0: -106.5,
    x1: -93.5,
    z0: -89.5,
    z1: -84.0,
    height: 3.18,
    front: 'east',
    fasciaBg: '#3f523a',
    fasciaFg: '#f7f1e3',
    accent: '#c48642',
  },
  {
    id: '6f-restroom',
    floor: 6,
    y: 22,
    name: 'お手洗い · RESTROOMS',
    sub: '6F WEST · ACCESSIBLE WC',
    theme: 'restroom',
    x0: -118.4,
    x1: -109.5,
    z0: -102.6,
    z1: -95.0,
    height: 3.18,
    front: 'south',
    fasciaBg: '#2b2724',
    fasciaFg: '#faf4e8',
    accent: '#c8ab78',
  },
  {
    id: '6f-gramicci-danner',
    floor: 6,
    y: 22,
    name: 'Gramicci · Danner',
    sub: 'CLIMBING APPAREL & HERITAGE BOOTS',
    theme: 'outdoor',
    x0: -84.0,
    x1: -72.0,
    z0: -85.5,
    z1: -80.2,
    height: 3.18,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#5a3d2b',
    fasciaFg: '#fff5e4',
    accent: '#c95c34',
  },
  {
    id: '6f-merrell-fjallraven',
    floor: 6,
    y: 22,
    name: 'MERRELL · FJÄLLRÄVEN',
    sub: 'TRAIL FOOTWEAR & NORDIC PACKS',
    theme: 'outdoor',
    x0: -70.0,
    x1: -59.0,
    z0: -85.5,
    z1: -80.2,
    height: 3.18,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#4e3f32',
    fasciaFg: '#fff8ec',
    accent: '#d9483b',
  },
  {
    id: '6f-top-of-the-hill',
    floor: 6,
    y: 22,
    name: 'TOP OF THE HILL',
    sub: 'VINTAGE & AMERICAN CASUAL',
    theme: 'outdoor',
    x0: -55.0,
    x1: -40.5,
    z0: -77.6,
    z1: -71.6,
    height: 3.18,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#332d2a',
    fasciaFg: '#f8eedc',
    accent: '#cc8a46',
  },
  {
    id: '6f-oshmans',
    floor: 6,
    y: 22,
    name: "OSHMAN'S",
    sub: '12/12 NEW · ACTIVE & OUTDOOR LIFESTYLE',
    theme: 'oshmans',
    x0: -54.0,
    x1: -28.0,
    z0: -63.5,
    z1: -52.8,
    height: 3.18,
    front: 'north',
    fasciaBg: '#8b8d8e',
    fasciaFg: '#ffaa1d',
    accent: '#ff8c1a',
  },
  {
    id: '6f-af-country',
    floor: 6,
    y: 22,
    name: 'A&F COUNTRY',
    sub: 'EXPEDITION & CAMPING GEAR',
    theme: 'outdoor',
    x0: -72.0,
    x1: -55.5,
    z0: -63.5,
    z1: -52.8,
    height: 3.18,
    front: 'north',
    fasciaBg: '#4c3a2b',
    fasciaFg: '#f8f0dc',
    accent: '#8ca052',
  },
  {
    id: '6f-lakole',
    floor: 6,
    y: 22,
    name: 'LAKOLE',
    sub: 'DAILY LIFE GOODS & APPAREL',
    theme: 'lakole',
    x0: -89.5,
    x1: -73.5,
    z0: -63.5,
    z1: -52.8,
    height: 3.18,
    front: 'north',
    fasciaBg: '#efece6',
    fasciaFg: '#242528',
    accent: '#a29b90',
  },
  {
    id: '6f-abcmart',
    floor: 6,
    y: 22,
    name: 'ABC-MART GRAND STAGE',
    sub: 'SNEAKERS & STREET CULTURE FLAGSHIP',
    theme: 'abcmart',
    x0: -118.4,
    x1: -95.0,
    z0: -81.0,
    z1: -55.0,
    height: 3.18,
    front: 'east',
    fasciaBg: '#1e1f21',
    fasciaFg: '#ffffff',
    accent: '#58d672',
    walkIn: true,
  },
] as const

// Authentic 2026-12-15 East-Zone Renovation Hoarding on 4F (※改装中)
export const LUCUA1100_MID_HOARDINGS: readonly Lucua1100HoardingSpec[] = [
  {
    id: '4f-east-renovation-hoarding',
    floor: 4,
    y: 15,
    box: { x0: -55.5, x1: -35.8, z0: -94.0, z1: -75.0 },
    height: 2.66,
    brand: 'LUCUA 1100  4F',
    title: '※ 改装中',
    subtitle: 'リニューアルオープン準備中',
    note: 'UNDER RENOVATION · LUCUA 1100 4F EAST ZONE',
  },
] as const

// Suspended corridor directional blades (authentic per-floor styles from #231)
export const LUCUA1100_MID_BLADES: readonly Lucua1100BladeSpec[] = [
  {
    id: '1f-blade-west',
    floor: 1,
    y: 0,
    mountY: 3.45,
    x: -78.2,
    z: -72.2,
    w: 2.8,
    h: 0.46,
    rotY: Math.PI / 2,
    bg: '#f2efe9',
    fg: '#242220',
    accent: '#c8a674',
    frontJp: '2F イセタン アーバンマーケット · 3F @cosme ↑',
    frontEn: '2F Urban Market · 3F @cosme OSAKA',
    backJp: '← トイレ · インフォメーション · TAXI · P ↑',
    backEn: 'Restrooms · Info · Taxi · Bus',
  },
  {
    id: '1f-blade-east',
    floor: 1,
    y: 0,
    mountY: 3.45,
    x: -44.2,
    z: -72.2,
    w: 2.8,
    h: 0.46,
    rotY: Math.PI / 2,
    bg: '#f2efe9',
    fg: '#242220',
    accent: '#c8a674',
    frontJp: 'アトリウム側エレベーター · LUCUA 1F ↑',
    frontEn: 'Atrium Lift (1F-6F) · LUCUA East',
    backJp: '中央エスカレーター (2F–6F) · JR高速バス ↑',
    backEn: 'Central Escalators (2F-6F) · JR Bus',
  },
  {
    id: '2f-blade-core',
    floor: 2,
    y: 6,
    mountY: 9.65,
    x: -61.2,
    z: -76.2,
    w: 3.2,
    h: 0.52,
    rotY: -Math.PI / 2,
    bg: '#232022',
    fg: '#fffaf0',
    accent: '#e26a96',
    frontJp: '3F @cosme OSAKA · 5F ディズニーストア · 6F OUTDOOR ↑',
    frontEn: '3F @cosme · 5F Disney Store · 6F Outdoor',
    backJp: 'アトリウム広場 · LUCUA 2F · 伊右衛門カフェ ↑',
    backEn: 'Atrium Plaza · LUCUA East · Iyemon Cafe',
  },
  {
    id: '3f-blade-atrium',
    floor: 3,
    y: 12,
    mountY: 14.32,
    x: -36.8,
    z: -67.0,
    w: 2.6,
    h: 0.36,
    rotY: Math.PI / 2,
    bg: '#6d543e',
    fg: '#fffaf0',
    accent: '#d6b684',
    frontJp: 'LUCUA 連絡通路 · JR連絡橋口 ↑',
    frontEn: 'LUCUA Bridge · JR Bridge Gate',
    backJp: '@cosme OSAKA · 中央エスカレーター ↑',
    backEn: '@cosme OSAKA · Central Escalators',
  },
  {
    id: '3f-blade-west',
    floor: 3,
    y: 12,
    mountY: 14.32,
    x: -82.5,
    z: -72.2,
    w: 2.6,
    h: 0.36,
    rotY: Math.PI / 2,
    bg: '#6d543e',
    fg: '#fffaf0',
    accent: '#d6b684',
    frontJp: '4F isetan Closet · 5F ディズニーストア ↑',
    frontEn: '4F isetan Closet · 5F Disney Store',
    backJp: 'A.P.C. · Aesop · うめきた側エレベーター ↑',
    backEn: 'A.P.C. · Aesop · Umekita Lift',
  },
  {
    id: '4f-blade-closet',
    floor: 4,
    y: 15,
    mountY: 17.32,
    x: -86.5,
    z: -74.2,
    w: 2.6,
    h: 0.36,
    rotY: Math.PI / 2,
    bg: '#d96f98',
    fg: '#ffffff',
    accent: '#f8d8e6',
    frontJp: 'isetan Closet · isetan Accessories ↑',
    frontEn: 'isetan Closet · isetan Accessories',
    backJp: 'パスファインダー · パフェ LARGO · お手洗い ↑',
    backEn: 'Pathfinder Cafe · LARGO · Restrooms',
  },
  {
    id: '4f-blade-south',
    floor: 4,
    y: 15,
    mountY: 17.32,
    x: -60.5,
    z: -70.0,
    w: 2.6,
    h: 0.36,
    rotY: Math.PI / 2,
    bg: '#d96f98',
    fg: '#ffffff',
    accent: '#f8d8e6',
    frontJp: 'アトリウム側エレベーター · THE KISS+ ↑',
    frontEn: 'Atrium Lift (1F-6F) · isetan Accessories',
    backJp: '中央エスカレーター (3F / 5F) · NOSE SHOP ↑',
    backEn: 'Escalators (3F / 5F) · NOSE SHOP',
  },
  {
    id: '5f-blade-toki',
    floor: 5,
    y: 18,
    mountY: 20.82,
    x: -34.2,
    z: -59.0,
    w: 3.0,
    h: 0.44,
    rotY: Math.PI / 2,
    bg: '#2c2928',
    fg: '#fffaf2',
    accent: '#d97a9c',
    frontJp: '時空の広場 · LUCUA 5F · 大丸梅田店 ↑',
    frontEn: 'Toki-no-Hiroba · LUCUA 5F · Daimaru',
    backJp: 'ディズニーストア · 中央エスカレーター ↑',
    backEn: 'Disney Store · Central Escalators',
  },
  {
    id: '5f-blade-center',
    floor: 5,
    y: 18,
    mountY: 20.82,
    x: -79.5,
    z: -74.2,
    w: 3.0,
    h: 0.44,
    rotY: Math.PI / 2,
    bg: '#2c2928',
    fg: '#fffaf2',
    accent: '#d97a9c',
    frontJp: '6F LUCUA OUTDOOR · chano-ma · 時空の広場 ↑',
    frontEn: '6F LUCUA OUTDOOR · chano-ma · Toki Plaza',
    backJp: 'ディズニーストア · JINS · Shop in · TULLYS ↑',
    backEn: 'Disney Store · JINS · Shop in · TULLYS',
  },
  {
    id: '6f-blade-outdoor',
    floor: 6,
    y: 22,
    mountY: 24.52,
    x: -60.0,
    z: -74.2,
    w: 3.0,
    h: 0.44,
    rotY: Math.PI / 2,
    bg: '#384c32',
    fg: '#fffaf0',
    accent: '#e0a448',
    frontJp: "mont-bell · OSHMAN'S · アトリウム側EV ↑",
    frontEn: "mont-bell · OSHMAN'S · Atrium Lift",
    backJp: 'ABC-MART GRAND STAGE · Snow Peak · KEEN ↑',
    backEn: 'ABC-MART GRAND STAGE · Snow Peak · KEEN',
  },
] as const

// ----------------------------------------------------------------------------
// 4. Floorplan Assembly (Floors, Escalators, Collision Blocks, Lanes & 6 Pins)
// ----------------------------------------------------------------------------

export const lucua1100MidPlan = floorplan()
const g = lucua1100MidPlan.at()
const pi = Math.PI
const halfPi = pi / 2

// 4a. Cleanly split walkable 'gallery' floor slabs on 3F–6F around every escalator well & 吹抜 void
export const LUCUA1100_MID_FLOOR_SLABS: Readonly<Record<3 | 4 | 5 | 6, readonly Box2D[]>> = {
  3: subtractBoxes(LUCUA1100_MID_ENVELOPES[3], floorHolesFor(3)),
  4: subtractBoxes(LUCUA1100_MID_ENVELOPES[4], floorHolesFor(4)),
  5: subtractBoxes(LUCUA1100_MID_ENVELOPES[5], floorHolesFor(5)),
  6: subtractBoxes(LUCUA1100_MID_ENVELOPES[6], floorHolesFor(6)),
}

for (const floor of [3, 4, 5, 6] as const) {
  const y = LUCUA1100_MID_Y[floor]
  for (const r of LUCUA1100_MID_FLOOR_SLABS[floor]) {
    g.floor(y, r.x0, r.z0, r.x1, r.z1, 'gallery')
  }
}

// Opened portal threshold connector slabs (3F Sky West ×2, 3F Atrium West, 5F Toki West, 5F Atrium NW)
for (const portal of Object.values(LUCUA1100_MID_PORTALS)) {
  const s = portal.slab
  g.floor(portal.y, s.x0, s.z0, s.x1, s.z1, 'gallery')
}

// 4b. Central Criss-Cross Paired Escalator Core (1F -> 2F -> 3F -> 4F -> 5F -> 6F)
for (const esc of LUCUA1100_MID_ESCALATORS) {
  g.stairs(esc.fromY, esc.from[0], esc.from[1], esc.to[0], esc.to[1], esc.w, 'pair', esc.toY - esc.fromY)
}
export const lucua1100MidRamps: readonly Ramp[] = lucua1100MidPlan.ramps

// 4c. Central Escalator Core Divider Spines (closes the 0.56 m gap between South & North banks cleanly)
export const LUCUA1100_ESC_SPINES: readonly {
  readonly floor: Lucua1100FloorNum
  readonly y: number
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
}[] = [
  { floor: 2, y: 6, x0: -75.8, x1: -64.6, z0: -74.38, z1: -74.02, height: 1.12 },
  { floor: 3, y: 12, x0: -74.0, x1: -67.6, z0: -74.38, z1: -74.02, height: 1.12 },
  { floor: 4, y: 15, x0: -74.0, x1: -67.6, z0: -74.38, z1: -74.02, height: 1.12 },
  { floor: 5, y: 18, x0: -74.0, x1: -67.6, z0: -74.38, z1: -74.02, height: 1.12 },
  { floor: 6, y: 22, x0: -74.0, x1: -66.0, z0: -74.38, z1: -74.02, height: 1.12 },
] as const

for (const s of LUCUA1100_ESC_SPINES) {
  g.block(s.y, (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.x1 - s.x0, s.z1 - s.z0, 0, s.height)
}

// Under-escalator enclosed plinth on 1F (blocks the low-clearance underside of 1F->2F east half cleanly)
g.block(0, -67.1, LUCUA1100_ESC_SOUTH_Z, 5.4, 3.3, 0, 2.5)

// 4d. Shop, Island, Walk-in Flagship & Hoarding Collision Blocks
function addBlock(y: number, x0: number, x1: number, z0: number, z1: number, h: number) {
  g.block(y, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, h)
}

for (const shop of LUCUA1100_MID_SHOPS) {
  if (!shop.walkIn) {
    addBlock(shop.y, shop.x0, shop.x1, shop.z0, shop.z1, shop.height)
    continue
  }
  if (shop.id === '5f-disney-store') {
    // Walk-in castle boutique: solid back cash-wrap + side walls + framed 7.6 m castle entry arch + center table
    addBlock(18, -92.0, -72.0, -56.0, -52.8, 3.5) // South Cinderella cash-wrap & backdrop wall
    addBlock(18, -92.0, -89.4, -64.5, -56.04, 3.5) // West Baroque shelving wall
    addBlock(18, -74.6, -72.0, -64.5, -56.04, 3.5) // East merchandise wall
    addBlock(18, -89.36, -85.8, -64.5, -63.5, 3.5) // North-west castle portal flank
    addBlock(18, -78.2, -74.64, -64.5, -63.5, 3.5) // North-east castle portal flank
    addBlock(18, -83.5, -80.5, -60.5, -58.5, 1.65) // Central Baroque plush/D-TECH display table
  } else if (shop.id === '5f-chanoma') {
    // Walk-in serene all-white lounge: back kitchen & north/east raised mattress seating; open SW dining preview
    addBlock(18, -42.5, -28.0, -102.6, -98.8, 3.5) // North kitchen & draped back wall
    addBlock(18, -32.2, -28.0, -98.76, -86.8, 3.5) // East raised white mattress lounge (小上がり)
    addBlock(18, -38.8, -35.8, -94.5, -90.2, 0.85) // Central cafe table cluster
  } else if (shop.id === '6f-abcmart') {
    // Walk-in sneaker flagship: west sneaker wall + N/S flank bays + 16 m wide open east portal + 2 plinths
    addBlock(22, -118.4, -114.2, -81.0, -55.0, 3.18) // West sneaker display wall
    addBlock(22, -114.16, -95.0, -81.0, -76.2, 3.18) // North apparel & sneaker flank
    addBlock(22, -114.16, -95.0, -59.8, -55.0, 3.18) // South apparel & sneaker flank
    addBlock(22, -107.2, -104.2, -72.5, -69.5, 1.35) // North sneaker display plinth
    addBlock(22, -107.2, -104.2, -66.5, -63.5, 1.35) // South sneaker display plinth
  }
}

// 4F East Renovation Hoarding collision block
for (const h of LUCUA1100_MID_HOARDINGS) {
  addBlock(h.y, h.box.x0, h.box.x1, h.box.z0, h.box.z1, h.height)
}

// 6F LUCUA OUTDOOR camp-tent & umbrella feature island (cleanly clear of escalator & corridors)
export const LUCUA1100_6F_CAMP_DISPLAY: Box2D = { x0: -83.2, x1: -79.4, z0: -78.2, z1: -75.0 }
addBlock(22, LUCUA1100_6F_CAMP_DISPLAY.x0, LUCUA1100_6F_CAMP_DISPLAY.x1, LUCUA1100_6F_CAMP_DISPLAY.z0, LUCUA1100_6F_CAMP_DISPLAY.z1, 1.85)

// Freestanding architectural feature columns (2F terrazzo, 3F @cosme yellow-dot, 6F terracotta)
// and 6F mont-bell Monta-Bear mascot plinth (single source of truth for collision & art).
export const LUCUA1100_MID_COLUMNS = [
  { id: '2f-col-east', floor: 2 as const, y: 6, x: -61.5, z: -80.2, size: 1.04, height: 4.88 },
  { id: '2f-col-west', floor: 2 as const, y: 6, x: -81.0, z: -76.5, size: 1.04, height: 4.88 },
  { id: '3f-cosme-col-w', floor: 3 as const, y: 12, x: -54.4, z: -82.6, size: 1.06, height: 2.66 },
  { id: '3f-cosme-col-e', floor: 3 as const, y: 12, x: -45.2, z: -82.6, size: 1.06, height: 2.66 },
  { id: '6f-col-montbell-w', floor: 6 as const, y: 22, x: -51.0, z: -91.5, size: 0.9, height: 3.16 },
  { id: '6f-col-montbell-e', floor: 6 as const, y: 22, x: -36.0, z: -91.5, size: 0.9, height: 3.16 },
  { id: '6f-col-outdoor-w', floor: 6 as const, y: 22, x: -77.0, z: -86.5, size: 0.9, height: 3.16 },
] as const

for (const col of LUCUA1100_MID_COLUMNS) {
  g.block(col.y, col.x, col.z, col.size, col.size, 0, col.height)
}

export const LUCUA1100_6F_BEAR_POS = { x: -40.2, y: 22, z: -91.45, size: 0.92, height: 2.0 } as const
g.block(
  LUCUA1100_6F_BEAR_POS.y,
  LUCUA1100_6F_BEAR_POS.x,
  LUCUA1100_6F_BEAR_POS.z,
  LUCUA1100_6F_BEAR_POS.size,
  LUCUA1100_6F_BEAR_POS.size,
  0,
  LUCUA1100_6F_BEAR_POS.height,
)

// 4e. Perimeter glazed balcony / exterior inner framing guards on 3F–6F (strictly inside envelope!)
//     4F & 6F have NO cross-wing bridge — full-height glazed balcony overlook along x = -27.2.
//     Leave all 5 opened portals on 3F & 5F 100% unobstructed!
for (const floor of [3, 4, 5, 6] as const) {
  const y = LUCUA1100_MID_Y[floor]
  const env = LUCUA1100_MID_ENVELOPES[floor]
  const h = LUCUA1100_MID_CEILINGS[floor].clear
  // East Atrium-facing inner glass wall (x = -27.28.. -27.16), split around 3F & 5F portals + Atrium lift shaft
  const eastGaps: readonly [number, number][] =
    floor === 3
      ? [
          [-81.0, -78.0], // lucua1100Atrium shaft
          [-68.3, -65.6], // 3F Atrium West portal
        ]
      : floor === 5
        ? [
            [-81.0, -78.0], // lucua1100Atrium shaft
            [-68.6, -65.6], // 5F Atrium North West portal
            [-61.6, -56.4], // 5F Toki Plaza West portal
          ]
        : [[-81.0, -78.0]] // 4F & 6F: continuous glazed balcony overlook (NO bridge!)
  let cz = env.z0
  for (const [g0, g1] of eastGaps) {
    if (g0 > cz + 0.1) addBlock(y, -27.32, -27.16, cz, g0, h)
    cz = Math.max(cz, g1)
  }
  if (env.z1 > cz + 0.1) addBlock(y, -27.32, -27.16, cz, env.z1, h)
}

// ----------------------------------------------------------------------------
// 5. Camera Ceilings (exported for cameraCeilings.ts with escalator & void holes)
// ----------------------------------------------------------------------------

export const lucua1100MidCameraCeilings: readonly Lucua1100CameraCeilingSpec[] = ([3, 4, 5, 6] as const).flatMap(
  (floor) => {
    const y = LUCUA1100_MID_Y[floor]
    const spec = LUCUA1100_MID_CEILINGS[floor]
    const tiles = subtractBoxes(LUCUA1100_MID_ENVELOPES[floor], ceilingHolesFor(floor))
    return tiles.map((tile, idx) => ({
      id: `lucua1100_${floor}f_ceil_${idx}`,
      y,
      clear: spec.clear,
      top: spec.nextFloorY,
      outline: boxToRing(tile),
      ramps: [],
    }))
  },
)

// ----------------------------------------------------------------------------
// 6. Six Iconic Searchable Landmark Pins (Budget-Friendly, Zero CJK in `en`)
// ----------------------------------------------------------------------------

g.pin(
  6,
  -70.2,
  -80.2,
  'lucua1100UrbanMarket2f',
  'mall',
  'LUCUA 1100 2F · 伊势丹都市市集',
  'LUCUA 1100 2F · isetan Urban Market',
  'ルクア イーレ 2F イセタン アーバンマーケット',
  'LUCUA 1100 二层挑空三层中庭下方的伊势丹都市市集，白色大理石地面与三环吊灯环绕美妆、精品与咖啡甜点区，并衔接中央交叉扶梯直上 3F–6F。',
  'White-marble concourse beneath the triple-height interior atrium of LUCUA 1100 2F, surrounded by isetan Urban Market, cosmetics boutiques, cafes and the central criss-cross escalators to 3F-6F.',
)

g.pin(
  12,
  -45.5,
  -85.5,
  'lucua1100Cosme3f',
  'mall',
  'LUCUA 1100 3F · @cosme OSAKA',
  'LUCUA 1100 3F · @cosme OSAKA',
  'ルクア イーレ 3F @cosme OSAKA',
  '占据 LUCUA 1100 三层东半区的西日本最大美妆旗舰店 @cosme OSAKA，以发光方格美妆大赏墙与重叠圆盘天花为标志，毗邻 3F 中庭连络口与空中连廊。',
  'Flagship west-Japan beauty hall occupying the east half of LUCUA 1100 3F, featuring its backlit square-grid Best Cosmetics Awards wall and circular disc ceiling right beside the 3F Atrium portal.',
)

g.pin(
  15,
  -78.8,
  -86.5,
  'lucua1100Closet4f',
  'mall',
  'LUCUA 1100 4F · isetan Closet',
  'LUCUA 1100 4F · isetan Closet',
  'ルクア イーレ 4F イセタン クローゼット',
  'LUCUA 1100 四层以水磨石廊道与桦木地板界定 isetan Closet 精选服饰区与 isetan Accessories 饰品区，一侧咖啡吧台俯瞰三层挑空，东侧保留 2026 年改装围挡实景。',
  'LUCUA 1100 4F fashion and jewelry floor pairing isetan Closet and isetan Accessories with Pathfinder coffee overlooking the central triple-height void and the authentic 2026 east renovation zone.',
)

g.pin(
  18,
  -82.0,
  -66.8,
  'lucua1100Disney5f',
  'mall',
  'LUCUA 1100 5F · 迪士尼商店',
  'LUCUA 1100 5F · Disney Store',
  'ルクア イーレ 5F ディズニーストア',
  'LUCUA 1100 五层西南侧童话城堡拱门旗舰店迪士尼商店，与 chano-ma 白色茶廊、JINS、Shop in 及 CHARLES & KEITH 同层，东侧直通 5F 时空广场。',
  'Storybook castle-portal flagship of Disney Store on the southwest side of LUCUA 1100 5F, sharing the floor with chano-ma lounge, JINS, Shop in and direct level access from 5F Toki-no-Hiroba.',
)

g.pin(
  22,
  -56.0,
  -88.5,
  'lucua1100Outdoor6f',
  'mall',
  'LUCUA 1100 6F · LUCUA OUTDOOR',
  'LUCUA 1100 6F · LUCUA OUTDOOR from ALBi',
  'ルクア イーレ 6F ルクア アウトドア フロム アルビ',
  'LUCUA 1100 六层温润木格栅与橡木步道打造的户外主题卖场，汇集 mont-bell、Snow Peak、OSHMAN\'S、KEEN、A&F Country 与 MERRELL 等旗舰户外品牌。',
  'Timber-baffled outdoor lifestyle zone across LUCUA 1100 6F anchored by mont-bell, Snow Peak, OSHMAN\'S, KEEN, A&F Country and MERRELL along rustic light-oak plank walkways.',
)

g.pin(
  22,
  -91.5,
  -68.0,
  'lucua1100AbcMart6f',
  'mall',
  'LUCUA 1100 6F · ABC-MART 旗舰店',
  'LUCUA 1100 6F · ABC-MART GRAND STAGE',
  'ルクア イーレ 6F エービーシー・マート グランドステージ',
  'LUCUA 1100 六层西南侧潮流球鞋旗舰店 ABC-MART GRAND STAGE，以哑光黑门头、银色金属格栅吊顶与抛光混凝土地面呈现鲜明街头质感。',
  'Southwest sneaker and streetwear flagship on LUCUA 1100 6F distinguished by its matte-black fascia, silver metal-slat ceiling with linear LEDs and polished light-grey concrete floor.',
)

export const lucua1100MidPlaces: readonly Place[] = lucua1100MidPlan.pins

// ----------------------------------------------------------------------------
// 7. Pedestrian Circulation Lanes (strictly clear of shops, lifts, voids & esc)
// ----------------------------------------------------------------------------

// 3F (y = 12)
g.lane(12, -108.5, -67.0, -26.5, -67.0, 12) // Main E-W boulevard -> 3F Atrium West portal
g.lane(12, -106.5, -93.0, -106.5, -58.0, 7) // West N-S boulevard -> West Sky Corridor portal
g.lane(12, -84.0, -93.0, -84.0, -67.0, 7) // Central-West N-S spine between voids & escalator
g.lane(12, -57.5, -80.2, -37.0, -80.2, 8) // @cosme OSAKA front concourse
g.lane(12, -40.2, -71.5, -40.2, -58.0, 5) // East Sky Corridor connector

// 4F (y = 15)
g.lane(15, -108.0, -68.5, -36.0, -68.5, 10) // Main South E-W boulevard past isetan Accessories
g.lane(15, -107.5, -93.0, -107.5, -68.5, 6) // West N-S boulevard past SPACE./PAMM
g.lane(15, -88.0, -93.0, -88.0, -68.5, 6) // Mid-West spine past Umekita lift & Pathfinder
g.lane(15, -84.0, -93.5, -58.0, -93.5, 6) // North boulevard along isetan Closet

// 5F (y = 18)
g.lane(18, -107.5, -67.1, -26.5, -67.1, 12) // Main E-W boulevard -> 5F Atrium NW portal
g.lane(18, -70.0, -63.2, -31.5, -63.2, 8) // South boulevard approaching Toki-no-Hiroba foyer
g.lane(18, -35.0, -59.0, -26.5, -59.0, 5) // Direct Toki Plaza West portal entry lane
g.lane(18, -107.5, -92.5, -107.5, -66.0, 6) // West N-S boulevard past TULLYS & RAGTAG
g.lane(18, -86.5, -92.5, -86.5, -67.1, 7) // Mid-West spine -> Disney Store castle portal
g.lane(18, -57.5, -91.5, -57.5, -63.2, 7) // East-Center spine past SLOBE IENA & nano・universe

// 6F (y = 22)
g.lane(22, -91.5, -67.5, -32.0, -67.5, 11) // Main South boulevard (ABC-MART <-> OSHMAN'S)
g.lane(22, -88.5, -89.2, -36.0, -89.2, 10) // North LUCUA OUTDOOR oak promenade (Snow Peak <-> mont-bell)
g.lane(22, -88.5, -91.5, -88.5, -67.5, 6) // West N-S spine past Umekita lift & ABC-MART
g.lane(22, -57.0, -89.2, -57.0, -67.5, 6) // East-Center spine past MERRELL & A&F Country

// ----------------------------------------------------------------------------
// 8. Store Staff & Standing Shopper Meeting Points (all verified clear!)
// ----------------------------------------------------------------------------

// Store staff positioned behind counters strictly inside their shop/counter collision boxes
// (satisfies crowd.test.mjs invariant: walkY(s.x, s.y, s.z, 0.25) === undefined).
export const lucua1100MidStaff: readonly Lucua1100MidStaffSpec[] = [
  // 2F (inside starbucks-marche, truffle-kaldi, dior-shiro, iyemon-lounge)
  { x: -110.8, y: 6, z: -75.6, yaw: pi, role: 'food' },
  { x: -99.6, y: 6, z: -75.6, yaw: pi, role: 'food' },
  { x: -48.5, y: 6, z: -83.0, yaw: pi, role: 'retail' },
  { x: -37.2, y: 6, z: -74.2, yaw: -halfPi, role: 'food' },
  // 3F (inside cosme-north-east, casetify, spick-span, aesop)
  { x: -45.5, y: 12, z: -94.2, yaw: 0, role: 'retail' },
  { x: -44.2, y: 12, z: -76.0, yaw: pi, role: 'retail' },
  { x: -49.5, y: 12, z: -63.4, yaw: pi, role: 'retail' },
  { x: -112.2, y: 12, z: -68.5, yaw: halfPi, role: 'retail' },
  // 4F (inside isetan-closet, pathfinder, pandora, siena-rose)
  { x: -71.0, y: 15, z: -97.4, yaw: 0, role: 'retail' },
  { x: -81.6, y: 15, z: -86.4, yaw: halfPi, role: 'food' },
  { x: -81.5, y: 15, z: -63.8, yaw: pi, role: 'retail' },
  { x: -55.0, y: 15, z: -63.8, yaw: pi, role: 'retail' },
  // 5F (inside disney-store cash-wrap, chanoma east lounge, tullys, charles-keith)
  { x: -82.0, y: 18, z: -54.8, yaw: pi, role: 'retail' },
  { x: -31.0, y: 18, z: -92.0, yaw: -halfPi, role: 'food' },
  { x: -111.2, y: 18, z: -86.5, yaw: halfPi, role: 'food' },
  { x: -42.8, y: 18, z: -59.3, yaw: pi, role: 'retail' },
  // 6F (inside montbell, oshmans, abcmart west wall, snowpeak)
  { x: -43.0, y: 22, z: -93.2, yaw: 0, role: 'retail' },
  { x: -41.0, y: 22, z: -62.3, yaw: pi, role: 'retail' },
  { x: -115.4, y: 22, z: -68.0, yaw: halfPi, role: 'retail' },
  { x: -93.7, y: 22, z: -96.5, yaw: halfPi, role: 'retail' },
] as const

export const lucua1100MidMeetingPoints: readonly Spawn[] = [
  // 2F Urban Market & Cosmetics
  { x: -70.2, y: 6, z: -80.4, yaw: pi },
  { x: -48.5, y: 6, z: -86.4, yaw: 0 },
  { x: -47.5, y: 6, z: -91.2, yaw: pi },
  { x: -40.2, y: 6, z: -74.2, yaw: halfPi },
  // 3F @cosme OSAKA & 吹抜
  { x: -49.5, y: 12, z: -90.6, yaw: pi },
  { x: -41.2, y: 12, z: -90.6, yaw: pi },
  { x: -68.5, y: 12, z: -80.4, yaw: pi },
  { x: -44.2, y: 12, z: -71.0, yaw: pi },
  // 4F isetan Closet, Pathfinder & isetan Accessories
  { x: -78.6, y: 15, z: -85.4, yaw: -halfPi },
  { x: -70.0, y: 15, z: -94.4, yaw: pi },
  { x: -81.5, y: 15, z: -67.0, yaw: 0 },
  { x: -55.0, y: 15, z: -67.0, yaw: 0 },
  // 5F Disney Store, chano-ma & Toki Plaza foyer
  { x: -83.2, y: 18, z: -66.4, yaw: 0 },
  { x: -80.8, y: 18, z: -62.2, yaw: 0 },
  { x: -44.5, y: 18, z: -91.5, yaw: halfPi },
  { x: -32.0, y: 18, z: -59.0, yaw: -halfPi },
  // 6F LUCUA OUTDOOR, mont-bell, OSHMAN'S & ABC-MART GRAND STAGE
  { x: -43.5, y: 22, z: -89.6, yaw: pi },
  { x: -41.0, y: 22, z: -65.8, yaw: 0 },
  { x: -92.5, y: 22, z: -68.0, yaw: -halfPi },
  { x: -64.0, y: 22, z: -87.8, yaw: pi },
] as const
