import { contact, glow, label, random, solid, steel } from '../../core/art.ts'
import { tea, teaBar, teaBench, teaGifts, teaSeats, teaWindow } from './interiorLayout.ts'
import {
  Shop,
  downlight,
  glaze,
  ledge,
  pi,
  plaque,
  print,
  side,
  terminal,
  windowGlass,
  wood,
} from './interiorArt.ts'
import { brass, chair, cup, espresso, iron, ivory, pastries } from './interiorDining.ts'

const ash = 0xc99f66,
  copper = 0xb76c42,
  leaf = 0x127356
const hues = [0x81834a, 0xdeae67, 0xbe7c64, 0x735474, 0xa23241, 0x5b7b5f]
const teaNames = ['ブラック ティー', 'アール グレイ', 'ハーブ ティー', '抹茶']
const labels = ['#6b3952', '#347f71', '#ae5a37', '#646e39'].map((bg, i) =>
  plaque('TEAVANA', teaNames[i], bg, '#fff8db', 166, 103),
)

function leaves(c: CanvasRenderingContext2D, w: number, h: number, autumn: boolean) {
  const rng = random(autumn ? 1453 : 7054)
  const colours = autumn
    ? ['#b9513e', '#d99732', '#f6bb76', '#a07c37', '#992d47']
    : ['#a4aa32', '#697f35', '#598161', '#a6c55a', '#1a6958']
  c.fillStyle = '#efeade'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 27; i++) {
    c.save()
    c.translate(rng() * w, rng() * h)
    c.rotate(rng() * 2 * pi)
    const size = 45 + rng() * 136
    c.fillStyle = colours[i % colours.length]
    c.globalAlpha = 0.78
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(-size * 0.75, -size * 0.387, -0.15 * size, -size * 1.132, 0, -size * 1.364)
    c.bezierCurveTo(size * 0.652, -size * 0.827, size * 0.617, -0.27 * size, 0, 0)
    c.fill()
    c.strokeStyle = '#f9df9088'
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(0, 0.12 * size)
    c.lineTo(0, -size * 1.228)
    for (let j = 0; j < 5; j++)
      for (const s of [-1, 1]) {
        c.moveTo(0, -0.17 * (j + 0.5) * size)
        c.lineTo(s * 0.246 * size, -0.17 * (j + 2) * size)
      }
    c.stroke()
    c.restore()
  }
}

function teaPoster(b: Shop) {
  return b.screen(448, 730, 10, (c, i) => {
    const h = i % 3
    c.fillStyle = ['#fff1d7', '#edf4e5', '#f8e6ee'][h]
    c.fillRect(0, 0, 448, 730)
    c.save()
    c.translate(0, 598)
    leaves(c, 448, 135, h !== 1)
    c.restore()
    label(c, 'TEAVANA', 224, 67, 32, '#1e4436', 700, 'center')
    label(
      c,
      ['ティー ラテ', 'ティー クリエイション', 'ティー フラペチーノ'][h],
      224,
      141,
      43,
      '#44351e',
      600,
      'center',
      392,
    )
    c.fillStyle = '#a2b17d'
    c.fillRect(222, 194, 15, 203)
    c.beginPath()
    c.moveTo(82, 269)
    c.lineTo(366, 269)
    c.lineTo(331, 585)
    c.lineTo(119, 585)
    c.closePath()
    const g = c.createLinearGradient(224, 269, 224, 585)
    g.addColorStop(0, '#fffaec')
    g.addColorStop(0.35, ['#d99458', '#f3c849', '#c15359'][h])
    g.addColorStop(1, ['#674737', '#bb7828', '#903d54'][h])
    c.fillStyle = g
    c.fill()
    for (let j = 0; j < 11; j++) {
      c.beginPath()
      c.arc(108 + j * 23, 263 + 13 * Math.sin(j * 2.3), 22 + (j % 5), 0, 2 * pi)
      c.fillStyle = '#fffef9'
      c.fill()
    }
    label(c, 'STARBUCKS', 224, 431, 29, '#fffef5', 700, 'center')
  })
}

function gifts(b: Shop) {
  const p = b.at(teaGifts),
    w = teaGifts.w
  for (const s of [-1, 1]) p.block(s * (w / 2 - 0.029), 1.238, 0, 0.057, 2.476, 0.813, ivory, glaze)
  for (let j = 0; j < 6; j++) ledge(p, 0, 0.286 + j * 0.444, 0, w, 0.833, ash)
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 19; i++) {
      const x = (i - 9) * 0.3,
        y = 0.286 + j * 0.444
      for (const s of [-1, 1]) {
        const z = s * 0.197
        if (j === 0 || j === 1) {
          cup(p, x, y + 0.004, z, [0xa2c2aa, 0xf2d8c1, 0xc9b7c6, 0xe4e5c5][Math.floor(i / 5)])
        } else {
          p.round(x, y + 0.138, z, 0.19, 0.271, j === 2 ? ivory : copper, glaze)
          p.round(x, y + 0.277, z, 0.201, 0.024, brass, steel)
          p.stamp(
            labels[(Math.floor(i / 5) + j) % 4],
            x,
            y + 0.143,
            z + 0.098 * s,
            0.158,
            0.113,
            s < 0 ? pi : 0,
          )
        }
      }
    }
  contact(p, 0, 0, 0, w * 1.13, 1.484)
}

function bar(b: Shop) {
  const p = b.at(teaBar),
    display = teaPoster(p)
  const { w, d } = teaBar,
    back = -d / 2 + 0.348,
    front = d / 2 - 0.58
  const name = plaque('TEAVANA', '', '', '#fffcee', 836, 147)
  const till = plaque('STARBUCKS', 'TEA & CAFÉ', '#004933', '#fffcf0', 282, 138)
  for (let i = 0; i < 15; i++) {
    const x = ((i - 7) * w) / 15
    p.block(x, 2.266, back - 0.142, w / 15 - 0.017, 4.53, 0.278, i % 4 === 1 ? 0xda8d5c : 0xd99463, glaze)
    p.block(x, 3.026, back + 0.003, w / 15, 0.018, 0.026, 0x764931, steel)
    p.light(x, 3.381, back + 0.018, w / 15, 2.229)
    p.block(x, 0.486, front, w / 15 - 0.012, 0.966, 0.981, 0xe5caa5, wood)
  }
  p.block(0, 0.951, front, w - 0.022, 0.084, 1.102, 0xfff7e7, glaze)
  p.block(0, 0.89, front + 0.519, w - 0.053, 0.032, 0.025, 0xffd491, glow)
  p.block(0, 0.129, front + 0.498, w - 0.035, 0.242, 0.044, 0x523729, wood)
  p.block(0, 0.5, back + 0.372, w, 0.988, 0.834, 0xa86d4f, wood)
  const centre = 2.759
  p.stamp(name, centre, 2.584, back + 0.027, 5.582, 0.975)
  p.stamp(
    plaque('STARBUCKS    TEA & CAFÉ', '', '', '#fff3da', 530, 64),
    centre,
    2.131,
    back + 0.03,
    3.473,
    0.286,
  )
  ledge(p, centre, 1.434, back + 0.29, 5.346, 0.562, ash)
  for (let j = 0; j < 7; j++) {
    const x = centre + 0.734 * (j - 3),
      z = back + 0.282
    p.round(x, 1.648, z, 0.289, 0.423, 0xc4e5e4, windowGlass)
    p.round(x, 1.458, z, 0.291, 0.044, brass, steel)
    p.round(x, 1.652, z, 0.264, 0.362, hues[j % 6])
    p.round(x, 1.864, z, 0.303, 0.026, brass, steel)
    p.oval(x, 1.886, z, 0.267, 0.167, 0.269, 0xe1efed, windowGlass)
    p.round(x, 1.975, z, 0.064, 0.053, brass, steel)
    p.stamp(labels[j % 4], x, 1.631, z + 0.149, 0.202, 0.144)
    p.block(x + 0.219, 1.534, z + 0.167, 0.128, 0.198, 0.064, ivory, glaze)
    p.stamp(labels[(j + 1) % 4], x + 0.219, 1.543, z + 0.201, 0.116, 0.153)
  }
  const menu = print(418, 673, (c, w, h) => {
    c.fillStyle = '#18392f'
    c.fillRect(0, 0, w, h)
    c.save()
    c.translate(0, 0.67 * h)
    leaves(c, w, h * 0.33, false)
    c.restore()
    label(c, 'TEAVANA', 209, 69, 46, '#fffef7', 700, 'center')
    c.fillStyle = '#dcb270'
    c.fillRect(58, 124, 302, 3)
    for (const [j, name] of teaNames.entries())
      label(c, name, 209, 176 + j * 66, 35, '#ffefd3', 570, 'center')
  })
  for (const x of [-7.88, 9.063]) {
    p.block(x, 2.314, back + 0.078, 1.668, 2.623, 0.136, iron, steel)
    if (x < 0) p.wall(x, 2.314, back + 0.156, 1.559, 2.543, 0, display)
    else p.stamp(menu, x, 2.314, back + 0.156, 1.559, 2.543)
  }
  for (const x of [-4.414, 6.721])
    for (let j = 0; j < 3; j++) {
      const y = 1.342 + j * 0.487,
        z = back + 0.262
      ledge(p, x, y, z, 2.575, 0.499, ash)
      for (let k = -4; k <= 4; k++) {
        if (j === 2) {
          p.block(x + k * 0.258, y + 0.154, z, 0.202, 0.304, 0.138, 0xf5e7cd)
          p.stamp(labels[(k + 5) % 4], x + k * 0.258, y + 0.164, z + 0.071, 0.176, 0.22)
        } else cup(p, x + k * 0.258, y, z, ivory)
      }
    }
  for (const x of [-2.102, 2.633]) {
    terminal(p, x, 1.001, front + 0.041, till)
    espresso(p, x - 1.074, 1, back + 0.377)
    for (let i = 0; i < 6; i++) {
      p.round(x - 0.489, 1.048 + i * 0.041, front, 0.136, 0.083, ivory, glaze)
      p.round(x - 0.489, 1.083 + i * 0.041, front, 0.143, 0.012, 0xd0bc94, glaze)
    }
  }
  const pickup = plaque('お渡し口', 'PICK UP', '#114b38', '#fff7e2', 257, 113)
  p.block(0.535, 1.14, front + 0.106, 0.563, 0.291, 0.046, ash, wood)
  p.stamp(pickup, 0.535, 1.145, front + 0.133, 0.537, 0.248)
  p.round(-0.397, 1.104, front + 0.162, 0.158, 0.214, 0x776c5d, steel)
  for (let j = -4; j <= 4; j++)
    p.block(-0.397 + j * 0.014, 1.188, front + 0.164, 0.009, 0.273, 0.012, ivory, solid, 0, 0, -0.035 * j)
  for (let j = 0; j < 3; j++) cup(p, -0.07 + j * 0.147, 1.001, front + 0.226, hues[j + 2], true)
  pastries(p, -5.254, 1, front, 3.321)
  for (let j = 0; j < 4; j++) {
    const x = 4.511 + j * 0.456
    p.round(x, 1.317, front, 0.318, 0.64, 0xbab9ae, steel)
    p.round(x, 1.627, front, 0.321, 0.083, iron, steel)
    p.pipe(x, 1.273, front + 0.145, x, 1.273, front + 0.23, 0.04, iron, steel)
    p.pipe(x, 1.289, front + 0.222, x, 1.197, front + 0.222, 0.039, iron, steel)
    p.stamp(labels[j], x, 1.45, front + 0.164, 0.206, 0.118)
    cup(p, x, 1.011, front + 0.384, hues[j], true)
  }
  for (const s of [-1, 1]) {
    const sideWall = b.at({ x: s * 10.725, z: -7.191, yaw: -s * side })
    for (let k = -6; k <= 6; k++) sideWall.block(k * 0.876, 2.219, 0, 0.859, 4.42, 0.071, 0xd5cabc)
    sideWall.block(0, 3.804, 0.12, 7.02, 0.097, 0.128, brass, steel)
    sideWall.stamp(
      print(644, 282, (c, w, h) => leaves(c, w, h, s > 0)),
      0,
      2.46,
      0.111,
      6.133,
      2.601,
    )
    sideWall.light(0, 2.699, 0.141, 6.84, 2.255)
  }
}

function seating(b: Shop) {
  for (const [f, n] of [
    [teaWindow, 6],
    [teaBench, 4],
  ] as const) {
    const p = b.at(f)
    p.block(0, 0.49, 0.261, f.w - 0.01, 0.977, 0.413, ash, wood)
    p.block(0, 1.018, 0.237, f.w, 0.093, 0.694, ivory, glaze)
    for (let i = 0; i < n; i++) {
      const x = ((i - (n - 1) / 2) * (f.w - 0.296)) / n
      chair(p, x, -0.332, pi, i % 2 ? ash : 0x8c926c, true)
      if (i % 3 === 1) cup(p, x, 1.067, 0.196, hues[i], true)
    }
  }
  for (const [i, f] of teaSeats.entries()) {
    const p = b.at(f)
    p.round(0, 0.045, 0, 0.581, 0.083, iron, steel)
    p.round(0, 0.364, 0, 0.116, 0.713, brass, steel)
    p.round(0, 0.695, 0, 0.803, 0.074, ash, wood)
    p.round(0, 0.732, 0, 0.79, 0.025, ivory, glaze)
    const tint = i % 3 === 0 ? 0x4b715a : i % 3 === 1 ? 0xc77f59 : 0x928776
    for (const s of [-1, 1]) chair(p, s * 0.723, 0, s * side, tint)
    if (i % 3 !== 1) {
      cup(p, -0.171, 0.746, 0.106, hues[i % 6], true)
      cup(p, 0.13, 0.746, -0.135, ivory)
      p.round(0.044, 0.753, 0.111, 0.194, 0.021, ivory, glaze)
      p.oval(0.044, 0.789, 0.111, 0.154, 0.056, 0.133, 0xbd823f)
    }
    contact(p, 0, 0, 0, 1.422, 1.323)
  }
}

export function teaStore(b: Shop) {
  const { h } = tea
  b.block(0, 4.035, -0.201, 4.831, 1.868, 0.154, 0xf4f4eb, windowGlass)
  b.block(0, 3.747, -0.182, 6.898, 1.125, 0.294, 0x075544, glaze)
  b.stamp(
    plaque('STARBUCKS', 'ティー ＆ カフェ', '', '#fffff9', 924, 146),
    -0.238,
    3.742,
    -0.028,
    5.943,
    1.051,
  )
  b.stamp(plaque('TEAVANA', '', '', '#fffef5', 423, 104), 0, 3.759, -0.336, 4.27, 0.949, pi)
  const sprig = print(120, 145, (c) => {
    c.fillStyle = '#fffae6'
    for (const [x, y, a] of [
      [42, 46, -0.48],
      [79, 91, 0.859],
    ]) {
      c.beginPath()
      c.ellipse(x, y, 17, 38, a, 0, pi * 2)
      c.fill()
    }
  })
  b.stamp(sprig, 2.826, 3.766, -0.028, 0.53, 0.67)
  for (const x of [-7.618, 7.618]) {
    b.block(x, h - 0.392, -9, 6.186, 0.442, 17.65, 0xf1ebde)
    b.block(x * 0.608, h - 0.187, -9, 0.144, 0.032, 17.523, 0xffde9d, glow)
    for (let j = 0; j < 7; j++)
      for (const off of [-1.922, 0.867]) downlight(b, x + off, h - 0.625, -1.676 - 2.344 * j)
  }
  for (let j = 0; j < 8; j++) {
    const x = j % 2 ? 1.714 : -1.714,
      z = -3.085 - Math.floor(j / 2) * 3.242,
      a = j % 2 ? -0.467 : 0.627
    b.round(x, 4.216, z, 0.026, 1.359, brass, steel)
    b.block(x, 3.543, z, 3.704, 0.112, 0.096, brass, steel, a)
    b.block(x, 3.479, z, 3.652, 0.029, 0.079, j % 3 ? 0xbaffdc : 0xffefbc, glow, a)
  }
  b.block(0, 4.411, -14.251, 21.378, 0.168, 1.424, 0xefe9cf)
  for (let j = -8; j <= 8; j++) downlight(b, j * 1.21, 4.291, -14.264)
  for (const s of [-1, 1]) b.block(s * 10.514, 4.514, -7, 0.058, 0.066, 12.24, leaf, steel)
  gifts(b)
  seating(b)
  bar(b)
}
