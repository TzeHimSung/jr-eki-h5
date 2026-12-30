import { orientedRect, type Point, type Spawn } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { addWestCare, westCare, westCareSolids } from './westCareLayout.ts'
import { addUmest, umestUnitNames, viaductShop, westFareRuns } from './westGateArcadeLayout.ts'
export { westFareRuns, westPaidOutline } from './westGateArcadeLayout.ts'

// ============================================================================
// JR Osaka Station 1F West Gate, Relocated Eki Marche Osaka UMEST (101-103 &
// 201-205), Hirohiko Araki "THE FOUNTAIN BOY", West Gate Paid Hall (100 m
// concourse & freestanding marble restroom/baby-care core), and West-
// Sakurabashi Under-Viaduct Zone across Yotsubashi-suji (x in [-232, -122],
// z in [-60, 46]).
//
// Pure-Node data contract (ZERO three or core/art.ts imports) so tools/bake.mjs
// and Node tests load this module directly via --experimental-strip-types.
//
// Verified 2026-12-15 real-world fact checks & baked city topology:
// 1. "THE FOUNTAIN BOY" is Hirohiko Araki's 2024-07-31 Ø1.98 m LED-backlit
//    stained-glass disc inside a matte-black sphere + inlaid brushed-stainless
//    floor plaque fronting JR Osaka Station West Gate (not a bronze statue).
// 2. The two north-window counters sell on both sides of the ticket
//    line. The seating, Akafuku and all five viaduct stores are public.
//    The paid wall follows the backs of the shops below the stairs.
// ============================================================================

export const WEST_GATE_Y = 0
export const WEST_CEILING_Y = 4.05

export type WestBoxKind =
  | 'fountainBoy'
  | 'umestNorthWing'
  | 'marblePier'
  | 'pillarSheetUnpaid'
  | 'pillarSheetPaid'
  | 'exitPier'
  | 'plazaKiosk'
  | 'viaductPier'
  | 'guardrail'
  | 'busTotem'
  | 'restroomCore'
  | 'staffOffice'
  | 'fareAdjustment'
  | 'aed'
  | 'lockers'
  | 'vending'
  | 'bench'

export type WestSolidBox = {
  readonly id: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly h: number
  readonly kind: WestBoxKind
}

export type UmestTenantSpec = {
  readonly code: '101' | '102' | '103' | '201' | '202' | '203' | '204' | '205'
  readonly wing: 'north' | 'east'
  readonly jp: string
  readonly en: string
  readonly subJp: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly primaryFace: 'W' | 'E' | 'S'
  readonly bg: string
  readonly fg: string
  readonly accent: string
}

export type PillarSheetSpec = {
  readonly id: string
  readonly zone: 'paid' | 'unpaid'
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly sheetFace: 'W' | 'E'
  readonly sheetW: number
  readonly sheetH: number
  readonly titleJp: string
  readonly titleEn: string
  readonly subJp: string
  readonly bg: string
  readonly accent: string
  readonly accent2: string
}

export type WestCameraCeilingSpec = {
  readonly id: string
  readonly y: number
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
}

export type WestStaffSpec = {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly yaw: number
  readonly role: 'retail' | 'food'
}

// Official JR West West Gate Pillar Sheet dimensions (spec_jr_osaka_sp_spots.pdf p.13)
export const PILLAR_SHEET_W = 1.012
export const PILLAR_SHEET_H = 2.785

// ── 1. Hirohiko Araki "THE FOUNTAIN BOY" Landmark (West Gate Plaza) ──
// Centered straight ahead of JR West Gate (x=-201, z=-5) in the wide-open
// forecourt plaza between x=-232 wall and x=-215 artPillars spine.
export const fountainBoySpec = {
  x: -222.0,
  z: -5.0,
  sphereRadius: 1.24,
  discDiameter: 1.98,
  yaw: Math.PI / 2, // Faces East (+X) directly toward JR Osaka Station West Gate
  plaqueX: -219.1,
  plaqueZ: -5.0,
  plaqueSize: 1.12,
} as const

// ── 2. Relocated Eki Marche Osaka UMEST Tenants (Verified 2026-12-15) ──
export const umestTenants: readonly UmestTenantSpec[] = [
  // West Gate North Wing (101-103): unpaid, immediately north of West Gate, facing West (-X)
  {
    code: '101',
    wing: 'north',
    jp: 'クリスピー・クリーム・ドーナツ',
    en: 'Krispy Kreme Doughnuts',
    subJp: 'ドーナツ・コーヒー',
    x0: -205.6,
    x1: -201.35,
    z0: -28.8,
    z1: -21.0,
    primaryFace: 'W',
    bg: '#006a38',
    fg: '#ffffff',
    accent: '#cf202f',
  },
  {
    code: '102',
    wing: 'north',
    jp: 'ビアードパパの作りたて工房',
    en: "beard papa's Cream Puffs",
    subJp: 'シュークリーム専門店',
    x0: -205.6,
    x1: -201.35,
    z0: -37.2,
    z1: -29.4,
    primaryFace: 'W',
    bg: '#f2c300',
    fg: '#1a1b1f',
    accent: '#232428',
  },
  {
    code: '103',
    wing: 'north',
    jp: '赤福',
    en: 'AKAFUKU',
    subJp: '伊勢名物 和菓子・五十鈴茶屋',
    x0: -205.6,
    x1: -201.35,
    z0: -47.2,
    z1: -39.4,
    primaryFace: 'W',
    bg: '#f6f1e4',
    fg: '#231f1c',
    accent: '#9c2d2a',
  },
  // Along the west kerb of Yotsubashi-suji. 201 opens onto Exit B;
  // 202-205 all face the east promenade. The rear line steps around the lifts.
  {
    code: '201',
    wing: 'east',
    jp: 'セブン‐イレブン ハートイン',
    en: '7-ELEVEN Heart-in JR Osaka Sta. West',
    subJp: 'コンビニエンスストア・ATM',
    ...viaductShop('201'),
    primaryFace: 'S',
    bg: '#f6f7f4',
    fg: '#107046',
    accent: '#ea6a1e',
  },
  {
    code: '202',
    wing: 'east',
    jp: '串かつ 松葉',
    en: 'Kushikatsu Matsuba',
    subJp: '大阪名物 串かつ立呑み',
    ...viaductShop('202'),
    primaryFace: 'E',
    bg: '#116949',
    fg: '#fff9ed',
    accent: '#cab063',
  },
  {
    code: '203',
    wing: 'east',
    jp: 'BRITISH PUB HUB',
    en: 'HUB West Gate Osaka',
    subJp: '英国風パブ・クラフトビール',
    ...viaductShop('203'),
    primaryFace: 'E',
    bg: '#163826',
    fg: '#f7e6b8',
    accent: '#c89e48',
  },
  {
    code: '204',
    wing: 'east',
    jp: 'たこ家道頓堀くくる',
    en: 'Takoya Dotonbori Kukuru',
    subJp: '大たこ入り たこ焼・明石焼',
    ...viaductShop('204'),
    primaryFace: 'E',
    bg: '#9c2020',
    fg: '#fff7ea',
    accent: '#f0c050',
  },
  {
    code: '205',
    wing: 'east',
    jp: '焼肉さつま',
    en: 'Yakiniku Satsuma',
    subJp: '大阪焼肉・ホルモン',
    ...viaductShop('205'),
    primaryFace: 'E',
    bg: '#2c1e1a',
    fg: '#fff3df',
    accent: '#cf3e2e',
  },
] as const

// ── 3. Official 10 West Gate Pillar Sheet Frames (6 Paid + 4 Unpaid) ──
// Exact H2.785 m x W1.012 m format on white-marble + teal glass-mosaic piers.
export const westPillarSheets: readonly PillarSheetSpec[] = [
  // 4 Unpaid Pillar Sheets (South West Gate plaza, aligned with UMEST 101-103 west line)
  {
    id: 'westUnpaidSheet1',
    zone: 'unpaid',
    x: -205.2,
    z: 15.0,
    w: 1.6,
    d: 1.6,
    h: 3.92,
    sheetFace: 'W',
    sheetW: PILLAR_SHEET_W,
    sheetH: PILLAR_SHEET_H,
    titleJp: 'JR大阪駅 西口エリア',
    titleEn: 'OSAKA STATION WEST GATE',
    subJp: 'イノゲート大阪・KITTE大阪直結',
    bg: '#eef4f5',
    accent: '#1a757d',
    accent2: '#0072bc',
  },
  {
    id: 'westUnpaidSheet2',
    zone: 'unpaid',
    x: -205.2,
    z: 23.5,
    w: 1.6,
    d: 1.6,
    h: 3.92,
    sheetFace: 'W',
    sheetW: PILLAR_SHEET_W,
    sheetH: PILLAR_SHEET_H,
    titleJp: 'エキマルシェ大阪 UMEST',
    titleEn: 'EKIMARCHE UMEST',
    subJp: '西口グルメ・テイクアウト',
    bg: '#f5efe6',
    accent: '#9c2d3a',
    accent2: '#d49a38',
  },
  {
    id: 'westUnpaidSheet3',
    zone: 'unpaid',
    x: -205.2,
    z: 32.0,
    w: 1.6,
    d: 1.6,
    h: 3.92,
    sheetFace: 'W',
    sheetW: PILLAR_SHEET_W,
    sheetH: PILLAR_SHEET_H,
    titleJp: 'WEST ART PROJECT',
    titleEn: 'WARP OSAKA WEST',
    subJp: 'アートが彩る新しい西口',
    bg: '#eceff4',
    accent: '#234a78',
    accent2: '#c95c34',
  },
  {
    id: 'westUnpaidSheet4',
    zone: 'unpaid',
    x: -205.2,
    z: 40.0,
    w: 1.6,
    d: 1.6,
    h: 3.92,
    sheetFace: 'W',
    sheetW: PILLAR_SHEET_W,
    sheetH: PILLAR_SHEET_H,
    titleJp: 'KITTE大阪・JPタワー',
    titleEn: 'JP TOWER OSAKA',
    subJp: '西口南側 すぐ',
    bg: '#f3efe8',
    accent: '#6f533c',
    accent2: '#c8a468',
  },
  // 6 Paid Pillar Sheets (along x=-192.2 structural lift grid, cleanly between lift shafts)
  {
    id: 'westPaidSheet1',
    zone: 'paid',
    x: -192.2,
    z: -45.0,
    w: 1.6,
    d: 1.6,
    h: 3.92,
    sheetFace: 'W',
    sheetW: PILLAR_SHEET_W,
    sheetH: PILLAR_SHEET_H,
    titleJp: '関空特急 はるか',
    titleEn: 'HARUKA AIRPORT EXPRESS',
    subJp: 'B2連絡通路経由 21番のりば',
    bg: '#edf3f8',
    accent: '#0068b7',
    accent2: '#2d93b8',
  },
  {
    id: 'westPaidSheet2',
    zone: 'paid',
    x: -192.2,
    z: -29.0,
    w: 1.6,
    d: 1.6,
    h: 3.92,
    sheetFace: 'W',
    sheetW: PILLAR_SHEET_W,
    sheetH: PILLAR_SHEET_H,
    titleJp: '特急サンダーバード',
    titleEn: 'THUNDERBIRD TO TSURUGA',
    subJp: '北陸新幹線へスムーズ乗換',
    bg: '#eef2f6',
    accent: '#184b86',
    accent2: '#4e8cb8',
  },
  {
    id: 'westPaidSheet3',
    zone: 'paid',
    x: -192.2,
    z: -21.0,
    w: 1.6,
    d: 1.6,
    h: 3.92,
    sheetFace: 'W',
    sheetW: PILLAR_SHEET_W,
    sheetH: PILLAR_SHEET_H,
    titleJp: 'WESTER & ICOCA',
    titleEn: 'SMART KANSAI RAIL',
    subJp: 'モバイルICOCAでスムーズ改札',
    bg: '#edf6f4',
    accent: '#0d7a72',
    accent2: '#39a3d6',
  },
  {
    id: 'westPaidSheet4',
    zone: 'paid',
    x: -192.2,
    z: 10.8,
    w: 1.6,
    d: 1.6,
    h: 3.92,
    sheetFace: 'W',
    sheetW: PILLAR_SHEET_W,
    sheetH: PILLAR_SHEET_H,
    titleJp: '冬の関西 旅めぐり',
    titleEn: 'WINTER KANSAI JOURNEY',
    subJp: '京都・神戸・奈良へ JR西日本',
    bg: '#f6f2eb',
    accent: '#8a3230',
    accent2: '#d4a34a',
  },
  {
    id: 'westPaidSheet5',
    zone: 'paid',
    x: -192.2,
    z: 25.0,
    w: 1.6,
    d: 1.6,
    h: 3.92,
    sheetFace: 'W',
    sheetW: PILLAR_SHEET_W,
    sheetH: PILLAR_SHEET_H,
    titleJp: 'おおさか東線 直通',
    titleEn: 'OSAKA HIGASHI LINE',
    subJp: '新大阪・放出・久宝寺方面',
    bg: '#edf2f5',
    accent: '#476f8f',
    accent2: '#1f4f73',
  },
  {
    id: 'westPaidSheet6',
    zone: 'paid',
    x: -192.2,
    z: 31.5,
    w: 1.6,
    d: 1.6,
    h: 3.92,
    sheetFace: 'W',
    sheetW: PILLAR_SHEET_W,
    sheetH: PILLAR_SHEET_H,
    titleJp: '大阪環状線',
    titleEn: 'OSAKA LOOP LINE',
    subJp: '西九条・天王寺・京橋方面',
    bg: '#f7f0ee',
    accent: '#ce3320',
    accent2: '#e88b35',
  },
] as const

// ── 4. West-Sakurabashi Under-Viaduct Zone Geometry Specs (Yotsubashi-suji) ──
// Aligned strictly with the baked dual-carriageway road (x in [-168.75,-159.25]
// & [-157.0,-147.25]), baked center median (x in [-159.0,-157.25]), and baked
// south pedestrian crosswalk (z in [41.0,44.8]) so ZERO live traffic or
// crosswalks are blocked!
export const viaductRoadBounds = {
  westKerbX: -169.0,
  medianX: -158.1,
  eastKerbX: -146.1,
  z0: -58.5,
  z1: 45.5,
} as const

export const viaductCrosswalkSouth = {
  z0: 41.1,
  z1: 44.7,
  westRoadX0: -168.5,
  westRoadX1: -159.1,
  eastRoadX0: -156.8,
  eastRoadX1: -147.3,
} as const

// Bridge piers sit strictly on the baked center median (x=-158.1, w=1.18) and
// east kerb sidewalk edge (x=-146.1, w=1.28), completely clear of z in [39,46]
// crosswalk and clear of all live traffic lanes!
export const viaductPierZs = [-50.0, -33.0, -16.0, 2.0, 19.0, 36.0] as const

export const viaductMedianPiers = viaductPierZs.map((z, i) => ({
  id: `viaductMedianPier_${i}`,
  x: -158.1,
  z,
  w: 1.18,
  d: 1.36,
  h: 3.94,
}))

export const viaductEastPiers = viaductPierZs.map((z, i) => ({
  id: `viaductEastPier_${i}`,
  x: -146.1,
  z,
  w: 1.28,
  d: 1.36,
  h: 3.94,
}))

// East kerb guardrails between bridge piers (cleanly broken around shuttle bus
// boarding bay z in [22.0, 29.0] and south crosswalk z in [37.0, 46.0]!).
export const viaductEastGuardrailSpans: readonly [number, number][] = [
  [-49.1, -33.9],
  [-32.1, -16.9],
  [-15.1, 1.1],
  [2.9, 18.1],
  [29.5, 35.1],
] as const

export const shuttleBusTotem = {
  id: 'westShuttleBusTotem',
  x: -146.1,
  z: 25.5,
  w: 0.56,
  d: 2.2,
  h: 2.85,
} as const

// ── 5. West Gate Paid Hall Key Element Specs ──
export const westPaidStaffOfficeSpec = {
  id: 'westPaidStaffOffice',
  x0: -200.8,
  x1: -199.1,
  z0: 12.6,
  z1: 20.2,
  h: 3.88,
} as const

export const westPaidAedSpec = {
  id: 'westPaidAed',
  x0: -200.8,
  x1: -200.18,
  z0: 10.2,
  z1: 11.8,
  h: 2.05,
} as const

export const westPaidFareAdjSpec = {
  id: 'westPaidFareAdj',
  x0: -200.8,
  x1: -199.45,
  z0: 21.2,
  z1: 26.4,
  h: 2.38,
} as const

export const westPaidLockerBanks = [
  { id: 'westPaidLockersS', x0: -200.8, x1: -199.65, z0: 27.4, z1: 34.4, h: 2.24, face: 'E' as const },
  { id: 'westPaidLockersN', x0: -200.8, x1: -199.65, z0: -47.8, z1: -41.4, h: 2.24, face: 'E' as const },
] as const

// Keep the machines on the paid side, clear of the two serving windows.
const southeast = westFareRuns.find(r=>r.bay==='201')!.x
export const westPaidVendingBanks = [
  { id: 'westPaidCuricoN', x0: -200.8, x1: -199.65, z0: -54.6, z1: -49.6, h: 2.08, face: 'E' as const, count: 3 },
  { id: 'westPaidCuricoSE', x0: southeast-1.389, x1: southeast-.289, z0: 29.925, z1: 33.925, h: 2.08, face: 'W' as const, count: 2 },
] as const

export const westPaidBenches = [
  { id: 'westPaidBenchN', x0: -183.1, x1: -181.7, z0: -47.0, z1: -43.0, h: 0.92 },
  { id: 'westPaidBenchMidS', x0: -183.1, x1: -181.7, z0: 9.2, z1: 13.2, h: 0.92 },
  { id: 'westPaidBenchS', x0: -183.1, x1: -181.7, z0: 25.5, z1: 29.5, h: 0.92 },
] as const

export const westPaidExitPiers = [
  { id: 'westPaidExitPierN', x0: -193.72, x1: -192.68, z0: -10.32, z1: -9.28, h: 3.92 },
  { id: 'westPaidExitPierS', x0: -193.72, x1: -192.68, z0: -0.72, z1: 0.32, h: 3.92 },
] as const

export const westExtGatePiers = [
  { id: 'westExtPierGateN', x0: -204.0, x1: -202.4, z0: -13.1, z1: -11.5, h: 3.92 },
  { id: 'westExtPierGateS', x0: -204.0, x1: -202.4, z0: 1.5, z1: 3.1, h: 3.92 },
] as const

export const westPlazaKioskSpec = {
  id: 'westGatePlazaKiosk',
  x0: -205.25,
  x1: -204.35,
  z0: -12.85,
  z1: -11.75,
  h: 2.15,
} as const

// ── 6. Unified Collision Solids Array ──
export const westGateSolids: readonly WestSolidBox[] = [
  // Hirohiko Araki "THE FOUNTAIN BOY" sphere + plinth (floor plaque at x=-219.1 stays walkable!)
  {
    id: 'fountainBoySphere',
    x0: fountainBoySpec.x - 1.35,
    x1: fountainBoySpec.x + 1.35,
    z0: fountainBoySpec.z - 1.35,
    z1: fountainBoySpec.z + 1.35,
    h: 2.6,
    kind: 'fountainBoy',
  },
  // Exterior West Gate marble+teal framing piers & digital info totem
  ...westExtGatePiers.map((p) => ({ ...p, kind: 'marblePier' as const })),
  { ...westPlazaKioskSpec, kind: 'plazaKiosk' },

  // 102/103 are sales counters only. The neighbouring doughnut shop
  // has its own glazed return and seating fixtures.
  {
    id: 'umestNorthWing102_103',
    x0: -205.6,
    x1: -201.35,
    z0: -47.8,
    z1: umestTenants.find(t=>t.code==='101')!.z0,
    h: 3.92,
    kind: 'umestNorthWing',
  },

  // 10 Official Pillar Sheet Piers (6 Paid + 4 Unpaid)
  ...westPillarSheets.map((p) => ({
    id: p.id,
    x0: p.x - p.w / 2,
    x1: p.x + p.w / 2,
    z0: p.z - p.d / 2,
    z1: p.z + p.d / 2,
    h: p.h,
    kind: p.zone === 'paid' ? ('pillarSheetPaid' as const) : ('pillarSheetUnpaid' as const),
  })),

  // West-Sakurabashi Under-Viaduct Bridge Piers (median + east kerb; zero road/crosswalk intrusion!)
  ...[...viaductMedianPiers, ...viaductEastPiers].map((p) => ({
    id: p.id,
    x0: p.x - p.w / 2,
    x1: p.x + p.w / 2,
    z0: p.z - p.d / 2,
    z1: p.z + p.d / 2,
    h: p.h,
    kind: 'viaductPier' as const,
  })),

  // East-kerb pedestrian safety guardrails between viaduct piers (south crosswalk & bus bay stay wide open!)
  ...viaductEastGuardrailSpans.map(([z0, z1], si) => ({
    id: `viaductEastGuard_${si}`,
    x0: viaductRoadBounds.eastKerbX - 0.12,
    x1: viaductRoadBounds.eastKerbX + 0.12,
    z0,
    z1,
    h: 0.96,
    kind: 'guardrail' as const,
  })),

  // East-kerb shuttle bus shelter sign totem (cleanly inside open bay z in [22.0, 29.0])
  {
    id: shuttleBusTotem.id,
    x0: shuttleBusTotem.x - shuttleBusTotem.w / 2,
    x1: shuttleBusTotem.x + shuttleBusTotem.w / 2,
    z0: shuttleBusTotem.z - shuttleBusTotem.d / 2,
    z1: shuttleBusTotem.z + shuttleBusTotem.d / 2,
    h: shuttleBusTotem.h,
    kind: 'busTotem',
  },

  // West Gate Paid Hall Freestanding Marble Restroom Core, Staffed Office, Fare Adj, AED, Lockers, CURICO, Benches, Exit Piers
  ...westCareSolids.map((box) => ({ ...box, kind: 'restroomCore' as const })),
  { ...westPaidStaffOfficeSpec, kind: 'staffOffice' },
  { ...westPaidAedSpec, kind: 'aed' },
  { ...westPaidFareAdjSpec, kind: 'fareAdjustment' },
  ...westPaidLockerBanks.map((l) => ({
    id: l.id,
    x0: l.x0,
    x1: l.x1,
    z0: l.z0,
    z1: l.z1,
    h: l.h,
    kind: 'lockers' as const,
  })),
  ...westPaidVendingBanks.map((v) => ({
    id: v.id,
    x0: v.x0,
    x1: v.x1,
    z0: v.z0,
    z1: v.z1,
    h: v.h,
    kind: 'vending' as const,
  })),
  ...westPaidBenches.map((b) => ({ ...b, kind: 'bench' as const })),
  ...westPaidExitPiers.map((p) => ({ ...p, kind: 'exitPier' as const })),
] as const

// ── 7. Camera Ceilings for West Gate Exterior, Paid Hall & Under-Viaduct ──
// Ensures third-person camera stays cleanly beneath the faceted ceiling frieze,
// railway viaduct girders (y=3.68), and West Gate overhead exit/transfer beams.
export const westGateCameraCeilings: readonly WestCameraCeilingSpec[] = [
  ...westFareRuns.filter(r=>r.bay!=='wall').map((r,i)=>({
    id:'westArcadeCeiling'+i, y:0, clear:r.h-.103, top:WEST_CEILING_Y,
    outline:[[r.x,r.z0],[-171.4,r.z0],[-171.4,r.z1],[r.x,r.z1]] as Point[],
  })),
  {
    id: 'westCareCeiling',
    y: 0,
    clear: westCare.h - 0.08,
    top: WEST_CEILING_Y,
    outline: [
      [westCare.x0, westCare.z0],
      [westCare.x1, westCare.z0],
      [westCare.x1, westCare.z1],
      [westCare.x0, westCare.z1],
    ],
  },
  {
    id: 'westGateExteriorPlaza',
    y: 0,
    clear: 3.74,
    top: 4.18,
    outline: [
      [-232, -54],
      [-201, -54],
      [-201, 46],
      [-232, 46],
    ],
  },
  {
    id: 'westGatePaidHallCeiling',
    y: 0,
    clear: 3.72,
    top: 4.18,
    outline: [
      [-201, -60],
      [-172, -60],
      [-172, 40.8],
      [-201, 40.8],
    ],
  },
  {
    id: 'westSakurabashiViaductCeiling',
    y: 0,
    clear: 3.58,
    top: 4.18,
    outline: [
      [-172, -58],
      [-122, -58],
      [-122, 46],
      [-172, 46],
    ],
  },
] as const

export const westGatePlan = floorplan()
export const umestLayout = addUmest(westGatePlan,umestTenants)
export const umestCustomerRooms = umestLayout.interiors
export const umestSeats = umestLayout.seats

// ── 8. Staff Positions (behind counters / inside glass staffed station office) ──
export const westGateStaff: readonly WestStaffSpec[] = [
  // Inside West Gate Paid Hall dark-framed glass staffed station office
  { x: -199.95, y: 0, z: 16.4, yaw: Math.PI / 2, role: 'retail' },
  ...umestLayout.staff,
  { x: -204.3, y: 0, z: -33.3, yaw: -Math.PI / 2, role: 'retail' },
  { x: -204.3, y: 0, z: -43.3, yaw: -Math.PI / 2, role: 'retail' },
] as const

// ── 9. Meeting / Admiring Points (all strictly on verified clear walkable floor) ──
export const westGateMeetingPoints: readonly Spawn[] = [
  // Visitors admiring Hirohiko Araki's THE FOUNTAIN BOY & floor plaque
  { x: -218.2, y: 0, z: -5.0, yaw: -Math.PI / 2 },
  { x: -218.7, y: 0, z: -3.2, yaw: -Math.PI * 0.65 },
  { x: -218.7, y: 0, z: -6.8, yaw: -Math.PI * 0.35 },
  // Shoppers browsing UMEST 101-103 north of West Gate
  { x: -207.2, y: 0, z: -24.9, yaw: Math.PI / 2 },
  { x: -207.2, y: 0, z: -33.3, yaw: Math.PI / 2 },
  { x: -207.2, y: 0, z: -43.3, yaw: Math.PI / 2 },
  // Diners & commuters along UMEST 201-205 terracotta arcade sidewalk (x=-170.4)
  { x: -170.35, y: 0, z: 32.5, yaw: -Math.PI / 2 },
  { x: -170.35, y: 0, z: 19.2, yaw: -Math.PI / 2 },
  { x: -170.35, y: 0, z: -3.32, yaw: -Math.PI / 2 },
  { x: -170.35, y: 0, z: -23.64, yaw: -Math.PI / 2 },
  // Commuters waiting at east-side shuttle bus stop under viaduct
  { x: -144.2, y: 0, z: 24.5, yaw: -Math.PI / 2 },
  { x: -144.2, y: 0, z: 26.5, yaw: -Math.PI / 2 },
  // Passengers pausing inside West Gate Paid Hall waiting area
  { x: -184.4, y: 0, z: -45.0, yaw: Math.PI / 2 },
  { x: -184.4, y: 0, z: 11.2, yaw: Math.PI / 2 },
  { x: -184.4, y: 0, z: 27.5, yaw: Math.PI / 2 },
] as const

// The main station owns the continuous slab and the stepped fare boundary.
const g = westGatePlan.at()

for (const box of westGateSolids) {
  g.block(
    WEST_GATE_Y,
    (box.x0 + box.x1) / 2,
    (box.z0 + box.z1) / 2,
    box.x1 - box.x0,
    box.z1 - box.z0,
    0,
    box.h,
  )
}

// Pedestrian crowd lanes across West Gate plaza, UMEST arcade, Yotsubashi-suji crosswalk & Paid Hall
g.lane(0, -208.2, -48.0, -208.2, 42.0, 10) // West Gate front promenade past UMEST 101-103 & South plaza
g.lane(0, -219.0, -34.0, -219.0, 32.0, 6) // West plaza past THE FOUNTAIN BOY (clear of sphere at x=-222)
g.lane(0, -197.42, -52, -197.42, 37, 10)
g.lane(0, -188.32, -50, -188.32, 34, 6)
g.lane(0, -170.35, -46.0, -170.35, 42.9, 8) // UMEST 201-205 terracotta arcade sidewalk
g.lane(0, -196.0, 42.9, -128.0, 42.9, 10) // South West-Sakurabashi pedestrian crosswalk across Yotsubashi-suji
g.lane(0, -143.8, -50.0, -143.8, 42.9, 8) // East under-viaduct sidewalk past shuttle bus stop

// Discoverable 1F West Gate & UMEST pins (strictly zero CJK in en strings!)
const akafuku = umestTenants.find((shop) => shop.code === '103')!
const akafukuZ = (akafuku.z0 + akafuku.z1) / 2
g.pin(
  0, akafuku.x0 - 1.14, akafukuZ, 'umest' + akafuku.code, 'mall',
  '赤福 · UMEST 西口', 'Akafuku · UMEST West Gate', akafuku.jp + ' エキマルシェ大阪ウメスト店',
  '西口闸外北翼的伊势点心柜台，位于泡芙店北侧。',
  'Ise sweets counter north of the cream puff shop, outside the West Gate.',
  { aliases: [akafuku.jp, akafuku.en], arrival: [orientedRect(0, akafuku.x0 - 1, akafukuZ, 1.94, akafuku.z1 - akafuku.z0 - 1, 0)] },
)
// Only the public entrance owns an unqualified unit number. The two
// windows inside the fare line remain searchable with an explicit suffix.
for (const { code } of umestTenants) {
  const pin = westGatePlan.pins.find((p) => p.id === 'umest' + code)!
  const units = umestUnitNames(code)
  const outside = umestLayout.windows.some(({ store }) => store.code === code)
    ? units.flatMap((unit) => [unit + ' 改札外', unit + ' 闸外', unit + ' outside'])
    : []
  pin.aliases = [...(pin.aliases ?? []), ...units, ...outside]
}
g.pin(
  0,
  -218.2,
  -5.0,
  'fountainBoy',
  'view',
  'THE FOUNTAIN BOY（喷水小僧）',
  'THE FOUNTAIN BOY (Fountain Boy Stained Glass)',
  'THE FOUNTAIN BOY（噴水小僧）',
  '位于 JR 大阪站西口前的荒木飞吕彦彩绘玻璃公共艺术「THE FOUNTAIN BOY」，直径 1.98 米 LED 背光彩窗嵌于哑光黑球体之中，地面镶嵌圆形不锈钢铭牌。',
  'Hirohiko Araki public art landmark fronting JR Osaka Station West Gate: a 1.98 m LED-backlit stained-glass disc inside a matte-black architectural sphere with an inlaid circular stainless floor plaque.',
)
g.pin(
  0,
  -207.4,
  -33.3,
  'umestWestNorth',
  'mall',
  'Eki Marche 大阪 UMEST（西口北翼）',
  'Eki Marche Osaka UMEST (West Gate North Wing)',
  'エキマルシェ大阪 UMEST（101〜103）',
  '紧邻 JR 大阪站西口北侧的甜点与伴手礼区，汇集 Krispy Kreme Doughnuts、beard papa 泡芙与伊势名物赤福。',
  'Sweets and takeaway wing immediately north of JR Osaka Station West Gate featuring Krispy Kreme Doughnuts, beard papa cream puffs, and Akafuku.',
)
g.pin(
  0,
  -170.35,
  10.3,
  'umestUnderViaduct',
  'mall',
  'Eki Marche 大阪 UMEST（高架下美食带）',
  'Eki Marche Osaka UMEST (Under-Viaduct Arcade)',
  'エキマルシェ大阪 UMEST（201〜205）',
  '位于西口高架下红砖拱廊外侧的餐饮美食带，包含 7-Eleven Heart-in、串炸松叶、HUB 英式酒吧、くくる章鱼烧与烧肉さつま，南端紧邻四桥筋人行横道通往樱桥口。',
  'Unpaid terracotta under-viaduct dining arcade east of West Gate featuring 7-Eleven Heart-in, Kushikatsu Matsuba, British Pub HUB, Dotonbori Kukuru, and Yakiniku Satsuma beside the Yotsubashi-suji crosswalk to Sakurabashi.',
)
addWestCare(westGatePlan)
