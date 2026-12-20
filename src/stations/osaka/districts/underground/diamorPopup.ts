import * as T from 'three'
import { contact, glow, label, steel } from '../../../../core/art.ts'
import { diamond } from './diamorLayout.ts'
import { downlight, glaze, pi, plaque, print, Shop, side, windowGlass, wood } from '../interiors/interiorArt.ts'

const oak = 0xd8a975,
  pearl = 0xefe8d9,
  bronze = 0x956541,
  ink = '#272822'
const sign = print(884, 184, (c, w, h) => {
  c.fillStyle = '#fffdf5'
  c.fillRect(0, 0, w, h)
  label(c, 'POP UP SHOP', 61, 41, 27, ink, 630)
  label(c, 'DIAMOR and.', 59, 113, 64, ink, 660)
  label(c, '&', 738, 95, 159, '#b08d50', 580, 'center')
  c.beginPath()
  c.arc(739, 93, 78, 0, 2 * pi)
  c.strokeStyle = '#b18b47'
  c.lineWidth = 6
  c.stroke()
})
const collection = print(472, 606, (c, w, h) => {
  c.fillStyle = '#f0e0c4'
  c.fillRect(0, 0, w, h)
  label(c, '小さいふ。', w * 0.5, 63, 56, '#39352d', 720, 'center')
  label(c, 'クアトロガッツ', w * 0.5, 116, 30, ink, 660, 'center')
  for (let i = 0; i < 9; i++) {
    c.save()
    c.translate(80 + 154 * (i % 3), 209 + 119 * Math.floor(i / 3))
    c.rotate(0.231 * ((i % 3) - 1))
    c.fillStyle = ['#c4804e', '#176a65', '#b93235', '#855028', '#364055'][i % 5]
    c.fillRect(-54, -38, 108, 76)
    c.beginPath()
    c.moveTo(-54, -38)
    c.lineTo(0, 12)
    c.lineTo(54, -38)
    c.strokeStyle = '#e8c899'
    c.lineWidth = 3
    c.stroke()
    c.beginPath()
    c.arc(0, 12, 6, 0, pi * 2)
    c.fillStyle = '#dfab5f'
    c.fill()
    c.restore()
  }
  label(c, '12.8 - 12.27', w * 0.5, 546, 56, '#9d3f28', 730, 'center')
})
const hides = [0xb56c38, 0x92412a, 0x185e64, 0x2c3b52, 0xc58e46, 0x7f202d, 0x999177, 0x594531]
const card = plaque('小さいふ。', 'Made in Osaka', '#fff9e8', ink, 176, 81)
function stock(b: Shop, len: number, y: number, v: number, seed: number) {
  const n = Math.floor(len / 0.246)
  for (let i = 0; i < n; i++) {
    const q = b.at({ x: len * ((i + 0.5) / n - 0.5), z: v, yaw: 0.112 * Math.sin(i * 7) })
    const tint = hides[(seed + i) % hides.length]
    const w = i % 3 === 1 ? 0.169 : 0.136,
      h = i % 3 === 0 ? 0.088 : 0.116
    q.block(0, y + 0.046, -0.027, 0.078, 0.092, 0.091, 0x564d47)
    q.soft(0, y + h * 0.5, 0.015, w, h, 0.037, tint, glaze, 0, -0.119)
    q.block(0, y + h * 0.729, 0.035, w - 0.001, h * 0.49, 0.009, i % 3 ? tint : hides[(i + 3) % hides.length])
    for (const k of [-1, 1])
      q.pipe(k * (w * 0.48), y + h * 0.739, 0.043, k * 0.028, y + h * 0.418, 0.043, 0.003, 0xffdfb9)
    q.block(0, y + h * 0.471, 0.045, 0.046, 0.029, 0.006, tint)
    q.oval(0, y + h * 0.467, 0.051, 0.013, 0.013, 0.008, 0xffc070, steel)
    if (i % 4 === 1) {
      q.block(0.026, y + 0.023, 0.128, 0.081, 0.037, 0.006, pearl)
      q.stamp(card, 0.026, y + 0.024, 0.132, 0.078, 0.033)
    }
  }
}
function display(q: Shop, w: number, n: number, corner = 0) {
  q.block(0, 0.154, -0.061, w, 0.307, 0.108, 0xaca494)
  q.block(0, 3.386, -0.061, w, 1.694, 0.119, pearl)
  q.block(0, 2.537, -0.039, w, 0.043, 0.119, 0x84613c, steel)
  q.block(0, 2.488, -0.254, w - 0.033, 0.033, 0.136, 0xfff3cc, glow)
  q.block(0, 1.419, -0.036, w - 0.021, 2.286, 0.031, 0xcde7e9, windowGlass)
  for (let i = 0; i <= n; i++) q.block(w * (i / n - 0.5), 1.394, -0.064, 0.041, 2.337, 0.107, 0x888887, steel)
  q.stamp(sign, 0, 3.051, 0.004, Math.min(3.342, w - 0.341), 0.703)
  const pitch = (w - corner) / n
  for (let j = 0; j < n; j++) {
    const x = pitch * (j + 0.5 - n / 2) - corner / 2
    const base = q.at({ x, z: -0.619, yaw: 0 })
    base.block(0, 0.418, 0, pitch - 0.146, 0.828, 0.705, oak, wood)
    base.block(0, 0.817, 0, pitch - 0.044, 0.077, 0.791, 0xf7d8ac, wood)
    base.block(0, 0.939, -0.193, pitch - 0.127, 0.175, 0.319, 0xedcfad, wood)
    base.block(0, 0.735, 0.353, pitch - 0.136, 0.019, 0.048, 0xffebc9, glow)
    stock(base, pitch - 0.247, 0.856, 0.142, 5 + j)
    stock(base, pitch - 0.28, 1.033, -0.135, j)
    if (j === 0 || j === n - 1) {
      base.block(0, 1.632, -0.692, 0.862, 1.135, 0.034, bronze, steel)
      base.stamp(collection, 0, 1.632, -0.67, 0.837, 1.116)
      for (const k of [-0.278, 0.278]) base.block(k, 2.863, -0.692, 0.017, 1.356, 0.017, 0xa4a19d, steel)
    }
    downlight(q, x, 3.502, -0.713, 0.147)
  }
}

export function walletWindow(g: T.Group) {
  const owner = new Shop(g)
  const b = owner.at(diamond)
  const left = -2.142,
    right = 6.474,
    front = -3.108,
    back = 3.152
  const width = right - left
  // The folded side display occupies the short lease, never the stair.
  b.block((left + 3.744) / 2, 1.784, -0.164, 3.744 - left, 3.572, 0.113, 0xe8ded0)
  b.block(3.744, 1.794, 1.524, 0.134, 3.581, 3.286, 0xe7d0b0)
  b.block((left + right) / 2, 3.602, -1.643, width, 0.144, 2.939, pearl)
  b.block(5.035, 3.602, 1.535, 2.838, 0.144, 3.226, pearl)
  b.block((left + right) / 2, 0.03, -1.641, width, 0.056, 2.916, 0xc29b65, wood)
  b.block(5.068, 0.03, 1.492, 2.78, 0.056, 3.188, 0xc29b65, wood)
  b.block(left + 0.037, 2.115, -1.603, 0.101, 4.212, 3.006, 0xd3c6b6)
  b.block(5.067, 2.09, back - 0.057, 2.819, 4.173, 0.104, 0xd6cbbc)
  for (let i = 0; i < 4; i++) {
    const shelf = b.at({ x: left + 1.117 + i * 1.352, z: -0.459, yaw: pi })
    shelf.block(0, 1.267, -0.061, 1.347, 2.538, 0.311, oak, wood)
    for (let j = 0; j < 4; j++) {
      shelf.block(0, 0.744 + j * 0.454, 0.186, 1.293, 0.034, 0.353, pearl)
      stock(shelf, 1.186, 0.762 + j * 0.454, 0.201, i + j)
    }
    shelf.block(0, 2.546, 0.064, 1.345, 0.055, 0.333, 0xffe7b0, glow)
  }
  display(b.at({ x: (left + right) / 2, z: front, yaw: pi }), width, 4)
  display(b.at({ x: right, z: (front + back) / 2, yaw: side }), back - front, 3, 1.579)
  contact(b, 4.512, 0, 0.656, 1.759, 1.994)
  owner.compile()
}
