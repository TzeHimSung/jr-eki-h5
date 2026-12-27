import { orientedRect } from '../../../core/world.ts'
import { healthRoom } from './dotHealthLayout.ts'
import { courtFront, courtLip, courtRise } from './southCourtLayout.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// Pure-Node spatial & collision layout for JR Osaka Station 1F:
// 1. Walk-in Central Service Core (stationService footprint x∈[10,46], z∈[-43,-13])
// 2. Two-door cafe & separate premises in the north block of Central Court
// 3. Activated East 7 m Passage (x∈[46,53], z∈[-60,46])
// 4. Central Gate Paid Hall amenities & overhead wayfinding (x∈[-48,-17], z∈[-60,46])
// ZERO three or core/art.ts imports so tools/bake.mjs and Node tests load this directly.

export type RectBounds = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type SolidBox = {
  readonly id: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly h: number
  readonly kind:
    | 'pier'
    | 'glassWall'
    | 'solidWall'
    | 'counter'
    | 'ticketBank'
    | 'stanchion'
    | 'kiosk'
    | 'locker'
    | 'island'
    | 'chillerWall'
    | 'cashier'
    | 'tenantBox'
    | 'infoRail'
    | 'stampDesk'
    | 'aed'
    | 'vending'
    | 'bench'
    | 'brochureRack'
}

export const CENTRAL_Y = 0
export const INTERIOR_FLOOR_Y = 0.025
export const INTERIOR_CEILING_Y = 4.2

export const SERVICE_BOUNDS: RectBounds = { x0: 10, x1: 46, z0: -43, z1: -13 }
export const COURT_BOUNDS: RectBounds = { x0: 10, x1: 46, z0: 9, z1: 34 }
export const EAST_PASSAGE_BOUNDS: RectBounds = { x0: 46, x1: 53, z0: -60, z1: 46 }
export const PAID_HALL_BOUNDS: RectBounds = { x0: -48, x1: -17, z0: -60, z1: 46 }

// Camera ceiling rooms to register in cameraCeilings.ts (clear height below y=4.20 soffit)
export const centralCameraRooms = [
  { id: 'centralServiceHall', ...SERVICE_BOUNDS, y: 0, clear: 4.02, top: 4.35 },
  { id: 'centralCourtHall', ...COURT_BOUNDS, y: 0, clear: 4.02, top: 4.35 },
] as const

// ── 1. Central Service Core (x∈[10,46], z∈[-43,-13]) ──

export const servicePiers: readonly { id: string; x: number; z: number; sconce: ('N' | 'S' | 'E' | 'W')[] }[] = [
  // West facade (facing Central N-S concourse)
  { id: 'spNW', x: 10.52, z: -42.48, sconce: ['W', 'N'] },
  { id: 'spW1', x: 10.52, z: -33.5, sconce: ['W'] },
  { id: 'spW2', x: 10.52, z: -27.4, sconce: ['W'] },
  { id: 'spW3', x: 10.52, z: -21.5, sconce: ['W'] },
  { id: 'spSW', x: 10.52, z: -13.52, sconce: ['W', 'S'] },
  // South facade (facing 22 m Central E-W concourse)
  { id: 'spS1', x: 17.5, z: -13.52, sconce: ['S'] },
  { id: 'spS2', x: 25.5, z: -13.52, sconce: ['S'] },
  { id: 'spS3', x: 33.5, z: -13.52, sconce: ['S'] },
  { id: 'spS4', x: 40.5, z: -13.52, sconce: ['S'] },
  { id: 'spSE', x: 45.48, z: -13.52, sconce: ['S', 'E'] },
  // North facade (facing LUCUA 1F / North concourse)
  { id: 'spN1', x: 22.5, z: -42.48, sconce: ['N'] },
  { id: 'spN2', x: 30.5, z: -42.48, sconce: ['N'] },
  { id: 'spN3', x: 39.8, z: -42.48, sconce: ['N'] },
  { id: 'spNE', x: 45.48, z: -42.48, sconce: ['N', 'E'] },
  // East facade (facing East 7 m Passage)
  { id: 'spE1', x: 45.48, z: -34.2, sconce: ['E'] },
  { id: 'spE2', x: 45.48, z: -26.5, sconce: ['E'] },
  { id: 'spE3', x: 45.48, z: -21.0, sconce: ['E'] },
] as const

// West facade: two independent TiS sliders, then the glazed tourism
// entrance and the open, counter-only railway information bay.
const westDoor = (id: string, z: number, width: number, stripe: number) =>
  ({ id, x: 10.251, y: 0, z, yaw: -Math.PI / 2, width, stripe, height: 2.51 })
export const tisPassDoor = westDoor('tisPass', -40.1, 1.72, 0x144e9e)
export const tisExchangeDoor = westDoor('tisExchange', -35.86, 1.72, 0x144e9e)
export const tourismDoor = westDoor('tourism', -30.4, 2.36, 0xc38536)
export const crostaDoor = {
  id: 'crosta', x: 35.2, y: 0, z: -42.116, yaw: Math.PI, width: 2.44,
  height: 2.52, stripe: 0x96c5cf, trim: 0xbdc9cd,
}
export const tisNorthDoor = { id:'tisNorth', x:13.39, y:0, z:-42.66, yaw:Math.PI, width:2.04, stripe:0x174fa0 }
export const centralDoors = [tisPassDoor, tisExchangeDoor, tourismDoor, crostaDoor, tisNorthDoor]
export const receptionGlass = [
  { start: -41.96, end: -38.38, door: tisPassDoor },
  { start: -37.6, end: -34.02, door: tisExchangeDoor },
  { start: -32.98, end: -27.92, door: tourismDoor },
].flatMap(({ start, end, door }) => [
  { z0: start, z1: door.z - door.width/2, door },
  { z0: door.z + door.width/2, z1: end, door },
])
export const centralWindows = { x0: 23.2, x1: 40.4, count: 7, front: -23.8 }
export const tisRoom = { y: 0, x0:10.38, x1:19.2, z0:-42.42, z1:-33.65 }
export const tisWifi = { x:18.83, z:-38.33, w:0.72, d:0.71 }
export const tisExchange = [13.94, 12.63]
export const receptionPartitions = [
  { id: 'tisNorth1', x0: 11.04, x1: tisNorthDoor.x-tisNorthDoor.width/2, z0: -42.58, z1: -42.26 },
  { id: 'tisNorth2', x0: tisNorthDoor.x+tisNorthDoor.width/2, x1: 21.98, z0: -42.58, z1: -42.26 },
  { id: 'ticketEast', x0: 45.25, x1: 45.76, z0: -20.48, z1: -14.04 },
  { id: 'tisTourism', x0: 11.04, x1: 23.02, z0: -33.65, z1: -33.35 },
  { id: 'tourismTickets', x0: 11.04, x1: 23.02, z0: -21.64, z1: -21.36 },
  { id: 'tourismBack', x0: 22.8, x1: 23.02, z0: -33.35, z1: -21.64 },
  { id: 'crostaWest', x0: 30, x1: 30.24, z0: -42.24, z1: -36.3 },
  { id: 'crostaEast', x0: 39.6, x1: 39.8, z0: -42.24, z1: -36.3 },
]
export const centralTicketPitch = 1.22
const reserved = { zh: '绿色售票机', jp: 'みどりの券売機', en: 'Reserved Seat Tickets', kind: 'midori' } as const
const pickup = { zh: '5489 / EX 取票机', jp: '5489・EX 受取機', en: '5489 / EX Ticket Pick-up', kind: 'pickup' } as const
const regular = { zh: '普通售票机', jp: '定期券・乗車券', en: 'Commuter Pass / Tickets', kind: 'regular' } as const
export const centralTicketBanks = [
  { id:'W', x:12.95, z:-18.7, side:-1, zh:'中央通道', en:'Central Concourse', jp:'中央通路側',
    machines:[reserved,reserved,pickup,regular] },
  { id:'H', x:13.85, z:-18.7, side:1, zh:'中央售票厅西', en:'Central Ticket Hall West', jp:'中央きっぷうりば 西側',
    machines:[pickup,reserved,reserved,regular] },
  { id:'E', x:44.62, z:-23.6, side:-1, zh:'中央售票厅东', en:'Central Ticket Hall East', jp:'中央きっぷうりば 東側',
    machines:[reserved,pickup,reserved] },
] as const

export const serviceSolids: readonly SolidBox[] = [
  // Perimeter travertine piers (1.04 x 1.04 m, flush within x∈[10,46], z∈[-43,-13])
  ...servicePiers.map((p) => ({
    id: p.id,
    x0: p.x - 0.52,
    x1: p.x + 0.52,
    z0: p.z - 0.52,
    z1: p.z + 0.52,
    h: 4.12,
    kind: 'pier' as const,
  })),

  ...receptionGlass.map(({z0, z1, door}, i) => ({
    id: door.id + 'Pane' + i, x0: 10.3, x1: 10.46, z0, z1, h: 3.1, kind: 'glassWall' as const,
  })),
  ...receptionPartitions.map((p) => ({ ...p, h: 4.1, kind: 'solidWall' as const })),
  { id: 'svTisBlue', x0: 10.08, x1: 10.51, z0: -38.38, z1: -37.6, h: 3.1, kind: 'solidWall' },
  { id: 'svTisExchange', x0: 11.89, x1: 14.67, z0: -34.39, z1: -33.65, h: 2.3, kind: 'ticketBank' },
  { id:'tisWifi', x0:tisWifi.x-tisWifi.w/2,x1:tisWifi.x+tisWifi.w/2,z0:tisWifi.z-tisWifi.d/2,z1:tisWifi.z+tisWifi.d/2,h:1.76,kind:'kiosk' },
  { id: 'svTisBrochures', x0: 15.5, x1: 17.65, z0: -42.26, z1: -41.74, h: 1.3, kind: 'brochureRack' },
  { id: 'svTourismDesk', x0: 10.24, x1: 12.68, z0: -26.88, z1: -22.02, h: 1.18, kind: 'counter' },
  { id: 'svTourismRack', x0: 13.96, x1: 17.41, z0: -33.35, z1: -32.84, h: 1.31, kind: 'brochureRack' },

  // South facade glazed side-light at SE map corner (all 4 main portals stay 4.8..7.0 m wide open)
  { id: 'svWallS_seShowcase', x0: 41.02, x1: 44.96, z0: -13.78, z1: -13.28, h: 3.1, kind: 'glassWall' },

  // Crosta is entered only from the north concourse.
  { id: 'svWallN_crostaW', x0: 31.02, x1: crostaDoor.x - crostaDoor.width / 2, z0: -42.58, z1: -42.22, h: 3.1, kind: 'solidWall' },
  { id: 'svWallN_crostaE', x0: crostaDoor.x + crostaDoor.width / 2, x1: 39.28, z0: -42.58, z1: -42.22, h: 3.1, kind: 'solidWall' },

  // The restrooms behind the ticket office enter separately on the east.
  { id: 'svWallE_midoriBack', x0: 45.22, x1: 45.78, z0: -25.98, z1: -21.52, h: 3.1, kind: 'solidWall' },

  { id: 'svCounter_tis', x0: 19.2, x1: 23.02, z0: -42.23, z1: -38.5, h: 2.6, kind: 'counter' },
  { id: 'svCounter_fx', x0: 19.2, x1: 23.02, z0: -38.5, z1: -33.65, h: 2.4, kind: 'counter' },

  // Travel Service Center OSAKA: OSAKA CONVENTION & TOURISM BUREAU + JR Information counters
  { id: 'svCounter_tourism', x0: 20.4, x1: 23.02, z0: -32.4, z1: -27.5, h: 2.5, kind: 'counter' },
  { id: 'svCounter_touristMap', x0: 20.4, x1: 23.02, z0: -27.3, z1: -23.0, h: 2.5, kind: 'counter' },
  // Sightseeing digital kiosk tucked flush inside center west pier (zero aisle obstruction)
  { id: 'svKiosk_tscDisplay', x0: 11.1, x1: 11.7, z0: -27.9, z1: -26.9, h: 1.78, kind: 'kiosk' },

  // West Automatic Ticket Machine back-to-back island (coordinated with jrTicketing.ts)
  // West face: x=12.4 facing Central Gate; East face: x=14.4 facing walk-in Midori hall
  { id: 'svTicket_westBank', x0: 12.2, x1: 14.6, z0: -21.3, z1: -16.1, h: 2.7, kind: 'ticketBank' },

  // Crosta Osaka baggage counter + backroom storage core (z∈[-37.6,-26.0], flush with Midori backwall)
  { id: 'svCore_crostaRoom', x0: 29.98, x1: 39.8, z0: -36.3, z1: -26.0, h: 4.12, kind: 'solidWall' },
  { id: 'svCounter_crosta', x0: 31.1, x1: 39.2, z0: -37.6, z1: -36.3, h: 1.35, kind: 'counter' },

  // Walk-in Midori-no-Madoguchi staffed counter booths (7 curved/divided stations facing South)
  { id: 'svCounter_midori', x0: centralWindows.x0, x1: centralWindows.x1, z0: -26.0, z1: centralWindows.front, h: 2.4, kind: 'counter' },
  // East wall express ticket machine bank (3 machines facing West into Midori hall)
  { id: 'svTicket_eastBank', x0: 43.9, x1: 45.2, z0: -25.6, z1: -21.6, h: 2.5, kind: 'ticketBank' },
  // Queue belt stanchion lanes + blue/lime directional stands (4.0 m clearance to counters, 5.3 m to south portals, 4.4 m center aisle)
  { id: 'svQueue_west', x0: 24.2, x1: 28.6, z0: -19.9, z1: -18.7, h: 1.55, kind: 'stanchion' },
  { id: 'svQueue_east', x0: 33.0, x1: 37.4, z0: -19.9, z1: -18.7, h: 1.55, kind: 'stanchion' },
] as const

// ── 3. East 7 m Passage (x∈[46,53], z∈[-60,46]) ──

export const eastPassagePanels: readonly { id: string; z: number; jp: string; en: string }[] = [
  { id: 'epMapN', z: -48.0, jp: '大阪駅 1F 構内案内図', en: 'Osaka Station 1F Directory Map' },
  { id: 'epMapSvc', z: -14.91, jp: '中央きっぷうりば・手荷物預り', en: 'Ticket Office & Baggage Storage' },
  { id: 'epMapMid', z: -2.0, jp: '御堂筋口・中央口 乗換案内', en: 'Midosuji & Central Gate Guide' },
] as const

export const eastPassageSolids: readonly SolidBox[] = eastPassagePanels.map((p) => ({
  id: p.id,
  x0: 52.52,
  x1: 52.84,
  z0: p.z - 1.3,
  z1: p.z + 1.3,
  h: 2.35,
  kind: 'infoRail',
}))

// ── 4. Central Gate Paid Hall (x∈[-48,-17], z∈[-60,46], y=0) ──
// Strictly clear of all 4 M2 stairs (x∈[-29,-23], z∈{-27,-7,11,30}),
// Central Gate (x=-17, z∈[-13.44,15.44]), Eki Marche Gate (x=-48, z∈[-10.44,18.44]),
// centralPaidNorth (z=-59.2), and centralPaidSouth (z=45.25).

export const paidHallAeds = [
  { id: 'centralPaidAedWest', x: -47.45, z: -14.2, w: 0.56, d: 0.9, h: 1.85, face: 'east' as 'east' | 'west' },
] as const

export const paidHallBrochureRack = {
  id: 'centralPaidBrochures',
  x: -47.35,
  z: -17.5,
  w: 0.72,
  d: 2.4,
  h: 1.48,
  face: 'east' as const,
} as const

export const paidHallVending = [
  { id: 'centralPaidCuricoNE', x: -17.95, z: -37.5, w: 1.1, d: 3.8, h: 2.02, face: 'west' as const, count: 3 },
  { id: 'centralPaidCuricoSW', x: -47.25, z: 25.8, w: 1.1, d: 3.2, h: 2.02, face: 'east' as const, count: 2 },
] as const

export const paidHallBenches = [
  { id: 'centralPaidBenchN', x: -36.0, z: -27.0, w: 1.5, d: 4.2, h: 0.88, style: 'island' as const },
  { id: 'centralPaidBenchMidN', x: -36.0, z: -12.0, w: 1.5, d: 3.6, h: 0.88, style: 'island' as const },
  { id: 'centralPaidBenchS', x: -36.0, z: 26.0, w: 1.5, d: 4.2, h: 0.88, style: 'island' as const },
  { id: 'centralPaidBenchE', x: -17.9, z: 36.5, w: 0.9, d: 3.8, h: 0.88, style: 'wallWest' as const },
] as const

export const paidHallSolids: readonly SolidBox[] = [
  ...paidHallAeds.map((a) => ({
    id: a.id,
    x0: a.x - a.w / 2,
    x1: a.x + a.w / 2,
    z0: a.z - a.d / 2,
    z1: a.z + a.d / 2,
    h: a.h,
    kind: 'aed' as const,
  })),
  {
    id: paidHallBrochureRack.id,
    x0: paidHallBrochureRack.x - paidHallBrochureRack.w / 2,
    x1: paidHallBrochureRack.x + paidHallBrochureRack.w / 2,
    z0: paidHallBrochureRack.z - paidHallBrochureRack.d / 2,
    z1: paidHallBrochureRack.z + paidHallBrochureRack.d / 2,
    h: paidHallBrochureRack.h,
    kind: 'brochureRack',
  },
  ...paidHallVending.map((v) => ({
    id: v.id,
    x0: v.x - v.w / 2,
    x1: v.x + v.w / 2,
    z0: v.z - v.d / 2,
    z1: v.z + v.d / 2,
    h: v.h,
    kind: 'vending' as const,
  })),
  ...paidHallBenches.map((b) => ({
    id: b.id,
    x0: b.x - b.w / 2,
    x1: b.x + b.w / 2,
    z0: b.z - b.d / 2,
    z1: b.z + b.d / 2,
    h: b.h,
    kind: 'bench' as const,
  })),
] as const

// ── Staff positions behind service & retail counters (optional spread into world.ts staff) ──
export const centralServiceStaff = [
  { x: 21.82, y: 0, z: -30.5, yaw: -Math.PI / 2, role: 'retail' as const },
  { x: 11.85, y: 0, z: -24.52, yaw: -Math.PI / 2, role: 'retail' as const },
  { x: 20.78, y: 0, z: -40.15, yaw: -Math.PI / 2, role: 'retail' as const },
  { x: 20.78, y: 0, z: -36.2, yaw: -Math.PI / 2, role: 'retail' as const },
  // Midori-no-Madoguchi staffed booths
  { x: 26.2, y: 0, z: -25.1, yaw: 0, role: 'retail' as const },
  { x: 31.2, y: 0, z: -25.1, yaw: 0, role: 'retail' as const },
  { x: 36.2, y: 0, z: -25.1, yaw: 0, role: 'retail' as const },
  // Crosta Osaka Baggage Storage
  { x: 35.2, y: 0, z: -36.56, yaw: Math.PI, role: 'retail' as const },
] as const

// ── Floorplan assembly (areas stays empty because layout.ts already defines continuous
//    1F hall x∈[-17,53] and paid x∈[-48,-17] walkable surfaces without duplicate ceilings) ──
export const centralServicePlan = floorplan()
const g = centralServicePlan.at()

for (const box of [...serviceSolids, ...eastPassageSolids, ...paidHallSolids]) {
  g.block(CENTRAL_Y, (box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2, box.x1 - box.x0, box.z1 - box.z0, 0, box.h)
}

const { display } = healthRoom
g.block(0,(display.x0+display.x1)/2,display.z-0.207,display.x1-display.x0,0.414,0,3.96)
// Pedestrian crowd lanes through walk-in service hall, walk-through Central Court, East Passage & Paid Hall
g.lane(0, -8.0, -2.0, 49.5, -2.0, 12) // Central 22 m E-W concourse spine
g.lane(0, 49.5, -54.0, 49.5, 42.0, 10) // Activated East 7 m N-S passage
g.lane(0, 10.7, -30.4, 18.7, -30.4, 2)
g.lane(0, 21.5, -15.8, 42.5, -15.8, 5) // Midori south walk-in apron
g.lane(0, 10.2, 37.5, 49.5, 37.5, 8) // Public cross-aisle, not through the stores
g.lane(0, -34.4, -52.0, -34.4, 40.0, 8) // Central Gate Paid Hall N-S circulation (clear of benches at x=-36)
g.lane(0, -44.5, 2.5, -31.5, 2.5, 4) // Eki Marche gate to the 5/6 escalators

// The indoor rooms and their individual service positions have disjoint
// arrival areas: looking through the facade does not end a guided walk.
function service(id: string, x: number, z: number, w: number, d: number,
  zh: string, en: string, jp: string, info: string, english: string, aliases: string[] = []) {
  g.pin(0, x, z, id, 'rail', zh, en, jp, info, english,
    { arrival: [orientedRect(0, x, z, w, d, 0)], aliases })
}

service('travelServiceCenter', 15.8, -28.1, 4.35, 6.7,
  '中央口 · 大阪观光案内所', 'Tourist Information Osaka · Central Gate', '大阪観光案内所・Travel Service Center OSAKA',
  '中央口正对面，玻璃门内的观光服务厅。铁路问讯柜台在入口右侧，绿色窗口在楼角以南。',
  'Tourist information behind the glass doors opposite Central Gate. The railway desk faces the concourse to the right.',
  ['旅游服务中心','鉄道・大阪観光案内所','观光问讯','Travel Service Center'])
service('tourismCounter', 19.26, -30.06, 1.62, 4.17,
  '大阪观光案内所 · 咨询台', 'Osaka Visitor Information Desk', '大阪観光案内所 相談カウンター',
  '观光案内所内的橙色柜台，提供城市地图与游客咨询。', 'The orange visitor desk inside the tourist information room.')
service('tourismKiosk', 12.45, -27.43, 1.04, 1.18,
  '大阪观光案内所 · 电子导览', 'Osaka Tourist Guide Screen', '大阪観光案内所 デジタル案内',
  '信息厅玻璃门内，柱旁的斜面电子屏。', 'Sloped information screen inside, beside the entrance pillar.')
service('railInfoCentral', 9.08, -24.45, 1.61, 4.06,
  '中央口 · JR 铁路问讯台', 'Central Gate · JR Rail Information', '中央口 鉄道案内所',
  '朝向中央通道的开放式服务柜台，在观光案内所门旁。', 'Open counter facing the main concourse beside Tourist Information.',
  ['铁路案内所','JR Information'])
service('tisOsaka', 15.56, -37.76, 2.44, 5.77,
  '日本旅行 TiS 大阪支店', 'Nippon Travel Agency · TiS Osaka', '日本旅行 TiS大阪支店',
  '中央口闸外，西面有两扇玻璃门，另有一处北门通往 LUCUA 侧通道。店内设旅行咨询、访日旅客专柜与外币兑换。',
  'Travel agency with two sliding entrances on the west, a separate north door, a visitor desk and currency exchange.',
  ['旅游咨询','旅行代理店','TiS Osaka'])
service('tisWifiBox', 17.52, -38.33, 1.312, 1.1,
  'TiS 大阪 · WiFiBOX 租还机', 'TiS Osaka · WiFiBOX', 'WiFiBOX 日本旅行 TiS大阪店',
  '旅行柜台与兑换柜之间的自助借还设备。','Wireless router pickup and return station in the travel agency.',
  ['移动 Wi-Fi','レンタルWiFi','router rental'])
service('tisJrPass', 18.13, -40.34, 1.51, 2.54,
  'TiS 大阪 · 访日旅客专柜', 'TiS Osaka · Inbound Travel Desk', 'TiS大阪 訪日外国人専用カウンター',
  '日本旅行北侧入口内，旅行与 JR 铁路周游券咨询。', 'Rail passes and visitor services inside the northern TiS doorway.',
  ['JAPAN RAIL PASS','JR-WEST RAIL PASS','访日游客'])
service('tisTravelex', 18.16, -35.94, 1.49, 3.27,
  'Travelex 外币兑换 · TiS 大阪', 'Travelex · TiS Osaka', 'トラベレックス TiS大阪店',
  '日本旅行 2 号门内侧的蓝白外币兑换柜台。', 'Blue and white foreign exchange counter inside TiS entrance 2.',
  ['货币兑换','外貨両替','Currency Exchange'])
for (const [i,x] of tisExchange.entries()) {
  const n = 'XA' + (i + 1)
  service('tis'+n, x, -35.31, 1.19, 1.24,
    'TiS 大阪 · JR 电子票取票机 '+n, 'TiS Osaka · JR E-Ticket Exchange '+n, 'TiS大阪 JR E-Ticket 引換機 '+n,
    '日本旅行 2 号门内的 JR 电子票兑换终端。', 'E-ticket exchange just inside the TiS currency exchange entrance.',
    ['JR E-Ticket exchange','取票机',n])
}

service('centralMidori', 30.8, -16.2, 8.6, 3.58,
  '中央绿色窗口 · 售票大厅', 'Central JR Ticket Office (Midori-no-Madoguchi)', '中央きっぷうりば・みどりの窓口',
  '中央口东侧的售票大厅。面南的入口通往人工窗口、排队区及自助售取票机。',
  'South-facing ticket hall east of Central Gate with staffed counters, queue lanes and ticket machines.',
  ['JR Ticket Office','绿色窗口','みどりの窓口'])
const cw = centralWindows
for (let i = 0; i < cw.count; ++i) {
  const x = cw.x0 + (cw.x1 - cw.x0) * (i+0.5)/cw.count
  const n = i+1
  service('centralWindow'+n, x, cw.front+1.24, 2.22, 1.51,
    '中央绿色窗口 '+n, 'Central Ticket Counter '+n, '中央きっぷうりば 窓口 '+n,
    '售票厅内从西数的第 '+n+' 个人工窗口。', 'Staffed ticket counter '+n+' from the west in the main ticket hall.')
}
for (const bank of centralTicketBanks) {
  const n = bank.machines.length
  for (const [i,m] of bank.machines.entries()) {
    const t = (i-(n-1)/2) * centralTicketPitch
    const k = ' ' + (i + 1)
    service('centralMachine'+bank.id+(i+1), bank.x + 1.795*bank.side, bank.z - t * bank.side, 1.38, 1.075,
      bank.zh+' · '+m.zh+k, bank.en+' · '+m.en+k, bank.jp+' '+m.jp+k,
      '面向'+bank.zh+'机列，从左数第 '+(i+1)+' 台。', bank.en+', position '+(i+1)+' from the left facing the machines.',
      m.kind === 'regular' ? ['券売機','售票机'] : ['e5489','EXサービス','Ticket machine','取票机','指定席'])
  }
}

service('centralCrosta', 35.2, -40.2, 6.5, 3.58,
  'Crosta 大阪 · 行李寄存处', 'Crosta Osaka Baggage Storage', 'Crosta大阪 手荷物一時預り所',
  '中央服务区北侧，入口面向 LUCUA。傍晚可在柜台办理行李存取；送往市内酒店的当日件已过受理时间。',
  'Baggage counter facing LUCUA. Storage and collection are available this evening, after the cut-off for same-day hotel delivery.',
  ['クロスタ','行李托运','Luggage storage'])

// These public rooms contain smaller, separately searchable services.
// The room owns its remaining floor, not just the metre around its label.
const rooms = [
  { id:'tisOsaka', ...tisRoom },
  { id:'centralMidori', y:0,x0:14.7,x1:45.25,z0:-23.8,z1:-13.68 },
  { id:'travelServiceCenter',y:0,x0:10.69,x1:22.8,z0:-33.35,z1:-21.64 },
  { id:'centralCrosta', y:0,x0:30.25,x1:39.6,z0:-41.99,z1:-37.6 },
]
const members = centralServicePlan.pins.filter((p) => !rooms.some((r)=>r.id===p.id))
for (const {id,...room} of rooms) {
  const overlap = (a: RectBounds) => a.x0 < room.x1 && a.x1 > room.x0 && a.z0 < room.z1 && a.z1 > room.z0
  const exclude = [
    ...centralServicePlan.fixtures.filter(overlap),
    ...members.flatMap((p) => p.arrival ?? []).filter(overlap),
  ]
  centralServicePlan.pins.find((p)=>p.id===id)!.arrival = [{...room,exclude}]
}

// Broad concourse names give the player an orientation between destinations.
// A more specific service or room takes precedence in world.zone.
function passage(area: RectBounds, ...args: Parameters<typeof g.pin>) {
  g.pin(...args)
  return { area:{...area,y:args[0]}, pin:centralServicePlan.pins.at(-1)! }
}

export const centralPassages = [
  passage({x0:10,x1:47.2,z0:courtFront,z1:courtLip.end},courtRise,27.416,59.514,'centralCourtSouth','rail',
    '中央商业厅南廊','Central Court · South Arcade','セントラルコート 南通路',
    '服装店与南楼之间的横廊。往西是中央南口，东侧下短阶可到南口检票口。',
    'Passage between the clothing stores and the South Gate Building. Go west to Central South or down the steps east to the JR South Gate.'),
  passage({...EAST_PASSAGE_BOUNDS,z1:courtFront},0,49.5,-3.61,'centralEastPassage','rail',
    '中央厅东侧通道','Central East Passage','中央コンコース 東側通路',
    '沿售票厅与中央商业厅东侧通往南口，沿途有洗手间、银行和寄存柜。',
    'Passage east of the ticket hall and Central Court, past the toilets, ATMs and lockers towards South Gate.'),
  passage({x0:10,x1:46,z0:-13,z1:9},0,26.429,0.18,'centralTicketAisle','rail',
    '中央售票厅前横廊','Central Ticket Hall Passage','中央きっぷうりば前 通路',
    '隔着横廊，中央售票厅与便利店及便当柜台相对。','The ticket office faces the souvenir market and bento counter across this public passage.'),
  passage({x0:10,x1:46,z0:34,z1:40.66},0,25.761,37.525,'centralCourt','mall',
    '中央商业厅','Central Court','セントラルコート',
    '中央通道东面的横廊。北侧是便利店及咖啡店，南侧是生活杂货店和地下街楼梯。',
    'Cross-aisle east of the Central Concourse, between the cafes and the shops beside the stairs to CROST.',
    {aliases:['中央商街','中央商场','Central Court Osaka']}),
  passage({x0:-5.413,x1:10,z0:-60,z1:courtLip.end},0,3.256,-17.853,'centralConcourse','rail',
    '大阪站中央通道','Osaka Station Central Concourse','大阪駅 中央コンコース',
    '连接中央北口和中央南口的闸外通道，中央检票口在西侧，售票厅在东侧。',
    'The unpaid concourse from Central North to Central South. The JR gates line its west side and the ticket hall is to the east.',
    {aliases:['中央通路','中央コンコース','中央大厅']}),
]
