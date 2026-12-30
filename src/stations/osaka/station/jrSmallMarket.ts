import { concourseShop, type ShopSite } from './concourseShop.ts'
import type { floorplan } from '../../../kit/floorplan.ts'

type Branch = 'sakuraHeart' | 'platformHeart11'

// Both shallow Heart-ins have a continuous customer aisle. The M2
// branch has two automatic doors and an exchange unit. The platform
// shop has one wide opening around a low, freestanding display rack.
export function jrSmallMarket(plan: ReturnType<typeof floorplan>, site: ShopSite, id: Branch) {
  const mezz = id === 'sakuraHeart',
    y = mezz ? 3 : 6
  const shop = concourseShop(
    plan,
    site,
    id,
    mezz
      ? [
          '7-Eleven Heart-in · 樱桥口内店',
          '7-Eleven Heart-in · Sakurabashi M2',
          'セブン-イレブン ハートイン JR大阪駅桜橋口内店',
        ]
      : [
          '7-Eleven Heart-in · 11 番站台店',
          '7-Eleven Heart-in · Platform 11',
          'セブン-イレブン ハートイン JR大阪11番のりば店',
        ],
    y,
  )
  const half = site.width / 2
  const entries = mezz ? shop.entrances([-2.538, 2.538], 2.14, 0.232, 0.13) : [shop.entrance(0, 4.978, 0.232, 0.13)]
  const promo = mezz ? undefined : shop.solid(0, -0.323, 1.097, 0.566, 1.274)
  const doors = promo
    ? [-1, 1].map((s) => {
        const left = s < 0 ? entries[0].left : promo.w / 2
        const right = s > 0 ? entries[0].right : -promo.w / 2
        return { left, right, x: (left + right) / 2, w: right - left }
      })
    : entries
  const exchange = mezz ? shop.solid(-0.886, -0.695, 0.862, 0.871, 2.242, Math.PI) : undefined
  const till = shop.solid(half - 1.038, -1.624, 2.238, 1.56, 1.242, -Math.PI / 2)
  const fridge = shop.solid(mezz ? -2.405 : -1.866, -site.depth + 0.519, mezz ? 4.46 : 3.581, 0.6, 2.296)
  const snacks = shop.solid(mezz ? 1.769 : 1.29, -site.depth + 0.501, mezz ? 3.297 : 2.581, 0.544, 1.817)
  const west = shop.solid(-half + 0.529, -1.57, 2.372, 0.577, 1.833, Math.PI / 2)
  const seasonal = shop.solid(-half + 1.438, -0.589, 1.024, 0.638, 1.347, Math.PI)
  shop.employee(half - 0.661, -1.75, -Math.PI / 2, 'retail')
  shop.stop(
    'Till',
    half - 2.607,
    -1.465,
    1.124,
    1.335,
    ['收银台', 'Checkout', 'レジ'],
    '靠东端的收银台。',
    'At the east end of the aisle.',
  )
  shop.stop(
    'Cold',
    fridge.x - 0.747,
    -1.621,
    1.108,
    0.948,
    ['冷藏柜', 'Drinks Cooler', '冷蔵ケース'],
    '店内后墙的玻璃冷藏柜。',
    'Glass-fronted coolers along the rear wall.',
  )
  shop.stop(
    'Snacks',
    0.416,
    -1.67,
    1.076,
    0.847,
    ['点心架', 'Packaged Snacks', 'お菓子'],
    '冷藏柜和收银台之间的货架。',
    'The shelves between the cooler and the checkout.',
  )
  if (exchange)
    shop.stop(
      'Exchange',
      exchange.x,
      -1.829,
      1.064,
      0.879,
      ['外币兑换机', 'SMART EXCHANGE', '外貨両替機'],
      '从西侧门进店后向右，靠近两门之间的立柱。',
      'Right of the west entrance, by the pier between the two doors.',
      ['外币兑换', '両替', 'SMART EXCHANGE Sakurabashi'],
    )
  shop.register(
    doors[0].x,
    -1.107,
    mezz
      ? '樱桥口与中央口夹层横廊北侧，A-1 面包柜旁。两道玻璃门通往同一间便利店。'
      : '11 番站台北墙的便利店。向西是候车室，向东经过樱桥口楼梯可到旅弁当。',
    mezz
      ? 'Both glass doors beside A-1 Bakery lead into the same paid mezzanine shop.'
      : 'On the north wall of platform 11, between the waiting room and the Sakurabashi stairs.',
    mezz
      ? ['樱桥口便利店', '桜橋口内店', 'Heart-in Sakurabashi']
      : ['11番站台便利店', 'JR大阪11番のりば', 'Heart-in 11'],
  )
  return {
    site,
    id,
    doors,
    promo,
    exchange,
    till,
    fridge,
    snacks,
    west,
    seasonal,
    inside: shop.inside,
    staff: shop.staff,
    sliders: mezz ? entries.map((d) => d.leaf) : [],
  }
}

export type SmallMarket = ReturnType<typeof jrSmallMarket>
