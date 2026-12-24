import { localPoint, orientedRect, type Point, type Spawn } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { platformAt, platforms, umekitaB2Piers, type UmekitaB2PierSpec } from '../rail/railProfiles.ts'

// ============================================================================
// Pure-Node spatial layout for JR Osaka Station Phase 4 Stage 1A:
//   - Umekita Underground B1 Concourse (6,656 m², y = -6):
//     JR WEST LABO 14 m x 3.3 m interactive water-city projection wall,
//     5-panel synced overhead LCD beam, wood-slat piers & SEASONS touchscreen,
//     variable digital signage, COLD+ ekiben vending, SPACER / pikuraku smart
//     lockers + STATION WORK booths, AE/97-adjacent sensor restrooms + nursing
//     room (トイレDX), 96-adjacent AED, 21・22 & 23・24 charcoal/blue-glass
//     escalator portals, unpaid AI info kiosk, benches & round columns.
//   - Umekita Underground B2 Platforms (21–24, y = -12):
//     94–97 aluminum/glass full-enclosure escalator/stair portals + yellow
//     headers + blue LED skirt strips, intermediate paired/center structural
//     piers (eliminating 57 m unsupported spans) with diagonal red/white top
//     stripes, full-height yellow pillar info boards & recessed fire hydrants,
//     plus watertight B2 camera ceilings.
//
// ZERO three or core/art.ts imports — loads directly in Node via
// --experimental-strip-types and stays strictly clear of p4-west-transfer's
// B1 umekitaBank portal (u in [-26.1, -14.3], v in [28.8, 40.0]), Face Gate #5,
// escalators 94–97, lifts AD/AE/AC/GreenPlace, and all crowd lanes.
// ============================================================================

export const umekitaLaboFrame = { x: -184, z: -169, yaw: 0.54 } as const
export const UMEKITA_B1_Y = -6
export const UMEKITA_B2_Y = -12
export const UMEKITA_B1_CEIL_Y = -1.7

export type LaboCameraCeilingSpec = {
  readonly id: string
  readonly y: number
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly platform?: 21 | 23
}

export type LaboStaffSpec = {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly yaw: number
  readonly role: 'retail' | 'food'
}

export type B1PortalSpec = {
  readonly id: string
  readonly ref: '94' | '95' | '96' | '97'
  readonly platform: 21 | 23
  readonly tracksLabel: '21・22' | '23・24'
  readonly moving: boolean
  readonly w: number
  readonly from: { readonly x: number; readonly y: -12; readonly z: number }
  readonly to: { readonly x: number; readonly y: -6; readonly z: number }
  readonly length: number
  readonly dx: number
  readonly dz: number
  readonly yaw: number
  readonly zoneLetter: 'C' | 'g'
}

export type B1RoundColumnSpec = {
  readonly id: string
  readonly u: number
  readonly v: number
  readonly r: number
  readonly paid: boolean
}

export type B1SolidRect = {
  readonly id: string
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly paid: boolean
}

export type B1LockerPairSpec = {
  readonly id: string
  readonly paid: boolean
  readonly locker: { readonly u: number; readonly v: number; readonly w: number; readonly d: number; readonly h: number }
  readonly booth: { readonly u: number; readonly v: number; readonly w: number; readonly d: number; readonly h: number }
  readonly face: 'north' | 'east'
}

export type B1WallCladdingRun = {
  readonly id: string
  readonly u0: number
  readonly v0: number
  readonly u1: number
  readonly v1: number
  readonly inward: 'east' | 'west' | 'south' | 'north'
  readonly hasHydrant?: boolean
}

// ── 1. JR WEST LABO Signature Zone (West Paid Focal Spine, u=-68, v in [-5.2,+10.2]) ──
export const laboWallSpec = {
  id: 'laboWaterWall',
  u: -67.62,
  v: 2.5,
  w: 0.68,
  d: 15.4,
  h: 4.28,
  screenW: 14.0,
  screenH: 3.3,
  screenCenterY: -4.23,
} as const

export const laboBeamSpec = {
  u: -62.2,
  v0: -4.6,
  v1: 8.2,
  centerY: -2.68,
  panelCount: 5,
  panelW: 2.16,
  panelH: 0.86,
} as const

export const laboPiers = [
  { id: 'laboPierNorth', u: -62.2, v: -4.6, w: 1.12, d: 1.12, h: 4.28, kind: 'seasons' as const },
  { id: 'laboPierSouth', u: -62.2, v: 8.2, w: 1.12, d: 1.12, h: 4.28, kind: 'laboInfo' as const },
] as const

export const laboTouchKioskSpec = {
  id: 'laboTouchKiosk',
  u: -64.2,
  v: -3.5,
  w: 0.68,
  d: 0.84,
  h: 1.58,
} as const

export const laboBenches: readonly B1SolidRect[] = [
  { id: 'laboBenchN', u: -63.8, v: 0.4, w: 0.74, d: 2.6, h: 0.86, paid: true },
  { id: 'laboBenchS', u: -63.8, v: 4.8, w: 0.74, d: 2.6, h: 0.86, paid: true },
] as const

// ── 2. Sensor Restrooms + Accessible WC + Nursing Room (トイレDX) beside AE/97 ──
export const sensorRestroomsSpec = {
  id: 'sensorRestroomsDX',
  u: -48.5,
  v: -23.1,
  w: 14.2,
  d: 1.72,
  h: 4.28,
  brailleMap: { id: 'restroomBrailleMap', u: -54.6, v: -21.95, w: 0.8, d: 0.44, h: 1.32 },
} as const

// ── 3. Future-Station B1 Amenities (COLD+, CURICO, SPACER, STATION WORK, AED, Info) ──
export const ekibenColdPlusSpec = {
  id: 'ekibenColdPlus',
  u: -21.0,
  v: 15.35,
  w: 2.08,
  d: 0.88,
  h: 2.08,
} as const

export const ekibenCuricoSpec = {
  id: 'ekibenCurico',
  u: -23.45,
  v: 15.35,
  w: 2.24,
  d: 0.86,
  h: 1.98,
} as const

export const spacerLockerPairs: readonly B1LockerPairSpec[] = [
  // Paid-side pair along south paid wall well west of Lift AC (-29.2, 39.2) & umekitaBank (u>=-26.1)
  {
    id: 'paidSpacerZone',
    paid: true,
    face: 'north',
    locker: { u: -40.5, v: 39.42, w: 3.2, d: 0.92, h: 2.18 },
    booth: { u: -43.4, v: 39.18, w: 1.44, d: 1.44, h: 2.4 },
  },
  // Unpaid-side pair right beside Umekita Gate north partition (matching unpaid concourse photo)
  {
    id: 'unpaidSpacerZone',
    paid: false,
    face: 'east',
    locker: { u: 0.78, v: -18.2, w: 0.92, d: 3.4, h: 2.18 },
    booth: { u: 1.02, v: -21.5, w: 1.44, d: 1.44, h: 2.4 },
  },
] as const

export const paidAed96Spec = {
  id: 'paidAed96',
  u: -8.2,
  v: -8.38,
  w: 0.74,
  d: 0.46,
  h: 1.98,
} as const

export const unpaidInfoKioskSpec = {
  id: 'unpaidInfoKiosk',
  u: 15.0,
  v: 1.5,
  w: 2.4,
  d: 1.4,
  h: 2.52,
} as const

export const unpaidBenches: readonly B1SolidRect[] = [
  { id: 'unpaidBenchN', u: 35.15, v: -8.5, w: 0.88, d: 4.8, h: 0.88, paid: false },
  { id: 'unpaidBenchS', u: 35.15, v: 22.5, w: 0.88, d: 4.8, h: 0.88, paid: false },
] as const

// ── 4. B1 Brushed Titanium-Gray Architectural Round Columns ──
export const b1RoundColumns: readonly B1RoundColumnSpec[] = [
  { id: 'colPaidEastN', u: -14.0, v: -1.2, r: 0.5, paid: true },
  { id: 'colPaidEastS', u: -14.0, v: 7.2, r: 0.5, paid: true },
  { id: 'colPaidMidN', u: -35.0, v: -1.2, r: 0.5, paid: true },
  { id: 'colPaidMidS', u: -35.0, v: 7.2, r: 0.5, paid: true },
  { id: 'colUnpaidN', u: 24.5, v: -10.5, r: 0.5, paid: false },
  { id: 'colUnpaidS', u: 24.5, v: 4.5, r: 0.5, paid: false },
] as const

// ── 5. B1 Architectural Dark-Gray Aluminum Perimeter Wall Cladding Runs ──
// Leaves clean openings at: LABO wall (u=-68, v in [-5.2,+10.2]),
// Sensor Restrooms (v=-24, u in [-55.6,-41.4]), North unpaid passage (v=-24, u in [8.5,20.5]),
// South unpaid passage (v=+40, u in [0.0,21.2]), and West Transfer umekitaBank+AC (v=+40, u in [-33.5,-13.5]).
export const b1WallCladdingRuns: readonly B1WallCladdingRun[] = [
  // West paid wall (u=-68) north & south of JR WEST LABO
  { id: 'wallWestNorth', u0: -67.86, v0: -23.86, u1: -67.86, v1: -5.2, inward: 'east' },
  { id: 'wallWestSouth', u0: -67.86, v0: 10.2, u1: -67.86, v1: 39.86, inward: 'east' },
  // North paid wall (v=-24) west & east of Sensor Restrooms (clear of umekitaPaidWestFare u∈[-16,-7])
  { id: 'wallNorthPaidW', u0: -67.86, v0: -23.86, u1: -55.6, v1: -23.86, inward: 'south' },
  { id: 'wallNorthPaidE', u0: -41.4, v0: -23.86, u1: -16.2, v1: -23.86, inward: 'south', hasHydrant: true },
  { id: 'wallNorthPaidGate', u0: -6.8, v0: -23.86, u1: -0.15, v1: -23.86, inward: 'south' },
  // South paid wall (v=+40) west of Lift AC & east of umekitaBank
  { id: 'wallSouthPaidW', u0: -67.86, v0: 39.86, u1: -33.5, v1: 39.86, inward: 'north', hasHydrant: true },
  { id: 'wallSouthPaidE', u0: -13.5, v0: 39.86, u1: -0.15, v1: 39.86, inward: 'north' },
  // Unpaid north wall (v=-24) flanking north Grand Green B1 passage (u∈[8.5,20.5])
  { id: 'wallNorthUnpaidW', u0: 0.15, v0: -23.86, u1: 8.5, v1: -23.86, inward: 'south' },
  { id: 'wallNorthUnpaidE', u0: 20.5, v0: -23.86, u1: 35.86, v1: -23.86, inward: 'south' },
  // Unpaid east wall (u=+36) full height
  { id: 'wallEastUnpaid', u0: 35.86, v0: -23.86, u1: 35.86, v1: 39.86, inward: 'west', hasHydrant: true },
  // Unpaid south wall (v=+40) east of Grand Front / Central / Subway B1 connector (u∈[0,21.2])
  { id: 'wallSouthUnpaidE', u0: 21.2, v0: 39.86, u1: 35.86, v1: 39.86, inward: 'north' },
] as const

// ── 6. B1 Variable Digital Signage & Unpaid Continuous Hanging Wayfinding ──
export const b1CentralVariableSignSpec = {
  u: -14.0,
  v: 3.0,
  y: -2.72,
  w: 7.36,
  h: 0.74,
} as const

export const b1UnpaidHangingSigns = [
  {
    id: 'unpaidSignEast',
    u: 16.0,
    v: -4.5,
    y: -2.62,
    w: 4.8,
    h: 0.78,
    rotLocal: Math.PI / 2,
    front: {
      jp: 'うめきたグリーンプレイス・グラングリーン大阪',
      en: 'Umekita Green Place · Grand Green Osaka',
      arrow: 'up' as const,
      floor: '1F',
    },
    back: {
      jp: 'JR大阪駅 うめきた地下口（21–24番のりば）',
      en: 'JR Osaka Sta. Umekita Gate (Tracks 21–24)',
      arrow: 'up' as const,
      floor: 'B1',
      badges: ['JR', 'F'] as ('JR' | 'F')[],
    },
  },
  {
    id: 'unpaidSignSouthLink',
    u: 5.2,
    v: 31.5,
    y: -2.62,
    w: 5.0,
    h: 0.8,
    rotLocal: Math.PI,
    front: {
      jp: 'グランフロント大阪・大阪駅中央口・御堂筋線・阪急',
      en: 'Grand Front Osaka · Central Gate · Midosuji · Hankyu',
      arrow: 'up' as const,
      badges: ['M16', 'HK'] as ('M16' | 'HK')[],
    },
    back: {
      jp: 'JR大阪駅 うめきた地下口・うめきたグリーンプレイス',
      en: 'JR Osaka Sta. Umekita Gate · Green Place',
      arrow: 'up' as const,
      badges: ['JR', 'F'] as ('JR' | 'F')[],
    },
  },
  {
    id: 'unpaidSignNorthLink',
    u: 14.5,
    v: -20.5,
    y: -2.62,
    w: 4.6,
    h: 0.76,
    rotLocal: 0,
    front: {
      jp: 'グラングリーン大阪・うめきた公園',
      en: 'Grand Green Osaka · Umekita Park',
      arrow: 'up' as const,
      floor: 'B1',
    },
    back: {
      jp: 'JR大阪駅 うめきた地下口・地上出口エレベーター',
      en: 'JR Osaka Sta. Umekita Gate · Ground Exit Lift',
      arrow: 'up' as const,
      badges: ['JR'] as ('JR')[],
    },
  },
] as const

// ── 7. Umekita 94–97 Escalator & Stair Portals (derived identically to layout.ts) ──
function makePortal(
  ref: '94' | '95' | '96' | '97',
  platform: 21 | 23,
  fromX: number,
  toX: number,
  w: number,
  moving: boolean,
): B1PortalSpec {
  const island = platforms.find((p) => p.number === platform)!
  const a = platformAt(island, fromX)
  const b = platformAt(island, toX)
  const length = Math.hypot(b.x - a.x, b.z - a.z)
  const dx = (b.x - a.x) / length
  const dz = (b.z - a.z) / length
  return {
    id: `umekitaPortal_${ref}`,
    ref,
    platform,
    tracksLabel: platform === 21 ? '21・22' : '23・24',
    moving,
    w,
    from: { x: a.x, y: -12, z: a.z },
    to: { x: b.x, y: -6, z: b.z },
    length,
    dx,
    dz,
    yaw: Math.atan2(dx, dz),
    zoneLetter: platform === 21 ? 'C' : 'g',
  }
}

export const umekitaPortals: readonly B1PortalSpec[] = [
  makePortal('94', 21, -201, -191, 1.32, true),
  makePortal('95', 21, -212, -222, 1.45, false),
  makePortal('96', 23, -201, -191, 1.32, true),
  makePortal('97', 23, -212, -222, 1.45, false),
]

export { umekitaB2Piers, type UmekitaB2PierSpec }

// ── 8. Watertight Camera Ceilings (B2 Platforms 21–24 outside soffits.json + B1 LABO beam) ──
const laboCeilingLocal: Point[] = [
  [-68.0, -5.2],
  [-59.0, -5.2],
  [-59.0, 10.2],
  [-68.0, 10.2],
]

export const umekitaLaboCameraCeilings: readonly LaboCameraCeilingSpec[] = [
  {
    id: 'umekitaLaboB1BeamCeiling',
    y: UMEKITA_B1_Y,
    clear: 3.32,
    top: UMEKITA_B1_CEIL_Y,
    outline: laboCeilingLocal.map(([u, v]) =>
      localPoint(umekitaLaboFrame.x, umekitaLaboFrame.z, umekitaLaboFrame.yaw, u, v),
    ),
  },
  {
    id: 'umekitaB2Platform21Ceiling',
    y: UMEKITA_B2_Y,
    clear: 3.92,
    top: UMEKITA_B1_Y,
    outline: platforms.find((p) => p.number === 21)!.points,
    platform: 21,
  },
  {
    id: 'umekitaB2Platform23Ceiling',
    y: UMEKITA_B2_Y,
    clear: 3.92,
    top: UMEKITA_B1_Y,
    outline: platforms.find((p) => p.number === 23)!.points,
    platform: 23,
  },
]

// ── 9. Floorplan Assembly (collision solids, lanes & searchable bilingual pins) ──
export const umekitaLaboPlan = floorplan()
const uAt = umekitaLaboPlan.at(umekitaLaboFrame)

// B1 paid + unpaid floor-standing solids
uAt.block(UMEKITA_B1_Y, laboWallSpec.u, laboWallSpec.v, laboWallSpec.w, laboWallSpec.d, 0, laboWallSpec.h)
for (const pier of laboPiers) {
  uAt.block(UMEKITA_B1_Y, pier.u, pier.v, pier.w, pier.d, 0, pier.h)
}
uAt.block(
  UMEKITA_B1_Y,
  laboTouchKioskSpec.u,
  laboTouchKioskSpec.v,
  laboTouchKioskSpec.w,
  laboTouchKioskSpec.d,
  0,
  laboTouchKioskSpec.h,
)
for (const bench of [...laboBenches, ...unpaidBenches]) {
  uAt.block(UMEKITA_B1_Y, bench.u, bench.v, bench.w, bench.d, 0, bench.h)
}
uAt.block(
  UMEKITA_B1_Y,
  sensorRestroomsSpec.u,
  sensorRestroomsSpec.v,
  sensorRestroomsSpec.w,
  sensorRestroomsSpec.d,
  0,
  sensorRestroomsSpec.h,
)
uAt.block(
  UMEKITA_B1_Y,
  sensorRestroomsSpec.brailleMap.u,
  sensorRestroomsSpec.brailleMap.v,
  sensorRestroomsSpec.brailleMap.w,
  sensorRestroomsSpec.brailleMap.d,
  0,
  sensorRestroomsSpec.brailleMap.h,
)
uAt.block(
  UMEKITA_B1_Y,
  ekibenColdPlusSpec.u,
  ekibenColdPlusSpec.v,
  ekibenColdPlusSpec.w,
  ekibenColdPlusSpec.d,
  0,
  ekibenColdPlusSpec.h,
)
uAt.block(
  UMEKITA_B1_Y,
  ekibenCuricoSpec.u,
  ekibenCuricoSpec.v,
  ekibenCuricoSpec.w,
  ekibenCuricoSpec.d,
  0,
  ekibenCuricoSpec.h,
)
for (const pair of spacerLockerPairs) {
  uAt.block(UMEKITA_B1_Y, pair.locker.u, pair.locker.v, pair.locker.w, pair.locker.d, 0, pair.locker.h)
  uAt.block(UMEKITA_B1_Y, pair.booth.u, pair.booth.v, pair.booth.w, pair.booth.d, 0, pair.booth.h)
}
uAt.block(UMEKITA_B1_Y, paidAed96Spec.u, paidAed96Spec.v, paidAed96Spec.w, paidAed96Spec.d, 0, paidAed96Spec.h)
uAt.block(
  UMEKITA_B1_Y,
  unpaidInfoKioskSpec.u,
  unpaidInfoKioskSpec.v,
  unpaidInfoKioskSpec.w,
  unpaidInfoKioskSpec.d,
  0,
  unpaidInfoKioskSpec.h,
)
for (const col of b1RoundColumns) {
  uAt.block(UMEKITA_B1_Y, col.u, col.v, col.r * 2 + 0.04, col.r * 2 + 0.04, 0, 4.28)
}

// B1 & B2 portal jamb piers (strictly outside each ramp's walkable width + rail margin)
for (const portal of umekitaPortals) {
  const { from, to, dx, dz, w, yaw } = portal
  // B1 upper mouth charcoal frame jambs
  for (const s of [-1, 1]) {
    const off = s * (w + 0.44)
    const bx = to.x + dx * 0.14 + dz * off
    const bz = to.z + dz * 0.14 - dx * off
    umekitaLaboPlan.fixtures.push({
      ...orientedRect(UMEKITA_B1_Y, bx, bz, 0.46, 0.62, yaw),
      height: 4.28,
    })
  }
  // B2 lower mouth slim aluminum portal jambs + glass side enclosure rails
  for (const s of [-1, 1]) {
    const jambOff = s * (w + 0.24)
    const jx = from.x - dx * 0.16 + dz * jambOff
    const jz = from.z - dz * 0.16 - dx * jambOff
    umekitaLaboPlan.fixtures.push({
      ...orientedRect(UMEKITA_B2_Y, jx, jz, 0.26, 0.38, yaw),
      height: 4.62,
    })
    // Slim glass enclosure side wall alongside the rising flight (along in [0.1, 6.5])
    const sideOff = s * (w + 0.22)
    const sx = from.x + dx * 3.3 + dz * sideOff
    const sz = from.z + dz * 3.3 - dx * sideOff
    umekitaLaboPlan.fixtures.push({
      ...orientedRect(UMEKITA_B2_Y, sx, sz, 0.14, 6.3, yaw),
      height: 4.62,
    })
  }
}

// B2 intermediate structural piers (strictly preserving >= 2.6 m walkways & +/-2.25 m lanes)
for (const pier of umekitaB2Piers) {
  umekitaLaboPlan.fixtures.push({
    ...orientedRect(UMEKITA_B2_Y, pier.x, pier.z, pier.length, pier.depth, pier.yaw),
    height: 4.62,
  })
}

// B1 paid & unpaid crowd lanes (all clear of solids and ramps)
uAt.lane(UMEKITA_B1_Y, -57.5, 2.5, -6.5, 2.5, 10) // Paid central LABO spine
uAt.lane(UMEKITA_B1_Y, -54.0, -15.5, -8.0, -15.5, 6) // Paid north aisle past sensor restrooms & AE/97
uAt.lane(UMEKITA_B1_Y, 6.5, -14.0, 29.0, -14.0, 6) // Unpaid north concourse past SPACER lockers
uAt.lane(UMEKITA_B1_Y, 8.5, 22.0, 29.0, 22.0, 6) // Unpaid south concourse toward Grand Front link

// Searchable bilingual/Japanese pins (strictly zero CJK in `en`!)
uAt.pin(
  UMEKITA_B1_Y,
  -65.0,
  2.5,
  'jrWestLaboWall',
  'view',
  'JR WEST LABO 互动光影幕墙',
  'JR WEST LABO Interactive Water-City Wall',
  'JR WEST LABO 水の都・大阪 インタラクティブ空間',
  '位于梅北地下改札内中央轴线西端的 14 米宽×3.3 米高「水の都・大阪」流动光影交互巨幕，配套 5 联同步液晶带与 SEASONS 触控互动台。',
  'Signature 14 m by 3.3 m interactive water-city projection wall at the west focal spine of the Umekita B1 paid concourse, paired with a 5-panel overhead LCD band and SEASONS touchscreen kiosk.',
)
uAt.pin(
  UMEKITA_B1_Y,
  -48.5,
  -19.8,
  'umekitaSensorRestrooms',
  'rail',
  '梅北地下口 传感器洗手间・哺乳室',
  'Umekita B1 Sensor Restrooms & Nursing Room',
  'うめきた地下改札内 お手洗 トイレDX ベビーケアルーム',
  '紧邻 23・24 番线 AE 电梯与 97 号楼梯西侧的未来车站感应洗手间与哺乳室，入口上方配备实时空位显示液晶屏与银杏叶灯柱。',
  'Sensor-equipped smart restrooms, accessible toilet and nursing room beside Lift AE and stairs 97 inside Umekita Gate, featuring live stall occupancy displays and a backlit ginkgo-leaf pillar.',
)
uAt.pin(
  UMEKITA_B1_Y,
  -21.0,
  17.4,
  'umekitaEkibenColdPlus',
  'mall',
  '可视駅弁自动贩卖机 COLD+（旅弁当）',
  'COLD+ Transparent Ekiben Vending Machine',
  '見える駅弁自販機 COLD+ 駅弁 旅弁当 うめきた地下口',
  '位于 21・22 番线扶梯蓝光玻璃护栏旁的可视冷藏駅弁自动贩卖机，支持 ICOCA 触屏选购关西各地特色铁路便当。',
  'Backlit chilled ekiben vending machine beside the Platform 21/22 frosted-glass balustrade offering Kansai bento boxes via touchscreen and ICOCA.',
)
uAt.pin(
  UMEKITA_B1_Y,
  13.2,
  1.5,
  'umekitaInfoKiosk',
  'rail',
  '梅北地下口 公共案内亭',
  'Umekita Underground Public Information Kiosk',
  'うめきた地下口 ご案内インフォメーション',
  '梅北地下口闸外公共大厅的多语言交互导览亭，可查阅梅北绿境、Grand Green 大阪、Grand Front 大阪及地铁换乘路线。',
  'Multilingual interactive wayfinding kiosk in the Umekita B1 unpaid concourse for Grand Green Osaka, Umekita Green Place, Grand Front Osaka and transit transfers.',
)

// ── 10. Staff & Evening Crowd Meeting / Viewing Points (verified walkable!) ──
function uvWorld(u: number, v: number, y: number, localYaw: number): Spawn {
  const [x, z] = localPoint(umekitaLaboFrame.x, umekitaLaboFrame.z, umekitaLaboFrame.yaw, u, v)
  return { x, y, z, yaw: umekitaLaboFrame.yaw + localYaw }
}

const infoStaffPos = uvWorld(15.0, 1.5, UMEKITA_B1_Y, -Math.PI / 2)
export const umekitaLaboStaff: readonly LaboStaffSpec[] = [
  { x: infoStaffPos.x, y: UMEKITA_B1_Y, z: infoStaffPos.z, yaw: infoStaffPos.yaw, role: 'retail' },
]

const b2Spot21 = platformAt(platforms.find((p) => p.number === 21)!, -165.0, 2.2)
const b2Spot23 = platformAt(platforms.find((p) => p.number === 23)!, -165.0, -2.1)

export const umekitaLaboMeetingPoints: readonly Spawn[] = [
  // Visitors admiring the 14 m JR WEST LABO water-city wall & SEASONS touchscreen
  uvWorld(-65.4, 1.8, UMEKITA_B1_Y, -Math.PI / 2),
  uvWorld(-65.4, 4.2, UMEKITA_B1_Y, -Math.PI / 2),
  uvWorld(-63.1, -3.5, UMEKITA_B1_Y, -Math.PI / 2),
  // Travellers browsing COLD+ ekiben vending beside 21/22 balustrade
  uvWorld(-21.0, 16.9, UMEKITA_B1_Y, Math.PI),
  // Travellers checking unpaid SPACER smart lockers & AI info kiosk
  uvWorld(2.3, -18.2, UMEKITA_B1_Y, -Math.PI / 2),
  uvWorld(12.8, 1.5, UMEKITA_B1_Y, Math.PI / 2),
  // Passengers waiting beside Umekita B2 Track 21 PSD & Track 24 platform
  { x: b2Spot21.x, y: UMEKITA_B2_Y, z: b2Spot21.z, yaw: b2Spot21.yaw },
  { x: b2Spot23.x, y: UMEKITA_B2_Y, z: b2Spot23.z, yaw: b2Spot23.yaw + Math.PI },
]
