import { localPoint, onRamp, rampY, type Pos, type Ramp } from '../../../../core/world.ts'
import { diamorNorth } from './diamorNorthLayout.ts'
import { d31 } from '../west/marubiruLayout.ts'
import { floorplan } from '../../../../kit/floorplan.ts'

// X is across the narrow street, Z points south along the east fence.
// n5848795583 locates the D-33 mouth. D-39 and D-41 face one another.
export const diamond = { x: -23.6, z: 266.3, yaw: Math.atan2(-38.5, 59.1) }
export const diamorPlan = floorplan()
const g = diamorPlan.at(diamond)
const west = diamorPlan.at()
export const eastPavement = g.point
export const diamondPoint = (x: number, z: number) =>
  localPoint(0, 0, -diamond.yaw, x - diamond.x, z - diamond.z)

g.stairs(-6, 0, 9.47, 0, 0, 1.28)
west.stairs(-6, -40.8, 295.9, -45.3, 303, 1.236)
west.stairs(-6, -56.3, 320.6, -51.8, 313.2, 1.238)
export const [d33, d39, d41] = diamorPlan.ramps
export const diamorExits = [d33, d39, d41]
export const diamorWells = [d31, ...diamorExits, ...diamorNorth.ramps]

// Sky is visible between the walls of these stairs well before the
// camera reaches grade. Ordinary indoor escalators stay culled.
export function onDiamorStair(p: Pos) {
  return (
    p.y > -6 &&
    p.y < 0 &&
    diamorWells.some((r) => onRamp(r, p.x, p.z) && Math.abs(rampY(r, p.x, p.z) - p.y) < 0.02)
  )
}

// The sloped kerb along the two facing wells is only 0.68 to 0.82 m
// deep. Close the road side with a plinth, not an unguided slot.
export function outerSill(r: Ramp) {
  const side = r === d39 ? 1 : -1
  return { x: side * (r.w + 0.175), z: r.length * 0.5, width: 0.392, depth: r.length + 0.019 }
}
for (const r of [d39, d41]) {
  const axis = diamorPlan.at({ ...r.from, yaw: Math.atan2(r.dx, r.dz) })
  const f = outerSill(r)
  axis.block(0, f.x, f.z, f.width, f.depth, 0, 0.371)
}
g.floor(0, -3.04, -12, 5.249, 76.771, 'sidewalk')
west.polygon(
  0,
  [
    [-29.47, 252.459],
    [-18.52, 252.452],
    [-13.167, 255.147],
    g.point(3.762, 3.861),
    g.point(-3.035, 4.399),
    [-30.062, 258.914],
  ],
  'sidewalk',
)
for (const [a, b, c, d] of [
  [-62.4, 332.1, -55.3, 336.2],
  [-16.1, 259.6, -6.8, 260.7],
  [-19.4, 245.4, -19.9, 253.6],
])
  west.passage(
    0,
    [
      [a, b],
      [c, d],
    ],
    4.373,
  )
g.passage(
  0,
  [
    [3.43, 76.27],
    [-1.157, 72.347],
    [-1.44, 69.161],
  ],
  5.16,
)
// Freestanding louvred equipment boxes visible on the station-front
// road; the centre section opposite the vehicle gate stays open.
export const eastVents = [
  [11.972, 22.31],
  [64.94, 69.737],
] as const
for (const [a, c] of eastVents) g.block(0, 0.512, (a + c) * 0.5, 2.429, c - a, 0, 2.528)
export const eastRails = [
  [-7.619, -4.382],
  [-4.266, 1.415],
  [1.528, 6.911],
] as const
for (const [a, c] of eastRails) g.block(0, 2.984, (a + c) * 0.5, 0.088, c - a + 0.081, 0, 0.947)
g.block(0, 2.859, -7.353, 0.264, 0.258, 0, 5.373)
g.lane(0, -1.991, -9.815, -1.811, 70.43, 9)

// The lower public route turns behind the leases. The two south steps
// share a side corridor: they do not occupy the shopping aisle itself.
export const casualEdge = 6.474,
  back = casualEdge - 2.8,
  casualAxis = 10.83
const [x, z] = g.point(casualAxis, 0)
export const casualStreet = {
  x,
  z,
  yaw: diamond.yaw - Math.PI * 0.5,
}
export const casualLeases = [
  [-3.118, 9.421],
  [13.144, 46.378],
  [50.814, 68.41],
] as const
for (const [a, b] of casualLeases)
  g.block(-6, (back + casualEdge) * 0.5, (a + b) * 0.5, casualEdge - back, b - a, 0, 4.24)
g.floor(-6, back, -3.118, 14.811, 70.617, 'subway')
// At the split near Ekimae 4 the adjacent diagonal recedes by 14 cm.
// Keep its floor connected right up to the end of the shared wall.
g.floor(-6, 14.43, 12.365, 15.322, 13.535, 'subway')
g.floor(-6, -1.582, 0, back + 0.185, 13.147, 'subway')
g.floor(-6, -2.376, 30.514, back + 0.185, 67.179, 'subway')

function closeWell(r: Ramp) {
  const at = diamorPlan.at({ ...r.from, yaw: Math.atan2(r.dx, r.dz) })
  for (const d of [-1, 1]) at.block(-6, d * (r.w - 0.002), r.length / 2, 0.093, r.length + 0.04, 0, 5.99)
  at.block(-6, 0, r.length * 0.705, r.w * 2, r.length * 0.597, 0, 1.929)
}
for (const r of [...diamorExits, ...diamorNorth.ramps]) closeWell(r)
g.block(-6, 0.818, -1.467, 5.749, 3.038, 0, 4.249)
g.block(-6, -1.728, 6.612, 0.718, 13.181, 0, 4.127)
g.block(-6, 2.481, 4.713, 2.395, 9.426, 0, 4.227)
g.block(-6, 1.061, 13.195, 5.279, 0.127, 0, 4.229)
for (const [a, c] of [
  [34.218, 42.649],
  [54.608, 63.378],
]) {
  g.block(-6, 3.578, (a + c) / 2, 0.244, c - a, 0, 4.146)
}
// Seal the slivers left by the previous diagonal subway strip behind the shops.
for (const [a, c] of [
  [13.156, 30.582],
  [67.125, 68.41],
])
  g.block(-6, (back - 2.4) * 0.5, (a + c) * 0.5, back + 2.4, c - a, 0, 4.22)
// One row of stone piers separates the barrel-vaulted side from the
// brighter run of west-facing shopfronts.
export const casualPiers = Array.from({ length: 9 }, (_, i) => ({ x: 12.475, z: 6.97 + i * 7.3 }))
for (const p of casualPiers) g.block(-6, p.x, p.z, 1.114, 1.114, 0, 4.06)
g.lane(-6, 9.116, 2.641, 9.117, 69.429, 14)
g.lane(-6, 10.025, 4.264, 10.025, 68.244, 9)
g.pin(
  0,
  -0.114,
  -2.126,
  'diamor33',
  'rail',
  'DIAMOR D-33 出口',
  'Diamor Exit D-33',
  'ディアモール大阪 D-33 出口',
  '连拱雨棚旁是大阪丸大楼工地的东侧。沿楼梯下到 B1，穿过店铺街可回到圆形广场。',
  'The arched shelter at the east of the Marubiru site leads down to Casual Street and the Diamor rotunda.',
)
g.pin(
  -6,
  9.166,
  26.119,
  'diamorCasual',
  'mall',
  'DIAMOR 休闲街',
  'Diamor Casual Street',
  'ディアモール大阪 カジュアルストリート',
  '服饰店一侧的支路通往 D-39、D-41 两个出口。向南通往时尚街和北新地站。',
  'A passage between fashion boutiques leads to D-39 and D-41. Continue south to Fashionable Street and Kitashinchi.',
)
g.pin(
  0,
  1.803,
  48.444,
  'diamor39',
  'rail',
  'DIAMOR D-39・D-41',
  'Diamor D-39 and D-41',
  'ディアモール大阪 D-39・D-41',
  '沿大阪丸大楼工地的人行道，两座楼梯相向，地下共用通往休闲街的通道。',
  'Two facing stairways beside the works share the same underground passage to Casual Street.',
)
