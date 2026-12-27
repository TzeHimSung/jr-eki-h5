import { floorplan } from '../../../kit/floorplan.ts'
import { bridgeLine, centralLine, umekitaFrame } from './jrGateLayout.ts'

// Concourse-side JR station amenities (fare adjustment machines, coin lockers,
// restroom porticos, waiting benches) across 1F Central/Sakurabashi paid halls,
// 3F Bridge Gate paid concourse, and B1 Umekita paid concourse.
// Coordinates stay flush against outer concourse walls and clear of ramps/lanes.
export { umekitaFrame }

export const concourseFacilityPlan = floorplan()
const g = concourseFacilityPlan.at()
const u = concourseFacilityPlan.at(umekitaFrame)

export type FacilityBank = {
  readonly id: string
  readonly y: number
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly face: 'north' | 'south' | 'east' | 'west'
  readonly kind: 'fareAndLockers' | 'fare' | 'locker' | 'restroom' | 'bench'
  readonly titleJp?: string
  readonly titleEn?: string
  readonly local?: 'umekita'
}

export const umekitaFare: FacilityBank = {
  id: 'umekitaPaidWestFare', y: -6, x: -0.85, z: 13.12, w: 1.18, d: 2.96, h: 2.42, face: 'west',
  kind: 'fare', titleJp: 'のりこし精算機', titleEn: 'Fare Adjustment', local: 'umekita',
}
export const umekitaPaidLocker: FacilityBank = {
  id: 'umekitaPaid21Locker', y: -6, x: -13.67, z: 16.14, w: 4.42, d: 0.97, h: 2.42, face: 'south',
  kind: 'locker', titleJp: 'ロッカー', titleEn: 'Lockers', local: 'umekita',
}
export const umekitaWestBench: FacilityBank = {
  id: 'umekitaPaidWestBench', y: -6, x: -67.1, z: 22.0, w: 0.9, d: 5.4, h: 0.95, face: 'east',
  kind: 'bench', local: 'umekita',
}

export function farePositions(bank: FacilityBank) {
  const w = bank.face === 'east' || bank.face === 'west' ? bank.d : bank.w
  if (bank.kind === 'locker') return []
  return Array.from({ length: w >= 9 ? 3 : 2 }, (_, i) => 0.86 - w / 2 + 1.16 * i)
}

// Fare machine positions are inside the two halves of Central Gate,
// and in front of the west jamb at Sakurabashi. The toilets signed
// overhead are on M2, not duplicate doors in the end walls at 1F.
export const platformFareBanks = [
  ...[-1,1].map((d) => ({
    id: d<0 ? 'centralNorth' : 'centralSouth', y:0,
    x: centralLine.x-0.804, z: centralLine.z + d*centralLine.counterV, w:1.12,d:2.94,h:2.387,
    face:'west' as const,kind:'fare' as const,titleJp:'のりこし精算機', titleEn:'Fare Adjustment',
  })),
  { id:'sakura', y:0,x:-117.189,z:35.956,w:3.415,d:0.974,h:2.356,
    face:'north' as const,kind:'fare' as const,titleJp:'のりこし精算機',titleEn:'Fare Adjustment' },
] as const
export const facilityBanks: readonly FacilityBank[] = [
  ...platformFareBanks,
  // 3F Bridge Gate Paid Concourse (x in [6, 34], z in [-59, 46]; clear north of B11 at z=-46)
  // Note: the sky-blue ICOCA fare-adjustment booth moved to its real south-west paid exit corner
  // in bridgeFareBooths below (rendered with bespoke JR West ICOCA graphics in bridgeConcourseArt.ts).
  {
    id: 'bridgePaidNorthWC',
    y: 12,
    x: 21.6,
    z: -58.35,
    w: 7.4,
    d: 1.05,
    h: 3.18,
    face: 'south',
    kind: 'restroom',
    titleJp: '連絡橋口内 お手洗い',
    titleEn: 'Restrooms · Multi-purpose',
  },
  umekitaFare, umekitaPaidLocker, umekitaWestBench,
] as const

for (const bank of facilityBanks) {
  const target = bank.local === 'umekita' ? u : g
  target.block(bank.y, bank.x, bank.z, bank.w, bank.d, 0, bank.h)
}

// ── 3F Bridge Gate Paid Concourse, North-South Bridge, Sky Corridor & South Gate 3F ──
// Pure-Node structural/furniture collision definitions shared with bridgeConcourseArt.ts
// and skyCorridorArt.ts so every floor-standing prop is baked accurately into navmeshes.

export type BridgeColumnSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly tracks: string
  readonly lineCode: 'O' | 'G' | 'A'
  readonly lineJp: string
  readonly destJp: string
  readonly destEn: string
  readonly restroomHint?: boolean
}

// Structural columns along the 3F paid concourse (x=19.8, clear of x=17.52 main aisle,
// DELI CAFE x>=21.19, and all 6 platform escalator throats by >= 0.65 m).
export const bridgePaidColumns: readonly BridgeColumnSpec[] = [
  {
    id: 'col11',
    x: 19.8,
    z: -50.1,
    w: 1.04,
    d: 1.04,
    h: 5.14,
    tracks: '11',
    lineCode: 'A',
    lineJp: '特急サンダーバード',
    destJp: '敦賀・北陸方面',
    destEn: 'Tsuruga / Hokuriku',
    restroomHint: true,
  },
  {
    id: 'col910',
    x: 19.8,
    z: -32.03,
    w: 1.04,
    d: 1.04,
    h: 5.14,
    tracks: '9・10',
    lineCode: 'A',
    lineJp: 'JR京都線',
    destJp: '新大阪・京都・米原',
    destEn: 'Shin-Osaka · Kyoto',
    restroomHint: true,
  },
  {
    id: 'col78',
    x: 19.8,
    z: -13.5,
    w: 1.04,
    d: 1.04,
    h: 5.14,
    tracks: '7・8',
    lineCode: 'A',
    lineJp: 'JR京都線',
    destJp: '高槻・京都方面',
    destEn: 'Takatsuki · Kyoto',
  },
  {
    id: 'col56',
    x: 19.8,
    z: -0.4,
    w: 1.04,
    d: 1.04,
    h: 5.14,
    tracks: '5・6',
    lineCode: 'A',
    lineJp: 'JR神戸線',
    destJp: '三ノ宮・姫路方面',
    destEn: 'Sannomiya · Himeji',
  },
  {
    id: 'col34',
    x: 19.8,
    z: 17.1,
    w: 1.04,
    d: 1.04,
    h: 5.14,
    tracks: '3・4',
    lineCode: 'G',
    lineJp: 'JR宝塚線',
    destJp: '宝塚・篠山口方面',
    destEn: 'Takarazuka · Sanda',
  },
  {
    id: 'col12',
    x: 19.8,
    z: 35.28,
    w: 1.04,
    d: 1.04,
    h: 5.14,
    tracks: '1・2',
    lineCode: 'O',
    lineJp: '大阪環状線',
    destJp: '京橋・天王寺・USJ',
    destEn: 'Osaka Loop Line',
  },
] as const

export type BridgeFareBoothSpec = {
  readonly id: string
  readonly y: number
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly face: 'east'
  readonly kind: 'icocaFare' | 'icocaChargeAed'
}

// Each paid station faces away from the public counter on the other side.
export const bridgeFareBooths: readonly BridgeFareBoothSpec[] = [
  {
    id: 'bridgePaidIcocaSouth',
    y: 12,
    x: 6.84,
    z: bridgeLine.z + bridgeLine.counterV,
    w: 1.2,
    d: 5.6,
    h: 3.08,
    face: 'east',
    kind: 'icocaFare',
  },
  {
    id: 'bridgePaidIcocaNorthAed',
    y: 12,
    x: 6.84,
    z: bridgeLine.z - bridgeLine.counterV,
    w: 1.2,
    d: 4.8,
    h: 3.08,
    face: 'east',
    kind: 'icocaChargeAed',
  },
] as const

export type BridgeVendingSpec = {
  readonly id: string
  readonly y: number
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly face: 'east' | 'west' | 'south'
  readonly count: number
  readonly kind: 'curico' | 'marbleBay'
}

export const bridgeVendingBanks: readonly BridgeVendingSpec[] = [
  { id: 'paidCuricoNW', y: 12, x: 6.76, z: -42.5, w: 0.9, d: 2.4, h: 1.94, face: 'east', count: 2, kind: 'curico' },
  { id: 'paidCuricoSW', y: 12, x: 6.76, z: 22.24, w: 0.9, d: 2.4, h: 1.94, face: 'east', count: 2, kind: 'curico' },
  { id: 'paidCuricoNorth', y: 12, x: 29.2, z: -58.35, w: 3.2, d: 0.96, h: 1.94, face: 'south', count: 3, kind: 'curico' },
  // East marble recessed vending bay on the unpaid North-South Bridge south corridor
  { id: 'publicEastVending', y: 12, x: 5.32, z: 40.2, w: 0.88, d: 3.4, h: 2.08, face: 'west', count: 2, kind: 'marbleBay' },
] as const

export type BridgeBenchSpec = {
  readonly id: string
  readonly y: number
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly face: 'east' | 'west' | 'double'
  readonly style: 'wood' | 'white'
}

export const bridgeBenches: readonly BridgeBenchSpec[] = [
  // Paid 3F concourse waiting benches (clear of all escalator throats and x=17.52/27 lanes)
  { id: 'paidBenchN', y: 12, x: 32.9, z: -44.2, w: 0.86, d: 3.8, h: 0.88, face: 'west', style: 'wood' },
  { id: 'paidBenchMidN', y: 12, x: 32.9, z: -6.8, w: 0.86, d: 4.2, h: 0.88, face: 'west', style: 'wood' },
  { id: 'paidBenchMidS', y: 12, x: 32.9, z: 11.2, w: 0.86, d: 4.2, h: 0.88, face: 'west', style: 'wood' },
  { id: 'paidBenchIsland', y: 12, x: 13.1, z: -6.8, w: 1.48, d: 3.4, h: 0.88, face: 'double', style: 'wood' },
  // Unpaid North-South Bridge west full-height window benches (matching real photos)
  { id: 'bridgeWestBench1', y: 12, x: -11.35, z: -38.0, w: 0.86, d: 3.6, h: 0.84, face: 'east', style: 'white' },
  { id: 'bridgeWestBench2', y: 12, x: -11.35, z: -26.0, w: 0.86, d: 3.6, h: 0.84, face: 'east', style: 'white' },
  { id: 'bridgeWestBench3', y: 12, x: -11.35, z: -14.0, w: 0.86, d: 3.6, h: 0.84, face: 'east', style: 'white' },
  { id: 'bridgeWestBench4', y: 12, x: -11.35, z: 14.0, w: 0.86, d: 3.6, h: 0.84, face: 'east', style: 'white' },
] as const

// Under-escalator white curved kiosk enclosure (embedded touch screen + dual LCDs + recycling unit)
// tucked cleanly beneath the upper half of the rising 3F->5F south escalator (x∈[-8.8,-2.9], z∈[42.2,46.8]).
export const bridgeSouthUnderKiosk = {
  y: 12,
  x: -5.85,
  z: 44.5,
  w: 5.9,
  d: 4.6,
  h: 2.75,
} as const

// South Gate 2F/3F transfer landing granite directory pillar (← 連絡橋・連絡橋口エレベーター pointing to Lift I).
export const southGateDirectoryPillar = {
  y: 6,
  x: -5.85,
  z: 75.85,
  w: 1.24,
  d: 1.18,
  h: 4.76,
} as const

export type SkyCorridorAmenitySpec = {
  readonly id: string
  readonly y: number
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly hasPlanter: boolean
}

// Trackside benches and timber/stone planters along the 3F North Sky Corridor & East Viewing Deck.
export const skyCorridorAmenities: readonly SkyCorridorAmenitySpec[] = [
  { id: 'skyWestBench1', y: 12, x: -42.0, z: -50.25, w: 3.6, d: 0.78, h: 0.92, hasPlanter: true },
  { id: 'skyWestBench2', y: 12, x: -62.0, z: -50.25, w: 3.6, d: 0.78, h: 0.92, hasPlanter: true },
  { id: 'skyWestBench3', y: 12, x: -88.0, z: -50.25, w: 3.6, d: 0.78, h: 0.92, hasPlanter: true },
  { id: 'skyWestBench4', y: 12, x: -108.0, z: -50.25, w: 3.6, d: 0.78, h: 0.92, hasPlanter: true },
  { id: 'skyEastBench1', y: 12, x: 68.0, z: -50.25, w: 3.6, d: 0.78, h: 0.92, hasPlanter: true },
  { id: 'skyEastBench2', y: 12, x: 96.0, z: -50.25, w: 3.6, d: 0.78, h: 0.92, hasPlanter: true },
  { id: 'skyEastDeckBench', y: 12, x: 129.8, z: -50.35, w: 2.4, d: 0.78, h: 0.92, hasPlanter: true },
] as const

for (const c of bridgePaidColumns) g.block(12, c.x, c.z, c.w, c.d, 0, c.h)
for (const b of bridgeFareBooths) g.block(b.y, b.x, b.z, b.w, b.d, 0, b.h)
for (const v of bridgeVendingBanks) g.block(v.y, v.x, v.z, v.w, v.d, 0, v.h)
for (const b of bridgeBenches) g.block(b.y, b.x, b.z, b.w, b.d, 0, b.h)
g.block(
  bridgeSouthUnderKiosk.y,
  bridgeSouthUnderKiosk.x,
  bridgeSouthUnderKiosk.z,
  bridgeSouthUnderKiosk.w,
  bridgeSouthUnderKiosk.d,
  0,
  bridgeSouthUnderKiosk.h,
)
g.block(
  southGateDirectoryPillar.y,
  southGateDirectoryPillar.x,
  southGateDirectoryPillar.z,
  southGateDirectoryPillar.w,
  southGateDirectoryPillar.d,
  0,
  southGateDirectoryPillar.h,
)
for (const a of skyCorridorAmenities) g.block(a.y, a.x, a.z, a.w, a.d, 0, a.h)
