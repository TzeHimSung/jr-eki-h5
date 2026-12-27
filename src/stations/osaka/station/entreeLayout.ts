import type { Rect, Spawn } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { equipment } from './publicEquipmentLayout.ts'

export const entreePlan = floorplan()
const g = entreePlan.at()
export const entreeBounds = { y: 0, x0: 10, x1: 25.82, z0: 9, z1: 34 }
const { y, x0, x1, z0, z1 } = entreeBounds
const wall = 0.31
export const entreeDoors = {
  west: { x: x0 + wall/2, z: 16.2, w: 4, yaw: -Math.PI/2 },
  north: { x: 15.8, z: z0 + wall/2, w: 3.62, yaw: Math.PI },
  convenience: { x: x0 + wall/2, z: 26.86, w: 3.12, yaw: -Math.PI/2 },
}
function stock(x0: number, x1: number, z0: number, z1: number, h: number) {
  const x = (x0+x1)/2, z = (z0+z1)/2, w = x1-x0, d = z1-z0
  g.block(y,x,z,w,d,0,h)
  return { x, z, w, d, h }
}
export type Fixture = ReturnType<typeof stock>

// JR 20046: both west entrances and the door facing the ticket hall
// connect inside the shop. From the pharmacy, go round the south wall.
const { west, north, convenience } = entreeDoors
export const entreeWalls = [
  stock(x0,x0+wall,z0,west.z-west.w/2,4.185),
  stock(x0,x0+wall,west.z+west.w/2,convenience.z-convenience.w/2,4.185),
  stock(x0,x0+wall,convenience.z+convenience.w/2,z1,4.185),
  stock(x0+wall,north.x-north.w/2,z0,z0+wall,4.185),
  stock(north.x+north.w/2,x1-wall,z0,z0+wall,4.185),
  stock(x0+wall,x1-wall,z1-wall,z1,4.185),
  stock(x1-wall,x1,z0,z1,4.185),
]

// The 2024/2026 entrance views locate the exchange machine on
// the visitor's right and the stack of ovens and coffee bar opposite.
const { devices, atm } = equipment(entreePlan)
for (const [i,z] of [30.633,31.71].entries()) {
  atm({id:'entreeAtm'+(i+1),x:10.751,y,z,yaw:Math.PI/2},'seven',
    ['Entree Marche 大阪','Entree Marche Osaka','アントレマルシェ大阪店'],i+1)
}
export const entreeAtms = devices
export const entreeService = {
  exchange: stock(10.359,11.227,29.097,29.974,2.242),
  baskets: stock(10.427,11.156,28.512,29.015,1.178),
  kitchen: stock(10.37,11.151,19.706,25.213,1.894),
  checkout: stock(17.252,23.289,19.613,21.675,1.534),
}
export const entreeShelves = [
  stock(13.84,15.274,22.003,24.179,1.574),
  stock(17.432,20.137,23.36,24.712,1.495),
  stock(17.432,20.137,26.592,27.944,1.495),
  stock(13.84,16.752,29.562,30.883,1.524),
  stock(18.425,21.192,29.562,30.883,1.524),
  stock(22.042,23.217,23.487,27.992,1.78),
]
export const entreeChillers = [
  stock(24.604,25.491,9.418,18.347,2.395),
  stock(24.604,25.491,18.359,24.903,2.395),
  stock(24.604,25.491,24.915,33.654,2.395),
]
export const entreeGifts = [
  stock(17.162,20.413,15.557,17.096,1.728),
  stock(13.87,15.499,19.626,21.717,1.426),
  stock(11.862,13.763,11.86,13.33,1.443),
  stock(17.728,20.224,11.936,13.334,1.425),
  stock(21.927,23.236,11.84,13.487,1.423),
  stock(21.927,23.236,15.472,17.138,1.423),
]
export const entreeBackstock = [
  stock(10.349,13.734,9.359,10.19,2.141),
  stock(17.831,24.584,9.359,10.19,2.141),
  stock(10.344,11.693,18.483,19.594,1.845),
  stock(10.339,18.169,32.668,33.669,2.162),
  stock(18.193,24.584,32.961,33.669,2.162),
]

const counter = entreeService.checkout
export const entreeStaff: (Spawn & {role:'retail'})[] = [-1,1].map(s=>({
  x:counter.x + s*1.46, z:counter.z + 0.189, y, yaw:Math.PI, role:'retail',
}))
g.lane(y,17.3,14.501,23.653,14.501,3)
g.lane(y,12.856,21.22,12.856,28.072,3)
g.lane(y,15.952,18.513,15.952,27.913,2)

const area = (x0:number,x1:number,z0:number,z1:number):Rect => ({ x0,x1,z0,z1,y })
const aliases = ['アントレマルシェ','アントレ マルシェ','Entree Marche','Entrée Marché']
function service(id:string,x:number,z:number,w:number,d:number,zh:string,en:string,jp:string,
  detail:string,english:string,more:string[]) {
  g.pin(y,x,z,id,'rail','Entree Marche · '+zh,'Entree Marche · '+en,'アントレマルシェ大阪店 '+jp,detail,english,
    { arrival:[area(x-w/2,x+w/2,z-d/2,z+d/2)],aliases:more })
}
service('entreeExchange',12.261,29.512,1.383,0.928,
  '外币兑换机','SMART EXCHANGE','外貨両替機',
  '便利店入口内右侧的黄黑色兑换机，靠近两台 Seven 银行柜员机。',
  'Yellow exchange machine to the right of the convenience entrance, next to two Seven Bank ATMs.',
  ['SMART EXCHANGE','外汇','currency exchange'])
service('entreeMicrowave',12.252,24.224,1.521,1.934,
  '微波炉区','Microwave Ovens','電子レンジ',
  '便利店入口左侧的加热台，与咖啡机并列。','Inside the west entrance beside the coffee bar.',
  ['加热台','microwave'])
service('entreeCoffee',12.252,21.516,1.521,3.052,
  '自助咖啡台','Self-service Coffee','セブンカフェ',
  '便利区西门内侧的咖啡机，位于微波炉旁。','The coffee machines beside the microwave ovens.',
  ['7 CAFÉ','SEVEN CAFE','コーヒー'])
service('entreeCashier',counter.x,18.589,5.828,1.704,
  '收银台','Cashier','レジ',
  '伴手礼柜后方，悬挂收银标志的柜台。','The checkout below the hanging sign behind the souvenir displays.',
  ['收银','checkout'])

// Separate staffed brands are not implied: these are two neighbouring
// self-service display cases at the west end of a common island.
const first = entreeGifts[0]
const front = first.x-first.w/2
const face = (s: number) => [area(front-1.786,front-0.345,
  first.z+(s<0?-1.152:0.011),first.z+(s<0?-0.011:1.152))]
g.pin(y,front-1.08,first.z-0.601,'entreeHenri','mall',
  'Henri Charpentier · Entree Marche 陈列柜','Henri Charpentier · Entree Marche Display',
  'アンリ・シャルパンティエ アントレマルシェ大阪店 売場',
  '西面主入口正前方，赤福左边的费南雪点心柜。','The financier display to the left of Akafuku, facing the main west entrance.',
  {arrival:face(-1),aliases:['アンリ・シャルパンティエ','えびすフィナンシェ','费南雪','Henri Charpentier']})
g.pin(y,front-1.08,first.z+0.601,'entreeAkafuku','mall',
  '赤福 · Entree Marche 陈列柜','Akafuku · Entree Marche Display','赤福 アントレマルシェ大阪店 売場',
  '西面主入口正前方，费南雪右边的伊势点心柜。','The Ise confectionery display to the right of Henri Charpentier, facing the main west entrance.',
  {arrival:face(1),aliases:['赤福餅','伊势名物','Ise sweets']})

const serviceAreas = entreePlan.pins.flatMap(p=>p.arrival ?? [])
const groceries = area(x0+wall,x1-wall,21.853,z1-wall)
g.pin(y,14.725,26.86,'entreeHeartin','mall',
  '7-Eleven Heart-in · Entree Marche 大阪','7-Eleven Heart-in · Entree Marche Osaka',
  'セブン-イレブン ハートイン アントレマルシェ大阪店',
  '中央检票口外，伴手礼店西面南段入口内的便利区，与北侧纪念品货架相连。',
  'The convenience store inside the southernmost west entrance, connected to the souvenir aisles.',
  { arrival:[{ ...groceries,exclude:[...entreePlan.fixtures,...serviceAreas] }],
    aliases:['セブンイレブン','便利店','7-11','JR Heart-in','convenience store'] })
g.pin(y,13.01,16.2,'entreMarche','mall',
  'Entree Marche 大阪','Entree Marche Osaka','アントレマルシェ大阪店',
  '中央检票口对面的伴手礼店。西面北段为特产区主入口，南段通往便利区，北门朝向中央售票厅。',
  'Souvenirs opposite Central Gate. The two west entrances lead to the gift displays and convenience aisles. A third faces the ticket office.',
  { arrival:[{ ...area(x0+wall,x1-wall,z0+wall,groceries.z0),exclude:[...entreePlan.fixtures,...serviceAreas,groceries] }],
    aliases:[...aliases,'おみやげ','大阪伴手礼','Osaka souvenirs'] })

export const entreeViews = [
  ['entree-west',6.29,0,15.85,14.2,16.13,-0.107,2.174],
  ['entree-north',14.44,0,6.081,15.887,10.38,-0.077,2.626],
  ['entree-checkout',21.002,0,17.745,19.804,20.571,0.022,1.16],
  ['entree-heartin',7.224,0,25.9,14.536,26.78,-0.063,2.12],
  ['entree-snacks',16.22,0,28.845,20.459,25.84,0.062,1.26],
  ['entree-sevenbank',12.962,0,28.792,10.68,30.996,0.042,1.233],
  ['entree-coffee',12.954,0,25.679,10.518,22.41,0.091,1.371],
  ['entree-souvenirs',15.253,0,17.278,19.28,15.811,0.068,1.32],
  ['entree-return',14.628,0,16.368,9.66,16.25,0.019,1.419],
  ['entree-chilled',23.995,0,17.941,24.962,15.213,0.077,1.48],
  ['entree-back-wall',15.158,0,36.421,17.36,32.963,-0.074,1.579],
] as const
