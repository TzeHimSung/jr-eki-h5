import { landing, type LiftBank } from '../../../core/lift.ts'
import { footprint, type Area, type Pos } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// The paid corridor dips below the public walkway. Its B2 landing does
// not continue underneath the long bank; only the west lift aisle does.
export const transferPlan = floorplan()
const g = transferPlan.at()
const y = -12
// On each approach the left-hand belt carries passengers forward.
// The level treads interrupt the central staircase only; the two
// escalators share its enclosure but keep a constant grade.
function bank(ref: 92 | 93, z: number, end: number, w: number, rise: number) {
  // The illuminated stile is wider than the escalator newel. Set
  // the stair a little to the west so both lanes keep their full width.
  const x = -183
  const steps = g.stairs(y, x - 0.145, z, x - 0.145, end, w / 2 - 0.27, false, rise)
  if (ref === 92) steps.landings = { count: 3, length: 1.16 }
  const { dz, length } = steps
  const from = { ...steps.from, x }, to = { ...steps.to, x }
  function belt(direction: -1 | 1) {
    const x = from.x + dz * direction * w * 0.75
    const r = g.stairs(y, x, z, x, end, w / 4, true, rise)
    r.direction = direction
    return r
  }
  const down = belt(-1), up = belt(1)
  return { ref, steps, down, up, flights: [down, steps, up], from, to, dz, length, w }
}
export type TransferBank = ReturnType<typeof bank>
export const westBank = bank(92, -79.46, -57.7, 3.66, 12)
export const umekitaBank = bank(93, -122, -134, 3.1, 6)
export const transferBanks = [westBank, umekitaBank]

// Keep the head of the long stair in view from the lower landing.
export const seesWestHall = (p: Pos) =>
  p.y < 0 && Math.abs(p.x - westBank.from.x) < westBank.w + 2 &&
  p.z > westBank.from.z - 6 && p.z < westBank.to.z + 1

export const transferPiers = transferBanks.flatMap((bank) =>
  [bank.from, bank.to].filter((end) => end.y < 0).map((end) => {
    const top = end === bank.to
    const height = top ? 4.28 : 4.17
    const x = end.x + bank.w / 2 - 0.16
    const z = end.z + bank.dz * (top ? 0.82 : -0.82)
    g.block(end.y, x, z, 0.46, 0.42, 0, height)
    return { x, y: end.y, z, height, face: bank.dz * (top ? 1 : -1) }
  }),
)

// Keep the lift aisle outside the 28 cm stair-mouth clearance so its
// long partition generates a solid edge, not a second entrance.
export const liftWall = westBank.from.x - westBank.w - 0.34
export const linkHall: Area = {
  ...footprint(y, [
    [-191, umekitaBank.from.z],
    [-175, umekitaBank.from.z],
    [-175, westBank.from.z],
    [liftWall, westBank.from.z],
    [liftWall, -56],
    [-191, -56],
  ]),
  style: 'paid',
  paid: true,
}
export const linkPiers = [-87, -95, -103, -111].map((z) => ({ x: -184.6, z, w: 0.968, d: 1.164 }))
for (const { x, z, w, d } of linkPiers) g.block(y, x, z, w, d, 0, 4.23)
g.lane(y, -178, -118, -178, -78, 6)

export type TransferLift = LiftBank & {
  ref: 'AB' | 'AC'
  shaft: NonNullable<LiftBank['shaft']>
  signs: [string, string]
}

// AB and AC are diagram references only. Neither cabin has a third
// stop, and the B2 doors face one another along the left side of the plan.
function lift(ref: TransferLift['ref'], z: number): TransferLift {
  const west = ref === 'AB'
  const name = west
    ? { 'zh-CN': '西口换乘电梯', en: 'West Gate transfer lift' }
    : { 'zh-CN': '梅北换乘电梯', en: 'Umekita transfer lift' }
  const upper = west
    ? { 'zh-CN': '西口 · 1 至 11 番站台', en: 'West Gate · Platforms 1–11' }
    : { 'zh-CN': '梅北地下口 · 21 至 24 番站台', en: 'Umekita Gate · Platforms 21–24' }
  const car: TransferLift = {
    ref,
    x: -188.88,
    z,
    offset: 0,
    name,
    levels: [y, west ? 0 : -6],
    numbers: [-2, west ? 1 : -1],
    stops: [{ 'zh-CN': '站内联络通道', en: 'Transfer passage' }, upper],
    signs: ['改札内連絡通路', west ? '西口 ・ 1～11番のりば' : 'うめきた地下口 ・ 21～24番のりば'],
    shaft: { width: 2.54, depth: 3.04, approach: 1.54, yaw: 0, sides: west ? [-1, 1] : [1, -1] },
  }
  const id = west ? 'westLink' : 'umekitaLink'
  for (const [i, h] of car.levels.entries()) {
    const top = i === 0 ? car.levels[1] - y : 4.051
    g.block(h, car.x, z, car.shaft.width, car.shaft.depth, 0, top)
    const at = landing(car, h)
    g.pin(
      h,
      at.x,
      at.z,
      id + (i ? 'Gate' : 'Lower'),
      'rail',
      name['zh-CN'] + (i ? '' : ' · B2'),
      name.en + (i ? '' : ' · B2'),
      (west ? '西口' : 'うめきた地下口') + ' 改札内連絡通路 エレベーター' + (i ? '' : ' B2F'),
      west
        ? '检票内往返 1F 西口大厅与 B2 联络通道。去 21 至 24 番站台，请在 B2 步行换乘梅北换乘电梯。'
        : '检票内往返 B1 梅北地下口与 B2 联络通道。去 1 至 11 番站台，请在 B2 步行换乘西口换乘电梯。',
      west
        ? 'Inside the gates, between 1F West Gate and the B2 passage. Change to the Umekita lift along B2 for platforms 21–24.'
        : 'Inside the gates, between B1 Umekita Gate and the B2 passage. Change to the West Gate lift along B2 for platforms 1–11.',
    )
  }
  return car
}
export const transferLifts = [lift('AB', -58.23), lift('AC', -120.35)]

export function transferJunction(i: 0 | 1) {
  const r = transferBanks[i]
  return { x: transferLifts[i].x, z: r.to.z + r.dz * 2.85 }
}

// On B1 the oblique edge of the gate hall just overlaps the end cap.
// Register the cap on its own floor, not as an obstacle across the B2 stairs.
g.block(umekitaBank.to.y, umekitaBank.from.x, umekitaBank.from.z, 2 * umekitaBank.w, 0.128, 0, 4.12)

export const shaftReturns = transferLifts.flatMap((lift, i) => {
  const outer = i === 0 ? liftWall : umekitaBank.from.x - umekitaBank.w
  const edge = lift.shaft.width / 2
  return [
    [linkHall.x0, lift.x - edge],
    [lift.x + edge, outer],
  ].map(([a, b]) => {
    const u = (a + b) / 2,
      w = b - a,
      d = lift.shaft.depth
    g.block(y, u, lift.z, w, d, 0, 4.18)
    return { x: u, z: lift.z, w, d }
  })
})
