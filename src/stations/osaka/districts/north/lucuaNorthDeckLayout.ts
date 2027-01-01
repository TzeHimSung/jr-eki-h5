import type { Seat } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import { chair } from '../../../../kit/seating.ts'

// Pure Node-safe single source of truth for the Osaka Station City 2F LUCUA East
// North Connecting Walkway (連絡通路, x ∈ [41.1, 122], z ∈ [-87.6, -82.05]) and the
// lululemon / Atrium-side elevator Service Alcove (x ∈ [30.2, 37.8]).
// Verified against MLIT PLATEAU bldg_a7a0f325, OSM w974021327, JR West 1:200 CAD
// spec_osc_carillon_plaza_2f.pdf p.3, floor_2f_osc_north_ja.png, and
// floor_2f_lucua_east_ja.webp.

export const LUCUA_NORTH_DECK_BOUNDS = {
  xSplit: 41.1,
  walkwayX1: 122,
  walkwayZ0: -87.6,
  walkwayZ1: -82.4,
  northWallZ: -82.049,
  soffitZ0: -85.65,
} as const

export type LucuaNorthServiceId = 'avatarInfo' | 'chargeSpot' | 'aed' | 'floorDirectory'

export type LucuaNorthServiceSpec = {
  readonly id: LucuaNorthServiceId
  readonly label: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
}

export type LucuaNorthPlanterSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
}

export type LucuaNorthBenchSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly yaw: number
  readonly standZ: number
}

export type LucuaNorthBollardSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly h: number
}

export type LucuaNorthVitrineSpec = {
  readonly id: string
  readonly x: number
  readonly yCenter: number
  readonly z: number
  readonly w: number
  readonly h: number
  readonly eyebrow: string
  readonly title: string
  readonly jpTitle: string
  readonly sub: string
  readonly palette: 'winter' | 'fashion' | 'tsutaya' | 'dining' | 'twilight' | 'carillon'
}

// Service Alcove against LUCUA East's 2F north wall (x ∈ [30.2, 37.8], z ∈ [-82.82, -82.06]):
// >= 2.7 m east of lucuaEastAtriumLift (x1 = 27.7) and >= 1.30 m south of the
// diagonal yellow tactile line [22, -87] -> [41.1, -82.9].
export const lucuaNorthServiceFixtures: readonly LucuaNorthServiceSpec[] = [
  { id: 'avatarInfo', label: 'Avatar Information', x: 31.15, z: -82.51, w: 1.45, d: 0.62, h: 2.15 },
  { id: 'chargeSpot', label: 'ChargeSPOT', x: 32.65, z: -82.48, w: 0.72, d: 0.56, h: 1.58 },
  { id: 'aed', label: 'AED', x: 33.68, z: -82.38, w: 0.56, d: 0.36, h: 1.68 },
  { id: 'floorDirectory', label: 'LUCUA 2F Floor Directory', x: 35.22, z: -82.42, w: 1.8, d: 0.44, h: 2.24 },
] as const

// Corner OSC / LUCUA bilingual wayfinding & map totem at the bend between the
// lululemon foyer and the east connecting walkway (clears railings and tactile line).
export const lucuaNorthCornerTotem = {
  id: 'cornerTotem',
  x: 40.25,
  z: -87.05,
  w: 1.24,
  d: 0.32,
  h: 2.38,
  yaw: 0,
} as const

// 6 white trapezoidal flower planters along the open-air north glass balustrade
// (z ∈ [-87.44, -86.64]), keeping z ∈ [-86.64, -82.06] a 4.58 m clear promenade.
export const lucuaNorthPlanters: readonly LucuaNorthPlanterSpec[] = [48.0, 61.0, 74.0, 87.0, 100.0, 111.5].map(
  (x, i) => ({
    id: `planter-${i + 1}`,
    x,
    z: -87.04,
    w: 1.56,
    d: 0.8,
    h: 0.92,
  }),
)

// 2 ash-wood & charcoal-steel outdoor rest benches nestled between planters,
// facing South (+Z) into the walkway with clear stand points at z = -86.10.
export const lucuaNorthBenches: readonly LucuaNorthBenchSpec[] = [67.5, 93.5].map((x, i) => ({
  id: `bench-${i + 1}`,
  x,
  z: -87.08,
  w: 2.1,
  d: 0.64,
  h: 0.48,
  yaw: 0,
  standZ: -86.1,
}))

// Slim architectural bollard uplights tucked inside the north balustrade curb (non-blocking).
export const lucuaNorthBollards: readonly LucuaNorthBollardSpec[] = [54.5, 80.5, 106.0].map((x, i) => ({
  id: `bollard-${i + 1}`,
  x,
  z: -87.28,
  h: 0.86,
}))

// 8 structural ivory-limestone pilasters articulating LUCUA East's 2F north wall.
export const lucuaNorthPilasters: readonly number[] = [38.6, 49.5, 60.5, 71.5, 82.5, 93.5, 104.5, 115.0]

// 6 recessed matte-bronze illuminated showcase vitrines / 2026 winter campaign lightboxes.
export const lucuaNorthVitrines: readonly LucuaNorthVitrineSpec[] = [
  {
    id: 'vitrine-winter',
    x: 44.0,
    yCenter: 7.82,
    z: -82.22,
    w: 3.8,
    h: 2.24,
    eyebrow: '2026.12 SEASON CAMPAIGN',
    title: 'LUCUA osaka WINTER 2026',
    jpTitle: 'ルクア大阪 ウィンターコレクション',
    sub: 'FASHION · COSMETICS · WINTER GIFT',
    palette: 'winter',
  },
  {
    id: 'vitrine-2f',
    x: 55.0,
    yCenter: 7.82,
    z: -82.22,
    w: 3.8,
    h: 2.24,
    eyebrow: 'NORTH GATE BUILDING 2F',
    title: 'LUCUA 2F Fashion & Lifestyle',
    jpTitle: '2F ファッション＆ライフスタイル',
    sub: 'Ameri VINTAGE · CITYSHOP · FRAY I.D · Mila Owen · lululemon',
    palette: 'fashion',
  },
  {
    id: 'vitrine-tsutaya',
    x: 66.0,
    yCenter: 7.82,
    z: -82.22,
    w: 3.8,
    h: 2.24,
    eyebrow: 'WEST WING · ATRIUM PLAZA',
    title: 'LUCUA 1100 · Umeda Tsutaya Books 9F',
    jpTitle: 'ルクア イーレ 9F 梅田 蔦屋書店',
    sub: 'BOOK & CAFE · LOUNGE · 8:30–21:00',
    palette: 'tsutaya',
  },
  {
    id: 'vitrine-dining',
    x: 77.0,
    yCenter: 7.82,
    z: -82.22,
    w: 3.8,
    h: 2.24,
    eyebrow: 'RESTAURANT FLOOR 10F',
    title: 'LUCUA DINING 10F',
    jpTitle: 'ルクアダイニング 10F 美食と夜景',
    sub: 'JAPANESE · ITALIAN · WINE & CAFE · 11:00–23:00',
    palette: 'dining',
  },
  {
    id: 'vitrine-twilight',
    x: 88.0,
    yCenter: 7.82,
    z: -82.22,
    w: 3.8,
    h: 2.24,
    eyebrow: 'WINTER ILLUMINATION 2026',
    title: 'OSAKA STATION CITY TWILIGHT FANTASY',
    jpTitle: 'トワイライトファンタジー 5F 時空の広場',
    sub: '17:00–23:00 · TOKI-NO-HIROBA 5F',
    palette: 'twilight',
  },
  {
    id: 'vitrine-carillon',
    x: 99.0,
    yCenter: 7.82,
    z: -82.22,
    w: 3.8,
    h: 2.24,
    eyebrow: '2F EAST CONNECTING WALKWAY',
    title: 'CARILLON PLAZA · YODOBASHI · HANKYU',
    jpTitle: 'カリヨン広場・ヨドバシ梅田・阪急大阪梅田駅',
    sub: 'DIRECT 2F PEDESTRIAN DECK CONNECTION →',
    palette: 'carillon',
  },
] as const

// East transition frosted-glass architectural curtain bay (matching Carillon Plaza facade).
export const lucuaNorthFrostedBay = {
  x0: 105.2,
  x1: 114.4,
  z: -82.18,
  y0: 6.27,
  y1: 10.82,
  bays: 6,
} as const

export const lucuaNorthDeckPlan = floorplan()
const deck = lucuaNorthDeckPlan.at()

for (const item of lucuaNorthServiceFixtures) {
  deck.block(6, item.x, item.z, item.w, item.d, 0, item.h)
}
deck.block(
  6,
  lucuaNorthCornerTotem.x,
  lucuaNorthCornerTotem.z,
  lucuaNorthCornerTotem.w,
  lucuaNorthCornerTotem.d,
  lucuaNorthCornerTotem.yaw,
  lucuaNorthCornerTotem.h,
)
for (const planter of lucuaNorthPlanters) {
  deck.block(6, planter.x, planter.z, planter.w, planter.d, 0, planter.h)
}
for (const bench of lucuaNorthBenches) {
  deck.block(6, bench.x, bench.z, bench.w, bench.d, bench.yaw, bench.h)
}
for (const bol of lucuaNorthBollards) {
  deck.block(6, bol.x, bol.z, 0.24, 0.24, 0, bol.h)
}

const origin = { x: 0, z: 0, yaw: 0 }
export const lucuaNorthDeckSeats: Seat[] = lucuaNorthBenches.flatMap((bench) =>
  [-0.66, 0, 0.66].map((dx, seatIndex) =>
    chair(
      origin,
      `lucuaNorthDeck:${bench.id}:${seatIndex}`,
      6,
      bench.x + dx,
      bench.z + 0.06,
      bench.yaw,
      bench.h,
      bench.x + dx,
      bench.standZ,
    ),
  ),
)
