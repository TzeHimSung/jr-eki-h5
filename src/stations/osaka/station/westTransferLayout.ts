import { landing, type LiftBank } from '../../../core/lift.ts'
import { footprint, type Area } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// The paid corridor dips below the public walkway. Its B2 landing does
// not continue underneath the long bank; only the west lift aisle does.
export const transferPlan = floorplan()
const g = transferPlan.at()
const y = -12
g.stairs(y, -183, -79.46, -183, -57.7, 3.66, true, 12)
g.stairs(y, -183, -122, -183, -134, 3.1, true)
export const [westBank, umekitaBank] = transferPlan.ramps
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
