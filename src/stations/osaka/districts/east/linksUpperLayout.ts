import {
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
import { floorplan, type Site } from '../../../../kit/floorplan.ts'
import { chair } from '../../../../kit/seating.ts'
import { hoshi } from './linksLayout.ts'
import {
  hoshiPoint,
  inLinksCoreClearance,
  inLinksUpperOutline,
  LINKS_CEIL_SPECS,
  LINKS_LEVELS,
  LINKS_MAIN_LIFT,
  LINKS_UPPER_OUTLINE,
  LINKS_UPPER_PIERS,
  LINKS_UPPER_RAMPS,
  RESPIRE_8F_9F_RAMPS,
  RESPIRE_EXPRESS_LIFT,
  type LinksRampSpec,
} from './linksUpperCore.ts'

// ============================================================================
// Wave 2 Part B — LINKS UMEDA 6F–8F Upper Retail, Co-Working & Dining Floors
//   6F (y = 22.0, ceil 25.60): Full LINKS Sports & Outdoor — ISHII SPORTS West
//       Japan Flagship (north) + ART SPORTS / FITNESS SHOP / Right-on / Levi's /
//       Megane Ichiba (south).
//   7F (y = 26.0, ceil 29.15): Full LINKS Home & Lifestyle — NITORI Flagship &
//       SALON de LINKS (north) + BunBun Fishing / SUIT SQUARE / Aoyama Tailor /
//       ASICS WALKING / REGAL / OWNDAYS / HIS (south).
//   8F (y = 29.5, ceil 32.65): WeWork LINKS UMEDA, Starbucks 8F, Ishida.,
//       Fujiyoshi, Grand RESPIRE 8F Hotel Portal & 8F<->9F Escalator (north) +
//       2026 Refreshed LINKS DINING 32-Restaurant Street (south, open 11:00–23:00).
//
// Strictly Node-safe (ZERO Three.js / Canvas / DOM imports).
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

export const LINKS_6F_Y = LINKS_LEVELS.F6 // 22
export const LINKS_7F_Y = LINKS_LEVELS.F7 // 26
export const LINKS_8F_Y = LINKS_LEVELS.F8 // 29.5

export type LinksUpperFloorY = 22 | 26 | 29.5

export const LINKS_UPPER_FLOORS: readonly LinksUpperFloorY[] = [
  LINKS_6F_Y,
  LINKS_7F_Y,
  LINKS_8F_Y,
] as const

export const LINKS_UPPER_CEIL_BY_Y: Readonly<
  Record<LinksUpperFloorY, { readonly ceilY: number; readonly topY: number; readonly cameraClear: number; readonly maxShopH: number }>
> = {
  22: {
    ceilY: LINKS_CEIL_SPECS.F6.ceilY,
    topY: LINKS_CEIL_SPECS.F6.topY,
    cameraClear: LINKS_CEIL_SPECS.F6.cameraClear,
    maxShopH: LINKS_CEIL_SPECS.F6.maxShopH,
  },
  26: {
    ceilY: LINKS_CEIL_SPECS.F7.ceilY,
    topY: LINKS_CEIL_SPECS.F7.topY,
    cameraClear: LINKS_CEIL_SPECS.F7.cameraClear,
    maxShopH: LINKS_CEIL_SPECS.F7.maxShopH,
  },
  29.5: {
    ceilY: LINKS_CEIL_SPECS.F8.ceilY,
    topY: LINKS_CEIL_SPECS.F8.topY,
    cameraClear: LINKS_CEIL_SPECS.F8.cameraClear,
    maxShopH: LINKS_CEIL_SPECS.F8.maxShopH,
  },
}

export type LinksUpperStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

export type LinksUpperShopTheme =
  | 'ishiiCounter'
  | 'ishiiProjection'
  | 'ishiiTentDeck'
  | 'ishiiNorthFace'
  | 'ishiiArcteryx'
  | 'ishiiMammut'
  | 'ishiiColumbia'
  | 'ishiiMillet'
  | 'ishiiSki'
  | 'ishiiPillar'
  | 'artSports'
  | 'fitnessShop'
  | 'rightOn'
  | 'levis'
  | 'meganeIchiba'
  | 'sportsRecovery'
  | 'nitoriLiving'
  | 'nitoriDining'
  | 'nitoriBedding'
  | 'nitoriStorage'
  | 'nitoriDecor'
  | 'nitoriService'
  | 'salonKarada'
  | 'salonBodysh'
  | 'salonNail'
  | 'bunBun'
  | 'suitSquare'
  | 'aoyama'
  | 'asicsWalking'
  | 'regal'
  | 'owndays'
  | 'hisTravel'
  | 'wework'
  | 'starbucks8f'
  | 'ishidaSteak'
  | 'fujiyoshi'
  | 'benitora'
  | 'nakasho'
  | 'negishi'
  | 'sushiro'
  | 'fugetsu'
  | 'oyama'
  | 'katsugyu'
  | 'wako'
  | 'hoshino'
  | 'pomme'
  | 'tajimaya'
  | 'tenjinHorumon'
  | 'hongKongSteamer'
  | 'capricciosa'
  | 'baqet'
  | 'kamatake'

/**
 * Unified oriented fixture/shop spec.
 * Local +X (width `w`) runs along storefront frontage; local +Z (depth `d`) points OUTWARD
 * from the shop's primary front face (`yaw = 0` faces +Z south; `yaw = pi` faces -Z north;
 * `yaw = halfPi` faces +X east; `yaw = -halfPi` faces -X west; `yaw = hoshi.yaw` faces +v SSW).
 */
export type LinksUpperShopSpec = {
  readonly id: string
  readonly y: LinksUpperFloorY
  readonly wing: 'north' | 'south'
  readonly title: string
  readonly jp: string
  readonly sub: string
  readonly theme: LinksUpperShopTheme
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly yaw: number
  readonly h: number
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly fasciaSub?: string
  readonly accent?: string
  readonly lowIsland?: boolean
  readonly norenText?: string
  readonly vitrine?: boolean
  readonly lanternCount?: number
  readonly staffed?: boolean
  /** Optional collision depth override if a walk-in front alcove is carved into the +Z face. */
  readonly solidOffsetZ?: number
  readonly solidDepth?: number
}

export type LinksUpperTableSpec = {
  readonly id: string
  readonly y: LinksUpperFloorY
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly yaw: number
  readonly style: 'starbucks' | 'starbucksWindow' | 'benitora' | 'nakashoCounter' | 'diningOak' | 'hoshino' | 'kamatake'
  readonly seats: number
  /** 'both' = +/-v sides, 'front' = +v side only, 'back' = -v side only */
  readonly seatSide: 'both' | 'front' | 'back'
}

export type LinksUpperBenchSpec = {
  readonly id: string
  readonly y: LinksUpperFloorY
  readonly x: number
  readonly z: number
  readonly length: number
  readonly depth: number
  /** Local +Z is seated gaze direction. */
  readonly yaw: number
  readonly seats: number
  readonly style: 'ishiiWood' | 'nitoriSofa' | 'salonIvory' | 'retailOak' | 'respireBronze'
}

export type LinksUpperPortalSpec = {
  readonly id: string
  readonly y: LinksUpperFloorY
  readonly x: number
  readonly z: number
  readonly span: number
  readonly yaw: number
  readonly style: 'nitoriEntry' | 'respire8fPortal' | 'respireWayfinder' | 'linksDiningArch'
  readonly title: string
  readonly sub: string
}

// ============================================================================
// Helper Builders (World & Hoshi Local Frames)
// ============================================================================

export const linksUpperPlan = floorplan()
export const linksUpperSeats: Seat[] = []
const staffList: LinksUpperStaffSpec[] = []
const meetingList: Spawn[] = []

const g = linksUpperPlan.at()
const hoshiAt = linksUpperPlan.at(hoshi)

// 1. Walkable Floor Slabs for 6F, 7F, 8F
for (const y of LINKS_UPPER_FLOORS) {
  g.polygon(y, LINKS_UPPER_OUTLINE as Point[], 'mall')
}

// 2. Register ALL 9 LINKS_UPPER_RAMPS (5F->6F->7F->8F)
export const linksUpperRamps: Ramp[] = []
for (const spec of LINKS_UPPER_RAMPS) {
  const flight = g.stairs(
    spec.fromY,
    spec.x0,
    spec.z0,
    spec.x1,
    spec.z1,
    spec.w,
    spec.paired ? 'pair' : true,
    spec.toY - spec.fromY,
  )
  if (spec.direction) flight.direction = spec.direction
  linksUpperRamps.push(flight)
}

function specToRamp(spec: LinksRampSpec): Ramp {
  const length = Math.hypot(spec.x1 - spec.x0, spec.z1 - spec.z0)
  return {
    from: { x: spec.x0, y: spec.fromY, z: spec.z0 },
    to: { x: spec.x1, y: spec.toY, z: spec.z1 },
    dx: (spec.x1 - spec.x0) / length,
    dz: (spec.z1 - spec.z0) / length,
    w: spec.w,
    length,
    moving: true,
    paired: !!spec.paired,
    ...(spec.direction ? { direction: spec.direction } : {}),
  }
}

// Convert RESPIRE_8F_9F_RAMPS to Ramp[] strictly for 8F camera ceiling hole (NOT duplicated in linksUpperPlan.ramps!)
export const respire8f9fCameraRamps: readonly Ramp[] = RESPIRE_8F_9F_RAMPS.map(specToRamp)

// Exact ramp polygon cutout helper (matches navBake opening() when pad=0, or ceiling clearance when padded)
export function linksRampCutPoly(r: LinksRampSpec, padAlong = 0, padSide = 0): Point[] {
  const dx = r.x1 - r.x0
  const dz = r.z1 - r.z0
  const len = Math.hypot(dx, dz)
  const ux = dx / len
  const uz = dz / len
  const nx = -uz
  const nz = ux
  const hw = r.w + padSide
  const ax = r.x0 - ux * padAlong
  const az = r.z0 - uz * padAlong
  const bx = r.x1 + ux * padAlong
  const bz = r.z1 + uz * padAlong
  return [
    [+(ax - nx * hw).toFixed(3), +(az - nz * hw).toFixed(3)],
    [+(ax + nx * hw).toFixed(3), +(az + nz * hw).toFixed(3)],
    [+(bx + nx * hw).toFixed(3), +(bz + nz * hw).toFixed(3)],
    [+(bx - nx * hw).toFixed(3), +(bz - nz * hw).toFixed(3)],
  ]
}

export function liftShaftCutPoly(
  x: number,
  z: number,
  w: number,
  d: number,
  yaw: number,
  pad = 0.08,
): Point[] {
  const hw = w * 0.5 + pad
  const hd = d * 0.5 + pad
  return [
    localPoint(x, z, yaw, -hw, -hd),
    localPoint(x, z, yaw, hw, -hd),
    localPoint(x, z, yaw, hw, hd),
    localPoint(x, z, yaw, -hw, hd),
  ]
}

export const LINKS_UPPER_LIFT_CUTS: readonly Point[][] = [
  liftShaftCutPoly(LINKS_MAIN_LIFT.x, LINKS_MAIN_LIFT.z, LINKS_MAIN_LIFT.width, LINKS_MAIN_LIFT.depth, LINKS_MAIN_LIFT.yaw, 0.06),
  liftShaftCutPoly(
    RESPIRE_EXPRESS_LIFT.x,
    RESPIRE_EXPRESS_LIFT.z,
    RESPIRE_EXPRESS_LIFT.width,
    RESPIRE_EXPRESS_LIFT.depth,
    RESPIRE_EXPRESS_LIFT.yaw,
    0.06,
  ),
]

export const LINKS_UPPER_WELL_CUTS: Readonly<
  Record<LinksUpperFloorY, { readonly floorHoles: readonly Point[][]; readonly ceilHoles: readonly Point[][] }>
> = {
  22: {
    // 6F floor holes match navBake opening() exactly (pad=0) for incoming 5F->6F ramps + lift shafts
    floorHoles: [
      ...LINKS_UPPER_RAMPS.filter((r) => r.toY === 22).map((r) => linksRampCutPoly(r, 0, 0)),
      ...LINKS_UPPER_LIFT_CUTS,
    ],
    // 6F ceiling holes clear outgoing 6F->7F ramps + lift shafts
    ceilHoles: [
      ...LINKS_UPPER_RAMPS.filter((r) => r.fromY === 22).map((r) => linksRampCutPoly(r, 0.55, 0.3)),
      ...LINKS_UPPER_LIFT_CUTS,
    ],
  },
  26: {
    floorHoles: [
      ...LINKS_UPPER_RAMPS.filter((r) => r.toY === 26).map((r) => linksRampCutPoly(r, 0, 0)),
      ...LINKS_UPPER_LIFT_CUTS,
    ],
    ceilHoles: [
      ...LINKS_UPPER_RAMPS.filter((r) => r.fromY === 26).map((r) => linksRampCutPoly(r, 0.55, 0.3)),
      ...LINKS_UPPER_LIFT_CUTS,
    ],
  },
  29.5: {
    floorHoles: [
      ...LINKS_UPPER_RAMPS.filter((r) => r.toY === 29.5).map((r) => linksRampCutPoly(r, 0, 0)),
      ...LINKS_UPPER_LIFT_CUTS,
    ],
    // CRITICAL: Cut RESPIRE_8F_9F_RAMPS out of 8F ceiling + RESPIRE lift shaft (continues to 9F)!
    ceilHoles: [
      ...RESPIRE_8F_9F_RAMPS.map((r) => linksRampCutPoly(r, 0.6, 0.32)),
      ...LINKS_UPPER_LIFT_CUTS,
    ],
  },
}

// ============================================================================
// 3. Structural Piers per Floor (Strictly Clear of Outline >= 0.8 m & Core >= 0.7 m)
// ============================================================================

function insideOutlineWithMargin(x: number, z: number, margin: number): boolean {
  if (!inLinksUpperOutline(x, z)) return false
  const ring = LINKS_UPPER_OUTLINE as Point[]
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * pi * 2
    if (!inRing(ring, x + Math.cos(a) * margin, z + Math.sin(a) * margin)) return false
  }
  return true
}

function orientedBoxClear(
  x: number,
  z: number,
  w: number,
  d: number,
  yaw: number,
  floorY: number,
  outlineMargin = 0.8,
  corePad = 0.7,
): boolean {
  const hw = w * 0.5
  const hd = d * 0.5
  const samples: readonly [number, number][] = [
    [0, 0],
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
    [0, -hd],
    [0, hd],
    [-hw, 0],
    [hw, 0],
  ]
  for (const [lu, lv] of samples) {
    const [wx, wz] = localPoint(x, z, yaw, lu, lv)
    if (!insideOutlineWithMargin(wx, wz, outlineMargin)) return false
    if (inLinksCoreClearance(wx, wz, floorY, corePad)) return false
  }
  return true
}

function safePiersFor(floorY: LinksUpperFloorY): readonly Point[] {
  const out: Point[] = []
  for (const [px, pz] of LINKS_UPPER_PIERS) {
    if (orientedBoxClear(px, pz, 0.94, 0.94, 0, floorY, 0.8, 0.7)) {
      out.push([px, pz])
    }
  }
  return out
}

export const linksUpperPiersByY: Readonly<Record<LinksUpperFloorY, readonly Point[]>> = {
  22: safePiersFor(22),
  26: safePiersFor(26),
  29.5: safePiersFor(29.5),
}

export const LINKS_UPPER_DIR_POS = { x: 160.2, z: -158.0, w: 1.32, d: 0.42 } as const

for (const y of LINKS_UPPER_FLOORS) {
  const colH = LINKS_UPPER_CEIL_BY_Y[y].ceilY - y
  for (const [px, pz] of linksUpperPiersByY[y]) {
    g.block(y, px, pz, 0.94, 0.94, 0, colH)
  }
  // Shared 6F/7F/8F floor directory monolith beside Central Lift Arrival Plaza
  g.block(y, LINKS_UPPER_DIR_POS.x, LINKS_UPPER_DIR_POS.z, LINKS_UPPER_DIR_POS.w, LINKS_UPPER_DIR_POS.d, 0, 2.0)
}

// ============================================================================
// 4. Shop, Island, Showroom, Dining & Feature Builders
// ============================================================================

const shopsList: LinksUpperShopSpec[] = []
const tablesList: LinksUpperTableSpec[] = []
const benchesList: LinksUpperBenchSpec[] = []
const portalsList: LinksUpperPortalSpec[] = []

type WorldBoxInput = {
  readonly id: string
  readonly y: LinksUpperFloorY
  readonly title: string
  readonly jp: string
  readonly sub: string
  readonly theme: LinksUpperShopTheme
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly front: 'north' | 'south' | 'east' | 'west'
  readonly h: number
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly fasciaSub?: string
  readonly accent?: string
  readonly lowIsland?: boolean
  readonly norenText?: string
  readonly vitrine?: boolean
  readonly lanternCount?: number
  readonly staffed?: boolean
  readonly staffRole?: 'retail' | 'food'
  /** Optional recessed walk-in alcove depth carved from front face */
  readonly alcoveDepth?: number
}

function addWorldShop(s: WorldBoxInput) {
  const cx = (s.x0 + s.x1) * 0.5
  const cz = (s.z0 + s.z1) * 0.5
  const sx = s.x1 - s.x0
  const sz = s.z1 - s.z0
  let yaw = 0
  let w = sx
  let d = sz
  if (s.front === 'south') {
    yaw = 0
    w = sx
    d = sz
  } else if (s.front === 'north') {
    yaw = pi
    w = sx
    d = sz
  } else if (s.front === 'east') {
    yaw = halfPi
    w = sz
    d = sx
  } else {
    yaw = -halfPi
    w = sz
    d = sx
  }

  const alcove = s.alcoveDepth ?? 0
  const solidDepth = alcove > 0 ? Math.max(1.2, d - alcove) : d
  const solidOffsetZ = alcove > 0 ? -alcove * 0.5 : 0

  const spec: LinksUpperShopSpec = {
    id: s.id,
    y: s.y,
    wing: 'south',
    title: s.title,
    jp: s.jp,
    sub: s.sub,
    theme: s.theme,
    x: cx,
    z: cz,
    w,
    d,
    yaw,
    h: s.h,
    fasciaBg: s.fasciaBg,
    fasciaFg: s.fasciaFg,
    fasciaSub: s.fasciaSub,
    accent: s.accent,
    lowIsland: s.lowIsland,
    norenText: s.norenText,
    vitrine: s.vitrine,
    lanternCount: s.lanternCount,
    staffed: s.staffed,
    solidOffsetZ,
    solidDepth,
  }
  shopsList.push(spec)

  // Solid collision block (recessed back if walk-in alcove is carved into front)
  const [bx, bz] = localPoint(cx, cz, yaw, 0, solidOffsetZ)
  g.block(s.y, bx, bz, w, solidDepth, yaw, s.h)

  if (s.staffed) {
    // Staff stands cleanly inside service counter collider (0.62 m deep so walkY === undefined & zero hand clipping)
    const staffLocalZ = solidOffsetZ + solidDepth * 0.5 - 0.62
    const [stx, stz] = localPoint(cx, cz, yaw, w * 0.16, staffLocalZ)
    // Only add staff if strictly clear of core and outline
    if (insideOutlineWithMargin(stx, stz, 0.85) && !inLinksCoreClearance(stx, stz, s.y, 0.7)) {
      staffList.push({ x: stx, y: s.y, z: stz, yaw, role: s.staffRole ?? (s.y === 29.5 ? 'food' : 'retail') })
    }
  }
}

type HoshiBoxInput = {
  readonly id: string
  readonly y: LinksUpperFloorY
  readonly title: string
  readonly jp: string
  readonly sub: string
  readonly theme: LinksUpperShopTheme
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
  /** Local hoshi face: '+v' = SSW (toward mall spine), '-v' = NNE (toward north windows), '+u' = ESE, '-u' = WNW */
  readonly front: '+v' | '-v' | '+u' | '-u'
  readonly h: number
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly fasciaSub?: string
  readonly accent?: string
  readonly lowIsland?: boolean
  readonly norenText?: string
  readonly vitrine?: boolean
  readonly lanternCount?: number
  readonly staffed?: boolean
  readonly staffRole?: 'retail' | 'food'
  readonly alcoveDepth?: number
}

function addHoshiShop(s: HoshiBoxInput) {
  const cu = (s.u0 + s.u1) * 0.5
  const cv = (s.v0 + s.v1) * 0.5
  const su = s.u1 - s.u0
  const sv = s.v1 - s.v0
  const [cx, cz] = hoshiPoint(cu, cv)
  let relYaw = 0
  let w = su
  let d = sv
  if (s.front === '+v') {
    relYaw = 0
    w = su
    d = sv
  } else if (s.front === '-v') {
    relYaw = pi
    w = su
    d = sv
  } else if (s.front === '+u') {
    relYaw = halfPi
    w = sv
    d = su
  } else {
    relYaw = -halfPi
    w = sv
    d = su
  }
  const yaw = hoshi.yaw + relYaw

  const alcove = s.alcoveDepth ?? 0
  const solidDepth = alcove > 0 ? Math.max(1.1, d - alcove) : d
  const solidOffsetZ = alcove > 0 ? -alcove * 0.5 : 0

  const spec: LinksUpperShopSpec = {
    id: s.id,
    y: s.y,
    wing: 'north',
    title: s.title,
    jp: s.jp,
    sub: s.sub,
    theme: s.theme,
    x: cx,
    z: cz,
    w,
    d,
    yaw,
    h: s.h,
    fasciaBg: s.fasciaBg,
    fasciaFg: s.fasciaFg,
    fasciaSub: s.fasciaSub,
    accent: s.accent,
    lowIsland: s.lowIsland,
    norenText: s.norenText,
    vitrine: s.vitrine,
    lanternCount: s.lanternCount,
    staffed: s.staffed,
    solidOffsetZ,
    solidDepth,
  }
  shopsList.push(spec)

  const [bx, bz] = localPoint(cx, cz, yaw, 0, solidOffsetZ)
  g.block(s.y, bx, bz, w, solidDepth, yaw, s.h)

  if (s.staffed) {
    const staffLocalZ = solidOffsetZ + solidDepth * 0.5 - 0.62
    const [stx, stz] = localPoint(cx, cz, yaw, 0, staffLocalZ)
    if (insideOutlineWithMargin(stx, stz, 0.85) && !inLinksCoreClearance(stx, stz, s.y, 0.7)) {
      staffList.push({ x: stx, y: s.y, z: stz, yaw, role: s.staffRole ?? (s.y === 29.5 ? 'food' : 'retail') })
    }
  }
}

function addTableWithSeats(spec: LinksUpperTableSpec) {
  tablesList.push(spec)
  // Solid collision block encompasses tabletop + tucked-under chairs (0 grid hits; stand stays >= 0.44 m clear!)
  const extraFront = spec.seatSide === 'both' || spec.seatSide === 'front' ? 0.54 : 0
  const extraBack = spec.seatSide === 'both' || spec.seatSide === 'back' ? 0.54 : 0
  const colD = spec.d + extraFront + extraBack
  const colOffV = (extraFront - extraBack) * 0.5
  const [cx, cz] = localPoint(spec.x, spec.z, spec.yaw, 0, colOffV)
  g.block(spec.y, cx, cz, spec.w + 0.04, colD, spec.yaw, 0.92)

  const site: Site = { x: spec.x, z: spec.z, yaw: spec.yaw }
  const seatSides: readonly (1 | -1)[] =
    spec.seatSide === 'both' ? [1, -1] : spec.seatSide === 'front' ? [1] : [-1]
  const perSide = Math.max(1, Math.floor(spec.seats / seatSides.length))
  const usable = Math.max(0.4, spec.w - 0.7)
  const pitch = perSide > 1 ? usable / (perSide - 1) : 0
  // Chair cushion sits inside expanded collider (d/2 + 0.26 +/- 0.19 <= d/2 + 0.54); stand sits 0.46 m outside!
  const seatV = spec.d * 0.5 + 0.26
  const standV = spec.d * 0.5 + 1.0

  let idx = 0
  for (const side of seatSides) {
    for (let i = 0; i < perSide; i++) {
      const u = perSide > 1 ? -usable * 0.5 + i * pitch : 0
      // Seated gaze faces the table (-side)
      const gazeYaw = side === 1 ? pi : 0
      linksUpperSeats.push(
        chair(site, `${spec.id}:s${idx++}`, spec.y, u, side * seatV, gazeYaw, 0.46, u, side * standV),
      )
    }
  }
}

function addBenchWithSeats(spec: LinksUpperBenchSpec) {
  benchesList.push(spec)
  g.block(spec.y, spec.x, spec.z, spec.length, spec.depth, spec.yaw, spec.style === 'nitoriSofa' ? 0.92 : 0.54)
  const site: Site = { x: spec.x, z: spec.z, yaw: spec.yaw }
  const usable = Math.max(0.8, spec.length - 0.85)
  const pitch = spec.seats > 1 ? usable / (spec.seats - 1) : 0
  const seatV = spec.depth * 0.14
  const standV = spec.depth * 0.5 + 0.68
  for (let i = 0; i < spec.seats; i++) {
    const u = spec.seats > 1 ? -usable * 0.5 + i * pitch : 0
    linksUpperSeats.push(chair(site, `${spec.id}:b${i}`, spec.y, u, seatV, 0, 0.46, u, standV))
  }
}

// ============================================================================
// 5. FLOOR 6F (y = 22.0, ceilY = 25.60, maxShopH = 3.38) — Sports & Outdoor
// ============================================================================

const H6 = 3.22
const H6_ISLAND = 1.48

// --- 6F North Wing: ISHII SPORTS (石井スポーツ) West Japan Flagship ---
// Hero 1: Stacked Natural Cross-Cut Timber-Log Counter & Blue Mountain Emblem (6f_links_ishii_sports_counter_04.jpg)
addHoshiShop({
  id: 'lk6fIshiiCounter',
  y: LINKS_6F_Y,
  title: '石井スポーツ ISHII SPORTS',
  jp: '石井スポーツ（総合カウンター・登山ギア）',
  sub: 'MOUNTAIN · CAMP · SKI FLAGSHIP',
  theme: 'ishiiCounter',
  u0: -29.0,
  u1: -11.0,
  v0: -13.1,
  v1: -9.3,
  front: '+v',
  h: H6,
  fasciaBg: '#232528',
  fasciaFg: '#ffffff',
  fasciaSub: '#7ec4ff',
  accent: '#007be0',
  staffed: true,
  staffRole: 'retail',
})

// Hero 2: Dual Overhead Alpine Projection Screen Wall & Apparel Studio (6f_links_ishii_sports_03.jpg)
addHoshiShop({
  id: 'lk6fIshiiProjection',
  y: LINKS_6F_Y,
  title: 'ISHII SPORTS ALPINE THEATRE',
  jp: '石井スポーツ アルパインギャラリー・ウェア',
  sub: 'DUAL PROJECTION · HAGLOFS · MOUNTAINEERING',
  theme: 'ishiiProjection',
  u0: -47.0,
  u1: -33.5,
  v0: -13.1,
  v1: -9.9,
  front: '+v',
  h: H6,
  fasciaBg: '#1c2026',
  fasciaFg: '#f4f7fb',
  fasciaSub: '#b8cce0',
  accent: '#007be0',
})

// Hero 3: Pitched Display Tents & Warm Oak Camping Deck (6f_links_ishii_sports_02.jpg)
addHoshiShop({
  id: 'lk6fIshiiTentsWest',
  y: LINKS_6F_Y,
  title: 'CAMPING & TENT EXPO',
  jp: '石井スポーツ テント展示（ティピー・ドーム）',
  sub: 'TENTS · TARPS · CAMP FURNITURE',
  theme: 'ishiiTentDeck',
  u0: -2.0,
  u1: 7.0,
  v0: -12.6,
  v1: -6.8,
  front: '+v',
  h: 2.35,
  fasciaBg: '#3e3328',
  fasciaFg: '#f8f3e8',
  fasciaSub: '#d8c29e',
  accent: '#c87e36',
  lowIsland: true,
})

addHoshiShop({
  id: 'lk6fIshiiTentsEast',
  y: LINKS_6F_Y,
  title: 'ALPINE BASECAMP GEAR',
  jp: '石井スポーツ キャンプ・ランタン・クッカー',
  sub: 'STOVES · SLEEPING BAGS · OUTDOOR',
  theme: 'ishiiTentDeck',
  u0: 11.5,
  u1: 23.5,
  v0: -12.6,
  v1: -6.8,
  front: '+v',
  h: 2.35,
  fasciaBg: '#363b2d',
  fasciaFg: '#f6f3e8',
  fasciaSub: '#cad6b8',
  accent: '#6f8e48',
  lowIsland: true,
})

// Hero 4: Branded Alpine Flagships inside ISHII SPORTS North Wing
addHoshiShop({
  id: 'lk6fNorthFace',
  y: LINKS_6F_Y,
  title: 'THE NORTH FACE',
  jp: 'ザ・ノース・フェイス',
  sub: 'NEVER STOP EXPLORING · ALPINE & TREK',
  theme: 'ishiiNorthFace',
  u0: 28.5,
  u1: 43.5,
  v0: -13.1,
  v1: -8.3,
  front: '+v',
  h: H6,
  fasciaBg: '#16181c',
  fasciaFg: '#ffffff',
  fasciaSub: '#f2b8b4',
  accent: '#d62424',
  staffed: true,
  staffRole: 'retail',
})

addHoshiShop({
  id: 'lk6fArcteryx',
  y: LINKS_6F_Y,
  title: "ARC'TERYX",
  jp: 'アークテリクス',
  sub: 'TECHNICAL ALPINE SHELLS & PACKS',
  theme: 'ishiiArcteryx',
  u0: 46.5,
  u1: 53.5,
  v0: -7.5,
  v1: 3.5,
  front: '-u',
  h: H6,
  fasciaBg: '#1c1e22',
  fasciaFg: '#f6f7f9',
  fasciaSub: '#a8b0ba',
  accent: '#d4d8de',
})

addHoshiShop({
  id: 'lk6fMammut',
  y: LINKS_6F_Y,
  title: 'MAMMUT',
  jp: 'マムート',
  sub: 'SWISS ALPINE CLIMBING & MOUNTAINEERING',
  theme: 'ishiiMammut',
  u0: -53.8,
  u1: -46.8,
  v0: -6.5,
  v1: 4.5,
  front: '+u',
  h: H6,
  fasciaBg: '#18181a',
  fasciaFg: '#ffffff',
  fasciaSub: '#ff9088',
  accent: '#d81e24',
})

addHoshiShop({
  id: 'lk6fColumbia',
  y: LINKS_6F_Y,
  title: 'Columbia',
  jp: 'コロンビア',
  sub: 'TRAIL · RAINWEAR · TREKKING BOOTS',
  theme: 'ishiiColumbia',
  u0: -28.0,
  u1: -16.0,
  v0: 1.4,
  v1: 6.2,
  front: '-v',
  h: H6_ISLAND,
  fasciaBg: '#163b6e',
  fasciaFg: '#ffffff',
  fasciaSub: '#b8d8f8',
  accent: '#2882d8',
  lowIsland: true,
})

addHoshiShop({
  id: 'lk6fMillet',
  y: LINKS_6F_Y,
  title: 'MILLET',
  jp: 'ミレー',
  sub: 'BACKPACKS · MOUNTAINEERING APPAREL',
  theme: 'ishiiMillet',
  u0: -12.0,
  u1: 1.0,
  v0: 1.4,
  v1: 6.2,
  front: '-v',
  h: H6_ISLAND,
  fasciaBg: '#1a273c',
  fasciaFg: '#ffffff',
  fasciaSub: '#c8d6ea',
  accent: '#c82828',
  lowIsland: true,
})

addHoshiShop({
  id: 'lk6fIshiiSki',
  y: LINKS_6F_Y,
  title: 'SKI · SNOW & CLIMBING',
  jp: 'スキー・スノーボード・登山靴フィッティング',
  sub: 'CUSTOM BOOT LAB · ALPINE SKI RACKS',
  theme: 'ishiiSki',
  u0: 35.5,
  u1: 45.2,
  v0: 1.6,
  v1: 6.4,
  front: '-v',
  h: 2.35,
  fasciaBg: '#1d2b3a',
  fasciaFg: '#ffffff',
  fasciaSub: '#9ed2ff',
  accent: '#007be0',
  lowIsland: true,
})

// Signature Dark Entrance Feature Wall w/ White Mountain Circle Logo (6f_links_ishii_sports_01.jpg)
addHoshiShop({
  id: 'lk6fIshiiEntranceWall',
  y: LINKS_6F_Y,
  title: '石井スポーツ',
  jp: '石井スポーツ ISHII SPORTS エントランス',
  sub: 'ISHII SPORTS WEST JAPAN FLAGSHIP',
  theme: 'ishiiPillar',
  u0: -26.5,
  u1: -21.5,
  v0: 14.5,
  v1: 17.5,
  front: '+v',
  h: H6,
  fasciaBg: '#232528',
  fasciaFg: '#ffffff',
  fasciaSub: '#c8cdd4',
  accent: '#007be0',
})

// --- 6F South Wing: ART SPORTS, FITNESS SHOP, Right-on, Levi's, 眼鏡市場 ---
addWorldShop({
  id: 'lk6fArtSportsWall',
  y: LINKS_6F_Y,
  title: 'ART SPORTS',
  jp: 'アートスポーツ（ランニング・マラソン）',
  sub: 'RUNNING · TRAIL · SHOE FITTING LAB',
  theme: 'artSports',
  x0: 80.2,
  x1: 108.5,
  z0: -130.0,
  z1: -123.4,
  front: 'north',
  h: H6,
  fasciaBg: '#1c2026',
  fasciaFg: '#ffffff',
  fasciaSub: '#ffb8aa',
  accent: '#d7331a',
  staffed: true,
  staffRole: 'retail',
})

addWorldShop({
  id: 'lk6fArtSportsIslandW',
  y: LINKS_6F_Y,
  title: 'ART SPORTS SHOE BAR',
  jp: 'アートスポーツ ランニングシューズ',
  sub: 'CARBON RACERS · CUSHION TRAINERS',
  theme: 'artSports',
  x0: 89.0,
  x1: 107.5,
  z0: -158.0,
  z1: -146.5,
  front: 'south',
  h: H6_ISLAND,
  fasciaBg: '#c82d1a',
  fasciaFg: '#ffffff',
  fasciaSub: '#ffe0d6',
  accent: '#181b20',
  lowIsland: true,
})

addWorldShop({
  id: 'lk6fArtSportsIslandE',
  y: LINKS_6F_Y,
  title: 'RUNNING APPAREL & NUTRITION',
  jp: 'アートスポーツ ウェア・スポーツサプリ',
  sub: 'COMPRESSION · GPS WATCHES · GELS',
  theme: 'artSports',
  x0: 115.0,
  x1: 134.0,
  z0: -158.0,
  z1: -146.5,
  front: 'south',
  h: H6_ISLAND,
  fasciaBg: '#232830',
  fasciaFg: '#ffffff',
  fasciaSub: '#f0c4ba',
  accent: '#d7331a',
  lowIsland: true,
})

addWorldShop({
  id: 'lk6fFitnessShop',
  y: LINKS_6F_Y,
  title: 'FITNESS SHOP',
  jp: 'フィットネスショップ',
  sub: 'TRAINING · PROTEIN · STRENGTH GEAR',
  theme: 'fitnessShop',
  x0: 112.0,
  x1: 136.5,
  z0: -130.0,
  z1: -123.2,
  front: 'north',
  h: H6,
  fasciaBg: '#191b1f',
  fasciaFg: '#ffffff',
  fasciaSub: '#ffdc70',
  accent: '#d82028',
  staffed: true,
  staffRole: 'retail',
})

addWorldShop({
  id: 'lk6fRightOn',
  y: LINKS_6F_Y,
  title: 'Right-on',
  jp: 'ライトオン',
  sub: 'DENIM · AMERICAN CASUAL · STREETWEAR',
  theme: 'rightOn',
  x0: 154.0,
  x1: 180.8,
  z0: -130.0,
  z1: -123.4,
  front: 'north',
  h: H6,
  fasciaBg: '#243046',
  fasciaFg: '#ffffff',
  fasciaSub: '#f2d9a0',
  accent: '#d63e28',
  staffed: true,
  staffRole: 'retail',
})

addWorldShop({
  id: 'lk6fLevis',
  y: LINKS_6F_Y,
  title: "Levi's",
  jp: 'リーバイス ストア',
  sub: '501 ORIGINAL DENIM · TAILOR SHOP',
  theme: 'levis',
  x0: 190.0,
  x1: 200.5,
  z0: -162.5,
  z1: -144.0,
  front: 'west',
  h: H6,
  fasciaBg: '#b81726',
  fasciaFg: '#ffffff',
  fasciaSub: '#ffe0e2',
  accent: '#ffffff',
  staffed: true,
  staffRole: 'retail',
})

addWorldShop({
  id: 'lk6fMeganeIchiba',
  y: LINKS_6F_Y,
  title: '眼鏡市場 MEGANE ICHIBA',
  jp: '眼鏡市場（メガネ・スポーツグラス）',
  sub: 'OPTICAL · SPORTS SUNGLASSES · EYE CARE',
  theme: 'meganeIchiba',
  x0: 76.2,
  x1: 83.2,
  z0: -162.0,
  z1: -141.0,
  front: 'east',
  h: H6,
  fasciaBg: '#f4f6f2',
  fasciaFg: '#163d2c',
  fasciaSub: '#2c7a52',
  accent: '#008c4a',
  staffed: true,
  staffRole: 'retail',
})

addWorldShop({
  id: 'lk6fSportsRecovery',
  y: LINKS_6F_Y,
  title: 'OUTDOOR & RECOVERY LAB',
  jp: 'アウトドア＆リカバリーケア',
  sub: 'TREKKING POLES · INSOLES · SUPPORTERS',
  theme: 'sportsRecovery',
  x0: 91.0,
  x1: 129.0,
  z0: -180.2,
  z1: -174.2,
  front: 'south',
  h: H6,
  fasciaBg: '#2b323a',
  fasciaFg: '#f4f6f8',
  fasciaSub: '#9fd0e8',
  accent: '#3b82b8',
})

// 6F Interactive Benches (Fitting & Concourse Rest)
const [b6x1, b6z1] = hoshiPoint(-37.5, -4.0)
addBenchWithSeats({
  id: 'lk6fIshiiBench',
  y: LINKS_6F_Y,
  x: b6x1,
  z: b6z1,
  length: 3.4,
  depth: 0.72,
  yaw: hoshi.yaw,
  seats: 3,
  style: 'ishiiWood',
})
const [b6x2, b6z2] = hoshiPoint(34.5, -4.0)
addBenchWithSeats({
  id: 'lk6fSkiFitBench',
  y: LINKS_6F_Y,
  x: b6x2,
  z: b6z2,
  length: 3.4,
  depth: 0.72,
  yaw: hoshi.yaw + pi,
  seats: 3,
  style: 'ishiiWood',
})
addBenchWithSeats({
  id: 'lk6fArtTryOnBench',
  y: LINKS_6F_Y,
  x: 100.0,
  z: -142.8,
  length: 3.6,
  depth: 0.74,
  yaw: 0,
  seats: 3,
  style: 'retailOak',
})
addBenchWithSeats({
  id: 'lk6fPlazaBench',
  y: LINKS_6F_Y,
  x: 162.0,
  z: -143.5,
  length: 4.2,
  depth: 0.76,
  yaw: pi,
  seats: 3,
  style: 'retailOak',
})

// ============================================================================
// 6. FLOOR 7F (y = 26.0, ceilY = 29.15, maxShopH = 2.98) — Home, Living & Salon
// ============================================================================

const H7 = 2.84
const H7_ISLAND = 1.46

// --- 7F North Wing: NITORI (ニトリ) Flagship + West-End SALON de LINKS ---
// NITORI Suspended Entrance Portal (7f_links_nitori_01.jpg)
const [p7x, p7z] = hoshiPoint(2.0, 12.2)
portalsList.push({
  id: 'lk7fNitoriPortal',
  y: LINKS_7F_Y,
  x: p7x,
  z: p7z,
  span: 8.6,
  yaw: hoshi.yaw,
  style: 'nitoriEntry',
  title: 'ニトリ NITORI',
  sub: 'お、ねだん以上。家具・ホームファッション',
})

addHoshiShop({
  id: 'lk7fNitoriLiving',
  y: LINKS_7F_Y,
  title: 'NITORI LIVING & SOFA',
  jp: 'ニトリ リビング・ソファショールーム',
  sub: 'SOFAS · COFFEE TABLES · RUGS · TV BOARDS',
  theme: 'nitoriLiving',
  u0: -21.0,
  u1: -6.5,
  v0: -12.6,
  v1: -6.5,
  front: '+v',
  h: H7_ISLAND,
  fasciaBg: '#008f80',
  fasciaFg: '#ffffff',
  fasciaSub: '#d8f6f0',
  accent: '#f4f0e8',
  lowIsland: true,
})

addHoshiShop({
  id: 'lk7fNitoriDining',
  y: LINKS_7F_Y,
  title: 'NITORI DINING & KITCHEN',
  jp: 'ニトリ ダイニング・キッチン用品',
  sub: 'DINING SETS · TABLEWARE · COOKWARE',
  theme: 'nitoriDining',
  u0: -1.5,
  u1: 14.0,
  v0: -12.6,
  v1: -6.5,
  front: '+v',
  h: H7_ISLAND,
  fasciaBg: '#008f80',
  fasciaFg: '#ffffff',
  fasciaSub: '#d8f6f0',
  accent: '#e6c89a',
  lowIsland: true,
})

addHoshiShop({
  id: 'lk7fNitoriBedding',
  y: LINKS_7F_Y,
  title: 'NITORI BEDROOM & N-WARM',
  jp: 'ニトリ 寝具・ベッド・Nウォーム',
  sub: 'BEDS · MATTRESSES · PILLOWS · DUVETS',
  theme: 'nitoriBedding',
  u0: 17.5,
  u1: 33.5,
  v0: -12.6,
  v1: -6.5,
  front: '+v',
  h: H7_ISLAND,
  fasciaBg: '#008f80',
  fasciaFg: '#ffffff',
  fasciaSub: '#d8f6f0',
  accent: '#f0d8d4',
  lowIsland: true,
})

addHoshiShop({
  id: 'lk7fNitoriStorage',
  y: LINKS_7F_Y,
  title: 'NITORI CURTAINS & STORAGE',
  jp: 'ニトリ オーダーカーテン・収納家具',
  sub: 'ORDER CURTAINS · SHELVING · ORGANIZE',
  theme: 'nitoriStorage',
  u0: 36.5,
  u1: 46.8,
  v0: -13.1,
  v1: -7.5,
  front: '+v',
  h: H7,
  fasciaBg: '#008f80',
  fasciaFg: '#ffffff',
  fasciaSub: '#d8f6f0',
  accent: '#ffffff',
})

addHoshiShop({
  id: 'lk7fNitoriDeco',
  y: LINKS_7F_Y,
  title: 'NITORI DECO & TEXTILES',
  jp: 'ニトリ デコホーム・インテリア雑貨',
  sub: 'CUSHIONS · BATH · SEASONAL DECOR',
  theme: 'nitoriDecor',
  u0: 47.8,
  u1: 54.0,
  v0: -6.5,
  v1: 4.0,
  front: '-u',
  h: H7,
  fasciaBg: '#008f80',
  fasciaFg: '#ffffff',
  fasciaSub: '#d8f6f0',
  accent: '#e8d8c0',
})

addHoshiShop({
  id: 'lk7fNitoriHomeGoods',
  y: LINKS_7F_Y,
  title: 'ニトリ ホームファッション',
  jp: 'ニトリ 照明・ラグ・ホームファッション',
  sub: 'LIGHTING · MIRRORS · HOME ACCESSORIES',
  theme: 'nitoriDecor',
  u0: -21.0,
  u1: -7.5,
  v0: 1.4,
  v1: 6.2,
  front: '-v',
  h: H7_ISLAND,
  fasciaBg: '#f4f0e8',
  fasciaFg: '#006e62',
  fasciaSub: '#4a5a56',
  accent: '#008f80',
  lowIsland: true,
})

addHoshiShop({
  id: 'lk7fNitoriService',
  y: LINKS_7F_Y,
  title: 'NITORI CHECKOUT & DELIVERY',
  jp: 'ニトリ 総合レジ・配送承りカウンター',
  sub: 'FURNITURE CONSULTATION · HOME DELIVERY',
  theme: 'nitoriService',
  u0: -3.5,
  u1: 4.5,
  v0: 1.6,
  v1: 6.2,
  front: '-v',
  h: H7,
  fasciaBg: '#008f80',
  fasciaFg: '#ffffff',
  fasciaSub: '#d8f6f0',
  accent: '#f4eee2',
  staffed: true,
  staffRole: 'retail',
})

addHoshiShop({
  id: 'lk7fNitoriConsult',
  y: LINKS_7F_Y,
  title: 'NITORI KITCHEN PLANNER',
  jp: 'ニトリ キッチン・収納コーディネート',
  sub: 'SYSTEM STORAGE · CUSTOM DESKS',
  theme: 'nitoriDining',
  u0: 35.5,
  u1: 45.2,
  v0: 1.6,
  v1: 6.4,
  front: '-v',
  h: 2.35,
  fasciaBg: '#007b6e',
  fasciaFg: '#ffffff',
  fasciaSub: '#d6f0ec',
  accent: '#e4cca4',
  lowIsland: true,
})

// West End: SALON de LINKS (カラダファクトリー / Bodysh / ネイルステーション)
addHoshiShop({
  id: 'lk7fKaradaFactory',
  y: LINKS_7F_Y,
  title: 'カラダファクトリー',
  jp: 'SALON de LINKS カラダファクトリー',
  sub: 'SALON de LINKS · BODY CARE & CHIROPRACTIC',
  theme: 'salonKarada',
  u0: -50.8,
  u1: -39.5,
  v0: -13.1,
  v1: -7.5,
  front: '+v',
  h: H7,
  fasciaBg: '#f3efe6',
  fasciaFg: '#284a42',
  fasciaSub: '#5a786e',
  accent: '#3b9b82',
  staffed: true,
  staffRole: 'retail',
})

addHoshiShop({
  id: 'lk7fBodysh',
  y: LINKS_7F_Y,
  title: 'Bodysh アロマリンパ',
  jp: 'SALON de LINKS ボディッシュ',
  sub: 'SALON de LINKS · AROMA RELAXATION',
  theme: 'salonBodysh',
  u0: -37.2,
  u1: -26.0,
  v0: -13.1,
  v1: -7.5,
  front: '+v',
  h: H7,
  fasciaBg: '#ebe2d4',
  fasciaFg: '#4c3828',
  fasciaSub: '#7a624c',
  accent: '#c29864',
})

addHoshiShop({
  id: 'lk7fNailStation',
  y: LINKS_7F_Y,
  title: 'ネイルステーション',
  jp: 'SALON de LINKS ネイルステーション',
  sub: 'NAIL STATION · BEAUTY & MANICURE',
  theme: 'salonNail',
  u0: -53.8,
  u1: -46.8,
  v0: -5.2,
  v1: 5.2,
  front: '+u',
  h: H7,
  fasciaBg: '#f6ede8',
  fasciaFg: '#563c38',
  fasciaSub: '#8c6c66',
  accent: '#d49a8e',
  staffed: true,
  staffRole: 'retail',
})

// --- 7F South Wing: つり具のブンブン (BunBun), SUIT SQUARE, 洋服の青山, ASICS WALKING, REGAL, OWNDAYS, HIS ---
addWorldShop({
  id: 'lk7fBunBunWall',
  y: LINKS_7F_Y,
  title: 'つり具のブンブン BunBun',
  jp: 'つり具のブンブン（釣具・ルアー・ロッド）',
  sub: 'FISHING TACKLE FLAGSHIP · RODS · REELS · LURES',
  theme: 'bunBun',
  x0: 80.2,
  x1: 117.5,
  z0: -130.0,
  z1: -123.4,
  front: 'north',
  h: H7,
  fasciaBg: '#ffdf19',
  fasciaFg: '#102140',
  fasciaSub: '#1f3d70',
  accent: '#102140',
  staffed: true,
  staffRole: 'retail',
})

addWorldShop({
  id: 'lk7fBunBunIsland',
  y: LINKS_7F_Y,
  title: 'BunBun LURE & ROD GALLERY',
  jp: 'つり具のブンブン ルアー・ロッド展示島',
  sub: 'SALT WATER · BASS · EGI · TACKLE BOXES',
  theme: 'bunBun',
  x0: 89.0,
  x1: 108.5,
  z0: -158.0,
  z1: -146.5,
  front: 'south',
  h: H7_ISLAND,
  fasciaBg: '#12274a',
  fasciaFg: '#ffdf19',
  fasciaSub: '#ffffff',
  accent: '#ffdf19',
  lowIsland: true,
})

addWorldShop({
  id: 'lk7fSuitSquareIsland',
  y: LINKS_7F_Y,
  title: 'SUIT SQUARE',
  jp: 'スーツスクエア（ビジネス・フォーマル）',
  sub: 'THE SUIT COMPANY · TAILORED MENS & LADIES',
  theme: 'suitSquare',
  x0: 115.0,
  x1: 134.5,
  z0: -158.0,
  z1: -146.5,
  front: 'south',
  h: H7_ISLAND,
  fasciaBg: '#20242c',
  fasciaFg: '#f8f6f0',
  fasciaSub: '#c8bea8',
  accent: '#c8a664',
  lowIsland: true,
})

addWorldShop({
  id: 'lk7fSuitSquareWall',
  y: LINKS_7F_Y,
  title: 'SUIT SQUARE ORDER SALON',
  jp: 'スーツスクエア オーダースーツ',
  sub: 'CUSTOM TAILORING · SHIRTS · TIES',
  theme: 'suitSquare',
  x0: 120.0,
  x1: 137.5,
  z0: -130.0,
  z1: -123.2,
  front: 'north',
  h: H7,
  fasciaBg: '#282c34',
  fasciaFg: '#ffffff',
  fasciaSub: '#d2c8b4',
  accent: '#b89658',
})

addWorldShop({
  id: 'lk7fAoyama',
  y: LINKS_7F_Y,
  title: '洋服の青山 AOYAMA TAILOR',
  jp: '洋服の青山（ビジネススーツ・礼服）',
  sub: 'BUSINESS SUITS · FORMAL · LADIES OFFICE',
  theme: 'aoyama',
  x0: 154.0,
  x1: 180.8,
  z0: -130.0,
  z1: -123.4,
  front: 'north',
  h: H7,
  fasciaBg: '#14264c',
  fasciaFg: '#ffffff',
  fasciaSub: '#e2cc92',
  accent: '#d4b468',
  staffed: true,
  staffRole: 'retail',
})

addWorldShop({
  id: 'lk7fAsicsWalking',
  y: LINKS_7F_Y,
  title: 'ASICS WALKING',
  jp: 'アシックスウォーキング',
  sub: 'PEDALA · RUNWALK · 3D FOOT SCAN',
  theme: 'asicsWalking',
  x0: 190.0,
  x1: 200.5,
  z0: -162.5,
  z1: -151.5,
  front: 'west',
  h: H7,
  fasciaBg: '#14387c',
  fasciaFg: '#ffffff',
  fasciaSub: '#c6dcff',
  accent: '#2e88e0',
})

addWorldShop({
  id: 'lk7fRegal',
  y: LINKS_7F_Y,
  title: 'REGAL SHOES',
  jp: 'リーガルシューズ',
  sub: 'HERITAGE LEATHER FOOTWEAR SINCE 1961',
  theme: 'regal',
  x0: 190.0,
  x1: 200.5,
  z0: -150.0,
  z1: -140.5,
  front: 'west',
  h: H7,
  fasciaBg: '#3a281d',
  fasciaFg: '#faf4e8',
  fasciaSub: '#dcc296',
  accent: '#c8a262',
  staffed: true,
  staffRole: 'retail',
})

addWorldShop({
  id: 'lk7fOwndays',
  y: LINKS_7F_Y,
  title: 'OWNDAYS',
  jp: 'オンデーズ（メガネ・サングラス）',
  sub: 'TOKYO EYEWEAR · 20 MIN PICKUP',
  theme: 'owndays',
  x0: 76.2,
  x1: 83.2,
  z0: -162.0,
  z1: -142.0,
  front: 'east',
  h: H7,
  fasciaBg: '#141518',
  fasciaFg: '#ffffff',
  fasciaSub: '#c8ccd2',
  accent: '#ffffff',
  staffed: true,
  staffRole: 'retail',
})

addWorldShop({
  id: 'lk7fHisTravel',
  y: LINKS_7F_Y,
  title: 'HIS 大阪駅前営業所',
  jp: 'HIS（海外・国内旅行カウンター）',
  sub: 'TRAVEL AGENCY · TOURS · FLIGHTS & HOTELS',
  theme: 'hisTravel',
  x0: 91.0,
  x1: 129.0,
  z0: -180.2,
  z1: -174.2,
  front: 'south',
  h: H7,
  fasciaBg: '#004ca8',
  fasciaFg: '#ffffff',
  fasciaSub: '#ffd400',
  accent: '#ffd400',
  staffed: true,
  staffRole: 'retail',
})

// 7F Interactive Seats (NITORI Living Try-Out Sofa + SALON de LINKS Bench + Plaza Bench)
const [b7x1, b7z1] = hoshiPoint(-11.0, -4.0)
addBenchWithSeats({
  id: 'lk7fNitoriSofaSeat',
  y: LINKS_7F_Y,
  x: b7x1,
  z: b7z1,
  length: 3.4,
  depth: 0.88,
  yaw: hoshi.yaw,
  seats: 3,
  style: 'nitoriSofa',
})
const [b7x2, b7z2] = hoshiPoint(-38.0, -4.0)
addBenchWithSeats({
  id: 'lk7fSalonLoungeBench',
  y: LINKS_7F_Y,
  x: b7x2,
  z: b7z2,
  length: 3.4,
  depth: 0.74,
  yaw: hoshi.yaw,
  seats: 3,
  style: 'salonIvory',
})
addBenchWithSeats({
  id: 'lk7fPlazaBench',
  y: LINKS_7F_Y,
  x: 162.0,
  z: -143.5,
  length: 4.2,
  depth: 0.76,
  yaw: pi,
  seats: 3,
  style: 'retailOak',
})

// ============================================================================
// 7. FLOOR 8F (y = 29.5, ceilY = 32.65, maxShopH = 2.98)
//    WeWork, RESPIRE 8F Hotel Portal, Starbucks 8F & 2026 Refreshed LINKS DINING
// ============================================================================

const H8 = 2.86

// --- 8F North Wing: Grand RESPIRE 8F Portal, WeWork, Starbucks 8F, Ishida., Fujiyoshi ---
// Grand RESPIRE 8F Hotel Entrance Portal framing RESPIRE_EXPRESS_LIFT north approach (-39.5, 14.3)
// Placed at hoshi (-39.5, 6.8), strictly north of respireLift clearBox+0.7 (v >= 9.3)!
const [p8rx, p8rz] = hoshiPoint(-39.5, 6.8)
portalsList.push({
  id: 'lk8fRespirePortal',
  y: LINKS_8F_Y,
  x: p8rx,
  z: p8rz,
  span: 8.4,
  yaw: hoshi.yaw + pi, // faces -v north & +v south
  style: 'respire8fPortal',
  title: 'Hotel Hankyu RESPIRE OSAKA',
  sub: 'ホテル阪急レスパイア大阪 8F 入口 · 9F ロビー直通エレベーター',
})
// Register solid colliders for the 2 flanking bronze/kumiko portal jamb columns (7.26 m clear walk-through opening!)
for (const side of [-1, 1] as const) {
  const [jx, jz] = localPoint(p8rx, p8rz, hoshi.yaw + pi, side * (8.4 * 0.5 - 0.26), 0)
  g.block(LINKS_8F_Y, jx, jz, 0.62, 0.56, hoshi.yaw + pi, H8)
}

// Dedicated Wayfinding Portal / Pylon pointing to 8F<->9F RESPIRE Hotel Escalator (-13..-4, -8.2)
const [p8wx, p8wz] = hoshiPoint(-20.0, -7.8)
portalsList.push({
  id: 'lk8fRespireEscGuide',
  y: LINKS_8F_Y,
  x: p8wx,
  z: p8wz,
  span: 3.4,
  yaw: hoshi.yaw + halfPi,
  style: 'respireWayfinder',
  title: '9F RESPIRE ロビー・日本庭園',
  sub: '8F↔9F ホテル専用エスカレーター · EXPRESS ESCALATOR →',
})

// WeWork LINKS UMEDA — Glazed Steel-Mullion Lounge, Bookshelf Wall & Multi-Color Neon Sculpture
// Strictly clear of north skyline promenade (v < -10.0), piers (v = -4.0), and northEsc (v >= 2.5)!
addHoshiShop({
  id: 'lk8fWeWork',
  y: LINKS_8F_Y,
  title: 'wework',
  jp: 'WeWork LINKS UMEDA（コワーキングスペース）',
  sub: 'LINKS UMEDA 8F · WORKSPACE & COMMUNITY LOUNGE',
  theme: 'wework',
  u0: 15.5,
  u1: 44.5,
  v0: -10.2,
  v1: -5.2,
  front: '+v',
  h: H8,
  fasciaBg: '#16171a',
  fasciaFg: '#ffffff',
  fasciaSub: '#e2c896',
  accent: '#3b82ff',
  staffed: true,
  staffRole: 'retail',
})

// Starbucks Coffee 8F — Walk-in Counter + Interactive Cafe Tables + Panoramic North Skyline Window Bar!
addHoshiShop({
  id: 'lk8fStarbucksBar',
  y: LINKS_8F_Y,
  title: 'STARBUCKS COFFEE',
  jp: 'スターバックス コーヒー LINKS UMEDA 8F店',
  sub: 'ESPRESSO · FRAPPUCCINO · SKYLINE LOUNGE',
  theme: 'starbucks8f',
  u0: -34.5,
  u1: -23.5,
  v0: -8.6,
  v1: -6.0,
  front: '+v',
  h: 2.35,
  fasciaBg: '#1b3b30',
  fasciaFg: '#f7f4ec',
  fasciaSub: '#a8d4be',
  accent: '#00704a',
  lowIsland: true,
  staffed: true,
  staffRole: 'food',
})

// Starbucks 8F Panoramic North Window Counter facing Osaka Night Skyline (v = -12.6, hoshi.yaw + pi)
const [sbWx, sbWz] = hoshiPoint(-29.0, -12.6)
addTableWithSeats({
  id: 'lk8fStarbucksWindowBar',
  y: LINKS_8F_Y,
  x: sbWx,
  z: sbWz,
  w: 8.6,
  d: 0.62,
  yaw: hoshi.yaw,
  style: 'starbucksWindow',
  seats: 5,
  seatSide: 'front', // seats on +v south side facing -v north out the panoramic 8F window!
})

// Starbucks 8F Walk-In Cafe Tables (strictly clear of piers at u=-32,-18, v=-4)
for (const [ti, tu] of [-29.0, -23.8].entries()) {
  const [tx, tz] = hoshiPoint(tu, -2.2)
  addTableWithSeats({
    id: `lk8fSbuxTable${ti}`,
    y: LINKS_8F_Y,
    x: tx,
    z: tz,
    w: 2.0,
    d: 0.92,
    yaw: hoshi.yaw,
    style: 'starbucks',
    seats: 2,
    seatSide: 'both',
  })
}

// Kobe Beef Steak Ishida. (神戸牛すてーき Ishida.)
addHoshiShop({
  id: 'lk8fIshida',
  y: LINKS_8F_Y,
  title: '神戸牛すてーき Ishida.',
  jp: '神戸牛すてーき Ishida.（鉄板焼・ステーキ）',
  sub: 'KOBE BEEF TEPPANYAKI · FINE DINING',
  theme: 'ishidaSteak',
  u0: -51.5,
  u1: -41.5,
  v0: -8.8,
  v1: -0.8,
  front: '+u',
  h: H8,
  fasciaBg: '#1c1816',
  fasciaFg: '#f8f2e4',
  fasciaSub: '#d4b47c',
  accent: '#b68a4c',
  vitrine: true,
  lanternCount: 2,
  staffed: true,
  staffRole: 'food',
})

// Toriryori Fujiyoshi (鳥料理 藤よし)
addHoshiShop({
  id: 'lk8fFujiyoshi',
  y: LINKS_8F_Y,
  title: '鳥料理 藤よし',
  jp: '鳥料理 藤よし（焼鳥・鶏料理）',
  sub: 'TORIRYORI FUJIYOSHI · CHARCOAL YAKITORI',
  theme: 'fujiyoshi',
  u0: 47.6,
  u1: 54.0,
  v0: -6.8,
  v1: 4.0,
  front: '-u',
  h: H8,
  fasciaBg: '#2b241d',
  fasciaFg: '#faf4e6',
  fasciaSub: '#d6be92',
  accent: '#304a6c',
  norenText: '藤よし',
  lanternCount: 3,
  staffed: true,
  staffRole: 'food',
})

// North Promenade RESPIRE Lounge Benches
const [b8x1, b8z1] = hoshiPoint(-26.0, 4.2)
addBenchWithSeats({
  id: 'lk8fRespireLoungeBenchW',
  y: LINKS_8F_Y,
  x: b8x1,
  z: b8z1,
  length: 3.8,
  depth: 0.78,
  yaw: hoshi.yaw + pi,
  seats: 3,
  style: 'respireBronze',
})
const [b8x2, b8z2] = hoshiPoint(-11.0, 4.2)
addBenchWithSeats({
  id: 'lk8fRespireLoungeBenchE',
  y: LINKS_8F_Y,
  x: b8x2,
  z: b8z2,
  length: 3.8,
  depth: 0.78,
  yaw: hoshi.yaw + pi,
  seats: 3,
  style: 'respireBronze',
})

// --- 8F South Wing: 2026 Refreshed LINKS DINING (Open 11:00–23:00 at 18:18 JST!) ---
// Grand Illuminated Timber Archway Welcoming Visitors from Main Lift & Escalators into LINKS DINING
portalsList.push({
  id: 'lk8fDiningArch',
  y: LINKS_8F_Y,
  x: 160.0,
  z: -151.0,
  span: 8.6,
  yaw: 0,
  style: 'linksDiningArch',
  title: 'LINKS DINING',
  sub: 'リンクスダイニング 8F · 32 RESTAURANTS · OPEN 11:00–23:00',
})

// 1. 紅虎餃子房 (HERO: Gold-leaf dragon screen, 4-tier glass food vitrine, lotus lanterns & walk-in alcove!)
addWorldShop({
  id: 'lk8fBenitora',
  y: LINKS_8F_Y,
  title: '中国家常菜 紅虎餃子房',
  jp: '紅虎餃子房（大餃子・担々麺）',
  sub: 'BENITORA GYOZA BO · IRON POT GYOZA & DAN-DAN',
  theme: 'benitora',
  x0: 80.2,
  x1: 95.5,
  z0: -130.0,
  z1: -123.4,
  front: 'north',
  h: H8,
  fasciaBg: '#2e221a',
  fasciaFg: '#f2d488',
  fasciaSub: '#f8ede0',
  accent: '#c82620',
  vitrine: true,
  lanternCount: 4,
  staffed: true,
  staffRole: 'food',
  alcoveDepth: 2.5,
})
// Solid collider covering Benitora's west-front 4-tier glass food-sample showcase vitrine cabinet
g.block(LINKS_8F_Y, 82.65, -129.66, 4.04, 0.66, 0, 2.2)

// Walk-in dining tables inside Benitora front alcove (east of vitrine, strictly north of banquette collider z=-127.5!)
for (const [bi, bx] of [87.4, 92.2].entries()) {
  addTableWithSeats({
    id: `lk8fBenitoraTable${bi}`,
    y: LINKS_8F_Y,
    x: bx,
    z: -128.5,
    w: 2.2,
    d: 0.88,
    yaw: pi,
    style: 'benitora',
    seats: 2,
    seatSide: 'front', // seats facing south toward gold-leaf dragon screen!
  })
}

// 2. うなぎの中庄 (HERO: Ivory plaster, sculptural brush sign, walnut diamond kumiko transom & open wood counter!)
addWorldShop({
  id: 'lk8fNakasho',
  y: LINKS_8F_Y,
  title: 'うなぎの中庄',
  jp: 'うなぎの中庄（炭火焼うなぎ）',
  sub: 'UNAGI NO NAKASHO · CHARCOAL GRILLED EEL',
  theme: 'nakasho',
  x0: 96.5,
  x1: 111.0,
  z0: -130.0,
  z1: -123.0,
  front: 'north',
  h: H8,
  fasciaBg: '#f4efe6',
  fasciaFg: '#1c1a18',
  fasciaSub: '#6b5642',
  accent: '#5a3822',
  norenText: '中庄',
  lanternCount: 3,
  staffed: true,
  staffRole: 'food',
  alcoveDepth: 2.8,
})

addTableWithSeats({
  id: 'lk8fNakashoCounter',
  y: LINKS_8F_Y,
  x: 103.8,
  z: -128.2,
  w: 6.4,
  d: 0.72,
  yaw: pi,
  style: 'nakashoCounter',
  seats: 4,
  seatSide: 'front',
})

// 3. ねぎし (Negishi Gyutan)
addWorldShop({
  id: 'lk8fNegishi',
  y: LINKS_8F_Y,
  title: '牛たん・とろろ ねぎし',
  jp: 'ねぎし（牛たん・麦めし）',
  sub: 'NEGISHI GYUTAN · CHARCOAL BEEF TONGUE',
  theme: 'negishi',
  x0: 112.0,
  x1: 124.5,
  z0: -130.0,
  z1: -123.0,
  front: 'north',
  h: H8,
  fasciaBg: '#f2eee4',
  fasciaFg: '#2c4832',
  fasciaSub: '#607a5c',
  accent: '#5a8e4c',
  vitrine: true,
  lanternCount: 2,
  staffed: true,
  staffRole: 'food',
})

// 4. スシロー (Sushiro)
addWorldShop({
  id: 'lk8fSushiro',
  y: LINKS_8F_Y,
  title: 'スシロー SUSHIRO',
  jp: 'スシロー（回転寿司・2026 改装）',
  sub: 'CONVEYOR BELT SUSHI · FRESH OSAKA SEAFOOD',
  theme: 'sushiro',
  x0: 125.5,
  x1: 138.5,
  z0: -130.0,
  z1: -123.0,
  front: 'north',
  h: H8,
  fasciaBg: '#c81c22',
  fasciaFg: '#ffffff',
  fasciaSub: '#ffe4c4',
  accent: '#f8f4ec',
  vitrine: true,
  lanternCount: 2,
  staffed: true,
  staffRole: 'food',
})

// 5. 鶴橋風月 (Tsuruhashi Fugetsu)
addWorldShop({
  id: 'lk8fFugetsu',
  y: LINKS_8F_Y,
  title: 'お好み焼き 鶴橋風月',
  jp: '鶴橋風月（お好み焼き・焼そば）',
  sub: 'TSURUHASHI FUGETSU · OSAKA OKONOMIYAKI',
  theme: 'fugetsu',
  x0: 154.0,
  x1: 168.0,
  z0: -130.0,
  z1: -123.0,
  front: 'north',
  h: H8,
  fasciaBg: '#2a1c16',
  fasciaFg: '#f8ebd2',
  fasciaSub: '#f0b880',
  accent: '#c42e20',
  norenText: '風月',
  vitrine: true,
  lanternCount: 3,
  staffed: true,
  staffRole: 'food',
})

// 6. 博多もつ鍋おおやま (Hakata Motsunabe Oyama)
addWorldShop({
  id: 'lk8fOyama',
  y: LINKS_8F_Y,
  title: '博多もつ鍋 おおやま',
  jp: '博多もつ鍋おおやま',
  sub: 'HAKATA MOTSUNABE OYAMA · MISO HOTPOT',
  theme: 'oyama',
  x0: 169.0,
  x1: 180.8,
  z0: -130.0,
  z1: -123.4,
  front: 'north',
  h: H8,
  fasciaBg: '#1c2432',
  fasciaFg: '#faf4e6',
  fasciaSub: '#d8c094',
  accent: '#b88642',
  norenText: 'おおやま',
  lanternCount: 3,
  staffed: true,
  staffRole: 'food',
})

// Central Pavilion West (split South/North): 牛カツ京都勝牛 + とんかつ和幸
// 7. 牛カツ京都勝牛
addWorldShop({
  id: 'lk8fKatsugyu',
  y: LINKS_8F_Y,
  title: '牛カツ京都勝牛',
  jp: '牛カツ京都勝牛（ビーフカツ専門店）',
  sub: 'GYUKATSU KYOTO KATSUGYU · 60-SEC BEEF CUTLET',
  theme: 'katsugyu',
  x0: 89.0,
  x1: 108.0,
  z0: -151.6,
  z1: -145.6,
  front: 'south',
  h: H8,
  fasciaBg: '#1c1c1e',
  fasciaFg: '#ffffff',
  fasciaSub: '#dcd4c0',
  accent: '#c8a664',
  norenText: '勝牛',
  vitrine: true,
  lanternCount: 3,
  staffed: true,
  staffRole: 'food',
})

// 8. とんかつ和幸
addWorldShop({
  id: 'lk8fWako',
  y: LINKS_8F_Y,
  title: 'とんかつ和幸',
  jp: 'とんかつ和幸',
  sub: 'TONKATSU WAKO · CRISPY PORK CUTLET',
  theme: 'wako',
  x0: 89.0,
  x1: 108.0,
  z0: -159.2,
  z1: -153.0,
  front: 'north',
  h: H8,
  fasciaBg: '#243a2a',
  fasciaFg: '#faf4e4',
  fasciaSub: '#d8caa0',
  accent: '#c8a862',
  norenText: '和幸',
  vitrine: true,
  lanternCount: 2,
})

// Central Pavilion East (split South/North): 星乃珈琲店 + ポムの樹 OMU ATELIER
// 9. 星乃珈琲店 (with walk-in cafe patio seating!)
addWorldShop({
  id: 'lk8fHoshino',
  y: LINKS_8F_Y,
  title: '星乃珈琲店 HOSHINO COFFEE',
  jp: '星乃珈琲店（ハンドドリップ・スフレパンケーキ）',
  sub: 'HAND-DRIP COFFEE & SOUFFLE PANCAKES',
  theme: 'hoshino',
  x0: 116.0,
  x1: 135.0,
  z0: -151.6,
  z1: -145.6,
  front: 'south',
  h: H8,
  fasciaBg: '#2c1e16',
  fasciaFg: '#f4e4c4',
  fasciaSub: '#d4b47c',
  accent: '#b88e4a',
  vitrine: true,
  lanternCount: 3,
  staffed: true,
  staffRole: 'food',
  alcoveDepth: 2.2,
})

addTableWithSeats({
  id: 'lk8fHoshinoTable',
  y: LINKS_8F_Y,
  x: 125.5,
  z: -144.0,
  w: 4.8,
  d: 0.9,
  yaw: 0,
  style: 'hoshino',
  seats: 4,
  seatSide: 'front',
})

// 10. ポムの樹 OMU ATELIER
addWorldShop({
  id: 'lk8fPomme',
  y: LINKS_8F_Y,
  title: 'ポムの樹 OMU ATELIER',
  jp: 'ポムの樹（創作オムライス）',
  sub: 'POMME NO KI · ARTISAN OMURICE BISTRO',
  theme: 'pomme',
  x0: 116.0,
  x1: 135.0,
  z0: -159.2,
  z1: -153.0,
  front: 'north',
  h: H8,
  fasciaBg: '#8e3824',
  fasciaFg: '#fff8ec',
  fasciaSub: '#f8d898',
  accent: '#e8b648',
  vitrine: true,
  lanternCount: 2,
})

// West Perimeter Dining Row: 但馬屋 + 鉄板焼博多天神ホルモン
// 11. 但馬屋
addWorldShop({
  id: 'lk8fTajimaya',
  y: LINKS_8F_Y,
  title: 'しゃぶしゃぶ 但馬屋',
  jp: '但馬屋（しゃぶしゃぶ・すき焼き）',
  sub: 'TAJIMAYA · WAGYU SHABU-SHABU & SUKIYAKI',
  theme: 'tajimaya',
  x0: 76.2,
  x1: 83.2,
  z0: -150.5,
  z1: -138.5,
  front: 'east',
  h: H8,
  fasciaBg: '#2e1c1a',
  fasciaFg: '#faf2e2',
  fasciaSub: '#e2b878',
  accent: '#a82222',
  norenText: '但馬屋',
  lanternCount: 3,
})

// 12. 鉄板焼博多天神ホルモン
addWorldShop({
  id: 'lk8fTenjinHorumon',
  y: LINKS_8F_Y,
  title: '鉄板焼 博多天神ホルモン',
  jp: '鉄板焼博多天神ホルモン',
  sub: 'HAKATA TENJIN HORUMON · SIZZLING TEPPAN',
  theme: 'tenjinHorumon',
  x0: 76.2,
  x1: 83.2,
  z0: -163.0,
  z1: -151.5,
  front: 'east',
  h: H8,
  fasciaBg: '#1c1816',
  fasciaFg: '#ffda68',
  fasciaSub: '#ffffff',
  accent: '#d83820',
  vitrine: true,
  lanternCount: 2,
})

// North-West Seam Dining Row: 香港蒸籠 + カプリチョーザ
// 13. 香港蒸籠
addWorldShop({
  id: 'lk8fHongKongSteamer',
  y: LINKS_8F_Y,
  title: '香港蒸籠 HONG KONG STEAMER',
  jp: '香港蒸籠（飲茶・点心バイキング）',
  sub: 'DIM SUM · BAMBOO STEAMERS · CHINESE TEA',
  theme: 'hongKongSteamer',
  x0: 89.0,
  x1: 108.5,
  z0: -180.2,
  z1: -174.2,
  front: 'south',
  h: H8,
  fasciaBg: '#9c2020',
  fasciaFg: '#fff4d8',
  fasciaSub: '#f6d280',
  accent: '#e4b84c',
  vitrine: true,
  lanternCount: 4,
  staffed: true,
  staffRole: 'food',
})

// 14. カプリチョーザ
addWorldShop({
  id: 'lk8fCapricciosa',
  y: LINKS_8F_Y,
  title: 'CAPRICCIOSA カプリチョーザ',
  jp: 'カプリチョーザ（南イタリア料理）',
  sub: 'SOUTHERN ITALIAN PASTA & WOOD-OVEN PIZZA',
  theme: 'capricciosa',
  x0: 111.5,
  x1: 131.0,
  z0: -180.2,
  z1: -174.2,
  front: 'south',
  h: H8,
  fasciaBg: '#3c482c',
  fasciaFg: '#faf4e6',
  fasciaSub: '#f0cc8a',
  accent: '#c83e26',
  vitrine: true,
  lanternCount: 3,
})

// East Perimeter Dining Row: BAQET + 釜たけうどん
// 15. BAQET
addWorldShop({
  id: 'lk8fBaqet',
  y: LINKS_8F_Y,
  title: 'BAQET ベーカリーレストラン',
  jp: 'BAQET（焼きたてパン・洋食）',
  sub: 'BAKERY RESTAURANT · FRESH OVEN BREAD',
  theme: 'baqet',
  x0: 190.0,
  x1: 200.2,
  z0: -150.0,
  z1: -140.5,
  front: 'west',
  h: H8,
  fasciaBg: '#5c3c24',
  fasciaFg: '#fff6e4',
  fasciaSub: '#e8cfa0',
  accent: '#d49a4c',
  vitrine: true,
  lanternCount: 2,
})

// 16. 釜たけうどん
addWorldShop({
  id: 'lk8fKamatake',
  y: LINKS_8F_Y,
  title: '釜たけうどん',
  jp: '釜たけうどん（大阪讃岐うどん）',
  sub: 'KAMATAKE UDON · OSAKA SANUKI NOODLES',
  theme: 'kamatake',
  x0: 190.0,
  x1: 200.2,
  z0: -162.5,
  z1: -151.5,
  front: 'west',
  h: H8,
  fasciaBg: '#263448',
  fasciaFg: '#faf6ec',
  fasciaSub: '#c8d6e8',
  accent: '#d8b678',
  norenText: '釜たけ',
  lanternCount: 3,
  staffed: true,
  staffRole: 'food',
})

// Central-East Open Dining Lounge Tables (strictly clear of Main Lift & South/East Escalators)
addTableWithSeats({
  id: 'lk8fDiningPlazaTableW',
  y: LINKS_8F_Y,
  x: 161.2,
  z: -143.5,
  w: 3.4,
  d: 1.0,
  yaw: 0,
  style: 'diningOak',
  seats: 4,
  seatSide: 'both',
})
addTableWithSeats({
  id: 'lk8fDiningPlazaTableE',
  y: LINKS_8F_Y,
  x: 169.2,
  z: -143.5,
  w: 3.4,
  d: 1.0,
  yaw: 0,
  style: 'diningOak',
  seats: 4,
  seatSide: 'both',
})

// ============================================================================
// 8. Curated Bilingual & Japanese Search Pins (23 pins across 6F–8F)
//    HUD Floor Anchor Rule: links6fMain, links7fMain, links8fDining have NO arrival box!
// ============================================================================

// ---- 6F Pins (7) ----
g.pin(
  LINKS_6F_Y,
  158.0,
  -152.0,
  'links6fMain',
  'mall',
  'LINKS 梅田 6F 运动户外层',
  'LINKS UMEDA 6F Sports & Outdoor',
  'LINKS UMEDA 6F スポーツ＆アウトドア',
  'LINKS 梅田六楼整层为运动户外主题卖场，北栋坐落西日本最大级石井体育旗舰店，南栋汇集 ART SPORTS 跑步专门店、FITNESS SHOP、Right-on、Levi’s 与眼镜市场。',
  'Full sports and outdoor floor at LINKS UMEDA featuring the West Japan flagship ISHII SPORTS in the north wing and ART SPORTS, FITNESS SHOP, Right-on, Levi’s, and Megane Ichiba to the south.',
  {
    aliases: ['LINKS 6F', '6F 运动户外', 'スポーツ', 'アウトドア', 'LINKS UMEDA 6F'],
  },
)

hoshiAt.pin(
  LINKS_6F_Y,
  -19.5,
  -6.5,
  'links6fIshiiSports',
  'mall',
  '6F 石井体育（西日本最大旗舰店）',
  '6F ISHII SPORTS West Japan Flagship',
  '6F 石井スポーツ（西日本最大級）',
  '石井体育西日本最大旗舰店，铺设抛光混凝土工业地坪与外露风管射灯，标志性原木圆材堆叠收银背景墙嵌蓝色雪山圆标，旁设双投影阿尔卑斯巨幕及 The North Face、Arc’teryx、Mammut、Columbia、Millet 等专业登山滑雪品牌区。',
  'West Japan flagship of ISHII SPORTS featuring polished grey concrete floors, exposed HVAC ducts, the signature stacked cross-cut timber-log checkout wall with blue mountain emblem, dual projection screens, and alpine brands.',
  {
    arrival: [orientedRect(LINKS_6F_Y, ...hoshiPoint(-19.5, -6.5), 14.0, 6.0, hoshi.yaw)],
    aliases: ['石井スポーツ', 'ISHII SPORTS', '石井体育', 'The North Face', 'Arc’teryx', 'Mammut', 'Columbia', 'Millet'],
  },
)

hoshiAt.pin(
  LINKS_6F_Y,
  11.5,
  -3.0,
  'links6fIshiiCamp',
  'mall',
  '6F 石井体育 露营帐篷展区',
  '6F ISHII SPORTS Camping & Tents',
  '6F 石井スポーツ キャンプ・テント展示',
  '温润原木甲板与木托盘展台上实景搭设多款印第安锥形帐、高山穹顶帐与露营椅炉具，提供一站式登山露营装备体验。',
  'Warm oak camping deck inside ISHII SPORTS displaying pitched teepee and alpine dome tents on timber pallets alongside camp furniture and stoves.',
  {
    arrival: [orientedRect(LINKS_6F_Y, ...hoshiPoint(11.5, -3.0), 16.0, 6.0, hoshi.yaw)],
    aliases: ['キャンプ', 'テント', '露营帐篷', 'アウトドアギア'],
  },
)

g.pin(
  LINKS_6F_Y,
  104.0,
  -138.0,
  'links6fArtSports',
  'mall',
  '6F ART SPORTS 跑步旗舰店',
  '6F ART SPORTS Running Flagship',
  '6F アートスポーツ（ランニング）',
  '专注马拉松与越野跑装备的 ART SPORTS 旗舰店，设有红色跑道主题地贴、全系列碳板跑鞋墙及试穿区。',
  'Dedicated running and trail-running flagship ART SPORTS featuring track-lane floor inlays, illuminated shoe walls, and fitting benches.',
  {
    arrival: [orientedRect(LINKS_6F_Y, 104.0, -138.0, 14.0, 6.0, 0)],
    aliases: ['アートスポーツ', 'ART SPORTS', '跑步鞋', '马拉松'],
  },
)

g.pin(
  LINKS_6F_Y,
  124.0,
  -138.0,
  'links6fFitnessShop',
  'mall',
  '6F FITNESS SHOP 健身补剂专卖',
  '6F FITNESS SHOP Strength & Nutrition',
  '6F フィットネスショップ',
  '专业力量训练器械、护具与运动营养补剂专卖店，紧邻 ART SPORTS 与南侧主通道。',
  'Specialty strength training equipment, accessories, and sports nutrition store along the 6F south promenade.',
  {
    arrival: [orientedRect(LINKS_6F_Y, 124.0, -138.0, 10.0, 5.0, 0)],
    aliases: ['フィットネスショップ', 'FITNESS SHOP', '健身', '蛋白粉'],
  },
)

g.pin(
  LINKS_6F_Y,
  170.0,
  -138.0,
  'links6fRightOn',
  'mall',
  '6F Right-on · Levi’s 丹宁休闲区',
  "6F Right-on & Levi's Denim",
  '6F ライトオン・リーバイス',
  '六楼东南翼丹宁与美式休闲服饰区，集合 Right-on 主力店与 Levi’s 经典牛仔专卖店。',
  'Southeast denim and casual apparel zone on 6F anchored by Right-on and Levi’s.',
  {
    arrival: [orientedRect(LINKS_6F_Y, 170.0, -138.0, 16.0, 6.0, 0)],
    aliases: ['ライトオン', 'Right-on', 'リーバイス', "Levi's", '牛仔裤'],
  },
)

g.pin(
  LINKS_6F_Y,
  86.5,
  -152.0,
  'links6fMeganeIchiba',
  'mall',
  '6F 眼镜市场（Megane Ichiba）',
  '6F Megane Ichiba Eyewear',
  '6F 眼鏡市場',
  '位于六楼西侧通道的眼镜市场门店，提供日常配镜与户外运动墨镜定制服务。',
  'Optical and sports-eyewear boutique Megane Ichiba along the west promenade of LINKS UMEDA 6F.',
  {
    arrival: [orientedRect(LINKS_6F_Y, 86.5, -152.0, 6.0, 10.0, 0)],
    aliases: ['眼鏡市場', 'メガネ市場', 'Megane Ichiba'],
  },
)

// ---- 7F Pins (7) ----
g.pin(
  LINKS_7F_Y,
  158.0,
  -152.0,
  'links7fMain',
  'mall',
  'LINKS 梅田 7F 家居生活层',
  'LINKS UMEDA 7F Home & Lifestyle',
  'LINKS UMEDA 7F ホーム＆ライフスタイル',
  'LINKS 梅田七楼整层主打家居、沙龙与品质生活，北栋设有宜得利（NITORI）大型卖场及西端 SALON de LINKS 舒压美容区，南栋汇聚つり具のブンブン钓具旗舰店、SUIT SQUARE、洋服の青山、ASICS WALKING、REGAL、OWNDAYS 与 HIS。',
  'Full home furnishing, wellness salon, and menswear floor featuring NITORI and SALON de LINKS in the north wing plus BunBun Fishing, SUIT SQUARE, Aoyama Tailor, ASICS WALKING, REGAL, OWNDAYS, and HIS to the south.',
  {
    aliases: ['LINKS 7F', '7F 家居', 'ホーム＆ライフスタイル', 'LINKS UMEDA 7F'],
  },
)

hoshiAt.pin(
  LINKS_7F_Y,
  4.0,
  -2.0,
  'links7fNitori',
  'mall',
  '7F 宜得利（NITORI）家居旗舰店',
  '7F NITORI Home Furnishing Flagship',
  '7F ニトリ（家具・インテリア）',
  '标志性青绿色门招与温暖浅橡木地板铺陈的宜得利大型卖场，以白色吊顶框线划分客厅沙发、餐厅厨具、N-Warm 寝具、定制窗帘与收纳样板展岛，并设试坐体验区。',
  'Expansive NITORI home furnishing store with signature teal branding, warm oak flooring, and model showroom islands for sofas, dining, kitchenware, bedding, and curtains.',
  {
    arrival: [orientedRect(LINKS_7F_Y, ...hoshiPoint(4.0, -2.0), 18.0, 7.0, hoshi.yaw)],
    aliases: ['ニトリ', 'NITORI', '宜得利', '家具', '家居'],
  },
)

hoshiAt.pin(
  LINKS_7F_Y,
  -37.0,
  -3.0,
  'links7fSalonDeLinks',
  'mall',
  '7F SALON de LINKS（美容舒压沙龙）',
  '7F SALON de LINKS Wellness & Beauty',
  '7F SALON de LINKS（カラダファクトリー・Bodysh・ネイルステーション）',
  '七楼北栋西端以柔暖原木与米白色调打造的静谧美容健康沙龙街区，汇聚カラダファクトリー整体、Bodysh 芳疗按摩与ネイルステーション美甲沙龙。',
  'Serene wood-and-ivory wellness zone at the west end of 7F hosting Karada Factory, Bodysh aroma salon, and Nail Station.',
  {
    arrival: [orientedRect(LINKS_7F_Y, ...hoshiPoint(-37.0, -3.0), 14.0, 7.0, hoshi.yaw)],
    aliases: ['SALON de LINKS', 'カラダファクトリー', 'Bodysh', 'ネイルステーション'],
  },
)

g.pin(
  LINKS_7F_Y,
  98.0,
  -138.0,
  'links7fBunBun',
  'mall',
  '7F つり具のブンブン（BunBun 钓具旗舰店）',
  '7F Fishing Tackle BunBun Flagship',
  '7F つり具のブンブン（釣具専門店）',
  '醒目明黄与海蓝门头的大型综合钓具旗舰店，陈列整排立式海钓/路亚钓竿架、拟饵墙与全套户外垂钓装备。',
  'Signature yellow-and-navy fishing tackle flagship BunBun stocked with upright rod arrays, lure walls, and saltwater/freshwater gear.',
  {
    arrival: [orientedRect(LINKS_7F_Y, 98.0, -138.0, 16.0, 6.0, 0)],
    aliases: ['つり具のブンブン', 'ブンブン', 'BunBun', '钓具'],
  },
)

g.pin(
  LINKS_7F_Y,
  168.0,
  -138.0,
  'links7fSuitSquare',
  'mall',
  '7F SUIT SQUARE · 洋服の青山',
  '7F SUIT SQUARE & Aoyama Tailor',
  '7F SUIT SQUARE・洋服の青山',
  '七楼南翼商务正装区，云集 SUIT SQUARE 定制西装沙龙与洋服の青山旗舰店。',
  'South wing tailored menswear and business formal zone uniting SUIT SQUARE and Aoyama Tailor.',
  {
    arrival: [orientedRect(LINKS_7F_Y, 168.0, -138.0, 16.0, 6.0, 0)],
    aliases: ['SUIT SQUARE', '洋服の青山', '西装', 'スーツ'],
  },
)

g.pin(
  LINKS_7F_Y,
  186.5,
  -148.0,
  'links7fShoesEyewear',
  'mall',
  '7F ASICS WALKING · REGAL · OWNDAYS',
  '7F ASICS WALKING · REGAL · OWNDAYS',
  '7F アシックスウォーキング・リーガル・オンデーズ',
  '七楼东西翼精选鞋履与眼镜专门店，涵括 ASICS WALKING 健步鞋、REGAL 经典皮鞋与西侧 OWNDAYS 时尚眼镜。',
  'Quality footwear and eyewear zone featuring ASICS WALKING, REGAL leather shoes on the east side, and OWNDAYS to the west.',
  {
    arrival: [orientedRect(LINKS_7F_Y, 186.5, -148.0, 7.0, 14.0, 0)],
    aliases: ['ASICS WALKING', 'REGAL', 'OWNDAYS', 'リーガル', 'オンデーズ'],
  },
)

g.pin(
  LINKS_7F_Y,
  110.0,
  -167.0,
  'links7fHis',
  'mall',
  '7F HIS 旅行社大阪站前营业所',
  '7F HIS Travel Agency',
  '7F HIS 大阪駅前営業所',
  '提供海内外机酒预订与关西自由行咨询的 HIS 旅行社专柜，位于七楼南北联络主通道旁。',
  'Full-service HIS travel consultation counter beside the 7F north-south connector aisle.',
  {
    arrival: [orientedRect(LINKS_7F_Y, 110.0, -167.0, 14.0, 5.5, 0)],
    aliases: ['HIS', 'エイチ・アイ・エス', '旅行社'],
  },
)

// ---- 8F Pins (9) ----
g.pin(
  LINKS_8F_Y,
  158.0,
  -150.0,
  'links8fDining',
  'mall',
  '8F LINKS DINING 美食街',
  'LINKS UMEDA 8F LINKS DINING',
  'LINKS UMEDA 8F リンクスダイニング',
  '2026 年全面焕新的 LINKS UMEDA 八楼美食街（营业 11:00–23:00），木格栅吊顶与 2700K 暖色灯笼交织，汇集红虎饺子房、鳗鱼中庄、ねぎし、寿司郎、鹤桥风月、博多牛肠锅大山、京都胜牛等 32 家人气餐厅；北栋另设 WeWork、星巴克观景店及大阪阪急龙仕柏酒店入口与直通 9F 专用扶梯。',
  'Refreshed 2026 LINKS DINING restaurant street (11:00–23:00) on 8F under warm slatted timber ceilings and 2700K lanterns, paired with WeWork, Starbucks 8F, and the Hotel Hankyu RESPIRE 8F portal & 9F escalator to the north.',
  {
    aliases: ['LINKS DINING', '8F 美食街', 'リンクスダイニング', 'LINKS UMEDA 8F', '餐厅'],
  },
)

hoshiAt.pin(
  LINKS_8F_Y,
  30.0,
  -1.5,
  'links8fWeWork',
  'mall',
  '8F WeWork LINKS UMEDA',
  '8F WeWork LINKS UMEDA',
  '8F WeWork リンクス梅田',
  '黑框钢玻璃幕墙立面搭配标志性阶梯多色霓虹灯柱的 WeWork 共享办公旗舰空间，透过落地玻璃可见温暖原木书架墙、接待台与大阪北梅田夜景窗廊。',
  'WeWork co-working flagship with black steel-mullioned glazing, signature stepped multicolor neon art sculpture, warm oak bookshelf lounge, and Osaka night skyline views.',
  {
    arrival: [orientedRect(LINKS_8F_Y, ...hoshiPoint(30.0, -1.5), 16.0, 6.0, hoshi.yaw)],
    aliases: ['WeWork', 'wework', 'ウィーワーク', '共享办公'],
  },
)

hoshiAt.pin(
  LINKS_8F_Y,
  -29.0,
  -5.0,
  'links8fStarbucks',
  'mall',
  '8F 星巴克咖啡（夜景窗座）',
  '8F Starbucks Coffee (Skyline View)',
  '8F スターバックス コーヒー',
  '面向北侧全景玻璃幕墙的八楼星巴克咖啡馆，设有可互动落座的咖啡桌席与直面大阪梅田夜景的北窗吧台，毗邻 8F↔9F 酒店专用扶梯。',
  'Walk-in Starbucks Coffee on 8F featuring interactive lounge tables and a north panoramic window counter facing the Umeda night skyline beside the RESPIRE 9F escalator.',
  {
    arrival: [orientedRect(LINKS_8F_Y, ...hoshiPoint(-29.0, -3.5), 12.0, 7.0, hoshi.yaw)],
    aliases: ['スターバックス', 'スタバ', 'Starbucks', '星巴克 8F'],
  },
)

hoshiAt.pin(
  LINKS_8F_Y,
  -39.5,
  4.5,
  'links8fRespirePortal',
  'mall',
  '8F 阪急龙仕柏酒店入口（直通 9F）',
  '8F Hotel Hankyu RESPIRE Portal (to 9F)',
  '8F ホテル阪急レスパイア大阪 入口（9F直通）',
  '以暖青铜与传统木工组子格栅框筑的酒店八楼入口门廊，南侧直达 Hotel Hankyu RESPIRE 穿梭电梯（停靠 1F/2F/8F/9F），东北侧沿北窗步廊即可乘 8F↔9F 专用扶梯直抵九楼空中大堂与日式庭园。',
  'Warm bronze and kumiko-wood entrance portal on 8F framing the Hotel Hankyu RESPIRE Express Shuttle Lift (1F/2F/8F/9F) and guiding guests northeast to the 8F–9F hotel escalator.',
  {
    arrival: [orientedRect(LINKS_8F_Y, ...hoshiPoint(-39.5, 4.5), 10.0, 6.0, hoshi.yaw)],
    aliases: ['レスパイア', 'RESPIRE', 'ホテル阪急レスパイア大阪', '龙仕柏酒店', '9F 酒店入口'],
  },
)

hoshiAt.pin(
  LINKS_8F_Y,
  -19.5,
  -7.5,
  'links8fRespireEscalator',
  'mall',
  '8F→9F RESPIRE 酒店专用扶梯',
  '8F–9F RESPIRE Hotel Escalator',
  '8F→9F ホテル直通エスカレーター',
  '连接 LINKS UMEDA 8F 餐饮办公层与 9F 大阪阪急龙仕柏酒店空中大堂、Grigliato CUÓCA 及屋外日式空中庭园的专用双向自动扶梯。',
  'Dedicated 8F–9F paired escalator linking LINKS UMEDA 8F directly up to Hotel Hankyu RESPIRE OSAKA 9F Sky Lobby, Grigliato CUÓCA, and the illuminated Japanese Sky Garden.',
  {
    arrival: [orientedRect(LINKS_8F_Y, ...hoshiPoint(-19.5, -7.5), 7.0, 6.0, hoshi.yaw)],
    aliases: ['9F 扶梯', 'ホテル直通エスカレーター', 'RESPIRE Escalator', '日本庭園'],
  },
)

hoshiAt.pin(
  LINKS_8F_Y,
  -37.5,
  -4.5,
  'links8fIshida',
  'mall',
  '8F 神户牛排 Ishida. · 鸟料理 藤よし',
  '8F Kobe Beef Ishida. & Toriryori Fujiyoshi',
  '8F 神戸牛すてーき Ishida.・鳥料理 藤よし',
  '八楼北栋精选特色餐厅：西翼为黑木黄铜铁板烧名店神户牛排 Ishida.，东翼为炭火烧鸟名店鸟料理藤よし。',
  'Signature north-wing restaurants on 8F pairing Kobe Beef Steak Ishida. on the west with charcoal yakitori specialist Toriryori Fujiyoshi to the east.',
  {
    arrival: [orientedRect(LINKS_8F_Y, ...hoshiPoint(-37.5, -4.5), 9.0, 7.0, hoshi.yaw)],
    aliases: ['神戸牛すてーき Ishida.', 'Ishida', '鳥料理 藤よし', '藤よし', '神户牛'],
  },
)

g.pin(
  LINKS_8F_Y,
  96.0,
  -137.0,
  'links8fBenitora',
  'mall',
  '8F 红虎饺子房 · 鳗鱼中庄',
  '8F Benitora Gyoza Bo & Unagi Nakasho',
  '8F 紅虎餃子房・うなぎの中庄',
  'LINKS DINING 南街人气名店双璧：红虎饺子房设有四层发光菜品橱窗、荷花吊灯与标志性室内金箔水墨龙屏风；毗邻的鳗鱼中庄配有白墙书法招牌、核桃木菱格组子栏间与开放原木吧台，均可步入落座。',
  'Hero dining stretch of LINKS DINING pairing Benitora Gyoza Bo (4-tier food vitrine, lotus lanterns & gold-leaf dragon screen) with Unagi no Nakasho (diamond kumiko transom & open timber counter).',
  {
    arrival: [orientedRect(LINKS_8F_Y, 96.0, -137.0, 18.0, 7.0, 0)],
    aliases: ['紅虎餃子房', '红虎饺子房', 'うなぎの中庄', '鳗鱼中庄', 'Benitora', 'Nakasho'],
  },
)

g.pin(
  LINKS_8F_Y,
  122.0,
  -137.5,
  'links8fNegishiSushiro',
  'mall',
  '8F ねぎし牛舌 · 寿司郎 · 京都胜牛 · 星乃咖啡',
  '8F Negishi · Sushiro · Kyoto Katsugyu · Hoshino',
  '8F ねぎし・スシロー・牛カツ京都勝牛・星乃珈琲店',
  '美食街中段人气最旺的黄金十字巷，汇聚ねぎし炭烤牛舌、スシロー回转寿司、牛カツ京都勝牛、とんかつ和幸、星乃珈琲店与ポムの樹蛋包饭。',
  'Bustling heart of LINKS DINING uniting Negishi gyutan, Sushiro, Gyukatsu Kyoto Katsugyu, Tonkatsu Wako, Hoshino Coffee, and Pomme no Ki.',
  {
    arrival: [orientedRect(LINKS_8F_Y, 122.0, -137.5, 18.0, 7.0, 0)],
    aliases: ['ねぎし', 'スシロー', '牛カツ京都勝牛', '星乃珈琲店', 'とんかつ和幸', 'ポムの樹'],
  },
)

g.pin(
  LINKS_8F_Y,
  170.0,
  -137.5,
  'links8fFugetsuOyama',
  'mall',
  '8F 鹤桥风月 · 博多牛肠锅大山 · BAQET · 釜たけ乌冬',
  '8F Tsuruhashi Fugetsu · Oyama · BAQET · Kamatake',
  '8F 鶴橋風月・博多もつ鍋おおやま・BAQET・釜たけうどん',
  '美食街东南翼汇聚大阪名物鹤桥风月大阪烧、博多もつ鍋おおやま牛肠锅、BAQET 现烤面包西餐与釜たけうどん赞岐乌冬，西翼另有但马屋、天神ホルモン、香港蒸笼与卡布里乔莎。',
  'Southeast dining wing featuring Tsuruhashi Fugetsu okonomiyaki, Hakata Motsunabe Oyama, BAQET bakery bistro, and Kamatake Udon.',
  {
    arrival: [orientedRect(LINKS_8F_Y, 170.0, -137.5, 18.0, 7.0, 0)],
    aliases: [
      '鶴橋風月',
      '博多もつ鍋おおやま',
      'BAQET',
      '釜たけうどん',
      '但馬屋',
      '鉄板焼博多天神ホルモン',
      '香港蒸籠',
      'カプリチョーザ',
    ],
  },
)

// ============================================================================
// 9. Pedestrian Circulation Lanes (Strictly Clear of All Obstacles & Cores)
// ============================================================================

for (const y of LINKS_UPPER_FLOORS) {
  // South Wing Grand East-West Boulevard (z = -138.0)
  g.lane(y, 88.0, -138.0, 184.0, -138.0, 10)
  // South Wing West North-South Promenade (x = 86.2)
  g.lane(y, 86.2, -138.0, 86.2, -166.0, 6)
  // South Wing Central Cross-Lane between West & Mid Islands (x = 112.0)
  g.lane(y, 112.0, -138.0, 112.0, -166.0, 5)
  // South Wing North-West Connector Corridor (z = -165.5)
  g.lane(y, 88.0, -165.5, 136.0, -165.5, 7)
  // South Wing East Arrival Plaza (x = 154.2, clearing southEsc x<=151.5, mainLift & plaza seating)
  g.lane(y, 154.2, -154.0, 154.2, -138.0, 6)
  // South Wing Far-East Promenade (x = 188.0, clearing eastEsc x <= 187.1)
  g.lane(y, 188.0, -138.0, 188.0, -162.0, 5)

  // North Wing Main East-West Concourse along hoshi v = -1.5 (6F/7F) or v = +1.0 (8F)
  if (y === LINKS_8F_Y) {
    // 8F: Promenade passes cleanly south of respireEsc (v >= 0.5) & north of northEsc (v <= 2.0)
    hoshiAt.lane(y, -39.0, 1.5, 42.0, 1.0, 10)
    hoshiAt.lane(y, -39.5, 1.5, -39.5, 7.4, 4) // Approach to Grand RESPIRE 8F Portal
    hoshiAt.lane(y, -34.0, -10.8, -20.5, -10.8, 4) // Starbucks Skyline Promenade
  } else {
    hoshiAt.lane(y, -42.0, -1.5, 42.0, -1.5, 10)
    hoshiAt.lane(y, -30.0, -1.5, -30.0, 12.0, 5)
  }
  // North-South Connector crossing LINKS_SEAM_POLYLINE (west of northEsc)
  hoshiAt.lane(y, -15.0, 8.5, -10.0, 26.0, 6)
}

// ============================================================================
// 10. Walkable Scenic Meeting Points & Exports
// ============================================================================

meetingList.push(
  // 6F
  { x: 158.0, y: LINKS_6F_Y, z: -152.0, yaw: 0 },
  { x: hoshiPoint(-19.5, -6.5)[0], y: LINKS_6F_Y, z: hoshiPoint(-19.5, -6.5)[1], yaw: hoshi.yaw + pi },
  { x: hoshiPoint(11.5, -3.0)[0], y: LINKS_6F_Y, z: hoshiPoint(11.5, -3.0)[1], yaw: hoshi.yaw + pi },
  { x: 104.0, y: LINKS_6F_Y, z: -138.0, yaw: 0 },
  // 7F
  { x: 158.0, y: LINKS_7F_Y, z: -152.0, yaw: 0 },
  { x: hoshiPoint(4.0, -2.0)[0], y: LINKS_7F_Y, z: hoshiPoint(4.0, -2.0)[1], yaw: hoshi.yaw + pi },
  { x: hoshiPoint(-37.0, -3.0)[0], y: LINKS_7F_Y, z: hoshiPoint(-37.0, -3.0)[1], yaw: hoshi.yaw + pi },
  { x: 98.0, y: LINKS_7F_Y, z: -138.0, yaw: 0 },
  // 8F
  { x: 158.0, y: LINKS_8F_Y, z: -150.0, yaw: 0 },
  { x: hoshiPoint(30.0, -1.5)[0], y: LINKS_8F_Y, z: hoshiPoint(30.0, -1.5)[1], yaw: hoshi.yaw + pi },
  { x: hoshiPoint(-29.0, 1.5)[0], y: LINKS_8F_Y, z: hoshiPoint(-29.0, 1.5)[1], yaw: hoshi.yaw + pi },
  { x: hoshiPoint(-39.5, 4.5)[0], y: LINKS_8F_Y, z: hoshiPoint(-39.5, 4.5)[1], yaw: hoshi.yaw },
  { x: 96.0, y: LINKS_8F_Y, z: -137.0, yaw: 0 },
)

export const linksUpperShops: readonly LinksUpperShopSpec[] = shopsList
export const linksUpperTables: readonly LinksUpperTableSpec[] = tablesList
export const linksUpperBenches: readonly LinksUpperBenchSpec[] = benchesList
export const linksUpperPortals: readonly LinksUpperPortalSpec[] = portalsList

export const linksUpperStaff: readonly LinksUpperStaffSpec[] = staffList
export const linksUpperMeetingPoints: readonly Spawn[] = meetingList

// Canonical aliases
export const linksUpperAreas: readonly Area[] = linksUpperPlan.areas
export const linksUpperObstacles: readonly Rect[] = linksUpperPlan.fixtures
export const linksUpperLanes: readonly Lane[] = linksUpperPlan.lanes
export const linksUpperPlaces: readonly Place[] = linksUpperPlan.pins

// Camera Ceilings (6F, 7F, 8F — CRITICAL: 8F cuts RESPIRE_8F_9F_RAMPS so riding up to 9F clears 8F ceiling!)
export const linksUpperCameraCeilings: readonly {
  readonly id: string
  readonly outline: readonly Point[]
  readonly y: number
  readonly clear: number
  readonly top: number
  readonly ramps: readonly Ramp[]
}[] = [
  {
    id: 'links6fCeiling',
    outline: LINKS_UPPER_OUTLINE,
    y: LINKS_CEIL_SPECS.F6.floorY,
    clear: LINKS_CEIL_SPECS.F6.cameraClear,
    top: LINKS_CEIL_SPECS.F6.topY,
    ramps: linksUpperRamps.filter((r) => r.from.y === LINKS_6F_Y),
  },
  {
    id: 'links7fCeiling',
    outline: LINKS_UPPER_OUTLINE,
    y: LINKS_CEIL_SPECS.F7.floorY,
    clear: LINKS_CEIL_SPECS.F7.cameraClear,
    top: LINKS_CEIL_SPECS.F7.topY,
    ramps: linksUpperRamps.filter((r) => r.from.y === LINKS_7F_Y),
  },
  {
    id: 'links8fCeiling',
    outline: LINKS_UPPER_OUTLINE,
    y: LINKS_CEIL_SPECS.F8.floorY,
    clear: LINKS_CEIL_SPECS.F8.cameraClear,
    top: LINKS_CEIL_SPECS.F8.topY,
    ramps: respire8f9fCameraRamps,
  },
]
