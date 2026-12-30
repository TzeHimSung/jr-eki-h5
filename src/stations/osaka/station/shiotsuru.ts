import { glow, label, random, steel } from '../../../core/art.ts'
import { plaque, print, Shop, windowGlass, wood } from '../districts/interiors/interiorArt.ts'
import { shiotsuru } from './jrCrossingLayout.ts'
import { shiotsuruStep } from './jrMezzanine.ts'

const white = 0xfff6db,
  black = 0x282725,
  maple = 0xcd8a4a,
  walnut = 0x7b482e
const green = '#305342'
const barName = print(530, 169, (c, w, h) => {
  c.fillStyle = green
  c.fillRect(0, 0, w, h)
  label(c, 'エキナカ 酒場', w / 2, 44, 53, '#fff7db', 810, 'center', w - 30)
  label(c, 'しおつる', w / 2, 119, 72, '#fff7db', 810, 'center', w - 22)
  c.fillStyle = '#ceae66'
  for (let j = 1; j <= 4; j++) c.fillRect((w * j) / 5, 37, 4, h - 37)
})
const board = print(330, 491, (c, w, h) => {
  c.fillStyle = '#1c2938'
  c.fillRect(0, 0, w, h)
  label(c, 'おすすめ', w / 2, 53, 59, '#ebcd72', 730, 'center', w - 40)
  for (const [i, name] of ['本日のお造り', 'だし巻き', '天ぷら盛合せ', '肉うどん', '生ビール'].entries()) {
    label(c, name, w / 2, 137 + i * 73, 37, '#fff4d9', 630, 'center', w - 42)
    c.fillStyle = '#717878'
    c.fillRect(30, 167 + i * 73, w - 60, 2)
  }
})
const sake = print(338, 265, (c, w, h) => {
  c.fillStyle = '#f7e7c6'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ad3c2b'
  c.beginPath()
  c.arc(264, 63, 41, 0, Math.PI * 2)
  c.fill()
  label(c, '季節の一杯', 116, 43, 31, '#342622', 750, 'center', 197)
  label(c, '地 酒', 113, 123, 65, '#3f201c', 760, 'center', 179)
  label(c, 'しおつる', 109, 207, 26, '#975e2a', 690, 'center', 168)
  for (const x of [230, 291]) {
    c.fillStyle = x === 230 ? '#405234' : '#573835'
    c.fillRect(x - 11, 61, 22, 46)
    c.beginPath()
    c.roundRect(x - 24, 94, 48, 135, 14)
    c.fill()
    c.fillStyle = '#efe2b4'
    c.fillRect(x - 22, 137, 44, 63)
    label(c, x === 230 ? '酒' : '米', x, 166, 33, '#5a2e1f', 790, 'center')
  }
})
const slips = ['刺身', '天ぷら', 'だし巻き', '枝豆', '冷奴', '生ビール', '日本酒', '焼酎'].map((s) =>
  print(80, 284, (c) => {
    c.fillStyle = '#fff2d0'
    c.fillRect(0, 0, 80, 284)
    Array.from(s).forEach((a, i) => label(c, a, 40, 42 + 60 * i, 53, '#33271d', 720, 'center'))
  }),
)

function placeSetting(b: Shop, u: number, h: number, z: number) {
  b.round(u, h + 0.085, z, 0.105, 0.162, 0x552b1e)
  b.round(u, h + 0.172, z, 0.116, 0.018, black)
  b.block(u + 0.128, h + 0.07, z, 0.093, 0.138, 0.103, black)
  for (let j = -2; j <= 2; j++)
    b.block(u + 0.128 + j * 0.012, h + 0.197, z, 0.009, 0.167, 0.01, white, wood, 0, 0, -j * 0.03)
}

function samples(b: Shop) {
  const { samples: casework } = shiotsuru,
    w = casework.w - 0.053
  b.block(0, 0.397, -0.527, w, 0.72, 0.919, walnut, wood)
  b.block(0, 0.795, -0.55, w, 0.071, 0.986, maple, wood)
  for (const [i, name] of ['刺身', '枝豆', '天ぷら', '冷奴', '卵焼き'].entries()) {
    const x = (i - 2) * 0.422
    const color = [0xce5845, 0x859633, 0xd99947, white, 0xf5c768][i]
    b.stamp(plaque(name, '', '#fbe8c9', '#362a21', 115, 60), x, 0.58, -0.063, 0.356, 0.191)
    b.round(x, 0.854, -0.368, 0.328, 0.053, white)
    for (let j = -1; j <= 1; j++)
      b.block(x + j * 0.064, 0.915, -0.372, 0.07, 0.087, 0.138, color, undefined, 0, 0, 0.38)
    b.round(x, 0.918, -0.76, 0.25, 0.173, black)
    b.round(x, 1.006, -0.76, 0.213, 0.016, 0xbb823f)
    b.round(x - 0.04, 1.016, -0.745, 0.065, 0.013, 0x638843)
  }
  b.block(0, 0.967, -0.114, w, 0.336, 0.014, 0xcde6e5, windowGlass)
  b.block(0, 1.126, -0.56, w, 0.018, 0.914, 0xc7e5e9, windowGlass)
  for (const sign of [-1, 1])
    b.block(sign * (w / 2 - 0.012), 0.971, -0.549, 0.023, 0.351, 0.893, 0xc7e5e9, windowGlass)
  b.block(0, 1.138, -0.116, w, 0.015, 0.028, 0xffedb5, glow)
  b.block(0.74, 1.007, -0.051, 0.583, 0.854, 0.041, black)
  b.stamp(board, 0.74, 1.007, -0.027, 0.56, 0.833)
}

export function shiotsuruInterior(b: Shop) {
  const { site, doors, bars, booths, kitchen } = shiotsuru
  const { height: h, length } = shiotsuruStep
  const depth = site.depth - length
  for (const s of [-1, 1]) {
    const rail = s * 2.153
    b.block(rail, 2.269, -3.806, 0.082, 0.055, 5.707, black, steel)
    for (let i = 0; i < 4; i++) {
      const z = -1.382 - i * 1.648
      b.round(rail, 2.169, z, 0.146, 0.164, black, steel)
      b.round(rail, 2.087, z, 0.127, 0.021, 0xffe6b2, glow)
    }
  }
  b.block(0, h / 2, -length - depth / 2, site.width - 0.242, h, depth - 0.014, walnut, wood)
  for (let j = 0; j < 24; j++)
    b.block(
      0,
      h + 0.006,
      -length - (depth * (j + 0.5)) / 24,
      site.width - 0.41,
      0.011,
      depth / 24 - 0.006,
      0x9f663d,
      wood,
    )
  for (const edge of doors) {
    for (let i = 0; i < 2; i++) {
      const top = (h * (i + 1)) / 2
      b.block(edge.x, top / 2, (-(i + 0.5) * length) / 2, edge.w, top - 0.011, length / 2 - 0.015, maple, wood)
      b.block(edge.x, top, (-i * length) / 2 - 0.035, edge.w - 0.017, 0.014, 0.048, 0xcfb482, steel)
    }
    const lamp = Math.sign(edge.x) * 0.922
    b.round(lamp, 1.831, -0.351, 0.295, 0.442, 0xf55433)
    for (let i = -5; i <= 5; i++) b.round(lamp, 1.83 + 0.039 * i, -0.351, 0.302, 0.008, 0x9a3021)
    b.stamp(plaque('酒', '', '', '#311d1c', 102, 121), lamp, 1.821, -0.197, 0.169, 0.218)
    b.block(lamp, 2.078, -0.35, 0.051, 0.119, 0.046, black)
  }
  samples(b)
  const { w, z: kz, d } = kitchen
  b.block(0, h + 0.46, kz + d / 2 - 0.292, w, 0.917, 0.57, walnut, wood)
  b.block(0, h + 0.94, kz + d / 2 - 0.303, w, 0.052, 0.644, maple, wood)
  b.block(0, h + 0.816, -site.depth + 0.438, w - 0.12, 1.536, 0.396, 0xb7b4a9, steel)
  b.block(0, h + 1.664, -site.depth + 0.447, w - 0.075, 0.1, 0.477, maple, wood)
  b.block(0, h + 2.007, kz, w, 0.255, d - 0.051, walnut, wood)
  b.block(0, h + 1.872, kz + 1.451, w - 0.168, 0.028, 0.108, 0xffecb1, glow)
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 0.163
    b.round(x, h + 1.843, -site.depth + 0.425, 0.122, 0.27, i % 2 ? 0x414625 : 0x7b431a)
    b.round(x, h + 2.006, -site.depth + 0.425, 0.053, 0.094, black)
    b.stamp(slips[i % slips.length], x, h + 1.817, -site.depth + 0.353, 0.089, 0.155)
  }
  for (const s of [-1, 1]) {
    const side = b.at({ x: (s * w) / 2, z: kz, yaw: (s * Math.PI) / 2 })
    side.block(0, h + 0.472, -0.148, d - 0.044, 0.913, 0.24, walnut, wood)
    side.block(0, h + 0.951, -0.162, d - 0.045, 0.059, 0.296, maple, wood)
    side.stamp(plaque('しおつる', '酒場', '#faf0c9', '#41382a', 351, 101), 0, h + 0.612, -0.019, 0.85, 0.281)
    side.stamp(plaque(s < 0 ? 'ご注文' : 'お会計', '', green, '#fff3d2', 238, 77), 0, h + 1.995, 0.016, 0.739, 0.191)
    for (let j = 0; j < 8; j++) side.stamp(slips[j], (j - 3.5) * 0.23, h + 1.741, 0.02, 0.124, 0.431)
  }
  const rng = random(182)
  for (const bar of bars) {
    const q = b.at(bar)
    q.block(0, h + 0.783, -0.273, bar.d - 0.034, 0.083, 0.53, maple, wood)
    q.block(0, h + 0.409, -0.484, bar.d - 0.037, 0.727, 0.1, walnut, wood)
    q.block(0, h + 0.844, -0.491, bar.d - 0.054, 0.076, 0.068, walnut, wood)
    for (const end of [-1, 1])
      q.block((bar.d / 2 - 0.081) * end, h + 0.413, -0.224, 0.084, 0.729, 0.25, 0x50433a, steel)
    for (let j = 0; j < bar.count; j++) {
      const u = bar.d * ((j + 0.5) / bar.count - 0.5)
      q.round(u, h + 0.036, 0.277, 0.302, 0.054, black, steel)
      q.round(u, h + 0.237, 0.277, 0.062, 0.428, black, steel)
      q.round(u, h + 0.456, 0.277, 0.428, 0.112, 0xfaf1de)
      if (j % 2 === 0) placeSetting(q, u, h + 0.825, -0.316)
      else {
        q.round(u, h + 0.86, -0.217, 0.147, 0.067, rng() < 0.48 ? white : 0x5b6360)
        q.round(u, h + 0.899, -0.217, 0.108, 0.016, 0x9f6537)
      }
    }
    if (Math.abs(bar.x) > 2) {
      const wall = q.at({ x: 0, z: -0.578, yaw: 0 })
      wall.block(0, h + 1.488, -0.102, bar.d - 0.014, 1.245, 0.187, 0x9b6234, wood)
      for (let i = 0; i < 8; i++) {
        const x = (i - 3.5) * 0.437
        wall.block(x, h + 1.504, -0.005, 0.288, 0.746, 0.013, black)
        wall.stamp(slips[i], x, h + 1.504, 0.009, 0.263, 0.714)
      }
    }
  }
  b.block(0, h + 1.22, -2.352, 0.106, 1.094, 2.524, 0x583928, wood)
  for (const s of [-1, 1]) b.stamp(board, 0.061 * s, h + 1.338, -2.487, 0.533, 0.799, (s * Math.PI) / 2)
  for (const booth of booths) {
    const a = b.at({ ...booth, yaw: 0 })
    const sign = Math.sign(booth.x)
    const wall = a.at({ x: -sign * 0.382, z: booth.z * -1 - site.depth + 0.114, yaw: 0 })
    wall.block(0, 1.524, 0.049, 1.621, 0.932, 0.071, walnut, wood)
    wall.stamp(sake, 0, 1.499, 0.091, 1.141, 0.854)
    for (const x of [-0.701, 0.701]) wall.block(x, 1.501, 0.112, 0.03, 0.827, 0.043, 0xffd98c, glow)
    wall.block(0, 2.004, 0.079, 1.674, 0.066, 0.209, maple, wood)
    wall.block(0, 1.954, 0.128, 1.55, 0.022, 0.058, 0xffde93, glow)
    const side = a.at({ x: sign * 0.881, z: 0, yaw: (-sign * Math.PI) / 2 })
    for (let j = -5; j <= 5; j++) {
      const u = j * 0.17
      side.block(u, 1.468, 0.031, 0.132, 1.402, 0.116, maple, wood)
      side.block(u, 1.46, 0.105, 0.027, 1.414, 0.051, walnut, wood)
    }
    side.block(0, 2.147, 0.129, 1.953, 0.094, 0.112, walnut, wood)
    a.block(0, h + 0.712, 0, 1.321, 0.057, 0.749, maple, wood)
    a.round(0, h + 0.339, 0, 0.093, 0.681, black, steel)
    a.round(0, h + 0.039, 0, 0.341, 0.047, black, steel)
    placeSetting(a, Math.sign(booth.x) * 0.489, h + 0.741, 0)
    for (const j of [-1, 1]) {
      a.round(-0.193, h + 0.754, 0.177 * j, 0.207, 0.027, white)
      a.round(0.175, h + 0.816, 0.168 * j, 0.096, 0.144, 0xc7ceca)
      a.round(0.175, h + 0.893, 0.168 * j, 0.078, 0.008, 0x948345)
    }
    for (const s of [-1, 1]) {
      a.block(0, h + 0.219, s * 0.681, 1.419, 0.414, 0.431, walnut, wood)
      a.block(0, h + 0.424, s * 0.646, 1.392, 0.093, 0.444, 0x654037)
      a.block(0, h + 0.736, s * 0.893, 1.423, 0.632, 0.063, 0x684136)
      a.block(0, h + 1.043, s * 0.901, 1.428, 0.038, 0.085, maple, wood)
    }
  }
  b.stamp(barName, 0, 1.812, -0.147, 1.376, 0.489)
}
