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
import {
  HANKYU_ALL_LEVELS,
  HANKYU_CEIL_SPECS,
  HANKYU_LIFT_CLEAR_9F,
  HANKYU_MID_COLUMNS_UV,
  HANKYU_MIDHIGH_RAMPS,
  hankyuLocal,
  hankyuSite,
  hankyuUpperOutline,
  hankyuUpperOutlineUV,
  hankyuWellsOnFloor,
  inLocalBox,
  type LocalBox,
} from './hankyuMidCore.ts'

// ============================================================================
// Hankyu Department Store Umeda Main Store 6F–8F (2026-12-15 18:18 JST)
// Pure Node-safe spatial, collision, seating, pin & crowd contract
// (ZERO Three.js / Canvas / DOM imports; runnable under --experimental-strip-types).
//
// Coordinate frame: `hankyuSite` (= arcade: { x: 284, z: 39, yaw: -0.532 })
//   +u = ESE (コンコース側 / Concourse side)
//   -u = WNW (JR側 / JR Osaka Station side)
//   -v = NNE (阪急電車側 / Hankyu Terminal side)
//   +v = SSW (御堂筋側・阪神側 / Midosuji & Hanshin side)
//
// Verified 2026-12-15 reality:
//   - 6F (y = 22, ceilY = 25.40, localCeilY = 3.40, maxShopH = 3.28):
//     HANKYU LUXURY upper flagship tier (2026-03 Teruhiro Yanagihara renovation):
//     honed limestone stone portals, 6F Concierge Counter, Fashion & Watch Lounge,
//     SE Hermès flagship & Rolex / Watch Gallery (Omega, IWC, Breguet,
//     Jaeger-LeCoultre, Grand Seiko, TAG Heuer, Zenith), North Chanel / Louis
//     Vuitton / Dior / Bottega Veneta / Goyard + Jewelry Gallery (Mikimoto,
//     Boucheron, Chaumet, Piaget, Chopard, Cartier), and NW walk-in Alain Ducasse
//     Salon des Manufactures Paris (opened 2026-04-25).
//   - 7F (y = 26, ceilY = 28.92, localCeilY = 2.92, maxShopH = 2.82):
//     NW Premium Ladies & Maison de Lingerie, Central/South Tableware & Living
//     (Baccarat, Meissen + walk-in Meissen Café, Royal Copenhagen, Wedgwood,
//     Le Creuset, Leica, Bang & Olufsen), curated designer furniture gallery
//     comfortQ, Fine Art Gallery & Eyewear Salon.
//   - 8F (y = 29.5, ceilY = 32.42, localCeilY = 2.92, maxShopH = 2.82):
//     Central 2,300 m² GREEN AGE biophilic floor (Osaka thinned-cedar pegless
//     timber 櫓 ceiling lattice, unfired plaster columns, reclaimed pine rest
//     lounge, LOEWE ReCraft emerald-tile workshop, Prada, Miu Miu, The North Face,
//     SORA Patagonia, ADA LAB UMEDA aquascapes, Cosme Kitchen, Community Park,
//     GREEN AGE EDIT), North Menswear / Travel / Golf, South Living & Bedding,
//     East walk-in Kanmi Koyori wagashi tea house, and SE 2026-04 permanent
//     walk-in Contemporary Art Gallery.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

export const HANKYU_6F_Y = HANKYU_ALL_LEVELS.F6 // 22
export const HANKYU_7F_Y = HANKYU_ALL_LEVELS.F7 // 26
export const HANKYU_8F_Y = HANKYU_ALL_LEVELS.F8 // 29.5

export type HankyuMidHighFloorY = 22 | 26 | 29.5

export const HANKYU_MIDHIGH_FLOORS: readonly HankyuMidHighFloorY[] = [
  HANKYU_6F_Y,
  HANKYU_7F_Y,
  HANKYU_8F_Y,
] as const

export const HANKYU_MIDHIGH_CEIL_BY_Y: Readonly<
  Record<
    HankyuMidHighFloorY,
    {
      readonly ceilY: number
      readonly localCeilY: number
      readonly topY: number
      readonly cameraClear: number
      readonly maxShopH: number
    }
  >
> = {
  22: {
    ceilY: HANKYU_CEIL_SPECS.F6.ceilY,
    localCeilY: HANKYU_CEIL_SPECS.F6.localCeilY,
    topY: HANKYU_CEIL_SPECS.F6.topY,
    cameraClear: HANKYU_CEIL_SPECS.F6.cameraClear,
    maxShopH: HANKYU_CEIL_SPECS.F6.maxShopH,
  },
  26: {
    ceilY: HANKYU_CEIL_SPECS.F7.ceilY,
    localCeilY: HANKYU_CEIL_SPECS.F7.localCeilY,
    topY: HANKYU_CEIL_SPECS.F7.topY,
    cameraClear: HANKYU_CEIL_SPECS.F7.cameraClear,
    maxShopH: HANKYU_CEIL_SPECS.F7.maxShopH,
  },
  29.5: {
    ceilY: HANKYU_CEIL_SPECS.F8.ceilY,
    localCeilY: HANKYU_CEIL_SPECS.F8.localCeilY,
    topY: HANKYU_CEIL_SPECS.F8.topY,
    cameraClear: HANKYU_CEIL_SPECS.F8.cameraClear,
    maxShopH: HANKYU_CEIL_SPECS.F8.maxShopH,
  },
}

// Exact alignment along north sloped outer edge V0 [-69, 38] -> V14 [1, -7.2]
const NORTH_EDGE_DU = 70.0
const NORTH_EDGE_DV = -45.2
const NORTH_EDGE_LEN = Math.hypot(NORTH_EDGE_DU, NORTH_EDGE_DV)
const NORTH_TX = NORTH_EDGE_DU / NORTH_EDGE_LEN // +0.84008
const NORTH_TZ = NORTH_EDGE_DV / NORTH_EDGE_LEN // -0.54245
const NORTH_NX = -NORTH_TZ // +0.54245 (inward into floor)
const NORTH_NZ = NORTH_TX // +0.84008 (inward into floor)

export const HANKYU_NORTH_ANGLE = Math.atan2(-NORTH_EDGE_DV, NORTH_EDGE_DU) // +0.57343 rad

export function hankyuNorthRowUV(s: number, inward: number): readonly [u: number, v: number] {
  return [
    -69.0 + s * NORTH_TX + inward * NORTH_NX,
    38.0 + s * NORTH_TZ + inward * NORTH_NZ,
  ]
}

export type HankyuMidHighShopStyle =
  | 'luxuryStone'
  | 'luxuryDark'
  | 'hermes'
  | 'rolex'
  | 'jewelry'
  | 'watch'
  | 'concierge'
  | 'ducasseBar'
  | 'ducasseShelf'
  | 'ducassePillar'
  | 'ladiesIvory'
  | 'lingerieBlush'
  | 'tableware'
  | 'baccarat'
  | 'meissenWall'
  | 'meissenCounter'
  | 'comfortQMonolith'
  | 'comfortQDisplay'
  | 'leica'
  | 'bangOlufsen'
  | 'fineArt'
  | 'greenAgeEdit'
  | 'greenAgeBotanical'
  | 'loeweRecraft'
  | 'adaLab'
  | 'pradaGreen'
  | 'outdoorCedar'
  | 'communityScreen'
  | 'reclaimedPineWall'
  | 'mensNavy'
  | 'golfSage'
  | 'beddingLinen'
  | 'kanmiWall'
  | 'kanmiCounter'
  | 'artGalleryWall'
  | 'restroom'

export type HankyuMidHighShopSpec = {
  readonly id: string
  readonly y: HankyuMidHighFloorY
  readonly title: string
  readonly jp: string
  readonly sub: string
  readonly style: HankyuMidHighShopStyle
  /** Center in hankyuSite (arcade) local UV coordinates. */
  readonly u: number
  readonly v: number
  /** Width along local +X (storefront span when yaw=0), depth along local +Z. */
  readonly w: number
  readonly d: number
  /** Rotation in hankyuSite local frame (0 -> front faces +v south; pi -> -v north; +pi/2 -> +u east; -pi/2 -> -u west). */
  readonly yaw: number
  readonly h: number
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly fasciaSub?: string
  readonly accent?: string
  readonly lowIsland?: boolean
  readonly noFascia?: boolean
  readonly staffed?: boolean
  readonly staffRole?: 'retail' | 'food'
  /** Optional custom panel id in OscSignAtlas instead of standard fascia. */
  readonly heroPanelId?: string
}

export type HankyuMidHighTableSpec = {
  readonly id: string
  readonly y: HankyuMidHighFloorY
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly yaw: number
  readonly style: 'ducasseRound' | 'meissenTea' | 'kanmiTea' | 'comfortQDining'
  readonly seats: number
  readonly seatSide: 'both' | 'front' | 'back'
}

export type HankyuMidHighBenchSpec = {
  readonly id: string
  readonly y: HankyuMidHighFloorY
  readonly u: number
  readonly v: number
  readonly length: number
  readonly depth: number
  /** Seated gaze direction in hankyuSite local frame (0 = +v south). */
  readonly yaw: number
  readonly seats: number
  readonly style: 'luxuryStone' | 'comfortQSofa' | 'greenAgeRound' | 'greenAgeCube' | 'galleryBench'
}

export type HankyuMidHighPortalSpec = {
  readonly id: string
  readonly y: HankyuMidHighFloorY
  readonly u: number
  readonly v: number
  readonly span: number
  readonly yaw: number
  readonly style: 'yanagiharaStone' | 'ducassePortal' | 'meissenPortal' | 'artGalleryPortal'
  readonly title: string
  readonly sub: string
  /** If true, registers two flanking pier collision blocks at +/- (span/2 - pierW/2). */
  readonly piers?: boolean
  readonly pierW?: number
  readonly pierD?: number
}

export type HankyuMidHighStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

// ============================================================================
// 1. Floorplan Registration: 3 Slabs, ALL 11 Escalators, 13 Columns/Floor
// ============================================================================

export const hankyuMidHighPlan = floorplan()
const g = hankyuMidHighPlan.at(hankyuSite)

export const hankyuMidHighSeats: Seat[] = []
const shopsList: HankyuMidHighShopSpec[] = []
const tablesList: HankyuMidHighTableSpec[] = []
const benchesList: HankyuMidHighBenchSpec[] = []
const portalsList: HankyuMidHighPortalSpec[] = []
const staffList: HankyuMidHighStaffSpec[] = []
const meetingList: Spawn[] = []

// 1a. Full 15-vertex floor slabs on 6F (y=22), 7F (y=26), 8F (y=29.5)
for (const y of HANKYU_MIDHIGH_FLOORS) {
  g.polygon(y, hankyuUpperOutlineUV as Point[], 'gallery')
}

// 1b. Register ALL 11 paired escalators from HANKYU_MIDHIGH_RAMPS (5F->6F->7F->8F->9F)
export const hankyuMidHighRamps: Ramp[] = []
for (const r of HANKYU_MIDHIGH_RAMPS) {
  const flight = g.stairs(
    r.fromY,
    r.fromUV[0],
    r.fromUV[1],
    r.toUV[0],
    r.toUV[1],
    r.w,
    'pair',
    r.toY - r.fromY,
  )
  hankyuMidHighRamps.push(flight)
}

// 1c. Register collision blocks for all 13 structural columns in HANKYU_MID_COLUMNS_UV on 6F/7F/8F
export const HANKYU_MIDHIGH_COL_SIZE = 0.88

// Floor directory monolith flanking east threshold of JR Lift Lobby (strictly outside HANKYU_LIFT_CLEAR_9F u <= -41.2)
export const HANKYU_MIDHIGH_DIR_UV = { u: -39.6, v: 57.6, w: 0.44, d: 1.24 } as const

for (const y of HANKYU_MIDHIGH_FLOORS) {
  const ceilH = HANKYU_MIDHIGH_CEIL_BY_Y[y].localCeilY
  for (const [cu, cv] of HANKYU_MID_COLUMNS_UV) {
    g.block(y, cu, cv, HANKYU_MIDHIGH_COL_SIZE, HANKYU_MIDHIGH_COL_SIZE, 0, ceilH - 0.04)
  }
  g.block(
    y,
    HANKYU_MIDHIGH_DIR_UV.u,
    HANKYU_MIDHIGH_DIR_UV.v,
    HANKYU_MIDHIGH_DIR_UV.w,
    HANKYU_MIDHIGH_DIR_UV.d,
    0,
    2.08,
  )
}

// ============================================================================
// 2. Geometry & Builder Helpers
// ============================================================================

function spawnUV(y: HankyuMidHighFloorY, u: number, v: number, localYaw: number): Spawn {
  const [x, z] = hankyuLocal(u, v)
  return { x, y, z, yaw: hankyuSite.yaw + localYaw }
}

function arrivalUV(y: HankyuMidHighFloorY, u: number, v: number, w: number, d: number, localYaw = 0): Rect[] {
  const [x, z] = hankyuLocal(u, v)
  return [orientedRect(y, x, z, w, d, hankyuSite.yaw + localYaw)]
}

type AxisShopInput = {
  readonly id: string
  readonly y: HankyuMidHighFloorY
  readonly title: string
  readonly jp: string
  readonly sub: string
  readonly style: HankyuMidHighShopStyle
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
  /** Storefront primary facing direction in hankyuSite UV frame. */
  readonly front: '+v' | '-v' | '+u' | '-u'
  readonly h: number
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly fasciaSub?: string
  readonly accent?: string
  readonly lowIsland?: boolean
  readonly noFascia?: boolean
  readonly staffed?: boolean
  readonly staffRole?: 'retail' | 'food'
  readonly heroPanelId?: string
}

function addAxisShop(s: AxisShopInput) {
  const cu = (s.u0 + s.u1) * 0.5
  const cv = (s.v0 + s.v1) * 0.5
  const su = s.u1 - s.u0
  const sv = s.v1 - s.v0
  let yaw = 0
  let w = su
  let d = sv
  if (s.front === '+v') {
    yaw = 0
    w = su
    d = sv
  } else if (s.front === '-v') {
    yaw = pi
    w = su
    d = sv
  } else if (s.front === '+u') {
    yaw = halfPi
    w = sv
    d = su
  } else {
    yaw = -halfPi
    w = sv
    d = su
  }
  const spec: HankyuMidHighShopSpec = {
    id: s.id,
    y: s.y,
    title: s.title,
    jp: s.jp,
    sub: s.sub,
    style: s.style,
    u: cu,
    v: cv,
    w,
    d,
    yaw,
    h: s.h,
    fasciaBg: s.fasciaBg,
    fasciaFg: s.fasciaFg,
    fasciaSub: s.fasciaSub,
    accent: s.accent,
    lowIsland: s.lowIsland,
    noFascia: s.noFascia,
    staffed: s.staffed,
    staffRole: s.staffRole,
    heroPanelId: s.heroPanelId,
  }
  shopsList.push(spec)
  g.block(s.y, cu, cv, w, d, yaw, s.h)

  if (s.staffed) {
    const [suPos, svPos] = localPoint(cu, cv, yaw, 0, d * 0.5 - 0.62)
    staffList.push({
      ...spawnUV(s.y, suPos, svPos, yaw),
      role: s.staffRole ?? 'retail',
    })
  }
}

type NorthShopInput = {
  readonly id: string
  readonly y: HankyuMidHighFloorY
  readonly title: string
  readonly jp: string
  readonly sub: string
  readonly style: HankyuMidHighShopStyle
  readonly s0: number
  readonly s1: number
  readonly inward0: number
  readonly inward1: number
  readonly h: number
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly fasciaSub?: string
  readonly accent?: string
  readonly staffed?: boolean
  readonly staffRole?: 'retail' | 'food'
}

function addNorthShop(s: NorthShopInput) {
  const [cu, cv] = hankyuNorthRowUV((s.s0 + s.s1) * 0.5, (s.inward0 + s.inward1) * 0.5)
  const w = s.s1 - s.s0
  const d = s.inward1 - s.inward0
  const yaw = HANKYU_NORTH_ANGLE
  const spec: HankyuMidHighShopSpec = {
    id: s.id,
    y: s.y,
    title: s.title,
    jp: s.jp,
    sub: s.sub,
    style: s.style,
    u: cu,
    v: cv,
    w,
    d,
    yaw,
    h: s.h,
    fasciaBg: s.fasciaBg,
    fasciaFg: s.fasciaFg,
    fasciaSub: s.fasciaSub,
    accent: s.accent,
    staffed: s.staffed,
    staffRole: s.staffRole,
  }
  shopsList.push(spec)
  g.block(s.y, cu, cv, w, d, yaw, s.h)

  if (s.staffed) {
    const [suPos, svPos] = localPoint(cu, cv, yaw, 0, d * 0.5 - 0.62)
    staffList.push({
      ...spawnUV(s.y, suPos, svPos, yaw),
      role: s.staffRole ?? 'retail',
    })
  }
}

function addTableWithSeats(spec: HankyuMidHighTableSpec) {
  tablesList.push(spec)
  const extraFront = spec.seatSide === 'both' || spec.seatSide === 'front' ? 0.54 : 0
  const extraBack = spec.seatSide === 'both' || spec.seatSide === 'back' ? 0.54 : 0
  const colD = spec.d + extraFront + extraBack
  const colOffV = (extraFront - extraBack) * 0.5
  const [cu, cv] = localPoint(spec.u, spec.v, spec.yaw, 0, colOffV)
  g.block(spec.y, cu, cv, spec.w + 0.06, colD, spec.yaw, 0.9)

  const [wx, wz] = hankyuLocal(spec.u, spec.v)
  const site: Site = { x: wx, z: wz, yaw: hankyuSite.yaw + spec.yaw }
  const seatSides: readonly (1 | -1)[] =
    spec.seatSide === 'both' ? [1, -1] : spec.seatSide === 'front' ? [1] : [-1]
  const perSide = Math.max(1, Math.floor(spec.seats / seatSides.length))
  const usable = Math.max(0.36, spec.w - 0.6)
  const pitch = perSide > 1 ? usable / (perSide - 1) : 0
  const seatV = spec.d * 0.5 + 0.24
  const standV = spec.d * 0.5 + 0.98

  let idx = 0
  for (const side of seatSides) {
    for (let i = 0; i < perSide; i++) {
      const lu = perSide > 1 ? -usable * 0.5 + i * pitch : 0
      const gazeYaw = side === 1 ? pi : 0
      hankyuMidHighSeats.push(
        chair(site, `${spec.id}:s${idx++}`, spec.y, lu, side * seatV, gazeYaw, 0.46, lu, side * standV),
      )
    }
  }
}

function addBenchWithSeats(spec: HankyuMidHighBenchSpec) {
  benchesList.push(spec)
  const colH = spec.style === 'comfortQSofa' ? 0.88 : 0.52
  g.block(spec.y, spec.u, spec.v, spec.length, spec.depth, spec.yaw, colH)

  const [wx, wz] = hankyuLocal(spec.u, spec.v)
  const site: Site = { x: wx, z: wz, yaw: hankyuSite.yaw + spec.yaw }
  const usable = Math.max(0.42, spec.length - 0.72)
  const pitch = spec.seats > 1 ? usable / (spec.seats - 1) : 0
  const seatV = spec.depth * 0.14
  const standV = spec.depth * 0.5 + 0.66
  for (let i = 0; i < spec.seats; i++) {
    const lu = spec.seats > 1 ? -usable * 0.5 + i * pitch : 0
    hankyuMidHighSeats.push(chair(site, `${spec.id}:b${i}`, spec.y, lu, seatV, 0, 0.46, lu, standV))
  }
}

function addPortal(spec: HankyuMidHighPortalSpec) {
  portalsList.push(spec)
  if (spec.piers) {
    const pw = spec.pierW ?? 0.56
    const pd = spec.pierD ?? 0.48
    const ceilH = HANKYU_MIDHIGH_CEIL_BY_Y[spec.y].maxShopH
    for (const side of [-1, 1] as const) {
      const [pu, pv] = localPoint(spec.u, spec.v, spec.yaw, side * (spec.span * 0.5 - pw * 0.5), 0)
      g.block(spec.y, pu, pv, pw, pd, spec.yaw, ceilH)
    }
  }
}

// ============================================================================
// 3. FLOOR 6F (y = 22, ceilY = 25.40, maxShopH = 3.28) — HANKYU LUXURY
//    2026-03 Teruhiro Yanagihara Stone Portals · Hermès · Watch & Jewelry
//    Galleries · 6F Concierge · Fashion/Watch Lounge · Alain Ducasse Salon
// ============================================================================

const H6 = 3.22

// --- 3a. Teruhiro Yanagihara Signature Honed-Limestone Stone Portals (石のゲート) ---
addPortal({
  id: 'hk6f-portal-jr',
  y: HANKYU_6F_Y,
  u: -39.5,
  v: 61.6,
  span: 4.8,
  yaw: halfPi,
  style: 'yanagiharaStone',
  title: 'HANKYU LUXURY',
  sub: 'INTERNATIONAL BOUTIQUES · JEWELRY · WATCH GALLERY',
  piers: true,
  pierW: 0.56,
  pierD: 0.52,
})

addPortal({
  id: 'hk6f-portal-watch',
  y: HANKYU_6F_Y,
  u: -9.5,
  v: 95.8,
  span: 6.4,
  yaw: 0,
  style: 'yanagiharaStone',
  title: 'WATCH GALLERY · HERMÈS',
  sub: 'ROLEX · OMEGA · IWC · BREGUET · GRAND SEIKO',
  piers: true,
  pierW: 0.56,
  pierD: 0.52,
})

addPortal({
  id: 'hk6f-portal-ducasse',
  y: HANKYU_6F_Y,
  u: -47.4,
  v: 50.2,
  span: 3.4,
  yaw: halfPi,
  style: 'ducassePortal',
  title: 'ALAIN DUCASSE',
  sub: 'SALON DES MANUFACTURES PARIS',
  piers: false,
})

// --- 3b. NW Walk-In Alain Ducasse Salon des Manufactures Paris (2026-04-25) ---
addAxisShop({
  id: 'hk6f-ducasse-bar',
  y: HANKYU_6F_Y,
  title: 'ALAIN DUCASSE',
  jp: 'アラン・デュカス・サロン・デ・マニュファクチュール・パリ',
  sub: 'SALON DES MANUFACTURES PARIS',
  style: 'ducasseBar',
  u0: -63.0,
  u1: -59.6,
  v0: 43.2,
  v1: 53.0,
  front: '+u',
  h: H6,
  fasciaBg: '#232426',
  fasciaFg: '#a8dcf4',
  fasciaSub: '#e2d8c8',
  accent: '#b49464',
  staffed: true,
  staffRole: 'food',
  heroPanelId: 'hk6f-ducasse-hero-sign',
})

addAxisShop({
  id: 'hk6f-ducasse-boutique',
  y: HANKYU_6F_Y,
  title: 'LE CHOCOLAT ALAIN DUCASSE',
  jp: 'ル・ショコラ・アラン・デュカス',
  sub: 'PARIS MANUFACTURE · CACAO BOUTIQUE',
  style: 'ducasseShelf',
  u0: -58.8,
  u1: -51.4,
  v0: 41.8,
  v1: 43.5,
  front: '+v',
  h: H6,
  fasciaBg: '#1f2022',
  fasciaFg: '#f4ece0',
  fasciaSub: '#c8ae82',
  accent: '#c29c64',
})

addAxisShop({
  id: 'hk6f-ducasse-pillar',
  y: HANKYU_6F_Y,
  title: 'ALAIN DUCASSE CHOCOLAT',
  jp: 'アラン・デュカス 鏡面立柱',
  sub: 'NOUS TORRÉFIONS NOTRE CHOCOLAT',
  style: 'ducassePillar',
  u0: -48.2,
  u1: -46.6,
  v0: 45.2,
  v1: 46.8,
  front: '+v',
  h: H6,
  fasciaBg: '#262422',
  fasciaFg: '#ffffff',
  noFascia: true,
  heroPanelId: 'hk6f-ducasse-mirror-col',
})

// Walk-in walnut round salon tables inside Alain Ducasse (6 seats)
addTableWithSeats({
  id: 'hk6f-ducasse-t1',
  y: HANKYU_6F_Y,
  u: -56.4,
  v: 46.6,
  w: 0.96,
  d: 0.96,
  yaw: 0,
  style: 'ducasseRound',
  seats: 2,
  seatSide: 'both',
})
addTableWithSeats({
  id: 'hk6f-ducasse-t2',
  y: HANKYU_6F_Y,
  u: -56.4,
  v: 50.8,
  w: 0.96,
  d: 0.96,
  yaw: 0,
  style: 'ducasseRound',
  seats: 2,
  seatSide: 'both',
})
addTableWithSeats({
  id: 'hk6f-ducasse-t3',
  y: HANKYU_6F_Y,
  u: -52.4,
  v: 48.6,
  w: 0.96,
  d: 0.96,
  yaw: halfPi,
  style: 'ducasseRound',
  seats: 2,
  seatSide: 'both',
})

// --- 3c. North Diagonal Luxury Flagships & Chanel Fine Jewelry ---
addNorthShop({
  id: 'hk6f-chanel',
  y: HANKYU_6F_Y,
  title: 'CHANEL',
  jp: 'シャネル',
  sub: 'HAUTE FASHION · BOUTIQUE',
  style: 'luxuryDark',
  s0: 11.0,
  s1: 38.0,
  inward0: 1.0,
  inward1: 7.0,
  h: H6,
  fasciaBg: '#161618',
  fasciaFg: '#ffffff',
  fasciaSub: '#dcd4c6',
  accent: '#d4b882',
  staffed: true,
})

addNorthShop({
  id: 'hk6f-louis-vuitton',
  y: HANKYU_6F_Y,
  title: 'LOUIS VUITTON',
  jp: 'ルイ・ヴィトン',
  sub: 'MAISON OSAKA UMEDA · TRUNKS & FASHION',
  style: 'luxuryStone',
  s0: 52.0,
  s1: 74.0,
  inward0: 1.0,
  inward1: 7.0,
  h: H6,
  fasciaBg: '#2e241c',
  fasciaFg: '#faf3e6',
  fasciaSub: '#dec28c',
  accent: '#c8a260',
  staffed: true,
})

addAxisShop({
  id: 'hk6f-lv-east',
  y: HANKYU_6F_Y,
  title: 'LOUIS VUITTON SALON',
  jp: 'ルイ・ヴィトン サロン',
  sub: 'LEATHER GOODS & FINE JEWELRY',
  style: 'luxuryStone',
  u0: 0.8,
  u1: 6.0,
  v0: 4.5,
  v1: 16.5,
  front: '-u',
  h: H6,
  fasciaBg: '#2e241c',
  fasciaFg: '#faf3e6',
  fasciaSub: '#dec28c',
  accent: '#c8a260',
})

addAxisShop({
  id: 'hk6f-chanel-fine-jewelry',
  y: HANKYU_6F_Y,
  title: 'CHANEL FINE JEWELRY',
  jp: 'シャネル ファイン ジュエリー',
  sub: 'HIGH JEWELRY & WATCHES',
  style: 'jewelry',
  u0: -44.6,
  u1: -36.8,
  v0: 36.2,
  v1: 43.2,
  front: '+v',
  h: H6,
  fasciaBg: '#1b1a1c',
  fasciaFg: '#ffffff',
  fasciaSub: '#e2cba0',
  accent: '#d6b77e',
})

addAxisShop({
  id: 'hk6f-chaumet',
  y: HANKYU_6F_Y,
  title: 'CHAUMET',
  jp: 'ショーメ',
  sub: 'PLACE VENDÔME PARIS · HIGH JEWELRY',
  style: 'jewelry',
  u0: -26.0,
  u1: -20.2,
  v0: 21.5,
  v1: 27.5,
  front: '+v',
  h: H6,
  fasciaBg: '#142a56',
  fasciaFg: '#ffffff',
  fasciaSub: '#c8d6f0',
  accent: '#d4b880',
})

// --- 3d. North-Central Jewelry Gallery (Mikimoto, Boucheron, Chopard, Pomellato, Fred, Tasaki, Vacheron) ---
addAxisShop({
  id: 'hk6f-mikimoto',
  y: HANKYU_6F_Y,
  title: 'MIKIMOTO',
  jp: 'ミキモト',
  sub: 'FINE PEARLS & HIGH JEWELRY',
  style: 'jewelry',
  u0: -33.2,
  u1: -24.2,
  v0: 36.5,
  v1: 42.2,
  front: '+u',
  h: H6,
  fasciaBg: '#272c38',
  fasciaFg: '#faf6ee',
  fasciaSub: '#d8ccb4',
  accent: '#c8b080',
  staffed: true,
})

addAxisShop({
  id: 'hk6f-pomellato-chopard',
  y: HANKYU_6F_Y,
  title: 'POMELLATO · DAMIANI · CHOPARD',
  jp: 'ポメラート・ダミアーニ・ショパール',
  sub: 'JEWELRY GALLERY',
  style: 'jewelry',
  u0: -33.2,
  u1: -24.2,
  v0: 45.2,
  v1: 57.5,
  front: '+u',
  h: H6,
  fasciaBg: '#3b2b28',
  fasciaFg: '#fbf5ec',
  fasciaSub: '#e2c5a6',
  accent: '#d0a874',
})

addAxisShop({
  id: 'hk6f-boucheron-messika',
  y: HANKYU_6F_Y,
  title: 'BOUCHERON · MESSIKA',
  jp: 'ブシュロン・メシカ',
  sub: 'PARIS HIGH JEWELRY GALLERY',
  style: 'jewelry',
  u0: -15.8,
  u1: -10.6,
  v0: 36.5,
  v1: 52.0,
  front: '-u',
  h: H6,
  fasciaBg: '#2e3a32',
  fasciaFg: '#faf6ee',
  fasciaSub: '#d4c9a8',
  accent: '#c8b078',
  staffed: true,
})

addAxisShop({
  id: 'hk6f-fred-tasaki',
  y: HANKYU_6F_Y,
  title: 'FRED · TASAKI',
  jp: 'フレッド・タサキ',
  sub: 'CONCOURSE JEWELRY GALLERY',
  style: 'jewelry',
  u0: 2.0,
  u1: 6.2,
  v0: 23.0,
  v1: 37.5,
  front: '-u',
  h: H6,
  fasciaBg: '#1d2d44',
  fasciaFg: '#ffffff',
  fasciaSub: '#c8d6e8',
  accent: '#d0b680',
})

addAxisShop({
  id: 'hk6f-vacheron',
  y: HANKYU_6F_Y,
  title: 'VACHERON CONSTANTIN',
  jp: 'ヴァシュロン・コンスタンタン',
  sub: 'GENÈVE HAUTE HORLOGERIE',
  style: 'watch',
  u0: 2.0,
  u1: 6.2,
  v0: 40.5,
  v1: 53.5,
  front: '-u',
  h: H6,
  fasciaBg: '#29221d',
  fasciaFg: '#faf4e8',
  fasciaSub: '#d8be8c',
  accent: '#c49d5a',
})

// --- 3e. Mid-West Dior & Mid-Central Piaget / Bottega Veneta / Concierge / Cartier / Omega ---
addAxisShop({
  id: 'hk6f-dior',
  y: HANKYU_6F_Y,
  title: 'DIOR',
  jp: 'ディオール',
  sub: 'COUTURE · ACCESSORIES · LE SALON',
  style: 'luxuryStone',
  u0: -53.2,
  u1: -42.2,
  v0: 68.0,
  v1: 79.5,
  front: '+u',
  h: H6,
  fasciaBg: '#f2ece2',
  fasciaFg: '#22201e',
  fasciaSub: '#786e62',
  accent: '#bfa67a',
  staffed: true,
})

addAxisShop({
  id: 'hk6f-dior-schiaparelli',
  y: HANKYU_6F_Y,
  title: 'DIOR BEAUTY · SCHIAPARELLI',
  jp: 'ディオール ビューティー・スキャパレリ',
  sub: 'LE SALON & HAUTE COUTURE',
  style: 'luxuryStone',
  u0: -49.6,
  u1: -41.5,
  v0: 82.0,
  v1: 93.0,
  front: '+u',
  h: H6,
  fasciaBg: '#ede6da',
  fasciaFg: '#26221e',
  fasciaSub: '#7c7062',
  accent: '#c4a668',
})

addAxisShop({
  id: 'hk6f-piaget-buccellati',
  y: HANKYU_6F_Y,
  title: 'PIAGET · BUCCELLATI',
  jp: 'ピアジェ・ブチェラッティ',
  sub: 'HIGH JEWELRY & ULTRA-THIN WATCHES',
  style: 'jewelry',
  u0: -33.2,
  u1: -21.5,
  v0: 63.0,
  v1: 69.5,
  front: '+v',
  h: H6,
  fasciaBg: '#1c2d48',
  fasciaFg: '#ffffff',
  fasciaSub: '#d2c298',
  accent: '#cfa866',
})

addAxisShop({
  id: 'hk6f-bottega-veneta',
  y: HANKYU_6F_Y,
  title: 'BOTTEGA VENETA',
  jp: 'ボッテガ・ヴェネタ',
  sub: 'MILANO LEATHER CRAFT · READY-TO-WEAR',
  style: 'luxuryStone',
  u0: -33.2,
  u1: -21.5,
  v0: 73.5,
  v1: 86.0,
  front: '+u',
  h: H6,
  fasciaBg: '#27382b',
  fasciaFg: '#f8f4ec',
  fasciaSub: '#c4d2c0',
  accent: '#b49a6c',
  staffed: true,
})

addAxisShop({
  id: 'hk6f-concierge',
  y: HANKYU_6F_Y,
  title: '6F CONCIERGE COUNTER',
  jp: '6F コンシェルジュカウンター',
  sub: 'PERSONAL SHOPPING · MULTILINGUAL ATTENDANT',
  style: 'concierge',
  u0: -14.2,
  u1: -7.2,
  v0: 58.2,
  v1: 65.2,
  front: '+v',
  h: 2.86,
  fasciaBg: '#e4dac9',
  fasciaFg: '#28231d',
  fasciaSub: '#6a5e4e',
  accent: '#a88a5a',
  lowIsland: true,
  staffed: true,
})

addAxisShop({
  id: 'hk6f-fashion-lounge',
  y: HANKYU_6F_Y,
  title: 'ROGER VIVIER · FASHION LOUNGE',
  jp: 'ロジェ ヴィヴィエ・ファッションラウンジ',
  sub: 'HANKYU LUXURY PRIVATE SALON',
  style: 'luxuryStone',
  u0: -15.8,
  u1: -8.6,
  v0: 70.0,
  v1: 84.5,
  front: '+v',
  h: H6,
  fasciaBg: '#e8dfd0',
  fasciaFg: '#26211c',
  fasciaSub: '#7a6c5a',
  accent: '#b99c6b',
})

// Walkable Fashion Lounge Seating Bench facing south toward the grand stone gallery
addBenchWithSeats({
  id: 'hk6f-fashion-lounge-bench',
  y: HANKYU_6F_Y,
  u: -12.2,
  v: 87.0,
  length: 3.8,
  depth: 0.92,
  yaw: 0,
  seats: 3,
  style: 'luxuryStone',
})

addAxisShop({
  id: 'hk6f-cartier',
  y: HANKYU_6F_Y,
  title: 'CARTIER',
  jp: 'カルティエ',
  sub: 'HIGH JEWELRY & HORLOGERIE PARIS',
  style: 'luxuryStone',
  u0: 1.2,
  u1: 6.2,
  v0: 58.2,
  v1: 76.5,
  front: '-u',
  h: H6,
  fasciaBg: '#7a1922',
  fasciaFg: '#faf4e8',
  fasciaSub: '#e8ce9c',
  accent: '#d6b472',
  staffed: true,
})

addAxisShop({
  id: 'hk6f-omega',
  y: HANKYU_6F_Y,
  title: 'OMEGA',
  jp: 'オメガ',
  sub: 'SWISS WATCHMAKING SINCE 1848',
  style: 'watch',
  u0: -5.8,
  u1: -0.6,
  v0: 72.0,
  v1: 87.5,
  front: '-u',
  h: H6,
  fasciaBg: '#8c1a20',
  fasciaFg: '#ffffff',
  fasciaSub: '#f0d4b8',
  accent: '#d8b470',
})

// --- 3f. South-Central Watch Gallery, Watch Lounge & Goyard ---
addAxisShop({
  id: 'hk6f-grand-seiko',
  y: HANKYU_6F_Y,
  title: 'GRAND SEIKO · BREITLING · TUDOR',
  jp: 'グランドセイコー・ブライトリング・チューダー',
  sub: 'WATCH GALLERY WEST',
  style: 'watch',
  u0: -21.6,
  u1: -17.4,
  v0: 105.5,
  v1: 117.5,
  front: '+u',
  h: H6,
  fasciaBg: '#172236',
  fasciaFg: '#ffffff',
  fasciaSub: '#c8d2e2',
  accent: '#c8aa6e',
  staffed: true,
})

addAxisShop({
  id: 'hk6f-tag-zenith',
  y: HANKYU_6F_Y,
  title: 'TAG HEUER · ZENITH · BLANCPAIN',
  jp: 'タグ・ホイヤー・ゼニス・ブランパン',
  sub: 'WATCH GALLERY & MAINTENANCE',
  style: 'watch',
  u0: -13.0,
  u1: -6.0,
  v0: 106.5,
  v1: 119.5,
  front: '+u',
  h: H6,
  fasciaBg: '#1e2128',
  fasciaFg: '#ffffff',
  fasciaSub: '#ced4de',
  accent: '#c4a262',
})

// Watch Lounge seating bench right north of TAG Heuer / Watch Lounge
addBenchWithSeats({
  id: 'hk6f-watch-lounge-bench',
  y: HANKYU_6F_Y,
  u: -9.5,
  v: 103.6,
  length: 3.4,
  depth: 0.92,
  yaw: pi,
  seats: 2,
  style: 'luxuryStone',
})

addAxisShop({
  id: 'hk6f-iwc-breguet',
  y: HANKYU_6F_Y,
  title: 'IWC · JAEGER-LECOULTRE · BREGUET',
  jp: 'IWC・ジャガー・ルクルト・ブレゲ',
  sub: 'SWISS HAUTE HORLOGERIE SALON',
  style: 'watch',
  u0: -2.4,
  u1: 5.4,
  v0: 104.0,
  v1: 121.0,
  front: '-u',
  h: H6,
  fasciaBg: '#231e1a',
  fasciaFg: '#faf4e8',
  fasciaSub: '#d8be92',
  accent: '#caa262',
  staffed: true,
})

addAxisShop({
  id: 'hk6f-goyard',
  y: HANKYU_6F_Y,
  title: 'GOYARD',
  jp: 'ゴヤール',
  sub: 'MALLETIER PARIS DEPUIS 1853',
  style: 'luxuryDark',
  u0: -20.5,
  u1: -6.5,
  v0: 136.5,
  v1: 143.2,
  front: '-v',
  h: H6,
  fasciaBg: '#1a3829',
  fasciaFg: '#faf4e4',
  fasciaSub: '#d6be86',
  accent: '#c8a258',
})

// --- 3g. Grand SE Wing: ROLEX & HERMÈS Flagship + Luxury Bench + Restrooms ---
addAxisShop({
  id: 'hk6f-rolex',
  y: HANKYU_6F_Y,
  title: 'ROLEX',
  jp: 'ロレックス',
  sub: 'OFFICIAL ROLEX BOUTIQUE OSAKA',
  style: 'rolex',
  u0: 10.0,
  u1: 31.5,
  v0: 95.6,
  v1: 101.8,
  front: '+v',
  h: H6,
  fasciaBg: '#0c5234',
  fasciaFg: '#f2d892',
  fasciaSub: '#dce8df',
  accent: '#d8b664',
  staffed: true,
})

addAxisShop({
  id: 'hk6f-hermes',
  y: HANKYU_6F_Y,
  title: 'HERMÈS',
  jp: 'エルメス',
  sub: 'PARIS · HANKYU UMEDA FLAGSHIP MAISON',
  style: 'hermes',
  u0: 21.5,
  u1: 36.2,
  v0: 108.5,
  v1: 133.0,
  front: '-u',
  h: H6,
  fasciaBg: '#e8dfd0',
  fasciaFg: '#32261c',
  fasciaSub: '#c86428',
  accent: '#d46a2a',
  staffed: true,
})

addBenchWithSeats({
  id: 'hk6f-hermes-plaza-bench',
  y: HANKYU_6F_Y,
  u: 13.6,
  v: 115.0,
  length: 3.8,
  depth: 0.96,
  yaw: halfPi,
  seats: 3,
  style: 'luxuryStone',
})

addAxisShop({
  id: 'hk6f-east-restroom',
  y: HANKYU_6F_Y,
  title: 'RESTROOMS',
  jp: '6F 東側お手洗い',
  sub: 'ACCESSIBLE · POWDER ROOM',
  style: 'restroom',
  u0: 38.0,
  u1: 42.4,
  v0: 95.8,
  v1: 103.5,
  front: '-u',
  h: H6,
  fasciaBg: '#463f38',
  fasciaFg: '#faf6ee',
  fasciaSub: '#d8ccb8',
  accent: '#bfa67a',
})

// ============================================================================
// 4. FLOOR 7F (y = 26, ceilY = 28.92, maxShopH = 2.82) — Premium Ladies,
//    Tableware & Living, Meissen Café & comfortQ Designer Furniture Gallery
// ============================================================================

const H7 = 2.76

// --- 4a. Classical Cream-and-Gold Entrance Portal for Meissen Café ---
addPortal({
  id: 'hk7f-portal-meissen',
  y: HANKYU_7F_Y,
  u: 12.2,
  v: 99.8,
  span: 4.8,
  yaw: -halfPi,
  style: 'meissenPortal',
  title: 'MEISSEN CAFÉ',
  sub: 'マイセン カフェ · PORCELAIN SALON',
  piers: true,
  pierW: 0.52,
  pierD: 0.44,
})

// --- 4b. North Diagonal Row: Premium Ladies & Maison de Lingerie ---
addNorthShop({
  id: 'hk7f-peserico-mackintosh',
  y: HANKYU_7F_Y,
  title: 'PESERICO · MACKINTOSH · PAUL STUART',
  jp: 'ペセリコ・マッキントッシュ・ポールスチュアート',
  sub: 'PREMIUM LADIES COLLECTION',
  style: 'ladiesIvory',
  s0: 10.5,
  s1: 32.5,
  inward0: 1.0,
  inward1: 6.8,
  h: H7,
  fasciaBg: '#efe9de',
  fasciaFg: '#2a2622',
  fasciaSub: '#7a7064',
  accent: '#bfa47a',
})

addNorthShop({
  id: 'hk7f-mizuiro-aquascutum',
  y: HANKYU_7F_Y,
  title: 'MIZUIRO IND · AQUASCUTUM',
  jp: 'ミズイロインド・アクアスキュータム',
  sub: 'ORDER & FASHION REFORM SALON',
  style: 'ladiesIvory',
  s0: 34.5,
  s1: 50.0,
  inward0: 1.0,
  inward1: 6.8,
  h: H7,
  fasciaBg: '#e8e2d6',
  fasciaFg: '#282522',
  fasciaSub: '#756c62',
  accent: '#a89678',
})

addNorthShop({
  id: 'hk7f-maison-lingerie',
  y: HANKYU_7F_Y,
  title: 'MAISON DE LINGERIE',
  jp: '婦人肌着「メゾン・ド・ランジェリー」',
  sub: 'FINE LINGERIE & PERSONAL FITTING SALON',
  style: 'lingerieBlush',
  s0: 52.0,
  s1: 73.0,
  inward0: 1.0,
  inward1: 6.8,
  h: H7,
  fasciaBg: '#f2e5e2',
  fasciaFg: '#4c3836',
  fasciaSub: '#8e6e68',
  accent: '#c89e92',
  staffed: true,
})

addAxisShop({
  id: 'hk7f-blamink-pucci',
  y: HANKYU_7F_Y,
  title: 'BLAMINK · PUCCI · EPOCA',
  jp: 'ブラミンク・プッチ・エポカ',
  sub: 'PREMIUM LADIES EAST',
  style: 'ladiesIvory',
  u0: 2.0,
  u1: 6.2,
  v0: 22.0,
  v1: 36.5,
  front: '-u',
  h: H7,
  fasciaBg: '#ebe4d8',
  fasciaFg: '#2b2622',
  fasciaSub: '#786d60',
  accent: '#bfa47a',
})

addAxisShop({
  id: 'hk7f-leonard-herno',
  y: HANKYU_7F_Y,
  title: 'LEONARD · HERNO',
  jp: 'レオナール・ヘルノ',
  sub: 'COUTURE PRINTS & OUTERWEAR',
  style: 'ladiesIvory',
  u0: 2.0,
  u1: 6.2,
  v0: 39.5,
  v1: 53.5,
  front: '-u',
  h: H7,
  fasciaBg: '#2e2b34',
  fasciaFg: '#faf6ee',
  fasciaSub: '#d8c8b0',
  accent: '#caa670',
})

// --- 4c. NW & Mid-West Premium Ladies ---
addAxisShop({
  id: 'hk7f-leilian-dressing',
  y: HANKYU_7F_Y,
  title: 'LEILIAN · THE DRESSING MAISON',
  jp: 'レリアン・ザ ドレッシング メゾン',
  sub: 'FORMAL & FASHION CONSULTING',
  style: 'ladiesIvory',
  u0: -62.2,
  u1: -52.5,
  v0: 42.0,
  v1: 53.5,
  front: '+u',
  h: H7,
  fasciaBg: '#ece6da',
  fasciaFg: '#2c2722',
  fasciaSub: '#756b5e',
  accent: '#b49a70',
  staffed: true,
})

addAxisShop({
  id: 'hk7f-ys-tao-ebure',
  y: HANKYU_7F_Y,
  title: "Y's · TAO · EBURE",
  jp: 'ワイズ・タオ・エブール',
  sub: 'DESIGNER PREMIUM LADIES',
  style: 'ladiesIvory',
  u0: -45.5,
  u1: -35.8,
  v0: 38.5,
  v1: 45.2,
  front: '+v',
  h: H7,
  fasciaBg: '#242528',
  fasciaFg: '#ffffff',
  fasciaSub: '#cfc9be',
  accent: '#b8a890',
})

addAxisShop({
  id: 'hk7f-maxmara-boss',
  y: HANKYU_7F_Y,
  title: 'WEEKEND MAX MARA · STRASBURGO · BOSS',
  jp: 'ウィークエンド マックスマーラ・ストラスブルゴ・ボス',
  sub: 'PREMIUM LADIES GALLERY',
  style: 'ladiesIvory',
  u0: -33.2,
  u1: -21.5,
  v0: 39.5,
  v1: 53.5,
  front: '+u',
  h: H7,
  fasciaBg: '#e8dfd0',
  fasciaFg: '#292420',
  fasciaSub: '#7c6e5c',
  accent: '#bfa476',
  staffed: true,
})

addAxisShop({
  id: 'hk7f-sybilla-event',
  y: HANKYU_7F_Y,
  title: 'SYBILLA · PREMIUM EVENT SPACE',
  jp: 'シビラ・プレミアムイベントスペース',
  sub: 'SEASONAL CURATED SHOWCASE',
  style: 'ladiesIvory',
  u0: -15.8,
  u1: -10.6,
  v0: 38.0,
  v1: 52.0,
  front: '-u',
  h: H7,
  fasciaBg: '#e6ded0',
  fasciaFg: '#322b24',
  fasciaSub: '#7d7264',
  accent: '#b89a66',
})

addAxisShop({
  id: 'hk7f-theory-issey',
  y: HANKYU_7F_Y,
  title: 'THEORY LUXE · PLEATS PLEASE ISSEY MIYAKE',
  jp: 'セオリーリュクス・プリーツ プリーズ イッセイ ミヤケ',
  sub: 'MODERN ARCHITECTURAL PLEATS',
  style: 'ladiesIvory',
  u0: -53.2,
  u1: -42.0,
  v0: 68.0,
  v1: 79.5,
  front: '+u',
  h: H7,
  fasciaBg: '#f4f1ea',
  fasciaFg: '#1f2022',
  fasciaSub: '#767470',
  accent: '#9ca2aa',
})

addAxisShop({
  id: 'hk7f-galerievie-45r',
  y: HANKYU_7F_Y,
  title: 'GALERIE VIE · 45R',
  jp: 'ギャラリー・ヴィー・45R',
  sub: 'NATURAL TEXTILES & INDIGO CRAFT',
  style: 'ladiesIvory',
  u0: -49.5,
  u1: -41.5,
  v0: 82.0,
  v1: 93.0,
  front: '+u',
  h: H7,
  fasciaBg: '#2e3c52',
  fasciaFg: '#f8f5ee',
  fasciaSub: '#c4d0e0',
  accent: '#c4a87a',
})

// --- 4d. Central Tableware, Crystal & Kitchen/Dining ---
addAxisShop({
  id: 'hk7f-le-creuset',
  y: HANKYU_7F_Y,
  title: 'LE CREUSET · BALMUDA',
  jp: 'ル・クルーゼ・バルミューダ',
  sub: 'KITCHEN & DINING STUDIO',
  style: 'tableware',
  u0: -33.2,
  u1: -21.5,
  v0: 62.5,
  v1: 72.5,
  front: '+u',
  h: H7,
  fasciaBg: '#c44b24',
  fasciaFg: '#fff8ee',
  fasciaSub: '#f6d8be',
  accent: '#e8a238',
  staffed: true,
})

addAxisShop({
  id: 'hk7f-arita-riedel',
  y: HANKYU_7F_Y,
  title: 'ARITA PORCELAIN · RIEDEL · SGHR',
  jp: 'アリタポーセリンラボ・リーデル・スガハラ',
  sub: 'JAPANESE CERAMICS & FINE GLASSWARE',
  style: 'tableware',
  u0: -33.2,
  u1: -21.5,
  v0: 76.0,
  v1: 86.5,
  front: '+u',
  h: H7,
  fasciaBg: '#2b323d',
  fasciaFg: '#faf6ee',
  fasciaSub: '#c8d2de',
  accent: '#c8a870',
})

addAxisShop({
  id: 'hk7f-royal-copenhagen',
  y: HANKYU_7F_Y,
  title: 'ROYAL COPENHAGEN · GINORI 1735',
  jp: 'ロイヤル コペンハーゲン・ジノリ1735',
  sub: 'FINE EUROPEAN PORCELAIN',
  style: 'tableware',
  u0: -14.5,
  u1: -5.8,
  v0: 62.0,
  v1: 73.2,
  front: '+u',
  h: H7,
  fasciaBg: '#1c3b6b',
  fasciaFg: '#ffffff',
  fasciaSub: '#cde0f8',
  accent: '#d4be8c',
  staffed: true,
})

addAxisShop({
  id: 'hk7f-wedgwood-christofle',
  y: HANKYU_7F_Y,
  title: 'WEDGWOOD · CHRISTOFLE · SWAROVSKI',
  jp: 'ウェッジウッド・クリストフル・スワロフスキー',
  sub: 'SILVERWARE & CRYSTAL TABLEWARE',
  style: 'tableware',
  u0: -14.5,
  u1: -5.8,
  v0: 76.5,
  v1: 87.8,
  front: '+u',
  h: H7,
  fasciaBg: '#3c5a6c',
  fasciaFg: '#faf6ee',
  fasciaSub: '#d2e2ec',
  accent: '#d8c290',
})

addAxisShop({
  id: 'hk7f-baccarat',
  y: HANKYU_7F_Y,
  title: 'BACCARAT · LLADRÓ · SAINT-LOUIS',
  jp: 'バカラ・リヤドロ・サンルイ',
  sub: 'FRENCH CRYSTAL GALLERY',
  style: 'baccarat',
  u0: -1.5,
  u1: 6.0,
  v0: 58.5,
  v1: 77.5,
  front: '-u',
  h: H7,
  fasciaBg: '#181719',
  fasciaFg: '#ffffff',
  fasciaSub: '#f0b8bc',
  accent: '#c81c28',
  staffed: true,
})

addAxisShop({
  id: 'hk7f-meissen-porcelain',
  y: HANKYU_7F_Y,
  title: 'MEISSEN · HEREND',
  jp: 'マイセン・ヘレンド',
  sub: 'ROYAL PORCELAIN MANUFACTORY',
  style: 'tableware',
  u0: -1.5,
  u1: 6.0,
  v0: 85.0,
  v1: 92.2,
  front: '-u',
  h: H7,
  fasciaBg: '#ece4d4',
  fasciaFg: '#28364e',
  fasciaSub: '#84745c',
  accent: '#bfa266',
})

// --- 4e. East-SE Walk-In Meissen Café (マイセン カフェ) ---
addAxisShop({
  id: 'hk7f-meissen-cafe-wall',
  y: HANKYU_7F_Y,
  title: 'MEISSEN CAFÉ',
  jp: 'マイセン カフェ',
  sub: 'PORCELAIN SHOWCASE & EUROPEAN TEA SALON',
  style: 'meissenWall',
  u0: 13.0,
  u1: 31.0,
  v0: 95.2,
  v1: 96.8,
  front: '+v',
  h: H7,
  fasciaBg: '#ebe2d0',
  fasciaFg: '#322b22',
  fasciaSub: '#847258',
  accent: '#c4a668',
  heroPanelId: 'hk7f-meissen-sign',
})

addAxisShop({
  id: 'hk7f-meissen-cafe-counter',
  y: HANKYU_7F_Y,
  title: 'MEISSEN TEA BAR',
  jp: 'マイセン ティーカウンター',
  sub: 'COFFEE · TEA · GERMAN TORTE',
  style: 'meissenCounter',
  u0: 31.4,
  u1: 34.0,
  v0: 97.2,
  v1: 103.0,
  front: '-u',
  h: H7,
  fasciaBg: '#e8decb',
  fasciaFg: '#2c2620',
  fasciaSub: '#7e6e58',
  accent: '#bfa064',
  staffed: true,
  staffRole: 'food',
})

// 4 walk-in sage-green draped tables inside Meissen Café (8 seats)
for (const [idx, tu] of [16.2, 20.0, 23.8, 27.6].entries()) {
  addTableWithSeats({
    id: `hk7f-meissen-t${idx + 1}`,
    y: HANKYU_7F_Y,
    u: tu,
    v: 99.6,
    w: 1.12,
    d: 0.84,
    yaw: 0,
    style: 'meissenTea',
    seats: 2,
    seatSide: 'both',
  })
}

addAxisShop({
  id: 'hk7f-east-restroom',
  y: HANKYU_7F_Y,
  title: 'RESTROOMS · CUSTOMER DESK',
  jp: '7F 東側お手洗い・お客様相談室',
  sub: 'ACCESSIBLE · SERVICE DESK',
  style: 'restroom',
  u0: 38.0,
  u1: 42.4,
  v0: 95.8,
  v1: 103.8,
  front: '-u',
  h: H7,
  fasciaBg: '#463f38',
  fasciaFg: '#faf6ee',
  fasciaSub: '#d8ccb8',
  accent: '#bfa67a',
})

// --- 4f. South-Central Hero Showroom: comfortQ (コンフォートQ), B&O & Leica ---
// Iconic central charcoal monolith with vertical white 'comfortQ' logo + acoustic screens
addAxisShop({
  id: 'hk7f-comfortq-monolith',
  y: HANKYU_7F_Y,
  title: 'comfortQ',
  jp: 'インテリアショップ「コンフォートQ」',
  sub: 'CURATED EUROPEAN & JAPANESE DESIGN FURNITURE',
  style: 'comfortQMonolith',
  u0: -7.6,
  u1: -5.4,
  v0: 109.5,
  v1: 115.2,
  front: '-u',
  h: H7,
  fasciaBg: '#2b3036',
  fasciaFg: '#ffffff',
  fasciaSub: '#c8d0d8',
  accent: '#e8c436',
  noFascia: true,
  heroPanelId: 'hk7f-comfortq-vertical',
  staffed: true,
})

// comfortQ Sculptural Living Island (west of monolith) + Walkable Ribbed Pale-Oak Sofa Bench
addAxisShop({
  id: 'hk7f-comfortq-living',
  y: HANKYU_7F_Y,
  title: 'comfortQ LIVING STUDIO',
  jp: 'コンフォートQ リビング展示',
  sub: 'CARL HANSEN · FRITZ HANSEN · &TRADITION',
  style: 'comfortQDisplay',
  u0: -13.0,
  u1: -9.6,
  v0: 106.2,
  v1: 110.2,
  front: '+v',
  h: 1.38,
  fasciaBg: '#32363c',
  fasciaFg: '#f8f6f0',
  fasciaSub: '#d4ccb8',
  accent: '#e8c436',
  lowIsland: true,
})

addBenchWithSeats({
  id: 'hk7f-comfortq-sofa',
  y: HANKYU_7F_Y,
  u: -11.3,
  v: 113.2,
  length: 3.0,
  depth: 0.96,
  yaw: 0,
  seats: 3,
  style: 'comfortQSofa',
})

// comfortQ Curated Designer Dining Table (walkable seats!) + East Showcase Island
addTableWithSeats({
  id: 'hk7f-comfortq-dining',
  y: HANKYU_7F_Y,
  u: -1.4,
  v: 111.8,
  w: 2.2,
  d: 1.05,
  yaw: 0,
  style: 'comfortQDining',
  seats: 4,
  seatSide: 'both',
})

addAxisShop({
  id: 'hk7f-comfortq-lighting',
  y: HANKYU_7F_Y,
  title: 'comfortQ LIGHTING & TEXTILES',
  jp: 'コンフォートQ 照明・ラグ',
  sub: 'LOUIS POULSEN · FLOS · KVADRAT',
  style: 'comfortQDisplay',
  u0: 2.4,
  u1: 7.8,
  v0: 107.2,
  v1: 115.5,
  front: '-u',
  h: 1.56,
  fasciaBg: '#2e3238',
  fasciaFg: '#f8f6f0',
  fasciaSub: '#d4ccbc',
  accent: '#d8b464',
  lowIsland: true,
})

addAxisShop({
  id: 'hk7f-bang-olufsen',
  y: HANKYU_7F_Y,
  title: 'BANG & OLUFSEN',
  jp: 'バング＆オルフセン',
  sub: 'DANISH ACOUSTIC DESIGN & AUDIO',
  style: 'bangOlufsen',
  u0: -21.6,
  u1: -17.4,
  v0: 104.5,
  v1: 116.5,
  front: '+u',
  h: H7,
  fasciaBg: '#262524',
  fasciaFg: '#f4f0e8',
  fasciaSub: '#d0bc98',
  accent: '#c8a66e',
  staffed: true,
})

addAxisShop({
  id: 'hk7f-antique-art',
  y: HANKYU_7F_Y,
  title: 'ANTIQUE ART GALLERY',
  jp: '古美術ギャラリー',
  sub: 'JAPANESE ANTIQUES & TEA CERAMICS',
  style: 'fineArt',
  u0: -21.6,
  u1: -17.4,
  v0: 122.5,
  v1: 130.5,
  front: '+u',
  h: H7,
  fasciaBg: '#5e564a',
  fasciaFg: '#faf6ee',
  fasciaSub: '#ded4c2',
  accent: '#c2aa7e',
})

addAxisShop({
  id: 'hk7f-leica',
  y: HANKYU_7F_Y,
  title: 'LEICA STORE',
  jp: 'ライカ 阪急うめだ店',
  sub: 'WETZLAR OPTICS · CAMERAS & GALLERY',
  style: 'leica',
  u0: -19.5,
  u1: -7.5,
  v0: 136.0,
  v1: 142.8,
  front: '-v',
  h: H7,
  fasciaBg: '#18181a',
  fasciaFg: '#ffffff',
  fasciaSub: '#d4d4d8',
  accent: '#d62027',
  staffed: true,
})

addAxisShop({
  id: 'hk7f-vranjes-molton',
  y: HANKYU_7F_Y,
  title: 'DR. VRANJES · THANN · MOLTON BROWN',
  jp: 'ヴラニエス・タン・モルトンブラウン',
  sub: 'HOME FRAGRANCE & BATH LUXURY',
  style: 'tableware',
  u0: 14.5,
  u1: 25.5,
  v0: 135.8,
  v1: 141.6,
  front: '-v',
  h: H7,
  fasciaBg: '#3e3430',
  fasciaFg: '#faf4e8',
  fasciaSub: '#dec8aa',
  accent: '#c8a064',
})

// --- 4g. SE Wing: Fine Art Gallery, Living Event Space & Eyewear Salon ---
addAxisShop({
  id: 'hk7f-fine-art',
  y: HANKYU_7F_Y,
  title: 'FINE ART GALLERY',
  jp: '美術画廊・掛軸',
  sub: 'NIHONGA · CERAMICS · HANGING SCROLLS',
  style: 'fineArt',
  u0: 21.5,
  u1: 36.2,
  v0: 108.5,
  v1: 116.5,
  front: '-u',
  h: H7,
  fasciaBg: '#6e6a5e',
  fasciaFg: '#faf8f2',
  fasciaSub: '#e2dcd0',
  accent: '#c8b68e',
})

addAxisShop({
  id: 'hk7f-living-event',
  y: HANKYU_7F_Y,
  title: 'LIVING EVENT SPACE',
  jp: 'リビングイベントスペース',
  sub: 'SEASONAL INTERIOR & CRAFT EXHIBITIONS',
  style: 'comfortQDisplay',
  u0: 10.6,
  u1: 16.0,
  v0: 110.5,
  v1: 120.5,
  front: '-u',
  h: 1.48,
  fasciaBg: '#a49066',
  fasciaFg: '#ffffff',
  fasciaSub: '#f6ead2',
  accent: '#d8be84',
  lowIsland: true,
})

addAxisShop({
  id: 'hk7f-eyewear-salon',
  y: HANKYU_7F_Y,
  title: 'EYEWEAR SALON',
  jp: 'メガネサロン',
  sub: 'BESPOKE FRAMES & OPTOMETRY',
  style: 'ladiesIvory',
  u0: 21.5,
  u1: 36.0,
  v0: 120.5,
  v1: 130.0,
  front: '-u',
  h: H7,
  fasciaBg: '#5a5064',
  fasciaFg: '#faf6ee',
  fasciaSub: '#dad0e4',
  accent: '#c8b4d8',
  staffed: true,
})

// ============================================================================
// 5. FLOOR 8F (y = 29.5, ceilY = 32.42, maxShopH = 2.82) — GREEN AGE,
//    Menswear / Travel / Golf, Living & Bedding, Kanmi Koyori &
//    2026-04 Permanent Contemporary Art Gallery
// ============================================================================

const H8 = 2.76

// --- 5a. Minimalist White-Cube Portal for 2026-04 Contemporary Art Gallery ---
addPortal({
  id: 'hk8f-portal-artgallery',
  y: HANKYU_8F_Y,
  u: 21.8,
  v: 122.4,
  span: 6.4,
  yaw: -halfPi,
  style: 'artGalleryPortal',
  title: 'CONTEMPORARY ART GALLERY',
  sub: 'コンテンポラリーアートギャラリー · PERMANENT EXHIBITION',
  piers: false,
})

// --- 5b. North Diagonal & NE: Golf Wear & Menswear / Travel ---
addNorthShop({
  id: 'hk8f-golf-north',
  y: HANKYU_8F_Y,
  title: 'MARK & LONA · A.P.C. GOLF · MUNSINGWEAR',
  jp: 'ゴルフウェア（マーク＆ロナ・マンシングウェア）',
  sub: 'LUXURY GOLF & RESORT APPAREL',
  style: 'golfSage',
  s0: 10.5,
  s1: 34.0,
  inward0: 1.0,
  inward1: 6.8,
  h: H8,
  fasciaBg: '#4c5442',
  fasciaFg: '#faf8f2',
  fasciaSub: '#d8e0cc',
  accent: '#b4c496',
})

addNorthShop({
  id: 'hk8f-polo-lacoste',
  y: HANKYU_8F_Y,
  title: 'POLO RALPH LAUREN · LACOSTE · NEST ROBE',
  jp: 'ポロ ラルフ ローレン・ラコステ・ネストローブ',
  sub: 'MENSWEAR & HERITAGE CASUAL',
  style: 'mensNavy',
  s0: 36.5,
  s1: 54.5,
  inward0: 1.0,
  inward1: 6.8,
  h: H8,
  fasciaBg: '#1c2a44',
  fasciaFg: '#faf6ee',
  fasciaSub: '#c6d4e8',
  accent: '#c8a666',
  staffed: true,
})

addNorthShop({
  id: 'hk8f-travel-bags',
  y: HANKYU_8F_Y,
  title: 'TRAVEL & BAGS · ACE · ZERO HALLIBURTON · PORTER',
  jp: 'トラベル用品・バッグ＆レザーグッズ',
  sub: 'LUGGAGE · LEATHER GOODS · PAUL SMITH',
  style: 'mensNavy',
  s0: 56.5,
  s1: 73.5,
  inward0: 1.0,
  inward1: 6.8,
  h: H8,
  fasciaBg: '#2e2938',
  fasciaFg: '#faf6ee',
  fasciaSub: '#d6cce2',
  accent: '#c0a6d4',
})

addAxisShop({
  id: 'hk8f-mens-east-annex',
  y: HANKYU_8F_Y,
  title: 'PORTER · PAUL SMITH · MASTER-PIECE',
  jp: 'ポーター・ポールスミス・マスターピース',
  sub: 'MENS ACCESSORIES & LEATHER',
  style: 'mensNavy',
  u0: 0.8,
  u1: 6.2,
  v0: 3.5,
  v1: 18.0,
  front: '-u',
  h: H8,
  fasciaBg: '#252936',
  fasciaFg: '#ffffff',
  fasciaSub: '#ced4e4',
  accent: '#bfa268',
})

addAxisShop({
  id: 'hk8f-golf-west',
  y: HANKYU_8F_Y,
  title: 'ST. ANDREWS · DESCENTE GOLF · G/FORE',
  jp: 'セントアンドリュース・デサントゴルフ・ジーフォア',
  sub: 'WEST GOLF PAVILION',
  style: 'golfSage',
  u0: -62.2,
  u1: -52.5,
  v0: 42.0,
  v1: 53.5,
  front: '+u',
  h: H8,
  fasciaBg: '#46503c',
  fasciaFg: '#faf8f2',
  fasciaSub: '#d4dec8',
  accent: '#b4c490',
})

// --- 5c. Central GREEN AGE East Wing: ADA LAB UMEDA, SORA Patagonia, LOEWE ReCraft, Prada ---
addAxisShop({
  id: 'hk8f-ada-lab',
  y: HANKYU_8F_Y,
  title: 'ADA LAB UMEDA',
  jp: 'エイディーエイ ラボ ウメダ',
  sub: 'NATURE AQUARIUM & LED PALUDARIUM STUDIO',
  style: 'adaLab',
  u0: 0.8,
  u1: 6.2,
  v0: 24.5,
  v1: 37.5,
  front: '-u',
  h: H8,
  fasciaBg: '#182b24',
  fasciaFg: '#e8fff4',
  fasciaSub: '#9ae2c2',
  accent: '#48c88c',
  staffed: true,
})

addAxisShop({
  id: 'hk8f-sora-patagonia',
  y: HANKYU_8F_Y,
  title: 'SORA PATAGONIA',
  jp: 'ソラ・パタゴニア',
  sub: 'OUTDOOR LIFESTYLE & SUSTAINABLE APPAREL',
  style: 'outdoorCedar',
  u0: 0.8,
  u1: 6.2,
  v0: 40.0,
  v1: 52.5,
  front: '-u',
  h: H8,
  fasciaBg: '#263c48',
  fasciaFg: '#ffffff',
  fasciaSub: '#c8dce8',
  accent: '#e08444',
})

// HERO: LOEWE ReCraft — glossy emerald-green vertical glazed tile craft workshop (8f_green_age_loewe_06.jpg)
addAxisShop({
  id: 'hk8f-loewe-recraft',
  y: HANKYU_8F_Y,
  title: 'LOEWE ReCraft',
  jp: 'ロエベ リクラフト',
  sub: 'LEATHER REPAIR · UPCYCLED CRAFT WORKSHOP',
  style: 'loeweRecraft',
  u0: 0.8,
  u1: 6.2,
  v0: 55.5,
  v1: 67.2,
  front: '-u',
  h: H8,
  fasciaBg: '#1c5c3b',
  fasciaFg: '#ffffff',
  fasciaSub: '#d2eedd',
  accent: '#d8b674',
  heroPanelId: 'hk8f-loewe-sign',
  staffed: true,
})

addAxisShop({
  id: 'hk8f-prada',
  y: HANKYU_8F_Y,
  title: 'PRADA',
  jp: 'プラダ（GREEN AGE）',
  sub: 'RE-NYLON · SUSTAINABLE LUXURY',
  style: 'pradaGreen',
  u0: 0.8,
  u1: 6.2,
  v0: 69.5,
  v1: 78.5,
  front: '-u',
  h: H8,
  fasciaBg: '#d8e4dc',
  fasciaFg: '#1b1d1e',
  fasciaSub: '#546458',
  accent: '#28362c',
  staffed: true,
})

addAxisShop({
  id: 'hk8f-swim-savetheduck',
  y: HANKYU_8F_Y,
  title: 'SAVE THE DUCK · ARENA · MIZUNO',
  jp: 'セーブ・ザ・ダック・スイムウェア',
  sub: 'ANIMAL-FREE OUTERWEAR & RESORT SWIM',
  style: 'outdoorCedar',
  u0: 0.8,
  u1: 6.2,
  v0: 85.0,
  v1: 92.5,
  front: '-u',
  h: H8,
  fasciaBg: '#2e4e5c',
  fasciaFg: '#ffffff',
  fasciaSub: '#c8e0ea',
  accent: '#e2883c',
})

// --- 5d. Central GREEN AGE: Cosme Kitchen, Community Park, Reclaimed Pine Lounge, Miu Miu, North Face, EDIT ---
addAxisShop({
  id: 'hk8f-cosme-kitchen',
  y: HANKYU_8F_Y,
  title: 'COSME KITCHEN',
  jp: 'コスメキッチン',
  sub: 'NATURAL & ORGANIC BEAUTY · GREEN AGE',
  style: 'greenAgeBotanical',
  u0: -15.8,
  u1: -10.6,
  v0: 36.5,
  v1: 51.0,
  front: '-u',
  h: H8,
  fasciaBg: '#3e5e46',
  fasciaFg: '#faf8f2',
  fasciaSub: '#d2e2cc',
  accent: '#a8c890',
  staffed: true,
})

// Reclaimed Old-Hankyu Pine Plank Feature Wall & Circular Recycled-Fabric Rest Benches beside 8F->9F Concourse Esc (8f_green_age_official_02.webp)
addAxisShop({
  id: 'hk8f-reclaimed-pine-wall',
  y: HANKYU_8F_Y,
  title: 'GREEN AGE REST LOUNGE',
  jp: '旧本店松材 再生休憩スペース',
  sub: 'UPCYCLED HANKYU FOUNDATION PINE & TEXTILES',
  style: 'reclaimedPineWall',
  u0: -11.4,
  u1: -10.4,
  v0: 55.8,
  v1: 63.4,
  front: '-u',
  h: H8,
  fasciaBg: '#4c3e30',
  fasciaFg: '#faf4e8',
  noFascia: true,
})

addBenchWithSeats({
  id: 'hk8f-rest-round-1',
  y: HANKYU_8F_Y,
  u: -13.2,
  v: 57.6,
  length: 1.7,
  depth: 1.32,
  yaw: -halfPi,
  seats: 2,
  style: 'greenAgeRound',
})

addBenchWithSeats({
  id: 'hk8f-rest-round-2',
  y: HANKYU_8F_Y,
  u: -13.2,
  v: 61.6,
  length: 1.7,
  depth: 1.32,
  yaw: -halfPi,
  seats: 2,
  style: 'greenAgeRound',
})

addAxisShop({
  id: 'hk8f-miu-miu',
  y: HANKYU_8F_Y,
  title: 'MIU MIU',
  jp: 'ミュウミュウ（GREEN AGE）',
  sub: 'UPCYCLED BY MIU MIU',
  style: 'pradaGreen',
  u0: -15.8,
  u1: -10.6,
  v0: 66.8,
  v1: 76.5,
  front: '-u',
  h: H8,
  fasciaBg: '#e2dcd2',
  fasciaFg: '#282522',
  fasciaSub: '#7a7266',
  accent: '#bfa476',
})

addAxisShop({
  id: 'hk8f-north-face',
  y: HANKYU_8F_Y,
  title: 'THE NORTH FACE',
  jp: 'ザ・ノース・フェイス（GREEN AGE）',
  sub: 'EXPLORATION · SUSTAINABLE OUTDOOR',
  style: 'outdoorCedar',
  u0: -15.8,
  u1: -10.6,
  v0: 79.5,
  v1: 91.5,
  front: '-u',
  h: H8,
  fasciaBg: '#1c1f22',
  fasciaFg: '#ffffff',
  fasciaSub: '#e2cbc8',
  accent: '#cc2a28',
  staffed: true,
})

addAxisShop({
  id: 'hk8f-aesop-baum',
  y: HANKYU_8F_Y,
  title: 'AĒSOP · BAUM · JOHN MASTERS',
  jp: 'イソップ・バウム・ジョンマスターオーガニック',
  sub: 'HEALTH & BOTANICAL BEAUTY',
  style: 'greenAgeBotanical',
  u0: -44.5,
  u1: -35.8,
  v0: 38.2,
  v1: 48.2,
  front: '+v',
  h: H8,
  fasciaBg: '#4c463a',
  fasciaFg: '#f8f4ea',
  fasciaSub: '#d8ceb8',
  accent: '#b4a27c',
})

// Walk-In Community Park with Illuminated GREEN AGE Projection Screen & Cedar Cube Benches
addAxisShop({
  id: 'hk8f-community-screen',
  y: HANKYU_8F_Y,
  title: 'COMMUNITY PARK',
  jp: 'GREEN AGE コミュニティパーク',
  sub: 'GOOD FOR US, GOOD FOR THE EARTH',
  style: 'communityScreen',
  u0: -31.8,
  u1: -22.8,
  v0: 38.2,
  v1: 40.0,
  front: '+v',
  h: H8,
  fasciaBg: '#2e4636',
  fasciaFg: '#ffffff',
  heroPanelId: 'hk8f-greenage-screen',
})

addBenchWithSeats({
  id: 'hk8f-comm-bench-1',
  y: HANKYU_8F_Y,
  u: -29.2,
  v: 44.2,
  length: 2.2,
  depth: 0.72,
  yaw: pi,
  seats: 2,
  style: 'greenAgeCube',
})
addBenchWithSeats({
  id: 'hk8f-comm-bench-2',
  y: HANKYU_8F_Y,
  u: -25.2,
  v: 44.2,
  length: 2.2,
  depth: 0.72,
  yaw: pi,
  seats: 2,
  style: 'greenAgeCube',
})

// GREEN AGE EDIT (Tiny-House Timber Frame Concept Store) & Lifestyle Brands
addAxisShop({
  id: 'hk8f-green-age-edit',
  y: HANKYU_8F_Y,
  title: 'GREEN AGE EDIT',
  jp: 'グリーンエイジ エディット',
  sub: 'TINY HOUSE · E-BIKE · RE CONCIERGE',
  style: 'greenAgeEdit',
  u0: -33.2,
  u1: -21.5,
  v0: 58.2,
  v1: 73.5,
  front: '+u',
  h: H8,
  fasciaBg: '#d8ccb8',
  fasciaFg: '#283428',
  fasciaSub: '#5c6a58',
  accent: '#4a7a52',
  staffed: true,
})

addAxisShop({
  id: 'hk8f-kitsune-salomon',
  y: HANKYU_8F_Y,
  title: 'MAISON KITSUNÉ · ONITSUKA TIGER · SALOMON',
  jp: 'メゾン キツネ・オニツカタイガー・サロモン・ノルディスク',
  sub: 'FASHION & OUTDOOR LIFESTYLE',
  style: 'outdoorCedar',
  u0: -33.2,
  u1: -21.5,
  v0: 77.2,
  v1: 92.2,
  front: '+u',
  h: H8,
  fasciaBg: '#2e3a34',
  fasciaFg: '#faf6ee',
  fasciaSub: '#cedcc8',
  accent: '#b89c6a',
})

addAxisShop({
  id: 'hk8f-puma-newbalance',
  y: HANKYU_8F_Y,
  title: 'ADIDAS BY STELLA · PUMA · NEW BALANCE',
  jp: 'アディダス バイ ステラ・プーマ・ニューバランス',
  sub: 'ACTIVE FASHION & SPORTS',
  style: 'outdoorCedar',
  u0: -53.2,
  u1: -42.0,
  v0: 68.0,
  v1: 79.5,
  front: '+u',
  h: H8,
  fasciaBg: '#282c30',
  fasciaFg: '#ffffff',
  fasciaSub: '#ced4dc',
  accent: '#7ca87c',
})

addAxisShop({
  id: 'hk8f-on-daiwa',
  y: HANKYU_8F_Y,
  title: 'ON · DAIWA · CW-X · SIXPAD',
  jp: 'オン・ダイワ・CW-X・シックスパッド',
  sub: 'RUNNING · TECHNICAL SPORTSWEAR',
  style: 'outdoorCedar',
  u0: -49.5,
  u1: -41.5,
  v0: 82.0,
  v1: 93.0,
  front: '+u',
  h: H8,
  fasciaBg: '#262d34',
  fasciaFg: '#faf8f4',
  fasciaSub: '#c4d2dc',
  accent: '#82b48c',
})

// --- 5e. East-SE Walk-In Kanmi Koyori Japanese Wagashi Tea House (かんみこより) ---
addAxisShop({
  id: 'hk8f-kanmi-wall',
  y: HANKYU_8F_Y,
  title: 'KANMI KOYORI',
  jp: 'かんみこより',
  sub: 'JAPANESE WAGASHI & MATCHA TEA HOUSE',
  style: 'kanmiWall',
  u0: 14.5,
  u1: 31.5,
  v0: 95.2,
  v1: 96.8,
  front: '+v',
  h: H8,
  fasciaBg: '#f6eedc',
  fasciaFg: '#28221c',
  fasciaSub: '#7a6650',
  accent: '#9c7448',
  heroPanelId: 'hk8f-kanmi-logo',
})

addAxisShop({
  id: 'hk8f-kanmi-counter',
  y: HANKYU_8F_Y,
  title: 'KANMI KOYORI COUNTER',
  jp: 'かんみこより 甘味処カウンター',
  sub: 'DORAYAKI · SHAVED ICE · UJI MATCHA',
  style: 'kanmiCounter',
  u0: 11.4,
  u1: 14.2,
  v0: 96.4,
  v1: 102.6,
  front: '+u',
  h: H8,
  fasciaBg: '#4c3a2c',
  fasciaFg: '#faf4e6',
  fasciaSub: '#dec8a4',
  accent: '#c49860',
  staffed: true,
  staffRole: 'food',
})

addAxisShop({
  id: 'hk8f-kanmi-east-screen',
  y: HANKYU_8F_Y,
  title: 'KANMI KOYORI SCREEN',
  jp: 'かんみこより 暖簾スクリーン',
  sub: 'WAGASHI TEA HOUSE',
  style: 'kanmiWall',
  u0: 31.8,
  u1: 33.4,
  v0: 95.8,
  v1: 102.8,
  front: '-u',
  h: H8,
  fasciaBg: '#f6eedc',
  fasciaFg: '#24201a',
  noFascia: true,
  heroPanelId: 'hk8f-kanmi-logo',
})

// 4 walk-in warm oak tea tables inside Kanmi Koyori (8 seats)
for (const [idx, tu] of [17.4, 21.0, 24.6, 28.2].entries()) {
  addTableWithSeats({
    id: `hk8f-kanmi-t${idx + 1}`,
    y: HANKYU_8F_Y,
    u: tu,
    v: 99.6,
    w: 1.06,
    d: 0.82,
    yaw: 0,
    style: 'kanmiTea',
    seats: 2,
    seatSide: 'both',
  })
}

addAxisShop({
  id: 'hk8f-east-restroom',
  y: HANKYU_8F_Y,
  title: 'RESTROOMS · PRAYER ROOM',
  jp: '8F 東側お手洗い・礼拝室',
  sub: 'ACCESSIBLE · MULTI-FAITH PRAYER ROOM',
  style: 'restroom',
  u0: 38.0,
  u1: 42.4,
  v0: 95.8,
  v1: 105.5,
  front: '-u',
  h: H8,
  fasciaBg: '#463f38',
  fasciaFg: '#faf6ee',
  fasciaSub: '#d8ccb8',
  accent: '#bfa67a',
})

// --- 5f. SE 2026-04 Permanent Walk-In Contemporary Art Gallery (コンテンポラリーアートギャラリー) ---
// Crisp museum white-cube enclosure on North, East & South (open West entrance at u = 21.8!)
addAxisShop({
  id: 'hk8f-artgallery-north',
  y: HANKYU_8F_Y,
  title: 'CONTEMPORARY ART GALLERY',
  jp: 'コンテンポラリーアートギャラリー',
  sub: '2026 PERMANENT EXHIBITION SPACE',
  style: 'artGalleryWall',
  u0: 22.0,
  u1: 35.6,
  v0: 110.8,
  v1: 111.7,
  front: '+v',
  h: H8,
  fasciaBg: '#f6f5f2',
  fasciaFg: '#222220',
  noFascia: true,
  heroPanelId: 'hk8f-art-canvas-north',
})

addAxisShop({
  id: 'hk8f-artgallery-east',
  y: HANKYU_8F_Y,
  title: 'CONTEMPORARY ART GALLERY FEATURE',
  jp: 'コンテンポラリーアートギャラリー 主壁面',
  sub: 'CURATED GOLD-LEAF BOTANICAL CANVAS',
  style: 'artGalleryWall',
  u0: 35.4,
  u1: 36.3,
  v0: 112.0,
  v1: 132.4,
  front: '-u',
  h: H8,
  fasciaBg: '#f6f5f2',
  fasciaFg: '#222220',
  noFascia: true,
  heroPanelId: 'hk8f-art-canvas-east',
})

addAxisShop({
  id: 'hk8f-artgallery-south',
  y: HANKYU_8F_Y,
  title: 'CONTEMPORARY ART GALLERY SOUTH',
  jp: 'コンテンポラリーアートギャラリー 南壁面',
  sub: 'MODERN ABSTRACT & SCULPTURAL WORKS',
  style: 'artGalleryWall',
  u0: 22.0,
  u1: 35.6,
  v0: 132.6,
  v1: 133.5,
  front: '-v',
  h: H8,
  fasciaBg: '#f6f5f2',
  fasciaFg: '#222220',
  noFascia: true,
  heroPanelId: 'hk8f-art-canvas-south',
})

// Central museum viewing bench inside Contemporary Art Gallery (3 seats facing East main artwork!)
addBenchWithSeats({
  id: 'hk8f-artgallery-bench',
  y: HANKYU_8F_Y,
  u: 28.4,
  v: 122.2,
  length: 3.4,
  depth: 0.86,
  yaw: halfPi,
  seats: 3,
  style: 'galleryBench',
})

// Gallery docent / curator stationed inside south art wall podium
staffList.push({ ...spawnUV(HANKYU_8F_Y, 28.0, 133.05, pi), role: 'retail' })

// --- 5g. South-Central Living, Towels & Bedding (リビング用品・特選寝具) ---
addAxisShop({
  id: 'hk8f-pristine-kashwere',
  y: HANKYU_8F_Y,
  title: 'PRISTINE · KASHWERE',
  jp: 'プリスティン・カシウエア・ホームリラクシング',
  sub: 'ORGANIC COTTON LOUNGEWEAR',
  style: 'beddingLinen',
  u0: -21.5,
  u1: -17.4,
  v0: 104.5,
  v1: 117.0,
  front: '+u',
  h: H8,
  fasciaBg: '#ede8de',
  fasciaFg: '#322e2a',
  fasciaSub: '#7a7268',
  accent: '#a4b29c',
})

addAxisShop({
  id: 'hk8f-uchino-hotman',
  y: HANKYU_8F_Y,
  title: 'UCHINO · HOTMAN · BATH & TOWELS',
  jp: 'ウチノリラックス・ホットマン・タオル＆バス',
  sub: 'FINE JAPANESE TOWELS & BATH',
  style: 'beddingLinen',
  u0: -12.8,
  u1: -3.5,
  v0: 104.5,
  v1: 116.5,
  front: '+u',
  h: H8,
  fasciaBg: '#e4e8ec',
  fasciaFg: '#28323e',
  fasciaSub: '#687686',
  accent: '#7896b0',
})

addAxisShop({
  id: 'hk8f-nishikawa-airweave',
  y: HANKYU_8F_Y,
  title: 'NISHIKAWA · AIRWEAVE · TEMPUR',
  jp: 'ニシカワ寝具・エアウィーヴ・テンピュール',
  sub: 'SLEEP CONSULTING & FINE BEDDING',
  style: 'beddingLinen',
  u0: 0.2,
  u1: 14.2,
  v0: 106.5,
  v1: 121.5,
  front: '-u',
  h: H8,
  fasciaBg: '#dfe4ec',
  fasciaFg: '#242e3c',
  fasciaSub: '#647284',
  accent: '#5c7ea6',
  staffed: true,
})

addAxisShop({
  id: 'hk8f-marimekko-yves',
  y: HANKYU_8F_Y,
  title: 'MARIMEKKO · YVES DELORME',
  jp: 'マリメッコ・イヴドローム',
  sub: 'NORDIC TEXTILES & PARISIAN LINENS',
  style: 'beddingLinen',
  u0: -19.5,
  u1: -6.5,
  v0: 136.0,
  v1: 142.8,
  front: '-v',
  h: H8,
  fasciaBg: '#2e3440',
  fasciaFg: '#ffffff',
  fasciaSub: '#d2dae6',
  accent: '#8ca8c8',
})

addAxisShop({
  id: 'hk8f-tenerita',
  y: HANKYU_8F_Y,
  title: 'TENERITA',
  jp: 'テネリータ',
  sub: 'ORGANIC COTTON TOWELS & BEDDING',
  style: 'beddingLinen',
  u0: 1.5,
  u1: 14.5,
  v0: 136.5,
  v1: 142.4,
  front: '-v',
  h: H8,
  fasciaBg: '#e8e2d6',
  fasciaFg: '#322c26',
  fasciaSub: '#786e62',
  accent: '#a89476',
})

// ============================================================================
// 6. Searchable Bilingual Destination Pins
//    - At least 1 main floor-anchor pin WITHOUT `arrival` on each of 6F/7F/8F
//    - EN name & EN info strictly ZERO CJK/kana characters
// ============================================================================

// --- 6F Pins ---
g.pin(
  HANKYU_6F_Y,
  -20.0,
  61.0,
  'hankyu6fLuxury',
  'mall',
  '阪急 6F HANKYU LUXURY 奢品与腕表层',
  'Hankyu 6F HANKYU LUXURY',
  '阪急うめだ本店 6F HANKYU LUXURY',
  '2026 年 3 月由设计师柳原照弘焕新打造的阪急百货六楼顶奢旗舰层，以温润磨面石灰岩“石门”串联香奈儿、路易威登、迪奥、爱马仕旗舰店、珠宝与腕表画廊、6F 礼宾台及阿兰・杜卡斯巴黎沙龙。',
  'Upper flagship floor of HANKYU LUXURY redesigned in March 2026 by Teruhiro Yanagihara with honed limestone stone portals uniting Chanel, Louis Vuitton, Dior, the grand southeast Hermes maison, the Jewelry and Watch Galleries, the 6F Concierge Counter, and Alain Ducasse Salon des Manufactures Paris.',
  {
    aliases: ['6F', 'HANKYU LUXURY', 'インターナショナルブティックス', '阪急6F', '奢品层'],
  },
)

g.pin(
  HANKYU_6F_Y,
  -51.0,
  51.4,
  'hankyu6fDucasse',
  'mall',
  '6F 阿兰・杜卡斯巴黎沙龙',
  '6F Alain Ducasse Salon des Manufactures Paris',
  '6F アラン・デュカス・サロン・デ・マニュファクチュール・パリ',
  '2026 年 4 月 25 日开业于阪急百货六楼西北角的可步入式法式巧克力与甜品沙龙，标志性哑光黑巧克力陈列架、法文镜面立柱与人字拼胡桃木餐席尽显巴黎工坊质感。',
  'Walk-in Parisian chocolate boutique and dessert salon opened April 2026 in the northwest wing of Hankyu 6F, distinguished by matte black cacao shelving, mirrored French-typography columns, herringbone walnut floors, and round bistro tables.',
  {
    arrival: arrivalUV(HANKYU_6F_Y, -53.5, 48.6, 8.6, 8.2),
    aliases: ['アラン・デュカス', 'Alain Ducasse', '阿兰杜卡斯', 'ル・ショコラ'],
  },
)

g.pin(
  HANKYU_6F_Y,
  16.5,
  118.0,
  'hankyu6fHermes',
  'mall',
  '6F 爱马仕旗舰店 · 劳力士',
  '6F Hermes Flagship & Rolex',
  '6F エルメス・ロレックス',
  '坐落于阪急百货六楼东南广间的爱马仕旗舰精品店与劳力士专卖店，石灰岩与香槟铜橱窗映衬宽敞奢华的步入式广场与休息长椅。',
  'Grand southeast wing of Hankyu 6F anchored by the expansive Hermes flagship maison and the official Rolex boutique, framed in warm limestone and brushed champagne brass.',
  {
    arrival: arrivalUV(HANKYU_6F_Y, 16.5, 118.0, 11.0, 12.0),
    aliases: ['エルメス', 'Hermes', '爱马仕', 'ロレックス', 'Rolex', '劳力士'],
  },
)

g.pin(
  HANKYU_6F_Y,
  -4.2,
  112.0,
  'hankyu6fWatchGallery',
  'mall',
  '6F 腕表画廊 · 腕表沙龙',
  '6F Watch Gallery & Watch Lounge',
  '6F ウォッチギャラリー・ウォッチラウンジ',
  '汇聚欧米茄、万国表、积家、宝玑、冠蓝狮、泰格豪雅、真力时与百年灵的高级制表画廊，并设有可静坐鉴赏的腕表沙龙休息席。',
  'Fine horology gallery gathering Omega, IWC, Jaeger-LeCoultre, Breguet, Grand Seiko, TAG Heuer, Zenith, and Breitling alongside a calm Watch Lounge seating area.',
  {
    arrival: arrivalUV(HANKYU_6F_Y, -4.2, 112.0, 12.0, 14.0),
    aliases: ['ウォッチギャラリー', 'Watch Gallery', 'オメガ', 'IWC', 'ブレゲ', 'グランドセイコー', 'ゴヤール'],
  },
)

g.pin(
  HANKYU_6F_Y,
  -20.5,
  45.0,
  'hankyu6fJewelryGallery',
  'mall',
  '6F 珠宝画廊 · 香奈儿 · 路易威登',
  '6F Jewelry Gallery · Chanel & Louis Vuitton',
  '6F ジュエリーギャラリー・シャネル・ルイ・ヴィトン',
  '北侧连廊与珠宝画廊汇聚香奈儿、路易威登、尚美巴黎、御木本、宝诗龙、萧邦、卡地亚、伯爵及葆蝶家等国际殿堂级品牌。',
  'North luxury promenade and Jewelry Gallery uniting Chanel, Louis Vuitton, Chaumet, Mikimoto, Boucheron, Chopard, Cartier, Piaget, and Bottega Veneta.',
  {
    arrival: arrivalUV(HANKYU_6F_Y, -20.5, 45.0, 12.0, 12.0),
    aliases: ['ジュエリーギャラリー', 'シャネル', 'ルイ・ヴィトン', 'ミキモト', 'ブシュロン', 'カルティエ', 'ディオール'],
  },
)

g.pin(
  HANKYU_6F_Y,
  -10.8,
  67.2,
  'hankyu6fConcierge',
  'mall',
  '6F 礼宾台 · 时尚沙龙',
  '6F Concierge Counter & Fashion Lounge',
  '6F コンシェルジュカウンター・ファッションラウンジ',
  '2026 年随 HANKYU LUXURY 新设的跨楼层尊享礼宾台与时尚沙龙，提供多语种私享导购与静谧休憩空间。',
  'Dedicated HANKYU LUXURY Concierge Counter and Fashion Lounge introduced in 2026 for multilingual cross-floor personal shopping and private relaxation.',
  {
    arrival: arrivalUV(HANKYU_6F_Y, -10.8, 67.2, 8.0, 5.0),
    aliases: ['コンシェルジュカウンター', 'ファッションラウンジ', 'Concierge', 'Fashion Lounge'],
  },
)

// --- 7F Pins ---
g.pin(
  HANKYU_7F_Y,
  -4.5,
  102.5,
  'hankyu7fComfortQ',
  'mall',
  '阪急 7F comfortQ 家具与生活美学层',
  'Hankyu 7F comfortQ & Living Floor',
  '阪急うめだ本店 7F コンフォートQ・リビング用品',
  '阪急百货七楼高级女装、名瓷家居与精选设计师家具层，中南区开放式买手店 comfortQ 以浅橡木展台、炭黑声学屏风与北欧及日本名家沙发打造沉浸式居家灵感空间。',
  'Seventh floor of Hankyu Umeda Main Store uniting Premium Ladies fashion, fine European tableware, and comfortQ—a walk-through designer furniture gallery framed with pale oak platforms, charcoal acoustic screens, and sculptural sofas.',
  {
    aliases: ['7F', 'コンフォートQ', 'comfortQ', 'リビング用品', '阪急7F'],
  },
)

g.pin(
  HANKYU_7F_Y,
  21.8,
  101.6,
  'hankyu7fMeissenCafe',
  'mall',
  '7F 迈森咖啡厅',
  '7F Meissen Cafe',
  '7F マイセン カフェ',
  '毗邻迈森名瓷画廊的可步入式古典欧风茶室，奶油色金边线脚门廊内陈列发光瓷器展柜，深绿绒面沙发与豆绿桌布营造优雅下午茶氛围。',
  'Walk-in classical European porcelain tea salon beside the Meissen gallery on Hankyu 7F, featuring cream-and-gold molded portals, illuminated porcelain vitrines, and sage-green draped tables.',
  {
    arrival: arrivalUV(HANKYU_7F_Y, 21.8, 101.6, 12.0, 6.0),
    aliases: ['マイセン カフェ', 'Meissen Cafe', 'マイセン', '迈森咖啡'],
  },
)

g.pin(
  HANKYU_7F_Y,
  -4.0,
  75.0,
  'hankyu7fTableware',
  'mall',
  '7F 特选餐瓷与厨具（巴卡拉・皇家哥本哈根）',
  '7F Fine Tableware & Living (Baccarat · Royal Copenhagen)',
  '7F 特選食器・キッチン＆ダイニング（バカラ・ロイヤル コペンハーゲン）',
  '集中陈列巴卡拉水晶、皇家哥本哈根、韦奇伍德、酷彩铸铁锅、巴慕达及有田烧名瓷的居家礼赠画廊。',
  'Central tableware and culinary gallery showcasing Baccarat crystal vitrines, Royal Copenhagen, Wedgwood, Ginori 1735, Le Creuset, and Balmuda.',
  {
    arrival: arrivalUV(HANKYU_7F_Y, -4.0, 75.0, 12.0, 14.0),
    aliases: ['バカラ', 'Baccarat', 'ロイヤル コペンハーゲン', 'ウェッジウッド', 'ル・クルーゼ', '特選食器'],
  },
)

g.pin(
  HANKYU_7F_Y,
  -20.5,
  45.0,
  'hankyu7fPremiumLadies',
  'mall',
  '7F 高级女装 · 内衣沙龙',
  '7F Premium Ladies & Maison de Lingerie',
  '7F 婦人服プレミアム・メゾン・ド・ランジェリー',
  '七楼北西区汇集三宅一生褶皱系列、Theory Luxe、Max Mara、Leilian 等高级女装以及东北侧优雅的 Maison de Lingerie 沙龙。',
  'Northwest gallery of Hankyu 7F featuring Premium Ladies collections including Pleats Please Issey Miyake, Theory Luxe, Weekend Max Mara, and the northeast Maison de Lingerie salon.',
  {
    arrival: arrivalUV(HANKYU_7F_Y, -20.5, 45.0, 12.0, 12.0),
    aliases: ['婦人服プレミアム', 'メゾン・ド・ランジェリー', 'Maison de Lingerie', 'プリーツ プリーズ'],
  },
)

g.pin(
  HANKYU_7F_Y,
  -13.5,
  133.2,
  'hankyu7fLeica',
  'mall',
  '7F 徕卡专卖店 · Bang & Olufsen',
  '7F Leica Store & Bang & Olufsen',
  '7F ライカ・バング＆オルフセン',
  '御堂筋侧南区汇聚德国光学名厂徕卡专卖店、丹麦声学品牌 Bang & Olufsen、古美术画廊及东南侧美术画廊与眼镜沙龙。',
  'South gallery along the Midosuji edge showcasing the Leica Store, Bang & Olufsen audio pavilion, Antique Art Gallery, Fine Art Gallery, and Eyewear Salon.',
  {
    arrival: arrivalUV(HANKYU_7F_Y, -13.5, 133.2, 11.0, 6.0),
    aliases: ['ライカ', 'Leica', 'バング＆オルフセン', 'Bang & Olufsen', '美術画廊', 'メガネサロン'],
  },
)

// --- 8F Pins ---
g.pin(
  HANKYU_8F_Y,
  -19.5,
  54.0,
  'hankyu8fGreenAge',
  'mall',
  '阪急 8F GREEN AGE 自然共生楼层',
  'Hankyu 8F GREEN AGE',
  '阪急うめだ本店 8F GREEN AGE',
  '占地 2,300 平方米的自然共生可持续生活方式楼层，头顶采用大阪府产间伐杉木无钉传统木构“櫓”天棚，配以未烧成漆喰立柱、旧本店松木再生休憩区，串联 LOEWE ReCraft、普拉达、ADA LAB 水景工坊、北面及社区公园。',
  'Signature 2,300-square-meter biophilic sustainability floor beneath an Osaka thinned-cedar pegless timber yagura ceiling lattice, uniting unfired plaster columns, reclaimed pine rest lounges, LOEWE ReCraft, Prada, ADA LAB UMEDA aquascapes, The North Face, and Community Park.',
  {
    aliases: ['8F', 'GREEN AGE', 'グリーンエイジ', '阪急8F', '自然と共生する暮らし'],
  },
)

g.pin(
  HANKYU_8F_Y,
  -1.8,
  61.5,
  'hankyu8fLoeweRecraft',
  'mall',
  '8F LOEWE ReCraft · 普拉达 · ADA LAB',
  '8F LOEWE ReCraft · Prada & ADA LAB UMEDA',
  '8F ロエベ リクラフト・プラダ・ADA LAB UMEDA',
  'GREEN AGE 东侧旗舰廊道：标志性墨绿釉面砖立面的 LOEWE ReCraft 皮革修护与再生工坊、普拉达 Re-Nylon、SORA 巴塔哥尼亚及拥有发光玻璃水草造景的 ADA LAB UMEDA。',
  'East sustainability flagship row of GREEN AGE featuring the signature dark-emerald glazed tile LOEWE ReCraft leather repair workshop, Prada, SORA Patagonia, and ADA LAB UMEDA illuminated aquascapes.',
  {
    arrival: arrivalUV(HANKYU_8F_Y, -1.8, 61.5, 6.0, 18.0),
    aliases: ['ロエベ リクラフト', 'LOEWE ReCraft', 'ADA LAB', 'プラダ', 'ソラ・パタゴニア', 'ミュウミュウ'],
  },
)

g.pin(
  HANKYU_8F_Y,
  26.0,
  122.2,
  'hankyu8fArtGallery',
  'mall',
  '8F 当代艺术画廊',
  '8F Contemporary Art Gallery',
  '8F コンテンポラリーアートギャラリー',
  '2026 年 4 月新设于阪急百货八楼东南翼的常设当代艺术画廊，十米纵深白盒展厅配浅白蜡木地板、大尺幅金箔花鸟与抽象画作及中央观展长椅，可步入静赏。',
  'Permanent Contemporary Art Gallery opened April 2026 in the southeast wing of Hankyu 8F—a crisp bright white-cube gallery with pale ash wood floors, large curated gold-leaf botanical and modern canvases, and a central viewing bench.',
  {
    arrival: arrivalUV(HANKYU_8F_Y, 26.0, 122.2, 11.0, 14.0),
    aliases: ['コンテンポラリーアートギャラリー', 'Contemporary Art Gallery', '当代艺术画廊', 'アートギャラリー'],
  },
)

g.pin(
  HANKYU_8F_Y,
  22.5,
  101.8,
  'hankyu8fKanmiKoyori',
  'mall',
  '8F 甘味小寄（かんみこより）和风茶寮',
  '8F Kanmi Koyori Japanese Tea House',
  '8F かんみこより',
  '八楼东侧可步入式和风甘味茶寮，温暖原木格栅、素白标志屏风与柔和纸灯笼营造恬静氛围，供应铜锣烧、宇治抹茶与季节刨冰。',
  'Walk-in Japanese wagashi tea house on the east side of Hankyu 8F framed in cedar slats, warm ivory calligraphy screens, and glowing shoji lanterns.',
  {
    arrival: arrivalUV(HANKYU_8F_Y, 22.5, 101.8, 12.0, 6.0),
    aliases: ['かんみこより', 'Kanmi Koyori', '甘味小寄', '和风茶寮'],
  },
)

g.pin(
  HANKYU_8F_Y,
  -27.2,
  48.0,
  'hankyu8fCommunityPark',
  'mall',
  '8F GREEN AGE 社区公园 · Cosme Kitchen',
  '8F GREEN AGE Community Park & Cosme Kitchen',
  '8F コミュニティパーク・コスメキッチン',
  '面向绿色共生活动屏幕与葱郁室内树池的开放式杉木坐席社区广场，东邻 Cosme Kitchen 天然美妆与伊索草本护理。',
  'Open cedar-stool gathering hub in GREEN AGE facing an illuminated sustainability screen amidst lush botanical planters, beside Cosme Kitchen and Aesop.',
  {
    arrival: arrivalUV(HANKYU_8F_Y, -27.2, 48.0, 10.0, 8.0),
    aliases: ['コミュニティパーク', 'Community Park', 'コスメキッチン', 'Cosme Kitchen', 'イソップ'],
  },
)

g.pin(
  HANKYU_8F_Y,
  -13.0,
  20.0,
  'hankyu8fMensGolf',
  'mall',
  '8F 男士服饰 · 旅行箱包 · 高尔夫',
  '8F Menswear · Travel & Golf',
  '8F 紳士服洋品・トラベル・ゴルフウェア',
  '八楼北侧斜廊汇聚拉夫劳伦、拉科斯特、Zero Halliburton 旅行箱、Porter 皮具及 Mark & Lona 等高尔夫精品区。',
  'North gallery of Hankyu 8F bringing together Polo Ralph Lauren, Lacoste, Zero Halliburton travel luggage, Porter leather goods, and luxury golf apparel.',
  {
    arrival: arrivalUV(HANKYU_8F_Y, -13.0, 20.0, 18.0, 8.0),
    aliases: ['紳士服洋品', 'トラベル', 'ゴルフウェア', 'ポロ ラルフ ローレン', 'ポーター'],
  },
)

g.pin(
  HANKYU_8F_Y,
  -1.5,
  122.0,
  'hankyu8fLivingBedding',
  'mall',
  '8F 家居寝具与毛巾馆',
  '8F Living · Towels & Bedding',
  '8F リビング用品・特選寝具・タオル',
  '八楼南区精选西川寝具、Airweave、泰普尔、Uchino、Hotman 毛巾及 Marimekko、Tenerita 有机棉织品。',
  'South wing of Hankyu 8F specializing in fine sleep systems and textiles including Nishikawa Bedding, Airweave, Tempur, Uchino, Hotman, Marimekko, and Tenerita.',
  {
    arrival: arrivalUV(HANKYU_8F_Y, -1.5, 122.0, 14.0, 10.0),
    aliases: ['特選寝具', 'ニシカワ', 'エアウィーヴ', 'テンピュール', 'マリメッコ', 'ウチノ'],
  },
)

// ============================================================================
// 7. Pedestrian Circulation Lanes (Strictly Clear of All Obstacles & Cores)
// ============================================================================

for (const y of HANKYU_MIDHIGH_FLOORS) {
  // North diagonal promenade parallel to north shops
  const [n0u, n0v] = hankyuNorthRowUV(12.0, 9.6)
  const [n1u, n1v] = hankyuNorthRowUV(68.0, 9.6)
  g.lane(y, n0u, n0v, n1u, n1v, 10)

  // West JR-side promenade from NW through Lift Lobby to SW
  g.lane(y, -40.5, 50.5, -40.5, 68.0, 7)
  g.lane(y, -38.8, 68.0, -38.8, 96.0, 7)

  // Central North-South Grand Spine (u = -19.8, clear of u = -18 columns and shops u <= -21.5)
  g.lane(y, -19.8, 28.0, -19.8, 95.0, 10)

  // East-Central Cross Boulevard into SE Wing (v = 94.0..95.0 -> use v = 104.2 south of Rolex/Meissen/Kanmi, or v = 93.8 west)
  if (y === HANKYU_6F_Y) {
    g.lane(y, -38.0, 60.5, -15.0, 60.5, 6)
    g.lane(y, -38.0, 94.2, 6.0, 94.2, 9)
    g.lane(y, 8.0, 104.0, 35.0, 104.0, 7)
    g.lane(y, 16.5, 104.0, 16.5, 134.0, 7)
    g.lane(y, -4.2, 96.0, -4.2, 122.0, 6)
  } else if (y === HANKYU_7F_Y) {
    g.lane(y, -38.0, 56.5, 0.0, 56.5, 6)
    g.lane(y, -38.0, 94.2, 8.0, 94.2, 9)
    g.lane(y, 8.5, 105.0, 35.0, 105.0, 6)
    g.lane(y, 16.5, 105.0, 16.5, 134.0, 6)
    g.lane(y, -15.0, 122.0, 9.0, 122.0, 6)
  } else {
    // 8F: Route cleanly around BOTH 7F->8F and 8F->9F Concourse & Hanshin escalator banks
    g.lane(y, -38.0, 54.0, -16.5, 54.0, 7)
    g.lane(y, -38.0, 94.5, 9.0, 94.5, 9)
    g.lane(y, -1.8, 25.0, -1.8, 92.0, 8)
    g.lane(y, 16.5, 105.0, 16.5, 134.0, 6)
    g.lane(y, -15.0, 124.0, 14.0, 124.0, 6)
  }

  // South Midosuji Boulevard (strictly south of Midosuji escalators v <= 133.45 and north of south shops v >= 136.0)
  g.lane(y, -24.0, 134.8, 22.0, 134.8, 7)
}

// ============================================================================
// 8. Walkable Scenic Meeting Points & Exports
// ============================================================================

meetingList.push(
  // 6F HANKYU LUXURY
  spawnUV(HANKYU_6F_Y, -38.5, 61.6, halfPi),
  spawnUV(HANKYU_6F_Y, -50.2, 49.5, -halfPi),
  spawnUV(HANKYU_6F_Y, -20.0, 46.0, 0),
  spawnUV(HANKYU_6F_Y, -10.8, 67.2, pi),
  spawnUV(HANKYU_6F_Y, -4.2, 112.0, halfPi),
  spawnUV(HANKYU_6F_Y, 16.5, 118.0, halfPi),
  spawnUV(HANKYU_6F_Y, 20.5, 104.2, pi),
  // 7F Tableware, Meissen Café & comfortQ
  spawnUV(HANKYU_7F_Y, -38.5, 61.0, halfPi),
  spawnUV(HANKYU_7F_Y, -20.0, 46.0, 0),
  spawnUV(HANKYU_7F_Y, -4.0, 72.0, halfPi),
  spawnUV(HANKYU_7F_Y, 21.8, 101.8, pi),
  spawnUV(HANKYU_7F_Y, -11.3, 116.5, pi),
  spawnUV(HANKYU_7F_Y, -13.5, 133.2, 0),
  spawnUV(HANKYU_7F_Y, 18.0, 115.0, halfPi),
  // 8F GREEN AGE, Kanmi Koyori & Contemporary Art Gallery
  spawnUV(HANKYU_8F_Y, -38.5, 61.0, halfPi),
  spawnUV(HANKYU_8F_Y, -27.2, 47.8, pi),
  spawnUV(HANKYU_8F_Y, -1.8, 31.0, halfPi),
  spawnUV(HANKYU_8F_Y, -1.8, 61.5, halfPi),
  spawnUV(HANKYU_8F_Y, -19.8, 70.0, -halfPi),
  spawnUV(HANKYU_8F_Y, 22.5, 101.8, pi),
  spawnUV(HANKYU_8F_Y, 25.4, 122.2, halfPi),
  spawnUV(HANKYU_8F_Y, -1.5, 122.0, 0),
)

export const hankyuMidHighShops: readonly HankyuMidHighShopSpec[] = shopsList
export const hankyuMidHighTables: readonly HankyuMidHighTableSpec[] = tablesList
export const hankyuMidHighBenches: readonly HankyuMidHighBenchSpec[] = benchesList
export const hankyuMidHighPortals: readonly HankyuMidHighPortalSpec[] = portalsList

export const hankyuMidHighStaff: readonly HankyuMidHighStaffSpec[] = staffList
export const hankyuMidHighMeetingPoints: readonly Spawn[] = meetingList

export const hankyuMidHighAreas: readonly Area[] = hankyuMidHighPlan.areas
export const hankyuMidHighObstacles: readonly Rect[] = hankyuMidHighPlan.fixtures
export const hankyuMidHighLanes: readonly Lane[] = hankyuMidHighPlan.lanes
export const hankyuMidHighPlaces: readonly Place[] = hankyuMidHighPlan.pins

// Camera Ceilings for 6F, 7F, 8F using HANKYU_CEIL_SPECS and departing ramps
export const hankyuMidHighCameraCeilings: readonly {
  readonly id: string
  readonly outline: readonly Point[]
  readonly y: number
  readonly clear: number
  readonly top: number
  readonly ramps: readonly Ramp[]
}[] = [
  {
    id: 'hankyu6fCeiling',
    outline: hankyuUpperOutline,
    y: HANKYU_CEIL_SPECS.F6.floorY,
    clear: HANKYU_CEIL_SPECS.F6.cameraClear,
    top: HANKYU_CEIL_SPECS.F6.topY,
    ramps: hankyuMidHighRamps.filter((r) => r.from.y === HANKYU_6F_Y),
  },
  {
    id: 'hankyu7fCeiling',
    outline: hankyuUpperOutline,
    y: HANKYU_CEIL_SPECS.F7.floorY,
    clear: HANKYU_CEIL_SPECS.F7.cameraClear,
    top: HANKYU_CEIL_SPECS.F7.topY,
    ramps: hankyuMidHighRamps.filter((r) => r.from.y === HANKYU_7F_Y),
  },
  {
    id: 'hankyu8fCeiling',
    outline: hankyuUpperOutline,
    y: HANKYU_CEIL_SPECS.F8.floorY,
    clear: HANKYU_CEIL_SPECS.F8.cameraClear,
    top: HANKYU_CEIL_SPECS.F8.topY,
    ramps: hankyuMidHighRamps.filter((r) => r.from.y === HANKYU_8F_Y),
  },
]

// Helper exported for self-checks & art placement
export function hankyuMidHighClearUV(y: HankyuMidHighFloorY, u: number, v: number, pad = 0.6): boolean {
  if (!inRing(hankyuUpperOutlineUV as Point[], u, v)) return false
  if (inLocalBox(HANKYU_LIFT_CLEAR_9F, u, v, pad)) return false
  for (const w of hankyuWellsOnFloor(y)) {
    if (inLocalBox(w, u, v, pad)) return false
  }
  return true
}
