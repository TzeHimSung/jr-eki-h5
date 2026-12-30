import { guideStep, rampPoint, type Point, type Ramp } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { platforms, platformAt } from '../rail/railProfiles.ts'

// JR 0610130 pp. 3-5 and the Central M2 south poster plan. The only
// transverse gallery lies between 5/6 and 3/4. Its southern arm serves
// the loop line separately from the central mezzanine.
export const sakuraHall = { x0: -113, x1: -101, z0: -58, z1: 24 }
export const centralHall = { x0: -43, x1: -29, z0: -58, z1: 45 }
export const crossing = { x0: sakuraHall.x1, x1: centralHall.x0, z0: 6.6, z1: 16.6 }
export const loopArm = { x0: -77.8, x1: -72.2, z0: crossing.z1, z1: 44.3 }
// The rear dining booths sit over the public hall, not over another
// mezzanine route. This rectangle also cuts the high ceiling below.
export const shiotsuruBay = { x0: -66.44, x1: -58.14, z0: 2.84, z1: crossing.z0 }
export const mezzanineFootprints = [sakuraHall, centralHall, crossing, loopArm, shiotsuruBay]
export const crossingZ = (crossing.z0 + crossing.z1) * 0.5
export const crossingHalf = 1.58
export const shiotsuruStep = { front: crossingZ - crossingHalf, length: 0.57, height: 0.16 }
export const mezzanine = floorplan()
const g = mezzanine.at()
for (const f of mezzanineFootprints) mezzanine.areas.push({ ...f, y: 3, style: 'paid', paid: true })

export const mezzanineBanks = new Map<number | 'north', Ramp[]>()

// Side limits of one east-west stair opening. The inclined returns,
// overhead sign recess and underside share the slight skew of the rails.
export function stairOpening(bank: readonly Ramp[], margin = 0.141) {
  return {
    z0: Math.min(...bank.map(r => Math.min(r.from.z, r.to.z) - r.w)) - margin,
    z1: Math.max(...bank.map(r => Math.max(r.from.z, r.to.z) + r.w)) + margin,
  }
}
export const sakuraFlights = new Set<Ramp>()

function platformGroup(ref: number, number: number, x: number, dx: number, westHall = false) {
  const p = platforms.find((a) => a.number === number)!
  const flight = (half: number, mode: 'steps' | 'pair' | 1 | -1, lateral = 0) => {
    const a = platformAt(p, x)
    const b = platformAt(p, x + dx)
    if (number === 11 && ref !== 17) lateral -= 0.32
    const r = g.stairs(3, x, a.z + lateral, x + dx, b.z + lateral, half, mode === 'pair' ? 'pair' : mode !== 'steps', 3)
    r.platform = number
    if (typeof mode === 'number') r.direction = mode
    if (westHall) sakuraFlights.add(r)
    return r
  }
  if (ref === 30 || ref === 31) {
    // On arrival from S-2, take the west escalator up. The returning
    // escalator is on the opposite side. Stairs work in both directions.
    mezzanineBanks.set(ref, [flight(0.85, ref === 30 ? 1 : -1, -1.31), flight(1.18, 'steps', 0.89)])
  } else {
    mezzanineBanks.set(ref, [ref === 18 || ref === 19 ? flight(1.57, 'pair') : flight(1.45, 'steps')])
  }
}

for (const [ref, number] of [[17, 11], [20, 9], [22, 7], [24, 5], [27, 3]]) {
  platformGroup(ref, number, sakuraHall.x1, 6, true)
}
platformGroup(26, 3, sakuraHall.x0, -6, true)
platformGroup(29, 1, loopArm.x0, -6, true)
for (const [ref, number] of [[18, 11], [21, 9], [23, 7], [25, 5], [28, 3], [30, 1]]) {
  platformGroup(ref, number, centralHall.x0, -6)
}
platformGroup(19, 11, centralHall.x1, 6)
platformGroup(31, 1, centralHall.x1, 6)

const lower = (ref: number | 'north', r: Ramp) => mezzanineBanks.set(ref, [r])
lower(51, g.stairs(0, -107, 31, -107, sakuraHall.z1, 2.18, false, 3))
lower(52, g.stairs(0, -22.5, -27, centralHall.x1, -27, 2.36, false, 3))
lower(53, g.stairs(0, -23, -7, centralHall.x1, -7, 1.49, false, 3))
lower(54, g.stairs(0, -23, 11, centralHall.x1, 11, 1.49, false, 3))
lower(55, g.stairs(0, -32.08, 24.8, -32.08, 31.2, 1.61, 'pair', 3))
// A separate bank appears on the operator's route to platform 11. It
// does not have a number on the paper diagram; do not reuse 52 or 18.
lower('north', g.stairs(0, -22.7, -44.9, centralHall.x1, -44.9, 1.6, 'pair', 3))

g.lane(3, -108, -54, -108, 21.5, 9)
g.lane(3, -36.1, -53, -36.1, 41, 9)
g.lane(3, -106, crossingZ, -36.1, crossingZ, 6)
g.lane(3, -75, crossingZ + 1.2, -75, 39.5, 3)

g.pin(3, -105.2, -52.26, 'sakuraNorthM2', 'rail',
  '樱桥口夹层 · 11 番楼梯', 'Sakurabashi M2 · Stairs to Platform 11', '桜橋口 中2階 11番のりば階段',
  '樱桥口夹层北端。往南经商店横廊可到中央口夹层。', 'North end of the Sakurabashi mezzanine. The passage to the Central Gate mezzanine is to the south.')
g.pin(3, -107.26, 18.65, 'sakuraStairsM2', 'rail',
  '樱桥口夹层 · 南侧梯厅', 'Sakurabashi M2 · South Landing', '桜橋口 中2階 階段前',
  '由樱桥口上楼后，两旁通往 3、4 番。往环状线请向东转入商店横廊。', 'Both side stairs lead to platforms 3 and 4. Turn east into the shopping passage for the Loop Line.')
g.pin(3, -75.03, 36.5, 'sakuraLoopM2', 'rail',
  '樱桥口夹层 · 环状线通道', 'Sakurabashi M2 · Loop Line Passage', '桜橋口 中2階 大阪環状線連絡通路',
  '横廊南侧的支路，通往 1、2 番楼梯。', 'South branch off the shopping passage, leading to the stairs to platforms 1 and 2.')
g.pin(3, -35.12, -45.84, 'centralNorthM2', 'rail',
  '中央口夹层 · 11 番通道', 'Central M2 · Platform 11 Passage', '中央口 中2階 11番のりば連絡通路',
  '沿缓坡或短阶往北，两侧都有通往 11 番的扶梯。', 'Take the ramp or short steps north to the two sets of escalators for platform 11.')
g.pin(3, -36.6, 37.1, 'centralLoopM2', 'rail',
  '中央口夹层 · 环状线通道', 'Central M2 · Loop Line Passage', '中央口 中2階 大阪環状線連絡通路',
  '朝南行，右侧是上行扶梯，两侧各有楼梯。', 'Facing south, the up escalator is on the right. Stairs are available on either side.')
g.pin(3, -36.6, -2, 'centralPassageM2', 'rail',
  '中央口中二层通道', 'Central Gate Mezzanine', '中央口 中2階通路',
  '西侧各组楼梯上站台，东侧步梯下至中央口。通往樱桥口的横廊在 5、6 番与 3、4 番楼梯之间。', 'West-side stairs lead to the platforms; east-side stairs descend to Central Gate. The Sakurabashi passage is between the stairs to 5/6 and 3/4.')



// JR's poster plan shows a short flight beside a ramp on the approach
// to 11, with shallow returns to the two escalators. The measured rise
// is not published. Keep this finish within M2, not a new floor.
export const northRise = {
  west: -41.77,
  left: -39.7,
  divider: -35.8,
  right: -32.3,
  east: -30.23,
  front: -46.9,
  crest: -51.48,
  steps: -50.66,
  rear: centralHall.z0,
  height: 0.24,
}

// Interpolated positions can be slightly above a change of grade.
// Use the full envelope of the raised floor for sight lines through
// the slab, not an equality check against the ground at one sample.
export function mezzanineTop(x: number, z: number) {
  if (x >= shiotsuruBay.x0 - guideStep && x <= shiotsuruBay.x1 + guideStep &&
      z >= shiotsuruBay.z0 && z <= shiotsuruStep.front + guideStep)
    return 3 + shiotsuruStep.height
  const a = northRise
  return x >= a.west - guideStep && x <= a.east + guideStep && z >= a.rear && z <= a.front + guideStep
    ? 3 + a.height : 3
}

export function mezzanineY(x: number, z: number) {
  const lip = shiotsuruStep
  if (x > shiotsuruBay.x0 && x < shiotsuruBay.x1 && z >= shiotsuruBay.z0 && z < lip.front)
    return 3 + lip.height * Math.min(1, (lip.front - z) / lip.length)
  const a = northRise
  if (z < a.rear || z >= a.front || x <= a.west || x >= a.east) return 3
  let ratio = 1
  if (z > a.crest) {
    if (x < a.left || x > a.right) return 3
    const end = x < a.divider ? a.front : a.steps
    ratio = Math.max(0, (end - z) / (end - a.crest))
  } else if (x < a.left) ratio = (x - a.west) / (a.left - a.west)
  else if (x > a.right) ratio = (a.east - x) / (a.east - a.right)
  return 3 + ratio * a.height
}

const a = northRise
export const northRails: [Point, Point][] = [
  [[a.west, a.crest], [a.left, a.crest]],
  [[a.right, a.crest], [a.east, a.crest]],
  [[a.left, a.crest], [a.left, a.front]],
  [[a.divider, a.crest], [a.divider, a.front]],
  [[a.right, a.crest], [a.right, a.steps + 0.32]],
]
for (const [[x, z], [X, Z]] of northRails) {
  g.block(3, (x + X) / 2, (z + Z) / 2, Math.abs(X - x) + 0.09, Math.abs(Z - z) + 0.09, 0, 1.24)
}

const stairPad = (ref: number) => {
  const steps = mezzanineBanks.get(ref)!.find((r) => !r.moving)!
  return rampPoint(steps, -0.62).z
}
export const m2Guidance: Point[][] = [
  [[-106, -53.14], [-106, 22], [-107, 22], [-107, sakuraHall.z1 - 0.62]],
  [[-38, -53.36], [-38, a.crest], [-38, a.front], [-38, Math.max(stairPad(30), stairPad(31))]],
  [[-106, crossingZ], [-38, crossingZ]],
  [[-75, crossingZ], [-75, stairPad(29)]],
]
for (const [ref, group] of mezzanineBanks) {
  if (ref === 51) continue
  const r = group.find((r) => !r.moving) ?? group[0]
  const upper = r.to.y === 3
  const approach = r.moving ? 1.04 : 0.62
  const end = rampPoint(r, upper ? r.length + approach : -approach)
  const x = ref === 29 ? -75 : sakuraFlights.has(r) ? -106 : -38
  if (ref === 18 || ref === 19) {
    const edges = ref === 18 ? [a.left, a.west] : [a.right, a.east]
    m2Guidance.push([[-38, -53.36], [edges[0], -53.36], [edges[1], -53.36], [end.x, -53.36]])
  } else m2Guidance.push([[x, end.z], [end.x, end.z]])
}
