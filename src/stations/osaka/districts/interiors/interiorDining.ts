import * as T from 'three'
import { contact, glow, solid, steel, type Color } from '../../../../core/art.ts'
import { Shop, glaze, pi, side, windowGlass, wood } from './interiorArt.ts'

export const ivory = 0xfff5da,
  brass = 0xc89e5e,
  iron = 0x2f302d,
  walnut = 0x865a37
const tumbler = new T.CylinderGeometry(0.5, 0.377, 1, 14)
const handle = new T.TorusGeometry(0.5, 0.096, 5, 12)

export function chair(b: Shop, x: number, z: number, yaw: number, tint: Color, high = false) {
  const p = b.at({ x, z, yaw }),
    y = high ? 0.702 : 0.452
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      p.pipe(s * 0.215, 0.007, t * 0.204, s * 0.161, y, t * 0.15, 0.033, iron, steel)
    }
  if (high) p.pipe(-0.192, 0.25, -0.19, 0.192, 0.25, -0.19, 0.023, brass, steel)
  p.soft(0, y, 0, 0.462, 0.079, 0.443, walnut, wood)
  p.soft(0, y + 0.044, -0.009, 0.441, 0.076, 0.411, tint)
  const h = high ? 0.208 : 0.316
  for (const s of [-1, 1]) p.pipe(s * 0.175, y, 0.164, s * 0.175, y + h, 0.222, 0.029, iron, steel)
  p.soft(0, y + h + 0.023, 0.207, 0.466, 0.17, 0.077, tint, solid, 0, 0.089)
  contact(p, 0, 0, 0, 0.921, 0.788)
}

export function cup(b: Shop, x: number, y: number, z: number, color: Color, tea = false) {
  if (tea) {
    b.block(x, y + 0.092, z, 0.113, 0.182, 0.113, color, glaze, 0, 0, 0, tumbler)
    b.block(x, y + 0.099, z, 0.123, 0.197, 0.123, 0xcee3e7, windowGlass, 0, 0, 0, tumbler)
    b.round(x, y + 0.181, z, 0.114, 0.022, 0xffeacd, glaze)
    b.round(x, y + 0.197, z, 0.129, 0.014, ivory, glaze)
    b.pipe(x, y + 0.195, z, x + 0.028, y + 0.298, z, 0.009, 0x12774e)
    b.oval(x, y + 0.106, z + 0.054, 0.039, 0.041, 0.008, 0x147658, glaze)
  } else {
    b.round(x, y + 0.063, z, 0.131, 0.123, color, glaze)
    b.round(x, y + 0.125, z, 0.115, 0.002, 0x894b2a, glaze)
    b.block(x + 0.065, y + 0.066, z, 0.086, 0.082, 0.078, color, glaze, 0, 0, 0, handle)
  }
}

export function waterGlass(b: Shop, x: number, y: number, z: number) {
  b.round(x, y + 0.065, z, 0.087, 0.128, 0xa2dbe7, windowGlass)
  b.round(x, y + 0.008, z, 0.084, 0.016, 0xc4e7eb, windowGlass)
  b.round(x, y + 0.044, z, 0.074, 0.079, 0xa3c6c4, windowGlass)
}

export function espresso(b: Shop, x: number, y: number, z: number) {
  const p = b.at({ x, z, yaw: 0 })
  p.soft(0, y + 0.227, 0, 0.596, 0.464, 0.373, 0x54575b, steel)
  p.soft(0, y + 0.031, 0.182, 0.611, 0.064, 0.383, iron, steel)
  p.soft(0, y + 0.419, 0.153, 0.637, 0.142, 0.298, 0xcbccc8, steel)
  for (const s of [-1, 1]) {
    const x = s * 0.141
    p.round(x, y + 0.349, 0.211, 0.11, 0.091, iron, steel)
    p.pipe(x, y + 0.336, 0.254, x + 0.047, y + 0.326, 0.433, 0.031, iron, steel)
    p.round(x, y + 0.294, 0.213, 0.022, 0.071, 0xcccccc, steel)
    p.block(x, y + 0.421, 0.303, 0.157, 0.061, 0.013, 0x354446, glaze)
    for (let j = -1; j <= 1; j++)
      p.block(x + j * 0.047, y + 0.423, 0.311, 0.026, 0.028, 0.008, j ? 0xe4c287 : 0x6dd1bb, glow)
    cup(p, x, y + 0.065, 0.246, ivory)
  }
  p.block(0, y + 0.502, -0.023, 0.611, 0.033, 0.307, 0xc5c6c6, steel)
  for (let i = -2; i <= 2; i++) p.round(0.115 * i, y + 0.577, -0.024, 0.106, 0.13, ivory, glaze)
  p.round(-0.44, y + 0.203, -0.033, 0.211, 0.406, iron, steel)
  p.round(-0.44, y + 0.506, -0.033, 0.217, 0.202, 0x613920)
  p.round(-0.44, y + 0.541, -0.033, 0.236, 0.269, 0xbedaee, windowGlass)
  p.round(-0.44, y + 0.683, -0.033, 0.25, 0.023, iron, steel)
}

export function pastries(b: Shop, x: number, y: number, z: number, w: number) {
  const p = b.at({ x, z, yaw: 0 })
  p.block(0, y + 0.043, 0, w, 0.086, 0.737, iron, steel)
  p.block(0, y + 0.522, 0, w, 0.035, 0.731, iron, steel)
  for (const s of [-1, 1]) {
    p.block(s * (w * 0.5 - 0.019), y + 0.26, 0.343, 0.041, 0.519, 0.045, iron, steel)
    p.block(s * (w * 0.5 - 0.019), y + 0.26, 0, 0.022, 0.501, 0.711, 0xb0d6da, windowGlass)
  }
  for (let j = 0; j < 2; j++) {
    const h = y + 0.104 + 0.208 * j
    p.block(0, h, -0.013, w - 0.073, 0.02, 0.684, 0xe4ded4, glaze)
    p.block(0, h + 0.175, 0.277, w - 0.086, 0.013, 0.023, 0xffde94, glow)
    for (let i = 0; i < 9; i++) {
      const x = ((i - 4) * w) / 9.43
      for (const z of [-0.157, 0.116]) {
        if ((j + i) % 3 === 0) {
          p.round(x, h + 0.052, z, 0.159, 0.082, 0xb9652b)
          p.round(x, h + 0.103, z, 0.162, 0.026, ivory)
          p.oval(x, h + 0.133, z, 0.049, 0.043, 0.059, 0xca3f2a, glaze)
        } else {
          for (const s of [-1, 1])
            p.oval(x + s * 0.054, h + 0.058, z, 0.087, 0.086, 0.13, 0xb86d32, solid, s * -0.39)
          p.oval(x, h + 0.079, z - 0.01, 0.094, 0.126, 0.14, 0xe2a45d)
        }
      }
      p.block(x, h + 0.042, 0.292, 0.149, 0.063, 0.009, ivory, solid, 0, -0.24)
      p.block(x, h + 0.049, 0.302, 0.095, 0.009, 0.002, 0x745635, solid, 0, -0.24)
    }
  }
  p.block(0, y + 0.288, 0.354, w - 0.04, 0.447, 0.024, 0xb2d1d8, windowGlass)
}

export function pizza(b: Shop, x: number, y: number, z: number, radius: number) {
  const d = radius * 2
  b.round(x, y + 0.014, z, d + 0.073, 0.027, ivory, glaze)
  b.round(x, y + 0.048, z, d, 0.043, 0xcf8643)
  b.round(x, y + 0.071, z, d - 0.046, 0.009, 0xbe3c26, glaze)
  for (let j = 0; j < 13; j++) {
    const a = (2 * pi * j) / 13,
      u = x + radius * 0.94 * Math.cos(a),
      v = z + radius * 0.94 * Math.sin(a)
    b.oval(u, y + 0.061, v, radius * 0.512, 0.044, 0.042, j % 3 ? 0xe7a44e : 0xb66b32, solid, side - a)
    if (j % 2)
      b.oval(
        x + radius * 0.58 * Math.cos(a),
        y + 0.082,
        z + radius * 0.58 * Math.sin(a),
        0.082,
        0.017,
        0.068,
        0xf1dea1,
        glaze,
        a,
      )
    else
      b.oval(
        x + radius * 0.46 * Math.cos(a),
        y + 0.091,
        z + radius * 0.46 * Math.sin(a),
        0.039,
        0.019,
        0.047,
        0x47703a,
        solid,
        a,
      )
  }
}
