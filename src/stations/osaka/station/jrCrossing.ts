import * as T from 'three'
import { glow, label, random, steel } from '../../../core/art.ts'
import { downlight, pi, plaque, print, Shop, terminal, wood } from '../districts/interiors/interiorArt.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'
import { bagel, crossingShops, market } from './jrCrossingLayout.ts'
import { automaticDoor } from './publicDoor.ts'
import { smallMarket } from './jrSmallMarketArt.ts'
import { shiotsuruInterior } from './shiotsuru.ts'
import type { Pos } from '../../../core/world.ts'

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
function opening(b: Shop, span: number, depth: number, width: number, trim: number, wall: number, walkIn: boolean) {
  const flank = (span - width) / 2
  const plaster = archPlasterMat()
  const stoneMat = plaster
  b.block(0, 1.2, -depth + 0.054, width, 2.38, 0.096, wall, plaster)
  if (walkIn) {
    b.block(0, 2.352, -depth / 2, width, 0.064, depth - 0.119, 0xf6efdf, plaster)
    for (const sign of [-1, 1]) b.block((width / 2) * sign, 1.183, -depth / 2, 0.141, 2.337, depth - 0.081, wall, plaster)
  } else b.block(0, 2.14, -depth / 2, width, 0.26, depth - 0.14, wall, plaster)
  b.block(0, 2.207, -0.115, width, 0.404, 0.182, trim, wood)
  b.block(0, 2.005, -0.119, width, 0.021, 0.19, iron, steel)
  for (const side of [-1, 1]) {
    const x = (side * (width + flank)) / 2
    b.block(x, 1.209, -depth / 2, flank - 0.012, 2.4, depth - 0.1, 0xdcd4c8, stoneMat)
    b.block(x, 0.096, -0.043, flank - 0.012, 0.18, 0.025, 0x5f5a54, steel)
    b.block((side * width) / 2, 1.21, -0.085, 0.08, 2.395, 0.12, trim, wood)
    for (const y of [0.85, 1.61, 2.38]) b.block(x, y, -0.048, flank - 0.016, 0.007, 0.009, 0x827c76, steel)
  }
  const count = Math.ceil(width / 1.12)
  for (let i = 0; i < count; i++) {
    const x = width * ((i + 0.5) / count - 0.5)
    downlight(b, x, walkIn ? 2.32 : 2.03, -0.43, 0.14)
    b.light(x, 1.35, -depth + 0.112, width / count, 1.3)
  }
}

function counter(b: Shop, x: number, width: number, h: number, color: number) {
  b.block(x, 0.08, -0.41, width - 0.07, 0.14, 0.52, iron, steel)
  b.block(x, (h + 0.10) / 2, -0.38, width, h - 0.14, 0.59, color, wood)
  b.block(x, h - 0.02, -0.38, width, 0.04, 0.64, 0xfff4df, archPlasterMat())
  b.block(x, 0.125, -0.111, width - 0.04, 0.011, 0.016, 0xffc276, glow)
}

function vent(b: Shop, x: number, width: number) {
  b.block(x, 0.295, -0.08, width, 0.25, 0.02, iron, steel)
  for (let i = 0; i < 8; i++) b.block(x, 0.182 + i * 0.032, -0.066, width, 0.012, 0.018, 0xb9b4a9, steel)
}

// Menu illustrations and shelf tickets are printed on the same sheet as
// the illuminated signs. No photographed packaging or promotion artwork.
function special(title: string, sub: string, food: 'noodles' | 'pie' | 'bread' | 'onigiri' | 'bagel') {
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
      for (let j = 0; j < 21; j++)
        oval(83 + ((j * 19) % 60), 189 + ((j * 13) % 34), 9, 4, j % 2 ? '#9bc44a' : '#388054', j)
    } else if (food === 'bagel') {
      const blueberry = title === 'ブルーベリー'
      for (const x of [190, 112]) {
        const y = x === 190 ? 169 : 238
        oval(x, y, 76, 59, blueberry ? '#613328' : '#ad5223', 0.12)
        oval(x, y - 12, 74, 52, blueberry ? '#aa6346' : '#e7a85b', 0.12)
        oval(x, y - 12, 19, 14, '#a06538', 0.12)
        oval(x, y - 7, 17, 10, x === 112 ? '#ece2cc' : '#fff7e9', 0.12)
        for (let i = 0; i < 27; i++) {
          const t = i * 2.4,
            r = 36 + (i % 4) * 9
          oval(
            x + r * Math.cos(t),
            y - 11 + r * 0.62 * Math.sin(t),
            blueberry ? 4 : 3,
            2,
            blueberry ? '#432142' : '#ffde82',
            t,
          )
        }
      }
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
        oval(
          80 + i * 29,
          184 - 17 * Math.sin(i * 0.58),
          pie ? 14 : 6,
          33,
          pie ? '#ffdc75' : '#ffcb82',
          pie ? i * 0.28 - 0.7 : 0.46,
        )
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
    if (i % 2 === 1 && i < bays && kind !== 'sandwich') continue
    b.block(x + width * (i / bays - 0.5), (top + bottom) / 2, -0.132, 0.024, top - bottom, 0.041, trim, steel)
  }
  const plaster = archPlasterMat()
  const glassMat = archGlass()
  if (!open) {
    b.block(x, (top + bottom) / 2, -0.107, width, top - bottom, 0.009, ARCH_GLASS_COLOR, glassMat)
    if (kind === 'sandwich') {
      // The oak chiller surrounds the display; only the back is solid behind the two doors.
      const oak = 0xd4ad78, outer = width + 0.12
      b.block(x, (top + bottom) / 2, -0.645, width, top - bottom, 0.07, 0xcad6d7, steel)
      for (const side of [-1, 1])
        b.block(x + side * (width / 2 + 0.03), (top + bottom) / 2, -0.37, 0.06, top - bottom, 0.62, oak, wood)
      b.block(x, bottom - 0.01, -0.37, outer, 0.02, 0.62, oak, wood)
      b.block(x, top + 0.087, -0.37, outer, 0.174, 0.62, oak, wood)
    } else b.block(x, top, -0.37, width, 0.013, 0.5, ARCH_GLASS_COLOR, glassMat)
  }
  b.block(x, top, -0.143, width, 0.032, 0.045, trim, steel)
  for (let row = 0; row < rows; row++) {
    const y = bottom + row * step
    b.block(x, y + step - 0.031, -0.195, width, 0.008, 0.032, kind === 'sandwich' ? 0xe1faff : cream, glow)
    b.block(x, y + 0.011, -0.375, width, 0.021, 0.469, trim, steel)
    for (let i = 0; i < bays; i++) {
      const slot = width / bays, cx = x + slot * (i - bays / 2 + 0.5), idx = row * bays + i
      b.block(cx, y + 0.029, -0.38, slot - 0.032, 0.016, 0.436, open ? 0x9b6844 : 0xfff0cd, open ? wood : plaster)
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
            b.block(u, y + 0.086, v, 0.139, 0.103, 0.151, crust, plaster, rng() * 0.2, 0, 0, bun)
            for (let n = -1; n <= 1; n++) b.block(u + n * 0.032, y + 0.13 - Math.abs(n) * 0.006, v, 0.011, 0.009, 0.07, 0xffd897, plaster, -0.35)
          }
        } else if (kind === 'sandwich') {
          b.block(u, y + 0.105, z, 0.119, 0.132, 0.155, 0xfff6da, plaster)
          for (const s of [-1, 1]) b.block(u + s * 0.024, y + 0.105, z + 0.076, 0.017, 0.129, 0.008, idx % 2 ? 0xe88c77 : 0xf1ba46, plaster)
        } else if (kind === 'rice') {
          b.block(u, y + 0.037, z - 0.046, 0.137, 0.139, 0.09, 0xfffbed, plaster, 0, 0, 0, triangle)
          b.block(u, y + 0.086, z, 0.062, 0.098, 0.096, 0x26352a, plaster)
          b.block(u, y + 0.159, z, 0.059, 0.035, 0.074, [0xf69667, 0xe35822, 0x942527, 0xf47758, iron, 0x98b657][idx % 6], plaster, 0, 0, 0, bun)
        } else if (open) {
          for (const v of [z, z - 0.15])
            b.block(u, y + 0.104, v, 0.15, 0.15, 0.137, [0xe9a04e, 0x875454, 0x693b2c, 0x8b9b4d, 0xb67848][idx % 5], plaster, 0, -0.67, rng() * 0.4, ring)
        } else {
          b.block(u, y + 0.07, z, 0.214, 0.064, 0.214, 0xbc6129, plaster, 0, 0, 0, tin)
          for (let k = -2; k <= 2; k++) b.block(u + k * 0.035, y + 0.104, z, 0.032, 0.023, 0.17 - Math.abs(k) * 0.029, 0xffb549, plaster, 0, 0, 0, bun)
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
  showcase(b, 'sandwich', 1.697, 1.32, 0.545, 4, 2)
  vent(b, 1.696, 1.39)
  // Woven pastry baskets along the showcase crown + hanging promotional bread cards
  const plaster = archPlasterMat()
  for (let i = 0; i < 5; i++) {
    const x = -2.03 + i * 0.66
    b.block(x, 1.526, -0.365, 0.53, 0.119, 0.36, 0xb4773f, wood)
    for (let j = -1; j <= 1; j++) b.block(x + j * 0.15, 1.613, -0.35, 0.149, 0.16, 0.25, cream, plaster, 0, 0, 0, bun)
  }
  // Left dark-oak feature pilaster w/ illuminated digital bread poster, steel tongs & tray stack
  b.block(-2.705, 1.26, -0.68, 0.561, 1.46, 0.11, 0x7d5337, wood)
  b.block(-2.705, 1.564, -0.626, 0.56, 0.74, 0.02, 0x222021, steel)
  b.stamp(special('チーズロール', 'A-1 BAKERY', 'bread'), -2.705, 1.564, -0.612, 0.524, 0.705)
  for (let i = 0; i < 8; i++) b.block(-2.907 + i * 0.058, 1.008, -0.566, 0.023, 0.245, 0.028, 0xc3c4bb, steel)
  for (let i = 0; i < 6; i++) b.block(-2.699, 0.545 + i * 0.018, -0.37, 0.463, 0.016, 0.34, 0x645844, steel)
  // Right pale-oak cashier counter + pass-through niche + POS terminal + sanitizer dispenser
  b.block(2.71, 0.738, -0.38, 0.59, 0.416, 0.564, 0xd8b27c, wood)
  b.block(2.71, 1.18, -0.15, 0.58, 0.05, 0.08, 0xd8b27c, wood)
  terminal(b, 2.605, 0.947, -0.295, payment)
  // Warm subtle recessed top-edge glow strip under the amber fascia
  b.block(0, 1.992, -0.18, 5.96, 0.014, 0.04, 0xffebc2, glow)
}

function noodles(b: Shop) {
  b.stamp(plaque('麺亭しおつる', '', '#ffeecb', '#382620', 912, 136), 0, 2.209, -0.017, 2.53, 0.373)
  for (const side of [-1, 1]) {
    b.stamp(plaque('酒場', 'SHIOTSURU', '#fff1d3', '#682115'), side * 2.389, 2.207, -0.016, 1.987, 0.349)
    const x = side * 3.447
    b.block(x, 1.01, -0.323, 1.274, 1.976, 0.542, 0x91562e, wood)
    for (let j = -4; j <= 4; j++) b.block(x + j * 0.14, 1.012, -0.047, 0.04, 1.949, 0.034, 0xc58a48, wood)
    const panel = special(side < 0 ? 'カレーあんかけ' : '肉うどん', '麺亭 しおつる', 'noodles')
    b.stamp(panel, x, 1.139, -0.022, 0.96, 1.317)
    b.block(side * 1.145, 1.018, -0.112, 0.045, 1.981, 0.192, 0xd6b074, steel)
  }
  shiotsuruInterior(b)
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
    b.block(x, 1.79, -0.162, 0.643, 0.396, 0.019, 0x413552, archPlasterMat())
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
  const plaster = archPlasterMat()
  b.block(-1.743, 0.729, -0.376, 0.778, 0.313, 0.589, cream, plaster)
  terminal(b, -1.847, 0.89, -0.334, payment)
  const menu = special('おいもスイーツ', 'ポテトアップルパイ', 'pie')
  b.stamp(menu, -1.753, 1.569, -1.299, 0.526, 0.705)
  for (let i = 0; i < 3; i++) {
    const x = -0.85 + i * 1.131
    for (let j = 0; j <= i; j++) {
      b.block(x, 1.523 + j * 0.111, -0.356, 0.391, 0.105, 0.285, j % 2 ? 0xffe187 : 0xf8ddce, plaster)
      b.block(x, 1.523 + j * 0.111, -0.356, 0.045, 0.107, 0.291, 0xc13e48, plaster)
    }
  }
}

function bagelShop(b: Shop) {
  const {
    display,
    casework,
    coffee,
    doors: [entry],
    site,
  } = bagel
  b.stamp(
    plaque('BAGEL & BAGEL', 'with CAPSULE COFFEE SHOP', '#201f20', '#fffaf0', 1216, 133),
    0,
    2.203,
    -0.016,
    3.616,
    0.389,
  )
  const painted = steel
  const plaster = archPlasterMat()
  b.block(0, 0.019, -site.depth / 2, site.width - 0.168, 0.017, site.depth - 0.079, 0xd9a26c, wood)
  for (let i = 0; i < 11; i++) b.block(0, 0.03, -0.161 - i * 0.291, site.width - 0.18, 0.004, 0.01, 0xa16537, wood)
  for (const [u, v, title] of [
    [-site.width / 2 + 0.1, entry.left, 'プレーン'],
    [entry.right, site.width / 2 - 0.1, 'ブルーベリー'],
  ] as const) {
    const x = (u + v) / 2
    b.block(x, 1.017, -0.126, v - u, 1.971, 0.229, iron, steel)
    const panel = special(title, 'BAGEL & BAGEL', 'bagel')
    b.stamp(panel, x, 1.161, -0.007, 0.947, 1.295)
  }
  const rack = b.at({ ...display, x: display.x + display.d / 2 })
  counter(rack, 0, display.w - 0.03, 0.43, iron)
  showcase(rack, 'bagel', 0, display.w - 0.05, 0.447, 4, 4)
  b.block(display.x - 0.371, 0.815, display.z, 0.876, 1.562, display.w - 0.05, iron, painted)
  const desk = b.at(casework)
  desk.block(0, 0.491, 0.761, casework.w - 0.034, 0.925, 0.683, 0x40342e, wood)
  desk.block(0, 0.957, 0.748, casework.w - 0.014, 0.052, 0.724, iron, steel)
  desk.stamp(plaque('お会計', 'CHECKOUT', '#242322', '#fbedd0', 357, 128), -0.043, 0.639, 1.109, 1.161, 0.401)
  desk.block(0, 0.897, 1.111, casework.w - 0.091, 0.019, 0.032, 0xe6bc7c, glow)
  terminal(desk, -0.661, 0.987, 1.029, payment)
  desk.block(0.57, 1.242, 0.737, 0.363, 0.513, 0.403, 0x292627, steel)
  desk.block(0.57, 1.417, 0.866, 0.384, 0.194, 0.379, 0xbdb3a1, steel)
  desk.round(0.57, 1.071, 0.985, 0.13, 0.161, cream, plaster)
  const boxes = [0xac7e49, 0xaa4541, 0x679588, 0x70488a, 0x395098, 0xce9a32]
  const flavours = ['HOUSE', 'MOCHA', 'LUNGO', 'DECAF', 'ESPRESSO', 'LATTE'].map((name) =>
    plaque(name, 'COFFEE', '#fff3c8', '#362820', 99, 50),
  )
  const shelf = b.at(coffee)
  shelf.block(0, 0.904, -0.114, coffee.w, 1.792, 0.216, iron, painted)
  for (let row = 0; row < 6; row++) {
    const y = 0.292 + row * 0.233
    shelf.block(0, y, 0.126, coffee.w, 0.028, 0.347, iron, painted)
    for (let i = 0; i < 30; i++) {
      const x = (i - 14.5) * 0.177
      const idx = (Math.floor(i / 4) + row) % 6
      shelf.block(x, y + 0.106, 0.163, 0.169, 0.176, 0.183, boxes[idx], plaster)
      shelf.stamp(flavours[idx], x, y + 0.114, 0.261, 0.111, 0.059)
    }
  }
  shelf.block(0, 1.886, 0.083, coffee.w, 0.226, 0.382, iron, painted)
  shelf.block(0, 1.786, 0.268, coffee.w - 0.064, 0.016, 0.078, 0xffdfa4, glow)
  shelf.stamp(plaque('CAPSULE COFFEE', '', '#282628', '#fff7ef'), 0, 1.907, 0.277, 1.863, 0.192)
  for (let i = -1; i <= 1; i++) {
    b.block(i * 1.634, 2.274, -1.632, 1.59, 0.041, 0.067, iron, steel)
    for (const j of [-1, 1]) downlight(b, i * 1.634 + j * 0.373, 2.237, -1.632, 0.153)
  }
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
      heart: [x1 - x0 - 0.202, 0xf3f4ed, 0xdbe4e4, (b: Shop) => smallMarket(b, market)],
      soba: [x1 - x0 - 0.202, 0x884d2d, 0x763c21, noodles],
      rice: [5.22, 0xecc694, 0xd9b27a, onigiri],
      potato: [4.51, 0xf9f4ea, 0xf5dbc2, potato],
      bagel: [x1 - x0 - 0.202, 0x222021, 0x47362f, bagelShop],
    } as const
    const [width, trim, wall, stock] = specs[kind]
    const walkIn = kind === 'heart' || kind === 'soba' || kind === 'bagel'
    opening(b, x1 - x0, z1 - z0, width, trim, wall, walkIn)
    stock(b)
  }
  const fine = batch.compile()
  const doors = market.sliders.map((leaf) => automaticDoor(g, { ...leaf, height: 1.989, stripe: 0x2b865b, inset: true }))
  return (time: number, p: Pos) => {
    fine.visible = Math.abs(p.x + 71.5) < 58 && Math.abs(p.z - 11.6) < 33 && p.y > 1 && p.y < 6.18
    for (const door of doors) door(p)
    if (fine.visible) for (const tick of batch.ticks) tick(time)
  }
}
