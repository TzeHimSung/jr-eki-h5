import { floorplan } from '../../../../kit/floorplan.ts'

// The two OSM waypoints sit on the outer jambs, not the stair axes.
// Centre each flight within its 3 m roof (w618802492 and w618802490).
export const diamorNorth = floorplan()
const g = diamorNorth.at()
g.stairs(-6, -12.1, 203.2, -12.2, 212.1, 1.337)
g.stairs(-6, 4.4, 203.55, 4.2, 212.4, 1.337)
// w1316299616/617/615 are surveyed as three sections of the same stair.
g.stairs(-6, -23.2, 239.4, -17.9, 233.1, 1.308)
export const [d23, d24, d27] = diamorNorth.ramps
export const northMouths = [
  { r: d23, id: 'n5848795614', ref: 'D-23' },
  { r: d24, id: 'n5682041666', ref: 'D-24' },
  { r: d27, id: 'n12183322082', ref: 'D-27' },
]

g.polygon(
  0,
  [
    [-26.51, 187.891],
    [-8.569, 187.891],
    [-8.928, 241.843],
    [-29.332, 242.89],
    [-29.07, 229.136],
    [-26.608, 221.19],
  ],
  'sidewalk',
)
g.polygon(
  0,
  [
    [-3.625, 189.745],
    [12.11, 189.747],
    [12.14, 238.993],
    [-4.14, 243.439],
  ],
  'sidewalk',
)
g.passage(
  0,
  [
    [-13.467, 240.179],
    [2.17, 240.697],
  ],
  4.352,
)
export const exhausts = [
  { x: -12.215, z: 196.566, width: 2.952, depth: 3.14 },
  { x: 4.521, z: 195.657, width: 2.976, depth: 5.238 },
]
for (const { x, z, width, depth } of exhausts) g.block(0, x, z, width, depth, 0, 2.377)
// The road edge narrows to less than a traversable walk beside D-23.
export const northSill = { x: -10.318, z: 207.651, width: 0.719, depth: 8.943 }
g.block(0, northSill.x, northSill.z, northSill.width, northSill.depth, 0, 0.411)
g.block(0, -10.365, 196.562, 0.811, 3.14, 0, 0.337)
export const hanshinBeds = [200.93, 208.44, 219.14, 231.495]
for (const z of hanshinBeds) {
  g.block(0, 10.823, z, 1.823, 4.464, 0, 0.594)
  g.block(0, 11.058, z, 0.277, 0.277, 0, 3.043)
}
g.lane(0, -16.671, 187.86, -16.241, 229.128, 5)
g.lane(0, 7.993, 189.518, 8.413, 236.624, 6)

g.pin(
  0,
  -12.347,
  214.745,
  'diamor23',
  'rail',
  'DIAMOR D-23 出口',
  'Diamor Exit D-23',
  'ディアモール大阪 D-23 出口',
  '大阪第一生命大楼旁。沿人行道向南走到大阪站前南路口。',
  'Beside the Osaka Dai-ichi Life Building. Continue south on the pavement to the Osaka Sta. S. crossing.',
)
g.pin(
  0,
  4.239,
  215.036,
  'diamor24',
  'rail',
  'DIAMOR D-24 出口',
  'Diamor Exit D-24',
  'ディアモール大阪 D-24 出口',
  '阪神梅田本店西侧，D-22 出口在靠近百货大楼的一边。',
  'West of Hanshin Department Store. Exit D-22 is closer to the building.',
)
g.pin(
  0,
  -16.317,
  231.302,
  'diamor27',
  'rail',
  'DIAMOR D-27 出口',
  'Diamor Exit D-27',
  'ディアモール大阪 D-27 出口',
  '大阪第一生命大楼南侧的斜向楼梯，楼下是通往圆形广场的路口。',
  'A diagonal stair by the south end of the Osaka Dai-ichi Life Building, just off the rotunda.',
)

// Solid end walls close the deep sides of the two stair slots.
g.block(-6, -14.765, 207.754, 2.461, 9.021, 0, 4.3)
g.block(-6, -10.451, 207.766, 0.677, 9.086, 0, 4.3)
g.block(-6, 7.76, 208.017, 4.481, 9.093, 0, 4.3)
g.block(-6, 2.494, 208.046, 0.866, 9.094, 0, 4.3)
g.floor(-6, -26, 236.854, -15.902, 240.147, 'subway')

export const northArcade = { x: -4, z: 0, yaw: -Math.PI / 2 }
export const northLeases = [
  { name: 'le.coeur blanc', from: 212.201, to: 223.171, edge: 6.12 },
  { name: 'CHARLES & KEITH', from: 217.161, to: 237.018, edge: -6.12 },
] as const
g.block(-6, -13.032, 217.688, 5.818, 11.003, 0, 4.259)
g.block(-6, 6.018, 224.728, 7.795, 24.76, 0, 4.259)
g.lane(-6, -6.17, 192.25, -6.009, 239.327, 12)
g.lane(-6, -1.719, 190.291, -1.539, 236.794, 12)

export const newEra = { x: -10.12, z: 230, yaw: Math.PI / 2 }
const shop = diamorNorth.at(newEra)
export const capIslands = [
  [-2.075, -2.43],
  [2.346, -2.472],
]
export const capFronts = [
  [-6.824, -5.504],
  [-2.594, 1.092],
  [5.306, 6.824],
]
shop.floor(-6, -6.832, -5.976, 6.832, 0.276, 'gallery')
for (const [a, b] of capFronts) shop.block(-6, (a + b) / 2, -0.119, b - a, 0.241, 0, 3.728)
shop.block(-6, 0, -5.696, 13.706, 0.64, 0, 3.786)
for (const k of [-1, 1]) shop.block(-6, k * 6.505, -2.793, 0.636, 5.647, 0, 3.786)
for (const [u, v] of capIslands) shop.block(-6, u, v, 1.881, 1.118, 0, 1.449)
shop.block(-6, 4.618, -4.987, 2.619, 1.224, 0, 1.283)
const [x, z] = shop.point(4.321, -5.277)
export const newEraClerk = { x, z, y: -6, yaw: newEra.yaw, role: 'retail' as const }
shop.pin(
  -6,
  -0.129,
  -2.976,
  'newEraSouth',
  'mall',
  'NEW ERA 大阪梅田南店',
  'New Era Umeda South',
  'ニューエラ大阪梅田サウス',
  '位于 DIAMOR 北侧通道，2026 年 11 月 12 日开业。往南走是圆形广场。',
  'Opened on 12 November 2026 on the northern approach to Diamor Osaka. The rotunda is just south.',
)
