import {
  inRing,
  localPoint,
  type Area,
  type Lane,
  type Place,
  type Point,
  type Ramp,
  type Rect,
  type Seat,
  type Spawn,
} from '../../../../core/world.ts'
import { floorplan, type Site } from '../../../../kit/floorplan.ts'
import { chair } from '../../../../kit/seating.ts'
import type { SurveySpot } from '../../surveySpots.ts'
import { nu } from './eastLayout.ts'

// ============================================================================
// Wave 5 — NU Chayamachi (B1F, 1F Vertical Lobby, 2F–6F)
// Benchmark: 2026-12-15 18:18 JST (Pure Node-safe layout contract)
//
// Strictly ZERO Three.js / Canvas / DOM imports (runnable under Node 24
// --experimental-strip-types).
//
// Coordinate frame: `nu = { x: 482.9, z: -268.1, yaw: 0.115 }`
//   +u = East along 1F Corridor Plaza toward NU+ / Chayamachi Street
//   -u = West toward Hankyu Chayamachi Gate & copper fin entrance facade
//   -v = North into the main building block (chamfered NW facade under e62a7423)
//   +v = South side of Corridor Plaza (v <= 6.0 clears neighbor bldg_da6de376)
//
// Spatial & Architectural Invariants:
//   1. B1–6F interior outline stays strictly inside PLATEAU `e62a7423` (cut at
//      27.0 m in cityProfile.ts) and >= 2.0 m clear of all neighboring buildings.
//   2. Ceiling clearance strictly obeys `top < nextFloorY - 0.549` on every
//      floor, and 6F roof top (26.20) stays strictly < 27.0 m PLATEAU crown.
//   3. Locked `nuChayamachiLift` shaft (B1–6F, from w5-east-lifts #89):
//      nu local center (11.20, -12.60), u in [9.90, 12.50], v in [-13.90, -11.30],
//      opening +v south onto landing (11.20, -9.80). Kept wide open on B1–6F.
//   4. Authentic 2026-12-15 floor identities:
//      B1F: FEELCYCLE, jump one, Mouth Peace Dental, iCure Clinic, DIFFERENTLY
//      1F:  North Vertical Core Lobby off existing 1F Corridor Plaza (u∈[8.2,19.8])
//      2F:  BIG TIME, FRAPBOIS, ERIKO YAMAGUCHI, uno pulir + TOWER 4F/6F decals
//      3F:  Flagship アニメイト梅田 (Animate Umeda) + Animate Café Gratte
//      4F:  TOWER VINYL UMEDA (relocated 2025-02-07 — STRICTLY 4F!) + GiGO NU茶屋町
//      5F:  ムラサキスポーツ (Murasaki Sports) + 石橋楽器店 (Ishibashi Music)
//      6F:  West Japan Flagship TOWER RECORDS 梅田NU茶屋町店 + TOWER RECORDS CAFE
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

export function nuPoint(u: number, v: number): Point {
  return localPoint(nu.x, nu.z, nu.yaw, u, v)
}

export type NuFloorY = -6 | 0 | 6 | 12 | 15 | 18 | 22
export type NuFullFloorY = -6 | 6 | 12 | 15 | 18 | 22

export const NU_LEVELS = {
  B1: -6,
  F1: 0,
  F2: 6,
  F3: 12,
  F4: 15,
  F5: 18,
  F6: 22,
} as const

export const NU_FULL_FLOORS: readonly NuFullFloorY[] = [-6, 6, 12, 15, 18, 22] as const
export const NU_ALL_FLOORS: readonly NuFloorY[] = [-6, 0, 6, 12, 15, 18, 22] as const

export type NuCeilSpec = {
  readonly floorY: NuFloorY
  readonly undersideY: number
  readonly topY: number
  readonly cameraClear: number
  readonly cameraTop: number
  readonly maxShopH: number
}

// Strict ceiling clearance contract:
//   B1 (-6) -> 1F (0): underside -1.82, top -0.60  (< -0.549)
//   1F (0)  -> 2F (6): underside  5.08, top  5.42  (<  5.451)
//   2F (6)  -> 3F (12): underside 11.08, top 11.42 (< 11.451)
//   3F (12) -> 4F (15): underside 14.32, top 14.44 (< 14.451)
//   4F (15) -> 5F (18): underside 17.32, top 17.44 (< 17.451)
//   5F (18) -> 6F (22): underside 21.12, top 21.42 (< 21.451)
//   6F (22) top floor:  underside 25.80, top 26.20 (< 27.0 PLATEAU crown)
export const NU_CEIL_SPECS: Readonly<Record<NuFloorY, NuCeilSpec>> = {
  [-6]: { floorY: -6, undersideY: -1.82, topY: -0.6, cameraClear: 4.08, cameraTop: -0.6, maxShopH: 3.92 },
  0: { floorY: 0, undersideY: 5.08, topY: 5.42, cameraClear: 4.98, cameraTop: 5.42, maxShopH: 4.84 },
  6: { floorY: 6, undersideY: 11.08, topY: 11.42, cameraClear: 4.98, cameraTop: 11.42, maxShopH: 4.84 },
  12: { floorY: 12, undersideY: 14.32, topY: 14.44, cameraClear: 2.26, cameraTop: 14.44, maxShopH: 2.18 },
  15: { floorY: 15, undersideY: 17.32, topY: 17.44, cameraClear: 2.26, cameraTop: 17.44, maxShopH: 2.18 },
  18: { floorY: 18, undersideY: 21.12, topY: 21.42, cameraClear: 3.02, cameraTop: 21.42, maxShopH: 2.94 },
  22: { floorY: 22, undersideY: 25.8, topY: 26.2, cameraClear: 3.56, cameraTop: 26.2, maxShopH: 3.44 },
}

// Chamfered building envelope in `nu` local (u, v) — 100% inside PLATEAU e62a7423
// and >= 2.0 m clear of all adjacent buildings & 1F exterior copper fin blocks.
export const NU_OUTLINE_UV: readonly Point[] = [
  [1.8, 6.0],
  [51.4, 6.0],
  [51.4, -24.0],
  [12.4, -24.0],
  [1.8, -5.6],
]

export const NU_OUTLINE: readonly Point[] = NU_OUTLINE_UV.map(([u, v]) => nuPoint(u, v))

// 1F North Vertical Core Lobby opening directly off Corridor Plaza across u ∈ [8.2, 19.8]
export const NU_1F_LOBBY_UV: readonly Point[] = [
  [8.2, -5.8],
  [19.8, -5.8],
  [19.8, -11.6],
  [39.6, -11.6],
  [39.6, -21.8],
  [13.2, -21.8],
  [8.2, -13.6],
]

export const NU_1F_LOBBY_OUTLINE: readonly Point[] = NU_1F_LOBBY_UV.map(([u, v]) => nuPoint(u, v))

// Locked `nuChayamachiLift` shaft contract from w5-east-lifts (#89)
export const NU_LIFT_SPEC = {
  u: 11.2,
  v: -12.6,
  u0: 9.9,
  u1: 12.5,
  v0: -13.9,
  v1: -11.3,
  landingU: 11.2,
  landingV: -9.8,
  width: 2.6,
  depth: 2.6,
} as const

export type NuRampSpec = {
  readonly id: string
  readonly fromY: NuFloorY
  readonly toY: NuFloorY
  readonly u0: number
  readonly v0: number
  readonly u1: number
  readonly v1: number
  readonly w: number
  readonly labelUpJp: string
  readonly labelUpEn: string
  readonly labelDownJp: string
  readonly labelDownEn: string
}

// Stacked paired escalators B1 ↔ 1F ↔ 2F ↔ 3F ↔ 4F ↔ 5F ↔ 6F
// Alternating lanes v = -18.4 and v = -14.2 (4.2 m center spacing > 3.1 m width -> 1.1 m separation)
// All slopes <= 24.4 deg (< 25 deg standard & < 38 deg Recast limit)
export const NU_RAMPS: readonly NuRampSpec[] = [
  {
    id: 'nu-b1-1f',
    fromY: -6,
    toY: 0,
    u0: 34.2,
    v0: -18.4,
    u1: 21.0,
    v1: -18.4,
    w: 1.55,
    labelUpJp: '1F コリドールプラザ・出口',
    labelUpEn: '1F CORRIDOR PLAZA',
    labelDownJp: 'B1F フィットネス・クリニック',
    labelDownEn: 'B1F FITNESS & CLINICS',
  },
  {
    id: 'nu-1f-2f',
    fromY: 0,
    toY: 6,
    u0: 21.0,
    v0: -14.2,
    u1: 34.2,
    v1: -14.2,
    w: 1.55,
    labelUpJp: '2F ファッション・3F アニメイト',
    labelUpEn: '2F FASHION · 3F ANIMATE',
    labelDownJp: '1F コリドールプラザ',
    labelDownEn: '1F CORRIDOR PLAZA',
  },
  {
    id: 'nu-2f-3f',
    fromY: 6,
    toY: 12,
    u0: 34.2,
    v0: -18.4,
    u1: 21.0,
    v1: -18.4,
    w: 1.55,
    labelUpJp: '3F アニメイト梅田',
    labelUpEn: '3F ANIMATE UMEDA',
    labelDownJp: '2F ファッション・1F 出口',
    labelDownEn: '2F FASHION · 1F EXIT',
  },
  {
    id: 'nu-3f-4f',
    fromY: 12,
    toY: 15,
    u0: 23.8,
    v0: -14.2,
    u1: 31.3,
    v1: -14.2,
    w: 1.55,
    labelUpJp: '4F TOWER VINYL · GiGO',
    labelUpEn: '4F TOWER VINYL · GiGO',
    labelDownJp: '3F アニメイト梅田',
    labelDownEn: '3F ANIMATE UMEDA',
  },
  {
    id: 'nu-4f-5f',
    fromY: 15,
    toY: 18,
    u0: 31.3,
    v0: -18.4,
    u1: 23.8,
    v1: -18.4,
    w: 1.55,
    labelUpJp: '5F ムラサキスポーツ・石橋楽器',
    labelUpEn: '5F SPORTS & MUSIC',
    labelDownJp: '4F TOWER VINYL · GiGO',
    labelDownEn: '4F TOWER VINYL · GiGO',
  },
  {
    id: 'nu-5f-6f',
    fromY: 18,
    toY: 22,
    u0: 22.8,
    v0: -14.2,
    u1: 32.4,
    v1: -14.2,
    w: 1.55,
    labelUpJp: '6F TOWER RECORDS · CAFE',
    labelUpEn: '6F TOWER RECORDS & CAFE',
    labelDownJp: '5F ムラサキスポーツ・石橋楽器',
    labelDownEn: '5F SPORTS & MUSIC',
  },
]

export type NuFaceDir = '+v' | '-v' | '+u' | '-u'

export type NuShopTheme =
  | 'feelcycle'
  | 'jumpOne'
  | 'dentalClinic'
  | 'wellnessClinic'
  | 'differently'
  | 'bigTime'
  | 'frapbois'
  | 'erikoYamaguchi'
  | 'unoPulir'
  | 'selectShop'
  | 'animateManga'
  | 'animateGoods'
  | 'animateKpop'
  | 'animateGratte'
  | 'animateCounter'
  | 'towerVinylBins'
  | 'towerVinylWall'
  | 'gigoClawBank'
  | 'gigoArcadeWall'
  | 'murasakiWall'
  | 'murasakiIsland'
  | 'ishibashiGuitarWall'
  | 'ishibashiAmpWall'
  | 'ishibashiKeys'
  | 'towerRecordsRacks'
  | 'towerKpopWall'
  | 'towerStage'
  | 'towerCheckout'
  | 'towerCafeCounter'

export type NuShopSpec = {
  readonly id: string
  readonly y: NuFullFloorY
  readonly title: string
  readonly jp: string
  readonly sub: string
  readonly theme: NuShopTheme
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
  readonly h: number
  readonly front: NuFaceDir
  readonly secondaryFront?: NuFaceDir
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly fasciaSub?: string
  readonly accent?: string
  readonly lowIsland?: boolean
  readonly staffed?: boolean
  readonly staffRole?: 'retail' | 'food'
}

export type NuTableSpec = {
  readonly id: string
  readonly y: NuFullFloorY
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly style: 'gratteCafe' | 'vinylListening' | 'towerCafe'
  readonly seats: number
  readonly seatSide: 'both' | 'front' | 'back'
}

export type NuBenchSpec = {
  readonly id: string
  readonly y: NuFullFloorY
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly facing: '+v' | '-v' | '+u' | '-u'
  readonly seats: number
  readonly style: 'b1Studio' | 'galleryOak' | 'musicLounge'
}

export type NuStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

export type NuCameraCeiling = {
  readonly id: string
  readonly outline: readonly Point[]
  readonly y: NuFloorY
  readonly clear: number
  readonly top: number
  readonly ramps: readonly Ramp[]
  readonly holes: readonly (readonly Point[])[]
}

// ============================================================================
// 1. Floorplan, Walkable Slabs, Escalators & 3-Side Well Guardrails
// ============================================================================

export const nuChayamachiPlan = floorplan()
export const nuChayamachiSeats: Seat[] = []
const staffList: NuStaffSpec[] = []
const meetingList: Spawn[] = []

const n = nuChayamachiPlan.at(nu)

// Walkable slabs for B1, 2F–6F + 1F Vertical Core Lobby
for (const y of NU_FULL_FLOORS) {
  n.polygon(y, NU_OUTLINE_UV as Point[], 'mall')
}
n.polygon(0, NU_1F_LOBBY_UV as Point[], 'gallery')

// Register all 6 paired escalators (B1 ↔ 1F ↔ 2F ↔ 3F ↔ 4F ↔ 5F ↔ 6F)
export const nuRamps: Ramp[] = []
for (const r of NU_RAMPS) {
  const flight = n.stairs(r.fromY, r.u0, r.v0, r.u1, r.v1, r.w, 'pair', r.toY - r.fromY)
  nuRamps.push(flight)
}

export function nuBoxPolyUV(u0: number, v0: number, u1: number, v1: number): Point[] {
  return [
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ]
}

export function nuBoxPolyWorld(u0: number, v0: number, u1: number, v1: number): Point[] {
  return nuBoxPolyUV(u0, v0, u1, v1).map(([u, v]) => nuPoint(u, v))
}

// Lift shaft cutout polygon (with slight 0.08 m tolerance so slab edges kiss shaft trim cleanly)
export const NU_LIFT_HOLE_UV: readonly Point[] = nuBoxPolyUV(
  NU_LIFT_SPEC.u0 - 0.08,
  NU_LIFT_SPEC.v0 - 0.08,
  NU_LIFT_SPEC.u1 + 0.08,
  NU_LIFT_SPEC.v1 + 0.08,
)
export const NU_LIFT_HOLE_WORLD: readonly Point[] = NU_LIFT_HOLE_UV.map(([u, v]) => nuPoint(u, v))

export function nuRampCutUV(r: NuRampSpec, padAlong = 0, padSide = 0): Point[] {
  const uLo = Math.min(r.u0, r.u1) - padAlong
  const uHi = Math.max(r.u0, r.u1) + padAlong
  const vLo = r.v0 - r.w - padSide
  const vHi = r.v0 + r.w + padSide
  return nuBoxPolyUV(uLo, vLo, uHi, vHi)
}

export type NuGuardrailSpec = {
  readonly y: NuFloorY
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
}

// Guard the 3 non-boarding sides of every upper escalator well (1F–6F)
// (side rails along v0 ± (w + 0.14) and rear end rail at the foot projection u0,
// leaving the boarding/alighting head u1 completely open!)
export const nuWellGuardrails: NuGuardrailSpec[] = []
for (const r of NU_RAMPS) {
  const y = r.toY
  const uLo = Math.min(r.u0, r.u1)
  const uHi = Math.max(r.u0, r.u1)
  const len = uHi - uLo
  const uMid = (uLo + uHi) * 0.5
  const railT = 0.14
  const railOff = r.w + 0.22
  // Two long side guardrails
  for (const s of [-1, 1] as const) {
    const gr: NuGuardrailSpec = { y, u: uMid, v: r.v0 + s * railOff, w: len + 0.24, d: railT }
    nuWellGuardrails.push(gr)
    n.block(y, gr.u, gr.v, gr.w, gr.d, 0, 1.08)
  }
  // Rear end guardrail (opposite the boarding head u1, positioned outside the foot u0 by 0.22 m)
  const backDir = r.u0 < r.u1 ? -1 : 1
  const endU = r.u0 + backDir * 0.22
  const endGr: NuGuardrailSpec = { y, u: endU, v: r.v0, w: railT, d: railOff * 2 + railT }
  nuWellGuardrails.push(endGr)
  n.block(y, endGr.u, endGr.v, endGr.w, endGr.d, 0, 1.08)
}

// ============================================================================
// 2. Interior Structural Columns (B1, 2F–6F) & Core Clearance Helpers
// ============================================================================

export const NU_INTERIOR_COLUMNS_UV: readonly Point[] = [
  [15.8, -5.2],
  [26.2, -5.2],
  [37.2, -5.2],
  [15.8, 0.8],
  [26.2, 0.8],
  [37.2, 0.8],
  [44.6, -11.8],
  [44.6, -3.2],
]

for (const y of NU_FULL_FLOORS) {
  const colH = NU_CEIL_SPECS[y].undersideY - y
  for (const [cu, cv] of NU_INTERIOR_COLUMNS_UV) {
    n.block(y, cu, cv, 0.78, 0.78, 0, colH)
  }
}

// 1F Lobby directory pylon beside north portal (clear of lift landing & escalator approach)
export const NU_1F_DIR_UV = { u: 17.6, v: -8.6, w: 0.96, d: 0.36 } as const
n.block(0, NU_1F_DIR_UV.u, NU_1F_DIR_UV.v, NU_1F_DIR_UV.w, NU_1F_DIR_UV.d, 0, 2.08)

// Track oriented/local collision boxes for self-validation
type LocalBox = { readonly id: string; readonly y: NuFloorY; readonly u0: number; readonly u1: number; readonly v0: number; readonly v1: number }
const solidBoxes: LocalBox[] = []

for (const y of NU_FULL_FLOORS) {
  for (const [idx, [cu, cv]] of NU_INTERIOR_COLUMNS_UV.entries()) {
    solidBoxes.push({ id: `col-${y}-${idx}`, y, u0: cu - 0.39, u1: cu + 0.39, v0: cv - 0.39, v1: cv + 0.39 })
  }
}
solidBoxes.push({
  id: 'dir-1f',
  y: 0,
  u0: NU_1F_DIR_UV.u - NU_1F_DIR_UV.w / 2,
  u1: NU_1F_DIR_UV.u + NU_1F_DIR_UV.w / 2,
  v0: NU_1F_DIR_UV.v - NU_1F_DIR_UV.d / 2,
  v1: NU_1F_DIR_UV.v + NU_1F_DIR_UV.d / 2,
})
for (const [i, gr] of nuWellGuardrails.entries()) {
  solidBoxes.push({
    id: `guard-${i}`,
    y: gr.y,
    u0: gr.u - gr.w / 2,
    u1: gr.u + gr.w / 2,
    v0: gr.v - gr.d / 2,
    v1: gr.v + gr.d / 2,
  })
}

export function inNuCoreClearance(u: number, v: number, pad = 0.5): boolean {
  // Lift shaft + open south landing apron
  if (
    u >= NU_LIFT_SPEC.u0 - 0.7 - pad &&
    u <= NU_LIFT_SPEC.u1 + 0.9 + pad &&
    v >= NU_LIFT_SPEC.v0 - 0.4 - pad &&
    v <= -7.0 + pad
  ) {
    return true
  }
  // Paired escalator wells + both landing throats
  if (u >= 18.2 - pad && u <= 37.0 + pad && v >= -20.6 - pad && v <= -11.8 + pad) {
    return true
  }
  return false
}

// ============================================================================
// 3. Shops, Fixtures, Cafe Tables & Benches across B1F & 2F–6F
// ============================================================================

const shopsList: NuShopSpec[] = []
const tablesList: NuTableSpec[] = []
const benchesList: NuBenchSpec[] = []

function faceYaw(front: NuFaceDir): number {
  if (front === '+v') return nu.yaw
  if (front === '-v') return nu.yaw + pi
  if (front === '+u') return nu.yaw + halfPi
  return nu.yaw - halfPi
}

function addShop(spec: NuShopSpec) {
  shopsList.push(spec)
  const cu = (spec.u0 + spec.u1) * 0.5
  const cv = (spec.v0 + spec.v1) * 0.5
  const w = spec.u1 - spec.u0
  const d = spec.v1 - spec.v0
  n.block(spec.y, cu, cv, w, d, 0, spec.h)
  solidBoxes.push({ id: spec.id, y: spec.y, u0: spec.u0, u1: spec.u1, v0: spec.v0, v1: spec.v1 })

  if (spec.staffed) {
    // Staff stands 0.64 m behind the open waist-high serving counter (inside the 1.25 m recessed counter alcove)
    let su = cu
    let sv = cv
    if (spec.front === '+v') sv = spec.v1 - 0.64
    else if (spec.front === '-v') sv = spec.v0 + 0.64
    else if (spec.front === '+u') su = spec.u1 - 0.64
    else su = spec.u0 + 0.64
    const [wx, wz] = nuPoint(su, sv)
    staffList.push({ x: wx, y: spec.y, z: wz, yaw: faceYaw(spec.front), role: spec.staffRole ?? 'retail' })
  }
}

function addTable(spec: NuTableSpec) {
  tablesList.push(spec)
  const extraFront = spec.seatSide === 'both' || spec.seatSide === 'front' ? 0.52 : 0
  const extraBack = spec.seatSide === 'both' || spec.seatSide === 'back' ? 0.52 : 0
  const colD = spec.d + extraFront + extraBack
  const colOffV = (extraFront - extraBack) * 0.5
  n.block(spec.y, spec.u, spec.v + colOffV, spec.w + 0.04, colD, 0, 0.9)
  solidBoxes.push({
    id: spec.id,
    y: spec.y,
    u0: spec.u - (spec.w + 0.04) * 0.5,
    u1: spec.u + (spec.w + 0.04) * 0.5,
    v0: spec.v + colOffV - colD * 0.5,
    v1: spec.v + colOffV + colD * 0.5,
  })

  const [wx, wz] = nuPoint(spec.u, spec.v)
  const site: Site = { x: wx, z: wz, yaw: nu.yaw }
  const sides: readonly (1 | -1)[] =
    spec.seatSide === 'both' ? [1, -1] : spec.seatSide === 'front' ? [1] : [-1]
  const perSide = Math.max(1, Math.floor(spec.seats / sides.length))
  const usable = Math.max(0.4, spec.w - 0.72)
  const pitch = perSide > 1 ? usable / (perSide - 1) : 0
  const seatV = spec.d * 0.5 + 0.25
  const standV = spec.d * 0.5 + 0.96

  let idx = 0
  for (const side of sides) {
    for (let i = 0; i < perSide; i++) {
      const lu = perSide > 1 ? -usable * 0.5 + i * pitch : 0
      const gazeYaw = side === 1 ? pi : 0
      nuChayamachiSeats.push(
        chair(site, `${spec.id}:s${idx++}`, spec.y, lu, side * seatV, gazeYaw, 0.46, lu, side * standV),
      )
    }
  }
}

function addBench(spec: NuBenchSpec) {
  benchesList.push(spec)
  n.block(spec.y, spec.u, spec.v, spec.w, spec.d, 0, 0.52)
  solidBoxes.push({
    id: spec.id,
    y: spec.y,
    u0: spec.u - spec.w * 0.5,
    u1: spec.u + spec.w * 0.5,
    v0: spec.v - spec.d * 0.5,
    v1: spec.v + spec.d * 0.5,
  })

  const [wx, wz] = nuPoint(spec.u, spec.v)
  const yaw = faceYaw(spec.facing)
  const site: Site = { x: wx, z: wz, yaw }
  const alongLen = spec.facing === '+v' || spec.facing === '-v' ? spec.w : spec.d
  const depth = spec.facing === '+v' || spec.facing === '-v' ? spec.d : spec.w
  const usable = Math.max(0.6, alongLen - 0.85)
  const pitch = spec.seats > 1 ? usable / (spec.seats - 1) : 0
  const seatV = depth * 0.14
  const standV = depth * 0.5 + 0.68
  for (let i = 0; i < spec.seats; i++) {
    const lu = spec.seats > 1 ? -usable * 0.5 + i * pitch : 0
    nuChayamachiSeats.push(chair(site, `${spec.id}:b${i}`, spec.y, lu, seatV, 0, 0.45, lu, standV))
  }
}

// ----------------------------------------------------------------------------
// B1F (y = -6, ceil underside -1.82) — Fitness & Wellness Clinics
// ----------------------------------------------------------------------------
addShop({
  id: 'nu-b1-feelcycle',
  y: -6,
  title: 'FEELCYCLE',
  jp: 'FEELCYCLE 梅田茶屋町',
  sub: 'DARK CYCLING STUDIO · B1F',
  theme: 'feelcycle',
  u0: 2.6,
  u1: 12.6,
  v0: -3.2,
  v1: 5.0,
  h: 3.7,
  front: '+u',
  secondaryFront: '-v',
  fasciaBg: '#12151c',
  fasciaFg: '#ffffff',
  fasciaSub: '#56e2ff',
  accent: '#00c8ff',
  staffed: true,
  staffRole: 'retail',
})
addShop({
  id: 'nu-b1-jumpone',
  y: -6,
  title: 'jump one',
  jp: 'jump one 梅田',
  sub: 'TRAMPOLINE FITNESS STUDIO',
  theme: 'jumpOne',
  u0: 17.6,
  u1: 31.8,
  v0: 2.2,
  v1: 5.3,
  h: 3.7,
  front: '-v',
  fasciaBg: '#1a1816',
  fasciaFg: '#f5d27a',
  fasciaSub: '#e2d8c5',
  accent: '#d8a642',
})
addShop({
  id: 'nu-b1-differently',
  y: -6,
  title: 'DIFFERENTLY',
  jp: 'ディファレントリー',
  sub: 'SELECT APPAREL & LIFESTYLE',
  theme: 'differently',
  u0: 35.4,
  u1: 50.4,
  v0: 2.2,
  v1: 5.3,
  h: 3.7,
  front: '-v',
  fasciaBg: '#2b2826',
  fasciaFg: '#f5f0e8',
  fasciaSub: '#c8bfb2',
  accent: '#b48a5a',
})
addShop({
  id: 'nu-b1-mouthpeace',
  y: -6,
  title: 'Mouth Peace 矯正歯科',
  jp: 'マウスピース矯正歯科 梅田茶屋町',
  sub: 'ORTHODONTIC DENTAL CLINIC',
  theme: 'dentalClinic',
  u0: 46.2,
  u1: 50.8,
  v0: -22.8,
  v1: -13.2,
  h: 3.7,
  front: '-u',
  fasciaBg: '#f4f8f7',
  fasciaFg: '#1b4a46',
  fasciaSub: '#4a8880',
  accent: '#4cb8aa',
  staffed: true,
  staffRole: 'retail',
})
addShop({
  id: 'nu-b1-icure',
  y: -6,
  title: 'iCure 鍼灸接骨院',
  jp: 'iCure 鍼灸接骨院 NU茶屋町',
  sub: 'ACUPUNCTURE & OSTEOPATHIC CLINIC',
  theme: 'wellnessClinic',
  u0: 46.2,
  u1: 50.8,
  v0: -10.2,
  v1: -1.4,
  h: 3.7,
  front: '-u',
  fasciaBg: '#edf6fa',
  fasciaFg: '#184462',
  fasciaSub: '#4a7ea0',
  accent: '#2894c8',
})
addBench({
  id: 'nu-b1-bench',
  y: -6,
  u: 21.2,
  v: -5.2,
  w: 3.2,
  d: 0.72,
  facing: '+v',
  seats: 3,
  style: 'b1Studio',
})

// ----------------------------------------------------------------------------
// 2F (y = 6, ceil underside 11.08) — Fashion, Vintage & Beauty Salon
// ----------------------------------------------------------------------------
addShop({
  id: 'nu-2f-bigtime',
  y: 6,
  title: 'BIG TIME',
  jp: 'ビッグタイム（ヴィンテージ・古着）',
  sub: 'VINTAGE & USED CLOTHING',
  theme: 'bigTime',
  u0: 2.6,
  u1: 12.8,
  v0: -3.2,
  v1: 5.0,
  h: 4.5,
  front: '+u',
  secondaryFront: '-v',
  fasciaBg: '#2e2118',
  fasciaFg: '#f8e6c8',
  fasciaSub: '#e2a858',
  accent: '#d96b27',
})
addShop({
  id: 'nu-2f-frapbois',
  y: 6,
  title: 'FRAPBOIS',
  jp: 'フラボア',
  sub: 'CONTEMPORARY JAPANESE FASHION',
  theme: 'frapbois',
  u0: 17.6,
  u1: 31.8,
  v0: 2.2,
  v1: 5.3,
  h: 4.5,
  front: '-v',
  fasciaBg: '#f6f5f0',
  fasciaFg: '#1b2638',
  fasciaSub: '#4a6898',
  accent: '#2856a8',
})
addShop({
  id: 'nu-2f-eriko',
  y: 6,
  title: 'ERIKO YAMAGUCHI',
  jp: 'エリコ ヤマグチ',
  sub: 'DESIGNER APPAREL & ATELIER',
  theme: 'erikoYamaguchi',
  u0: 35.4,
  u1: 50.4,
  v0: 2.2,
  v1: 5.3,
  h: 4.5,
  front: '-v',
  fasciaBg: '#ebe4d6',
  fasciaFg: '#2a241e',
  fasciaSub: '#7a6c5a',
  accent: '#9c7d54',
})
addShop({
  id: 'nu-2f-unopulir',
  y: 6,
  title: 'uno pulir',
  jp: 'ウノプリール（ビューティーサロン）',
  sub: 'HAIR · BEAUTY · TOTAL SALON',
  theme: 'unoPulir',
  u0: 46.2,
  u1: 50.8,
  v0: -22.8,
  v1: -13.2,
  h: 4.5,
  front: '-u',
  fasciaBg: '#342c26',
  fasciaFg: '#faf3e6',
  fasciaSub: '#d8bc8e',
  accent: '#c8a46c',
  staffed: true,
  staffRole: 'retail',
})
addShop({
  id: 'nu-2f-select',
  y: 6,
  title: 'NU STYLE GALLERY',
  jp: '茶屋町スタイル・セレクト',
  sub: 'SEASONAL EDIT · ACCESSORIES',
  theme: 'selectShop',
  u0: 46.2,
  u1: 50.8,
  v0: -10.2,
  v1: -1.4,
  h: 4.5,
  front: '-u',
  fasciaBg: '#232428',
  fasciaFg: '#f4f2ec',
  fasciaSub: '#c8a676',
  accent: '#b8764a',
})
addBench({
  id: 'nu-2f-bench',
  y: 6,
  u: 21.2,
  v: -5.2,
  w: 3.4,
  d: 0.72,
  facing: '+v',
  seats: 3,
  style: 'galleryOak',
})

// ----------------------------------------------------------------------------
// 3F (y = 12, ceil underside 14.32) — Flagship アニメイト梅田 (Animate Umeda)
//   + Animate Café Gratte (cobalt ceiling, white zigzag tracks, manga shelves)
// ----------------------------------------------------------------------------
addShop({
  id: 'nu-3f-gratte',
  y: 12,
  title: 'Animate Café Gratte',
  jp: 'アニメイトカフェグラッテ梅田',
  sub: 'GRAPHIC LATTE · ICING COOKIES',
  theme: 'animateGratte',
  u0: 2.6,
  u1: 8.6,
  v0: -3.2,
  v1: 5.0,
  h: 2.15,
  front: '+u',
  secondaryFront: '-v',
  fasciaBg: '#0c5ec2',
  fasciaFg: '#ffffff',
  fasciaSub: '#ffeb6b',
  accent: '#ffd400',
  staffed: true,
  staffRole: 'food',
})
// Two interactive Gratte cafe tables in front of Animate Café Gratte
addTable({
  id: 'nu-3f-gratte-t1',
  y: 12,
  u: 11.4,
  v: -1.4,
  w: 1.5,
  d: 0.78,
  style: 'gratteCafe',
  seats: 2,
  seatSide: 'both',
})
addTable({
  id: 'nu-3f-gratte-t2',
  y: 12,
  u: 11.4,
  v: 3.0,
  w: 1.5,
  d: 0.78,
  style: 'gratteCafe',
  seats: 2,
  seatSide: 'both',
})
// Dense white manga & new-releases island gondolas (walkable aisles all around!)
addShop({
  id: 'nu-3f-manga-a',
  y: 12,
  title: 'NEW RELEASES 新刊',
  jp: 'コミック・新刊・ライトノベル',
  sub: 'MANGA · LIGHT NOVELS · JUMP',
  theme: 'animateManga',
  u0: 17.6,
  u1: 24.4,
  v0: -3.6,
  v1: -1.4,
  h: 1.48,
  front: '-v',
  secondaryFront: '+v',
  fasciaBg: '#f4c622',
  fasciaFg: '#1a1c20',
  accent: '#0c5ec2',
  lowIsland: true,
})
addShop({
  id: 'nu-3f-manga-b',
  y: 12,
  title: 'ANIME & MANGA',
  jp: 'コミック・人気タイトル棚',
  sub: 'COMICS · ARTBOOKS · MAGAZINES',
  theme: 'animateManga',
  u0: 28.0,
  u1: 35.4,
  v0: -3.6,
  v1: -1.4,
  h: 1.48,
  front: '-v',
  secondaryFront: '+v',
  fasciaBg: '#0c5ec2',
  fasciaFg: '#ffffff',
  accent: '#ffda2b',
  lowIsland: true,
})
addShop({
  id: 'nu-3f-manga-c',
  y: 12,
  title: 'CHARACTER GOODS',
  jp: 'キャラクターグッズ・缶バッジ',
  sub: 'ACRYLIC STANDS · PLUSH · BADGES',
  theme: 'animateManga',
  u0: 17.6,
  u1: 35.4,
  v0: 2.8,
  v1: 5.3,
  h: 2.12,
  front: '-v',
  fasciaBg: '#0c5ec2',
  fasciaFg: '#ffffff',
  fasciaSub: '#d8ecff',
  accent: '#ffd82a',
})
addShop({
  id: 'nu-3f-goods-ne',
  y: 12,
  title: 'animate UMEDA',
  jp: 'アニメイト梅田 メインレジ・イベント',
  sub: 'MAIN COUNTER · LIMITED FAIR',
  theme: 'animateCounter',
  u0: 46.2,
  u1: 50.8,
  v0: -22.8,
  v1: -13.2,
  h: 2.15,
  front: '-u',
  fasciaBg: '#0a52b0',
  fasciaFg: '#ffffff',
  fasciaSub: '#ffe040',
  accent: '#ffd82a',
  staffed: true,
  staffRole: 'retail',
})
addShop({
  id: 'nu-3f-kpop',
  y: 12,
  title: 'K-POP IMPORT ZONE',
  jp: 'アニメイト K-POP・グローバルインポート',
  sub: '2026 EXPANDED K-POP & GLOBAL GOODS',
  theme: 'animateKpop',
  u0: 46.2,
  u1: 50.8,
  v0: -10.2,
  v1: 4.8,
  h: 2.15,
  front: '-u',
  fasciaBg: '#181c2c',
  fasciaFg: '#ff70c8',
  fasciaSub: '#76e8ff',
  accent: '#0c5ec2',
})

// ----------------------------------------------------------------------------
// 4F (y = 15, ceil underside 17.32) — TOWER VINYL UMEDA (4F since 2025-02-07!)
//   + GiGO NU Chayamachi (opened 2025-02-21, cobalt ceiling & neon claw banks)
// ----------------------------------------------------------------------------
addShop({
  id: 'nu-4f-vinyl-wall',
  y: 15,
  title: 'TOWER VINYL UMEDA',
  jp: 'TOWER VINYL 梅田店（アナログレコード）',
  sub: '30,000+ LPs · NEW & USED VINYL · 4F',
  theme: 'towerVinylWall',
  u0: 2.6,
  u1: 9.2,
  v0: -3.2,
  v1: 5.0,
  h: 2.15,
  front: '+u',
  secondaryFront: '-v',
  fasciaBg: '#f5c71a',
  fasciaFg: '#c4161c',
  fasciaSub: '#1a1816',
  accent: '#181614',
  staffed: true,
  staffRole: 'retail',
})
addShop({
  id: 'nu-4f-vinyl-bins-n',
  y: 15,
  title: 'ROCK · JAZZ · CITY POP LP',
  jp: 'アナログレコード・中古盤コーナー',
  sub: '12-INCH VINYL BINS · JAPANESE GROOVE',
  theme: 'towerVinylBins',
  u0: 17.6,
  u1: 24.4,
  v0: -3.6,
  v1: -1.4,
  h: 1.32,
  front: '-v',
  secondaryFront: '+v',
  fasciaBg: '#1b1916',
  fasciaFg: '#f5c71a',
  accent: '#c4161c',
  lowIsland: true,
})
addShop({
  id: 'nu-4f-vinyl-bins-s',
  y: 15,
  title: 'TOWER VINYL LISTENING',
  jp: 'タワーヴァイナル 試聴・中古LP',
  sub: 'TURNTABLE TEST BAR · AUDIOPHILE',
  theme: 'towerVinylBins',
  u0: 17.6,
  u1: 26.8,
  v0: 2.8,
  v1: 5.3,
  h: 2.12,
  front: '-v',
  fasciaBg: '#1a1816',
  fasciaFg: '#f5c71a',
  fasciaSub: '#f2ece0',
  accent: '#c4161c',
})
// Listening Turntable Bar with interactive stools in Tower Vinyl Umeda
addTable({
  id: 'nu-4f-vinyl-bar',
  y: 15,
  u: 12.2,
  v: 0.8,
  w: 2.4,
  d: 0.78,
  style: 'vinylListening',
  seats: 4,
  seatSide: 'both',
})
// GiGO NU Chayamachi East Wing — Neon UFO Catcher Triple Twin Crane-Game Arrays
addShop({
  id: 'nu-4f-gigo-bank-a',
  y: 15,
  title: 'GiGO  UFO CATCHER',
  jp: 'GiGO NU茶屋町 クレーンゲーム',
  sub: 'TRIPLE TWIN · PLUSH PRIZES',
  theme: 'gigoClawBank',
  u0: 29.0,
  u1: 35.6,
  v0: -3.6,
  v1: -1.4,
  h: 2.02,
  front: '-v',
  secondaryFront: '+v',
  fasciaBg: '#0c3ca8',
  fasciaFg: '#ffffff',
  fasciaSub: '#58e8ff',
  accent: '#ff3cb8',
  lowIsland: true,
})
addShop({
  id: 'nu-4f-gigo-bank-b',
  y: 15,
  title: 'GiGO  CRANE ZONE',
  jp: 'GiGO プライズ・フィギュア',
  sub: 'ANIME FIGURES · LIMITED PRIZES',
  theme: 'gigoClawBank',
  u0: 29.4,
  u1: 42.4,
  v0: 2.8,
  v1: 5.3,
  h: 2.12,
  front: '-v',
  fasciaBg: '#0c3ca8',
  fasciaFg: '#ffffff',
  fasciaSub: '#ff64cc',
  accent: '#2ce8ff',
})
addShop({
  id: 'nu-4f-gigo-ne',
  y: 15,
  title: 'GiGO NU茶屋町',
  jp: 'GiGO NU茶屋町 景品カウンター',
  sub: '87 CRANE MACHINES · GET INTO THE GAMING OASIS',
  theme: 'gigoArcadeWall',
  u0: 46.2,
  u1: 50.8,
  v0: -22.8,
  v1: -13.2,
  h: 2.15,
  front: '-u',
  fasciaBg: '#0c3ca8',
  fasciaFg: '#ffffff',
  fasciaSub: '#5ce8ff',
  accent: '#ff3ab8',
  staffed: true,
  staffRole: 'retail',
})
addShop({
  id: 'nu-4f-gigo-se',
  y: 15,
  title: 'GiGO  PRIZE OASIS',
  jp: 'GiGO クレーンゲーム東列',
  sub: 'CHARACTER PLUSH · ARCADE',
  theme: 'gigoArcadeWall',
  u0: 46.2,
  u1: 50.8,
  v0: -10.2,
  v1: 4.8,
  h: 2.15,
  front: '-u',
  fasciaBg: '#0c3ca8',
  fasciaFg: '#ffffff',
  fasciaSub: '#60e8ff',
  accent: '#ff42ba',
})

// ----------------------------------------------------------------------------
// 5F (y = 18, ceil underside 21.12) — ムラサキスポーツ & 石橋楽器店
// ----------------------------------------------------------------------------
addShop({
  id: 'nu-5f-murasaki-w',
  y: 18,
  title: 'MURASAKI SPORTS',
  jp: 'ムラサキスポーツ（サーフ・スケート）',
  sub: 'SURF · SKATE · SNOW · STREET',
  theme: 'murasakiWall',
  u0: 2.6,
  u1: 12.2,
  v0: -3.2,
  v1: 5.0,
  h: 2.86,
  front: '+u',
  secondaryFront: '-v',
  fasciaBg: '#181a1e',
  fasciaFg: '#ffffff',
  fasciaSub: '#ff5242',
  accent: '#d92228',
})
addShop({
  id: 'nu-5f-murasaki-island',
  y: 18,
  title: 'SKATE & SNEAKERS',
  jp: 'スケートデッキ・シューズコーナー',
  sub: 'DECKS · TRUCKS · ACTION SPORTS',
  theme: 'murasakiIsland',
  u0: 17.6,
  u1: 24.4,
  v0: -3.6,
  v1: -1.4,
  h: 1.56,
  front: '-v',
  secondaryFront: '+v',
  fasciaBg: '#23262c',
  fasciaFg: '#f5f2ec',
  accent: '#d92228',
  lowIsland: true,
})
addShop({
  id: 'nu-5f-murasaki-s',
  y: 18,
  title: 'SURF & APPAREL',
  jp: 'ムラサキスポーツ サーフボード展示',
  sub: 'WETSUITS · BOARDS · STREETWEAR',
  theme: 'murasakiWall',
  u0: 17.6,
  u1: 29.8,
  v0: 2.4,
  v1: 5.3,
  h: 2.86,
  front: '-v',
  fasciaBg: '#1c1f24',
  fasciaFg: '#ffffff',
  fasciaSub: '#f2b850',
  accent: '#d92228',
})
addShop({
  id: 'nu-5f-ishibashi-keys',
  y: 18,
  title: 'SYNTH & PEDALS',
  jp: '石橋楽器 エフェクター・シンセ',
  sub: 'EFFECT PEDALS · SYNTHESIZERS · DJ',
  theme: 'ishibashiKeys',
  u0: 28.6,
  u1: 35.4,
  v0: -3.6,
  v1: -1.4,
  h: 1.48,
  front: '-v',
  secondaryFront: '+v',
  fasciaBg: '#221c18',
  fasciaFg: '#f4e6c8',
  accent: '#c81c24',
  lowIsland: true,
})
addShop({
  id: 'nu-5f-ishibashi-amps',
  y: 18,
  title: 'AMP & ACOUSTIC ROOM',
  jp: '石橋楽器店 アンプ・アコースティック',
  sub: 'TUBE AMPS · ACOUSTIC GUITARS',
  theme: 'ishibashiAmpWall',
  u0: 32.8,
  u1: 50.4,
  v0: 2.4,
  v1: 5.3,
  h: 2.86,
  front: '-v',
  fasciaBg: '#1d1916',
  fasciaFg: '#ffffff',
  fasciaSub: '#e6c278',
  accent: '#c81c24',
  staffed: true,
  staffRole: 'retail',
})
addShop({
  id: 'nu-5f-ishibashi-guitars',
  y: 18,
  title: 'ISHIBASHI MUSIC 石橋楽器店',
  jp: '石橋楽器店 梅田店（ギターウォール）',
  sub: 'ELECTRIC GUITARS · BASS · CUSTOM SHOP',
  theme: 'ishibashiGuitarWall',
  u0: 46.2,
  u1: 50.8,
  v0: -22.8,
  v1: -1.4,
  h: 2.86,
  front: '-u',
  fasciaBg: '#b81820',
  fasciaFg: '#ffffff',
  fasciaSub: '#ffe8b0',
  accent: '#181818',
})
addBench({
  id: 'nu-5f-music-bench',
  y: 18,
  u: 39.8,
  v: -14.2,
  w: 0.72,
  d: 2.8,
  facing: '+u',
  seats: 2,
  style: 'musicLounge',
})

// ----------------------------------------------------------------------------
// 6F (y = 22, ceil underside 25.80) — West Japan Flagship TOWER RECORDS
//   + TOWER RECORDS CAFE (curved oak ceiling beams, magenta columns, CD racks)
// ----------------------------------------------------------------------------
addShop({
  id: 'nu-6f-cafe-counter',
  y: 22,
  title: 'TOWER RECORDS CAFE',
  jp: 'TOWER RECORDS CAFE 梅田NU茶屋町店',
  sub: 'COLLABORATION CAFE · SWEETS & DRINKS',
  theme: 'towerCafeCounter',
  u0: 2.6,
  u1: 7.4,
  v0: -3.2,
  v1: 5.0,
  h: 3.15,
  front: '+u',
  secondaryFront: '-v',
  fasciaBg: '#f5c71a',
  fasciaFg: '#c4161c',
  fasciaSub: '#1a1816',
  accent: '#181614',
  staffed: true,
  staffRole: 'food',
})
// 4 interactive dining tables inside TOWER RECORDS CAFE (12 seats total!)
addTable({
  id: 'nu-6f-cafe-t1',
  y: 22,
  u: 9.8,
  v: -2.0,
  w: 1.5,
  d: 0.8,
  style: 'towerCafe',
  seats: 4,
  seatSide: 'both',
})
addTable({
  id: 'nu-6f-cafe-t2',
  y: 22,
  u: 9.8,
  v: 2.6,
  w: 1.5,
  d: 0.8,
  style: 'towerCafe',
  seats: 4,
  seatSide: 'both',
})
addTable({
  id: 'nu-6f-cafe-t3',
  y: 22,
  u: 12.6,
  v: -2.0,
  w: 1.35,
  d: 0.8,
  style: 'towerCafe',
  seats: 2,
  seatSide: 'both',
})
addTable({
  id: 'nu-6f-cafe-t4',
  y: 22,
  u: 12.6,
  v: 2.6,
  w: 1.35,
  d: 0.8,
  style: 'towerCafe',
  seats: 2,
  seatSide: 'both',
})
// Angled matte-black TOWER RECORDS CD & K-POP display rack islands
addShop({
  id: 'nu-6f-cd-jpop',
  y: 22,
  title: 'J-POP · ROCK · ANIME',
  jp: 'タワーレコード J-POP・邦楽・アニメ',
  sub: 'NO MUSIC, NO LIFE. · NEW RELEASES',
  theme: 'towerRecordsRacks',
  u0: 17.6,
  u1: 24.4,
  v0: -3.6,
  v1: -1.4,
  h: 1.64,
  front: '-v',
  secondaryFront: '+v',
  fasciaBg: '#f5c71a',
  fasciaFg: '#161616',
  accent: '#c4161c',
  lowIsland: true,
})
addShop({
  id: 'nu-6f-cd-kpop',
  y: 22,
  title: 'K-POP · GLOBAL CHARTS',
  jp: 'K-POP・洋楽・推し活グッズ',
  sub: 'K-POP BUYER PUSH · SPECIAL PANELS',
  theme: 'towerRecordsRacks',
  u0: 28.0,
  u1: 35.4,
  v0: -3.6,
  v1: -1.4,
  h: 1.64,
  front: '-v',
  secondaryFront: '+v',
  fasciaBg: '#181818',
  fasciaFg: '#f5c71a',
  accent: '#d62028',
  lowIsland: true,
})
addShop({
  id: 'nu-6f-kpop-wall',
  y: 22,
  title: 'K-POP BUYER PUSH ITEM!!',
  jp: 'K-POP バイヤー厳選・パネル展',
  sub: 'SPECIAL EXHIBITION · LIMITED EDITIONS',
  theme: 'towerKpopWall',
  u0: 18.2,
  u1: 42.4,
  v0: 2.6,
  v1: 5.3,
  h: 3.15,
  front: '-v',
  fasciaBg: '#151518',
  fasciaFg: '#ff343c',
  fasciaSub: '#f5c71a',
  accent: '#f5c71a',
})
addShop({
  id: 'nu-6f-event-stage',
  y: 22,
  title: 'TOWER RECORDS EVENT SPACE',
  jp: 'イベントスペース・試聴コーナー',
  sub: 'IN-STORE LIVE · SIGNING STAGE',
  theme: 'towerStage',
  u0: 46.2,
  u1: 50.8,
  v0: -22.8,
  v1: -13.2,
  h: 3.15,
  front: '-u',
  fasciaBg: '#f5c71a',
  fasciaFg: '#c4161c',
  fasciaSub: '#1a1816',
  accent: '#7b1e6e',
})
addShop({
  id: 'nu-6f-checkout',
  y: 22,
  title: 'TOWER RECORDS 梅田NU茶屋町店',
  jp: 'タワーレコード 梅田NU茶屋町店 レジ',
  sub: 'WEST JAPAN FLAGSHIP · NO MUSIC, NO LIFE.',
  theme: 'towerCheckout',
  u0: 46.2,
  u1: 50.8,
  v0: -10.2,
  v1: 4.8,
  h: 3.15,
  front: '-u',
  fasciaBg: '#f5c71a',
  fasciaFg: '#c4161c',
  fasciaSub: '#181818',
  accent: '#c4161c',
  staffed: true,
  staffRole: 'retail',
})

export const nuChayamachiShops: readonly NuShopSpec[] = shopsList
export const nuChayamachiTables: readonly NuTableSpec[] = tablesList
export const nuChayamachiBenches: readonly NuBenchSpec[] = benchesList

// ============================================================================
// 4. Crowd Lanes, Meeting Points & Bilingual Pins (Strict HUD Floor Anchors!)
// ============================================================================

// 1F Lobby crowd flow connecting Corridor Plaza to lift & escalators
n.lane(0, 14.5, -6.4, 14.5, -14.2, 4)
n.lane(0, 14.5, -14.2, 18.8, -14.2, 3)

for (const y of NU_FULL_FLOORS) {
  // Primary east-west public gallery spine south of vertical core
  n.lane(y, 13.8, -8.2, 42.4, -8.2, 7)
  // Secondary east-west sales-floor gallery clear of both central islands (v=-1.4) & columns (v=+0.8)
  n.lane(y, 17.0, -0.35, 42.4, -0.35, 6)
  // East north-south promenade in front of east wall stores
  n.lane(y, 41.8, -21.5, 41.8, -0.35, 6)
  // West north-south promenade beside lift & west anchor/cafe
  n.lane(y, 14.5, -9.2, 14.5, 0.8, 4)
}

function addMeeting(y: NuFloorY, u: number, v: number, localYaw = 0) {
  const [x, z] = nuPoint(u, v)
  meetingList.push({ x, y, z, yaw: nu.yaw + localYaw })
}
addMeeting(0, 15.6, -9.6, pi)
addMeeting(-6, 16.5, -8.2, 0)
addMeeting(-6, 41.5, -8.2, -halfPi)
addMeeting(6, 16.5, -8.2, 0)
addMeeting(6, 41.5, -8.2, -halfPi)
addMeeting(12, 16.5, -8.2, 0)
addMeeting(12, 41.5, -5.5, -halfPi)
addMeeting(15, 16.5, -8.2, 0)
addMeeting(15, 41.5, -8.2, -halfPi)
addMeeting(18, 16.5, -8.2, 0)
addMeeting(18, 41.5, -8.2, -halfPi)
addMeeting(22, 16.5, -8.2, 0)
addMeeting(22, 41.5, -8.2, -halfPi)

// Pins — EVERY new floor (B1, 2F, 3F, 4F, 5F, 6F) includes >= 1 floor-anchor pin
// WITHOUT `arrival` box so HUD labels stay clean everywhere in corridors!
n.pin(
  0,
  15.0,
  -9.6,
  'nu1fLobby',
  'mall',
  'NU 茶屋町 1F 电梯扶梯大厅',
  'NU Chayamachi 1F Core Lobby',
  'NU茶屋町 1F エレベーター・エスカレーターホール',
  '从一楼长廊广场北侧入口进入垂直交通大厅，搭乘电梯或扶梯通往 B1F–6F。',
  'North vertical core off the 1F Corridor Plaza linking the B1F-6F lift and paired escalators.',
)
// B1F Floor Anchor (no arrival box)
n.pin(
  -6,
  26.0,
  -8.2,
  'nuB1Main',
  'mall',
  'NU 茶屋町 B1F',
  'NU Chayamachi B1F',
  'NU茶屋町 B1F フィットネス・クリニック',
  '地下一楼汇聚 FEELCYCLE 暗室单车、jump one 蹦床健身及齿科、针灸整骨诊所。',
  'Basement fitness and clinic floor featuring FEELCYCLE, jump one, Mouth Peace Dental and iCure Clinic.',
)
n.pin(
  -6,
  14.4,
  0.8,
  'nuB1Feelcycle',
  'mall',
  'FEELCYCLE 梅田茶屋町',
  'FEELCYCLE Umeda',
  'FEELCYCLE 梅田茶屋町',
  '暗光音乐室内单车工作室，与 jump one 共同构成 NU 茶屋町 B1F 运动空间。',
  'Dark-room music cycling studio anchoring the B1F wellness floor alongside jump one.',
)
// 2F Floor Anchor (no arrival box)
n.pin(
  6,
  26.0,
  -8.2,
  'nu2fMain',
  'mall',
  'NU 茶屋町 2F',
  'NU Chayamachi 2F',
  'NU茶屋町 2F ファッション・サロン',
  '二楼集合 BIG TIME 古着、FRAPBOIS、ERIKO YAMAGUCHI 与 uno pulir 沙龙，幕墙外侧可见 4F/6F 招牌窗贴。',
  'Second-floor fashion and beauty level with BIG TIME, FRAPBOIS, ERIKO YAMAGUCHI and uno pulir.',
)
n.pin(
  6,
  14.4,
  0.8,
  'nu2fBigTime',
  'mall',
  'BIG TIME NU茶屋町',
  'BIG TIME NU Chayamachi',
  'BIG TIME 梅田店',
  '二楼西侧人气美式复古与精选古着门店。',
  'Popular vintage and secondhand fashion flagship on the west side of NU Chayamachi 2F.',
)
// 3F Floor Anchor (no arrival box) + Flagship Animate Umeda & Gratte pins
n.pin(
  12,
  26.0,
  -8.2,
  'nu3fMain',
  'mall',
  'NU 茶屋町 3F アニメイト梅田',
  'NU Chayamachi 3F Animate Umeda',
  'NU茶屋町 3F アニメイト梅田',
  '三楼整层为西日本主力动漫画旗舰店「アニメイト梅田」，配标志性宝蓝裸露顶、白色之字轨道灯与 Animate Café Gratte。',
  'Full-floor Animate Umeda flagship featuring its signature cobalt exposed ceiling, white zigzag track lights and Animate Cafe Gratte.',
)
n.pin(
  12,
  41.5,
  -4.0,
  'nu3fAnimate',
  'mall',
  'アニメイト梅田（3F 旗舰店）',
  'Animate Umeda Flagship',
  'アニメイト梅田',
  '涵盖新刊漫画书架矩阵、角色周边墙及 2026 年扩充的 K-POP 进口专区。',
  'Dense manga and character-goods aisles plus the 2026-expanded K-Pop import zone.',
)
n.pin(
  12,
  14.2,
  0.8,
  'nu3fGratte',
  'mall',
  'Animate Café Gratte 梅田',
  'Animate Cafe Gratte Umeda',
  'アニメイトカフェグラッテ梅田',
  '位于 3F 西侧的动漫拉花咖啡与糖霜饼干专柜，附设堂食座区。',
  'Graphic-latte and icing-cookie counter with table seating on the west side of 3F.',
)
// 4F Floor Anchor (no arrival box) + Flagship Tower Vinyl 4F & GiGO 4F pins
n.pin(
  15,
  26.0,
  -8.2,
  'nu4fMain',
  'mall',
  'NU 茶屋町 4F 音像与娱乐层',
  'NU Chayamachi 4F Vinyl & Arcade',
  'NU茶屋町 4F TOWER VINYL · GiGO',
  '四楼西侧为 2025 年迁入的关西唯一黑胶旗舰店 TOWER VINYL 梅田店，东侧为 GiGO NU茶屋町。',
  'Fourth floor pairing TOWER VINYL Umeda (relocated here in Feb 2025) on the west with GiGO NU Chayamachi on the east.',
)
n.pin(
  15,
  14.4,
  -1.8,
  'nu4fTowerVinyl',
  'mall',
  'TOWER VINYL 梅田店（4F）',
  'TOWER VINYL Umeda (4F)',
  'TOWER VINYL 梅田店',
  '2025 年 2 月自 3F 迁至 4F 焕新开业的关西黑胶专门店，陈列约 3 万张新旧黑胶唱片并设试听唱机吧台。',
  'Kansai flagship vinyl store relocated to 4F in February 2025, stocking 30,000 LPs with a turntable listening bar.',
)
n.pin(
  15,
  41.5,
  -6.5,
  'nu4fGiGO',
  'mall',
  'GiGO NU茶屋町（4F）',
  'GiGO NU Chayamachi (4F)',
  'GiGO NU茶屋町',
  '2025 年 2 月开业的 4F 娱乐空间，深钴蓝裸顶配暖色钟形吊灯与蓝粉霓虹娃娃机阵列。',
  'Arcade floor opened in February 2025 with a deep cobalt exposed ceiling, warm bell pendants and neon crane-game rows.',
)
// 5F Floor Anchor (no arrival box) + Murasaki Sports & Ishibashi Music
n.pin(
  18,
  26.0,
  -8.2,
  'nu5fMain',
  'mall',
  'NU 茶屋町 5F 运动与乐器',
  'NU Chayamachi 5F Sports & Music',
  'NU茶屋町 5F ムラサキスポーツ・石橋楽器店',
  '五楼西侧为冲浪滑板专门店ムラサキスポーツ，东侧为西日本大型综合乐器店石橋楽器店。',
  'Fifth-floor specialty level housing Murasaki Sports on the west and Ishibashi Music on the east.',
)
n.pin(
  18,
  14.4,
  0.8,
  'nu5fMurasaki',
  'mall',
  'ムラサキスポーツ NU茶屋町',
  'Murasaki Sports NU Chayamachi',
  'ムラサキスポーツ 梅田NU茶屋町店',
  '集中展示冲浪板、滑板板面墙及街头运动服饰鞋履。',
  'Action-sports flagship featuring surfboard and skate-deck showcase walls.',
)
n.pin(
  18,
  41.5,
  -6.5,
  'nu5fIshibashi',
  'mall',
  '石橋楽器店 梅田店',
  'Ishibashi Music Umeda',
  '石橋楽器店 梅田店',
  '拥有壮观的电吉他与木吉他陈列墙、音箱堆叠试音区与合成器效果器岛台。',
  'Full-line musical instrument store with a multi-tier guitar showcase wall and stacked amplifier lounge.',
)
// 6F Floor Anchor (no arrival box) + Flagship Tower Records & Tower Records Cafe
n.pin(
  22,
  26.0,
  -8.2,
  'nu6fMain',
  'mall',
  'NU 茶屋町 6F タワーレコード',
  'NU Chayamachi 6F Tower Records',
  'NU茶屋町 6F TOWER RECORDS 梅田NU茶屋町店',
  '六楼为西日本最大旗舰店 TOWER RECORDS 梅田NU茶屋町店与联名主题咖啡馆 TOWER RECORDS CAFE。',
  'Sixth floor hosting the West Japan flagship TOWER RECORDS Umeda NU Chayamachi and TOWER RECORDS CAFE.',
)
n.pin(
  22,
  41.5,
  -5.5,
  'nu6fTowerRecords',
  'mall',
  'TOWER RECORDS 梅田NU茶屋町店',
  'TOWER RECORDS Umeda NU Chayamachi',
  'TOWER RECORDS 梅田NU茶屋町店',
  '裸露灰顶下纵横交错的暖橡木曲线吊梁、紫红色方柱、蜂蜜木纹地板与黑色斜置 K-POP / J-POP 唱片架。',
  'West Japan flagship with sweeping curved oak ceiling beams, magenta columns, honey wood planks and angled black CD/K-POP racks.',
)
n.pin(
  22,
  14.4,
  0.4,
  'nu6fTowerCafe',
  'mall',
  'TOWER RECORDS CAFE 梅田',
  'TOWER RECORDS CAFE Umeda',
  'TOWER RECORDS CAFE 梅田NU茶屋町店',
  '位于 6F 西侧的音乐主题联名咖啡馆，提供可入座的堂食餐桌与主题海报展墙。',
  'Collaboration music cafe on the west side of 6F with interactive cafe tables and themed wall posters.',
)

// ============================================================================
// 5. Camera Ceilings (B1F–6F, cutting outgoing escalators & lift shaft!)
// ============================================================================

export const nuChayamachiCameraCeilings: readonly NuCameraCeiling[] = [
  {
    id: 'nuB1Ceiling',
    outline: NU_OUTLINE,
    y: -6,
    clear: NU_CEIL_SPECS[-6].cameraClear,
    top: NU_CEIL_SPECS[-6].cameraTop,
    ramps: nuRamps.filter((r) => r.from.y === -6),
    holes: [NU_LIFT_HOLE_WORLD],
  },
  {
    id: 'nu1fLobbyCeiling',
    outline: NU_1F_LOBBY_OUTLINE,
    y: 0,
    clear: NU_CEIL_SPECS[0].cameraClear,
    top: NU_CEIL_SPECS[0].cameraTop,
    ramps: nuRamps.filter((r) => r.from.y === 0),
    holes: [NU_LIFT_HOLE_WORLD],
  },
  {
    id: 'nu2fCeiling',
    outline: NU_OUTLINE,
    y: 6,
    clear: NU_CEIL_SPECS[6].cameraClear,
    top: NU_CEIL_SPECS[6].cameraTop,
    ramps: nuRamps.filter((r) => r.from.y === 6),
    holes: [NU_LIFT_HOLE_WORLD],
  },
  {
    id: 'nu3fCeiling',
    outline: NU_OUTLINE,
    y: 12,
    clear: NU_CEIL_SPECS[12].cameraClear,
    top: NU_CEIL_SPECS[12].cameraTop,
    ramps: nuRamps.filter((r) => r.from.y === 12),
    holes: [NU_LIFT_HOLE_WORLD],
  },
  {
    id: 'nu4fCeiling',
    outline: NU_OUTLINE,
    y: 15,
    clear: NU_CEIL_SPECS[15].cameraClear,
    top: NU_CEIL_SPECS[15].cameraTop,
    ramps: nuRamps.filter((r) => r.from.y === 15),
    holes: [NU_LIFT_HOLE_WORLD],
  },
  {
    id: 'nu5fCeiling',
    outline: NU_OUTLINE,
    y: 18,
    clear: NU_CEIL_SPECS[18].cameraClear,
    top: NU_CEIL_SPECS[18].cameraTop,
    ramps: nuRamps.filter((r) => r.from.y === 18),
    holes: [NU_LIFT_HOLE_WORLD],
  },
  {
    id: 'nu6fCeiling',
    outline: NU_OUTLINE,
    y: 22,
    clear: NU_CEIL_SPECS[22].cameraClear,
    top: NU_CEIL_SPECS[22].cameraTop,
    ramps: [],
    holes: [NU_LIFT_HOLE_WORLD],
  },
]

// ============================================================================
// 6. 7 Curated 4K Survey Spots (1F/Copper Facade, B1, 3F, 4F Vinyl, 4F GiGO, 5F, 6F)
// ============================================================================

function nuView(
  name: string,
  y: NuFloorY,
  u: number,
  v: number,
  tu: number,
  tv: number,
  pitch = -0.05,
  d = 3.6,
): SurveySpot {
  const [x, z] = nuPoint(u, v)
  const [tx, tz] = nuPoint(tu, tv)
  return [name, x, y, z, tx, tz, pitch, d]
}

export const nuChayamachiSurveySpots: readonly SurveySpot[] = [
  nuView('nu-1f-lobby-facade', 0, -13.5, 0.5, 11.0, -4.0, -0.22, 4.4),
  nuView('nu-b1-fitness', -6, 17.2, -7.8, 7.8, 0.8, -0.04, 3.6),
  nuView('nu-3f-animate', 12, 16.5, -6.5, 32.0, 0.8, -0.03, 3.4),
  nuView('nu-4f-tower-vinyl', 15, 16.8, -6.4, 6.2, 1.2, -0.03, 3.4),
  nuView('nu-4f-gigo', 15, 37.8, -7.2, 48.0, -2.5, -0.03, 3.4),
  nuView('nu-5f-ishibashi-murasaki', 18, 37.5, -7.6, 48.0, -8.5, -0.05, 3.6),
  nuView('nu-6f-tower-records-cafe', 22, 17.2, -6.8, 33.0, 0.6, -0.08, 3.6),
]

// ============================================================================
// 7. Pure-Node Built-in Spatial Contract Self-Check
// ============================================================================

function inLocalBox(b: LocalBox, u: number, v: number, pad = 0): boolean {
  return u >= b.u0 - pad && u <= b.u1 + pad && v >= b.v0 - pad && v <= b.v1 + pad
}

function worldToNu(x: number, z: number): Point {
  const dx = x - nu.x
  const dz = z - nu.z
  const c = Math.cos(nu.yaw)
  const s = Math.sin(nu.yaw)
  return [dx * c - dz * s, dx * s + dz * c]
}

const cjkRe = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/
for (const pin of nuChayamachiPlan.pins) {
  if (cjkRe.test(pin.name.en) || cjkRe.test(pin.info.en)) {
    throw Error(`nuChayamachiLayout: pin "${pin.id}" EN text contains CJK`)
  }
  const [u, v] = worldToNu(pin.x, pin.z)
  const ring = pin.y === 0 ? (NU_1F_LOBBY_UV as Point[]) : (NU_OUTLINE_UV as Point[])
  if (!inRing(ring, u, v)) {
    throw Error(`nuChayamachiLayout: pin "${pin.id}" (${u.toFixed(1)}, ${v.toFixed(1)}) outside floor outline`)
  }
  if (solidBoxes.some((b) => b.y === pin.y && inLocalBox(b, u, v, 0.42))) {
    throw Error(`nuChayamachiLayout: pin "${pin.id}" hits solid obstacle`)
  }
}
for (const id of ['nuB1Main', 'nu2fMain', 'nu3fMain', 'nu4fMain', 'nu5fMain', 'nu6fMain'] as const) {
  const p = nuChayamachiPlan.pins.find((q) => q.id === id)
  if (!p || p.arrival) throw Error(`nuChayamachiLayout: floor anchor "${id}" must omit arrival box`)
}
for (const [i, s] of nuChayamachiSeats.entries()) {
  const [u, v] = worldToNu(s.stand.x, s.stand.z)
  if (!inRing(NU_OUTLINE_UV as Point[], u, v)) {
    throw Error(`nuChayamachiLayout: seat "${s.id}" stand outside outline`)
  }
  if (solidBoxes.some((b) => b.y === s.y && inLocalBox(b, u, v, 0.36))) {
    throw Error(`nuChayamachiLayout: seat "${s.id}" stand blocked by solid box`)
  }
  for (let j = i + 1; j < nuChayamachiSeats.length; j++) {
    const o = nuChayamachiSeats[j]
    if (o.y !== s.y) continue
    if (Math.hypot(o.stand.x - s.stand.x, o.stand.z - s.stand.z) < 0.72) {
      throw Error(`nuChayamachiLayout: seat stands "${s.id}" and "${o.id}" too close`)
    }
  }
}

export const nuChayamachiStaff: readonly NuStaffSpec[] = staffList
export const nuChayamachiMeetingPoints: readonly Spawn[] = meetingList
export const nuChayamachiAreas: readonly Area[] = nuChayamachiPlan.areas
export const nuChayamachiObstacles: readonly Rect[] = nuChayamachiPlan.fixtures
export const nuChayamachiLanes: readonly Lane[] = nuChayamachiPlan.lanes
export const nuChayamachiPlaces: readonly Place[] = nuChayamachiPlan.pins
