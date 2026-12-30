import { orientedRect, type Ramp } from '../../../core/world.ts'
import { chair } from '../../../kit/seating.ts'
import { escalatorBanks } from './midoBeltsLayout.ts'
import { floorplan, jointOpenings } from '../../../kit/floorplan.ts'
import { platforms, platformAt } from '../rail/rail.ts'
import { customerArea, encloseSeats } from './diningLayout.ts'
import { lockerStop } from './m2AmenitiesLayout.ts'

// The two small Midosuji mezzanines are separate fare-paid areas.
// Their setting-out lines are unrelated to the similarly named cafe loft.
export const midoLanding = floorplan()
const g = midoLanding.at()
function apron(x0: number, z0: number, x1: number, z1: number) {
  const area = { y: 3, x0, z0, x1, z1, paid: true, style: 'paid' }
  midoLanding.areas.push(area)
  return area
}
export const stair57Z = 15.32
export const midoLoopAprons = [
  apron(64.179, 34.284, 106.637, 44.817),
  // Turning space between the upper comb of 57 and the transfer lift.
  apron(97.972, stair57Z - 0.308, 107.526, 26.446),
  // Narrow return along the east wall, clear of the lower shop ceiling.
  apron(103.117, 26.446, 106.637, 34.284),
]
apron(78.226, -56.884, 92.172, -50.044)

export const qb = {
  id: 8,
  x: 97.785,
  z: 41.317,
  y: 3,
  yaw: Math.PI,
  width: 11.74,
  depth: 3.23,
  height: 2.584,
}
// Along the front, measured from the illuminated left jamb. The
// right leaf pockets over the fixed left pane. Only the waiting
// vestibule is public; the row of styling chairs starts after it.
export const qbFront = {
  centre: 2.72,
  leaf: 1.4,
  service: 5.086,
  ticket: 1.26,
  machine: -1.776,
  ticketStep: -0.912,
  bench: 3.42,
  rear: -qb.depth + 0.132,
  pitch: 0.58,
  aisle: -1.669,
}
const a = qbFront
const [leftX, leftZ] = midoLanding.at(qb).point(-qb.width / 2, 0)
const salon = { x: leftX, z: leftZ, yaw: qb.yaw }
const lobby = midoLanding.at(salon)
const lobbyArea = (u: number, v: number, w: number, d: number) => {
  const [x, z] = lobby.point(u, v)
  return orientedRect(qb.y, x, z, w, d, qb.yaw)
}
const doorLeft = a.centre - a.leaf / 2,
  doorRight = a.centre + a.leaf / 2
lobby.block(qb.y, doorLeft / 2, -0.123, doorLeft, 0.246, 0, qb.height)
lobby.block(qb.y, (doorRight + a.service) / 2, -0.163, a.service - doorRight, 0.326, 0, qb.height)
lobby.block(qb.y, (qb.width + a.service) / 2, -qb.depth / 2, qb.width - a.service, qb.depth, 0, qb.height)
lobby.block(qb.y, 0.076, -qb.depth / 2, 0.152, qb.depth, 0, qb.height)
lobby.block(qb.y, a.service / 2, -qb.depth + 0.082, a.service, 0.164, 0, qb.height)
lobby.block(qb.y, a.ticket, a.machine - 0.199, 1.005, 0.756, 0, 1.989)
lobby.block(qb.y, 0.442, a.machine - 0.298, 0.612, 0.589, 0, 2.304)
lobby.block(qb.y, 0.953, (a.machine - 0.579 + a.rear) / 2, 1.64, a.machine - 0.579 - a.rear, 0, 2.31)
lobby.block(qb.y, a.bench, a.rear + 0.313, 2.952, 0.634, 0, 0.87)
export const qbM2Seats = Array.from({ length: 5 }, (_, i) => {
  const u = a.bench + (i - 2) * a.pitch
  return chair(salon, 'm2QbWaiting:' + i, qb.y, u, a.rear + 0.346, 0, 0.483, u, a.aisle)
})
const inside = lobbyArea(a.service / 2, -1.677, a.service - 0.248, 2.794)
encloseSeats(qbM2Seats, inside)
lobby.pin(
  qb.y,
  a.ticket,
  a.ticketStep,
  'm2QbTicket',
  'mall',
  'QB HOUSE 大阪站店 · 购票机',
  'QB House Osaka Station · Ticket Machine',
  'QBハウス JR大阪駅店 券売機',
  '大阪环状线夹层店进门左手的理发券机。',
  'The ticket machine on the left inside the paid Loop Line shop.',
  { arrival: [lobbyArea(a.ticket, a.ticketStep, 1.094, 0.902)], aliases: ['理发券', '快剪购票机'] },
)
lobby.pin(
  qb.y,
  a.bench,
  a.aisle,
  'm2QbWaiting',
  'mall',
  'QB HOUSE 大阪站店 · 等候座席',
  'QB House Osaka Station · Waiting Bench',
  'QBハウス JR大阪駅店 待合席',
  '玻璃门内的等候长椅，与剪发区分开。',
  'Inside the glass entrance, before the row of styling chairs.',
  { arrival: [lobbyArea(a.bench, a.aisle, 2.881, 0.687)], aliases: ['快剪等候', '大阪环状线理发店等候'] },
)
export const transferLockers = [83.849, 81.741, 79.633].map((x, i) => {
  const q = {
    id: 'midoLockersQ' + (i + 1),
    ref: 'Q-' + (i + 1),
    icOnly: i === 2,
    x,
    z: 44.318,
    width: 2.094,
    depth: 0.741,
    yaw: Math.PI,
  }
  g.block(3, x, q.z, q.width, q.depth, 0, 2.34)
  // The front of row Q shares the approach to the platform 1/2 lift.
  lockerStop(midoLanding, q, ['御堂筋环状线夹层', 'Midosuji Loop M2', '御堂筋口 中2階 大阪環状線'], 0.5)
  return q
})
lobby.pin(
  3,
  a.centre,
  -0.923,
  'qbHouse',
  'mall',
  'QB HOUSE 大阪站店',
  'QB HOUSE Osaka Station',
  'QBハウス JR大阪駅店 大阪環状線 中2階',
  '御堂筋口检票内的中二层。店面在通往大阪环状线 1、2 番站台的东侧楼梯旁，西面另有楼梯。',
  'On the Midosuji paid mezzanine next to the east flight to platforms 1 and 2 on the Osaka Loop Line. A second flight is to the west.',
  { arrival: [customerArea(midoLanding, inside)], aliases: ['QB ハウス', 'QB快剪', '车站理发店', 'QB House Osaka'] },
)
g.pin(
  3,
  82.26,
  -53.89,
  'midoEleven',
  'rail',
  '御堂筋口·11 番站台夹层',
  'Midosuji Mezzanine · Platform 11',
  '御堂筋口 中2階 11番のりば連絡通路',
  '御堂筋口北端通往 11 番站台的独立夹层。上楼去站台，下楼回御堂筋口检票区。',
  'The northern intermediate landing inside Midosuji Gate. Go up for platform 11 or down to the ticket hall.',
)
g.pin(
  3, 86, 39.61, 'midoLoopM2', 'rail',
  '御堂筋口夹层 · 环状线通道', 'Midosuji Mezzanine · Loop Line', '御堂筋口 中2階 大阪環状線連絡通路',
  '御堂筋口内通往 1、2 番站台的夹层。Q 柜、QB HOUSE 等候区和两端上行通道都在这一层。',
  'Between the two approaches to platforms 1 and 2, beside the Q lockers and QB House, inside Midosuji Gate.',
)
g.lane(3, 66.106, 39.61, 102.448, 39.61, 5)
g.lane(3, 104.887, 19.76, 104.887, 39.4, 4)
g.lane(3, 80.591, -53.602, 89.885, -53.602, 3)

export type MidoBank = { id: number; platform: number; ramps: Ramp[] }
export const midoBanks: MidoBank[] = []
function bank(id: number, platform: number) {
  const mark: MidoBank = { id, platform, ramps: [] }
  midoBanks.push(mark)
  const island = platforms.find((p) => p.number === platform)!
  function flight(
    y: number,
    x: number,
    z: number,
    X: number,
    Z: number,
    w: number,
    mode: 'steps' | 'pair' | 1 | -1,
  ) {
    g.stairs(y, x, z, X, Z, w, mode === 'pair' ? 'pair' : mode !== 'steps', 3)
    const r = midoLanding.ramps.at(-1)!
    r.platform = platform
    if (typeof mode === 'number') r.direction = mode
    if (id === 57 && r.paired) r.uphillSide = -1
    mark.ramps.push(r)
  }
  return {
    top(x: number, X: number, dz: number, w: number, mode: 'steps' | 'pair' | 1 | -1) {
      flight(3, x, platformAt(island, x).z + dz, X, platformAt(island, X).z + dz, w, mode)
    },
    base(x: number, z: number, Z: number, w: number, mode: 'steps' | 'pair' | 1 | -1) {
      flight(0, x, z, x, Z, w, mode)
    },
  }
}
// Facing the Loop Line there is one side belt per upper stair.
// Direction is an operating assumption for the evening simulation.
const west = bank(44, 1)
west.top(64.32, 58.093, 0.943, 1.152, 'steps')
west.top(64.32, 58.093, -1.207, 0.836, -1)
const east = bank(46, 1)
east.top(97.319, 91.041, -2.326, 1.171, 'steps')
east.top(97.319, 91.041, -0.179, 0.831, 1)
// A narrow service cabinet closes the short remnant below the top
// of stair 46. Its lintel ends below the rising underframe.
export const stairCupboard = { x: 91.478, z: 36.84, width: 1.53, depth: 4.74 }
g.block(3, stairCupboard.x, stairCupboard.z, stairCupboard.width, stairCupboard.depth, 0, 2.155)
const eleven = bank(45, 11)
eleven.top(78.36, 72.11, 1.388, 1.094, 'steps')
eleven.top(78.36, 72.11, -1.454, 1.581, 'pair')

const far = bank(56, 11)
far.base(84.725, -46.092, -52.383, 1.375, 'steps')
far.base(87.884, -46.092, -52.383, 1.626, 'pair')
const turn = bank(57, 1)
turn.base(100.681, stair57Z - 6.287, stair57Z, 1.356, 'steps')
turn.base(103.787, stair57Z - 6.287, stair57Z, 1.604, 'pair')
// From 1F looking south: up on the east, three fixed passages between
// the dividers, and down on the west. The central flight is widest.
const south = bank(58, 1)
const centre = 73.901
south.base(centre - 4.133, 28.319, 34.711, 0.759, -1)
south.base(centre - 2.439, 28.319, 34.711, 0.889, 'steps')
south.base(centre, 28.319, 34.711, 1.36, 'steps')
south.base(centre + 2.439, 28.319, 34.711, 0.889, 'steps')
south.base(centre + 4.133, 28.319, 34.711, 0.759, 1)

export const jointWells = [...midoBanks, ...escalatorBanks].flatMap(({ ramps }) => jointOpenings(ramps))

export const bankOf = new Map(midoBanks.flatMap((bank) => bank.ramps.map((r) => [r, bank] as const)))
