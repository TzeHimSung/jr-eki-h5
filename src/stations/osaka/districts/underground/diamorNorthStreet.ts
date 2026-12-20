import * as T from 'three'
import { contact, glow, steel } from '../../../../core/art.ts'
import type { Point } from '../../../../core/world.ts'
import { d23, d24, d27, exhausts, hanshinBeds, northSill } from './diamorNorthLayout.ts'
import { Shop, wood } from '../interiors/interiorArt.ts'
import { fitPavers } from '../west/marubiruStreet.ts'
import { tactile } from './metroTactile.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'

const grey = 0x999993,
  pewter = 0x545557
function services(b: Shop) {
  for (const q of exhausts) {
    const { width: w, depth: d } = q
    const s = b.at({ ...q, yaw: 0 })
    s.block(0, 0.161, 0, w, 0.323, d, 0x81766d)
    s.block(0, 1.252, 0, w - 0.1, 1.952, d - 0.099, 0x373e42)
    s.block(0, 2.281, 0, w, 0.119, d, 0xc7c3b8)
    for (const k of [-1, 1]) {
      s.block(0, 1.258, k * (d / 2 - 0.058), w - 0.067, 1.872, 0.072, 0x9e9587)
      s.block(0, 0.426, (k * d) / 2, w, 0.014, 0.056, 0xaba390, steel)
      for (let i = 0; i < 22; i++) {
        s.block(
          k * (w / 2 - 0.042),
          0.411 + i * 0.081,
          0,
          0.058,
          0.038,
          d - 0.087,
          0x918979,
          steel,
          0,
          0,
          k * 0.52,
        )
      }
      for (let j = -2; j <= 2; j++) {
        s.block(k * (w / 2 - 0.053), 1.238, (j * (d - 0.154)) / 4, 0.084, 1.952, 0.118, 0xb6a996)
        s.block((j * (w - 0.138)) / 4, 1.238, k * (d / 2 - 0.028), 0.028, 1.86, 0.063, 0xbeb4a0)
      }
    }
  }
  const q = northSill
  b.block(q.x, 0.179, q.z, q.width, 0.36, q.depth, 0x797974)
  b.block(q.x, 0.383, q.z, q.width + 0.021, 0.056, q.depth + 0.009, 0xc6bdb5)
  b.block(-10.365, 0.168, 196.562, 0.809, 0.326, 3.14, 0x837d7b)
}
function plantedSeats(b: Shop) {
  const { mat, trees, lights, lightMat, shrubbery } = greeneryKit(b.parent)
  for (const [i, z] of hanshinBeds.entries()) {
    const q = b.at({ x: 10.823, z, yaw: 0 })
    q.block(0, 0.176, 0, 1.817, 0.349, 4.461, 0x837a6b)
    q.block(0.204, 0.366, 0, 1.212, 0.032, 4.218, 0x514239)
    q.block(-0.642, 0.37, 0, 0.529, 0.07, 4.318, 0x574b43, steel)
    for (let j = -3; j <= 3; j++) q.block(-0.629 + j * 0.078, 0.442, 0, 0.066, 0.083, 4.302, 0xd19b61, wood)
    for (const v of [-1.862, 0, 1.862]) {
      q.block(-0.691, 0.548, v, 0.395, 0.05, 0.046, 0x777773, steel)
      q.block(-0.524, 0.511, v, 0.052, 0.117, 0.044, 0x777773, steel)
    }
    const kind = i % 2 === 0 ? 0 : 3
    q.block(0.235, 0.363, 0, 0.785, 1.047, 0.864, 0xc8b79f, mat, i * 2.35, 0, 0, trees[kind])
    // Midosuji Illumination 2026 (Candlelight Gold) at Hanshin-mae north gateway
    q.block(0.235, 0.363, 0, 0.785, 1.047, 0.864, 0xffd482, lightMat, i * 2.35, 0, 0, lights[kind])
    for (let j = -5; j <= 5; j++) {
      if (!j) continue
      q.block(0.169, 0.363, j * 0.393, 0.623, 0.479, 0.566, 0x9fb176, mat, j * 1.197, 0, 0, shrubbery)
    }
    for (const k of [-1, 1]) {
      q.round(0.125, 0.41, k * 1.221, 0.203, 0.126, pewter, steel)
      q.round(0.125, 0.476, k * 1.221, 0.167, 0.028, 0xffedc8, glow)
    }
    contact(q, 0, 0.014, 0, 2.99, 5.192)
  }
}
function streetLines(b: Shop) {
  const left: Point[] = [
    [-26.482, 187.94],
    [-9.338, 187.94],
    [-10.032, 240.377],
    [-10.712, 243.52],
    [-13.02, 245.76],
    [-24.101, 245.761],
    [-29.089, 243.118],
    [-29.021, 227.156],
  ]
  const right: Point[] = [
    [-2.697, 189.841],
    [11.999, 189.841],
    [11.988, 242.216],
    [1.276, 244.472],
    [-2.941, 241.906],
    [-3.37, 240.429],
  ]
  fitPavers(b, left, [d23, d27])
  fitPavers(b, right, [d24])
  for (const [x, X] of [
    [-9.347, -10.018],
    [-2.695, -3.365],
  ]) {
    const q = b.at({ x, z: 188, yaw: Math.atan2(X - x, 52.356) })
    const k = x < -6 ? 1 : -1
    q.block(-0.053 * k, -0.047, 26.142, 0.151, 0.132, 52.321, grey)
    q.block(0.118 * k, -0.047, 26.142, 0.172, 0.041, 52.321, 0x706d6a)
    for (let j = 0; j < 43; j++) q.block(-0.049 * k, 0.023, 0.318 + j * 1.216, 0.159, 0.012, 0.016, pewter)
    for (let j = 0; j < 5; j++) {
      const z = 4.248 + j * 9.447
      q.block(0.129 * k, -0.021, z, 0.193, 0.064, 0.63, 0x1e2629, steel)
      for (let v = -6; v <= 6; v++)
        q.block(0.129 * k, 0.013, z + v * 0.044, 0.184, 0.029, 0.018, 0x98978f, steel)
    }
  }
  b.block(-6.284, -0.048, 209.439, 0.116, 0.012, 56.827, 0xe4ded0, steel, -0.013)
  for (const k of [-1, 1])
    for (const z of [195.132, 224.247]) {
      for (const m of [-1, 1])
        for (const n of [-1, 1]) {
          b.block(
            -6.005 - (z - 187.5) * 0.013 + k * 1.577 + m * 0.302,
            -0.041,
            z + n * 0.941,
            0.131,
            0.014,
            1.978,
            0xd8d6c9,
            steel,
            n * m * 0.31,
          )
        }
    }
}
function touch(b: Shop) {
  const paths: Point[][] = [
    [
      [-17.895, 189.115],
      [-18.097, 211.597],
      [-18.836, 227.252],
      [-16.297, 231.275],
      [-13.799, 236.016],
      [-14.118, 239.482],
      [-12.491, 240.177],
    ],
    [
      [-18.16, 214.708],
      [-12.241, 214.71],
      [-12.216, 212.852],
    ],
    [
      [-16.299, 231.276],
      [-17.369, 232.558],
    ],
    [
      [7.975, 190.479],
      [7.91, 212.909],
      [7.686, 222.323],
      [7.508, 227.608],
      [5.512, 233.299],
      [0.51, 240.42],
    ],
    [
      [4.22, 213.077],
      [4.203, 214.739],
      [15.594, 214.739],
      [15.69, 213.613],
    ],
    [
      [7.701, 222.327],
      [15.776, 222.895],
    ],
  ]
  for (const path of paths)
    for (let k = 1; k < path.length; k++) tactile(b, ...path[k - 1], ...path[k], 0.012)
  for (const [x, z] of [
    [-18.219, 214.684],
    [-16.287, 231.315],
    [4.235, 214.716],
    [7.864, 214.742],
    [7.691, 222.375],
  ]) {
    b.block(x, 0.054, z, 0.604, 0.018, 0.617, 0xebba37)
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) b.round(x + i * 0.082, 0.065, z + j * 0.082, 0.043, 0.022, 0xffda55)
  }
}
export function diamorNorthPavement(g: T.Group) {
  const b = new Shop(g)
  streetLines(b)
  services(b)
  plantedSeats(b)
  touch(b)
  return b.compile()
}
