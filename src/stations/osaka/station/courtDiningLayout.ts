import { floorplan } from '../../../kit/floorplan.ts'
import { type Seat, type Spawn } from '../../../core/world.ts'
import { customerArea, encloseSeats, diningArea } from './diningLayout.ts'

export const courtDining = floorplan()
const g = courtDining.at()
const pi = Math.PI
export const deli = diningArea(courtDining,'deliCafeCentral',0)
export const parfait = diningArea(courtDining,'karafuneyaCentral',0)
export const deliBounds = { y:0,x0:25.84,x1:38.44,z0:9,z1:34 }
export const parfaitBounds = { y:0,x0:38.47,x1:45.99,z0:9,z1:34 }
const frame = (x0:number, x1:number, z0:number,z1:number) => ({x0,x1,z0,z1,y:0})
function casework(x0:number,x1:number,z0:number,z1:number,h=4.04) {
  const r = frame(x0,x1,z0,z1)
  courtDining.fixtures.push({...r,height:h})
  return r
}
export const cafeDoors = [
  {id:'deliSouth',x:32.42,y:0,z:33.658,width:2.36,height:2.56,yaw:0,trim:0xa8957c,stripe:0xe5d6c6},
  {id:'parfait',x:45.673,y:0,z:17.4,width:2.37,height:2.482,yaw:pi/2,trim:0xaaa594,stripe:0xe8dec4},
  {id:'smoking',x:36.208,y:0,z:31.27,width:1.52,height:2.18,yaw:-pi/2,trim:0x606861,stripe:0xb4bdb1,pocket:1 as const,inner:1.31,outer:1.5},
] as const
const [south,east,smoke] = cafeDoors
const west=25.84, eastWall=38.44
export const deliWindows = [
  casework(30.421,34.015,9.047,9.248),
  casework(36.707,37.845,9.047,9.248),
  casework(west, south.x-south.width/2,33.779,33.97),
  casework(south.x+south.width/2, eastWall,33.779,33.97),
]
export const deliWalls = [
  casework(west,26.025,12.368,33.779),
  casework(eastWall-0.176,eastWall,9.248,33.779),
  casework(34.015,34.779,9.047,9.248),
  casework(37.845,38.44,9.047,9.248),
]
export const smokingWalls = [
  casework(35.951,38.258,29.658,29.798,2.646),
  casework(35.951,38.258,33.481,33.676,2.646),
  casework(35.951,36.078,29.798,smoke.z-smoke.width/2,2.646),
  casework(35.951,36.078,smoke.z+smoke.width/2,33.48,2.646),
]
export const smokingVent = casework(37.677,38.247,29.798,33.481,2.631)
export const bento = casework(25.848,30.398,9.02,12.368)
export const deliSample = casework(36.707,37.845,9.253,9.783,1.43)
export const bakery = casework(26.025,28.506,12.368,19.726,1.655)
export const cafeStaff: (Spawn & {role:'food'})[] = [
  { x:28.07,y:0,z:10.518,yaw:pi,role:'food' },
  { x:27.08,y:0,z:14.66,yaw:pi/2,role:'food' },
  { x:27.08,y:0,z:18.07,yaw:pi/2,role:'food' },
  { x:42.51,y:0,z:20.67,yaw:pi,role:'food' },
]

// A turn past the north window chairs joins the south aisle beside the
// pastry counter. The rear smoking room has a single sliding door.
for (const [row,z] of [12.6,14.67,16.74,18.81,22.22,24.29,26.36,28.43,30.50,32.57].entries()) {
  for (const [col,x] of [28.068,30.814,33.56,36.258].entries()) {
    if ((!col && row<4) || (col===1 && row<1) || (col===3 && row>=8)) continue
    deli.table(x,row===9 ? z-0.069 : z,col===0 || col===3 && row>0 ? 'booth' : 'table',4)
  }
}
deli.table(31.943,9.919,'counter',3,0,1,0.78)
encloseSeats(deli.seats,{...deliBounds,z1:south.z})
// Facing timber chairs by the glazed bay next to Tabibento.
const outside=Array.from({length:5},(_,i)=>deli.table(30.952+i*0.714,6.821,'terrace',2,0,1,0.672))
const terrace=outside[2].seats[0].stand
const smokingRoom = frame(35.738,38.267,29.641,33.71)
g.pin(0,28.021,7.824,'centralBento','mall','旅弁当 · 中央检票口店','Tabibento · Central Gate',
  '旅弁当 大阪中央口店','售票厅对面的木饰车站便当柜台，位于 Entrée Marché 与 DELI CAFE 之间。',
  'Takeaway bento counter between Entrée Marché and DELI CAFE, opposite the ticket office.',
  {arrival:[frame(26.32,29.98,7.023,8.794)],aliases:['旅弁当大阪中央口店','旅弁当大阪中央口','駅弁','车站便当','Tabi Bento']})
g.pin(0,terrace.x,terrace.z,'deliTerrace','mall',
  'DELI CAFE 中央店 · 门前座位','DELI CAFE · Central Front Seats','デリカフェ・キッチン大阪 店先席',
  '便当柜与咖啡店入口之间，玻璃墙外的五组浅木对座。','Five pairs of chairs by the window between Tabibento and the cafe entrance.',
  {arrival:[frame(30.406,34.186,5.007,8.884)]})
g.pin(0,29.292,13.427,'deliBakery','mall',
  'DELI CAFE 中央店 · 面包柜台','DELI CAFE · Central Bakery','デリカフェ・キッチン 大阪 パン売場',
  '由北门进店后靠右，沿玻璃柜挑选面包。','Bakery case on the right after entering from the ticket hall.',
  {arrival:[frame(28.571,30.352,12.487,13.661)],aliases:['咖啡店面包柜','パン売り場']})
g.pin(0,36.875,31.377,'deliSmoking','mall','DELI CAFE 中央店 · 吸烟室','DELI CAFE · Central Smoking Room',
  'デリカフェ・キッチン大阪 喫煙ブース','店内南侧独立的玻璃隔间。','Separate glass booth in the south part of the cafe.',
  {arrival:[frame(36.196,37.647,29.894,33.455)],aliases:['smoking','喫煙所']})
g.pin(0,32.496,14.245,deli.id,'mall','DELI CAFE KITCHEN 大阪 · 中央厅',
  'DELI CAFE KITCHEN Osaka · Central Court','デリカフェ・キッチン 大阪 セントラルコート',
  '北口面向中央售票厅，南侧玻璃门通往 CROST 梯口前的横廊。店内西侧有面包与结账柜台。',
  'Bakery cafe facing the ticket hall, with a second entrance from the cross-aisle near CROST.',
  {arrival:[customerArea(courtDining,frame(26.023,38.263,9.42,33.49),[smokingRoom])],
   aliases:['Deli Cafe Osaka','デリカフェ・キッチン大阪','中央咖啡店','ベーカリーカフェ']})

export const parfaitWalls = [
  casework(38.47,38.653,9.014,33.989),
  casework(38.653,45.99,33.771,33.989),
  casework(45.782,45.967,25.18,33.771),
]
export const parfaitWindows = [
  casework(38.653,45.78,9.014,9.237),
  casework(45.782,45.967,9.014,east.z-east.width/2),
  casework(45.782,45.967,east.z+east.width/2,25.18),
]
export const parfaitCase = casework(45.003,45.779,19.82,23.475,2.76)
export const northParfaitCase = casework(40.013,43.313,9.24,10.022,2.76)
export const parfaitTill = casework(38.66,43.865,19.253,21.43,1.34)
export const drinkBar = casework(38.66,39.346,21.431,29.154,2.344)
export const parfaitFeature = casework(43.195,44.241,16.248,16.975,1.253)
export const capsuleStand = casework(east.x+0.263,east.x+0.88,east.z+1.23,east.z+1.943,1.26)
g.pin(0,capsuleStand.x1+1.08,18.99,'karafuneyaCapsule','mall',
  'Karafuneya CAFE · 门旁扭蛋机','Karafuneya Cafe · Capsule Machine','からふね屋CAFE 入口カプセルトイ',
  '店门旁的白色双层扭蛋机。','White two-tier capsule machine in the passage at the door.',
  {arrival:[frame(46.61,47.92,18.714,19.818)],aliases:['ガチャガチャ','扭蛋','gacha']})

for(const [row,z] of [11.127,13.151,15.168].entries()) {
  for (const x of [40.446,42.825]) parfait.table(x,z,'table',4,0,1,0.574)
}
// The window bar looks onto the row of restaurants opposite.
parfait.table(45.181,12.71,'counter',6,-pi/2)
for (const [row,z] of [23.956,25.987,28.017,30.072,32.192].entries()) {
  if (row!==4) parfait.table(41.27,z,row===2?'booth':'table',4)
  if (row!==0 && row!==4) parfait.table(43.834,z,'table',4)
}
for(const x of [40.61,43.9]) parfait.table(x,31.927,'round',2,pi/2,-1)
g.pin(0,40.026,22.351,'karafuneyaDrinkBar','mall',
  'Karafuneya CAFE · 自助饮料吧','Karafuneya Cafe · Drink Bar','からふね屋CAFE ドリンクバー',
  '绕到结账台后的内侧座区，饮料台沿西墙布置。','Self-service drinks along the west wall beyond the cashier.',
  {arrival:[frame(39.372,40.55,21.669,23.112)],aliases:['ドリンクバー','Drink Bar','饮料吧']})
g.pin(0,41.675,18.477,'karafuneyaOrder','mall',
  'Karafuneya CAFE · 点单台','Karafuneya Cafe · Order Counter','からふね屋CAFE 注文カウンター',
  '进门向左，两块甜品菜单旁的点单柜台。','To the left on entry, beside the twin dessert screens.',
  {arrival:[frame(40.528,43.801,18.132,19.16)],aliases:['からふね屋 レジ']})
g.pin(0,42.211,17.633,parfait.id,'mall',
  'Karafuneya CAFE · 大阪站店','Karafuneya Cafe · Osaka Station','からふね屋CAFE 大阪駅店',
  '东侧通道上的玻璃门，门旁陈列圣代样品。左为柜台，右为面向通道的窗边席。',
  'Enter from the east by the parfait display. Counter on the left, window seating on the right.',
  {arrival:[customerArea(courtDining,frame(38.653,45.485,9.25,33.77))],
    aliases:['からふね屋CAFE','からふね屋 CAFE','からふね屋 CAFE 大阪店','からふね屋カフェ','からふね屋','parfait','圣代','Karafuneya']})
encloseSeats(parfait.seats,{...parfaitBounds,x1:east.x})
export const northCourtSeats: Seat[] = [...deli.seats,...parfait.seats]
