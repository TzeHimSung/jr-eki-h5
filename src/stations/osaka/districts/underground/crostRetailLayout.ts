import type { Seat } from '../../../../core/world.ts'
import type { floorplan } from '../../../../kit/floorplan.ts'
import { chair } from '../../../../kit/seating.ts'
import { concourseShop } from '../../station/concourseShop.ts'
import { encloseSeats } from '../../station/diningLayout.ts'
import { equipment, type RoomName } from '../../station/publicEquipmentLayout.ts'
import type { CrostTenantSpec } from './crostLayout.ts'

type Plan = ReturnType<typeof floorplan>
type Display =
  | 'gems'
  | 'handbags'
  | 'watches'
  | 'bands'
  | 'garments'
  | 'shirts'
  | 'knitwear'
  | 'lenses'
  | 'cameras'
  | 'headphones'
  | 'chargers'
  | 'demos'
  | 'gold'
  | 'cooler'
  | 'snacks'
  | 'till'
  | 'reception'
  | 'consultation'
  | 'curtains'
type Opening = { u: number; w: number; sliding?: boolean; pocket?: 1 | -1 }
const side = Math.PI / 2

// Use the sales window as the origin; dimensions include solid service
// backs, not just the public lobby. The south cross passage lies at v > 0.
function unit(plan: Plan, a: CrostTenantSpec, y: number, names: RoomName, openings: Opening[]) {
  const { x0, x1, z0, z1, id } = a
  const site = { x: (x0 + x1) / 2, z: z1, yaw: 0, width: x1 - x0, depth: z1 - z0, height: 3.51 }
  const b = concourseShop(plan, site, id, names, y)
  const { local, solid } = b
  const half = site.width / 2,
    depth = site.depth
  const seats: Seat[] = []
  const devices = equipment(plan)
  const cases: (ReturnType<typeof solid> & { kind: Display })[] = []
  const panes: { u: number; w: number }[] = []
  local.floor(y, -half, -depth - 0.04, half, 0.03, 'subway')
  solid(0, -depth + 0.104, site.width, 0.208, site.height)
  for (const s of [-1, 1]) solid(s * (half - 0.102), -depth / 2, 0.204, depth, site.height)
  let from = -half
  for (const { u, w } of [...openings, { u: half, w: 0 }]) {
    const end = u - w / 2
    if (end > from) {
      const x = (end + from) / 2
      solid(x, -0.139, end - from, 0.278, site.height)
      panes.push({ u: x, w: end - from })
    }
    from = u + w / 2
  }
  const doors = openings
    .filter((o) => o.sliding)
    .map(({ u, w, pocket }) => ({
      id,
      x: site.x + u,
      y,
      z: site.z - 0.204,
      yaw: 0,
      width: w,
      height: 2.413,
      pocket,
      stripe: a.style === 'seven' ? 0x22885a : 0x7bbfbf,
    }))
  function display(kind: Display, x: number, z: number, w: number, d: number, h: number, yaw = 0) {
    const rec = { ...solid(x, z, w, d, h, yaw), kind }
    cases.push(rec)
    return rec
  }
  function row(s: 1 | -1, n: number, v: number, pitch: number, innerEdge: number) {
    const u = s * (half - innerEdge)
    solid(u, v, 0.51, n * pitch, 1.0)
    for (let i = 0; i < n; i++) {
      const p = v + (i - (n - 1) / 2) * pitch
      const seat = chair(site, id + ':' + seats.length, y, u, p, -s * side, 0.46, u - s * 0.868, p)
      seat.sidestep = Math.min(pitch * 0.5, 0.31)
      seats.push(seat)
    }
    encloseSeats(seats, b.inside)
  }
  function seating(key: string, index: number, labels: RoomName, zh: string, en: string) {
    const p = seats[index].stand
    b.stop(key, p.x - site.x, p.z - site.z, 1.063, 0.912, labels, zh, en)
  }
  return {
    ...b,
    shop: a,
    names,
    y,
    openings,
    panes,
    doors,
    display,
    cases,
    seats,
    row,
    seating,
    devices,
    half,
    depth,
  }
}
export type CrostRetail = ReturnType<typeof unit>

export function crostRetail(plan: Plan, stores: readonly CrostTenantSpec[], y: number) {
  const rooms: CrostRetail[] = []
  function start(n: number, zh: string, en: string, ...open: Opening[]) {
    const shop = stores.find((s) => s.num === n)!
    const room = unit(plan, shop, y, [zh + ' · CROST', en + ' · CROST', shop.jp + ' クロスト大阪'], open)
    rooms.push(room)
    return room
  }
  const buy = start(1, 'BuySell 名品咨询', 'BuySell Reception', { u: 0, w: 6.43 })
  buy.display('consultation', 0, -buy.depth + 1.298, buy.site.width - 0.418, 2.17, 3.15)
  buy.display('gems', 0, -1.71, 2.21, 0.91, 1.15)
  for (const s of [-1, 1]) {
    buy.display('handbags', s * 5.73, -1.075, 4.137, 0.754, 1.498, Math.PI)
    buy.display('handbags', s * (buy.half - 0.66), -3.153, 4.43, 0.78, 2.159, -s * side)
    buy.display('gems', s * 4.816, -3.768, 3.168, 0.8, 1.218)
  }
  buy.employee(0, -buy.depth + 1.12, 0, 'retail')
  buy.stop(
    'Desk',
    0,
    -4.47,
    2.46,
    1.41,
    ['咨询柜台', 'Enquiries', '受付'],
    '越过珠宝展柜，柜台后的鉴定区不开放。',
    'Beyond the glass case. The valuation rooms behind the desk are private.',
  )
  buy.register(
    -2.159,
    -1.61,
    '地下东街尽头的名品买卖店，接待区在中央展柜后。',
    'At the east end of the arcade, with reception behind the central vitrine.',
    ['バイセル', 'BuySell', '奢侈品回收', '名品咨询'],
  )

  const suits = start(4, 'SUIT SELECT 西装', 'Suit Select', { u: 0, w: 3.439 })
  suits.display('till', 0, -suits.depth + 1.12, suits.site.width - 0.412, 1.813, 1.063)
  for (const s of [-1, 1]) {
    suits.display('garments', s * (suits.half - 0.595), -3.122, 4.97, 0.72, 2.174, -s * side)
    suits.display('shirts', s * (suits.half - 0.518), -6.614, 1.92, 0.602, 2.327, -s * side)
  }
  suits.display('knitwear', 0, -3.93, 0.873, 2.89, 0.895)
  suits.employee(-0.7, -suits.depth + 1.032, 0, 'retail')
  suits.stop(
    'Till',
    0,
    -suits.depth + 3.094,
    2.21,
    1.39,
    ['收银台', 'Till', 'レジ'],
    '沿两侧的西装架走到店内侧。',
    'At the far end between the suit rails.',
  )
  suits.register(
    0,
    -1.39,
    '南口小梯西边，店门朝地下东街，西装挂架分列木台两侧。',
    'West of the South Gate steps, with dark suits on both sides of the long display.',
    ['SUIT SELECT', 'スーツセレクト', '西装店'],
  )

  const watch = start(5, 'VOLKS 钟表', 'Volks Watch Repair', { u: 0, w: 2.403 })
  watch.display('reception', 0, -watch.depth + 1.467, watch.site.width - 0.41, 2.51, 1.03)
  watch.display('bands', -watch.half + 0.382, -2.645, 4.591, 0.342, 2.199, side)
  watch.display('watches', watch.half - 0.397, -2.876, 4.697, 0.372, 2.274, -side)
  watch.row(-1, 3, -3.163, 0.514, 0.82)
  watch.seating(
    'Try',
    1,
    ['试戴凳', 'Fitting Stools', '試着用スツール'],
    '表带壁柜前的三张木凳。',
    'Three wooden stools in front of the watch straps.',
  )
  watch.employee(0.277, -watch.depth + 1.384, 0, 'retail')
  watch.stop(
    'Repair',
    0,
    -watch.depth + 3.764,
    1.64,
    1.199,
    ['维修受付', 'Service Desk', '修理受付'],
    '穿过表带架与玻璃表柜之间的窄廊，止于修理柜前。',
    'Between the strap display and the glass watch cases, before the workshop.',
  )
  watch.register(
    0,
    -1.234,
    '靠墙有各色表带与试戴凳，另一边是玻璃表柜。',
    'Try-on stools beside the strap racks face a bank of glass cases.',
    ['フォルクス', '腕時計', '手表维修', 'Volks'],
  )

  const dental = start(6, 'THINK TOOTH 牙科前厅', 'Think Tooth Waiting Area', {
    u: 0.594,
    w: 1.383,
    sliding: true,
    pocket: -1,
  })
  dental.display('reception', 0, -dental.depth + 1.735, dental.site.width - 0.412, 3.05, 1.034)
  dental.row(-1, 2, -2.205, 0.655, 0.544)
  dental.row(1, 4, -2.827, 0.599, 0.544)
  dental.seating(
    'Waiting',
    3,
    ['候诊座椅', 'Waiting Seats', '待合席'],
    '前厅的矮凳与靠背椅，诊疗区不开放。',
    'Stools and backed chairs in the lobby, separate from the examination rooms.',
  )
  dental.employee(-0.419, -dental.depth + 1.822, 0, 'retail')
  dental.stop(
    'Desk',
    0,
    -dental.depth + 4.104,
    1.545,
    1.212,
    ['登记台', 'Reception', '受付'],
    '白色咨询台位于候诊前厅后侧，不进入诊疗区。',
    'White desk behind the waiting seats. Treatment rooms are private.',
  )
  dental.register(
    0.376,
    -1.135,
    '从磨砂玻璃右边的门进入候诊厅。',
    'Enter the lobby through the sliding door to the right of the frosted window.',
    ['シンクトゥース', '歯科', 'THINK TOOTH', '牙科', '候诊厅'],
  )

  const hands = start(7, 'Refresh Hands 接待处', 'Refresh Hands Reception', { u: 0.362, w: 1.955 })
  hands.display('curtains', 0, -hands.depth + 2.626, hands.site.width - 0.412, 5.04, 2.9)
  hands.display('reception', -hands.half + 0.781, -2.031, 2.977, 1.13, 1.016, side)
  hands.employee(-hands.half + 0.578, -2.16, side, 'retail')
  hands.register(
    0.519,
    -2.226,
    '地下东街楼梯旁的放松护理店，接待柜后的帘内为服务区。',
    'Next to the stairs on the east arcade. The curtained treatment rooms are not public.',
    ['リフレッシュハンズ', 'Refresh Hands', '按摩', '放松护理'],
  )

  const camera = start(8, '八百富写真机店', 'Yaotomi Camera', { u: 0.349, w: 2.996 })
  camera.display('till', 0, -camera.depth + 1.135, camera.site.width - 0.417, 1.845, 1.047)
  camera.display('cameras', -camera.half + 0.944, -0.529, 1.387, 0.423, 2.019)
  for (const s of [-1, 1]) camera.display('lenses', s * (camera.half - 0.56), -3.578, 5.441, 0.704, 2.172, -s * side)
  camera.display('cameras', 0, -3.403, 0.794, 2.29, 1.247)
  camera.employee(-0.619, -camera.depth + 1.04, 0, 'retail')
  camera.stop(
    'Counter',
    0,
    -camera.depth + 2.95,
    2.35,
    1.137,
    ['相机柜台', 'Camera Counter', 'カメラカウンター'],
    '在镜头陈列柜尽头的接待柜台。',
    'The counter at the end of the lens displays.',
  )
  camera.register(
    0.223,
    -1.37,
    '靠近急救柜，架上和玻璃柜里陈列着相机与镜头。',
    'Cameras and lenses in illuminated glass cabinets by the AED.',
    ['八百富', '八百富写真機店', '相机', 'Yaotomi'],
  )

  const anker = start(9, 'Anker Store 数码店', 'Anker Store', { u: 0, w: 4.15 })
  for (const s of [-1, 1]) {
    anker.display('gold', s * 2.855, -0.524, 1.426, 0.47, 2.584)
    anker.display('chargers', s * (anker.half - 0.444), -3.841, 5.464, 0.458, 2.243, -s * side)
    anker.display('demos', s * 1.172, -2.376, 0.747, 0.739, 1.139)
    anker.display('headphones', s * 1.263, -4.82, 0.725, 1.475, 1.109)
  }
  anker.display('till', 0, -anker.depth + 1.227, anker.site.width - 0.411, 2.038, 1.015)
  anker.employee(0.361, -anker.depth + 1.18, 0, 'retail')
  anker.stop(
    'Demo',
    0,
    -3.672,
    1.22,
    1.263,
    ['体验台', 'Demo Area', '体験コーナー'],
    '在两排充电设备与试听台之间。',
    'Between the charging displays and headphone stands.',
  )
  anker.register(
    0,
    -1.361,
    '青蓝色店口两侧是金色镶片橱窗，店内有试听台与充电配件。',
    'Gold mosaic display windows flank the turquoise entrance to the electronics shop.',
    ['Anker', '安克', 'アンカー', 'Anker Store'],
  )

  // A central gondola divides the two west aisles. Only the eastern
  // entrance has sliding glass leaves. Both open to the same shop.
  const seven = start(
    10,
    '7-Eleven Heart-in',
    '7-Eleven Heart-in',
    { u: -3.57, w: 4.307 },
    { u: 3.25, w: 2.073, sliding: true },
  )
  seven.display('snacks', -3.57, -0.921, 1.073, 1.261, 1.335)
  for (const u of [-3.57, -1.33, 1.022]) seven.display('snacks', u, -4.416, 3.549, 0.879, 1.526, side)
  seven.display('cooler', -1.347, -seven.depth + 0.511, 8.942, 0.573, 2.332)
  seven.display('snacks', -seven.half + 0.455, -4.492, 5.81, 0.479, 1.542, side)
  seven.display('till', seven.half - 1.362, -4.619, 3.634, 2.303, 1.04, -side)
  seven.employee(5.298, -4.234, -side, 'retail')
  seven.stop(
    'Till',
    2.884,
    -4.65,
    1.349,
    2.614,
    ['收银台', 'Checkout', 'レジ'],
    '收银台朝向货架，不与东侧自动门重叠。',
    'Checkout faces the shelves, beyond the sliding entrance.',
  )
  for (const i of [1, 2]) {
    const [x, z] = seven.local.point(3.57 + i * 1.015, -seven.depth + 0.61)
    seven.devices.atm({ id: 'crost10Atm' + i, x, y, z, yaw: 0 }, 'seven', seven.names, i, 0.98)
  }
  seven.register(
    -4.828,
    -1.328,
    '西侧敞开店口中央有货架，两边可进；东侧玻璃门内也可达收银与自动取款区。',
    'The west opening wraps around a display. The east sliding doors lead to the same checkout and two ATMs.',
    ['セブンイレブン クロスト大阪店', '7-Eleven CROST', 'Heart-in CROST', '便利店'],
  )

  const hack = start(12, 'Hack le berry 服饰', 'Hack le berry', { u: -4.98, w: 4.765 }, { u: 4.98, w: 4.765 })
  hack.display('till', 0, -hack.depth + 1.181, 4.91, 1.899, 1.073)
  hack.employee(0.417, -hack.depth + 1.249, 0, 'retail')
  for (const s of [-1, 1]) {
    hack.display('garments', s * 6.347, -hack.depth + 0.622, 6.926, 0.814, 2.019)
    hack.display('shirts', s * (hack.half - 0.561), -3.843, 6.297, 0.657, 2.117, -s * side)
    hack.display('knitwear', s * 3.364, -3.382, 2.296, 1.119, 0.83)
    hack.display('garments', s * 7.389, -3.669, 2.186, 0.658, 1.635, side)
    hack.display('knitwear', s * 8.798, -0.898, 2.531, 0.871, 0.872)
  }
  hack.display('knitwear', 0, -1.022, 4.462, 1.12, 0.86)
  hack.stop(
    'Till',
    0,
    -hack.depth + 3.252,
    2.94,
    1.565,
    ['收银台', 'Till', 'レジ'],
    '两排陈列桌的尽头是收银台。',
    'At the end of the two rows of seasonal clothing.',
  )
  hack.register(
    -4.986,
    -1.43,
    '在药妆店西侧，沿叠放针织衫的木桌与挂衣架选购。',
    'West of the drugstore, with accessory rails and tables of folded knitwear.',
    ['Hack le berry', 'ハックルベリー', '服饰', '针织衫'],
  )
  return rooms
}
