import { floorplan } from '../../../kit/floorplan.ts'
import { orientedRect } from '../../../core/world.ts'
import { chair } from '../../../kit/seating.ts'
import { customerArea, encloseSeats } from './diningLayout.ts'
import { midoCornerMarket, midoNoodleRoom } from './eastCourtSouthLayout.ts'
import { bookRoom, episodeRoom, ikariRoom } from './eastCourtNorthLayout.ts'

export const courtPlan = floorplan()
const g = courtPlan.at()
const east = Math.PI / 2,
  west = -east,
  back = 155.74

// The station extends east of the escalator well. The shops face the
// internal passages, not the 1F bus loading lane outside the viaduct.
g.floor(0, 148, -56.31, back, 36.42, 'hall')
export const eastCourt = [
  { id: 8, name: 'ブックスタジオ 大阪店', x: 163.59, z: -61.885, yaw: west, width: 8.15, depth: 7.94 },
  { id: 9, name: 'エピソード 大阪店', x: 152.192, z: -41.87, yaw: west, width: 10.84, depth: 3.498 },
  {
    id: 10,
    name: 'いかりスーパーマーケット JR大阪駅店',
    x: 129.57,
    z: -26.85,
    yaw: west,
    width: 19.2,
    depth: 26.12,
  },
  { id: 11, name: 'デリカフェ・キッチン 大阪mido', x: 129.57, z: -5.25, yaw: west, width: 24, depth: 18.28 },
  { id: 12, name: '麺家 大阪みどう店', x: 150.53, z: 11.39, yaw: west, width: 9.28, depth: 5.16 },
  {
    id: 13,
    name: 'セブン-イレブン ハートイン JR大阪駅御堂筋南口店',
    x: 139.62,
    z: 32.53,
    yaw: west,
    width: 7.78,
    depth: 16.07,
  },
  { id: 14, name: '551蓬莱 JR大阪駅御堂筋口店', x: 113.53, z: 43.05, yaw: east, width: 5.38, depth: 5.28 },
] as const
export type CourtShop = (typeof eastCourt)[number]
export const deli = eastCourt[3]
export const bakery = courtPlan.at(deli)
export const cafeDoor = -3.75
export const cafeGlass = [
  [-12, cafeDoor - 1.57],
  [cafeDoor + 1.57, 12],
] as const
export const midoNoodles = midoNoodleRoom(courtPlan,eastCourt[4])
export const midoHeart = midoCornerMarket(courtPlan,eastCourt[5],eastCourt[5].name)
export const bookStudio = bookRoom(courtPlan,eastCourt[0])
export const midoEpisode = episodeRoom(courtPlan,eastCourt[1])
export const midoIkari = ikariRoom(courtPlan,eastCourt[2])
export const midoRetailStaff = [...midoHeart.staff,...bookStudio.staff,...midoIkari.staff]
for (const [a, b] of cafeGlass) bakery.block(0, (a + b) / 2, -0.14, b - a, 0.26, 0, 3.95)
for (const side of [-1, 1]) bakery.block(0, side * 11.88, -deli.depth / 2, 0.24, deli.depth, 0, 3.98)
bakery.block(0, 0, -deli.depth + 0.096, deli.width, 0.192, 0, 3.98)
// Solid service bays behind the cafe and exit 9 entrance wall.
export const backRooms = [
  [147.85, -17.25, 155.69, 6.75],
  [150.53, 16.03, 155.69, 28.64],
  [146.1, 28.32, 150.53, 28.64],
] as const
for (const [x, z, X, Z] of backRooms) g.block(0, (x + X) / 2, (z + Z) / 2, X - x, Z - z, 0, 3.99)

// 5-42 and 5-38 are the street grid references in OSM, not the Metro
// exit numbers. Umeda 9 is a paired escalator. 8 by the buses is a stair.
g.floor(-6, 137.41, 14.68, 156.77, 34.9, 'subway')
g.stairs(-6, 148.2, 28.3, 148.2, 16.3, 1.6, 'pair')
export const metro9 = courtPlan.ramps[0]
export const lawson = { x: 143.37, y: -6, z: 23.58, yaw: east, width: 9.27, depth: 5.844 }
courtPlan.at(lawson).block(-6, 0, -lawson.depth / 2, lawson.width, lawson.depth, 0, 3.52)
export const cheeks = [
  [145.99, 146.58],
  [149.82, 150.53],
] as const
for (const [x, X] of cheeks) g.block(0, (x + X) / 2, 22.183, X - x, 12.306, 0, 3.98)

export const portals = [
  { jp: '御堂筋北口', en: 'Midosuji North Gate', x: 145.175, z: -46.3, width: 9.5, yaw: Math.PI },
  { jp: '御堂筋南口', en: 'Midosuji South Gate', x: 136.37, z: 41.32, width: 13.18, yaw: 0 },
]
for (const site of portals) {
  const p = courtPlan.at(site)
  for (const side of [-1, 0, 1]) p.block(0, (side * site.width) / 2, 0, 1.36, 0.824, 0, 4)
}
const horai = eastCourt[6]
courtPlan.at(horai).block(0,0,-horai.depth/2,horai.width,horai.depth,0,3.988)
g.pin(
  0,
  horai.x + 1.32,
  horai.z,
  'midoHorai',
  'mall',
  '551 蓬莱·御堂筋口',
  '551 Horai · Midosuji',
  '551蓬莱 JR大阪駅御堂筋口店',
  '御堂筋南口附近的外带柜台，位于检票区外。向南可到巴士站和地下铁 8 号口。',
  'The takeaway counter outside the gates near Midosuji South. The bus bays and Metro exit 8 are just to the south.',
  { arrival: [orientedRect(0, horai.x+1.22, horai.z, horai.width-0.38, 2.086, horai.yaw)],
    aliases: ['551 热食柜', '551 Horai Midosuji', '551蓬莱 御堂筋口店', '御堂筋豚まん'] },
)
g.lane(0, 128.02, -46.22, 128.02, 34.83, 11)
g.lane(0, 120.49, 12.992, 148.32, 12.992, 6)

// DELI CAFE has its own upper seating room under the tracks. It does
// not share the neighbouring paid M2 floor or a doorway to the platforms.
export const loftEdge = 6.37
export const stairU = 8.86
bakery.floor(3, -12, -deli.depth, 12, -loftEdge, 'gallery')
bakery.stairs(0, stairU, -6.6, stairU, -12.6, 1.371, false, 3)
export const deliStair = courtPlan.ramps[1]
for (const s of [-1, 1])
  bakery.block(3, s * 11.88, -(deli.depth + loftEdge) / 2, 0.24, deli.depth - loftEdge, 0, 2.64)
bakery.block(3, 0, -deli.depth + 0.096, deli.width, 0.192, 0, 2.64)
bakery.block(3, 0, -loftEdge - 0.08, deli.width, 0.14, 0, 1.16)

function unit(y: number, x: number, z: number, w: number, d: number, yaw = 0, h = 1.12) {
  bakery.block(y, x, z, w, d, yaw, h)
  return { x, y, z, w, d, yaw }
}
export const bakeTable = unit(0, -3.79, -5.66, 4.61, 1.93, 0, 1.74)
export const coffeeBar = unit(0, -10.037, -10.384, 13.62, 3.391, east, 2.77)
export const smokingBooth = unit(3, 9.411, -16.67, 4.64, 2.821, 0, 2.581)
type CafeChair = { x:number; z:number; yaw:number }
export type CafeSeat = ReturnType<typeof unit> & { seats: number; bar: boolean; chairs:CafeChair[]; endAccess?: -1|1 }
export const cafeSeats: CafeSeat[] = []
function seats(y: number, x: number, z: number, n: number, w = 2.13, yaw = 0, bar = false) {
  const d = bar ? 1.36 : n === 2 ? 0.941 : 1.61
  const chairs: CafeChair[] = []
  if (bar) {
    for (let i=0;i<n;i++) chairs.push({ x:w*((i+0.5)/n-0.5), z:-0.33, yaw:0 })
  } else {
    for (const offset of n===2?[0]:[-0.402,0.402])
      for (const side of [-1,1]) chairs.push({x:side*0.751,z:offset,yaw:-side*east})
  }
  const table: CafeSeat = { ...unit(y, x, z, w, d, yaw), seats: n, bar, chairs }
  cafeSeats.push(table)
  return table
}
// Use the operator's total. The exact split and individual tables are
// estimates based on the window counter and wide centre aisles in photos.
seats(0, -8.76, -1.071, 6, 5.36, 0, true)
seats(0, 4.78, -1.071, 11, 11.83, 0, true)
// Alongside the bread island and the foot of the stairs the clear
// approach is at the end of the table, not directly behind the chair.
seats(0, 0.59, -5.61, 2).endAccess = -1
seats(0, 4.37, -5.61, 2)
for (const u of [-5.36, -1.86, 1.64, 5.14]) for (const v of [-9.66, -12.73, -15.8]) {
  const table = seats(0, u, v, 4)
  if (u === 5.14 && v === -9.66) table.endAccess = 1
}
// Reserve a full end aisle around the first row. A 0.77 m gap admitted
// a standing capsule but not the eroded navigation mesh by the railing.
for (const u of [-9.55, -6.08, -2.61, 0.86, 4.33]) for (const v of [-7.92, -10.98, -14.04]) seats(3, u, v, 4)
seats(3, -2.08, -17.18, 16, 17.4, Math.PI, true)
export const midoSeats = cafeSeats.flatMap((f,i) => {
  const [x,z] = bakery.point(f.x,f.z)
  const frame = {x,z,yaw:deli.yaw+f.yaw}
  return f.chairs.map((c,j) => {
    const id = (f.y===0?'deliMido':'deliLoft')+':'+i+':'+j
    const aisle = Math.sign(c.x) === f.endAccess ? (c.z > 0 ? 1 : -1) * f.d / 2 : c.z
    const seat = chair(frame,id,f.y,c.x,c.z,c.yaw,f.bar?0.784:0.534,
      f.bar?c.x:Math.sign(c.x)*1.448, f.bar?-1.172:aisle)
    if (f.bar) seat.sidestep=0.38
    return seat
  })
})
const cafeRoom = (y:number,front:number) => ({
  y, x0:deli.x+front, x1:deli.x+deli.depth-0.21, z0:deli.z-deli.width/2+0.21, z1:deli.z+deli.width/2-0.21,
})
const mainRoom = cafeRoom(0,0.314)
export const midoLoft = cafeRoom(3,loftEdge)
export const midoCustomerRooms = [
  ...[midoNoodles,midoHeart,bookStudio,midoEpisode,midoIkari].map(s=>s.inside),
  mainRoom,midoLoft,
]
for (const room of [mainRoom,midoLoft]) encloseSeats(midoSeats.filter(s=>s.y===room.y),room)
export const cafeStaff = [-4.84, -1.537, 1.43, 4.728].map((u, i) => {
  const [x, z] = bakery.point(coffeeBar.x - 0.081, coffeeBar.z - u)
  return { x, z, y: 0, yaw: deli.yaw + coffeeBar.yaw + 0.06 * i - 0.083, role: 'food' as const }
})
function counter(x:number, z:number, y:number, w:number, d:number, id:string, name:[string,string,string], description:[string,string]) {
  const [X,Z]=bakery.point(x,z)
  bakery.pin(y,x,z,id,'mall','DELI CAFE 御堂筋店 · '+name[0],'DELI CAFE mido · '+name[1],
    'デリカフェ・キッチン 大阪mido '+name[2],description[0],description[1],{
      arrival:[orientedRect(y,X,Z,w,d,deli.yaw)],aliases:name.map(v=>'mido '+v),
    })
}
const orderU = coffeeBar.x+coffeeBar.d/2+0.727
counter(bakeTable.x,bakeTable.z+bakeTable.d/2+0.814,0,4.51,1.245,'deliMidoBakery',['面包岛','Bakery','パン売場'],
  ['进门正前方的面包架。结账柜台在左侧。','The bread island is straight ahead of the west entrance. The tills are on the left.'])
counter(orderU,coffeeBar.z-1.09,0,1.171,8.26,'deliMidoTill',['点单台','Cashier','お会計'],
  ['一楼面包岛北侧的长柜台。','Along the long counter on the north side of the bakery.'])
counter(orderU,coffeeBar.z-5.866,0,1.171,1.345,'deliMidoReturn',['还盘口','Tray Return','返却口'],
  ['靠入口一端的托盘回收处。','The tray return is at the entrance end of the service counter.'])
counter(smokingBooth.x,smokingBooth.z+smokingBooth.d/2+0.822,3,4.26,1.18,'deliMidoBooth',['吸烟室外','Smoking Room Door','喫煙室前'],
  ['店内楼梯上方的玻璃隔间外。','Outside the glazed room at the head of the internal stairs.'])
const windowBar = cafeSeats.find(s=>s.y===0 && s.bar && s.x>0)!
const middle = windowBar.chairs[Math.floor(windowBar.seats/2)]
counter(windowBar.x+middle.x, windowBar.z-1.172,0,windowBar.w-0.18,0.854,'deliMidoWindow',['窗边座席','Window Seats','窓側カウンター席'],
  ['面向御堂筋口的窗边长桌，进门后右转。','Turn right inside the cafe for the window counter overlooking the Midosuji gates.'])
bakery.pin(
  0,
  -3.71,
  -3.103,
  'deliMido',
  'mall',
  'DELI CAFE 御堂筋店',
  'DELI CAFE Kitchen Osaka mido',
  'デリカフェ・キッチン 大阪mido',
  '御堂筋口检票区外正对面的面包咖啡店。进门后左边是点单台，右边有店内楼梯。',
  'Bakery opposite the Midosuji ticket gates. The counter is on your left and the stairs to the seating loft on your right.',
  {arrival:[customerArea(courtPlan,mainRoom)],aliases:['DELI CAFE mido','デリカフェ・キッチン大阪ｍｉｄｏ','御堂筋咖啡店']},
)
const upperTable = midoSeats.find(s=>s.y===3 && s.stand.z>deli.z+5 && s.stand.x>deli.x+9.5)!
g.pin(
  3,
  upperTable.stand.x,
  upperTable.stand.z,
  'deliLoft',
  'mall',
  'DELI CAFE 楼上座席',
  'DELI CAFE · upper seating',
  'デリカフェ・キッチン 大阪mido 2階席',
  '从面包店内上楼，栏杆下方是店内的面包柜。这里不通站台。',
  'Use the internal bakery stairs. The gallery overlooks the bread counter and has no access to the platforms.',
  {arrival:[customerArea(courtPlan,midoLoft)],aliases:['mido 2F','デリカフェ mido 2階席','御堂筋咖啡二楼']},
)
bakery.lane(0, -7.207, -3.166, 8.77, -3.166, 4)
bakery.lane(0, -7.227, -4.12, -7.227, -15.16, 2)
bakery.lane(3, -9.42, -9.46, 5.7, -9.46, 3)
