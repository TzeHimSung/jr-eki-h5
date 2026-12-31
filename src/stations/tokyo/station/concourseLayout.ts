import {
  localPoint,
  orientedRect,
  type Area,
  type Lane,
  type Pos,
  type Ramp,
  type Rect,
} from '../../../core/world.ts'
import { platforms } from '../rail/railProfiles.ts'

// Canonical architectural & spatial bounds shared across layout, 3D brick/concourse/rail builders,
// signage, camera ceilings, and offline audits.
export const TOKYO_LEVELS = [-24, -18, -12, -6, 0, 6, 10, 22, 26] as const
export const TOKYO_FLOOR_NAMES = ['B5', 'B4', 'B2', 'B1', '1F', '2F', '3F', '6F', '7F'] as const

export const TOKYO_SPAWN = {
  x: -44,
  y: 0,
  z: 0,
  yaw: Math.PI / 2,
  pitch: -0.04,
} as const

// Marunouchi 335 m Red Brick Station Building & Plaza architectural bounds
export const MARUNOUCHI_BUILDING = {
  x0: -24,
  x1: 0,
  z0: -167.5,
  z1: 167.5,
  eaveHeight: 17,
  gableHeight: 23,
  centralHeight: 28,
  domeTopHeight: 35,
  domeInteriorHeight: 22,
  northDome: { x: -14, z: -108, radius: 13.5, x0: -28, x1: 0, z0: -123, z1: -93 },
  southDome: { x: -14, z: 108, radius: 13.5, x0: -28, x1: 0, z0: 93, z1: 123 },
  royalPortico: { x0: -29, x1: -18.5, z0: -8.5, z1: 8.5, height: 12 },
} as const

// Major concourse zone bounds (1F & B1) exported for 3D art builders & camera ceilings
export const CONCOURSE_ZONES = {
  marunouchiPlaza: { y: 0, x0: -68, x1: -24, z0: -168, z1: 168 },
  northFreePassage: { y: 0, x0: 0, x1: 184, z0: -124, z1: -108 },
  centralGateHall: { y: 0, x0: -24, x1: 0, z0: -26, z1: 26 },
  northGateVestibule: { y: 0, x0: -18, x1: 0, z0: -93, z1: -72 },
  southGateVestibule: { y: 0, x0: -18, x1: 0, z0: 72, z1: 93 },
  paid1f: { y: 0, x0: 0, x1: 184, z0: -93, z1: 93 },
  yaesuGrandRoof: { y: 0, x0: 184, x1: 198, z0: -130, z1: 130 },
  yaesuPromenade: { y: 0, x0: 198, x1: 214, z0: -130, z1: 130 },
  marunouchiUgFree: { y: -6, x0: -44, x1: -8, z0: -130, z1: 130 },
  granstaB1Paid: { y: -6, x0: -8, x1: 134, z0: -90, z1: 90 },
  yaesuUgForecourt: { y: -6, x0: 134, x1: 206, z0: -40, z1: 40 },
  wheelPlaza: { y: -6, x: -26, z: 74, monument: { x: -32, z: 74, w: 2.6, d: 1.6, h: 2.8 } },
  squareZero: { y: -6, x: 42, z: -20, x0: 30, x1: 54, z0: -34, z1: -6 },
  silverBell: { y: -6, x: 108, z: 22, monument: { x: 108, z: 22, w: 2.4, d: 2.4, h: 3.4 } },
} as const

export type TicketGate = Pos & {
  readonly id: string
  readonly name: string
  readonly zh: string
  readonly en: string
  // +1 means paid side is on +X (local +u); -1 means paid side is on -X (local -u).
  readonly sign: 1 | -1
  readonly min: number
  readonly max: number
  readonly yaw: number
}

export type ConcourseBlock = Rect & {
  readonly id: string
  readonly kind: 'gransta' | 'shinkansen-wall' | 'lounge' | 'brick-wing' | 'utility'
  readonly label?: string
}

export type ColumnSpec = {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly size: number
  readonly height: number
}

export const concourseAreas: Area[] = []
export const concourseObstacles: ConcourseBlock[] = []
export const concourseFixtures: Rect[] = []
export const concourseRamps: Ramp[] = []
export const concourseLanes: Lane[] = []
export const gates: TicketGate[] = []
export const fareWalls: Rect[] = []
export const concourseColumns: ColumnSpec[] = []

function area(y: number, x0: number, z0: number, x1: number, z1: number, style: string, paid = false) {
  concourseAreas.push({ y, x0, z0, x1, z1, style, paid })
}

function block(
  id: string,
  kind: ConcourseBlock['kind'],
  y: number,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  height: number,
  label?: string,
) {
  concourseObstacles.push({ id, kind, y, x0, z0, x1, z1, height, label })
}

function fixture(y: number, x: number, z: number, w: number, d: number, height = 3.2) {
  concourseFixtures.push({
    y,
    x0: x - w / 2,
    x1: x + w / 2,
    z0: z - d / 2,
    z1: z + d / 2,
    height,
  })
}

function fareWall(y: number, x0: number, z0: number, x1: number, z1: number, height = 2.6) {
  const wall: Rect = { y, x0: x0 - 0.16, x1: x1 + 0.16, z0: z0 - 0.16, z1: z1 + 0.16, height }
  concourseFixtures.push(wall)
  fareWalls.push(wall)
}

function ramp(
  y: number,
  x: number,
  z: number,
  X: number,
  Z: number,
  w: number,
  h: number,
  mode: 'stair' | 'paired' | 'mixed',
  platform?: number,
) {
  const length = Math.hypot(X - x, Z - z)
  const flight: Ramp = {
    from: { x, y, z },
    to: { x: X, y: y + h, z: Z },
    w,
    length,
    dx: (X - x) / length,
    dz: (Z - z) / length,
    moving: mode !== 'stair',
    ...(mode === 'paired' ? { paired: true } : {}),
    ...(platform !== undefined ? { platform } : {}),
  }
  concourseRamps.push(flight)
  return flight
}

// 9 IC ticket-gate housings form 8 clear lanes (v in [-6.48, +6.48], matching navBake.mjs).
// Staffed booths and glass fare barriers continuously seal from +/-6.64 out to [min, max].
function addGate(
  id: string,
  y: number,
  x: number,
  z: number,
  name: string,
  zh: string,
  en: string,
  sign: 1 | -1,
  min: number,
  max: number,
  yaw = 0,
) {
  gates.push({ id, x, y, z, name, zh, en, sign, min, max, yaw })
  function part(mid: number, w: number, d: number, height: number, offset = 0) {
    const [X, Z] = localPoint(x, z, yaw, offset, mid)
    concourseFixtures.push({ ...orientedRect(y, X, Z, w, d, yaw), height })
  }
  for (let i = -4; i <= 4; i++) part(i * 1.62, 1.64, 0.32, 1.11)
  for (const side of [-1, 1] as const) {
    const end = side < 0 ? min : max
    const limit = Math.abs(end)
    const boothInner = 6.64
    const boothOuter = Math.min(limit, 7.9)
    if (boothOuter > boothInner + 0.05) {
      part(((boothInner + boothOuter) / 2) * side, 1.5, boothOuter - boothInner, 3.2)
    }
    if (limit > boothOuter + 0.05) {
      part(((boothOuter + limit) / 2) * side, 0.44, limit - boothOuter + 0.24, 2.5)
    }
  }
}

// =============================================================================
// 1. 1F (y = 0) PUBLIC WALKABLE AREAS
// =============================================================================
// Marunouchi Forecourt Promenade (exterior granite plaza)
area(0, -68, -168, -24, 168, 'square', false)
// Marunouchi North & South Octagonal Dome Halls (22 m atrium interior)
area(0, -28, -123, 0, -93, 'hall', false)
area(0, -28, 93, 0, 123, 'hall', false)
// Marunouchi North, Central & South Gate Entrance Halls (public side of x = 0)
area(0, -18, -93, 0, -72, 'hall', false)
area(0, -24, -26, 0, 26, 'hall', false)
area(0, -18, 72, 0, 93, 'hall', false)
// North Free Passage (Marunouchi <-> Yaesu 100% free without crossing any JR gate)
area(0, 0, -124, 184, -108, 'hall', false)
// Yaesu Station-Front Promenade (GrandRoof sheltered zone + open forecourt)
area(0, 184, -130, 198, 130, 'hall', false)
area(0, 198, -130, 214, 130, 'square', false)

// Marunouchi Brick Building structural perimeter piers & Royal Portico (1F)
const rp = MARUNOUCHI_BUILDING.royalPortico
fixture(0, (rp.x0 + rp.x1) / 2, (rp.z0 + rp.z1) / 2, rp.x1 - rp.x0, rp.z1 - rp.z0, rp.height)
// Central Gate Hall flanking west brick piers (leave 12.5 m arched portals at z in [-21,-8.5] & [8.5,21])
fixture(0, -23, -23.5, 2.0, 5.0, 6.0)
fixture(0, -23, 23.5, 2.0, 5.0, 6.0)
// North & South Dome west projecting octagonal corner piers (leave 14 m arched portals at z in [-115,-101] & [101,115])
fixture(0, -26, -119.5, 4.0, 7.0, 14.0)
fixture(0, -26, -97.0, 4.0, 8.0, 14.0)
fixture(0, -26, 97.0, 4.0, 8.0, 14.0)
fixture(0, -26, 119.5, 4.0, 7.0, 14.0)
// Brick east walls sealing Dome interiors from the paid concourse buffer
fareWall(0, 0, -108.2, 0, -93.0, 6.0)
fareWall(0, 0, 93.0, 0, 123.2, 6.0)

// =============================================================================
// 2. 1F (y = 0) PAID CONCOURSE & 6 JR TICKET GATES
// =============================================================================
area(0, 0, -93, 184, 93, 'paid', true)

// 3 Marunouchi 1F Gates along x = 0 (public West -X, paid East +X)
addGate('marunouchiNorthGate', 0, 0, -83, '丸の内北口', '丸之内北口', 'Marunouchi North Gate', 1, -10.5, 11.2)
addGate('marunouchiCentralGate', 0, 0, 0, '丸の内中央口', '丸之内中央口', 'Marunouchi Central Gate', 1, -14.2, 14.2)
addGate('marunouchiSouthGate', 0, 0, 83, '丸の内南口', '丸之内南口', 'Marunouchi South Gate', 1, -11.2, 10.5)
// Seal between 1F Marunouchi gates along x = 0
fareWall(0, 0, -72.2, 0, -13.8, 5.0)
fareWall(0, 0, 13.8, 0, 72.2, 5.0)

// 3 Yaesu 1F Gates along x = 184 (paid West -X, public East +X)
addGate('yaesuNorthGate', 0, 184, -83, '八重洲北口', '八重洲北口', 'Yaesu North Gate', -1, -10.5, 11.2)
addGate('yaesuCentralGate', 0, 184, 0, '八重洲中央口', '八重洲中央口', 'Yaesu Central Gate', -1, -14.2, 14.2)
addGate('yaesuSouthGate', 0, 184, 83, '八重洲南口', '八重洲南口', 'Yaesu South Gate', -1, -11.2, 10.5)
// Seal between 1F Yaesu gates along x = 184
fareWall(0, 184, -72.2, 184, -13.8, 4.6)
fareWall(0, 184, 13.8, 184, 72.2, 4.6)

// GRANSTA TOKYO 1F retail islands & Shinkansen transfer concourse dividers (y = 0, paid)
// Carefully tucked between platform axes (12, 30, 48, 66, 84, 104, 122, 140, 158, 176) and passages.
block('gransta1fMarunouchiNorth', 'gransta', 0, 34.5, -44, 43.5, -26, 4.2, 'GRANSTA 1F North')
block('gransta1fEkibenya', 'gransta', 0, 52.5, -54, 61.5, -28, 4.2, '駅弁屋 祭')
block('gransta1fSweetsNorth', 'gransta', 0, 70.5, -54, 79.5, -28, 4.2, 'GRANSTA 1F Sweets')
block('gransta1fSouthWest', 'gransta', 0, 16.5, 34, 25.5, 58, 4.2, 'GRANSTA 1F South West')
block('gransta1fSouthMid', 'gransta', 0, 52.5, 34, 61.5, 58, 4.2, 'GRANSTA 1F South')
block('gransta1fSouthEast', 'gransta', 0, 70.5, 36, 79.5, 58, 4.2, 'GRANSTA 1F South East')

// Shinkansen transfer concourse architectural divider at x = 95 (open portals at North/Central/South)
block('shinkansenWallNorth', 'shinkansen-wall', 0, 94.3, -68, 95.7, -16, 4.4, 'Shinkansen Transfer Hall')
block('shinkansenWallSouth', 'shinkansen-wall', 0, 94.3, 16, 95.7, 68, 4.4, 'Shinkansen Transfer Hall')
// Tohoku (20-23) / Tokaido (14-19) concourse divider at x = 131 (open portals at North/Central/South)
block('shinkansenSplitNorth', 'shinkansen-wall', 0, 130.3, -64, 131.7, -18, 4.4)
block('shinkansenSplitSouth', 'shinkansen-wall', 0, 130.3, 18, 131.7, 64, 4.4)
// Tokaido Shinkansen 1F waiting lounges (tokaidoLoungeNorth1 x:[145,153], z:[-54,-32] is now a walkable Phase 11 glazed lounge!)
block('tokaidoLoungeNorth2', 'lounge', 0, 163, -54, 171, -32, 4.0, 'Shinkansen Waiting Lounge')
block('tokaidoLoungeSouth', 'lounge', 0, 145, 34, 153, 56, 4.0, 'Shinkansen Waiting Lounge')

// =============================================================================
// 3. B1 (y = -6) PUBLIC & PAID CONCOURSES + 4 JR TICKET GATES
// =============================================================================
// B1 Public West: Marunouchi Underground Free Passage & Wheel Plaza
area(-6, -44, -130, -8, 130, 'underground', false)
// B1 Paid: GRANSTA TOKYO B1F, Square Zero, Silver Bell Plaza
area(-6, -8, -90, 134, 90, 'paid', true)
// B1 Public East: Yaesu Underground Central Forecourt (reaches x=206 under 1F Yaesu Promenade)
area(-6, 134, -40, 206, 40, 'underground', false)

// 3 Marunouchi B1 Gates along x = -8 (public West -X, paid East +X)
addGate('marunouchiUgNorthGate', -6, -8, -74, '丸の内地下北口', '丸之内地下北口', 'Marunouchi UG North Gate', 1, -16.2, 14.2)
addGate('marunouchiUgCentralGate', -6, -8, 0, '丸の内地下中央口', '丸之内地下中央口', 'Marunouchi UG Central Gate', 1, -14.2, 14.2)
addGate('marunouchiUgSouthGate', -6, -8, 74, '丸の内地下南口', '丸之内地下南口', 'Marunouchi UG South Gate', 1, -14.2, 16.2)
// Seal between B1 Marunouchi gates along x = -8
fareWall(-6, -8, -60.2, -8, -13.8, 3.8)
fareWall(-6, -8, 13.8, -8, 60.2, 3.8)

// 1 Yaesu B1 Gate along x = 134 (paid West -X, public East +X)
addGate('yaesuUgCentralGate', -6, 134, 0, '八重洲地下中央口', '八重洲地下中央口', 'Yaesu UG Central Gate', -1, -40.2, 40.2)

// B1 Landmark monuments (Wheel Plaza C62 Driving Wheel & Silver Bell Sculpture)
const wp = CONCOURSE_ZONES.wheelPlaza.monument
fixture(-6, wp.x, wp.z, wp.w, wp.d, wp.h)
const sb = CONCOURSE_ZONES.silverBell.monument
fixture(-6, sb.x, sb.z, sb.w, sb.d, sb.h)

// GRANSTA B1F commercial blocks (leaving Square Zero x in [30,54] z in [-34,-6], Silver Bell x in [96,122] z in [8,36],
// and the newly opened Sobu B5F Grand Escalator Portal x in [4,15] z in [-38,-14] completely clear!)
block('granstaB1NorthWest', 'gransta', -6, 4, -56, 15, -38, 3.8, 'GRANSTA B1 West')
block('granstaB1NorthEast', 'gransta', -6, 62, -56, 86, -24, 3.8, 'GRANSTA B1 North')
block('granstaB1NorthFarEast', 'gransta', -6, 96, -56, 122, -32, 3.8, 'GRANSTA B1 Sweets')
block('granstaB1SouthWest', 'gransta', -6, 18, 20, 24, 56, 3.8, 'GRANSTA B1 Deli')
block('granstaB1SouthMid', 'gransta', -6, 36, 24, 42, 56, 3.8, 'GRANSTA B1 Gourmet')
block('granstaB1SouthEast', 'gransta', -6, 54, 28, 60, 56, 3.8, 'GRANSTA B1 Souvenirs')
block('granstaB1DeliSouth', 'gransta', -6, 92, 46, 122, 62, 3.8, 'GRANSTA B1 Silver Bell Shops')

// =============================================================================
// 4. ELEVATED PLATFORM AREAS (2F y = 6 & 3F y = 10)
// =============================================================================
for (const p of platforms) {
  area(p.y, p.x - p.width / 2, p.zFrom, p.x + p.width / 2, p.zTo, 'platform', true)
}

// =============================================================================
// 5. VERTICAL CIRCULATION RAMPS (B1 <-> 1F PUBLIC, B1 <-> 1F PAID, 1F <-> 2F/3F PLATFORMS)
// =============================================================================
// --- Public B1 <-> 1F Ramps (rise = 6 m, length = 12 m, slope = 26.6 deg < 38 deg) ---
// Each B1 <-> 1F bank uses a unified mixed bank (3.2 m center stair + twin outer escalators).
// Marunouchi North Dome public escalator + stair (west of North Dome portal, 100% public on B1 & 1F)
ramp(-6, -32, -124, -32, -112, 3.2, 6, 'mixed')
// Marunouchi South Dome / Wheel Plaza public escalator + stair (west of South Dome portal)
ramp(-6, -32, 124, -32, 112, 3.2, 6, 'mixed')
// Yaesu Central public escalator + stair (1F Yaesu Promenade <-> B1 Yaesu UG Central Forecourt)
ramp(-6, 195, 22, 195, 10, 3.2, 6, 'mixed')

// --- Paid B1 <-> 1F Ramps (placed on half-grid X = 21, 39, 75, 113 midway between platform axes) ---
// Gransta West-Central (near Marunouchi Central / Square Zero)
ramp(-6, 21, -34, 21, -22, 3.2, 6, 'mixed')
// Gransta North (North B1 <-> 1F North Passage approach)
ramp(-6, 39, -56, 39, -68, 3.2, 6, 'mixed')
// Gransta Central-South (Gransta B1 <-> 1F Central Passage)
ramp(-6, 75, 26, 75, 14, 3.2, 6, 'mixed')
// Silver Bell / Shinkansen Bank (Gransta East B1 <-> 1F Central / Shinkansen Concourse)
ramp(-6, 113, -26, 113, -14, 3.2, 6, 'mixed')

// --- Paid Platform Ramps (1F -> 3F Chuo 1-2, 1F -> 2F Conventional 3-10 & Shinkansen 14-23) ---
// Aligned to 1F North Passage (z=-82), Central Passage (z=-10 & +10), and South Passage (z=+82).
// Every island has 4 vertical banks (2 paired escalators + 2 stairs) with > 2.6 m clear side aisles.
for (const p of platforms) {
  const rise = p.y // 10 m for Chuo 1-2 (3F), 6 m for all other 9 islands (2F)
  const len = rise === 10 ? 21.5 : 12.5 // 24.9 deg for Chuo 3F, 25.6 deg for 2F (both well under 38 deg)
  // North Passage bank (paired escalator)
  ramp(0, p.x, -82, p.x, -82 + len, 1.65, rise, 'paired', p.number)
  // Central Passage North bank (stair)
  ramp(0, p.x, -10, p.x, -10 - len, 1.6, rise, 'stair', p.number)
  // Central Passage South bank (paired escalator on 2F islands, stair on 3F Chuo)
  ramp(0, p.x, 10, p.x, 10 + len, rise === 10 ? 1.6 : 1.65, rise, rise === 10 ? 'stair' : 'paired', p.number)
  // South Passage bank (paired escalator on 3F Chuo, stair on 2F islands)
  ramp(0, p.x, 82, p.x, 82 - len, rise === 10 ? 1.65 : 1.6, rise, rise === 10 ? 'paired' : 'stair', p.number)
}

// =============================================================================
// 6. STRUCTURAL COLUMN GRID (filtered cleanly away from ramps, gates, lifts, obstacles)
// =============================================================================
function clearForColumn(y: number, x: number, z: number, pad = 4.6) {
  for (const g of gates) {
    if (g.y === y && Math.abs(x - g.x) < 6 && Math.abs(z - g.z) < 16) return false
  }
  for (const o of concourseObstacles) {
    if (o.y === y && x >= o.x0 - pad && x <= o.x1 + pad && z >= o.z0 - pad && z <= o.z1 + pad) return false
  }
  for (const f of concourseFixtures) {
    if (f.y === y && x >= f.x0 - pad && x <= f.x1 + pad && z >= f.z0 - pad && z <= f.z1 + pad) return false
  }
  for (const r of concourseRamps) {
    if (r.from.y !== y && r.to.y !== y) continue
    const x0 = Math.min(r.from.x, r.to.x) - r.w - pad
    const x1 = Math.max(r.from.x, r.to.x) + r.w + pad
    const z0 = Math.min(r.from.z, r.to.z) - r.w - pad
    const z1 = Math.max(r.from.z, r.to.z) + r.w + pad
    if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return false
  }
  // Reserve lift corridors at z in [38, 54] (paid lifts) & z in [-96,-82] / [82,96] (Marunouchi public lifts)
  if (Math.abs(z - 46) < 9) return false
  // Keep Square Zero, Silver Bell & Walkable 1F Tokaido Shinkansen Lounge column-free
  if (y === -6 && x >= 26 && x <= 58 && z >= -38 && z <= -2) return false
  if (y === -6 && x >= 92 && x <= 126 && z >= 4 && z <= 40) return false
  if (y === 0 && x >= 141 && x <= 157 && z >= -58 && z <= -28) return false
  return true
}

// 1F Paid concourse column grid along structural viaduct bent lines
for (const x of [21, 39, 57, 75, 113, 149, 167]) {
  for (const z of [-83, -58, -32, -11, 11, 32, 58, 83]) {
    if (Math.abs(z) === 83 || Math.abs(z) === 11) continue // keep main E-W passages wide open
    if (!clearForColumn(0, x, z)) continue
    concourseColumns.push({ x, y: 0, z, size: 0.85, height: 5.2 })
    fixture(0, x, z, 0.85, 0.85, 5.2)
  }
}

// B1 Paid concourse column grid
for (const x of [12, 30, 48, 66, 84, 104, 122]) {
  for (const z of [-64, -36, -12, 12, 36, 64]) {
    if (Math.abs(z) === 12) continue // keep B1 Central Gallery clear
    if (!clearForColumn(-6, x, z)) continue
    concourseColumns.push({ x, y: -6, z, size: 0.8, height: 4.0 })
    fixture(-6, x, z, 0.8, 0.8, 4.0)
  }
}

// =============================================================================
// 7. PEDESTRIAN CROWD LANES (1F, B1, 2F, 3F)
// =============================================================================
concourseLanes.push(
  // 1F Marunouchi Forecourt Plaza
  [0, -48, -140, -48, 140, 26],
  [0, -34, -140, -34, -22, 14],
  [0, -34, 22, -34, 140, 14],
  // 1F North Free Passage (Marunouchi <-> Yaesu)
  [0, -14, -116, 198, -116, 28],
  // 1F Yaesu Promenade
  [0, 194, -118, 194, 118, 22],
  [0, 206, -110, 206, 110, 14],
  // 1F Paid E-W Main Passages (North, Central, South)
  [0, 6, -83, 178, -83, 24],
  [0, 6, 0, 178, 0, 34],
  [0, 6, 83, 178, 83, 24],
  // 1F Paid N-S Concourse Aisles
  [0, 6, -82, 6, 82, 16],
  [0, 48, -82, 48, 82, 14],
  [0, 88, -82, 88, 82, 14],
  [0, 112, -82, 112, 82, 12],
  [0, 140, -82, 140, 82, 12],
  // B1 Marunouchi Underground Free Passage & Wheel Plaza
  [-6, -24, -118, -24, 118, 24],
  [-6, -34, -100, -34, 56, 12],
  // B1 Gransta Tokyo Paid Galleries
  [-6, 0, 0, 126, 0, 22],
  [-6, 0, -74, 126, -74, 16],
  [-6, 0, 74, 126, 74, 16],
  [-6, 42, -74, 42, 74, 12],
  [-6, 88, -74, 88, 74, 12],
  // B1 Yaesu UG Forecourt
  [-6, 142, 0, 196, 0, 10],
  [-6, 166, -32, 166, 32, 8],
)

// Platform crowd lanes along both sides of each island (clear of platform edges & center stairwells)
for (const p of platforms) {
  const lat = p.width >= 10 ? 3.1 : 3.0
  const z0 = p.zFrom + 16
  const z1 = p.zTo - 16
  for (const side of [-1, 1]) {
    concourseLanes.push([p.y, p.x + side * lat, z0, p.x + side * lat, z1, Math.ceil((z1 - z0) / 18)])
  }
}
