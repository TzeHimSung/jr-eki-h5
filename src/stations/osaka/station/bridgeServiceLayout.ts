import { orientedRect, type Seat } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { chair } from '../../../kit/seating.ts'
import {
  bridgeBenches,
  bridgeFareBooths,
  bridgeSouthUnderKiosk,
  bridgeVendingBanks,
  skyCorridorAmenities,
} from './concourseFacilityLayout.ts'
import { careSuite } from './centralCareLayout.ts'
import { equipment, type RoomName } from './publicEquipmentLayout.ts'
import { oscInfoDesk, westRestrooms } from './skyCorridorLayout.ts'

export const bridgeServices = floorplan()
const g = bridgeServices.at()
const y = 12,
  east = Math.PI / 2,
  west = -east
const paid: RoomName = ['连络桥口闸内', 'Inside Bridge Gate', '連絡橋口改札内']
const outside: RoomName = ['南北连络桥', 'North-South Bridge', '南北連絡橋']
const { locker, atm, devices } = equipment(bridgeServices)
export const bridgeMachines = devices
// Centre the transfer stop on the flat cross-aisle, away from the
// landing of the escalators from platforms 5 and 6.
g.pin(
  y,
  16.18,
  -2.524,
  'bridgeHall3f',
  'rail',
  '连络桥口闸内换乘厅',
  'Bridge Gate Transfer Hall',
  '連絡橋口 改札内コンコース',
  '3F 连络桥检票口内。向北前往 11 番，向南前往环状线，两侧有通向各站台的换乘梯。',
  'Inside the 3F gates. Platform 11 is to the north, the Loop Line to the south. Stairs and lifts serve the platforms.',
)
locker({ id: 'bridgeLockerW', x: 6.61, y, z: -38.335, yaw: east }, 'W', 5.421, paid)

function stop(
  id: string,
  x: number,
  z: number,
  width: number,
  depth: number,
  yaw: number,
  name: RoomName,
  location: RoomName,
  aliases: string[] = [],
  centre = { x, z },
) {
  g.pin(
    y,
    x,
    z,
    id,
    'rail',
    location[0] + ' · ' + name[0],
    location[1] + ' · ' + name[1],
    location[2] + ' ' + name[2],
    '3F ' + location[0] + '的' + name[0] + '。',
    name[1] + ' on 3F, ' + location[1] + '.',
    { arrival: [orientedRect(y, centre.x, centre.z, width, depth, yaw)], aliases },
  )
}

const defib: RoomName = ['AED 急救柜', 'AED', 'AED']
const aedAliases = ['除颤器', '自動体外式除細動器', 'defibrillator']
export const infoAed = {
  id: 'oscAed',
  x: oscInfoDesk.x0 - 0.467,
  y,
  z: oscInfoDesk.z1 - 0.24,
  kind: 'aed',
  w: 0.768,
  d: 0.368,
  h: 1.87,
  face: 'south',
} as const
g.block(y, infoAed.x, infoAed.z, infoAed.w, infoAed.d, 0, infoAed.h)
stop(
  infoAed.id,
  infoAed.x,
  infoAed.z + 1.273,
  1.031,
  1.254,
  0,
  defib,
  ['OSC 问讯处', 'OSC Information', 'OSC 案内所'],
  aedAliases,
)
export const farePanels = bridgeFareBooths.map((p) => {
  const charge = p.kind === 'icocaChargeAed'
  const face = p.x + p.w / 2
  const x = face + 1.223
  const aedZ = charge ? p.z + 1.56 : undefined
  if (aedZ !== undefined) stop('bridgePaidAed', x, aedZ, 1.163, 1.36, east, defib, paid, aedAliases)
  const middle = p.z - (charge ? 0.58 : 0)
  const terminals = [1, 2].map((i) => {
    const id = (charge ? 'bridgeCharge' : 'bridgeFare') + i
    const z = middle + (i - 1.5) * 1.18
    stop(
      id,
      x,
      z,
      1.102,
      1.498,
      east,
      charge
        ? ['ICOCA 充值机 ' + i, 'ICOCA Charger ' + i, 'チャージ機 ' + i]
        : ['精算机 ' + i, 'Fare Adjustment ' + i, 'のりこし精算機 ' + i],
      paid,
      charge ? ['充值', 'IC card'] : ['补票', '精算'],
    )
    return { z, id }
  })
  return { booth: p, middle, aedZ, terminals }
})
export const bridgeDrinks = bridgeVendingBanks.map((b, k) => {
  const yaw = b.face === 'east' ? east : b.face === 'west' ? west : 0
  const span = yaw === 0 ? b.w : b.d,
    depth = yaw === 0 ? b.d : b.w
  const frame = bridgeServices.at({ ...b, yaw })
  const width = (span - 0.24) / b.count
  const publicBay = b.kind === 'marbleBay'
  if (publicBay) {
    const [x, z] = frame.point(-0.968, 0)
    atm({ x, y, z, yaw, id: 'bridgeAeon' }, 'aeon', outside)
    stop(
      'publicEastBin',
      ...frame.point(1.224, 1.43),
      0.554,
      1.249,
      yaw,
      ['饮料瓶回收箱', 'Bottle Recycling', '飲料回収ボックス'],
      outside,
      ['回收'],
    )
  }
  const bottles = Array.from({ length: publicBay ? 1 : b.count }, (_, j) => {
    const offset = publicBay ? 0.223 : -span / 2 + 0.12 + (j + 0.5) * width
    const id = b.id + (j + 1),
      n = publicBay ? '' : ' ' + (j + 1)
    const label: RoomName = publicBay
      ? outside
      : [
          paid[0] + ['西北', '西南', '北侧'][k],
          paid[1] + [' NW', ' SW', ' North'][k],
          paid[2] + [' 北西', ' 南西', ' 北'][k],
        ]
    stop(
      id,
      ...frame.point(offset, depth / 2 + 1.152),
      width - 0.021,
      1.336,
      yaw,
      ['饮料机' + n, 'Drinks Machine' + n, '飲料自動販売機' + n],
      label,
      ['curico', '自販機', 'Vending'],
    )
    const [x, z] = frame.point(offset, depth / 2 + 0.018)
    const [cx, cz] = frame.point(offset, 0)
    return { x, z, cx, cz, id, w: publicBay ? 1.169 : Math.min(0.96, width - 0.08) }
  })
  return { bank: b, yaw, bottles, publicBay }
})
const kiosk = bridgeSouthUnderKiosk
stop(
  'bridgeKiosk',
  kiosk.x + kiosk.w / 2 + 1.264,
  kiosk.z,
  1.215,
  1.348,
  east,
  ['南端导览屏', 'South Directory', '南側タッチ案内板'],
  outside,
  ['案内', '导览'],
)
stop(
  'bridgeRecycle',
  kiosk.x + kiosk.w / 2 + 1.264,
  kiosk.z + 1.35,
  1.165,
  1.348,
  east,
  ['分类回收箱', 'Recycling Point', '分別回収ボックス'],
  outside,
)

export const bridgeSeats: Seat[] = []
function seats(
  id: string,
  x: number,
  z: number,
  yaw: number,
  span: number,
  offset: number,
  aisle: number,
  label: RoomName,
) {
  const count = 2 * Math.max(1, Math.floor((span - 0.11) / 1.135))
  const pitch = (span - 0.128) / count
  const row = Array.from({ length: count }, (_, i) => {
    const u = (i - (count - 1) / 2) * pitch
    const s = chair({ x, z, yaw }, id + ':' + i, y, u, offset, 0, 0.468, u, aisle)
    s.sidestep = pitch * 0.49
    return s
  })
  bridgeSeats.push(...row)
  // Navigate to a specific seat, but allow arrival along the whole row,
  // including the end seats and the opposite face of the island.
  const stand = row[count / 2].stand,
    first = row[0].stand,
    last = row[count - 1].stand
  const centre = { x: (first.x + last.x) / 2, z: (first.z + last.z) / 2 }
  stop(
    id,
    stand.x,
    stand.z,
    (count - 1) * pitch + 0.574,
    0.661,
    yaw,
    ['长椅', 'Bench', 'ベンチ'],
    label,
    ['休息', '座席'],
    centre,
  )
}
for (const [i, b] of bridgeBenches.entries()) {
  const island = b.face === 'double'
  const section = i < 4 ? paid : outside
  const index = 1 + (i % 4)
  const label: RoomName = [
    section[0] + (i < 4 ? '' : '西窗') + ' ' + index,
    section[1] + (i < 4 ? '' : ' West Windows') + ' ' + index,
    section[2] + ' ' + index,
  ]
  seats(b.id, b.x, b.z, b.face === 'west' ? west : east, b.d, island ? 0.343 : 0.081, island ? 1.387 : 1.085, label)
  if (island)
    seats(b.id + 'Back', b.x, b.z, west, b.d, 0.343, 1.387, [
      '连络桥口闸内中央西向',
      'Inside Bridge Gate West-facing',
      '連絡橋口改札内 中央西向き',
    ])
}
export const tracksideSeats = skyCorridorAmenities.map((item, i) => {
  const benchW = item.hasPlanter ? item.w - 0.96 : item.w
  const benchX = item.hasPlanter ? item.x - 0.48 : item.x
  const label: RoomName =
    i < 4
      ? ['西侧空中连廊', 'West Sky Corridor', '西側連絡通路']
      : ['东侧空中连廊', 'East Sky Corridor', '東側連絡通路']
  seats(item.id, benchX, item.z, Math.PI, benchW, 0.06, 1.038, [
    label[0] + ' ' + ((i % 4) + 1),
    label[1] + ' ' + ((i % 4) + 1),
    label[2] + ' ' + ((i % 4) + 1),
  ])
  return { item, benchX, benchW }
})

// OSC's accessible guide identifies male/female facilities on each side
// of the fare line: baby changing inside JR; larger benches and dressing
// platforms on the outdoor corridor. Private cubicles are never through routes.
function washBank(x0: number, x1: number, z0: number, z1: number, isPaid: boolean) {
  const h = 3.311,
    depth = z1 - z0,
    middle = (x0 + x1) / 2
  const careWidth = 4.61
  const rooms = [true, false].map((women) => {
    const dir = women ? -1 : 1
    const id = (isPaid ? 'bridgePaid' : 'skyWest') + (women ? 'Women' : 'Men')
    const wing: RoomName = isPaid ? paid : ['西侧空中连廊', 'West Sky Corridor', '西側連絡通路']
    const label: RoomName = [
      wing[0] + (women ? '女厕旁' : '男厕旁'),
      wing[1] + (women ? ' Women' : ' Men'),
      wing[2] + (women ? ' 女性用' : ' 男性用'),
    ]
    const care = careSuite(bridgeServices, {
      id,
      y,
      x: middle + (dir * careWidth) / 2,
      z: z1,
      yaw: 0,
      width: careWidth,
      depth,
      h,
      label,
      mirror: !women,
      finish: !isPaid && !women ? 'light' : 'charcoal',
      changing: isPaid ? 'infant' : 'adultAndDressing',
    })
    const left = women ? x0 : middle + careWidth,
      right = women ? middle - careWidth : x1
    const width = right - left
    const room = bridgeServices.at({ x: (left + right) / 2, z: z1, yaw: 0 })
    const half = width / 2,
      door = 1.975,
      recess = 1.523
    const entry = dir * (half - 0.187 - door / 2)
    function box(u: number, v: number, w: number, d: number, t = h) {
      room.block(y, u, v, w, d, 0, t)
      return { u, v, w, d, t }
    }
    const walls = [
      box(dir * (half - 0.084), -depth / 2, 0.168, depth),
      box(-dir * (half - 0.06), -depth / 2, 0.12, depth),
      box((-dir * (door + 0.086)) / 2, -0.083, width - door - 0.261, 0.166),
      box(entry - dir * 0.038, -recess, door + 0.099, 0.111, 2.49),
    ]
    const cubicles = box(0, -depth + 0.36, width - 0.305, 0.72)
    const sinks = box(-dir * (half - 0.427), -1.629, 0.581, 2.752, 1.097)
    const [x, z] = room.point(dir * 0.032, -2.423)
    g.pin(
      y,
      x,
      z,
      id + 'Restroom',
      'rail',
      wing[0] + (women ? ' · 女洗手间' : ' · 男洗手间'),
      wing[1] + (women ? " · Women's Restroom" : " · Men's Restroom"),
      wing[2] + (women ? ' 女子トイレ' : ' 男子トイレ'),
      '入口转弯处通往洗手台，独立无障碍间另有移门。',
      'Go around the screen to the sinks. Accessible facilities have separate doors.',
      { arrival: [orientedRect(y, x, z, 1.851, 1.358, 0)], aliases: ['厕所', 'WC', 'Toilet'] },
    )
    return { id, x: (left + right) / 2, women, dir, care, width, entry, door, walls, cubicles, sinks }
  })
  return { h, rooms, x0, x1, z0, z1, isPaid }
}
export const bridgeWashrooms = [
  washBank(6.33, 25.863, -58.92, -54.873, true),
  washBank(westRestrooms.x0, westRestrooms.x1, westRestrooms.z0, westRestrooms.z1, false),
]
