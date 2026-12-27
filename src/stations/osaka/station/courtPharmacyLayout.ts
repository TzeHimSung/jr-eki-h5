import { footprint, type Point, type Seat, type Spawn } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { chair } from '../../../kit/seating.ts'
import { customerArea } from './diningLayout.ts'

export const pharmacyBounds = { y:0,x0:41.37,x1:47.14,z0:40.66,z1:50.893 }
export const pharmacyPlan = floorplan()
const { y,x0,x1,z0,z1 } = pharmacyBounds
const g = pharmacyPlan.at()
export const pharmacyShell = { wall:0.21,h:4.17,floor:0.026 }
const { wall,h } = pharmacyShell
const west = x0+wall, east = x1-wall, north = z0+wall, south = z1-wall

// Central Court 27. The northwest splay follows the old structural
// plan, not its tenant labels. Only the north opening has a sliding leaf.
export const prescriptionDoor = {
  id:'courtPrescription',x:43.385,z:z0+wall/2,y,yaw:Math.PI,width:1.68,height:2.446,
  pocket:-1 as const,trim:0xb9bfc0,stripe:0xe42447,
}
export const pharmacyEntrance = {x:x1-wall/2,z:47.52,yaw:Math.PI/2,width:2.4,height:2.528}
const rx = prescriptionDoor, shop = pharmacyEntrance
const bendX = 42.028, bendZ = 42.125
export const pharmacyOutline: Point[] = [[x0,bendZ],[bendX,z0],[x1,z0],[x1,z1],[x0,z1]]
export const pharmacyChamfer: Point[] = [[x0,bendZ],[bendX,z0],[bendX,north],[west,bendZ]]
pharmacyPlan.fixtures.push({...footprint(y,pharmacyChamfer),height:h})

function fixture(x0:number,x1:number,z0:number,z1:number,height=h) {
  pharmacyPlan.fixtures.push({x0,x1,z0,z1,y,height})
  return {x:(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,d:z1-z0,h:height}
}
export type PharmacyFixture = ReturnType<typeof fixture>
const panel = 1.034, windowEnd = 46.338
const doorWest = rx.x-rx.width/2, doorEast = rx.x+rx.width/2
const mainNorth = shop.z-shop.width/2, mainSouth = shop.z+shop.width/2
export const pharmacyWalls = [
  fixture(x0,west,bendZ,z1),
  fixture(west,east,south,z1),
  fixture(bendX,doorWest,z0,north),
  fixture(windowEnd,x1,z0,north),
  fixture(east,x1,north,mainNorth-panel),
  fixture(east,x1,mainSouth+panel,z1),
]
export const pharmacyWindow = fixture(doorEast,windowEnd,z0,north)
export const pharmacyReturns = [
  fixture(east,x1,mainNorth-panel,mainNorth),
  fixture(east,x1,mainSouth,mainSouth+panel),
]

// From the north the cashier is on the left of prescription reception.
// The passage between this counter and the waiting-room shelf is shared.
const split = 43.254, back = 44.938, shelfEnd = 50.151, waitingEnd = 44.048
export const pharmacyCounter = fixture(west,43.622,split,back,2.161)
export const pharmacyRacks = {
  waiting:fixture(45.302,east,43.343,waitingEnd,1.58),
  beauty:fixture(46.499,east,waitingEnd,45.502,2.21),
  baskets:fixture(46.52,east,45.541,46.179,1.016),
  sale:fixture(46.549,east,48.844,49.927,1.701),
  west:fixture(west,42.006,back,shelfEnd,2.246),
  south:fixture(west,east,shelfEnd,south,2.246),
}
export const pharmacyIsland = { x:44.32,z:shop.z,w:1.298,d:1.862,h:2.209,sides:24 }
const island = pharmacyIsland
const rim = Array.from({length:island.sides},(_,i):Point=>{
  const a = i*2*Math.PI/island.sides
  return [island.x+island.w/2*Math.cos(a),island.z+island.d/2*Math.sin(a)]
})
pharmacyPlan.fixtures.push({...footprint(y,rim),height:island.h})

export const pharmacySeats: Seat[] = []
const chairs = {x:pharmacyWindow.x,z:north+0.342,yaw:0}
const enclosure: Point[] = [[west,bendZ],[bendX,north],[east,north],[east,south],[west,south]]
for(const i of [-1,0,1]) {
  const u = i*0.638
  const seat = chair(chairs,rx.id+':'+(i+2),y,u,0,0,0.472,u,1.014)
  seat.enclosure = enclosure
  pharmacySeats.push(seat)
  g.block(y,seat.x,seat.z,0.531,0.544,0,0.873)
}
export const pharmacyStaff: (Spawn & { role:'retail' })[] = [-1,1].map(s=>({
  x:pharmacyCounter.x+s*0.491,z:pharmacyCounter.z+0.107,y,yaw:Math.PI,role:'retail',
}))

const waiting = footprint(y,[[west,bendZ],[bendX,north],[east,north],[east,split],[west,split]])
const sales = { y,x0:west,x1:east,z0:split,z1:south }
g.pin(y,45.92,shop.z,'courtPharmacy','mall',
  'Cocokara Fine 药妆 · JR 大阪站店','Cocokara Fine Pharmacy · JR Osaka Station','ココカラファイン薬局JR大阪駅店',
  '中央厅 CROST 梯口东侧。药妆入口朝向南北通道，绕过椭圆货架可到处方柜台。',
  'East of the CROST stairs. The sales entrance faces the north-south passage. The aisle around the oval display leads to prescriptions.',
  {arrival:[customerArea(pharmacyPlan,sales,[waiting])],
    aliases:['ココカラファイン薬局','ココカラファイン薬局 JR大阪駅店','Cocokara Fine','Cocokara Fine Pharmacy','CocokaraFine','药妆店','药房','drugstore']})
g.pin(y,43.15,42.24,rx.id,'mall',
  'Cocokara Fine · 处方柜台与等候区','Cocokara Fine · Prescription Counter','ココカラファイン薬局JR大阪駅店 処方せん受付',
  '面向中央厅横廊的玻璃自动门内，左边是等候椅，前方是处方柜台。也可从药妆区进入。',
  'Inside the north sliding door on the cross-aisle. Waiting chairs are on the left, with the prescription counter ahead.',
  {arrival:[customerArea(pharmacyPlan,waiting)],
    aliases:['処方せん受付','処方箋','保険薬局','調剤薬局','处方药','调剂药房','prescriptions','dispensary']})

export const pharmacyViews = [
  ['court-pharmacy-east',49.976,0,47.202,44.42,47.58,-0.084,1.919],
  ['court-pharmacy-north',44.01,0,37.18,44.104,41.29,-0.097,1.713],
  ['court-pharmacy-counter',43.592,0,41.609,42.506,43.644,0.024,1.027],
  ['court-pharmacy-seats',44.268,0,42.982,45.614,41.239,0.238,0.987],
  ['court-pharmacy-island',45.703,0,45.712,44.001,47.705,0.103,1.066],
  ['court-pharmacy-south',42.894,0,47.936,44.886,50.206,0.078,1.185],
  ['court-pharmacy-exit',45.739,0,48.107,47.679,47.202,0.044,0.942],
] as const
