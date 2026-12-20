import * as T from 'three'
import { contact, glow, label, random, solid, steel } from '../../../../core/art.ts'
import { snack, stalls, standing } from './interiorLayout.ts'
import {
  Shop,
  downlight,
  glaze,
  pi,
  plaque,
  print,
  side,
  terminal,
  windowGlass,
  wood,
} from './interiorArt.ts'
import { brass, iron, ivory, walnut, waterGlass } from './interiorDining.ts'

const charcoal = 0x39302b,
  ash = 0xd0a373,
  steelGrey = 0xbec4c3
const bowl = new T.CylinderGeometry(0.5, 0.286, 1, 14)
const food = new T.IcosahedronGeometry(0.5, 1)
const frost = new T.MeshStandardMaterial({
  transparent: true,
  opacity: 0.58,
  depthWrite: false,
  roughness: 0.76,
})
const colours = [
  ['#701e16', '#fff7d9'],
  ['#fff5df', '#bc4222'],
  ['#211d19', '#fce1ac'],
  ['#383f45', '#fff8dd'],
  ['#f7eac8', '#533526'],
  ['#952624', '#fff9ed'],
  ['#de9d35', '#35261b'],
  ['#244359', '#fffbea'],
  ['#1d3c52', '#fff6df'],
  ['#9e2721', '#fff4d9'],
  ['#43231e', '#f4ce8f'],
  ['#f8fbf3', '#b52b1e'],
  ['#352923', '#ffda93'],
  ['#fffef5', '#47311a'],
]

function sign(i: number) {
  const [bg, ink] = colours[i],
    { name } = stalls[i]
  return print(stalls[i].w > 8 ? 940 : 657, 144, (c, w, h) => {
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    c.fillStyle = ink
    c.fillRect(0, 0, w, 5)
    c.fillRect(0, h - 5, w, 5)
    if (i % 3 !== 1) {
      c.fillStyle = i === 13 ? '#92743d' : '#cb4124'
      c.beginPath()
      c.arc(62, 70, 38, 0, 2 * pi)
      c.fill()
      label(
        c,
        ['中', '', '焼', '麺', '', '明', '伊', '', '海', '元', '', '麺', '天'][i],
        62,
        71,
        45,
        '#fff8d5',
        700,
        'center',
      )
    }
    c.font = i % 2 ? '700 74px "Yu Mincho",serif' : '800 77px "Meiryo",sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = ink
    c.fillText(name, w * 0.53, 69, w - 169)
    for (let j = 0; j < 5; j++) {
      c.strokeStyle = ink + '7e'
      c.lineWidth = 3
      c.beginPath()
      c.arc(w, h, 31 + j * 14, pi, pi * 1.5)
      c.stroke()
    }
  })
}

function foodPrint(i: number) {
  return print(274, 188, (c, w, h) => {
    const ground = c.createLinearGradient(0, 0, 0, 142)
    ground.addColorStop(0, i % 2 ? '#5a3625' : '#332728')
    ground.addColorStop(1, i % 2 ? '#8d593d' : '#775243')
    c.fillStyle = ground
    c.fillRect(0, 0, w, h)
    const dot = (x: number, y: number, a: number, b: number, color: string, angle = 0) => {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(x, y, a, b, angle, 0, 2 * pi)
      c.fill()
    }
    dot(139, 91, 108, 52, '#2b161298')
    dot(134, 84, 97, 57, '#6f4737')
    dot(134, 76, 106, 57, '#faf5db')
    dot(134, 76, 94, 49, i % 3 === 1 ? '#e8c176' : '#b4672e')
    const rng = random(444 + i)
    if ([0, 3, 4, 6, 11].includes(i)) {
      for (let j = 0; j < 21; j++) {
        c.lineWidth = 1.6
        c.strokeStyle = j % 2 ? '#f5cf7e' : '#fff7ba'
        c.beginPath()
        c.ellipse(134 + (rng() - 0.55) * 48, 79 + rng() * 15, 50, 11, (rng() - 0.5) * 0.77, 0, 2 * pi)
        c.stroke()
      }
      if (i === 3 || i === 4) {
        dot(109, 61, 48, 28, '#db923b', 0.19)
        for (let j = 0; j < 35; j++) dot(78 + rng() * 67, 47 + rng() * 27, 3, 2, '#f9d372')
      } else {
        dot(170, 51, 31, 18, '#fff4d1', -0.22)
        dot(171, 51, 18, 13, '#f09336')
        dot(92, 56, 32, 19, '#d8a37f', 0.29)
      }
    } else if (i === 5 || i === 9) {
      for (let k = 0; k < 6; k++) {
        const x = 84 + (k % 3) * 49,
          y = 52 + Math.floor(k / 3) * 39
        dot(x, y, 29, 21, k % 2 ? '#b05d2c' : '#c58137')
        dot(x + 2, y - 3, 24, 15, '#e3953d')
        dot(x + 6, y - 8, 12, 4, '#f7c46f', 0.125)
      }
    } else if (i === 7 || i === 8) {
      for (let k = 0; k < 5; k++) {
        const x = 70 + k * 33
        dot(x - 3, 78, 44, 16, '#f6edcd', -0.974)
        dot(x, 68, 44, 16, k % 2 ? '#cc463c' : '#f18658', -0.974)
        for (let j = -2; j <= 2; j++) dot(x + 6 * j, 68 - 9 * j, 11, 1, '#ffdfc28b', 0.337)
      }
    } else if (i === 12) {
      dot(139, 73, 90, 47, '#fff4d7')
      for (let k = 0; k < 5; k++) {
        dot(81 + k * 25, 71, 41, 13, '#ce822d', -0.86)
        for (let j = -4; j <= 4; j++)
          dot(81 + k * 25 + 5 * j, 71 - 6 * j, 4 + rng() * 8, 4 + rng() * 7, j % 2 ? '#f7b94b' : '#ffdc80')
      }
    } else {
      const tint = i === 1 || i === 12 ? '#ffd66c' : '#a3552c'
      dot(137, 71, 84, 41, tint)
      for (let k = 0; k < 6; k++) dot(80 + k * 24, 73, 29, 4, i === 1 ? '#da3e20' : '#f0bf70', 0.96)
    }
    for (let j = 0; j < 22; j++)
      dot(131 + rng() * 45, 59 + rng() * 32, 4, 2, j % 2 ? '#587f22' : '#83ab38', rng())
    c.fillStyle = colours[i][0]
    c.fillRect(0, 137, w, 51)
    label(c, stalls[i].food, 137, 162, 31, colours[i][1], 700, 'center', 252)
  })
}

// A physical sample on the ledge: bowl with eggs and scallions, nigiri,
// takoyaki, simmered meat, or a folded ikayaki on its oblong tray.
function sample(b: Shop, x: number, y: number, z: number, i: number) {
  const p = b.at({ x, z, yaw: 0.16 })
  p.block(0, y + 0.018, 0, 0.441, 0.031, 0.324, i % 2 ? 0x57342a : iron, glaze)
  p.block(0.016, y + 0.041, 0.137, 0.333, 0.013, 0.023, ivory)
  if (i === 1) {
    p.round(0, y + 0.046, -0.022, 0.25, 0.029, ivory, glaze)
    p.block(0, y + 0.077, -0.023, 0.228, 0.089, 0.154, 0xf8bd41, glaze, 0, 0, 0, food)
    for (let k = -2; k <= 2; k++)
      p.block(k * 0.028, y + 0.121 - Math.abs(k) * 0.004, -0.023, 0.01, 0.007, 0.092, 0xbb3822, glaze, -0.391)
  } else if (i === 7 || i === 9 || i === 5) {
    for (let j = 0; j < 6; j++) {
      const x = ((j % 3) - 1) * 0.129,
        z = (Math.floor(j / 3) - 0.62) * 0.116
      if (i === 7) {
        p.block(x, y + 0.066, z, 0.099, 0.06, 0.055, ivory, solid, -0.22, 0, 0, food)
        p.soft(x, y + 0.097, z, 0.12, 0.03, 0.066, j % 2 ? 0xe06a41 : 0xb63738, glaze, -0.22)
      } else {
        p.block(x, y + 0.086, z, 0.101, 0.098, 0.103, 0xd98c3c, glaze, 0, 0, 0, food)
        p.block(x, y + 0.133, z, 0.077, 0.009, 0.016, 0x7d4829, solid, 0.197)
      }
    }
  } else if (i === 13 || i === 10) {
    p.soft(0, y + 0.055, -0.022, 0.31, 0.046, 0.178, 0xc98946, glaze, 0.11)
    p.soft(-0.032, y + 0.082, -0.044, 0.267, 0.026, 0.159, 0xe8b25b, glaze, -0.08)
    for (let k = -3; k <= 3; k++)
      p.block(k * 0.034, y + 0.096, -0.031, 0.013, 0.007, 0.139, 0x754329, solid, -0.27)
  } else {
    p.block(0, y + 0.104, -0.014, 0.253, 0.137, 0.253, i % 2 ? ivory : 0x913f2d, glaze, 0, 0, 0, bowl)
    p.round(0, y + 0.162, -0.014, 0.229, 0.021, i === 8 ? ivory : 0xb47638, glaze)
    if ([0, 3, 4, 6, 11].includes(i)) {
      p.block(-0.046, y + 0.183, 0.006, 0.09, 0.049, 0.073, ivory, solid, 0, 0, 0, food)
      p.round(-0.046, y + 0.205, 0.006, 0.049, 0.012, 0xffb029)
      p.block(0.044, y + 0.205, -0.084, 0.079, 0.083, 0.007, 0x263624, solid, 0.13, -0.28)
    } else {
      for (let k = 0; k < 4; k++)
        p.block(
          (k - 1.5) * 0.042,
          y + 0.181,
          -0.024,
          0.057,
          0.044,
          0.135,
          i === 8 ? (k % 2 ? 0xf68f67 : 0xd24a3f) : i === 1 || i === 12 ? 0xf2bc52 : 0x804629,
          glaze,
          0.42,
          0,
          0,
          food,
        )
    }
    for (let k = 0; k < 6; k++)
      p.block(
        0.027 + 0.026 * Math.sin(k * 1.14),
        y + 0.209,
        0.022 + 0.025 * Math.cos(k),
        0.014,
        0.012,
        0.027,
        0x78a334,
        solid,
        k,
      )
  }
}

function kitchen(p: Shop, w: number, d: number, i: number) {
  const back = -d / 2 + 0.72
  p.block(0, 1.532, -d / 2 + 0.063, w - 0.043, 3.031, 0.114, 0x74665a, steel)
  p.block(0, 0.508, back, w - 0.207, 1.013, 1.197, steelGrey, steel)
  p.block(0, 2.509, back, w - 0.183, 0.436, 1.327, steelGrey, steel)
  for (const x of [-w * 0.25, 0, w * 0.25]) {
    p.block(x, 2.268, back, w / 5, 0.064, 0.49, 0x25282b, steel)
    for (let j = -3; j <= 3; j++)
      p.block(x, 2.22, back + j * 0.066, w / 5 - 0.026, 0.027, 0.022, 0x8c8d8c, steel)
  }
  if ([2, 5, 9, 10, 13].includes(i)) {
    p.block(0, 1.058, back + 0.094, w - 0.74, 0.087, 0.946, iron, steel)
    for (let j = -5; j <= 5; j++)
      p.block(j * 0.263, 1.113, back + 0.096, 0.023, 0.028, 0.872, 0x737575, steel)
    for (const x of [-1, 0.26, 1.31]) p.soft(x, 1.153, back + 0.17, 0.238, 0.044, 0.236, 0xb46831, glaze)
  } else {
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.721
      p.round(x, 1.198, back + 0.058, 0.556, 0.366, steelGrey, steel)
      p.round(x, 1.383, back + 0.058, 0.587, 0.038, 0x929b9c, steel)
      p.round(x, 1.43, back + 0.058, 0.081, 0.055, iron, steel)
    }
  }
  p.block(0, 2.252, back + 0.81, w - 0.479, 0.047, 0.115, 0xffe8bf, glow)
}

function island(b: Shop, i: number, giveBack: ReturnType<typeof plaque>) {
  const f = stalls[i],
    p = b.at(f)
  const { w, d } = f,
    edge = d / 2 - 0.097
  const header = sign(i),
    card = foodPrint(i),
    hue = Number('0x' + colours[i][0].slice(1))
  const topper = i % 2 ? charcoal : 0x5b4240
  kitchen(p, w, d, i)
  p.block(0, 3.524, 0, w - 0.022, 0.371, d - 0.013, topper, wood)
  p.block(0, 3.163, 0, w - 0.061, 0.389, d - 0.061, ash, wood)
  p.block(0, 2.699, edge - 0.083, w - 0.071, 0.913, 0.252, charcoal, steel)
  p.stamp(header, 0, 2.724, edge + 0.057, w - 0.252, 0.737)
  p.block(0, 3.263, edge + 0.036, w - 0.084, 0.068, 0.072, 0xffdc94, glow)
  for (const s of [-1, 1]) {
    const face = p.at({ x: s * (w / 2 - 0.082), z: 0, yaw: s * side })
    face.block(0, 1.563, -0.055, d - 0.077, 3.116, 0.136, 0x725843, wood)
    face.block(0, 2.727, 0.012, d - 0.146, 0.841, 0.061, charcoal, steel)
    face.stamp(header, 0, 2.726, 0.047, d - 0.38, 0.702)
    face.stamp(card, 0, 1.404, 0.031, 1.983, 1.381)
    face.light(0, 1.589, 0.042, 2.863, 1.524)
    for (let j = 0; j < 5; j++) {
      const x = d / 2 - 0.21 - j * 0.161
      face.block(x, 1.13, 0.041, 0.077, 2.23, 0.059, ash, wood)
      face.block(-x, 1.13, 0.041, 0.077, 2.23, 0.059, ash, wood)
    }
    p.block(s * (w / 2 - 0.129), 1.553, edge, 0.188, 3.068, 0.161, charcoal, wood)
  }
  const front = edge - 0.524
  p.block(0, 0.526, front, w - 0.2, 1.037, 1.024, i % 2 ? 0xf5debc : walnut, wood)
  p.block(0, 1.032, front, w - 0.165, 0.097, 1.167, steelGrey, steel)
  p.block(0, 0.13, edge, w - 0.163, 0.257, 0.048, charcoal, steel)
  for (let j = 0; j < 19; j++) {
    const x = ((j - 9) * (w - 0.247)) / 19
    p.block(x, 0.609, edge, 0.027, 0.71, 0.034, i % 2 ? ash : 0x4c392e)
  }
  const x = w / 2 - 0.643
  p.block(x, 1.617, edge - 0.408, 0.929, 1.138, 0.769, steelGrey, steel)
  p.stamp(giveBack, x, 1.988, edge - 0.012, 0.842, 0.296)
  for (let j = 0; j < 2; j++) p.block(x, 1.292 + j * 0.302, edge - 0.011, 0.818, 0.237, 0.054, iron, steel)
  const span = w - 2.398
  p.block(0.034, 1.688, edge - 0.669, span, 1.184, 0.029, 0xd7e1e0, windowGlass)
  p.block(0.034, 1.195, edge - 0.642, span, 0.186, 0.021, 0xd5d4c8, frost)
  for (const s of [-1, 1])
    p.block(0.034 + (s * span) / 2, 1.688, edge - 0.665, 0.043, 1.237, 0.074, iron, steel)
  if (i % 3 === 0) {
    for (let j = -1; j <= 1; j++)
      p.block((j * span) / 3, 2.119, edge - 0.215, span * 0.328, 0.382, 0.028, hue)
  }
  p.block(0, 2.333, edge - 0.195, w - 0.321, 0.034, 0.049, 0xfff2cc, glow)
  terminal(p, -x, 1.083, edge - 0.284, header)
  p.block(0.097, 1.448, edge - 0.452, 0.97, 0.695, 0.053, charcoal, steel)
  p.stamp(card, 0.097, 1.453, edge - 0.421, 0.915, 0.651)
  for (const offset of [-0.79, 0.819]) sample(p, offset, 1.091, edge - 0.19, i)
  if (w > 8) for (const offset of [-1.99, 1.99]) sample(p, offset, 1.091, edge - 0.19, i)
  const rackX = w > 8 ? -2.98 : -0.532 * x
  for (let j = 0; j < 6; j++) p.round(rackX, 1.11 + j * 0.029, edge - 0.486, 0.187, 0.03, ivory, glaze)
  contact(p, 0, 0, 0, w + 0.76, d + 0.741)
}

function lunchBars(b: Shop) {
  for (const [i, f] of standing.entries()) {
    const p = b.at(f)
    const { w, d } = f
    p.block(0, 1.026, 0, w, 0.095, d, ash, wood)
    p.block(0, 0.668, 0, w - 0.126, 0.047, d - 0.136, walnut, wood)
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - 0.373)
      p.block(x, 0.058, 0, 0.511, 0.095, d - 0.107, iron, steel)
      p.block(x, 0.531, 0, 0.198, 0.946, 0.283, charcoal, steel)
      p.block(x, 1.253, 0, 0.048, 0.364, 0.047, brass, steel)
      p.block(s * w * 0.29, 1.134, 0.014, 0.175, 0.115, 0.14, 0xccb998, wood)
      p.block(s * w * 0.29, 1.214, 0.014, 0.139, 0.075, 0.05, 0xfff3de)
    }
    p.block(0, 1.345, 0, w - 0.728, 0.546, 0.016, 0xd4dfdf, frost)
    p.block(0, 1.622, 0, w - 0.713, 0.027, 0.028, brass, steel)
    sample(p, -0.635, 1.079, 0.225, [0, 5, 13, 7, 2, 4, 9][i % 7])
    waterGlass(p, -0.222, 1.078, 0.178)
    p.round(0.178, 1.161, 0.112, 0.129, 0.163, 0x593528, glaze)
    for (let j = -3; j <= 3; j++)
      p.block(0.178 + j * 0.015, 1.237, 0.125, 0.008, 0.215, 0.012, ivory, solid, 0, 0, -j * 0.04)
    contact(p, 0, 0, 0, w + 0.275, d * 1.337)
  }
}

function entrance(b: Shop) {
  const sign = plaque('スナックパーク', 'SNACK PARK', '', '#fffef5', 995, 176)
  b.block(0, 3.452, -0.238, 8.874, 1.092, 0.303, charcoal, wood)
  for (const s of [-1, 1]) b.stamp(sign, 0, 3.436, -0.239 + s * 0.165, 7.355, 1.063, s > 0 ? 0 : pi)
  b.block(0, 4.184, -0.244, 7.652, 0.651, 0.199, ash, wood)
  const brand = print(490, 110, (c, w, h) => {
    c.fillStyle = '#006857'
    for (let j = 0; j < 4; j++) {
      c.beginPath()
      c.arc(56 + 22 * Math.cos(j * side), h * 0.5 + 22 * Math.sin(j * side), 22, 0, 2 * pi)
      c.fill()
    }
    c.font = '700 70px Georgia,serif'
    c.fillText('HANSHIN', 115, 82, w - 121)
  })
  b.stamp(brand, 0, 4.191, -0.136, 2.463, 0.543)
  const cards = stalls.map((_, i) => foodPrint(i))
  const directory = print(1060, 570, (c, w, h) => {
    c.fillStyle = '#faf4e8'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#41342a'
    c.fillRect(0, 0, w, 80)
    label(c, 'スナックパーク  フロア案内', 33, 41, 42, '#fff8df')
    label(c, 'HANSHIN    /    B1', 1028, 40, 28, '#f2d894', 550, 'right')
    label(c, '北    阪神食品館側', 208, 119, 24, '#3c332b', 680, 'center')
    for (const [i, f] of stalls.entries()) {
      const width = f.yaw === -side ? f.d : f.w,
        depth = f.yaw === -side ? f.w : f.d
      const x = 209 - f.x * 11.13,
        y = 137 - f.z * 9.68
      const col = i < 4 ? '#9a3d35' : i < 6 ? '#547760' : i < 8 ? '#8e6342' : i < 11 ? '#305266' : '#7d4152'
      c.fillStyle = col
      c.fillRect(x - width * 5.565 + 1, y - depth * 4.84 + 1, width * 11.13 - 2, depth * 9.68 - 2)
      label(c, String(i + 1), x, y, 26, '#fff9e0', 650, 'center')
      const X = 405 + Math.floor(i / 7) * 317,
        Y = 132 + (i % 7) * 62
      c.fillStyle = col
      c.fillRect(X, Y - 19, 39, 39)
      label(c, String(i + 1), X + 20, Y + 1, 25, '#fff9de', 660, 'center')
      label(c, f.name, X + 54, Y, 25, '#412f26', 650, 'left', 251)
    }
  })
  const guide = b.screen(1060, 570, 12, (c, frame) => {
    c.fillStyle = '#392f2a'
    c.fillRect(0, 0, 1060, 570)
    label(c, 'スナックパーク  ご案内', 35, 48, 42, '#fff3d3', 660)
    label(c, 'HANSHIN   /   B1', 1021, 50, 28, '#fbd491', 540, 'right')
    for (let j = 0; j < 15; j++) {
      const x = 19 + (j % 5) * 205,
        y = 97 + Math.floor(j / 5) * 157
      if (j === 0) {
        c.fillStyle = '#fcf2db'
        c.fillRect(x, y, 195, 146)
        for (const f of stalls) {
          c.fillStyle = f === stalls[frame % stalls.length] ? '#933326' : '#c5956c'
          const w = f.yaw === -side ? f.d : f.w,
            d = f.yaw === -side ? f.w : f.d
          c.fillRect(x + 93 - f.x * 4 - w * 2, y + 7 - f.z * 3 - d * 1.5, w * 4 - 2, d * 3 - 2)
        }
        continue
      }
      c.save()
      c.translate(x, y)
      c.scale(0.707, 0.766)
      cards[j - 1].draw(c, 274, 188)
      c.restore()
      if (frame % cards.length === j - 1) {
        c.strokeStyle = '#f7c15b'
        c.lineWidth = 5
        c.strokeRect(x - 1, y - 1, 197, 147)
      }
    }
  })
  for (const s of [-1, 1]) {
    const x = 8.63 * s
    b.block(x, 1.755, -0.213, 4.029, 2.144, 0.223, iron, steel)
    for (const a of [-1, 1]) {
      const z = -0.215 + a * 0.122,
        yaw = a > 0 ? 0 : pi
      if (a === s) b.wall(x, 1.755, z, 3.936, 2.071, yaw, guide)
      else b.stamp(directory, x, 1.755, z, 3.936, 2.071, yaw)
    }
  }
}

export function snackHall(b: Shop) {
  const { w, d } = snack
  const giveBack = plaque('返却口', '', '', '#191a1a', 308, 99)
  const rng = random(58241)
  for (let j = 0; j < 11; j++) {
    const z = -2.13 - j * 3.975
    b.block(0, 4.239, z, w - 0.426, 0.161, 3.949, j % 3 ? 0xddd2bd : ash, j % 3 ? solid : wood)
    for (let k = -4; k <= 4; k++) {
      const x = k * 3.546
      downlight(b, x, 4.133, z)
      if (rng() > 0.78) {
        b.block(x + 0.758, 4.149, z - 0.543, 0.563, 0.049, 0.453, steelGrey, steel)
        for (let i = -3; i <= 3; i++)
          b.block(x + 0.758, 4.124, z - 0.543 + i * 0.056, 0.495, 0.012, 0.028, iron)
      }
    }
    for (const k of [-1, 0, 1])
      b.block(0, 4.047, z + 1.361 + k * 0.242, w - 0.426, 0.208, 0.144, walnut, wood)
  }
  for (let i = 0; i < stalls.length; i++) island(b, i, giveBack)
  b.block(0, 2.3, -d + 0.263, 31.39, 1.48, 0.068, walnut, wood)
  b.stamp(
    plaque('阪神梅田本店', 'HANSHIN   /   SNACK PARK', '', '#ffedcd', 761, 146),
    0,
    2.294,
    -d + 0.306,
    5.943,
    1.159,
  )
  entrance(b)
  lunchBars(b)
}
