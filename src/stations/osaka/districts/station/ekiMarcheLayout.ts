import { orientedRect, rampPoint, runAtRise, type Place, type Point, type Spawn, type Rect, type Seat } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import { chair } from '../../../../kit/seating.ts'
import { crossing, loopArm, mezzanineBanks, sakuraFlights, sakuraHall, shiotsuruBay } from '../../station/jrMezzanine.ts'
import { customerArea, diningArea } from '../../station/diningLayout.ts'
import { ekiMarcheTenants } from './ekiMarcheUnits.ts'
import { fitShop, shopAliases } from './ekiMarcheFit.ts'
import { publicAccess } from './ekiMarchePublic.ts'
export { ekiMarcheTenants }
export type { EkiTenant, EkiFace } from './ekiMarcheUnits.ts'
export { ekiEntrances } from './ekiMarchePublic.ts'

// ============================================================================
// Eki Marche Osaka 1F (x in [-82, -48], z in [-60, 46], y = 0),
// Eki Marche Osaka Gate Paid-Side Vestibule (x in [-47.2, -44.0]),
// and Sakurabashi Gate Paid Hall (x in [-122, -82], z in [-60, 37], y = 0).
//
// The 1F schematic is compressed into the established JR geometry.
// The west sidewalk, customer rooms and all six public entrances are on
// the public side of the fare line. Only the JR passage at z=4 has gates.
// ============================================================================

export const EKI_Y = 0
export const ekiSoffitY = 2.814
export const ekiLowFront = 2.74 // clear the recessed JR lights as well as the deck

type Bounds = { x0: number; x1: number; z0: number; z1: number }
export const ekiLowDeck = [sakuraHall, crossing, loopArm, shiotsuruBay]

function underDeck(b: EkiBox): EkiBox {
  const low = ekiLowDeck.some((f) => b.x0 < f.x1 && b.x1 > f.x0 && b.z0 < f.z1 && b.z1 > f.z0)
  return low && b.height > ekiLowFront ? { ...b, height: ekiLowFront } : b
}

export type EkiBox = {
  readonly id: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
}

export type SakuraColumn = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly wingDir: 'both' | 'west' | 'east'
}

export type SakuraBench = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
}

// ----------------------------------------------------------------------------
// 1. Eki Marche Osaka 1F Structural & Retail Collision Footprint Blocks
// ----------------------------------------------------------------------------
export const ekiMarcheBlocks: readonly EkiBox[] = [
  // Fixtures shared by the two open grocery aisles and the JR gate.
  // F17 BIO-RAL dual-aisle walk-through natural supermarket (west chiller wall + center produce/deli island)
  { id: 'bioralWestWall', x0: -65.0, x1: -63.8, z0: 11.8, z1: 23.0, height: 2.74 },
  { id: 'bioralCenterIsland', x0: -61.0, x1: -59.2, z0: 13.8, z1: 21.0, height: 2.74 },

  // G02 7-Eleven Heart-in wide open walk-in convenience store (chiller walls + south ATM/FX/checkout bay)
  { id: 'g02BackChillers', x0: -49.3, x1: -48.3, z0: -30.6, z1: -15.4, height: 2.8 },
  { id: 'g02NorthReturn', x0: -50.8, x1: -49.3, z0: -30.6, z1: -29.6, height: 2.6 },
  { id: 'g02SouthCheckout', x0: -50.8, x1: -49.3, z0: -17.6, z1: -15.4, height: 2.6 },
  // Woven-wood illuminated "?" Eki Marche Info Counter + Wall AED + ATM immediately north of Gate
  { id: 'gateInfoCounter', x0: -50.4, x1: -48.72, z0: -10.2, z1: -4.1, height: 2.6 },
  // F17 BIO-RAL east beverage & bakery chiller wall immediately south of Gate
  { id: 'bioralEastChillers', x0: -50.4, x1: -48.72, z0: 12.0, z1: 23.2, height: 2.85 },
].map(underDeck)

// ----------------------------------------------------------------------------
// 2. Eki Marche Osaka Gate Paid-Side Portal Cheek Walls (x in [-47.2, -44.0])
//    Aligned strictly with existing gate pillars (z=-3.27, 11.27); full 14.2 m
//    turnstile throat z in [-3.1, 11.1] stays 100% open.
// ----------------------------------------------------------------------------
export const gatePaidCheeks: readonly EkiBox[] = [
  { id: 'gatePaidNorthCheek', x0: -47.2, x1: -44.0, z0: -5.6, z1: -3.1, height: 3.6 },
  { id: 'gatePaidSouthCheek', x0: -47.2, x1: -44.0, z0: 11.1, z1: 13.6, height: 3.6 },
].map(underDeck)

// ----------------------------------------------------------------------------
// 3. Sakurabashi Gate Paid Hall (x in [-122, -82], z in [-60, 37], y = 0)
// ----------------------------------------------------------------------------
export const sakuraPaidBlocks: readonly EkiBox[] = [
  // Existing west office. AED and fare machines are mounted by the gate.
  { id: 'sakuraWestOffice', x0: -121.8, x1: -119.4, z0: 22.0, z1: 36.0, height: 3.85 },
  // NW travertine station operations enclosure (replaces empty warehouse north-west edge)
  { id: 'sakuraWestOpsWall', x0: -121.8, x1: -118.4, z0: -56.0, z1: 16.0, height: 3.85 },
  // Retain the column surround, not the historic sweet counter.
  { id: 'sakuraPaidGuideWall', x0: -86.8, x1: -82.2, z0: 4.0, z1: 16.0, height: 3.85 },
  // East paid-hall travertine architectural poster & JR map wall
  { id: 'sakuraEastWallArt', x0: -84.8, x1: -82.2, z0: -24.0, z1: -4.0, height: 3.85 },
  // CURICO vending machine + recycling banks flush against east fare wall
  { id: 'sakura1fCuricoSouth', x0: -83.4, x1: -82.2, z0: 18.6, z1: 23.4, height: 2.05 },
  { id: 'sakura1fCuricoNorth', x0: -83.4, x1: -82.2, z0: -38.0, z1: -33.2, height: 2.05 },
].map(underDeck)

// Iconic west colonnade columns with sloped frosted glowing light wings & sky-blue ICOCA wraps
// (x=-115.0 clears M2 Sakurabashi overhang x=-113.0 by 1.3 m for flared wings, >= 2.7 m to west walls)
export const sakuraPaidColumns: readonly SakuraColumn[] = [
  { id: 'sakuraColW1', x: -115.0, z: 31.0, w: 1.4, d: 1.4, h: 3.88, wingDir: 'both' },
  // Keep the full light wings south of the westbound flight to platforms 3/4.
  { id: 'sakuraColW2', x: -115.0, z: 23.2, w: 1.4, d: 1.4, h: 3.88, wingDir: 'both' },
  { id: 'sakuraColW3', x: -115.0, z: 5.0, w: 1.4, d: 1.4, h: 3.88, wingDir: 'both' },
  { id: 'sakuraColW4', x: -115.0, z: -11.0, w: 1.4, d: 1.4, h: 3.88, wingDir: 'both' },
  { id: 'sakuraColW5', x: -115.0, z: -27.0, w: 1.4, d: 1.4, h: 3.88, wingDir: 'both' },
  { id: 'sakuraColE1', x: -91.8, z: 33.2, w: 1.3, d: 1.3, h: 3.88, wingDir: 'west' },
] as const

export const sakuraPaidBenches: readonly SakuraBench[] = [
  { id: 'sakura1fBenchS', x: -96.2, z: 10.0, w: 1.1, d: 4.6, h: 0.88 },
  { id: 'sakura1fBenchMid', x: -96.2, z: -14.0, w: 1.1, d: 4.6, h: 0.88 },
  { id: 'sakura1fBenchN', x: -96.2, z: -36.0, w: 1.1, d: 4.6, h: 0.88 },
] as const

// ----------------------------------------------------------------------------
// 4. High bays and stair returns. The baked JR deck owns its own low soffit.
// ----------------------------------------------------------------------------
const [entrance] = mezzanineBanks.get(51)!
export const sakuraWell = {
  x0: entrance.to.x - entrance.w - 0.16, x1: entrance.to.x + entrance.w + 0.16,
  z0: entrance.to.z, z1: entrance.from.z + 0.16,
}

// A platform flight clears the high bay once both its treads and its
// 0.56 m underframe have risen above it. Include the slight rail curvature.
export const ekiStairPockets = Array.from(sakuraFlights, (r) => {
  const end = rampPoint(r, runAtRise(r, 1.56))
  return {
    x0: Math.min(end.x, r.from.x), x1: Math.max(end.x, r.from.x),
    z0: Math.min(end.z, r.from.z) - r.w - 0.12, z1: Math.max(end.z, r.from.z) + r.w + 0.12,
    direction: Math.sign(r.dx),
  }
})

function outside(bay: Bounds, holes: Bounds[]) {
  let parts = [bay]
  for (const h of holes) {
    parts = parts.flatMap((p) => {
      const x0 = Math.max(h.x0, p.x0), x1 = Math.min(h.x1, p.x1)
      const z0 = Math.max(h.z0, p.z0), z1 = Math.min(h.z1, p.z1)
      if (x0 >= x1 || z0 >= z1) return [p]
      const keep: Bounds[] = []
      if (x0 > p.x0) keep.push({ ...p, x1: x0 })
      if (x1 < p.x1) keep.push({ ...p, x0: x1 })
      if (z0 > p.z0) keep.push({ x0, x1, z0: p.z0, z1: z0 })
      if (z1 < p.z1) keep.push({ x0, x1, z0: z1, z1: p.z1 })
      return keep
    })
  }
  return parts
}

const ducts = { x0: -65.2, x1: -50.2, z0: 11.4, z1: 23.8 }
const cuts = [...ekiLowDeck, sakuraWell, ...ekiStairPockets]
// Keep Eki Marche's warm oak ceiling strictly inside its actual shopfront/entrance
// perimeter (R01 z=36.8, F18/R09 z=42.15, Door 2 z=29.35, west wall x=-79.62);
// the surrounding public Sakurabashi concourse uses clean white station soffit.
const ekiInteriorZones: Bounds[] = [
  { x0: -79.62, x1: -48, z0: -60, z1: 29.35 },
  { x0: -79.62, x1: -59.8, z0: 29.35, z1: 36.8 },
  { x0: -72.2, x1: -59.8, z0: 36.8, z1: 42.15 },
]
const ekiConcourseZones: Bounds[] = [
  { x0: -82, x1: -79.62, z0: -60, z1: 46 },
  { x0: -79.62, x1: -72.2, z0: 36.8, z1: 46 },
  { x0: -72.2, x1: -59.8, z0: 42.15, z1: 46 },
  { x0: -59.8, x1: -48, z0: 29.35, z1: 46 },
]
export const ekiHighBays = {
  sakura: outside({ x0: -121.9, x1: -82, z0: -60, z1: 36.9 }, cuts),
  oak: ekiInteriorZones.flatMap((zone) => outside(zone, [...cuts, ducts])),
  concourse: ekiConcourseZones.flatMap((zone) => outside(zone, [...cuts, ducts])),
  bioral: outside(ducts, cuts),
  portal: outside({ x0: -48, x1: -46.06, z0: -2.9, z1: 10.9 }, cuts),
}

function caps(boxes: Bounds[], clear: number, top = 4.05) {
  return boxes.map(({ x0, x1, z0, z1 }) => {
    const outline: Point[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
    return { outline, y: EKI_Y, clear, top }
  })
}
export const ekiMarcheCameraCeilings = [
  ...caps(ekiHighBays.sakura, 3.76),
  ...caps(ekiHighBays.oak, 3.72),
  ...caps(ekiHighBays.concourse, 3.76),
  ...caps(ekiHighBays.bioral, 3.36),
  ...caps(ekiHighBays.portal, 3.72),
  ...caps(ekiLowDeck, ekiSoffitY - 0.08, 3),
  ...caps(ekiStairPockets, 2.44, 2.98),
]

// ----------------------------------------------------------------------------
// 5. The aisle floor, customer fittings, staff locations and guide targets.
// ----------------------------------------------------------------------------
export const ekiMarchePlan = floorplan()
export const ekiMarcheSeats: Seat[] = []
export const ekiMarcheRooms: Rect[] = []
const g = ekiMarchePlan.at()

// Public walkable floor inside Eki Marche Osaka 1F (strictly public: x in [-81.8, -48.2],
// zero bleed across x=-48 into JR Central paid zone or across x=-82 into Sakurabashi paid zone).
// Uses style 'gallery' so halls.ts / borders() do not generate duplicate outer walls or roofs.
g.floor(EKI_Y, -81.8, -60.0, -48.2, 46.0, 'gallery')

// Register all collision solids across Eki Marche, Gate paid cheeks, and Sakurabashi paid hall
for (const box of [...ekiMarcheBlocks, ...gatePaidCheeks, ...sakuraPaidBlocks]) {
  g.block(
    EKI_Y,
    (box.x0 + box.x1) / 2,
    (box.z0 + box.z1) / 2,
    box.x1 - box.x0,
    box.z1 - box.z0,
    0,
    box.height,
  )
}
for (const col of sakuraPaidColumns) {
  g.block(EKI_Y, col.x, col.z, col.w, col.d, 0, col.h)
}
for (const bench of sakuraPaidBenches) {
  g.block(EKI_Y, bench.x, bench.z, bench.w, bench.d, 0, bench.h)
}

// Keep the through lanes separate from seated customers and service islands.
g.lane(EKI_Y, -75.1, -16.8, -75.1, 6.2, 8) // West Dining Avenue (wide central section)
g.lane(EKI_Y, -66.3, -57.0, -66.3, 27.0, 14) // Central Kitchen Marche & Deli Street
g.lane(EKI_Y, -62.4, 11.5, -62.4, 24.5, 6) // F17 BIO-RAL West Walk-Through Aisle
g.lane(EKI_Y, -57.2, 11.5, -57.2, 24.5, 8) // F17 BIO-RAL East Walk-Through Aisle
g.lane(EKI_Y, -75.5, -51.67, -52.5, -51.67, 8) // Public cross street to Door 6
g.lane(EKI_Y, -75.5, -32.2, -52.5, -32.2, 8) // Mid-North Cross-Street (to G02 7-Eleven)
g.lane(EKI_Y, -75.5, -16.0, -52.5, -16.0, 8) // Kitchen Marche to Hiroba Cross-Street
g.lane(EKI_Y, -75.5, 4.0, -50.5, 4.0, 14) // Grand Gate Axis (Eki Marche Gate <-> Hiroba)
g.lane(EKI_Y, -78.0, 25.4, -52.5, 25.4, 10) // South Cross-Avenue under M2 (clears x=-54 z=27 pier)
g.lane(EKI_Y, -80.0, 43.38, -52.5, 43.38, 10) // SW Sakurabashi Entrance <-> South Concourse

// Paid-hall pedestrian lanes inside Sakurabashi Gate Paid Hall (strictly paid side)
g.lane(EKI_Y, -110.5, -50.0, -110.5, 31.0, 10) // West paid promenade beside ICOCA light-wing columns
g.lane(EKI_Y, -90.5, -50.0, -90.5, 28.0, 10) // East paid promenade
g.lane(EKI_Y, -110.5, 19.0, -90.5, 19.0, 6) // Cross flow north of M2 stairs

// The dated event stand is in the plaza, not in F11. These tables
// remain in place until the December 25 reconfiguration.
export const hiroba = { x: -61.9, z: -7.1, w: 2.2, d: 2.4, h: 3.84 }
g.block(0, hiroba.x, hiroba.z, hiroba.w + 0.102, hiroba.d + 0.102, 0, hiroba.h)
export const hirobaPots = [-1, 1].flatMap((s) =>
  [-1, 1].map((t) => ({
    x: hiroba.x + 2.61 * s,
    z: hiroba.z + 2.01 * t,
  })),
)
for (const p of hirobaPots) g.block(0, p.x, p.z, 0.75, 0.75, 0, 1.04)
export const hirobaDining = diningArea(ekiMarchePlan, 'ekiMaruHiroba', 0)
for (const s of [-1, 1] as const) {
  hirobaDining.table(hiroba.x + s * 1.93, hiroba.z, 'table', 2, 0, s)
  for (const k of [-1, 1]) hirobaDining.table(hiroba.x + k * 1.047, hiroba.z + s * 2.04, 'table', 2, -Math.PI / 2, s)
}
ekiMarcheSeats.push(...hirobaDining.seats)
const hirobaSeat = hirobaDining.seats[0].stand
g.pin(
  EKI_Y,
  hirobaSeat.x,
  hirobaSeat.z,
  'ekiMaruHiroba',
  'mall',
  'Eki Marche 大阪 · 广场区',
  'Eki Maru Hiroba Plaza',
  'エキマルシェ大阪 エキマルひろば',
  '位于 Eki Marche 大阪中央的自由休憩与美食广场，标志性原木酒红斜纹柱周围环绕 With Green 沙拉吧、厨房餐饮街与熟食甜点区。',
  'Central indoor cafe plaza in Eki Marche Osaka anchored by the signature diagonal oak-and-burgundy feature column, surrounded by With Green, Kitchen Marche dining, and deli streets.',
  {
    arrival: [customerArea(ekiMarchePlan, { x0: -65.18, x1: -58.63, z0: -10.65, z1: -3.58, y: 0 })],
    aliases: ['エキマルひろば', 'Ekimaru Hiroba', '共享座席'],
  },
)

export const maisen = { x: hiroba.x, z: -0.67, yaw: 0, w: 4.13, d: 1.745 }
const stall = ekiMarchePlan.at(maisen)
stall.block(0, 0, -maisen.d / 2, maisen.w, maisen.d, 0, 2.415)
stall.pin(
  0,
  0,
  1.145,
  'ekiHirobaMaisen',
  'mall',
  '广场限定柜 · 炸猪排 まい泉',
  'Hiroba · Tonkatsu Maisen',
  'エキマルひろば とんかつ まい泉',
  '广场内的临时外带柜，售猪排三明治、便当和咖喱。12 月 15 日最后一天营业至 20:00。',
  'A temporary sandwich, bento and curry counter in the plaza, here through 20:00 on December 15.',
  {
    arrival: [{ y: 0, x0: maisen.x - 1.96, x1: maisen.x + 1.96, z0: maisen.z + 0.13, z1: maisen.z + 1.91 }],
    aliases: ['MAISEN', '炸猪排三明治', '期間限定'],
  },
)

export const ekiServices = publicAccess(ekiMarchePlan)
for (const row of ekiServices.lobbies) {
  ekiMarcheSeats.push(...row.vanity.seats)
  ekiMarcheRooms.push(row.inside)
}
export const ekiShopFits = ekiMarcheTenants
  .filter((t) => t.use !== 'market')
  .map((t) => {
    const height = underDeck({ ...t, height: 3.768 }).height
    const fit = fitShop(ekiMarchePlan, t, height)
    if (fit.doors.length) ekiMarcheRooms.push(fit.inside)
    ekiMarcheSeats.push(...fit.dining.seats)
    return fit
  })

const seven = ekiMarcheTenants.find((t) => t.code === 'G02')!
g.pin(
  0,
  -51.356,
  -23.54,
  seven.id,
  'mall',
  seven.zh,
  seven.en,
  seven.jp,
  '东侧公共通道旁的开放式便利店，有冷藏货架、ATM 和外币兑换机。',
  'An open-front convenience store with chillers, an ATM and currency exchange.',
  {
    arrival: [customerArea(ekiMarchePlan, { x0: seven.x0 + 0.07, x1: seven.x1, z0: seven.z0, z1: seven.z1, y: 0 })],
    aliases: [...shopAliases(seven.code), '7-Eleven'],
  },
)

// The two floor-plan polygons for F17 are separated by the public
// route to Entrance 2. The clerk faces the aisle in the eastern half.
export const bioralCase = { x: -52.642, z: 16.597, w: 3.233, d: 0.991, yaw: -Math.PI / 2 }
export const bioralTill = { x: -52.562, z: 21.653, w: 2.432, d: 1.69, yaw: -Math.PI / 2 }
for (const s of [bioralCase, bioralTill]) g.block(0, s.x, s.z, s.w, s.d, s.yaw, 1.322)
const bio = ekiMarchePlan.at(bioralTill)
const [cashX, cashZ] = bio.point(0, 1.711)
g.pin(
  0,
  cashX,
  cashZ,
  'ekiBioralTill',
  'mall',
  'BIO-RAL · 人工收银台',
  'BIO-RAL Checkout',
  'ビオラル 有人レジ',
  '2 号门内的超市东区收银台，与西区之间保留公共通道。',
  'A staffed checkout in the eastern half of BIO-RAL. The aisle to Entrance 2 stays open between the two halves.',
  {
    arrival: [{ x0: cashX - 0.501, x1: cashX + 0.621, z0: cashZ - 0.983, z1: cashZ + 0.983, y: 0 }],
    aliases: ['F17 レジ', 'F17 Checkout', '结账', 'レジ'],
  },
)
const market = ekiMarcheTenants.find((t) => t.code === 'F17')!
g.pin(
  EKI_Y,
  -62.4,
  17.5,
  market.id,
  'mall',
  market.zh,
  market.en,
  'ビオラル エキマルシェ大阪店',
  '紧邻 Eki Marche 大阪口的双通道开放式有机自然超市，木质天花与明装风管下陈列有机蔬果、手作熟食与烘焙食品。',
  'Walk-through dual-aisle natural supermarket right beside Eki Marche Osaka Gate featuring organic produce barrels, chilled deli cases, and timber floors under exposed white ductwork.',
  {
    arrival: [
      customerArea(ekiMarchePlan, { x0: -63.8, x1: -57.04, z0: 11.8, z1: 23.16, y: 0 }),
      customerArea(ekiMarchePlan, { x0: -54.33, x1: -50.436, z0: 11.9, z1: 23.16, y: 0 }),
    ],
    aliases: [...shopAliases(market.code), 'BIO-RAL'],
  },
)

// Preserve the old saved point on the JR side. There is no current
// Osaka outlet in the confectionery operator's store directory.
g.pin(
  0,
  -89.5,
  10,
  'ekiMaruSweets',
  'rail',
  '樱桥口 1F 闸内 · 候车区导览',
  'Sakurabashi · Concourse Guide',
  '桜橋口 1F 改札内 構内案内',
  '樱桥检票内的分层导览，附近有双面候车长椅。前往站台先上中二层。',
  'The guide beside the double-sided benches inside Sakurabashi Gate. The stairs to the mezzanine lead to the platforms.',
  { arrival: [orientedRect(0, -88.72, 10, 2.796, 4.576, 0)], aliases: ['樱桥口候车区', '駅構内図'] },
)

export const sakuraWindow = { x: -119.4, z: 31.6, yaw: Math.PI / 2, bay: 1.737 }
const sx = sakuraWindow.x + 1.38
g.pin(
  0,
  sx,
  sakuraWindow.z,
  'sakuraPaidWindow',
  'rail',
  '樱桥口 1F 闸内 · 站务室窗口',
  'Sakurabashi 1F Inside · Station Office',
  '桜橋口 1F 改札内 駅事務室窓口',
  '面向检票内通道的站务室玻璃窗，与闸外问讯窗口分开。',
  'The glazed station office window on the west side of the paid hall, separate from the outside information desk.',
  // Only the middle two bays face the service queue; the south bay
  // looks onto the separate fare adjustment machine approach.
  { arrival: [orientedRect(0, sx, sakuraWindow.z, 1.649, 2 * sakuraWindow.bay, 0)], aliases: ['问讯', 'Station staff'] },
)

for (const [i, a] of sakuraPaidBenches.entries()) {
  const site = { x: a.x, z: a.z, yaw: 0 },
    offset = 1.148
  const rows = [-1, 1].map((s) => {
    for (let j = 0; j < 6; j++) {
      const u = (j - 2.5) * 0.69
      ekiMarcheSeats.push(
        chair(site, a.id + ':' + s + ':' + j, 0, s * 0.292, u, (s * Math.PI) / 2, 0.48, s * offset, u),
      )
    }
    return orientedRect(0, a.x + s * offset, a.z, 0.794, 4.104, 0)
  })
  const pos = [
    ['南侧', 'South', '南'],
    ['中段', 'Middle', '中央'],
    ['北侧', 'North', '北'],
  ][i]
  g.pin(
    0,
    a.x + offset,
    a.z - 0.345,
    a.id,
    'rail',
    '樱桥口 1F 闸内 · ' + pos[0] + '长椅',
    'Sakurabashi 1F Inside · ' + pos[1] + ' Bench',
    '桜橋口 1F 改札内 ' + pos[2] + 'ベンチ',
    '检票内通道上的双面木质长椅，两侧均可入座。',
    'Double-sided wooden bench in the paid concourse.',
    { arrival: rows, aliases: ['休憩', '候车座椅', 'ベンチ'] },
  )
}

export const sakuraDrinks = sakuraPaidBlocks
  .filter((f) => f.id === 'sakura1fCuricoSouth' || f.id === 'sakura1fCuricoNorth')
  .map((a) => {
    const isNorth = a.id === 'sakura1fCuricoNorth'
    const zone = isNorth ? ['北侧', 'North', '北'] : ['南侧', 'South', '南']
    const centre = (a.z0 + a.z1) / 2
    function stop(dz: number, no: number) {
      const z = centre + dz,
        x = a.x0 - 1.073,
        id = a.id + (no ? '_' + no : '_bin')
      const desc = no
        ? ['饮料机 ' + no, 'Drinks ' + no, '飲料自動販売機 ' + no]
        : ['空瓶回收箱', 'Recycling Bin', '回収ボックス']
      g.pin(
        0,
        x,
        z,
        id,
        'rail',
        '樱桥口 1F 闸内 · ' + zone[0] + desc[0],
        'Sakurabashi 1F Inside · ' + zone[1] + ' ' + desc[1],
        '桜橋口 1F 改札内 ' + zone[2] + ' ' + desc[2],
        '樱桥闸内东墙的' + desc[0] + '。',
        desc[1] + ' along the east wall inside Sakurabashi Gate.',
        {
          arrival: [orientedRect(0, x, z, 1.33, no ? 0.917 : 0.671, 0)],
          aliases: no ? ['curico', 'vending', '售货机'] : ['环保', '空き缶'],
        },
      )
      return { x: a.x0 + 0.375, z, id, yaw: -Math.PI / 2, width: 1.152 }
    }
    return { ...a, machines: [-1.52, -0.34, 0.84].map((dz, i) => stop(dz, i + 1)), bin: stop(1.84, 0) }
  })

// A point anchor (not an arrival polygon) also supplies the hall name
// between the more specific bench, service window and vending stops.
g.pin(
  0,
  -103,
  -10.1,
  'sakuraHall1f',
  'rail',
  '樱桥口 1F 闸内换乘厅',
  'Sakurabashi 1F Paid Concourse',
  '桜橋口 1F 改札内コンコース',
  '站厅东侧有长椅和饮料机，向南可前往检票口和中二层楼梯。',
  'The paid hall by Sakurabashi Gate. Seats and drinks are on the east side; the gate and mezzanine stairs are to the south.',
)
export const ekiMarchePlaces: readonly Place[] = ekiMarchePlan.pins

// Counter staff standing cleanly inside shop footprints facing the shopping streets
const pi = Math.PI
export const ekiMarcheStaff: readonly (Spawn & { role: 'food' | 'retail' })[] = [
  { x: bioralTill.x + 0.162, y: 0, z: bioralTill.z, yaw: bioralTill.yaw, role: 'retail' },
  { x: maisen.x + 0.42, y: 0, z: maisen.z - 1.142, yaw: 0, role: 'food' },
  { x: -49.5, y: EKI_Y, z: -6.8, yaw: -pi / 2, role: 'retail' }, // Gate "?" Info Counter
  { x: -50.1, y: EKI_Y, z: -16.5, yaw: -pi / 2, role: 'retail' }, // G02 7-Eleven checkout
  ...ekiShopFits.flatMap((f) => f.staff),
  { x: sakuraWindow.x - 1.28, y: 0, z: sakuraWindow.z - 0.74, yaw: sakuraWindow.yaw, role: 'retail' },
]

// Stationary shoppers use the public or paid side of their own frontage.
export const ekiMarcheMeetingPoints: readonly Spawn[] = [
  { x: -51.6, y: EKI_Y, z: -6.8, yaw: pi / 2 }, // Asking at Gate Info Counter
  { x: -51.4, y: EKI_Y, z: -25.86, yaw: pi / 2 }, // Browsing G02 7-Eleven Heart-in
  { x: -62.4, y: EKI_Y, z: 15.6, yaw: pi / 2 }, // Browsing F17 BIO-RAL produce
  { x: -57.8, y: EKI_Y, z: 18.4, yaw: -pi / 2 }, // Browsing F17 BIO-RAL deli
  { x: -66.4, y: EKI_Y, z: -8.8, yaw: -pi / 2 }, // Ordering at R12 With Green
  { x: -58.4, y: EKI_Y, z: -7.0, yaw: -pi / 2 }, // Pausing at Eki Maru Hiroba
  { x: -66.3, y: EKI_Y, z: 12.14, yaw: -pi / 2 }, // Shopping at F14 Maikon
  { x: -73.25, y: EKI_Y, z: -32.2, yaw: 0 }, // Viewing R16 Romantei menu
  { x: -75.3, y: EKI_Y, z: 15.5, yaw: -pi / 2 }, // Outside G01 Eki Donki
  { x: -73.6, y: EKI_Y, z: 33.6, yaw: -pi / 2 }, // Outside R01 Starbucks
  { x: -88.2, y: EKI_Y, z: 10.0, yaw: pi / 2 }, // Reading the paid hall directory
]
