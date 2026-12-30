import { floorplan } from '../../../kit/floorplan.ts'
import { crossing, crossingHalf, crossingZ, shiotsuruBay } from './jrMezzanine.ts'
import { concourseShop } from './concourseShop.ts'
import { jrSmallMarket } from './jrSmallMarket.ts'
import { shiotsuruLayout } from './shiotsuruLayout.ts'

export const jrCrossingPlan = floorplan()
const hall = jrCrossingPlan.at()
type CrossingShop = {
  id: number
  name: string
  kind: 'bakery' | 'heart' | 'soba' | 'rice' | 'potato' | 'bagel'
  x0: number
  x1: number
  z0: number
  z1: number
  y: 3
  side: 1 | -1
}
export const crossingShops: CrossingShop[] = []
function front(id: number, name: string, kind: CrossingShop['kind'], x0: number, x1: number, side: 1 | -1) {
  const [z0, z1] =
    side === 1
      ? [(kind === 'soba' ? shiotsuruBay.z0 : crossing.z0) + 0.1, crossingZ - crossingHalf]
      : [crossingZ + crossingHalf, crossing.z1 - 0.1]
  crossingShops.push({ id, name, kind, x0, x1, z0, z1, y: 3, side })
  if (kind === 'bakery' || kind === 'rice' || kind === 'potato')
    hall.block(3, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, 2.422)
}
// Bay 3 opens on December 16, one day after our reference date.
// Directory no. 8 is in the separate Midosuji mezzanine.
front(1, 'エーワンベーカリー', 'bakery', -99.85, -90.75, 1)
front(2, 'セブン-イレブン ハートイン', 'heart', -90.69, -79.29, 1)
front(4, '麺亭しおつる', 'soba', shiotsuruBay.x0, shiotsuruBay.x1, 1)
front(5, 'おにぎり家一粒', 'rice', -58.01, -49.17, 1)
front(7, 'miniらぽPLUS+', 'potato', -94.12, -83.88, -1)
front(6, 'ベーグル＆ベーグルwithカプセルコーヒーショップ', 'bagel', -57.4, -49.12, -1)
hall.pin(
  3,
  -74.263,
  crossingZ,
  'sakurabashiM2',
  'rail',
  '樱桥口与中央口夹层',
  'Sakurabashi–Central Passage',
  '桜橋口・中央口 中2階通路',
  '大阪站检票区内的横向通道。西端到樱桥口楼梯，东端接中央口夹层，沿途有面包、饭团和荞麦面。',
  'Inside the JR gates. The west stairs lead to Sakurabashi and the east side joins the Central Gate mezzanine. Bakeries and soba line the crossing.',
)
const bakery = crossingShops.find((s) => s.kind === 'bakery')!
hall.pin(
  3,
  (bakery.x0 + bakery.x1) / 2,
  crossingZ - 0.47,
  'a1BakeryM2',
  'mall',
  'A-1 Bakery 大阪站中2F店',
  'A-1 Bakery (Sakurabashi M2)',
  'エーワンベーカリー JR大阪駅中2階店',
  '创业于 1948 年的老字号德式面包房，位于樱桥口中二层南侧检票内横连廊西端，主打芝士卷与现烤面包。',
  'Historic bakery established in 1948 at the west end of the paid M2 cross-passage between Sakurabashi and Central mezzanines.',
  { arrival: [{ y: 3, x0: bakery.x0, x1: bakery.x1, z0: bakery.z1, z1: crossingZ + 0.23 }] },
)

function site(kind: CrossingShop['kind']) {
  const s = crossingShops.find((s) => s.kind === kind)!
  return {
    x: (s.x0 + s.x1) / 2,
    z: s.side > 0 ? s.z1 : s.z0,
    yaw: s.side > 0 ? 0 : Math.PI,
    width: s.x1 - s.x0,
    depth: s.z1 - s.z0,
    height: 2.4,
  }
}
for (const [kind, id, zh, en, jp, width] of [
  ['rice', 'm2Onigiri', '饭团家 一粒 · 横廊外带柜', 'Onigiriya Hitotsubu · M2', 'おにぎり家一粒 JR大阪駅店', 5.079],
  [
    'potato',
    'm2Rapo',
    'mini らぽ PLUS+ · 樱桥口内柜台',
    'Mini Rapo Plus · Sakurabashi',
    'miniらぽPLUS+ JR大阪駅桜橋口内店',
    4.376,
  ],
] as const) {
  const s = site(kind),
    sign = s.yaw === 0 ? 1 : -1
  hall.pin(
    3,
    s.x,
    s.z + sign * 0.919,
    id,
    'mall',
    zh,
    en,
    jp,
    kind === 'rice' ? '横廊北排东端的手作饭团售柜。' : '横廊南侧的红薯点心售柜，与御堂筋店分开。',
    kind === 'rice'
      ? 'Takeaway rice balls at the east end of the north row.'
      : 'Sweet potato pastries on the south side of the crossing, separate from the Midosuji shop.',
    {
      arrival: [
        {
          y: 3,
          x0: s.x - width / 2,
          x1: s.x + width / 2,
          z0: s.z + Math.min(0, sign * 1.56),
          z1: s.z + Math.max(0, sign * 1.56),
        },
      ],
      aliases: kind === 'rice' ? ['饭团', '一粒', 'Onigiri'] : ['mini Rapo', 'らぽっぽ', '红薯派'],
    },
  )
}

export const market = jrSmallMarket(jrCrossingPlan, site('heart'), 'sakuraHeart')
export const shiotsuru = shiotsuruLayout(jrCrossingPlan, site('soba'))
export const crossingSeats = shiotsuru.seats

const bagelCounter = concourseShop(
  jrCrossingPlan,
  site('bagel'),
  'm2Bagel',
  ['BAGEL & BAGEL · 大阪站夹层', 'Bagel & Bagel · M2', 'ベーグル＆ベーグル with CAPSULE COFFEE SHOP JR大阪駅店'],
  3,
)
const door = bagelCounter.entrance(0.196, 3.325, 0.259)
const display = bagelCounter.solid(-2.462, -1.126, 1.86, 1.643, 1.689, Math.PI / 2)
const coffee = bagelCounter.solid(-0.785, -2.781, 5.44, 0.636, 1.936)
const casework = bagelCounter.solid(2.787, -1.703, 2.83, 2.314, 1.043, -Math.PI / 2)
bagelCounter.employee(2.923, -1.29, -Math.PI / 2, 'food')
bagelCounter.stop(
  'Till',
  0.972,
  -1.182,
  1.037,
  1.26,
  ['结账台', 'Checkout', 'レジ'],
  '右侧黑色收银柜与咖啡机。',
  'The dark counter with the coffee machine, on the right.',
)
bagelCounter.stop(
  'Coffee',
  -0.61,
  -1.742,
  1.58,
  1.039,
  ['胶囊咖啡架', 'Capsule Coffee', 'カプセルコーヒー'],
  '后排按口味摆放的胶囊咖啡。',
  'Boxed coffee capsules against the back wall.',
)
bagelCounter.register(
  door.x,
  -0.897,
  '横廊南侧靠中央口，左面是分层贝果架，右面收银。店内不设堂食席。',
  'South side of the paid crossing. A bagel rack lines the left side, opposite the till. Takeaway only.',
  ['贝果', 'ベーグル', 'BAGEL & BAGEL', 'Capsule Coffee Shop'],
)
export const bagel = {
  site: bagelCounter.site,
  id: bagelCounter.id,
  doors: [door],
  display,
  coffee,
  casework,
  staff: bagelCounter.staff,
}
