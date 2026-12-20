import * as T from 'three'
import { contact, glow, steel } from '../../../../core/art.ts'
import type { Point } from '../../../../core/world.ts'
import { diamond, eastPavement as at, eastRails, eastVents, diamorExits } from './diamorLayout.ts'
import { fitPavers } from '../west/marubiruStreet.ts'
import { plaque, Shop, side } from '../interiors/interiorArt.ts'
import { tactile } from './metroTactile.ts'
import { signalState } from '../../city/traffic.ts'

const zinc = 0xa09d97
function vents(b: Shop) {
  for (const [a, c] of eastVents) {
    const l = c - a,
      v = (a + c) * 0.5,
      count = Math.ceil(l / 1.8)
    b.block(0.512, 0.175, v, 2.395, 0.357, l, 0x827e73)
    b.block(0.512, 1.401, v, 2.275, 2.132, l - 0.148, 0x514b43)
    b.block(0.512, 2.486, v, 2.405, 0.074, l, 0xd0cabb, steel)
    for (const k of [-1, 1]) {
      for (let i = 0; i <= count; i++) {
        const z = a + 0.076 + ((l - 0.152) * i) / count
        b.block(0.512 + k * 1.134, 1.406, z, 0.154, 2.143, 0.148, 0xc6c0b5)
      }
      for (let j = 0; j < 29; j++) {
        const y = 0.421 + j * 0.07
        b.block(0.512 + k * 1.151, y, v, 0.067, 0.029, l - 0.09, 0x8b8176, steel, 0, 0, -0.359 * k)
        b.block(0.512, y, v + k * (l / 2 - 0.066), 2.207, 0.031, 0.066, 0x8b8176, steel, 0, 0.359 * k)
      }
    }
    contact(b, 0.512, 0, v, 3.59, l + 1.06)
  }
}
function junction(root: T.Group, b: Shop) {
  const column = b.at({ x: 2.859, z: -7.353, yaw: 0 })
  column.round(0, 2.674, 0, 0.196, 5.344, 0x869197, steel)
  column.round(0, 0.337, 0, 0.254, 0.642, 0x616b6e, steel)
  for (const y of [0.79, 1.222, 2.55, 3.736, 4.215, 4.786])
    column.round(0, y, 0, 0.225, 0.096, 0x5b6268, steel)
  column.pipe(0, 5.266, 0, 0.391, 5.556, 0, 0.117, zinc, steel)
  column.pipe(0.391, 5.556, 0, 1.966, 5.623, 0, 0.12, zinc, steel)
  column.soft(1.995, 5.607, 0, 0.811, 0.219, 0.347, zinc, steel)
  column.block(1.991, 5.492, 0, 0.634, 0.039, 0.271, 0xffefd3, glow)
  const label = plaque('大阪駅前南', 'Osaka Sta. S.', '#f4f3ed', '#234e71', 629, 189)
  const sign = column.at({ x: -0.779, z: -0.327, yaw: -side + 0.581 })
  sign.block(0, 3.81, 0, 1.619, 0.526, 0.081, 0x878e91, steel)
  sign.stamp(label, 0, 3.812, 0.046, 1.566, 0.486)
  sign.stamp(label, 0, 3.812, -0.046, 1.566, 0.486, Math.PI)
  column.pipe(0, 3.793, 0, -0.826, 3.793, -0.327, 0.077, zinc, steel)
  column.pipe(0, 4.257, 0, 3.021, 4.257, 0, 0.095, 0x58616a, steel)
  column.block(2.114, 4.25, 0.235, 1.573, 0.497, 0.257, 0x1d252e, steel)
  const body = new T.CylinderGeometry(0.162, 0.162, 0.104, 28).rotateX(side)
  const hood = new T.CylinderGeometry(0.184, 0.185, 0.277, 28, 1, true, -side, Math.PI).rotateX(side)
  const lens = new T.CircleGeometry(0.141, 28)
  const lights = ['green', 'amber', 'red'].map((kind, i) => {
    const x = 1.631 + 0.488 * i
    column.block(x, 4.249, 0.387, 1, 1, 1, 0x0f161e, steel, 0, 0, 0, body)
    column.block(x, 4.249, 0.521, 1, 1, 1, 0x1f2525, steel, 0, 0, Math.PI, hood)
    const mat = new T.MeshBasicMaterial({ color: [0x18d7b6, 0xffb33b, 0xff343b][i], toneMapped: false })
    const bulb = new T.Mesh(lens, mat)
    const [u, v] = column.point(x, 0.443)
    bulb.position.set(u, 4.249, v)
    bulb.rotation.y = column.yaw
    root.add(bulb)
    return { kind, bulb }
  })
  return (time: number) => {
    if (!root.visible) return
    const state = signalState(0, time)
    for (const { kind, bulb } of lights) bulb.visible = kind === state
  }
}
function guideStrip(b: Shop) {
  tactile(b, -1.94, -8.82, -1.94, 72, 0.006)
  for (const [u, z] of [
    [-0.05, -1.91],
    [1.882, 44.213],
    [1.915, 53.001],
  ]) {
    tactile(b, -1.94, z, u, z, 0.006)
    for (const x of [-1.94, u]) {
      b.block(x, 0.044, z, 0.481, 0.012, 0.479, 0xe7b533)
      for (let a = -3; a <= 3; a++)
        for (let c = -3; c <= 3; c++) b.round(x + a * 0.066, 0.056, z + c * 0.066, 0.035, 0.013, 0xffd970)
    }
  }
  tactile(b, -0.05, -1.91, -0.05, -0.719, 0.006)
  tactile(b, 1.882, 43.263, 1.882, 44.213, 0.006)
  tactile(b, 1.915, 53.001, 1.915, 53.982, 0.006)
  for (const [a, c] of eastRails) {
    const n = Math.ceil((c - a) / 1.713)
    for (let j = 0; j <= n; j++) {
      const v = a + (j * (c - a)) / n
      b.round(2.984, 0.471, v, 0.074, 0.922, zinc, steel)
      b.round(2.984, 0.111, v, 0.094, 0.204, 0x696968, steel)
      b.oval(2.984, 0.911, v, 0.08, 0.086, 0.083, zinc, steel)
    }
    for (const h of [0.287, 0.597, 0.91])
      b.pipe(2.984, h, a, 2.984, h, c, h > 0.8 ? 0.069 : 0.043, zinc, steel)
  }
}
export function diamorPavement(root: T.Group) {
  const group = new Shop(root)
  const corners: Point[] = [
    [-29.336, 252.537],
    [-19.971, 252.537],
    [-14.981, 254.426],
    at(3.26, -11.586),
    at(3.679, 25.612),
    at(4.352, 75.59),
    at(-2.93, 75.59),
    at(-2.93, 0.438),
    [-29.336, 258.816],
  ]
  fitPavers(group, corners, diamorExits)
  for (let i = 1; i <= 5; i++) {
    const [x, z] = corners[i - 1],
      [X, Z] = corners[i]
    group.block(
      (x + X) / 2,
      -0.032,
      (z + Z) / 2,
      Math.hypot(X - x, Z - z) + 0.051,
      0.121,
      0.156,
      0xb6b5b1,
      steel,
      Math.atan2(z - Z, X - x),
    )
  }
  const b = group.at(diamond)
  const turn: Point[] = [[-29.51, 256.923], [-27.052, 256.941], at(-1.94, -8.82), at(2.063, -9.474)]
  for (let i = 1; i < turn.length; i++) tactile(group, ...turn[i - 1], ...turn[i], 0.006)
  tactile(group, -19.921, 254.172, ...turn[2], 0.006)
  guideStrip(b)
  vents(b)
  const tick = junction(root, b)
  for (let i = 0; i < 15; i++) {
    const v = -6.873 + i * 5.29
    b.block(6.739 + v * 0.0127, -0.053, v, 0.117, 0.011, 2.491, 0xd6d3ca, steel, 0.0127)
  }
  for (const v of [12.144, 21.321, 45.207, 57.892])
    for (const k of [-1, 1])
      for (const s of [-1, 1])
        b.block(
          6.733 + v * 0.0127 + k * 1.514 + s * 0.219,
          -0.056,
          v,
          0.126,
          0.011,
          1.374,
          0xe0ded7,
          steel,
          s * 0.325,
        )
  const details = group.compile()
  return (time: number, x: number, z: number) => {
    details.visible = Math.hypot(x + 40, z - 286) < 97
    tick(time)
  }
}
