import type { Place, Point, Ramp, Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'

// ============================================================================
// Phase 1 Stage 1C — LUCUA East Wing 2F–6F Interiors & Twin Escalator Stacks
// Pure-Node spatial & collision contract (ZERO Three.js / core/art.ts imports).
//
// Verified 2026-12-15 reality (official LUCUA East 2F–6F floor maps & photos):
//   - Twin West/East paired escalator stacks (2F->3F->4F->5F->6F) along z=-71.41,
//     aligned cleanly with existing 1F<->2F cores in lucuaLayout.ts.
//   - Hollow L-shaped interior envelopes aligned to the millimeter with #232:
//       3F–4F (y=12, 15): NW [20.2, 40.6] x [-103.2, -65.4]
//                         Main [40.6, 55.5] x [-82.6, -65.4] & [55.5, 115.8] x [-82.6, -58.6]
//       5F–6F (y=18, 22): NW [20.2, 40.6] x [-103.2, -52.2]
//                         Main [40.6, 115.8] x [-82.6, -52.2]
//   - Seamless threshold connector slabs for all 8 opened 3F & 5F portals plus
//     100% clear lift aprons for lucuaEastAtrium (2F–6F) & carillonLift (3F–6F).
//   - 4F & 6F keep NO cross-wing bridge (glazed Atrium overlook only).
//   - All new walkable floor areas use style: 'gallery'.
// ============================================================================

export type Bounds2D = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type LucuaEastFloorY = 12 | 15 | 18 | 22

export type LucuaEastFaceDir = 'north' | 'south' | 'east' | 'west'

export type LucuaEastEscalatorSpec = {
  readonly id:
    | 'west2to3'
    | 'east2to3'
    | 'west3to4'
    | 'east3to4'
    | 'west4to5'
    | 'east4to5'
    | 'west5to6'
    | 'east5to6'
  readonly bank: 'west' | 'east'
  readonly fromY: 6 | 12 | 15 | 18
  readonly toY: 12 | 15 | 18 | 22
  readonly fromFloor: '2F' | '3F' | '4F' | '5F'
  readonly toFloor: '3F' | '4F' | '5F' | '6F'
  readonly from: readonly [x: number, z: number]
  readonly to: readonly [x: number, z: number]
  readonly w: number
  readonly rise: number
}

export type LucuaEastShopTheme =
  | 'beams'
  | 'journalStandard'
  | 'tomorrowland'
  | 'edifice'
  | 'relaqua'
  | 'diesel'
  | 'afternoonTea'
  | 'plaza'
  | 'sanrio'
  | 'boutiqueWarm'
  | 'boutiqueIvory'
  | 'boutiqueDark'
  | 'boutiquePastel'
  | 'boutiqueSage'
  | 'boutiqueJewel'
  | 'boutiqueStreet'

export type LucuaEastShopSpec = {
  readonly id: string
  readonly y: LucuaEastFloorY
  readonly name: string
  readonly jp: string
  readonly sub: string
  readonly theme: LucuaEastShopTheme
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front: LucuaEastFaceDir
  readonly secondaryFront?: LucuaEastFaceDir
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly fasciaSub?: string
  readonly accent?: string
  readonly island?: boolean
  readonly walkIn?: boolean
}

export type LucuaEastFixtureSpec = {
  readonly id: string
  readonly y: LucuaEastFloorY
  readonly kind:
    | 'beamsTable'
    | 'beamsVitrine'
    | 'tomorrowTable'
    | 'relaquaVanity'
    | 'relaquaCounter'
    | 'afternoonCounter'
    | 'afternoonTable'
    | 'afternoonBanquette'
    | 'dieselTable'
    | 'dieselPlinth'
    | 'sanrioTower'
    | 'sanrioPedestal'
    | 'plazaTable'
    | 'column'
    | 'bench'
    | 'perimeterWall'
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly solid?: boolean
}

export type LucuaEastCameraCeiling = {
  readonly id: string
  readonly y: LucuaEastFloorY
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly ramps: readonly Ramp[]
}

export type LucuaEastStaffSpec = Spawn & { readonly role: 'food' | 'retail' }

// ----------------------------------------------------------------------------
// 1. Floor Elevations, Strict Ceiling Clearance & Lift Exclusion Constants
// ----------------------------------------------------------------------------

export const LUCUA_EAST_2F_Y = 6
export const LUCUA_EAST_3F_Y = 12
export const LUCUA_EAST_4F_Y = 15
export const LUCUA_EAST_5F_Y = 18
export const LUCUA_EAST_6F_Y = 22

// Ceilings strictly <= y_above - 0.22 m (and 6F <= 25.33 m below station.ts 7F plate)
export const LUCUA_EAST_CEIL_Y: Record<LucuaEastFloorY, number> = {
  12: 14.74, // 4F at 15.00 -> 0.26 m structural plenum
  15: 17.74, // 5F at 18.00 -> 0.26 m structural plenum
  18: 21.58, // 6F at 22.00 -> 0.42 m structural plenum (strictly <= 21.65)
  22: 25.28, // 7F plate at 25.33 -> clears station.ts & carillonLift 25.26 cleanly
}

export const LUCUA_EAST_ATRIUM_LIFT_SHAFT: Bounds2D = { x0: 24.7, x1: 27.7, z0: -85.0, z1: -82.1 }
export const LUCUA_EAST_ATRIUM_LIFT_APRON: Bounds2D = { x0: 21.7, x1: 24.7, z0: -85.4, z1: -81.7 }
export const LUCUA_EAST_CARILLON_CLEAR: Bounds2D = { x0: 112.5, x1: 115.8, z0: -76.0, z1: -71.2 }

// Exact L-shaped interior footprint rectangles matching #232 to the millimeter
export const LUCUA_EAST_ENVELOPES: Record<LucuaEastFloorY, readonly Bounds2D[]> = {
  12: [
    { x0: 20.2, x1: 40.6, z0: -103.2, z1: -65.4 },
    { x0: 40.6, x1: 55.5, z0: -82.6, z1: -65.4 },
    { x0: 55.5, x1: 115.8, z0: -82.6, z1: -58.6 },
  ],
  15: [
    { x0: 20.2, x1: 40.6, z0: -103.2, z1: -65.4 },
    { x0: 40.6, x1: 55.5, z0: -82.6, z1: -65.4 },
    { x0: 55.5, x1: 115.8, z0: -82.6, z1: -58.6 },
  ],
  18: [
    { x0: 20.2, x1: 40.6, z0: -103.2, z1: -52.2 },
    { x0: 40.6, x1: 115.8, z0: -82.6, z1: -52.2 },
  ],
  22: [
    { x0: 20.2, x1: 40.6, z0: -103.2, z1: -52.2 },
    { x0: 40.6, x1: 115.8, z0: -82.6, z1: -52.2 },
  ],
}

// Seamless threshold connector slabs overlapping opened #232 portals by >= 0.10 m
export const LUCUA_EAST_PORTAL_BRIDGES: readonly (Bounds2D & { readonly y: LucuaEastFloorY; readonly id: string })[] = [
  // 3F Atrium East atriumLift3 doorway (x=19.81, z∈[-69.50,-65.90])
  { id: '3f-atrium-lift', y: 12, x0: 19.75, x1: 20.3, z0: -69.5, z1: -65.9 },
  // 3F Sky Corridor East Elbow portals (z=-65.0)
  { id: '3f-elbow-west', y: 12, x0: 20.2, x1: 23.2, z0: -65.5, z1: -64.9 },
  { id: '3f-elbow-east', y: 12, x0: 47.4, x1: 51.0, z0: -65.5, z1: -64.9 },
  // 3F Sky Corridor East Main portals (z=-57.6 across z=-58.33 skin)
  { id: '3f-sky-west', y: 12, x0: 67.7, x1: 70.9, z0: -58.7, z1: -57.5 },
  { id: '3f-sky-mid', y: 12, x0: 84.4, x1: 87.6, z0: -58.7, z1: -57.5 },
  { id: '3f-sky-east', y: 12, x0: 101.0, x1: 104.2, z0: -58.7, z1: -57.5 },
  // 5F Toki-no-Hiroba East portal (x=18.88, z∈[-61.00,-56.00])
  { id: '5f-toki-east', y: 18, x0: 18.8, x1: 20.3, z0: -61.0, z1: -56.0 },
  // 5F Atrium North East portal (narrowed to [-67.65, -64.55] to clear atriumGallery.ts jambs at -67.84/-64.36)
  { id: '5f-atrium-east', y: 18, x0: 18.8, x1: 20.3, z0: -67.65, z1: -64.55 },
] as const

// ----------------------------------------------------------------------------
// 2. Twin Paired Escalator Stacks (2F->3F->4F->5F->6F along z = -71.41)
//    - Existing 1F->2F in lucuaLayout.ts:
//        West: x 34.26 -> 45.86, z = -71.41, w = 1.714
//        East: x 94.31 -> 82.71, z = -71.41, w = 1.714
//    - All 8 new flights use w = 1.66 (z ∈ [-73.07, -69.75]), preserving
//      >= 3.33 m clear aisles on both sides, 100% clear of 2F lucuaFacing,
//      northEast, lane(6,...,-74.93), carillon.ts ceiling (x>=107.27),
//      3F East Elbow (z=-65.4), and >= 3.60 m transfer landings between tiers!
// ----------------------------------------------------------------------------

export const ESCALATOR_Z = -71.41
export const ESCALATOR_HALF_W = 1.66

export const lucuaEastMidEscalators: readonly LucuaEastEscalatorSpec[] = [
  // West Stack (shifted clear of existing 2F lucua pin at (58, 6, -72) and 1F->2F [34.26, 45.86])
  {
    id: 'west2to3',
    bank: 'west',
    fromY: 6,
    toY: 12,
    fromFloor: '2F',
    toFloor: '3F',
    from: [56.0, ESCALATOR_Z],
    to: [46.0, ESCALATOR_Z],
    w: ESCALATOR_HALF_W,
    rise: 6,
  },
  {
    id: 'west3to4',
    bank: 'west',
    fromY: 12,
    toY: 15,
    fromFloor: '3F',
    toFloor: '4F',
    from: [42.4, ESCALATOR_Z],
    to: [36.2, ESCALATOR_Z],
    w: ESCALATOR_HALF_W,
    rise: 3,
  },
  {
    id: 'west4to5',
    bank: 'west',
    fromY: 15,
    toY: 18,
    fromFloor: '4F',
    toFloor: '5F',
    from: [46.0, ESCALATOR_Z],
    to: [52.2, ESCALATOR_Z],
    w: ESCALATOR_HALF_W,
    rise: 3,
  },
  {
    id: 'west5to6',
    bank: 'west',
    fromY: 18,
    toY: 22,
    fromFloor: '5F',
    toFloor: '6F',
    from: [42.4, ESCALATOR_Z],
    to: [35.0, ESCALATOR_Z],
    w: ESCALATOR_HALF_W,
    rise: 4,
  },
  // East Stack (aligned above 1F->2F [82.71, 94.31])
  {
    id: 'east2to3',
    bank: 'east',
    fromY: 6,
    toY: 12,
    fromFloor: '2F',
    toFloor: '3F',
    from: [68.6, ESCALATOR_Z],
    to: [79.4, ESCALATOR_Z],
    w: ESCALATOR_HALF_W,
    rise: 6,
  },
  {
    id: 'east3to4',
    bank: 'east',
    fromY: 12,
    toY: 15,
    fromFloor: '3F',
    toFloor: '4F',
    from: [83.0, ESCALATOR_Z],
    to: [89.2, ESCALATOR_Z],
    w: ESCALATOR_HALF_W,
    rise: 3,
  },
  {
    id: 'east4to5',
    bank: 'east',
    fromY: 15,
    toY: 18,
    fromFloor: '4F',
    toFloor: '5F',
    from: [92.8, ESCALATOR_Z],
    to: [99.0, ESCALATOR_Z],
    w: ESCALATOR_HALF_W,
    rise: 3,
  },
  {
    id: 'east5to6',
    bank: 'east',
    fromY: 18,
    toY: 22,
    fromFloor: '5F',
    toFloor: '6F',
    from: [89.2, ESCALATOR_Z],
    to: [81.2, ESCALATOR_Z],
    w: ESCALATOR_HALF_W,
    rise: 4,
  },
] as const

export function escalatorWellBox(e: LucuaEastEscalatorSpec, pad = 0): Bounds2D {
  return {
    x0: Math.min(e.from[0], e.to[0]) - pad,
    x1: Math.max(e.from[0], e.to[0]) + pad,
    z0: Math.min(e.from[1], e.to[1]) - e.w - pad,
    z1: Math.max(e.from[1], e.to[1]) + e.w + pad,
  }
}

// 2F->3F rises UP from 2F (y=6), so 3F has the floor cutout, NOT 2F.
export const lucuaEastFloor2Cuts: readonly Bounds2D[] = [] as const

// Exact 2F visual ceiling soffit cutout rectangles (y=11.094 in lucua.ts) for Stage 1D hookup.
export const lucuaEastCeil2Wells: readonly Bounds2D[] = lucuaEastMidEscalators
  .filter((e) => e.fromY === 6)
  .map((e) => escalatorWellBox(e, 0.04))

// Exact 6F visual ceiling cutout rectangles (y=25.28) for Phase 2 west6to7 & east6to7 escalators.
export const lucuaEastCeil6Wells: readonly Bounds2D[] = [
  { x0: 47.16, x1: 55.24, z0: -73.11, z1: -69.71 },
  { x0: 92.76, x1: 100.84, z0: -73.11, z1: -69.71 },
] as const

// Pure-Node axis-aligned rectangle subtraction so floor & ceiling slabs split cleanly around wells.
export function subtractRects(rects: readonly Bounds2D[], holes: readonly Bounds2D[]): Bounds2D[] {
  let out = [...rects]
  for (const h of holes) {
    const next: Bounds2D[] = []
    for (const r of out) {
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
    out = next
  }
  return out
}

export const lucuaEastMidPlan = floorplan()
const g = lucuaEastMidPlan.at()
const pi = Math.PI
const halfPi = pi / 2

// Register all 8 paired escalators
for (const e of lucuaEastMidEscalators) {
  g.stairs(e.fromY, e.from[0], e.from[1], e.to[0], e.to[1], e.w, 'pair', e.rise)
}
export const lucuaEastMidRamps: readonly Ramp[] = lucuaEastMidPlan.ramps

// Emit cleanly split walkable 'gallery' floor slabs for 3F–6F (zero slabs crossing escalator steps)
export const lucuaEastMidFloorSlabs: Record<LucuaEastFloorY, readonly Bounds2D[]> = {
  12: subtractRects(
    LUCUA_EAST_ENVELOPES[12],
    lucuaEastMidEscalators.filter((e) => e.toY === 12).map((e) => escalatorWellBox(e, 0)),
  ),
  15: subtractRects(
    LUCUA_EAST_ENVELOPES[15],
    lucuaEastMidEscalators.filter((e) => e.toY === 15).map((e) => escalatorWellBox(e, 0)),
  ),
  18: subtractRects(
    LUCUA_EAST_ENVELOPES[18],
    lucuaEastMidEscalators.filter((e) => e.toY === 18).map((e) => escalatorWellBox(e, 0)),
  ),
  22: subtractRects(
    LUCUA_EAST_ENVELOPES[22],
    lucuaEastMidEscalators.filter((e) => e.toY === 22).map((e) => escalatorWellBox(e, 0)),
  ),
}

for (const y of [12, 15, 18, 22] as const) {
  for (const r of lucuaEastMidFloorSlabs[y]) {
    g.floor(y, r.x0, r.z0, r.x1, r.z1, 'gallery')
  }
}
for (const p of LUCUA_EAST_PORTAL_BRIDGES) {
  g.floor(p.y, p.x0, p.z0, p.x1, p.z1, 'gallery')
}

// ----------------------------------------------------------------------------
// 3. Verified 2026-12-15 Retail Store Volumes (3F, 4F, 5F, 6F)
//    - Every shop stays >= 0.16 m inset from outer skins to prevent coplanar
//      conflicts with station.ts / northElevation.ts / atriumGallery.ts.
//    - Every north aisle >= 3.33 m, south aisle >= 3.0 m, lift aprons 100% open,
//      and all 8 opened 3F/5F portals have wide unobstructed entry vestibules.
// ----------------------------------------------------------------------------

export const lucuaEastMidShops: readonly LucuaEastShopSpec[] = [
  // ============================ 3F (y = 12, H = 2.72) ============================
  // NW Atrium Lobe — BEAMS Flagship (walk-in forecourt x∈[24.4,36.6], z∈[-93.8,-87.0])
  {
    id: '3f-beams-back',
    y: 12,
    name: 'BEAMS',
    jp: 'ビームス',
    sub: 'MEN · WOMEN · LIFESTYLE',
    theme: 'beams',
    x0: 20.4,
    x1: 40.4,
    z0: -103.0,
    z1: -94.0,
    height: 2.7,
    front: 'south',
    fasciaBg: '#cbb792',
    fasciaFg: '#fffef8',
    fasciaSub: '#5a4932',
    accent: '#9f815c',
    walkIn: true,
  },
  {
    id: '3f-beams-west-wing',
    y: 12,
    name: 'BEAMS WOMEN',
    jp: 'ビームス ウィメン',
    sub: 'RAY BEAMS · BEAMS BOY',
    theme: 'beams',
    x0: 20.4,
    x1: 24.2,
    z0: -94.0,
    z1: -87.4,
    height: 2.7,
    front: 'east',
    secondaryFront: 'south',
    fasciaBg: '#cbb792',
    fasciaFg: '#fffef8',
    accent: '#9f815c',
  },
  {
    id: '3f-beams-east-wing',
    y: 12,
    name: 'BEAMS MEN',
    jp: 'ビームス メン',
    sub: 'CASUAL · ACCESSORIES',
    theme: 'beams',
    x0: 36.6,
    x1: 40.4,
    z0: -94.0,
    z1: -87.4,
    height: 2.7,
    front: 'west',
    secondaryFront: 'south',
    fasciaBg: '#cbb792',
    fasciaFg: '#fffef8',
    accent: '#9f815c',
  },
  // 3F North Row (z ∈ [-82.4, -76.6], starting cleanly east of lucuaEastAtrium at x=31.0)
  {
    id: '3f-studious',
    y: 12,
    name: 'STUDIOUS WOMENS',
    jp: 'ステュディオス ウィメンズ',
    sub: 'FROM JAPAN TO THE WORLD',
    theme: 'boutiqueIvory',
    x0: 31.0,
    x1: 49.0,
    z0: -82.4,
    z1: -76.6,
    height: 2.7,
    front: 'south',
    fasciaBg: '#f4f1ea',
    fasciaFg: '#1f2023',
    fasciaSub: '#6b655c',
    accent: '#9f815c',
  },
  {
    id: '3f-mimi33',
    y: 12,
    name: 'mimi33 / e.salon',
    jp: 'ミミサンジュウサン・イーサロン',
    sub: 'ACCESSORIES & SELECT',
    theme: 'boutiqueWarm',
    x0: 49.2,
    x1: 68.0,
    z0: -82.4,
    z1: -76.6,
    height: 2.7,
    front: 'south',
    fasciaBg: '#eae2d4',
    fasciaFg: '#352e27',
    fasciaSub: '#7b6c5a',
  },
  {
    id: '3f-freaks-store',
    y: 12,
    name: "FREAK'S STORE WOMENS",
    jp: 'フリークス ストア ウィメンズ',
    sub: 'AMERICAN LIFESTYLE SELECT',
    theme: 'boutiqueWarm',
    x0: 68.2,
    x1: 92.0,
    z0: -82.4,
    z1: -76.6,
    height: 2.7,
    front: 'south',
    fasciaBg: '#2b2824',
    fasciaFg: '#faf6ec',
    fasciaSub: '#d2b88c',
    accent: '#c59768',
  },
  {
    id: '3f-lacoste',
    y: 12,
    name: 'LACOSTE',
    jp: 'ラコステ',
    sub: 'FRENCH SPORT & ELEGANCE',
    theme: 'boutiqueIvory',
    x0: 92.2,
    x1: 108.6,
    z0: -82.4,
    z1: -76.6,
    height: 2.7,
    front: 'south',
    fasciaBg: '#f6f5f0',
    fasciaFg: '#125a34',
    fasciaSub: '#333834',
    accent: '#125a34',
  },
  // 3F Central Island Kiosks (between West [49.2,60.0] and East [68.6,79.4] 2F->3F wells)
  {
    id: '3f-paul-joe',
    y: 12,
    name: 'PAUL & JOE',
    jp: 'ポール＆ジョー',
    sub: 'PARIS · ACCESSORIES',
    theme: 'boutiqueJewel',
    x0: 62.1,
    x1: 64.2,
    z0: -72.7,
    z1: -70.1,
    height: 2.66,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#f5eceb',
    fasciaFg: '#4c3438',
    accent: '#d9a4a6',
    island: true,
  },
  {
    id: '3f-agete-hirob',
    y: 12,
    name: 'agete · HIROB',
    jp: 'アガット・ヒロブ',
    sub: 'FINE JEWELRY & VINTAGE WATCHES',
    theme: 'boutiqueJewel',
    x0: 64.4,
    x1: 66.5,
    z0: -72.7,
    z1: -70.1,
    height: 2.66,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#ebe4d6',
    fasciaFg: '#3b3024',
    accent: '#b49460',
    island: true,
  },
  // 3F South Row (x >= 55.8, cleanly split around the 3 Sky Corridor portals)
  {
    id: '3f-adam-et-rope',
    y: 12,
    name: 'ADAM ET ROPÉ FEMME',
    jp: 'アダムエロペ ファム',
    sub: 'CONTEMPORARY SELECT',
    theme: 'boutiqueIvory',
    x0: 55.8,
    x1: 67.3,
    z0: -65.0,
    z1: -58.8,
    height: 2.7,
    front: 'north',
    fasciaBg: '#f2eee6',
    fasciaFg: '#222224',
    fasciaSub: '#70685d',
  },
  {
    id: '3f-le-talon',
    y: 12,
    name: 'ànuke · Le Talon',
    jp: 'アンヌーク・ルタロン',
    sub: 'WOMEN SHOES & SELECT',
    theme: 'boutiqueWarm',
    x0: 71.3,
    x1: 84.0,
    z0: -65.0,
    z1: -58.8,
    height: 2.7,
    front: 'north',
    fasciaBg: '#e8dfd1',
    fasciaFg: '#2f2924',
    fasciaSub: '#736556',
  },
  {
    id: '3f-journal-standard-s',
    y: 12,
    name: 'JOURNAL STANDARD',
    jp: 'ジャーナル スタンダード',
    sub: 'SELECT · BAYCREW’S',
    theme: 'journalStandard',
    x0: 88.0,
    x1: 100.6,
    z0: -65.0,
    z1: -58.8,
    height: 2.7,
    front: 'north',
    fasciaBg: '#272421',
    fasciaFg: '#f8f2e6',
    fasciaSub: '#c9a677',
    accent: '#b8905c',
  },
  {
    id: '3f-journal-standard-e',
    y: 12,
    name: 'JOURNAL STANDARD',
    jp: 'ジャーナル スタンダード 東館旗舰',
    sub: 'MEN · WOMEN · FLAGSHIP',
    theme: 'journalStandard',
    x0: 104.8,
    x1: 115.6,
    z0: -69.8,
    z1: -58.8,
    height: 2.7,
    front: 'west',
    secondaryFront: 'north',
    fasciaBg: '#272421',
    fasciaFg: '#f8f2e6',
    fasciaSub: '#c9a677',
    accent: '#b8905c',
  },

  // ============================ 4F (y = 15, H = 2.72) ============================
  // NW Atrium Lobe — TOMORROWLAND Flagship (walk-in limestone court x∈[24.4,36.6], z∈[-93.2,-87.4])
  {
    id: '4f-tomorrowland-back',
    y: 15,
    name: 'TOMORROWLAND',
    jp: 'トゥモローランド',
    sub: 'MEN · WOMEN · EDITION',
    theme: 'tomorrowland',
    x0: 20.4,
    x1: 40.4,
    z0: -103.0,
    z1: -93.4,
    height: 2.7,
    front: 'south',
    fasciaBg: '#282522',
    fasciaFg: '#f6efe2',
    fasciaSub: '#cbb28c',
    accent: '#9f815c',
    walkIn: true,
  },
  {
    id: '4f-tomorrowland-w',
    y: 15,
    name: 'TOMORROWLAND',
    jp: 'トゥモローランド ウィメンズ',
    sub: 'BALLSEY · MACPHEE',
    theme: 'tomorrowland',
    x0: 20.4,
    x1: 24.2,
    z0: -93.4,
    z1: -87.4,
    height: 2.7,
    front: 'east',
    secondaryFront: 'south',
    fasciaBg: '#282522',
    fasciaFg: '#f6efe2',
    accent: '#9f815c',
  },
  {
    id: '4f-tomorrowland-e',
    y: 15,
    name: 'TOMORROWLAND',
    jp: 'トゥモローランド メンズ',
    sub: 'TAILORING & KNIT',
    theme: 'tomorrowland',
    x0: 36.6,
    x1: 40.4,
    z0: -93.4,
    z1: -87.4,
    height: 2.7,
    front: 'west',
    secondaryFront: 'south',
    fasciaBg: '#282522',
    fasciaFg: '#f6efe2',
    accent: '#9f815c',
  },
  // 4F North Row
  {
    id: '4f-mystrada',
    y: 15,
    name: 'Mystrada',
    jp: 'マイストラーダ',
    sub: 'CONTEMPORARY FEMININE',
    theme: 'boutiqueIvory',
    x0: 31.0,
    x1: 45.4,
    z0: -82.4,
    z1: -76.6,
    height: 2.7,
    front: 'south',
    fasciaBg: '#f6f2eb',
    fasciaFg: '#2d2824',
    fasciaSub: '#847464',
  },
  {
    id: '4f-gelato-pique',
    y: 15,
    name: 'gelato pique',
    jp: 'ジェラート ピケ',
    sub: 'ROOMWEAR & SWEET LOUNGE',
    theme: 'boutiquePastel',
    x0: 45.6,
    x1: 60.4,
    z0: -82.4,
    z1: -76.6,
    height: 2.7,
    front: 'south',
    fasciaBg: '#f7f1ee',
    fasciaFg: '#5a6d82',
    fasciaSub: '#9f8892',
    accent: '#b9d4e8',
  },
  {
    id: '4f-diana',
    y: 15,
    name: 'DIANA',
    jp: 'ダイアナ',
    sub: 'SHOES & BAGS',
    theme: 'boutiqueWarm',
    x0: 60.6,
    x1: 75.4,
    z0: -82.4,
    z1: -76.6,
    height: 2.7,
    front: 'south',
    fasciaBg: '#eee6da',
    fasciaFg: '#2c2520',
    fasciaSub: '#826e58',
    accent: '#b89460',
  },
  {
    id: '4f-iena',
    y: 15,
    name: 'IÉNA',
    jp: 'イエナ',
    sub: 'FRENCH CHIC WARDROBE',
    theme: 'boutiqueIvory',
    x0: 75.6,
    x1: 108.6,
    z0: -82.4,
    z1: -76.6,
    height: 2.7,
    front: 'south',
    fasciaBg: '#f5f1e8',
    fasciaFg: '#25262a',
    fasciaSub: '#736c62',
    accent: '#a9916d',
  },
  // 4F Central Islands (inside 27.6 m clear center span x∈[55.4, 83.0])
  {
    id: '4f-ete',
    y: 15,
    name: 'ete',
    jp: 'エテ',
    sub: 'JEWELRY',
    theme: 'boutiqueJewel',
    x0: 59.0,
    x1: 66.2,
    z0: -72.7,
    z1: -70.1,
    height: 2.66,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#f5efe6',
    fasciaFg: '#3e3328',
    accent: '#c9a46c',
    island: true,
  },
  {
    id: '4f-mucha',
    y: 15,
    name: 'Mucha · JARDIN DES PARFUMS',
    jp: 'ミュシャ・ジャルダン デ パルファム',
    sub: 'FRAGRANCE & ART',
    theme: 'boutiqueJewel',
    x0: 68.4,
    x1: 79.4,
    z0: -72.7,
    z1: -70.1,
    height: 2.66,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#ede4d8',
    fasciaFg: '#42352c',
    accent: '#b08f5a',
    island: true,
  },
  // 4F South Row (West Elbow shallow boutique wall + East Main full bays)
  {
    id: '4f-noble',
    y: 15,
    name: 'NOBLE',
    jp: 'ノーブル',
    sub: 'REFINED FEMININE',
    theme: 'boutiqueIvory',
    x0: 23.0,
    x1: 39.0,
    z0: -66.8,
    z1: -65.5,
    height: 2.7,
    front: 'north',
    fasciaBg: '#f3eee6',
    fasciaFg: '#2d2825',
    fasciaSub: '#7b6f63',
  },
  {
    id: '4f-allureville',
    y: 15,
    name: 'allureville',
    jp: 'アルアバイル',
    sub: 'MODERN CLASSIC',
    theme: 'boutiqueWarm',
    x0: 39.2,
    x1: 55.2,
    z0: -66.8,
    z1: -65.5,
    height: 2.7,
    front: 'north',
    fasciaBg: '#ebe3d5',
    fasciaFg: '#2b2520',
  },
  {
    id: '4f-loungedress',
    y: 15,
    name: 'Loungedress',
    jp: 'ラウンジドレス',
    sub: 'MODERN ELEGANCE',
    theme: 'boutiqueIvory',
    x0: 55.8,
    x1: 69.0,
    z0: -65.0,
    z1: -58.8,
    height: 2.7,
    front: 'north',
    fasciaBg: '#f4efe6',
    fasciaFg: '#282624',
  },
  {
    id: '4f-snidel-home',
    y: 15,
    name: 'SNIDEL HOME',
    jp: 'スナイデル ホーム',
    sub: 'BEAUTY HOME DRESS',
    theme: 'boutiquePastel',
    x0: 69.2,
    x1: 83.4,
    z0: -65.0,
    z1: -58.8,
    height: 2.7,
    front: 'north',
    fasciaBg: '#f5ecea',
    fasciaFg: '#5a4345',
    fasciaSub: '#9a7e80',
    accent: '#d8b4b0',
  },
  {
    id: '4f-etre-tokyo',
    y: 15,
    name: 'ETRÉ TOKYO',
    jp: 'エトレトウキョウ',
    sub: 'CONTEMPORARY LIFESTYLE',
    theme: 'boutiqueWarm',
    x0: 83.6,
    x1: 95.6,
    z0: -65.0,
    z1: -58.8,
    height: 2.7,
    front: 'north',
    fasciaBg: '#e9dfd1',
    fasciaFg: '#322b25',
  },
  // 4F East Flagship — EDIFICE (strictly south of carillonLift4 foyer z=-70.6, north of RELAQUA z=-64.2)
  {
    id: '4f-edifice',
    y: 15,
    name: 'EDIFICE',
    jp: 'エディフィス',
    sub: 'FRENCH TAILORING & SELECT',
    theme: 'edifice',
    x0: 105.6,
    x1: 115.6,
    z0: -70.4,
    z1: -64.4,
    height: 2.7,
    front: 'west',
    secondaryFront: 'north',
    fasciaBg: '#1f232b',
    fasciaFg: '#f4f0e8',
    fasciaSub: '#c7b08a',
    accent: '#9f815c',
  },
  // 4F SE Signature Lounge — RELAQUA (green wall west flank; interior [97.4,115.4]x[-64.0,-58.9] is OPEN walk-in!)
  {
    id: '4f-relaqua-greenwall',
    y: 15,
    name: 'RELAQUA',
    jp: 'リラクア パウダールーム',
    sub: 'WOMEN’S POWDER & RELAXATION LOUNGE',
    theme: 'relaqua',
    x0: 96.0,
    x1: 97.2,
    z0: -64.0,
    z1: -59.0,
    height: 2.7,
    front: 'east',
    secondaryFront: 'north',
    fasciaBg: '#362d26',
    fasciaFg: '#e2cba2',
    fasciaSub: '#b79c73',
    accent: '#467a3e',
    walkIn: true,
  },

  // ============================ 5F (y = 18, H = 3.54) ============================
  // NW Lobe — DRESSTERIOR, Traditional Weatherwear, Jouete, NEW ERA, PUBLIC TOKYO
  {
    id: '5f-dressterior',
    y: 18,
    name: 'DRESSTERIOR',
    jp: 'ドレステリア',
    sub: 'HERITAGE & MODERN',
    theme: 'boutiqueDark',
    x0: 20.4,
    x1: 26.6,
    z0: -103.0,
    z1: -87.4,
    height: 3.52,
    front: 'east',
    secondaryFront: 'south',
    fasciaBg: '#272628',
    fasciaFg: '#f5efe4',
    fasciaSub: '#bfa682',
  },
  {
    id: '5f-traditional-weatherwear',
    y: 18,
    name: 'Traditional Weatherwear',
    jp: 'トラディショナル ウェザーウェア',
    sub: 'SCOTLAND · OUTERWEAR',
    theme: 'boutiqueWarm',
    x0: 34.4,
    x1: 40.4,
    z0: -103.0,
    z1: -87.4,
    height: 3.52,
    front: 'west',
    secondaryFront: 'south',
    fasciaBg: '#ebe4d8',
    fasciaFg: '#24272c',
    fasciaSub: '#6a6258',
  },
  {
    id: '5f-jouete',
    y: 18,
    name: 'Jouete',
    jp: 'ジュエッテ',
    sub: 'JEWELRY',
    theme: 'boutiqueJewel',
    x0: 29.4,
    x1: 31.6,
    z0: -99.0,
    z1: -90.4,
    height: 3.2,
    front: 'east',
    secondaryFront: 'west',
    fasciaBg: '#f3ede4',
    fasciaFg: '#2c2623',
    island: true,
  },
  {
    id: '5f-new-era',
    y: 18,
    name: 'NEW ERA',
    jp: 'ニューエラ',
    sub: 'HEADWEAR & APPAREL',
    theme: 'boutiqueStreet',
    x0: 20.4,
    x1: 26.2,
    z0: -78.8,
    z1: -73.8,
    height: 3.52,
    front: 'east',
    fasciaBg: '#1c1d20',
    fasciaFg: '#ffffff',
    fasciaSub: '#c8ccd2',
    accent: '#c83430',
  },
  {
    id: '5f-public-tokyo',
    y: 18,
    name: 'PUBLIC TOKYO',
    jp: 'パブリック トウキョウ',
    sub: 'ALL MADE IN JAPAN',
    theme: 'boutiqueIvory',
    x0: 20.4,
    x1: 26.2,
    z0: -73.6,
    z1: -68.6,
    height: 3.52,
    front: 'east',
    fasciaBg: '#f3efe8',
    fasciaFg: '#1d1e20',
    fasciaSub: '#6e6961',
  },
  // 5F SW Toki-no-Hiroba Edge — Afternoon Tea LOVE&TABLE (back counter core; dining terrace x∈[31.2,43.8] is OPEN walk-in!)
  {
    id: '5f-afternoon-tea-core',
    y: 18,
    name: 'Afternoon Tea LOVE&TABLE',
    jp: 'アフタヌーンティー・ラブアンドテーブル',
    sub: 'CREPES · PASTA · TEA OVERLOOK',
    theme: 'afternoonTea',
    x0: 26.8,
    x1: 31.6,
    z0: -62.8,
    z1: -55.8,
    height: 3.52,
    front: 'east',
    secondaryFront: 'north',
    fasciaBg: '#7b5539',
    fasciaFg: '#fff7ec',
    fasciaSub: '#f3c6bd',
    accent: '#f0b8ae',
    walkIn: true,
  },
  // 5F North Row
  {
    id: '5f-zoff',
    y: 18,
    name: 'Zoff',
    jp: 'ゾフ',
    sub: 'EYEWEAR',
    theme: 'boutiqueIvory',
    x0: 31.0,
    x1: 42.6,
    z0: -82.4,
    z1: -76.6,
    height: 3.52,
    front: 'south',
    fasciaBg: '#f6f5f2',
    fasciaFg: '#0e63a8',
    fasciaSub: '#3a424c',
    accent: '#0e63a8',
  },
  {
    id: '5f-ugg',
    y: 18,
    name: 'UGG',
    jp: 'アグ',
    sub: 'CALIFORNIA FOOTWEAR & APPAREL',
    theme: 'boutiqueWarm',
    x0: 42.8,
    x1: 54.6,
    z0: -82.4,
    z1: -76.6,
    height: 3.52,
    front: 'south',
    fasciaBg: '#e4d8c7',
    fasciaFg: '#2e241b',
    fasciaSub: '#7a6550',
  },
  {
    id: '5f-anna-sui',
    y: 18,
    name: 'ANNA SUI',
    jp: 'アナ スイ',
    sub: 'NEW YORK · FASHION & COSMETICS',
    theme: 'boutiqueDark',
    x0: 54.8,
    x1: 71.0,
    z0: -82.4,
    z1: -76.6,
    height: 3.52,
    front: 'south',
    fasciaBg: '#23172b',
    fasciaFg: '#f4e3ff',
    fasciaSub: '#c98be8',
    accent: '#9b4cc4',
  },
  {
    id: '5f-hysteric-glamour',
    y: 18,
    name: 'HYSTERIC GLAMOUR',
    jp: 'ヒステリックグラマー',
    sub: 'ROCK & DENIM ARCHIVE',
    theme: 'boutiqueStreet',
    x0: 71.2,
    x1: 94.0,
    z0: -82.4,
    z1: -76.6,
    height: 3.52,
    front: 'south',
    fasciaBg: '#1b1b1e',
    fasciaFg: '#f6f4ef',
    fasciaSub: '#d8453a',
    accent: '#d8453a',
  },
  {
    id: '5f-tommy-jeans',
    y: 18,
    name: 'TOMMY JEANS',
    jp: 'トミー ジーンズ',
    sub: 'DENIM & STREET',
    theme: 'boutiqueStreet',
    x0: 94.2,
    x1: 108.6,
    z0: -82.4,
    z1: -76.6,
    height: 3.52,
    front: 'south',
    fasciaBg: '#1e2c44',
    fasciaFg: '#ffffff',
    fasciaSub: '#d63b42',
    accent: '#d63b42',
  },
  // 5F Central Islands (inside clear center span x∈[55.4, 81.2])
  {
    id: '5f-dr-martens',
    y: 18,
    name: 'Dr.Martens',
    jp: 'ドクターマーチン',
    sub: 'AIRWAIR BOOTS & SHOES',
    theme: 'boutiqueStreet',
    x0: 58.6,
    x1: 66.2,
    z0: -72.7,
    z1: -70.1,
    height: 3.24,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#191a1c',
    fasciaFg: '#f6d136',
    fasciaSub: '#e4e0d6',
    accent: '#f6d136',
    island: true,
  },
  {
    id: '5f-cpla',
    y: 18,
    name: '#C-pla · HARUTA',
    jp: 'シープラ・ハルタ',
    sub: 'CAPSULE TOYS & LOAFERS',
    theme: 'boutiqueIvory',
    x0: 68.4,
    x1: 77.6,
    z0: -72.7,
    z1: -70.1,
    height: 3.24,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#f3efe8',
    fasciaFg: '#282628',
    accent: '#e06e44',
    island: true,
  },
  // 5F South Row (z ∈ [-63.0, -52.5], facing North -Z)
  {
    id: '5f-moussy',
    y: 18,
    name: 'MOUSSY',
    jp: 'マウジー',
    sub: 'DENIM · STANDARD · VINTAGE',
    theme: 'boutiqueDark',
    x0: 44.8,
    x1: 59.0,
    z0: -63.0,
    z1: -52.5,
    height: 3.52,
    front: 'north',
    fasciaBg: '#232326',
    fasciaFg: '#f6f3ed',
    fasciaSub: '#aba49a',
  },
  {
    id: '5f-calvin-klein',
    y: 18,
    name: 'Calvin Klein',
    jp: 'カルバン・クライン',
    sub: 'JEANS · UNDERWEAR',
    theme: 'boutiqueIvory',
    x0: 59.2,
    x1: 72.2,
    z0: -63.0,
    z1: -52.5,
    height: 3.52,
    front: 'north',
    fasciaBg: '#f5f4f0',
    fasciaFg: '#141517',
    fasciaSub: '#6a6a6e',
  },
  {
    id: '5f-vivienne-westwood',
    y: 18,
    name: 'Vivienne Westwood RED+MAN',
    jp: 'ヴィヴィアン・ウエストウッド',
    sub: 'LONDON · RED LABEL & MAN',
    theme: 'boutiqueDark',
    x0: 72.4,
    x1: 86.2,
    z0: -63.0,
    z1: -52.5,
    height: 3.52,
    front: 'north',
    fasciaBg: '#261e20',
    fasciaFg: '#f6e8d4',
    fasciaSub: '#d2a26c',
    accent: '#a92c34',
  },
  {
    id: '5f-atmos',
    y: 18,
    name: 'atmos',
    jp: 'アトモス',
    sub: 'TOKYO SNEAKER CULTURE',
    theme: 'boutiqueStreet',
    x0: 86.4,
    x1: 101.0,
    z0: -63.0,
    z1: -52.5,
    height: 3.52,
    front: 'north',
    fasciaBg: '#1c2026',
    fasciaFg: '#f5f8fc',
    fasciaSub: '#64b8ff',
    accent: '#3098f0',
  },
  // 5F East Flagship — DIESEL Concrete Cave Portal (north half x∈[105.6,114.8], z∈[-70.0,-63.2] is OPEN walk-in!)
  {
    id: '5f-diesel-vitrine',
    y: 18,
    name: 'DIESEL',
    jp: 'ディーゼル',
    sub: 'FOR SUCCESSFUL LIVING',
    theme: 'diesel',
    x0: 105.6,
    x1: 115.6,
    z0: -62.8,
    z1: -52.5,
    height: 3.52,
    front: 'west',
    secondaryFront: 'north',
    fasciaBg: '#8e8b82',
    fasciaFg: '#181818',
    fasciaSub: '#d81b28',
    accent: '#d81b28',
    walkIn: true,
  },
  {
    id: '5f-diesel-back',
    y: 18,
    name: 'DIESEL DENIM',
    jp: 'ディーゼル デニムギャラリー',
    sub: 'RED ARCHIVE · ACCESSORIES',
    theme: 'diesel',
    x0: 113.8,
    x1: 115.6,
    z0: -70.2,
    z1: -62.8,
    height: 3.52,
    front: 'west',
    fasciaBg: '#8e8b82',
    fasciaFg: '#181818',
    accent: '#d81b28',
  },

  // ============================ 6F (y = 22, H = 3.24) ============================
  // NW Lobe — LOWRYS FARM ET, Matin Kim, LILLIAN CARAT, sanrio house 2026, PLAZA
  {
    id: '6f-lowrys-farm',
    y: 22,
    name: 'LOWRYS FARM ET',
    jp: 'ローリーズファーム エト',
    sub: 'DAILY CASUAL FASHION',
    theme: 'boutiquePastel',
    x0: 20.4,
    x1: 26.8,
    z0: -103.0,
    z1: -87.4,
    height: 3.22,
    front: 'east',
    secondaryFront: 'south',
    fasciaBg: '#f6f2eb',
    fasciaFg: '#2e2b29',
    fasciaSub: '#86786b',
  },
  {
    id: '6f-matin-kim',
    y: 22,
    name: 'Matin Kim',
    jp: 'マーティンキム',
    sub: 'SEOUL CONTEMPORARY',
    theme: 'boutiqueIvory',
    x0: 34.2,
    x1: 40.4,
    z0: -103.0,
    z1: -87.4,
    height: 3.22,
    front: 'west',
    secondaryFront: 'south',
    fasciaBg: '#f2f1ee',
    fasciaFg: '#191a1c',
    fasciaSub: '#686a6e',
  },
  {
    id: '6f-lillian-carat',
    y: 22,
    name: 'LILLIAN CARAT',
    jp: 'リリアン カラット',
    sub: 'FEMININE DAILY',
    theme: 'boutiquePastel',
    x0: 29.4,
    x1: 31.6,
    z0: -99.0,
    z1: -90.4,
    height: 2.95,
    front: 'east',
    secondaryFront: 'west',
    fasciaBg: '#f7edf0',
    fasciaFg: '#593e48',
    island: true,
  },
  // 6F West Flagship — sanrio house 2026 (back wall x∈[20.4,23.2]; front [23.2,31.2]x[-78.6,-68.4] is OPEN walk-in!)
  {
    id: '6f-sanrio-house-back',
    y: 22,
    name: 'sanrio house',
    jp: 'サンリオハウス',
    sub: '2026 NEW CONCEPT · CHARACTER LIFESTYLE',
    theme: 'sanrio',
    x0: 20.4,
    x1: 23.2,
    z0: -78.8,
    z1: -68.2,
    height: 3.22,
    front: 'east',
    fasciaBg: '#f5ccd8',
    fasciaFg: '#5b3844',
    fasciaSub: '#5f7e6c',
    accent: '#8db39a',
    walkIn: true,
  },
  // 6F SW Corner Flagship — PLAZA (back corner core; east/north [25.4,40.4]x[-63.8,-57.6] is OPEN walk-in!)
  {
    id: '6f-plaza-core',
    y: 22,
    name: 'PLAZA',
    jp: 'プラザ',
    sub: 'IMPORTED LIFESTYLE · COSMETICS · SWEETS',
    theme: 'plaza',
    x0: 20.4,
    x1: 40.8,
    z0: -57.2,
    z1: -52.5,
    height: 3.22,
    front: 'north',
    fasciaBg: '#e42874',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffe0ec',
    accent: '#ffffff',
    walkIn: true,
  },
  {
    id: '6f-plaza-west',
    y: 22,
    name: 'PLAZA BEAUTY',
    jp: 'プラザ ビューティー',
    sub: 'COSMETICS & VARIETY',
    theme: 'plaza',
    x0: 20.4,
    x1: 25.0,
    z0: -64.4,
    z1: -57.2,
    height: 3.22,
    front: 'east',
    secondaryFront: 'north',
    fasciaBg: '#e42874',
    fasciaFg: '#ffffff',
  },
  // 6F North Row (starting at x0=34.0 to keep generous 3.8 m promenade east of sanrio house!)
  {
    id: '6f-mystic',
    y: 22,
    name: 'mystic · flower',
    jp: 'ミスティック・フラワー',
    sub: 'YOUNG CASUAL',
    theme: 'boutiquePastel',
    x0: 34.0,
    x1: 52.4,
    z0: -82.4,
    z1: -76.6,
    height: 3.22,
    front: 'south',
    fasciaBg: '#f5efe8',
    fasciaFg: '#453b35',
    fasciaSub: '#8e7c72',
  },
  {
    id: '6f-emoda',
    y: 22,
    name: 'EMODA · GYDA',
    jp: 'エモダ・ジェイダ',
    sub: 'MODE & STREET CASUAL',
    theme: 'boutiqueDark',
    x0: 52.6,
    x1: 76.0,
    z0: -82.4,
    z1: -76.6,
    height: 3.22,
    front: 'south',
    fasciaBg: '#202024',
    fasciaFg: '#f8f6f2',
    fasciaSub: '#b8b4ae',
  },
  {
    id: '6f-jill-by-jillstuart',
    y: 22,
    name: 'JILL by JILL STUART',
    jp: 'ジル バイ ジルスチュアート',
    sub: 'FEMININE · BAGS & DRESSES',
    theme: 'boutiquePastel',
    x0: 76.2,
    x1: 108.6,
    z0: -82.4,
    z1: -76.6,
    height: 3.22,
    front: 'south',
    fasciaBg: '#f8eef1',
    fasciaFg: '#3d2d34',
    fasciaSub: '#9a7a85',
    accent: '#e2b2c2',
  },
  // 6F Central Islands (trimmed cleanly east of Phase 2 west6to7 well [47.2, 55.2])
  {
    id: '6f-heather',
    y: 22,
    name: 'Jemica · Heather',
    jp: 'ジェミカ・ヘザー',
    sub: 'ACCESSORIES & GIRLY CASUAL',
    theme: 'boutiquePastel',
    x0: 56.4,
    x1: 63.2,
    z0: -72.7,
    z1: -70.1,
    height: 2.95,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#f7edf1',
    fasciaFg: '#493740',
    accent: '#dfacc0',
    island: true,
  },
  {
    id: '6f-rienda',
    y: 22,
    name: "rienda · CREE'MARE",
    jp: 'リエンダ・クリマレ',
    sub: 'FASHION & K-BEAUTY',
    theme: 'boutiquePastel',
    x0: 64.4,
    x1: 77.4,
    z0: -72.7,
    z1: -70.1,
    height: 2.95,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#f4ecea',
    fasciaFg: '#3f3033',
    accent: '#d6a49d',
    island: true,
  },
  // 6F South Row
  {
    id: '6f-sly',
    y: 22,
    name: 'SLY',
    jp: 'スライ',
    sub: 'CHIC & STREET',
    theme: 'boutiqueDark',
    x0: 44.8,
    x1: 56.4,
    z0: -63.0,
    z1: -52.5,
    height: 3.22,
    front: 'north',
    fasciaBg: '#232327',
    fasciaFg: '#f5f4f0',
  },
  {
    id: '6f-kutsushitaya',
    y: 22,
    name: '靴下屋 · Tabio',
    jp: '靴下屋',
    sub: 'MADE IN JAPAN SOCKS',
    theme: 'boutiqueIvory',
    x0: 56.6,
    x1: 67.4,
    z0: -63.0,
    z1: -52.5,
    height: 3.22,
    front: 'north',
    fasciaBg: '#f7f4ee',
    fasciaFg: '#c22938',
    fasciaSub: '#4a433e',
    accent: '#c22938',
  },
  {
    id: '6f-frees-mart',
    y: 22,
    name: "FREE'S MART · 31 Sons de mode",
    jp: 'フリーズマート・トランテアン',
    sub: 'DAILY & SWEET STYLE',
    theme: 'boutiquePastel',
    x0: 67.6,
    x1: 86.4,
    z0: -63.0,
    z1: -52.5,
    height: 3.22,
    front: 'north',
    fasciaBg: '#f5ece6',
    fasciaFg: '#3a302b',
  },
  {
    id: '6f-murua',
    y: 22,
    name: 'MURUA',
    jp: 'ムルーア',
    sub: 'FEMININE MODE',
    theme: 'boutiqueDark',
    x0: 86.6,
    x1: 101.2,
    z0: -63.0,
    z1: -52.5,
    height: 3.22,
    front: 'north',
    fasciaBg: '#202124',
    fasciaFg: '#f5f2ec',
  },
  // 6F East Anchors (strictly south of carillonLift6 foyer z=-70.6)
  {
    id: '6f-peach-john',
    y: 22,
    name: 'PEACH JOHN',
    jp: 'ピーチ・ジョン',
    sub: 'LINGERIE · BEAUTY · LOUNGE',
    theme: 'boutiquePastel',
    x0: 105.6,
    x1: 115.6,
    z0: -70.2,
    z1: -61.8,
    height: 3.22,
    front: 'west',
    secondaryFront: 'north',
    fasciaBg: '#f8e6ec',
    fasciaFg: '#3d252e',
    fasciaSub: '#b85c78',
    accent: '#e28aa6',
  },
  {
    id: '6f-mercuryduo',
    y: 22,
    name: 'MERCURYDUO',
    jp: 'マーキュリーデュオ',
    sub: 'NEW URBAN FEMININITY',
    theme: 'boutiqueIvory',
    x0: 105.6,
    x1: 115.6,
    z0: -61.6,
    z1: -52.5,
    height: 3.22,
    front: 'west',
    fasciaBg: '#f5f0e8',
    fasciaFg: '#3d332d',
    fasciaSub: '#9a8474',
    accent: '#cdb89d',
  },
] as const

for (const s of lucuaEastMidShops) {
  g.block(s.y, (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.x1 - s.x0, s.z1 - s.z0, 0, s.height)
}

// ----------------------------------------------------------------------------
// 4. Walk-In Flagship Furniture, Display Tables, Vanity Pods & Architectural Piers
//    Every fixture leaves >= 1.6 m clear walk paths inside walk-in flagships
//    and >= 3.0 m in main concourse aisles; ZERO overlap with lifts/portals/escalators.
// ----------------------------------------------------------------------------

export const lucuaEastMidFixtures: readonly LucuaEastFixtureSpec[] = [
  // === 3F BEAMS walk-in forecourt (x∈[24.4,36.6], z∈[-94.0,-87.0]) ===
  { id: '3f-beams-table-w', y: 12, kind: 'beamsTable', x0: 26.8, x1: 29.2, z0: -91.8, z1: -90.4, height: 0.92 },
  { id: '3f-beams-table-e', y: 12, kind: 'beamsTable', x0: 31.8, x1: 34.2, z0: -91.8, z1: -90.4, height: 0.92 },
  { id: '3f-beams-vitrine-c', y: 12, kind: 'beamsVitrine', x0: 29.6, x1: 31.4, z0: -89.2, z1: -88.2, height: 1.05 },
  { id: '3f-beams-ottoman', y: 12, kind: 'bench', x0: 25.4, x1: 26.8, z0: -89.7, z1: -88.3, height: 0.48 },

  // === 4F TOMORROWLAND walk-in forecourt ===
  { id: '4f-tmrw-table-w', y: 15, kind: 'tomorrowTable', x0: 26.8, x1: 29.2, z0: -91.4, z1: -90.0, height: 0.92 },
  { id: '4f-tmrw-table-e', y: 15, kind: 'tomorrowTable', x0: 31.8, x1: 34.2, z0: -91.4, z1: -90.0, height: 0.92 },

  // === 4F RELAQUA signature women's powder lounge (x∈[97.4,115.4], z∈[-64.0,-58.9]) ===
  // 6 freestanding Hollywood-lit vertical vanity mirror pods along the curtained south glass
  ...[99.4, 102.0, 104.6, 107.2, 109.8, 112.4].map(
    (vx, i): LucuaEastFixtureSpec => ({
      id: `4f-relaqua-vanity-${i + 1}`,
      y: 15,
      kind: 'relaquaVanity',
      x0: vx - 0.56,
      x1: vx + 0.56,
      z0: -60.18,
      z1: -59.32,
      height: 2.18,
    }),
  ),
  // Sleek white low sink/touch-up island on the north-west side (clear 2.4 m aisle between it & mirrors)
  { id: '4f-relaqua-counter', y: 15, kind: 'relaquaCounter', x0: 98.4, x1: 101.8, z0: -63.4, z1: -62.5, height: 0.96 },
  // South sheer curtain & east end mirror wall collision inside RELAQUA
  { id: '4f-relaqua-curtain-wall', y: 15, kind: 'perimeterWall', x0: 97.2, x1: 115.8, z0: -59.16, z1: -58.6, height: 2.72 },
  { id: '4f-relaqua-east-wall', y: 15, kind: 'perimeterWall', x0: 115.54, x1: 115.8, z0: -64.4, z1: -58.6, height: 2.72 },

  // === 5F Afternoon Tea LOVE&TABLE walk-in cafe (x∈[31.6,44.0], z∈[-62.6,-52.5]) ===
  // Blush pink upholstered banquette along south Great-Roof overlook glazing
  { id: '5f-aft-banquette', y: 18, kind: 'afternoonBanquette', x0: 32.0, x1: 43.2, z0: -53.65, z1: -52.65, height: 1.02 },
  // 5 warm honey-oak cafe table sets facing the banquette & center terrace
  { id: '5f-aft-table-1', y: 18, kind: 'afternoonTable', x0: 33.0, x1: 34.4, z0: -55.4, z1: -54.2, height: 0.78 },
  { id: '5f-aft-table-2', y: 18, kind: 'afternoonTable', x0: 36.4, x1: 37.8, z0: -55.4, z1: -54.2, height: 0.78 },
  { id: '5f-aft-table-3', y: 18, kind: 'afternoonTable', x0: 39.8, x1: 41.2, z0: -55.4, z1: -54.2, height: 0.78 },
  { id: '5f-aft-table-4', y: 18, kind: 'afternoonTable', x0: 36.2, x1: 38.0, z0: -60.4, z1: -58.8, height: 1.06 },
  { id: '5f-aft-table-5', y: 18, kind: 'afternoonTable', x0: 40.0, x1: 41.8, z0: -60.4, z1: -58.8, height: 1.06 },
  // Low cream-and-oak privacy partition divider cleanly clear of Afternoon Tea pin (35.4,-57.0)
  { id: '5f-aft-divider', y: 18, kind: 'perimeterWall', x0: 36.35, x1: 42.25, z0: -57.5, z1: -57.2, height: 1.18 },

  // === 5F DIESEL Concrete Cave walk-in gallery (x∈[106.4,113.6], z∈[-69.8,-63.2]) ===
  // Signature lacquered crimson-red display table inside DIESEL cave
  { id: '5f-diesel-table', y: 18, kind: 'dieselTable', x0: 109.2, x1: 111.8, z0: -67.8, z1: -65.4, height: 0.94 },
  // DIESEL west portal north concrete jamb & interior north denim-rack wall collision
  { id: '5f-diesel-portal-n', y: 18, kind: 'perimeterWall', x0: 105.58, x1: 106.06, z0: -70.24, z1: -69.66, height: 3.52 },
  { id: '5f-diesel-rack-n', y: 18, kind: 'perimeterWall', x0: 107.0, x1: 113.8, z0: -70.24, z1: -69.28, height: 2.2 },

  // === 6F sanrio house 2026 walk-in flagship (x∈[23.2,31.4], z∈[-78.6,-68.4]) ===
  // 2 sage-green & light-oak tiered circular plush towers + 1 pastel pink display pedestal + portal jamb piers
  { id: '6f-sanrio-tower-n', y: 22, kind: 'sanrioTower', x0: 25.4, x1: 27.0, z0: -76.8, z1: -75.2, height: 2.15 },
  { id: '6f-sanrio-tower-s', y: 22, kind: 'sanrioTower', x0: 25.4, x1: 27.0, z0: -72.0, z1: -70.4, height: 2.15 },
  { id: '6f-sanrio-ped-c', y: 22, kind: 'sanrioPedestal', x0: 28.4, x1: 29.5, z0: -74.2, z1: -73.1, height: 1.52 },
  { id: '6f-sanrio-jamb-n', y: 22, kind: 'perimeterWall', x0: 31.1, x1: 31.4, z0: -78.8, z1: -78.4, height: 3.22 },
  { id: '6f-sanrio-jamb-s', y: 22, kind: 'perimeterWall', x0: 31.1, x1: 31.4, z0: -68.6, z1: -68.2, height: 3.22 },

  // === 6F PLAZA walk-in SW flagship (x∈[25.2,40.4], z∈[-63.8,-57.4]) ===
  { id: '6f-plaza-table-w', y: 22, kind: 'plazaTable', x0: 27.6, x1: 30.8, z0: -61.6, z1: -59.8, height: 1.08 },
  { id: '6f-plaza-table-e', y: 22, kind: 'plazaTable', x0: 33.8, x1: 37.6, z0: -61.6, z1: -59.8, height: 1.08 },

  // 3F & 4F East Elbow step-wall collision (encloses x=55.74 interior wall cleanly)
  { id: '3f-elbow-step-wall', y: 12, kind: 'perimeterWall', x0: 55.5, x1: 55.82, z0: -65.5, z1: -58.6, height: 2.72 },
  { id: '4f-elbow-step-wall', y: 15, kind: 'perimeterWall', x0: 55.5, x1: 55.82, z0: -65.5, z1: -58.6, height: 2.72 },
  // 3F–6F NE floor-guide wall backing strictly north of carillonLift clear mouth (z0 = -76.0)
  ...([12, 15, 18, 22] as const).map((y): LucuaEastFixtureSpec => ({
    id: `${y}-ne-guide-wall`,
    y,
    kind: 'perimeterWall',
    x0: 115.54,
    x1: 115.8,
    z0: -82.5,
    z1: -76.1,
    height: LUCUA_EAST_CEIL_Y[y] - y - 0.02,
  })),

  // === Corridor Structural Columns (tucked cleanly at demising piers, >= 0.04 m clear of z=-76.6 shopfronts) ===
  ...([
    [12, [49.1, 68.1, 92.1, 109.0]],
    [15, [45.5, 60.5, 75.5, 109.0]],
    [18, [42.7, 54.7, 71.1, 94.1]],
    [22, [52.5, 76.1, 94.0, 109.0]],
  ] as readonly [LucuaEastFloorY, readonly number[]][]).flatMap(([y, xs]): LucuaEastFixtureSpec[] =>
    xs.map((cx, i) => ({
      id: `${y}-col-${i + 1}`,
      y,
      kind: 'column',
      x0: cx - 0.28,
      x1: cx + 0.28,
      z0: -76.56,
      z1: -76.0,
      height: LUCUA_EAST_CEIL_Y[y] - y - 0.02,
    })),
  ),
] as const

for (const f of lucuaEastMidFixtures) {
  if (f.solid === false) continue
  g.block(f.y, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, f.x1 - f.x0, f.z1 - f.z0, 0, f.height)
}

// ----------------------------------------------------------------------------
// 5. Camera Ceilings for 3F–6F (with Escalator Well Cutouts)
//    Exported for Stage 1D hookup in src/stations/osaka/station/cameraCeilings.ts.
// ----------------------------------------------------------------------------

const outline3f4f: Point[] = [
  [20.2, -103.2],
  [40.6, -103.2],
  [40.6, -82.6],
  [115.8, -82.6],
  [115.8, -58.6],
  [55.5, -58.6],
  [55.5, -65.4],
  [20.2, -65.4],
]

const outline5f6f: Point[] = [
  [20.2, -103.2],
  [40.6, -103.2],
  [40.6, -82.6],
  [115.8, -82.6],
  [115.8, -52.2],
  [20.2, -52.2],
]

export const lucuaEastMidCameraCeilings: readonly LucuaEastCameraCeiling[] = [
  {
    id: 'lucuaEast3fCeiling',
    y: 12,
    clear: 2.52,
    top: 15.0,
    outline: outline3f4f,
    ramps: lucuaEastMidRamps.filter((r) => r.from.y === 12),
  },
  {
    id: 'lucuaEast4fCeiling',
    y: 15,
    clear: 2.52,
    top: 18.0,
    outline: outline3f4f,
    ramps: lucuaEastMidRamps.filter((r) => r.from.y === 15),
  },
  {
    id: 'lucuaEast5fCeiling',
    y: 18,
    clear: 3.36,
    top: 22.0,
    outline: outline5f6f,
    ramps: lucuaEastMidRamps.filter((r) => r.from.y === 18),
  },
  {
    id: 'lucuaEast6fCeiling',
    y: 22,
    clear: 3.06,
    top: 25.5,
    outline: outline5f6f,
    ramps: [],
  },
] as const

// ----------------------------------------------------------------------------
// 6. Six Iconic Searchable Landmark Pins (ZERO CJK in English copy!)
// ----------------------------------------------------------------------------

g.pin(
  12,
  30.5,
  -87.2,
  'lucuaEastBeams3f',
  'mall',
  'BEAMS 梅田（LUCUA 东馆 3F）',
  'BEAMS Umeda (LUCUA East 3F)',
  'ビームス 梅田（ルクア 3F）',
  '位于 LUCUA 东馆三层西北角中庭翼的 BEAMS 旗舰店，以香槟砂岩门头、发光磨砂玻璃天棚与蜂蜜橡木展柜串联男女装与生活方式选品，旁接三层中庭电梯与扶梯。',
  'Flagship BEAMS boutique anchoring the northwest atrium wing of LUCUA East 3F, framed by a champagne-sand portal, luminous frosted-glass soffit and honey-oak vitrines beside the Atrium-side lift.',
)

g.pin(
  15,
  103.5,
  -61.6,
  'lucuaEastRelaqua4f',
  'mall',
  'RELAQUA 休息妆容区（LUCUA 东馆 4F）',
  'RELAQUA Powder Lounge (LUCUA East 4F)',
  'リラクア パウダールーム（ルクア 4F）',
  '位于 LUCUA 东馆四层东南角的特色女性妆容休息区，拥有垂直绿植墙、亮白网格地砖、深古铜纱帘与独立补光梳妆镜台，毗邻 EDIFICE 与御堂筋侧电梯。',
  'Signature women’s powder and relaxation lounge at the southeast corner of LUCUA East 4F, featuring a vertical living green wall, glossy white grid tile floor, sheer bronze curtains and illuminated vanity mirrors beside EDIFICE.',
)

g.pin(
  18,
  103.2,
  -66.4,
  'lucuaEastDiesel5f',
  'mall',
  'DIESEL（LUCUA 东馆 5F）',
  'DIESEL (LUCUA East 5F)',
  'ディーゼル（ルクア 5F）',
  '坐落于 LUCUA 东馆五层东端的 DIESEL 概念旗舰店，标志性的粗粝灰泥混凝土洞窟门廊搭配霓虹红招牌与猩红烤漆陈列台，紧邻御堂筋侧电梯厅。',
  'Concept DIESEL flagship at the east end of LUCUA East 5F, distinguished by its sculpted rough-stucco grey concrete cave portal, glowing red sign and crimson display fixtures beside the Midosuji-side lift.',
)

g.pin(
  18,
  35.4,
  -57.0,
  'lucuaEastAfternoonTea5f',
  'mall',
  'Afternoon Tea LOVE&TABLE（LUCUA 东馆 5F）',
  'Afternoon Tea LOVE&TABLE (LUCUA East 5F)',
  'アフタヌーンティー・ラブアンドテーブル（ルクア 5F）',
  '位于 LUCUA 东馆五层西南角时空广场入口旁的景观茶饮甜品咖啡馆，人字拼橡木门楣配粉杏卡座与落地窗，可一览大阪站大屋顶钢桁架与时空广场。',
  'Scenic crepe and tea cafe at the southwest Toki-no-Hiroba entrance of LUCUA East 5F, pairing herringbone oak valances and blush banquettes with full-height windows overlooking the Great Roof trusses.',
)

g.pin(
  22,
  32.4,
  -63.4,
  'lucuaEastPlaza6f',
  'mall',
  'PLAZA（LUCUA 东馆 6F）',
  'PLAZA (LUCUA East 6F)',
  'プラザ（ルクア 6F）',
  '位于 LUCUA 东馆六层西南角的大型进口生活杂货与美妆旗舰店，亮粉白双色门头汇集潮流美妆、角色周边与进口零食，紧邻 sanrio house。',
  'Flagship lifestyle, cosmetics and confectionery store at the southwest corner of LUCUA East 6F, anchored by a bright magenta-and-white portal beside sanrio house.',
)

g.pin(
  22,
  31.2,
  -73.6,
  'lucuaEastSanrio6f',
  'mall',
  'sanrio house（LUCUA 东馆 6F）',
  'sanrio house (LUCUA East 6F)',
  'サンリオハウス（ルクア 6F）',
  '2026 年全新亮相于 LUCUA 东馆六层西侧的 sanrio house 旗舰概念店，粉白条纹天棚搭配鼠尾草绿与浅橡木圆形多层毛绒展架及粉色圆台。',
  'New 2026 sanrio house flagship boutique on the west concourse of LUCUA East 6F, dressed with a pastel pink-and-white striped ceiling, sage-green tiered display towers and pink pedestals.',
)

export const lucuaEastMidPlaces: readonly Place[] = lucuaEastMidPlan.pins

// ----------------------------------------------------------------------------
// 7. Pedestrian Circulation Lanes (strictly clear of escalators, shops & lifts)
// ----------------------------------------------------------------------------

for (const y of [12, 15, 18, 22] as const) {
  // Main North Aisle (z = -74.85, centered cleanly between z=-76.6 shops & z=-73.07 escalators)
  g.lane(y, 30.0, -74.85, 111.5, -74.85, 10)
  // Main South Aisle (z = -67.8 on 3F/4F, z = -66.4 on 5F/6F)
  const sz = y <= 15 ? -67.8 : -66.4
  g.lane(y, y === 22 ? 32.8 : 29.0, sz, 102.5, sz, 10)
  // East N-S Cross Promenade connecting Carillon Lift foyer south to flagship east anchors
  g.lane(y, 103.2, -74.8, 103.2, y <= 15 ? -63.0 : -64.5, 4)
}
// NW Lobe north-south circulation
g.lane(12, 29.5, -86.6, 29.5, -67.8, 4)
g.lane(15, 29.5, -86.6, 29.5, -67.8, 4)
g.lane(18, 28.0, -98.0, 28.0, -64.5, 4)
g.lane(18, 22.0, -58.5, 34.5, -58.5, 4)
g.lane(22, 32.6, -98.0, 32.6, -64.5, 4)

// ----------------------------------------------------------------------------
// 8. Store Staff & Evening Shopper Meeting Points (All Verified Walkable & Clear)
// ----------------------------------------------------------------------------

export const lucuaEastMidStaff: readonly LucuaEastStaffSpec[] = [
  // 3F (positioned strictly inside shop/counter collision boxes so walkY(..., 0.25) === undefined)
  { x: 30.5, y: 12, z: -95.0, yaw: 0, role: 'retail' },
  { x: 40.0, y: 12, z: -77.8, yaw: 0, role: 'retail' },
  { x: 80.0, y: 12, z: -77.8, yaw: 0, role: 'retail' },
  { x: 106.0, y: 12, z: -64.2, yaw: -halfPi, role: 'retail' },
  // 4F
  { x: 30.5, y: 15, z: -94.4, yaw: 0, role: 'retail' },
  { x: 53.0, y: 15, z: -77.8, yaw: 0, role: 'retail' },
  { x: 92.0, y: 15, z: -77.8, yaw: 0, role: 'retail' },
  { x: 106.8, y: 15, z: -67.4, yaw: -halfPi, role: 'retail' },
  // 5F
  { x: 30.4, y: 18, z: -59.2, yaw: halfPi, role: 'food' },
  { x: 63.0, y: 18, z: -77.8, yaw: 0, role: 'retail' },
  { x: 114.6, y: 18, z: -66.6, yaw: -halfPi, role: 'retail' },
  { x: 93.0, y: 18, z: -61.8, yaw: pi, role: 'retail' },
  // 6F
  { x: 22.0, y: 22, z: -73.5, yaw: halfPi, role: 'retail' },
  { x: 32.4, y: 22, z: -56.0, yaw: pi, role: 'retail' },
  { x: 64.0, y: 22, z: -77.8, yaw: 0, role: 'retail' },
  { x: 106.8, y: 22, z: -66.0, yaw: -halfPi, role: 'retail' },
] as const

export const lucuaEastMidMeetingPoints: readonly Spawn[] = [
  // 3F: BEAMS forecourt, FREAK'S STORE aisle, JOURNAL STANDARD east foyer
  { x: 30.5, y: 12, z: -86.6, yaw: pi },
  { x: 76.0, y: 12, z: -74.6, yaw: pi },
  { x: 102.4, y: 12, z: -66.8, yaw: halfPi },
  // 4F: TOMORROWLAND forecourt, ete island, RELAQUA lounge
  { x: 30.5, y: 15, z: -86.4, yaw: pi },
  { x: 63.0, y: 15, z: -68.4, yaw: pi },
  { x: 103.5, y: 15, z: -61.5, yaw: 0 },
  // 5F: Afternoon Tea overlook, DIESEL cave entrance, Toki-no-Hiroba foyer
  { x: 34.8, y: 18, z: -57.4, yaw: 0 },
  { x: 103.4, y: 18, z: -66.4, yaw: halfPi },
  { x: 23.6, y: 18, z: -58.5, yaw: halfPi },
  // 6F: sanrio house, PLAZA flagship, PEACH JOHN east foyer
  { x: 31.4, y: 22, z: -73.6, yaw: -halfPi },
  { x: 32.6, y: 22, z: -63.2, yaw: 0 },
  { x: 103.2, y: 22, z: -66.0, yaw: halfPi },
] as const
