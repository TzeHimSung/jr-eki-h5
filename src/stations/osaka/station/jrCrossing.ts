import * as T from 'three'
import { glow, label, random, solid, steel } from '../../../core/art.ts'
import { downlight, pi, plaque, print, Shop, terminal, windowGlass, wood } from '../districts/interiors/interiorArt.ts'
import { heartMark, sevenStripe } from './jrKonbini.ts'
import { crossingShops } from './jrCrossingLayout.ts'

const brass = 0xa58959, iron = 0x3b3836, cream = 0xffedcf
const bun = new T.SphereGeometry(0.5, 9, 6)
const ring = new T.TorusGeometry(0.3, 0.19, 7, 15)
const tin = new T.CylinderGeometry(0.50, 0.43, 1, 14)
const rice = new T.Shape()
rice.moveTo(-0.5, 0.13)
rice.quadraticCurveTo(-0.5, 0, -0.36, 0)
rice.lineTo(0.36, 0)
rice.quadraticCurveTo(0.56, 0, 0.44, 0.22)
rice.lineTo(0.1, 0.9)
rice.quadraticCurveTo(0, 1.06, -0.1, 0.9)
rice.closePath()
const triangle = new T.ExtrudeGeometry(rice, { depth: 1, curveSegments: 3, bevelEnabled: false })
const payment = plaque('お会計', 'CASHIER', '#233137', '#fff9e5', 168, 96)

// Each lease includes its own solid returns. The service openings are much
// smaller than the interval between the stairs, especially at mini Rapo.
function opening(b: Shop, span: number, depth: number, width: number, trim: number, wall: number) {
  const flank = (span - width) / 2
  b.block(0, 1.2, -depth + 0.03, width, 2.38, 0.05, wall)
  b.block(0, 2.14, -depth / 2, width, 0.26, depth - 0.14, wall)
  b.block(0, 2.207, -0.115, width, 0.404, 0.182, trim, wood)
  b.block(0, 2.005, -0.119, width, 0.021, 0.19, iron, steel)
  for (const side of [-1, 1]) {
    const x = side * (width + flank) / 2
    b.block(x, 1.209, -depth / 2, flank - 0.012, 2.4, depth - 0.1, 0xc1b9ad)
    b.block(x, 0.096, -0.043, flank - 0.012, 0.18, 0.025, 0x5f5a54, steel)
    b.block(side * width / 2, 1.21, -0.085, 0.08, 2.395, 0.12, trim, wood)
    for (const y of [0.85, 1.61, 2.38]) b.block(x, y, -0.048, flank - 0.016, 0.007, 0.009, 0x827c76)
  }
  const count = Math.ceil(width / 1.12)
  for (let i = 0; i < count; i++) {
    const x = width * ((i + 0.5) / count - 0.5)
    downlight(b, x, 2.03, -0.43, 0.14)
    b.light(x, 1.35, -depth + 0.063, width / count, 1.3)
  }
}

function counter(b: Shop, x: number, width: number, h: number, color: number) {
  b.block(x, 0.08, -0.41, width - 0.07, 0.14, 0.52, iron, steel)
  b.block(x, (h + 0.10) / 2, -0.38, width, h - 0.14, 0.59, color, wood)
  b.block(x, h - 0.02, -0.38, width, 0.04, 0.64, cream)
  b.block(x, 0.125, -0.111, width - 0.04, 0.011, 0.016, 0xffc276, glow)
}

function vent(b: Shop, x: number, width: number) {
  b.block(x, 0.295, -0.08, width, 0.25, 0.02, iron)
  for (let i = 0; i < 8; i++) b.block(x, 0.182 + i * 0.032, -0.066, width, 0.012, 0.018, 0xb9b4a9, steel)
}

// Menu illustrations and shelf tickets are printed on the same sheet as
// the illuminated signs. No photographed packaging or promotion artwork.
function special(title: string, sub: string, food: 'noodles' | 'pie' | 'bread' | 'onigiri') {
  return print(306, 408, (c, w, h) => {
    const noodles = food === 'noodles'
    c.fillStyle = noodles ? '#452523' : '#fff4db'
    c.fillRect(0, 0, w, h)
    const ink = noodles ? '#ffedcb' : '#803323'
    c.strokeStyle = '#c89448'
    c.lineWidth = 3
    c.strokeRect(9, 9, w - 18, h - 18)
    label(c, title, 153, 59, 39, ink, 800, 'center', 268)
    label(c, sub, 153, 356, 27, ink, 600, 'center', 266)
    function oval(x: number, y: number, rx: number, ry: number, fill: string, angle = 0) {
      c.fillStyle = fill
      c.beginPath()
      c.ellipse(x, y, rx, ry, angle, 0, 2 * pi)
      c.fill()
    }
    oval(155, 237, 124, 74, '#60291780')
    oval(153, 217, 124, 90, '#ffeecd')
    oval(153, 214, 116, 83, '#afb6ad')
    if (noodles) {
      oval(153, 214, 110, 79, '#ae571c')
      for (let j = 0; j < 13; j++) {
        c.beginPath()
        c.moveTo(81, 166 + j * 8)
        c.bezierCurveTo(145, 126 + j * 10, 141, 229 + j * 4, 220, 159 + j * 9)
        c.lineWidth = 5
        c.strokeStyle = j % 2 ? '#ffd087' : '#ffeabb'
        c.stroke()
      }
      oval(174, 182, 37, 30, '#fffbdc')
      oval(174, 182, 24, 20, '#ffab18')
      for (let j = 0; j < 21; j++) oval(83 + (j * 19) % 60, 189 + (j * 13) % 34, 9, 4, j % 2 ? '#9bc44a' : '#388054', j)
    } else if (food === 'onigiri') {
      c.fillStyle = '#fffcf4'
      c.beginPath()
      c.moveTo(152, 122)
      c.lineTo(248, 261)
      c.lineTo(58, 261)
      c.fill()
      c.fillStyle = '#202c29'
      c.fillRect(112, 189, 76, 72)
      oval(153, 148, 27, 17, '#ee7c42')
    } else {
      const pie = food === 'pie'
      oval(153, 207, 103, 73, '#ad4621')
      oval(153, 193, 101, 68, '#e89236')
      for (let i = 0; i < 6; i++)
        oval(80 + i * 29, 184 - 17 * Math.sin(i * 0.58), pie ? 14 : 6, 33, pie ? '#ffdc75' : '#ffcb82', pie ? i * 0.28 - 0.7 : 0.46)
    }
  })
}

type Stock = 'bread' | 'sandwich' | 'rice' | 'bagel' | 'pie'
const products = {
  bread: ['チーズロール', 'カレーパン', 'メロンパン', '塩バター', 'クリームパン'],
  sandwich: ['たまごサンド', 'ハムサンド'],
  rice: ['焼鮭', 'いくら', '梅', '明太子', '昆布', '枝豆'],
  bagel: ['プレーン', 'ブルーベリー', 'ココア', '抹茶', 'セサミ'],
  pie: ['ポテトアップルパイ', 'スイートポテト', 'おいもタルト'],
}
function showcase(b: Shop, kind: Stock, x: number, width: number, bottom: number, rows: number, bays: number) {
  const rng = random(83 + bays)
  const open = kind === 'bagel', step = open ? 0.28 : kind === 'pie' ? 0.29 : 0.23
  const top = bottom + rows * step
  const trim = open ? iron : kind === 'rice' ? brass : 0xa8a8a5
  const tags = products[kind].map((s) => plaque(s, '', open ? '#232224' : '#fff9eb', open ? '#fff4e1' : '#512919', 164, 46))
  for (let i = 0; i <= bays; i++) {
    if (i % 2 === 1 && i < bays) continue
    b.block(x + width * (i / bays - 0.5), (top + bottom) / 2, -0.132, 0.024, top - bottom, 0.041, trim, steel)
  }
  if (!open) {
    b.block(x, (top + bottom) / 2, -0.107, width, top - bottom, 0.009, 0xc2e3ee, windowGlass)
    b.block(x, top, -0.37, width, 0.013, 0.5, 0xc8ecf8, windowGlass)
  }
  b.block(x, top, -0.143, width, 0.032, 0.045, trim, steel)
  for (let row = 0; row < rows; row++) {
    const y = bottom + row * step
    b.block(x, y + step - 0.031, -0.195, width, 0.008, 0.032, cream, glow)
    b.block(x, y + 0.011, -0.375, width, 0.021, 0.469, trim, steel)
    for (let i = 0; i < bays; i++) {
      const slot = width / bays, cx = x + slot * (i - bays / 2 + 0.5), idx = row * bays + i
      b.block(cx, y + 0.029, -0.38, slot - 0.032, 0.016, 0.436, open ? 0x7e5032 : 0xfff0cd)
      if (open) {
        for (const h of [0.044, 0.091]) b.block(cx, y + h, -0.154, slot - 0.02, 0.009, 0.009, iron, steel)
        for (let k = -2; k <= 2; k++) b.block(cx + k * slot * 0.22, y + 0.067, -0.154, 0.008, 0.053, 0.008, iron, steel)
      }
      b.stamp(tags[idx % tags.length], cx, y + 0.032, -0.136, 0.205, 0.058)
      const count = Math.floor((slot - 0.045) / (kind === 'pie' ? 0.24 : 0.15))
      for (let j = 0; j < count; j++) {
        const u = cx + (j - (count - 1) / 2) * (slot - 0.045) / count
        const z = -0.275 - rng() * 0.045
        if (kind === 'bread') {
          const crust = [0xdc8039, 0xad5521, 0xe9b357, 0xcd7430, 0xebaa59][idx % 5]
          for (const v of [z, z - 0.183]) {
            b.block(u, y + 0.086, v, 0.139, 0.103, 0.151, crust, solid, rng() * 0.2, 0, 0, bun)
            for (let n = -1; n <= 1; n++) b.block(u + n * 0.032, y + 0.13 - Math.abs(n) * 0.006, v, 0.011, 0.009, 0.07, 0xffd897, solid, -0.35)
          }
        } else if (kind === 'sandwich') {
          b.block(u, y + 0.105, z, 0.119, 0.132, 0.155, 0xfff6da)
          for (const s of [-1, 1]) b.block(u + s * 0.024, y + 0.105, z + 0.076, 0.017, 0.129, 0.008, idx % 2 ? 0xe88c77 : 0xf1ba46)
        } else if (kind === 'rice') {
          b.block(u, y + 0.037, z - 0.046, 0.137, 0.139, 0.09, 0xfffbed, solid, 0, 0, 0, triangle)
          b.block(u, y + 0.086, z, 0.062, 0.098, 0.096, 0x26352a)
          b.block(u, y + 0.159, z, 0.059, 0.035, 0.074, [0xf69667, 0xe35822, 0x942527, 0xf47758, iron, 0x98b657][idx % 6], solid, 0, 0, 0, bun)
        } else if (open) {
          for (const v of [z, z - 0.15])
            b.block(u, y + 0.104, v, 0.15, 0.15, 0.137, [0xe9a04e, 0x875454, 0x693b2c, 0x8b9b4d, 0xb67848][idx % 5], solid, 0, -0.67, rng() * 0.4, ring)
        } else {
          b.block(u, y + 0.07, z, 0.214, 0.064, 0.214, 0xbc6129, solid, 0, 0, 0, tin)
          for (let k = -2; k <= 2; k++) b.block(u + k * 0.035, y + 0.104, z, 0.032, 0.023, 0.17 - Math.abs(k) * 0.029, 0xffb549, solid, 0, 0, 0, bun)
        }
      }
    }
  }
}

const a1Fascia = print(1184, 152, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#d89b44')
  g.addColorStop(0.55, '#c98c37')
  g.addColorStop(1, '#ba7c2c')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#4e351c'
  c.fillRect(0, h - 6, w, 6)
  c.font = '800 76px Georgia, "Times New Roman", serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = '#fffdf8'
  c.fillText('A-1 BAKERY', w * 0.5, h * 0.43)
  label(c, 'since 1948', w * 0.5, h * 0.81, 28, '#2d1c10', 700, 'center', 340)
})

function bakery(b: Shop) {
  // Full-width warm golden-amber fascia (#c98c37) matching 2025 Sakurabashi M2 A-1 Bakery photo
  b.stamp(a1Fascia, 0, 2.207, -0.018, 6.08, 0.398)
  counter(b, 0, 6.04, 0.526, 0xd4aa74)
  // Left stainless-framed 4-tier pastry showcase + right pale-oak chilled sandwich case
  showcase(b, 'bread', -0.704, 3.34, 0.527, 4, 6)
  b.block(1.697, 1.07, -0.37, 1.46, 1.14, 0.62, 0xd4ad78, wood)
  showcase(b, 'sandwich', 1.697, 1.32, 0.545, 4, 2)
  vent(b, 1.696, 1.39)
  // Woven pastry baskets along the showcase crown + hanging promotional bread cards
  for (let i = 0; i < 5; i++) {
    const x = -2.03 + i * 0.66
    b.block(x, 1.526, -0.365, 0.53, 0.119, 0.36, 0xb4773f, wood)
    for (let j = -1; j <= 1; j++) b.block(x + j * 0.15, 1.613, -0.35, 0.149, 0.16, 0.25, cream, solid, 0, 0, 0, bun)
  }
  // Left dark-oak feature pilaster w/ illuminated digital bread poster, steel tongs & tray stack
  b.block(-2.705, 1.26, -0.68, 0.561, 1.46, 0.11, 0x7d5337, wood)
  b.block(-2.705, 1.564, -0.626, 0.56, 0.74, 0.02, 0x222021, steel)
  b.stamp(special('チーズロール', 'A-1 BAKERY', 'bread'), -2.705, 1.564, -0.612, 0.524, 0.705)
  for (let i = 0; i < 8; i++) b.block(-2.907 + i * 0.058, 1.008, -0.566, 0.023, 0.245, 0.028, 0xc3c4bb, steel)
  for (let i = 0; i < 6; i++) b.block(-2.699, 0.545 + i * 0.018, -0.37, 0.463, 0.016, 0.34, 0x645844)
  // Right pale-oak cashier counter + pass-through niche + POS terminal + sanitizer dispenser
  b.block(2.71, 0.738, -0.38, 0.59, 0.416, 0.564, 0xd8b27c, wood)
  b.block(2.71, 1.18, -0.15, 0.58, 0.05, 0.08, 0xd8b27c, wood)
  terminal(b, 2.605, 0.947, -0.295, payment)
  // Warm subtle recessed top-edge glow strip under the amber fascia
  b.block(0, 1.992, -0.18, 5.96, 0.014, 0.04, 0xffebc2, glow)
}

function market(b: Shop) {
  b.stamp(sevenStripe, 0, 2.207, -0.019, 9.78, 0.394)
  for (const x of [-2.39, 2.39]) b.stamp(heartMark, x, 2.207, -0.014, 0.417, 0.394)
  const colors = [0x308e68, 0xd65232, 0xf3ae2a, 0x7bb8cd, 0xeae4ca, 0x9d584b, 0x325396]
  const packets = ['抹茶', '珈琲', 'お茶', '水', 'ミルク', 'チョコ', 'のり'].map((s) =>
    plaque(s, '', '#ffffed', '#3f4144', 68, 30))
  for (const side of [-1, 1]) {
    const center = side * 2.53
    counter(b, center, 4.536, 0.257, 0xe6e6e1)
    for (let j = 0; j < 6; j++) {
      const y = 0.265 + j * 0.269
      b.block(center, y, -0.789, 4.54, 0.043, 0.469, 0xf2f1eb)
      b.block(center, y - 0.028, -0.624, 4.516, 0.012, 0.03, 0xe2faff, glow)
      for (let k = 0; k < 31; k++) {
        const x = center + (k - 15) * 0.144
        const idx = (Math.floor(k / 3) + j * 3) % 7
        const h = 0.205 - (idx % 3) * 0.023
        b.block(x, y + h / 2 + 0.022, -0.694, 0.126, h, 0.14, colors[idx])
        b.stamp(packets[idx], x, y + 0.11, -0.621, 0.101, 0.045)
      }
    }
    for (const dx of [-2.29, -1.17, 0, 1.17, 2.29])
      b.block(center + dx, 1.013, -0.101, 0.064, 1.961, 0.085, 0x9f9e97, steel)
    b.block(center, 1.013, -0.091, 4.534, 1.955, 0.024, 0xc3d6e5, windowGlass)
    b.stamp(sevenStripe, center, 0.912, -0.052, 4.546, 0.079)
    b.stamp(plaque('自動', 'AUTO', '#ffffff', '#235842', 106, 64), center, 1.03, -0.05, 0.185, 0.106)
  }
  b.block(0, 1.004, -0.249, 0.459, 1.98, 0.4, 0xc3baaf)
  b.stamp(plaque('桜橋口内店', '5:30 - 25:00', '#fffcef', '#634535', 250, 130), 0, 1.46, -0.042, 0.43, 0.227)
}

function noodles(b: Shop) {
  b.stamp(plaque('麺亭しおつる', '', '#ffeecb', '#382620', 912, 136), 0, 2.209, -0.017, 2.53, 0.373)
  b.stamp(plaque('名物 カレーあんかけ', '', '#fff1d3', '#a2311f', 656, 116), -2.314, 2.207, -0.016, 2.04, 0.349)
  b.stamp(plaque('うどん  そば', '7:00 - 23:00', '#fff1d3', '#682115'), 2.314, 2.207, -0.016, 2.04, 0.349)
  counter(b, 0, 4.16, 0.977, 0x73472e)
  for (const side of [-1, 1]) {
    b.block(side * 2.733, 1.007, -0.389, 1.286, 1.987, 0.628, 0x91562e, wood)
    for (let i = -4; i <= 4; i++) b.block(side * 2.733 + i * 0.14, 1.003, -0.064, 0.04, 1.974, 0.034, 0xc58a48, wood)
    const panel = special(side < 0 ? 'カレーあんかけ' : '肉うどん', '麺亭 しおつる', 'noodles')
    b.stamp(panel, side * 2.733, 1.134, -0.034, 1.006, 1.346)
    const x = side * 1.807
    b.round(x, 1.644, -0.33, 0.326, 0.532, 0xf15a39)
    for (let i = -6; i <= 6; i++) b.round(x, 1.644 + i * 0.041, -0.33, 0.333, 0.009, 0x8b2918)
    for (const y of [1.36, 1.928]) b.round(x, y, -0.33, 0.241, 0.061, iron)
    b.pipe(x, 1.947, -0.33, x, 2.022, -0.33, 0.022, iron)
    b.stamp(plaque('酒', '', '', '#fff2cb', 144, 144), x, 1.63, -0.158, 0.239, 0.249)
  }
  const slips = ['刺身', '天ぷら', 'だし巻き', '枝豆', '冷奴', '生ビール', '日本酒', '焼酎']
  slips.forEach((s, i) => {
    const ticket = print(72, 255, (c) => {
      c.fillStyle = '#fff4d8'
      c.fillRect(0, 0, 72, 255)
      Array.from(s).forEach((ch, j) => label(c, ch, 36, 38 + j * 52, 49, '#2c2520', 700, 'center'))
    })
    b.stamp(ticket, (i - 3.5) * 0.334, 1.627, -1.184, 0.183, 0.618)
  })
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.54
    b.round(x, 1.065, -0.467, 0.109, 0.17, i % 2 ? 0x312a25 : 0x843019)
    b.round(x, 1.151, -0.467, 0.111, 0.016, 0x171819)
    b.block(x + 0.142, 1.047, -0.471, 0.101, 0.136, 0.104, iron)
    for (let k = -2; k <= 2; k++) b.block(x + 0.142 + k * 0.014, 1.176, -0.475, 0.009, 0.148, 0.01, cream, wood, 0, 0, -k * 0.03)
  }
}

function onigiri(b: Shop) {
  b.stamp(plaque('おにぎり家一粒', '', '#ffeacd', '#392424', 800, 130), 0, 2.204, -0.018, 2.36, 0.376)
  counter(b, 0, 5.079, 0.677, 0xe3be85)
  for (let i = -28; i <= 28; i++) b.block(i * 0.087, 0.391, -0.072, 0.058, 0.462, 0.031, 0xdbab70, wood)
  showcase(b, 'rice', -0.558, 3.827, 0.679, 3, 6)
  terminal(b, 1.86, 0.679, -0.342, payment)
  b.stamp(special('おにぎり', '焼鮭', 'onigiri'), 1.888, 1.397, -0.876, 0.65, 0.864)
  const noren = 'おにぎり家一粒'
  for (let i = 0; i < noren.length; i++) {
    const x = (i - 3) * 0.657
    b.block(x, 1.79, -0.162, 0.643, 0.396, 0.019, 0x413552)
    b.stamp(plaque(noren[i], '', '', '#fff2d5', 113, 113), x, 1.784, -0.148, 0.315, 0.315)
  }
}

function potato(b: Shop) {
  b.stamp(plaque('miniらぽPLUS+', '', '#fffcf3', '#bf2d39', 746, 144), 0, 2.207, -0.016, 1.95, 0.376)
  counter(b, 0, 4.376, 0.572, 0xfef6e4)
  const ribbon = print(886, 100, (c, w, h) => {
    c.fillStyle = '#fffdf4'
    c.fillRect(0, 0, w, h)
    c.lineWidth = 8
    c.strokeStyle = '#c92e42'
    c.beginPath()
    c.moveTo(0, 20)
    for (let x = 0; x < w; x += 290) c.bezierCurveTo(x + 150, 216, x + 139, -147, x + 290, 20)
    c.stroke()
  })
  b.stamp(ribbon, 0, 0.336, -0.076, 4.356, 0.384)
  showcase(b, 'pie', 0.405, 3.456, 0.575, 3, 4)
  b.block(-1.743, 0.729, -0.376, 0.778, 0.313, 0.589, cream)
  terminal(b, -1.847, 0.89, -0.334, payment)
  const menu = special('おいもスイーツ', 'ポテトアップルパイ', 'pie')
  b.stamp(menu, -1.753, 1.569, -1.299, 0.526, 0.705)
  for (let i = 0; i < 3; i++) {
    const x = -0.85 + i * 1.131
    for (let j = 0; j <= i; j++) {
      b.block(x, 1.523 + j * 0.111, -0.356, 0.391, 0.105, 0.285, j % 2 ? 0xffe187 : 0xf8ddce)
      b.block(x, 1.523 + j * 0.111, -0.356, 0.045, 0.107, 0.291, 0xc13e48)
    }
  }
}

function bagel(b: Shop) {
  b.stamp(plaque('BAGEL & BAGEL', 'with CAPSULE COFFEE SHOP', '#201f20', '#fffaf0', 1216, 133), 0, 2.203, -0.016, 3.616, 0.389)
  counter(b, 0, 6.08, 0.461, 0x352e2b)
  showcase(b, 'bagel', -1.02, 3.914, 0.467, 4, 6)
  b.block(2.008, 0.694, -0.366, 1.993, 0.464, 0.58, 0x40342e, wood)
  terminal(b, 1.312, 0.927, -0.342, payment)
  b.block(2.353, 1.176, -0.395, 0.363, 0.5, 0.403, 0x292627, steel)
  b.block(2.353, 1.327, -0.279, 0.384, 0.194, 0.379, 0xbdb3a1, steel)
  b.round(2.353, 1.01, -0.14, 0.13, 0.161, cream)
  const boxes = [0xac7e49, 0xaa4541, 0x679588, 0x70488a, 0x395098, 0xce9a32]
  for (let j = 0; j < 3; j++) {
    const y = 1.213 + j * 0.207
    b.block(1.959, y, -1.079, 1.985, 0.027, 0.358, iron)
    for (let i = 0; i < 17; i++) {
      const x = 1.079 + i * 0.11
      b.block(x, y + 0.097, -0.996, 0.102, 0.164, 0.153, boxes[(Math.floor(i / 3) + j) % 6])
      b.block(x, y + 0.096, -0.915, 0.066, 0.038, 0.009, cream)
    }
  }
  b.stamp(plaque('CAPSULE COFFEE', '', '#282628', '#fff7ef'), 1.959, 1.893, -0.917, 1.461, 0.181)
}

export function jrCrossing(g: T.Group) {
  const group = new T.Group()
  group.position.y = crossingShops[0].y
  g.add(group)
  const batch = new Shop(group)
  for (const { x0, x1, z0, z1, kind, side } of crossingShops) {
    const b = batch.at({ x: (x0 + x1) / 2, z: side === 1 ? z1 : z0, yaw: side === 1 ? 0 : pi })
    const specs = {
      bakery: [6.16, 0xd69b51, 0xe6c99e, bakery],
      heart: [9.86, 0xf3f4ed, 0xdbe4e4, market],
      soba: [6.89, 0x884d2d, 0x763c21, noodles],
      rice: [5.22, 0xecc694, 0xd9b27a, onigiri],
      potato: [4.51, 0xf9f4ea, 0xf5dbc2, potato],
      bagel: [6.24, 0x222021, 0x47362f, bagel],
    } as const
    const [width, trim, wall, stock] = specs[kind]
    opening(b, x1 - x0, z1 - z0, width, trim, wall)
    stock(b)
  }
  batch.compile()
}
