import { floorplan } from '../../../kit/floorplan.ts'

// Pure-Node layout & collision specification for the 2026 Nomura renovation of
// 5F Toki-no-Hiroba (y = 18), its 15 m Bar del Sole south terrace extension,
// north oval LUCUA / LUCUA 1100 entries, and the walkable south promenade
// extending cleanly to z = 62 (Daimaru Umeda 6F / LUCUA SOUTH boundary).
// ZERO Three.js / core/art.ts imports so tools/bake.mjs loads this directly.

export const TOKI_Y = 18
export const TURF_TOP_Y = 18.028

export type TurfZone = {
  readonly id: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly kind: 'lounge' | 'cafe'
}

export const turfZones: readonly TurfZone[] = [
  // West artificial turf lounges (east of x = -10.4 lamp row; >= 4.4 m central & cross aisles)
  { id: 'westNorth', x0: -9.8, x1: -2.0, z0: -18.6, z1: -2.2, kind: 'lounge' },
  { id: 'westSouth', x0: -9.8, x1: -2.0, z0: 2.2, z1: 18.6, kind: 'lounge' },
  { id: 'southWest', x0: -9.8, x1: -3.2, z0: 22.4, z1: 32.0, kind: 'lounge' },
  // East-center & south-east artificial turf lounges flanking the central stone spine
  { id: 'midEast', x0: 2.4, x1: 9.8, z0: 2.2, z1: 18.6, kind: 'lounge' },
  { id: 'southEast', x0: 2.4, x1: 9.8, z0: 22.4, z1: 32.0, kind: 'lounge' },
  // Bar del Sole 15 m south outdoor terrace turf (clear of x = 8.0 crowd lane & x = 16.4 planter)
  { id: 'cafeTerrace', x0: 9.2, x1: 15.1, z0: -18.6, z1: -3.8, kind: 'cafe' },
] as const

export type SculptSeat = {
  readonly kind: 'redDome' | 'yellowArch' | 'blueWave'
  readonly x: number
  readonly z: number
  readonly yaw: number
  readonly matR: number
  readonly w: number
  readonly d: number
  readonly h: number
}

// 2026 Nomura sculptural glossy seats on the west-north turf lawn
// (all kept >= 0.85 m east of the x = -9.0 crowd lane).
export const sculptSeats: readonly SculptSeat[] = [
  { kind: 'redDome', x: -4.4, z: -13.8, yaw: 0.42, matR: 1.24, w: 1.94, d: 1.94, h: 0.72 },
  { kind: 'yellowArch', x: -7.1, z: -9.4, yaw: -0.24, matR: 1.22, w: 1.94, d: 1.34, h: 1.1 },
  { kind: 'blueWave', x: -6.7, z: -15.4, yaw: 0.3, matR: 1.14, w: 1.88, d: 1.12, h: 0.68 },
] as const

export type NomuraBench = {
  readonly x: number
  readonly z: number
  readonly yaw: number
  readonly w: number
  readonly d: number
  readonly onTurf: boolean
}

// Low natural cedar/oak plank benches on chunky timber legs.
// West benches stay >= 1.0 m east of x = -9.0; east benches sit at x = 6.0
// (2.0 m clear of both x = 4.0 and x = 8.0 crowd lanes).
export const nomuraBenches: readonly NomuraBench[] = [
  // West-north lawn south seating cluster
  { x: -7.0, z: -4.6, yaw: 0.04, w: 1.88, d: 0.54, onTurf: true },
  { x: -4.1, z: -4.8, yaw: -0.06, w: 1.88, d: 0.54, onTurf: true },
  { x: -5.5, z: -6.4, yaw: 0, w: 1.14, d: 0.54, onTurf: true },
  // West-south lawn seating pairs
  { x: -7.0, z: 5.2, yaw: 0.05, w: 1.88, d: 0.54, onTurf: true },
  { x: -4.0, z: 5.7, yaw: -0.04, w: 1.88, d: 0.54, onTurf: true },
  { x: -6.9, z: 10.4, yaw: -0.04, w: 1.88, d: 0.54, onTurf: true },
  { x: -4.1, z: 10.9, yaw: 0.06, w: 1.16, d: 0.54, onTurf: true },
  { x: -7.0, z: 15.4, yaw: 0.05, w: 1.88, d: 0.54, onTurf: true },
  { x: -4.0, z: 15.0, yaw: -0.05, w: 1.88, d: 0.54, onTurf: true },
  // South-west lawn (flanking Silver Clock on west)
  { x: -7.0, z: 25.4, yaw: 0.04, w: 1.88, d: 0.54, onTurf: true },
  { x: -6.5, z: 29.4, yaw: -0.05, w: 1.88, d: 0.54, onTurf: true },
  // Mid-east lawn (strictly centered at x = 6.0 between x = 4 & x = 8 lanes)
  { x: 6.0, z: 5.6, yaw: Math.PI / 2, w: 1.88, d: 0.54, onTurf: true },
  { x: 6.0, z: 10.6, yaw: Math.PI / 2, w: 1.88, d: 0.54, onTurf: true },
  { x: 6.0, z: 15.6, yaw: Math.PI / 2, w: 1.88, d: 0.54, onTurf: true },
  // South-east lawn (flanking Silver Clock on east, x = 6.0 clear of lanes)
  { x: 6.0, z: 25.6, yaw: Math.PI / 2, w: 1.88, d: 0.54, onTurf: true },
  { x: 6.0, z: 29.6, yaw: Math.PI / 2, w: 1.88, d: 0.54, onTurf: true },
] as const

export type LampPlanter = {
  readonly x: number
  readonly z: number
  readonly r: number
}

// Vertical cedar-slat cylindrical shrub planters wrapping lamp posts along turf edges.
export const lampPlanters: readonly LampPlanter[] = [
  // West lamp row (x = -10.4; east edge -9.92 clears x = -9.0 crowd lane by 0.92 m)
  ...[-15, -9, -3, 3, 9, 15, 21, 27].map((z) => ({ x: -10.4, z, r: 0.48 })),
  // East lamp row south of Bar del Sole terrace (x = +10.4)
  ...[3, 9, 15, 21, 27].map((z) => ({ x: 10.4, z, r: 0.48 })),
] as const

export type UsageABoard = {
  readonly x: number
  readonly z: number
  readonly yaw: number
}

// Black-framed green "広場のご利用について" A-boards at turf edges.
export const usageABoards: readonly UsageABoard[] = [
  { x: -2.55, z: -18.0, yaw: 0.36 },
  { x: -2.55, z: 2.8, yaw: 0.24 },
  { x: 2.95, z: 23.0, yaw: -0.34 },
] as const

export type CafeTable = {
  readonly x: number
  readonly z: number
  readonly winterDraped: boolean
}

// 17 outdoor terrace tables extending Bar del Sole ~15 m southward on artificial turf
// (plus 3 existing tables beside the kiosk = 20 outdoor tables total).
// Positioned cleanly clear of the east lamp posts at (10.4, -15) and (10.4, -9).
export const cafeTables: readonly CafeTable[] = [
  // West column (x = 10.05; cleanly clear of x = 9.15 olive planters, x = 8.0 lane, and z = -15/-9 lamps)
  { x: 10.05, z: -17.3, winterDraped: true },
  { x: 10.05, z: -12.6, winterDraped: true },
  { x: 10.05, z: -10.6, winterDraped: false },
  { x: 10.05, z: -6.8, winterDraped: false },
  { x: 10.05, z: -4.8, winterDraped: false },
  // Center column (x = 12.1)
  { x: 12.1, z: -17.4, winterDraped: true },
  { x: 12.1, z: -15.0, winterDraped: true },
  { x: 12.1, z: -12.6, winterDraped: false },
  { x: 12.1, z: -10.2, winterDraped: false },
  { x: 12.1, z: -7.8, winterDraped: false },
  { x: 12.1, z: -5.4, winterDraped: false },
  // East column (x = 14.25; cleanly west of existing x = 15.4 planter edge)
  { x: 14.25, z: -17.4, winterDraped: true },
  { x: 14.25, z: -15.0, winterDraped: true },
  { x: 14.25, z: -12.6, winterDraped: false },
  { x: 14.25, z: -10.2, winterDraped: false },
  { x: 14.25, z: -7.8, winterDraped: false },
  { x: 14.25, z: -5.4, winterDraped: false },
] as const

export type OlivePlanter = {
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
}

// Uplighted olive trees in vertical cedar-slat planters framing the Bar del Sole terrace
// (positioned >= 2.9 m from east lamp lanterns/banners at (10.4, -15) & (10.4, -9), clear of tables).
export const cafeOlivePlanters: readonly OlivePlanter[] = [
  { x: 9.15, z: -18.35, w: 0.62, d: 0.62 },
  { x: 9.15, z: -12.1, w: 0.62, d: 0.62 },
  { x: 9.15, z: -6.5, w: 0.62, d: 0.62 },
  { x: 9.15, z: -4.6, w: 0.62, d: 0.62 },
  { x: 13.1, z: -4.0, w: 0.62, d: 0.62 },
  { x: 14.95, z: -4.0, w: 0.62, d: 0.62 },
  { x: 14.95, z: -11.4, w: 0.62, d: 0.62 },
  { x: 14.95, z: -16.2, w: 0.62, d: 0.62 },
] as const

export type BarrierSegment = {
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
}

// Low dark-bronze perimeter barrier rails framing the Bar del Sole terrace
// (leaves a 2.3 m south entry opening at x in [10.0, 12.3], z = -3.85).
export const cafeBarriers: readonly BarrierSegment[] = [
  { x: 9.18, z: -11.2, w: 0.14, d: 14.6 },
  { x: 13.7, z: -3.84, w: 2.75, d: 0.14 },
  { x: 9.6, z: -3.84, w: 0.85, d: 0.14 },
  { x: 15.06, z: -14.6, w: 0.14, d: 7.8 },
  { x: 15.06, z: -4.75, w: 0.14, d: 1.85 },
] as const

export type WestPosterBox = {
  readonly z: number
  readonly titleJp: string
  readonly titleEn: string
  readonly sub: string
  readonly palette: readonly [string, string, string]
}

// Illuminated poster lightboxes inside the west perimeter railing (nomura_2026_05),
// placed cleanly between existing planter-benches (z = 7 & z = 30).
export const westPosterBoxes: readonly WestPosterBox[] = [
  {
    z: 13.5,
    titleJp: 'トワイライトファンタジー',
    titleEn: 'TWILIGHT FANTASY 2026',
    sub: '11.11 – 12.25  ·  17:00 – 23:00',
    palette: ['#1d1836', '#4a2456', '#ffd984'],
  },
  {
    z: 17.8,
    titleJp: '時空の広場 リニューアル',
    titleEn: 'TOKI-NO-HIROBA PLAZA',
    sub: 'OSAKA STATION CITY  5F',
    palette: ['#183829', '#2b5e38', '#f0e2a8'],
  },
  {
    z: 22.1,
    titleJp: 'ルクア サウス 2026',
    titleEn: 'LUCUA SOUTH  ·  DAIMARU',
    sub: 'SOUTH GATE BUILDING  6F – 16F',
    palette: ['#2c1c28', '#8a3522', '#ffbe70'],
  },
  {
    z: 35.4,
    titleJp: '大阪ステーションシティ',
    titleEn: 'WINTER ILLUMINATION',
    sub: 'NORTH GATE  ·  SOUTH GATE',
    palette: ['#1b233d', '#3a346e', '#d6b8ff'],
  },
] as const

// North Toki-no-Hiroba portal arch posts (cleanly clear of x = +-4.06 navy 5F escalator badges)
export const northPortalPosts: readonly [number, number][] = [
  [-5.05, -41.2],
  [5.05, -41.2],
] as const

// Structural columns under the 5F south canopy (matching stationFronts.ts x = +-2, +-14, z = 46.42)
export const southCanopyColumns: readonly [number, number][] = [
  [-14, 46.42],
  [-2, 46.42],
  [2, 46.42],
  [14, 46.42],
] as const

// South Daimaru 6F entrance floor directory totem (right of central 6F portal, nomura_2026_03)
export const southDirectoryStand = { x: 5.4, z: 59.8, w: 0.78, d: 0.42, h: 1.92 } as const

// 5F North Oval Apron illuminated glass shopfront entries for LUCUA 1100 5F (west) & LUCUA 5F (east)
export const northShopfrontEntries = {
  west: { x: -25.88, z: -59.0, w: 8.0, h: 3.85, brand: 'LUCUA 1100', floor: '5F' },
  east: { x: 18.88, z: -58.5, w: 8.0, h: 3.85, brand: 'LUCUA', floor: '5F' },
} as const

// Exact 5.0 m walk-through doorway Z intervals inside the 8.0 m 5F north shopfront frames
export const northShopfrontOpenings = {
  west: { x: -25.88, z0: -61.5, z1: -56.5 },
  east: { x: 18.88, z0: -61.0, z1: -56.0 },
} as const

// 3F->5F south-west escalator well cutout on 5F south promenade (matches stationFronts.ts slab)
export const southEscalatorWell = { x0: -9.53, x1: -2.46, z0: 42.0, z1: 54.25 } as const

export const tokiPlazaPlan = floorplan()
const g = tokiPlazaPlan.at()

// 1. Walkable 5F south promenade extending cleanly to z = 62 (Daimaru 6F / South Gate boundary),
//    leaving the exact cutout for the west 3F->5F escalator well (x in [-9.53, -2.46], z in [42, 54.25]).
g.floor(TOKI_Y, -18.15, 41.5, southEscalatorWell.x0, 62.0, 'plaza')
g.floor(TOKI_Y, southEscalatorWell.x1, 41.5, 18.15, 62.0, 'plaza')
g.floor(TOKI_Y, southEscalatorWell.x0, southEscalatorWell.z1, southEscalatorWell.x1, 62.0, 'plaza')

// South promenade crowd lanes strolling through the 4 LED hourglass columns toward Daimaru 6F
g.lane(TOKI_Y, 4.0, 36.0, 4.0, 58.2, 6)
g.lane(TOKI_Y, -13.5, 42.5, -13.5, 58.0, 3)
g.lane(TOKI_Y, -12.0, 58.2, 10.0, 58.2, 4)

// 2. Concentric collision box for the upgraded 2026 tiered cedar octagonal Silver Clock pedestal
g.block(TOKI_Y, 0, 24, 3.96, 3.96, 0, 1.8)

// 3. Sculptural Nomura seating collision blocks
for (const s of sculptSeats) {
  g.block(TOKI_Y, s.x, s.z, s.w, s.d, s.yaw, s.h)
}

// 4. Low cedar/oak plank benches
for (const b of nomuraBenches) {
  g.block(TOKI_Y, b.x, b.z, b.w, b.d, b.yaw, 0.46)
}

// 5. Vertical cedar-slat cylindrical lamp planters
for (const p of lampPlanters) {
  g.block(TOKI_Y, p.x, p.z, p.r * 2 + 0.08, p.r * 2 + 0.08, 0, 1.15)
}

// 6. Green "広場のご利用について" A-boards
for (const a of usageABoards) {
  g.block(TOKI_Y, a.x, a.z, 0.68, 0.56, a.yaw, 1.2)
}

// 7. Bar del Sole 15 m south terrace tables (including flanking chair backrests),
//    olive planters, low barriers & menu stand.
for (const t of cafeTables) {
  g.block(TOKI_Y, t.x, t.z, 1.04, t.winterDraped ? 1.72 : 1.64, 0, 0.94)
}
for (const p of cafeOlivePlanters) {
  g.block(TOKI_Y, p.x, p.z, p.w + 0.06, p.d + 0.06, 0, 2.35)
}
for (const rail of cafeBarriers) {
  g.block(TOKI_Y, rail.x, rail.z, rail.w, rail.d, 0, 0.92)
}
// Café entrance menu A-stand beside south entry opening (seated on stone apron clear of tables & barrier)
g.block(TOKI_Y, 12.42, -3.42, 0.54, 0.44, -0.18, 1.16)

// 8. West railing illuminated poster boxes (flush inside x = -18.45 glass rail)
for (const box of westPosterBoxes) {
  g.block(TOKI_Y, -18.04, box.z, 0.34, 2.86, 0, 2.3)
}

// 9. North Toki-no-Hiroba portal arch posts
for (const [x, z] of northPortalPosts) {
  g.block(TOKI_Y, x, z, 0.34, 0.34, 0, 3.6)
}

// 10. South canopy structural columns & Daimaru 6F floor directory stand
for (const [x, z] of southCanopyColumns) {
  g.block(TOKI_Y, x, z, 0.78, 0.78, 0, 6.2)
}
g.block(TOKI_Y, southDirectoryStand.x, southDirectoryStand.z, southDirectoryStand.w, southDirectoryStand.d, 0, southDirectoryStand.h)

// 11. North oval apron LUCUA 1100 5F & LUCUA 5F portal flank pilasters
//     (leaving 5.0 m central walk-through openings at z∈[-61.5,-56.5] west & z∈[-61.0,-56.0] east).
for (const [x, z0, z1, h] of [
  [-25.84, -63.0, northShopfrontOpenings.west.z0, northShopfrontEntries.west.h],
  [-25.84, northShopfrontOpenings.west.z1, -55.0, northShopfrontEntries.west.h],
  [18.84, -62.5, northShopfrontOpenings.east.z0, northShopfrontEntries.east.h],
  [18.84, northShopfrontOpenings.east.z1, -54.5, northShopfrontEntries.east.h],
]) {
  g.block(TOKI_Y, x, (z0 + z1) / 2, 0.34, z1 - z0, 0, h)
}
