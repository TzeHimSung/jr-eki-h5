import { plazaTalk } from './station/plazaTalk.ts'
import {
  wallBounds,
  type Area,
  type NavZone,
  type Pos,
  type Place,
  type WalkMap,
  type Surface,
  across,
  along,
  inArrival,
  inRing,
  onRamp,
  rampY,
  underpassHeight,
  railMargin,
  within,
  indexAt,
  contains,
  type Spawn,
  type CityEnvelope,
  type StreetMap,
  type Point,
  localPoint,
  footprint,
} from '../../core/world.ts'
import { exposedEdges, floorLookup } from '../../kit/edges.ts'
import { liftAt, liftDisplay } from '../../core/lift.ts'
import { landingEdges, platformEdges } from './station/flightEdges.ts'
import postBases from './generated/postBases.json' with { type: 'json' }
import { postObstacles } from './city/streetPosts.ts'
export { cameraCeilings } from './station/cameraCeilings.ts'
import { areas, fixtures as indoorFixtures, obstacles, levels, pavingHeights, floorNames, ramps, gates } from './layout.ts'
import { east, arcade, hankyu, movingWalk, nu, nuTree } from './districts/east/eastLayout.ts'
import {
  hepFiveMeetingPoints,
  hepFivePlan,
  hepFiveSeats,
  hepFiveStaff,
} from './districts/east/hepFiveLayout.ts'
import {
  hepNavioMeetingPoints,
  hepNavioPlan,
  hepNavioSeats,
  hepNavioStaff,
} from './districts/east/hepNavioLayout.ts'
import {
  nuChayamachiMeetingPoints,
  nuChayamachiPlan,
  nuChayamachiSeats,
  nuChayamachiStaff,
} from './districts/east/nuChayamachiLayout.ts'
import {
  estFoodhallMeetingPoints,
  estFoodhallPlan,
  estFoodhallSeats,
  estFoodhallStaff,
} from './districts/east/estFoodhallLayout.ts'
import { herbisFloor } from './lifts/herbisLiftLayout.ts'
import { servicePlan, serviceClerk } from './districts/underground/diamorWestLayout.ts'
import { eastCornersPlan } from './districts/underground/diamorEastLayout.ts'
import { dessertPlan, cafeClerks, orderLine } from './districts/underground/godivaLayout.ts'
import { diamorNorth, newEraClerk } from './districts/underground/diamorNorthLayout.ts'
import { diamorPlan } from './districts/underground/diamorLayout.ts'
import { marubiruPlan, maruStaff, maruQueue } from './districts/west/marubiruLayout.ts'
import { herbisPlan, busStaff, busQueues } from './districts/west/herbisLayout.ts'
import { kitteTree, west, westDoorFrames } from './districts/west/westLayout.ts'
import {
  kitteB1MeetingPoints,
  kitteB1Plan,
  kitteB1Staff,
} from './districts/west/kitteB1Layout.ts'
import {
  KITTE_AXCROSS_BOUNDS,
  kitteUpperMeetingPoints,
  kitteUpperPlan,
  kitteUpperStaff,
} from './districts/west/kitteUpperLayout.ts'
import { plaza, iceRinkSite } from './districts/umekita/plazaLayout.ts'
import { cinemaPlan, cinemaStaff } from './districts/north/cinemaLayout.ts'
import { northDining, diningStaff } from './districts/north/northDiningLayout.ts'
import { northRoof, kazeEastSeats } from './districts/north/northRoofLayout.ts'
import { flagship } from './districts/south/flagshipLayout.ts'
import { HANKYU_9F_Y, HANKYU_10F_Y, hankyuLocal } from './districts/south/hankyuUpperLinks.ts'
import {
  hankyuMidLowMeetingPoints,
  hankyuMidLowPlan,
  hankyuMidLowSeats,
  hankyuMidLowStaff,
} from './districts/south/hankyuMidLowLayout.ts'
import {
  hankyuMidHighMeetingPoints,
  hankyuMidHighPlan,
  hankyuMidHighSeats,
  hankyuMidHighStaff,
} from './districts/south/hankyuMidHighLayout.ts'
import {
  hankyu9fMeetingPoints,
  hankyu9fPlazaPlan,
  hankyu9fStaff,
} from './districts/south/hankyu9fPlazaLayout.ts'
import {
  hankyu10fMeetingPoints,
  hankyu10fSouqPlan,
  hankyu10fStaff,
} from './districts/south/hankyu10fSouqLayout.ts'
import {
  hankyuTopMeetingPoints,
  hankyuTopPlan,
  hankyuTopSeats,
  hankyuTopStaff,
} from './districts/south/hankyuTopLayout.ts'
import { foodPlan, foodStaff } from './districts/east/depachikaLayout.ts'
import { marketPlan, marketStaff } from './districts/east/hankyuMarketLayout.ts'
import { sunDecks, lower as south14, upper as south16 } from './districts/south/sunLayout.ts'
import { south, southExitAisle, waterFrame, waterOn } from './station/southGateLayout.ts'
import { akatsukiPlan } from './station/akatsukiLayout.ts'
import { tabidachiApron, tabidachiPlan, tabidachiSeats } from './station/tabidachiLayout.ts'
import { plazaOnFlight, southPlaza } from './station/southPlazaLayout.ts'
import { jrCrossingPlan, crossingSeats } from './station/jrCrossingLayout.ts'
import { bridgeStaff, jrStandPlan, midoStandStaff, platformShopStaff } from './station/jrStandsLayout.ts'
import { bridgeRetail, bridgeRetailStaff, expressChairs, expressRoom, outerHeart } from './station/bridgeRetailLayout.ts'
import { bridgeServices, bridgeSeats } from './station/bridgeServiceLayout.ts'
import { menyaSeats } from './station/menyaLayout.ts'
import { platformAmenityPlan } from './rail/platformAmenitiesLayout.ts'
import { platformSeats, seatingPlan } from './rail/platformSeating.ts'
import { platformServices } from './rail/platformServices.ts'
import { waitingPlan, waitingSeats } from './rail/waitingRoomLayout.ts'
import { cafeStaff, courtPlan, midoLoft, midoSeats, midoNoodles, midoRetailStaff, midoCustomerRooms } from './station/eastCourtLayout.ts'
import { lucua } from './districts/north/lucuaLayout.ts'
import { lucuaNorthDeckSeats } from './districts/north/lucuaNorthDeckLayout.ts'
import { lucua1100GroundPlan } from './districts/north/lucua1100GroundLayout.ts'
import { lucuaB1MeetingPoints, lucuaB1Plan, lucuaB1Staff } from './districts/north/lucuaB1Layout.ts'
import {
  lucuaFoodHallMeetingPoints,
  lucuaFoodHallPlan,
  lucuaFoodHallStaff,
} from './districts/north/lucuaFoodHallLayout.ts'
import {
  lucuaBarchicaMeetingPoints,
  lucuaBarchicaPlan,
  lucuaBarchicaStaff,
} from './districts/north/lucuaBarchicaLayout.ts'
import {
  lucua1100MidMeetingPoints,
  lucua1100MidPlan,
  lucua1100MidStaff,
} from './districts/north/lucua1100MidLayout.ts'
import {
  lucuaEastMidMeetingPoints,
  lucuaEastMidPlan,
  lucuaEastMidStaff,
} from './districts/north/lucuaEastMidLayout.ts'
import {
  lucua1100UpperMeetingPoints,
  lucua1100UpperPlan,
  lucua1100UpperStaff,
} from './districts/north/lucua1100UpperLayout.ts'
import {
  lucuaEastUpperMeetingPoints,
  lucuaEastUpperPlan,
  lucuaEastUpperStaff,
} from './districts/north/lucuaEastUpperLayout.ts'
import { carillonPlaza } from './districts/north/carillonLayout.ts'
import { hanshin } from './districts/south/hanshinLayout.ts'
import {
  hanshinB2MeetingPoints,
  hanshinB2Plan,
  hanshinB2Seats,
  hanshinB2Staff,
} from './districts/south/hanshinB2Layout.ts'
import {
  hanshinMidMeetingPoints,
  hanshinMidPlan,
  hanshinMidSeats,
  hanshinMidStaff,
} from './districts/south/hanshinMidLayout.ts'
import {
  hanshinUpperMeetingPoints,
  hanshinUpperPlan,
  hanshinUpperSeats,
  hanshinUpperStaff,
} from './districts/south/hanshinUpperLayout.ts'
import { linksPlan, linksRows } from './districts/east/linksLayout.ts'
import { hoshiPoint } from './districts/east/linksUpperCore.ts'
import {
  linksMidMeetingPoints,
  linksMidPlan,
  linksMidSeats,
  linksMidStaff,
} from './districts/east/linksMidLayout.ts'
import {
  linksUpperMeetingPoints,
  linksUpperPlan,
  linksUpperSeats,
  linksUpperStaff,
} from './districts/east/linksUpperLayout.ts'
import {
  isRespire9fOutdoor,
  linksRespireMeetingPoints,
  linksRespirePlan,
  linksRespireSeats,
  linksRespireStaff,
} from './districts/east/linksRespireLayout.ts'
import { ggo, ggoRows, southSite } from './districts/umekita/ggoLayout.ts'
import {
  GGO_GATE_3F_INDOOR_OUTLINE,
  GGO_GATE_3F_OUTLINE,
  GGO_GATE_3F_POOL_FRAME,
  ggoSouthUpperMeetingPoints,
  ggoSouthUpperPlan,
  ggoSouthUpperStaff,
} from './districts/umekita/ggoSouthUpperLayout.ts'
import {
  GGO_NORTH_3F_TERRACE_RING,
  ggoNorthUpperMeetingPoints,
  ggoNorthUpperPlan,
  ggoNorthUpperStaff,
  jamToWorld,
} from './districts/umekita/ggoNorthUpperLayout.ts'
import {
  KEYUCA_ZONE_BOUNDS,
  RIKURO_ZONE_BOUNDS,
  gfoSouthB1MeetingPoints,
  gfoSouthB1Plan,
  gfoSouthB1Staff,
} from './districts/umekita/gfoSouthB1Layout.ts'
import {
  GFO_SOUTH_6F_KINO_BOUNDS,
  GFO_SOUTH_6F_OVERLOOK_BOUNDS,
  gfoSouthMidMeetingPoints,
  gfoSouthMidPlan,
  gfoSouthMidStaff,
} from './districts/umekita/gfoSouthMidLayout.ts'
import {
  GFO_SOUTH_7F_BODEGA_BOUNDS,
  GFO_SOUTH_7F_HAKUUNDAI_BOUNDS,
  GFO_SOUTH_7F_RUBIN_BOUNDS,
  GFO_SOUTH_8F_GIMPEI_BOUNDS,
  GFO_SOUTH_9F_COSMOPOLITAN_BOUNDS,
  gfoSouth9fOutdoorRings,
  gfoSouthTopMeetingPoints,
  gfoSouthTopPlan,
  gfoSouthTopStaff,
} from './districts/umekita/gfoSouthTopLayout.ts'
import {
  BEER_MUSEUM_BOUNDS,
  EVENT_LAB_HALL_BOUNDS,
  WINE_MUSEUM_BOUNDS,
  gfoNorthB1MeetingPoints,
  gfoNorthB1Plan,
  gfoNorthB1Staff,
  northB1ToWorld,
} from './districts/umekita/gfoNorthB1Layout.ts'
import {
  GFO_NORTH_3F_MUJI_BOUNDS,
  GFO_NORTH_4F_CAFEMUJI_BOUNDS,
  GFO_NORTH_4F_INFILL_BOUNDS,
  GFO_NORTH_4F_SHIMANO_BOUNDS,
  gfoNorthMidMeetingPoints,
  gfoNorthMidPlan,
  gfoNorthMidStaff,
  northToWorld,
} from './districts/umekita/gfoNorthMidLayout.ts'
import {
  GFO_NORTH_6F_KINDAI_BOUNDS,
  GFO_NORTH_6F_SEIJURO_BOUNDS,
  GFO_NORTH_9F_VESTIBULE_BOX,
  gfoNorth9fOutdoorRings,
  gfoNorthTopMeetingPoints,
  gfoNorthTopPlan,
  gfoNorthTopStaff,
} from './districts/umekita/gfoNorthTopLayout.ts'
import {
  GFO_IC_1F_STRESSED_BOX,
  GFO_IC_20F_OVAL_CENTER,
  GFO_IC_20F_ZONES,
  gfoInterContinentalMeetingPoints,
  gfoInterContinentalPlan,
  gfoInterContinentalStaff,
  icNorthToWorld,
} from './districts/umekita/gfoInterContinentalLayout.ts'
import { greenPlace, greenPlaceRows } from './districts/umekita/greenPlaceLayout.ts'
import { green } from './districts/umekita/greenLayout.ts'
import { grand, grandDeckSeats, northWing, southWing, forestTreeCenter } from './districts/umekita/grandLayout.ts'
import { GFO_IC20_WORLD_BOUNDS } from './districts/umekita/gfoCoreLayout.ts'
import { southB1 } from './districts/east/sanbangaiLayout.ts'
import { foodHallPlan, foodHallRows } from './districts/east/foodHallLayout.ts'
import { transfers, juiceStaff } from './districts/underground/transferLayout.ts'
import { underground } from './districts/underground/undergroundLayout.ts'
import {
  whityDepthMeetingPoints,
  whityDepthPlan,
  whityDepthSeats,
  whityDepthStaff,
} from './districts/underground/whityDepthLayout.ts'
import {
  diamorDepthMeetingPoints,
  diamorDepthPlan,
  diamorDepthSeats,
  diamorDepthStaff,
} from './districts/underground/diamorDepthLayout.ts'
import { interiors } from './districts/interiors/interiorLayout.ts'
import { barchica, barchicaStaff } from './districts/west/barchicaLayout.ts'
import {
  INOGATE_6F_SKY_GARDEN_SPLIT_X,
  inogate6fMeetingPoints,
  inogate6fPlan,
  inogate6fStaff,
} from './districts/west/inogate6fLayout.ts'
import { ino, coffee } from './districts/west/inogateLayout.ts'
import { greenTransit } from './districts/umekita/greenTransitLayout.ts'
import { escalatorBanks, transferHall, midoWells } from './station/midoBeltsLayout.ts'
import {
  allPaidBankLifts,
  allPaidLiftPlans,
  allPublicBankLiftPlans,
  allPublicBankLifts,
  commercialPublicLiftPlans,
  herbisLink,
  jrLiftPlan,
  paidStationLiftPlans,
  westCorridorLiftPlan,
} from './lifts/index.ts'
import { skyCorridor, westRestrooms } from './station/skyCorridorLayout.ts'
import { atriumLiftPlan } from './lifts/atriumLiftLayout.ts'
import { delSoleClerk, tokiPlazaPlan, tokiSeats, turfZones } from './station/tokiPlazaLayout.ts'
import { crossing, mezzanine, mezzanineY } from './station/jrMezzanine.ts'
import { platformAccess } from './station/platformAccess.ts'
import { centralServicePlan, centralServiceStaff, centralPassages, SERVICE_BOUNDS } from './station/centralServiceLayout.ts'
import { gateServices } from './station/gateServiceLayout.ts'
import { hallSeats, hallSeatPlan } from './station/hallSeating.ts'
import { lostHeight, lostPlan, lostStaff } from './station/lostPropertyLayout.ts'
import {
  BUS_CENTER_BOUNDS,
  busCenterSeats,
  busCenterStaff,
  busTicketCenterPlan,
} from './station/busTicketCenterLayout.ts'
import { northConcoursePlan } from './station/northConcourseLayout.ts'
import { islandsPlan, islandsStaff } from './station/centralIslandsLayout.ts'
import { courtDining, deliBounds, parfaitBounds, cafeStaff as northCourtStaff, northCourtSeats } from './station/courtDiningLayout.ts'
import { eastDiningPlan, eastDiningBounds, eastDiningStaff, eastDiningSeats } from './station/eastDiningLayout.ts'
import { southPassage, southPassageZone } from './station/southPassageLayout.ts'
import { jrNorthShops, northCoffee, northHeart, jrNorthRooms } from './station/jrNorthShops.ts'
import { entreePlan, entreeBounds, entreeStaff } from './station/entreeLayout.ts'
import { pharmacyPlan, pharmacyBounds, pharmacyStaff, pharmacySeats } from './station/courtPharmacyLayout.ts'
import { palettePlan, paletteBounds, paletteStaff } from './station/laPaletteLayout.ts'
import { courtHeight, southCourtPlan, southCourtStaff, southRetail } from './station/southCourtLayout.ts'
import { paidServices } from './station/paidServices.ts'
import { groundServices } from './station/groundServicesLayout.ts'
import { eastServicePlan } from './station/centralEastLayout.ts'
import { centralCarePlan } from './station/centralCareLayout.ts'
import { dotHealthPlan, dotHealthSeats, dotHealthStaff } from './station/dotHealthLayout.ts'
import {
  ekiMarcheMeetingPoints,
  ekiMarchePlan,
  ekiMarcheSeats,
  ekiMarcheRooms,
  ekiMarcheStaff,
} from './districts/station/ekiMarcheLayout.ts'
import {
  CROST_AISLE,
  crostMeetingPoints,
  crostPlan,
  crostQb,
  qbSeats,
  crostSeats,
  crostCustomerRooms,
  crostStaff,
} from './districts/underground/crostLayout.ts'
import {
  westGateMeetingPoints,
  umestSeats,
  umestCustomerRooms,
  westGatePlan,
  westGateStaff,
} from './station/westGateLayout.ts'
import {
  midoSouthDetailsPlan,
  midoSouthMeetingPoints,
  midoSouthStaff,
} from './station/midoSouthDetailsLayout.ts'
import {
  umekitaLaboMeetingPoints,
  umekitaLaboPlan,
  umekitaLaboStaff,
} from './station/umekitaLaboLayout.ts'
import { streetExitOnFlight, umekitaExitPlan } from './station/umekitaExits.ts'
import {
  m2AmenitiesPlan,
  m2Seats,
  m2MeetingPoints,
  m2Staff,
} from './station/m2AmenitiesLayout.ts'
import {
  daimaruBasementMeetingPoints,
  daimaruBasementPlan,
  daimaruBasementStaff,
} from './districts/south/daimaruBasementLayout.ts'
import {
  daimaruLowMeetingPoints,
  daimaruLowPlan,
  daimaruLowStaff,
} from './districts/south/daimaruLowLayout.ts'
import {
  daimaruMidMeetingPoints,
  daimaruMidPlan,
  daimaruMidStaff,
} from './districts/south/daimaruMidLayout.ts'
import {
  lucuaSouth1011MeetingPoints,
  lucuaSouth1011Plan,
  lucuaSouth1011Staff,
} from './districts/south/lucuaSouth1011Layout.ts'
import {
  lucuaSouth1213MeetingPoints,
  lucuaSouth1213Plan,
  lucuaSouth1213Staff,
} from './districts/south/lucuaSouth1213Layout.ts'
import {
  granviaMeetingPoints,
  granviaPlan,
  granviaStaff,
} from './districts/south/granviaLayout.ts'
import { westDecks } from './lifts/westLiftLayout.ts'
import { linkHall, transferPlan, westBank } from './station/westTransferLayout.ts'
import { midoLanding, midoLoopAprons, qbM2Seats } from './station/midoLandingLayout.ts'
import { midoNorth } from './station/midoNorthLayout.ts'
import { midoStreet } from './station/midoStreetLayout.ts'
import { forecourt, cityBays, jrBays } from './city/forecourtLayout.ts'
import { busWaitingRows, perimeter1fPlan, perimeter1fSeats } from './station/perimeter1fLayout.ts'
import { placeText } from './places.ts'
import { tracks, platforms, trainState, trainCentre, trackAt, nearestOnTrack } from './rail/rail.ts'
import { platformQueues } from './rail/platformQueues.ts'
import { five, hepTree, landmarkPins, sitePoint, sky, skyTree, wonderStalls } from './districts/umekita/landmarkLayout.ts'
import baked from './generated/floors.json' with { type: 'json' }

export * from './layout.ts'
export { gates as ticketLines }
export { osakaDepartures as departures } from './rail/departuresInfo.ts'
import { staff as storeStaff } from './districts/interiors/interiorLayout.ts'
import { counterStaff } from './districts/interiors/retailRows.ts'
export const seats = [
  ...platformSeats, ...waitingSeats, ...dotHealthSeats, ...hallSeats, ...northCourtSeats,
  ...pharmacySeats, ...eastDiningSeats, ...menyaSeats, ...qbSeats, ...midoSeats, ...midoNoodles.dining.seats,
  ...northCoffee.dining.seats,
  ...crossingSeats, ...qbM2Seats, ...ekiMarcheSeats, ...crostSeats,
  ...m2Seats, ...expressChairs, ...umestSeats,
  ...bridgeSeats,
  ...tokiSeats,
  ...tabidachiSeats,
  ...busCenterSeats,
  ...perimeter1fSeats,
  ...hanshinB2Seats,
  ...hanshinMidSeats,
  ...hanshinUpperSeats,
  ...linksMidSeats,
  ...linksUpperSeats,
  ...linksRespireSeats,
  ...hankyuMidLowSeats,
  ...hankyuMidHighSeats,
  ...hankyuTopSeats,
  ...lucuaNorthDeckSeats,
  ...grandDeckSeats,
  ...kazeEastSeats,
  ...whityDepthSeats,
  ...diamorDepthSeats,
  ...hepFiveSeats,
  ...hepNavioSeats,
  ...nuChayamachiSeats,
  ...estFoodhallSeats,
]
export const staff = [
  ...storeStaff,
  ...cafeStaff,
  ...midoNoodles.staff,
  ...midoRetailStaff,
  ...northCoffee.staff,
  ...northHeart.staff,
  ...busStaff,
  maruStaff,
  newEraClerk,
  ...cafeClerks,
  serviceClerk,
  ...bridgeStaff,
  ...bridgeRetailStaff,
  delSoleClerk,
  ...midoStandStaff,
  ...platformShopStaff,
  ...counterStaff(greenPlaceRows),
  ...counterStaff(ggoRows),
  ...ggoSouthUpperStaff,
  ...ggoNorthUpperStaff,
  ...gfoSouthB1Staff,
  ...gfoSouthMidStaff,
  ...gfoSouthTopStaff,
  ...gfoNorthB1Staff,
  ...gfoNorthMidStaff,
  ...gfoNorthTopStaff,
  ...gfoInterContinentalStaff,
  ...counterStaff(linksRows),
  ...counterStaff(foodHallRows),
  ...counterStaff(coffee),
  ...barchicaStaff,
  ...inogate6fStaff,
  ...kitteB1Staff,
  ...kitteUpperStaff,
  ...juiceStaff,
  ...foodStaff,
  ...marketStaff,
  ...hankyuMidLowStaff,
  ...hankyuMidHighStaff,
  ...hankyu9fStaff,
  ...hankyu10fStaff,
  ...hankyuTopStaff,
  ...cinemaStaff,
  ...diningStaff,
  ...lucuaB1Staff,
  ...lucuaFoodHallStaff,
  ...lucuaBarchicaStaff,
  ...lucua1100MidStaff,
  ...lucuaEastMidStaff,
  ...lucua1100UpperStaff,
  ...lucuaEastUpperStaff,
  ...south14.diningStaff,
  ...south16.diningStaff,
  ...centralServiceStaff,
  ...islandsStaff,
  ...northCourtStaff,
  ...entreeStaff,
  ...pharmacyStaff,
  ...eastDiningStaff,
  ...paletteStaff,
  ...southCourtStaff,
  lostStaff,
  ...busCenterStaff,
  ...dotHealthStaff,
  ...ekiMarcheStaff,
  ...crostStaff,
  ...westGateStaff,
  ...midoSouthStaff,
  ...umekitaLaboStaff,
  ...m2Staff,
  ...daimaruBasementStaff,
  ...daimaruLowStaff,
  ...daimaruMidStaff,
  ...lucuaSouth1011Staff,
  ...lucuaSouth1213Staff,
  ...granviaStaff,
  ...hanshinB2Staff,
  ...hanshinMidStaff,
  ...hanshinUpperStaff,
  ...linksMidStaff,
  ...linksUpperStaff,
  ...linksRespireStaff,
  ...whityDepthStaff,
  ...diamorDepthStaff,
  ...hepFiveStaff,
  ...hepNavioStaff,
  ...nuChayamachiStaff,
  ...estFoodhallStaff,
]
export { tracks }
export { type Pos, within, onRamp, rampY } from '../../core/world.ts'
import envelopes from './generated/envelopes.json' with { type: 'json' }
export const buildings: CityEnvelope[] = (envelopes as [number, number, Point[], string][]).map(
  ([base, top, ring, id]) => ({ ...footprint(base, ring), ring, top, id }),
)
export const fixtures = [...indoorFixtures, ...postObstacles(postBases), ...westDoorFrames(buildings)]
export const streetMap: StreetMap = { roads: [], parks: [] }
export const surfaces = baked as Surface[]
export const places: Place[] = []
function at(y: number, x: number, z: number, id: keyof typeof placeText, kind: Place['kind'] = 'mall') {
  places.push({ x, y, z, id, ...placeText[id], kind })
}
at(18, 0, 8, 'tokiPlaza', 'view')
at(18, 0, 58.2, 'daimaru6fToki', 'mall')
at(12, 0, -14, 'northSouthBridge', 'rail')
at(6, -3.75, -93, 'atriumPlaza', 'view')
at(carillonPlaza.y, carillonPlaza.x, carillonPlaza.z, 'carillonPlaza', 'view')
at(6, -60, -72, 'lucua1100')
at(6, 58, -72, 'lucua')
at(6, ...grand.at(southWing).point(0, -10), 'grandFrontSouth')
at(6, ...grand.at(northWing).point(-6, -73), 'grandFrontNorth')
at(6, 144.8, -186.1, 'linksUmeda')
at(6, ...east.at(hankyu).point(0, -95), 'hankyuStation', 'rail')
at(6, -201.32, -70.35, 'inogate')
at(6, 0, 86, 'southGate', 'rail')
at(0, -12, 1, 'centralGate', 'rail')
at(0, 113, -9, 'midosujiGate', 'rail')
at(0, -102, 41, 'sakurabashiGate', 'rail')
at(0, -206, -5, 'westGate', 'rail')
at(0, -216, 62, 'kitte')
at(0, -12, 88, 'daimaru')
at(0, ...east.at(arcade).point(0, 43), 'hankyuStore')
places.push(
  ...east.pins,
  ...hepFivePlan.pins,
  ...hepNavioPlan.pins,
  ...nuChayamachiPlan.pins,
  ...estFoodhallPlan.pins,
  ...forecourt.pins,
  ...perimeter1fPlan.pins,
  ...midoStreet.pins,
  ...midoNorth.pins,
  ...midoLanding.pins,
  ...jrLiftPlan.pins,
  ...paidStationLiftPlans.flatMap((p) => p.pins),
  ...transferPlan.pins,
  ...midoWells.pins,
  ...greenTransit.pins,
  ...ino.pins,
  ...barchica.pins,
  ...inogate6fPlan.pins,
  ...west.pins,
  ...kitteB1Plan.pins,
  ...kitteUpperPlan.pins,
  ...herbisPlan.pins,
  ...marubiruPlan.pins,
  ...diamorPlan.pins,
  ...diamorNorth.pins,
  ...dessertPlan.pins,
  ...servicePlan.pins,
  ...eastCornersPlan.pins,
  ...herbisLink.pins,
  ...commercialPublicLiftPlans.flatMap((p) => p.pins),
  ...skyCorridor.pins,
  ...tokiPlazaPlan.pins,
  ...mezzanine.pins,
  ...platformAccess.pins,
  ...westCorridorLiftPlan.pins,
  ...underground.pins,
  ...whityDepthPlan.pins,
  ...diamorDepthPlan.pins,
  ...transfers.pins,
  ...southB1.pins,
  ...foodHallPlan.pins,
  ...interiors.pins,
  ...grand.pins,
  ...green.pins,
  ...plaza.pins,
  ...greenPlace.pins,
  ...ggo.pins,
  ...ggoSouthUpperPlan.pins,
  ...ggoNorthUpperPlan.pins,
  ...gfoSouthB1Plan.pins,
  ...gfoSouthMidPlan.pins,
  ...gfoSouthTopPlan.pins,
  ...gfoNorthB1Plan.pins,
  ...gfoNorthMidPlan.pins,
  ...gfoNorthTopPlan.pins,
  ...gfoInterContinentalPlan.pins,
  ...linksPlan.pins,
  ...linksMidPlan.pins,
  ...linksUpperPlan.pins,
  ...linksRespirePlan.pins,
  ...hanshin.pins,
  ...hanshinB2Plan.pins,
  ...hanshinMidPlan.pins,
  ...hanshinUpperPlan.pins,
  ...south.pins,
  ...flagship.pins,
  ...foodPlan.pins,
  ...marketPlan.pins,
  ...hankyuMidLowPlan.pins,
  ...hankyuMidHighPlan.pins,
  ...hankyu9fPlazaPlan.pins,
  ...hankyu10fSouqPlan.pins,
  ...hankyuTopPlan.pins,
  ...northRoof.pins,
  ...northDining.pins,
  ...cinemaPlan.pins,
  ...sunDecks.pins,
  ...lucua.pins,
  ...lucua1100GroundPlan.pins,
  ...lucuaB1Plan.pins,
  ...lucuaFoodHallPlan.pins,
  ...lucuaBarchicaPlan.pins,
  ...lucua1100MidPlan.pins,
  ...lucuaEastMidPlan.pins,
  ...lucua1100UpperPlan.pins,
  ...lucuaEastUpperPlan.pins,
  ...jrCrossingPlan.pins,
  ...jrStandPlan.pins,
  ...bridgeRetail.pins,
  ...bridgeServices.pins,
  ...platformAmenityPlan.pins,
  ...seatingPlan.pins,
  ...platformServices.pins,
  ...waitingPlan.pins,
  ...courtPlan.pins,
  ...centralServicePlan.pins,
  ...gateServices.pins,
  ...hallSeatPlan.pins,
  ...lostPlan.pins,
  ...busTicketCenterPlan.pins,
  ...northConcoursePlan.pins,
  ...islandsPlan.pins,
  ...courtDining.pins,
  ...entreePlan.pins,
  ...pharmacyPlan.pins,
  ...eastDiningPlan.pins,
  ...southPassage.pins,
  ...jrNorthShops.pins,
  ...palettePlan.pins,
  ...southCourtPlan.pins,
  ...paidServices.pins,
  ...groundServices.pins,
  ...eastServicePlan.pins,
  ...centralCarePlan.pins,
  ...dotHealthPlan.pins,
  ...ekiMarchePlan.pins,
  ...crostPlan.pins,
  ...westGatePlan.pins,
  ...midoSouthDetailsPlan.pins,
  ...umekitaLaboPlan.pins,
  ...umekitaExitPlan.pins,
  ...m2AmenitiesPlan.pins,
  ...daimaruBasementPlan.pins,
  ...daimaruLowPlan.pins,
  ...daimaruMidPlan.pins,
  ...lucuaSouth1011Plan.pins,
  ...lucuaSouth1213Plan.pins,
  ...granviaPlan.pins,
  ...akatsukiPlan.pins,
  ...tabidachiPlan.pins,
  ...southPlaza.pins,
)
at(0, -64, -155, 'umekitaPlaza', 'view')
at(0, -169, -221, 'grandGreen', 'view')
at(-6, -6.83, 162.1, 'hanshinStation', 'rail')
at(-6, 74, 214, 'hanshinStore')
at(-6, -4, 254.8, 'diamor', 'view')
function landmark(
  id: string,
  y: number,
  x: number,
  z: number,
  zh: string,
  en: string,
  jp: string,
  kind: Place['kind'] = 'rail',
) {
  const custom = (placeText as Record<string, Pick<Place, 'name' | 'jp' | 'info'> | undefined>)[id]
  places.push({
    id,
    x,
    y,
    z,
    name: custom?.name ?? { 'zh-CN': zh, en },
    jp: custom?.jp ?? jp,
    kind,
    info: custom?.info ?? {
      'zh-CN': zh + '，大阪站及梅田步行网络。',
      en: en + ' on the Osaka Station and Umeda pedestrian network.',
    },
  })
}
at(12, 3, 1, 'bridgeGate', 'rail')
const linkPin: Place = {
  id: 'westTransfer',
  x: westBank.from.x,
  y: linkHall.y,
  z: -102,
  kind: 'rail',
  name: { 'zh-CN': '西口站内联络通道', en: 'West Gate Transfer' },
  jp: '改札内連絡通路',
  info: {
    'zh-CN':
      '往西口和 1 至 11 番站台上至 1F；往梅北地下口和 21 至 24 番站台上至 B1。两端可乘电梯，不必出闸。',
    en: 'Go up to 1F for the West Gate and platforms 1–11, or B1 for the Umekita Gate and platforms 21–24. Lifts at both ends are inside the gates.',
  },
}
places.push(linkPin)
at(-6, -179, -172, 'umekitaGate', 'rail')
at(0, 79, 51, 'southTicketGate', 'rail')
at(0, -53, 4, 'ekiMarcheGate', 'rail')
at(0, -59.5, 2.5, 'ekiMarche', 'mall')
at(0, -207.4, -24.9, 'umest', 'mall')
at(-6, -3, 88, 'daimaruB1', 'mall')
at(-6, -62, CROST_AISLE, 'crost', 'mall')
at(-6, 249, 210, 'whity', 'mall')
at(-6, -217, 136.6, 'garden', 'mall')
for (const p of landmarkPins) {
  landmark(p.id, 0, p.x, p.z, p.zh, p.en, p.jp, p.id.startsWith('sky') ? 'view' : 'mall')
}
at(0, -127, -412, 'umekitaForest', 'view')
at(6, -153, -359, 'hirameki', 'view')
at(6, -165, -153, 'umekitaGreenPlace', 'mall')
at(0, -66, -370, 'northPark', 'view')
for (const t of tracks) {
  // On the narrower underground island the midpoint is against the
  // side of well 96. Meet on the open apron beyond its entrance.
  const { x, z } = trackAt(t, t.number === 23 || t.number === 24 ? 14 : 0, t.side * 3.7)
  landmark(
    'track' + t.number,
    t.y,
    x,
    z,
    t.number + ' 番站台',
    'Platform ' + t.number,
    t.number + '番のりば ' + t.line,
  )
  const p = places.at(-1)!
  p.info = {
    'zh-CN': t.line + ' · ' + t.service + '　' + t.destination + ' 方向',
    en: t.english + ' bound, platform ' + t.number + '.',
  }
}
export function floorIndex(y: number, at?: Pick<Pos, 'x' | 'z'>) {
  // A mezzanine elsewhere in the district need not exist on this flight.
  // Use the two actual landings for the HUD, route layer and floor lighting.
  if (at) {
    const r = localRamps(at.x, at.z).find(
      (r) => onRamp(r, at.x, at.z, 0.002) && Math.abs(rampY(r, at.x, at.z) - y) < 0.05,
    )
    // On a flat mid-landing elevation alone cannot tell which end
    // of the staircase is closer.
    if (r) y = along(r, at.x, at.z) < r.length / 2 ? r.from.y : r.to.y
  }
  let best = 0
  for (let i = 1; i < levels.length; i++) if (Math.abs(y - levels[i]) < Math.abs(y - levels[best])) best = i
  return best
}
const southGateFloors: Readonly<Record<number, string>> = {
  18: '6F',
  22: '7F',
  26: '8F',
  33: '10F',
  39: '11F',
  45: '12F',
}
export function southGateFloor(p: Pos) {
  if (p.x < -64.5 || p.x > 61.5 || p.z < 61.0 || p.z > 122.5) return
  return southGateFloors[levels[floorIndex(p.y, p)]]
}
const kitteFloors: Readonly<Record<number, string>> = {
  18: '4F',
  22: '5F',
  26: '6F',
}
export function kitteFloor(p: Pos) {
  if (p.x < -341.0 || p.x > -178.0 || p.z < 49.0 || p.z > 132.0) return
  return kitteFloors[levels[floorIndex(p.y, p)]]
}
export function grandFrontFloor(p: Pos) {
  if (
    p.x < GFO_IC20_WORLD_BOUNDS.x0 ||
    p.x > GFO_IC20_WORLD_BOUNDS.x1 ||
    p.z < GFO_IC20_WORLD_BOUNDS.z0 ||
    p.z > GFO_IC20_WORLD_BOUNDS.z1
  )
    return
  return levels[floorIndex(p.y, p)] === 76 ? '20F' : undefined
}
const hankyuFloors: Readonly<Record<number, string>> = {
  51: '12F',
  56: '13F',
}
export function hankyuFloor(p: Pos) {
  if (p.x < 180 || p.x > 298 || p.z < 26 || p.z > 184) return
  return hankyuFloors[levels[floorIndex(p.y, p)]]
}
export function hanshinFloor(p: Pos) {
  if (p.x < 15 || p.x > 175 || p.z < 180 || p.z > 345) return
  return levels[floorIndex(p.y, p)] === 51 ? '12F' : undefined
}
const splitLevelLifts = { lifts: [...allPaidBankLifts, ...allPublicBankLifts].filter((b) => b.displayCodes) }
export function floorLabel(p: Pos) {
  if (contains(midoLoft,p.x,p.z) && levels[floorIndex(p.y,p)] === midoLoft.y) return '2F'
  const bank = liftAt(splitLevelLifts, p)
  if (bank) return liftDisplay(bank, bank.numbers[bank.levels.indexOf(p.y)])
  return (
    herbisFloor(p) ??
    southGateFloor(p) ??
    kitteFloor(p) ??
    grandFrontFloor(p) ??
    hankyuFloor(p) ??
    hanshinFloor(p) ??
    floorNames[floorIndex(p.y, p)]
  )
}

// Dead-end upper commercial stacks and B2 commercial basements isolated via Detour
// polyFlags so cross-Umeda A* queries stay well below Detour's uint16 65535 maxNodes ceiling.
// Base transit corridors (B2-2F, JR 3F Bridge, 3F Sky Corridor, 5F Toki Plaza) remain 0x0001.
export const navZones: readonly NavZone[] = [
  // The customer aisles are destinations, not public transit links.
  // Reuse the south commercial flag: a query includes both endpoints'
  // sectors, while long routes need not explore every rack and table.
  ...[deliBounds, parfaitBounds, entreeBounds, eastDiningBounds, pharmacyBounds, paletteBounds,
    { ...SERVICE_BOUNDS,y:0 }, BUS_CENTER_BOUNDS, ...busWaitingRows, ...southRetail.map(r=>({...r,y:0})),
    outerHeart.room,westRestrooms,{...turfZones.find(z=>z.kind==='cafe')!,y:18},
    ...midoCustomerRooms, ...jrNorthRooms, ...ekiMarcheRooms, ...crostCustomerRooms, ...umestCustomerRooms].map(
    ({x0,x1,z0,z1,y}) => ({x0,x1,z0,z1,yMin:y,yMax:y,publicOnly:true,flag:0x0400}),
  ),
  // Far-south dead-end peripheral leaf basins (never part of cross-Umeda transit; strictly clear of Whity/Izumi)
  { flag: 0x0400, yMin: -6, yMax: 6, x0: -234, x1: 14, z0: 245, z1: 560, publicOnly: true },
  { flag: 0x0400, yMin: -6, yMax: 6, x0: 14, x1: 176, z0: 345, z1: 560, publicOnly: true },
  { flag: 0x0400, yMin: -6, yMax: 6, x0: 176, x1: 340, z0: 295, z1: 460, publicOnly: true },
  // OSC North 3F-14F (LUCUA / LUCUA 1100 / Wind Plaza / Cinema), excluding 3F Sky Corridors/Atrium Landing & 5F Toki Plaza deck
  { flag: 0x0002, yMin: 12, yMax: 12, x0: -124, x1: -26.5, z0: -106, z1: -66.5, publicOnly: true },
  { flag: 0x0002, yMin: 12, yMax: 12, x0: 19.5, x1: 122, z0: -106, z1: -66.5, publicOnly: true },
  { flag: 0x0002, yMin: 15, x0: -130, x1: -26.5, z0: -122, z1: -50 },
  { flag: 0x0002, yMin: 15, x0: 19.5, x1: 130, z0: -122, z1: -50 },
  { flag: 0x0002, yMin: 15, x0: -130, x1: 130, z0: -122, z1: -72.5 },
  { flag: 0x0002, yMin: 21, x0: -130, x1: 130, z0: -122, z1: -48 },
  // OSC South 3F-19F (Daimaru / LUCUA SOUTH / Sun Plaza / Granvia 19F), excluding JR 3F Bridge & north vestibules
  { flag: 0x0004, yMin: 12, yMax: 12, x0: -64, x1: 54, z0: 74.6, z1: 114, publicOnly: true },
  { flag: 0x0004, yMin: 15, x0: -68, x1: 64, z0: 62.2, z1: 125 },
  // Hankyu Department Store 3F-13F
  { flag: 0x0008, yMin: 12, x0: 178, x1: 300, z0: 28, z1: 185 },
  // KITTE Osaka 3F-6F & Far-West KITTE/Herbis leaf basin
  { flag: 0x0010, yMin: 12, x0: -345, x1: -176, z0: 46, z1: 135 },
  { flag: 0x0010, yMin: -6, yMax: 6, x0: -620, x1: -235, z0: 45, z1: 480, publicOnly: true },
  // INOGATE Osaka / Barchica 03 3F-6F
  { flag: 0x0020, yMin: 12, x0: -315, x1: -176, z0: -92, z1: -48 },
  // Umekita West / Park 3F+ & NW Park / Umeda Sky leaf basin (Green Place 3F, Grand Green, Sky Building)
  { flag: 0x0040, yMin: 12, x0: -435, x1: -55, z0: -560, z1: -135 },
  { flag: 0x0040, yMin: 12, x0: -435, x1: -230, z0: -136, z1: -105 },
  { flag: 0x0040, yMin: 12, x0: -56, x1: 38, z0: -560, z1: -420 },
  { flag: 0x0040, yMin: 0, x0: -115, x1: 42, z0: -600, z1: -412, publicOnly: true },
  { flag: 0x0040, yMin: 0, x0: -450, x1: -115, z0: -600, z1: -135, publicOnly: true },
  { flag: 0x0040, yMin: -6, x0: -450, x1: -115, z0: -600, z1: -195, publicOnly: true },
  { flag: 0x0040, yMin: -6, x0: -115, x1: -45, z0: -600, z1: -290, publicOnly: true },
  // LINKS UMEDA / Yodobashi 3F-9F & interior B1-2F retail core (leaves 2F exterior promenade/A/B bridges and Metro M16 exits 4/5 in 0x0001)
  { flag: 0x0080, yMin: 12, x0: 65, x1: 220, z0: -245, z1: -115 },
  { flag: 0x0080, yMin: 0, yMax: 6, x0: 74, x1: 210, z0: -236, z1: -122, publicOnly: true },
  { flag: 0x0080, yMin: -6, yMax: -6, x0: 74, x1: 168, z0: -236, z1: -132, publicOnly: true },
  // Hanshin Department Store 1F-2F main interior & 3F-12F (leaves 2F Midosuji Deck x>119 in 0x0001)
  { flag: 0x0100, yMin: 0, yMax: 6, x0: 21, x1: 119, z0: 186, z1: 238, publicOnly: true },
  { flag: 0x0100, yMin: 12, x0: 15, x1: 175, z0: 180, z1: 345 },
  // Commercial B2 dead-end basements grouped cleanly (publicOnly prevents overlap with JR paid B2):
  //   0x0200: LUCUA / LUCUA 1100 B2
  //   0x0800: Southeast commercial B2 group (Hankyu Dept B2 + Hanshin Dept B2)
  //   0x0400: Daimaru B2 (shared with dead-end customer rooms & far-south leaf basins)
  //   0x2000: Hankyu Sanbangai North B2 (unified with Sanbangai North B1/1F & Chayamachi)
  { flag: 0x0200, yMax: -9, x0: -118, x1: 132, z0: -108, z1: -60, publicOnly: true },
  { flag: 0x2000, yMax: -9, x0: 312, x1: 425, z0: -255, z1: -148, publicOnly: true },
  { flag: 0x0400, yMax: -9, x0: -64, x1: 58, z0: 60, z1: 118, publicOnly: true },
  { flag: 0x0800, yMax: -9, x0: 190, x1: 290, z0: 22, z1: 112, publicOnly: true },
  { flag: 0x0800, yMax: -9, x0: 15, x1: 175, z0: 182, z1: 345, publicOnly: true },
  // Freed high-bit flags for Wave 5 East Landmarks & Chayamachi leaf basin (strictly clear of Whity B1 & transit corridors):
  //   0x1000: HEP FIVE / HEP NAVIO B1-7F & far-east 1F streets (leaves Whity Sunny Terrace / NM1 / NM2 in 0x0001)
  //   0x2000: Chayamachi / EST / Sanbangai East / NU Chayamachi B1-6F & North Chayamachi leaf streets
  { flag: 0x1000, yMin: 5, x0: 302, x1: 512, z0: 26, z1: 156, publicOnly: true },
  { flag: 0x1000, yMin: 0, yMax: 0, x0: 315, x1: 560, z0: 26, z1: 260, publicOnly: true },
  { flag: 0x1000, yMin: -6, yMax: -6, x0: 368, x1: 512, z0: 26, z1: 92, publicOnly: true },
  { flag: 0x1000, yMin: -6, yMax: -6, x0: 344, x1: 425, z0: 88, z1: 156, publicOnly: true },
  { flag: 0x1000, yMin: -6, yMax: -6, x0: 312, x1: 344, z0: 118, z1: 152, publicOnly: true },
  { flag: 0x2000, yMin: 5, x0: 455, x1: 545, z0: -322, z1: -234, publicOnly: true },
  { flag: 0x2000, yMax: -3, x0: 455, x1: 545, z0: -322, z1: -234, publicOnly: true },
  { flag: 0x2000, yMin: 0, yMax: 0, x0: 315, x1: 560, z0: -200, z1: 26, publicOnly: true },
  { flag: 0x2000, yMin: -6, yMax: 6, x0: 295, x1: 560, z0: -380, z1: -200, publicOnly: true },
  { flag: 0x2000, yMin: -6, yMax: 6, x0: 225, x1: 295, z0: -380, z1: -285, publicOnly: true },
  { flag: 0x2000, yMin: -6, yMax: -6, x0: 312, x1: 425, z0: -200, z1: -148, publicOnly: true },
  // Grand Front Osaka South B1 & 3F-9F (stepped at z=-245.5 to maintain zero overlap with LINKS 0x0080 x0=65)
  { flag: 0x4000, yMin: -6, yMax: -6, x0: -28, x1: 64.5, z0: -245.5, z1: -158, publicOnly: true },
  { flag: 0x4000, yMin: -6, yMax: -6, x0: -28, x1: 70, z0: -287, z1: -245.5, publicOnly: true },
  { flag: 0x4000, yMin: 12, x0: -28, x1: 64.5, z0: -245.5, z1: -136 },
  { flag: 0x4000, yMin: 12, x0: -28, x1: 70, z0: -287, z1: -245.5 },
  // Grand Front Osaka North B1-9F + InterContinental 20F (stepped at z=-412 for >= 6 m gap to JAM BASE 0x0040)
  { flag: 0x8000, yMin: 12, x0: 10, x1: 160, z0: -412, z1: -293 },
  { flag: 0x8000, yMin: 12, x0: 44, x1: 160, z0: -508, z1: -412 },
  { flag: 0x8000, yMin: -6, yMax: 6, x0: -44, x1: 160, z0: -412, z1: -293, publicOnly: true },
  { flag: 0x8000, yMin: -6, yMax: 6, x0: 44, x1: 160, z0: -508, z1: -412, publicOnly: true },
]
export const localRamps = indexAt(ramps, (r) => ({
  x0: Math.min(r.from.x, r.to.x) - r.w,
  z0: Math.min(r.from.z, r.to.z) - r.w,
  x1: Math.max(r.from.x, r.to.x) + r.w,
  z1: Math.max(r.from.z, r.to.z) + r.w,
  y: r.from.y,
}))
const paidArea = indexAt(
  areas.filter((a) => a.paid),
  (a) => a,
  0.1,
)
const paidLevel = (p: Pos) =>
  paidArea(p.x, p.z).some((a) =>
    Math.abs(p.y - (a.y === 3 ? mezzanineY(p.x, p.z) : a.y)) < 0.001 && contains(a, p.x, p.z, 0.001),
  )
export function paid(p: Pos) {
  return (
    paidLevel(p) ||
    localRamps(p.x, p.z).some(
      (r) => onRamp(r, p.x, p.z) && Math.abs(p.y - rampY(r, p.x, p.z)) < 0.2 && paidLevel(r.from),
    )
  )
}

const pavingAt = floorLookup(surfaces, pavingHeights)
function pavingIndexFor(y: number) {
  for (let i = levels.length; i < pavingHeights.length; i++)
    if (Math.abs(pavingHeights[i] - y) <= 0.45) return i
  return floorIndex(y)
}
export function surfaceAt(x: number, y: number, z: number) {
  return pavingAt(pavingIndexFor(y), x, z)
}
export const exposed = exposedEdges(surfaces, ramps, surfaceAt)
// The B1 barber's north return is below a second flight. The tunnel
// lining stops at the room soffit, not at the generic 4.4 m panel top.
for (const wall of exposed) {
  const { room, shop } = crostQb
  if (wall.y === room.y && Math.abs(wall.z-shop.z0)<0.1 && Math.abs(wall.Z-shop.z0)<0.1 &&
      Math.min(wall.x,wall.X) >= shop.x0-0.1 && Math.max(wall.x,wall.X) <= shop.x1+0.1)
    wall.h = room.h
}
const galleryRims = exposedEdges(surfaces, ramps, surfaceAt, 'rims')
const wells = landingEdges(ramps, surfaceAt)
export const upperRails = wells.top
export const wallEdges = [...exposed, ...upperRails, ...galleryRims, ...platformEdges(platforms, ramps)]
// The camera can look over a kerb or along the sloping stringers.
const kerbs = exposedEdges(surfaces, ramps, surfaceAt, 'street')
const borders = [...wallEdges, ...kerbs, ...wells.bottom].map(wallBounds)
const pavingSolids = pavingHeights.map((y) => [
  ...[...fixtures, ...obstacles, ...borders].filter((s) => s.y === y),
  ...(y === 0 || y === 6 ? buildings.filter((b) => b.y < y + 1.96 && b.top > y + 0.3) : []),
])
export const solidLevels = pavingSolids.slice(0, levels.length)
const solids = pavingSolids.map((list) => indexAt(list, (s) => s, 3))
export function walkY(x: number, y: number, z: number, clearance = 0.3): number | undefined {
  for (const r of localRamps(x, z)) {
    if (!onRamp(r, x, z, 0.00012)) continue
    const h = rampY(r, x, z)
    // The newels are wider than the inclined handrail. Keep their
    // clearance along the entire belt so the rider cannot wedge at exit.
    const lane = Math.abs(across(r, x, z))
    const margin = clearance + railMargin(r)
    if (r.centerRail && Math.abs(y - h) < 0.45 && lane < margin) return
    if (
      r.moving &&
      !r.direction &&
      Math.abs(y - h) < 0.45 &&
      (r.paired ? lane < (r.divider ?? 0) + margin : Math.abs(lane - r.w / 2) < margin)
    )
      return
    if (
      Math.abs(y - h) < 0.45 &&
      lane < r.w - margin &&
      along(r, x, z) >= -0.00012 &&
      along(r, x, z) <= r.length + 0.00012
    )
      return Math.max(r.from.y, Math.min(h, r.to.y))
    // Clearance is measured to the inclined underframe, not the treads.
    if (y < r.to.y + 0.1 && y >= r.from.y - 0.1 && h - y < underpassHeight && h - y > -0.42) return
  }
  const i = pavingIndexFor(y),
    floor = pavingHeights[i]
  const height = floor === 3 ? mezzanineY(x,z) : floor === 0 ? (z < 0 ? lostHeight(x,z) : courtHeight(x,z)) : floor
  if (Math.abs(height - y) > 0.45 || solids[i](x, z).some((s) => contains(s, x, z, clearance))) return
  if (pavingAt(i, x, z)) return height
}

export const mapLabels: WalkMap['mapLabels'] = [
  [{ 'zh-CN': '梅北', en: 'Umekita' }, -171, -340],
  [{ 'zh-CN': '大阪站', en: 'Osaka Station' }, -23, 0],
  [{ 'zh-CN': '梅田', en: 'Umeda' }, 242, 93],
  [{ 'zh-CN': '西梅田', en: 'Nishi-Umeda' }, -188, 157],
]
export const miniLabels = ['lucua', 'southGate', 'sakurabashiGate', 'midosujiGate']
export function walkwaySpeed(p: Pos): Point {
  if (p.y !== 0 || Math.abs(p.x - movingWalk.x) > 24) return [0, 0]
  const { x, z, yaw } = movingWalk
  const [u, v] = localPoint(0, 0, -yaw, p.x - x, p.z - z)
  if (Math.abs(u) >= 1.78 || Math.abs(v) > 21.88) return [0, 0]
  const speed = 0.83 * Math.sign(u)
  return [Math.sin(yaw) * speed, Math.cos(yaw) * speed]
}
export const meetingPoints: Spawn[] = [
  ...busQueues,
  ...maruQueue,
  ...orderLine,
  ...lucuaB1MeetingPoints,
  ...lucuaFoodHallMeetingPoints,
  ...lucuaBarchicaMeetingPoints,
  ...lucua1100MidMeetingPoints,
  ...lucuaEastMidMeetingPoints,
  ...lucua1100UpperMeetingPoints,
  ...lucuaEastUpperMeetingPoints,
  ...hankyuMidLowMeetingPoints,
  ...hankyuMidHighMeetingPoints,
  ...hankyu9fMeetingPoints,
  ...hankyu10fMeetingPoints,
  ...hankyuTopMeetingPoints,
  ...ekiMarcheMeetingPoints,
  ...crostMeetingPoints,
  ...westGateMeetingPoints,
  ...midoSouthMeetingPoints,
  ...umekitaLaboMeetingPoints,
  ...m2MeetingPoints,
  ...daimaruBasementMeetingPoints,
  ...daimaruLowMeetingPoints,
  ...daimaruMidMeetingPoints,
  ...lucuaSouth1011MeetingPoints,
  ...lucuaSouth1213MeetingPoints,
  ...granviaMeetingPoints,
  ...inogate6fMeetingPoints,
  ...kitteB1MeetingPoints,
  ...kitteUpperMeetingPoints,
  ...ggoSouthUpperMeetingPoints,
  ...ggoNorthUpperMeetingPoints,
  ...gfoSouthB1MeetingPoints,
  ...gfoSouthMidMeetingPoints,
  ...gfoSouthTopMeetingPoints,
  ...gfoNorthB1MeetingPoints,
  ...gfoNorthMidMeetingPoints,
  ...gfoNorthTopMeetingPoints,
  ...gfoInterContinentalMeetingPoints,
  ...hanshinB2MeetingPoints,
  ...hanshinMidMeetingPoints,
  ...hanshinUpperMeetingPoints,
  ...linksMidMeetingPoints,
  ...linksUpperMeetingPoints,
  ...linksRespireMeetingPoints,
  ...whityDepthMeetingPoints,
  ...diamorDepthMeetingPoints,
  ...hepFiveMeetingPoints,
  ...hepNavioMeetingPoints,
  ...nuChayamachiMeetingPoints,
  ...estFoodhallMeetingPoints,
]
function waiting(x: number, y: number, z: number, yaw: number) {
  if (walkY(x, y, z, 0.45) === y) meetingPoints.push({ x, y, z, yaw })
}
for (const p of [...jrBays, ...cityBays]) {
  for (let j = 0; j < 4; j++) {
    const [x, z] = localPoint(p.x, p.z, p.yaw, -0.62 - j * 0.27, -0.8 - j * 0.92)
    waiting(x, 0, z, p.yaw - Math.PI / 2 + 0.18 * j)
  }
}
for (const g of gates) {
  if (g.id === 'ekiMarche') continue
  for (const sign of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const [x, z] = localPoint(g.x, g.z, g.yaw, g.sign * (1.35 + 0.35 * (i % 2)), sign * (g.counterV - 2.55 + i * 1.53))
      waiting(x, g.y, z, g.yaw - (g.sign * Math.PI) / 2)
    }
}
for (let i = 0; i < 19; i++) {
  const [x, z] = east.at(hankyu).point((i % 2 ? 1 : -1) * (3.41 + i * 0.52), -72 + Math.sin(i * 13) * 6)
  waiting(x, 0, z, Math.PI + hankyu.yaw + (i % 2 ? 0.48 : -0.48))
}
// Friends at the existing plaza rendezvous points. Only these circles
// converse. Keep queues, display viewers and station staff independent.
export const conversations = plazaTalk
for (const { x, y, z, id: conversation } of conversations) {
  for (let i = 0; i < 4; i++) {
    const u = x + 0.87 * Math.cos(i * Math.PI / 2), v = z + 0.87 * Math.sin(i * Math.PI / 2)
    if (walkY(u, y, v, 0.45) === y)
      meetingPoints.push({ x: u, y, z: v, yaw: Math.atan2(x - u, z - v), conversation })
  }
}
// Evening visitors admiring HANKYU BRICK MUSEUM vitrines (Sanbangai North 1F)
for (const [u, v] of [
  [8.6, -193.6],
  [8.9, -194.6],
  [8.7, -199.1],
  [8.8, -204.2],
  [8.6, -205.3],
  [8.7, -209.8],
  [8.8, -215.1],
]) {
  const [x, z] = east.at(hankyu).point(u, v)
  waiting(x, 0, z, hankyu.yaw - Math.PI / 2)
}
// Evening rinkside spectators & skate-rental queue at Umeda Ice Rink Tsurun-Tsurun
for (const [u, v, face] of [
  [-6.8, 7.55, Math.PI],
  [-5.6, 7.65, Math.PI],
  [5.4, 7.55, Math.PI],
  [6.7, 7.62, Math.PI],
  [-4.2, -7.55, 0],
  [4.8, -7.55, 0],
  [12.55, -1.2, -Math.PI / 2],
  [12.55, 1.4, -Math.PI / 2],
  [-14.6, -5.8, Math.PI],
  [-13.5, -5.9, Math.PI],
]) {
  const [x, z] = localPoint(iceRinkSite.x, iceRinkSite.z, iceRinkSite.yaw, u, v)
  waiting(x, 0, z, iceRinkSite.yaw + face)
}
// Sightseers pausing near TED HYBER water-spouting bear at Umekita Plaza
for (const [x, z, a] of [
  [-96.4, -137.4, -2.25],
  [-95.6, -136.6, -2.35],
  [-92.8, -138.2, -2.18],
])
  waiting(x, 0, z, a)
// Evening shoppers admiring the DIAMOR Snow Fantasy Wonder Christmas tree
for (let i = 0; i < 6; i++) {
  const a = -2.2 + i * 0.72
  const r = 3.6 + (i % 2) * 0.55
  waiting(-12.24 + Math.cos(a) * r, -6, 375.33 + Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a)))
}
// Evening diners ordering at UMEDA FOOD HALL B2 kitchens & central bar pergola
for (const [u, v, face] of [
  [-22, -208.2, Math.PI],
  [-10, -208.2, Math.PI],
  [2, -208.2, Math.PI],
  [-26, -148.8, 0],
  [-12, -148.8, 0],
  [-44.5, -157.0, -Math.PI / 2],
  [-44.5, -166.0, -Math.PI / 2],
  [-11.8, -174.2, Math.PI],
  [-9.8, -174.2, Math.PI],
  [-11.0, -181.8, 0],
]) {
  const [x, z] = east.at(hankyu).point(u, v)
  waiting(x, -12, z, hankyu.yaw + face)
}
// Evening shoppers pausing outside KIDDY LAND & Popondetta on Sanbangai North B1
for (const [u, v, face] of [
  [-32, -187.5, -Math.PI / 2],
  [-31.5, -185.8, -Math.PI / 2],
  [-14, -214.0, Math.PI],
  [8, -214.0, Math.PI],
  [18, -196.0, Math.PI / 2],
]) {
  const [x, z] = east.at(hankyu).point(u, v)
  waiting(x, -6, z, hankyu.yaw + face)
}
// Evening visitors gazing up at GRAND WISH CHRISTMAS 2026 Evergreen Forest Tree in Knowledge Plaza
for (let i = 0; i < 6; i++) {
  const a = 0.25 + i * 1.02
  const r = 5.4 + (i % 2) * 0.7
  const [x, z] = grand
    .at(northWing)
    .point(forestTreeCenter.u + Math.cos(a) * r, forestTreeCenter.v + Math.sin(a) * r)
  waiting(x, 0, z, northWing.yaw + Math.atan2(-Math.cos(a), -Math.sin(a)))
}
// Evening visitors pausing at NU! CHRISTMAS! 2026 tufted tree in NU Chayamachi 1F Corridor Plaza
for (const [du, dv] of [
  [-2.3, 1.3],
  [-0.8, 2.4],
  [1.2, 2.2],
  [2.5, 0.8],
  [0.4, -2.1],
]) {
  const [x, z] = east.at(nu).point(nuTree.u + du, nuTree.v + dv)
  waiting(x, 0, z, nu.yaw + Math.atan2(-du, -dv))
}
// Evening visitors admiring UMEDA SKY BUILDING Christmas 2026 25 m Starlight Tree & Wonder Christmas Marche
for (const [u, v, fu, fv] of [
  [-3.8, -6.4, skyTree.x, skyTree.z],
  [-1.6, -5.8, skyTree.x, skyTree.z],
  [2.2, -6.2, skyTree.x, skyTree.z],
  [4.4, -8.5, skyTree.x, skyTree.z],
  [-5.6, 13.6, wonderStalls[0].x, wonderStalls[0].z],
  [-5.8, 14.8, wonderStalls[0].x, wonderStalls[0].z],
  [-5.6, 19.4, wonderStalls[1].x, wonderStalls[1].z],
  [5.6, 13.8, wonderStalls[2].x, wonderStalls[2].z],
  [5.8, 14.9, wonderStalls[2].x, wonderStalls[2].z],
  [5.6, 19.6, wonderStalls[3].x, wonderStalls[3].z],
]) {
  const [x, z] = sitePoint(sky, u, v)
  waiting(x, 0, z, sky.yaw + Math.atan2(fu - u, fv - v))
}
// Evening window-gazers admiring Hankyu Umeda 1F Concourse Snow Globe Christmas windows
for (const [u, v] of [
  [-6.9, 13.5],
  [-7.2, 23.8],
  [-6.8, 34.4],
  [-7.1, 56.2],
  [-6.9, 67.6],
  [-7.0, 79.4],
]) {
  const [x, z] = east.at(arcade).point(u, v)
  waiting(x, 0, z, arcade.yaw - Math.PI / 2)
}
// Evening visitors admiring KITTE Osaka 1F Atrium "Merry go Christmas 2026" karakuri toy tree
for (const [dx, dz] of [
  [-2.8, -1.6],
  [-1.2, -3.1],
  [1.4, -2.9],
  [3.0, -0.8],
  [2.2, 2.5],
]) {
  waiting(kitteTree.x + dx, 0, kitteTree.z + dz, Math.atan2(-dx, -dz))
}
// Evening visitors taking holiday photos at HEP FIVE BEYOND KAWAII CHRISTMAS 2026 fir tree
for (const [du, dv] of [
  [-2.4, 2.2],
  [-0.8, 3.1],
  [1.1, 2.9],
  [2.6, 1.5],
  [2.2, -1.8],
]) {
  const [x, z] = sitePoint(five, hepTree.u + du, hepTree.v + dv)
  waiting(x, 0, z, five.yaw + Math.atan2(-du, -dv))
}
export const queues = platformQueues((p) => walkY(p.x, p.y, p.z, 0.46) === p.y && paid(p))
function nearestPlatform(p: Pos) {
  let best: number | undefined
  let distance = 11,
    along = 0
  for (const [i, t] of tracks.entries()) {
    if (Math.abs(t.y - p.y) > 2.6) continue
    const q = nearestOnTrack(t, p.x, p.z)
    if (q.along < t.start || q.along > t.end || q.cross * t.side < 0) continue
    const d = Math.abs(q.cross) + Math.abs(t.y - p.y) * 2
    if (d < distance) {
      best = i
      distance = d
      along = q.along
    }
  }
  if (best !== undefined) return { track: tracks[best], along }
}
const ggoNorth3fTerraceWorld = GGO_NORTH_3F_TERRACE_RING.map(([u, v]) => jamToWorld(u, v))
const ggoGate3fWorld = GGO_GATE_3F_OUTLINE.map(([u, v]) =>
  localPoint(southSite.x, southSite.z, southSite.yaw, u, v),
)
const ggoGate3fIndoorWorld = GGO_GATE_3F_INDOOR_OUTLINE.map(([u, v]) =>
  localPoint(southSite.x, southSite.z, southSite.yaw, u, v),
)
const [ggoRenPoolX, ggoRenPoolZ] = localPoint(
  southSite.x,
  southSite.z,
  southSite.yaw,
  GGO_GATE_3F_POOL_FRAME.centerU,
  GGO_GATE_3F_POOL_FRAME.centerV,
)
const [ggoGrandtablesX, ggoGrandtablesZ] = localPoint(southSite.x, southSite.z, southSite.yaw, -20.0, -26.5)
const [ggoBloomingKitchenX, ggoBloomingKitchenZ] = jamToWorld(-21.7, -25.8)
// Grand Front South B1 / 3F-6F warm cafe spots and timber/carpet floor zones (southWing u, v).
const gfoSouthPoint = (u: number, v: number) => localPoint(southWing.x, southWing.z, southWing.yaw, u, v)
const gfoSouthUV = (p: Pos) => localPoint(0, 0, -southWing.yaw, p.x - southWing.x, p.z - southWing.z)
const inUV = ([u, v]: Point, b: { u0: number; u1: number; v0: number; v1: number }) =>
  u >= b.u0 && u <= b.u1 && v >= b.v0 && v <= b.v1
const [gfoRikuroX, gfoRikuroZ] = gfoSouthPoint(15.5, -21.0)
const [gfoFiveranX, gfoFiveranZ] = gfoSouthPoint(18.8, -58.75)
const [gfoMarumoX, gfoMarumoZ] = gfoSouthPoint(18.2, -80.75)
const [gfoAfternoonTeaX, gfoAfternoonTeaZ] = gfoSouthPoint(-44.25, -81.0)
const [gfoStarbucks6fX, gfoStarbucks6fZ] = gfoSouthPoint(21.25, -36.5)
const [gfoSouth7fDiningX, gfoSouth7fDiningZ] = gfoSouthPoint(-4.0, -33.5)
const [gfoSouth7fRubinX, gfoSouth7fRubinZ] = gfoSouthPoint(6.0, -4.0)
const [gfoSouth7fBodegaX, gfoSouth7fBodegaZ] = gfoSouthPoint(18.0, -36.5)
const [gfoSouth7fHakuundaiX, gfoSouth7fHakuundaiZ] = gfoSouthPoint(-42.0, -80.75)
const [gfoSouth8fDiningX, gfoSouth8fDiningZ] = gfoSouthPoint(-4.0, -48.0)
const [gfoSouth8fGimpeiX, gfoSouth8fGimpeiZ] = gfoSouthPoint(-12.0, -80.5)
const [gfoSouth9fCosmoX, gfoSouth9fCosmoZ] = gfoSouthPoint(-2.0, -53.5)
// Grand Front North B1 & 3F-5F dining/cafe spots and parquet/oak/carpet floor zones (northWing u, v).
const gfoNorthUV = (p: Pos) => localPoint(0, 0, -northWing.yaw, p.x - northWing.x, p.z - northWing.z)
const [gfoNorthB1BeerX, gfoNorthB1BeerZ] = northB1ToWorld(14.0, -32.0)
const [gfoNorthB1WineX, gfoNorthB1WineZ] = northB1ToWorld(18.0, -68.0)
const [gfoNorth3fMujiCoffeeX, gfoNorth3fMujiCoffeeZ] = northToWorld(-35.0, -24.5)
const [gfoNorth4fCafeMujiX, gfoNorth4fCafeMujiZ] = northToWorld(-34.0, -29.0)
const [gfoNorth4fShimanoX, gfoNorth4fShimanoZ] = northToWorld(-4.0, -128.0)
const [gfoNorth6fUmekitaX, gfoNorth6fUmekitaZ] = northToWorld(-9.5, -40.0)
const [gfoNorth6fKindaiX, gfoNorth6fKindaiZ] = northToWorld(-14.0, -60.0)
const [gfoNorth6fSeijuroX, gfoNorth6fSeijuroZ] = northToWorld(15.0, -18.0)
const [gfoNorth6fWindowX, gfoNorth6fWindowZ] = northToWorld(-38.0, -34.0)
const [gfoNorth6fRojiuraX, gfoNorth6fRojiuraZ] = northToWorld(-8.0, -12.0)
const [gfoNorth9fCafeX, gfoNorth9fCafeZ] = northToWorld(8.5, -14.0)
// InterContinental Osaka 1F STRESSED & 20F Sky Lobby "Water & Light" / 3-60 / NOKA / Pierre / adee ambience spots.
const [gfoIc1fStressedX, gfoIc1fStressedZ] = icNorthToWorld(12.6, -162.0)
const [gfoIc20WaterX, gfoIc20WaterZ] = icNorthToWorld(GFO_IC_20F_OVAL_CENTER.u, GFO_IC_20F_OVAL_CENTER.v)
const [gfoIc20360X, gfoIc20360Z] = icNorthToWorld(-4.6, -134.8)
const [gfoIc20NokaX, gfoIc20NokaZ] = icNorthToWorld(17.5, -142.0)
const [gfoIc20PierreX, gfoIc20PierreZ] = icNorthToWorld(-4.4, -170.8)
const [gfoIc20AdeeX, gfoIc20AdeeZ] = icNorthToWorld(18.0, -166.0)

const [respireCuocaX, respireCuocaZ] = hoshiPoint(14, -2)

export function ambience(p: Pos, time: number, yaw = 0): ReturnType<WalkMap['ambience']> {
  const gate = gates.some((g) => {
    if (Math.abs(g.y - p.y) > 0.5) return false
    const [u, v] = localPoint(0, 0, -g.yaw, p.x - g.x, p.z - g.z)
    return Math.abs(u) < 0.44 && g.passages.some((lane) => Math.abs(lane.v - v) < lane.clearWidth * 0.5)
  })
  const inogate6f = p.y === 22 && p.x >= -306 && p.x <= -181 && p.z >= -86 && p.z <= -51
  const kitteUpper =
    (p.y === 18 || p.y === 22 || p.y === 26) && p.x >= -301 && p.x <= -179 && p.z >= 50 && p.z <= 113
  const kitteCarpet = p.y === 26 && kitteUpper && p.x <= -241.5 && p.z <= 86.5
  const kitteWood =
    kitteUpper &&
    ((p.y === 18 &&
      ((p.x >= KITTE_AXCROSS_BOUNDS.x0 &&
        p.x <= KITTE_AXCROSS_BOUNDS.x1 &&
        p.z >= KITTE_AXCROSS_BOUNDS.z0 &&
        p.z <= KITTE_AXCROSS_BOUNDS.z1) ||
        (p.x >= -292 && p.x <= -240 && p.z >= 68 && p.z <= 76.5))) ||
      (p.y === 26 &&
        ((p.x >= -210.4 && p.x <= -205.2 && p.z >= 58.2 && p.z <= 86.6) ||
          (p.x >= -230.8 && p.x <= -211.2 && p.z >= 76.5 && p.z <= 81.1))))
  const ggoNorth3fTerrace = p.y === 12 && inRing(ggoNorth3fTerraceWorld, p.x, p.z)
  const ggoSouth3fOpenTerrace =
    p.y === 12 && inRing(ggoGate3fWorld, p.x, p.z) && !inRing(ggoGate3fIndoorWorld, p.x, p.z)
  const gfoSouth9fOutdoor =
    p.y === 33 && gfoSouth9fOutdoorRings.some((ring) => inRing(ring, p.x, p.z))
  const gfoNorth9fOutdoor =
    p.y === 33 && gfoNorth9fOutdoorRings.some((ring) => inRing(ring, p.x, p.z))
  const respire9fOutdoor = p.y === 33 && isRespire9fOutdoor(p.x, p.z)
  const gfoUV = p.y === -6 || p.y === 22 || p.y === 26 || p.y === 29.5 || p.y === 33 ? gfoSouthUV(p) : undefined
  const gfoSouthWood =
    !!gfoUV &&
    ((p.y === -6 && (inUV(gfoUV, RIKURO_ZONE_BOUNDS) || inUV(gfoUV, KEYUCA_ZONE_BOUNDS))) ||
      (p.y === 22 && inUV(gfoUV, GFO_SOUTH_6F_KINO_BOUNDS)) ||
      (p.y === 26 &&
        (inUV(gfoUV, GFO_SOUTH_7F_RUBIN_BOUNDS) ||
          inUV(gfoUV, GFO_SOUTH_7F_BODEGA_BOUNDS) ||
          inUV(gfoUV, GFO_SOUTH_7F_HAKUUNDAI_BOUNDS))) ||
      (p.y === 29.5 && inUV(gfoUV, GFO_SOUTH_8F_GIMPEI_BOUNDS)) ||
      (p.y === 33 && !gfoSouth9fOutdoor && inUV(gfoUV, GFO_SOUTH_9F_COSMOPOLITAN_BOUNDS)))
  const gfoSouthCarpet = !!gfoUV && p.y === 22 && inUV(gfoUV, GFO_SOUTH_6F_OVERLOOK_BOUNDS)
  const gfoNUV =
    p.y === -6 ||
    p.y === 0 ||
    p.y === 12 ||
    p.y === 15 ||
    p.y === 18 ||
    p.y === 22 ||
    p.y === 33 ||
    p.y === 76
      ? gfoNorthUV(p)
      : undefined
  const gfoNorth9fVestibule =
    p.y === 33 && !gfoNorth9fOutdoor && !!gfoNUV && inUV(gfoNUV, GFO_NORTH_9F_VESTIBULE_BOX)
  const gfoNorthCarpet =
    !!gfoNUV &&
    ((p.y === -6 && inUV(gfoNUV, EVENT_LAB_HALL_BOUNDS)) ||
      (p.y === 76 &&
        (inUV(gfoNUV, GFO_IC_20F_ZONES.lounge360Carpet) || inUV(gfoNUV, GFO_IC_20F_ZONES.adeeLoungeRug))))
  const gfoNorthWood =
    !!gfoNUV &&
    ((p.y === -6 && (inUV(gfoNUV, BEER_MUSEUM_BOUNDS) || inUV(gfoNUV, WINE_MUSEUM_BOUNDS))) ||
      (p.y === 0 && inUV(gfoNUV, GFO_IC_1F_STRESSED_BOX)) ||
      (p.y === 12 && inUV(gfoNUV, GFO_NORTH_3F_MUJI_BOUNDS)) ||
      (p.y === 15 &&
        (inUV(gfoNUV, GFO_NORTH_4F_INFILL_BOUNDS) ||
          inUV(gfoNUV, GFO_NORTH_4F_CAFEMUJI_BOUNDS) ||
          inUV(gfoNUV, GFO_NORTH_4F_SHIMANO_BOUNDS))) ||
      (p.y === 18 && gfoNUV[0] >= -49 && gfoNUV[0] <= 30 && gfoNUV[1] >= -188 && gfoNUV[1] <= 4) ||
      (p.y === 22 && (inUV(gfoNUV, GFO_NORTH_6F_KINDAI_BOUNDS) || inUV(gfoNUV, GFO_NORTH_6F_SEIJURO_BOUNDS))))
  const indoor =
    !(inogate6f && p.x < INOGATE_6F_SKY_GARDEN_SPLIT_X) &&
    !ggoNorth3fTerrace &&
    !ggoSouth3fOpenTerrace &&
    !gfoSouth9fOutdoor &&
    !gfoNorth9fOutdoor &&
    !respire9fOutdoor &&
    (p.y < 0 ||
      gfoNorth9fVestibule ||
      areas.some(
        (a) =>
          a.y === p.y &&
          contains(a, p.x, p.z) &&
          ['paid', 'hall', 'underground', 'mall', 'gallery', 'cinema'].includes(a.style),
      ))
  const atRamp = localRamps(p.x, p.z).some(
    (r) => onRamp(r, p.x, p.z) && Math.abs(rampY(r, p.x, p.z) - p.y) < 0.2,
  )
  const style = surfaceAt(p.x, p.y, p.z)?.style
  const floor = atRamp
    ? 'steps'
    : style === 'platform'
      ? 'platform'
      : style === 'cinema' || kitteCarpet || gfoSouthCarpet || gfoNorthCarpet
        ? 'carpet'
        : inogate6f ||
            kitteWood ||
            gfoSouthWood ||
            gfoNorthWood ||
            ggoNorth3fTerrace ||
            (p.y === 29.5 && p.x >= 184 && p.x <= 294 && p.z >= 32 && p.z <= 180) ||
            style === 'deck' ||
            style === 'roofGarden'
          ? 'wood'
          : style === 'park'
            ? 'park'
            : style === 'cross'
              ? 'asphalt'
              : 'stone'
  const falloff = (x: number, z: number, r: number) => Math.max(0, 1 - Math.hypot(x - p.x, z - p.z, p.y) / r)
  const localSpot = (x: number, y: number, z: number, r: number, yBand = 2.6) =>
    Math.abs(p.y - y) > yBand ? 0 : Math.max(0, 1 - Math.hypot(x - p.x, z - p.z) / r)
  const cascade = p.y < -6.2 ? 0 : 0.84 * falloff(-79, -144, 20)
  const water =
    p.y < -0.2
      ? cascade
      : Math.max(
          cascade,
          falloff(-67, -403, 27),
          falloff(-200, -297, 29),
          waterOn(time) ? falloff(waterFrame.x, waterFrame.z, 15) * 0.58 : 0,
          falloff(-314, -506, 21) * 0.67,
          localSpot(ggoRenPoolX, 12, ggoRenPoolZ, 28, 2.4) * 0.58,
          localSpot(gfoIc20WaterX, 76, gfoIc20WaterZ, 18, 2.4) * 0.34,
        )
  const rink = localSpot(iceRinkSite.x, 0, iceRinkSite.z, 26, 3.2)
  const [hkPlazaX, hkPlazaZ] = hankyuLocal(-25, 66)
  const [hkMarufukuX, hkMarufukuZ] = hankyuLocal(-48, 84)
  const [hkStarbucksX, hkStarbucksZ] = hankyuLocal(-3, 72)
  const [hkUnirX, hkUnirZ] = hankyuLocal(-25, 31)
  const dining = Math.max(
    localSpot(355, -12, -200, 34),
    localSpot(-60, -12, -84, 52),
    localSpot(13.4, -12, -84.5, 34),
    localSpot(75, -12, -84.5, 48),
    localSpot(-287.3, -6, -213.7, 30),
    localSpot(143.0, -6, 293.7, 24),
    localSpot(228.1, -6, 81.7, 26),
    localSpot(-189.9, 6, -159.8, 22),
    localSpot(-224, 12, -68.5, 24, 1.8),
    localSpot(-242, 15, -69.3, 24, 1.8),
    localSpot(-223, 18, -67.7, 24, 1.8),
    localSpot(-246.8, 22, -67.2, 26, 1.8),
    localSpot(-198.0, 22, -73.0, 20, 1.8),
    localSpot(-264.0, -6, 84.0, 34, 2.2),
    localSpot(-222.0, -6, 90.0, 24, 2.2),
    localSpot(-258.0, 18, 72.2, 42, 1.8),
    localSpot(-198.0, 18, 75.0, 22, 1.8),
    localSpot(-232.0, 22, 78.0, 52, 1.8),
    localSpot(-218.0, 26, 68.8, 22, 1.8),
    localSpot(-198.0, 26, 72.0, 20, 1.8),
    localSpot(ggoGrandtablesX, 12, ggoGrandtablesZ, 28, 2.0) * 0.65,
    localSpot(ggoBloomingKitchenX, 12, ggoBloomingKitchenZ, 22, 2.0) * 0.62,
    localSpot(gfoRikuroX, -6, gfoRikuroZ, 26, 2.2),
    localSpot(gfoFiveranX, -6, gfoFiveranZ, 16, 2.2) * 0.8,
    localSpot(gfoMarumoX, -6, gfoMarumoZ, 16, 2.2) * 0.8,
    localSpot(gfoAfternoonTeaX, 12, gfoAfternoonTeaZ, 18, 1.4),
    localSpot(gfoStarbucks6fX, 22, gfoStarbucks6fZ, 18, 1.8),
    localSpot(gfoSouth7fDiningX, 26, gfoSouth7fDiningZ, 34, 1.6),
    localSpot(gfoSouth7fRubinX, 26, gfoSouth7fRubinZ, 24, 1.6),
    localSpot(gfoSouth7fBodegaX, 26, gfoSouth7fBodegaZ, 24, 1.6),
    localSpot(gfoSouth7fHakuundaiX, 26, gfoSouth7fHakuundaiZ, 22, 1.6),
    localSpot(gfoSouth8fDiningX, 29.5, gfoSouth8fDiningZ, 38, 1.6),
    localSpot(gfoSouth8fGimpeiX, 29.5, gfoSouth8fGimpeiZ, 24, 1.6),
    localSpot(gfoSouth9fCosmoX, 33, gfoSouth9fCosmoZ, 26, 2.0),
    localSpot(gfoNorthB1BeerX, -6, gfoNorthB1BeerZ, 26, 2.2),
    localSpot(gfoNorthB1WineX, -6, gfoNorthB1WineZ, 18, 2.2) * 0.8,
    localSpot(gfoNorth3fMujiCoffeeX, 12, gfoNorth3fMujiCoffeeZ, 18, 1.4) * 0.75,
    localSpot(gfoNorth4fCafeMujiX, 15, gfoNorth4fCafeMujiZ, 24, 1.4),
    localSpot(gfoNorth4fShimanoX, 15, gfoNorth4fShimanoZ, 20, 1.4) * 0.85,
    localSpot(gfoNorth6fUmekitaX, 22, gfoNorth6fUmekitaZ, 38, 1.8),
    localSpot(gfoNorth6fKindaiX, 22, gfoNorth6fKindaiZ, 26, 1.8),
    localSpot(gfoNorth6fSeijuroX, 22, gfoNorth6fSeijuroZ, 28, 1.8),
    localSpot(gfoNorth6fWindowX, 22, gfoNorth6fWindowZ, 32, 1.8),
    localSpot(gfoNorth6fRojiuraX, 22, gfoNorth6fRojiuraZ, 30, 1.8),
    localSpot(gfoNorth9fCafeX, 33, gfoNorth9fCafeZ, 18, 2.0) * 0.75,
    localSpot(gfoIc1fStressedX, 0, gfoIc1fStressedZ, 18, 2.2) * 0.72,
    localSpot(gfoIc20360X, 76, gfoIc20360Z, 18, 2.2) * 0.78,
    localSpot(gfoIc20NokaX, 76, gfoIc20NokaZ, 22, 2.2) * 0.88,
    localSpot(gfoIc20PierreX, 76, gfoIc20PierreZ, 18, 2.2) * 0.74,
    localSpot(gfoIc20AdeeX, 76, gfoIc20AdeeZ, 20, 2.2) * 0.84,
    localSpot(hkMarufukuX, HANKYU_9F_Y, hkMarufukuZ, 22, 2.4),
    localSpot(hkStarbucksX, HANKYU_9F_Y, hkStarbucksZ, 20, 2.4),
    localSpot(hkUnirX, HANKYU_10F_Y, hkUnirZ, 20, 2.4),
    localSpot(222.0, 12, 90.1, 18, 1.8),
    localSpot(219.0, 15, 57.1, 18, 1.8),
    localSpot(219.4, 18, 60.4, 20, 2.0),
    localSpot(214.0, 22, 57.4, 18, 2.0),
    localSpot(251.2, 26, 137.6, 20, 2.0),
    localSpot(251.8, 29.5, 138.1, 18, 2.0),
    localSpot(232.0, 51, 95.0, 58, 2.4),
    localSpot(232.4, 56, 108.4, 48, 2.4),
    localSpot(0, 39, -76, 68, 2.2),
    localSpot(82, -12, 212, 54, 2.2),
    localSpot(90, 33, 215, 56, 2.4),
    localSpot(115.5, 33, 212.5, 38, 2.4),
    localSpot(132, 29.5, -148, 44, 1.8),
    localSpot(172, 29.5, -148, 34, 1.8),
    localSpot(respireCuocaX, 33, respireCuocaZ, 22, 2.4),
  )
  const carillon = Math.max(
    localSpot(carillonPlaza.x, carillonPlaza.y, carillonPlaza.z, 22),
    localSpot(0, 18, 8, 22),
  )
  const [gfTreeX, gfTreeZ] = grand.at(northWing).point(forestTreeCenter.u, forestTreeCenter.v)
  const [skyTreeX, skyTreeZ] = sitePoint(sky, skyTree.x, skyTree.z)
  const [hankyuRibbonX, hankyuRibbonZ] = east.at(arcade).point(0, 46)
  const [hepTreeX, hepTreeZ] = sitePoint(five, hepTree.u, hepTree.v)
  const [nuTreeX, nuTreeZ] = east.at(nu).point(nuTree.u, nuTree.v)
  const festive = Math.max(
    localSpot(0, 18, 8, 26),
    localSpot(skyTreeX, 0, skyTreeZ, 32),
    localSpot(gfTreeX, 0, gfTreeZ, 28, 7.2),
    localSpot(hankyuRibbonX, 0, hankyuRibbonZ, 28),
    localSpot(hkPlazaX, HANKYU_9F_Y, hkPlazaZ, 44, 9.0),
    localSpot(hkPlazaX, 45, hkPlazaZ, 36, 5.0) * 0.72,
    localSpot(hkPlazaX, 51, hkPlazaZ, 36, 5.0) * 0.68,
    localSpot(kitteTree.x, 0, kitteTree.z, 22),
    localSpot(hepTreeX, 0, hepTreeZ, 22),
    localSpot(nuTreeX, 0, nuTreeZ, 20),
    localSpot(-17.0, -6, 372.9, 22),
  )
  const side = (x: number, z: number) =>
    Math.tanh(((x - p.x) * Math.cos(yaw) + (z - p.z) * Math.sin(yaw)) / 12)
  const vehicle = p.y >= 0 ? streetMap.vehicle : undefined
  const traffic = vehicle
    ? falloff(vehicle.x, vehicle.z, 46) ** 2 * (0.28 + vehicle.speed / 13) * (indoor ? 0.11 : 1)
    : 0
  const trafficPan = vehicle ? side(vehicle.x, vehicle.z) : 0
  const local = { gate, indoor, traffic, trafficPan, water, outside: indoor ? 0 : 1, rink, dining, carillon, festive }
  const adjacent = nearestPlatform(p)
  if (!adjacent) return { ...local, floor, speed: 0, doors: 0, pan: 0 }
  const { track, along } = adjacent
  const state = trainState(track, time)
  const { speed, doors, activeTrip } = state
  const relative = trainCentre(track, state) - along
  const source = trackAt(track, along + Math.max(-24, Math.min(24, relative)))
  return {
    ...local,
    floor,
    platform: track.number,
    line: activeTrip.destination,
    speed: speed / (1 + Math.abs(relative) / 125),
    doors,
    pan: side(source.x, source.z),
  }
}
export function enclosure(a: Area) {
  if (
    a.style === 'subway' ||
    a.style === 'footbridge' ||
    a.style === 'roofGarden' ||
    a.style === 'sidewalk' ||
    (a.y === 0 && a.style === 'deck')
  )
    return
  if (a.y === 6 && a.style === 'mall' && a.x0 >= -120 && a.x1 <= 122 && a.z0 >= -104 && a.z1 <= -60) return
  if (
    (a.ring && !['underground', 'paid', 'hall'].includes(a.style)) ||
    a.style === 'gallery' ||
    a.style === 'square' ||
    a.style === 'platform' ||
    a.style === 'plaza' ||
    a.style === 'bridge'
  )
    return
  const indoor = ['underground', 'mall', 'hall', 'paid'].includes(a.style)
  const atrium =
    indoor && ((a.y === 6 && a.z0 <= -100) || (a.y === 0 && a.x0 === -214) || (a.y === -6 && a.z1 === 285))
  const height = indoor ? (a.y === 0 ? 4.05 : a.y === 3 ? 2.68 : a.y === -6 ? 4.34 : 5.12) : 1.08
  return { indoor, height, atrium }
}
export function boundary(
  a: Area,
  callback: (x: number, z: number, X: number, Z: number, rotation: number) => void,
) {
  if (a.ring) {
    for (let i = 0; i < a.ring.length; i++) {
      const [x, z] = a.ring[i],
        [X, Z] = a.ring[(i + 1) % a.ring.length]
      const dx = X - x,
        dz = Z - z,
        len = Math.hypot(dx, dz),
        n = Math.ceil(len * 2)
      let begin = -1
      for (let j = 0; j <= n; j++) {
        const u = x + (dx * (j + 0.5)) / n + (0.25 * dz) / len,
          v = z + (dz * (j + 0.5)) / n - (0.25 * dx) / len
        if (
          j < n &&
          !areas.some((o) => o !== a && o.y === a.y && contains(o, u, v)) &&
          !ramps.some((r) => (a.y === r.from.y || a.y === r.to.y) && onRamp(r, u, v, 0.28)) &&
          walkY(u, a.y, v, 0) == null
        ) {
          if (begin < 0) begin = j
        } else if (begin >= 0) {
          callback(
            x + (dx * begin) / n,
            z + (dz * begin) / n,
            x + (dx * j) / n,
            z + (dz * j) / n,
            Math.atan2(-dz, dx),
          )
          begin = -1
        }
      }
    }
    return
  }
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2,
      dx = Math.round(Math.sin(angle)),
      dz = Math.round(Math.cos(angle))
    const length = i % 2 ? a.z1 - a.z0 : a.x1 - a.x0,
      x = i === 1 ? a.x1 : a.x0,
      z = i === 0 ? a.z1 : a.z0
    const n = Math.ceil(length * 2)
    let start = -1
    for (let j = 0; j <= n; j++) {
      const t = ((j + 0.5) * length) / n,
        u = x + Math.abs(dz) * t + dx * 0.25,
        v = z + Math.abs(dx) * t + dz * 0.25
      if (
        j < n &&
        !areas.some((o) => o.y === a.y && within(o, u, v) && (!o.ring || inRing(o.ring, u, v))) &&
        !ramps.some((r) => (a.y === r.from.y || a.y === r.to.y) && onRamp(r, u, v, 0.28)) &&
        walkY(u, a.y, v, 0) == null &&
        walkY(u - 0.38 * Math.abs(dz), a.y, v - 0.38 * Math.abs(dx), 0) == null &&
        walkY(u + 0.38 * Math.abs(dz), a.y, v + 0.38 * Math.abs(dx), 0) == null
      ) {
        if (start < 0) start = j
      } else if (start >= 0) {
        callback(
          x + (Math.abs(dz) * start * length) / n,
          z + (Math.abs(dx) * start * length) / n,
          x + (Math.abs(dz) * j * length) / n,
          z + (Math.abs(dx) * j * length) / n,
          angle,
        )
        start = -1
      }
    }
  }
}
const paidLiftPins = new Set(allPaidLiftPlans.flatMap((p) => p.pins))
const publicLiftPins = new Set(allPublicBankLiftPlans.flatMap((p) => p.pins))
const publicLiftBanks = {
  lifts: allPublicBankLifts,
}
const publicLiftDoors = [...publicLiftPins].map((pin) => ({ pin, bank: liftAt(publicLiftBanks, pin) }))
const paidBanks = { lifts: allPaidBankLifts }
const paidDoors = [...paidLiftPins].map((pin) => ({ pin, bank: liftAt(paidBanks, pin) }))
const jrGateIds = new Set([
  'centralGate',
  'midosujiGate',
  'sakurabashiGate',
  'westGate',
  'bridgeGate',
  'umekitaGate',
  'southTicketGate',
  'ekiMarcheGate',
])
const paidPin = new Map(places.map((a) => [a, paid(a)]))
const concourseZones = [tabidachiApron, southExitAisle, ...centralPassages]
const publicBridge = areas.filter((a) => a.y === 12 && a.style === 'bridge' && !a.paid)
const paidBridge = areas.filter((a) => a.y === 12 && a.style === 'bridge' && a.paid)
const bridgeHall = places.find((a) => a.id === 'bridgeHall3f')!
const expressMarker = places.find((a) => a.id === 'expressCafe')!
const midoLoopMarker = places.find((a) => a.id === 'midoLoopM2')!
const ekiMarker = places.find((a) => a.id === 'ekiMarche')!
const ekiGate = places.find((a) => a.id === 'ekiMarcheGate')!
const jrBusMarker = places.find((a) => a.id === 'jrBus')!
const jrBusArrivalEastMarker = places.find((a) => a.id === 'jrBusArrivalEast')!
const sakurabashiGateMarker = places.find((a) => a.id === 'sakurabashiGate')!
const tokiGallery = [
  ...areas.filter((a) => a.y === 18 && a.style === 'plaza' && !tokiPlazaPlan.areas.includes(a)),
  ...northRoof.areas.filter((a) => a.y === 18),
]
const tokiFlights = ramps.filter((r) => r.from.y === 12 && r.to.y === 18 && tokiGallery.some((a) =>
  contains(a, r.to.x, r.to.z, 0.12),
))
const plazaMarker = places.find((a) => a.id === 'tokiPlaza')!
const southMarker = places.find((a) => a.id === 'southTicketGate')!
const crossingMarker = jrCrossingPlan.pins[0]
const crossingArea = { ...crossing, y: crossingMarker.y }
const bridgeLandmarks = ['northSouthBridge', 'bridgeGate', 'eastSkyDeck', 'eastSkyCorridor', 'westSkyCorridor']
  .map((id) => places.find((a) => a.id === id)!)
const customerAreas = indexAt(
  places.flatMap((place) => (place.arrival ?? []).map((area) => ({ place, area }))),
  (item) => item.area,
)
const platformShops = places.filter(
  (a) => !a.arrival && (a.y === 6 || a.y === -12) && !a.id.startsWith('track') && !paidLiftPins.has(a) && paidPin.get(a),
)
export function zone(p: Pos) {
  const streetExit = streetExitOnFlight(p)
  if (streetExit) return streetExit
  const floor = levels[floorIndex(p.y, p)]
  const inPaid = paid(p)
  for (const { place, area } of customerAreas(p.x, p.z)) {
    if (area.y === p.y && paidPin.get(place) === inPaid && inArrival(p, place.arrival!)) return place
  }
  if (inPaid) {
    const lift = liftAt(paidBanks, p)
    if (lift) {
      const door = paidDoors.find(({ pin, bank }) => pin.y === p.y && bank === lift)
      if (door) return door.pin
    }
    if (
      (p.y === linkHall.y && contains(linkHall, p.x, p.z)) ||
      transferPlan.ramps.some((r) => onRamp(r, p.x, p.z) && Math.abs(p.y - rampY(r, p.x, p.z)) < 0.2)
    )
      return linkPin
    // On a flight the HUD uses the current landing, not a public shop
    // several halls away that happens to share the displayed floor.
    if (
      floor === 0 &&
      escalatorBanks.some((bank) =>
        bank.ramps.some((r) => {
          const t = along(r, p.x, p.z)
          // Include the flat comb, newels and warning strip at the foot.
          return (
            t >= -1.55 &&
            t <= r.length &&
            Math.abs(across(r, p.x, p.z)) <= r.w &&
            Math.abs(Math.max(0, rampY(r, p.x, p.z)) - p.y) < 0.2
          )
        }),
      )
    )
      return transferHall
    if (floor === crossingArea.y && contains(crossingArea, p.x, p.z)) return crossingMarker
    if (floor === midoLoopMarker.y && midoLoopAprons.some((a) => contains(a, p.x, p.z))) return midoLoopMarker
    if (floor === bridgeHall.y && paidBridge.some((a) => contains(a, p.x, p.z)))
      return contains(expressRoom, p.x, p.z) ? expressMarker : bridgeHall
    if (floor === 6 || floor === -12) {
      const shop = platformShops.find((a) => a.y === floor && Math.hypot(a.x - p.x, a.z - p.z) < 3.5)
      if (shop) return shop
      const platform = nearestPlatform(p.y === floor ? p : { x: p.x, y: floor, z: p.z })
      if (platform) return places.find((a) => a.id === 'track' + platform.track.number)!
      if (floor === 6) {
        const deck = westDecks.find(
          (d) => p.x >= d.x0 - 0.2 && p.x <= d.x1 + 0.2 && p.z >= d.z0 - 0.2 && p.z <= d.z1 + 0.2,
        )
        if (deck) return places.find((a) => a.id === 'track' + deck.platform)!
      }
    }
  }
  if (!inPaid) {
    const south = southPassageZone(p, southMarker)
    if (south) return south
    const plaza = plazaOnFlight(p, floor, localRamps(p.x, p.z))
    if (plaza) return plaza
    const pubLift = liftAt(publicLiftBanks, p)
    if (pubLift) {
      const door = publicLiftDoors.find(({ pin, bank }) => pin.y === p.y && bank === pubLift)
      if (door) return door.pin
    }
    if (floor === 0) {
      for (const a of concourseZones) if (contains(a.area,p.x,p.z)) return a.pin
      if (ekiMarchePlan.areas.some((a) => a.y === floor && contains(a, p.x, p.z)))
        return Math.hypot(p.x - ekiGate.x, p.z - ekiGate.z) < 4 ? ekiGate : ekiMarker
      if (p.x >= -136 && p.x <= 118 && p.z >= -112 && p.z < -82.15)
        return p.x > 88 ? jrBusArrivalEastMarker : jrBusMarker
      if (p.x >= -146.5 && p.x < -122 && p.z >= -59 && p.z <= 62) return sakurabashiGateMarker
    }
    if (floor === 12 && atriumLiftPlan.areas.some((a) => a.y === floor && contains(a, p.x, p.z)))
      return bridgeLandmarks[3]
    if (floor === 12 && publicBridge.some((a) => contains(a, p.x, p.z))) {
      const [bridge, gate, deck, east, west] = bridgeLandmarks
      if (Math.hypot(gate.x - p.x, gate.z - p.z) < 9) return gate
      if (skyCorridor.areas.some((a) => a.y === floor && contains(a, p.x, p.z))) {
        if (p.x < bridge.x) return west
        return Math.abs(p.x - deck.x) < 12 ? deck : east
      }
      return bridge
    }
    if (floor === 18 && (
      tokiGallery.some((a) => contains(a, p.x, p.z)) ||
      tokiFlights.some((r) => onRamp(r, p.x, p.z))
    )) return plazaMarker
    if (floor === 33 && gfoSouth9fOutdoorRings.some((ring) => inRing(ring, p.x, p.z))) {
      return places.find((a) => a.id === 'gfoSouth9fTerrace')!
    }
    if (floor === 33 && gfoNorth9fOutdoorRings.some((ring) => inRing(ring, p.x, p.z))) {
      const west = places.find((a) => a.id === 'gfoNorth9fTerraceWest')
      if (west && Math.hypot(west.x - p.x, west.z - p.z) < 0.5) return west
      return places.find((a) => a.id === 'gfoNorth9fTerrace')!
    }
  }
  let best = places[0],
    dist = Infinity
  for (const a of places) {
    if (a.y !== floor && !(floor === 3 && a.y === 0)) continue
    if (a.arrival) continue
    if (paidLiftPins.has(a) || publicLiftPins.has(a)) continue
    if (a.id.startsWith('track')) continue
    const aPaid = paidPin.get(a) ?? false
    if (!inPaid && aPaid) continue
    if (inPaid && !aPaid && !jrGateIds.has(a.id)) continue
    const d = Math.hypot(a.x - p.x, a.z - p.z) + (a.y !== floor ? 35 : 0)
    if (d < dist) {
      dist = d
      best = a
    }
  }
  return best
}
