import { localPoint, orientedRect, type Spawn } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// Daily Service Net's 1F numbers belong to the unpaid part of the map.
// Both kiosks stand between the service / Central Court block and the JR gates.
export const islandsPlan = floorplan()
export const islandBounds = {
  north: { y: 0, x0: -4.72, x1: -0.52, z0: -31.1, z1: -23.1 },
  south: { y: 0, x0: -5.06, x1: 0.2, z0: 19.84, z1: 30.14 },
} as const
const { north, south } = islandBounds
export const islandCeiling = { ...north, clear: 2.6, top: 3.84 }
const west = -Math.PI / 2

// Looking at the long west face: left niche, open aisle, illuminated
// glazed cabinet and a second opening at the south end beside the till.
export const alamode = {
  x: north.x0,
  z: (north.z0 + north.z1) / 2,
  yaw: west,
  width: north.z1 - north.z0,
  depth: north.x1 - north.x0,
}
const g = islandsPlan.at(alamode)
function fixture(u: number, v: number, w: number, d: number, h: number) {
  g.block(0, u, v, w, d, 0, h)
  return { u, v, w, d, h }
}
export const eventFixtures = {
  back: fixture(0, -4.08, 8, 0.24, 3.84),
  end: fixture(-3.8975, -2.09, 0.205, 3.74, 2.82),
  niche: fixture(-3.011, -0.633, 1.968, 1.204, 2.82),
  spotlight: fixture(1.341, -0.376, 1.266, 0.674, 2.82),
  corner: fixture(3.852, -0.196, 0.28, 0.32, 2.82),
  wallShelves: fixture(-3.499, -2.618, 0.554, 2.766, 2.404),
  photoFrame: fixture(-1.602, -3.762, 2.668, 0.336, 2.424),
  display: fixture(-1.596, -0.73, 0.636, 1.218, 1.286),
  stock: fixture(2.179, -3.199, 3.602, 1.54, 2.82),
  raffle: fixture(3.495, -2.215, 0.896, 0.426, 1.28),
}
const centralAisle = { ...north, x0: north.x0 + 0.299, z1: north.z1 - 0.205 }
const photoArea = orientedRect(0, ...g.point(-1.44, -2.561), 2.254, 1.81, alamode.yaw)
const drawArea = orientedRect(0,...g.point(2.579,-1.265),1.894,1.372,alamode.yaw)
const goods = [...islandsPlan.fixtures]
g.pin(
  0,
  -0.13,
  -1.658,
  'centralAlamode',
  'mall',
  'Ekimaru A La Mode · 森贝儿家族限定店',
  'EKIMARU A LA MODE · Sylvanian Families Pop-up Park',
  'エキマル ア・ラ・モード JR大阪駅中央口店 シルバニアファミリー ポップアップパーク',
  '2026 年 12 月 9 至 22 日，中央通道北侧的限时店。可在陈列架间参观，柜台旁有抽签陈列。',
  'A temporary shop in the north half of the central concourse, 9–22 December 2026. Displays include the prize draw and a photo corner.',
  {
    arrival: [{ ...centralAisle, exclude: [...goods, photoArea, drawArea] }],
    aliases: [
      'エキマルアラモード',
      'EKIMARU À LA MODE',
      'エキマル ア・ラ・モード 中央改札前',
      'エキマルア･ラ･モード',
      'シルバニア',
      '临时店',
      '快闪店',
      'Sylvanian Families',
    ],
  },
)
g.pin(
  0,
  -1.44,
  -2.62,
  'centralAlamodePhoto',
  'view',
  '森贝儿家族限定店 · 拍照角',
  'Sylvanian Families Pop-up · Photo Corner',
  'エキマル ア・ラ・モード フォトスポット',
  '中央通道限时店内，朝向小屋背景的留影位置。',
  'A house-shaped photo setting inside the Central Gate pop-up shop.',
  { arrival: [{ ...photoArea, exclude: goods }], aliases: ['合照', '摄影角', 'photo spot', '撮影'] },
)

g.pin(0,2.46,-1.352,'centralAlamodeDraw','mall',
  '森贝儿家族限定店 · 抽签柜台','Sylvanian Families Pop-up · Prize Draw',
  'エキマル ア・ラ・モード わくわくくじ',
  '限定店南侧的抽签陈列与柜台。','Prize display and counter at the south end of the pop-up.',
  {arrival:[{...drawArea, exclude:goods}], aliases:['わくわくくじ','抽奖','抽签','prize draw']})

const floor = islandsPlan.at()
const x = (south.x0 + south.x1) / 2
floor.block(0, x, (south.z0 + south.z1) / 2, south.x1 - south.x0, south.z1 - south.z0, 0, islandCeiling.top)

// A-1 trades on the corner. The chilled 551 case is on the west
// run under a second Kiosk fascia; the drinks recess faces south.
export const tradeFaces = {
  bread: { x, z: south.z0, yaw: Math.PI, width: 4.412 },
  sandwiches: { x: south.x0, z: 22.386, yaw: west, width: 4.258 },
  chilled: { x: south.x0, z: 27.364, yaw: west, width: 4.638 },
  drinks: { x: -1.265, z: south.z1, yaw: 0, width: 1.688 },
}
type Face = (typeof tradeFaces)[keyof typeof tradeFaces]
function apron(s: Face) {
  return orientedRect(0, ...localPoint(s.x, s.z, s.yaw, 0, 1.197), s.width, 1.818, s.yaw)
}
const { bread, sandwiches, chilled, drinks } = tradeFaces
islandsPlan
  .at(bread)
  .pin(
    0,
    -0.303,
    1.223,
    'centralA1',
    'mall',
    'A-1 Bakery · 中央检票口店',
    'A-1 Bakery · Central Gate',
    'エーワンベーカリー JR大阪駅中央口店',
    '中央通道南段，转角面包柜与冷藏三明治柜。樱桥的分店在夹层。',
    'Corner counter with a bakery case and chilled sandwiches. The Sakurabashi branch is on the mezzanine.',
    { arrival: [apron(bread), apron(sandwiches)], aliases: ['A-1 BAKERY', 'A1面包店', 'エーワン', 'キヨスク'] },
  )
islandsPlan
  .at(chilled)
  .pin(
    0,
    0,
    1.227,
    'centralCourtHorai',
    'mall',
    '551 蓬莱 · 中央口冷藏专卖店',
    '551 Horai · Central Gate Chilled Counter',
    '551蓬莱 JR大阪駅中央口店 チルド専門売店',
    '中央通道南段的冷藏外带柜。热食柜在御堂筋口。',
    'Chilled takeaway counter on the west side of the southern kiosk. Hot food is sold at the Midosuji branch.',
    { arrival: [apron(chilled)], aliases: ['551 HORAI', '冷藏肉包', '冷蔵', '豚まん', 'pork buns'] },
  )
islandsPlan
  .at(drinks)
  .pin(
    0,
    0,
    1.182,
    'centralIslandDrink',
    'rail',
    '中央通道南段 · 饮料自贩机',
    'Central Concourse South · Drinks Machine',
    '中央コンコース南 キヨスク 飲料自動販売機',
    '中央通道南端，冷藏柜旁朝向地下街入口的饮料机。',
    'Drinks machine on the south end of the kiosk facing the underground arcade.',
    { arrival: [apron(drinks)], aliases: ['自动售货机', '自販機', 'vending machine'] },
  )

function attendant(site: Face | typeof alamode, u: number, v: number): Spawn & { role: 'retail' } {
  const [x, z] = localPoint(site.x, site.z, site.yaw, u, v)
  return { x, y: 0, z, yaw: site.yaw, role: 'retail' }
}
export const islandsStaff = [
  attendant(alamode, 1.994, -3.175),
  attendant(bread, -0.683, -1.238),
  attendant(chilled, -0.653, -1.373),
]

export const islandViews = [
  ['central-alamode', -7.588, 0, -28.385, -3.04, -26.592, -0.048, 2.166],
  ['central-alamode-counter', -3.362, 0, -27.297, -1.923, -24.48, 0.027, 1.261],
  ['central-alamode-photo', -2.914, 0, -27.602, -0.8, -29.064, 0.045, 1.12],
  ['central-alamode-out', -2.281, 0, -27.113, -5.939, -27.007, -0.035, 1.326],
  ['central-a1-bakery', -4.768, 0, 17.995, -2.739, 21.318, -0.029, 2.295],
  ['central-a1-chiller', -6.808, 0, 20.501, -4.223, 22.672, 0.036, 1.893],
  ['central-551-chilled', -7.137, 0, 28.85, -4.69, 27.096, 0.01, 1.779],
  ['central-south-drinks', 0.48, 0, 32.01, -1.981, 29.059, 0.012, 2.464],
] as const
