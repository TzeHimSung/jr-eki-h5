import * as T from 'three'
import { glow, label, solid, steel, warm } from '../../../../core/art.ts'
import { localPoint } from '../../../../core/world.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { Shop, plaque, print, windowGlass, wood } from '../interiors/interiorArt.ts'
import { restaurants, type Restaurant } from './northDiningLayout.ts'

const pi = Math.PI,
  porcelain = 0xfff6df,
  black = 0x272324,
  bronze = 0xb39767
const bowl = new T.CylinderGeometry(0.5, 0.271, 1, 18)
const shade = new T.CylinderGeometry(0.29, 0.5, 1, 12)

function specialties(b: Shop, { kind, dish }: Restaurant, i: number, h: number) {
  const sauce = 0xae4d24
  b.round(0, h + 0.018, 0, 0.393, 0.032, kind === 'sushi' ? black : porcelain)
  if (kind === 'noodles' || kind === 'hotpot' || kind === 'curry' || kind === 'korean') {
    const hot = kind === 'hotpot'
    b.block(0, h + 0.092, 0, 0.322, 0.128, 0.322, hot ? black : 0x885844, solid, 0, 0, 0, bowl)
    b.round(0, h + 0.157, 0, 0.298, 0.013, kind === 'curry' ? 0xd87a23 : 0x7e4428)
    for (let j = 0; j < 13; j++) {
      const a = j * 2.39,
        r = Math.sqrt(j / 13) * 0.111
      b.oval(
        Math.sin(a) * r,
        h + 0.181 + (0.11 - r) * 0.49,
        Math.cos(a) * r,
        0.071,
        0.046,
        0.059,
        [0xe4ac56, 0x8baf50, 0xf2dbb1, sauce, 0x568639][(j + i) % 5],
        solid,
        a,
      )
    }
    if (hot) for (const d of [-1, 1]) b.block(0.163 * d, h + 0.142, 0, 0.05, 0.02, 0.061, black)
  } else if (dish === '牡蠣') {
    for (let j = 0; j < 5; j++) {
      const a = pi * 0.4 * j
      const u = Math.cos(a) * 0.109,
        v = Math.sin(a) * 0.109
      b.oval(u, h + 0.054, v, 0.082, 0.046, 0.144, 0x67584d, solid, pi / 2 - a)
      b.oval(u, h + 0.076, v, 0.069, 0.024, 0.126, porcelain, solid, pi / 2 - a)
      b.oval(u, h + 0.094, v, 0.056, 0.025, 0.081, 0xba9878, solid, pi / 2 - a)
    }
    b.oval(0, h + 0.077, 0, 0.068, 0.05, 0.084, 0xf9c729)
  } else if (kind === 'sushi' || kind === 'seafood') {
    for (let j = 0; j < 6; j++) {
      const x = ((j % 3) - 1) * 0.09,
        z = j > 2 ? 0.071 : -0.071
      b.oval(x, h + 0.065, z, 0.077, 0.051, 0.116, porcelain)
      b.oval(x, h + 0.097, z, 0.089, 0.026, 0.129, [0xdb7a47, 0xeee5cc, 0xa6372b, 0x685b40][(j + i) % 4])
    }
  } else if (kind === 'beer' || kind === 'cafe') {
    b.round(0, h + 0.093, 0, 0.141, 0.132, kind === 'beer' ? 0xd5902a : porcelain)
    b.round(0, h + 0.158, 0, 0.129, 0.014, kind === 'beer' ? porcelain : 0x573221)
    b.round(0.025, h + 0.17, 0, 0.067, 0.011, 0xecc59f)
    b.block(0.089, h + 0.095, 0, 0.043, 0.082, 0.032, porcelain)
    b.round(-0.137, h + 0.055, 0, 0.089, 0.04, 0xcb7836)
  } else if (kind === 'italian' && dish !== 'ピッツァ') {
    for (let j = 0; j < 6; j++) {
      const a = (j * pi) / 3
      b.oval(
        Math.cos(a) * 0.043,
        h + 0.064 + j * 0.009,
        Math.sin(a) * 0.042,
        0.189,
        0.044,
        0.111,
        j % 2 ? 0xf6c05c : 0xe59426,
        solid,
        a,
      )
    }
    for (const x of [-0.043, 0, 0.043]) b.oval(x, h + 0.132, 0, 0.06, 0.043, 0.085, x ? 0xc53118 : 0x6e9328)
  } else if (kind === 'pancake' || kind === 'italian') {
    b.round(0, h + 0.065, 0, 0.312, 0.061, 0xe19132)
    b.round(0, h + 0.102, 0, 0.279, 0.018, kind === 'pancake' ? 0x754018 : 0xbc4926)
    for (let j = 0; j < 9; j++)
      b.oval(
        Math.cos(j * 2.18) * 0.091,
        h + 0.119,
        Math.sin(j * 2.18) * 0.091,
        0.062,
        0.014,
        0.038,
        j % 3 ? porcelain : 0x447532,
        solid,
        j,
      )
  } else if (kind === 'chinese') {
    b.round(0, h + 0.067, 0, 0.318, 0.067, 0xc4985e)
    for (let j = 0; j < 6; j++) {
      const x = 0.092 * Math.cos((j * pi) / 3),
        z = 0.092 * Math.sin((j * pi) / 3)
      b.oval(x, h + 0.127, z, 0.084, 0.069, 0.084, porcelain)
      b.oval(x, h + 0.162, z, 0.034, 0.03, 0.034, 0xeed19f)
    }
  } else {
    const color = kind === 'fried' ? 0xeb9f37 : kind === 'western' ? 0xf5ba37 : 0x984121
    for (let j = 0; j < 5; j++) {
      b.oval(-0.119 + j * 0.049, h + 0.067, 0, 0.076, 0.065, 0.173, color, solid, 0.125)
      b.block(-0.127 + j * 0.049, h + 0.098, 0, 0.011, 0.006, 0.117, 0x6a391e, solid, 0.125)
    }
    for (let j = 0; j < 6; j++) {
      const a = (j * pi) / 3
      b.oval(
        0.104 + Math.cos(a) * 0.035,
        h + 0.066,
        0.064 * Math.sin(a),
        0.062,
        0.039,
        0.058,
        j % 2 ? 0x70a337 : 0xc6311c,
      )
    }
  }
}

// The public aisle stops at the host's station. The sample case closest
// to it uses the same specialty as the recessed board and table settings.
function restaurant(hall: Shop, room: Restaurant, i: number, floorY: number) {
  const { name, kind, dish, ink, depth: d, width: w } = room
  const b = hall.at(room),
    tint = '#' + ink.toString(16).padStart(6, '0')
  const plaster = archPlasterMat()
  // Check if this 10F restaurant overlaps the lowered central atrium bay ceiling (h0 = 3.537, underside 3.466)
  let lowBay = false
  if (floorY === 39) {
    const corners = [
      [-w / 2, 0],
      [w / 2, 0],
      [-w / 2, -d],
      [w / 2, -d],
    ].map(([u, v]) => localPoint(room.x, room.z, room.yaw, u, v))
    const xMin = Math.min(...corners.map((c) => c[0]))
    const xMax = Math.max(...corners.map((c) => c[0]))
    const zMin = Math.min(...corners.map((c) => c[1]))
    lowBay = xMax > -27.2 && xMin < 19.2 && zMin < -75.8
  }
  const japanese = ['fried', 'hotpot', 'eel', 'pancake', 'sushi', 'noodles', 'seafood'].includes(kind)
  const metal = i % 3 ? bronze : 0x726962
  const finish = japanese
    ? [0xd3a061, 0x6e472c, 0xaa7a51, 0xc6ad81][i % 4]
    : [0x514838, 0xd1af7a, 0xbec2bd, 0x673b21, 0x382b24][i % 5]
  const sign = print(608, 108, (c, W, H) => {
    c.fillStyle = tint
    c.fillRect(0, 0, W, H)
    label(c, name, W / 2, H / 2, 64, '#fff5df', japanese ? 600 : 700, 'center', W * 0.94)
    if (i % 3 === 0) {
      c.fillStyle = '#c9a875'
      c.fillRect(4, 4, W - 8, 3)
      c.fillRect(4, H - 7, W - 8, 3)
    }
  })
  const menu = plaque(dish, '', japanese ? '#f1e3c3' : tint, japanese ? '#38261e' : '#fff7da', 284, 84)
  const h = lowBay ? 3.24 : 3.72,
    usable = Math.min(d, 8.32)
  b.block(0, h / 2, -d + 0.107, w, h, 0.209, finish, wood)
  b.block(0, h / 2, -usable + 0.131, w - 0.12, h, 0.251, ink, wood)
  b.block(0, 0.052, -d / 2, w, 0.096, d - 0.019, 0x906444, wood)
  b.block(0, lowBay ? 3.34 : 3.877, -d / 2, w, lowBay ? 0.2 : 0.321, d, 0x464344, plaster)
  for (const s of [-1, 1]) {
    b.block(s * (w / 2 - 0.061), h / 2, -d / 2, 0.122, h, d, finish, wood)
    const jambH = Math.min(3.158, h - 0.04)
    b.block(s * (w / 2 - 0.119), jambH / 2, -0.138, 0.221, jambH, 0.251, metal, steel)
    b.block(s * (w / 2 - 0.119), jambH * 0.56, -0.013, 0.067, jambH - 0.3, 0.022, 0xffdfa7, glow)
    for (let j = 1; j < Math.min(Math.floor(w / 4), Math.floor(usable / 1.31)); j++)
      b.block(s * w * 0.235, Math.min(1.73, (h - 0.14) / 2), -j * 1.31, 0.079, Math.min(3.31, h - 0.14), 0.079, finish, wood)
  }
  const sw = Math.min(w * 0.825, Math.max(4.75, name.length * 0.576))
  const fasciaH = lowBay ? 0.72 : 1.345
  const fasciaY = lowBay ? 3.06 : 3.386
  b.block(0, fasciaY, -0.284, w, fasciaH, 0.496, ink, wood)
  b.block(0, lowBay ? 2.68 : 2.747, -0.314, w, 0.088, 0.536, bronze, steel)
  b.block(0, lowBay ? 2.62 : 2.683, -0.314, w - 0.233, 0.043, 0.434, 0xffdda2, glow)
  b.stamp(sign, 0, lowBay ? 3.05 : 3.22, -0.029, sw, lowBay ? 0.62 : 0.834)
  const host = -w * 0.142,
    glass = w * 0.204,
    caseWidth = Math.min(w * 0.252, 4.629)
  b.block(host, 0.539, -0.669, 1.453, 0.896, 0.78, finish, wood)
  b.block(host, 1.028, -0.666, 1.486, 0.086, 0.806, black, steel)
  b.block(host - 0.317, 1.227, -0.676, 0.412, 0.319, 0.067, black, steel, 0, -0.232)
  b.block(host - 0.317, 1.237, -0.628, 0.355, 0.263, 0.013, 0xa9bcba, glow, 0, -0.232)
  b.stamp(menu, host, 0.695, -0.275, 1.17, 0.314)
  b.block(host + 0.393, 1.125, -0.608, 0.304, 0.103, 0.173, 0x2c3335)
  const caseHeight = i % 2 ? 1.983 : 1.572
  b.block(glass, 0.361, -0.59, caseWidth, 0.662, 0.932, finish, wood)
  b.block(glass, 0.94, -1.056, caseWidth, caseHeight + 0.39, 0.122, ink, wood)
  b.block(glass, caseHeight + 0.065, -0.59, caseWidth + 0.031, 0.151, 0.988, metal, steel)
  b.block(glass, (caseHeight + 0.68) / 2, -0.123, caseWidth, caseHeight - 0.682, 0.028, 0xc6dbde, windowGlass)
  for (const s of [-1, 1])
    b.block(
      glass + s * (caseWidth / 2 - 0.021),
      (caseHeight + 0.68) / 2,
      -0.124,
      0.041,
      caseHeight - 0.681,
      0.054,
      metal,
      steel,
    )
  for (let k = 0; k < (i % 2 ? 3 : 2); k++) {
    const h = 0.701 + 0.405 * k,
      n = Math.floor((caseWidth - 0.13) / 0.527)
    b.block(glass, h, -0.59, caseWidth - 0.082, 0.035, 0.863, porcelain)
    b.block(glass, h + 0.376, -0.214, caseWidth - 0.083, 0.024, 0.034, warm, glow)
    for (let j = 0; j < n; j++) {
      const x = glass + ((j + 0.5) / n - 0.5) * (caseWidth - 0.15)
      specialties(b.at({ x, z: -0.637, yaw: 0.11 * ((i % 4) - 2) }), room, i + k + j, h + 0.022)
      b.block(x, h + 0.051, -0.286, 0.217, 0.074, 0.024, 0xf3eacd)
    }
  }
  if (japanese) {
    const drape = ink
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.502
      b.block(x, 2.383, -0.347, 0.478, 0.524, 0.045, drape)
      b.block(x, 2.183, -0.317, 0.474, 0.036, 0.019, 0xe1d4a9)
    }
    b.stamp(menu, 0, 2.434, -0.306, 1.991, 0.326)
  } else {
    b.block(-w * 0.332, 1.334, -0.163, w * 0.26, 2.414, 0.028, 0xc8d7dc, windowGlass)
    for (let k = 0; k < 4; k++)
      b.block(-w * (0.457 - 0.084 * k), 1.399, -0.166, 0.038, 2.489, 0.083, metal, steel)
  }
  frontage(b, room, i, japanese, finish, h)
  for (const side of [-1, 1]) {
    const x = w * side * 0.347
    for (let j = 0; j < 2; j++) {
      const z = -usable * (0.417 + j * 0.264)
      b.block(x, 0.456, z, 0.108, 0.745, 0.111, black, steel)
      b.block(x, 0.87, z, 1.424, 0.092, 1.079, 0xb68453, wood)
      for (const s of [-1, 1]) {
        b.block(x + s * 0.855, 0.339, z, 0.461, 0.449, 0.633, ink, wood)
        b.block(x + s * 1.063, 0.703, z, 0.075, 0.477, 0.635, finish, wood)
        b.round(x + 0.37 * s, 0.932, z, 0.271, 0.026, porcelain)
        b.round(x + 0.188 * s, 0.984, z + 0.311, 0.091, 0.145, 0xb9d1da, windowGlass)
      }
      b.pipe(x, h - 0.02, z, x, 2.65, z, 0.036, 0x434141, steel)
      if (japanese) {
        b.oval(x, 2.421, z, 0.387, 0.521, 0.395, i % 2 ? 0xffb778 : 0xfbe6ba, glow)
        for (const a of [-1, 1]) b.round(x, 2.424 + 0.245 * a, z, 0.177, 0.056, black)
      } else {
        b.block(x, 2.486, z, 0.45, 0.315, 0.45, metal, steel, 0, 0, 0, shade)
        b.round(x, 2.324, z, 0.399, 0.029, warm, glow)
      }
    }
  }
}
function frontage(b: Shop, r: Restaurant, i: number, japanese: boolean, finish: number, roomH: number) {
  const { width: w, depth: d, dish, ink, kind } = r
  const accent = '#' + ink.toString(16).padStart(6, '0')
  const menu = print(304, 432, (c, W, H) => {
    c.fillStyle = '#f4eddd'
    c.fillRect(0, 0, W, H)
    c.fillStyle = accent
    c.fillRect(0, 0, W, 72)
    label(c, dish, W / 2, 38, 42, '#fff4de', 600, 'center', W - 27)
    for (let k = 0; k < 3; k++) {
      const y = 139 + 114 * k
      c.fillStyle = '#bcaa8c'
      c.fillRect(9, y + 47, W - 18, 1)
      c.fillStyle = k % 2 ? '#f8d791' : '#d3b785'
      c.beginPath()
      c.ellipse(77, y, 56, 37, 0, 0, pi * 2)
      c.fill()
      c.fillStyle = k === 2 ? '#6f3224' : '#faf0da'
      c.beginPath()
      c.ellipse(77, y - 2, 49, 29, 0, 0, pi * 2)
      c.fill()
      for (let j = 0; j < 9; j++) {
        c.fillStyle = [accent, '#daa631', '#b74d28', '#547739'][(j + i + k) % 4]
        c.beginPath()
        c.ellipse(77 + Math.sin(j * 2.4) * 23, y - 3 + Math.cos(j * 2.4) * 11, 14, 6, j * 0.3, 0, pi * 2)
        c.fill()
      }
      // Lines indicate layout, never a live price list.
      for (let j = 0; j < 5; j++) {
        c.fillStyle = j ? '#9c8973' : accent
        c.fillRect(151, y - 36 + 14 * j, j ? 78 + ((i + j * 8 + k) % 42) : 123, j ? 4 : 9)
      }
    }
  })
  const u = -w * 0.309
  b.block(u, 0.131, -0.328, 0.726, 0.095, 0.517, black, steel)
  b.block(u, 0.61, -0.307, 0.067, 0.937, 0.067, bronze, steel)
  b.block(u, 1.193, -0.328, 0.81, 1.104, 0.067, ink, wood, 0, -0.142)
  b.stamp(menu, u, 1.195, -0.282, 0.748, 1.049, 0, -0.142)
  const section = Math.min(2.04, w * 0.129)
  for (const side of [-1, 1]) {
    const x = side * (w * 0.5 - section * 0.5 - 0.165)
    b.block(x, 1.404, -0.21, section, 2.684, 0.108, ink, wood)
    const lattice = japanese || kind === 'chinese'
    if (lattice) {
      const n = Math.ceil(section / 0.184)
      for (let j = 0; j < n; j++)
        b.block(x + ((j + 0.5) / n - 0.5) * section, 1.403, -0.116, 0.062, 2.63, 0.079, finish, wood)
      for (const h of [0.199, 0.406, 1.692, 1.886, 2.522])
        b.block(x, h, -0.114, section, 0.048, 0.081, finish, wood)
    } else {
      b.block(x, 1.573, -0.147, 0.947, 1.432, 0.072, bronze, steel)
      b.stamp(menu, x, 1.576, -0.097, 0.894, 1.351)
    }
    if (side < 0) continue
    if (lattice) {
      for (let j = 0; j < 2; j++) {
        const y = 2.281 - j * 0.624
        b.oval(x, y, -0.083, 0.361, 0.517, 0.114, kind === 'chinese' || i % 3 ? 0xe7582d : 0xffdeae, glow)
        for (const k of [-0.19, -0.11, -0.033, 0.05, 0.127, 0.19])
          b.block(x, y + k, -0.026, 0.312 - Math.abs(k) * 0.556, 0.009, 0.012, 0x76402c)
        for (const dir of [-1, 1]) b.block(x, y + dir * 0.237, -0.061, 0.169, 0.064, 0.097, black)
      }
    }
  }
  // Frame the view down the restaurant, and articulate the return wall
  // seen when crossing between dining streets.
  for (const s of [-1, 1]) {
    const n = Math.ceil(d / 1.36)
    const sideH = roomH - 0.06
    for (let j = 0; j < n; j++) {
      const z = (-(j + 0.5) * d) / n
      b.block(s * (w * 0.5 + 0.003), sideH / 2 + 0.04, z, 0.017, sideH, d / n - 0.033, finish, wood)
      b.block(s * (w * 0.5 + 0.004), sideH / 2 + 0.04, z + d / (2 * n), 0.018, sideH, 0.023, black, steel)
    }
    for (const h of [0.125, Math.min(2.92, roomH - 0.42), Math.min(3.37, roomH - 0.08)])
      b.block(s * (w * 0.5 + 0.008), h, -d / 2, 0.022, 0.107, d - 0.018, bronze, steel)
    if (d > 5.12) {
      b.block(s * (w * 0.5 + 0.006), 1.717, -d * 0.48, 0.021, 1.782, 1.236, black, steel)
      b.stamp(menu, s * (w * 0.5 + 0.021), 1.717, -d * 0.48, 1.149, 1.653, (s * pi) / 2)
    }
  }
  const n = Math.ceil(w / 1.286)
  for (let j = 0; j < n; j++) {
    const x = w * (j / n - 0.5)
    b.block(x, roomH / 2, -d - 0.001, 0.021, roomH - 0.02, 0.022, bronze, steel)
    if (j % 3 === 1) {
      b.block(x, 1.914, -d - 0.008, 0.194, 0.871, 0.018, 0x494032, steel)
      b.block(x, 1.914, -d - 0.016, 0.113, 0.718, 0.006, 0xffdb96, glow)
    }
  }
  for (const h of [0.133, Math.min(2.92, roomH - 0.42), Math.min(3.62, roomH - 0.08)])
    b.block(0, h, -d - 0.006, w - 0.01, 0.094, 0.024, black, steel)
  if (japanese || kind === 'cafe') {
    const m = Math.floor(w / 4.4)
    for (let j = 0; j < m; j++) {
      const x = w * ((j + 0.5) / m - 0.5)
      for (let k = -4; k <= 4; k++) b.block(x + k * 0.107, 1.534, -d - 0.005, 0.05, 2.668, 0.027, ink, wood)
    }
  }
  if (kind === 'beer' || kind === 'italian' || kind === 'grill') {
    const z = -Math.min(d, 8.32) + 0.479
    for (let k = 0; k < 3; k++) {
      const h = 1.057 + 0.451 * k
      b.block(0, h, z, 3.403, 0.062, 0.294, finish, wood)
      for (let j = -5; j <= 5; j++) {
        const x = j * 0.285
        b.round(x, h + 0.15, z, 0.105, 0.252, j % 3 ? 0x363c26 : 0x573224)
        b.round(x, h + 0.18, z, 0.107, 0.083, porcelain)
        b.round(x, h + 0.321, z, 0.043, 0.109, 0x332724)
      }
    }
  }
}
export function diningBays(scene: T.Scene, units: Restaurant[] = restaurants, y = 39) {
  const sections = new Map<number, { g: T.Group; b: Shop }>()
  for (const [i, r] of units.entries()) {
    const key = Math.floor(r.x / 48)
    if (!sections.has(key)) {
      const g = new T.Group()
      g.name = 'LUCUA Dining ' + y + ':' + key
      scene.add(g)
      g.position.y = y
      if (y === 56) g.scale.y = 0.894
      sections.set(key, { g, b: new Shop(g) })
    }
    restaurant(sections.get(key)!.b, r, i, y)
  }
  const bays = [...sections].map(([i, { g, b }]) => ({ x: (i + 0.5) * 48, g, detail: b.compile() }))
  return (p: { x: number; y: number; z: number }) => {
    const dz = Math.abs(p.z - (y === 39 ? -82 : 84)),
      rise = Math.abs(p.y - y)
    for (const { x, g, detail } of bays) {
      // The north atrium spans 7F to 10F; at the south tower only
      // adjacent levels share an opening. Retain the opposite landing.
      const dx = Math.abs(p.x - x)
      g.visible = rise < (y === 39 ? 15.1 : 5.25) && dx < 145 && dz < 147
      detail.visible = g.visible && rise < 4.46 && Math.hypot(dx, dz) < 78
    }
  }
}
