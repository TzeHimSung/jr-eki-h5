// Single source of truth aggregating Osaka Station's 55 interactive lift banks
// (22 paid JR barrier-free lifts + 33 public commercial/interchange lifts; 204 landings).
import { southExpress } from '../districts/south/sunLayout.ts'
import { westCorridorLift, westCorridorLiftPlan } from '../station/skyCorridorLayout.ts'
import { transferLifts, transferPlan } from '../station/westTransferLayout.ts'
import { atriumLift, atriumLiftPlan } from './atriumLiftLayout.ts'
import { bridgeLiftPlan, bridgeLifts } from './bridgeLiftLayout.ts'
import { carillonLift, carillonLiftPlan } from './carillonLiftLayout.ts'
import { cinemaLift, cinemaLiftPlan } from './cinemaLiftLayout.ts'
import {
  daimaruInteriorLiftPlaces,
  daimaruInteriorLiftPlans,
  daimaruInteriorLifts,
} from './daimaruInteriorLiftsLayout.ts'
import { deptStoreLiftPlan, deptStoreLifts } from './deptStoreLiftLayout.ts'
import { ggoLiftPlan, ggoLifts } from './ggoLiftLayout.ts'
import { grandFrontLiftPlan, grandFrontLifts } from './grandFrontLiftLayout.ts'
import {
  granviaExpressLift,
  granviaExpressLiftPlaces,
  granviaExpressLiftPlan,
} from './granviaExpressLiftLayout.ts'
import { herbisLift, herbisLink } from './herbisLiftLayout.ts'
import { inogateLiftPlan, inogateLifts } from './inogateLiftLayout.ts'
import { jrLiftPlan, jrLifts } from './jrLiftLayout.ts'
import { kitteLiftPlan, kitteLifts } from './kitteLiftLayout.ts'
import { linksLiftPlan, linksLifts } from './linksLiftLayout.ts'
import { lucuaInteriorLifts, lucuaInteriorLiftsPlan } from './lucuaInteriorLiftsLayout.ts'
import { sanbangaiLift, sanbangaiLiftPlan } from './sanbangaiLiftLayout.ts'
import { southGateBridgeLift, southGateBridgeLiftPlan } from './southGateBridgeLiftLayout.ts'
import { southGateLiftU, southGateLiftUPlan } from './southGateLiftULayout.ts'
import { southLocalLift, southLocalLiftPlan } from './southLocalLiftLayout.ts'
import { terminalLiftPlan, terminalLifts } from './terminalLiftLayout.ts'
import { umekitaNorthLiftPlan, umekitaNorthLifts } from './umekitaNorthLiftLayout.ts'
import { undergroundPublicLiftPlan, undergroundPublicLifts } from './undergroundPublicLiftLayout.ts'
import { eastLandmarkLiftPlan, eastLandmarkLifts } from './eastLandmarkLiftLayout.ts'
import { westLiftPlan, westLifts } from './westLiftLayout.ts'

export const commercialPublicLifts = [
  atriumLift,
  carillonLift,
  cinemaLift,
  ...kitteLifts,
  ...linksLifts,
  sanbangaiLift,
  ...inogateLifts,
  ...ggoLifts,
  ...grandFrontLifts,
  ...umekitaNorthLifts,
  ...deptStoreLifts,
  ...terminalLifts,
  southGateBridgeLift,
  southGateLiftU,
  southLocalLift,
  ...lucuaInteriorLifts,
  ...daimaruInteriorLifts,
  granviaExpressLift,
  ...undergroundPublicLifts,
  ...eastLandmarkLifts,
]

export const commercialPublicLiftPlans = [
  atriumLiftPlan,
  carillonLiftPlan,
  cinemaLiftPlan,
  kitteLiftPlan,
  linksLiftPlan,
  sanbangaiLiftPlan,
  inogateLiftPlan,
  ggoLiftPlan,
  grandFrontLiftPlan,
  umekitaNorthLiftPlan,
  deptStoreLiftPlan,
  terminalLiftPlan,
  southGateBridgeLiftPlan,
  southGateLiftUPlan,
  southLocalLiftPlan,
  lucuaInteriorLiftsPlan,
  ...daimaruInteriorLiftPlans,
  granviaExpressLiftPlan,
  undergroundPublicLiftPlan,
  eastLandmarkLiftPlan,
]

export const paidStationLiftPlans = [westLiftPlan, bridgeLiftPlan]

export const allPublicBankLifts = [...commercialPublicLifts, westCorridorLift]

export const allPublicBankLiftPlans = [...commercialPublicLiftPlans, westCorridorLiftPlan]

export const allPaidBankLifts = [...jrLifts, ...westLifts, ...bridgeLifts, ...transferLifts]

export const allPaidLiftPlans = [jrLiftPlan, ...paidStationLiftPlans, transferPlan]

export const osakaLifts = [
  southExpress,
  ...jrLifts,
  herbisLift,
  ...transferLifts,
  ...westLifts,
  ...bridgeLifts,
  ...commercialPublicLifts,
  westCorridorLift,
]

export {
  jrLiftPlan,
  herbisLink,
  westLiftPlan,
  bridgeLiftPlan,
  transferPlan,
  westCorridorLiftPlan,
  daimaruInteriorLiftPlaces,
  granviaExpressLiftPlaces,
}
