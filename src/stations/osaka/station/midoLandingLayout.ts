import { across, rampPoint, type Point, type Ramp } from '../../../core/world.ts'
import { escalatorBanks } from './midoBeltsLayout.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { platforms, platformAt } from '../rail/rail.ts'

// The two small Midosuji mezzanines are separate fare-paid areas.
// Their setting-out lines are unrelated to the similarly named cafe loft.
export const midoLanding = floorplan()
const g = midoLanding.at()
function apron(x0: number, z0: number, x1: number, z1: number) {
  midoLanding.areas.push({ y: 3, x0, z0, x1, z1, paid: true, style: 'paid' })
}
apron(64.179, 34.284, 106.637, 44.817)
// Leave a turning landing between the upper comb of 57 and
// the transfer lift, including the flared tops of the handrails.
export const stair57Z = 15.32
apron(97.972, stair57Z - 0.308, 107.526, 26.446)
// Return beside the kiosk roof, maintaining clear headroom for the
// lower store, and keep the accessible way along the east wall.
apron(103.117, 26.446, 106.637, 34.284)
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
midoLanding.at(qb).block(3, 0, -qb.depth * 0.5, qb.width, qb.depth, 0, qb.height)
export const transferLockers = [79.621, 81.205, 82.789, 84.373].map((x) => {
  const q = { x, z: 44.318, width: 1.572, yaw: Math.PI }
  g.block(3, x, q.z, q.width, 0.741, 0, 2.34)
  return q
})
g.pin(
  3,
  97.987,
  40.157,
  'qbHouse',
  'mall',
  'QB HOUSE 大阪站店',
  'QB HOUSE Osaka Station',
  'QBハウス JR大阪駅店 大阪環状線 中2階',
  '御堂筋口检票内的中二层。店面在通往大阪环状线 1、2 番站台的东侧楼梯旁，西面另有楼梯。',
  'On the Midosuji paid mezzanine next to the east flight to platforms 1 and 2 on the Osaka Loop Line. A second flight is to the west.',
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
    mode: 'steps' | 'flanked' | 'pair' | 1 | -1,
  ) {
    g.stairs(y, x, z, X, Z, w, mode === 'pair' ? 'pair' : mode !== 'steps', 3)
    const r = midoLanding.ramps.at(-1)!
    r.platform = platform
    if (typeof mode === 'number') r.direction = mode
    mark.ramps.push(r)
  }
  return {
    top(x: number, X: number, dz: number, w: number, mode: 'steps' | 'pair' | 1 | -1) {
      flight(3, x, platformAt(island, x).z + dz, X, platformAt(island, X).z + dz, w, mode)
    },
    base(x: number, z: number, Z: number, w: number, mode: 'steps' | 'flanked' | 'pair') {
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
bank(58, 1).base(73.901, 28.319, 34.711, 3.077, 'flanked')

// Bridge the small space between the two inclined stringers when
// cutting the deck; it is part of the well, not an upper-floor ledge.
export const jointWells = [...midoBanks, ...escalatorBanks].flatMap(({ ramps }) => {
  const [a, b] = ramps
  if (!b) return []
  const d = Math.sign(across(a, b.from.x, b.from.z))
  const edge = (r: Ramp, high: boolean, side: number): Point => {
    const q = rampPoint(r, high ? r.length : 0, side * (r.w - 0.067))
    return [q.x, q.z]
  }
  return [{ y: a.to.y, ring: [edge(a, false, d), edge(b, false, -d), edge(b, true, -d), edge(a, true, d)] }]
})

export const bankOf = new Map(midoBanks.flatMap((bank) => bank.ramps.map((r) => [r, bank] as const)))
