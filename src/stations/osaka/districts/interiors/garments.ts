import * as T from 'three'
import { moduleCanvas, random, solid, steel } from '../../../../core/art.ts'
import type { Print, Shop } from './interiorArt.ts'

export const fabric = new T.MeshStandardMaterial({
  roughness: 0.92,
  map: moduleCanvas(256, 256, (c) => {
    const rng = random(764)
    c.fillStyle = '#fffdf7'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 256; i += 4) {
      c.fillStyle = '#785a3935'
      c.fillRect(0, i, 256, 1)
      for (let j = 0; j < 256; j += 6) {
        c.fillStyle = 'rgba(31,23,20,' + (0.09 + rng() * 0.12) + ')'
        c.fillRect(j + (i % 8), i, 2, 3)
      }
    }
  }),
})
const jacket = new T.Shape()
jacket.moveTo(-0.084, 0.719)
for (const [x, y] of [
  [-0.208, 0.673],
  [-0.262, 0.613],
  [-0.345, 0.108],
  [-0.227, 0.084],
  [-0.174, 0.314],
  [-0.196, 0.014],
  [0.19, 0],
  [0.177, 0.301],
  [0.239, 0.087],
  [0.348, 0.127],
  [0.256, 0.632],
  [0.21, 0.677],
  [0.084, 0.719],
  [0.051, 0.676],
  [0, 0.657],
  [-0.064, 0.683],
])
  jacket.lineTo(x, y)
const garment = new T.ExtrudeGeometry(jacket, { depth: 0.09, bevelEnabled: false }).translate(0, 0, -0.045)

export function coat(p: Shop, sizeTag: Print, y: number, color: number, scale = 1, thick = 1, style = 0) {
  p.block(0, y, 0, scale, scale, thick, color, fabric, 0, 0, 0, garment)
  p.block(0.003, y + 0.327 * scale, thick * 0.045, 0.014, 0.644 * scale, 0.005, 0x665649)
  for (const s of [-1, 1]) {
    p.block(
      s * 0.117 * scale,
      y + 0.228 * scale,
      thick * 0.046,
      0.083,
      0.017,
      0.01,
      color,
      solid,
      0,
      0,
      s * 0.38,
    )
    p.block(
      s * 0.048 * scale,
      y + 0.65 * scale,
      thick * 0.051,
      0.054,
      0.122 * scale,
      0.017,
      color,
      solid,
      0,
      0,
      -s * 0.63,
    )
  }
  if (style === 1) {
    p.block(0, y - 0.123, 0, 0.389 * scale, 0.27, thick * 0.094, color, fabric)
    p.block(0, y + 0.173 * scale, thick * 0.048, 0.409 * scale, 0.042, 0.017, 0x806651)
    p.block(-0.031, y + 0.173 * scale, thick * 0.062, 0.064, 0.055, 0.021, 0xba9964, steel)
  } else if (style === 2) {
    for (let j = 0; j < 5; j++)
      p.block(0, y + (0.074 + j * 0.104) * scale, thick * 0.046, 0.345 * scale, 0.099, 0.023, color, fabric)
    p.block(0, y + 0.654 * scale, 0, 0.242, 0.118, 0.141, color, fabric)
  } else {
    for (let j = 0; j < 5; j++)
      p.block(0.003, y + (0.079 + j * 0.115) * scale, thick * 0.05, 0.011, 0.011, 0.008, 0xe8dfc7)
  }
  p.stamp(sizeTag, 0.081 * scale, y + 0.497 * scale, thick * 0.046 + 0.004, 0.052, 0.073)
}
