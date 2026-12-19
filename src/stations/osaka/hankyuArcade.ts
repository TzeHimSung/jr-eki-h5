import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  glass,
  glow,
  label,
  random,
  solid,
  steel,
  warm,
} from '../../core/art.ts'
import { windows, arcadeColumns, doorClear, arches } from './eastLayout.ts'
import { umedaHangingSign } from './signage/index.ts'

const brass = 0xae8751,
  bronze = 0x372a27,
  stone = 0xe3ceae
const west = Math.PI / 2

// Freestanding folded paper and textile displays instead of freezing a
// seasonal campaign in the concourse. Each sits several metres behind glass.
function displays(b: Batch) {
  const rng = random(1936)
  const colors = [
    [0xb95747, 0xf1bc81, 0x4f262a],
    [0x366470, 0x9cc7cb, 0x274054],
    [0xb06a8c, 0xefabad, 0x5a3249],
    [0x626ca2, 0xe2d6a7, 0x252343],
    [0x47785b, 0xe7b565, 0x234743],
    [0xb07842, 0xf0d795, 0x804037],
    [0xc17884, 0xc2d8be, 0x4c4850],
  ]
  const fan = new T.CylinderGeometry(0.05, 0.5, 1, 7)
  for (const [i, z] of windows.entries()) {
    const [main, accent, back] = colors[i]
    b.block(-13.74, 5, z, 0.23, 9.52, 8.17, back)
    b.block(-11.7, 0.44, z, 4.1, 0.23, 8.22, main)
    for (const s of [-1, 1]) {
      b.block(-11.61, 4.94, z + s * 4.11, 4.34, 9.36, 0.155, bronze)
      b.block(-9.63, 4.94, z + s * 4.1, 0.49, 9.47, 0.31, bronze, steel)
      b.block(-9.38, 5, z + s * 4, 0.032, 9.11, 0.044, brass, steel)
      b.block(-12.1, 9.25, z + s * 2.1, 2.8, 0.06, 3.83, 0xfff2db, glow)
      b.block(-13.61, 5.31, z + s * 2.01, 0.055, 7.97, 3.91, main, glow)
      for (let j = 0; j < 9; j++)
        b.block(-13.56, 5.75, z + s * (0.17 + j * 0.46), 0.032, 7.1, 0.066, accent, steel)
    }
    for (const y of [0.57, 6.62, 9.45]) {
      b.block(-9.6, y, z, 0.43, 0.27, 8.34, bronze)
      b.block(-9.38, y, z, 0.025, 0.038, 8.02, brass, steel)
    }
    for (let j = -3; j <= 3; j++) b.block(-9.62, 8.01, z + j * 1.02, 0.15, 2.9, 0.082, bronze, steel)
    for (const d of [-1.99, 1.99]) b.block(-9.7, 3.52, z + d, 0.11, 6.08, 0.039, 0x4a4339, steel)
    for (let j = 0; j < 5; j++) {
      const Z = z + (j - 2) * 1.31,
        x = -11.48 + 0.43 * Math.cos(j * 2 + i)
      const h = 0.79 + 1.46 * (0.5 + 0.5 * Math.sin(i + j * 1.32))
      b.block(x, 0.55 + h / 2, Z, 1.07, h, 1.08, j % 2 ? accent : main, solid, 0.06)
      b.block(x, 0.56 + h, Z, 1.22, 0.08, 1.21, 0xffddb1, glow)
      b.pipe(x, 0.66 + h, Z, x, 3.17 + h, Z, 0.04, brass, steel)
      // A turned, tapered dress form with a three-dimensional pleated skirt.
      const coat = j % 2 ? 0xf5e6d2 : back
      b.dot(x, 1.89 + h, Z, 0.38, 0.74, 0.64, coat)
      b.block(x, 1.12 + h, Z, 0.92, 1.05, 1.2, coat, solid, 0, 0, 0, fan)
      b.dot(x, 2.53 + h, Z, 0.25, 0.39, 0.27, 0xe3d6c3)
      for (const side of [-1, 1])
        b.pipe(x, 2.12 + h, Z + 0.22 * side, x + 0.07, 1.47 + h, Z + 0.44 * side, 0.119, coat)
    }
    for (let k = 0; k < 11; k++) {
      const X = -12.2 + rng() * 1.49,
        Y = 4.6 + rng() * 3.49,
        Z = z - 3.48 + k * 0.669
      const r = 0.38 + rng() * 0.93,
        tilt = rng() * 1.4 - 0.7
      b.pipe(X, 9.22, Z, X, Y, Z, 0.012, 0xe2c48a)
      for (let l = 0; l < 12; l++) {
        const a = tilt + l * 0.204
        b.block(
          X + 0.017 * (l % 2),
          Y + Math.sin(a) * r * 0.53,
          Z + Math.cos(a) * r * 0.53,
          0.078,
          0.25 * r,
          r,
          k % 3 ? accent : main,
          l % 4 ? solid : glow,
          0,
          -a,
        )
      }
      b.dot(X + 0.11, Y, Z, 0.14, 0.13, 0.13, 0xffdb87, glow, true)
    }
    b.block(-9.58, 5.015, z, 0.043, 9.01, 8, 0xcde4e7, glass)
  }
}

function wroughtPortal(b: Batch, z: number, w: number) {
  // Deep lintel, arched transom, bronze branching tracery, four glazed doors.
  const x = -14.63
  for (const s of [-1, 1]) {
    b.block(x, 4.47, z + (s * w) / 2, 0.74, 8.94, 0.24, bronze, steel)
    b.block(-12.3, 5.33, z + s * (w / 2 + 0.4), 5.02, 10.67, 0.68, stone)
  }
  for (let i = 0; i < 28; i++) {
    const a = (i * Math.PI) / 28,
      A = ((i + 1) * Math.PI) / 28
    const y = 6.62 + Math.sin(a) * 2.68,
      Y = 6.62 + Math.sin(A) * 2.68
    const u = z + w * 0.5 * Math.cos(a),
      v = z + w * 0.5 * Math.cos(A)
    b.pipe(x, y, u, x, Y, v, 0.165, bronze, steel)
    b.block(x - 0.09, (Y + 10.47) / 2, (u + v) / 2, 0.35, 10.51 - Y, Math.abs(v - u) + 0.035, stone)
  }
  b.block(x - 0.2, 6.3, z, 0.062, 6.86, w, 0xf3c581, glow)
  for (let i = -7; i <= 7; i++) {
    const Z = z + (i * w) / 16,
      top = 6.57 + 2.68 * Math.sqrt(1 - (i / 8) ** 2)
    b.pipe(x, 3.4, Z, x, top, Z, 0.083, bronze, steel)
    for (let j = 0; j < 6; j++) {
      const h = 3.7 + ((top - 3.7) * j) / 7
      b.pipe(x + 0.02, h, Z, x + 0.02, h + 0.51, Z + (j % 2 ? -0.51 : 0.51), 0.043, 0x715239, steel)
    }
  }
  b.block(x, 3.14, z, 0.62, 0.48, w, bronze, steel)
  b.block(x + 0.33, 3.37, z, 0.045, 0.055, w, warm, glow)
  for (let j = -3; j <= 3; j++) {
    const Z = z + (j * w) / 8
    if (Math.abs(Z - z) < doorClear / 2 + 0.051) continue
    b.block(x, 1.46, Z, 0.13, 2.89, 0.098, brass, steel)
    b.block(x + 0.087, 1.09, Z, 0.058, 0.69, 0.068, 0xead3a9, steel)
  }
  for (const d of [-1, 1]) {
    b.block(x, 1.48, z + (d * (w + doorClear)) / 4, 0.075, 2.89, (w - doorClear) / 2, 0x8ba8ac, glass)
    b.block(x, 1.46, z + d * (doorClear / 2 + 0.063), 0.161, 2.917, 0.11, brass, steel)
  }
}

// The permanent window dimensions and two portals follow Hankyu's own
// description of the Umeda flagship, not the old row of poster stands.
export function departmentArcade(g: T.Group) {
  const b = new Batch(g)
  displays(b)
  for (const [z, w] of arches) wroughtPortal(b, z, w)
  b.block(-11.36, 10.17, 49.7, 3.62, 1.18, 105.4, stone)
  for (const z of arcadeColumns) {
    b.block(-10.26, 5.26, z, 1.2, 10.51, 1.61, stone)
    b.block(-9.64, 0.47, z, 0.56, 0.94, 1.72, 0xcab695)
    for (const y of [0.073, 1.07, 6.4, 9.9]) b.block(-9.63, y, z, 0.3, 0.051, 1.69, 0x99856b, steel)
    b.block(-9.28, 4.25, z, 0.45, 2.51, 0.32, bronze, steel)
    b.block(-9.1, 4.52, z, 0.44, 1.46, 0.41, 0xffe6ab, glow)
    for (const y of [3.77, 5.3]) b.block(-9.07, y, z, 0.51, 0.127, 0.49, bronze, steel)
    b.block(8.23, 5.37, z, 1.15, 10.7, 1.6, 0xf2e5ce)
    b.block(8.23, 0.56, z, 1.22, 1.12, 1.68, 0xb6a692)
    for (const y of [0.17, 0.9, 3.6, 9.82]) b.block(8.23, y, z, 1.24, 0.06, 1.71, brass, steel)
    b.block(7.6, 4.4, z, 0.27, 1.68, 0.31, warm, glow)
    contact(b, 8.23, 0, z, 2.42, 2.67)
  }
  const ad = canvas(1024, 192, (c) => {
    c.fillStyle = '#251f1f'
    c.fillRect(0, 0, 1024, 192)
    c.font = 'italic 600 127px Georgia, serif'
    c.textAlign = 'center'
    c.fillStyle = '#ffdfb3'
    c.fillText('Hankyu', 512, 143)
  })
  const sign = new T.MeshBasicMaterial({ map: ad })
  for (const [z] of arches) b.wall(-14.29, 3.12, z, 3.87, 0.63, west, sign)
  for (let j = 0; j < 61; j++) {
    const z = 1.5 + j * 1.65
    for (const s of [-1, 1]) b.block(s * 8.2, 10.01, z, 2.9, 0.062, 1.642, warm, glow)
    for (let i = -4; i < 5; i++) {
      const x = 1.65 * i
      b.block(x, 9.97, z, 1.643, 0.11, 1.642, (i + j) % 3 ? 0xe7dac5 : 0xd6cdbf)
      if ((i + j) % 3 === 0) b.dot(x, 9.892, z, 0.154, 0.057, 0.154, 0xfffaed, glow, true)
    }
  }
  for (const s of [-1, 1]) {
    b.block(s * 7.47, 9.86, 51, 0.27, 0.33, 100, stone)
    b.block(s * 7.64, 9.78, 51, 0.085, 0.089, 100, 0xfff1d6, glow)
    for (const x of [4.98, 5.43, 6.2, 8.98]) b.block(s * x, 0.016, 51, 0.043, 0.016, 100, 0x75604d, steel)
  }
  for (const z of [17, 51, 83]) {
    umedaHangingSign(b, {
      x: -1.44,
      y: 4.27,
      z,
      w: 5.4,
      h: 0.86,
      rot: Math.PI,
      ceilingY: 9.93,
      theme: 'hankyuDept',
      front: {
        jp: '阪神電車・地下鉄谷町線',
        en: 'Hanshin Railway / Tanimachi Line',
        badges: ['HS', 'T20'],
        arrow: 'up',
      },
      back: {
        theme: 'hankyu',
        jp: '阪急電車 大阪梅田駅・JR大阪駅',
        en: 'Hankyu Osaka-Umeda Sta. / JR Osaka Sta.',
        badges: ['HK', 'JR'],
        arrow: 'up',
      },
    })
  }
  // Brass-trimmed directory just inside the east arcade.
  const directory = canvas(630, 1092, (c) => {
    c.fillStyle = '#272527'
    c.fillRect(0, 0, 630, 1092)
    label(c, '阪急うめだ本店', 35, 64, 61, '#ffd497')
    label(c, 'HANKYU   UMEDA', 36, 128, 33, '#f0dfc6')
    const list = [
      'レストラン街',
      'こども服',
      'うめだスーク',
      '祝祭広場',
      'スポーツ',
      'リビング',
      '婦人服',
      '婦人服',
      '婦人靴',
      '婦人服',
      '化粧品',
      '服飾雑貨',
      '食品',
      '生鮮食品',
    ]
    for (const [j, txt] of list.entries()) {
      const y = 208 + j * 62
      c.fillStyle = '#706456'
      c.fillRect(35, y - 29, 548, 1)
      label(c, j < 12 ? 12 - j + 'F' : 'B' + (j - 11), 54, y, 34, '#f8d2a6')
      label(c, txt, 179, y, 33, '#fff7e5')
    }
  })
  b.wall(7.614, 2.24, 48, 1.21, 2.21, -west, new T.MeshBasicMaterial({ map: directory }))
  b.finish()
}
