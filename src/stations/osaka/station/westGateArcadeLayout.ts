import { type Point, type Rect, type Seat, type Spawn } from '../../../core/world.ts'
import type { floorplan } from '../../../kit/floorplan.ts'
import { customerArea, diningArea, encloseSeats } from './diningLayout.ts'
import { equipment, type RoomName } from './publicEquipmentLayout.ts'
import type { UmestTenantSpec } from './westGateLayout.ts'

type Plan = ReturnType<typeof floorplan>
type Code = UmestTenantSpec['code']
type EastCode = Exclude<Code, '101' | '102' | '103'>
type Bay = EastCode | 'wc' | 'wall'
type Run = { x: number; z0: number; z1: number; h: number; bay: Bay }
const side = Math.PI / 2
const front = -171.439
export const westCareLimit = -174.281

// JR plan p.7 and the west-up UMEST plan. In the old footprint a straight
// paid wall ran along the shop windows. Trace the service backs instead.
// Where the 81/83/85/89 flights cross a bay its soffit sits below the truss.
const profile: readonly [south: number, x: number, bay: Bay, headroom?: number][] = [
  [-43.71, -172, 'wall'],
  [-39.82, -174.76, 'wc'],
  [-35.78, -174.76, '205', 2.432],
  [-32.16, -177.14, '205'],
  [-28.09, westCareLimit + 0.141, '205'],
  [-19.04, westCareLimit + 0.141, '204'],
  [-16.12, -177.14, '204'],
  [-8.84, -172, 'wall'],
  [2.41, -177.14, '203'],
  [5.83, -174.76, '203', 2.432],
  [10.43, -177.14, '203'],
  [16.23, -177.14, '202'],
  [19.09, -174.76, '202', 2.432],
  [24.68, -177.46, '202'],
  [34.936, -177.85, '201'],
  [40.8, -174.76, '201', 2.432],
]
export const westFareRuns: readonly Run[] = profile.map(([z1, x, bay, h = 3.47], i) => ({
  x,
  z0: i === 0 ? -60 : profile[i - 1][0],
  z1,
  h,
  bay,
}))
export function westPaidOutline(west: number): Point[] {
  const first = westFareRuns[0],
    last = westFareRuns.at(-1)!
  const points: Point[] = [
    [west, last.z1],
    [west, first.z0],
    [first.x, first.z0],
  ]
  for (const [i, r] of westFareRuns.entries()) {
    const next = westFareRuns[i + 1]
    if (next?.x === r.x) continue
    points.push([r.x, r.z1])
    if (next) points.push([next.x, r.z1])
  }
  return points
}
export function viaductShop(code: EastCode) {
  const runs = westFareRuns.filter((r) => r.bay === code)
  return {
    x0: Math.min(...runs.map((r) => r.x)) + 0.14,
    x1: front,
    z0: runs[0].z0 + 0.158,
    z1: runs.at(-1)!.z1 - 0.158,
  }
}

type Service = 'bake' | 'fry' | 'bar' | 'grill' | 'kitchen' | 'shelf' | 'cooler' | 'register' | 'standing' | 'panel'
const rect = (x0: number, x1: number, z0: number, z1: number): Rect => ({ x0, x1, z0, z1, y: 0 })
const at = (x: number, z: number, w: number, d: number) => rect(x - w / 2, x + w / 2, z - d / 2, z + d / 2)

export function umestUnitNames(code: Code) {
  return ['UMEST ' + code, 'UMEST' + code, 'ウメスト ' + code, 'ウメスト' + code]
}

export function addUmest(plan: Plan, tenants: readonly UmestTenantSpec[]) {
  const g = plan.at()
  const staff: (Spawn & { role: 'food' | 'retail' })[] = []
  const seats: Seat[] = []
  const interiors: Rect[] = []
  const gear = equipment(plan)
  const props: (Rect & { kind: Service; h: number; code: Code })[] = []
  const employee = (x: number, z: number, yaw: number, role: 'food' | 'retail' = 'food') =>
    staff.push({ x, y: 0, z, yaw, role })
  function solid(box: Rect, height = 3.47) {
    const f = { ...box, height }
    plan.fixtures.push(f)
    return f
  }
  // The sealed stringers and the two side returns otherwise enclose
  // slivers of apparent walkable ground underneath the flight midpoints.
  const infill = westFareRuns
    .filter((r) => r.h < 3 && r.bay !== '205')
    .map((r) => solid(rect(r.x - 1.83, r.x - 0.14, r.z0 + 0.136, r.z1 - 0.136), 1.53))
  const fixture = (code: Code, kind: Service, x0: number, x1: number, z0: number, z1: number, h: number) => {
    const obj = { code, kind, ...solid(rect(x0, x1, z0, z1), h), h }
    props.push(obj)
    return obj
  }
  const unit = (code: Code) => tenants.find((t) => t.code === code)!
  const stop = (
    id: string,
    x: number,
    z: number,
    name: RoomName,
    zh: string,
    en: string,
    boxes: Rect[],
    aliases: string[] = [],
  ) => {
    g.pin(0, x, z, id, 'mall', ...name, zh, en, { arrival: boxes.map((q) => customerArea(plan, q)), aliases })
  }
  const dining = (code: Code) => diningArea(plan, 'umest' + code, 0)
  const seatStop = (id: string, seat: Seat, labels: RoomName, zh: string, en: string) => {
    const { x, z } = seat.stand
    stop(id, x, z, labels, zh, en, [at(x, z, 0.793, 0.785)])
  }
  function include(code: Code, room: ReturnType<typeof dining>, walls: Rect[]) {
    for (const t of room.tables) {
      const bounds = walls.find((b) => t.x >= b.x0 && t.x <= b.x1 && t.z >= b.z0 && t.z <= b.z1)
      if (!bounds) throw new Error('seat outside ' + code)
      encloseSeats(t.seats, bounds)
    }
    seats.push(...room.seats)
  }

  // North wing. A ticketed passenger sees a service window, never the
  // back of a sealed box or a door to the customer seating on the west.
  const dough = unit('101'),
    puffs = unit('102')
  const pastry = dining('101')
  const entry = { x: dough.x0, z: -26.565, width: 2.405 }
  const bounds = rect(dough.x0 + 0.189, dough.x1 - 0.188, dough.z0 + 0.23, dough.z1 - 0.446)
  interiors.push(bounds)
  const northWalls = [
    solid(rect(dough.x0, dough.x1, dough.z0, bounds.z0)),
    solid(rect(dough.x0, dough.x1, bounds.z1, dough.z1 + 0.4)),
    solid(rect(bounds.x1, dough.x1, bounds.z0, bounds.z1)),
  ]
  const northGlass = [
    solid(rect(dough.x0, bounds.x0, bounds.z0, entry.z - entry.width / 2)),
    solid(rect(dough.x0, bounds.x0, entry.z + entry.width / 2, bounds.z1)),
  ]
  const pastryCase = fixture('101', 'bake', -202.766, bounds.x1, bounds.z0, -24.748, 1.477)
  employee(-202.19, -26.521, -side)
  const counter = pastry.table(-204.832, -23.067, 'counter', 5, side, 1, 0.584)
  pastry.table(-202.169, -23.067, 'counter', 5, -side, 1, 0.584)
  include('101', pastry, [bounds])
  seatStop(
    'umest101Seats',
    counter.seats[2],
    ['Krispy Kreme · 西口窗席', 'Krispy Kreme · Window Seats', 'クリスピー・クリーム・ドーナツ 窓際席'],
    '从西口闸外前厅进入。两排共十席，不能通往站台。',
    'Two rows of five on the public side, with no passage to the platforms.',
  )
  stop(
    'umest101',
    -204.332,
    entry.z,
    ['Krispy Kreme 甜甜圈 · UMEST', 'Krispy Kreme · UMEST', 'クリスピー・クリーム・ドーナツ ウメスト店'],
    '西口闸外的甜甜圈店，玻璃陈列柜旁有十个座位。',
    'Doughnuts and coffee with ten seats beside the glazed case outside West Gate.',
    [bounds],
    ['Krispy Kreme', '甜甜圈', 'クリスピー・クリーム・ドーナツ'],
  )
  const puffZ = (puffs.z0 + puffs.z1) / 2
  stop(
    'umest102',
    puffs.x0 - 1.023,
    puffZ,
    ['Beard papa’s 泡芙 · 西口闸外', 'Beard papa’s · Outside West Gate', 'ビアードパパ ウメスト店 改札外'],
    '赤福与甜甜圈店之间的外带柜。',
    'Takeaway counter between Akafuku and Krispy Kreme.',
    [at(puffs.x0 - 1.023, puffZ, 1.362, 4.166)],
    ['西口泡芙', "beard papa's UMEST", 'ビアードパパの作りたて工房'],
  )
  const windows = [
    { store: dough, z: entry.z },
    { store: puffs, z: puffZ },
  ].map(({ store: t, z }) => {
    const id = 'umest' + t.code + 'Paid',
      x = -200.46,
      w = t.code === '101' ? 3.298 : 3.862
    const box = solid(at(x, z, 0.674, w), 2.662)
    const name = t.code === '101' ? 'Krispy Kreme' : 'Beard papa’s'
    stop(
      id,
      x + 1.47,
      z,
      [name + ' · 西口闸内售窗', name + ' · West Gate Inside Window', t.jp + ' 西口改札内 販売窓口'],
      '西口检票内侧的外带窗口。玻璃柜后为工作区，不能穿过店铺出闸。',
      'Takeaway window inside West Gate. The service counter separates it from the public shop.',
      [at(x + 1.47, z, 1.553, w - 0.127)],
      [
        name + ' paid',
        '西口改札内',
        ...umestUnitNames(t.code).flatMap((unit) => [unit + ' 改札内', unit + ' 闸内', unit + ' paid']),
      ],
    )
    return { box, z, w, x, store: t }
  })

  // Outside the south end of the free passage, not the existing paid machines.
  const lockerLocation: RoomName = ['西口南侧闸外', 'Outside West Gate South', '西口南側 改札外']
  gear.locker({ id: 'westLockerN1', x: -201.583, y: 0, z: 36.246, yaw: -side }, 'N-1', 6.846, lockerLocation)
  gear.locker({ id: 'westLockerN2', x: -203.22, y: 0, z: 32.445, yaw: 0 }, 'N-2', 2.474, lockerLocation)
  const longBank = plan.pins.find((p) => p.id === 'westLockerN1')!
  const returnBank = plan.pins.find((p) => p.id === 'westLockerN2')!
  longBank.arrival = [{ ...longBank.arrival![0], exclude: returnBank.arrival }]
  const walls: Rect[] = []
  const wall = (x0: number, x1: number, z0: number, z1: number, h = 3.47) =>
    walls.push(solid(rect(x0, x1, z0, z1), h))
  const glass: (Rect & { code: EastCode })[] = []
  function fixed(code: EastCode, x0: number, x1: number, z0: number, z1: number) {
    glass.push({ ...solid(rect(x0, x1, z0, z1), 2.823), code })
  }
  const doors: {
    code: EastCode
    id: string
    x: number
    y: number
    z: number
    width: number
    yaw: number
    trim: number
    stripe: number
    height: number
  }[] = []
  const rooms = (code: EastCode) => {
    const t = unit(code)
    const runs = westFareRuns.filter((r) => r.bay === code)
    const regions = runs.map((r) =>
      rect(r.x + 0.146, front - 0.144, Math.max(r.z0, t.z0 + 0.146), Math.min(r.z1, t.z1 - 0.146)),
    )
    const f = runs[0],
      l = runs.at(-1)!
    wall(f.x + 0.14, front, t.z0, t.z0 + 0.146, f.h)
    if (code !== '201') wall(l.x + 0.14, front, t.z1 - 0.149, t.z1, l.h)
    interiors.push(...regions)
    return regions
  }
  function door(code: EastCode, z: number, width: number, trim: number, stripe: number) {
    const t = unit(code)
    const q = { code, id: 'umest' + code, x: front - 0.161, y: 0, z, width, yaw: side, trim, stripe, height: 2.307 }
    fixed(code, front - 0.283, front, t.z0, z - width / 2)
    fixed(code, front - 0.283, front, z + width / 2, t.z1)
    doors.push(q)
    return q
  }

  // Exit B is the only verified customer door of 201. Shelving along
  // Yotsubashi-suji is visible behind glazing, not a second entrance.
  const seven = unit('201')
  const sevenRooms = rooms('201')
  const south = sevenRooms.at(-1)!
  const width = 1.566,
    x = (south.x0 + front) / 2
  fixed('201', front - 0.287, front, seven.z0, seven.z1)
  fixed('201', south.x0, x - width / 2, seven.z1 - 0.266, seven.z1)
  fixed('201', x + width / 2, front, seven.z1 - 0.266, seven.z1)
  doors.push({
    code: '201',
    id: 'umest201',
    x,
    y: 0,
    z: seven.z1 - 0.159,
    width,
    yaw: 0,
    trim: 0x424542,
    stripe: 0x1d875a,
    height: 2.306,
  })
  fixture('201', 'cooler', -175.39, -171.789, 25.105, 25.728, 2.324)
  fixture('201', 'shelf', -174.281, -173.435, 27.711, 31.986, 1.572)
  fixture('201', 'shelf', -172.217, -171.739, 26.669, 34.912, 1.727)
  fixture('201', 'register', -177.651, -175.893, 28.597, 33.581, 1.087)
  employee(-176.843, 31.643, side, 'retail')
  gear.atm({ id: 'umest201Atm', x: -176.633, y: 0, z: 25.499, yaw: 0 }, 'seven', [
    'UMEST 西店',
    'UMEST West',
    'ハートイン 大阪駅西店',
  ])
  stop(
    'umest201Till',
    -175.077,
    31.634,
    ['西口便利店 · 收银台', 'Heart-in West · Checkout', 'ハートイン 大阪駅西店 レジ'],
    '从南门进店后向左，收银台在货架与站内隔墙之间。',
    'Left of the grocery aisle after entering from Exit B.',
    [at(-175.077, 31.634, 1.297, 2.219)],
  )
  stop(
    'umest201',
    x,
    38.985,
    [
      '7-Eleven Heart-in · JR 大阪站西店',
      '7-Eleven Heart-in · JR Osaka West',
      'セブン-イレブン ハートイン JR大阪駅西店',
    ],
    '位于 B 出口旁，入口朝南面对人行横道。玻璃侧窗不能通到闸内。',
    'Enter by the south-facing sliding doors beside Exit B. There is no way through to the platforms.',
    sevenRooms,
    ['ハートインJR大阪駅西店', '7-Eleven UMEST', '西口便利店'],
  )

  const matsuba = dining('202'),
    fried = rooms('202')
  const friedDoor = door('202', 20.443, 2.334, 0x36332f, 0x388253)
  const matsubaBar = matsuba.table(-173.892, 16.709, 'counter', 6, side, 1, 0.649)
  matsuba.table(-175.146, 21.952, 'counter', 7, side, 1, 0.655)
  fixture('202', 'fry', -177.289, -175.734, 19.484, 24.162, 1.016)
  fixture('202', 'kitchen', -176.976, -174.502, 14.693, 16.044, 1.213)
  for (const z of [22.554, 23.793]) fixture('202', 'standing', -172.859, -172.132, z - 0.314, z + 0.314, 1.024)
  employee(-176.512, 21.481, side)
  include('202', matsuba, fried)
  seatStop(
    'umest202Bar',
    matsubaBar.seats[3],
    ['松叶 · 圆凳席', 'Matsuba · Counter Stools', '串かつ松葉 カウンター席'],
    '高架下的木吧台座位，站饮桌在另一侧。',
    'Wooden counter seats, separate from the high standing tables.',
  )
  stop(
    'umest202',
    -173.07,
    friedDoor.z,
    ['串炸松叶 · UMEST', 'Kushikatsu Matsuba · UMEST', '串かつ 松葉 ウメスト店'],
    '从 B 出口向北，高架下的第一家餐馆，门上挂着金色暖帘。',
    'The first restaurant north of Exit B, behind a golden noren.',
    fried,
    ['松葉', '串カツ', '松叶', 'Matsuba'],
  )

  const pub = dining('203'),
    hub = rooms('203')
  const hubDoor = door('203', -3.287, 2.168, 0x302621, 0xbc9359)
  fixture('203', 'bar', -176.978, -175.364, -4.597, -1.982, 1.099)
  for (const [a, b] of [
    [-6.381, -4.597],
    [-1.982, -0.177],
  ])
    fixture('203', 'panel', -176.978, -175.955, a, b, 3.298)
  fixture('203', 'bar', -176.968, -174.345, -8.536, -6.381, 1.047)
  employee(-175.893, -7.622, 0)
  const pubBar = pub.table(-172.31, -6.472, 'counter', 5, -side, 1, 0.647)
  pub.table(-172.31, -0.377, 'counter', 5, -side, 1, 0.623)
  pub.table(-173.963, 3.921, 'counter', 3, side, 1, 0.631)
  const pubRear = pub.table(-176.355, 8.044, 'counter', 6, side, 1, 0.649)
  for (const z of [7.059, 9.029]) pub.table(-172.291, z, 'round', 2, 0, -1)
  include('203', pub, hub)
  seatStop(
    'umest203Seats',
    pubBar.seats[2],
    ['HUB · 临街座席', 'HUB · Window Seats', 'HUB 窓際席'],
    '沿窗吧台面向四桥筋。',
    'Window seats looking onto Yotsubashi-suji.',
  )
  stop(
    'umest203',
    -173.618,
    hubDoor.z,
    ['HUB 英式酒吧 · UMEST', 'British Pub HUB · UMEST', '英国風パブ HUB ウメスト店'],
    '位于松叶与道顿堀くくる之间，立柱两侧是长吧台。',
    'A British pub with wood-panelled bars on both sides of the viaduct piers.',
    hub,
    ['HUB', '英国風パブ', '英式酒吧'],
  )

  const tako = dining('204'),
    kukuru = rooms('204')
  const takoDoor = door('204', -23.697, 1.996, 0x372923, 0xc72e1d)
  const takoBar = tako.table(-173.406, -20.831, 'counter', 5, side, 1, 0.619)
  tako.table(-176.291, -17.692, 'table', 2, 0, 1)
  fixture('204', 'kitchen', -173.994, -171.741, -27.76, -25.485, 1.084)
  employee(-173.126, -26.714, 0)
  include('204', tako, kukuru)
  seatStop(
    'umest204Bar',
    takoBar.seats[2],
    ['道顿堀くくる · 吧台', 'Kukuru · Counter Seats', '道頓堀くくる カウンター席'],
    '玻璃窗后的吧台与里侧小桌分开。',
    'Counter stools by the glazed shopfront, distinct from the inner table.',
  )
  stop(
    'umest204',
    -172.795,
    takoDoor.z,
    ['道顿堀くくる 章鱼烧 · UMEST', 'Dotonbori Kukuru · UMEST', 'たこ家道頓堀くくる ウメスト店'],
    '高架下红色双段店面，内有吧台和餐桌。',
    'Red twin-bay shopfront with a counter and a small dining nook.',
    kukuru,
    ['たこ家道頓堀くくる', '章鱼烧', 'たこ焼き', 'Kukuru'],
  )

  const meat = dining('205'),
    satsuma = rooms('205')
  const meatDoor = door('205', -34.317, 2.126, 0x443128, 0x8f4134)
  const meatBar = meat.table(-173.883, -37.66, 'counter', 5, side, 1, 0.592)
  meat.table(-173.466, -30.159, 'table', 2, 0, 1)
  fixture('205', 'grill', -176.951, -175.444, -35.565, -32.395, 1.119)
  employee(-176.396, -34.089, side)
  include('205', meat, satsuma)
  seatStop(
    'umest205Bar',
    meatBar.seats[2],
    ['萨摩烧肉 · 吧台', 'Satsuma · Counter Seats', '焼肉さつま カウンター席'],
    '暖帘下进店，沿吧台入座。',
    'The counter under the viaduct, past the curtain.',
  )
  stop(
    'umest205',
    -173.637,
    meatDoor.z,
    ['萨摩烧肉 · UMEST', 'Yakiniku Satsuma · UMEST', '焼肉さつま 大阪駅前 ウメスト店'],
    '北端的烧肉店，暖帘与灯笼面向街边。出店北侧另有顾客专用卫生间。',
    'The northern restaurant faces the street. The separate customer-only restroom is outside to the north.',
    satsuma,
    ['さつま', '焼肉さつま', '烧肉', 'Satsuma'],
  )

  const wc = westFareRuns.find((r) => r.bay === 'wc')!
  const washroom = solid(rect(wc.x + 0.135, front, wc.z0, wc.z1), 3.502)
  const wcZ = (wc.z0 + wc.z1) / 2
  g.pin(
    0,
    -170.375,
    wcZ,
    'umestGuestWc',
    'rail',
    'UMEST 顾客专用卫生间（门外）',
    'UMEST Customer Restroom (entrance)',
    'ウメスト お客様専用トイレ 入口',
    '烧肉店北边的独立锁门，仅限顾客。不通往检票内的卫生间。',
    'The separate locked door north of Satsuma is for customers only. It does not lead to the paid hall.',
    { arrival: [at(-170.375, wcZ, 1.456, 1.774)], aliases: ['UMEST 无障碍卫生间', 'UMEST トイレ', 'UMEST restroom'] },
  )
  return {
    staff,
    seats,
    interiors,
    gear: gear.devices,
    props,
    windows,
    doors,
    walls,
    glass,
    washroom,
    infill,
    pastry,
    entry,
    northGlass,
    northWalls,
    pastryCase,
    pubRear,
    matsuba,
    pub,
    tako,
    meat,
  }
}
