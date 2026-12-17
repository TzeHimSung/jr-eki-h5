import * as T from 'three'
import { canvas, glow, label, steel } from '../../core/art.ts'
import { Shop, downlight, plaque, print, pi, side } from './interiorArt.ts'
import { eastPavement } from './diamorLayout.ts'
import type { Point } from '../../core/world.ts'
import { lockerBay } from './northServices.ts'
import { lockerRun, serviceColumns, rearPier, westReturn } from './diamorWestLayout.ts'
import { tactile } from './metroTactile.ts'

const outbound = print(946, 188, (c, w, h) => {
  c.fillStyle = '#3b3531'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#f8cb50'
  c.fillRect(0, 0, 267, h)
  label(c, 'D-31', 134, 72, 89, '#302a25', 700, 'center', 229)
  label(c, '出口　Exit', 134, 147, 37, '#342e28', 640, 'center')
  label(c, '↑', 331, 92, 97, '#ffefcd', 660, 'center')
  c.fillStyle = '#115b89'
  c.fillRect(395, 36, 112, 119)
  label(c, 'U3', 451, 96, 68, '#fafbfe', 750, 'center', 98)
  label(c, '大阪（伊丹）空港バス', 719, 57, 41, '#fdf6ec', 670, 'center', 387)
  label(c, '大阪マルビル', 718, 102, 31, '#f8eada', 640, 'center')
  label(c, 'Osaka Marubiru / Itami Airport', 718, 146, 23, '#ebd9af', 520, 'center', 386)
})
const inward = plaque('円形広場', 'Circular Plaza   /   JR Osaka', '#35302c', '#f7efde', 744, 151)
export function westBranch(g: T.Group) {
  const b = new Shop(g)
  const q = b.at({ x: -16.324, z: 259.17, yaw: side })
  q.block(0, 3.09, 0, 3.979, 0.836, 0.184, 0x514c46, steel)
  q.stamp(outbound, 0, 3.086, 0.097, 3.924, 0.773)
  q.stamp(inward, 0, 3.086, -0.097, 3.818, 0.757, pi)
  q.block(0, 2.655, 0, 3.942, 0.028, 0.118, 0xfff0cc, glow)
  for (const k of [-1, 1]) q.block(k * 1.635, 3.884, 0, 0.046, 0.839, 0.046, 0x888279, steel)
  const line = (x: number) => 259.07 + (x + 22) * 0.378
  tactile(b, -34.441, 255.014, -31.625, line(-31.625))
  tactile(b, -31.625, line(-31.625), -22, 259.07)
  tactile(b, -22, 259.07, -13.869, 259.07)
  for (const x of [-33.99, -31.377, -28.41, -25.47, -22.053, -18.679]) {
    const z = x < -31.625 ? 255.201 : x < -22 ? line(x) : 259.07
    for (const k of [-1, 1]) downlight(b, x, 4.273, z + k * 1.007, 0.182)
  }
  const north: Point[] = [
    [-2.759, 234.798],
    [-2.759, 237.257],
    [-11.16, 238.62],
    [-20.483, 241.353],
    [-23.508, 241.286],
    [-24.082, 240.378],
    [-23.666, 239.957],
  ]
  const south: Point[] = [[-13.869, 259.07], [-9.431, 259.07], eastPavement(9.031, -2.165)]
  for (const path of [north, south]) {
    for (let i = 1; i < path.length; i++) tactile(b, ...path[i - 1], ...path[i], 0.008)
    for (const [x, z] of path.slice(1, -1)) {
      b.block(x, 0.052, z, 0.456, 0.015, 0.456, 0xe3af3a)
      for (let j = -2; j <= 2; j++)
        for (let k = -2; k <= 2; k++) b.round(x + j * 0.078, 0.061, z + k * 0.078, 0.044, 0.013, 0xfad571)
    }
  }
  closeReturns(b)
  amenities(b)
  luggage(b.at(lockerRun))
  b.compile()
}

function luggage(b: Shop) {
  for (let i = 0; i < 3; i++)
    lockerBay(b.at({ x: (i - 1) * 1.68, z: -0.354, yaw: 0 }), 1.675, i, 'コインロッカー', i === 1)
  b.block(0, 3.166, -0.366, 5.158, 1.686, 0.738, 0xe1d6be)
  b.block(0, 2.719, 0.009, 4.834, 0.526, 0.049, 0x224459, steel)
  b.stamp(
    plaque('pikuraku PORTER', '手荷物預かり　/　Baggage', '#224459', '#fffef6', 668, 121),
    0,
    2.724,
    0.041,
    2.823,
    0.48,
  )
  b.block(0, 2.361, -0.006, 4.974, 0.033, 0.132, 0xe0f1ff, glow)
  for (const k of [-1, 1]) {
    b.block(k * 2.551, 1.73, -0.343, 0.102, 3.453, 0.726, 0x90928d, steel)
    b.block(k * 2.204, 2.714, 0.037, 0.249, 0.272, 0.018, 0xf4f4ec)
    b.block(k * 2.204, 2.722, 0.054, 0.147, 0.158, 0.015, 0x225572)
    b.block(k * 2.204, 2.812, 0.051, 0.058, 0.028, 0.015, 0x225572)
  }
}
const wave = new T.MeshStandardMaterial({
  metalness: 0.405,
  roughness: 0.258,
  map: canvas(512, 512, (c) => {
    c.fillStyle = '#9d968a'
    c.fillRect(0, 0, 512, 512)
    for (let i = -56; i < 576; i += 4) {
      const l = Math.sin(i * 0.17) * 0.5 + Math.cos(i * 0.054) * 0.35
      c.beginPath()
      for (let j = 0; j <= 128; j++)
        c.lineTo(4 * j, i + 25 * Math.sin(0.076 * j + 0.014 * i) + 7 * Math.cos(0.173 * j - 0.035 * i))
      c.lineWidth = 4.8
      c.strokeStyle =
        l > 0 ? 'rgba(255,246,209,' + (0.235 + l * 0.652) + ')' : 'rgba(62,79,91,' + (0.356 - l * 0.343) + ')'
      c.stroke()
    }
  }),
})
const amenityLogo = print(845, 156, (c, w, h) => {
  c.fillStyle = '#403631'
  c.fillRect(0, 0, w, h)
  label(c, 'トイレ', 439, 51, 54, '#fffdf6', 650, 'center')
  label(c, 'Restrooms', 439, 116, 32, '#f2c797', 560, 'center')
  for (const [x, color, dress] of [
    [98, '#a5d7ea', false],
    [206, '#f8b6aa', true],
  ] as const) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, 34, 13, 0, 2 * pi)
    c.fill()
    c.fillRect(x - 16, 53, 32, 43)
    for (const k of [-1, 1]) {
      c.fillRect(x + k * 8 - 5, 93, 10, 40)
      c.fillRect(x + k * 23 - 4, 54, 8, 38)
    }
    if (dress) {
      c.beginPath()
      c.moveTo(x, 39)
      c.lineTo(x - 27, 104)
      c.lineTo(x + 27, 104)
      c.fill()
    }
  }
  c.strokeStyle = '#fffbe8'
  c.lineWidth = 7
  c.beginPath()
  c.arc(673, 96, 34, 0.16 * pi, pi * 1.455)
  c.stroke()
  c.fillStyle = '#fffbe8'
  c.beginPath()
  c.arc(676, 32, 12, 0, pi * 2)
  c.fill()
  c.beginPath()
  c.moveTo(674, 48)
  c.lineTo(685, 87)
  c.lineTo(714, 87)
  c.lineTo(733, 118)
  c.stroke()
})
function amenities(b: Shop) {
  const white = 0xeae4d6,
    bronze = 0xa48259
  const x = -37.211
  // A rippled metal ceiling runs up to the signed, private thresholds.
  b.block(x, 3.526, 250.219, 7.104, 0.144, 4.792, white)
  b.block(x, 3.439, 250.194, 4.279, 0.032, 4.688, 0xe4dfd2, wave)
  for (const col of serviceColumns) {
    b.block(col, 1.916, 252.034, 1.753, 3.824, 1.106, 0xe2d8c6)
    b.block(col, 0.085, 252.034, 1.759, 0.164, 1.111, bronze, steel)
    for (let j = 0; j < 8; j++) b.block(col, 0.39 + j * 0.438, 252.589, 1.694, 0.007, 0.012, 0xb7b1a6)
  }
  b.block(x, 3.529, 252.283, 7.101, 1.284, 0.651, white)
  b.block(x, 2.918, 252.55, 3.581, 0.652, 0.173, 0x473c34)
  b.stamp(amenityLogo, x, 2.918, 252.644, 3.511, 0.636)
  b.block(x, 2.548, 252.55, 3.455, 0.031, 0.132, 0xfff7d5, glow)
  for (const k of [-1, 1]) {
    const wallX = k < 0 ? -40.22 : -34.124
    b.block(
      wallX,
      1.729,
      k < 0 ? 250.038 : 249.461,
      k < 0 ? 1.23 : 0.919,
      3.422,
      k < 0 ? 2.972 : 3.117,
      0xd4b99b,
    )
    const a = k < 0 ? -39.586 : -34.595
    const z = k < 0 ? 250.024 : 249.459
    const wall = b.at({ x: a, z, yaw: -k * side })
    wall.block(0, 1.41, 0, 1.892, 2.804, 0.043, 0x654d3b, steel)
    wall.block(0, 1.395, 0.026, 1.779, 2.707, 0.035, white)
    wall.block(0.746, 1.191, 0.069, 0.044, 0.69, 0.084, bronze, steel)
    wall.stamp(
      k > 0
        ? plaque('授乳室', 'Baby Care Room', '#694d3a', '#fbf6ec', 461, 114)
        : plaque('バリアフリートイレ', 'Accessible Restroom', '#614733', '#fff8e8', 576, 113),
      0,
      1.828,
      0.049,
      1.521,
      0.323,
    )
    wall.block(0.213, 2.321, 0.067, 0.683, 0.041, 0.031, 0xffecd4, glow)
  }
  for (const k of [-1, 1]) {
    const door = x + k * 1.207
    b.block(door, 1.473, 248.007, 1.342, 2.878, 0.089, 0x796458, steel)
    b.block(door, 1.449, 248.068, 1.204, 2.81, 0.067, k > 0 ? 0x987271 : 0x626f74)
    for (let i = -5; i <= 5; i++) b.block(door + i * 0.096, 1.433, 248.113, 0.024, 2.701, 0.022, 0xdecab2)
    const plate =
      k === 1 ? plaque('女性', 'Women', '#984541', '#fffdf6') : plaque('男性', 'Men', '#375b76', '#fffdf2')
    b.stamp(plate, door, 1.849, 248.143, 1.106, 0.342)
    b.block(door - k * 0.476, 1.185, 248.133, 0.042, 0.575, 0.06, white, steel)
  }
  for (let i = 0; i < 38; i++) {
    const z = 248.202 + i * 0.107
    const a = 0.414 * Math.cos(i * 0.286),
      A = 0.414 * Math.cos((i + 1) * 0.286)
    b.pipe(x + a, 3.12, z, x + A, 3.12, z + 0.107, 0.079, bronze, steel)
    b.pipe(x + a, 3.074, z, x + A, 3.074, z + 0.107, 0.034, 0xffe9bc, glow)
    if (i % 9 === 0) b.pipe(x + a, 3.155, z, x + a, 3.452, z, 0.015, bronze, steel)
  }
  for (const u of [-1.687, 1.687]) for (const z of [249.224, 251.226]) downlight(b, x + u, 3.397, z, 0.144)
}

function closeReturns(b: Shop) {
  const beam = rearPier
  b.block(beam.x, 2.137, beam.z, beam.width, 4.279, beam.depth, 0xd1c9b7)
  for (const s of [-1, 1]) {
    b.block(beam.x, 0.122, beam.z + (s * beam.depth) / 2, beam.width, 0.237, 0.061, 0x6c675b, steel)
    for (const k of [-1, 1])
      b.block(
        beam.x + k * (beam.width / 2 - 0.053),
        2.112,
        beam.z + (s * beam.depth) / 2,
        0.072,
        4.152,
        0.052,
        0x999181,
        steel,
      )
  }
  const [[x, z], [X, Z]] = westReturn
  const f = b.at({ x: (x + X) / 2, z: (z + Z) / 2, yaw: pi + Math.atan2(z - Z, X - x) })
  const length = Math.hypot(x - X, z - Z)
  f.block(0, 2.137, 0, length + 0.068, 4.291, 0.124, 0xd7cdbb)
  const width = length / 8
  for (let i = 0; i < 8; i++) {
    const c = width * (i - 3.5)
    f.block(c, 1.911, 0.058, width - 0.012, 3.612, 0.047, 0xd9cebc)
    if (i === 4 || i === 5) {
      f.block(c, 1.297, 0.084, width - 0.048, 2.458, 0.038, 0x8c8275, steel)
      f.block(c, 1.297, 0.106, width - 0.081, 2.427, 0.036, 0xc9bea8)
      f.block(
        c + (i === 4 ? 1 : -1) * (width / 2 - 0.127),
        1.046,
        0.143,
        0.059,
        0.294,
        0.041,
        0x665e58,
        steel,
      )
    }
    if (i % 2) downlight(f, c, 4.272, 0.843, 0.157)
  }
  f.block(0, 0.086, 0.087, length, 0.154, 0.101, 0x4c4844, steel)
  f.block(0, 3.821, 0.069, length, 0.124, 0.147, 0xb19363, steel)
  f.block(0, 3.754, 0.076, length, 0.021, 0.079, 0xfff3e0, glow)
  f.stamp(
    plaque('関係者以外立入禁止', 'Staff Only', '#503c35', '#f8e6db', 432, 129),
    width * 0.5,
    1.687,
    0.128,
    0.611,
    0.187,
  )
}
