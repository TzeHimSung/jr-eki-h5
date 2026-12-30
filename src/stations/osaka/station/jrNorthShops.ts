import { orientedRect, type Rect } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { concourseShop } from './concourseShop.ts'
import { customerArea, diningArea, encloseSeats } from './diningLayout.ts'
import { midoNorthRecess as site } from './jrGateLayout.ts'
import { equipment, type RoomName } from './publicEquipmentLayout.ts'

// LUCUA is across the hall to the north. The lottery window around the
// west corner is outside the gates, but is not a door into the shop.
export const jrNorthShops = floorplan()
const g = jrNorthShops.at()
const bank = equipment(jrNorthShops)
const split = 63.122, rear = site.z1-0.188, stub = -52.563
const face = (x0:number,x1:number,z1:number) => ({
  x:(x0+x1)/2,z:site.z0,width:x1-x0,depth:z1-site.z0,yaw:Math.PI,
})
const shopName:RoomName=['7-Eleven Heart-in · JR 大阪站北店','7-Eleven Heart-in · JR Osaka North','セブン-イレブン ハートイン JR大阪駅北店']
const market = concourseShop(jrNorthShops,face(site.x0,split,stub),'midoHeartNorth',shopName)
const entry = market.entrance(1.603,2.178,0.234)
const shelves = [
  market.solid(0,-6.861,9.61,0.682,2.29),
  market.solid(-4.514,-3.809,4.669,0.667,2.29,Math.PI/2),
]
const dry = [0.298,-1.999].map(u => market.solid(u,-4.347,1.972,1.059,1.56,Math.PI/2))
const till = market.solid(3.931,-4.158,3.946,1.754,1.263,-Math.PI/2)
market.employee(4.128,-4.436,-Math.PI/2,'retail')
market.stop('Till',2.249,-4.171,1.17,3.47,['收银台','Checkout','レジ'],
  '北门内右转，沿店内西侧的柜台排队。','Turn right from the north door for the checkout line.')
const copy = market.solid(-0.653,-0.758,1.36,0.898,1.297,Math.PI)
const exchange = market.solid(-1.928,-0.69,0.877,0.84,2.236,Math.PI)
const atm = bank.atm({id:'midoHeartNorthAtm',x:61.088,y:0,z:-59.326,yaw:0},'seven',shopName,undefined,0.876)
market.stop('Copy',copy.x,-1.938,1.351,1.259,['复合机','Multi-function Copier','マルチコピー機'],
  '靠近入口的服务区。旁边是外币兑换机。','Along the front glazing next to the currency exchange machine.')
market.stop('Exchange',exchange.x,-1.938,0.973,1.259,['外币兑换机','SMART EXCHANGE','外貨両替機'],
  '在复合机和 Seven 银行 ATM 之间。','Between the copier and the Seven Bank ATM.',
  ['北店换汇','SMART EXCHANGE North','北店 両替'])
market.register(entry.x,-1.562,'主入口朝北，正对 LUCUA。西侧玻璃门不作通往东侧通道的捷径。',
  'Use the entrance opposite LUCUA. The glass side door is not a shortcut to the east passage.',
  ['JR 大阪站北店便利店','北侧便利店','JR大阪駅北店','Heart-in North','7-Eleven JR Osaka North'])
export const northHeart = {site:market.site,entry,shelves,dry,till,copy,exchange,atm,staff:market.staff,inside:market.inside}

export const lottery = {x:site.x0,z:(stub+rear)/2,y:0,yaw:-Math.PI/2,width:rear-stub,depth:split-site.x0}
g.block(0,lottery.x+lottery.depth/2,lottery.z,lottery.depth,lottery.width,0,3.92)
g.pin(0,lottery.x-1.196,lottery.z,'jrNorthLottery','mall',
  '宝くじ · 大阪站东口售柜','Lottery Counter · East Passage','宝くじ 大阪駅東口店',
  '便利店侧窗以南，售柜面向中央厅东侧通道。',
  'The window faces the Central East Passage, just south of the convenience store.',
  {arrival:[orientedRect(0,lottery.x-1.096,lottery.z,1.766,lottery.width-0.26,0)],
    aliases:['宝くじ','宝くじ売場','东口彩票柜','大阪駅東口売場','Lottery']})

// Register every table in world space. The shopfront faces north; the
// order counter opens northwards too, but the rear of the store is paid-side.
const coffeeName:RoomName=['星巴克 · JR 大阪站北店','Starbucks · JR Osaka North','スターバックス コーヒー JR大阪駅北店']
const coffee = concourseShop(jrNorthShops,{...face(split,site.x1-0.164,rear),height:site.height},'jrNorthCoffee',coffeeName)
const door=coffee.entrance(coffee.site.x-72.511,2.053,0.274,0.197)
const dining = diningArea(jrNorthShops,coffee.id,0)
const post = g.block(0,70.539,-59.284,1.092,1.337,0,3.914)
const service = g.block(0,74.838,-51.098,5.724,2.035,0,2.379)
for (const x of [73.051,75.041,76.782]) coffee.employee(coffee.site.x-x,-8.976,0,'food')
const windowTable = dining.table(66.738,-59.052,'counter',9,0,1,0.681)
dining.table(75.811,-59.052,'counter',6,0,1,0.601)
for (const [row,z] of [-55.52,-53.363,-51.206].entries()) {
  const [west,middle,east]=[65.168,67.658,70.148].map(x=>dining.table(x,z,'table',4,0,1,0.614))
  if (row===0) continue
  // The two rear rows have narrow shared aisles. Stagger the middle
  // table's standing points lengthwise so the mesh keeps them distinct.
  for (const seat of middle.seats) {
    const neighbor=seat.x<middle.x ? west : east
    seat.stand.x=(middle.x+neighbor.x)/2
    seat.stand.z=(middle.z+seat.z)/2
  }
}
const communal = [-2,-1,0,1,2].map(i=>dining.table(75.666+i*0.752,-55.633,'terrace',2,0,1,0.752))
encloseSeats(dining.seats,coffee.inside)
function bar(id:string,x:number,z:number,w:number,d:number,name:RoomName,description:[string,string]) {
  const area=orientedRect(0,x,z,w,d,0)
  g.pin(0,x,z,coffee.id+id,'mall',coffeeName[0]+' · '+name[0],coffeeName[1]+' · '+name[1],
    coffeeName[2]+' '+name[2],...description,{arrival:[customerArea(jrNorthShops,area)]})
}
bar('Order',73.002,service.z0-0.849,1.943,1.422,['点单台','Order','レジ'],
  ['从北门直行到店内后排，点单台在吧台西端。','From the north entrance continue to the west end of the bar.'])
bar('Pickup',76.42,service.z0-0.849,1.982,1.422,['取饮台','Pickup','受取カウンター'],
  ['吧台东侧的取饮区。','The pickup counter is at the east end of the bar.'])
const win=windowTable.seats[4].stand, long=communal[2].seats[0].stand
bar('Window',win.x,win.z,windowTable.w-0.11,0.721,['临窗座席','Window Seats','窓側席'],
  ['靠通道的长桌，隔着玻璃正对 LUCUA。','Window seating across the concourse from LUCUA.'])
bar('Table',long.x,long.z,3.739,0.682,['共享长桌','Shared Table','大テーブル'],
  ['入口旁的木质长桌。','The shared oak table near the entrance.'])
coffee.register(door.x,-1.876,'中央与御堂筋口之间，北侧通道面向 LUCUA 的咖啡店。请从浅色柱子东面的入口进店。',
  'Between Central and Midosuji gates, opposite LUCUA. Enter just east of the pale column.',
  ['スタバ 大阪駅北店','星巴克北店','Starbucks North','スターバックスコーヒーJR大阪駅北店'])
export const northCoffee = {site:coffee.site,door,dining,service,post,staff:coffee.staff,inside:coffee.inside}
export const jrNorthRooms:Rect[]=[northHeart.inside,northCoffee.inside]
export const jrNorthViews = [
  ['north-jr-heart',57.913,0,-65.14,58.46,-59.7,-0.083,2.011],
  ['north-jr-devices',57.141,0,-57.277,60.018,-59.365,0.077,0.422],
  ['north-jr-side',49.683,0,-58.63,53.03,-56.57,-0.06,1.25],
  ['north-jr-lottery',49.633,0,-51.63,53.04,-51.116,-0.021,1.36],
  ['north-jr-coffee',71.128,0,-65.894,70.61,-59.89,-0.081,2.333],
  ['north-jr-counter',72.309,0,-55.16,74.454,-51.009,0.058,1.232],
  ['north-jr-tables',69.506,0,-57.183,66.953,-53.189,0.119,1.105],
  ['north-jr-coffee-out',72.856,0,-55.624,72.916,-60.058,-0.058,1.661],
  ['north-jr-paid',65.484,0,-45.884,66.264,-49.651,0.018,1.347],
] as const
