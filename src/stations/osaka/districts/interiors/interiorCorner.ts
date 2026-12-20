import * as T from 'three'
import { contact, glow, label, random, solid, steel, steelGray } from '../../../../core/art.ts'
import { booth, cellar, corner, dining, kitchen } from './interiorLayout.ts'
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
import {
  brass,
  chair,
  cup,
  espresso,
  iron,
  ivory,
  pastries,
  pizza,
  walnut,
  waterGlass,
} from './interiorDining.ts'

const merlot = 0x6a2f31,
  teal = 0x295351,
  red = 0x9e2834,
  pale = 0xe7d7b8
const menu = print(264, 388, (c, w, h) => {
  c.fillStyle = '#232933'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#d8b57b'
  c.lineWidth = 3
  c.strokeRect(10, 10, w - 20, h - 20)
  label(c, 'THE CORNER', w / 2, 55, 28, '#f6dec8', 700, 'center')
  label(c, 'PIZZERIA & CAFÉ', w / 2, 84, 15, '#e3be84', 500, 'center')
  for (const [i, name] of ['石窯ピッツァ', 'パスタ', 'サラダ', 'ドルチェ', 'カフェ'].entries()) {
    label(c, name, w / 2, 142 + i * 46, 23, '#f9e3c8', 530, 'center')
  }
})

function sconce(b: Shop, x: number, y: number, z: number) {
  b.block(x, y, z, 0.197, 0.711, 0.186, 0xffc360, glow)
  for (const s of [-1, 1]) {
    b.block(x, y + 0.386 * s, z, 0.252, 0.062, 0.246, brass, steel)
    b.block(x + s * 0.109, y, z + 0.089, 0.024, 0.774, 0.028, iron, steel)
  }
}

function boothRoom(b: Shop) {
  const p = b.at(booth)
  const diamond = print(440, 327, (c, w, h) => {
    c.fillStyle = '#c9c0a5'
    c.fillRect(0, 0, w, h)
    for (let i = -1; i < 10; i++)
      for (let j = 0; j < 7; j++) {
        const x = 55 * i,
          y = 55 * j
        c.fillStyle = ['#a99479', '#e4d8bf', '#d5c8ad', '#818074'][(i + j * 2 + 4) % 4]
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + 55, y)
        c.lineTo(x + (j % 2 ? 55 : 0), y + 55)
        c.closePath()
        c.fill()
      }
  })
  p.block(-2.824, 2.102, -0.006, 0.137, 4.182, 3.987, walnut, wood)
  p.block(0, 1.79, 1.958, 5.657, 3.558, 0.055, 0x94b9b7, windowGlass)
  for (const x of [-2.752, -1.383, 1.383, 2.752]) p.block(x, 1.8, 1.966, 0.052, 3.591, 0.106, iron, steel)
  p.block(0, 3.87, 1.981, 5.653, 0.752, 0.131, walnut, wood)
  p.stamp(plaque('個室', 'PRIVATE DINING', '', '#fff8d8', 321, 94), 0, 3.84, 2.057, 2.317, 0.623)
  p.stamp(diamond, 0, 1.885, -1.878, 5.491, 3.721)
  p.block(0, 0.731, 0, 4.22, 0.126, 1.142, 0xb7824f, wood)
  for (const s of [-1, 1]) {
    p.block(s * 1.783, 0.377, 0, 0.087, 0.723, 0.917, iron, steel)
    for (let j = -2; j <= 2; j++) {
      chair(p, 0.826 * j, s * 0.938, s > 0 ? 0 : pi, 0x8d8379)
      settings(p, j * 0.826, 0.796, s * 0.347, s > 0 ? 0 : pi)
    }
  }
  p.block(0, 2.517, 0, 3.569, 0.106, 0.128, brass, steel)
  for (const s of [-1, 1]) p.round(1.443 * s, 3.246, 0, 0.027, 1.44, iron, steel)
  p.block(0, 2.458, 0, 3.398, 0.053, 0.084, 0xffedba, glow)
}

function settings(b: Shop, x: number, y: number, z: number, yaw: number) {
  const p = b.at({ x, z, yaw })
  p.round(0, y + 0.012, 0, 0.229, 0.022, ivory, glaze)
  p.round(0, y + 0.024, 0, 0.178, 0.009, 0xfaf4e9, glaze)
  p.block(-0.164, y + 0.011, 0, 0.096, 0.017, 0.196, 0xe8ddc9)
  p.block(-0.171, y + 0.023, 0, 0.015, 0.008, 0.171, 0xc8c4b1, steel)
  p.block(-0.145, y + 0.023, 0, 0.011, 0.008, 0.191, 0xc8c4b1, steel)
  waterGlass(p, 0.164, y, -0.095)
}

function tables(b: Shop) {
  for (const [i, f] of dining.entries()) {
    const p = b.at(f),
      four = i % 3 === 1,
      couch = i % 2 === 0
    p.round(0, 0.045, 0, 0.592, 0.083, iron, steel)
    p.round(0, 0.369, 0, 0.123, 0.714, iron, steel)
    p.round(0, 0.651, 0, 0.42, 0.034, iron, steel)
    if (four) {
      p.soft(0, 0.704, 0, 1.532, 0.087, 0.923, walnut, wood)
      p.soft(0, 0.752, 0, 1.52, 0.024, 0.919, pale, glaze)
    } else {
      p.round(0, 0.707, 0, 0.983, 0.078, walnut, wood)
      p.round(0, 0.752, 0, 0.969, 0.024, ivory, glaze)
    }
    if (couch) {
      const width = four ? 1.909 : 1.486
      p.block(0, 0.264, 0.725, width, 0.526, 0.685, walnut, wood)
      p.soft(0, 0.508, 0.722, width, 0.159, 0.728, teal)
      for (let k = 0; k < 8; k++)
        p.soft(((k - 3.5) * width) / 8, 0.946, 0.99, width / 8 - 0.006, 0.928, 0.133, teal, solid, 0, 0.04)
    }
    for (const x of four ? [-0.427, 0.427] : [0]) {
      if (!couch) chair(p, x, 0.823, 0, 0x79634f)
      chair(p, x, -0.821, pi, i % 3 ? 0x997860 : teal)
      for (const s of [-1, 1]) settings(p, x, 0.77, s * 0.29, s > 0 ? 0 : pi)
    }
    if (four) pizza(p, 0, 0.77, 0, 0.175)
    else if (i % 3) {
      p.block(-0.319, 0.778, -0.022, 0.199, 0.027, 0.307, 0x292c2e)
      p.stamp(menu, -0.319, 0.793, -0.022, 0.177, 0.294, 0, -side)
      cup(p, 0.251, 0.767, 0.027, ivory)
    }
    sconce(p, 0, 2.763, 0)
    p.round(0, 3.64, 0, 0.024, 1.776, iron, steel)
    contact(p, 0, 0, 0, 1.964, 1.912)
  }
}

function stoneOven(b: Shop) {
  const p = b.at({ x: 0, z: -12.596, yaw: 0 })
  const fire = b.screen(324, 158, 0.112, (c, frame) => {
    const g = c.createLinearGradient(0, 0, 0, 158)
    g.addColorStop(0, '#1d100d')
    g.addColorStop(0.52, '#83250d')
    g.addColorStop(1, '#ff6d1b')
    c.fillStyle = g
    c.fillRect(0, 0, 324, 158)
    const rng = random(324)
    for (let i = 0; i < 39; i++) {
      const x = rng() * 324,
        lean = Math.sin(i * 7 + frame * 0.52) * (8 + 23 * rng())
      const y = 126 - rng() * 76 + 18 * Math.sin(4 * i + frame * 0.79)
      const gradient = c.createLinearGradient(x, y, x, 151)
      gradient.addColorStop(0, '#fc581900')
      gradient.addColorStop(0.4, '#ff932c96')
      gradient.addColorStop(0.73, '#ffbc3fdb')
      gradient.addColorStop(1, '#fff1ac')
      c.fillStyle = gradient
      c.beginPath()
      c.moveTo(x - 11, 155)
      c.bezierCurveTo(x - 28, 124, x + lean, y + 15, x + lean, y)
      c.bezierCurveTo(x + lean + 23, y + 47, x - 4, 109, x + 19, 156)
      c.fill()
    }
    for (let i = 0; i < 14; i++) {
      c.fillStyle = i % 3 ? '#3c1714' : '#8b311e'
      c.beginPath()
      c.ellipse(20 + 22 * i, 151 + rng() * 7, rng() * 28 + 14, 4 + rng() * 8, 0.36 * (rng() - 0.5), 0, 2 * pi)
      c.fill()
    }
    c.fillStyle = '#ffd47f'
    for (let i = 0; i < 108; i++) c.fillRect(rng() * 324, 138 + rng() * 20, rng() * 4, 2)
  })
  p.round(0, 0.63, 0, 2.565, 1.246, 0x644734)
  p.round(0, 1.124, 0, 2.711, 0.148, 0xc0a580, wood)
  p.round(0, 2.875, 0, 0.645, 2.345, iron, steel)
  const dome = new T.SphereGeometry(0.5, 28, 11, 0, 2 * pi, 0, side)
  p.block(0, 1.257, 0, 2.628, 2.788, 2.394, 0xb77749, glaze, 0, 0, 0, dome)
  for (let j = 0; j < 7; j++) {
    const y = 1.302 + j * 0.189,
      r = Math.sqrt(1 - ((y - 1.257) / 1.394) ** 2)
    const n = Math.ceil(19 * r)
    for (let i = -n; i <= n; i++) {
      const a = (i * pi) / (2 * n) + (j % 2 ? 0.019 : -0.019)
      if (Math.abs(a) < 0.861 && j < 4) continue
      p.block(
        Math.sin(a) * 1.306 * r,
        y,
        Math.cos(a) * 1.198 * r,
        0.211,
        0.183,
        0.074,
        [0xb04d33, 0xab4b32, 0xc2603f, 0xd57954][(n + i + j) % 4],
        solid,
        a,
        -0.114 * j,
      )
    }
  }
  p.block(0, 1.571, 1.16, 1.528, 0.726, 0.185, iron)
  p.wall(0, 1.546, 1.259, 1.42, 0.633, 0, fire)
  for (let j = -10; j <= 10; j++) {
    const a = j * 0.151
    p.block(
      0.841 * Math.sin(a),
      1.239 + 0.859 * Math.cos(a),
      1.274,
      0.127,
      0.29,
      0.211,
      j % 2 ? 0xb1a288 : 0xc5b395,
      solid,
      0,
      0,
      -a,
    )
  }
  p.block(0, 1.195, 1.249, 2.121, 0.135, 0.712, 0xe2c39c)
  pizza(p, 0.443, 1.265, 1.318, 0.219)
  for (const x of [-0.91, 0.91]) p.pipe(x, 1.285, 1.554, x, 1.31, 0.969, 0.033, walnut)
}

function service(b: Shop) {
  const p = b.at(kitchen),
    wine = b.at(cellar)
  const name = plaque('THE CORNER', 'Pizzeria & Café', '#292625', '#ffedd7', 534, 167)
  const bottleTag = plaque('VINO', '', '#e9ddb4', '#61282e', 126, 67)
  const rng = random(8175)
  for (let j = 0; j < 5; j++) {
    const y = 0.343 + j * 0.626
    ledge(wine, 0, y, 1.397, 5.341, 0.662, walnut)
    for (let i = -9; i <= 9; i++) {
      const x = i * 0.272
      const tint = [0x273827, 0x4c683e, 0x372327, 0x755735][Math.floor(rng() * 4)]
      wine.round(x, y + 0.145, 1.49, 0.143, 0.289, tint, glaze)
      wine.round(x, y + 0.334, 1.49, 0.061, 0.102, tint, glaze)
      wine.round(x, y + 0.412, 1.49, 0.062, 0.074, j % 2 ? brass : merlot, steel)
      wine.stamp(bottleTag, x, y + 0.156, 1.565, 0.098, 0.151)
    }
  }
  wine.block(0, 1.89, 0.93, 5.432, 3.769, 0.232, merlot, wood)
  wine.block(0, 1.89, 1.841, 5.414, 3.769, 0.047, 0xb9d2df, windowGlass)
  for (const x of [-2.655, 0, 2.655]) wine.block(x, 1.89, 1.821, 0.066, 3.769, 0.109, iron, steel)
  wine.stamp(plaque('VINO', '', '', '#ffe0a3', 327, 84), 0, 3.456, 1.899, 1.915, 0.478)
  for (const s of [-1, 1]) {
    p.block(s * 5.673, 1.918, -1.746, 8.791, 3.836, 0.27, 0xbeb39c)
    p.block(s * 5.673, 0.537, -1.32, 8.765, 1.072, 0.724, 0x8e8981, steel)
    for (let i = 0; i < 3; i++) {
      const y = 1.521 + i * 0.569
      ledge(p, s * 5.611, y, -1.381, 7.922, 0.519, walnut)
      for (let j = 0; j < 12; j++) {
        const x = s * (2.016 + j * 0.643)
        if (i === 1) {
          const h = 0.213 + rng() * 0.132
          p.round(x, y + h * 0.5, -1.364, 0.223, h, (i + j) % 2 ? merlot : 0x49563f, glaze)
          p.round(x, y + h + 0.023, -1.364, 0.233, 0.053, 0xdbcc99, steel)
          p.stamp(bottleTag, x, y + h * 0.56, -1.247, 0.143, 0.091)
        } else if (i === 2 && (s > 0 || j % 3 !== 1)) {
          for (const dz of [-0.123, 0.123]) {
            p.round(x + dz, y + 0.023, -1.305, 0.131, 0.029, steelGray, steel)
            p.round(x + dz, y + 0.118, -1.305, 0.019, 0.181, brass, steel)
            p.oval(x + dz, y + 0.27, -1.305, 0.185, 0.213, 0.185, 0xc0dae0, windowGlass)
            p.round(x + dz, y + 0.355, -1.305, 0.169, 0.146, 0xdbf3f3, windowGlass)
          }
        } else {
          const count = 3 + Math.floor(rng() * 5)
          for (let k = 0; k < count; k++)
            p.round(x, y + 0.024 + k * 0.044, -1.336, 0.321, 0.041, ivory, glaze)
        }
      }
    }
    p.block(s * 5.004, 0.498, 1.609, 9.994, 0.995, 0.948, merlot, wood)
    p.block(s * 5.004, 1.021, 1.579, 9.998, 0.134, 1.075, pale, glaze)
    p.block(s * 5.004, 0.931, 2.068, 9.994, 0.039, 0.071, 0xffc788, glow)
    for (let j = 0; j < 10; j++) p.block(s * (j + 0.5), 0.487, 2.092, 0.043, 0.931, 0.035, brass, steel)
    for (const u of [2.51, 5.49, 8.47]) {
      sconce(p, s * u, 2.878, 1.634)
      p.round(s * u, 3.644, 1.634, 0.021, 1.522, iron, steel)
    }
  }
  terminal(p, 7.77, 1.091, 1.751, name)
  espresso(p, -7.611, 1.091, 1.731)
  pastries(p, -5.112, 1.094, 1.58, 3.241)
  for (const x of [-2.38, 1.94, 3.023]) pizza(p, x, 1.091, 1.773, 0.218)
  p.block(0, 3.427, -0.108, 4.287, 0.909, 0.391, iron, steel)
  p.stamp(name, 0, 3.427, 0.098, 3.723, 0.821)
  p.stamp(menu, 4.981, 1.711, 1.801, 0.763, 1.125)
  p.block(4.981, 1.711, 1.759, 0.812, 1.23, 0.08, walnut, wood)
  stoneOven(b)
  boothRoom(b)
}

export function pizzeria(b: Shop) {
  for (const f of corner.windows) {
    const p = b.at(f)
    p.block(0, 4.046, -0.679, f.w, 0.097, 1.482, red, solid, 0, 0.389)
    p.block(0, 3.609, 0.007, f.w, 0.315, 0.104, red)
    p.block(0, 3.416, 0.003, f.w, 0.048, 0.112, pale)
    p.block(0, 1.161, -0.002, f.w, 0.053, 0.089, iron, steel)
  }
  const name = print(980, 228, (c, w) => {
    c.fillStyle = '#201d1c'
    c.fillRect(0, 0, w, 228)
    c.fillStyle = '#fff5da'
    c.font = '600 119px Georgia,serif'
    c.textAlign = 'center'
    c.fillText('THE CORNER', w / 2, 134, 916)
    label(c, 'P I Z Z E R I A   &   C A F É', w / 2, 184, 38, '#fce3b5', 500, 'center')
  })
  b.block(0, 3.857, -0.181, 6.685, 1.389, 0.264, 0x241f1d, steel)
  b.stamp(name, 0, 3.858, -0.041, 6.528, 1.342)
  b.stamp(name, 0, 3.858, -0.325, 6.528, 1.342, pi)
  b.block(0, 4.476, -7.153, 31.647, 0.204, 13.846, 0xecdcc7)
  for (let j = 0; j < 5; j++) {
    const z = -1.538 - j * 2.634
    b.block(0, 4.396, z, 31.516, 0.136, 0.114, 0xbca38d, wood)
    for (const x of [-13, -9, -5, -1, 1, 5, 9, 13]) downlight(b, x, 4.28, z)
  }
  for (const s of [-1, 1]) {
    const p = b.at({ x: s * 15.748, z: -5.034, yaw: -s * side })
    p.block(0, 2.174, 0.003, 9.523, 4.311, 0.055, pale)
    p.block(0, 0.673, 0.019, 9.519, 1.344, 0.102, merlot, wood)
    for (const x of [-3.082, 0, 3.082]) {
      p.soft(x, 2.374, 0.073, 1.501, 3.49, 0.089, 0xb48a62, wood)
      p.light(x, 2.44, 0.122, 1.455, 2.051)
      p.block(x, 2.594, 0.13, 0.462, 0.072, 0.099, 0xc2a878, steel)
      p.block(x, 2.641, 0.137, 0.433, 0.019, 0.082, 0xffecae, glow)
    }
  }
  service(b)
  tables(b)
}
