import { glow, label, steel } from '../../../../core/art.ts'
import { godivaCounter } from './godivaCounter.ts'
import { orderDesk, rightWall } from './godivaLayout.ts'
import { downlight, glaze, plaque, print, Shop, side, windowGlass, wood } from '../interiors/interiorArt.ts'
import { espresso, ivory } from '../interiors/interiorDining.ts'

const champagne = 0xe5ae6d,
  brown = 0x70412e,
  paint = 0xf5e1c3,
  zinc = 0xabaaa3
const menu = print(927, 285, (c, w, h) => {
  c.fillStyle = '#3a2a22'
  c.fillRect(0, 0, w, h)
  label(c, 'GODIVA', 56, 37, 29, '#e2be8e', 620)
  label(c, 'café', 198, 39, 22, '#eed4a9', 620)
  c.fillStyle = '#c89b64'
  c.fillRect(48, 65, w - 96, 2)
  for (const [i, [jp, en]] of [
    ['ショコリキサー', 'CHOCOLIXIR'],
    ['カフェラテ', 'CAFÉ LATTE'],
    ['クレープロール', 'CRÊPE ROLL'],
    ['ブレンドコーヒー', 'BLEND COFFEE'],
    ['ティラミス', 'TIRAMISU'],
    ['ショートケーキ', 'SHORTCAKE'],
  ].entries()) {
    const x = 181 + 282 * (i % 3),
      y = 103 + 91 * Math.floor(i / 3)
    label(c, jp, x, y, 28, '#fffaef', 650, 'center', 251)
    label(c, en, x, y + 38, 19, '#e5c194', 520, 'center')
  }
})
const titles = plaque('GODIVA café', 'DIAMOR OSAKA', '', '#fff6e9', 664, 152)
function window(b: Shop) {
  // The long return faces the D-27 approach and shows the prep bench.
  const q = b.at(rightWall),
    a = 3.674,
    c = 6.929,
    span = c - a,
    x = (a + c) * 0.5
  const wall = (u: number, v: number) => {
    q.block((u + v) * 0.5, 1.881, 0, v - u, 3.769, 0.141, paint)
    q.block((u + v) * 0.5, 0.082, 0.011, v - u, 0.133, 0.164, 0x9b7253, steel)
    const n = Math.ceil((v - u) / 1.166)
    for (let i = 0; i < n; i++) q.block(u + ((v - u) * i) / n, 1.93, 0.074, 0.011, 3.584, 0.009, 0xcbbba5)
  }
  wall(0, a)
  wall(c, Math.hypot(8, 0.477 * 8))
  q.block(x, 0.505, 0, span, 1.018, 0.142, champagne, wood)
  q.block(x, 3.284, 0, span, 0.961, 0.143, paint)
  for (const u of [a, c]) q.block(u, 1.883, 0, 0.075, 1.942, 0.177, brown, steel)
  for (const y of [1.004, 2.784]) q.block(x, y, 0, span, 0.062, 0.194, champagne, steel)
  q.block(x, 1.886, 0.015, span - 0.063, 1.727, 0.018, 0xcdeaf1, windowGlass)
  q.block(x, 0.553, 0.089, span - 0.073, 0.794, 0.037, 0xc98d50, wood)
  for (let j = 0; j < 80; j++)
    q.block(a + 0.055 + j * 0.03986, 0.553, 0.106, 0.018, 0.794, 0.021, 0xd6a260, wood)
  q.stamp(titles, x, 0.579, 0.123, 2.438, 0.605)
  q.block(x, 1.001, -0.287, span, 0.079, 0.758, 0xffedce, glaze)
  q.block(x, 0.493, -0.279, span, 0.951, 0.647, 0x8a6543)
  for (let i = 0; i < 3; i++) {
    const u = x + (i - 1) * 0.572
    q.round(u, 1.069, -0.354, 0.437, 0.049, 0x343130, steel)
    q.round(u, 1.096, -0.354, 0.385, 0.018, i % 2 ? 0xc98b46 : 0x633721)
    for (let j = 0; j <= 4; j++)
      q.oval(
        u + Math.cos(j * 1.26) * 0.121,
        1.129,
        -0.354 + Math.sin(j * 1.26) * 0.086,
        0.062,
        0.071,
        0.067,
        j % 2 === 0 ? 0xf9dfbd : 0xb83623,
      )
  }
  for (let k = 0; k < 7; k++) {
    q.round(c - 0.342, 1.056 + k * 0.021, -0.433, 0.295, 0.023, 0xfffaed, glaze)
    q.round(a + 0.366, 1.062 + k * 0.029, -0.316, 0.189, 0.031, 0xdde8e4, glaze)
  }
  q.block(x, 2.742, -0.502, span, 0.118, 0.925, paint)
  for (const u of [a + 0.592, c - 0.592]) downlight(q, u, 2.669, -0.372, 0.119)
  q.soft(x, 2.607, -0.276, 0.35, 0.173, 0.191, 0x56575b, steel)
  q.block(x, 2.601, -0.159, 0.142, 0.104, 0.061, 0x212328, glaze)
  q.block(x, 2.599, -0.122, 0.089, 0.068, 0.023, 0x535e64, glaze)
}
function supplies(b: Shop) {
  const q = b.at({ x: 5.784, z: -9.362, yaw: -side })
  q.block(0, 0.495, 0.356, 2.739, 0.986, 0.675, 0x967452, wood)
  q.block(0, 0.988, 0.383, 2.786, 0.081, 0.767, 0xf3ebe0, glaze)
  for (let i = -2; i <= 2; i++) {
    q.block(i * 0.516, 0.487, 0.71, 0.506, 0.844, 0.03, zinc, steel)
    q.block(i * 0.516, 0.821, 0.737, 0.251, 0.023, 0.049, brown, steel)
  }
  espresso(q, -0.558, 1.033, 0.325)
  for (const u of [0.393, 0.622, 0.851, 1.08]) {
    q.round(u, 1.177, 0.418, 0.139, 0.281, 0xf0d3af)
    q.round(u, 1.339, 0.418, 0.052, 0.059, 0x292424, steel)
    q.block(u, 1.375, 0.471, 0.033, 0.023, 0.127, 0x262426)
  }
  for (const y of [1.87, 2.273]) {
    q.block(0, y, 0.218, 2.556, 0.055, 0.427, champagne, wood)
    q.block(0, y - 0.03, 0.41, 2.464, 0.024, 0.021, 0xffedcf, glow)
    for (let i = -6; i <= 6; i++) {
      const x = i * 0.17
      for (let j = 0; j < 3; j++)
        q.round(x, y + 0.06 + j * 0.067, 0.282, 0.124, 0.082, i === 0 || i === 4 ? 0xab8466 : ivory, glaze)
    }
  }
}
export function godivaKitchen(b: Shop) {
  const q = b.at(orderDesk)
  godivaCounter(q)
  window(b)
  supplies(b)
  q.block(0, 3.302, -0.64, 7.633, 0.611, 1.117, 0xc4905c, wood)
  q.block(0, 2.972, -0.112, 7.572, 0.044, 0.083, 0xffe9c2, glow)
  q.block(-0.098, 2.583, -0.813, 2.721, 0.846, 0.138, 0x8d6144, wood)
  q.stamp(menu, -0.098, 2.581, -0.739, 2.691, 0.811)
  for (const k of [-1, 1]) {
    const x = k * 2.719
    q.block(x, 2.387, -0.381, 0.043, 1.193, 0.043, 0x916f4a, steel)
    q.oval(x, 1.839, -0.381, 0.317, 0.324, 0.317, 0xffe4b8, glow)
    q.round(x, 2.014, -0.381, 0.112, 0.073, brown, steel)
  }
  q.stamp(plaque('イートイン', 'EAT IN', '#b98045', '#fff7e0', 336, 118), -2.776, 3.245, -0.076, 1.342, 0.379)
  q.stamp(plaque('お会計', 'ORDER', '#b98045', '#fff7e0', 336, 118), 2.572, 3.245, -0.076, 1.342, 0.379)
  // A short return closes the staff-only side at the end of the banquette.
  b.block(3.865, 1.836, -10.737, 3.913, 3.665, 0.091, 0xc99251, wood)
  b.block(orderDesk.x + 0.418, 0.49, -3.172, 0.833, 0.974, 0.063, champagne, wood)
  b.block(3.083, 1.842, -3.231, 0.795, 3.67, 0.132, 0xf0cda4)
}
