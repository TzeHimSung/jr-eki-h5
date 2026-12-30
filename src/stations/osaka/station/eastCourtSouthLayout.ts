import type { floorplan } from '../../../kit/floorplan.ts'
import { concourseShop, type ShopSite } from './concourseShop.ts'
import { diningArea, encloseSeats } from './diningLayout.ts'

type Plan = ReturnType<typeof floorplan>
const side = Math.PI/2

export function midoNoodleRoom(plan:Plan,site:ShopSite) {
  const shop = concourseShop(plan,site,'midoMenyaPublic',['麺家 大阪御堂店','Menya Osaka Mido','麺家 大阪みどう店'])
  const {solid,stop}=shop
  const door = shop.entrance(0,1.968,0.269)
  const dining = diningArea(plan,shop.id,0,site)
  // OSC counts 24 places including standing space. Only the three
  // two-person tables are chairs; do not clone the paid shop's layout.
  // Centre the row between the two wall linings so both aisles reach the
  // north chairs. The last two tables share an aisle; stagger their stops.
  for(const [v,access] of [[-0.699,1],[-2.6105,1],[-4.522,-1]] as const) {
    const table = dining.table(-3.328,v,'table',2,side,access)
    if (access < 0) for (const seat of table.seats) {
      seat.stand.x += 0.36 * Math.sin(seat.yaw)
      seat.stand.z += 0.36 * Math.cos(seat.yaw)
    }
  }
  encloseSeats(dining.seats,shop.inside)
  const kitchen = solid(-0.022,-4.068,2.124,1.796,2.6)
  const tickets = [1.473,2.398].map(u=>solid(u,-0.521,0.901,0.483,1.974,Math.PI))
  const counters = [
    solid(2.508,-2.625,1.276,0.551,1.273,side),
    solid(4.203,-2.498,4.233,0.411,1.352,-side),
    solid(2.514,-4.725,2.86,0.442,1.352),
  ]
  const bags = solid(-1.536,-0.497,1.105,0.422,1.423,Math.PI)
  shop.employee(kitchen.x,-4.273,0,'food')
  stop('Ticket',1.677,-1.338,1.482,0.825,['食券机','Ticket Machines','券売機'],
    '进店右侧的两台食券机，和闸内大阪店门外的机器不同。','On the right inside the doorway, outside the JR gates.')
  stop('Pickup',-0.589,-2.381,0.945,1.278,['取餐口','Pickup','お渡し口'],
    '进门左前方，面向后厨的出餐台。','The serving hatch is ahead on the left.')
  stop('Return',0.516,-2.381,0.957,1.252,['还盘口','Tray Return','返却口'],
    '取餐柜台右端的餐具回收处。','At the right end of the kitchen counter.')
  stop('Standing',(counters[0].x+counters[1].x)/2,counters[0].z,0.846,1.912,['立食台','Standing Counter','立ち食いカウンター'],
    '中央立食台与沿墙长台之间的过道。','Stand between the central island and the wall counter.')
  stop('Tables',-2.694,-1.62,1.479,1.024,['桌席','Table Seating','テーブル席'],
    '店内北侧双人桌，入口侧有行李架。','Two-seat tables at the north end, with luggage shelves near the entrance.')
  shop.register(0,-1.147,'闸外 9 号扶梯北侧的面馆。进门右手是食券机，左手是桌席，另有立食台。',
    'A public noodle shop north of the Metro exit 9 escalators. Ticket machines on the right, tables on the left and standing counters.',
    ['麺家大阪みどう','大阪みどう店','Menya Mido','闸外面家','御堂面家','御堂筋闸外麺家'])
  return {site,door,dining,kitchen,tickets,counters,bags,staff:shop.staff,inside:shop.inside}
}

export function midoCornerMarket(plan:Plan,site:ShopSite,jp:string) {
  const shop = concourseShop(plan,site,'midoHeartSouth',['7-Eleven Heart-in · 御堂筋南口','7-Eleven Heart-in · Midosuji South',jp])
  const {solid}=shop
  const door = shop.entrance(-1.46,2.37)
  const {depth,width}=site
  // The long south window faces the covered approach to the bus bays.
  // Merchandise is visible from both sides, but the only opening faces west.
  const window = solid(width/2-0.571,-depth/2,depth-0.078,1.142,3.11,side)
  const till = solid(-2.672,-4.638,4.369,1.939,2.19,side)
  const shelves = [
    solid(1.076,-0.706,2.224,0.812,1.567,Math.PI),
    solid(-3.319,-1.291,1.782,0.659,2.292,side),
    solid(-3.352,-11.374,8.25,0.637,2.292,side),
    solid(-0.463,-15.52,6.101,0.638,2.292),
  ]
  const aisles = [-4.572,-9.052,-13.151].map((v,i)=>solid(0.503,v,i===2?2.301:2.773,1.058,1.475,side))
  for(const v of [-3.506,-5.601]) shop.employee(-2.907,v,side,'retail')
  shop.stop('Till',-0.884,till.z,1.131,3.803,['收银台','Checkout','レジ'],
    '闸外便利店进门左手收银台。','The checkout line is left of the west entrance.')
  shop.register(0.205,-1.986,'御堂筋南口内侧的便利店，入口临御堂筋通道，南面橱窗外可去巴士站。',
    'Off the public Midosuji passage. The windows look onto the bus approach, but the entrance is on the west.',
    ['御堂筋南口便利店','Heart-in Midosuji South','セブンイレブン 御堂筋南','ハートイン 御堂筋南口'])
  return {site,door,window,till,shelves,aisles,staff:shop.staff,inside:shop.inside}
}
