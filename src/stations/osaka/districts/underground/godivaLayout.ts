import { footprint, localPoint, type Point } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'

export const dessertPlan = floorplan()
const floor = dessertPlan.at()
// Remove the unbuilt cross-block link. D-31 now terminates in the
// service alcove, reached via the west branch of the circular plaza.
floor.floor(-6, -42.974, 252.576, -31.761, 258.312, 'subway')
floor.lane(-6, -39.54, 254.73, -30.437, 255.861, 3)
floor.lane(-6, -30.415, 255.812, -21.345, 259.008, 2)
floor.lane(-6, -20.734, 259.184, -11.58, 259.62, 3)

// The diagonal wedge sits between D-27 and the tableware shop. In this
// frame +X points towards the kitchen, -Z runs into the seating area.
export const cafeAxis = { x: -15.5, z: 248.025, yaw: Math.PI / 2 }
const g = dessertPlan.at(cafeAxis)
export const cafePoint = g.point
export const cafeDepth = 15.1646
export const leftAt = (d: number) => -2.167 - 0.211 * d
export const rightAt = (d: number) => 2.053 + 0.477 * Math.min(8, d)
export const cafeShape: Point[] = [
  [leftAt(0), 0],
  [rightAt(0), 0],
  [rightAt(8), -8],
  [rightAt(cafeDepth), -cafeDepth],
  [leftAt(cafeDepth), -cafeDepth],
]
export const doorHalf = 1.479
export const orderDesk = { x: 1.884, z: -6.953, yaw: -Math.PI / 2 }
export const leftWall = { x: leftAt(0), z: 0, yaw: Math.PI / 2 + Math.atan(0.211) }
export const rightWall = { x: rightAt(0), z: 0, yaw: Math.PI / 2 - Math.atan(0.477) }
export const frontSigns: [number, number][] = [
  [leftAt(0), -doorHalf],
  [doorHalf, rightAt(0)],
]
function wall(a: Point, b: Point,depth=.143) {
  const [x, z] = a,
    [X, Z] = b
  g.block(
    -6,
    (x + X) / 2,
    (z + Z) / 2,
    Math.hypot(X - x, Z - z) + 0.007,
    depth,
    Math.atan2(z - Z, X - x),
    3.716,
  )
}
for (const [a, b] of frontSigns) wall([a, 0], [b, 0],.351)
for (let i = 1; i < cafeShape.length; i++) wall(cafeShape[i], cafeShape[(i + 1) % cafeShape.length])
const kitchen: Point[] = [
  [orderDesk.x, -3.151],
  [rightAt(3.151), -3.151],
  [rightAt(8), -8],
  [rightAt(8), -10.755],
  [orderDesk.x, -10.755],
]
dessertPlan.fixtures.push({
  ...footprint(
    -6,
    kitchen.map(([x, z]) => g.point(x, z)),
  ),
  height: 1.366,
})

type Setting = { x: number; z: number; yaw: number; power: boolean; kind: 'counter' | 'chair' | 'bench' }
export const settings: Setting[] = []
export const pairs: { x: number; z: number; yaw: number; bench: boolean }[] = []
function seat(x: number, z: number, yaw: number, kind: Setting['kind']) {
  settings.push({ x, z, yaw, kind, power: kind === 'counter' })
}
function pair(x: number, z: number, yaw: number, bench: boolean) {
  pairs.push({ x, z, yaw, bench })
  for (const k of [-1, 1]) {
    const fixed = bench && k < 0
    const [u, v] = localPoint(x, z, yaw, 0, k * (fixed ? 0.563 : 0.604))
    seat(u, v, yaw + (k > 0 ? Math.PI : 0), fixed ? 'bench' : 'chair')
  }
}
function reserve(x: number, z: number, w: number, d: number, yaw: number) {
  g.block(-6, x, z, w, d, yaw, 1.014)
}

// Twelve power positions on the long counter. The remaining thirty-two
// seats are grouped in twos around the banquettes and island tables.
export const powerBar = { x: 0.142, z: -14.788, w: 9.227 }
const rear = powerBar
for (let i = 0; i < 12; i++) seat(rear.x + (i - 5.5) * 0.745, -14.209, Math.PI, 'counter')
// The end cabinets close the small spaces between the counter and sidewalls.
g.block(-6, 0.391, -14.503, 10.781, 1.112, 0, 1.047)
export const sofa = { from: 2.456, to: 12.555 }
const left = (u: number, v: number) => localPoint(leftWall.x, 0, leftWall.yaw, u, v)
for (let i = 0; i < 10; i++)
  pair(...left(sofa.from + ((i + 0.5) * (sofa.to - sofa.from)) / 10, 0.923), leftWall.yaw, true)
reserve(...left((sofa.from + sofa.to) / 2, 0.912), sofa.to - sofa.from, 1.825, leftWall.yaw)
// The first two-top runs along the narrowing aisle instead of across it.
for (const [z, yaw] of [
  [-8.564, 0],
  [-9.995, -Math.PI / 2],
  [-11.057, -Math.PI / 2],
]) {
  pair(-0.174, z, yaw, false)
  reserve(-0.174, z, 0.811, 1.791, yaw)
}
for (const x of [2.462, 3.739, 5.016]) pair(x, -11.696, Math.PI, true)
reserve(3.842, -11.707, 3.885, 1.887, 0)
const person = (u: number, v: number, yaw: number) => {
  const [x, z] = g.point(u, v)
  return { x, y: -6, z, yaw: cafeAxis.yaw + yaw }
}
export const cafeClerks = [
  person(3.172, -4.444, rightWall.yaw),
  person(3.087, -7.228, -Math.PI / 2),
  person(3.217, -9.417, -Math.PI / 2),
].map((p) => ({ ...p, role: 'food' as const }))
export const orderLine = [
  person(1.225, -7.116, 1.598),
  person(1.139, -6.073, -2.681),
  person(1.063, -5.134, 2.35),
]
g.pin(
  -6,
  0.153,
  -4.813,
  'godiva',
  'mall',
  'GODIVA 咖啡店',
  'GODIVA café DIAMOR OSAKA',
  'ゴディバカフェ ディアモール大阪',
  '圆形广场西侧的巧克力咖啡店。柜台旁是开放厨房的玻璃窗，店内共 44 席。出门向北可到 D-27。',
  'A 44-seat chocolate café on the west of the rotunda. The glazed kitchen faces the approach to exit D-27.',
)
