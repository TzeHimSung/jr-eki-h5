import { floorplan } from '../../../kit/floorplan.ts'
import { crossing, crossingZ } from './jrMezzanine.ts'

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
  const [z0, z1] = side === 1
    ? [crossing.z0 + 0.1, crossingZ - 1.58]
    : [crossingZ + 1.58, crossing.z1 - 0.1]
  crossingShops.push({ id, name, kind, x0, x1, z0, z1, y: 3, side })
  hall.block(3, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, 2.422)
}
// The M2 guide numbers the inner cross-passage west to east. Bay 3
// has no tenant listed; the last entry, 8, is a different paid hall.
front(1, 'エーワンベーカリー', 'bakery', -99.85, -90.75, 1)
front(2, 'セブン-イレブン ハートイン', 'heart', -90.69, -79.29, 1)
front(4, '麺亭しおつる', 'soba', -66.44, -58.14, 1)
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
