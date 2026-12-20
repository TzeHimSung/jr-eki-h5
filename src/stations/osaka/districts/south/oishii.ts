import * as T from 'three'
import { Batch, canvas, glow, label, random, steel, warm } from '../../../../core/art.ts'
import { pubCrates } from '../east/linksLayout.ts'

const dark = 0x2b2929,
  wood = 0x8a502a
const lantern = new T.LatheGeometry(
  [
    [0.075, 0],
    [0.14, 0.043],
    [0.174, 0.161],
    [0.17, 0.411],
    [0.145, 0.504],
    [0.091, 0.56],
  ].map(([x, y]) => new T.Vector2(x, y)),
  15,
)

function alleySign() {
  const map = canvas(1536, 416, (c) => {
    c.fillStyle = '#faf3da'
    c.fillRect(0, 0, 1536, 416)
    const names = ['焼鳥', 'おでん', '日本酒', '焼肉', 'たこ焼', 'ラーメン']
    const colors = ['#902c1f', '#7e7f43', '#463054', '#8c292f', '#45774b', '#cf7534']
    for (let i = 0; i < 6; i++) {
      const x = i < 3 ? i * 149 : 1536 - (6 - i) * 149
      c.fillStyle = colors[i]
      c.fillRect(x, 0, 147, 416)
      const word = names[i]
      for (let k = 0; k < word.length; k++)
        label(c, word[k], x + 74, 205 + 81 * (k + 0.5 - word.length / 2), 64, '#fff6de', 550, 'center')
    }
    label(c, 'オイシイもの', 768, 105, 62, '#3b211b', 700, 'center')
    label(c, '横 丁', 768, 224, 157, '#432920', 700, 'center')
    label(c, 'L I N K S    U M E D A', 768, 362, 32, '#5f483b', 600, 'center')
  })
  return new T.MeshBasicMaterial({ map, color: new T.Color(1.35, 1.27, 1.17) })
}

export function foodAlley(group: T.Group) {
  const b = new Batch(group),
    fine = new Batch(group),
    rnd = random(3734)
  const sign = alleySign()
  b.block(1.38, 4.17, -1.23, 18.51, 0.166, 33.91, dark)
  b.block(0.03, 1.943, 6.963, 5.553, 3.882, 0.08, 0x573928)
  for (let k = -19; k <= 19; k++) b.block(k * 0.137, 1.84, 7.03, 0.034, 3.68, 0.06, 0xb0855c)
  for (const dir of [-1, 1]) {
    const v = dir > 0 ? 7.22 : -10.59
    b.block(0, 3.263, v, 4.34, 1.264, 0.177, dark, steel)
    b.wall(0, 3.256, v + dir * 0.094, 4.181, 1.132, dir > 0 ? 0 : Math.PI, sign)
    for (const u of [-1.71, 1.71]) b.pipe(u, 3.67, v, u, 4.277, v, 0.032, dark, steel)
    for (const t of [3.2, 4.66, 5.71])
      b.pipe(t * dir, 3.823, -17.9, t * dir, 3.823, 15.56, t === 4.66 ? 0.257 : 0.083, metal, steel)
    for (let k = 0; k < 12; k++) {
      const z = 12.79 - k * 2.42
      b.block(dir * 4.49, 3.66, z, 4.26, 0.171, 0.19, dark, steel)
      b.block(dir * 4.53, 3.58, z, 3.51, 0.053, 0.063, wood)
      const u = dir * (k % 2 ? 5.51 : 3.45),
        h = 2.576 + rnd() * 0.21
      b.pipe(u, h + 0.52, z, u, 3.79, z, 0.029, 0x382921)
      b.block(u, h, z, 1, 1, 1, k % 3 === 1 ? 0xe4471b : 0xffbc68, glow, 0, 0, 0, lantern)
      for (const y of [-0.02, 0.561]) fine.pipe(u, h + y, z, u, h + y + 0.047, z, 0.225, dark)
      for (let j = 0; j < 9; j++)
        fine.pipe(u, h + 0.089 + 0.048 * j, z, u, h + 0.099 + 0.048 * j, z, 0.346, 0xbe7643)
      b.block(dir * 4.43, 0.012, z, 3.042, 0.018, 2.396, k % 2 ? 0x826752 : 0x8b705b)
      for (const side of [-1, 1]) b.block(dir * 4.43 + side * 1.336, 0.029, z, 0.073, 0.021, 2.42, 0xdcc18c)
    }
  }
  for (const [i, [x, z]] of pubCrates.entries()) {
    const ink = i % 2 ? 0xb73726 : 0xe7ab2a
    for (let j = 0; j < 3; j++) {
      const y = 0.337 * j
      for (const u of [-1, 1]) {
        b.block(x + 0.206 * u, y + 0.164, z, 0.045, 0.305, 1.067, ink)
        for (let k = 0; k < 10; k++)
          fine.block(x + 0.231 * u, y + 0.16, z - 0.449 + 0.1 * k, 0.023, 0.148, 0.061, 0x572e1d)
        b.block(x, y + 0.167, z + u * 0.515, 0.426, 0.317, 0.04, ink)
        b.block(x, y + 0.226, z + u * 0.54, 0.222, 0.053, 0.012, dark)
      }
      b.block(x, y + 0.025, z, 0.444, 0.052, 1.076, ink)
    }
    for (let j = 0; j < 6; j++)
      for (const d of [-1, 1]) {
        const v = z + (j - 2.5) * 0.161
        fine.pipe(x + 0.09 * d, 0.843, v, x + 0.09 * d, 1.128, v, 0.124, j % 2 ? 0x2a4733 : 0x4c2918)
        fine.pipe(x + 0.09 * d, 1.128, v, x + 0.09 * d, 1.251, v, 0.061, j % 2 ? 0x2a4733 : 0x4c2918)
        fine.pipe(x + 0.09 * d, 1.249, v, x + 0.09 * d, 1.272, v, 0.068, warm)
      }
  }
  b.finish(92)
  fine.finish(44)
}
const metal = 0x464748
