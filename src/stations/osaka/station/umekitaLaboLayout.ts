import { localPoint, orientedRect, type Point, type Spawn } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { umekitaCarePlan, umekitaCareCeiling } from './umekitaCareLayout.ts'
import { servicePlan, umekitaOffice, umekitaMachines, umekitaTicketWall, smartLocker, workBooths, umekitaBenchRow } from './umekitaServiceLayout.ts'
import { umekitaPortals } from './umekitaAccess.ts'
export { umekitaPortals, type B1PortalSpec } from './umekitaAccess.ts'
import { umekitaFrame as umekitaLaboFrame } from './jrGateLayout.ts'
import { platformAt, platforms, umekitaB2Piers, type UmekitaB2PierSpec } from '../rail/railProfiles.ts'

// ============================================================================
// Pure-Node spatial layout for JR Osaka Station Phase 4 Stage 1A:
//   - Umekita Underground B1 Concourse (6,656 m², y = -6):
//     JR WEST LABO 14 m x 3.3 m interactive water-city projection wall,
//     twin five-panel LCD banks, wood-slat piers and six touchscreens,
//     variable digital signage, COLD+ ekiben vending, SPACER / pikuraku smart
//     lockers + STATION WORK booths, AE/97-adjacent sensor restrooms
//     (トイレDX), 96-adjacent AED, 21・22 & 23・24 charcoal/blue-glass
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

export { umekitaLaboFrame }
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
  groups: 2,
  panelCount: 5,
  panelW: 0.952,
  panelH: 0.536,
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
  h: 1.828,
} as const

// JR's six 55-inch touch faces share the two entry piers and the kiosk.
// Mounting offsets are adapted to this gallery's clear bench approaches.
function panel(id:string,base:{u:number;v:number;w:number;d:number},yaw:number,
  portrait:[number,number],height=1.52) {
  const dx=Math.sin(yaw), dz=Math.cos(yaw)
  const forward=Math.abs(dx)*base.w/2+Math.abs(dz)*base.d/2
  const u=base.u+dx*forward, v=base.v+dz*forward
  // Keep the transverse faces clear of the last seat and its approach.
  const lateral=dz < -0.5
  const reach=lateral ? 0.837 : 1.008
  const entry={u:u+dx*reach,v:v+dz*reach}
  const f=umekitaLaboFrame
  const [x,z]=localPoint(f.x,f.z,f.yaw,entry.u,entry.v)
  const lens={u:entry.u+portrait[0],v:entry.v+portrait[1]}
  return {id,u,v,height,yaw,dx,dz,entry,lens,range:orientedRect(UMEKITA_B1_Y,x,z,1.13,lateral ? 0.607 : 1.029,f.yaw+yaw)}
}
const [northPost,southPost]=laboPiers
export const laboTerminals=[
  panel(laboTouchKioskSpec.id,laboTouchKioskSpec,Math.PI/2,[3.355,.107],1.17),
  panel('laboNorth',northPost,Math.PI/2,[2.582,-2.091]),
  panel('laboTrack21',northPost,Math.PI,[2.57,-2.132]),
  panel('laboSouth',southPost,Math.PI/2,[3.272,-.286]),
  // The other side of this pier is the health pod queue.
  panel('laboTrack24',southPost,Math.PI,[3.267,.741]),
  panel('laboGallery',southPost,-Math.PI/2,[.691,-3.314]),
]

export const laboBenches: readonly B1SolidRect[] = [
  { id: 'laboBenchN', u: -63.8, v: 0.4, w: 0.74, d: 2.6, h: 0.86, paid: true },
  { id: 'laboBenchS', u: -63.8, v: 4.8, w: 0.74, d: 2.6, h: 0.86, paid: true },
] as const

// ── 3. Future-Station B1 Amenities (COLD+, CURICO, SPACER, STATION WORK, AED, Info) ──
export const ekibenColdPlusSpec = {
  id: 'ekibenColdPlus',
  u: -18.33,
  v: 16.14,
  w: 2.08,
  d: 0.88,
  h: 2.08,
} as const

export const ekibenCuricoSpec = {
  id: 'ekibenCurico',
  u: -20.73,
  v: 16.14,
  w: 2.24,
  d: 0.86,
  h: 1.98,
} as const

export const drinkOffsets = [-0.62, 0.24] as const

export const paidAed96Spec = {
  id: 'paidAed96',
  u: -8.2,
  v: -8.6,
  w: 0.74,
  d: 0.46,
  h: 1.98,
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
  { id: 'wallNorthPaidW', u0: -67.86, v0: -23.86, u1: -56.8, v1: -23.86, inward: 'south' },
  { id: 'wallNorthPaidE', u0: -39.54, v0: -23.86, u1: -0.15, v1: -23.86, inward: 'south', hasHydrant: true },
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
      jp: 'JR大阪駅 うめきた地下口（21–24番のりば）',
      en: 'JR Osaka Sta. Umekita Gate (Tracks 21–24)',
      arrow: 'up' as const,
      floor: 'B1',
      badges: ['JR', 'F'] as ('JR' | 'F')[],
    },
    back: {
      jp: 'グラングリーン大阪・うめきた公園',
      en: 'Grand Green Osaka · Umekita Park',
      arrow: 'left' as const,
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
      arrow: 'upLeft' as const,
      badges: ['JR', 'F'] as ('JR' | 'F')[],
    },
  },
  {
    id: 'unpaidSignNorthLink',
    u: 15.88,
    v: -15.15,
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

export { umekitaB2Piers, type UmekitaB2PierSpec }

// ── 8. Watertight Camera Ceilings (B2 Platforms 21–24 outside soffits.json + B1 LABO beam) ──
const laboCeilingLocal: Point[] = [
  [-68.0, -5.2],
  [-59.0, -5.2],
  [-59.0, 10.2],
  [-68.0, 10.2],
]

export const umekitaLaboCameraCeilings: readonly LaboCameraCeilingSpec[] = [
  umekitaCareCeiling,
  ...workBooths.map((b) => b.ceiling),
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
umekitaLaboPlan.fixtures.push(...umekitaCarePlan.fixtures)
umekitaLaboPlan.pins.push(...umekitaCarePlan.pins)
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
umekitaLaboPlan.fixtures.push(...servicePlan.fixtures)
umekitaLaboPlan.pins.push(...servicePlan.pins)
uAt.block(UMEKITA_B1_Y, paidAed96Spec.u, paidAed96Spec.v, paidAed96Spec.w, paidAed96Spec.d, 0, paidAed96Spec.h)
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
uAt.lane(UMEKITA_B1_Y, -37.66, -15.5, -8.0, -15.5, 4) // Paid north aisle past sensor restrooms & AE/97
uAt.lane(UMEKITA_B1_Y, 6.5, -14.0, 29.0, -14.0, 6) // Unpaid north concourse past SPACER lockers
uAt.lane(UMEKITA_B1_Y, 8.5, 22.0, 29.0, 22.0, 6) // Unpaid south concourse toward Grand Front link

// Searchable bilingual/Japanese pins (strictly zero CJK in `en`!)
const touch=laboTerminals[0].entry
uAt.pin(UMEKITA_B1_Y,touch.u,touch.v,'umekitaSeasons','view',
  'JR WEST LABO · 四季触控台','JR WEST LABO · Seasons Touchscreen','JR WEST LABO 季節のタッチパネル',
  '梅北地下口闸内，水景幕墙旁的季节演出与合影体验台。',
  'A seasonal projection and photo spot beside the water wall inside Umekita Gate.',
  {arrival:laboTerminals.map(t=>t.range),aliases:['SEASONS','触控屏','互动台','Photo spot','フォトスポット','タッチパネル']})
uAt.pin(
  UMEKITA_B1_Y,
  -65.0,
  2.5,
  'jrWestLaboWall',
  'view',
  'JR WEST LABO 互动光影幕墙',
  'JR WEST LABO Interactive Water-City Wall',
  'JR WEST LABO 水の都・大阪 インタラクティブ空間',
  '梅北地下口闸内西端，14 米宽、3.3 米高的「水の都・大阪」互动幕墙，上方有两组五联屏，旁边设六面 SEASONS 触控屏。',
  'The 14 m by 3.3 m water wall at the west end of the paid B1 concourse, with two banks of five overhead displays and six SEASONS touchscreens.',
  { arrival: [apron(-65.5, 2.5, 2.3, 10.62)] },
)
function apron(u: number, v: number, w: number, d: number) {
  const [x, z] = uAt.point(u, v)
  return orientedRect(UMEKITA_B1_Y, x, z, w, d, umekitaLaboFrame.yaw)
}
const ek = ekibenColdPlusSpec
uAt.pin(-6, ek.u, ek.v + 1.64, 'umekitaEkibenColdPlus', 'rail',
  '梅北 COLD+ 车站便当自贩机', 'Umekita · COLD+ Ekiben Vending Machine',
  'うめきた地下口 見える駅弁自販機 COLD+ 旅弁当',
  '21、22 番扶梯旁，白色冷藏柜内陈列各式车站便当。', 'The white chilled bento vending machine beside the stairs to platforms 21 and 22.',
  { arrival: [apron(ek.u, ek.v + 1.64, 2.12, 1.85)], aliases: ['駅弁', 'Bento', '冷藏便当'] })
for (const [i, du] of drinkOffsets.entries()) {
  const n = i + 1
  const u = ekibenCuricoSpec.u + du, v = ekibenCuricoSpec.v + 1.6
  uAt.pin(-6, u, v, 'umekitaDrink' + n, 'rail',
    '梅北饮料自贩机 ' + n, 'Umekita · Drinks Machine ' + n, 'うめきた地下口 飲料自動販売機 ' + n,
    '21、22 番旁，位于 COLD+ 车站便当机一侧。', 'At the drinks machines beside COLD+ on the 21/22 side.',
    { arrival: [apron(u, v, 0.84, 1.76)], aliases: ['curico', '自动贩卖机'] })
}
const aed = paidAed96Spec
uAt.pin(-6, aed.u, aed.v - 1.27, 'umekitaAed96', 'rail',
  '梅北地下口 AED', 'Umekita · AED', 'うめきた地下口 改札内 AED',
  '在 23、24 番站台的东北侧下行梯旁。', 'Beside the northeast stairway to platforms 23 and 24.',
  { arrival: [apron(aed.u, aed.v - 1.27, 1.56, 1.42)], aliases: ['除颤器', '自動体外式除細動器'] })
// The LABO benches face the water wall but are approached from the back.
export const laboRows = laboBenches.map((b) => umekitaBenchRow(b.id, b.u, b.u + 1.184, b.v, 4, 0.631))
export const unpaidRows = unpaidBenches.map((b) => umekitaBenchRow(b.id, b.u - 0.033, b.u - 1.36, b.v, 7, 0.616))
for (const [i, b] of unpaidRows.entries()) {
  const side = i ? '南' : '北'
  uAt.pin(-6, b.u, b.v, i ? 'umekitaBenchSouth' : 'umekitaBenchNorth', 'rail',
    '梅北闸外' + side + '侧长椅', 'Umekita · ' + (i ? 'South' : 'North') + ' Benches Outside',
    'うめきた地下口 改札外 ' + side + '側ベンチ',
    '梅北地下口闸外大厅靠墙的座椅。', 'Seats along the wall opposite the gates.',
    { arrival: [b.arrival] })
}
uAt.pin(-6, laboRows[0].u, laboRows[0].v, 'umekitaLaboSeats', 'rail',
  '梅北 JR WEST LABO 候车座椅', 'Umekita · JR WEST LABO Waiting Area', 'うめきた地下口 JR WEST LABO 待合スペース',
  '闸内西端木格栅与横向吊屏旁的候车座位。', 'Seats under the overhead screens in the paid concourse.',
  { arrival: laboRows.map((b) => b.arrival) })

// ── 10. Staff & Evening Crowd Meeting / Viewing Points (verified walkable!) ──
function uvWorld(u: number, v: number, y: number, localYaw: number): Spawn {
  const [x, z] = localPoint(umekitaLaboFrame.x, umekitaLaboFrame.z, umekitaLaboFrame.yaw, u, v)
  return { x, y, z, yaw: umekitaLaboFrame.yaw + localYaw }
}

const infoStaffPos = uvWorld(umekitaOffice.u, umekitaOffice.v, UMEKITA_B1_Y, Math.PI / 2)
export const umekitaLaboStaff: readonly LaboStaffSpec[] = [
  { x: infoStaffPos.x, y: UMEKITA_B1_Y, z: infoStaffPos.z, yaw: infoStaffPos.yaw, role: 'retail' },
]

const b2Spot21 = platformAt(platforms.find((p) => p.number === 21)!, -165.0, 2.2)
const b2Spot23 = platformAt(platforms.find((p) => p.number === 23)!, -165.0, -2.1)

export const umekitaLaboMeetingPoints: readonly Spawn[] = [
  // Visitors admiring the 14 m JR WEST LABO water-city wall & SEASONS touchscreen
  uvWorld(-65.4, 1.8, UMEKITA_B1_Y, -Math.PI / 2),
  uvWorld(-65.4, 4.2, UMEKITA_B1_Y, -Math.PI / 2),
  uvWorld(-64.02, -1.986, UMEKITA_B1_Y, -Math.PI / 2),
  // Travellers browsing COLD+ ekiben vending beside 21/22 balustrade
  uvWorld(ekibenColdPlusSpec.u - 0.58, ekibenColdPlusSpec.v + 1.42, UMEKITA_B1_Y, Math.PI),
  // Travellers checking unpaid SPACER smart lockers & AI info kiosk
  uvWorld(2.42, smartLocker.v - 1.14, UMEKITA_B1_Y, -Math.PI / 2),
  uvWorld(1.76, umekitaTicketWall - umekitaMachines[2].t + 0.43, UMEKITA_B1_Y, -Math.PI / 2),
  // Passengers waiting beside Umekita B2 Track 21 PSD & Track 24 platform
  { x: b2Spot21.x, y: UMEKITA_B2_Y, z: b2Spot21.z, yaw: b2Spot21.yaw },
  { x: b2Spot23.x, y: UMEKITA_B2_Y, z: b2Spot23.z, yaw: b2Spot23.yaw + Math.PI },
]
