import type { Point, Spawn } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// Pure-Node spatial layout for JR Osaka Station Phase 4 Stage 1C:
// - All 3 verified paid M2 restrooms (Sakurabashi M2 west wall, Central M2 Women
//   north of 9/10 & North Jumbo, Central M2 Men south of 9/10)
// - Sakurabashi M2 (x in [-113, -101], z in [-58, 45]) & Central M2 (x in [-43, -29],
//   z in [-58, 45]) architectural amenities: U-1 / S-2 ICOCA coin locker banks, CURICO
//   vending, waiting benches, rounded burgundy stair column wraps, chamfered stone piers
// - South M2 cross-corridor (z in [24, 30]) open-bay CURICO vending & waiting bench
// - Midosuji Loop M2 west-wall waiting bench & CURICO vending
// - Midosuji 11-Track M2 CURICO vending & waiting bench
// - Camera ceiling envelopes for Sakurabashi M2, Central M2, Midosuji Loop M2 & 11-Track M2
//
// ZERO three or core/art.ts imports — verified pure-Node loadable.
// Every fixture stays strictly flush against outer walls with >= 3.0 m clear aisles
// and zero overlap with existing stairs, escalators, lifts, jrMedia posters, or shops.

export const M2_Y = 3

export const m2AmenitiesPlan = floorplan()
const g = m2AmenitiesPlan.at()

export type M2RestroomSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly face: 'east' | 'west' | 'north' | 'south'
  readonly kind: 'both' | 'women' | 'men'
  readonly titleJp: string
  readonly titleEn: string
}

export type M2LockerBankSpec = {
  readonly id: string
  readonly ref: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly face: 'east' | 'west' | 'north' | 'south'
  readonly bays: number
}

export type M2VendingSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly face: 'east' | 'west' | 'north' | 'south'
  readonly count: number
}

export type M2BenchSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly face: 'east' | 'west' | 'north' | 'south'
}

export type M2BurgundyPierSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly tracks: string
  readonly lineCode: 'A' | 'G'
  readonly lineJp: string
  readonly destJp: string
  readonly destEn: string
  readonly subLineCode?: 'G'
  readonly subLineJp?: string
  readonly subDestJp?: string
  readonly subDestEn?: string
}

export type M2StonePilasterSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly face: 'west' | 'east'
  readonly headingJp: string
  readonly headingEn: string
}

// ── 1. All 3 Verified Paid M2 Restrooms (floor_m2f_jr_osaka_dailyservice_shops.png) ──
export const m2Restrooms: readonly M2RestroomSpec[] = [
  // Sakurabashi M2 west wall (between 7/8 & 9/10; x in [-113.0, -111.45] -> >= 9.4 m clear east)
  {
    id: 'sakuraM2Restroom',
    x: -112.225,
    z: -31.0,
    w: 1.55,
    d: 9.0,
    h: 2.42,
    face: 'east',
    kind: 'both',
    titleJp: 'お手洗',
    titleEn: 'Restrooms · Accessible',
  },
  // Central M2 Women's WC (west wall north of 9/10 & strictly north of jrMedia North Jumbo z=-47.32)
  {
    id: 'centralM2WomenWC',
    x: -42.275,
    z: -51.7,
    w: 1.45,
    d: 6.2,
    h: 2.42,
    face: 'east',
    kind: 'women',
    titleJp: '女子お手洗',
    titleEn: 'Women Restrooms',
  },
  // Central M2 Men's WC (west wall south of 9/10; strictly south of jrMedia North Jumbo z=-39.94)
  {
    id: 'centralM2MenWC',
    x: -42.275,
    z: -30.1,
    w: 1.45,
    d: 6.2,
    h: 2.42,
    face: 'east',
    kind: 'men',
    titleJp: '男子お手洗',
    titleEn: 'Men Restrooms',
  },
] as const

// ── 2. White ICOCA Coin Locker Banks (U-1 Sakurabashi, S-2 Central) ──
export const m2LockerBanks: readonly M2LockerBankSpec[] = [
  {
    id: 'sakuraLockersU1',
    ref: 'U-1',
    x: -112.575,
    z: 12.5,
    w: 0.85,
    d: 7.8,
    h: 2.34,
    face: 'east',
    bays: 5,
  },
  {
    id: 'centralLockersS2',
    ref: 'S-2',
    x: -42.575,
    z: 15.5,
    w: 0.85,
    d: 7.8,
    h: 2.34,
    face: 'east',
    bays: 5,
  },
] as const

// ── 3. CURICO Beverage Vending Banks Across All M2 Corridors ──
export const m2VendingBanks: readonly M2VendingSpec[] = [
  { id: 'sakuraCuricoSouth', x: -112.52, z: -4.2, w: 0.96, d: 3.2, h: 1.98, face: 'east', count: 3 },
  { id: 'sakuraCuricoNorth', x: -112.52, z: -45.5, w: 0.96, d: 3.2, h: 1.98, face: 'east', count: 3 },
  { id: 'centralCuricoMid', x: -42.52, z: -4.5, w: 0.96, d: 3.2, h: 1.98, face: 'east', count: 3 },
  { id: 'centralCuricoNorth', x: -38.8, z: -57.5, w: 3.2, d: 0.96, h: 1.98, face: 'south', count: 3 },
  // South M2 Cross-Corridor open bay 3 north wall (x in [-79.29, -66.44], z = 24.1)
  { id: 'crossingCuricoNorth', x: -76.5, z: 24.6, w: 2.6, d: 0.92, h: 1.98, face: 'south', count: 2 },
  // Midosuji Loop M2 south wall (between lockers x=85.16 and QB HOUSE x=91.91)
  { id: 'midoLoopCurico', x: 88.4, z: 44.32, w: 2.6, d: 0.92, h: 1.98, face: 'north', count: 2 },
  // Midosuji 11-Track M2 east wall (north of #56 escalators, >= 4.5 m clear west)
  { id: 'mido11Curico', x: 91.68, z: -54.8, w: 0.92, d: 2.6, h: 1.98, face: 'west', count: 2 },
] as const

// ── 4. M2 Waiting Benches (All >= 3.2 m Clear of Opposite Walls & Tactile Spines) ──
export const m2Benches: readonly M2BenchSpec[] = [
  { id: 'sakuraBenchNorth', x: -112.56, z: -16.7, w: 0.86, d: 4.0, h: 0.88, face: 'east' },
  { id: 'sakuraBenchMid', x: -112.56, z: 2.4, w: 0.86, d: 4.0, h: 0.88, face: 'east' },
  { id: 'sakuraBenchSouth', x: -112.56, z: 39.8, w: 0.86, d: 4.0, h: 0.88, face: 'east' },
  { id: 'centralBenchMidN', x: -42.56, z: -19.8, w: 0.86, d: 4.0, h: 0.88, face: 'east' },
  { id: 'centralBenchMidS', x: -42.56, z: 4.5, w: 0.86, d: 4.0, h: 0.88, face: 'east' },
  { id: 'centralBenchSouth', x: -38.8, z: 44.54, w: 4.0, d: 0.86, h: 0.88, face: 'north' },
  // South cross-corridor open south wall (between mini Rapo x=-83.88 and BAGEL x=-57.40)
  { id: 'crossingBenchSouth', x: -68.5, z: 29.46, w: 3.6, d: 0.78, h: 0.88, face: 'north' },
  // Midosuji Loop M2 west-south wall under the 4-wide backlit B0 showcase (clear of Lift P x=73.29)
  { id: 'midoLoopBenchWest', x: 69.2, z: 44.36, w: 3.2, d: 0.78, h: 0.88, face: 'north' },
  // Midosuji 11-Track M2 southwest return (west of #56 stairs x=83.35, clear of Bank 45 approach & tactile z=-53.85)
  { id: 'mido11Bench', x: 81.7, z: -50.45, w: 1.9, d: 0.68, h: 0.88, face: 'north' },
] as const

// ── 5. Sakurabashi M2 Rounded Terracotta/Burgundy Stair Column Wraps (#5c2824) ──
// Positioned flush on the east wall (x = -101.0) immediately south of the 5/6, 7/8 & 9/10
// platform stair mouths so curved brass handrails wrap cleanly around the stair cheek.
export const sakuraBurgundyPiers: readonly M2BurgundyPierSpec[] = [
  {
    id: 'sakuraBurgundy56',
    x: -101.56,
    z: 5.05,
    tracks: '5・6',
    lineCode: 'A',
    lineJp: 'JR神戸線',
    destJp: '三ノ宮・西明石・姫路 方面',
    destEn: 'for Sannomiya, Nishi-Akashi, Himeji',
    subLineCode: 'G',
    subLineJp: 'JR宝塚線',
    subDestJp: '宝塚・三田 方面',
    subDestEn: 'for Takarazuka, Sanda',
  },
  {
    id: 'sakuraBurgundy78',
    x: -101.56,
    z: -14.05,
    tracks: '7・8',
    lineCode: 'A',
    lineJp: 'JR京都線',
    destJp: '新大阪・高槻・京都 方面',
    destEn: 'for Shin-Osaka, Takatsuki, Kyoto',
  },
  {
    id: 'sakuraBurgundy910',
    x: -101.56,
    z: -33.15,
    tracks: '9・10',
    lineCode: 'A',
    lineJp: 'JR京都線',
    destJp: '新大阪・京都・米原 方面',
    destEn: 'for Shin-Osaka, Kyoto, Maibara',
  },
] as const

// ── 6. Central M2 Chamfered Stone Feature Pilasters w/ Charcoal Ribbed Dado ──
// Positioned cleanly along open east wall pockets (x = -29.0) between 1F->M2 stairs.
export const centralStonePilasters: readonly M2StonePilasterSpec[] = [
  {
    id: 'centralPilasterLoop',
    x: -29.56,
    z: 24.8,
    w: 1.12,
    d: 1.56,
    h: 2.44,
    face: 'west',
    headingJp: '1・2 大阪環状線',
    headingEn: 'Osaka Loop Line · South',
  },
  {
    id: 'centralPilasterMid',
    x: -29.56,
    z: -12.0,
    w: 1.12,
    d: 1.56,
    h: 2.44,
    face: 'west',
    headingJp: '5–11 神戸・京都・北陸',
    headingEn: 'Kobe · Kyoto · Hokuriku',
  },
] as const

// ── Register All Collision Solids on M2 (y = 3) ──
for (const r of m2Restrooms) {
  g.block(M2_Y, r.x, r.z, r.w, r.d, 0, r.h)
}
for (const l of m2LockerBanks) {
  g.block(M2_Y, l.x, l.z, l.w, l.d, 0, l.h)
}
for (const v of m2VendingBanks) {
  g.block(M2_Y, v.x, v.z, v.w, v.d, 0, v.h)
}
for (const b of m2Benches) {
  g.block(M2_Y, b.x, b.z, b.w, b.d, 0, b.h)
}
for (const p of sakuraBurgundyPiers) {
  g.block(M2_Y, p.x, p.z, 1.12, 1.12, 0, 2.44)
}
for (const p of centralStonePilasters) {
  g.block(M2_Y, p.x, p.z, p.w, p.d, 0, p.h)
}
// 1F Carrara marble cheek pier on the west flank of #56 stairs (strictly south of M2
// z=-50.044, capped at h=2.88 below M2 slab, and >= 0.27 m west of stair rail x=83.35).
g.block(0, 82.96, -48.05, 0.24, 3.8, 0, 2.88)

// ── Camera Ceiling Envelopes (Exported for Clean Hookup in cameraCeilings.ts) ──
// `clear: 2.30` keeps third-person camera cleanly below the y=5.44 (M2+2.44) grid ceiling
// while `cameraCeilings.ts::room()` automatically punches holes for all M2->2F platform stairs.
export const m2CameraCeilings: readonly {
  readonly id: string
  readonly outline: Point[]
  readonly y: number
  readonly clear: number
  readonly top: number
}[] = [
  {
    id: 'sakurabashiM2Ceiling',
    outline: [
      [-113.0, -58.0],
      [-101.0, -58.0],
      [-101.0, 45.0],
      [-113.0, 45.0],
    ],
    y: M2_Y,
    clear: 2.3,
    top: 5.75,
  },
  {
    id: 'centralM2Ceiling',
    outline: [
      [-43.0, -58.0],
      [-29.0, -58.0],
      [-29.0, 45.0],
      [-43.0, 45.0],
    ],
    y: M2_Y,
    clear: 2.3,
    top: 5.75,
  },
  {
    id: 'southCrossingM2Ceiling',
    outline: [
      [-101.0, 24.0],
      [-43.0, 24.0],
      [-43.0, 30.0],
      [-101.0, 30.0],
    ],
    y: M2_Y,
    clear: 2.35,
    top: 5.75,
  },
  {
    id: 'midoLoopM2Ceiling',
    outline: [
      [64.179, 34.284],
      [106.637, 34.284],
      [106.637, 44.817],
      [64.179, 44.817],
    ],
    y: M2_Y,
    clear: 2.42,
    top: 5.8,
  },
  {
    id: 'mido11M2Ceiling',
    outline: [
      [78.226, -56.884],
      [92.172, -56.884],
      [92.172, -50.044],
      [78.226, -50.044],
    ],
    y: M2_Y,
    clear: 2.42,
    top: 5.8,
  },
] as const

// ── Searchable Destination Pins (Zero CJK in English Strings) ──
g.pin(
  M2_Y,
  -109.2,
  -31.0,
  'sakurabashiM2Restroom',
  'rail',
  '樱桥口中2F 检票内洗手间',
  'Sakurabashi M2 Restrooms (Paid)',
  '桜橋口中2階通路 お手洗',
  '樱桥口中二层检票区内西侧的无障碍与男女洗手间，位于 7・8 与 9・10 番站台楼梯之间。',
  'Paid-zone restrooms and accessible facility along the west wall of the Sakurabashi M2 mezzanine between the stairs for platforms 7–8 and 9–10.',
)
g.pin(
  M2_Y,
  -39.4,
  -30.1,
  'centralM2Restroom',
  'rail',
  '中央口中2F 检票内洗手间',
  'Central M2 Restrooms (Paid)',
  '中央口中2階通路 お手洗',
  '中央口中二层检票区西侧的男女分设洗手间（9・10 番线北侧为女厕、南侧为男厕），毗邻中二层北侧大幅海报墙。',
  'Paid-zone restrooms along the west wall of the Central M2 mezzanine, with Women north of platforms 9–10 and Men immediately south.',
)
g.pin(
  M2_Y,
  -95.3,
  26.5,
  'a1BakeryM2',
  'mall',
  'A-1 Bakery 大阪站中2F店',
  'A-1 Bakery (Sakurabashi M2)',
  'エーワンベーカリー JR大阪駅中2階店',
  '创业于 1948 年的老字号德式面包房，位于樱桥口中二层南侧检票内横连廊西端，主打芝士卷与现烤面包。',
  'Historic bakery established in 1948 at the west end of the paid M2 cross-passage between Sakurabashi and Central mezzanines.',
)

// ── Staff & Evening Commuter Meeting Points (All Cleanly Inside Open Walkways) ──
export const m2Staff: readonly (Spawn & { role: 'food' | 'retail' })[] = [
  // A-1 Bakery Sakurabashi M2 counter staff (inside bakery shop bay behind counter)
  { x: -95.3, y: M2_Y, z: 24.55, yaw: 0, role: 'food' },
  // Men-tei Shiotsuru soba counter staff
  { x: -62.3, y: M2_Y, z: 24.55, yaw: 0, role: 'food' },
  // Onigiriya Hitotsubu counter staff
  { x: -53.6, y: M2_Y, z: 24.55, yaw: 0, role: 'food' },
  // BAGEL & BAGEL counter staff
  { x: -53.2, y: M2_Y, z: 29.35, yaw: Math.PI, role: 'food' },
  // QB HOUSE Osaka Station Midosuji Loop M2 stylist
  { x: 96.4, y: M2_Y, z: 42.9, yaw: Math.PI, role: 'retail' },
] as const

export const m2MeetingPoints: readonly Spawn[] = [
  // Sakurabashi M2 commuters checking U-1 lockers, 5/6 board & A-1 Bakery
  { x: -110.2, y: M2_Y, z: 12.5, yaw: -Math.PI / 2 },
  { x: -109.6, y: M2_Y, z: 2.4, yaw: Math.PI / 2 },
  { x: -95.3, y: M2_Y, z: 26.4, yaw: Math.PI },
  // Central M2 commuters near S-2 lockers, Loop Line approach & North Jumbo
  { x: -40.4, y: M2_Y, z: 15.5, yaw: -Math.PI / 2 },
  { x: -37.2, y: M2_Y, z: 33.8, yaw: 0 },
  { x: -39.6, y: M2_Y, z: -43.6, yaw: -Math.PI / 2 },
  // Midosuji Loop M2 waiting near 4-wide B0 posters & QB HOUSE
  { x: 69.2, y: M2_Y, z: 42.4, yaw: 0 },
  { x: 97.6, y: M2_Y, z: 39.8, yaw: 0 },
  // Midosuji 11-Track M2 Thunderbird travelers checking Hokuriku posters
  { x: 84.4, y: M2_Y, z: -55.0, yaw: Math.PI },
] as const
