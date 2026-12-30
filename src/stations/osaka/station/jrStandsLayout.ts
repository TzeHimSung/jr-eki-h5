import { platforms, platformAt } from '../rail/rail.ts'
import { floorplan, type Site } from '../../../kit/floorplan.ts'
import { orientedRect } from '../../../core/world.ts'
import { menyaOsakaCutSpec, menyaPlan } from './menyaLayout.ts'
import { jrSmallMarket } from './jrSmallMarket.ts'

export const jrStandPlan = floorplan()
const hall = jrStandPlan.at()
const east = Math.PI / 2
type Goods = 'bento' | 'kiosk' | 'warabi' | 'menya' | 'potato' | 'heart' | 'iicot'
export type Stand = Site & {
  id: number
  name: string
  kind: Goods
  y: number
  width: number
  depth: number
  height: number
}

// The origin is the serving edge; both the fixture and the display extend
// away from the customer. Directory numbers are local to a floor/fare zone.
function stand(
  y: number,
  id: number,
  name: string,
  kind: Goods,
  x: number,
  z: number,
  yaw: number,
  width: number,
  depth: number,
  height = 3.14,
): Stand {
  const site = { x, z, yaw }
  if (kind !== 'menya' && y !== 12) {
    jrStandPlan.at(site).block(y, 0, -depth / 2, width, depth, 0, height)
  }
  return { ...site, y, id, name, kind, width, depth, height }
}

// JR Daily Service Net 1F inset: the three isolated sweet/bento counters
// are in line. Keep the cross-aisle between the first and second rows.
const noodles = menyaOsakaCutSpec.center
export const midoPaid = [
  stand(0, 1, '旅弁当 大阪御堂筋口店', 'bento', 85.84, -21.64, 0, 5.84, 2.94),
  stand(0, 2, 'セブン-イレブン キヨスク 御堂筋口内北店', 'kiosk', 94.21, -21.72, 0, 5.65, 3.25),
  stand(0, 3, 'セブン-イレブン キヨスク 御堂筋口内南店', 'kiosk', 99.39, 30.784, -east, 6.23, 3.43),
  stand(0, 4, '江戸屋 大阪店', 'warabi', 85.72, 12.88, 0, 4.9, 3.29),
  stand(0, 5, '麺家 大阪店', 'menya', noodles.x, noodles.z, noodles.yaw, noodles.width, noodles.depth, noodles.height),
  stand(0, 6, 'らぽっぽ JR大阪駅店', 'potato', 87.25, -5.52, east, 5, 3.16),
]
// Both Kiosks and the three food islands serve over a counter. Do not
// place a landmark behind the till or on the opposite side of the paid line.
jrStandPlan.fixtures.push(...menyaPlan.fixtures)
jrStandPlan.pins.push(...menyaPlan.pins)
function midoCounter(s:Stand,id:string,zh:string,en:string,desc:string,english:string,aliases:string[],v=1.367){
  const front=jrStandPlan.at(s)
  front.pin(0,0,v,id,'mall',zh,en,s.name,desc,english,{
    arrival:[orientedRect(0,...front.point(0,1.451),s.width-0.328,2.266,s.yaw)],aliases,
  })
}
midoCounter(midoPaid[0],'midoBento','旅弁当·御堂筋口','Tabi Bento · Midosuji',
  '御堂筋检票区内，靠北侧 Kiosk 的车站便当售柜。','Ekiben counter inside the gate next to the north Kiosk.',
  ['駅弁','Tabibento','旅弁当大阪御堂筋口店'],2.28)
for(const [s,id,zh,en] of [
  [midoPaid[1],'midoKioskNorth','北店','North'],[midoPaid[2],'midoKioskSouth','南店','South'],
] as const) {
  midoCounter(s,id,'7-Eleven Kiosk · 御堂筋闸内'+zh,'7-Eleven Kiosk · Midosuji Inside '+en,
    '御堂筋闸内的售卖亭，从柜台一侧购买。','Counter-service kiosk inside the Midosuji ticket gates.',
    ['セブンイレブン','キヨスク','キオスク','售卖亭','7-11'])
}
midoCounter(midoPaid[3],'midoEdoya','江户屋 和 · JR 大阪站南口店','Edoya Nagomi · South Gate Inside',
  '闸内朝向南口的蕨饼柜台。','Warabi mochi counter in the paid concourse, towards South Gate.',
  ['姫路和菓子の江戸屋和','江戸屋 和','江戸屋 大阪駅南口店','本わらび餅','蕨饼','Warabi Mochi'])
midoCounter(midoPaid[5],'midoLapoppo','La Poppo · JR 大阪站店','La Poppo · JR Osaka Station',
  '御堂筋闸内面向检票口的甘薯甜品柜。','Sweet potato pastries opposite the Midosuji gates.',
  ['Mini-on','らぽっぽファーム','Lapoppo','地瓜派','甘薯'])
export const midoStandStaff=midoPaid.filter(s=>s.kind!=='menya').map(s=>{
  const [x,z]=jrStandPlan.at(s).point(0,-s.depth*0.493)
  return {x,z,y:s.y,yaw:s.yaw,role:s.kind==='kiosk'?'retail' as const:'food' as const}
})
hall.lane(0, 80.54, -50.07, 80.54, 41.7, 16)
hall.lane(0, 90.88, -37.2, 90.88, 36.73, 11)
hall.lane(0, 77.51, -12.02, 105.93, -12.02, 6)

// Bridge Gate: public slot 1 faces the North–South Bridge, and the
// identically branded inner slot 3 faces iicot in the southern stair bay.
export const bridgePublic = stand(
  12,
  1,
  'セブン-イレブン ハートイン JR大阪駅連絡橋口店',
  'heart',
  1.33,
  -26.516,
  -east,
  10.85,
  4.418,
  3.693,
)
export const bridgePaid = [
  stand(12, 2, 'イイコット 大阪店', 'iicot', 28.86, 29.24, -east, 9.18, 4.89, 3.728),
  stand(
    12,
    3,
    'セブン-イレブン ハートイン JR大阪駅連絡橋口内店',
    'heart',
    10.47,
    29.07,
    east,
    9.28,
    4.21,
    3.72,
  ),
]

const platform11 = platforms.find((p) => p.number === 11)!
function onEleven(
  id: number,
  name: string,
  kind: 'heart' | 'bento',
  x: number,
  width: number,
  depth: number,
) {
  const inset = 0.361 - platformAt(platform11, x).width / 2
  const p = platformAt(platform11, x, inset + depth)
  if (kind==='heart') return { x:p.x, y:p.y, z:p.z, yaw:p.yaw, name, id, kind, width, depth, height:3.273 } satisfies Stand
  return stand(p.y, id, name, kind, p.x, p.z, p.yaw, width, depth, 3.273)
}
// The shops are against the north wall, facing the track and clear of
// the column/seat units. Neither is part of the platform boarding strip.
export const platformShops = [
  onEleven(1, 'セブン-イレブン ハートイン JR大阪11番のりば店', 'heart', -108.83, 9.04, 3.07),
  onEleven(2, '旅弁当 大阪店', 'bento', -34.72, 4.4, 2.12),
]
export const platformHeart = jrSmallMarket(jrStandPlan,platformShops[0],'platformHeart11')
const bento = platformShops[1]
const [sellerX,sellerZ] = jrStandPlan.at(bento).point(0.223,-1.299)
export const platformShopStaff = [
  ...platformHeart.staff,
  {x:sellerX,y:bento.y,z:sellerZ,yaw:bento.yaw,role:'food' as const},
]
const [displayX,displayZ] = jrStandPlan.at(bento).point(0,1.448)
jrStandPlan
  .at(bento)
  .pin(
    6,
    0,
    1.697,
    'bento11',
    'mall',
    '旅弁当·11 番站台',
    'Tabi Bento · Platform 11',
    '旅弁当 大阪店 11番のりば',
    '位于 11 番站台北侧。往西经过通向樱桥口的楼梯就是站台便利店。',
    'On the north wall of platform 11. Walk west past the stairs to Sakurabashi Gate for the convenience store.',
    {arrival:[orientedRect(6,displayX,displayZ,bento.width-.395,1.764,bento.yaw)],
      aliases:['11番站台便当','駅弁 旅弁当 大阪店','Tabibento Platform 11']},
  )

// On the 3F bridge the cafe has its own window over tracks 8 and 9.
// Local -Z looks out toward Kyoto; +Z faces the ticketed aisle.
export const express = {
  id: 1,
  name: 'デリカフェエキスプレス 大阪店',
  x: 21.19,
  y: 12,
  z: -27.049,
  yaw: -east,
  width: 10.94,
  depth: 12.621,
  height: 4.17,
}
const cafe = jrStandPlan.at(express)
const half = express.width / 2
export const expressDoor = -1.476
export const expressGlass = [
  [-half, expressDoor - 1.284],
  [expressDoor + 1.284, half],
] as const
for (const [lo, hi] of expressGlass) cafe.block(12, (lo + hi) / 2, -0.14, hi - lo, 0.276, 0, express.height)
for (const s of [-1, 1])
  cafe.block(12, s * (half - 0.12), -express.depth / 2, 0.227, express.depth, 0, express.height)
cafe.block(12, 0, -express.depth + 0.097, express.width, 0.186, 0, express.height)
export const expressBar = { x: -4.087, z: -4.816, yaw: east, w: 7.418, d: 2.462 }
cafe.block(12, expressBar.x, expressBar.z, expressBar.w, expressBar.d, expressBar.yaw, 3.267)
export const expressSeats = [
  ...[-2.924, 2.924].map((x) => ({ x, z: -11.612, w: 3.7, d: 1.363, window: true, seats: 4 })),
  ...[-1.415, -3.784, -6.153, -8.522].map((z) => ({
    x: 4.12,
    z,
    w: 2.119,
    d: 1.032,
    window: false,
    seats: 2,
  })),
  ...[-1.888, -4.612, -7.336].map((z) => ({ x: 0.72, z, w: 2.063, d: 0.927, window: false, seats: 2 })),
]
for (const s of expressSeats) cafe.block(12, s.x, s.z, s.w, s.d, 0, 1.145)
cafe.pin(
  12,
  0,
  -11.606,
  'expressCafe',
  'mall',
  'DELI CAFE Express 铁道窗席',
  'DELI CAFE Express · track view',
  'デリカフェエキスプレス 大阪店 連絡橋口改札内',
  '在连络桥口检票区内，位于 8、9 番线之间。沿吧台走到窗前能俯看列车，另一侧的店门通往站台楼梯。',
  'Inside Bridge Gate, between tracks 8 and 9. Walk past the counter to see the trains below, then return to the aisle for the platform stairs.',
)
export const expressStaff = [-1.664, 1.644].map((u) => {
  const [x, z] = cafe.point(expressBar.x - 0.01, expressBar.z - u)
  return { x, z, y: 12, yaw: express.yaw + expressBar.yaw - u * 0.06, role: 'food' as const }
})

const [cosmetics] = bridgePaid
const [clerkX, clerkZ] = jrStandPlan.at(cosmetics).point(0, -2.769)
export const bridgeStaff = [
  ...expressStaff,
  { x: clerkX, z: clerkZ, y: cosmetics.y, yaw: cosmetics.yaw, role: 'retail' as const },
]
