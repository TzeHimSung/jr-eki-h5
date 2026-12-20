import * as T from 'three'
import { canvas, contact, glow, label, random, solid, steel } from '../../../../core/art.ts'
import { muji, clothing, fitting, folded, forms, register, stage, textiles } from './interiorLayout.ts'
import { Shop, downlight, glaze, ledge, pi, plaque, side, terminal, wood } from './interiorArt.ts'

const oak = 0xc79b68,
  pine = 0xe4bf87,
  black = 0x3b3b38,
  ecru = 0xe8dfc7
const cotton = [0xede6d6, 0xb1b2ab, 0x586558, 0x9e8069, 0x805048, 0x474b52, 0x313e4f, 0x283033]
const sections = ['婦人', '紳士', 'ニット', 'シャツ', 'アウター', '靴下', 'マフラー', 'ReMUJI']
const sizeTag = plaque('無印良品', 'M    綿', '#efe5d2', '#502c21', 108, 80)
const fabric = new T.MeshStandardMaterial({
  roughness: 0.92,
  map: canvas(256, 256, (c) => {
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

function coat(p: Shop, y: number, color: number, scale = 1, thick = 1, style = 0) {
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
      p.block(0.003, y + (0.079 + j * 0.115) * scale, thick * 0.05, 0.011, 0.011, 0.008, ecru)
  }
  p.stamp(sizeTag, 0.081 * scale, y + 0.497 * scale, thick * 0.046 + 0.004, 0.052, 0.073)
}

function mannequin(b: Shop, x: number, y: number, z: number, i: number, scale: number) {
  const p = b.at({ x, z, yaw: ((i % 3) - 1) * 0.26 })
  const tint = cotton[(3 * i + 1) % cotton.length]
  p.round(0, y + 0.019, 0, 0.53 * scale, 0.038, 0x9d927e, steel)
  for (const s of [-1, 1]) {
    const foot = s * 0.107 * scale
    p.soft(foot, y + 0.102 * scale, 0.047, 0.142 * scale, 0.124 * scale, 0.302 * scale, 0x49372e)
    p.pipe(
      foot,
      y + 0.117 * scale,
      0,
      s * 0.081 * scale,
      y + 0.921 * scale,
      0,
      0.154 * scale,
      cotton[6 - (i % 6)],
    )
    p.oval(s * 0.283 * scale, y + 0.793 * scale, 0, 0.092 * scale, 0.144 * scale, 0.11 * scale, ecru)
  }
  coat(p, y + 0.702 * scale, tint, scale * 1.076, 2.99 * scale)
  p.round(0, y + 1.47 * scale, 0, 0.124 * scale, 0.208 * scale, ecru)
  p.oval(0, y + 1.641 * scale, 0, 0.196 * scale, 0.274 * scale, 0.224 * scale, ecru)
  p.oval(0, y + 1.744 * scale, -0.014, 0.234 * scale, 0.188 * scale, 0.26 * scale, cotton[4 + (i % 3)])
  p.round(0, y + 1.697 * scale, -0.014, 0.244 * scale, 0.053 * scale, cotton[4 + (i % 3)])
  p.oval(0, y + 1.461 * scale, 0, 0.351 * scale, 0.152 * scale, 0.377 * scale, cotton[i % 6])
  p.block(
    -0.084 * scale,
    y + 1.238 * scale,
    0.158 * scale,
    0.127 * scale,
    0.455 * scale,
    0.043,
    cotton[i % 6],
  )
  for (let j = 0; j < 5; j++)
    p.block((-0.131 + j * 0.024) * scale, y + 0.98 * scale, 0.156 * scale, 0.012, 0.092, 0.016, cotton[i % 6])
}

function clothingFloor(b: Shop) {
  const rng = random(2240)
  const tags = sections.map((t) => plaque(t, '', '#f9f3e7', '#423526', 208, 72))
  for (const [index, f] of clothing.entries()) {
    const p = b.at(f)
    p.block(0, 0.127, 0, f.w, 0.12, f.d, oak, wood)
    p.block(0, 0.053, 0, f.w - 0.22, 0.104, f.d - 0.19, black)
    for (const x of [-2.086, 0, 2.086]) p.block(x, 0.944, 0, 0.048, 1.772, 0.048, black, steel)
    p.pipe(-2.14, 1.719, 0, 2.14, 1.719, 0, 0.037, 0xc9bfac, steel)
    for (let i = 0; i < 18; i++) {
      const x = (i - 8.5) * 0.217
      const coatRack = p.at({ x, z: 0, yaw: i === 0 || i === 17 ? 1.2 : 1.352 + rng() * 0.19 })
      const color = cotton[(Math.floor(i / 3) + index * 3) % cotton.length]
      const size = 0.96 + rng() * 0.13
      coatRack.pipe(0, 1.568, 0, 0, 1.747, 0, 0.012, 0xccb882, steel)
      for (const s of [-1, 1]) coatRack.pipe(0, 1.628, 0, s * 0.206, 1.521, 0, 0.034, pine)
      coat(coatRack, 1.552 - 0.695 * size, color, size, 1.15, index % 3)
    }
    ledge(p, 0, 1.908, 0, f.w, 0.776, pine)
    p.stamp(tags[[3, 4, 2, 0, 7, 1, 4, 3, 2, 0][index]], 0, 1.905, 0.399, 0.785, 0.236)
    for (let i = -4; i <= 4; i++) {
      for (let j = 0; j < 2; j++)
        p.block(
          i * 0.441,
          1.955 + j * 0.081,
          0,
          0.388,
          0.079,
          0.341,
          cotton[(i + index + 8) % cotton.length],
          fabric,
        )
    }
    contact(p, 0, 0, 0, f.w * 1.2, f.d * 2.04)
  }
  for (const [index, f] of folded.entries()) {
    const p = b.at(f)
    for (const x of [-2.23, 0, 2.23])
      for (const z of [-0.782, 0.782]) p.block(x, 0.382, z, 0.081, 0.762, 0.081, black, steel)
    for (const y of [0.207, 0.752]) ledge(p, 0, y, 0, f.w, f.d, oak)
    for (const s of [-1, 1]) {
      const q = p.at({ x: 0, z: 0, yaw: s === 1 ? 0 : pi })
      q.stamp(tags[(index + 1) % tags.length], 0, 0.631, 0.881, 0.671, 0.225)
      for (let j = -4; j <= 4; j++) {
        const x = j * 0.501
        q.block(x, 0.37, 0.437, 0.442, 0.329, 0.56, 0xa58e6c, wood)
        q.block(x, 0.425, 0.717, 0.138, 0.046, 0.009, 0x4d3c2d)
        const height = 3 + Math.floor(rng() * 3)
        const color = cotton[(index + Math.floor(j * 0.5) + 8) % cotton.length]
        for (let i = 0; i < height; i++) {
          const y = 0.799 + i * 0.09
          if (i === height - 1) {
            q.soft(x, y, 0.435, 0.433, 0.088, 0.596, color, fabric)
            q.block(x - 0.019, y + 0.046, 0.258, 0.157, 0.018, 0.105, color, fabric)
            for (const s of [-1, 1])
              q.block(x - 0.021 + s * 0.057, y + 0.058, 0.307, 0.063, 0.018, 0.13, color, fabric, s * 0.472)
            q.stamp(sizeTag, x + 0.105, y + 0.045, 0.456, 0.093, 0.119, 0, -side)
          } else
            q.block(x, y, 0.428 + rng() * 0.034, 0.424, 0.085, 0.579, color, fabric, (rng() - 0.5) * 0.062)
        }
        q.block(x + 0.11, 0.773 + 0.045 * height, 0.744, 0.054, 0.089 * height, 0.013, ecru)
      }
    }
    contact(p, 0, 0, 0, f.w * 1.22, f.d * 1.43)
  }
  for (const [i, f] of textiles.entries()) {
    const r = b.at(f)
    for (let j = 0; j < 8; j++) {
      const w = f.w / 8,
        p = r.at({ x: w * (j - 3.5), z: 0, yaw: 0 })
      p.block(0, 1.84, -0.407, w - 0.015, 3.669, 0.225, 0x845f40, wood)
      p.block(-w / 2 + 0.025, 1.665, 0.015, 0.049, 3.32, 1.07, 0x524339, steel)
      p.block(0, 0.37, 0, w - 0.046, 0.739, 0.961, oak, wood)
      p.stamp(tags[(i * 3 + j) % tags.length], 0, 3.166, -0.266, 1.587, 0.493)
      p.light(0, 2.412, -0.221, w - 0.12, 2.47)
      for (let k = 0; k < 4; k++) {
        const y = 0.785 + k * 0.526
        ledge(p, 0, y, 0.074, w - 0.054, 0.83, pine)
        for (let n = 0; n < 8; n++) {
          const x = 0.467 * (n - 3.5)
          for (let a = 0; a < 3; a++) {
            const tint = cotton[(Math.floor(n / 2) + j + i * 4 + k) % cotton.length]
            p.block(x, y + 0.066 + a * 0.123, 0.158 + rng() * 0.071, 0.408, 0.119, 0.502, tint, fabric)
          }
        }
      }
    }
  }
}

function stageDisplay(b: Shop) {
  const p = b.at(stage),
    m = b.at(forms)
  for (const [root, w, d] of [
    [p, stage.w, stage.d],
    [m, forms.w, forms.d],
  ] as const) {
    root.block(0, 0.091, 0, w, 0.18, d, oak, wood)
    root.block(0, 0.18, 0, w - 0.017, 0.022, d - 0.018, pine, wood)
    root.block(0, 0.061, d / 2, w - 0.15, 0.024, 0.021, 0xffe1a6, glow)
  }
  mannequin(m, -2.393, 0.194, 0.97, 1, 1.094)
  mannequin(m, -1.19, 0.194, 1.274, 2, 0.81)
  mannequin(m, 0.065, 0.194, 0.82, 3, 1.035)
  mannequin(m, 1.335, 0.194, 1.29, 4, 0.948)
  mannequin(m, 2.626, 0.194, 0.832, 5, 1.063)
  const weave = b.screen(968, 408, 12, (c, i) => {
    c.fillStyle = ['#cbd1c0', '#e6ceac', '#b3c7ce'][i % 3]
    c.fillRect(0, 0, 968, 408)
    c.save()
    c.translate(703, 157)
    c.rotate(0.33)
    c.fillStyle = ['#8d4b49', '#595d53', '#324851'][i % 3]
    c.fillRect(-142, -362, 364, 704)
    for (let j = -126; j < 220; j += 18) {
      for (let k = -291; k <= 347; k += 24)
        for (const s of [-1, 1]) {
          c.fillStyle = s < 0 ? '#fff8d432' : '#190f0e51'
          c.beginPath()
          c.ellipse(j + s * 4, k, 3.9, 11.5, s * 0.254, 0, 2 * pi)
          c.fill()
        }
    }
    c.restore()
    label(c, '無印良品', 59, 77, 38, '#6d2a35')
    label(c, ['冬の装い', '冬のニット', '冬の小物'][i % 3], 55, 204, 88, '#353525')
    label(c, 'グランフロント大阪', 59, 342, 31, '#423b2b')
  })
  m.block(0, 1.644, -0.867, 6.405, 2.91, 0.172, 0x383730)
  m.wall(0, 1.646, -0.774, 6.28, 2.648, 0, weave)
  m.block(0, 2.532, -1.059, 4.78, 0.446, 0.216, black)
  m.stamp(plaque('ReMUJI', '', '', '#f8efe0', 384, 84), 0, 2.527, -1.176, 2.43, 0.423, pi)
  m.pipe(-3.019, 2.051, -1.236, 3.019, 2.051, -1.236, 0.043, black, steel)
  for (const s of [-1, 1]) m.block(s * 3.006, 2.051, -1.049, 0.043, 0.043, 0.445, black, steel)
  for (let i = 0; i < 7; i++) {
    const hook = m.at({ x: (i - 3) * 0.849, z: -1.236, yaw: pi })
    hook.pipe(0, 1.845, 0, 0, 2.076, 0, 0.021, 0xd4ba87, steel)
    coat(hook, 0.983, cotton[i], 1.24, 1.55, i % 3)
  }
  p.block(-0.41, 0.222, 0.186, 5.56, 0.053, 3.566, 0x9a8671)
  p.soft(-0.735, 0.51, -0.697, 3.87, 0.505, 1.43, 0xd1c4ae)
  for (const s of [-1, 1]) p.soft(-0.735 + s * 1.873, 0.746, -0.697, 0.279, 0.738, 1.41, 0xd7cbb3)
  for (let i = -1; i <= 1; i++) {
    p.soft(-0.735 + i * 1.134, 0.812, -0.518, 1.121, 0.22, 1.051, 0xe3d9c8)
    p.soft(-0.735 + i * 1.134, 1.074, -1.28, 1.123, 0.977, 0.312, 0xe2d5c3, solid, 0, -0.121)
  }
  p.soft(-1.913, 1.217, -0.884, 0.605, 0.611, 0.276, 0x837767, solid, 0.32, -0.17)
  p.block(0.09, 0.943, -0.57, 0.591, 0.063, 1.096, 0x7d4e44)
  p.block(0.09, 0.746, -0.024, 0.591, 0.441, 0.053, 0x7d4e44)
  p.round(-0.342, 0.697, 1.219, 1.42, 0.096, oak, wood)
  for (const x of [-0.824, 0.135]) for (const z of [0.978, 1.46]) p.round(x, 0.468, z, 0.06, 0.443, oak, wood)
  p.soft(-0.673, 0.79, 1.242, 0.38, 0.076, 0.28, ecru)
  p.round(-0.021, 0.842, 1.218, 0.142, 0.19, ecru, glaze)
  p.round(-0.021, 0.939, 1.218, 0.117, 0.004, 0x5c3921, glaze)
  p.round(-3.243, 0.22, -0.898, 0.51, 0.064, black, steel)
  p.round(-3.243, 1.3, -0.898, 0.037, 2.17, black, steel)
  p.round(-3.243, 2.24, -0.898, 0.748, 0.514, 0xffdda2, glow)
  p.round(2.69, 0.61, -0.934, 0.843, 0.812, 0xa28d72, wood)
  const rng = random(1702)
  for (let i = 0; i < 26; i++) {
    const a = rng() * 2 * pi,
      x = 2.69 + 0.612 * Math.sin(a),
      z = -0.934 + 0.555 * Math.cos(a),
      y = 1.244 + rng() * 1.38
    p.pipe(2.69, 0.942, -0.934, x, y, z, 0.018, 0x4c5839)
    p.oval(x, y, z, 0.25, 0.113, 0.577, i % 2 ? 0x4e7744 : 0x698050, solid, a)
  }
}

export function mujiStore(b: Shop) {
  const sign = plaque('無印良品', '', '#731627', '#fffef6', 870, 161)
  const checkout = plaque('お会計', 'CASHIER', '#4b453e', '#fdf5dc')
  const fittingSign = plaque('試着室', 'FITTING ROOM', '#4b453e', '#fdf5dc')
  const { h, w, d } = muji
  for (let i = -8; i <= 8; i++) {
    const x = i * 2.326
    b.block(x, h - 0.344, -d / 2 - 0.164, 0.161, 0.331, d - 0.55, 0xe6e0d4)
    if (i % 3 === 0)
      b.pipe(x + 0.493, h - 0.458, -0.708, x + 0.493, h - 0.458, -d + 0.776, 0.431, 0xb8b7b0, steel)
    for (let j = 1; j < 11; j++) {
      const z = -3.471 * j
      b.block(x, 4.461, z, 0.064, 0.694, 0.063, black, steel)
      downlight(b, x, 4.068, z)
      if (i === 0) b.block(x, 4.221, z, w - 0.28, 0.071, 0.058, black, steel)
    }
  }
  for (const s of [-1, 1]) b.block(s * 10.21, 4.357, -19.1, 0.129, 0.119, 37.6, 0xffefd5, glow)
  b.block(0, 4.246, -0.236, 7.84, 1.426, 0.282, 0x721b28)
  b.stamp(sign, 0, 4.246, -0.086, 7.78, 1.401)
  b.stamp(sign, 0, 4.246, -0.387, 7.78, 1.401, pi)
  const p = b.at(fitting),
    q = b.at(register)
  for (let j = 0; j < 6; j++) {
    const x = (j - 2.5) * 3.2
    p.block(x, 1.666, 0, 3.18, 3.332, 3.858, oak, wood)
    p.block(x, 1.272, 1.941, 2.54, 2.544, 0.021, 0x483827)
    for (let k = -7; k <= 7; k++)
      p.block(x + k * 0.154, 1.324, 1.944, 0.153, 2.355, 0.059, k % 2 ? 0x726b63 : 0x92887a, solid, 0.059 * k)
    q.block(x, 1.657, -1.38, 3.18, 3.307, 0.582, pine, wood)
    q.block(x, 0.498, 1.379, 3.19, 0.996, 0.993, oak, wood)
    ledge(q, x, 1.033, 1.348, 3.202, 1.114, pine)
    terminal(q, x, 1.034, 1.315, sign)
    for (let i = 0; i < 3; i++)
      q.block(x - 0.838, 1.132 + i * 0.17, 1.392, 0.431, 0.167, 0.334, 0xb2875c, wood)
  }
  p.stamp(fittingSign, 0, 2.95, 1.944, 3.12, 0.713)
  q.stamp(checkout, 0, 2.413, -1.077, 4.39, 1.02)
  q.stamp(sign, 0, 3.904, -1.046, 5.22, 0.962)
  stageDisplay(b)
  clothingFloor(b)
}
