import { orientedRect, type Rect, type Seat } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { chair } from '../../../kit/seating.ts'
import { customerArea, encloseSeats } from './diningLayout.ts'

// 2025-03-10 renovation. The waiting line turns around a four-person
// standing island. The remaining places are on the two wall counters.
export const menyaPlan = floorplan()
const center = {x:61.648,z:11.088,yaw:Math.PI/2,width:8.3,depth:8.453,height:3.67}
const g=menyaPlan.at(center)
const id='menyaOsaka'
function portion(u:number,v:number,w:number,d:number):Rect {
  const [x,z]=g.point(u,v)
  return orientedRect(0,x,z,w,d,center.yaw)
}
export const menyaStanding = {u:0, v:-3.54, w:1.31, d:1.806}
export const menyaRow = {side:3.051, seatHeight:0.49, positions:Array.from({length:7},(_,i)=>-1.517-i*0.682)}
export const menyaTicketU = [-1.78,1.78]
export const menyaOsakaCutSpec = { center }
export const menyaSeats:Seat[]=[]
export const menyaInset=0.119
// The leaves slide behind the ticket machines, inside the jamb's
// collision depth even while closing at the side of the doorway.
const jambDepth=0.934
const [dx,dz]=g.point(0,-jambDepth+0.032)
export const menyaDoor={x:dx,z:dz,y:0,yaw:center.yaw,id,width:2.261,height:2.144,
  outer:2.064,inner:1.42,trim:0xc5aa7b,stripe:0xefe5d3}
g.block(0,0,-7.309,center.width,2.288,0,center.height)
g.block(0,0,menyaStanding.v,menyaStanding.w,menyaStanding.d,0,1.823)
for(const s of [-1,1]){
  g.block(0,s*3.957,-3.067,0.386,6.194,0,center.height)
  g.block(0,s*2.65,-jambDepth/2,3,jambDepth,0,center.height)
  g.block(0,s*3.31,-3.563,1.121,5.162,0,0.88)
  for(const [i,v] of menyaRow.positions.entries()) {
    const a=chair(center,id+':'+s+':'+i,0,s*menyaRow.side,v,s*Math.PI/2,menyaRow.seatHeight,2.111*s,v)
    a.sidestep=0.341
    menyaSeats.push(a)
  }
}
encloseSeats(menyaSeats, {x0:center.x-center.depth,x1:menyaDoor.x,y:0,
  z0:center.z-center.width/2,z1:center.z+center.width/2})
const [staffX,staffZ]=g.point(0,-7.408)
export const menyaStaff = {x:staffX,y:0,z:staffZ,yaw:center.yaw,role:'food' as const}
for(const [i,u] of menyaTicketU.entries()){
  const n=' '+(i+1)
  g.pin(0,u,1.105,'menyaTicket'+(i+1),'mall','麺家 大阪店 · 食券机'+n,
    'Menya Osaka · Meal Ticket Machine'+n,'麺家 大阪店 御堂筋口改札内 食券機'+n,
    '御堂筋闸内店入口两侧的食券机。','Ticket machine at the doorway of the noodle bar inside the gates.',
    {arrival:[portion(u,1.106,1.258,1.762)],aliases:['食券販売機','餐券机','食券机']})
}
for(const [key,u,zh,en,jp] of [
  ['Water',-1.976,'饮水机','Water Dispenser','給水機'],
  ['Pickup',0.456,'取餐口','Collection Counter','お渡し口'],
  ['Return',1.851,'餐具返还口','Tray Return','返却口'],
] as const) {
  g.pin(0,u,-5.368,'menya'+key,'mall','麺家 大阪店 · '+zh,'Menya Osaka · '+en,'麺家 大阪店 '+jp,
    '闸内面馆后侧的'+zh+'。',en+' beside the serving counter in the paid noodle bar.',
    {arrival:[portion(u,-5.451,1.222,1.305)],aliases:[jp]})
}
g.pin(0,1.293,-3.544,'menyaStanding','mall','麺家 大阪店 · 立食台',
  'Menya Osaka · Standing Counter','麺家 大阪店 立ち食いカウンター',
  '店内中央隔板两侧为立食位，靠墙另设坐席。','Standing spaces either side of a screen, with stools along the walls.',
  {arrival:[-1,1].map(s=>portion(s*1.249,-3.541,0.937,1.816)),aliases:['立食','站食','立ち食い']})
g.pin(0,0,-1.704,id,'mall','麺家 大阪店（御堂筋改札内）',
  'Menya Osaka (Midosuji Paid Hall)','麺家 大阪店 御堂筋口改札内',
  '御堂筋闸内的乌冬与荞麦面店。由两台食券机中间进入，中央为立食台，沿墙是浅木坐席。',
  'Udon and soba inside the Midosuji gates. Enter between two ticket machines to find the standing island and wall seats.',
  {arrival:[customerArea(menyaPlan,portion(0,-3.634,7.506,4.981))],
    aliases:['麺家','Menya','麺家大阪','麺家 大阪店','Menya Osaka','面家','乌冬面','荞麦面']})
export const menyaViews=[
  ['mido-noodles-tickets',64.21,0,11.545,61.233,11.232,-0.058,1.909],
  ['mido-noodles-standing',60.024,0,9.752,56.269,12.379,0.113,1.126],
  ['mido-noodles-water',56.455,0,12.629,55.442,13.861,0.17,1.223],
  ['mido-noodles-counter',57.065,0,9.593,55.183,10.808,0.077,1.119],
  ['mido-noodles-return',56.335,0,10.713,61.411,9.1,0.039,1.201],
  ['mido-noodles-stools',57.71,0,12.327,59.049,14.583,0.169,1.168],
] as const
