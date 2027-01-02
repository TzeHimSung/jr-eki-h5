import { contact, glow, label, steel } from '../../../../core/art.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { apple, appleTables, avenues, genius, pickup } from './interiorLayout.ts'
import { Shop, downlight, glaze, ledge, pi, plaque, print, side, wood, type Print } from './interiorArt.ts'

const maple = 0xebc691,
  bone = 0xffefd2,
  silver = 0xd4d9d6,
  bezel = 0x19191b
const products = ['iPhone', 'iPad', 'Mac', 'Apple Watch', 'Apple Vision Pro']
const palettes = [
  ['#42073c', '#e3477b', '#fe9979', '#fff6c6'],
  ['#132457', '#446de2', '#69ddf1', '#edfceb'],
  ['#301543', '#7139aa', '#dc94f5', '#ffd3db'],
  ['#06322d', '#00857f', '#6be0b4', '#edffde'],
]

// Separate elements for the recessed glass, bevel, screen, cradle and cord.
// The wallpaper is a set of original brushed ribbons, shared with the AV wall.
function ribbons(c: CanvasRenderingContext2D, w: number, h: number, i: number) {
  const colors = palettes[i % palettes.length]
  c.fillStyle = colors[0]
  c.fillRect(0, 0, w, h)
  for (let j = 0; j < 5; j++) {
    const y = h * (0.11 + j * 0.18)
    const g = c.createLinearGradient(w * 0.14, y, w * 0.74, y + h * 0.28)
    colors.forEach((_, k) => g.addColorStop(k / 3, colors[(k + j) % 4]))
    c.beginPath()
    c.moveTo(0, y)
    c.bezierCurveTo(0.31 * w, y - h * 0.46, 0.54 * w, y + h * 0.35, w, y - h * 0.11)
    c.lineTo(w, h)
    c.lineTo(0, h)
    c.fillStyle = g
    c.fill()
  }
}

function device(p: Shop, y: number, type: number, i: number, face: Print, keyboard: Print) {
  const alloy = [0xc9d1d8, 0xffc3af, 0x526178, 0xddd2ba][i % 4]
  contact(p, 0, y - 0.017, 0.37, 0.34, 0.32)
  if (type === 4) {
    p.round(0, y + 0.011, 0.37, 0.22, 0.021, bone, glaze)
    p.round(0, y + 0.085, 0.37, 0.023, 0.16, silver, steel)
    p.oval(0, y + 0.19, 0.346, 0.253, 0.142, 0.23, silver, glaze)
    p.oval(0, y + 0.193, 0.384, 0.257, 0.127, 0.193, 0x263341, steel)
    p.oval(-0.031, y + 0.21, 0.467, 0.102, 0.03, 0.021, 0x5b667a, steel)
    p.oval(0, y + 0.14, 0.447, 0.056, 0.048, 0.076, 0x454242)
    return
  }
  if (type === 3) {
    p.soft(0, y + 0.023, 0.371, 0.23, 0.041, 0.27, bone, glaze)
    p.soft(0, y + 0.053, 0.37, 0.045, 0.025, 0.208, alloy)
    p.soft(0, y + 0.076, 0.37, 0.072, 0.036, 0.08, silver, steel)
    p.stamp(face, 0, y + 0.096, 0.37, 0.059, 0.067, 0, -side)
    for (let j = 0; j < 3; j++) p.round(0, y + 0.067, 0.44 + j * 0.012, 0.005, 0.002, bezel)
    return
  }
  const laptop = type === 2,
    phone = type === 0
  const w = laptop ? 0.359 : phone ? 0.084 : 0.201,
    h = laptop ? 0.233 : phone ? 0.169 : 0.269
  const pitch = laptop ? -0.22 : -0.36,
    Y = y + h / 2 + 0.037
  if (laptop) {
    p.soft(0, y + 0.015, 0.456, w, 0.025, 0.255, alloy, steel)
    p.stamp(keyboard, 0, y + 0.028, 0.456, 0.34, 0.234, 0, -side)
    p.pipe(-0.16, y + 0.031, 0.33, 0.16, y + 0.031, 0.33, 0.022, silver, steel)
  } else {
    p.soft(0, y + 0.018, 0.36, w * 1.11, 0.036, 0.107, silver, glaze)
    p.block(0, y + 0.074, 0.312, 0.036, 0.116, 0.039, silver, steel, 0, 0.29)
  }
  const z = laptop ? 0.302 : 0.366
  p.soft(0, Y, z, w, h, 0.015, alloy, steel, 0, pitch)
  p.soft(0, Y + 0.003, z + 0.007, w - 0.003, h - 0.005, 0.005, bezel, glaze, 0, pitch)
  p.stamp(face, 0, Y + 0.005, z + 0.011, w - 0.011, h - 0.013, 0, pitch)
  p.soft(0, Y + h * 0.43, z + 0.014 + h * 0.43 * Math.tan(pitch), 0.026, 0.006, 0.004, bezel)
  if (phone) {
    p.soft(0.013, Y + 0.052, z - 0.03, 0.044, 0.044, 0.011, alloy, steel, 0, pitch)
    for (const [u, v] of [
      [0.004, 0.064],
      [0.004, 0.046],
      [0.024, 0.055],
    ]) {
      const depth = z - 0.015 + v * Math.tan(pitch)
      p.pipe(u, Y + v, depth, u, Y + v - 0.001, depth - 0.004, 0.015, 0x25262a, steel)
    }
  }
  p.pipe(0, y + 0.02, 0.31, 0.02, y + 0.037, 0.243, 0.005, bone)
  p.pipe(0.02, y + 0.037, 0.243, 0.043, y + 0.005, 0.049, 0.005, bone)
}

function displays(b: Shop) {
  const faces = palettes.map((_, i) =>
    print(156, 252, (c, w, h) => {
      ribbons(c, w, h, i)
      c.fillStyle = '#ffffff88'
      c.fillRect(12, h - 37, w - 24, 26)
      for (let j = 0; j < 5; j++) {
        c.fillStyle = ['#8ddd53', '#4371ee', '#eceafc', '#a33e69', '#324476'][j]
        c.fillRect(19 + j * 25, h - 32, 17, 17)
      }
    }),
  )
  const keyboard = print(256, 172, (c) => {
    c.fillStyle = '#1b1a1e'
    for (let j = 0; j < 6; j++) for (let i = 0; i < 14; i++) c.fillRect(4 + i * 17.8, 5 + j * 16, 15.6, 14)
    c.strokeStyle = '#4d4c53'
    c.strokeRect(74, 103, 108, 64)
  })
  const tags = products.map((t) => plaque(t, '', '#fffdf8', '#1e1e20', 264, 72))
  for (const [index, stand] of appleTables.entries()) {
    const p = b.at(stand),
      { w, d } = stand
    const y = index % 2 ? 0.88 : 0.78,
      type = (index + Math.floor(index / 5)) % 5
    p.block(0, y - 0.058, 0, w, 0.116, d, maple, wood)
    p.block(0, y - 0.15, 0, w - 0.44, 0.116, 0.19, 0xc4945a, wood)
    p.block(0, y, 0, w - 0.51, 0.008, 0.035, 0xb38457, wood)
    for (const s of [-1, 1]) {
      for (const r of [-1, 1]) {
        const x = s * (w / 2 - 0.097),
          z = r * (d / 2 - 0.092)
        p.block(x, (y - 0.116) / 2, z, 0.18, y - 0.116, 0.18, maple, wood)
        contact(p, x, 0, z, 0.71, 0.63)
      }
      const row = p.at({ x: 0, z: 0, yaw: s < 0 ? pi : 0 })
      const count = type === 4 ? 3 : type === 2 ? 5 : 6
      for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * (type === 4 ? 1.15 : 0.7)
        device(row.at({ x, z: 0, yaw: 0 }), y, type, i, faces[(i + index) % 4], keyboard)
        row.stamp(tags[type], x, y + 0.004, 0.693, 0.158, 0.048, 0, -side)
      }
    }
    contact(p, 0, 0, 0, w * 1.2, d * 1.53)
  }
}

function wallBays(b: Shop) {
  const screens = [0, 1].map((channel) =>
    b.screen(944, 556, 8, (c, frame) => {
      const i = frame + channel
      c.scale(944 / 1024, 556 / 600)
      const name = ['iPad', 'Mac', 'iPhone'][i % 3]
      c.fillStyle = channel ? '#191821' : i % 2 ? '#f7e9df' : '#f5f7ff'
      c.fillRect(0, 0, 1024, 600)
      label(c, name, 208, 288, 78, channel ? '#fffef8' : '#202126', 620, 'center', 348)
      for (let k = 0; k < 2; k++) {
        const w = name === 'iPad' ? 390 : name === 'Mac' ? 450 : 206,
          h = name === 'Mac' ? 288 : 410
        c.save()
        c.translate(633 + k * 90, 257 + k * 84)
        c.rotate(k ? 0.32 : -0.24)
        c.translate(-w / 2, -h / 2)
        c.fillStyle = '#1d2025'
        c.beginPath()
        c.roundRect(-9, -9, w + 18, h + 18, 21)
        c.fill()
        c.beginPath()
        c.roundRect(0, 0, w, h, 14)
        c.clip()
        ribbons(c, w, h, i + k)
        c.restore()
      }
    }),
  )
  const session = print(752, 442, (c, w, h) => {
    ribbons(c, w, h, 1)
    c.fillStyle = '#0c15297a'
    c.fillRect(0, 0, w, h)
    label(c, 'Today at Apple', w / 2, 178, 76, '#fff', 640, 'center')
    label(c, '写真    /    ビデオ    /    アート', w / 2, 283, 35, '#fff', 540, 'center')
  })
  const small = ['アクセサリ', 'Apple Watch', 'iPhone', 'AirPods', 'Apple Vision Pro'].map((name) =>
    plaque(name, '', '', '#272320', 428, 85),
  )
  const colors = [0xe7d4c9, 0x687e9a, 0xedd19a, 0xaca78d, 0x2c3346, 0xc97468, 0x848582, 0x93b3ba]
  const pbrOak = oscRetailPbr().warmOak
  const paleOakTint = 0xf4e4ca
  for (const f of avenues) {
    const r = b.at(f),
      i = f.x < 0 ? 0 : 1
    const bays = i ? [4, 3, 2, 1, 0] : f.z > -14 ? [0, 1] : [2, 3, 4]
    const w = f.w / bays.length
    for (const [j, n] of bays.entries()) {
      const p = r.at({ x: (j + 0.5 - bays.length / 2) * w, z: 0, yaw: 0 })
      p.block(0, 2.42, -0.466, w - 0.022, 4.82, 0.15, paleOakTint, pbrOak)
      p.block(0, 3.967, -0.108, w - 0.017, 1.674, 0.79, paleOakTint, pbrOak)
      p.block(-w / 2, 1.59, -0.09, 0.09, 3.13, 0.95, paleOakTint, pbrOak)
      p.light(0, 3.92, 0.296, w, 1.61)
      if (n === 0 || n === 3) {
        const width = w - 0.411,
          height = width * 0.59
        p.block(0, 1.774, 0.074, w - 0.126, 3.055, 0.643, paleOakTint, pbrOak)
        p.block(0, 1.787, 0.391, width + 0.056, height + 0.066, 0.037, 0x231c17, steel)
        if (n === 3 && i === 0) p.stamp(session, 0, 1.79, 0.415, width, height)
        else p.wall(0, 1.79, 0.415, width, height, 0, screens[n === 3 ? 0 : i])
        continue
      }
      p.block(0, 0.378, 0.017, w - 0.042, 0.751, 0.88, maple, wood)
      for (let k = -2; k <= 2; k++)
        p.block((k * w) / 5, 0.44, 0.452, w / 5 - 0.027, 0.564, 0.04, 0xecc89a, wood)
      const product = (i ? [0, 2, 3, 0, 0] : [0, 1, 0, 0, 4])[n]
      p.stamp(small[product], 0, 2.72, -0.378, 2.37, 0.478)
      for (let row = 0; row < 4; row++) {
        const y = 0.91 + row * 0.396
        ledge(p, 0, y, 0, w - 0.14, 0.765, 0xe8c291)
        const count = [18, 15, 16, 11, 8][product]
        for (let k = 0; k < count; k++) {
          const x = ((k - (count - 1) / 2) * (w - 0.552)) / count,
            tint = colors[(k + row + n) % colors.length]
          if (product === 4) {
            p.soft(x, y + 0.086, 0.085, 0.358, 0.17, 0.368, bone, glaze)
            p.oval(x, y + 0.215, 0.134, 0.243, 0.134, 0.22, silver, glaze)
            p.oval(x, y + 0.219, 0.179, 0.241, 0.12, 0.17, 0x283740, steel)
          } else if (product === 3) {
            p.block(x, y + 0.107, 0.058, 0.254, 0.207, 0.274, 0xfffcf1, glaze)
            p.soft(x, y + 0.256, 0.087, 0.151, 0.101, 0.081, 0xfefefc, glaze)
            p.block(x, y + 0.27, 0.128, 0.132, 0.005, 0.001, 0x655e55)
          } else if (product === 1) {
            p.oval(x, y + 0.121, 0.115, 0.17, 0.23, 0.08, tint, glaze)
            p.soft(x, y + 0.129, 0.159, 0.097, 0.113, 0.025, 0x2b2b30, steel)
          } else {
            p.block(x, y + 0.142, 0.07, 0.203, 0.278, 0.109, 0xf0ece3)
            p.soft(x, y + 0.151, 0.13, 0.125, 0.208, 0.028, tint, glaze)
            p.round(x, y + 0.252, 0.062, 0.018, 0.075, silver, steel)
          }
        }
      }
    }
  }
}

function service(b: Shop) {
  const geniusSign = print(320, 256, (c, w) => {
    c.strokeStyle = '#302721'
    c.lineWidth = 6
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      c.ellipse(w / 2, 96, 79, 28, (i * pi) / 3, 0, 2 * pi)
      c.stroke()
    }
    label(c, 'Genius Bar', w / 2, 213, 49, '#2c241b', 550, 'center', 298)
  })
  const bagSign = print(320, 256, (c, w) => {
    c.strokeStyle = '#302721'
    c.lineWidth = 7
    c.beginPath()
    c.arc(w / 2, 53, 31, pi, 2 * pi)
    c.roundRect(91, 53, 138, 118, 15)
    c.stroke()
    label(c, 'Pickup', w / 2, 213, 54, '#2c241b', 540, 'center')
  })
  const pbrOak = oscRetailPbr().warmOak
  const paleOakTint = 0xf4e4ca
  for (const [i, f] of [genius, pickup].entries()) {
    const p = b.at(f)
    const part = f.w / (i ? 2 : 4)
    for (let k = 0; k < (i ? 2 : 4); k++) {
      const x = (k + 0.5) * part - f.w / 2
      p.block(x, 2.401, -1.255, part - 0.012, 4.796, 0.36, paleOakTint, pbrOak)
      p.block(x, 3.934, -0.182, part - 0.018, 1.734, 1.847, paleOakTint, pbrOak)
      p.light(x, 3.92, 0.75, part, 1.68)
      p.block(x - part / 2, 1.547, -0.182, 0.092, 3.09, 1.847, paleOakTint, pbrOak)
      p.stamp(i ? bagSign : geniusSign, x, 2.198, -1.064, 1.05, 0.86)
      p.block(x, 2.994, -0.19, part - 0.15, 0.03, 0.109, 0xfffcdc, glow)
      const top = !i && k < 2 ? 0.772 : 1.026
      p.block(x, top / 2, 0.278, part - 0.092, top, 0.859, 0xcf9f69, wood)
      p.block(x, top, 0.378, part - 0.082, 0.092, 0.97, maple, wood)
      p.block(x, top + 0.061, 0.364, 0.331, 0.029, 0.212, 0x444340, steel)
      if (i) {
        for (let j = 0; j < 3; j++)
          p.soft(x + 0.813, top + 0.082 + j * 0.067, 0.38, 0.341, 0.065, 0.245, bone, glaze)
        continue
      }
      for (const off of [-1.19, 0, 1.19]) {
        const y = top - 0.265
        p.soft(x + off, y, 1.284, 0.43, 0.054, 0.39, maple, wood)
        for (const s of [-1, 1])
          for (const t of [-1, 1]) {
            p.pipe(
              x + off + s * 0.19,
              0.012,
              1.284 + t * 0.171,
              x + off + s * 0.127,
              y,
              1.284 + t * 0.108,
              0.021,
              silver,
              steel,
            )
          }
        p.pipe(x + off - 0.17, 0.21, 1.431, x + off + 0.17, 0.21, 1.431, 0.016, silver, steel)
        contact(p, x + off, 0, 1.284, 0.84, 0.821)
      }
    }
  }
}

export function appleStore(b: Shop) {
  const { h, d, w, radius } = apple
  const mark = print(304, 352, (c) => {
    c.fillStyle = '#fffef8'
    c.beginPath()
    c.moveTo(154, 98)
    c.bezierCurveTo(30, 30, -20, 176, 77, 311)
    c.bezierCurveTo(103, 344, 121, 309, 154, 311)
    c.bezierCurveTo(199, 311, 218, 363, 274, 238)
    c.bezierCurveTo(222, 212, 218, 159, 266, 122)
    c.bezierCurveTo(238, 76, 197, 73, 154, 98)
    c.fill()
    c.beginPath()
    c.ellipse(179, 45, 45, 19, -0.85, 0, 2 * pi)
    c.fill()
  })
  const name = plaque('Apple 梅田', '', '', '#fffff8', 600, 120)
  b.stamp(mark, 6.374, 2.58, -0.123, 1.58, 1.82)
  b.stamp(name, 6.374, 1.31, -0.122, 2.08, 0.431)
  const pbrOak = oscRetailPbr().warmOak
  for (const f of apple.walls.filter((wall) => wall.x < -13)) {
    const p = b.at({ x: f.x - 0.104, z: f.z, yaw: -side })
    const count = Math.ceil(f.w / 1.617)
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5 - count / 2) * f.w) / count
      p.block(x, h / 2, 0, f.w / count - 0.013, h - 0.094, 0.007, 0xe8cfb0, pbrOak)
      p.light(x, 3.921, 0.004, f.w / count, 2.064)
    }
    if (f.z > -14) p.stamp(mark, 0, 2.443, 0.011, 1.773, 2.044)
  }
  const west = b.at(apple.doors[1])
  west.block(0, 4.032, -0.227, 3.349, 1.971, 0.61, 0xf4e4ca, pbrOak)
  west.stamp(name, 0, 3.722, 0.087, 2.756, 0.613)
  west.block(0, 3.031, -0.227, 3.241, 0.037, 0.144, 0xffe6b2, glow)
  for (let i = -19; i <= 19; i++) {
    const x = i * 0.669,
      corner = Math.max(0, Math.abs(x) - w / 2 + radius + 0.14)
    const end = -0.34 - radius + Math.sqrt(radius ** 2 - corner ** 2)
    b.block(x, h - 0.313, (end - d) / 2, 0.136, 0.3, d + end - 0.16, 0xfae8cc, pbrOak)
    if (i % 3 === 0) {
      for (let j = 0; j < 9; j++) downlight(b, x + 0.32, 4.79, -4.32 - 3.57 * j, 0.197)
    }
  }
  for (const s of [-1, 1]) b.block(s * 11.69, h - 0.411, -17.44, 0.074, 0.084, 26.42, 0xfff7da, glow)
  displays(b)
  wallBays(b)
  service(b)
}
