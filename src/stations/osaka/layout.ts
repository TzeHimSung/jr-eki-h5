import {
  type Area,
  type Pos,
  type Rect,
  type Ramp,
  type Lane,
  type Point,
  type Spawn,
} from '../../core/world.ts'
import { tracks } from './rail.ts'
import { northFixtures } from './northFixtures.ts'

// Metres relative to Osaka's roof. +X = Kyoto, +Z = the South Gate.
export const levels = [-12, -6, 0, 3, 6, 12, 18]
export const floorNames = ['B2', 'B1', '1F', 'M2', '2F', '3F', '5F']
export const start: Spawn = { x: 0, y: 6, z: -95, yaw: Math.PI }
export const tokiPlaza: Spawn = { x: 0, y: 18, z: 17, yaw: 0.035 }
export const areas: Area[] = []
export const obstacles: Rect[] = []
export const fixtures: Rect[] = [...northFixtures]
export const ramps: Ramp[] = []
export const lanes: Lane[] = []
export const gates: {
  x: number
  y: number
  z: number
  name: string
  en: string
  sign: number
  min: number
  max: number
  south: boolean
}[] = []
export const platformCenters = tracks
  .filter((t) => t.number % 2 === 1)
  .map((t) => ({
    y: t.y,
    axis: t.axis,
    x: t.axis === 'x' ? t.x : t.x - 6,
    z: t.axis === 'x' ? t.z - 6 : t.z,
    length: t.halfLength,
    number: t.number,
  }))
function area(y: number, x0: number, z0: number, x1: number, z1: number, style = 'deck', paid = false) {
  areas.push({ x0, z0, x1, z1, y, style, paid })
}
function path(y: number, points: Point[], width: number, style = 'sidewalk') {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1],
      [c, d] = points[i],
      s = (width * 0.5) / Math.hypot(c - a, d - b)
    const x = (c - a) * s,
      z = (d - b) * s
    const ring: Point[] = [
      [a - x - z, b - z + x],
      [a - x + z, b - z - x],
      [c + x + z, d + z - x],
      [c + x - z, d + z + x],
    ]
    areas.push({
      ring,
      y,
      style,
      x0: Math.min(...ring.map((p) => p[0])),
      x1: Math.max(...ring.map((p) => p[0])),
      z0: Math.min(...ring.map((p) => p[1])),
      z1: Math.max(...ring.map((p) => p[1])),
    })
  }
}
function shop(y: number, x0: number, z0: number, x1: number, z1: number) {
  obstacles.push({ y, x0, z0, x1, z1 })
}
function fixture(y: number, x: number, z: number, w: number, d: number) {
  fixtures.push({ y, x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 })
}
function ramp(y: number, x: number, z: number, X: number, Z: number, w = 4, h = 6, moving = w >= 3) {
  const length = Math.hypot(X - x, Z - z)
  ramps.push({
    from: { x, y, z },
    to: { x: X, y: y + h, z: Z },
    w,
    length,
    dx: (X - x) / length,
    dz: (Z - z) / length,
    moving,
  })
}
// The solid line between concourses is broken only by the lanes between readers.
function gate(
  y: number,
  x: number,
  z: number,
  name: string,
  en: string,
  sign: number,
  min = -46,
  max = 46,
  south = false,
) {
  gates.push({ x, y, z, name, en, sign, min, max, south })
  const position = south ? 0 : z
  function part(mid: number, w: number, d: number) {
    if (south) fixture(y, x - mid, z, d, w)
    else fixture(y, x, mid, w, d)
  }
  for (let i = -4; i <= 4; i++) part(position + i * 1.62, 1.64, 0.32)
  for (const [a, b] of [
    [min, position - 6.48],
    [position + 6.48, max],
  ])
    part((a + b) / 2, 0.4, b - a)
}
area(18, -18.5, -41.5, 18.5, 41.5, 'plaza')
area(12, -12, -66, 6, 62, 'bridge')
area(12, 6, -46, 34, 46, 'bridge', true)
gate(12, 6, 1, '連絡橋口', 'Bridge Gate', -1)
ramp(12, 0, -54, 0, -42)
area(18, -4, -42, 4, -41.5, 'plaza')
ramp(12, -6, 54, -6, 42, 3.4)
area(18, -9.4, 41.5, -2.6, 42, 'plaza')
ramp(6, 0, -78, 0, -66)
ramp(6, 0, 74, 0, 62)
export const clocks = [
  { x: 4, z: -21, gold: true },
  { x: -4, z: 21, gold: false },
]
for (const c of clocks) fixture(18, c.x, c.z, 3.5, 3.5)
for (const x of [-16.4, 16.4]) for (const z of [-30, -8, 7, 30]) fixture(18, x, z, 2, 4)
fixture(18, 13.7, 17, 6, 10)
lanes.push(
  [18, -9, -37, -9, 36, 10],
  [18, 1, 36, 1, -37, 12],
  [18, 8, -36, 8, 36, 8],
  [12, -6, -47, -6, 48, 20],
)

// North Gate / South Gate and the elevated public galleries.
area(6, -120, -104, 122, -78, 'mall')
area(6, -120, -78, -5, -52, 'mall')
area(6, 5, -78, 122, -52, 'mall')
area(6, -65, 74, 52, 104, 'mall')
area(6, -65, 60, -5, 74, 'mall')
area(6, 5, 60, 52, 74, 'mall')
ramp(0, -13, -64, -13, -76)
ramp(0, 14, 62, 14, 74)
shop(6, -119, -103, -38, -97)
shop(6, -119, -62, -23, -52)
shop(6, 19, -62, 121, -52)
shop(6, 24, -104, 58, -98)
shop(6, 86, -104, 121, -98)
shop(6, -65, 97, 52, 104)
area(6, -10, -144, 10, -104)
area(6, -23, -273, 46, -144, 'mall')
area(6, -6, -296, 12, -273)
area(6, -19, -366, 67, -296, 'mall')
area(6, 36, -424, 97, -366, 'mall')
path(
  6,
  [
    [14, -315],
    [51, -391],
    [91, -472],
  ],
  32,
  'gallery',
)
shop(6, -23, -273, -14, -152)
shop(6, 34, -273, 46, -152)
shop(6, -19, -366, -10, -296)
shop(6, 53, -366, 67, -296)
area(6, 62, -139, 80, -104)
area(6, 55, -139, 62, -128)
area(6, 59, -200, 197, -139, 'mall')
shop(6, 59, -200, 197, -190)
shop(6, 188, -190, 197, -139)
area(6, 122, -88, 279, -78)
area(6, 279, -159, 338, -48, 'mall')
shop(6, 279, -159, 338, -150)
shop(6, 329, -150, 338, -48)
area(6, -198, -87, -120, -74)
area(6, -235, -98, -198, -58, 'mall')
shop(6, -235, -98, -225, -58)
ramp(0, 298, -36, 298, -48)
ramp(0, -147, -62, -147, -74)
ramp(0, -27, -116, -27, -104)
fixture(6, 102, -89, 3, 3)
lanes.push(
  [6, -103, -88, 278, -88, 44],
  [6, -3, -255, -3, -89, 28],
  [6, 70, -178, 70, -79, 12],
  [6, 3, -359, 3, -257, 10],
  [6, -53, 87, 45, 87, 12],
  [6, -218, -80, -80, -80, 12],
  [6, 311, -146, 311, -55, 10],
)

// Continuous public hall around three separate paid concourses.
lanes.push(
  [6, -17, -83, 17, -83, 9],
  [6, -23, -91, 16, -91, 7],
  [6, 6, -217, 6, -114, 13],
  [6, 16, -250, 16, -156, 11],
  [6, -10, -234, -10, -164, 10],
  [12, 10, -40, 10, 42, 13],
  [12, 27, -36, 27, 38, 9],
)
area(0, -160, -64, 103, -46, 'hall')
area(0, -160, 46, 103, 62, 'hall')
area(0, -160, -46, -116, 46, 'hall')
area(0, -116, -46, -80, 46, 'paid', true)
area(0, -80, -46, -59, 46, 'hall')
area(0, -59, -46, -24, 46, 'paid', true)
area(0, -24, -46, 10, 46, 'hall')
area(0, 10, -46, 62, 46, 'paid', true)
area(0, 62, -46, 103, 46, 'hall')
gate(0, 10, 1, '中央口', 'Central Gate', -1)
gate(0, 62, -9, '御堂筋口', 'Midosuji Gate', 1)
gate(0, -59, 17, '桜橋口', 'Sakurabashi Gate', -1)
gate(0, -116, -5, '西口', 'West Gate', -1)
gate(0, -24, 0, 'エキマルシェ大阪口', 'Eki Marche Osaka Gate', 1)
gate(0, 36, 46, '南口', 'South Gate', 1, -26, 26, true)
for (const [x0, x1] of [
  [-116, -80],
  [-59, -24],
  [10, 62],
]) {
  for (const z of [-46, 46]) {
    if (x0 === 10 && z === 46) continue
    if (x0 === -116 && z === -46) {
      fixture(0, -112, -46, 8, 0.33)
      fixture(0, -90, -46, 20, 0.33)
    } else fixture(0, (x0 + x1) / 2, z, x1 - x0, 0.33)
  }
}
fixture(0, -80, 0, 0.33, 92)
for (const [x, z] of [
  [-37.6, -77],
  [-31.4, -77],
  [-25.2, -77],
  [-14, -320],
])
  fixture(0, x, z, 0.72, 0.72)
shop(0, -23, -45, -14, -11)
shop(0, -23, 8, -14, 44)
shop(0, 92, -44, 103, -20)
shop(0, 92, 8, 103, 28)
shop(0, -159, 7, -144, 43)
for (const z of [-38, -25, -12, 14, 27, 40])
  for (const x of [-10, 5, 69, 88, -71, -125]) fixture(0, x, z, 1, 1)
lanes.push(
  [0, 1, -62, 1, 61, 24],
  [0, -6, -60, -6, 60, 16],
  [0, 77, -60, 77, 58, 18],
  [0, -66, -60, -66, 61, 14],
  [0, -130, -60, -130, 60, 14],
  [0, -136, 53, 96, 53, 20],
  [0, -112, -55, 92, -55, 18],
)
area(0, -58, 62, 39, 110, 'mall')
shop(0, -57, 101, 39, 110)
area(0, -214, 54, -160, 120, 'mall')
shop(0, -214, 110, -160, 120)
shop(0, -214, 54, -207, 110)
area(0, -252, -119, -151, -54, 'square')
area(0, -265, -347, -77, -119, 'park')
area(0, -151, -229, -21, -105, 'square')
area(0, -41, -105, -20, -64, 'deck')
area(0, -166, -119, -145, -62, 'deck')
ramp(-6, -84, -128, -84, -116)
area(0, 103, -16, 278, -4, 'cross')
area(0, 103, 32, 278, 44, 'cross')
area(0, 193, -51, 217, 53, 'hall')
area(0, 278, -47, 314, 44, 'hall')
area(0, 217, -3, 278, 32, 'mall')
shop(0, 219, 26, 276, 32)
shop(0, 219, -3, 276, 3)
lanes.push(
  [0, -179, -327, -179, -135, 16],
  [0, -50, -213, -50, -113, 10],
  [0, 297, -39, 297, 36, 14],
  [0, 103, -10, 292, -10, 18],
  [0, -201, 70, -166, 70, 6],
  [0, 239, 15, 292, 15, 8],
)
for (const x of [-210, -176, -135, -100]) for (const z of [-172, -275]) fixture(0, x, z, 4, 0.8)
for (const x of [-45, 22]) fixture(0, x, 88, 2, 2)
fixture(0, -151, -164, 24, 6)

// Transfer corridors below Umeda. Keep the West Gate link separate from the Hankyu subway.
area(-6, -16, 74, 10, 239, 'underground')
ramp(-6, -3, 74, -3, 62)
area(-6, 10, 125, 185, 156, 'underground')
area(-6, 167, 40, 203, 125, 'underground')
area(-6, 170, -50, 202, 40, 'underground')
area(-6, 202, -44, 295, -24, 'underground')
area(-6, 203, 89, 322, 112, 'underground')
area(-6, 141, 156, 165, 285, 'underground')
area(-6, -32, 239, 31, 285, 'underground')
area(-6, -115, 256, -32, 274, 'underground')
area(-6, -115, 100, -91, 256, 'underground')
area(-6, -215, 96, -91, 118, 'underground')
area(-6, -91, 145, -16, 162, 'underground')
ramp(-6, 186, 52, 186, 40)
ramp(-6, -181, 101, -181, 89)
ramp(-6, 285, -25, 285, -13)
shop(-6, 13, 126, 132, 132)
shop(-6, 13, 150, 132, 156)
shop(-6, -32, 240, -26, 254)
shop(-6, 24, 241, 31, 283)
for (const x of [-12, 12]) for (const z of [250, 274]) fixture(-6, x, z, 1, 1)
lanes.push(
  [-6, 0, 82, 0, 275, 25],
  [-6, 3, 140, 180, 140, 22],
  [-6, 188, -40, 188, 112, 22],
  [-6, -108, 264, 5, 264, 12],
)
area(-6, -97, -211, -51, -108, 'underground')
area(-6, -172, -211, -97, -108, 'paid', true)
gate(-6, -97, -155, 'うめきた地下口', 'Umekita Gate', 1, -211, -108)
area(-12, -114, -148, -97, -43, 'paid', true)
ramp(-12, -104, -67, -104, -43, 3.7, 12)
ramp(-12, -104, -123, -104, -135)
lanes.push([-6, -123, -200, -123, -113, 12], [-12, -103, -109, -103, -71, 6])

// Stair openings follow the platform centre lines. The central flights have an M2 landing.
for (const { axis, x, z, y, length } of platformCenters) {
  if (axis === 'x') {
    area(y, -length, z - 4.4, length, z + 4.4, 'platform', true)
    ramp(0, -93, z, -105, z, 1.36)
    ramp(0, -38, z, -50, z, 1.36)
    ramp(0, 15, z, 21, z, 1.36, 3)
    area(3, 21, z - 1.55, 25, z + 1.55, 'paid', true)
    ramp(3, 25, z, 31, z, 1.36, 3)
    ramp(6, 46, z, 34, z, 1.36)
    for (const x of [-130, -74, -14, 70, 120]) fixture(y, x, z, 4.6, 0.95)
    for (const d of [-2.42, 2.42]) lanes.push([y, -132, z + d, 133, z + d, 16])
  } else {
    area(y, x - 4.4, z - length, x + 4.4, z + length, 'platform', true)
    ramp(y, x, -126, x, -138, 1.5)
    ramp(y, x, -188, x, -176, 1.5)
    for (const Z of [-235, -157, -80]) fixture(y, x, Z, 0.95, 4.6)
    for (const d of [-2.42, 2.42]) lanes.push([y, x + d, -264, x + d, -52, 14])
  }
}

// Anchor the different local networks to their signed pedestrian approaches.
path(
  0,
  [
    [-200, -98],
    [-301, -83],
    [-390, 20],
    [-422, 110],
  ],
  7,
)
path(
  0,
  [
    [-142, 57],
    [-142, 131],
    [-95, 159],
    [-98, 273],
    [-85, 383],
  ],
  8,
)
path(
  0,
  [
    [20, 93],
    [54, 132],
    [174, 194],
    [245, 206],
    [308, 168],
  ],
  8,
)
path(
  0,
  [
    [88, -50],
    [127, -94],
    [181, -121],
    [272, -108],
    [299, -42],
  ],
  8,
)
path(
  0,
  [
    [-38, -188],
    [-38, -265],
    [-4, -333],
    [16, -412],
  ],
  7,
)
path(
  0,
  [
    [-100, -300],
    [-100, -398],
    [0, -419],
  ],
  7,
)
path(
  0,
  [
    [302, 38],
    [300, 87],
    [330, 161],
    [426, 195],
  ],
  7,
)
path(
  0,
  [
    [177, -9],
    [179, -73],
    [217, -118],
  ],
  7,
)
path(
  -6,
  [
    [188, 98],
    [252, 144],
    [253, 202],
    [214, 251],
    [160, 263],
    [17, 267],
  ],
  12,
  'subway',
)
path(
  -6,
  [
    [-99, 262],
    [-86, 322],
    [-68, 431],
  ],
  12,
  'subway',
)
path(
  -6,
  [
    [191, -42],
    [174, -91],
    [129, -121],
    [4, -120],
    [-75, -121],
  ],
  10,
  'subway',
)
path(
  6,
  [
    [46, 85],
    [59, 85],
    [59, 117],
    [73, 118],
  ],
  7,
  'footbridge',
)
path(
  6,
  [
    [-59, 86],
    [-70, 86],
    [-70, 113],
  ],
  6,
  'footbridge',
)
path(
  6,
  [
    [70, -130],
    [55, -143],
    [55, -208],
    [84, -215],
    [145, -218],
    [195, -197],
  ],
  6,
  'footbridge',
)
path(
  6,
  [
    [-177, -81],
    [-177, -69],
  ],
  5,
  'footbridge',
)
path(
  6,
  [
    [164, 318],
    [147, 355],
    [131, 418],
  ],
  5,
  'footbridge',
)

// Free-standing utilities reserve their own collision and navigation space.
export const equipment: { x: number; y: number; z: number; sign: number; locker: boolean }[] = []
export const islands: Pos[] = []
for (const [y, x, z] of [
  [6, 10, -184],
  [6, 10, -229],
  [6, 10, -259],
  [6, 33, -333],
  [6, -6, -329],
  [6, 106, -157],
  [6, 161, -170],
  [0, -195, 79],
  [0, -172, 79],
  [0, 227, 7],
  [0, 258, 22],
  [0, -33, 84],
]) {
  fixture(y, x, z, 3, 6)
  islands.push({ x, y, z })
}
for (const [x, y, z, sign] of [
  [-13.2, 0, -20, 1],
  [9.25, 0, -24, -1],
  [9.25, 0, 25, -1],
  [-122, 0, -23, -1],
  [63, 0, 20, 1],
  [-58, 6, -96, 1],
  [28, 6, -97, -1],
  [-23, 6, -73, 1],
  [-12.6, 6, -182, 1],
  [31, 6, -201, -1],
  [-96, -6, -183, 1],
  [-96, -6, -134, 1],
  [-113, -12, -95, 1],
  [9, -6, 104, -1],
  [199, -6, 72, -1],
  [216, 0, -20, -1],
]) {
  for (const locker of [false, true]) {
    const Z = z + (locker ? 2 : 0)
    equipment.push({ x, y, z: Z, sign, locker })
    fixture(y, x, Z, 0.94, locker ? 2.54 : 1.1)
  }
}
for (const { x, y, z, axis } of platformCenters) {
  const X = axis === 'x' ? x + 56 : x,
    Z = axis === 'x' ? z : z + 52
  equipment.push({ x: X, y, z: Z, sign: 1, locker: false })
  fixture(y, X, Z, 0.94, 1.1)
}
