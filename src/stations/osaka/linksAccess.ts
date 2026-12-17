import * as T from 'three'
import { glow, label, steel } from '../../core/art.ts'
import { Shop, plaque, print, pi, side, downlight, windowGlass } from './interiorArt.ts'
import { localPoint } from '../../core/world.ts'
import { tactile } from './metroTactile.ts'
import { m16 } from './transferLayout.ts'
import { curveSite, wellEnds, exitFour, fourHead, glassCore, roundScreen, visionSite } from './linksLayout.ts'

const stone = 0xe2ded5,
  iron = 0x2b2c30,
  silver = 0xb1b4b3
const grey = 0x666661,
  light = 0xffefd8,
  sugar = 0xfbf5ea
const metro = plaque('御堂筋線　梅田駅', 'Midosuji Line / Umeda', '#122869', '#fff', 742, 155)
const code = plaque('M16', '梅田', '#ce2731', '#fff', 169, 202)

// The small numerals at the far end are the underground street grid.
// The large badge is the number travellers see on the operator map.
function exitNumber(n: 4 | 5) {
  return print(819, 159, (c, w, h) => {
    c.fillStyle = '#ffc121'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#1d1b1b'
    c.beginPath()
    c.arc(164, 80, 51, 0, pi * 2)
    c.fill()
    label(c, '↑', 57, 83, 96, '#1d1b19', 630, 'center')
    label(c, String(n), 164, 77, 75, '#ffd441', 780, 'center')
    label(c, '出口', 228, 61, 59, '#1d1b1b', 680, 'left', 139)
    label(c, 'Exit', 230, 122, 29, '#1d1b1b', 670)
    label(c, 'ヨドバシ梅田', 382, 57, 46, '#17191a', 650, 'left', 309)
    label(c, 'Yodobashi-Umeda', 382, 115, 31, '#17191a', 630, 'left', 307)
    label(c, '3', 730, 72, 46, '#222', 680, 'center')
    label(c, n === 4 ? '2' : '4', 774, 83, 68, '#222', 690, 'center')
  })
}
const transit = plaque('地下鉄　御堂筋線', 'Osaka Metro  Midosuji Line', '#20346e', '#fff', 644, 123)
const station = plaque('JR 大阪駅 ・ 梅田駅', 'JR Osaka / Osaka Metro Umeda', '#161a22', '#fff7e8', 763, 135)
const aisle = plaque('オイシイもの横丁', 'LINKS UMEDA   /   B1F', '#653323', '#fff0cc', 755, 161)

function streetFour(b: Shop) {
  const d = exitFour.length
  for (const s of [-1, 1]) {
    const x = s * 1.786
    b.block(x, 0.611, -d * 0.5, 0.317, 6.246, d + 0.004, stone)
    b.block(x, -2.41, -d * 0.5, 0.336, 0.132, d + 0.005, grey, steel)
    for (let j = 0; j <= 7; j++) b.block(x, 0.554, (-d * j) / 7, 0.326, 5.954, 0.016, grey, steel)
    for (let j = -2; j <= 3; j++)
      b.block(x, j * 0.931, -d * 0.5, 0.327, 0.015, d, j === 0 ? grey : silver, steel)
    b.block(x, 2.173, -0.233, 0.443, 2.63, 0.446, iron, steel)
    b.stamp(code, x, 2.092, -0.01, 0.412, 0.508)
    b.block(x, 3.133, -d * 0.5, 0.368, 0.112, d + 0.109, iron, steel)
    b.block(x, 0.311, -d * 0.5, 0.333, 0.114, d + 0.012, 0x373b4e)
    b.block(x, -0.681, -d * 0.5, 0.336, 0.054, d, light, glow)
  }
  b.block(0, 3.683, -d * 0.5, 3.921, 0.164, d + 0.153, 0xcdc8c2)
  b.block(0, 0.54, -d - 0.146, 3.863, 6.033, 0.283, stone)
  for (let i = 0; i < 13; i++) b.block(0, 3.554, (-d * (i + 0.5)) / 13, 3.344, 0.126, d / 13 - 0.028, sugar)
  for (const k of [-1, 1]) b.block(k * 1.194, 3.424, -d * 0.5, 0.173, 0.031, d - 0.32, 0xfff9de, glow)
  b.block(0, 2.926, -0.224, 3.281, 0.792, 0.358, 0x26262b, steel)
  b.stamp(metro, 0, 2.925, -0.037, 3.156, 0.633)
  b.block(0, 2.491, -0.212, 3.201, 0.066, 0.354, 0xfff9ec, glow)
  b.block(0, -3.022, -d - 0.426, 3.163, 0.667, 0.165, iron, steel)
  b.stamp(exitNumber(4), 0, -3.023, -d - 0.514, 3.106, 0.613, pi)
  b.stamp(station, 0, -3.023, -d - 0.338, 3.103, 0.538)
  for (const s of [-1, 1]) b.block(s * 1.073, -2.21, -d - 0.426, 0.042, 0.996, 0.053, grey, steel)
}

// The two landing displays belong to the street exits. The #5 top is
// already spanned by the 11 m vision, so the exit fascia is at B1 only.
export function metroAccess(group: T.Group, number: 4 | 5) {
  const batch = new Shop(group)
  if (number === 4) streetFour(batch.at(fourHead))
  else {
    const p = batch.at(visionSite)
    const ups = print(989, 172, (c, w, h) => {
      c.fillStyle = '#201e1f'
      c.fillRect(0, 0, w, h)
      for (let j = 0; j < 3; j++) {
        c.fillStyle = ['#ca2025', '#101111', '#174683'][j]
        c.fillRect([16, 185, 603][j], 12, 151, 148)
      }
      label(c, 'UNI', 91, 53, 56, '#fff', 850, 'center')
      label(c, 'QLO', 91, 112, 56, '#fff', 850, 'center')
      label(c, 'PLST', 263, 85, 51, '#fff', 820, 'center', 137)
      label(c, '1・2F ↑', 468, 84, 59, '#fff', 750, 'center', 219)
      label(c, 'GU', 678, 87, 77, '#ffd347', 880, 'center', 135)
      label(c, '3F ↑', 868, 85, 58, '#fff', 740, 'center', 166)
    })
    // On the public approach, Exit 5 comes before the round screen.
    // The brand panel hangs to the left, out of the vision's centre.
    const x = -4.153
    p.block(x, -3.019, 28.4, 4.472, 0.749, 0.183, iron, steel)
    p.stamp(exitNumber(5), x, -3.017, 28.497, 4.419, 0.705)
    p.stamp(station, x, -3.019, 28.303, 4.392, 0.71, pi)
    p.block(-4.074, -2.872, 0.297, 3.582, 0.636, 0.188, iron, steel)
    p.stamp(ups, -4.074, -2.872, 0.397, 3.516, 0.607)
    p.stamp(transit, -4.074, -2.872, 0.196, 3.501, 0.593, pi)
    for (const d of [-1, 1]) {
      p.block(x + d * 1.769, -2.189, 28.4, 0.058, 1.015, 0.057, iron, steel)
      const u = -4.074 + 1.42 * d
      p.block(u, -2.285, 0.299, 0.058, 0.647, 0.063, iron, steel)
      p.block(u, -2.001, 0.884, 0.059, 0.083, 1.266, iron, steel)
      p.block(u, -1.709, 1.421, 0.063, 0.618, 0.057, iron, steel)
    }
  }
  batch.compile()
}

function glassLift(p: Shop) {
  const { u, v, w, d } = glassCore
  p.block(u, -0.077, v, w - 0.044, 11.83, d - 0.066, 0xa7c2c9, windowGlass)
  for (const k of [-1, 1]) {
    p.block(u + k * 0.335, -0.077, v, 0.069, 11.82, 0.132, grey, steel)
    for (const s of [-1, 1])
      p.block(u + k * (w * 0.5 - 0.046), -0.077, v + s * (d * 0.5 - 0.054), 0.097, 11.81, 0.104, iron, steel)
  }
  p.block(u, 1.319, v, w - 0.238, 2.668, d - 0.407, 0x6e818a, steel)
  for (let i = -4; i < 5; i++) {
    p.block(u, i * 1.302, v, w + 0.011, 0.084, d, i === 0 ? iron : silver, steel)
    p.block(u, i * 1.302 - 0.067, v, w + 0.017, 0.033, d, grey, steel)
  }
  for (const h of [0.143, 2.663]) p.block(u, h, v, w - 0.172, 0.065, d - 0.23, light, glow)
  for (let i = -1; i <= 1; i++) p.block(u, i * 4.03, v, 0.058, 3.99, 0.088, 0x4a5156, steel)
}

function atriumCeiling(p: Shop) {
  p.block(0, 4.934, -18.161, 13.051, 0.222, 6.666, 0xebdfc2)
  for (let i = -2; i <= 2; i++) {
    p.block(i * 2.591, 4.817, -18.151, 2.58, 0.159, 6.617, sugar)
    p.block(i * 2.591, 4.719, -17.71, 2.318, 0.051, 3.927, 0x988568, steel)
    p.block(i * 2.591, 4.682, -17.71, 2.229, 0.036, 3.798, 0xffeab6, glow)
    for (let j = -1; j <= 1; j++) p.block(i * 2.591, 4.654, -17.71 + j * 0.964, 2.237, 0.021, 0.03, 0xc9bfa4)
    downlight(p, i * 2.591, 4.713, -20.69, 0.207)
  }
  p.block(0, 4.117, -14.877, 11.231, 3.046, 0.228, iron, steel)
  p.stamp(transit, 0, 3.315, -15.002, 4.971, 0.903, pi)
  for (let j = -4; j <= 4; j++) {
    p.block(j * 1.21, 5.721, -14.828, 0.118, 0.542, 0.139, grey, steel)
    p.block(j * 1.21, 5.561, -14.574, 1.193, 0.064, 0.51, grey, steel)
  }
  for (const s of [-1, 1]) {
    p.block(s * 5.553, 4.008, -14.563, 0.094, 3.083, 0.339, iron, steel)
    p.block(s * 5.569, 4.012, -14.373, 0.055, 2.911, 0.028, 0xf9f3de, glow)
  }
}

function entrancePaving(b: Shop, p: Shop) {
  const [x, z] = localPoint(m16.x, m16.z, m16.yaw, -29, -118.11)
  const u = -4.153
  tactile(b, x, z, ...p.point(u, 38.49), -6)
  tactile(p, u, 38.49, u, 4.215, -6)
  tactile(p, u, 4.215, 1.987, 4.215, -6)
  tactile(p, 1.987, 4.215, 1.987, -0.747, -6)
  const [X, Z] = p.point(u, 25.72)
  tactile(b, X, Z, 176.486, -124.817, -6)
  tactile(b, 176.486, -124.817, 176.41, -130.171, -6)
  tactile(b, 176.41, -130.171, 173.12, -130.13, -6)
  tactile(b, 173.12, -130.13, 173.152, -129.213, -6)
  for (const [x, z] of [[X, Z], p.point(u, 4.215), p.point(1.987, 4.215), [173.12, -130.13]]) {
    b.block(x, -5.961, z, 0.614, 0.021, 0.614, 0xe1aa23)
    for (let i = -3; i < 4; i++)
      for (let j = -3; j < 4; j++)
        b.block(x + i * 0.078, -5.948, z + 0.078 * j, 0.032, 0.014, 0.032, 0xffdf61)
  }
}
function ceilingPanels(p: Shop) {
  const base = 0x998b80
  for (let i = 0; i < 11; i++) {
    const v = 2.681 + i * 2.463
    const left = i < 4 ? -8.91 : i < 7 ? -10.602 : -7.096
    const right = i < 3 ? 6.607 : i < 6 ? 4.581 : i < 8 ? 0.418 : -0.881
    const n = Math.ceil((right - left) / 1.721),
      pitch = (right - left) / n
    p.block((left + right) / 2, -1.832, v, right - left, 0.168, 2.49, grey, steel)
    for (let j = 0; j < n; j++) {
      const u = left + pitch * (j + 0.5)
      for (const d of [-1, 1])
        p.block(u, -1.902, v + d * 0.615, pitch - 0.021, 0.059, 1.212, j % 4 ? base : 0xa3978e, steel)
      if ((i + j) % 3) continue
      p.block(u, -1.94, v + 0.615, 0.503, 0.046, 0.506, grey, steel)
      p.block(u, -1.967, v + 0.615, 0.426, 0.032, 0.426, 0xfff2d6, glow)
    }
  }
}
function trim(p: Shop) {
  for (const [lo, hi] of wellEnds) {
    const x = (lo + hi) * 0.5
    p.block(x, 0.528, -13.637, hi - lo, 1.034, 0.06, 0xacc7d2, windowGlass)
    p.block(x, 1.056, -13.637, hi - lo, 0.098, 0.104, silver, steel)
    p.block(x, 0.085, -13.637, hi - lo, 0.174, 0.107, iron, steel)
    for (const u of [lo + 0.043, hi - 0.043]) p.block(u, 0.53, -13.637, 0.081, 1.076, 0.104, grey, steel)
  }
  for (const s of [-1, 1]) {
    const u = 5.536 * s
    p.block(u, -1.986, -6.092, 0.153, 0.919, 14.971, 0xd2cbbf, steel)
    for (let j = 0; j < 19; j++) {
      const v = -13.559 + ((j + 0.5) * 14.93) / 19
      p.block(u, -0.777, v, 0.194, 1.334, 0.769, s === 1 ? 0xdfdcd3 : 0xabacad)
      p.block(u, -1.682, v, 0.213, 0.188, 0.77, 0x716457, steel)
      p.block(u, -2.316, v, 0.213, 0.136, 0.77, iron, steel)
    }
    p.block(u, -2.412, -6.092, 0.224, 0.071, 14.932, light, glow)
  }
  p.block(0, -2.015, 1.384, 11.284, 0.878, 0.187, 0x595b60, steel)
  p.block(0, -2.405, 1.432, 11.257, 0.072, 0.174, 0xffefce, glow)
  p.block(-7.132, -2.797, 0.121, 3.531, 0.579, 0.102, 0x33251e)
  p.stamp(
    plaque('Eat & Walk', 'LINKS MARCHE', '#36261b', '#fff0d6', 693, 128),
    -7.132,
    -2.788,
    0.18,
    3.489,
    0.552,
  )
  p.stamp(aisle, -7.132, -2.791, 0.059, 3.475, 0.538, pi)
  for (const d of [-1, 1]) p.block(-7.132 + d * 1.391, -2.228, 0.129, 0.035, 0.608, 0.064, 0x554941, steel)
}

export function linksAccess(g: T.Group) {
  const batch = new Shop(g),
    p = batch.at(visionSite)
  glassLift(p)
  atriumCeiling(p)
  trim(p)
  entrancePaving(batch, p)
  ceilingPanels(p)
  const a = batch.at(curveSite)
  // Fit the finished fascia to the same radius as the screen.
  const step = 9.36 / 8.92 / 18
  for (let k = -9; k < 9; k++) {
    const angle = (k + 0.5) * step,
      x = 8.92 * Math.sin(angle),
      z = 8.92 * (Math.cos(angle) - 1) - 0.158
    for (const [y, h] of [
      [-5.68, 0.63],
      [-2.193, 0.898],
    ])
      a.block(x, y, z, 0.529, h, 0.29, iron, steel, angle)
    a.block(x, -5.343, z + 0.036, 0.524, 0.061, 0.297, silver, steel, angle)
  }
  for (const d of [-1, 1]) a.block(4.743 * d, -3.899, -1.329, 0.861, 4.156, 0.444, iron, steel)
  const { x, z } = roundScreen
  for (const h of [-5.452, -2.328]) {
    batch.round(x, h, z, 1.94, 0.084, silver, steel)
    batch.round(x, h + 0.113 * Math.sign(h + 4), z, 1.957, 0.019, light, glow)
  }
  batch.compile()
}
