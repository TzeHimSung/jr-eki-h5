import { floorplan } from '../../../../kit/floorplan.ts'
import type { Point } from '../../../../core/world.ts'

// n9284646617 is a point on the footway beside the site. U increases
// towards the Hilton crossing along the straight west hoarding, v inland.
export const u3 = { id: 'n9284646617', x: -89.5, z: 273.1, yaw: Math.atan2(34.2, 22.3) }
export const marubiruPlan = floorplan()
const g = marubiruPlan.at(u3)
export const maruAt = g.point
export const u3Kerb = -3.99
// The boarding pole is at the far end of the canopy, not at its
// survey point. The walk from D-31 to the door is about 60 m.
export const u3Pole = { u: -9.448, v: -3.386, width: 0.69 }
export const itmCoach = { u: -6.812, v: u3Kerb - 1.557, y: -0.078 }
export const u3Columns = [-12.877, -7.716, -2.645, 2.364]
export const u3Rails: Point[] = [
  [-15.046, -12.872],
  [-10.396, -7.964],
  [-7.583, -2.838],
  [-2.557, 2.493],
  [2.744, 5.892],
  [6.593, 9.214],
]
const apron: Point[] = [
  [-32.51, -11.6],
  [-32.51, -6.84],
  [-15.412, u3Kerb],
  [10.247, u3Kerb],
  [15.797, -5.16],
  [15.016, -8.238],
  [6.088, -10.39],
]
export const u3Apron = apron.map(([u, v]) => g.point(u, v))
g.floor(0, -32.59, -7.108, 11.401, 0.73, 'sidewalk')
for (const u of u3Columns) g.block(0, u, -3.583, 0.183, 0.191, 0, 2.865)
for (const [a, c] of u3Rails) g.block(0, (a + c) * 0.5, -3.771, c - a + 0.081, 0.099, 0, 0.759)
// Tree pit and cycle parking beyond the outbound stop.
g.block(0, -17.357, -3.196, 3.004, 1.617, 0, 0.557)
g.block(0, -17.334, -3.287, 0.334, 0.311, 0, 3.28)
g.block(0, -26.429, -3.62, 7.163, 2.079, 0, 1.295)
g.block(0, -20.715, -4.147, 0.336, 0.336, 0, 5.84)
g.lane(0, -24.991, -1.055, 9.544, -1.055, 4)
g.pin(
  0,
  -11.545,
  -1.526,
  'marubiruBus',
  'rail',
  '大阪丸大楼 · 伊丹机场巴士',
  'Osaka Marubiru Airport Bus',
  '大阪マルビル U3 大阪（伊丹）空港行き',
  'U3 乘车处在希尔顿酒店东侧。可由 DIAMOR 圆形广场经 D-31 出口抵达。',
  'Stop U3 for Itami Airport, east of Hilton Osaka. Take exit D-31 from the Diamor rotunda.',
)

const h = marubiruPlan.at()
// Link the shelter to w549515442 and both short zebra crossings. These
// runs wrap the kerb; the lay-by and the two-way street are cut at bake.
h.passage(0, [[-110.2, 303.3], [-108.2, 299.6], g.point(-28.6, -1.986)], 5.712)
h.passage(
  0,
  [g.point(5.914, -1.919), [-85.503, 262.619], [-80.241, 258.627], [-72.09, 256.43], [-61.4, 255.71]],
  5.536,
)
h.polygon(
  0,
  [
    [-73.443, 252.191],
    [-29.32, 252.191],
    [-29.32, 258.873],
    [-62, 258.26],
    [-73.443, 258.48],
  ],
  'sidewalk',
)
export const northRack = { x: -36.733, z: 254.028, yaw: -0.01875 }
h.block(0, northRack.x, northRack.z, 7.179, 2.108, northRack.yaw, 1.295)
export const stoneMarker = { x: -36.5, z: 254.1, yaw: northRack.yaw }
h.block(0, stoneMarker.x, stoneMarker.z, 1.613, 1.327, stoneMarker.yaw, 1.765)
h.passage(
  0,
  [
    [-75.99, 245.17],
    [-72.61, 256.593],
  ],
  4.787,
)
h.passage(
  0,
  [
    [-124.27, 294.19],
    [-110.2, 303.3],
  ],
  4.746,
)

// Lower endpoint of w623086752 opens east towards Diamor.
h.floor(-6, -43.061, 252.517, -29.368, 257.154, 'subway')
h.stairs(-6, -42.9, 254.7, -51.2, 254.4, 1.315)
export const d31 = marubiruPlan.ramps[0]
h.lane(0, -69.19, 256.189, -54.227, 255.643, 3)
h.pin(
  0,
  -54.382,
  254.743,
  'diamor31',
  'rail',
  'DIAMOR D-31 出口',
  'Diamor Exit D-31',
  'ディアモール大阪 D-31 出口',
  '楼梯通往 DIAMOR 圆形广场。出地面沿工地围挡走约 60 米，可到伊丹机场巴士 U3 乘车处。',
  'Stairs to the Diamor rotunda. Follow the pavement around the hoarding for the U3 bus to Itami Airport.',
)
export const maruQueue = [
  [-8.412, -2.823, -1.863],
  [-7.582, -2.721, -1.588],
  [-6.745, -2.779, -1.511],
  [-5.834, -2.807, -1.708],
  [-4.921, -2.667, -1.768],
].map(([u, v, a]) => {
  const [x, z] = g.point(u, v)
  return { x, z, y: 0, yaw: u3.yaw + a }
})
// The ticket attendant stands on the pavement, without a booth.
const attendant: Point = [-12.671, -2.434]
g.block(0, ...attendant, 0.453, 0.396, 0, 1.567)
const [x, z] = g.point(...attendant)
export const maruStaff = { x, z, y: 0, yaw: u3.yaw + 1.25, role: 'retail' as const }
