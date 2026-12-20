import { footprint, type Point } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { northFlight } from '../districts/east/eastLayout.ts'
import { eastCourt } from './eastCourtLayout.ts'

export { northFlight }
export const midoNorth = floorplan()
const g = midoNorth.at()

// Retain the surveyed outlines on the upper floor, but support the
// north-east corner over the pavement instead of sealing it to grade.
export const upperRoof: { height: number; points: Point[] } = {
  height: 8.1,
  points: [
    [171.739, -52.477],
    [176.904, -52.479],
    [177.268, -54.603],
    [182.389, -53.576],
    [183.983, -60.579],
    [178.436, -61.868],
    [179.163, -66.117],
    [163.614, -66.026],
    [163.569, -57.72],
    [171.533, -57.884],
  ],
}
const [book] = eastCourt
const back = book.x + book.depth
// The shallow south window bay sits proud of the surveyed shop wall.
g.block(0, 167.565, -57.573, 7.887, 0.507, 0, 4.039)
export const bookReturn: Point[] = [
  [back, -65.96],
  [179.048, -66.012],
  [178.245, -61.899],
  [176.336, -52.529],
  [171.762, -52.531],
  [back, -57.81],
]
export const episodeCorner: Point[] = [
  [156.091, -49.161],
  [165.571, -48.16],
  [166.114, -52.874],
  [156.686, -53.96],
]
export const returnFront = { ...footprint(0, episodeCorner), height: 11 }
midoNorth.fixtures.push(returnFront, { ...footprint(0, bookReturn), height: 4.16 })

// Complete the covered pavement from w1344331874 to w400240775.
// Leave the old upper wing projecting over the narrowest stretch.
g.polygon(
  0,
  [
    [154.44, -49.15],
    [178.007, -47.11],
    [179.366, -54.63],
    [181.258, -62.96],
    [183.096, -73.04],
    [164.94, -73.26],
    [158.21, -68.99],
    [154.86, -61.691],
  ],
  'sidewalk',
)
g.passage(
  0,
  [
    [179.7, -61.9],
    [182.6, -75.8],
    [182.6, -80.2],
    [181.6, -84.6],
    [178.6, -87.5],
    [173.9, -89.1],
  ],
  3.172,
)
g.passage(
  0,
  [
    [143.7, -81.2],
    [159.7, -80.7],
  ],
  3.313,
)
g.passage(
  6,
  [
    [150.72, -76.866],
    [159.328, -74.955],
  ],
  3.811,
  'footbridge',
)
g.pin(
  0,
  142.808,
  -48.702,
  'midoNorthExit',
  'rail',
  '大阪站御堂筋北口',
  'Midosuji North Exit',
  '大阪駅御堂筋北口',
  '御堂筋口的北侧出入口。东侧书店正对通往钟琴广场的楼梯和扶梯，沿二楼天桥可到友都八喜与阪急。',
  'The north end of the Midosuji passage. Opposite the bookshop, take the stairs or escalators to Carillon Plaza for the bridges to Yodobashi and Hankyu.',
)
g.lane(0, 142.82, -49.8, 143.47, -77.74, 6)
g.lane(0, 156.162, -55.85, 170.212, -55.716, 3)
g.lane(0, 177.363, -48.63, 182.5, -76.1, 5)

// JR diagram 79 at the end of w974021325. The independent street
// canopy has a slight skew; this isn't one of the terminal's two stairs.
export const canopy79: Point[] = [
  [159.6, -83.7],
  [169.2, -84.1],
  [169.5, -77.7],
  [159.8, -77.4],
]
g.polygon(0, canopy79, 'square')
g.passage(
  0,
  [
    [156.15, -80.83],
    [159.745, -80.64],
  ],
  6.46,
  'sidewalk',
)
g.polygon(
  -6,
  [
    [157.23, -84.44],
    [173.7, -84.94],
    [181.26, -87.64],
    [183.3, -81.56],
    [176.73, -77.24],
    [157.42, -76.67],
  ],
  'subway',
)
g.stairs(-6, 169.395, -80.981, 159.7, -80.7, 2.41)
export const northMetro = midoNorth.ramps[0]
export const head79 = {
  x: northMetro.to.x,
  z: northMetro.to.z,
  yaw: Math.atan2(northMetro.dx, northMetro.dz),
}
const entry = midoNorth.at(head79)
for (const d of [-1, 1]) entry.block(0, 2.683 * d, -northMetro.length / 2, 0.507, northMetro.length, 0, 3.547)
entry.block(0, 0, -northMetro.length - 0.218, 5.86, 0.386, 0, 3.54)

// The survey uses the B row references current in September 2026.
// Each number identifies a locker bank, not a single luggage compartment.
const east = Math.PI / 2
function fixture(x: number, z: number, width: number, depth: number, height: number, yaw = 0, y = 0) {
  g.block(y, x, z, width, depth, yaw, height)
  return { x, z, yaw, y, width, depth, height }
}
export const northLockers = [128, 128.9, 129.946, 131.2, 132.4, 133.6, 135.2].map((x, i) => ({
  ...fixture(
    x,
    i === 6 ? -52.4 : -53.801,
    [0.858, 0.887, 1.169, 1.205, 1.167, 1.167, 1.614][i],
    0.725,
    2.341,
    i === 6 ? east : 0,
  ),
  ref: 'B-' + (i + 1),
}))
export const northDrinks = [
  fixture(137.2, -50, 1.157, 0.763, 2.017, east),
  fixture(137, -48.5, 1.186, 0.762, 2.016, east),
]
export const northMaps = [
  fixture(138.1, -61.709, 1.69, 0.237, 2.291),
  fixture(134.4, -86.072, 1.987, 0.227, 2.416, 0, 6),
  fixture(154.6, -85.573, 1.928, 0.227, 2.382, 0, 6),
]
export const postBox = fixture(161, -84.318, 0.837, 0.529, 1.611, Math.PI)
g.floor(0, 155.24, -86.4, 163.268, -81.662, 'sidewalk')
export const busD = { ...fixture(180.4, -59, 0.47, 0.39, 3.44, -east), ref: 'D' }
g.pin(
  0,
  131.23,
  -51.913,
  'midoLockers',
  'rail',
  '御堂筋北口寄存柜',
  'Midosuji North Lockers',
  '御堂筋北口 コインロッカー B',
  '御堂筋北口附近的寄存柜。东北侧是书店和通往钟琴广场的扶梯。',
  'The locker banks at Midosuji North. The bookstore and escalators to Carillon Plaza are to the northeast.',
)
