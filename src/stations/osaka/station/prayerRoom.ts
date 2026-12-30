import type { Group } from 'three'
import { glass, glow, label, random, steel } from '../../../core/art.ts'
import { print, Shop } from '../districts/interiors/interiorArt.ts'
import { prayer } from './southGateLayout.ts'

const emblem = print(896, 366, (c, w, h) => {
  const rng = random(2105)
  c.fillStyle = '#cfcfc7'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 33000; i++) {
    const x = rng() * w,
      y = rng() * h
    const dx = x - w / 2,
      dy = y - h * 0.354
    const dark = dx * dx + dy * dy < 106 ** 2 && Math.abs(dy + dx * 0.49) > 11
    const n = Math.floor((dark ? 25 : 177) + rng() * (dark ? 41 : 69))
    c.fillStyle = 'rgb(' + n + ',' + (n + 2) + ',' + (n + (dark ? 7 : -5)) + ')'
    c.beginPath()
    c.ellipse(x, y, 1.3 + rng() * 2.5, 0.9 + rng() * 1.4, rng() * Math.PI, 0, Math.PI * 2)
    c.fill()
  }
})
const name = print(244, 396, (c, w, h) => {
  c.fillStyle = '#20292f'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ecf2ef'
  c.fillRect(66, 35, 112, 112)
  c.fillStyle = '#25333b'
  c.beginPath()
  c.arc(127, 53, 10, 0, Math.PI * 2)
  c.fill()
  c.lineWidth = 12
  c.lineJoin = 'round'
  c.strokeStyle = '#25333b'
  c.beginPath()
  c.moveTo(148, 72)
  c.lineTo(135, 86)
  c.lineTo(121, 73)
  c.lineTo(106, 105)
  c.lineTo(134, 124)
  c.lineTo(89, 129)
  c.stroke()
  for (const [text, y, size] of [
    ['祈 祷 室', 200, 37],
    ['Prayer room', 266, 27],
    ['祈禱室', 310, 23],
    ['기도실', 349, 23],
  ] as const)
    label(c, text, w / 2, y, size, '#f6fcfd', 520, 'center', w * 0.95)
})
const reception = print(240, 320, (c, w, h) => {
  c.fillStyle = '#f0ece0'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#415160'
  c.fillRect(0, 0, w, 55)
  label(c, '受付  Reception', 120, 28, 24, '#ffffff', 650, 'center', 210)
  label(c, '3F', 120, 101, 61, '#234359', 740, 'center')
  label(c, 'インフォメーション', 120, 153, 20, '#334858', 640, 'center', 217)
  label(c, 'Information', 120, 186, 16, '#334858', 530, 'center')
  c.fillStyle = '#cbbca9'
  c.fillRect(24, 214, 192, 2)
  label(c, '11:00 - 18:00', 120, 249, 27, '#283445', 650, 'center')
  label(c, '最終受付  17:30', 120, 290, 20, '#754533', 630, 'center')
})

// A sealed, opaque vestibule with a reflective outer skin. The simulation
// starts after closing time, so there is no proximity sensor or indoor pin.
export function prayerRoom(parent: Group) {
  const { w, d, h } = prayer
  const room = new Shop(parent)
  const b = room.at(prayer)
  const frame = 0x565c5e,
    satin = 0x8d918f
  b.block(0, h / 2 - 0.092, -(d + 0.172) / 2, w, h - 0.184, d - 0.172, 0x576365, steel)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      b.block(
        s * (w / 2 - 0.024),
        (h - 0.19) / 2,
        (-d * (j + 0.5)) / 4,
        0.083,
        h - 0.199,
        d / 4 - 0.014,
        satin,
        steel,
      )
    b.block(s * (w / 2 - 0.078), h - 0.094, -d / 2, 0.154, 0.18, d, 0xb3b5ad, steel)
    b.block(0, h - 0.094, -d / 2 + s * (d / 2 - 0.077), w - 0.31, 0.18, 0.151, 0xb3b5ad, steel)
    for (let i = 0; i < 3; i++) {
      const x = s * (2.035 + ((w / 2 - 2.035) * (i + 0.5)) / 3)
      b.block(x, (h - 0.19) / 2, -0.133, (w / 2 - 2.035) / 3 - 0.012, h - 0.204, 0.145, 0x848e92, steel)
    }
  }
  b.stamp(emblem, 0, h - 0.129, -d / 2, w - 0.305, d - 0.301, 0, -Math.PI / 2)
  for (let i = -1; i <= 1; i++) b.block(i * 1.356, 3.61, -0.146, 1.339, 1.673, 0.203, 0x808d90, steel)
  b.block(0, 1.414, -0.096, 4.081, 2.786, 0.162, frame, steel)
  b.block(-0.426, 2.642, 0.022, 3.14, 0.267, 0.115, satin, steel)
  b.block(-0.426, 2.628, 0.089, 0.26, 0.057, 0.06, 0x20272b)
  b.block(-0.426, 2.5, 0.042, 3.002, 0.026, 0.047, 0xffe7b4, glow)
  for (const s of [-1, 1]) {
    const x = -0.426 + s * 0.754
    b.block(x, 1.275, -0.011, 1.427, 2.39, 0.037, 0xb8b5a7)
    b.block(x, 1.301, 0.031, 1.435, 2.407, 0.024, 0xc5e3e1, glass)
    b.block(x, 1.088, 0.051, 1.42, 0.04, 0.012, 0xd9cfb9)
    for (const a of [-1, 1]) b.block(x + a * 0.737, 1.264, 0.043, 0.045, 2.423, 0.087, satin, steel)
    for (const y of [0.083, 2.454]) b.block(x, y, 0.045, 1.477, 0.084, 0.086, satin, steel)
  }
  b.block(1.58, 1.437, 0.021, 0.896, 2.786, 0.16, 0x1b2427, steel)
  b.stamp(name, 1.58, 2.116, 0.11, 0.775, 1.26)
  b.stamp(reception, 1.58, 0.93, 0.11, 0.735, 0.98)
  b.block(0.857, 1.307, 0.127, 0.156, 0.282, 0.088, 0x3b4043, steel)
  b.block(0.857, 1.378, 0.176, 0.086, 0.026, 0.015, 0xfb623a, glow)
  room.compile()
}
