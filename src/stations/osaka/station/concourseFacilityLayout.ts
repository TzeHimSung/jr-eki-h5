import { floorplan } from '../../../kit/floorplan.ts'

// Concourse-side JR station amenities (fare adjustment machines, coin lockers,
// restroom porticos, waiting benches) across 1F Central/Sakurabashi paid halls,
// 3F Bridge Gate paid concourse, and B1 Umekita paid concourse.
// Coordinates stay flush against outer concourse walls and clear of ramps/lanes.
export const umekitaFrame = { x: -184, z: -169, yaw: 0.54 } as const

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
  readonly kind: 'fareAndLockers' | 'restroom' | 'bench'
  readonly titleJp?: string
  readonly titleEn?: string
  readonly local?: 'umekita'
}

export const facilityBanks: readonly FacilityBank[] = [
  // 1F Central Paid Concourse (x in [-48, -17], z in [-60, 46]; under M2 soffit y=2.81)
  {
    id: 'centralPaidNorth',
    y: 0,
    x: -38.0,
    z: -59.2,
    w: 11.4,
    d: 1.2,
    h: 2.38,
    face: 'south',
    kind: 'fareAndLockers',
    titleJp: 'のりこし精算機・コインロッカー',
    titleEn: 'Fare Adjustment · Coin Lockers',
  },
  {
    id: 'centralPaidSouth',
    y: 0,
    x: -38.5,
    z: 45.25,
    w: 9.6,
    d: 1.1,
    h: 2.52,
    face: 'north',
    kind: 'restroom',
    titleJp: '中央改札内 お手洗い',
    titleEn: 'Restrooms · Multi-purpose',
  },
  // 1F Sakurabashi Paid Concourse (x in [-122, -82], z in [-60, 37]; M2 ends at x=-101)
  {
    id: 'sakuraPaidNorthWC',
    y: 0,
    x: -95.2,
    z: -59.25,
    w: 8.8,
    d: 1.1,
    h: 2.52,
    face: 'south',
    kind: 'restroom',
    titleJp: '桜橋改札内 お手洗い',
    titleEn: 'Restrooms · Multi-purpose',
  },
  {
    id: 'sakuraPaidNorthFare',
    y: 0,
    x: -86.6,
    z: -59.2,
    w: 6.4,
    d: 1.2,
    h: 2.38,
    face: 'south',
    kind: 'fareAndLockers',
    titleJp: 'のりこし精算機・ロッカー',
    titleEn: 'Fare Adjustment · Lockers',
  },
  // 3F Bridge Gate Paid Concourse (x in [6, 34], z in [-59, 46]; clear north of B11 at z=-46)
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
  {
    id: 'bridgePaidNorthFare',
    y: 12,
    x: 29.2,
    z: -58.3,
    w: 6.6,
    d: 1.15,
    h: 2.42,
    face: 'south',
    kind: 'fareAndLockers',
    titleJp: 'のりこし精算機・コインロッカー',
    titleEn: 'Fare Adjustment · Coin Lockers',
  },
  // B1 Umekita Paid Concourse (umekita local frame: u in [-68, 0], v in [-24, 40])
  // Placed flush along the far-west paid wall (u = -67.2), clear of all platform ramps & lifts.
  {
    id: 'umekitaPaidWestWC',
    y: -6,
    x: -67.2,
    z: -10.5,
    w: 1.1,
    d: 8.6,
    h: 3.1,
    face: 'east',
    kind: 'restroom',
    titleJp: 'うめきた地下改札内 お手洗い',
    titleEn: 'Restrooms · Accessible WC',
    local: 'umekita',
  },
  {
    id: 'umekitaPaidWestFare',
    y: -6,
    x: -67.15,
    z: 1.5,
    w: 1.2,
    d: 9.8,
    h: 2.42,
    face: 'east',
    kind: 'fareAndLockers',
    titleJp: 'のりこし精算機・コインロッカー',
    titleEn: 'Fare Adjustment · Coin Lockers',
    local: 'umekita',
  },
  {
    id: 'umekitaPaidWestBench',
    y: -6,
    x: -67.1,
    z: 11.4,
    w: 0.9,
    d: 5.4,
    h: 0.95,
    face: 'east',
    kind: 'bench',
    local: 'umekita',
  },
] as const

for (const bank of facilityBanks) {
  const target = bank.local === 'umekita' ? u : g
  target.block(bank.y, bank.x, bank.z, bank.w, bank.d, 0, bank.h)
}
