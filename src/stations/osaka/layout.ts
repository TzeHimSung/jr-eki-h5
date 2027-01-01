import {
  footprint,
  localPoint,
  orientedRect,
  rampPoint,
  railOffsets,
  newelHalfWidth,
  type Area,
  type Pos,
  type Rect,
  type Ramp,
  type Lane,
  type Point,
  type Spawn,
} from '../../core/world.ts'
import { platforms, platformFixtures, platformPosts, platformAt } from './rail/rail.ts'
import { ino } from './districts/west/inogateLayout.ts'
import { barchica } from './districts/west/barchicaLayout.ts'
import { inogate6fPlan } from './districts/west/inogate6fLayout.ts'
import { flagship } from './districts/south/flagshipLayout.ts'
import { hankyuUpperLinksPlan } from './districts/south/hankyuUpperLinks.ts'
import { hankyuMidLowPlan } from './districts/south/hankyuMidLowLayout.ts'
import { hankyuMidHighPlan } from './districts/south/hankyuMidHighLayout.ts'
import { hankyu9fPlazaPlan } from './districts/south/hankyu9fPlazaLayout.ts'
import { hankyu10fSouqPlan } from './districts/south/hankyu10fSouqLayout.ts'
import { hankyuTopPlan } from './districts/south/hankyuTopLayout.ts'
import { foodPlan } from './districts/east/depachikaLayout.ts'
import { marketPlan } from './districts/east/hankyuMarketLayout.ts'
import { east } from './districts/east/eastLayout.ts'
import { hepFivePlan } from './districts/east/hepFiveLayout.ts'
import { hepNavioPlan } from './districts/east/hepNavioLayout.ts'
import { nuChayamachiPlan } from './districts/east/nuChayamachiLayout.ts'
import { estFoodhallPlan } from './districts/east/estFoodhallLayout.ts'
import { servicePlan } from './districts/underground/diamorWestLayout.ts'
import { eastCornersPlan } from './districts/underground/diamorEastLayout.ts'
import { dessertPlan } from './districts/underground/godivaLayout.ts'
import { diamorNorth } from './districts/underground/diamorNorthLayout.ts'
import { diamorPlan } from './districts/underground/diamorLayout.ts'
import { marubiruPlan } from './districts/west/marubiruLayout.ts'
import { herbisPlan } from './districts/west/herbisLayout.ts'
import { west } from './districts/west/westLayout.ts'
import { kitteB1Plan } from './districts/west/kitteB1Layout.ts'
import { kitteUpperPlan } from './districts/west/kitteUpperLayout.ts'
import { sunDecks } from './districts/south/sunLayout.ts'
import { south } from './station/southGateLayout.ts'
import { akatsukiPlan } from './station/akatsukiLayout.ts'
import { tabidachiPlan } from './station/tabidachiLayout.ts'
import { centralSouthDoorPlan } from './station/centralSouthDoorLayout.ts'
import { southCornerStairs } from './station/southCornerStairs.ts'
import { southPlaza } from './station/southPlazaLayout.ts'
import { hanshin } from './districts/south/hanshinLayout.ts'
import { hanshinB2Plan } from './districts/south/hanshinB2Layout.ts'
import { hanshinMidPlan } from './districts/south/hanshinMidLayout.ts'
import { hanshinUpperPlan } from './districts/south/hanshinUpperLayout.ts'
import { linksPlan } from './districts/east/linksLayout.ts'
import { linksMidPlan } from './districts/east/linksMidLayout.ts'
import { linksUpperPlan } from './districts/east/linksUpperLayout.ts'
import { linksRespirePlan } from './districts/east/linksRespireLayout.ts'
import { ggo } from './districts/umekita/ggoLayout.ts'
import { ggoSouthUpperPlan } from './districts/umekita/ggoSouthUpperLayout.ts'
import { ggoNorthUpperPlan } from './districts/umekita/ggoNorthUpperLayout.ts'
import { gfoSouthB1Plan } from './districts/umekita/gfoSouthB1Layout.ts'
import { gfoSouthMidPlan } from './districts/umekita/gfoSouthMidLayout.ts'
import { gfoSouthTopPlan } from './districts/umekita/gfoSouthTopLayout.ts'
import { gfoNorthB1Plan } from './districts/umekita/gfoNorthB1Layout.ts'
import { gfoNorthMidPlan } from './districts/umekita/gfoNorthMidLayout.ts'
import { gfoNorthTopPlan } from './districts/umekita/gfoNorthTopLayout.ts'
import { gfoInterContinentalPlan } from './districts/umekita/gfoInterContinentalLayout.ts'
import { greenPlace } from './districts/umekita/greenPlaceLayout.ts'
import { green } from './districts/umekita/greenLayout.ts'
import { plaza } from './districts/umekita/plazaLayout.ts'
import { grand } from './districts/umekita/grandLayout.ts'
import { stationLeases, type DirectoryKey } from './station/stationLeases.ts'
import { southB1 } from './districts/east/sanbangaiLayout.ts'
import { foodHallPlan } from './districts/east/foodHallLayout.ts'
import { transfers } from './districts/underground/transferLayout.ts'
import { underground } from './districts/underground/undergroundLayout.ts'
import { whityDepthPlan } from './districts/underground/whityDepthLayout.ts'
import { diamorDepthPlan } from './districts/underground/diamorDepthLayout.ts'
import { interiors } from './districts/interiors/interiorLayout.ts'
import { lanesPlan } from './districts/underground/shoppingLanes.ts'
import { cinemaPlan } from './districts/north/cinemaLayout.ts'
import { northDining } from './districts/north/northDiningLayout.ts'
import { northRoof } from './districts/north/northRoofLayout.ts'
import { greenTransit } from './districts/umekita/greenTransitLayout.ts'
import {
  commercialPublicLiftPlans,
  herbisLink,
  jrLiftPlan,
  osakaLifts,
  paidStationLiftPlans,
  westCorridorLiftPlan,
} from './lifts/index.ts'
import { linkHall, transferPlan } from './station/westTransferLayout.ts'
import { midoWells } from './station/midoBeltsLayout.ts'
import { midoLanding } from './station/midoLandingLayout.ts'
import { midoNorth } from './station/midoNorthLayout.ts'
import { midoStreet } from './station/midoStreetLayout.ts'
import { forecourt } from './city/forecourtLayout.ts'
import { perimeter1fPlan, sakuraColumnX, sakuraSpine } from './station/perimeter1fLayout.ts'
import { northFixtures, parkBenches } from './districts/north/northFixtures.ts'
import { landmarkAreas, landmarkFixtures } from './districts/umekita/landmarkLayout.ts'
import { displayFixtures } from './signage/jrMediaLayout.ts'
import { jrCrossingPlan } from './station/jrCrossingLayout.ts'
import { jrStandPlan } from './station/jrStandsLayout.ts'
import { bridgeRetail } from './station/bridgeRetailLayout.ts'
import { bridgeServices } from './station/bridgeServiceLayout.ts'
import { courtPlan } from './station/eastCourtLayout.ts'
import { lucua } from './districts/north/lucuaLayout.ts'
import { LUCUA_NORTH_DECK_BOUNDS, lucuaNorthDeckPlan } from './districts/north/lucuaNorthDeckLayout.ts'
import { lucua1100GroundPlan } from './districts/north/lucua1100GroundLayout.ts'
import { lucuaUndergroundLinksPlan } from './districts/north/lucuaUndergroundLinks.ts'
import { lucuaB1Plan } from './districts/north/lucuaB1Layout.ts'
import { lucuaFoodHallPlan } from './districts/north/lucuaFoodHallLayout.ts'
import { lucuaBarchicaPlan } from './districts/north/lucuaBarchicaLayout.ts'
import { lucua1100MidPlan } from './districts/north/lucua1100MidLayout.ts'
import { lucuaEastMidPlan } from './districts/north/lucuaEastMidLayout.ts'
import { lucua1100UpperPlan } from './districts/north/lucua1100UpperLayout.ts'
import { lucuaEastUpperPlan } from './districts/north/lucuaEastUpperLayout.ts'
import { carillon } from './districts/north/carillonLayout.ts'
import { concourseFacilityPlan } from './station/concourseFacilityLayout.ts'
import { platformAmenityPlan } from './rail/platformAmenitiesLayout.ts'
import { waitingPlan } from './rail/waitingRoomLayout.ts'
import { atriumWell, skyCorridor } from './station/skyCorridorLayout.ts'
export { atriumFlights } from './station/skyCorridorLayout.ts'
import { tokiPlazaPlan } from './station/tokiPlazaLayout.ts'
import { centralServicePlan } from './station/centralServiceLayout.ts'
import { islandsPlan } from './station/centralIslandsLayout.ts'
import { courtDining } from './station/courtDiningLayout.ts'
import { eastDiningPlan } from './station/eastDiningLayout.ts'
import { southPassage } from './station/southPassageLayout.ts'
import { entreePlan } from './station/entreeLayout.ts'
import { pharmacyPlan } from './station/courtPharmacyLayout.ts'
import { palettePlan } from './station/laPaletteLayout.ts'
import { southCourtPlan } from './station/southCourtLayout.ts'
import { midoTicketEnds } from './station/gateServiceLayout.ts'
import { lostPlan } from './station/lostPropertyLayout.ts'
import { busTicketCenterPlan } from './station/busTicketCenterLayout.ts'
import { northConcoursePlan } from './station/northConcourseLayout.ts'
import { paidServices } from './station/paidServices.ts'
import { groundServices } from './station/groundServicesLayout.ts'
import { eastServicePlan } from './station/centralEastLayout.ts'
import { centralCarePlan } from './station/centralCareLayout.ts'
import { dotHealthPlan } from './station/dotHealthLayout.ts'
import { ekiMarchePlan } from './districts/station/ekiMarcheLayout.ts'
import { crostPlan } from './districts/underground/crostLayout.ts'
import { westFareRuns, westGatePlan, westPaidOutline } from './station/westGateLayout.ts'
import { escalator62Spec, midoSouthDetailsPlan } from './station/midoSouthDetailsLayout.ts'
import { gateFixtures, midoCorner, midoNorthRecess, umekitaFrame as umekita } from './station/jrGateLayout.ts'
import { jrNorthShops } from './station/jrNorthShops.ts'
import { bridgeBanks, centralBanks, platformAccess, westBanks, westLeading } from './station/platformAccess.ts'
import { mezzanine, mezzanineBanks, sakuraFlights } from './station/jrMezzanine.ts'
export { mezzanineBanks }
export { bridgeBanks, centralBanks, westBanks, westLeading }
export { gates, umekitaFrame as umekita } from './station/jrGateLayout.ts'
import { umekitaLaboPlan } from './station/umekitaLaboLayout.ts'
import { undergroundAccess } from './station/umekitaAccess.ts'
import { umekitaExitPlan } from './station/umekitaExits.ts'
import { m2AmenitiesPlan } from './station/m2AmenitiesLayout.ts'
import { daimaruBasementPlan } from './districts/south/daimaruBasementLayout.ts'
import { daimaruLowPlan } from './districts/south/daimaruLowLayout.ts'
import { daimaruMidPlan } from './districts/south/daimaruMidLayout.ts'
import { lucuaSouth1011Plan } from './districts/south/lucuaSouth1011Layout.ts'
import { lucuaSouth1213Plan } from './districts/south/lucuaSouth1213Layout.ts'
import { granviaPlan } from './districts/south/granviaLayout.ts'

// Metres relative to Osaka's roof. +X = Kyoto, +Z = the South Gate.
export const lifts = osakaLifts
export const levels = [-12, -6, 0, 3, 6, 12, 15, 18, 22, 26, 29.5, 33, 39, 45, 51, 56, 60, 65, 70, 76]
export const floorNames = [
  'B2',
  'B1',
  '1F',
  'M2',
  '2F',
  '3F',
  '4F',
  '5F',
  '6F',
  '7F',
  '8F',
  '9F',
  '10F',
  '11F',
  '13F',
  '14F',
  '15F',
  '16F',
  '17F',
  '19F',
]
// Show the suspended gallery as well as the clock from the north approach.
export const start = { x: 4.7, y: 6, z: -108, yaw: Math.atan2(-10.4, -34), pitch: -0.14 }
export const tokiPlaza: Spawn = { x: 0, y: 18, z: 17, yaw: 0.035 }
export const areas: Area[] = []
export const obstacles: (Rect & { directory: DirectoryKey })[] = []
export const fixtures: Rect[] = [...northFixtures, ...landmarkFixtures, ...gateFixtures]
export const ramps: Ramp[] = []
export const lanes: Lane[] = []
type FareWall = Rect & { finish?: 'tenant' | 'concourse' }
export const fareWalls: FareWall[] = []
function fareWall(x0: number, z0: number, x1: number, z1: number, height?: number, finish?: FareWall['finish']) {
  const wall: FareWall = { y: 0, x0: x0 - 0.14, x1: x1 + 0.14, z0: z0 - 0.14, z1: z1 + 0.14 }
  if (height !== undefined) wall.height=height
  if (finish) wall.finish = finish
  fixtures.push(wall)
  fareWalls.push(wall)
}
function area(y: number, x0: number, z0: number, x1: number, z1: number, style = 'deck', paid = false) {
  areas.push({ x0, z0, x1, z1, y, style, paid })
}
function path(y: number, points: Point[], width: number, style = 'sidewalk') {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1],
      [c, d] = points[i],
      s = (width * 0.5) / Math.hypot(c - a, d - b)
    const x = (c - a) * s,
      z = (d - b) * s
    const ring: Point[] = [
      [a - x - z, b - z + x],
      [a - x + z, b - z - x],
      [c + x + z, d + z - x],
      [c + x - z, d + z + x],
    ]
    areas.push({
      ring,
      y,
      style,
      x0: Math.min(...ring.map((p) => p[0])),
      x1: Math.max(...ring.map((p) => p[0])),
      z0: Math.min(...ring.map((p) => p[1])),
      z1: Math.max(...ring.map((p) => p[1])),
    })
  }
}
function shop(directory: DirectoryKey, x0: number, z0: number, x1: number, z1: number) {
  obstacles.push({ directory, y: stationLeases[directory].y, x0, z0, x1, z1 })
}
function fixture(y: number, x: number, z: number, w: number, d: number) {
  fixtures.push({ y, x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 })
}
function ramp(
  y: number,
  x: number,
  z: number,
  X: number,
  Z: number,
  w = 4,
  h = 6,
  moving = w >= 3,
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
    moving,
    platform,
  }
  ramps.push(flight)
  return flight
}
area(18, -18.5, -41.5, 18.5, 41.5, 'plaza')
area(12, -12, -59, 6, 62, 'bridge')
area(12, -26, -70, 16, -59, 'bridge')
area(12, 6, -59, 34, 46, 'bridge', true)
fixture(12, 11, -59, 10, 0.24)
// The north ascent keeps the broad flight of steps between the two belts.
ramp(12, 0, -54, 0, -42)
area(18, -4, -42, 4, -41.5, 'plaza')
ramp(12, -6, 54, -6, 42, 3.4).paired = true
area(18, -9.4, 41.5, -2.6, 42, 'plaza')
for (const y of [0, 6]) fixture(y, 15.85, -76.5, 3.9, 9.5)
export const clocks = [
  { x: 0, z: -24, gold: true },
  { x: 0, z: 24, gold: false },
]
for (const c of clocks) fixture(18, c.x, c.z, 3.5, 3.5)
lanes.push(
  [18, -14.0, -37, -14.0, 36, 10],
  [18, 4, 36, 4, 0, 7],
  [18, 0, -1, 0, -20, 6],
  [18, 4, -20, 4, -37, 5],
  [18, 8, -36, 8, -20, 4],
  [18, 8, -1, 8, 36, 4],
  [12, -6, -47, -6, 48, 20],
  [12, -24, -67.5, 14, -67.5, 10],
)

// North Gate / South Gate and the elevated public galleries.
// East of lululemon (x = 41.1), the real 2F connecting walkway steps south to
// z ∈ [-87.6, -82.4], leaving the 1F JR Highway Bus Terminal canopy roof open
// to the north (PLATEAU bldg_a7a0f325, OSM w974021327, Carillon CAD p.3).
area(6, -120, -104, LUCUA_NORTH_DECK_BOUNDS.xSplit, -82.4, 'mall')
area(
  6,
  LUCUA_NORTH_DECK_BOUNDS.xSplit,
  LUCUA_NORTH_DECK_BOUNDS.walkwayZ0,
  LUCUA_NORTH_DECK_BOUNDS.walkwayX1,
  LUCUA_NORTH_DECK_BOUNDS.walkwayZ1,
  'mall',
)
area(atriumWell.y, -120, -82.4, atriumWell.x0, atriumWell.z1, 'mall')
area(atriumWell.y, atriumWell.x1, -82.4, 122, atriumWell.z1, 'mall')
area(atriumWell.y, atriumWell.x0, -82.4, atriumWell.x1, atriumWell.z0, 'mall')
fixture(6, -3.75, -82.44, 16.7, 0.15)
shop('northWestCosmetics', -119.9, -103.88, -38, -97)
shop('northWest', -119, -68, -26, -60)
shop('northEast', 21, -68, 113.768, -60)
shop('northEastDoor', 20.82, -104, 40.73, -97.12)
shop('lucuaFacing', 23.36, -82.028, 115.62, -76.61)
ramp(0, -137.8, -71.2, -137.9, -83, 2.46)
lanes.push(
  [6, -103, -88, 38, -88, 22],
  [6, 36, -88, 43, -84.3, 6],
  [6, 43, -84.3, 118.8, -84.3, 18],
  [6, -53, 87, 45, 87, 12],
  [6, -129, -81, -80, -81, 8],
)

// Continuous public hall around three separate paid concourses.
lanes.push(
  [6, -17, -85, 17, -85, 9],
  [6, -23, -91, 16, -91, 7],
  [12, 9.6, -20, 9.6, 22, 6],
  [12, 26.32, -21.1, 26.32, 21.3, 7],
)
// JR Osaka 1F. Central and Eki Marche are opposing gates on the west
// side of the central passage. South opens off the Midosuji paid area.
const paidHalls = [
  [-201, -172, 40.8],
  [-122, -82, 37],
  [-48, -17, 46],
  [midoCorner.x0, 108, midoCorner.z1],
]
area(0, -181.27, -76, 148, -60, 'hall')
area(0, -232, -76, -181.27, -60, 'gallery')
area(0, -21, -85, 13.8, -76, 'square')
area(0, -232, 46, -180, 50.7, 'hall')
area(0, -180, 46, 148, 62, 'hall')
let left = -232
for (const [x0, x1, end] of paidHalls) {
  area(0, left, -60, x0, 46, 'hall')
  if (x0 === midoCorner.x0) {
    const turn = midoCorner, north = midoNorthRecess
    area(0,north.x0,north.z0,north.x1,north.z1,'gallery')
    area(0,north.x1,north.z0,x1,north.z1,'paid',true)
    area(0, x0, north.z1, x1, turn.z0, 'paid', true)
    area(0, turn.x1, turn.z0, x1, end, 'paid', true)
    area(0, x0, turn.z0, turn.x1, end, 'hall')
    fareWall(north.x1,north.z0,x1,north.z0)
    // The east return stops under the lower treads of 45 to platform 11.
    fareWall(north.x1,north.z0,north.x1,north.z1,north.height)
    fareWall(x0,north.z1,north.x1,north.z1)
    fareWall(x0, north.z1, x0, turn.z0)
    fareWall(x0, turn.z0, turn.x1, turn.z0)
    fareWall(turn.x1, turn.z0, turn.x1, end)
  } else if (x0 === -201) {
    // Use one outline for the fare map and the continuous West hall
    // soffit. The running line steps behind the shops under the stairs.
    areas.push({...footprint(0,westPaidOutline(x0)),style:'paid',paid:true})
    let previous=x1
    for(const r of westFareRuns) {
      if (r.x < x1) area(0,r.x,r.z0,x1,r.z1,'gallery')
      if (previous !== r.x) fareWall(Math.min(previous,r.x),r.z0,Math.max(previous,r.x),r.z0,r.h,'tenant')
      fareWall(r.x,r.z0,r.x,r.z1,r.h,'tenant')
      previous=r.x
    }
    fareWall(x0, end, previous, end, undefined, 'concourse')
  } else area(0, x0, -60, x1, end, 'paid', true)
  if (end < 46) area(0, x0, end, x1, 46, 'hall')
  if (x0 === -201) {
    fareWall(x0, -60, -187, -60, undefined, 'concourse')
    fareWall(-179, -60, x1, -60)
  } else if (x0 !== midoCorner.x0) fareWall(x0, -60, x1, -60, undefined, 'concourse')
  if (x0 === -122) fareWall(x0, -60, x0, end, undefined, 'concourse')
  if (x0 === -122) fareWall(x1, -60, x1, end, undefined, 'concourse')
  if (x0 === -48) fareWall(x0, end, x1, end, undefined, 'concourse')
  left = x1
}
area(0, left, -60, 148, 46, 'hall')
areas.push(...midoStreet.areas, ...midoNorth.areas)
// Ticket machines at the two entrances to the Midosuji passage.
export { midoTicketEnds }
for (const z of midoTicketEnds) fixture(0, 108.45, z, 0.52, 6.5)
export const viaductPiers = [
  [-391, -25, 22],
  [-365, -28, 23],
  [-340, -31, 25],
  [-311, -37, 26],
  [-280, -39, 27],
  [-253, -39, 29],
  [152, -32, 24],
  [184, -28, 18],
  [220, -24, 19],
  [273, -15, 12],
  [327, -14, 14],
  [358, -12, 16],
  [403, -12, 17],
]
for (const [x, n, s] of viaductPiers) for (const z of [n, s]) fixture(0, x, z, 1.44, 1.76)
fixtures.push(
  ...displayFixtures,
  ...concourseFacilityPlan.fixtures,
  ...platformAmenityPlan.fixtures,
  ...waitingPlan.fixtures,
  ...lucua1100GroundPlan.fixtures,
)
for (const z of [-38, -25, -12, 14, 27, 40]) for (const x of [5, -54, sakuraColumnX]) fixture(0, x, z, 1, 1)
for (const z of [-25, 27]) fixture(0, -10, z, 1, 1)
for (const x of [115, 126]) for (const z of [-27, -19.5, -12, 0.16, 39.36]) fixture(0, x, z, 1, 1)
lanes.push(
  [0, 1, -66, 1, 61, 24],
  [0, -6, -60, -6, 60, 16],
  [0, 120, -60, 120, 58, 18],
  [0, -55, -57, -55, 61, 14],
  [0, sakuraSpine, -58, sakuraSpine, 60, 14],
  [0, -210, -67, -210, 58, 12],
  [0, -212, 47.5, -172, 47.5, 8],
  [0, -145, 53, -120, 53, 5],
  [0, -112, 55.5, -23, 55.5, 11],
  [0, 48, 54, 100, 54, 8],
  [0, -142, -65, 130, -65, 20],
  [0, 6, -51, 51, -51, 10],
  [0, -120, 41.5, -84, 41.5, 8],
)
area(0, -252, -119, -151, -54, 'square')
area(0, -263, -218, -76, -112, 'square')
area(0, -76, -230, -21, -105, 'square')
area(0, -170, -283, -78, -218, 'square')
area(0, -41, -105, -20, -64, 'deck')
area(0, -166, -119, -144, -62, 'deck')
ramp(-6, -84, -128, -84, -116)
area(0, 191, -16, 278, -4, 'gallery')
area(0, 191, 32, 278, 44, 'gallery')
path(
  0,
  [
    [138.9, 41.3],
    [162.1, 39.2],
    [190.9, 42.4],
    [205, 40],
  ],
  8,
  'cross',
)
area(0, 193, -51, 217, 53, 'hall')
area(0, 278, -25, 314, 37, 'hall')
area(0, 217, -3, 278, 32, 'mall')
shop('shinSouth', 219, 26, 276, 32)
shop('shinNorth', 219, -3, 276, 3)
lanes.push(
  [0, -179, -327, -179, -251, 9],
  [0, -50, -148, -50, -113, 5],
  [0, -34, -181, -24, -148, 4],
  [0, 297, -39, 297, 36, 14],
  [0, 200, -10, 292, -10, 12],
  [0, 239, 15, 292, 15, 8],
)
for (const [x, z] of parkBenches) fixture(0, x, z, 4, 0.8)

// Transfer corridors below Umeda. Keep the West Gate link separate from the Hankyu subway.
area(-6, -16, 74, 10, 188, 'underground')
area(-6, -16, 188, 10, 239, 'gallery')
area(-6, 10, 125, 185, 156, 'underground')
area(-6, 140, 156, 165, 185, 'underground')
area(-6, -32, 239, 31, 285, 'underground')
area(-6, -115, 100, -91, 256, 'underground')
area(-6, -189, 96, -91, 118, 'underground')
area(-6, 124, 43, 167, 60, 'underground')
area(-6, 124, 59.86, 132.49, 61.834, 'subway')
ramp(-6, 128.4, 58.9, 128.4, 46.9, 2.25, 6, false)
ramp(-6, 285, -25, 285, -13)
// Keep the direct escalator's B1 throat on the public cross-passage.
shop('hanshinNorth', escalator62Spec.b1Lobby.x1, 126, 38, 132)
shop('hanshinNorth', 57, 126, 132, 132)
shop('hanshinSouth', 13, 150, 132, 156)
lanes.push(
  [-6, 0, 82, 0, 275, 25],
  [-6, 3, 140, 180, 140, 22],
  [-6, -187, 107, -93, 107, 12],
  [-6, -103, 104, -103, 252, 16],
  [-6, 128, 51.5, 155, 51.5, 6],
)
// The Umekita concourse crosses the underground alignment obliquely.
// Coordinate zero is the fare line. The route to 1–11 stays inside JR.
const { x: ux, z: uz, yaw: uy } = umekita
function subHall(x0: number, z0: number, x1: number, z1: number, paid: boolean) {
  const [x, z] = localPoint(ux, uz, uy, (x0 + x1) / 2, (z0 + z1) / 2)
  areas.push({ ...orientedRect(-6, x, z, x1 - x0, z1 - z0, uy), style: paid ? 'paid' : 'underground', paid })
}
subHall(-68, -24, 0, 40, true)
subHall(0, -24, 36, 40, false)
area(-6, -155, -145, -51, -121, 'subway')
path(
  -6,
  [
    [-156, -140],
    [-133, -134],
    [-111, -134],
  ],
  12,
  'subway',
)
ramps.push(...umekitaExitPlan.ramps)
areas.push(linkHall)
fixtures.push(...transferPlan.fixtures)
ramps.push(...transferPlan.ramps)
lanes.push([-6, -219, -158, -167, -189, 14], [-6, -142, -131, -87, -131, 9], ...transferPlan.lanes)

areas.push(...mezzanine.areas)
ramps.push(...mezzanine.ramps)
fixtures.push(...mezzanine.fixtures)
lanes.push(...mezzanine.lanes)

// The pillar strips and suspended signs share the actual stair mouth.
// The two M2 staircases serve different 1F exits, not a public shortcut.
const approach = {
  west: { heading: '西口', jp: '西出口', en: 'West Exit', floor: '1F', transfer: true },
  sakurabashi: { heading: '桜橋口', jp: '桜橋出口', en: 'Sakurabashi Exit', floor: '1F' },
  central: { heading: '中央口 ・ エキマルシェ大阪口', jp: '中央出口', en: 'Central Exit', floor: '1F' },
  bridge: { heading: '連絡橋口', jp: '連絡橋出口', en: 'Bridge Exit', floor: '3F' },
}
export const platformExits = new Map<
  Ramp,
  {
    heading: string
    jp: string
    en: string
    floor: string
    transfer?: boolean
  }
>()
for (const p of platforms) {
  const { number, y } = p
  areas.push({ ...footprint(y, p.points), style: 'platform', paid: true })
  const a = Math.max(p.from + 13, y === 6 ? -162 : -264),
    b = Math.min(p.to - 10, y === 6 ? 108 : -124)
  // The north wall of 11 is occupied by the waiting room and shops;
  // its walking flows share the broad track-side aisle.
  for (const d of number === 11 ? [1.97, 2.83] : [-2.25, 2.25]) {
    for (let x = a; x < b; x += 60) {
      const A = platformAt(p, x, d),
        B = platformAt(p, Math.min(x + 60, b), d)
      lanes.push([y, A.x, A.z, B.x, B.z, Math.ceil((B.x - A.x) / 10)])
    }
  }
}
for (const r of mezzanine.ramps) {
  if (r.platform) platformExits.set(r, sakuraFlights.has(r) ? approach.sakurabashi : approach.central)
}
fixtures.push(...platformAccess.fixtures)
for (const r of centralBanks.values()) {
  ramps.push(r)
  platformExits.set(r, approach.central)
}
for (const [banks, exit] of [[bridgeBanks, approach.bridge], [westBanks, approach.west]] as const) {
  for (const bank of banks.values()) {
    for (const r of bank) {
      ramps.push(r)
      platformExits.set(r, exit)
    }
  }
}
for (const f of platformPosts)
  fixtures.push({ ...orientedRect(f.y, f.x, f.z, 0.468, 0.495, f.yaw), height: 4.82 })
for (const f of platformFixtures) {
  // The whole bench occupies the walkway, but only the narrow upright
  // rises past eye level. Leave the camera clear over both rows of seats.
  fixtures.push({ ...orientedRect(f.y, f.x, f.z, 4, 0.96, f.yaw), height: 0.982 })
  fixtures.push({ ...orientedRect(f.y, f.x, f.z, 0.523, 0.556, f.yaw), height: f.y < 0 ? 4.62 : 4.82 })
}

// The waiting space lies between the entrances to 5/6 and 7/8. Keep the
// longitudinal aisle west of the newels open, including the turn to B2.
export const westPiers = [-183.69, -179.42, -175.15].flatMap((x, i) =>
  [-10.22, -5.48, -1.08].map((z, j) => ({ x, z, pattern: (i + 2 * j) % 4 })),
)
for (const { x, z } of westPiers) fixture(0, x, z, 1.78, 1.78)
export const westPosts = westLeading.map((r) => {
  const side = r.platform === 1 || r.platform === 7 || r.platform === 11 ? -1 : 1
  // The post for 11 stands on the north side, past the landing of 92.
  const { x, z } = rampPoint(r, r.platform === 11 ? 2.12 : 1.16, -side * (r.w + 0.472))
  const yaw = Math.atan2(-r.dz, r.dx)
  fixtures.push({ ...orientedRect(0, x, z, 1.968, 0.822, yaw), height: 3.93 })
  return { x, z, yaw, side, platform: r.platform! }
})

// Anchor the different local networks to their signed pedestrian approaches.
path(
  0,
  [
    [-200, -98],
    [-301, -83],
    [-390, 20],
    [-422, 110],
  ],
  7,
)
path(
  0,
  [
    [-142, 57],
    [-142, 131],
    [-95, 159],
    [-98, 273],
    [-85, 383],
  ],
  8,
)
path(
  0,
  [
    [112, 183],
    [174, 194],
    [245, 206],
    [308, 168],
  ],
  8,
)
path(
  0,
  [
    [88, -50],
    [127, -94],
    [181, -121],
    [196.2, -121.8],
  ],
  8,
)
path(
  0,
  [
    [-38, -188],
    [-38, -265],
    [-4, -333],
    [16, -412],
  ],
  7,
)
path(
  0,
  [
    [-100, -300],
    [-100, -398],
    [0, -419],
  ],
  7,
)
path(
  0,
  [
    [302, 38],
    [301, 45],
    [295, 69],
    [301, 156],
    [330, 161],
    [426, 195],
  ],
  7,
)
path(
  0,
  [
    [177, -9],
    [179, -73],
    [217, -118],
  ],
  7,
)
path(
  -6,
  [
    [-64, 344],
    [-87, 388],
    [-65, 419],
    [-74, 433],
  ],
  11,
  'subway',
)
path(
  -6,
  [
    [191, -42],
    [174, -91],
    [129, -121],
    [4, -120],
    [-75, -121],
  ],
  10,
  'subway',
)
path(
  6,
  [
    [164, 318],
    [147, 355],
    [131, 418],
  ],
  5,
  'footbridge',
)

// Free-standing utilities reserve their own collision and navigation space.
areas.push(...landmarkAreas)
for (const district of [
  east,
  hepFivePlan,
  hepNavioPlan,
  nuChayamachiPlan,
  estFoodhallPlan,
  carillon,
  jrCrossingPlan,
  jrStandPlan,
  bridgeRetail,
  bridgeServices,
  forecourt,
  perimeter1fPlan,
  greenTransit,
  ino,
  barchica,
  inogate6fPlan,
  west,
  kitteB1Plan,
  kitteUpperPlan,
  herbisPlan,
  marubiruPlan,
  diamorPlan,
  diamorNorth,
  dessertPlan,
  servicePlan,
  eastCornersPlan,
  herbisLink,
  underground,
  whityDepthPlan,
  diamorDepthPlan,
  transfers,
  southB1,
  foodHallPlan,
  interiors,
  lanesPlan,
  grand,
  green,
  plaza,
  greenPlace,
  ggo,
  ggoSouthUpperPlan,
  ggoNorthUpperPlan,
  gfoSouthB1Plan,
  gfoSouthMidPlan,
  gfoSouthTopPlan,
  gfoNorthB1Plan,
  gfoNorthMidPlan,
  gfoNorthTopPlan,
  gfoInterContinentalPlan,
  linksPlan,
  linksMidPlan,
  linksUpperPlan,
  linksRespirePlan,
  hanshin,
  hanshinB2Plan,
  hanshinMidPlan,
  hanshinUpperPlan,
  south,
  akatsukiPlan,
  tabidachiPlan,
  centralSouthDoorPlan,
  southCornerStairs,
  southPlaza,
  flagship,
  foodPlan,
  marketPlan,
  hankyuUpperLinksPlan,
  hankyuMidLowPlan,
  hankyuMidHighPlan,
  hankyu9fPlazaPlan,
  hankyu10fSouqPlan,
  hankyuTopPlan,
  northRoof,
  northDining,
  cinemaPlan,
  lucuaUndergroundLinksPlan,
  lucuaNorthDeckPlan,
  lucuaB1Plan,
  lucuaFoodHallPlan,
  lucuaBarchicaPlan,
  sunDecks,
  ...paidStationLiftPlans,
  ...commercialPublicLiftPlans,
  skyCorridor,
  westCorridorLiftPlan,
  tokiPlazaPlan,
  centralServicePlan,
  islandsPlan,
  courtDining,
  eastDiningPlan,
  southPassage,
  jrNorthShops,
  entreePlan,
  pharmacyPlan,
  palettePlan,
  southCourtPlan,
  lostPlan,
  busTicketCenterPlan,
  northConcoursePlan,
  paidServices,
  groundServices,
  eastServicePlan,
  centralCarePlan,
  dotHealthPlan,
  ekiMarchePlan,
  crostPlan,
  westGatePlan,
  midoSouthDetailsPlan,
  umekitaLaboPlan,
  undergroundAccess,
  m2AmenitiesPlan,
  lucua1100MidPlan,
  lucuaEastMidPlan,
  lucua1100UpperPlan,
  lucuaEastUpperPlan,
  daimaruBasementPlan,
  daimaruLowPlan,
  daimaruMidPlan,
  lucuaSouth1011Plan,
  lucuaSouth1213Plan,
  granviaPlan,
]) {
  areas.push(...district.areas)
  fixtures.push(...district.fixtures)
  lanes.push(...district.lanes)
  ramps.push(...district.ramps)
}
path(
  0,
  [
    [-20, -293],
    [-17, -299],
  ],
  5,
)
// The two levels of the park meet at the central and northern landings of
// Hirameki-no-michi. Keep the ground walk distinct from the curved viaduct.
path(
  0,
  [
    [-179, -288],
    [-177, -331],
    [-175, -368],
    [-200, -390],
    [-224, -415],
    [-251, -432],
    [-233, -473],
    [-225, -473],
  ],
  7.6,
)
path(
  0,
  [
    [-212.2, -393.5],
    [-209.9, -390.2],
    [-203.9, -389.3],
    [-199, -388],
  ],
  5.4,
)
path(
  0,
  [
    [-250, -446],
    [-244, -454],
    [-239, -466],
  ],
  5.2,
)
path(
  0,
  [
    [-179, -320],
    [-147, -345],
    [-114, -370],
    [-106, -392],
    [-114, -411],
  ],
  6,
)
path(
  0,
  [
    [-164, -372],
    [-155, -405],
    [-173, -431],
    [-209, -472],
    [-232, -473],
  ],
  6,
)
path(
  0,
  [
    [-106, -392],
    [-77, -363],
    [-36, -354],
    [-22, -396],
    [-36, -448],
    [-81, -493],
    [-155, -453],
    [-189, -476],
    [-224, -469],
  ],
  6,
)
path(
  0,
  [
    [-78, -470],
    [-38, -476],
    [-11, -474],
  ],
  6,
)
path(
  0,
  [
    [-179, -240],
    [-151, -219],
    [-160, -172],
    [-118, -134],
  ],
  6,
)
path(
  0,
  [
    [-153, -456],
    [-133, -459],
    [-80, -462],
  ],
  6,
)
path(
  6,
  [
    [-228.3, -186.5],
    [-225, -185],
  ],
  5,
  'footbridge',
)
path(
  6,
  [
    [-156, -319],
    [-147, -319],
    [-151, -340],
  ],
  5,
  'footbridge',
)
path(
  6,
  [
    [-155, -403],
    [-162, -397],
    [-160, -390],
  ],
  5,
  'footbridge',
)
area(6, -163, -399, -154, -391, 'footbridge')
path(
  6,
  [
    [-81.4, -490],
    [-72.3, -476.3],
    [-56.5, -480.8],
  ],
  5,
  'footbridge',
)
path(
  6,
  [
    [-154.8, -400],
    [-155, -398.9],
    [-159, -400.1],
  ],
  4.1,
  'footbridge',
)
ramp(0, -163, -323, -149, -319, 1.84)
// Both routes turn on a landing. A single long ramp here would consume
// the water's-edge level paths alongside the lower flights.
ramp(0, -144.2, -389, -151.3, -391, 1.19, 3)
path(
  3,
  [
    [-151.3, -391],
    [-152.8, -391.4],
    [-153.2, -392.8],
  ],
  3.43,
  'footbridge',
)
ramp(3, -153.2, -392.8, -155, -398.9, 1.12, 3)
ramp(0, -88.2, -471.7, -81, -473.8, 1.04, 3)
path(
  3,
  [
    [-81, -473.8],
    [-77.7, -474.7],
  ],
  3.41,
  'footbridge',
)
ramp(3, -77.7, -474.7, -72.3, -476.3, 1.2, 3)
ramp(0, -225, -173, -225, -185, 2.6)
// Preserve the existing survey flight numbers. Both floors of this
// wing are already part of North Gate; only the openings are new.
ramps.push(...lucua.ramps)
fixtures.push(...lucua.fixtures)
lanes.push(...lucua.lanes)
fixtures.push(...jrLiftPlan.fixtures, ...midoWells.fixtures)
ramps.push(...midoWells.ramps)
lanes.push(...midoWells.lanes)
areas.push(...midoLanding.areas)
ramps.push(...midoLanding.ramps)
fixtures.push(...midoLanding.fixtures)
lanes.push(...midoLanding.lanes)
areas.push(...courtPlan.areas)
ramps.push(...courtPlan.ramps)
fixtures.push(...courtPlan.fixtures)
lanes.push(...courtPlan.lanes)
ramps.push(...midoStreet.ramps)
fixtures.push(...midoStreet.fixtures)
lanes.push(...midoStreet.lanes)
fixtures.push(...midoNorth.fixtures)
lanes.push(...midoNorth.lanes)
ramps.push(...midoNorth.ramps)
// Include each newel on its own landing. The visible rails project
// beyond the slope, where a route can otherwise cut sideways through them.
for (const r of ramps) {
  for (const t of railOffsets(r)) {
    for (const end of [false, true]) {
      const extension = r.moving ? 0.27 : 0.105
      const d = end ? r.length + extension : -extension
      const { x, z } = rampPoint(r, d, r.w * t)
      fixtures.push({
        ...orientedRect(
          end ? r.to.y : r.from.y,
          x,
          z,
          r.moving ? 2 * newelHalfWidth : 0.096,
          r.moving ? 0.62 : 0.29,
          Math.atan2(r.dx, r.dz),
        ),
        height: 1.08,
      })
    }
  }
}
export const equipment: { x: number; y: number; z: number; sign: number; locker: boolean }[] = []
export const islands: Pos[] = []
for (const [y, x, z] of [
  [0, 227, 7],
  [0, 258, 22],
]) {
  fixture(y, x, z, 3, 6)
  islands.push({ x, y, z })
}
for (const [x, y, z, sign] of [
  [-16.2, 0, -26, 1],
  [-123, 0, -23, -1],
  [109, 0, 20, 1],
  [-58, 6, -96, 1],
  [-29, 6, -73, 1],
  [-96, -6, -141, 1],
  [-96, -6, -134, 1],
  [9, -6, 104, -1],
  [216, 0, -20, -1],
]) {
  for (const locker of [false, true]) {
    const Z = z + (locker ? 2 : 0)
    equipment.push({ x, y, z: Z, sign, locker })
    fixture(y, x, Z, 0.94, locker ? 2.54 : 1.1)
  }
}
for (const p of platforms) {
  const { x, y, z } = platformAt(p, p.y === 6 ? 10 : -163)
  equipment.push({ x, y, z, sign: 1, locker: false })
  fixture(y, x, z, 0.94, 1.1)
}

// Include local stair landings in the physical mesh without inventing
// selectable stories in the station map. Keep map indices stable.
export const pavingHeights = Array.from(new Set([...levels, ...areas.map(a => a.y)]))
