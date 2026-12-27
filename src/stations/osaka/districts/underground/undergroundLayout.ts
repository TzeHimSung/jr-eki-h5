import { floorplan } from '../../../../kit/floorplan.ts'
import { footprint, type Point } from '../../../../core/world.ts'
import { CROST_AISLE, DIAGONAL_CORRIDOR_PATH } from './crostLayout.ts'

export const underground = floorplan()
const g = underground.at()
export const izumi = { x: 449, z: 319, yaw: -0.499 }
export const whity = { x: 247.3, z: 209, yaw: -0.499 }
export const nomoka = { x: 449, z: 319, yaw: 1.132 }
// Junction of w1010195558, w1010195569, w1010195570 and w1010195572.
export const diamor = { x: -4, z: 249.8, yaw: 0 }
export function diamorCircle(radius: number, segments = 96): Point[] {
  return Array.from({ length: segments }, (_, i) => {
    const a = (i * Math.PI * 2) / segments
    return [diamor.x + radius * Math.sin(a), diamor.z + radius * Math.cos(a)]
  })
}
export const crownRadius = 7.82
export const plazaCover: Point[] = [
  [-43.19, 252.514],
  [-32, 252.514],
  [-32, 239],
  [-26.21, 239],
  [-26.21, 236.707],
  [-16.946, 236.707],
  [-16.946, 188],
  [10, 188],
  [10, 239],
  [31, 239],
  [31, 285],
  [-32, 285],
  [-32, 258.312],
  [-42.974, 258.312],
  [-42.974, 256],
  [-43.19, 256],
]
export { stations } from './transferLayout.ts'

// Concourses surveyed in w1010195556 / 5568 / 5576 / 5578. The long
// eastern arcade is angled; it does not terminate underneath Hankyu.
g.passage(
  -6,
  [
    [-115, 136],
    [-3, 139],
    [121, 142],
    [156, 143],
    [170, 146],
    [192, 154],
    [215, 165],
  ],
  11.8,
  'subway',
)
g.passage(
  -6,
  [
    [-115, 136],
    [-115, CROST_AISLE],
    [-3, CROST_AISLE],
    [88, CROST_AISLE],
    [131, 57],
    [151, 22],
    [193, 30],
    [296, 29],
    [354, 42],
  ],
  8.7,
  'subway',
)
g.passage(
  -6,
  [
    [151, 173],
    [205, 193],
    [247, 209],
  ],
  13,
  'subway',
)
g.passage(
  -6,
  [
    [188, 377],
    [216, 267],
    [228, 230],
    [247, 209],
    [270, 177],
    [337, 86],
    [354, 42],
    [386, -53],
    [406, -101],
    [421, -152],
  ],
  11.7,
  'subway',
)
g.passage(
  -6,
  [
    [-4, 250],
    [158, 252],
    [198, 260],
    [216, 267],
  ],
  11,
  'subway',
)
g.passage(
  -6,
  [
    [151, 172],
    [148, 193],
    [158, 252],
    [171, 294],
    [173, 304],
    [162, 314],
    [151, 303],
  ],
  10.5,
  'subway',
)
g.passage(
  -6,
  [
    [215, 280],
    [228, 284],
  ],
  7.2,
  'subway',
)
g.passage(
  -6,
  [
    [167, 305],
    [160, 319],
    [159, 325],
    [155, 331],
    [148, 358],
    [142, 356],
    [140, 364],
  ],
  7.3,
  'subway',
)
g.passage(
  -6,
  [
    [215, 165],
    [205, 193],
    [198, 260],
  ],
  11,
  'subway',
)
g.passage(
  -6,
  [
    ...DIAGONAL_CORRIDOR_PATH.slice(0, 3),
    [16, 127],
  ],
  8.5,
  'subway',
)
g.passage(
  -6,
  [
    [247, 209],
    [278, 172],
    [336, 151],
  ],
  14,
  'subway',
)
g.passage(
  -6,
  [
    [364, 36],
    [354, 42],
    [333, 63],
  ],
  13,
  'subway',
)
g.lane(-6, 209, 197, 247, 209, 9)
g.lane(-6, 218, 256, 268, 175, 13)
g.lane(-6, 268, 175, 348, 52, 16)
g.lane(-6, 330, 153, 279, 171, 10)
g.lane(-6, 217, 275, 192, 358, 11)

// East Mall, Izumi no Hiroba and the narrower northbound NOMOKA street.
const east = underground.at(whity),
  tree = underground.at(izumi),
  pubs = underground.at(nomoka)
east.floor(-6, -4, -9.3, 224, 9.3, 'subway')
east.lane(-6, 15, 2.6, 219, 2.6, 29)
east.lane(-6, 218, -2.8, 12, -2.8, 26)
export const eastShops: { v: number; start: number; length: number }[] = []
for (const v of [-1, 1])
  for (const start of [21, 80, 139, 181]) {
    const length = start < 130 ? 47 : start === 181 ? 25 : 33
    eastShops.push({ v, start, length })
    east.block(-6, start + length / 2, v * 7.84, length, 2.9)
  }
tree.floor(-6, -14, -14, 14, 14, 'subway')
tree.block(-6, 0, 0, 1.28, 1.28)
export const izumiColumns: Point[] = []
for (let i = 0; i < 8; i++) {
  // On the M-14 side a pillar sits beside, not across, the stair bay.
  const t = ((i + 0.5) * Math.PI) / 4 + (i === 1 ? 0.194 : 0)
  const x = 10.5 * Math.sin(t),
    z = 10.5 * Math.cos(t)
  tree.block(-6, x, z, 0.896, 0.896, 0, 4.33)
  izumiColumns.push([x, z])
}
tree.lane(-6, -9.3, 5, 8.9, 5, 7)
tree.lane(-6, 5, -9, 5, 9, 6)
pubs.floor(-6, 11, -6.66, 71, 6.66, 'subway')
for (const v of [-1, 1]) pubs.block(-6, 42, v * 5.22, 41, 2.7)
pubs.lane(-6, 15, 1.44, 64, 1.44, 11)
g.passage(
  -6,
  [
    [470, 271],
    [464, 248.5],
  ],
  7.4,
  'subway',
)
g.passage(
  -6,
  [
    [437, 310],
    [423, 316],
  ],
  8,
  'subway',
)
g.passage(
  -6,
  [
    [449, 319],
    [454.6, 327.3],
    [457.7, 338],
  ],
  7.6,
  'subway',
)
g.passage(
  -6,
  [
    [449, 319],
    [463.8, 311],
    [473.6, 310],
  ],
  7.2,
  'subway',
)
g.passage(
  -6,
  [
    [441, 317],
    [429, 318],
    [423, 321],
  ],
  6.8,
  'subway',
)
g.passage(
  -6,
  [
    [441, 311],
    [443, 303],
    [438, 293],
  ],
  6,
  'subway',
)
g.stairs(-6, 454.6, 327.3, 458.8, 337.7, 1.79)
g.stairs(-6, 463.8, 311, 473.6, 310.3, 1.44)
g.stairs(-6, 433.1, 318, 422.8, 321.3, 1.41)
g.stairs(-6, 443, 303, 438.9, 293.2, 1.48)
g.passage(
  0,
  [
    [457, 342],
    [459, 338],
    [468, 337],
  ],
  5.8,
)
g.passage(
  0,
  [
    [473, 308],
    [484, 312],
    [490, 322],
  ],
  5.5,
)
g.passage(
  0,
  [
    [423, 321],
    [419, 325],
    [416, 330],
  ],
  5.8,
)
g.passage(
  0,
  [
    [427, 293],
    [434, 286],
    [440, 287],
    [439, 293],
  ],
  5.8,
)
g.pin(
  -6,
  442,
  316,
  'izumi',
  'view',
  '泉之广场',
  'Izumi no Hiroba',
  '泉の広場',
  'Whity 梅田东端的会合处。中央的 Water Tree 用镜面枝叶和灯光表现水波。',
  'At the east end of Whity, light reflected in metal leaves creates the rippling Water Tree.',
)
g.pin(
  -6,
  471,
  275,
  'nomoka',
  'mall',
  'NOMOKA 餐饮街',
  'NOMOKA Dining Street',
  'NOMOKA',
  '从泉之广场拐进新御堂筋下方，便是两侧小店相连的餐饮街。',
  'A short restaurant street beneath Shin-Midosuji, just around the corner from Izumi no Hiroba.',
)

// The underground depachika spans the north block of Twin Towers South.
// Snack Park is on the much narrower southern tongue of the B1 plan.
g.floor(-6, 20, 183, 158, 240, 'gallery')
g.floor(-6, 119, 240, 161, 324, 'gallery')
g.passage(
  -6,
  [
    [-3, 190],
    [16, 190],
    [32, 192],
  ],
  9,
  'subway',
)
g.passage(
  -6,
  [
    [145, 184],
    [115, 181],
    [70, 180],
    [41, 180],
    [14, 188],
  ],
  9,
  'subway',
)
g.passage(
  -6,
  [
    [150, 315],
    [119, 318],
    [99, 304],
    [30, 307],
  ],
  8,
  'subway',
)
g.lane(-6, 27, 192, 142, 192, 22)
g.lane(-6, 41, 235, 145, 235, 16)
g.lane(-6, 136, 205, 136, 269, 10)
export const foodStands: Point[] = []
for (const x of [34, 54, 74, 94, 114])
  for (const z of [202, 216, 229]) {
    if (x === 74 && z === 216) continue
    g.block(-6, x, z, 13, 4.5)
    foodStands.push([x, z])
  }
// Connect B1 to the public pavement at the south end of the main store.
g.passage(
  -6,
  [
    [151, 240],
    [159, 238],
    [164, 225],
  ],
  9,
  'subway',
)
g.passage(
  0,
  [
    [146, 218.5],
    [161, 231],
    [172, 245],
    [183, 192],
  ],
  6,
)
g.stairs(-6, 153, 227.4, 146, 218.5, 1.68)
g.passage(
  0,
  [
    [160.34, 344.4],
    [162, 347.1],
  ],
  6.17,
)
g.stairs(-6, 149.6, 327, 160.34, 344.4, 2.73, true)
g.passage(
  -6,
  [
    [141, 320],
    [149.6, 327],
    [160.34, 344.4],
  ],
  8,
  'subway',
)
g.passage(
  0,
  [
    [151, 341],
    [162, 342],
    [174, 335],
    [192, 321],
  ],
  7,
)

// The ring of seats stops feet, not the view over the back of the seat.
underground.fixtures.push({ ...footprint(-6, diamorCircle(1.218, 32)), height: 0.49 })
g.block(-6, diamor.x, diamor.z, 0.789, 0.789, 0, 3.96)
// The six black discs in the operator plan surround the lamp. The
// drawing is north-up; the station axes are rotated by the OSM transform.
export const piazzaYaw = Math.PI / 6 - Math.atan2(0.523, 0.853)
export const diamorColumns: Point[] = Array.from({ length: 6 }, (_, i) => {
  const a = piazzaYaw + (i * Math.PI) / 3
  return [diamor.x + 8.85 * Math.sin(a), diamor.z + 8.85 * Math.cos(a)]
})
for (const [x, z] of diamorColumns) g.block(-6, x, z, 1.268, 1.268, 0, 4.13)

g.passage(
  -6,
  [
    [-114, 135],
    [-94, 135],
    [-93, 191],
    [-34, 193],
    [-3, 190],
  ],
  9.8,
  'subway',
)
g.passage(
  -6,
  [
    [-115, 40],
    [-103, 154],
    [-121, 189],
  ],
  8,
  'subway',
)
g.passage(
  -6,
  [
    [135, -66],
    [137, -88],
    [120, -97],
    [-3, -97],
    [-4, -131],
  ],
  9,
  'subway',
)
g.passage(
  -6,
  [
    [-14, -72],
    [3, -72],
    [137, -69],
  ],
  13,
  'subway',
)
g.passage(
  -6,
  [
    [0, -121],
    [-3, -74],
  ],
  9,
  'subway',
)
g.stairs(-6, -18.65, -62.1, -18.65, -73.7, 1.78, true)
g.stairs(-6, 11.1, -62.1, 11.1, -73.7, 1.77, true)
g.passage(
  -6,
  [
    [-18, -59],
    [-18, -80],
  ],
  10,
  'subway',
)
g.passage(
  -6,
  [
    [10, -59],
    [10, -81],
  ],
  10,
  'subway',
)
