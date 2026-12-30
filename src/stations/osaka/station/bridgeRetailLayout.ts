import { orientedRect, type Seat } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { chair } from '../../../kit/seating.ts'
import { concourseShop } from './concourseShop.ts'
import { equipment, type RoomName } from './publicEquipmentLayout.ts'
import { encloseSeats } from './diningLayout.ts'
import { bridgePublic, bridgePaid, express, expressBar, expressSeats, type Stand } from './jrStandsLayout.ts'

export const bridgeRetail = floorplan()
const { atm, devices } = equipment(bridgeRetail)
export const bridgeBankDevices = devices

// Slot 1 opens to the public N-S passage; only slot 3 opens to the
// platforms. Its ATM and exchange machine face the paid aisle directly.
function convenience(site: Stand, inside: boolean) {
  const id = inside ? 'bridgeHeartPaid' : 'bridgeHeart'
  const label: RoomName = inside
    ? ['连络桥口闸内 Heart-in', 'Bridge Gate Inside · Heart-in', site.name]
    : ['连络桥口闸外 Heart-in', 'Bridge Gate Outside · Heart-in', site.name]
  const shop = concourseShop(bridgeRetail, site, id, label, site.y)
  const { solid, local } = shop
  const doors = inside ? [] : shop.entrances([-2.425, 2.425], 2.186, 0.18, 0.123)
  if (inside) {
    // No door across either side of the front snack island. The right
    // end contains two machines with their controls facing the passage.
    solid(0, -site.depth + 0.11, site.width, 0.22, site.height)
    for (const d of [-1, 1]) solid(d * (site.width / 2 - 0.113), -site.depth / 2, 0.226, site.depth, site.height)
    solid(-3.925, -0.394, 1.128, 0.719, 1.38)
  }
  const shelf = solid(inside ? -0.295 : 0, -0.769, inside ? 1.732 : 2.304, 0.916, 1.626)
  const till = solid(-2.144, -site.depth + 1.492, 2.324, 0.655, 1.359)
  solid(till.x, -site.depth + 0.692, till.w, 0.967, 2.091)
  shop.employee(till.x, -site.depth + 0.719, 0, 'retail')
  const cold = solid(inside ? 1.873 : 1.436, -site.depth + 0.521, inside ? 4.461 : 4.165, 0.589, 2.31)
  const dry = solid(-site.width / 2 + 0.658, -1.899, 0.738, 2.445, 1.811)
  const [x, z] = local.point(inside ? 3.881 : 4.444, inside ? -0.579 : -site.depth + 0.647)
  const bank = atm({ id: id + 'Atm', x, y: site.y, z, yaw: site.yaw }, 'seven', label)
  const exchange = inside ? solid(2.993, -0.635, 0.851, 0.842, 2.241) : undefined
  if (exchange)
    shop.stop(
      'Exchange',
      exchange.x,
      0.775,
      0.851,
      1.545,
      ['外币兑换机', 'Currency Exchange', '外貨両替機'],
      '闸内便利店靠站台通道一侧，与 ATM 并排。',
      'Beside the Seven Bank ATM facing the paid concourse.',
      ['SMART EXCHANGE', '换汇'],
    )
  shop.stop(
    'Till',
    till.x,
    till.z + 0.926,
    1.71,
    0.992,
    ['收银台', 'Checkout', 'レジ'],
    '从进店左侧的通道到收银台。',
    'At the end of the left entrance aisle.',
  )
  shop.stop(
    'Cold',
    cold.x,
    cold.z + 1.066,
    1.697,
    1.306,
    ['冷藏柜', 'Cold Drinks', '冷蔵ケース'],
    '店内背墙的玻璃冷柜。',
    'Glazed cases at the back of the store.',
  )
  shop.stop(
    'Snacks',
    shelf.x,
    -1.98,
    1.28,
    1.224,
    ['点心架', 'Snacks', '菓子棚'],
    '两口之间的双面货架。',
    'Double-sided island between the two openings.',
  )
  shop.register(
    inside ? 1.53 : doors[1].x,
    -0.924,
    inside ? '连络桥口内 1、2 番站台一侧，通道对面是 iicot。' : '南北连络桥北段，闸外，面向西侧观景窗。',
    inside
      ? 'Inside the gates, opposite iicot near tracks 1 and 2.'
      : 'On the public North-South Bridge, facing the west windows.',
    ['便利店', 'セブンイレブン', '7-Eleven', 'ハートイン'],
  )
  return { site, doors, inside, shelf, till, cold, dry, bank, exchange, staff: shop.staff, room: shop.inside }
}
export const outerHeart = convenience(bridgePublic, false)
export const innerHeart = convenience(bridgePaid[1], true)

function accessories() {
  const s = bridgePaid[0]
  const a = concourseShop(bridgeRetail, s, 'bridgeIicot', ['iicot 美妆杂货', 'iicot Cosmetics', s.name], s.y)
  const opening = a.entrance(0, 3.246, 0.207)
  const left = a.solid(-3.018, -0.651, 2.651, 0.819, 1.78)
  const shawls = a.solid(2.218, -0.756, 1.098, 0.735, 1.591)
  const right = a.solid(3.572, -0.651, 1.601, 0.823, 1.594)
  const bags = [-1, 1].map((side) => a.solid(side * 4.103, -2.52, 0.425, 2.728, 2.134))
  const shelves = a.solid(0, -4.351, 7.247, 0.526, 2.225)
  const till = a.solid(0, -2.05, 1.539, 0.671, 1.306)
  a.solid(0, -3.245, till.w, 1.748, 1.364)
  a.stop(
    'Till',
    0,
    -0.948,
    1.762,
    1.266,
    ['收银台', 'Checkout', 'レジ'],
    '进店直行是收银台，左右是货架。',
    'The till stands between two browsing aisles.',
  )
  a.stop(
    'Accessories',
    -2.601,
    -1.868,
    1.76,
    1.356,
    ['首饰柜', 'Accessories', 'アクセサリー'],
    '金属陈列架上有耳坠和发饰。',
    'Earrings and hair accessories on the hanging racks.',
  )
  a.stop(
    'Cosmetics',
    2.52,
    -2.84,
    1.753,
    1.79,
    ['化妆品架', 'Beauty Shelves', '化粧品'],
    '店内右侧的彩妆试色架和后墙。',
    'Cosmetics by the right-hand aisle and the back wall.',
  )
  a.register(
    -1.496,
    -1.513,
    '闸内南段，正对便利店，首饰柜与围巾架之间可入店。',
    'Opposite the paid Heart-in, between the accessories counter and scarf rack.',
    ['イイコット', '时尚', '杂货', 'メイク'],
  )
  return { opening, left, right, shawls, bags, shelves, till }
}
export const iicotDisplay = accessories()
export const bridgeRetailStaff = [...outerHeart.staff, ...innerHeart.staff]

// Retain the actual 22 chair centres, including the two separated four-seat
// counters. Side entries for the two-tops keep the middle window bay free.
export const expressChairs: Seat[] = []
for (const [i, f] of expressSeats.entries()) {
  for (let j = 0; j < f.seats; j++) {
    const key = 'expressCafe:' + i + ':' + j
    if (f.window) {
      const x = f.x + (j - 1.5) * 0.896
      expressChairs.push(chair(express, key, 12, x, f.z + 0.362, Math.PI, 0.784, x, f.z + 1.239))
    } else {
      const d = j ? 1 : -1,
        sofa = j && f.x > 3
      const x = f.x + (sofa ? 0.761 : d * 0.734)
      expressChairs.push(
        chair(
          express,
          key,
          12,
          x,
          f.z,
          (-d * Math.PI) / 2,
          sofa ? 0.529 : 0.534,
          x - (sofa ? 0.224 : 0),
          f.z - (f.x > 3 ? 1.18 : 1.08),
        ),
      )
    }
  }
}
export const expressRoom = orientedRect(
  express.y,
  express.x + express.depth / 2,
  express.z,
  express.depth - 0.32,
  express.width - 0.409,
  0,
)
encloseSeats(expressChairs, expressRoom)
const frame = bridgeRetail.at()
for (const [s, window] of [
  [expressChairs[2], true],
  [expressChairs[9], false],
] as const) {
  const { x, z } = s.stand
  frame.pin(
    12,
    x,
    z,
    window ? 'expressWindowSeat' : 'expressTableSeat',
    'mall',
    window ? 'DELI CAFE Express · 窗边高脚椅' : 'DELI CAFE Express · 双人桌',
    window ? 'DELI CAFE Express · Window Stool' : 'DELI CAFE Express · Table for Two',
    window ? 'デリカフェエキスプレス 大阪店 窓際' : 'デリカフェエキスプレス 大阪店 テーブル席',
    window ? '靠近观景窗的两排高脚椅，中间留出赏车位置。' : '靠墙的双人桌与软垫卡座。',
    window
      ? 'Window stools either side of the open railway view.'
      : 'Table and upholstered seat along the side wall.',
    { arrival: [orientedRect(12, x, z, 0.611, 0.611, 0)], aliases: ['座位', 'Seats'] },
  )
}
const cafe = bridgeRetail.at(express)
const u = expressBar.x + expressBar.d / 2 + 0.944,
  v = expressBar.z
cafe.pin(
  12,
  u,
  v,
  'expressCounter',
  'mall',
  'DELI CAFE Express · 点餐柜台',
  'DELI CAFE Express · Order Counter',
  'デリカフェエキスプレス 大阪店 レジ',
  '进门左侧是饮品和面包柜台。',
  'The drinks and bakery counter inside the doors.',
  { arrival: [orientedRect(12, ...cafe.point(u, v), 1.471, 5.86, express.yaw)] },
)
