import { landing } from '../../../core/lift.ts'
import { across, beltDirections, beltLanding, orientedRect, type Point, type Ramp } from '../../../core/world.ts'
import { bridgeLifts } from '../lifts/bridgeLiftLayout.ts'
import { westPlatformLifts } from '../lifts/westLiftLayout.ts'
import { bridgeLine, gates } from './jrGateLayout.ts'
import { transferLifts, transferJunction } from './westTransferLayout.ts'
import { mezzanineBanks } from './jrMezzanine.ts'
import { umekitaPortals } from './umekitaAccess.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { platforms, platformAt } from '../rail/railProfiles.ts'

// The green numbers on JR's drawings identify entire sets of flights,
// not passenger platform numbers. Keep the corresponding openings together.
export const platformAccess = floorplan()
const plan = platformAccess.at()
export const bridgeBanks = new Map<number, Ramp[]>()

for (const p of platforms.filter((a) => a.y === 6)) {
  const east = 15 - p.number
  const z = platformAt(p, 40).z
  const pair = plan.stairs(6, 45.6, z, 34, z, 1.67, 'pair')
  pair.platform = p.number
  bridgeBanks.set(east, [pair])
  if (p.number === 11) continue

  // Arrive eastbound from the west end of the platform. The loop line
  // also has fixed steps immediately north of its escalators (group 13).
  const centre = platformAt(p, 18.3).z
  const loop = p.number === 1
  const offset = loop ? 1.57 : 0
  const west = plan.stairs(6, 12.5, centre + offset, 24.1, centre + offset, 1.67, 'pair')
  west.platform = p.number
  const group = [west]
  if (loop) {
    const steps = plan.stairs(6, 12.5, centre - 1.74, 24.1, centre - 1.74, 1.47)
    steps.platform = p.number
    group.unshift(steps)
  }
  bridgeBanks.set(east - 1, group)
}

// Lift branches leave the main aisle before the warning pads. At the
// cafe the route goes around its west face instead of through its tables.
const pads = bridgeLifts.map((l): Point => {
  const { x, z } = landing(l, 12)
  return [x, z]
})
const spine = pads[0][0] - 0.85
const [n, s] = bridgeLine.passages.filter((p) => p.wide)
const north = bridgeLine.z + n.v
const south = bridgeLine.z + s.v
const aisleAt = (pad: Point): Point => [spine, pad[1]]
export const bridgeAisle: Point[][] = [
  [
    aisleAt(pads[0]), [spine, -39], aisleAt(pads[1]), [spine, -33.19], [17.52, -33.19],
    [17.52, -20.26], [spine, -20.26], aisleAt(pads[2]), [spine, -4.15], aisleAt(pads[3]),
    [spine, south], aisleAt(pads[4]), aisleAt(pads[5]),
  ],
  [[spine, -4.15], [10.32, -4.15], [10.32, north], [bridgeLine.x + 1.61, north]],
  [[spine, south], [bridgeLine.x + 1.61, south]],
  ...pads.map((p) => [aisleAt(p), p]),
]

// The 1F Central Gate pairs lead directly to the middle four islands,
// independent of the short flights to M2 on the other side of the aisle.
export const centralBanks = new Map<number, Ramp>()
export const centralPier = { front: -0.68, back: 0.39, half: 0.76, cap: 2.806 }
for (const [ref, platform, side] of [[32, 9, 1], [33, 7, -1], [34, 5, 1], [35, 3, -1]] as const) {
  const island = platforms.find((p) => p.number === platform)!
  const bottom = platformAt(island, -29.8)
  const top = platformAt(island, -18.65)
  const { half, front, back, cap } = centralPier
  const r = plan.stairs(0, bottom.x, bottom.z, top.x, top.z, ref === 33 ? 2.47 : 1.68, 'pair')
  if (ref === 33) {
    r.divider = half
    const site = (y: number) => platformAccess.at({
      x: y ? top.x : bottom.x, z: y ? top.z : bottom.z, yaw: Math.atan2(r.dx, r.dz),
    })
    site(0).block(0, 0, (front + back) / 2, 2 * half - 0.12, back - front, 0, cap)
    site(6).block(6, 0, 0.11, 2 * half - 0.1, 0.54, 0, 1.05)
  }
  r.platform = platform
  r.uphillSide = side
  centralBanks.set(ref, r)
  const p = beltLanding(r, 1, false)
  const line = platform + '・' + (platform + 1)
  plan.pin(p.y, p.x, p.z, 'centralDirect' + platform, 'rail',
    '中央口 · ' + platform + '、' + (platform + 1) + ' 番直达扶梯',
    'Central Gate · Escalators to Platforms ' + platform + ' & ' + (platform + 1),
    '中央口 ' + line + '番のりば直通エスカレーター',
    '从一楼闸内直达高架站台。面向扶梯，' + (side === 1 ? '左' : '右') + '侧上行。',
    'Direct from the ticket hall, bypassing M2. The ' + (side === 1 ? 'left' : 'right') + ' escalator goes up.',
    { arrival: [orientedRect(0, p.x - 0.48, p.z, 1.95, 1.52, 0)] })
}

plan.pin(0, -34.61, 0.95, 'centralPlatforms', 'rail',
  '中央口闸内换乘厅', 'Central Gate Transfer Hall', '中央口 改札内 乗換通路',
  '闸内东侧的四组扶梯直达 3 至 10 番，1、2 番和 11 番需经夹层。',
  'Four pairs of escalators lead straight to platforms 3 to 10. For 1, 2 or 11, go via the mezzanine.')

// The westernmost islands have separate shafts and footbridges; the
// four middle islands place their shaft beside the inner (fixed) stairs.
export const westBanks = new Map<number, Ramp[]>()
for (const p of platforms.filter((a) => a.y === 6)) {
  function flight(ref: number, x: number, X: number, offset: number, w: number, kind: 'stairs' | 'pair' | 1 | -1) {
    const z = platformAt(p, x).z + offset
    const Z = platformAt(p, X).z + offset
    const r = plan.stairs(0, x, z, X, Z, w, kind === 'pair' ? 'pair' : kind !== 'stairs')
    r.platform = p.number
    if (typeof kind === 'number') r.direction = kind
    const bank = westBanks.get(ref) ?? []
    bank.push(r)
    westBanks.set(ref, bank)
  }
  if (p.number === 11) {
    flight(91, -180.82, -170.62, -1.23, 1.47, 'pair')
  } else if (p.number === 1) {
    flight(81, -180.76, -169.68, -0.92, 1.31, 'stairs')
    flight(81, -180.76, -169.68, 1.39, 0.86, -1)
    flight(82, -194.85, -184.12, 1.38, 0.81, 1)
  } else {
    // The top of the fixed flight spans the public street but rises
    // above the fare partition before it crosses the building line.
    // At 3/4 and 9/10 keep the only continuous, north-side aisle
    // beside the foot of the fixed stairs wide enough for the navmesh.
    const narrow = p.number === 3 || p.number === 9
    flight(80 + p.number, -180.76, -169.68, narrow ? -0.94 : 1.12, narrow ? 1.07 : 1.24, 'stairs')
    flight(81 + p.number, -194.85, -184.12, 0, p.number === 3 ? 1.42 : 1.54, 'pair')
  }
}

export const westLeading = [82, 84, 86, 88, 90, 91].map((ref) => westBanks.get(ref)![0])

// The west aisle runs outside the belt mouths. Branches pass on the
// same side as the lift doors, clear of the large platform number posts.
const westLine = gates.find((g) => g.id === 'west')!
const ab = landing(transferLifts[0], 0)
const junction = transferJunction(0).z
const aisleX = -197.3
const gateZ = westLine.z + westLine.guidance.v
const branches = [null, 21.7, 1.25, -17.8, -33.1, null]
export const westAisle: Point[][] = [
  [[aisleX, landing(westPlatformLifts[0], 0).z], [aisleX, junction], [ab.x, junction]],
  [[westLine.x + 1.602, gateZ], [aisleX, gateZ]],
  [[aisleX, -25.5], [-187.5, -25.5]],
  ...westPlatformLifts.map((lift, i): Point[] => {
    const { x, z } = landing(lift, 0)
    const turn = branches[i]
    return turn === null
      ? [[aisleX, z], [x, z]]
      : [[aisleX, turn], [-186.5, turn], [-186.5, z], [x, z]]
  }),
]

// Adjacent flights share one sign, centred on the entire opening.
export function entranceSigns(groups: Iterable<Ramp[]>) {
  const index = new Map<Ramp, { first: boolean; shift: number; group: Ramp[] }>()
  for (const group of groups) {
    if (group.length < 2) continue
    const first = group[0]
    const edges = group.flatMap((r) => {
      const u = across(first, r.from.x, r.from.z)
      return [u - r.w, u + r.w]
    })
    const shift = (Math.max(...edges) + Math.min(...edges)) * 0.5
    for (const r of group) index.set(r, { first: r === first, shift, group })
  }
  return index
}

export const accessSigns = entranceSigns([
  ...bridgeBanks.values(), ...mezzanineBanks.values(), ...westBanks.values(),
  ...umekitaPortals.map((p) => p.flights),
])

// First turn seen from the arriving flight. On the bridge these route
// around the lift shafts; 5 and 6 also skirt the cafe on its north side.
export const exitTurn = new Map<Ramp, 'left' | 'right' | 'upLeft' | 'upRight'>()
for (const [ref, group] of bridgeBanks) {
  const turn = [6, 7, 12, 14].includes(ref) ? 'right' : 'left'
  for (const r of group) exitTurn.set(r, turn)
}
for (const [ref, group] of mezzanineBanks) {
  if (typeof ref !== 'number' || ref > 31) continue
  const turn = [18, 21, 23, 26, 31].includes(ref) ? 'right' : 'left'
  for (const r of group) exitTurn.set(r, turn)
}
for (const [ref, r] of centralBanks) exitTurn.set(r, ref === 34 ? 'right' : 'left')
for (const portal of umekitaPortals) {
  // The two B1 openings face inward. Use the central aisle between
  // the shafts instead of aiming visitors into the next stairwell.
  const south = portal.platform === 21
  const turn = portal.dx < 0 ? (south ? 'right' : 'left') : (south ? 'upLeft' : 'upRight')
  for (const r of portal.flights) exitTurn.set(r, turn)
}
for (const group of westBanks.values())
  for (const r of group) exitTurn.set(r, r.from.z > westLine.z ? 'right' : 'left')

export function accessMode(r: Ramp, level: number) {
  const bank = accessSigns.get(r)?.group ?? [r]
  const direction = level === r.from.y ? 1 : -1
  const steps = bank.some((a) => !a.moving)
  const belt = bank.some((a) => beltDirections(a).includes(direction))
  return belt ? (steps ? 'both' : 'esc') : (steps ? 'steps' : 'arrival')
}
