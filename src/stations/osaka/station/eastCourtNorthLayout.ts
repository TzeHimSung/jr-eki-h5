import type { floorplan } from '../../../kit/floorplan.ts'
import { concourseShop, type ShopSite } from './concourseShop.ts'

type Plan = ReturnType<typeof floorplan>
const side = Math.PI/2

export function bookRoom(plan:Plan,site:ShopSite) {
  const shop = concourseShop(plan,site,'bookStudio',['BOOK STUDIO 大阪书店','Bookstudio Osaka','ブックスタジオ 大阪店'])
  const {solid}=shop
  const recess = 2.639
  const door=shop.entrance(site.width/2-0.349-recess/2,1.938,1.033,0.253)
  const newReleases=solid(1.271,-2.812,5.052,0.526,2.51)
  const atlas=solid(-3.529,-4.57,5.376,0.604,2.418,side)
  const books=solid(-0.611,-7.291,4.959,0.653,2.461)
  const island=solid(-0.18,-5.047,2.058,0.966,1.275)
  const till=solid(3.01,-5.646,3.364,1.721,1.609,-side)
  shop.employee(3.131,-5.896,-side,'retail')
  shop.stop('Travel',-2.415,-4.423,1.394,3.442,['旅行书架','Travel Guides','旅行書'],
    '从入口的新刊架向左绕到北墙。','Turn left around the new releases for the travel shelves along the north wall.')
  shop.stop('Till',1.649,-5.725,0.814,2.976,['收银台','Checkout','レジ'],
    '书店南侧，隔墙是朝向车站的橱窗。','The register is on the south side behind the display window.')
  shop.register(door.x,-1.603,'御堂筋北口外，朝向钟琴广场的楼梯。由西侧橱窗南端的凹入式入口进店。',
    'Outside Midosuji North opposite the Carillon steps. Enter at the south end of the west window.',
    ['bookstudio','BOOK STUDIO','ブックスタジオ','BOOKSTUDIO大阪店','大阪站书店'])
  return {site, door, recess, newReleases, atlas, books, island, till, staff:shop.staff, inside:shop.inside}
}

export function episodeRoom(plan:Plan,site:ShopSite) {
  const shop=concourseShop(plan,site,'midoEpisode',['episode 大阪店','episode Osaka','エピソード 大阪店'])
  // The centre display is an island, not a single double door centred
  // on the sign. Allow circulation behind it between the two openings.
  const doors=shop.entrances([-2.7,2.7],1.84,1.209,0.202)
  const wall=shop.solid(0,-2.719,10.128,0.681,2.536)
  shop.stop('Accessories',-3.072,-1.435,2.064,1.708,['饰品区','Accessories','アクセサリー'],
    '北侧开口旁的饰品陈列架。','Accessory display by the northern opening.')
  shop.stop('Cosmetics',2.61,-1.583,1.795,1.356,['美妆区','Cosmetics','コスメ'],
    '从南侧开口进入，沿花饰顶棚下的墙柜选购区。','The shelves under the suspended flowers inside the south opening.')
  shop.register(0,-1.806,'御堂筋北口内侧。中央陈列岛两侧均连通花饰下的店内过道。',
    'Both sides of the front display lead to the same narrow aisle beneath a canopy of flowers.',
    ['episode','エピソード','episode大阪店','饰品店'])
  return {site,doors,wall,inside:shop.inside}
}

export function ikariRoom(plan:Plan,site:ShopSite) {
  const shop=concourseShop(plan,site,'midoIkari',['ikari 超市 · JR 大阪店','Ikari Supermarket · JR Osaka','いかりスーパーマーケット JR大阪駅店'])
  const {solid}=shop
  // The two freestanding signboards flank the recessed central door.
  const door=shop.entrance(0,1.882,1.032,0.691)
  const north=solid(-site.width/2+0.531,-site.depth/2,site.depth-0.118,1.062,3.883,-side)
  const entryTable=solid(0,-2.704,6.73,0.716,2.371)
  const longRuns=[-5.628,-1.848,1.851,5.608].map((x,i)=>({
    x,
    rear:solid(x,-17.678,6.679,1.323,1.803,side),
    front:solid(x,-8.354,i===0?5.862:6.038,1.323,1.768,side),
  }))
  const bakery=solid(8.952,-15.955,15.471,0.773,2.183,-side)
  const deli=solid(0.044,-25.429,17.801,0.739,2.271)
  const wine=solid(-8.069,-12.092,16.084,0.78,2.301,side)
  const tills=[-5.969,6.227].map(u=>solid(u,-2.986,3.417,1.746,1.23))
  for(const till of tills) shop.employee(till.x,till.z-0.127,0,'retail')
  shop.stop('Wine',-6.987,-10.023,1.137,9.92,['进口酒区','Wine','ワイン'],
    '在北侧橱窗的内侧，入口左转经过收银区。','Beyond the registers, along the inside of the north display.')
  shop.stop('Bakery',7.756,-12.286,1.823,6.538,['面包区','Bread','パン'],
    '超市南墙靠中段的面包柜。','Along the middle of the south wall.')
  shop.stop('Deli',0,-23.593,7.38,2.248,['熟食与寿司','Deli and Sushi','惣菜・寿司'],
    '穿过超市的中央过道，到店内后排冷柜。','Follow the central aisle to the refrigerated cases at the back.')
  shop.stop('Checkout',6.361,-4.614,3.06,1.211,['收银台','Checkout','レジ'],
    '靠近出口南侧的一组收银台，从店内排队。','Queue inside the shop for the south checkout near the exit.')
  shop.register(0,-1.56,'御堂筋口外面向通道的食品超市。中央入口两侧为蓝锚黑白格橱窗。',
    'Grocery opposite the JR gates. The west doorway sits between the blue anchors and checkerboard light boxes.',
    ['いかり','いかりJR大阪店','いかりスーパー','ikari','ikari supermarket','伊卡利超市'])
  return {site,door,north,entryTable,longRuns,bakery,deli,wine,tills,staff:shop.staff,inside:shop.inside}
}
