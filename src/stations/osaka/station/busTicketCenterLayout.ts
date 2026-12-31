import type { Point, Seat } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import type { SurveySpot } from '../surveySpots.ts'
import type { PublicDoor } from './publicDoor.ts'

type BusRun = {
  readonly min: number
  readonly bay: string
  readonly serviceJp: string
  readonly serviceEn: string
  readonly destJp: string
  readonly destEn: string
}

// Representative West Japan JR Bus departures from Osaka Station JR Highway Bus Terminal.
const BUS_SCHEDULE: readonly BusRun[] = [
  { min: 18 * 60 + 20, bay: '1', serviceJp: '有馬エクスプレス', serviceEn: 'Arima Express', destJp: '有馬温泉', destEn: 'Arima Onsen' },
  { min: 18 * 60 + 30, bay: '3', serviceJp: '阿波エクスプレス', serviceEn: 'Awa Express', destJp: '徳島駅', destEn: 'Tokushima' },
  { min: 18 * 60 + 40, bay: '2', serviceJp: '高松エクスプレス', serviceEn: 'Takamatsu Exp.', destJp: '高松駅', destEn: 'Takamatsu' },
  { min: 18 * 60 + 50, bay: '5', serviceJp: '中国ハイウェイ', serviceEn: 'Chugoku Hwy', destJp: '津山駅', destEn: 'Tsuyama' },
  { min: 19 * 60 + 0, bay: '4', serviceJp: '北陸道昼特急', serviceEn: 'Hokuriku Exp.', destJp: '金沢駅', destEn: 'Kanazawa' },
  { min: 19 * 60 + 15, bay: '6', serviceJp: 'グラン昼特急', serviceEn: 'Gran Express', destJp: '広島駅', destEn: 'Hiroshima' },
  { min: 19 * 60 + 30, bay: '2', serviceJp: '松山エクスプレス', serviceEn: 'Matsuyama Exp.', destJp: '松山駅', destEn: 'Matsuyama' },
  { min: 20 * 60 + 0, bay: '1', serviceJp: '有馬エクスプレス', serviceEn: 'Arima Express', destJp: '有馬温泉', destEn: 'Arima Onsen' },
  { min: 20 * 60 + 10, bay: '7', serviceJp: '神戸エクスプレス', serviceEn: 'Kobe Express', destJp: '三宮', destEn: 'Sannomiya' },
  { min: 20 * 60 + 30, bay: '8', serviceJp: '山陽ドリーム', serviceEn: 'Sanyo Dream', destJp: '岡山駅', destEn: 'Okayama' },
  { min: 21 * 60 + 10, bay: '1', serviceJp: 'グランドリーム', serviceEn: 'Gran Dream', destJp: '東京・バスタ新宿', destEn: 'Tokyo / Shinjuku' },
  { min: 21 * 60 + 40, bay: '4', serviceJp: '青春エコドリーム', serviceEn: 'Seishun Dream', destJp: '東京駅日本橋口', destEn: 'Tokyo Station' },
  { min: 22 * 60 + 10, bay: '3', serviceJp: '北陸ドリーム', serviceEn: 'Hokuriku Dream', destJp: '金沢・富山', destEn: 'Kanazawa / Toyama' },
  { min: 22 * 60 + 40, bay: '1', serviceJp: 'グランドリーム', serviceEn: 'Gran Dream', destJp: '東京駅・新宿', destEn: 'Tokyo / Shinjuku' },
  { min: 7 * 60 + 0, bay: '1', serviceJp: 'グラン昼特急', serviceEn: 'Gran Daytime', destJp: 'バスタ新宿・東京', destEn: 'Shinjuku / Tokyo' },
  { min: 8 * 60 + 10, bay: '4', serviceJp: '北陸道グラン昼特急', serviceEn: 'Hokuriku Gran', destJp: '金沢駅', destEn: 'Kanazawa' },
  { min: 9 * 60 + 30, bay: '1', serviceJp: '有馬エクスプレス', serviceEn: 'Arima Express', destJp: '有馬温泉', destEn: 'Arima Onsen' },
  { min: 12 * 60 + 0, bay: '2', serviceJp: '高松エクスプレス', serviceEn: 'Takamatsu Exp.', destJp: '高松駅', destEn: 'Takamatsu' },
  { min: 15 * 60 + 10, bay: '3', serviceJp: '阿波エクスプレス', serviceEn: 'Awa Express', destJp: '徳島駅', destEn: 'Tokushima' },
  { min: 17 * 60 + 30, bay: '1', serviceJp: '有馬エクスプレス', serviceEn: 'Arima Express', destJp: '有馬温泉', destEn: 'Arima Onsen' },
]

// The counter, concourse directory and bay LCDs share one simulated day.
export function nextBusRuns(minute: number) {
  return BUS_SCHEDULE.map(r => {
    const delta = r.min - minute
    return { r, delta: delta < -2 ? delta + 1440 : delta }
  }).sort((a, b) => a.delta - b.delta)
}

// Pure-Node spatial, collision, seating and pin layout for 1F JR Highway Bus
// Ticket Center & Waiting Room (大阪駅 JR高速バスチケットセンター・待合室) on the
// northwest ground frontage of North Gate Building opposite JR Bus Bay 1,
// aligned flush with LUCUA 1100 1F (z1=-77.55, height=4.02) and LUCUA East
// north face (z0=-82.15), cleanly clear behind the z=-77 colonnade piers.
// ZERO Three.js imports so tools/bake.mjs and Node tests load this directly.

export const BUS_CENTER_BOUNDS = {
  x0: -116.6,
  x1: -99.4,
  z0: -82.15,
  z1: -77.55,
  y: 0,
  height: 4.02,
} as const

export const busCenterCeiling = {
  id: 'jrBusTicketCenterCeiling',
  x0: BUS_CENTER_BOUNDS.x0,
  x1: BUS_CENTER_BOUNDS.x1,
  z0: BUS_CENTER_BOUNDS.z0,
  z1: BUS_CENTER_BOUNDS.z1,
  y: 0,
  clear: 3.48,
  top: 4.08,
} as const

// Centered at x=-108.9 — midway between the z=-77 colonnade columns at
// x=-112.0 and x=-105.8, opening directly to JR Bus Bay 1 (north) and
// the 1F North Concourse (south).
export const busCenterNorthDoor: PublicDoor = {
  id: 'busCenterNorth',
  x: -108.9,
  y: 0,
  z: -82.09,
  yaw: Math.PI,
  width: 2.04,
  height: 2.38,
  trim: 0x3b444c,
  stripe: 0x155fa0,
  inner: 1.55,
  outer: 2.05,
}

export const busCenterSouthDoor: PublicDoor = {
  id: 'busCenterSouth',
  x: -108.9,
  y: 0,
  z: -77.61,
  yaw: 0,
  width: 2.04,
  height: 2.38,
  trim: 0x3b444c,
  stripe: 0x155fa0,
  inner: 1.55,
  outer: 2.05,
}

export const busCenterDoors = [busCenterNorthDoor, busCenterSouthDoor] as const

export const busCounterX = -112.55
export const busEastWallX = -99.6
export const busMachineFrontX = -100.32
export const busMachineZs = [-81.05, -80.05] as const
export const busDrinkZ = -78.85

export const busTicketCenterPlan = floorplan()
const g = busTicketCenterPlan.at()

const { x0, x1, z0, z1, height: H } = BUS_CENTER_BOUNDS
const doorL = busCenterNorthDoor.x - busCenterNorthDoor.width / 2 // -109.92
const doorR = busCenterNorthDoor.x + busCenterNorthDoor.width / 2 // -107.88

// West staffed ticket office & counter core (non-walkable boundary; customer
// apron starts cleanly at x = -112.55).
g.block(0, (x0 + busCounterX) / 2, (z0 + z1) / 2, busCounterX - x0, z1 - z0, 0, H)

// North & south perimeter glazed walls flanking the automatic sliding doors.
for (const [za, zb] of [
  [z0, z0 + 0.2],
  [z1 - 0.2, z1],
] as const) {
  const cz = (za + zb) / 2
  const dz = zb - za
  g.block(0, (busCounterX + doorL) / 2, cz, doorL - busCounterX, dz, 0, H)
  g.block(0, (doorR + x1) / 2, cz, x1 - doorR, dz, 0, H)
}

// East solid end wall & equipment bay (2 bus ticket machines + 1 drink vendor).
g.block(0, (busEastWallX + x1) / 2, (z0 + z1) / 2, x1 - busEastWallX, z1 - z0, 0, H)
g.block(0, (busMachineFrontX + busEastWallX) / 2, -79.88, busEastWallX - busMachineFrontX, 3.68, 0, 2.15)

// Waiting room benches along north & south glass (inset plinths, 2.94 m central aisle).
export const busBenchNorth = { x0: -106.75, x1: -102.25, z0: -81.92, z1: -81.32 } as const
export const busBenchSouth = { x0: -106.75, x1: -102.25, z0: -78.38, z1: -77.78 } as const

for (const b of [busBenchNorth, busBenchSouth]) {
  g.block(0, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, b.x1 - b.x0, b.z1 - b.z0, 0, 0.92)
}

// Convex interior perimeter for seatView so seated camera never passes closed glass doors.
const roomEnclosure: readonly Point[] = [
  [busCounterX + 0.04, z0 + 0.24],
  [busMachineFrontX - 0.04, z0 + 0.24],
  [busMachineFrontX - 0.04, z1 - 0.24],
  [busCounterX + 0.04, z1 - 0.24],
]

const seatXs = [-106.15, -105.05, -103.95, -102.85] as const
export const busCenterSeats: readonly Seat[] = [
  ...seatXs.map(
    (x, i): Seat => ({
      id: `jrBusWaitingRoom:n${i + 1}`,
      x,
      y: 0,
      z: -81.56,
      yaw: 0,
      height: 0.45,
      stand: { x, y: 0, z: -80.82 },
      enclosure: roomEnclosure,
    }),
  ),
  ...seatXs.map(
    (x, i): Seat => ({
      id: `jrBusWaitingRoom:s${i + 1}`,
      x,
      y: 0,
      z: -78.14,
      yaw: Math.PI,
      height: 0.45,
      stand: { x, y: 0, z: -78.88 },
      enclosure: roomEnclosure,
    }),
  ),
]

export const busCenterStaff = [
  { x: -113.45, y: 0, z: -80.75, yaw: Math.PI / 2, role: 'retail' as const },
  { x: -113.45, y: 0, z: -78.95, yaw: Math.PI / 2, role: 'retail' as const },
] as const

g.pin(
  0,
  -110.6,
  -79.85,
  'jrBusTicketCenter',
  'rail',
  'JR 高速巴士售票中心',
  'JR Highway Bus Ticket Center',
  'JR高速バスチケットセンター',
  '北门大楼一层 1 号站台正对面的步入式高速巴士售票厅，设有人窗口（7:00–21:30）、自动售票机与实时发车案内屏，南北玻璃自动门分别直通高速巴士廊与 1F 北侧通道。',
  'Walk-in JR Highway Bus ticket center opposite Bay 1 on 1F of North Gate Building, with staffed ticket counters (07:00–21:30), bus ticket machines, live departure board, and north/south automatic glass doors.',
  {
    arrival: [{ x0: -112.45, x1: -107.6, y: 0, z0: -81.88, z1: -77.82 }],
    aliases: [
      '高速バスチケットセンター',
      'JR高速バスきっぷうりば',
      '西日本JRバス チケットセンター',
      '高速巴士售票处',
      'JR Bus Ticket Center',
      'Highway Bus Ticket Office',
    ],
  },
)

g.pin(
  0,
  -104.5,
  -79.85,
  'jrBusWaitingRoom',
  'rail',
  'JR 高速巴士候车室',
  'JR Highway Bus Waiting Room',
  'JR高速バス待合室',
  'JR 高速巴士售票中心东侧的室内空调候车室（6:15–23:50），配双排靠窗座椅、自动购票机、饮料机与实时发车电子屏。',
  'Climate-controlled indoor waiting lounge (06:15–23:50) on the east side of the JR Highway Bus Ticket Center, with bench seating, automatic bus ticket machines, drink vendor, and departure display.',
  {
    arrival: [
      {
        x0: -107.55,
        x1: -100.38,
        y: 0,
        z0: -81.88,
        z1: -77.82,
        exclude: busTicketCenterPlan.fixtures,
      },
    ],
    aliases: [
      '高速バス待合室',
      'JR高速バス待合室',
      '高速巴士候车厅',
      'JR Bus Waiting Room',
      'Highway Bus Waiting Lounge',
    ],
  },
)

export const busCenterViews: readonly SurveySpot[] = [
  ['bus-center-north-entry', -108.9, 0, -86.2, -108.9, -80.5, -0.05, 2.8],
  ['bus-center-south-entry', -108.9, 0, -72.8, -108.9, -78.5, -0.05, 2.8],
  ['bus-center-counter', -108.8, 0, -79.85, -113.0, -79.85, -0.04, 2.2],
  ['bus-center-lounge', -108.0, 0, -79.85, -100.0, -79.85, -0.03, 2.2],
]
