import { type Batch, glow, label, steel, warm } from '../../../core/art.ts'
import { cityBays, cityIsland } from '../city/forecourtLayout.ts'
import { signMaterial } from './canvas.ts'

// One north-up diagram at two scales. Project the real stop points, including
// the two beyond the rotary; do not imply a footpath across the island.
function directory(width: number, height: number) {
  return signMaterial('city-bus-overview', width, height, (c, w, h) => {
    const green = '#005744', white = '#fffefa', ink = '#102b3b'
    c.scale(w / 1280, h / 768)
    c.fillStyle = white
    c.fillRect(0, 0, 1280, 768)
    c.fillStyle = green
    c.fillRect(0, 0, 1280, 122)
    label(c, '大阪駅前　バスのりば案内', 31, 46, 54, white, 760)
    label(c, 'OSAKA CITY BUS   /   OSAKA STATION', 34, 95, 24, '#ceeae1')
    label(c, 'Bays 1–11', 1240, 64, 56, '#ffe870', 700, 'right')
    c.fillStyle = '#e2eee9'
    c.fillRect(16, 140, 508, 609)
    const X = (x: number) => 61 + (x - 65) * 4.22
    const Z = (z: number) => 160 + z * 4.52
    c.fillStyle = '#59758b'
    c.fillRect(34, 158, X(149) - 34, 213)
    label(c, 'JR 大阪駅', 207, 224, 39, white, 720, 'center')
    label(c, 'Osaka Station', 207, 265, 25, white, 560, 'center')
    label(c, '御堂筋南口', 364, 341, 24, white, 690, 'right')
    c.fillStyle = '#84938e'
    c.fillRect(468, 146, 26, 593)
    c.beginPath()
    c.ellipse(X(cityIsland.x), Z(cityIsland.z), 127, 113, 0, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#a9cba4'
    c.beginPath()
    c.ellipse(X(cityIsland.x), Z(cityIsland.z), 64, 46, 0, 0, Math.PI * 2)
    c.fill()
    for (const [i, p] of cityBays.entries()) {
      const v = 164 + 56 * i
      c.fillStyle = i % 2 ? '#eff2f1' : '#dae8e4'
      c.fillRect(541, v - 25, 721, 52)
      c.fillStyle = green
      c.fillRect(542, v - 25, 63, 52)
      c.beginPath()
      c.arc(X(p.x), Z(p.z), 24, 0, Math.PI * 2)
      c.fill()
      label(c, String(p.number), X(p.x), Z(p.z), 30, white, 760, 'center')
      label(c, String(p.number), 574, v, 34, white, 780, 'center')
      label(c, p.lines.join('  '), 627, v, 30, '#0d5693', 750, 'left', 168)
      label(c, p.destination, 820, v, 28, ink, 600, 'left', 424)
    }
  }, { name: 'Osaka City Bus bays 1-11', pxPerMeter: 400, texts: cityBays.map(p => p.destination) })
}

export function cityBoard(b: Batch, x: number, y: number, z: number, width: number, height: number) {
  const w = width - 0.15, h = w * 0.6, mid = y + height - h / 2 - 0.11
  for (const d of [-1, 1]) {
    const u = x + d * (width / 2 - 0.122)
    b.block(u, y + height / 2, z, 0.138, height, 0.207, 0x263236, steel)
    b.block(u, y + 0.063, z, 0.241, 0.126, 0.442, 0x575e61, steel)
  }
  const face = directory(w, h)
  b.block(x, mid, z, width - 0.026, h + 0.124, 0.242, 0x364349, steel)
  b.block(x, y + height - 0.031, z, width, 0.062, 0.392, 0x1c443b, steel)
  for (const side of [-1, 1]) {
    b.wall(x, mid, z + side * 0.128, w, h, side > 0 ? 0 : Math.PI, face)
    b.block(x, y + height - 0.07, z + side * 0.163, w, 0.022, 0.041, warm, glow)
  }
}
