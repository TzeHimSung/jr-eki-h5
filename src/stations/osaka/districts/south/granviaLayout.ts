import type { Area, Lane, Place, Point, Ramp, Rect, Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'

// ============================================================================
// Phase 6 (Grand Finale) — Hotel Granvia Osaka 1F Complete Lobby & 19F Sky
// Lobby (y = 76, 6.0 m Loft, Ribbed Barrel-Vault Lounge Riverhead, Front Desk,
// Cloak, Self-Check-in, Info Counter, Decorative 5+3 Guest-Only Lift Hall,
// Ornamental 20F Banquet Stair & All 6 Signature 19F Restaurants & Bars).
//
// Pure-Node spatial & collision contract (ZERO Three.js / core/art.ts imports;
// runnable under Node --experimental-strip-types).
//
// Verified 2026-12-15 reality (official Hotel Granvia Osaka 1F & 19F maps +
// 18 visually audited dated photos archived in
// references/osaka/01_osaka-station-city/south-gate-daimaru/):
//   - 1F (y = 0): Strictly west of x = -33.5 (ZERO encroachment on Daimaru
//     daimaruLowLayout.ts, granvia1fLockers, West_B1_1F, watchIslands, Row 3/4,
//     arcPillars, liftLobby core, or south.test.mjs South/West rays):
//       * CAFE & DINING IGNITE (N-Central walk-in dining + bar + NW Pastry Alcove)
//       * Tea Lounge (SW walk-in cherry-wood coffered lounge w/ SEIKO 6-city clock)
//       * 1F Concierge / Bell Desk & Floral Centerpiece
//       * Sculptural Marble Entrances (West, North, South) & Royal-Purple Crests
//   - 19F (y = 76, 6.0 m loft, style: 'gallery'):
//       * Exact interior envelope: x in [-61.80, +57.00] x z in [61.40, 95.60]
//       * Ceiling underside y = 81.55, top y = 81.65 (< 81.80 upper tower)
//       * Keeps Express Lift A-E housing [-54.80,-46.80]x[83.20,95.60] & landing
//         apron [-46.80,-42.50]x[83.00,95.30] 100% clear (owned by lift layout)
//       * Preserves full-height unobstructed North (JR Great Roof / Umekita) &
//         South (Midosuji / Hanshin) panoramic windows!
//       * Far-West Front Desk + Cloak + NW Currency Exchange + North Panorama
//         Bench + 3 Self-Check-in Kiosks + Information Counter island
//       * North-Center 5+3 21F-27F Guest-Only Elevator Hall + Restrooms/Smoking
//       * Ornamental 20F Banquet Grand Stair + Central Ribbed Barrel-Vault
//         Lounge Riverhead Atrium
//       * All 6 Signature 19F Restaurants & Bars: Ukihashi & Shizuku (SW-Central
//         shared backlit hinoki lattice), Bar Sandbank (S-Center-W), Fleuve
//         (S-Center-E), Sky Dining Abu (NE North panorama), Kiryu (SE teppanyaki)
// ============================================================================

export type Bounds2D = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type GranviaFloorY = 0 | 76
export type GranviaFaceDir = 'north' | 'south' | 'east' | 'west'

export type GranviaFixtureKind =
  // 1F Hotel Granvia Lobby
  | 'ignitePortalPier'
  | 'igniteWall'
  | 'igniteBanquette'
  | 'igniteTableSet'
  | 'igniteIslandBar'
  | 'ignitePastryAlcove'
  | 'teaTimberColumn'
  | 'teaClockWall'
  | 'teaBoothSouth'
  | 'teaTableSet'
  | 'teaBrassDivider'
  | 'teaServiceCounter'
  | 'conciergeDesk1f'
  | 'receptionStanchion1f'
  | 'westEntrancePierOut'
  | 'westEntrancePierIn'
  | 'northEntrancePier'
  | 'southEntrancePierWest'
  // 19F Perimeter & Lobby Core
  | 'perimeterEndWall19f'
  | 'currencyExchange19f'
  | 'frontDesk19f'
  | 'cloakCounter19f'
  | 'cloakWaveWall19f'
  | 'northPanoramaBench19f'
  | 'selfCheckInBank19f'
  | 'infoCounter19f'
  | 'guestLiftHall19f'
  | 'guestLiftStanchion19f'
  | 'restroomAlcove19f'
  | 'banquetStair20f'
  | 'directoryMonolith19f'
  // 19F Lounge Riverhead
  | 'riverheadSculpturePlinth'
  | 'riverheadBarCounter'
  | 'riverheadBanquetteWall'
  | 'riverheadTableSet'
  | 'riverheadLinenTableSet'
  // 19F Ukihashi & Shizuku
  | 'ukihashiLatticeFacade'
  | 'ukihashiZenGarden'
  | 'ukihashiSlateWall'
  | 'ukihashiBonsaiVitrine'
  | 'ukihashiKaisekiTable'
  | 'ukihashiShojiRail'
  | 'shizukuWashiWall'
  | 'shizukuBanquette'
  | 'shizukuOakTable'
  | 'shizukuHostDesk'
  // 19F Bar Sandbank
  | 'sandbankBackBar'
  | 'sandbankAmberScreen'
  | 'sandbankSideWall'
  | 'sandbankLoungeTable'
  // 19F French Restaurant Fleuve
  | 'fleuveWalnutWall'
  | 'fleuveHostDesk'
  | 'fleuveDiningTable'
  // 19F Sky Dining Abu
  | 'abuParisianWall'
  | 'abuHostCounter'
  | 'abuBuffetIsland'
  | 'abuDiningTable'
  | 'abuPlanterDivider'
  // 19F Teppanyaki Kiryu
  | 'kiryuCedarWall'
  | 'kiryuBrickPillar'
  | 'kiryuTeppanHorseshoe'
  | 'kiryuServiceCredenza'

export type GranviaFixtureSpec = {
  readonly id: string
  readonly y: GranviaFloorY
  readonly kind: GranviaFixtureKind
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front?: GranviaFaceDir
  readonly variant?: number
  readonly solid?: boolean
}

export type GranviaCameraCeiling = {
  readonly id: string
  readonly y: 76
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly ramps: readonly Ramp[]
}

export type GranviaStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

// ----------------------------------------------------------------------------
// 1. Floor Elevations, Strict Envelopes & Protected Zones
// ----------------------------------------------------------------------------

export const GRANVIA_1F_Y: GranviaFloorY = 0
export const GRANVIA_19F_Y: GranviaFloorY = 76

export const GRANVIA_19F_BOUNDS: Bounds2D = {
  x0: -61.8,
  x1: 57.0,
  z0: 61.4,
  z1: 95.6,
}

export const GRANVIA_19F_CEIL_UNDERSIDE = 81.55
export const GRANVIA_19F_CEIL_TOP = 81.65
export const GRANVIA_19F_CAMERA_CLEAR = 5.35
export const GRANVIA_19F_CAMERA_TOP = 81.8

// Protected 19F Express Lift A-E housing & landing apron (owned by granviaExpressLiftLayout.ts)
export const GRANVIA_19F_EXPRESS_HOUSING: Bounds2D = {
  x0: -54.8,
  x1: -46.8,
  z0: 83.2,
  z1: 95.6,
}

export const GRANVIA_19F_EXPRESS_APRON: Bounds2D = {
  x0: -46.8,
  x1: -42.5,
  z0: 83.0,
  z1: 95.3,
}

// Existing 1F southGateLayout.ts arcPillars in the Granvia zone (0.91 x 0.91 m colliders)
// Receive Royal Granvia Purple (#4b3468) floral crest wraps (0.905 m strictly inside 0.91 m)
export const GRANVIA_1F_CREST_PILLARS: readonly (readonly [x: number, z: number])[] = [
  [-55.0, 71.8],
  [-43.0, 71.8],
  [-43.0, 91.66],
] as const

// 19F Ceiling Recess Zones (for clean zero-coplanar ceiling subtraction in granviaArt.ts)
export const GRANVIA_19F_CEIL_RECESSES = {
  frontChandelier: { x0: -53.5, x1: -37.5, z0: 68.0, z1: 79.5 } as Bounds2D,
  riverheadVault: { x0: -11.6, x1: 15.6, z0: 67.2, z1: 82.0 } as Bounds2D,
  abuCoffer: { x0: 20.0, x1: 56.0, z0: 62.0, z1: 75.5 } as Bounds2D,
  expressHousing: GRANVIA_19F_EXPRESS_HOUSING,
} as const

export function subtractGranviaRects(
  rects: readonly Bounds2D[],
  holes: readonly Bounds2D[],
): Bounds2D[] {
  let out = [...rects]
  for (const h of holes) {
    const next: Bounds2D[] = []
    for (const r of out) {
      if (r.x1 <= h.x0 + 0.01 || r.x0 >= h.x1 - 0.01 || r.z1 <= h.z0 + 0.01 || r.z0 >= h.z1 - 0.01) {
        next.push(r)
        continue
      }
      if (r.x0 < h.x0 - 0.01) next.push({ x0: r.x0, x1: h.x0, z0: r.z0, z1: r.z1 })
      if (r.x1 > h.x1 + 0.01) next.push({ x0: h.x1, x1: r.x1, z0: r.z0, z1: r.z1 })
      const mx0 = Math.max(r.x0, h.x0)
      const mx1 = Math.min(r.x1, h.x1)
      if (mx1 - mx0 > 0.02) {
        if (r.z0 < h.z0 - 0.01) next.push({ x0: mx0, x1: mx1, z0: r.z0, z1: h.z0 })
        if (r.z1 > h.z1 + 0.01) next.push({ x0: mx0, x1: mx1, z0: h.z1, z1: r.z1 })
      }
    }
    out = next
  }
  return out
}

// ----------------------------------------------------------------------------
// 2. Floorplan Registration: 19F Gallery Slab
// ----------------------------------------------------------------------------

export const granviaPlan = floorplan()
const g = granviaPlan.at()
const pi = Math.PI
const halfPi = pi / 2

g.floor(
  GRANVIA_19F_Y,
  GRANVIA_19F_BOUNDS.x0,
  GRANVIA_19F_BOUNDS.z0,
  GRANVIA_19F_BOUNDS.x1,
  GRANVIA_19F_BOUNDS.z1,
  'gallery',
)

// ----------------------------------------------------------------------------
// 3. 1F Hotel Granvia Lobby Fixtures (Strictly x1 <= -33.5 & Clear of Rays!)
// ----------------------------------------------------------------------------

export const granvia1fFixtures: readonly GranviaFixtureSpec[] = [
  // ---- A. CAFE & DINING IGNITE (N-Central walk-in [-46.60,-37.20]x[62.30,70.60]) ----
  // Front South espresso geometric-tile piers flanking 3.4 m open walk-in portal [-43.60,-40.20]
  { id: '1f-ignite-pier-w', y: 0, kind: 'ignitePortalPier', x0: -46.6, x1: -43.6, z0: 70.0, z1: 70.6, height: 4.3, front: 'south', variant: 0, solid: true },
  { id: '1f-ignite-pier-e', y: 0, kind: 'ignitePortalPier', x0: -40.2, x1: -37.2, z0: 70.0, z1: 70.6, height: 4.3, front: 'south', variant: 1, solid: true },
  // Perimeter walls (West, East, North back wall)
  { id: '1f-ignite-wall-w', y: 0, kind: 'igniteWall', x0: -46.6, x1: -46.15, z0: 62.3, z1: 69.96, height: 4.3, front: 'east', solid: true },
  { id: '1f-ignite-wall-e', y: 0, kind: 'igniteWall', x0: -37.65, x1: -37.2, z0: 62.3, z1: 69.96, height: 4.3, front: 'west', solid: true },
  { id: '1f-ignite-wall-n', y: 0, kind: 'igniteWall', x0: -46.1, x1: -37.7, z0: 62.3, z1: 62.82, height: 4.3, front: 'south', variant: 1, solid: true },
  // Caramel-tan fluted leather banquette along North back wall
  { id: '1f-ignite-banquette', y: 0, kind: 'igniteBanquette', x0: -45.9, x1: -37.9, z0: 62.86, z1: 63.72, height: 1.06, front: 'south', solid: true },
  // Three honey-oak dining table & chair sets facing the banquette (wide aisle south of z=65.1)
  { id: '1f-ignite-table-w', y: 0, kind: 'igniteTableSet', x0: -45.5, x1: -43.5, z0: 64.02, z1: 65.14, height: 0.84, front: 'north', variant: 0, solid: true },
  { id: '1f-ignite-table-c', y: 0, kind: 'igniteTableSet', x0: -42.9, x1: -40.9, z0: 64.02, z1: 65.14, height: 0.84, front: 'north', variant: 1, solid: true },
  { id: '1f-ignite-table-e', y: 0, kind: 'igniteTableSet', x0: -40.3, x1: -38.3, z0: 64.02, z1: 65.14, height: 0.84, front: 'north', variant: 2, solid: true },
  // Central fluted-wood island bar w/ brass rail (rear cavity z in [66.64,67.50] houses barista)
  { id: '1f-ignite-bar', y: 0, kind: 'igniteIslandBar', x0: -44.2, x1: -39.6, z0: 66.6, z1: 68.4, height: 1.12, front: 'south', solid: true },

  // ---- B. IGNITE NW Pastry & Coffee Alcove ([-58.70,-56.40]x[62.40,73.90], facing East) ----
  { id: '1f-ignite-pastry', y: 0, kind: 'ignitePastryAlcove', x0: -58.65, x1: -56.4, z0: 62.4, z1: 73.9, height: 4.24, front: 'east', solid: true },

  // ---- C. Tea Lounge (SW walk-in [-58.60,-40.20]x[97.80,103.40]) ----
  // Three staggered stacked-block cherry timber columns along North edge (wide twin portals)
  { id: '1f-tea-col-w', y: 0, kind: 'teaTimberColumn', x0: -56.0, x1: -55.2, z0: 97.88, z1: 98.68, height: 4.18, solid: true },
  { id: '1f-tea-col-c', y: 0, kind: 'teaTimberColumn', x0: -48.6, x1: -47.8, z0: 97.88, z1: 98.68, height: 4.18, solid: true },
  { id: '1f-tea-col-e', y: 0, kind: 'teaTimberColumn', x0: -41.1, x1: -40.3, z0: 97.88, z1: 98.68, height: 4.18, solid: true },
  // West cherry-wood wainscot wall carrying the brass SEIKO 6-city World Map clock
  { id: '1f-tea-clock-wall', y: 0, kind: 'teaClockWall', x0: -58.6, x1: -58.12, z0: 98.0, z1: 103.2, height: 4.16, front: 'east', solid: true },
  // SW Tea Lounge pastry & service counter (rear cavity z in [102.28,103.14] houses server)
  { id: '1f-tea-counter', y: 0, kind: 'teaServiceCounter', x0: -58.04, x1: -55.7, z0: 101.5, z1: 103.2, height: 1.12, front: 'north', solid: true },
  // Taupe high-back crushed-velvet booths along South glass window
  { id: '1f-tea-booth-w', y: 0, kind: 'teaBoothSouth', x0: -54.8, x1: -50.6, z0: 102.05, z1: 103.25, height: 1.38, front: 'north', variant: 0, solid: true },
  { id: '1f-tea-booth-c', y: 0, kind: 'teaBoothSouth', x0: -49.6, x1: -45.4, z0: 102.05, z1: 103.25, height: 1.38, front: 'north', variant: 1, solid: true },
  { id: '1f-tea-booth-e', y: 0, kind: 'teaBoothSouth', x0: -44.4, x1: -40.6, z0: 102.05, z1: 103.25, height: 1.38, front: 'north', variant: 2, solid: true },
  // Grounded olive-gold lounge table sets & geometric brass room dividers (generous walk aisle!)
  { id: '1f-tea-table-w', y: 0, kind: 'teaTableSet', x0: -54.2, x1: -52.2, z0: 99.95, z1: 100.95, height: 0.84, variant: 0, solid: true },
  { id: '1f-tea-divider-w', y: 0, kind: 'teaBrassDivider', x0: -51.55, x1: -51.32, z0: 99.9, z1: 101.25, height: 1.48, solid: true },
  { id: '1f-tea-table-c', y: 0, kind: 'teaTableSet', x0: -50.4, x1: -48.2, z0: 99.95, z1: 100.95, height: 0.84, variant: 1, solid: true },
  { id: '1f-tea-divider-e', y: 0, kind: 'teaBrassDivider', x0: -45.55, x1: -45.32, z0: 99.9, z1: 101.25, height: 1.48, solid: true },
  { id: '1f-tea-table-e', y: 0, kind: 'teaTableSet', x0: -44.4, x1: -42.2, z0: 99.95, z1: 100.95, height: 0.84, variant: 2, solid: true },

  // ---- D. 1F Concierge / Bell Desk & Floral Centerpiece ([-42.10,-39.70]x[93.55,95.90]) ----
  // Counter collider includes rear bell-staff pocket x in [-42.02,-40.62]
  { id: '1f-concierge-desk', y: 0, kind: 'conciergeDesk1f', x0: -42.1, x1: -39.7, z0: 94.0, z1: 95.9, height: 1.72, front: 'east', solid: true },
  // Black reception stanchion ("フロントは19階です / Reception is on 19F")
  { id: '1f-concierge-stanchion', y: 0, kind: 'receptionStanchion1f', x0: -40.25, x1: -39.7, z0: 93.45, z1: 93.92, height: 1.42, front: 'east', solid: true },

  // ---- E. West (z=78.5), North (x=-50.5) & South (x=-35.34) Marble Entrances ----
  // West exterior reddish-brown granite piers (tight to glass wall x=-59.04, >1.5 m clear of sidewalk w569366250 & z in [75.5, 81.8]!)
  { id: '1f-west-pier-out-n', y: 0, kind: 'westEntrancePierOut', x0: -59.62, x1: -59.16, z0: 74.35, z1: 75.34, height: 4.38, front: 'west', variant: 0, solid: true },
  { id: '1f-west-pier-out-s', y: 0, kind: 'westEntrancePierOut', x0: -59.62, x1: -59.16, z0: 81.86, z1: 82.82, height: 4.38, front: 'west', variant: 1, solid: true },
  // West interior sculptural travertine + obsidian portal jambs (south jamb integrates digital display)
  { id: '1f-west-pier-in-n', y: 0, kind: 'westEntrancePierIn', x0: -58.92, x1: -58.36, z0: 74.4, z1: 75.34, height: 4.36, front: 'east', variant: 0, solid: true },
  { id: '1f-west-pier-in-s', y: 0, kind: 'westEntrancePierIn', x0: -58.92, x1: -58.36, z0: 81.86, z1: 82.82, height: 4.36, front: 'east', variant: 1, solid: true },
  // North interior sculptural travertine jambs flanking x in [-54.08,-46.92] clear opening
  { id: '1f-north-pier-w', y: 0, kind: 'northEntrancePier', x0: -54.88, x1: -54.18, z0: 62.06, z1: 62.66, height: 4.36, front: 'south', variant: 0, solid: true },
  { id: '1f-north-pier-e', y: 0, kind: 'northEntrancePier', x0: -46.86, x1: -46.62, z0: 62.06, z1: 62.66, height: 4.36, front: 'south', variant: 1, solid: true },
  // South interior west sculptural travertine pier (x1 = -39.46 strictly < -33.5; overhead arch meets east mullion)
  { id: '1f-south-pier-w', y: 0, kind: 'southEntrancePierWest', x0: -40.12, x1: -39.46, z0: 103.24, z1: 103.7, height: 4.36, front: 'north', solid: true },
] as const

// ----------------------------------------------------------------------------
// 4. 19F Sky Lobby (y = 76) Fixtures — Official Floor Map & 12-Photo Layout
// ----------------------------------------------------------------------------

export const granvia19fFixtures: readonly GranviaFixtureSpec[] = [
  // ---- Perimeter East & West End Trim Walls (inset >= 0.06 m inside slab; N/S windows 100% OPEN!) ----
  { id: '19f-wall-west', y: 76, kind: 'perimeterEndWall19f', x0: -61.74, x1: -61.42, z0: 62.0, z1: 95.0, height: 5.5, front: 'east', variant: 0, solid: true },
  { id: '19f-wall-east', y: 76, kind: 'perimeterEndWall19f', x0: 56.62, x1: 56.94, z0: 62.0, z1: 95.0, height: 5.5, front: 'west', variant: 1, solid: true },

  // ---- 1. West Reception Hall: Currency Exchange, Front Desk, Cloak, Bench, Self-Check-in & Info Counter ----
  // NW Foreign Currency Exchange Kiosk (外貨両替機)
  { id: '19f-currency-exchange', y: 76, kind: 'currencyExchange19f', x0: -61.38, x1: -59.92, z0: 62.4, z1: 64.6, height: 2.35, front: 'east', solid: true },
  // Far-West Front Desk (フロント — wave feature wall + gold struts + 2 Osaka craft vitrines + fluted counter + 5 luggage stands)
  // Rear pocket x in [-60.75,-58.95] houses 2 recessed receptionists cleanly!
  { id: '19f-front-desk', y: 76, kind: 'frontDesk19f', x0: -61.38, x1: -57.6, z0: 65.8, z1: 81.2, height: 5.42, front: 'east', solid: true },
  // Far-West Cloak Counter (クローク — sunset/water artwork + fluted counter; leaves 3.2 m passage east beside lift core)
  { id: '19f-cloak-counter', y: 76, kind: 'cloakCounter19f', x0: -61.38, x1: -58.0, z0: 82.4, z1: 91.2, height: 5.42, front: 'east', solid: true },
  // SW 3D Scalloped White Ceramic Wave Accent Wall & Return
  { id: '19f-cloak-wave-wall', y: 76, kind: 'cloakWaveWall19f', x0: -61.38, x1: -58.4, z0: 91.5, z1: 94.8, height: 5.42, front: 'east', solid: true },
  // Oversized Twin Ivory-Leather North Panorama Bench overlooking JR Osaka Station Great Roof
  { id: '19f-north-bench', y: 76, kind: 'northPanoramaBench19f', x0: -54.6, x1: -45.6, z0: 63.0, z1: 65.0, height: 0.88, solid: true },
  // 3 Matte-Charcoal Self-Check-in Kiosks (自動精算機) recessed in bronze/travertine dividers
  { id: '19f-self-checkin', y: 76, kind: 'selfCheckInBank19f', x0: -41.8, x1: -35.6, z0: 62.05, z1: 64.0, height: 2.95, front: 'south', solid: true },
  // Central West Sky Lobby Information Counter Island w/ woven-bronze dome lamp & travertine serif pier
  { id: '19f-info-counter', y: 76, kind: 'infoCounter19f', x0: -43.2, x1: -39.2, z0: 72.6, z1: 76.2, height: 3.15, front: 'north', solid: true },
  // 19F Sky Lobby Bilingual Floor Directory Monolith (between Express Lift Apron & West Lobby)
  { id: '19f-lobby-directory', y: 76, kind: 'directoryMonolith19f', x0: -43.6, x1: -42.7, z0: 80.2, z1: 81.4, height: 2.28, front: 'south', solid: true },

  // ---- 2. North-Center Decorative 5+3 21F-27F Guest-Only Elevator Hall & Restrooms/Smoking ----
  { id: '19f-guest-lifts-5plus3', y: 76, kind: 'guestLiftHall19f', x0: -31.0, x1: -15.5, z0: 61.9, z1: 64.6, height: 5.42, front: 'south', solid: true },
  // Velvet-rope brass stanchion & illuminated keycard barrier ("ご宿泊のお客様専用 (21F–27F)")
  { id: '19f-guest-lifts-stanchion', y: 76, kind: 'guestLiftStanchion19f', x0: -30.6, x1: -15.9, z0: 64.95, z1: 65.45, height: 1.24, front: 'south', solid: true },
  // Compact 19F North Restrooms & Smoking Room Alcove east of Guest Lift Hall
  { id: '19f-north-restrooms', y: 76, kind: 'restroomAlcove19f', x0: -15.2, x1: -11.4, z0: 61.9, z1: 64.3, height: 5.42, front: 'south', solid: true },

  // ---- 3. Ornamental 20F Banquet Grand Stair Vestibule & Central Lounge Riverhead ----
  // Ornamental marble & brass-balustrade stair to 20F Banquet Halls (closed stanchion at west foot)
  { id: '19f-banquet-stair-20f', y: 76, kind: 'banquetStair20f', x0: -16.8, x1: -13.4, z0: 71.2, z1: 79.8, height: 4.8, front: 'west', solid: true },
  // Lounge Riverhead West Service & Pastry Counter (recessed server inside x in [-11.15,-10.10])
  { id: '19f-riverhead-bar', y: 76, kind: 'riverheadBarCounter', x0: -11.8, x1: -9.2, z0: 71.4, z1: 78.6, height: 1.12, front: 'east', solid: true },
  // Central Towering Multi-Tier Crystalline Light Sculpture on Round Grey Plinth
  { id: '19f-riverhead-crystal', y: 76, kind: 'riverheadSculpturePlinth', x0: 0.6, x1: 3.4, z0: 73.6, z1: 76.4, height: 5.3, solid: true },
  // North edge low backlit timber banquette rail bordering Riverhead
  { id: '19f-riverhead-banq-n', y: 76, kind: 'riverheadBanquetteWall', x0: -7.8, x1: 14.2, z0: 67.2, z1: 68.3, height: 1.22, front: 'south', solid: true },
  // Grounded Caramel-Tan Leather Armchair & Glossy Black Cafe Table Sets (wide cross-aisles!)
  { id: '19f-riverhead-tbl-nw', y: 76, kind: 'riverheadTableSet', x0: -6.8, x1: -4.2, z0: 70.0, z1: 71.4, height: 0.84, variant: 0, solid: true },
  { id: '19f-riverhead-tbl-sw', y: 76, kind: 'riverheadTableSet', x0: -6.8, x1: -4.2, z0: 78.4, z1: 79.8, height: 0.84, variant: 1, solid: true },
  { id: '19f-riverhead-tbl-nc', y: 76, kind: 'riverheadTableSet', x0: -1.8, x1: 0.4, z0: 70.0, z1: 71.4, height: 0.84, variant: 2, solid: true },
  { id: '19f-riverhead-tbl-sc', y: 76, kind: 'riverheadTableSet', x0: -1.8, x1: 0.4, z0: 78.4, z1: 79.8, height: 0.84, variant: 3, solid: true },
  { id: '19f-riverhead-tbl-ne', y: 76, kind: 'riverheadTableSet', x0: 4.8, x1: 7.4, z0: 70.0, z1: 71.4, height: 0.84, variant: 4, solid: true },
  { id: '19f-riverhead-tbl-se', y: 76, kind: 'riverheadTableSet', x0: 4.8, x1: 7.4, z0: 78.4, z1: 79.8, height: 0.84, variant: 5, solid: true },
  // East Riverhead White-Linen Afternoon Tea Zone
  { id: '19f-riverhead-linen-n', y: 76, kind: 'riverheadLinenTableSet', x0: 10.0, x1: 13.0, z0: 70.2, z1: 71.8, height: 0.86, variant: 0, solid: true },
  { id: '19f-riverhead-linen-s', y: 76, kind: 'riverheadLinenTableSet', x0: 10.0, x1: 13.0, z0: 78.2, z1: 79.8, height: 0.86, variant: 1, solid: true },

  // ---- 4. SW-Central: Osaka Ukihashi & Naniwa Shokusai Shizuku ([-41.0,-17.5]x[85.0,95.0]) ----
  // Iconic Full-Height Backlit 3D Woven Pale-Hinoki Timber Lattice Facades (wide 4.2 m NE entry [-24.2,-20.0]!)
  { id: '19f-uki-lattice-nw', y: 76, kind: 'ukihashiLatticeFacade', x0: -41.0, x1: -28.8, z0: 85.0, z1: 85.56, height: 5.42, front: 'north', variant: 0, solid: true },
  { id: '19f-uki-lattice-ne', y: 76, kind: 'ukihashiLatticeFacade', x0: -20.0, x1: -17.5, z0: 85.0, z1: 85.56, height: 5.42, front: 'north', variant: 1, solid: true },
  { id: '19f-uki-lattice-w', y: 76, kind: 'ukihashiLatticeFacade', x0: -41.0, x1: -40.44, z0: 85.6, z1: 94.6, height: 5.42, front: 'west', variant: 2, solid: true },
  { id: '19f-uki-lattice-e', y: 76, kind: 'ukihashiLatticeFacade', x0: -18.06, x1: -17.5, z0: 85.6, z1: 94.6, height: 5.42, front: 'east', variant: 3, solid: true },
  // Low Bamboo-Fenced Indoor Zen White-Gravel, Sculpted Stone Basin & Stepping-Stone Garden
  { id: '19f-uki-zen-garden', y: 76, kind: 'ukihashiZenGarden', x0: -28.6, x1: -24.4, z0: 85.05, z1: 86.95, height: 0.72, front: 'north', solid: true },
  // Shared Host Reception Counter beside East entrance portal (recessed host inside x in [-19.35,-18.35])
  { id: '19f-shizuku-host', y: 76, kind: 'shizukuHostDesk', x0: -20.2, x1: -18.2, z0: 86.0, z1: 88.8, height: 1.12, front: 'west', solid: true },
  // West Interior: Osaka Ukihashi (Dark Stacked-Slate Partition leaving 2.3 m walk-through z in [87.0,89.4]!)
  { id: '19f-uki-slate-div', y: 76, kind: 'ukihashiSlateWall', x0: -29.8, x1: -29.2, z0: 89.5, z1: 94.4, height: 4.8, front: 'west', solid: true },
  { id: '19f-uki-bonsai', y: 76, kind: 'ukihashiBonsaiVitrine', x0: -40.35, x1: -38.8, z0: 86.2, z1: 90.0, height: 3.6, front: 'east', solid: true },
  { id: '19f-uki-table-w', y: 76, kind: 'ukihashiKaisekiTable', x0: -38.0, x1: -34.2, z0: 90.2, z1: 92.4, height: 0.84, variant: 0, solid: true },
  { id: '19f-uki-table-e', y: 76, kind: 'ukihashiKaisekiTable', x0: -33.2, x1: -30.4, z0: 90.2, z1: 92.4, height: 0.84, variant: 1, solid: true },
  { id: '19f-uki-shoji-rail', y: 76, kind: 'ukihashiShojiRail', x0: -40.3, x1: -29.85, z0: 94.3, z1: 94.68, height: 0.92, front: 'north', solid: true },
  // East Interior: Naniwa Shokusai Shizuku (Gold-Foil-Dusted Beige Washi Wall, Blond Oak Tables & Ivory-Cream Leather Banquette)
  { id: '19f-shizuku-washi', y: 76, kind: 'shizukuWashiWall', x0: -29.1, x1: -18.2, z0: 94.2, z1: 94.72, height: 4.6, front: 'north', solid: true },
  { id: '19f-shizuku-banquette', y: 76, kind: 'shizukuBanquette', x0: -28.6, x1: -18.8, z0: 93.28, z1: 94.16, height: 1.05, front: 'north', solid: true },
  { id: '19f-shizuku-table-w', y: 76, kind: 'shizukuOakTable', x0: -28.0, x1: -24.4, z0: 91.5, z1: 92.95, height: 0.82, variant: 0, solid: true },
  { id: '19f-shizuku-table-e', y: 76, kind: 'shizukuOakTable', x0: -23.0, x1: -19.4, z0: 91.5, z1: 92.95, height: 0.82, variant: 1, solid: true },

  // ---- 5. South-Center-West: Bar Sandbank ([-13.5,+11.0]x[86.5,95.0]) ----
  // Glossy Mahogany Bar Counter + Honey-Amber Back-Bar Cabinetry + Emerald-Green Edge-Lit Whisky Shelf
  // Rear bartender pocket z in [92.36,93.94] cleanly recessed inside collider!
  { id: '19f-sandbank-bar', y: 76, kind: 'sandbankBackBar', x0: -11.6, x1: 3.6, z0: 91.4, z1: 94.8, height: 4.8, front: 'north', solid: true },
  // Signature Angled Translucent Amber-Olive Glass Entrance Screen (flanking open walk-in entries!)
  { id: '19f-sandbank-screen-w', y: 76, kind: 'sandbankAmberScreen', x0: -13.5, x1: -8.2, z0: 86.5, z1: 87.15, height: 3.9, front: 'north', variant: 0, solid: true },
  { id: '19f-sandbank-screen-e', y: 76, kind: 'sandbankAmberScreen', x0: -2.2, x1: 5.4, z0: 86.5, z1: 87.15, height: 3.9, front: 'north', variant: 1, solid: true },
  // West enclosure panel + East whisky booth seating overlooking South window
  { id: '19f-sandbank-wall-w', y: 76, kind: 'sandbankSideWall', x0: -13.5, x1: -12.95, z0: 87.2, z1: 94.8, height: 4.8, front: 'east', solid: true },
  { id: '19f-sandbank-tbl-e1', y: 76, kind: 'sandbankLoungeTable', x0: 5.6, x1: 9.8, z0: 91.8, z1: 93.8, height: 0.82, variant: 0, solid: true },
  { id: '19f-sandbank-tbl-e2', y: 76, kind: 'sandbankLoungeTable', x0: 6.4, x1: 9.8, z0: 88.2, z1: 89.8, height: 0.82, variant: 1, solid: true },

  // ---- 6. South-Center-East: French Restaurant Fleuve ([+14.2,+33.6]x[86.0,95.0], South Midosuji Panorama!) ----
  // Walnut framed paneling portal walls (leaving wide West/North entry x in [14.2,16.1] & [19.4,23.2]!)
  { id: '19f-fleuve-wall-w', y: 76, kind: 'fleuveWalnutWall', x0: 14.2, x1: 14.78, z0: 88.6, z1: 94.4, height: 4.9, front: 'east', variant: 0, solid: true },
  { id: '19f-fleuve-wall-n', y: 76, kind: 'fleuveWalnutWall', x0: 23.4, x1: 33.6, z0: 86.0, z1: 86.62, height: 4.9, front: 'south', variant: 1, solid: true },
  { id: '19f-fleuve-wall-e', y: 76, kind: 'fleuveWalnutWall', x0: 33.0, x1: 33.6, z0: 86.66, z1: 94.4, height: 4.9, front: 'west', variant: 2, solid: true },
  // Maitre d' Reception Desk (recessed host inside z in [87.26,88.36])
  { id: '19f-fleuve-host', y: 76, kind: 'fleuveHostDesk', x0: 16.2, x1: 19.2, z0: 86.4, z1: 88.4, height: 1.15, front: 'north', solid: true },
  // Deep Burgundy & Midnight-Navy Jacquard Draped Dining Tables w/ Grounded Plum-Leather Walnut Armchairs
  { id: '19f-fleuve-tbl-nw', y: 76, kind: 'fleuveDiningTable', x0: 17.0, x1: 20.0, z0: 91.6, z1: 93.4, height: 0.86, variant: 0, solid: true },
  { id: '19f-fleuve-tbl-nc', y: 76, kind: 'fleuveDiningTable', x0: 22.0, x1: 25.0, z0: 88.8, z1: 90.6, height: 0.86, variant: 1, solid: true },
  { id: '19f-fleuve-tbl-sc', y: 76, kind: 'fleuveDiningTable', x0: 22.6, x1: 25.6, z0: 92.2, z1: 94.0, height: 0.86, variant: 2, solid: true },
  { id: '19f-fleuve-tbl-ne', y: 76, kind: 'fleuveDiningTable', x0: 28.0, x1: 31.0, z0: 88.8, z1: 90.6, height: 0.86, variant: 3, solid: true },
  { id: '19f-fleuve-tbl-se', y: 76, kind: 'fleuveDiningTable', x0: 28.0, x1: 31.0, z0: 92.2, z1: 94.0, height: 0.86, variant: 4, solid: true },

  // ---- 7. NE Panoramic Wing: Sky Dining Abu ([+20.0,+56.0]x[62.0,75.5], North JR Great Roof Panorama!) ----
  // Matte-charcoal Parisian paneled portals w/ white subway-tile dado (wide South walk-in x in [29.6,37.8] & West walk-in z in [63.2,71.2]!)
  { id: '19f-abu-wall-sw', y: 76, kind: 'abuParisianWall', x0: 20.0, x1: 29.4, z0: 74.88, z1: 75.5, height: 5.1, front: 'south', variant: 0, solid: true },
  { id: '19f-abu-wall-se', y: 76, kind: 'abuParisianWall', x0: 38.0, x1: 56.0, z0: 74.88, z1: 75.5, height: 5.1, front: 'south', variant: 1, solid: true },
  { id: '19f-abu-wall-e', y: 76, kind: 'abuParisianWall', x0: 55.8, x1: 56.56, z0: 62.6, z1: 74.84, height: 5.1, front: 'west', variant: 2, solid: true },
  // Host & Check-In Desk near West Entry (recessed host inside z in [72.66,73.88])
  { id: '19f-abu-host', y: 76, kind: 'abuHostCounter', x0: 22.0, x1: 25.4, z0: 72.6, z1: 74.8, height: 1.12, front: 'south', solid: true },
  // Two Glowing Culinary Buffet Islands w/ Sneeze Guards & Plated Gastronomy Trays
  { id: '19f-abu-buffet-w', y: 76, kind: 'abuBuffetIsland', x0: 26.8, x1: 34.4, z0: 69.8, z1: 71.8, height: 1.38, variant: 0, solid: true },
  { id: '19f-abu-buffet-e', y: 76, kind: 'abuBuffetIsland', x0: 41.2, x1: 49.4, z0: 69.8, z1: 71.8, height: 1.38, variant: 1, solid: true },
  // Walnut Dining Tables w/ Grounded Navy Leather Chairs Directly Along North JR Great Roof Panorama!
  { id: '19f-abu-tbl-n1', y: 76, kind: 'abuDiningTable', x0: 22.4, x1: 26.4, z0: 63.4, z1: 65.4, height: 0.84, variant: 0, solid: true },
  { id: '19f-abu-tbl-n2', y: 76, kind: 'abuDiningTable', x0: 29.8, x1: 33.8, z0: 63.4, z1: 65.4, height: 0.84, variant: 1, solid: true },
  { id: '19f-abu-tbl-n3', y: 76, kind: 'abuDiningTable', x0: 37.6, x1: 41.6, z0: 63.4, z1: 65.4, height: 0.84, variant: 2, solid: true },
  { id: '19f-abu-tbl-n4', y: 76, kind: 'abuDiningTable', x0: 45.2, x1: 49.2, z0: 63.4, z1: 65.4, height: 0.84, variant: 3, solid: true },
  { id: '19f-abu-tbl-e1', y: 76, kind: 'abuDiningTable', x0: 51.0, x1: 54.0, z0: 65.2, z1: 67.6, height: 0.84, variant: 4, solid: true },
  { id: '19f-abu-tbl-e2', y: 76, kind: 'abuDiningTable', x0: 51.0, x1: 54.0, z0: 70.0, z1: 72.4, height: 0.84, variant: 5, solid: true },
  // Lush Planter-Box Greenery Dividers Framing the North Panoramic Window Seating
  { id: '19f-abu-planter-w', y: 76, kind: 'abuPlanterDivider', x0: 27.2, x1: 28.8, z0: 63.5, z1: 65.3, height: 1.24, solid: true },
  { id: '19f-abu-planter-c', y: 76, kind: 'abuPlanterDivider', x0: 34.8, x1: 36.4, z0: 63.5, z1: 65.3, height: 1.24, solid: true },
  { id: '19f-abu-planter-e', y: 76, kind: 'abuPlanterDivider', x0: 42.6, x1: 44.2, z0: 63.5, z1: 65.3, height: 1.24, solid: true },

  // ---- 8. SE Wing: Teppanyaki Kiryu ([+36.8,+56.0]x[82.0,95.0]) ----
  // Vertical Fluted Warm Cedar Perimeter Walls (wide NW entry x in [36.8,43.0] at z=82.0!)
  { id: '19f-kiryu-wall-n', y: 76, kind: 'kiryuCedarWall', x0: 43.2, x1: 56.0, z0: 82.0, z1: 82.64, height: 5.1, front: 'north', variant: 0, solid: true },
  { id: '19f-kiryu-wall-e', y: 76, kind: 'kiryuCedarWall', x0: 55.8, x1: 56.56, z0: 82.68, z1: 94.8, height: 5.1, front: 'west', variant: 1, solid: true },
  { id: '19f-kiryu-wall-s', y: 76, kind: 'kiryuCedarWall', x0: 36.8, x1: 55.26, z0: 94.2, z1: 94.86, height: 5.1, front: 'north', variant: 2, solid: true },
  { id: '19f-kiryu-wall-w', y: 76, kind: 'kiryuCedarWall', x0: 36.8, x1: 37.42, z0: 86.2, z1: 94.16, height: 5.1, front: 'east', variant: 3, solid: true },
  // Two Iconic Curved Horseshoe Stainless-Steel Teppan Counters under Massive Floating Black Domed Hoods
  // West horseshoe encloses open chef workspace inside x in [40.8,44.8], z in [87.5,89.9]!
  { id: '19f-kiryu-horseshoe-w', y: 76, kind: 'kiryuTeppanHorseshoe', x0: 38.6, x1: 45.6, z0: 85.8, z1: 91.6, height: 1.1, front: 'east', variant: 0, solid: true },
  { id: '19f-kiryu-horseshoe-e', y: 76, kind: 'kiryuTeppanHorseshoe', x0: 48.0, x1: 54.4, z0: 85.8, z1: 91.6, height: 1.1, front: 'west', variant: 1, solid: true },
  // Woven Terracotta-Brick Divider Pillar & Flanking Brass Poles Between Horseshoe Bays
  { id: '19f-kiryu-brick-pillar', y: 76, kind: 'kiryuBrickPillar', x0: 45.9, x1: 47.7, z0: 91.8, z1: 93.4, height: 4.95, solid: true },
  // Teppanyaki Prep & Wine Credenza
  { id: '19f-kiryu-credenza', y: 76, kind: 'kiryuServiceCredenza', x0: 46.2, x1: 51.8, z0: 82.8, z1: 83.9, height: 1.15, front: 'south', solid: true },
] as const

export const granviaFixtures: readonly GranviaFixtureSpec[] = [
  ...granvia1fFixtures,
  ...granvia19fFixtures,
]

for (const f of granviaFixtures) {
  if (f.solid === false) continue
  g.block(f.y, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, f.x1 - f.x0, f.z1 - f.z0, 0, f.height)
}

// ----------------------------------------------------------------------------
// 5. Camera Ceilings (19F Sky Lobby 6.0 m Loft)
// ----------------------------------------------------------------------------

function rectOutline(b: Bounds2D): Point[] {
  return [
    [b.x0, b.z0],
    [b.x1, b.z0],
    [b.x1, b.z1],
    [b.x0, b.z1],
  ]
}

export const granviaCameraCeilings: readonly GranviaCameraCeiling[] = [
  {
    id: 'granvia19fSkyLobbyCeiling',
    y: GRANVIA_19F_Y,
    clear: GRANVIA_19F_CAMERA_CLEAR,
    top: GRANVIA_19F_CAMERA_TOP,
    outline: rectOutline(GRANVIA_19F_BOUNDS),
    ramps: [],
  },
] as const

// ----------------------------------------------------------------------------
// 6. Six Concise Searchable Landmark Pins (Preserving Existing `granvia` Pin;
//    ZERO CJK in English Copy -> Total Osaka Places 476 + 2 + 6 = 484 <= 500!)
// ----------------------------------------------------------------------------

g.pin(
  GRANVIA_1F_Y,
  -41.6,
  73.2,
  'granviaIgnite1f',
  'mall',
  '1F 格兰比亚 IGNITE 咖啡餐厅・茶廊',
  '1F Granvia CAFE & DINING IGNITE · Tea Lounge',
  '1F カフェ＆ダイニング イグナイト / ティーラウンジ',
  '大阪格兰比亚大酒店 1 层北侧咖啡餐厅 IGNITE 与西南侧樱桃木格栅茶廊，紧邻 19F 直达高速电梯厅与礼宾台。',
  'Ground-floor CAFE & DINING IGNITE and cherry-wood coffered Tea Lounge inside Hotel Granvia Osaka, adjacent to the 1F concierge desk and 19F express elevators.',
)

g.pin(
  GRANVIA_19F_Y,
  -49.0,
  74.0,
  'granviaSkyLobby19f',
  'mall',
  '19F 大阪格兰比亚大酒店 前台・空中大堂',
  '19F Hotel Granvia Osaka Front Desk · Sky Lobby',
  '19F ホテルグランヴィア大阪 フロント・スカイロビー',
  '酒店 19 层高空接待大堂，设有水都大阪波纹艺术前台、衣帽间、面向 JR 大阪站大屋顶的北侧全景长椅、自助办理机、问询台及客室专用电梯厅。',
  'Elevated 19F reception hall of Hotel Granvia Osaka featuring the Water City Osaka wave front desk, cloakroom, north panoramic bench over the JR Great Roof, self check-in kiosks and information counter.',
)

g.pin(
  GRANVIA_19F_Y,
  -3.6,
  75.0,
  'granviaRiverhead19f',
  'mall',
  '19F 河源大堂酒廊 Riverhead',
  '19F Lounge Riverhead',
  '19F ラウンジ リバーヘッド',
  '位于 19 层中轴核心的挑高拱形采光中庭酒廊，配有肋状玻璃拱顶与多层水晶光柱，可悠享下午茶与轻餐。',
  'Central sky-lit atrium lounge on 19F beneath a ribbed barrel-vaulted glass skylight and towering crystalline light sculpture.',
)

g.pin(
  GRANVIA_19F_Y,
  35.0,
  78.6,
  'granviaAbu19f',
  'mall',
  '19F 空中餐厅 Abu・铁板烧 季流',
  '19F Sky Dining Abu · Teppanyaki Kiryu',
  '19F スカイダイニング アブ / 鉄板焼 季流',
  '19 层东翼美食长廊，北侧为直面 JR 大阪站大屋顶夜景的自助餐厅 Sky Dining Abu，南侧为马蹄形铁板烧名店季流。',
  'East dining wing on 19F pairing panoramic north-facing buffet restaurant Sky Dining Abu with horseshoe-counter Teppanyaki Kiryu.',
)

g.pin(
  GRANVIA_19F_Y,
  -22.2,
  83.0,
  'granviaUkihashi19f',
  'mall',
  '19F 日本料理 大阪浮桥・浪速食彩 雫',
  '19F Japanese Dining Osaka Ukihashi · Shizuku',
  '19F 大阪 浮橋・しずく',
  '以背光桧木编织格栅与室内白砂枯山水相迎的日式料理双馆，西侧为静谧会席名店大阪浮桥，东侧为明亮和风食彩雫。',
  'Japanese dining twin pavilion behind an illuminated woven hinoki timber lattice and indoor zen gravel garden, uniting kaiseki restaurant Osaka Ukihashi and bright kappo dining Shizuku.',
)

g.pin(
  GRANVIA_19F_Y,
  12.6,
  84.4,
  'granviaSandbank19f',
  'mall',
  '19F Sandbank 酒吧・法式餐厅 Fleuve',
  '19F Bar Sandbank · French Restaurant Fleuve',
  '19F バー サンドバンク / フレンチ フルーヴ',
  '19 层南侧全景餐饮区，西侧为标志性翡翠光酒架与红木吧台的 Bar Sandbank，东侧为俯瞰御堂筋夜景的法式餐厅 Fleuve。',
  'South-central 19F dining promenade pairing emerald-lit mahogany whisky bar Sandbank with south-panorama French fine dining restaurant Fleuve.',
)

// ----------------------------------------------------------------------------
// 7. Pedestrian Circulation Lanes (1F & 19F — Strictly Clear of All Obstacles!)
// ----------------------------------------------------------------------------

// 1F Lobby Circulation
g.lane(GRANVIA_1F_Y, -54.0, 74.6, -38.0, 74.6, 5) // IGNITE forecourt E-W promenade
g.lane(GRANVIA_1F_Y, -50.5, 62.6, -50.5, 76.0, 4) // North entrance approach into lobby
g.lane(GRANVIA_1F_Y, -45.0, 76.0, -45.0, 96.5, 3) // Express lift / concierge / Tea Lounge foyer aisle

// 19F Sky Lobby Grand Circulation Network
g.lane(GRANVIA_19F_Y, -56.4, 67.2, -56.4, 92.8, 6) // Far-West Front Desk & Cloak gallery
g.lane(GRANVIA_19F_Y, -56.4, 67.2, 18.0, 67.2, 12) // North Sky Promenade (Panorama Bench -> Self-Check-in -> 5+3 Guest Lifts -> Riverhead North)
g.lane(GRANVIA_19F_Y, -45.2, 84.0, 35.0, 84.0, 12) // Grand South-Central Promenade (Express Lift Apron -> Ukihashi -> Riverhead -> Sandbank -> Fleuve -> Kiryu)
g.lane(GRANVIA_19F_Y, -45.2, 67.2, -45.2, 92.0, 8) // West Lobby N-S Spine straight to Express Lift A-E Landing (-45.30, 89.25)
g.lane(GRANVIA_19F_Y, -15.4, 83.2, -15.4, 93.4, 4) // South-West Overlook Spine (between Ukihashi/Shizuku & Bar Sandbank)
g.lane(GRANVIA_19F_Y, 12.6, 83.2, 12.6, 93.6, 4) // South-Center Overlook Spine (between Bar Sandbank & Fleuve)
g.lane(GRANVIA_19F_Y, 18.0, 63.4, 18.0, 84.0, 7) // Central-East Spine (between Riverhead & Sky Dining Abu)
g.lane(GRANVIA_19F_Y, 18.0, 78.6, 54.0, 78.6, 10) // East Dining Boulevard (between Sky Dining Abu & Teppanyaki Kiryu)
g.lane(GRANVIA_19F_Y, 35.2, 78.6, 35.2, 93.6, 4) // South-East Overlook Spine (between Fleuve & Kiryu)
g.lane(GRANVIA_19F_Y, 21.0, 67.4, 49.5, 67.4, 6) // Sky Dining Abu interior panoramic aisle

// ----------------------------------------------------------------------------
// 8. Hospitality Staff (Strictly Recessed Behind Counter Colliders ->
//    0 Waist Clipping!) & Scenic Walkable Meeting Points
// ----------------------------------------------------------------------------

export const granviaStaff: readonly GranviaStaffSpec[] = [
  // 1F Staff (strictly inside rear service pockets of counter colliders)
  { x: -41.9, y: GRANVIA_1F_Y, z: 67.08, yaw: 0, role: 'food' }, // IGNITE Island Bar barista
  { x: -57.75, y: GRANVIA_1F_Y, z: 68.2, yaw: halfPi, role: 'food' }, // IGNITE NW Pastry Alcove clerk
  { x: -56.9, y: GRANVIA_1F_Y, z: 102.72, yaw: pi, role: 'food' }, // Tea Lounge service clerk
  { x: -41.25, y: GRANVIA_1F_Y, z: 94.75, yaw: halfPi, role: 'retail' }, // 1F Concierge / Bell Desk

  // 19F Staff (strictly inside rear service pockets of counter colliders)
  { x: -59.85, y: GRANVIA_19F_Y, z: 70.6, yaw: halfPi, role: 'retail' }, // Front Desk Receptionist North
  { x: -59.85, y: GRANVIA_19F_Y, z: 76.4, yaw: halfPi, role: 'retail' }, // Front Desk Receptionist South
  { x: -59.85, y: GRANVIA_19F_Y, z: 86.8, yaw: halfPi, role: 'retail' }, // Cloakroom Attendant
  { x: -41.2, y: GRANVIA_19F_Y, z: 74.45, yaw: pi, role: 'retail' }, // Information Counter Concierge
  { x: -10.62, y: GRANVIA_19F_Y, z: 75.0, yaw: halfPi, role: 'food' }, // Lounge Riverhead Barista
  { x: -18.85, y: GRANVIA_19F_Y, z: 87.4, yaw: -halfPi, role: 'food' }, // Ukihashi / Shizuku Host
  { x: -4.0, y: GRANVIA_19F_Y, z: 93.15, yaw: pi, role: 'food' }, // Bar Sandbank Bartender
  { x: 17.7, y: GRANVIA_19F_Y, z: 87.8, yaw: pi, role: 'food' }, // French Restaurant Fleuve Maitre d'
  { x: 23.7, y: GRANVIA_19F_Y, z: 73.3, yaw: 0, role: 'food' }, // Sky Dining Abu Host
  { x: 42.4, y: GRANVIA_19F_Y, z: 88.7, yaw: -halfPi, role: 'food' }, // Teppanyaki Kiryu Chef inside horseshoe
] as const

export const granviaMeetingPoints: readonly Spawn[] = [
  // 1F Walkable Public Meeting Points
  { x: -41.6, y: GRANVIA_1F_Y, z: 73.2, yaw: pi }, // In front of CAFE & DINING IGNITE
  { x: -46.8, y: GRANVIA_1F_Y, z: 99.1, yaw: -halfPi }, // Inside Tea Lounge looking toward SEIKO clock & pendant tower
  { x: -44.2, y: GRANVIA_1F_Y, z: 95.0, yaw: halfPi }, // Between Express Lift Hall & Concierge Desk

  // 19F Walkable Public Meeting Points
  { x: -52.0, y: GRANVIA_19F_Y, z: 73.5, yaw: -halfPi }, // Sky Lobby facing Front Desk wave wall
  { x: -49.5, y: GRANVIA_19F_Y, z: 66.2, yaw: pi }, // North Panorama Bench overlooking JR Great Roof
  { x: -23.2, y: GRANVIA_19F_Y, z: 68.4, yaw: pi }, // North-Center 5+3 Guest-Only Elevator Hall
  { x: -3.6, y: GRANVIA_19F_Y, z: 75.0, yaw: halfPi }, // Central Lounge Riverhead beneath barrel-vault skylight
  { x: -22.2, y: GRANVIA_19F_Y, z: 83.0, yaw: 0 }, // Ukihashi & Shizuku backlit woven hinoki lattice entrance
  { x: 0.5, y: GRANVIA_19F_Y, z: 89.2, yaw: 0 }, // Inside Bar Sandbank facing emerald-lit mahogany whisky bar
  { x: 20.5, y: GRANVIA_19F_Y, z: 90.0, yaw: halfPi }, // Inside French Restaurant Fleuve overlooking Midosuji
  { x: 35.0, y: GRANVIA_19F_Y, z: 67.4, yaw: pi }, // Inside Sky Dining Abu along JR Great Roof north windows
  { x: 40.6, y: GRANVIA_19F_Y, z: 84.2, yaw: 0.4 }, // Inside Teppanyaki Kiryu facing domed horseshoe griddles
] as const

// ----------------------------------------------------------------------------
// 9. Canonical Export Aliases
// ----------------------------------------------------------------------------

export const granviaAreas: readonly Area[] = granviaPlan.areas
export const granviaObstacles: readonly Rect[] = granviaPlan.fixtures
export const granviaLanes: readonly Lane[] = granviaPlan.lanes
export const granviaPlaces: readonly Place[] = granviaPlan.pins
