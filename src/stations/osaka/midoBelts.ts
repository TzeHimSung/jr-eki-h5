import * as T from 'three'
import { glow, label, steel } from '../../core/art.ts'
import type { Pos } from '../../core/world.ts'
import { Shop, downlight, pi, plaque, print, side } from './interiorArt.ts'
import { amenities, escalatorBanks, type EscalatorBank } from './midoBeltsLayout.ts'
import { jrEscalatorPosters } from './jrEscalatorPosters.ts'
import { tactile } from './metroTactile.ts'
import { tracks } from './rail.ts'

const iron = 0x2a292b,
  steelGrey = 0x707472,
  silver = 0xc4c6c5,
  glowWhite = 0xfff9e9
const ivory = 0xf1efe9
const stone = new T.MeshStandardMaterial({ roughness: 0.37, metalness: 0.118 })
const stairs = plaque('足もとにご注意ください', 'Watch your step', '#ffda25', '#292825', 331, 132)
const office = plaque('係員専用', 'Staff Only', '#ede9e4', '#292929', 208, 63)
const direction = {
  3: ['尼崎・宝塚・三田方面', 'Amagasaki / Takarazuka / Sanda'],
  5: ['三ノ宮・姫路方面', 'Sannomiya / Himeji'],
  7: ['新大阪・高槻・京都方面', 'Shin-Osaka / Takatsuki / Kyoto'],
  9: ['新大阪・高槻・京都方面', 'Shin-Osaka / Takatsuki / Kyoto'],
}

function board(site: EscalatorBank, up: boolean) {
  const { platform: n } = site
  const track = tracks.find((t) => t.number === n)!
  const [dest, en] = direction[n]
  return print(1197, 178, (c, w, h) => {
    const ink = up ? '#fffef7' : '#15191b'
    c.fillStyle = up ? '#dddcd6' : '#202120'
    c.fillRect(0, 0, w, h)
    c.fillStyle = up ? '#191a1c' : '#ffcf21'
    c.beginPath()
    c.roundRect(4, 4, w - 8, h - 8, 26)
    c.fill()
    if (up) {
      c.fillStyle = '#fafdfa'
      c.fillRect(34, 43, 91, 91)
      c.strokeStyle = '#202124'
      c.lineWidth = 9
      c.beginPath()
      c.moveTo(42, 112)
      c.lineTo(61, 112)
      c.lineTo(98, 63)
      c.lineTo(118, 63)
      c.stroke()
      label(c, n + '・' + (n + 1), 256, 86, 93, ink, 750, 'center', 235)
      label(c, track.line, 488, 61, 46, ink, 720, 'center', 198)
      label(
        c,
        n === 3 ? 'JR Takarazuka Line' : n === 5 ? 'JR Kobe Line' : 'JR Kyoto Line',
        488,
        113,
        26,
        ink,
        560,
        'center',
        193,
      )
      label(c, dest, 631, 62, 52, ink, 740, 'left', 526)
      label(c, en, 631, 119, 32, ink, 575, 'left', 514)
      c.fillStyle = '#' + track.color.toString(16).padStart(6, '0')
      c.fillRect(34, 146, 333, 13)
    } else {
      label(c, '↓', 97, 93, 107, ink, 790, 'center')
      label(c, '御堂筋口・南口', 226, 64, 72, ink, 730, 'left', 707)
      label(c, 'Midosuji Gate / South Gate', 229, 135, 39, ink, 590, 'left', 868)
    }
  })
}

function overhead(b: Shop, site: EscalatorBank) {
  const up = board(site, true),
    down = board(site, false)
  const w = site.halfWidth * 2 + 0.056,
    h = site.triple ? 0.633 : 0.518
  for (const v of [-0.611, site.length + 0.67]) {
    const y = v > 0 ? 8.943 : 2.956
    b.block(0, y, v, w + 0.067, h + 0.062, 0.157, iron, steel)
    b.stamp(up, 0, y, v - 0.082, w, h, pi)
    b.stamp(down, 0, y, v + 0.082, w, h)
    const ceiling = v > 0 ? 10.724 : 4.06
    if (v > 0) b.block(0, ceiling - 0.061, v, w - 0.063, 0.109, 0.127, steelGrey, steel)
    for (const d of [-1, 1]) {
      const a = w * d * 0.398
      b.block(a, (ceiling + y) / 2, v, 0.052, ceiling - y, 0.063, steelGrey, steel)
      b.block(a, ceiling - 0.026, v, 0.178, 0.061, 0.131, iron, steel)
    }
  }
}

function well(b: Shop, site: EscalatorBank) {
  const { halfWidth: w, length: l, platform: n } = site
  const accent = n === 3 ? 0xedb331 : 0x2389b5
  const paler = n === 5 || n === 7
  for (const s of [-1, 1]) {
    const u = s * (w + 0.045)
    b.block(u, 4.202, l / 2, 0.09, 8.391, l + 0.044, paler ? 0xe2dfd4 : 0xdbddd8, stone)
    b.block(u, 0.274, l / 2, 0.112, 0.507, l + 0.071, steelGrey, steel)
    for (const k of [2.27, 3.969, 5.918, 6.156, 8.312])
      b.block(u, k, l / 2, 0.108, 0.032, l + 0.063, steelGrey, steel)
    for (let j = 0; j <= 10; j++) {
      const v = j * l * 0.1
      b.block(u, 4.209, v, 0.107, 8.339, 0.012, 0x999995, steel)
      if (j % 3 === 1) {
        b.block(u + s * 0.057, 7.184, v, 0.014, 2.164, 0.297, silver, steel)
        for (let t = -4; t <= 4; t++)
          b.block(u + s * 0.069, 7.193 + 0.122 * t, v, 0.016, 0.041, 0.254, 0x43484b, steel)
      }
    }
    for (let i = 0; i < 6; i++)
      b.block(u + s * 0.051, 7.963, ((i + 0.5) * l) / 6, 0.019, 0.131, l / 6 - 0.018, accent, steel)
    b.block(u, 8.388, l * 0.5, 0.134, 0.071, l + 0.174, silver, steel)
    b.block(u, 8.341, l * 0.5, 0.11, 0.023, l - 0.012, glowWhite, glow)
    b.block(u, 0.961, -0.014, 0.092, 1.88, 0.135, silver, steel)
    b.stamp(stairs, u - s * 0.06, 1.566, 1.021, 0.682, 0.282, -side * s)
    b.block(u, 1.619, 1.021, 0.109, 0.32, 0.706, steelGrey, steel)
    b.block(u, 1.766, l - 0.186, 0.119, 3.488, 0.273, steelGrey, steel)
  }
  // The lit lintel meets the low concourse ceiling at the foot;
  // the rising part opens into the platform canopy.
  b.block(0, 6.164, -0.043, w * 2 + 0.144, 4.524, 0.122, 0xbbb8b0, stone)
  b.block(0, 6.181, -0.044, w * 2 + 0.176, 0.334, 0.155, steelGrey, steel)
  b.block(0, 8.389, -0.088, w * 2 + 0.211, 0.129, 0.151, silver, steel)
  b.block(0, 7.968, -0.1, w * 2 + 0.128, 0.13, 0.047, accent, steel)
  b.block(0, 4.059, 0.407, 2 * w, 0.103, 1.156, ivory)
  for (let j = 0; j < 8; j++) b.block(0, 3.989, 0.052 + 0.122 * j, w * 2, 0.023, 0.011, 0x848784, steel)
  b.block(0, 3.961, 0.444, w * 1.21, 0.041, 0.159, glowWhite, glow)
  b.block(0, 1.316, 9.219, w * 2, 2.598, 5.612, 0xccc8c1, stone)
  b.block(0, 3.218, l + 0.049, w * 2, 0.044, 0.077, silver, steel)
  b.block(0, 3.274, l + 0.039, w * 2, 1.482, 0.073, ivory, stone)
  b.block(0, 1.184, l + 0.084, 1.862, 2.319, 0.056, steelGrey, steel)
  for (const d of [-1, 1]) {
    b.block(0.447 * d, 1.18, l + 0.104, 0.881, 2.269, 0.049, 0x9e9d99, steel)
    b.block(0.082 * d, 1.069, l + 0.147, 0.039, 0.317, 0.056, iron, steel)
    for (let i = 0; i < 6; i++) b.block(0.441 * d, 0.287 + i * 0.067, l + 0.143, 0.671, 0.023, 0.016, iron)
  }
  b.stamp(office, 0, 1.713, l + 0.141, 0.728, 0.23)
  // Continuous dotted warning strips span the bank beyond the comb
  // plates, including the narrow third belt and both approach lanes.
  for (const [h, v] of [
    [0, -1.068],
    [6, l + 1.08],
  ]) {
    b.block(0, h + 0.021, v, 2 * w - 0.185, 0.031, 0.409, 0xe1af28)
    const n = Math.floor((2 * w - 0.293) / 0.094)
    for (let i = 0; i <= n; i++)
      for (let k = -2; k <= 2; k++)
        b.block((i - 0.5 * n) * 0.094, h + 0.043, v + k * 0.082, 0.031, 0.016, 0.031, 0xffdb57)
  }
  overhead(b, site)
  if (site.triple && (n === 5 || n === 7)) jrEscalatorPosters(b, n, w)
}

function restroomSign(women: boolean) {
  return print(216, 552, (c, w, h) => {
    const color = women ? '#c63548' : '#2460a1'
    c.fillStyle = '#f9f7f1'
    c.fillRect(0, 0, w, h)
    c.fillStyle = color
    c.beginPath()
    c.arc(w * 0.5, 49, 24, 0, 2 * pi)
    c.fill()
    c.lineWidth = 18
    c.lineCap = 'round'
    c.strokeStyle = color
    for (const d of [-1, 1]) {
      c.beginPath()
      c.moveTo(108, 93)
      c.lineTo(108 + d * 41, 99)
      c.lineTo(108 + 56 * d, 163)
      c.stroke()
      c.fillRect(98 + d * 15, 162, 21, 58)
    }
    c.fillRect(82, 86, 52, 86)
    if (women) {
      c.beginPath()
      c.moveTo(81, 104)
      c.lineTo(62, 179)
      c.lineTo(154, 179)
      c.lineTo(132, 104)
      c.fill()
    }
    label(c, women ? '女子トイレ' : '男子トイレ', 108, 252, 29, '#222322', 690, 'center', 184)
    label(c, women ? 'Women' : 'Men', 108, 288, 24, '#242529', 570, 'center')
    c.fillStyle = '#333333'
    c.fillRect(0, 322, w, 7)
    c.strokeStyle = '#242323'
    c.lineWidth = 14
    c.beginPath()
    c.arc(87, 454, 53, 0.31, 4.23)
    c.stroke()
    c.beginPath()
    c.arc(90, 372, 12, 0, pi * 2)
    c.stroke()
    c.beginPath()
    c.moveTo(87, 399)
    c.lineTo(91, 440)
    c.lineTo(143, 440)
    c.lineTo(163, 483)
    c.lineTo(184, 478)
    c.stroke()
    c.beginPath()
    c.moveTo(89, 412)
    c.lineTo(136, 412)
    c.stroke()
  })
}
function restroom(b: Shop, a: (typeof amenities)[number]) {
  const { opening, span, lobby, width: w, depth: d } = a
  const marbling = 0xe5e2d9
  const color = a.women ? 0xa82945 : 0x256399
  const signal = restroomSign(a.women)
  // Recessed vestibule faces the central aisle. Stop at the privacy wall.
  b.block(0, 1.979, -(d + lobby) / 2, w - 0.044, 3.933, d - lobby - 0.037, marbling, stone)
  b.block(opening, 1.444, -lobby + 0.011, span + 0.051, 2.86, 0.084, color, stone)
  b.block(opening, 3.316, -lobby * 0.5, span + 0.23, 1.271, lobby, marbling, stone)
  for (let j = 0; j < 8; j++)
    b.block(opening + (j - 3.5) * 0.272, 1.361, -lobby + 0.056, 0.011, 2.657, 0.007, 0xc7bab2)
  for (let j = 1; j < 10; j++) b.block(opening, j * 0.269, -lobby + 0.056, span, 0.011, 0.007, 0xc6c1ba)
  for (const s of [-1, 1]) {
    const edge = opening + s * span * 0.5,
      W = w / 2 - s * edge
    const X = edge + s * 0.5 * W
    b.block(X, 1.967, -lobby / 2, W - 0.012, 3.91, lobby - 0.04, marbling, stone)
    b.block(X, 0.085, -0.024, W, 0.149, 0.046, iron, steel)
    for (let j = 0; j < 6; j++) b.block(X, 0.688 + j * 0.641, -0.015, W - 0.025, 0.009, 0.021, 0xbcbab3)
    for (let j = 1; j < W; j++) b.block(edge + s * j, 1.936, -0.019, 0.014, 3.868, 0.019, 0xccc8be)
    b.block(w * s * 0.5 - s * 0.091, 0.103, -d * 0.5, 0.153, 0.187, d, iron, steel)
    b.block(edge + s * 0.021, 1.355, -lobby * 0.5, 0.056, 2.641, lobby - 0.112, sugar, stone)
    downlight(b, opening, 2.636, -lobby * 0.5 + 0.703 * s, 0.166)
  }
  const x = opening - 0.5 * span - 0.273
  b.block(x, 1.282, -0.014, 0.563, 2.512, 0.099, iron, steel)
  b.stamp(signal, x, 1.837, 0.044, 0.495, 1.252)
  b.stamp(signal, x - 0.914, 2.668, 0.016, 0.371, 0.938)
  b.block(x - 0.901, 1.376, -0.002, 0.661, 0.774, 0.023, silver, steel)
  b.stamp(plaque('ご案内', 'INFORMATION', '#f7f3ef', '#222', 248, 98), x - 0.901, 1.601, 0.013, 0.6, 0.212)
  for (let i = -2; i <= 2; i++)
    for (let j = 0; j < 3; j++)
      b.block(
        x - 0.895 + i * 0.099,
        1.134 + 0.094 * j,
        0.015,
        0.081,
        0.082,
        0.006,
        i === j ? color : 0x777472,
      )
  tactile(b, opening - 0.822, 0.058, opening - 0.822, 4.634)
  b.block(opening - 0.312, 0.022, 2.217, 1.579, 0.029, 0.401, 0xe2af28)
  for (let i = -9; i <= 9; i++)
    for (let j = -2; j <= 2; j++)
      b.block(opening - 0.312 + i * 0.078, 0.041, 2.217 + j * 0.071, 0.028, 0.012, 0.028, 0xffda52)
}

const sugar = 0xfffcf2
export function midoBeltArt(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'Midosuji escalator hall'
  scene.add(g)
  const b = new Shop(g)
  for (const site of escalatorBanks) well(b.at(site), site)
  for (const a of amenities) restroom(b.at(a), a)
  tactile(b, 78.851, 27.042, 78.851, -44.643)
  tactile(b, 78.851, -44.643, 84.725, -44.643)
  tactile(b, 84.725, -44.643, 84.725, -45.628)
  tactile(b, 73.901, 27.042, 78.851, 27.042)
  tactile(b, 73.901, 27.042, 73.901, 27.843)
  for (const z of [-44.643, ...amenities.map((a) => a.z - a.opening + 0.822), 27.042]) {
    b.block(78.851, 0.036, z, 0.583, 0.018, 0.583, 0xe4b13a)
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++)
        b.block(78.851 + i * 0.078, 0.051, z + j * 0.078, 0.034, 0.014, 0.034, 0xffdd53)
  }
  const fine = b.compile()
  return (p: Pos) => {
    const d = Math.hypot(p.x - 80, p.z + 9)
    g.visible = p.y >= -0.283 && p.y < 16 && d < 131
    fine.visible = d < 69
  }
}
