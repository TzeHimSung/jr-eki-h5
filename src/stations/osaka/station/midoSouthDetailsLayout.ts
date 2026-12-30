import { type Point, type Spawn } from '../../../core/world.ts'
import { menyaStaff } from './menyaLayout.ts'
import { southWindowStaff, southQueue } from './southPassageLayout.ts'
export { mannekenCounter } from './southPassageLayout.ts'
export { menyaOsakaCutSpec } from './menyaLayout.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { midoCorner, midoNorthRecess, midosujiLine, southLine } from './jrGateLayout.ts'

// Pure-Node spatial layout for JR Osaka Station Phase 3 Stage 1C:
// - Midosuji Paid Hall facilities (Railway Police office, fare adjustment booths,
//   CURICO vending, waiting benches, wall AED) and South Gate counter staff
// - South Gate Plaza Big Sheet, AED, Osaka 1st-5th Gen History Gallery, Granvia 1F lockers
// - 2026 Face-Recognition Gate lane markers (3F Bridge Gate #7 & B1 Umekita Gate #5)
// - 2F Atrium 4 stainless sprinkler piers, O-Vision rear twin sheets & LUCUA 1100 2F west entry
// - 2F South Gate Concourse direct 2F<->B1 escalator (#62), B1 landing & granite directory piers
export const midoSouthDetailsPlan = floorplan()
const g = midoSouthDetailsPlan.at()

export type WallFacilitySpec = {
  readonly id: string
  readonly y: number
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly face: 'north' | 'south' | 'east' | 'west'
  readonly kind: 'railwayPolice' | 'fareBooth' | 'curico' | 'bench' | 'aed' | 'granviaLockers'
  readonly titleJp?: string
  readonly titleEn?: string
  readonly count?: number
}

export function fixtureFrame(f:WallFacilitySpec){
  const side=f.face==='east'||f.face==='west'
  const yaw=f.face==='south'?0:f.face==='north'?Math.PI:f.face==='east'?Math.PI/2:-Math.PI/2
  return {x:f.x,z:f.z,w:side?f.d:f.w,d:side?f.w:f.d,yaw}
}

export function midoMachineOffsets(f:WallFacilitySpec){
  const {w}=fixtureFrame(f)
  const count=f.count??3
  if(f.kind==='curico'){
    const pitch=(w-0.44)/count
    return Array.from({length:count},(_,i)=>-w/2+0.04+(i+0.5)*pitch)
  }
  const pitch=Math.min(1.18,(w-0.4)/count)
  return Array.from({length:count},(_,i)=>(i-(count-1)/2)*pitch)
}

// Midosuji paid concourse and the return behind Central Court.
// Every fixture sits flush along outer fare walls with >= 2.8 m clearances to
// all existing escalators, lifts (K/L/M/N/O), gates, stands, and crowd lanes.
export const midoPaidFacilities: readonly WallFacilitySpec[] = [
  // Railway Police glass office frontage at NE paid corner (JR premises map p.5)
  {
    id: 'midoRailwayPolice',
    y: 0,
    x: 95.8,
    z: -58.95,
    w: 6.2,
    d: 1.65,
    h: 3.55,
    face: 'south',
    kind: 'railwayPolice',
    titleJp: '大阪府警察 鉄道警察隊',
    titleEn: 'Osaka Prefectural Railway Police',
  },
  // Fare-adjustment booth on east fare wall north of Midosuji Gate
  {
    id: 'midoPaidFareEast',
    y: 0,
    x: 107.05,
    z: midosujiLine.z - midosujiLine.counterV - 0.19,
    w: 1.32,
    d: 4.6,
    h: 2.62,
    face: 'west',
    kind: 'fareBooth',
    titleJp: 'のりこし精算機・ICOCAチャージ',
    titleEn: 'Fare Adjustment · ICOCA Charge',
    count: 3,
  },
  // JR map 20104: inside South Gate at its east end, opposite the stamp.
  {
    id: 'midoPaidFareSouth',
    y: 0,
    x: southLine.x + southLine.counterV,
    z: 45.05,
    w: 5.4,
    d: 1.32,
    h: 2.52,
    face: 'north',
    kind: 'fareBooth',
    titleJp: 'のりこし精算機・南口精算所',
    titleEn: 'Fare Adjustment · South Gate',
    count: 3,
  },
  // Wall AED cabinet beside north Midosuji Gate paid approach
  {
    id: 'midoPaidAed',
    y: 0,
    x: 107.44,
    z: midosujiLine.z - midosujiLine.counterV + 2.56,
    w: 0.44,
    d: 0.72,
    h: 1.96,
    face: 'west',
    kind: 'aed',
  },
  // CURICO beverage vending banks along west fare wall (clear of Menya & washrooms by > 9 m)
  {
    id: 'midoPaidCuricoMid',
    y: 0,
    x: 53.85,
    z: -7.0,
    w: 1.05,
    d: 3.6,
    h: 2.02,
    face: 'east',
    kind: 'curico',
    count: 3,
  },
  {
    id: 'midoPaidCuricoNorth',
    y: 0,
    x: 53.85,
    z: -25.5,
    w: 1.05,
    d: 3.6,
    h: 2.02,
    face: 'east',
    kind: 'curico',
    count: 3,
  },
  // Waiting benches along west and north fare walls
  {
    id: 'midoPaidBenchWestN',
    y: 0,
    x: 53.85,
    z: -42.5,
    w: 0.92,
    d: 4.6,
    h: 0.88,
    face: 'east',
    kind: 'bench',
  },
  {
    id: 'midoPaidBenchWestS',
    y: 0,
    x: midoCorner.x1 + 0.85,
    z: 29.0,
    w: 0.92,
    d: 4.6,
    h: 0.88,
    face: 'east',
    kind: 'bench',
  },
  {
    id: 'midoPaidBenchNorth',
    y: 0,
    x: 66.5,
    z: midoNorthRecess.z1+0.9,
    w: 4.6,
    d: 0.92,
    h: 0.88,
    face: 'south',
    kind: 'bench',
  },
] as const

// ── 3. South Gate Big Sheet (H1.80 x W6.40 m), South Gate AED & Granvia 1F Coin Lockers ──
export const southGateBigSheet = {
  y: 0,
  x: 98.4,
  z: 46.34,
  w: 6.72,
  d: 0.24,
  h: 2.92,
  sheetW: 6.4,
  sheetH: 1.8,
  centerY: 1.88,
} as const

export const southGatePublicFacilities: readonly WallFacilitySpec[] = [
  {
    id: 'southGatePublicAed',
    y: 0,
    x: southLine.x + southLine.pierV - 0.009,
    z: southLine.z + 0.963,
    w: 0.72,
    d: 0.34,
    h: 1.96,
    face: 'south',
    kind: 'aed',
  },
  // Hotel Granvia Osaka 1F exterior coin locker bank east of the Granvia entrance door
  {
    id: 'granvia1fLockers',
    y: 0,
    x: -28.2,
    z: 104.29,
    w: 4.4,
    d: 0.68,
    h: 2.28,
    face: 'south',
    kind: 'granviaLockers',
    titleJp: 'コインロッカー',
    titleEn: 'Coin Lockers',
  },
] as const

// ── 4. OSAKA STATION CITY HISTORY & GALLERY (1st-5th Gen Osaka Station on Granvia Granite Piers) ──
// Mounted 0.025 m proud on existing 1.50 x 1.50 m speckled granite forepillars outside Hotel Granvia.
export type HistoryGalleryPanel = {
  readonly gen: '1st' | '2nd' | '3rd' | '4th' | '5th'
  readonly years: string
  readonly jpTitle: string
  readonly enTitle: string
  readonly summaryJp: string
  readonly x: number
  readonly z: number
}

export const historyGalleryPanels: readonly HistoryGalleryPanel[] = [
  {
    gen: '1st',
    years: '1874~1899',
    jpTitle: '初代 大阪駅',
    enTitle: '1st Generation Osaka Station',
    summaryJp: '明治7年(1874年)5月11日開業・赤煉瓦造りの西洋建築',
    x: -23.9,
    z: 105.15,
  },
  {
    gen: '2nd',
    years: '1901~1935',
    jpTitle: '第2代 大阪駅',
    enTitle: '2nd Generation Osaka Station',
    summaryJp: '明治34年竣工・緑青ドーム屋根と石造り大アーチ駅舎',
    x: -23.9,
    z: 112.95,
  },
  {
    gen: '3rd',
    years: '1940~1979',
    jpTitle: '第3代 大阪駅',
    enTitle: '3rd Generation Osaka Station',
    summaryJp: '昭和15年完成・高架化とともに誕生した近代的ターミナル',
    x: -47.9,
    z: 105.15,
  },
  {
    gen: '4th',
    years: '1979~2011',
    jpTitle: '第4代 大阪駅',
    enTitle: '4th Generation Osaka Station',
    summaryJp: '昭和58年アクティ大阪開業・百貨店とホテルを併設',
    x: -47.9,
    z: 112.95,
  },
  {
    gen: '5th',
    years: '2011~',
    jpTitle: '第5代 大阪駅',
    enTitle: '5th Generation · OSAKA STATION CITY',
    summaryJp: '平成23年誕生・大屋根ドームと南北ゲートビルを貫く未来駅',
    x: -47.9,
    z: 120.75,
  },
] as const

export { faceRecognitionGates } from './jrGateLayout.ts'

// ── 6. 2F Atrium Sprinkler Piers, O-Vision Rear Twin Sheets & LUCUA 1100 2F West Entry ──
// Matches spec_osc_atrium_plaza_ovision.pdf p.3-4 (h = 3.275 / 3.516 m) & SP p.16-17.
export const atriumSprinklerPiers = [
  { id: 'sprinklerFarWest', x: -11.15, z: -82.78, w: 0.36, d: 0.48, h: 3.516, hasPlinth: false },
  { id: 'sprinklerMidWest', x: -6.12, z: -82.78, w: 0.36, d: 0.48, h: 3.275, hasPlinth: false },
  { id: 'sprinklerMidEast', x: -1.38, z: -82.78, w: 0.36, d: 0.48, h: 3.275, hasPlinth: false },
  { id: 'sprinklerFarEast', x: 3.65, z: -82.78, w: 0.53, d: 0.5, h: 3.516, hasPlinth: true },
] as const

export const oVisionRearTwinSheets = [
  { id: 'oVisionRearWest', x: -8.65, y: 7.72, z: -81.84, w: 2.4, h: 1.8 },
  { id: 'oVisionRearEast', x: 1.15, y: 7.72, z: -81.84, w: 2.4, h: 1.8 },
] as const

// 12 m double-height champagne-gold/bronze glass curtain wall closing the blank gap
// between northWestCosmetics (x=-38) and west Atrium wall (x=-26.4) at z=-103.55.
export const lucua1100West2fEntry = {
  y: 6,
  x0: -38.0,
  x1: -26.4,
  z: -103.55,
  depth: 0.72,
  height: 11.4, // double-height champagne curtain wall rising cleanly under 5F podium soffit
  directoryPylon: { x: -37.1, z: -98.8, w: 0.62, d: 0.62, h: 2.68 },
} as const

// The 2F entries face across the atrium. Keep the link between the two
// escalator aprons, the east-west tactile strip and the west lift lobby clear.
export const atriumStorefronts = [
  { id: 'westMarket', x: -27.09, sign: 1, start: -103.19, end: -80.96, z: -88, width: 6.4 },
  { id: 'westLift', x: -27.09, sign: 1, start: -78.03, end: -68, z: -75.3, width: 3.8 },
  { id: 'eastGallery', x: 20.82, sign: -1, start: -97.12, end: -82.06, z: -88, width: 6.4 },
  { id: 'eastArcade', x: 20.82, sign: -1, start: -82.06, end: -68, z: -74.32, width: 5.6 },
] as const
export const atriumGlazing = atriumStorefronts.flatMap(({x, start, end, z, width, sign}) =>
  [[start, z-width/2], [z+width/2, end]].map(([z0,z1]) =>
    ({x, sign, y: 6, z: (z0+z1)/2, width: z1-z0, height: 5.12})))
for (const p of atriumGlazing) g.block(p.y,p.x,p.z,0.172,p.width,0,p.height)

// The direct bank ascends from the southern B1 cross-passage to the
// north side of the 2F promenade. The street crosses under the high end.
const direct = { x: 17.46, fromZ: 129.18, toZ: 108.78, w: 1.62, rise: 12 }
const half = (direct.fromZ + direct.toZ) / 2
export const escalator62Spec = {
  ...direct,
  b1Lobby: { x0: 9.9, z0: 112.06, x1: 24.8, z1: 132.8 },
  groundEnclosure: { x: direct.x, z: half, w: 3.56, d: 9.28, h: 3.18 },
} as const

// The B1 shops still connect to the diagonal passage independently of #62.
export const eastLiftLobby = { x0: 33.5, z0: 87.5, x1: 45.2, z1: 105.8 } as const
const enc = escalator62Spec.groundEnclosure
export const escalator62GroundCut: Point[][] = [[
  [enc.x - enc.w / 2, enc.z - enc.d / 2],
  [enc.x + enc.w / 2, enc.z - enc.d / 2],
  [enc.x + enc.w / 2, enc.z + enc.d / 2],
  [enc.x - enc.w / 2, enc.z + enc.d / 2],
]]

export const southGate2fDirectoryPiers = [
  { id: 'sg2fNorthPier', y: 6, x: 24.5, z: 64.85, w: 1.05, d: 1.05, h: 4.92 },
  { id: 'sg2fSouthPier', y: 6, x: 36.2, z: 111.5, w: 1.05, d: 1.05, h: 4.92 },
] as const

// ── Register all floorplan areas, ramps, collision blocks, lanes & pins ──
for (const f of [...midoPaidFacilities, ...southGatePublicFacilities]) {
  g.block(f.y, f.x, f.z, f.w, f.d, 0, f.h)
}
g.block(
  southGateBigSheet.y,
  southGateBigSheet.x,
  southGateBigSheet.z,
  southGateBigSheet.w,
  southGateBigSheet.d,
  0,
  southGateBigSheet.h,
)
for (const sp of atriumSprinklerPiers) {
  g.block(6, sp.x, sp.z, sp.w, sp.d, 0, sp.h)
}
g.block(
  lucua1100West2fEntry.y,
  (lucua1100West2fEntry.x0 + lucua1100West2fEntry.x1) / 2,
  lucua1100West2fEntry.z,
  lucua1100West2fEntry.x1 - lucua1100West2fEntry.x0,
  lucua1100West2fEntry.depth,
  0,
  lucua1100West2fEntry.height,
)
g.block(
  lucua1100West2fEntry.y,
  lucua1100West2fEntry.directoryPylon.x,
  lucua1100West2fEntry.directoryPylon.z,
  lucua1100West2fEntry.directoryPylon.w,
  lucua1100West2fEntry.directoryPylon.d,
  0,
  lucua1100West2fEntry.directoryPylon.h,
)

for (const p of [eastLiftLobby, escalator62Spec.b1Lobby]) g.floor(-6, p.x0, p.z0, p.x1, p.z1, 'subway')
g.stairs(
  -6,
  escalator62Spec.x,
  escalator62Spec.fromZ,
  escalator62Spec.x,
  escalator62Spec.toZ,
  escalator62Spec.w,
  'pair',
  escalator62Spec.rise,
)
export const escalator62 = midoSouthDetailsPlan.ramps[0]
escalator62.uphillSide = 1

// Side-only 1F glass enclosure wall colliders (leaving the N/S escalator rider channel open!)
for (const sx of [-1, 1]) {
  g.block(
    0,
    escalator62Spec.groundEnclosure.x + sx * (escalator62Spec.groundEnclosure.w / 2 - 0.08),
    escalator62Spec.groundEnclosure.z,
    0.16,
    escalator62Spec.groundEnclosure.d,
    0,
    escalator62Spec.groundEnclosure.h,
  )
}

for (const pier of southGate2fDirectoryPiers) {
  g.block(pier.y, pier.x, pier.z, pier.w, pier.d, 0, pier.h)
}

// Searchable pins (zero CJK in English strings)
g.pin(
  0,
  -26.2,
  108.4,
  'osakaHistoryGallery',
  'view',
  '大阪站历史画廊（1–5 代车站）',
  'Osaka Station History Gallery (1st–5th Gen)',
  'OSAKA STATION CITY HISTORY & GALLERY',
  '格兰比亚大酒店 1F 外廊花岗岩方柱上的初代至第 5 代大阪站历史展板，记录 1874 年開業至今的站舍演变。',
  'Framed archival panels on the granite colonnade outside Hotel Granvia Osaka tracing the 1st through 5th generations of Osaka Station since 1874.',
)
g.pin(
  6,
  -32.2,
  -101.2,
  'lucua1100West2f',
  'mall',
  'LUCUA 1100 2F 西入口',
  'LUCUA 1100 2F West Entrance',
  'ルクア イーレ 2F 西入口 アトリウム広場',
  '中庭广场西侧挑高香槟金玻璃幕墙入口，连通 LUCUA 1100 二层精品与美妆区。',
  'Double-height champagne-gold glass curtain-wall entrance on the west side of Atrium Plaza leading into LUCUA 1100 2F.',
)
// Staff and evening crowd meeting points
export const midoSouthStaff = [
  ...southWindowStaff,
  menyaStaff,
] as const

export const midoSouthMeetingPoints: readonly Spawn[] = [
  ...southQueue,
  { x: -24.1, y: 0, z: 107.6, yaw: Math.PI },
  { x: -47.9, y: 0, z: 107.6, yaw: Math.PI },
  { x: -32.2, y: 6, z: -100.8, yaw: Math.PI },
] as const
