import { orientedRect, type Pos, type Rect } from '../../../../core/world.ts'
import type { Site, floorplan } from '../../../../kit/floorplan.ts'
import { concourseShop } from '../../station/concourseShop.ts'
import { customerArea, diningArea, encloseSeats } from '../../station/diningLayout.ts'
import type { EkiTenant, EkiFace } from './ekiMarcheUnits.ts'

type Plan = ReturnType<typeof floorplan>
type Bay = 'service' | 'shelf' | 'rail' | 'island' | 'pod' | 'bookcase' | 'tasting'
type Fitting = Site & { kind: Bay; w: number; d: number; h: number }
type Panel = Site & { w: number; h: number; face: EkiFace; finish: 'solid' | 'glass' | 'low' }
type Door = Site & Pos & { id: string; width: number; height: number; automatic: boolean; face: EkiFace }
type Front = Site & { width: number; depth: number; height: number }
const pi = Math.PI,
  side = pi / 2
const rotations = { N: pi, E: side, W: -side, S: 0 }
const edge = 0.141

// +Z faces the customer. Shop furniture, seats, openings and pins are all
// derived in the same local frame, even on the second side of a corner shop.
export function frontage(t: EkiTenant, h: number, face = t.face): Front {
  const ends = face === 'N' || face === 'S'
  const w = t.x1 - t.x0,
    d = t.z1 - t.z0
  return {
    x: ends ? t.x0 + w / 2 : face === 'E' ? t.x1 : t.x0,
    z: ends ? (face === 'S' ? t.z1 : t.z0) : t.z0 + d / 2,
    width: ends ? w : d,
    depth: ends ? d : w,
    height: h,
    yaw: rotations[face],
  }
}

const notes: Partial<Record<EkiTenant['theme'], [string, string]>> = {
  expo: [
    '世博会纪念品限时店，档期至 2027 年 2 月 28 日。',
    'The Expo 2025 souvenir pop-up runs through February 28, 2027.',
  ],
  design: ['丹麦生活杂货限时店，档期至 2027 年 1 月 24 日。', 'A Danish design pop-up through January 24, 2027.'],
  beans: [
    '开放式咖啡吧旁陈列烘焙咖啡豆，饮品可在吧台站立享用。',
    'Coffee beans and a standing bar beside the open coffee counter.',
  ],
  sake: ['试饮机、吧台和桌席分列在通道两侧。', 'A tasting machine, bar and tables flank the customer aisle.'],
  espresso: [
    '樱桥通道与馆内餐饮街各有一处入口。',
    'The coffee shop has entrances from the arcade and Sakurabashi concourse.',
  ],
  donki: [
    '西南角的车站型唐吉诃德，馆内通道和南侧均有入口。',
    'This station department store opens onto both the shopping street and the south arcade.',
  ],
  chicken: [
    '供应大阪鸡肉饭，临窗座位隔着玻璃面向北侧餐饮街。',
    'Osaka chicken rice, with a glazed frontage along the north aisle.',
  ],
  beef: [
    '供应牛排重和肉饭，位于通往樱桥一侧的熟食街。',
    'Grilled beef on rice, on the deli street towards Sakurabashi.',
  ],
  bakery: [
    '从橱窗左侧进店，长桌沿着面向站厅的落地窗。',
    'Enter to the left of the window seats overlooking the concourse.',
  ],
  rice: [
    '手作饭团和猪肉味噌汤。晚间可在店内用餐。',
    'Handmade rice balls and pork miso soup. The dining area is open in the evening.',
  ],
  print: [
    '面向北侧外廊的打印服务前厅。后方办公舱单独收费。',
    'Printing reception on the north concourse. Coworking pods beyond reception require separate admission.',
  ],
  travel: [
    '面向北廊的旅行咨询厅，18:30 停止受理新咨询。',
    'Travel agency on the north aisle. Last check-in for consultations is at 18:30.',
  ],
  lottery: [
    '西侧外廊的售票窗，平日营业至 18:30。',
    'Lottery window on the outside west passage, open until 18:30 on weekdays.',
  ],
  beauty: [
    '从北侧外廊进入，通道两侧陈列护肤品与配饰。',
    'A north-facing boutique with cosmetics and accessories on both sides of the aisle.',
  ],
  optical: [
    '地下街楼梯东侧的眼镜展厅，不通往验光室。',
    'Glasses showroom east of the downstairs passage. Examination rooms are private.',
  ],
  goods: [
    '地下街楼梯西侧的商品和卡片自动售货机。',
    'Goods and trading card vending machines on the west side of the stairwell.',
  ],
  salad: [
    '店内有七个座位，旁边另设广场共享桌。',
    'Seven seats at the salad bar, separate from the shared plaza tables.',
  ],
  produce: [
    '果蔬台沿店内铺开，东侧通道南接 3 号门。',
    'Browse fruit and vegetables along the aisle leading south to Entrance 3.',
  ],
  tea: ['外带茶饮柜台，不设堂食座位。', 'Tea counter for takeaway only.'],
}

function description(t: EkiTenant): [string, string] {
  if (notes[t.theme]) return notes[t.theme]!
  if (t.use === 'dining')
    return [
      '馆内的' + t.zh + '。用餐区临街，柜台后为备餐区。',
      t.sub + '. A dining room in Eki Marché Osaka, with the kitchen behind the counter.',
    ]
  if (t.use === 'counter')
    return [
      '面向馆内通道的' + t.zh + '外带柜。',
      t.sub + '. A takeaway counter on the public aisle at Eki Marché Osaka.',
    ]
  return [
    '位于车站商场的' + t.zh + '，可从公共通道进入选购。',
    t.sub + '. Enter the sales floor from the public aisle in Eki Marché Osaka.',
  ]
}

export type ShopFit = ReturnType<typeof fitShop>

export function shopAliases(code: string) {
  return [code, 'エキマルシェ大阪 ' + code, 'EKI MARCHÉ ' + code, 'EKI MARCHE ' + code]
}

export function fitShop(plan: Plan, t: EkiTenant, height: number) {
  const site = frontage(t, height)
  const { width: w, depth: d } = site
  const aliases = [...shopAliases(t.code), t.sub]
  const name: [string, string, string] = [t.zh + ' · ' + t.code, t.en + ' · ' + t.code, t.jp + ' ' + t.code]
  const shop = concourseShop(plan, site, t.id, name)
  const dining = diningArea(plan, t.id, 0, site)
  const fittings: Fitting[] = [],
    panels: Panel[] = [],
    doors: Door[] = []
  const bounds: Rect = { x0: t.x0, x1: t.x1, z0: t.z0, z1: t.z1, y: 0 }
  const fit = { tenant: t, site, panels, doors, fittings, dining, staff: shop.staff, inside: shop.inside }
  function bay(kind: Bay, x: number, z: number, width: number, depth: number, h: number, yaw = 0) {
    const f = { ...shop.solid(x, z, width, depth, h, yaw), kind }
    fittings.push(f)
    return f
  }
  const [zh, en] = description(t)
  // A visitor at an exterior window should not arrive from the reverse side.
  if (t.use === 'counter' || t.use === 'machine' || t.use === 'unlisted') {
    shop.solid(0, -d / 2, w, d, height)
    if (t.use !== 'unlisted') {
      const v = t.theme === 'sides' ? 0.908 : 1.052
      const [x, z] = shop.local.point(0, v)
      const arrival = orientedRect(0, x, z, w - 0.234, 1.403, site.yaw)
      shop.local.pin(0, 0, v, t.id, 'mall', ...name, zh, en, { aliases, arrival: [customerArea(plan, arrival)] })
      if (t.use !== 'machine' && d > 1.18)
        shop.employee(-w * 0.136, -1.014, 0, t.theme === 'lottery' ? 'retail' : 'food')
    }
    return fit
  }

  function wall(face: EkiFace, finish: Panel['finish'], gap?: { u: number; span: number; automatic?: boolean }) {
    const frame = frontage(t, height, face),
      at = plan.at(frame)
    const half = frame.width / 2
    // Side cheeks stop short of the front and rear rails at each corner.
    const inset = (face === 'N' || face === 'S') === (t.face === 'N' || t.face === 'S') ? 0 : edge
    const panel = (lo: number, hi: number) => {
      if (hi - lo < 0.01) return
      const u = (lo + hi) / 2,
        v = -edge / 2,
        h = finish === 'low' ? 1.178 : height
      at.block(0, u, v, hi - lo, edge, 0, h)
      const [x, z] = at.point(u, v)
      panels.push({ x, z, yaw: frame.yaw, face, w: hi - lo, h, finish })
    }
    if (!gap) return panel(-half + inset, half - inset)
    const { u, span } = gap
    panel(-half + inset, u - span / 2)
    panel(u + span / 2, half - inset)
    const [x, z] = at.point(u, -0.123)
    doors.push({
      x,
      z,
      y: 0,
      yaw: frame.yaw,
      id: t.id + '-' + face,
      face,
      width: span,
      height: height < 3 ? 2.118 : 2.474,
      automatic: !!gap.automatic,
    })
  }

  function till(x: number, z: number, width: number, depth: number, yaw = 0) {
    bay('service', x, z, width, depth, 1.19, yaw)
    const delta = depth / 2 - 0.925
    if (depth > 1.17)
      shop.employee(
        x + Math.sin(yaw) * delta,
        z + Math.cos(yaw) * delta,
        yaw,
        t.use === 'dining' || t.use === 'bar' ? 'food' : 'retail',
      )
  }
  function rear(depth = 1.59) {
    till(0, -d + edge + depth / 2, w - 2 * edge, depth)
  }
  const table = dining.table
  let opening = 0,
    span = Math.min(w - 2 * edge, 2.09)
  let finish: Panel['finish'] = 'glass'
  let target: [number, number] = [0, -1.428]
  const automatic = ['espresso', 'donki', 'print', 'bakery'].includes(t.theme)
  const left = -w / 2,
    right = w / 2
  const sidebar = (count: number, z: number, x = left + 0.735) => table(x, z, 'counter', count, side)

  if (t.use === 'dining') {
    if (t.theme === 'salad') {
      opening = 0.091
      span = 2.622
      till(-2.158, -2.164, 3.94, 1.78)
      bay('shelf', -1.35, -d + 0.458, 6.04, 0.589, 2.32)
      table(3.776, -3.67, 'counter', 3, -side)
      table(2.89, -0.792, 'counter', 4, pi)
    } else if (t.theme === 'espresso') {
      opening = 0.178
      span = 1.724
      till(left + 0.913, -d / 2, d - 0.327, 1.44, side)
      table(right - 0.746, -d / 2, 'counter', 5, -side)
    } else if (t.theme === 'bakery') {
      opening = -1.002
      span = 1.918
      rear(1.783)
      table(1.03, -0.743, 'counter', 3, pi)
      table(right - 0.74, -5.882, 'counter', 8, -side)
      bay('shelf', left + 0.617, -5.733, 7.53, 0.89, 1.275, side)
    } else if (d < 3.8 && w > 4.4) {
      // Compressed western row: one service bay and a run of seats,
      // leaving a complete path between the tables and the front glass.
      const sw = w > 5.6 ? 2.142 : 1.57
      till(left + sw / 2 + 0.17, -d + 1.107, sw, 1.839)
      const count = Math.floor((w - sw - 0.545) / 0.674)
      table(sw * 0.5, -d + 0.748, 'counter', count)
      opening = 0.612
      span = Math.min(3.224, w - 1.63)
      if (t.theme === 'okinawa') finish = 'low'
    } else if (t.theme === 'rice') {
      till(left + 2.412, -d + 0.89, 4.46, 1.439)
      table(2.194, -d + 0.78, 'counter', 8)
      table(-3.67, -1.375, 'table', 4)
      table(-1.236, -1.375, 'round', 2)
      table(2.41, -1.375, 'table', 4)
      table(4.741, -1.375, 'round', 2, 0, -1)
      opening = 0.47
      span = 1.97
    } else {
      rear()
      const n = Math.max(2, Math.floor((d - 2.218) / 0.688))
      const mid = -d / 2 + 0.722
      // In the narrow north-facing bays a continuous stool rail would
      // leave less than a metre for the aisle behind the occupied chairs.
      if (w < 2.7) {
        for (const z of [-1.344, -3.513]) table(left + 0.578, z, t.theme === 'chicken' ? 'table' : 'booth', 2, 0, 1)
        opening = 0.317
        span = 1.481
      } else if (w < 3.58) {
        sidebar(n, mid)
        opening = 0.535
        span = Math.min(1.675, w - 1.27)
      } else {
        sidebar(n, mid)
        const rows = Math.floor((d - 2.08) / 2.05)
        for (let j = 0; j < rows; j++)
          table(right - 0.616, -1.282 - j * 2.072, t.theme === 'sake' ? 'round' : 'table', 2, 0, -1)
        opening = 0.11
        span = Math.min(2.48, w - 1.414)
      }
      if (t.theme === 'sake') bay('tasting', right - 0.535, -3.317, 1.126, 0.684, 1.947, -side)
      if (t.theme === 'seafood' || t.theme === 'skewers') finish = 'low'
    }
  } else if (t.use === 'bar') {
    rear(1.505)
    bay('island', -0.914, -2.626, 2.255, 0.894, 1.357, side)
    bay('shelf', right - 0.438, -2.33, 2.577, 0.532, 1.08, -side)
    span = w - 0.427
    target = [0.266, -1.733]
    finish = 'low'
  } else if (t.theme === 'print') {
    till(left + 1.222, -2.38, 2.042, 1.369)
    bay('bookcase', right - 0.662, -1.418, 2.084, 0.981, 1.555, -side)
    for (const s of [-1, 1])
      for (let j = 0; j < 2; j++) bay('pod', s * 1.781, -4.063 - 1.665 * j, 1.599, 1.736, 2.371, -s * side)
    span = 1.896
  } else if (t.theme === 'travel') {
    rear(1.692)
    bay('bookcase', left + 0.449, -2.025, 3.084, 0.532, 1.748, side)
    table(right - 0.738, -2.842, 'counter', 3, -side)
    span = 1.931
  } else if (t.theme === 'donki') {
    for (const s of [-1, 1]) {
      bay('shelf', s * 4.882, -d + 0.503, 5.182, 0.654, 2.064)
      bay('island', s * 3.236, -0.559, 3.811, 0.72, 1.387)
    }
    bay('shelf', 0, -d + 0.509, 3.998, 0.652, 2.048)
    till(right - 1.225, -0.724, 1.853, 1.184)
    span = 2.218
    target = [0, -1.495]
  } else if (t.theme === 'fashion' || t.theme === 'optical') {
    const n = t.theme === 'fashion' ? 4 : 3
    const pitch = (w - 0.694) / n
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * pitch
      if (i === n - 1) till(x, -d + 1.083, pitch - 0.205, 1.812)
      else bay('shelf', x, -d + 0.525, pitch - 0.115, 0.713, 2.093)
      if (i !== n >> 1) bay(t.theme === 'fashion' ? 'rail' : 'island', x, -1.271, pitch - 0.799, 0.837, 1.337)
    }
    span = t.theme === 'fashion' ? w - 0.932 : 3.166
    opening = 0
    target = [n % 2 ? 0 : pitch / 2, -2.037]
  } else if (t.theme === 'produce' || t.theme === 'konbu' || t.theme === 'bento') {
    const width = t.theme === 'konbu' ? 1.373 : 1.756
    bay('shelf', 0, -d + 0.53, w - 0.343, 0.758, 1.982)
    bay('island', left + width / 2 + 0.201, -0.574, width, 0.814, 1.264)
    opening = 0.464
    span = w - 1.293
    finish = 'low'
    target = [right - 0.91, -1.335]
  } else {
    rear(1.406)
    for (const s of [-1, 1]) bay('shelf', s * (right - 0.483), -d / 2 + 0.686, d - 2.1, 0.64, 2.086, -s * side)
    if (w > 5.7) for (const s of [-1, 1]) bay('island', s * 1.407, -d / 2 + 0.726, 1.891, 0.784, 1.239, side)
    span = Math.min(w - 0.557, 4.211)
  }
  for (const face of ['N', 'S', 'E', 'W'] as const) {
    if (face === t.face) wall(face, finish, { u: opening, span, automatic })
    else if (t.theme === 'espresso' && face === 'N') wall(face, 'glass', { u: -opening, span, automatic })
    else if (t.theme === 'donki' && face === 'S') wall(face, 'glass', { u: 0.328, span: 1.786, automatic })
    else {
      const window =
        (t.theme === 'bakery' && face === 'E') ||
        (t.theme === 'sake' && face === 'W') ||
        (t.theme === 'espresso' && face === 'E') ||
        (t.theme === 'salad' && face === 'S') ||
        (t.theme === 'rice' && face === 'N')
      wall(face, window ? 'glass' : 'solid')
    }
  }

  if (dining.seats.length && t.use === 'dining') {
    const stand = dining.seats[0].stand
    const a = site.yaw,
      dx = stand.x - site.x,
      dz = stand.z - site.z
    target = [dx * Math.cos(a) - dz * Math.sin(a), dx * Math.sin(a) + dz * Math.cos(a)]
  }
  encloseSeats(dining.seats, bounds)
  shop.register(...target, zh, en, aliases)
  return fit
}
