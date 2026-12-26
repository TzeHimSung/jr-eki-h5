import {
  inRing,
  localPoint,
  type Area,
  type Lane,
  type Place,
  type Point,
  type Ramp,
  type Rect,
  type Spawn,
} from '../../../../core/world.ts'
import { floorplan, wallRuns } from '../../../../kit/floorplan.ts'
import type { SurveySpot } from '../../surveySpots.ts'
import {
  GFO_LEVELS,
  GFO_LIFT_SHAFTS,
  GFO_SLAB_METRICS,
  NORTH_TOWER_C_RING,
  northWing,
} from './gfoCoreLayout.ts'

// ============================================================================
// Phase 5A — InterContinental Hotel Osaka Pure-Node Spatial & Collision Contract
//   - 1F (y = 0, North Building Tower C North End v in [-179, -135], 100% clear
//       of grandLayout.ts 1F rows & interContinentalLift (-6, -160)):
//       * Grand Arrival Lobby: Curved backlit vertical frosted-glass & split-
//         granite screen wall, brushed-gold "I / INTERCONTINENTAL OSAKA" crest,
//         giant glowing oval recessed ceiling coffer, dark emperador marble
//         entrance portal w/ brass-tinted glass doors, bell/concierge desk &
//         recessed staff.
//       * Walk-In STRESSED (ストレス) Patisserie Boutique: Pale bleached amber
//         oak inlay, travertine piers, giant suspended cream-and-bronze lightbox
//         canopies, illuminated multi-tier glass pastry/cake & macaron showcase
//         counter w/ recessed patissiers, intimate lounge tables & east window
//         high-top counter.
//   - 2F (y = 6):
//       * Express Shuttle Portal Surround strictly framing interContinentalLift
//         (-6, -160) in dark marble & brushed bronze, 100% clear of SUNTORY
//         WHISKY HOUSE, KNOWLEDGE CAPITAL, The Lab. & 2F north lane (u = -14).
//   - 20F (y = 76.0, ceilingY = 81.48, style: 'gallery', exact NORTH_TOWER_C_RING):
//       * Unobstructed floor-to-ceiling twilight panoramic windows on all four
//         elevations flanked by vertical ribbed backlit acrylic LED columns.
//       * Sky Lobby "Water & Light": Triple concentric oval recessed glowing
//         ceiling coffers + crystal-rod drum chandelier, cream polished marble
//         floor, cantilevered walnut reception & concierge desk w/ recessed
//         staff, glowing amber backlit display shelving screen, & decorative
//         non-passable 21F-32F Guest-Only Elevator Hall.
//       * 3-60 Lounge (スリーシクスティ): Deep-espresso velvet privacy booths,
//         royal-purple armchairs, organic water-wave carpet inlay, sculptural
//         driftwood floral table & warm amber backlit bottle bar.
//       * NOKA Roast & Grill (ノカ ロースト＆グリル): Open walk-in show kitchen
//         (hearth glow, marble prep island, chef staff), cream marble floor,
//         walnut piers & East twilight dining overlooking HEP FIVE Ferris wheel.
//       * Pierre (ピエール · Michelin 1-Star French): Triple floating metallic
//         ring chandeliers, warm vermilion accent cove, rough-hewn split-limestone
//         piers, sculptural boulder red-maple bonsai centerpiece & curved ivory
//         banquette pods.
//       * adee (アディ · Lounge & Bar): Dual giant circular crushed-ice crystal
//         disk chandeliers, rough-hewn stacked-stone wall, polished black-and-gold
//         marble floor, glowing backlit translucent onyx bar & cocktail lounge.
//
// ZERO Three.js / core/art.ts imports — directly loadable under Node
// `--experimental-strip-types`. Baseline date: 2026-12-15 18:18 JST twilight.
// ============================================================================

export type GfoIcFloorNum = 1 | 2 | 20
export type GfoIcFloorY = 0 | 6 | 76
export type GfoIcFaceDir = '+u' | '-u' | '+v' | '-v'

export type GfoIcBoxUV = {
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
}

export type GfoIcFixtureKind =
  // 1F Grand Arrival Lobby & STRESSED Patisserie
  | 'arrivalCurvedScreen'
  | 'arrivalMarblePortal'
  | 'arrivalBellPodium'
  | 'arrivalConciergeDesk'
  | 'arrivalLuggageTrolley'
  | 'arrivalShuttleSurround'
  | 'stressedTravertinePier'
  | 'stressedBackWall'
  | 'stressedShowcaseCounter'
  | 'stressedSofa'
  | 'stressedCafeTable'
  | 'stressedWindowBar'
  | 'stressedDisplayShelf'
  // 2F Express Shuttle Surround
  | 'shuttle2fSurround'
  | 'shuttle2fDirectoryStele'
  // 20F Sky Lobby Core & 21F-32F Guest Lift Hall
  | 'ic20WindowPier'
  | 'ic20ReceptionDesk'
  | 'ic20AmberDisplayScreen'
  | 'ic20LobbyLoungeSet'
  | 'ic20DirectoryPedestal'
  | 'ic20GuestLiftHall'
  | 'ic20GuestLiftStanchion'
  // 20F 3-60 Lounge
  | 'lounge360BoothWall'
  | 'lounge360PurpleTable'
  | 'lounge360DriftwoodCenter'
  | 'lounge360AmberBar'
  // 20F NOKA Roast & Grill
  | 'nokaShowKitchen'
  | 'nokaHostPodium'
  | 'nokaDiningTable'
  | 'nokaRoundTable'
  // 20F Pierre (Michelin 1-Star French)
  | 'pierrePortalPier'
  | 'pierreVermilionWall'
  | 'pierreMapleBoulder'
  | 'pierreCommunalTable'
  | 'pierreCurvedBanquette'
  | 'pierreHostDesk'
  | 'pierreWindowTable'
  // 20F adee (Lounge & Bar)
  | 'adeeStackedStoneWall'
  | 'adeeOnyxBar'
  | 'adeeCommunalBarTable'
  | 'adeeLoungeCluster'
  | 'adeeHostPodium'

export type GfoIcFixtureSpec = {
  readonly id: string
  readonly floor: GfoIcFloorNum
  readonly y: GfoIcFloorY
  readonly kind: GfoIcFixtureKind
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly yaw: number
  readonly height: number
  readonly front?: GfoIcFaceDir
  readonly variant?: number
  readonly solid?: boolean
}

export type GfoIcStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

export type GfoIcCameraCeiling = {
  readonly id: string
  readonly y: GfoIcFloorY
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly holes: Point[][]
  readonly ramps: readonly Ramp[]
}

// ----------------------------------------------------------------------------
// 1. Canonical Floor Elevations, Ceiling Metrics & Local <-> World Helpers
// ----------------------------------------------------------------------------

export const GFO_IC_1F_Y: GfoIcFloorY = GFO_LEVELS['1F'] // 0
export const GFO_IC_2F_Y: GfoIcFloorY = GFO_LEVELS['2F'] // 6
export const GFO_IC_20F_Y: GfoIcFloorY = GFO_LEVELS.IC20 // 76

export const GFO_IC_1F_CEILING = {
  y: GFO_IC_1F_Y,
  ceilingY: 5.26, // strictly below GFO_SLAB_METRICS['1F'].ceilingY (5.32) & slabBottomY (5.52)
  ceilingTopY: 5.36,
  ovalCofferY: 5.14,
  cameraClear: GFO_SLAB_METRICS['1F'].cameraClear!, // 4.85
  cameraTop: GFO_SLAB_METRICS['1F'].slabTopY!, // 5.92
} as const

export const GFO_IC_2F_CEILING = {
  y: GFO_IC_2F_Y,
  ceilingY: GFO_SLAB_METRICS['2F'].ceilingY!, // 11.45
  surroundTopY: 11.24, // cleanly below 11.45 2F ceiling
} as const

export const GFO_IC_20F_CEILING = {
  y: GFO_IC_20F_Y,
  ceilingY: GFO_SLAB_METRICS.IC20.ceilingY!, // 81.48
  ceilingTopY: 81.56, // cleanly <= slabBottomY 81.58
  outerOvalY: 81.36,
  midOvalY: 81.22,
  innerOvalY: 81.08,
  cameraClear: GFO_SLAB_METRICS.IC20.cameraClear!, // 5.05
  cameraTop: GFO_SLAB_METRICS.IC20.nextY!, // 82
} as const

export const GFO_IC_LIFT = GFO_LIFT_SHAFTS.interContinentalLift

// Protected lift shaft exclusion envelope (with generous clearance around [-7.42, -4.58] x [-161.42, -158.58])
export const GFO_IC_LIFT_HOLE_UV: GfoIcBoxUV = {
  u0: -7.56,
  u1: -4.44,
  v0: -161.56,
  v1: -158.44,
}

// 1F Grand Arrival & STRESSED zone envelope (strictly inside North 1F northEdge & north of v = -135)
export const GFO_IC_1F_ZONE_BOX: GfoIcBoxUV = {
  u0: -26.0,
  u1: 27.2,
  v0: -179.0,
  v1: -138.0,
}

export const GFO_IC_1F_STRESSED_BOX: GfoIcBoxUV = {
  u0: 1.6,
  u1: 26.8,
  v0: -176.4,
  v1: -141.0,
}

export const GFO_IC_1F_ARRIVAL_COURT_BOX: GfoIcBoxUV = {
  u0: -24.5,
  u1: 1.0,
  v0: -177.2,
  v1: -144.0,
}

export const GFO_IC_1F_OVAL_CENTER = { u: -14.2, v: -166.2, rx: 5.6, rz: 2.8 } as const

// 20F Interior Perimeter Inset (strictly 0.40 m inside NORTH_TOWER_C_RING so 0 coplanar with towerCSkyLobby)
export const GFO_IC_20F_INSET_BOX: GfoIcBoxUV = {
  u0: -14.85,
  u1: 28.05,
  v0: -177.45,
  v1: -125.35,
}

// 20F Sky Lobby Signature Triple Concentric Oval Ceiling Center & Radii
// Strictly clear of interContinentalLift (-6, -160) by >= 4.5 m!
export const GFO_IC_20F_OVAL_CENTER = {
  u: -2.2,
  v: -148.5,
  outerRx: 8.2,
  outerRz: 5.2,
  midRx: 5.7,
  midRz: 3.6,
  innerRx: 3.2,
  innerRz: 2.0,
} as const

// 20F Zone Floor-Inlay Rectangles (all strictly disjoint in (u, v) for zero coplanar overlaps!)
export const GFO_IC_20F_ZONES = {
  lounge360Carpet: { u0: -13.6, u1: 5.4, v0: -140.8, v1: -126.8 } as GfoIcBoxUV,
  nokaDiningBorder: { u0: 8.0, u1: 27.4, v0: -153.2, v1: -126.4 } as GfoIcBoxUV,
  pierreFloor: { u0: -14.2, u1: 6.6, v0: -176.8, v1: -164.4 } as GfoIcBoxUV,
  adeeBlackMarble: { u0: 9.0, u1: 27.5, v0: -176.8, v1: -155.6 } as GfoIcBoxUV,
  adeeLoungeRug: { u0: 11.4, u1: 15.8, v0: -163.6, v1: -157.4 } as GfoIcBoxUV,
} as const

export function icNorthToWorld(u: number, v: number): Point {
  return localPoint(northWing.x, northWing.z, northWing.yaw, u, v)
}

export function icRingToWorld(ring: readonly Point[]): Point[] {
  return ring.map(([u, v]) => icNorthToWorld(u, v))
}

export function icBoxToRingUV(b: GfoIcBoxUV, pad = 0): Point[] {
  return [
    [b.u0 - pad, b.v0 - pad],
    [b.u1 + pad, b.v0 - pad],
    [b.u1 + pad, b.v1 + pad],
    [b.u0 - pad, b.v1 + pad],
  ]
}

// ----------------------------------------------------------------------------
// 2. Floorplan Registration: 20F Gallery Slab (Exact NORTH_TOWER_C_RING)
//    & 20F Perimeter Glass Curtain-Wall Colliders (Inset Inside Tower C)
// ----------------------------------------------------------------------------

export const gfoInterContinentalPlan = floorplan()
const n = gfoInterContinentalPlan.at(northWing)
const pi = Math.PI
const halfPi = pi / 2

// Register the walkable 20F Sky Lobby floorplate (style: 'gallery')
n.polygon(GFO_IC_20F_Y, [...NORTH_TOWER_C_RING], 'gallery')

// Continuous perimeter glass boundary colliders along NORTH_TOWER_C_RING so visitors
// can walk right up to the twilight panoramic glass without ever falling off 20F!
wallRuns([...NORTH_TOWER_C_RING], (u, v, yaw, len) => {
  const nx = Math.sin(yaw)
  const nz = Math.cos(yaw)
  const inSign = inRing([...NORTH_TOWER_C_RING], u - nx * 0.4, v - nz * 0.4) ? -1 : 1
  n.block(GFO_IC_20F_Y, u + inSign * nx * 0.16, v + inSign * nz * 0.16, len, 0.28, yaw, 5.4)
})

// ----------------------------------------------------------------------------
// 3. 1F Fixtures: Grand Arrival Lobby & Walk-In STRESSED Patisserie
//    (Strictly clear of interContinentalLift [-7.42,-4.58]x[-161.42,-158.58],
//    landing [-10.22,-7.82]x[-161.20,-158.80] & all grandLayout.ts 1F rows!)
// ----------------------------------------------------------------------------

// Curved backlit frosted-glass & split-granite screen wall segments sweeping
// gracefully along the North-West & North arrival arc (centered near (-14.2, -162.5))
function buildArrivalCurveSegments(): GfoIcFixtureSpec[] {
  const segs: GfoIcFixtureSpec[] = []
  // Smooth 9-segment concave arc wrapping from west-north (-24.0, -168.0) around (-16.0, -176.2) to (-9.6, -176.6)
  const pts: readonly Point[] = [
    [-24.2, -166.8],
    [-23.6, -169.8],
    [-22.3, -172.4],
    [-20.4, -174.4],
    [-18.0, -175.8],
    [-15.3, -176.5],
    [-12.5, -176.7],
    [-9.8, -176.7],
  ]
  for (let i = 0; i < pts.length - 1; i++) {
    const [u0, v0] = pts[i]
    const [u1, v1] = pts[i + 1]
    const len = Math.hypot(u1 - u0, v1 - v0)
    const yaw = Math.atan2(v0 - v1, u1 - u0)
    segs.push({
      id: `ic1f_screen_${i}`,
      floor: 1,
      y: 0,
      kind: 'arrivalCurvedScreen',
      u: (u0 + u1) * 0.5,
      v: (v0 + v1) * 0.5,
      w: len + 0.12,
      d: 0.42,
      yaw,
      height: 5.18,
      variant: i, // variant 4 carries the brushed-gold INTERCONTINENTAL OSAKA crest!
      solid: true,
    })
  }
  // East continuation wing flanking the dark marble entrance portal (-4.6 -> +0.8 at v = -176.7)
  segs.push({
    id: 'ic1f_screen_east',
    floor: 1,
    y: 0,
    kind: 'arrivalCurvedScreen',
    u: -1.9,
    v: -176.7,
    w: 5.2,
    d: 0.42,
    yaw: 0,
    height: 5.18,
    variant: 10,
    solid: true,
  })
  return segs
}

export const gfoIc1fFixtures: readonly GfoIcFixtureSpec[] = [
  ...buildArrivalCurveSegments(),

  // Dark veined brown-black marble entrance portal & brass-tinted glass porte-cochere vestibule
  {
    id: 'ic1f_marble_portal',
    floor: 1,
    y: 0,
    kind: 'arrivalMarblePortal',
    u: -7.1,
    v: -176.6,
    w: 5.0,
    d: 0.96,
    yaw: 0,
    height: 4.95,
    front: '+v',
    solid: true,
  },
  // Matte-charcoal bell podium right beside the dark marble portal (1f_intercontinental_entrance_takeuchi_02.jpg!)
  {
    id: 'ic1f_bell_podium',
    floor: 1,
    y: 0,
    kind: 'arrivalBellPodium',
    u: -10.5,
    v: -174.9,
    w: 0.92,
    d: 0.66,
    yaw: 0.14,
    height: 1.15,
    front: '+v',
    solid: true,
  },

  // 1F Grand Arrival Concierge & Bell Desk on west flank (recessed rear staff pocket u in [-23.7, -22.6]!)
  {
    id: 'ic1f_concierge_desk',
    floor: 1,
    y: 0,
    kind: 'arrivalConciergeDesk',
    u: -22.7,
    v: -160.2,
    w: 2.2,
    d: 6.4,
    yaw: 0,
    height: 1.12,
    front: '+u',
    solid: true,
  },
  // Polished brass luggage trolley parked neatly beside the concierge desk
  {
    id: 'ic1f_luggage_trolley',
    floor: 1,
    y: 0,
    kind: 'arrivalLuggageTrolley',
    u: -22.5,
    v: -155.4,
    w: 1.15,
    d: 0.72,
    yaw: 0.25,
    height: 1.88,
    solid: true,
  },

  // 1F Express Shuttle Marble & Bronze Surround hugging +u, +v, -v flanks of interContinentalLift (-6, -160)
  // Leaves -u door face (u = -7.42) & landing (-9.02, -160) 100% open!
  {
    id: 'ic1f_shuttle_back',
    floor: 1,
    y: 0,
    kind: 'arrivalShuttleSurround',
    u: -3.98,
    v: -160.0,
    w: 0.68,
    d: 3.9,
    yaw: 0,
    height: 5.18,
    front: '+u',
    variant: 0,
    solid: true,
  },
  {
    id: 'ic1f_shuttle_cheek_n',
    floor: 1,
    y: 0,
    kind: 'arrivalShuttleSurround',
    u: -6.0,
    v: -162.08,
    w: 3.4,
    d: 0.66,
    yaw: 0,
    height: 5.18,
    front: '-v',
    variant: 1,
    solid: true,
  },
  {
    id: 'ic1f_shuttle_cheek_s',
    floor: 1,
    y: 0,
    kind: 'arrivalShuttleSurround',
    u: -6.0,
    v: -157.92,
    w: 3.4,
    d: 0.66,
    yaw: 0,
    height: 5.18,
    front: '+v',
    variant: 2,
    solid: true,
  },

  // ---- Walk-In STRESSED (ストレス) Patisserie Boutique (u in [+1.6, +26.8], v in [-176.4, -141.0]) ----
  // Warm horizontally-veined travertine piers framing wide open west & south walk-in portals
  {
    id: 'ic1f_stressed_pier_nw',
    floor: 1,
    y: 0,
    kind: 'stressedTravertinePier',
    u: 2.2,
    v: -169.8,
    w: 1.05,
    d: 1.05,
    yaw: 0,
    height: 5.2,
    variant: 0,
    solid: true,
  },
  {
    id: 'ic1f_stressed_pier_sw',
    floor: 1,
    y: 0,
    kind: 'stressedTravertinePier',
    u: 2.2,
    v: -149.8,
    w: 1.05,
    d: 1.05,
    yaw: 0,
    height: 5.2,
    variant: 1,
    solid: true,
  },
  {
    id: 'ic1f_stressed_pier_se',
    floor: 1,
    y: 0,
    kind: 'stressedTravertinePier',
    u: 21.8,
    v: -149.8,
    w: 1.1,
    d: 1.1,
    yaw: 0,
    height: 5.2,
    variant: 2,
    solid: true,
  },
  {
    id: 'ic1f_stressed_pier_ne',
    floor: 1,
    y: 0,
    kind: 'stressedTravertinePier',
    u: 21.8,
    v: -169.8,
    w: 1.1,
    d: 1.1,
    yaw: 0,
    height: 5.2,
    variant: 3,
    solid: true,
  },
  // Warm travertine north back wall w/ illuminated patisserie gift shelves & STRESSED fascia
  {
    id: 'ic1f_stressed_back_wall',
    floor: 1,
    y: 0,
    kind: 'stressedBackWall',
    u: 14.2,
    v: -175.9,
    w: 23.6,
    d: 0.72,
    yaw: 0,
    height: 5.2,
    front: '+v',
    solid: true,
  },
  // Illuminated multi-tier glass cake, tart & macaron showcase counter
  // Rear patissier service pocket v in [-174.9, -173.4] cleanly recessed inside collider!
  {
    id: 'ic1f_stressed_showcase',
    floor: 1,
    y: 0,
    kind: 'stressedShowcaseCounter',
    u: 12.6,
    v: -172.4,
    w: 13.8,
    d: 3.4,
    yaw: 0,
    height: 1.32,
    front: '+v',
    solid: true,
  },
  // Bronze & glass patisserie gift display étagère flanking east side of showcase
  {
    id: 'ic1f_stressed_shelf',
    floor: 1,
    y: 0,
    kind: 'stressedDisplayShelf',
    u: 22.8,
    v: -173.0,
    w: 1.4,
    d: 0.82,
    yaw: 0,
    height: 2.35,
    front: '+v',
    solid: true,
  },
  // Taupe-linen high-back lounge sofa facing the café tables (exact match to 1f_intercontinental_stressed_01.jpg!)
  {
    id: 'ic1f_stressed_sofa',
    floor: 1,
    y: 0,
    kind: 'stressedSofa',
    u: 10.6,
    v: -165.4,
    w: 5.2,
    d: 1.35,
    yaw: 0,
    height: 1.05,
    front: '+v',
    solid: true,
  },
  // Four intimate dark-walnut café tables w/ grounded dark-wood & taupe armchairs (wide walk-in aisles!)
  {
    id: 'ic1f_stressed_tbl_nw',
    floor: 1,
    y: 0,
    kind: 'stressedCafeTable',
    u: 9.2,
    v: -160.2,
    w: 2.1,
    d: 2.1,
    yaw: 0,
    height: 0.84,
    variant: 0,
    solid: true,
  },
  {
    id: 'ic1f_stressed_tbl_ne',
    floor: 1,
    y: 0,
    kind: 'stressedCafeTable',
    u: 15.4,
    v: -160.2,
    w: 2.1,
    d: 2.1,
    yaw: 0,
    height: 0.84,
    variant: 1,
    solid: true,
  },
  {
    id: 'ic1f_stressed_tbl_sw',
    floor: 1,
    y: 0,
    kind: 'stressedCafeTable',
    u: 9.2,
    v: -154.0,
    w: 2.1,
    d: 2.1,
    yaw: 0,
    height: 0.84,
    variant: 2,
    solid: true,
  },
  {
    id: 'ic1f_stressed_tbl_se',
    floor: 1,
    y: 0,
    kind: 'stressedCafeTable',
    u: 15.4,
    v: -154.0,
    w: 2.1,
    d: 2.1,
    yaw: 0,
    height: 0.84,
    variant: 3,
    solid: true,
  },
  // East window timber high-top counter bar w/ grounded tall stools overlooking outside garden
  {
    id: 'ic1f_stressed_window_bar',
    floor: 1,
    y: 0,
    kind: 'stressedWindowBar',
    u: 24.9,
    v: -159.5,
    w: 1.35,
    d: 14.4,
    yaw: 0,
    height: 1.06,
    front: '-u',
    solid: true,
  },
] as const

// ----------------------------------------------------------------------------
// 4. 2F Fixtures: Express Shuttle Portal Surround
//    Strictly hugs interContinentalLift (-6, -160) & stays 100% clear of
//    SUNTORY WHISKY HOUSE (u >= +3.2), The Lab. (u <= -38) & 2F north lane (u = -14)!
// ----------------------------------------------------------------------------

export const gfoIc2fFixtures: readonly GfoIcFixtureSpec[] = [
  {
    id: 'ic2f_shuttle_back',
    floor: 2,
    y: 6,
    kind: 'shuttle2fSurround',
    u: -4.18,
    v: -160.0,
    w: 0.52,
    d: 3.74,
    yaw: 0,
    height: 5.2,
    front: '+u',
    variant: 0,
    solid: true,
  },
  {
    id: 'ic2f_shuttle_cheek_n',
    floor: 2,
    y: 6,
    kind: 'shuttle2fSurround',
    u: -5.95,
    v: -161.96,
    w: 3.3,
    d: 0.56,
    yaw: 0,
    height: 5.2,
    front: '-v',
    variant: 1,
    solid: true,
  },
  {
    id: 'ic2f_shuttle_cheek_s',
    floor: 2,
    y: 6,
    kind: 'shuttle2fSurround',
    u: -5.95,
    v: -158.04,
    w: 3.3,
    d: 0.56,
    yaw: 0,
    height: 5.2,
    front: '+v',
    variant: 2,
    solid: true,
  },
  // Compact dark-marble & brushed-gold bilingual hotel shuttle directory stele north of cheek
  {
    id: 'ic2f_shuttle_stele',
    floor: 2,
    y: 6,
    kind: 'shuttle2fDirectoryStele',
    u: -7.1,
    v: -162.85,
    w: 0.62,
    d: 0.86,
    yaw: 0,
    height: 2.18,
    front: '-u',
    solid: true,
  },
] as const

// ----------------------------------------------------------------------------
// 5. 20F Fixtures: Sky Lobby "Water & Light", 21F-32F Guest Lift Hall,
//    3-60 Lounge, NOKA Roast & Grill, Pierre (Michelin 1-Star), & adee Bar!
// ----------------------------------------------------------------------------

export const gfoIc20fFixtures: readonly GfoIcFixtureSpec[] = [
  // ---- A. Perimeter Twilight Window Piers (Carrying Vertical Ribbed Backlit Acrylic LED Columns!) ----
  // West twilight piers (overlooking Umeda Sky Building & Grand Green Osaka)
  { id: 'ic20_pier_w1', floor: 20, y: 76, kind: 'ic20WindowPier', u: -14.7, v: -131.0, w: 0.72, d: 1.25, yaw: 0, height: 5.42, front: '+u', variant: 0, solid: true },
  { id: 'ic20_pier_w2', floor: 20, y: 76, kind: 'ic20WindowPier', u: -14.7, v: -140.5, w: 0.72, d: 1.25, yaw: 0, height: 5.42, front: '+u', variant: 0, solid: true },
  { id: 'ic20_pier_w3', floor: 20, y: 76, kind: 'ic20WindowPier', u: -14.7, v: -150.0, w: 0.72, d: 1.25, yaw: 0, height: 5.42, front: '+u', variant: 0, solid: true },
  { id: 'ic20_pier_w4', floor: 20, y: 76, kind: 'ic20WindowPier', u: -14.6, v: -169.5, w: 0.78, d: 1.35, yaw: 0, height: 5.42, front: '+u', variant: 2, solid: true }, // rough split limestone for Pierre
  // South twilight piers (overlooking Knowledge Plaza & JR Osaka Station)
  { id: 'ic20_pier_s1', floor: 20, y: 76, kind: 'ic20WindowPier', u: -8.5, v: -125.4, w: 1.25, d: 0.72, yaw: 0, height: 5.42, front: '-v', variant: 0, solid: true },
  { id: 'ic20_pier_s2', floor: 20, y: 76, kind: 'ic20WindowPier', u: 2.5, v: -125.4, w: 1.25, d: 0.72, yaw: 0, height: 5.42, front: '-v', variant: 0, solid: true },
  { id: 'ic20_pier_s3', floor: 20, y: 76, kind: 'ic20WindowPier', u: 13.5, v: -125.4, w: 1.25, d: 0.72, yaw: 0, height: 5.42, front: '-v', variant: 1, solid: true }, // walnut for NOKA
  { id: 'ic20_pier_s4', floor: 20, y: 76, kind: 'ic20WindowPier', u: 22.8, v: -125.4, w: 1.25, d: 0.72, yaw: 0, height: 5.42, front: '-v', variant: 1, solid: true },
  // East twilight piers (overlooking HEP FIVE Ferris Wheel & Umeda East)
  { id: 'ic20_pier_e1', floor: 20, y: 76, kind: 'ic20WindowPier', u: 27.95, v: -131.8, w: 0.72, d: 1.25, yaw: 0, height: 5.42, front: '-u', variant: 1, solid: true }, // walnut for NOKA
  { id: 'ic20_pier_e2', floor: 20, y: 76, kind: 'ic20WindowPier', u: 27.95, v: -141.5, w: 0.72, d: 1.25, yaw: 0, height: 5.42, front: '-u', variant: 1, solid: true },
  { id: 'ic20_pier_e3', floor: 20, y: 76, kind: 'ic20WindowPier', u: 27.95, v: -151.2, w: 0.72, d: 1.25, yaw: 0, height: 5.42, front: '-u', variant: 1, solid: true },
  { id: 'ic20_pier_e4', floor: 20, y: 76, kind: 'ic20WindowPier', u: 27.95, v: -162.8, w: 0.78, d: 1.35, yaw: 0, height: 5.42, front: '-u', variant: 2, solid: true }, // rough stone for adee
  { id: 'ic20_pier_e5', floor: 20, y: 76, kind: 'ic20WindowPier', u: 27.95, v: -172.4, w: 0.78, d: 1.35, yaw: 0, height: 5.42, front: '-u', variant: 2, solid: true },
  // North twilight piers (overlooking Yodo River & Northern Osaka)
  { id: 'ic20_pier_n1', floor: 20, y: 76, kind: 'ic20WindowPier', u: -7.0, v: -177.35, w: 1.35, d: 0.78, yaw: 0, height: 5.42, front: '+v', variant: 2, solid: true }, // rough split limestone for Pierre
  { id: 'ic20_pier_n2', floor: 20, y: 76, kind: 'ic20WindowPier', u: 2.5, v: -177.35, w: 1.35, d: 0.78, yaw: 0, height: 5.42, front: '+v', variant: 2, solid: true },
  { id: 'ic20_pier_n3', floor: 20, y: 76, kind: 'ic20WindowPier', u: 14.5, v: -177.35, w: 1.35, d: 0.78, yaw: 0, height: 5.42, front: '+v', variant: 2, solid: true }, // rough stone for adee
  { id: 'ic20_pier_n4', floor: 20, y: 76, kind: 'ic20WindowPier', u: 23.0, v: -177.35, w: 1.35, d: 0.78, yaw: 0, height: 5.42, front: '+v', variant: 2, solid: true },

  // ---- B. 20F Sky Lobby Core ("Water & Light") & Decorative 21F-32F Guest-Only Lift Hall ----
  // Cantilevered dark-walnut Reception & Concierge Desk along west twilight glass
  // Rear staff pocket u in [-12.9, -11.3] cleanly recessed inside collider!
  {
    id: 'ic20_reception_desk',
    floor: 20,
    y: 76,
    kind: 'ic20ReceptionDesk',
    u: -11.6,
    v: -148.5,
    w: 3.1,
    d: 8.6,
    yaw: 0,
    height: 1.12,
    front: '+u',
    solid: true,
  },
  // Iconic glowing amber backlit display shelving screen (20f_intercontinental_skylobby_lpa_01.jpg!)
  {
    id: 'ic20_amber_screen',
    floor: 20,
    y: 76,
    kind: 'ic20AmberDisplayScreen',
    u: -4.4,
    v: -142.2,
    w: 3.6,
    d: 0.64,
    yaw: 0,
    height: 2.68,
    front: '-v',
    solid: true,
  },
  // Sky Lobby waiting lounge sofa & striped-chair vignette south of reception
  {
    id: 'ic20_lobby_lounge',
    floor: 20,
    y: 76,
    kind: 'ic20LobbyLoungeSet',
    u: -11.4,
    v: -142.4,
    w: 3.2,
    d: 2.2,
    yaw: 0,
    height: 0.88,
    front: '+u',
    solid: true,
  },
  // Sleek 20F Sky Lobby bilingual directory pedestal flanking Express Shuttle landing (-9.02, -160)
  {
    id: 'ic20_directory',
    floor: 20,
    y: 76,
    kind: 'ic20DirectoryPedestal',
    u: -12.6,
    v: -156.2,
    w: 0.72,
    d: 0.96,
    yaw: 0.35,
    height: 2.15,
    front: '+u',
    solid: true,
  },
  // Decorative Non-Passable 21F-32F Guest-Only Elevator Hall (east of interContinentalLift!)
  // Encloses 4 recessed brushed-bronze guest elevator portals facing +v south into the oval Sky Lobby
  {
    id: 'ic20_guest_lift_hall',
    floor: 20,
    y: 76,
    kind: 'ic20GuestLiftHall',
    u: 1.1,
    v: -160.0,
    w: 10.6,
    d: 4.8,
    yaw: 0,
    height: 5.42,
    front: '+v',
    solid: true,
  },
  // Keycard reader posts & velvet-rope bronze stanchions guarding 21F-32F Guest Elevators
  {
    id: 'ic20_guest_lift_stanchion',
    floor: 20,
    y: 76,
    kind: 'ic20GuestLiftStanchion',
    u: 1.1,
    v: -156.8,
    w: 9.8,
    d: 0.56,
    yaw: 0,
    height: 1.18,
    front: '+v',
    solid: true,
  },

  // ---- C. 3-60 Lounge (スリーシクスティ — SW Twilight Panorama u in [-14.0, +6.0], v in [-141.0, -126.0]) ----
  // 3 Deep-Espresso High-Back Velvet Privacy Booth Banquettes along West inner curve
  {
    id: 'ic20_360_booth_n',
    floor: 20,
    y: 76,
    kind: 'lounge360BoothWall',
    u: -12.4,
    v: -137.4,
    w: 2.1,
    d: 2.8,
    yaw: 0,
    height: 1.92,
    front: '+u',
    variant: 0,
    solid: true,
  },
  {
    id: 'ic20_360_booth_c',
    floor: 20,
    y: 76,
    kind: 'lounge360BoothWall',
    u: -12.4,
    v: -134.0,
    w: 2.1,
    d: 2.8,
    yaw: 0,
    height: 1.92,
    front: '+u',
    variant: 1,
    solid: true,
  },
  {
    id: 'ic20_360_booth_s',
    floor: 20,
    y: 76,
    kind: 'lounge360BoothWall',
    u: -12.4,
    v: -130.6,
    w: 2.1,
    d: 2.8,
    yaw: 0,
    height: 1.92,
    front: '+u',
    variant: 2,
    solid: true,
  },
  // Royal-purple velvet armchairs around square dark-walnut lounge tables (20f_intercontinental_lounge_360_01.jpg!)
  {
    id: 'ic20_360_tbl_nw',
    floor: 20,
    y: 76,
    kind: 'lounge360PurpleTable',
    u: -7.8,
    v: -136.6,
    w: 2.4,
    d: 2.2,
    yaw: 0,
    height: 0.84,
    variant: 0,
    solid: true,
  },
  {
    id: 'ic20_360_tbl_sw',
    floor: 20,
    y: 76,
    kind: 'lounge360PurpleTable',
    u: -7.8,
    v: -130.2,
    w: 2.4,
    d: 2.2,
    yaw: 0,
    height: 0.84,
    variant: 1,
    solid: true,
  },
  {
    id: 'ic20_360_tbl_se',
    floor: 20,
    y: 76,
    kind: 'lounge360PurpleTable',
    u: -1.4,
    v: -129.6,
    w: 2.4,
    d: 2.2,
    yaw: 0,
    height: 0.84,
    variant: 2,
    solid: true,
  },
  // Sculptural live-edge driftwood glass centerpiece table w/ tall purple orchid arrangement
  {
    id: 'ic20_360_driftwood',
    floor: 20,
    y: 76,
    kind: 'lounge360DriftwoodCenter',
    u: -2.4,
    v: -135.4,
    w: 2.4,
    d: 1.65,
    yaw: 0.12,
    height: 1.65,
    solid: true,
  },
  // Warm glowing golden-amber backlit bottle screen & veined marble bar counter
  // Rear barista pocket u in [+4.4, +5.6] cleanly recessed inside collider!
  {
    id: 'ic20_360_bar',
    floor: 20,
    y: 76,
    kind: 'lounge360AmberBar',
    u: 4.1,
    v: -135.2,
    w: 3.1,
    d: 7.4,
    yaw: 0,
    height: 4.85,
    front: '-u',
    solid: true,
  },

  // ---- D. NOKA Roast & Grill (ノカ ロースト＆グリル — SE Twilight Panorama overlooking HEP FIVE!) ----
  // Walk-In Open Show Kitchen (hearth glow, smoked-stone hood, marble prep island & 2 recessed chefs!)
  {
    id: 'ic20_noka_kitchen',
    floor: 20,
    y: 76,
    kind: 'nokaShowKitchen',
    u: 12.6,
    v: -146.8,
    w: 6.4,
    d: 9.2,
    yaw: 0,
    height: 4.8,
    front: '+u',
    solid: true,
  },
  // NOKA Host & Maitre d' Podium flanking West entry (recessed host inside u in [9.1, 10.0]!)
  {
    id: 'ic20_noka_host',
    floor: 20,
    y: 76,
    kind: 'nokaHostPodium',
    u: 9.3,
    v: -137.4,
    w: 1.85,
    d: 2.3,
    yaw: 0,
    height: 1.14,
    front: '-u',
    solid: true,
  },
  // Six Grounded Walnut Square & Round Dining Table Sets Along East & South Twilight Panorama
  { id: 'ic20_noka_tbl_ne', floor: 20, y: 76, kind: 'nokaDiningTable', u: 24.4, v: -148.8, w: 2.3, d: 2.3, yaw: 0, height: 0.84, variant: 0, solid: true },
  { id: 'ic20_noka_tbl_ce', floor: 20, y: 76, kind: 'nokaDiningTable', u: 24.4, v: -142.2, w: 2.3, d: 2.3, yaw: 0, height: 0.84, variant: 1, solid: true },
  { id: 'ic20_noka_tbl_se', floor: 20, y: 76, kind: 'nokaDiningTable', u: 24.4, v: -135.4, w: 2.3, d: 2.3, yaw: 0, height: 0.84, variant: 2, solid: true },
  { id: 'ic20_noka_round_n', floor: 20, y: 76, kind: 'nokaRoundTable', u: 19.6, v: -145.6, w: 2.5, d: 2.5, yaw: 0, height: 0.84, variant: 0, solid: true },
  { id: 'ic20_noka_round_s', floor: 20, y: 76, kind: 'nokaRoundTable', u: 19.4, v: -131.6, w: 2.5, d: 2.5, yaw: 0, height: 0.84, variant: 1, solid: true },
  { id: 'ic20_noka_tbl_sw', floor: 20, y: 76, kind: 'nokaDiningTable', u: 13.6, v: -130.0, w: 2.3, d: 2.3, yaw: 0, height: 0.84, variant: 3, solid: true },

  // ---- E. Pierre (ピエール · Michelin 1-Star French — NW Twilight Panorama u in [-14.2, +6.6], v in [-176.8, -164.4]) ----
  // Split-limestone portal pier flanking wide walk-in entrance (u in [-13.6, -9.2] wide open!)
  {
    id: 'ic20_pierre_portal_e',
    floor: 20,
    y: 76,
    kind: 'pierrePortalPier',
    u: -5.2,
    v: -164.6,
    w: 2.4,
    d: 0.82,
    yaw: 0,
    height: 5.38,
    front: '+v',
    solid: true,
  },
  // Maitre d' Reception Desk inside Pierre entry (recessed host inside v in [-166.2, -165.4]!)
  {
    id: 'ic20_pierre_host',
    floor: 20,
    y: 76,
    kind: 'pierreHostDesk',
    u: -7.7,
    v: -165.7,
    w: 2.1,
    d: 1.65,
    yaw: 0,
    height: 1.12,
    front: '+v',
    solid: true,
  },
  // Dramatic dark-walnut east feature wall w/ warm VERMILION-CRIMSON recessed light cove (skylobby_lpa_04.jpg!)
  {
    id: 'ic20_pierre_vermilion_wall',
    floor: 20,
    y: 76,
    kind: 'pierreVermilionWall',
    u: 6.3,
    v: -170.8,
    w: 0.78,
    d: 11.4,
    yaw: 0,
    height: 5.38,
    front: '-u',
    solid: true,
  },
  // Sculptural natural dark boulder & delicate red-maple bonsai centerpiece (skylobby_lpa_04.jpg & pierre_dining_02.jpg!)
  {
    id: 'ic20_pierre_maple_boulder',
    floor: 20,
    y: 76,
    kind: 'pierreMapleBoulder',
    u: -11.4,
    v: -173.4,
    w: 2.2,
    d: 1.85,
    yaw: 0.28,
    height: 3.1,
    solid: true,
  },
  // Live-edge walnut communal chef's table extending east from the maple boulder along North panorama
  {
    id: 'ic20_pierre_communal',
    floor: 20,
    y: 76,
    kind: 'pierreCommunalTable',
    u: -6.4,
    v: -174.0,
    w: 5.6,
    d: 2.1,
    yaw: 0,
    height: 0.84,
    solid: true,
  },
  // Intimate twilight window fine-dining table for two (pierre_dining_02.jpg!)
  {
    id: 'ic20_pierre_win_tbl',
    floor: 20,
    y: 76,
    kind: 'pierreWindowTable',
    u: 1.2,
    v: -174.4,
    w: 2.2,
    d: 1.9,
    yaw: 0,
    height: 0.84,
    solid: true,
  },
  // Two iconic curved ivory-cream wrap-around banquette pods w/ dark walnut round tables under triple ring chandeliers
  {
    id: 'ic20_pierre_banq_w',
    floor: 20,
    y: 76,
    kind: 'pierreCurvedBanquette',
    u: -3.0,
    v: -168.0,
    w: 3.4,
    d: 2.7,
    yaw: 0,
    height: 1.24,
    front: '-v',
    variant: 0,
    solid: true,
  },
  {
    id: 'ic20_pierre_banq_e',
    floor: 20,
    y: 76,
    kind: 'pierreCurvedBanquette',
    u: 2.2,
    v: -168.0,
    w: 3.4,
    d: 2.7,
    yaw: 0,
    height: 1.24,
    front: '-v',
    variant: 1,
    solid: true,
  },

  // ---- F. adee (アディ · Lounge & Bar — NE Twilight Panorama u in [+9.0, +27.5], v in [-176.8, -155.6]) ----
  // Rough-hewn stacked-stone architectural wall w/ recessed square shadow niches (skylobby_lpa_03.jpg!)
  {
    id: 'ic20_adee_stone_wall',
    floor: 20,
    y: 76,
    kind: 'adeeStackedStoneWall',
    u: 9.35,
    v: -170.6,
    w: 0.86,
    d: 11.4,
    yaw: 0,
    height: 5.38,
    front: '+u',
    solid: true,
  },
  // adee Welcome Host Podium flanking South-West bar portal (recessed host inside u in [9.5, 10.3]!)
  {
    id: 'ic20_adee_host',
    floor: 20,
    y: 76,
    kind: 'adeeHostPodium',
    u: 9.9,
    v: -163.2,
    w: 1.5,
    d: 1.8,
    yaw: 0,
    height: 1.14,
    front: '+u',
    solid: true,
  },
  // Glowing Backlit Translucent Onyx Bar Counter & Illuminated Back-Bar Bottle Wall
  // Rear bartender pocket u in [+23.8, +25.4] cleanly recessed inside collider!
  {
    id: 'ic20_adee_onyx_bar',
    floor: 20,
    y: 76,
    kind: 'adeeOnyxBar',
    u: 23.6,
    v: -168.2,
    w: 4.8,
    d: 12.2,
    yaw: 0,
    height: 4.9,
    front: '-u',
    solid: true,
  },
  // Long high-top veined-marble communal bar table w/ backlit floor runner & grounded stools
  {
    id: 'ic20_adee_communal_bar',
    floor: 20,
    y: 76,
    kind: 'adeeCommunalBarTable',
    u: 17.5,
    v: -168.8,
    w: 2.3,
    d: 7.4,
    yaw: 0,
    height: 1.06,
    solid: true,
  },
  // Low matte-black leather cocktail lounge clusters over black-and-gold marble & dark velvet rug
  {
    id: 'ic20_adee_lounge_w',
    floor: 20,
    y: 76,
    kind: 'adeeLoungeCluster',
    u: 13.4,
    v: -160.2,
    w: 3.1,
    d: 2.8,
    yaw: 0.15,
    height: 0.84,
    variant: 0,
    solid: true,
  },
  {
    id: 'ic20_adee_lounge_n',
    floor: 20,
    y: 76,
    kind: 'adeeLoungeCluster',
    u: 12.8,
    v: -172.0,
    w: 3.0,
    d: 2.7,
    yaw: -0.18,
    height: 0.84,
    variant: 1,
    solid: true,
  },
  {
    id: 'ic20_adee_lounge_e',
    floor: 20,
    y: 76,
    kind: 'adeeLoungeCluster',
    u: 18.8,
    v: -159.4,
    w: 3.0,
    d: 2.7,
    yaw: 0.22,
    height: 0.84,
    variant: 2,
    solid: true,
  },
] as const

export const gfoInterContinentalFixtures: readonly GfoIcFixtureSpec[] = [
  ...gfoIc1fFixtures,
  ...gfoIc2fFixtures,
  ...gfoIc20fFixtures,
]

// Register every solid fixture collider on gfoInterContinentalPlan
for (const fx of gfoInterContinentalFixtures) {
  if (fx.solid === false) continue
  n.block(fx.y, fx.u, fx.v, fx.w, fx.d, fx.yaw, fx.height)
}

// ----------------------------------------------------------------------------
// 6. Seven Trilingual Searchable Landmark Pins (ZERO CJK in English Copy!)
// ----------------------------------------------------------------------------

n.pin(
  GFO_IC_1F_Y,
  -14.2,
  -164.5,
  'gfoInterCon1fLobby',
  'mall',
  '大阪洲际酒店 1F 迎宾大堂（Grand Arrival Lobby）',
  'InterContinental Osaka 1F · Grand Arrival Lobby',
  'インターコンチネンタルホテル大阪 1F グランドアライバルロビー',
  'Grand Front 大阪北馆塔楼 C 北端的奢华酒店迎宾大堂，以弧形背光磨砂玻璃石材屏风墙、拉丝金洲际徽标、巨型椭圆发光天窗穹顶与深色大理石门廊迎接宾客，设有直达 20F 空中大堂的高速电梯。',
  'Ground-floor grand arrival lobby of InterContinental Hotel Osaka at the north end of Grand Front Tower C, featuring a sweeping curved backlit frosted-glass screen wall, brushed-gold crest, giant glowing oval ceiling coffer, dark marble portal, concierge desk, and express shuttle to the 20F Sky Lobby.',
)

n.pin(
  GFO_IC_1F_Y,
  12.6,
  -168.4,
  'gfoInterCon1fStressed',
  'mall',
  '大阪洲际酒店 1F STRESSED 精品法式甜品咖啡屋',
  'InterContinental Osaka 1F · STRESSED Patisserie',
  'インターコンチネンタルホテル大阪 1F パティスリー ストレス (STRESSED)',
  '毗邻洲际酒店一层迎宾大堂的开放式精品甜品与咖啡沙龙，浅色白橡木地板搭配暖洞石廊柱与巨型悬浮奶油青铜光箱吊灯，玻璃甜品柜陈列当日手作法式蛋糕、马卡龙与烘焙点心。',
  'Walk-in luxury patisserie and cafe beside the 1F arrival lobby of InterContinental Osaka, pairing pale bleached oak floors, warm travertine piers, and oversized cream-and-bronze lightbox canopies with an illuminated glass cake and macaron showcase.',
)

n.pin(
  GFO_IC_20F_Y,
  -4.8,
  -153.5,
  'gfoInterCon20fLobby',
  'view',
  '大阪洲际酒店 20F 空中大堂「水与光」（Sky Lobby）',
  'InterContinental Osaka 20F · Sky Lobby Water and Light',
  'インターコンチネンタルホテル大阪 20F スカイロビー',
  '海拔 76 米的「水与光」高空接待大堂，头顶三层同心椭圆发光吊顶与垂挂水晶柱吊灯，地面铺设温润奶油抛光大理石，配以悬挑胡桃木前台、发光琥珀陈列屏风、21F–32F 客室专用电梯厅及四面落地暮色全景玻璃窗。',
  'Elevated 20F Water and Light sky lobby 76 meters above Umeda, crowned by triple concentric oval recessed glowing ceiling coffers and a crystal-rod drum chandelier over cream marble floors, cantilevered walnut reception, glowing amber shelving screen, 21F-32F guest elevator hall, and floor-to-ceiling twilight skyline windows.',
)

n.pin(
  GFO_IC_20F_Y,
  -4.6,
  -134.8,
  'gfoInterCon20f360',
  'mall',
  '大阪洲际酒店 20F 3-60 大堂酒廊（スリーシクスティ）',
  'InterContinental Osaka 20F · Lounge 3-60',
  'インターコンチネンタルホテル大阪 20F ラウンジ 3-60（スリーシクスティ）',
  '位于 20 层南西侧全景窗畔的优雅大堂酒廊，以深浓缩咖啡色高背丝绒卡座、皇家紫扶手椅、水波纹地毯、流木玻璃花艺中心台与暖琥珀背光酒架吧台营造惬意高空下午茶与鸡尾酒时光。',
  'Panoramic southwest sky lounge on 20F styled with deep-espresso high-back velvet privacy booths, royal-purple armchairs, water-wave patterned carpet, a sculptural driftwood floral centerpiece, and a glowing amber backlit bar.',
)

n.pin(
  GFO_IC_20F_Y,
  18.8,
  -139.2,
  'gfoInterCon20fNoka',
  'mall',
  '大阪洲际酒店 20F NOKA Roast & Grill 全日制餐厅',
  'InterContinental Osaka 20F · NOKA Roast & Grill',
  'インターコンチネンタルホテル大阪 20F ノカ ロースト＆グリル (NOKA)',
  '坐拥东侧梅田夜景与 HEP FIVE 红色摩天轮全景的开放式厨房餐厅，中央设有暖光炭火烤炉与大理石料理台，搭配深胡桃木窗柱与奶油大理石地面，呈献现烤佳肴与精致早晚自助。',
  'All-day sky dining restaurant on 20F featuring an open walk-in show kitchen with a glowing roast hearth and marble prep island, dark walnut window piers, cream marble floors, and sweeping east twilight vistas toward the HEP FIVE Ferris wheel.',
)

n.pin(
  GFO_IC_20F_Y,
  -3.8,
  -172.0,
  'gfoInterCon20fPierre',
  'mall',
  '大阪洲际酒店 20F Pierre 米其林一星法式餐厅（ピエール）',
  'InterContinental Osaka 20F · Pierre French Fine Dining',
  'インターコンチネンタルホテル大阪 20F フレンチレストラン ピエール (Pierre)',
  '大阪洲际酒店标志性米其林一星当代法式餐厅，三层悬浮金属光环吊灯与暖朱红壁龛光槽交相辉映，粗凿石灰岩立柱、自然巨石红枫盆景与弧形象牙白包厢卡座直面北西暮色天际线。',
  'Signature Michelin one-star French restaurant on 20F distinguished by triple floating metallic ring chandeliers, a warm vermilion accent light cove, rough-hewn split-limestone piers, a sculptural boulder red-maple bonsai centerpiece, and curved ivory banquette seating.',
)

n.pin(
  GFO_IC_20F_Y,
  15.6,
  -165.4,
  'gfoInterCon20fAdee',
  'mall',
  '大阪洲际酒店 20F adee 星空酒吧酒廊（アディ）',
  'InterContinental Osaka 20F · adee Lounge & Bar',
  'インターコンチネンタルホテル大阪 20F バー アディ (adee)',
  '极具戏剧光影张力的 20 层高空酒吧，双巨型圆形碎冰水晶盘吊灯悬于黑金纹大理石地面之上，搭配粗凿叠石墙、通体发光透光玉石吧台与深黑皮革低矮酒廊沙发，尽揽北东大阪璀璨夜色。',
  'Dramatic 20F sky bar and lounge crowned by dual giant circular crushed-ice crystal disk chandeliers over polished black-and-gold veined marble floors, rough-hewn stacked-stone walls, a glowing backlit translucent onyx bar counter, and low black-leather cocktail seating.',
)

// ----------------------------------------------------------------------------
// 7. Pedestrian Circulation Lanes (100% Clear of Lift Shaft & All Fixtures!)
// ----------------------------------------------------------------------------

// 1F Lanes (connecting seamlessly to grandLayout.ts 1F north lane ending at v = -132!)
n.lane(GFO_IC_1F_Y, -13.0, -134.0, -13.0, -172.0, 9) // Grand Arrival Lobby approach & oval court
n.lane(GFO_IC_1F_Y, -18.5, -160.0, -9.2, -160.0, 4) // Concierge Desk <-> 1F Express Shuttle Landing
n.lane(GFO_IC_1F_Y, -12.0, -145.5, 18.0, -145.5, 6) // Arrival Lobby <-> STRESSED South Boulevard
n.lane(GFO_IC_1F_Y, 5.5, -168.4, 20.5, -168.4, 5) // STRESSED Pastry Showcase Promenade
n.lane(GFO_IC_1F_Y, 20.4, -168.4, 20.4, -146.0, 5) // STRESSED East Window Café Aisle

// 2F Lane (linking grandLayout.ts 2F north lane u = -14 cleanly to Express Shuttle Landing -9.02, -160!)
n.lane(GFO_IC_2F_Y, -14.0, -160.0, -9.2, -160.0, 3)

// 20F Sky Lobby Grand Circulation Network (connecting Lift Landing & All 4 Venues!)
n.lane(GFO_IC_20F_Y, -9.2, -162.5, -9.2, -153.5, 4) // Express Shuttle Landing Apron (-9.02, -160)
n.lane(GFO_IC_20F_Y, -8.5, -154.0, 7.6, -154.0, 8) // Grand Sky Lobby North Promenade past 21F-32F Guest Lifts
n.lane(GFO_IC_20F_Y, -7.8, -148.5, 7.6, -148.5, 7) // Central Triple-Oval Sky Lobby Core (Reception <-> NOKA)
n.lane(GFO_IC_20F_Y, 7.6, -165.0, 7.6, -128.0, 10) // Grand East-Central Gallery Spine (adee <-> NOKA <-> 3-60)
n.lane(GFO_IC_20F_Y, -10.5, -140.0, 1.5, -140.0, 5) // 3-60 Lounge North Entry Promenade
n.lane(GFO_IC_20F_Y, -4.8, -140.0, -4.8, -127.6, 4) // 3-60 Lounge Interior Aisle toward South Panorama
n.lane(GFO_IC_20F_Y, 17.5, -153.0, 17.5, -128.0, 7) // NOKA Roast & Grill Panoramic Dining Promenade
n.lane(GFO_IC_20F_Y, -11.2, -164.0, -11.2, -170.8, 4) // Pierre Grand Walk-In Entry Threshold
n.lane(GFO_IC_20F_Y, -10.8, -171.2, 4.5, -171.2, 6) // Pierre Salon Spine beneath Triple Ring Chandeliers
n.lane(GFO_IC_20F_Y, 8.2, -160.2, 19.6, -160.2, 5) // adee Entrance & Low Lounge Promenade
n.lane(GFO_IC_20F_Y, 19.8, -174.0, 19.8, -158.0, 6) // adee Backlit Onyx Bar Promenade

// ----------------------------------------------------------------------------
// 8. Recessed Behind-Counter Staff (Strictly Inside Fixture Colliders ->
//    0 Waist Clipping!) & Scenic Walkable Meeting Points
// ----------------------------------------------------------------------------

function spawnAt(y: GfoIcFloorY, u: number, v: number, localYaw: number): Spawn {
  const [x, z] = icNorthToWorld(u, v)
  return { x, y, z, yaw: northWing.yaw + localYaw }
}

export const gfoInterContinentalStaff: readonly GfoIcStaffSpec[] = [
  // 1F Grand Arrival Concierge (recessed inside ic1f_concierge_desk [-23.8,-21.6]x[-163.4,-157.0])
  { ...spawnAt(0, -23.1, -160.2, halfPi), role: 'retail' },
  // 1F STRESSED Patissiers (recessed inside ic1f_stressed_showcase [5.7,19.5]x[-174.1,-170.7])
  { ...spawnAt(0, 10.2, -173.3, 0), role: 'food' },
  { ...spawnAt(0, 15.0, -173.3, 0), role: 'food' },
  // 20F Sky Lobby Receptionists (recessed inside ic20_reception_desk [-13.15,-10.05]x[-152.8,-144.2])
  { ...spawnAt(76, -12.15, -150.4, halfPi), role: 'retail' },
  { ...spawnAt(76, -12.15, -146.6, halfPi), role: 'retail' },
  // 20F 3-60 Lounge Barista (recessed inside ic20_360_bar [2.55,5.65]x[-138.9,-131.5])
  { ...spawnAt(76, 4.75, -135.2, -halfPi), role: 'food' },
  // 20F NOKA Roast & Grill Open Kitchen Chefs (recessed inside ic20_noka_kitchen [9.4,15.8]x[-151.4,-142.2])
  { ...spawnAt(76, 12.2, -148.6, halfPi), role: 'food' },
  { ...spawnAt(76, 12.2, -145.0, halfPi), role: 'food' },
  // 20F NOKA Host (recessed inside ic20_noka_host [8.38,10.22]x[-138.55,-136.25])
  { ...spawnAt(76, 9.55, -137.4, -halfPi), role: 'food' },
  // 20F Pierre Maitre d' (recessed inside ic20_pierre_host [-8.75,-6.65]x[-166.52,-164.88])
  { ...spawnAt(76, -7.7, -165.95, 0), role: 'food' },
  // 20F adee Bartenders (recessed inside ic20_adee_onyx_bar [21.2,26.0]x[-174.3,-162.1])
  { ...spawnAt(76, 24.4, -170.6, -halfPi), role: 'food' },
  { ...spawnAt(76, 24.4, -165.8, -halfPi), role: 'food' },
] as const

export const gfoInterContinentalMeetingPoints: readonly Spawn[] = [
  spawnAt(0, -14.2, -164.5, pi), // 1F Grand Arrival Lobby beneath giant glowing oval coffer
  spawnAt(0, 12.6, -168.4, pi), // 1F STRESSED Patisserie glass pastry showcase
  spawnAt(6, -11.4, -160.0, halfPi), // 2F Express Shuttle Portal Surround
  spawnAt(76, -2.2, -148.5, -halfPi), // 20F Sky Lobby beneath triple concentric oval ceiling
  spawnAt(76, -10.4, -159.5, -halfPi), // 20F Express Shuttle Landing & West Twilight Panorama
  spawnAt(76, -4.6, -134.8, -0.6), // 20F 3-60 Lounge royal-purple seating & driftwood centerpiece
  spawnAt(76, 17.6, -145.8, halfPi), // 20F NOKA Roast & Grill open kitchen & HEP FIVE panorama
  spawnAt(76, -4.4, -171.0, halfPi), // 20F Pierre beneath triple floating metallic ring chandeliers
  spawnAt(76, 15.6, -165.4, halfPi), // 20F adee beneath giant crushed-ice crystal disk chandeliers
] as const

// ----------------------------------------------------------------------------
// 9. Camera Ceilings (20F Sky Lobby + 1F Local InterContinental Arrival Ceiling)
// ----------------------------------------------------------------------------

const IC_20F_WORLD_OUTLINE: Point[] = icRingToWorld(NORTH_TOWER_C_RING)
const IC_1F_WORLD_OUTLINE: Point[] = icRingToWorld(icBoxToRingUV(GFO_IC_1F_ZONE_BOX))

export const gfoInterContinentalCameraCeilings: readonly GfoIcCameraCeiling[] = [
  {
    id: 'gfoInterContinental20fCeiling',
    y: GFO_IC_20F_Y,
    clear: GFO_IC_20F_CEILING.cameraClear, // 5.05
    top: GFO_IC_20F_CEILING.cameraTop, // 82
    outline: IC_20F_WORLD_OUTLINE,
    holes: [],
    ramps: [],
  },
  {
    id: 'gfoInterContinental1fCeiling',
    y: GFO_IC_1F_Y,
    clear: GFO_IC_1F_CEILING.cameraClear, // 4.85
    top: GFO_IC_1F_CEILING.cameraTop, // 5.92
    outline: IC_1F_WORLD_OUTLINE,
    holes: [],
    ramps: [],
  },
] as const

// ----------------------------------------------------------------------------
// 10. Ten Curated 4K Survey Spots (Ready for Integrator -> surveySpots.ts)
// ----------------------------------------------------------------------------

function spotAt(
  name: string,
  y: GfoIcFloorY,
  u: number,
  v: number,
  tu: number,
  tv: number,
  pitch: number,
  d: number,
): SurveySpot {
  const [x, z] = icNorthToWorld(u, v)
  const [tx, tz] = icNorthToWorld(tu, tv)
  return [name, Number(x.toFixed(2)), y, Number(z.toFixed(2)), Number(tx.toFixed(2)), Number(tz.toFixed(2)), pitch, d]
}

export const gfoInterContinentalSurveySpots: readonly SurveySpot[] = [
  // 1. 1F Grand Arrival Lobby (curved backlit frosted-glass screen, gold crest, giant glowing oval ceiling & dark marble portal)
  spotAt('gfo-ic-1f-arrival', 0, -13.6, -153.5, -13.8, -176.2, 0.04, 3.2),
  // 2. 1F STRESSED Patisserie (pale bleached oak floor, travertine piers, giant cream-bronze lightboxes & glass pastry showcase)
  spotAt('gfo-ic-1f-stressed', 0, 11.2, -157.0, 12.8, -173.5, 0.02, 3.0),
  // 3. 2F Express Shuttle Portal Surround (dark marble & brushed bronze framing interContinentalLift)
  spotAt('gfo-ic-2f-shuttle', 6, -12.2, -157.2, -6.0, -160.2, 0.01, 2.8),
  // 4. 20F Sky Lobby Core "Water & Light" (triple concentric oval recessed glowing ceiling, crystal drum, cream marble & walnut reception)
  spotAt('gfo-ic-20f-skylobby', 76, 4.6, -148.5, -9.8, -148.5, 0.05, 3.2),
  // 5. 20F West Twilight Panorama (floor-to-ceiling windows toward Umeda Sky Bldg / Grand Green + vertical ribbed LED acrylic columns)
  spotAt('gfo-ic-20f-panorama', 76, -5.8, -150.5, -24.0, -149.0, -0.01, 3.0),
  // 6. 20F 3-60 Lounge (deep-espresso privacy booths, royal-purple armchairs, water-wave carpet & warm amber backlit bar)
  spotAt('gfo-ic-20f-360', 76, -9.8, -139.6, 2.5, -134.0, -0.02, 3.0),
  // 7. 20F NOKA Roast & Grill (open walk-in show kitchen hearth glow, marble island & East twilight dining toward HEP FIVE)
  spotAt('gfo-ic-20f-noka', 76, 18.2, -136.5, 19.2, -150.0, -0.01, 3.0),
  // 8. 20F Pierre Michelin 1-Star (triple floating metallic ring chandeliers, boulder red-maple bonsai, split-limestone piers & vermilion cove)
  spotAt('gfo-ic-20f-pierre', 76, -11.8, -166.4, -1.5, -173.2, 0.04, 2.2),
  // 9. 20F adee Lounge & Bar (giant circular crushed-ice crystal disk chandeliers, stacked-stone wall, black-gold marble & glowing onyx bar)
  spotAt('gfo-ic-20f-adee', 76, 10.8, -160.2, 20.5, -170.5, 0.05, 2.6),
  // 10. 20F Express Shuttle Landing & Decorative 21F-32F Guest-Only Elevator Hall
  spotAt('gfo-ic-20f-lifts', 76, -6.2, -153.2, 1.5, -160.0, 0.01, 3.0),
] as const

// Canonical aliases matching OSC / GFO district layout conventions
export const gfoInterContinentalAreas: readonly Area[] = gfoInterContinentalPlan.areas
export const gfoInterContinentalObstacles: readonly Rect[] = gfoInterContinentalPlan.fixtures
export const gfoInterContinentalLanes: readonly Lane[] = gfoInterContinentalPlan.lanes
export const gfoInterContinentalPlaces: readonly Place[] = gfoInterContinentalPlan.pins
