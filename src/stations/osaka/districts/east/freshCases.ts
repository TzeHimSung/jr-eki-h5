import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { glow, label, solid, steel, warm } from '../../../../core/art.ts'
import { Shop, glaze, pi, print, side, windowGlass, wood, type Print } from '../interiors/interiorArt.ts'

export type FreshKind =
  | 'kimura'
  | 'produce'
  | 'fish'
  | 'salmon'
  | 'sushi'
  | 'meat'
  | 'sake'
  | 'wine'
  | 'grocery'
  | 'flower'
export type FreshCase = {
  x: number
  z: number
  yaw: number
  width: number
  depth: number
  name: string
  kind: FreshKind
}

const ivory = 0xfffae6,
  brass = 0xd8b264,
  silver = 0xcbd4d2,
  ink = 0x282424
const colors: Record<FreshKind, number> = {
  kimura: 0x719e2b,
  produce: 0x315a36,
  fish: 0x123c56,
  salmon: 0x9e3929,
  sushi: 0x242438,
  meat: 0x742327,
  sake: 0x243760,
  wine: 0x582337,
  grocery: 0x5d4032,
  flower: 0x234637,
}

function accent({ name, kind }: FreshCase) {
  if (name === '魚の北辰' || name === '北野エース') return 0x1d1715
  if (name === '鳥芳') return 0x875028
  if (name.includes('ビール')) return 0x225748
  if (name.includes('漬') || name === '西利') return 0x633251
  return colors[kind]
}

function brand(f: FreshCase) {
  const light = f.kind === 'kimura' || f.name === '北野エース'
  const fg =
    f.name === '魚の北辰' ? '#efb551' : f.name === '北野エース' ? '#b5262b' : light ? '#477222' : '#fffae7'
  return print(612, 108, (c, w, h) => {
    c.fillStyle = light ? '#fffbed' : '#' + new T.Color(accent(f)).getHexString()
    c.fillRect(0, 0, w, h)
    c.fillStyle = fg
    c.font = '600 66px "Yu Mincho",serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(f.name, w / 2, h / 2, w - 32)
  })
}

type Tag = (b: Shop, title: string, x: number, y: number, z: number) => void
function shelfCards(): Tag {
  const cards = new Map<string, Print>()
  return (b, title, x, y, z) => {
    if (!cards.has(title))
      cards.set(
        title,
        print(168, 66, (c, w, h) => {
          c.fillStyle = '#fffdf1'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#a13629'
          c.fillRect(7, 6, 4, 54)
          label(c, title, 87, 34, 29, '#271921', 650, 'center', 141)
        }),
      )
    b.block(x, y, z, 0.185, 0.077, 0.014, ink, solid, 0, -0.29)
    b.stamp(cards.get(title)!, x, y + 0.003, z + 0.009, 0.177, 0.07, 0, -0.29)
  }
}

// Stock uses a small shared set of low-poly shapes, rather than a mesh per item.
const ball = new T.SphereGeometry(0.5, 10, 6)
const disk = new T.CylinderGeometry(0.5, 0.5, 1, 12)
function oval(
  b: Shop,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  col: number,
  yaw = 0,
  pitch = 0,
  roll = 0,
) {
  b.block(x, y, z, w, h, d, col, glaze, yaw, pitch, roll, ball)
}
function round(b: Shop, x: number, y: number, z: number, w: number, h: number, col: number) {
  b.block(x, y, z, w, h, w, col, glaze, 0, 0, 0, disk)
}

function plate(b: Shop, sign: Print, w: number, y: number, z: number, rim = brass) {
  b.block(0, y, z, w + 0.039, w * 0.176 + 0.038, 0.044, rim, steel)
  b.stamp(sign, 0, y, z + 0.024, w, w * 0.176)
}

// A five-lobed bloom reads as a single instance even on a whole bank of buckets.
const bloom = new T.SphereGeometry(0.5, 20, 5)
const petals = bloom.attributes.position
for (let i = 0; i < petals.count; i++) {
  const x = petals.getX(i),
    z = petals.getZ(i),
    r = 0.84 + 0.16 * Math.cos(5 * Math.atan2(x, z))
  petals.setXYZ(i, x * r, petals.getY(i) + r * 0.41 - 0.31, z * r)
}
bloom.computeVertexNormals()
const vase = new T.CylinderGeometry(0.5, 0.34, 1, 14)
const roses = [0x9b123c, 0xffacb5, 0xf7b535, 0xffebd7, 0xb681de, 0xef5132]
function bouquet(b: Shop, x: number, y: number, z: number, i: number, tall = false) {
  const h = tall ? 0.471 : 0.29
  b.block(x, y + h / 2, z, 0.257, h, 0.257, tall ? 0x475733 : 0x48534f, glaze, 0, 0, 0, vase)
  round(b, x, y + h, z, 0.269, 0.024, tall ? brass : silver)
  round(b, x, y + h + 0.014, z, 0.246, 0.008, 0x192a1b)
  const n = tall ? 16 : 9
  for (let j = 0; j < n; j++) {
    const a = j * 2.4 + i,
      r = (tall ? 0.218 : 0.167) * Math.sqrt(j / n)
    const X = x + Math.cos(a) * r,
      Z = z + Math.sin(a) * r
    const Y = y + h + (tall ? 0.71 : 0.42) - r * 1.31 + 0.039 * Math.cos(j * 4 + i)
    b.pipe(x, y + h, z, X, Y, Z, 0.01, 0x39522a, solid, true)
    oval(b, X, Y - 0.096, Z, 0.082, 0.019, 0.154, j % 2 ? 0x38713a : 0x658543, side - a, -0.78)
    const d = 0.113 + 0.015 * (j % 3)
    b.block(X, Y, Z, d, 0.069, d, roses[(i + (j % 3)) % roses.length], glaze, side - a, 0.93, 0, bloom)
    oval(b, X + 0.026 * Math.cos(a), Y + 0.02, Z + 0.026 * Math.sin(a), 0.039, 0.038, 0.039, 0xe7a633)
  }
}

const kimuraLetters = print(288, 270, (c, w) => {
  c.fillStyle = '#fffdf5'
  c.font = '110px Georgia,serif'
  c.textAlign = 'center'
  c.fillText('KIMURA', w / 2, 121, 258)
  c.fillText('FRUIT', w / 2, 230, 252)
})
const fruits = ['メロン', 'りんご', 'みかん', '詰合せ']
function gift(b: Shop, x: number, y: number, z: number, width: number, k: number, tilt: number) {
  // Rotate each foam cup, fruit and lip about the tilted box bottom.
  const c = Math.cos(tilt),
    s = Math.sin(tilt)
  const w = Math.min(0.47, width - 0.043)
  b.block(x, y, z, w, 0.078, 0.324, 0xf7e1bf, solid, 0, tilt)
  b.block(x, y + 0.04 * c, z + 0.04 * s, w - 0.028, 0.009, 0.303, k % 2 ? 0x9b2332 : 0x648435, solid, 0, tilt)
  for (const t of [-1, 1]) {
    b.block(x + t * (w / 2 - 0.006), y + 0.049 * c, z + 0.049 * s, 0.012, 0.045, 0.324, ivory, solid, 0, tilt)
    b.block(
      x,
      y + 0.049 * c - t * 0.156 * s,
      z + 0.049 * s + t * 0.156 * c,
      w,
      0.045,
      0.012,
      ivory,
      solid,
      0,
      tilt,
    )
  }
  const cols = k === 0 ? 2 : k === 2 ? 4 : 3,
    rows = k ? 2 : 1
  const d = Math.min((w - 0.045) / cols, 0.134 * (k ? 1 : 1.5))
  for (let j = 0; j < rows * cols; j++) {
    const u = x + (((j % cols) + 0.5 - cols / 2) * (w - 0.034)) / cols
    const v = (Math.floor(j / cols) + 0.5 - rows / 2) * 0.139
    const h = 0.044 + 0.44 * d,
      color = [0xadc358, 0xc02426, 0xff9217][k === 3 ? (j % 2) + 1 : k]
    oval(b, u, y - v * s + 0.065 * c, z + v * c + 0.065 * s, d * 1.06, 0.058, d * 1.06, ivory, 0, tilt)
    oval(b, u, y - v * s + h * c, z + v * c + h * s, d * 0.89, d * 0.91, d * 0.89, color, 0, tilt)
    if (!k || k === 1)
      b.block(
        u,
        y - v * s + (h + d * 0.47) * c,
        z + v * c + (h + d * 0.47) * s,
        k ? 0.013 : 0.071,
        0.017,
        0.014,
        0x60502c,
        solid,
        0,
        tilt,
      )
  }
}

function fruitStand(
  b: Shop,
  stock: Shop,
  f: FreshCase,
  sign: Print,
  tag: Tag,
  front: number,
  w: number,
  n: number,
) {
  const step = (w - 0.086) / n
  const end = f.x < -32 ? 0 : n - 1
  b.block(0, 0.408, front - 0.471, w - 0.12, 0.487, 0.774, 0x614930, wood)
  for (let i = 0; i < w / 0.12 - 1; i++)
    b.block(0.068 + 0.12 * i - w / 2, 0.393, front - 0.062, 0.039, 0.491, 0.045, 0xeec792, wood)
  b.block(0, 0.654, front - 0.46, w, 0.062, 0.916, ivory)
  b.block(0, 0.689, front - 0.246, w - 0.024, 0.009, 0.432, 0xac2337)
  b.block(0, 0.753, front - 0.691, w - 0.025, 0.163, 0.409, 0xf6f2dc)
  b.block(0, 0.837, front - 0.692, w - 0.039, 0.014, 0.413, colors.kimura)
  plate(b, sign, Math.min(1.72, w * 0.45), 0.39, front - 0.031)
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - n / 2) * step
    if (i === end) {
      bouquet(stock, x, 0.844, front - 0.695, 0, true)
    } else {
      const tilt = 0.55 + (i % 3) * 0.12
      stock.block(x, 0.957, front - 0.787, 0.075, 0.229, 0.041, ivory, solid, 0, 0.14)
      gift(stock, x, 0.879 + 0.163 * Math.sin(tilt), front - 0.698, step, (i + 2) % 4, tilt)
      tag(b, fruits[(i + 2) % 4], x, 0.872, front - 0.507)
    }
    gift(stock, x, 0.734, front - 0.281, step, i % 4, 0.006)
    tag(b, fruits[i % 4], x, 0.729, front - 0.086)
  }
}

function counterGoods({ name, kind }: FreshCase) {
  if (name === 'まぐろ寺本') return ['まぐろ', '中とろ', '赤身']
  if (name === 'さんつね') return ['味噌漬', '数の子']
  if (name === 'いそ路') return ['数の子', 'キャビア']
  if (name.includes('塩干魚')) return ['干物', '塩さば']
  if (name === '鳥芳') return ['鶏もも', '鶏むね']
  if (kind === 'meat') return ['牛ロース', '焼肉', '牛もも']
  if (kind === 'sushi') return ['にぎり', '盛合せ', '巻きずし']
  if (kind === 'salmon')
    return name === '黒門三平' ? ['スモークサーモン', 'いくら', '紅鮭'] : ['紅鮭', '塩鮭']
  return ['あじ', '鯛', 'さば', 'お造り']
}

function catchOnIce(b: Shop, title: string, x: number, y: number, z: number) {
  const skin = title === '鯛' ? 0xdc8477 : title === '干物' ? 0xc99e67 : 0x527180
  for (const t of [-1, 1]) {
    const v = z + t * 0.067
    oval(b, x - 0.044, y + 0.036, v, 0.33, 0.084, 0.117, 0xe1e7dd)
    oval(b, x - 0.036, y + 0.052, v - 0.017, 0.319, 0.064, 0.086, skin)
    oval(b, x - 0.147, y + 0.078, v + 0.004, 0.036, 0.015, 0.036, ivory)
    oval(b, x - 0.147, y + 0.086, v + 0.004, 0.021, 0.011, 0.021, ink)
    for (const k of [-1, 1])
      oval(b, x + 0.148, y + 0.036, v + k * 0.021, 0.127, 0.024, 0.036, skin, -0.42 * k)
  }
}

function sushi(b: Shop, title: string, x: number, y: number, z: number) {
  const toppings = [0xba2440, 0xff8556, 0xffce46, 0xf9dbc0]
  for (let i = 0; i < 8; i++) {
    const u = x + ((i % 4) - 1.5) * 0.113,
      v = z + (i < 4 ? -0.065 : 0.065)
    if (title === '巻きずし' || (title === '盛合せ' && i < 4)) {
      round(b, u, y + 0.033, v, 0.081, 0.066, 0x12291e)
      round(b, u, y + 0.065, v, 0.071, 0.007, ivory)
      round(b, u, y + 0.069, v, 0.028, 0.009, toppings[i % 3])
    } else {
      oval(b, u, y + 0.026, v, 0.066, 0.056, 0.109, ivory)
      oval(b, u, y + 0.052, v, 0.079, 0.035, 0.13, toppings[(i + Math.floor(i / 4)) % 4])
      if (i % 4 === 2) b.block(u, y + 0.039, v, 0.075, 0.064, 0.019, 0x1d2b21)
    }
  }
}

function portion(b: Shop, f: FreshCase, title: string, x: number, y: number, z: number) {
  if (f.kind === 'sushi') return sushi(b, title, x, y, z)
  if (['あじ', '鯛', 'さば', '塩さば', '干物'].includes(title)) return catchOnIce(b, title, x, y, z)
  if (title === 'キャビア' || title === 'いくら') {
    for (const t of [-1, 0, 1]) {
      const u = x + t * 0.156
      round(b, u, y + 0.033, z, 0.139, 0.066, ink)
      round(b, u, y + 0.062, z, 0.142, 0.012, brass)
      round(b, u, y + 0.069, z, 0.126, 0.011, title === 'いくら' ? 0xec551c : 0x454043)
      if (title === 'いくら')
        for (let j = 0; j < 7; j++)
          oval(
            b,
            u + 0.04 * Math.cos(j * 0.91),
            y + 0.077,
            z + 0.04 * Math.sin(j * 0.91),
            0.032,
            0.022,
            0.032,
            0xff7620,
          )
    }
    return
  }
  if (f.name === '鳥芳') {
    for (let j = 0; j < 6; j++) {
      const u = x + ((j % 3) - 1) * 0.144,
        v = z + (j < 3 ? -0.061 : 0.061)
      oval(b, u, y + 0.032, v, 0.149, 0.072, 0.106, 0xe49c83, j * 0.09)
      oval(b, u - 0.02, y + 0.058, v, 0.119, 0.041, 0.069, title === '鶏もも' ? 0xf7c395 : 0xffddbd, j * 0.09)
    }
    return
  }
  const meat = f.kind === 'meat',
    salmon = f.kind === 'salmon'
  const count = meat ? 4 : salmon ? 3 : 6
  const flesh = meat
    ? title === '牛もも'
      ? 0x8d2631
      : 0xbf3d40
    : salmon
      ? 0xf5784b
      : title === '数の子'
        ? 0xedb33b
        : title === '味噌漬'
          ? 0xd5955a
          : title === '中とろ'
            ? 0xdd6770
            : 0xb1243c
  for (let i = 0; i < count; i++) {
    const u = x + ((i + 0.5 - count / 2) * 0.43) / count
    const d = 0.51 / count
    oval(b, u, y + 0.034, z, d, 0.066, 0.242, flesh, -0.105)
    if (meat || salmon) {
      oval(b, u, y + 0.036, z + 0.102, d * 0.86, 0.035, 0.041, salmon ? 0x575b60 : 0xf4c4a2)
      for (const t of [-1, 0, 1])
        oval(b, u, y + 0.065 - Math.abs(t) * 0.004, z + t * 0.047, d * 0.8, 0.009, 0.009, 0xfdd0ac, -0.31)
    }
  }
}

function backWall(b: Shop, stock: Shop, f: FreshCase, sign: Print, w: number) {
  const kimura = f.kind === 'kimura',
    meat = f.kind === 'meat',
    hokushin = f.name === '魚の北辰'
  const z = -f.depth / 2 + 0.145,
    h = kimura ? 2.94 : meat ? 2.56 : hokushin ? 2.8 : 2.41
  const panel = kimura ? 0xfff1cf : meat ? 0x56322a : hokushin ? 0xc88949 : 0x9c673e
  b.block(0, h / 2, z, w - 0.027, h, 0.172, panel, wood)
  b.block(0, 0.473, z + 0.341, w - 0.041, 0.946, 0.52, kimura ? ivory : silver, steel)
  b.block(0, 0.943, z + 0.351, w, 0.047, 0.556, kimura ? ivory : ink)
  b.block(0, h - 0.052, z + 0.29, w, 0.108, 0.613, panel, wood)
  b.block(0, h - 0.114, z + 0.537, w - 0.106, 0.023, 0.061, warm, glow)
  if (kimura) {
    const n = Math.floor(w / 0.118)
    for (let j = 0; j < n; j++)
      b.block(((j + 0.5 - n / 2) * w) / n, h - 0.443, z + 0.132, 0.037, 0.687, 0.086, 0xd9ab71, wood)
    b.block(0, h - 0.445, z + 0.189, 0.719, 0.679, 0.083, 0xb28d60, wood)
    b.stamp(kimuraLetters, 0, h - 0.445, z + 0.234, 0.698, 0.657)
    for (let j = 0; j < 3; j++) {
      const y = 0.967 + j * 0.36,
        count = Math.floor(w / 0.296)
      b.block(0, y - 0.021, z + 0.291, w - 0.068, 0.042, 0.411, ivory)
      b.block(0, y - 0.052, z + 0.476, w - 0.088, 0.019, 0.035, warm, glow)
      for (let i = 0; i < count; i++) {
        const x = ((i + 0.5 - count / 2) * (w - 0.146)) / count
        stock.block(x, y + 0.094, z + 0.32, 0.261, 0.188, 0.228, ivory)
        stock.block(x, y + 0.173, z + 0.32, 0.266, 0.036, 0.238, (i + j) % 4 ? 0x8fba43 : 0xb8424b)
      }
    }
  } else {
    for (let y = 1.109; y < h - 0.099; y += 0.163)
      b.block(0, y, z + 0.088, w - 0.041, 0.009, 0.012, meat ? 0x331e16 : 0x715232)
    plate(b, sign, Math.min(w * 0.62, 2.42), h - 0.486, z + 0.131, hokushin ? ink : brass)
    const n = Math.floor(w / 0.73)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5 - n / 2) * w) / n
      b.block(x, 0.457, z + 0.606, w / n - 0.034, 0.752, 0.023, 0xaab3ae, steel)
      b.block(x, 0.774, z + 0.632, 0.331, 0.031, 0.041, ink)
      if (i === Math.floor(n / 2)) continue
      for (let j = 0; j < 3 + (i % 3); j++)
        stock.block(x, 0.978 + j * 0.022, z + 0.306, 0.349, 0.021, 0.234, j % 2 ? ivory : 0xd2cbbd)
    }
    if (hokushin)
      for (const t of [-1, 1]) {
        const x = t * w * 0.362
        b.block(x, h - 0.283, z + 0.398, 0.014, 0.365, 0.014, ink)
        b.round(x, h - 0.478, z + 0.398, 0.088, 0.079, ink)
        b.oval(x, h - 0.552, z + 0.398, 0.119, 0.152, 0.119, warm, glow)
      }
  }
  plate(b.at({ x: 0, z, yaw: pi }), sign, Math.min(2.041, w * 0.64), 1.68, 0.111)
}

function counter(b: Shop, stock: Shop, f: FreshCase, sign: Print, tag: Tag) {
  const w = f.width - 0.08,
    front = f.depth / 2 - 0.049,
    deck = 0.69
  const kimura = f.kind === 'kimura',
    meat = f.kind === 'meat'
  const n = kimura ? Math.floor(w / 0.48) : Math.floor((w - 0.092) / 0.51)
  const trim = kimura || meat ? brass : silver
  backWall(b, stock, f, sign, w)
  b.block(0, 0.086, front - 0.456, w - 0.133, 0.172, 0.731, ink)
  if (kimura) fruitStand(b, stock, f, sign, tag, front, w, n)
  else {
    b.block(0, 0.403, front - 0.463, w - 0.061, 0.491, 0.829, meat ? 0x542d21 : 0x835034, wood)
    b.block(0, 0.164, front - 0.462, w - 0.046, 0.047, 0.852, trim, steel)
    b.block(0, 0.656, front - 0.457, w, 0.068, 0.907, ink)
    b.block(0, 0.621, front - 0.037, w - 0.03, 0.018, 0.024, warm, glow)
    b.block(0, 0.756, front - 0.698, w - 0.038, 0.132, 0.384, 0x383739)
    plate(b, sign, Math.min(w * 0.49, 1.72), 0.398, front - 0.029, trim)
    const titles = counterGoods(f),
      span = (w - 0.092) / n
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5 - n / 2) * span,
          y = deck + j * 0.132,
          z = front - 0.321 - j * 0.388
        const title = titles[(i + 2 * j) % titles.length]
        tag(b, title, x, y + 0.042, z + 0.176)
        stock.block(x, y + 0.016, z, span - 0.016, 0.032, 0.311, meat || f.kind === 'sushi' ? ink : ivory)
        stock.block(x, y + 0.034, z, span - 0.041, 0.008, 0.283, meat ? 0xf9d5b8 : 0x406635)
        portion(stock, f, title, x, y + 0.039, z)
      }
  }
  // The gift stand has an open back tier. The shorter pane only shelters the low row.
  const rise = kimura ? 0.316 : meat ? 0.582 : 0.519,
    rake = kimura ? 0.095 : 0.212
  const depth = kimura ? 0.436 : 0.876,
    face = front - 0.018,
    top = deck + rise
  const span = Math.hypot(rise, rake),
    pitch = -Math.atan2(rake, rise),
    bays = Math.ceil(w / 1.93)
  b.block(0, top, face - (depth + rake) / 2, w, 0.014, depth - rake, 0xe5fbff, windowGlass)
  b.block(0, deck + rise / 2, face - rake / 2, w, span, 0.013, 0xe5fbff, windowGlass, 0, pitch)
  for (let i = 0; i <= bays; i++) {
    const x = (Math.round((i * n) / bays) / n - 0.5) * (w - 0.027)
    b.block(x, deck + rise / 2, face - rake / 2, 0.017, span, 0.017, trim, steel, 0, pitch)
    b.block(x, deck + rise / 2, face - depth, 0.022, rise, 0.022, trim, steel)
    b.block(x, top, face - (depth + rake) / 2, 0.019, 0.016, depth - rake, trim, steel)
  }
  for (const v of [rake, depth]) b.block(0, top, face - v, w, 0.024, 0.026, trim, steel)
  b.block(0, top - 0.016, face - rake - 0.013, w - 0.036, 0.013, 0.018, ivory, glow)
}

function harvest({ kind, name }: FreshCase) {
  if (kind === 'flower') return ['花束', '切花']
  if (name.includes('かね松')) return ['京人参', '聖護院かぶら', '堀川ごぼう', '聖護院大根']
  if (name.startsWith('クック')) return ['カット野菜', 'じゃがいも', 'ささがきごぼう']
  if (name === 'やおいちのおかず') return ['お惣菜', 'ポテトサラダ']
  return ['キャベツ', 'トマト', '海老芋', 'れんこん', 'なす']
}

const carrot = new T.CylinderGeometry(0.5, 0.093, 1, 9)
function vegetables(b: Shop, title: string, x: number, y: number, z: number, w: number, d: number) {
  if (title === '京人参' || title === '堀川ごぼう') {
    const orange = title === '京人参'
    for (let j = 0; j < 9; j++) {
      const u = x + (j - 4) * w * 0.101
      b.block(
        u,
        y + 0.049,
        z,
        0.066,
        d * 0.765,
        0.066,
        orange ? 0xe3501c : 0x84603d,
        glaze,
        0.034 * Math.sin(j),
        -1.48,
        0,
        orange ? carrot : disk,
      )
      if (orange)
        oval(b, u, y + 0.084, z - d * 0.349, 0.048, 0.038, 0.117, 0x527b27, 0.167 * Math.sin(j), 0.67)
    }
    return
  }
  const tomato = title === 'トマト',
    aubergine = title === 'なす',
    cabbage = title === 'キャベツ'
  const color = tomato
    ? 0xe63c22
    : aubergine
      ? 0x472353
      : cabbage
        ? 0xa8c54a
        : title === '海老芋'
          ? 0x916642
          : title === 'れんこん'
            ? 0xeed3aa
            : ivory
  const cols = tomato || aubergine ? 5 : 3,
    rows = d > 0.47 || tomato ? 3 : 2
  const size = Math.min((w * 0.918) / cols, (d * 0.895) / rows)
  for (let j = 0; j < cols * rows; j++) {
    const u = x + (((j % cols) + 0.5) / cols - 0.5) * (w - 0.026)
    const v = z + ((Math.floor(j / cols) + 0.5) / rows - 0.5) * (d - 0.039)
    const h = size * (0.79 + 0.056 * Math.sin(j))
    oval(b, u, y + h / 2, v, size, h, aubergine ? d * 0.29 : size, color, j * 0.23)
    if (cabbage || color === ivory || tomato || aubergine)
      oval(
        b,
        u,
        y + h,
        v - 0.006,
        size * (cabbage ? 0.84 : 0.47),
        0.029,
        size * 0.62,
        j % 2 ? 0x638930 : 0x469040,
        j * 2,
        -0.37,
      )
  }
}

function prepared(b: Shop, title: string, x: number, y: number, z: number) {
  const col = title === 'ささがきごぼう' ? 0xcf9c65 : title === 'お惣菜' ? 0x986130 : 0xf4dc97
  for (const t of [-1, 1]) {
    const u = x + t * 0.145
    b.block(u, y + 0.026, z, 0.268, 0.052, 0.277, 0x383932)
    b.block(u, y + 0.056, z, 0.248, 0.014, 0.252, col)
    for (let i = 0; i < 6; i++)
      oval(
        b,
        u + ((i % 3) - 1) * 0.074,
        y + 0.074,
        z + (i < 3 ? -0.054 : 0.054),
        0.087,
        0.054,
        0.124,
        i % 4 ? col : i === 4 ? 0xe0642d : 0x588435,
        i * 0.18,
      )
    b.block(u, y + 0.11, z + 0.036, 0.274, 0.009, 0.043, ivory)
  }
}

function terraces(b: Shop, stock: Shop, f: FreshCase, sign: Print, tag: Tag) {
  const w = f.width - 0.116,
    d = f.depth - 0.151,
    flowers = f.kind === 'flower'
  const titles = harvest(f),
    levels = flowers ? 2 : 3,
    depth = (d - 0.186) / (levels * 2)
  const count = Math.floor((w - 0.058) / (flowers ? 0.527 : 0.653)),
    step = (w - 0.058) / count
  const trays = f.name.startsWith('クック') || f.name === 'やおいちのおかず'
  const sw = Math.min(w * 0.66, 2.31),
    sy = flowers ? 2.19 : 1.937
  b.block(0, 0.113, 0, w - 0.178, 0.226, d - 0.168, ink)
  b.block(0, 0.315, 0, w, 0.248, d, flowers ? 0x373230 : 0x785330, wood)
  b.block(0, 0.77, 0, w, 0.69, 0.185, 0x8d6940, wood)
  for (const s of [-1, 1]) {
    b.block(s * sw * 0.42, (sy + 1.107) / 2, 0, 0.041, sy - 1.107, 0.042, brass, steel)
    const pose = { x: 0, z: 0, yaw: s < 0 ? pi : 0 }
    const frame = b.at(pose),
      goods = stock.at(pose)
    plate(frame, sign, sw, sy, 0.022)
    for (let j = 0; j < levels; j++) {
      const front = d / 2 - j * depth,
        z = front - depth / 2
      const y = flowers ? 0.471 + j * 0.489 : 0.596 + j * 0.226
      frame.block(0, (y + 0.43) / 2, z, w - 0.014, y - 0.43, depth, flowers ? 0x564438 : 0xb48149, wood)
      frame.block(0, y - 0.013, z, w, 0.031, depth - 0.01, flowers ? 0x41382f : 0x38402b)
      frame.block(0, y + 0.012, front - 0.018, w, 0.102, 0.036, flowers ? brass : 0xb38a53, wood)
      for (let i = 0; i < count; i++) {
        const x = (i + 0.5 - count / 2) * step,
          k = i + j * 3 + (s > 0 ? 0 : 1),
          title = titles[k % titles.length]
        tag(frame, title, x, y + 0.014, front + 0.008)
        if (flowers) bouquet(goods, x, y, z, k)
        else {
          frame.block(x - step / 2, y + 0.046, z, 0.016, 0.094, depth - 0.031, 0xcfab6e, wood)
          if (trays) prepared(goods, title, x, y, z)
          else vegetables(goods, title, x, y, z, step - 0.023, depth)
        }
      }
      if (!flowers) frame.block((count * step) / 2, y + 0.046, z, 0.016, 0.094, depth - 0.031, 0xcfab6e, wood)
    }
  }
}

type Pack = 'box' | 'tin' | 'can' | 'rice' | 'pickle' | 'kitano' | 'sake' | 'wine' | 'whisky' | 'beer'
type Line = [Pack, ...string[]]
const provisions = new Map<string, Line>([
  ['柿安', ['box', 'しぐれ煮', '佃煮']],
  ['丹波屋', ['box', '昆布', '佃煮']],
  ['小倉屋山本', ['box', '塩ふき昆布', '昆布']],
  ['不室屋', ['box', '加賀麩', 'お吸いもの']],
  ['山本海苔', ['tin', '焼海苔', '味付海苔']],
  ['西友', ['box', '佃煮', 'うなぎ']],
  ['西利', ['pickle', '京漬物', '千枚漬']],
  ['土井志ば漬', ['pickle', '志ば漬', '京漬物']],
  ['米処四代目 益屋', ['rice', '白米', '玄米']],
  ['北野エース', ['kitano', 'カレー', '調味料', '日配品']],
  ['ミスター・カンソ・ショップ', ['can', '缶詰', 'グリルドチキン']],
  ['洋酒', ['whisky', 'ウイスキー', 'ブランデー']],
  ['ワールドクラフトビールバー', ['beer', 'クラフトビール', '樽生']],
])
function assortment({ name, kind }: FreshCase): Line {
  const line = provisions.get(name)
  if (line) return line
  if (kind === 'wine') return ['wine', '赤ワイン', '白ワイン', 'ロゼ']
  if (kind === 'sake')
    return name.includes('焼酎') ? ['sake', '日本酒', '焼酎'] : ['sake', '純米酒', '吟醸酒']
  return ['box', '佃煮', '乾物']
}

const bottle = new T.LatheGeometry(
  [
    [0, 0],
    [0.465, 0],
    [0.5, 0.037],
    [0.5, 0.624],
    [0.451, 0.69],
    [0.18, 0.78],
    [0.144, 0.84],
    [0.144, 1],
    [0, 1],
  ].map(([x, y]) => new T.Vector2(x, y)),
  10,
)
const cartons = [0x762333, 0x254139, 0xc3923c, 0x392d43, 0x974927, 0x1c344e, 0x9f8855]
const labels = [0xfdefcf, 0xfbf7ea, 0xe5c083, 0xecd7ac]

// Caps, paper and seals are one instanced fitting, tinted independently of the glass.
const wrap = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.43 })
function fitting(...parts: [T.BufferGeometry, number][]) {
  return mergeGeometries(
    parts.map(([geometry, tint]) => {
      const color = new T.Color(tint),
        rgb = new Float32Array(geometry.attributes.position.count * 3)
      for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i)
      return geometry.setAttribute('color', new T.BufferAttribute(rgb, 3))
    }),
  )
}
const foil = fitting(
  [disk.clone().scale(0.42, 0.135, 0.42).translate(0, 0.943, 0), brass],
  [disk.clone().scale(1.031, 0.329, 1.031).translate(0, 0.349, 0), 0xffffff],
  [new T.BoxGeometry(0.091, 0.192, 0.018).translate(0, 0.369, 0.517), ink],
  [new T.BoxGeometry(0.121, 0.044, 0.018).translate(0.119, 0.262, 0.51), 0xbb2327],
)
const lid = fitting(
  [disk.clone().scale(1.043, 0.094, 1.043).translate(0, 0.981, 0), brass],
  [new T.BoxGeometry(0.612, 0.616, 0.035).translate(0, 0.49, 0.508), 0xffffff],
  [new T.BoxGeometry(0.459, 0.073, 0.024).translate(0, 0.615, 0.529), 0x783123],
  [new T.BoxGeometry(0.266, 0.159, 0.024).translate(0, 0.42, 0.529), ink],
)

function bottled(b: Shop, pack: Pack, x: number, y: number, z: number, i: number) {
  const sake = pack === 'sake',
    beer = pack === 'beer',
    spirit = pack === 'whisky'
  const h = (sake ? 0.319 : beer ? 0.223 : spirit ? 0.242 : 0.299) + 0.008 * (i % 3)
  const d = sake ? 0.112 : beer ? 0.078 : spirit ? 0.126 : 0.09
  const col = beer
    ? 0x603516
    : spirit
      ? 0xb96a1c
      : sake
        ? [0x235147, 0x173e63, 0x58402e][i % 3]
        : [0x173328, 0x273c21, 0x4f5525, 0x834540][i % 4]
  b.block(x, y, z, d, h, d, col, glaze, 0, 0, 0, bottle)
  b.block(x, y, z, d, h, d, beer ? cartons[i % 7] : labels[i % 4], wrap, 0, 0, 0, foil)
}

function packet(b: Shop, pack: Pack, x: number, y: number, z: number, i: number) {
  const paper = labels[i % labels.length],
    color = cartons[i % cartons.length]
  if (pack === 'tin' || pack === 'can' || pack === 'pickle' || (pack === 'kitano' && i % 3 === 1)) {
    const h = pack === 'tin' ? 0.228 : pack === 'can' ? 0.108 : 0.16
    const tone = pack === 'pickle' ? [0x893556, 0x769756, 0xc6a237][i % 3] : color
    round(b, x, y + h / 2, z, 0.138, h, tone)
    b.block(x, y, z, 0.138, h, 0.138, paper, wrap, 0, 0, 0, lid)
  } else if (pack === 'rice') {
    oval(b, x, y + 0.129, z, 0.231, 0.266, 0.179, paper)
    b.block(x, y + 0.243, z, 0.219, 0.023, 0.051, color)
    b.block(x, y + 0.13, z + 0.083, 0.095, 0.151, 0.019, i % 2 ? 0x882f27 : 0x415f30)
  } else {
    const h = 0.177 + 0.022 * (i % 4),
      kitano = pack === 'kitano'
    b.block(x, y + h / 2, z, 0.174, h, 0.136, kitano && i % 2 ? paper : color)
    b.block(x, y + h * 0.51, z + 0.068, kitano ? 0.146 : 0.046, h * 0.83, 0.006, kitano ? color : paper)
    if (i % 3 === 0) b.block(x, y + h * 0.21, z, 0.176, 0.013, 0.146, brass)
  }
}

function shelves(b: Shop, stock: Shop, items: Line, tag: Tag, w: number, front: number, end = false) {
  const [pack, ...titles] = items
  const drink = ['sake', 'wine', 'whisky', 'beer'].includes(pack)
  const palette = titles[0].charCodeAt(0) % cartons.length
  const levels = end ? 3 : drink ? 4 : 5
  const n = Math.floor((w - 0.096) / (drink ? 0.161 : pack === 'rice' ? 0.268 : 0.202)),
    step = (w - 0.096) / n
  for (let j = 0; j < levels; j++) {
    const y = 0.337 + j * (drink ? 0.421 : 0.342),
      z = front - 0.057 - (end ? 0 : j * 0.059)
    const depth = end ? 0.326 : 0.551 - j * 0.059
    b.block(0, y - 0.031, z - depth / 2 + 0.012, w, 0.062, depth, drink ? 0x683c28 : 0x393531, wood)
    b.block(0, y - 0.014, z + 0.016, w, 0.025, 0.013, drink ? brass : silver, steel)
    b.block(0, y - 0.069, z - 0.037, w - 0.028, 0.014, 0.021, drink ? warm : ivory, glow)
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5 - n / 2) * step,
        group = Math.floor(i / 3),
        k = group + j * 2 + (end ? 3 : 0)
      if (drink) bottled(stock, pack, x, y, z - 0.101, k + palette)
      else packet(stock, pack, x, y, z - 0.123, k + palette)
      if (i % 3 === 1) tag(b, titles[k % titles.length], x, y - 0.034, z + 0.032)
    }
  }
}

function gondola(b: Shop, stock: Shop, f: FreshCase, sign: Print, tag: Tag, items: Line) {
  const w = f.width - 0.1,
    d = f.depth - 0.12,
    span = w - 0.769
  const color = accent(f),
    trim = f.kind === 'grocery' ? 0x413730 : 0x613b27
  b.block(0, 0.087, 0, w - 0.142, 0.174, d - 0.188, ink)
  b.block(0, 0.214, 0, w, 0.122, d - 0.061, trim, wood)
  b.block(0, 1.13, 0, w - 0.722, 1.739, d - 1.168, color, wood)
  b.block(0, 2.086, 0, w - 0.713, 0.176, d - 0.443, ink)
  const sw = Math.min(span * 0.74, 2.057),
    sy = 2.188 + sw * 0.088
  for (const s of [-1, 1]) {
    const face = { x: 0, z: 0, yaw: s < 0 ? pi : 0 }
    const frame = b.at(face)
    plate(frame, sign, sw, sy, 0.022)
    frame.block(0, 1.986, d / 2 - 0.298, span, 0.021, 0.066, ivory, glow)
    shelves(frame, stock.at(face), items, tag, span, d / 2)
    const x = s * (w / 2 - 0.382)
    b.block(x, 1.131, 0, 0.046, 1.734, d - 0.131, trim, wood)
    const end = { x, z: 0, yaw: s * side }
    const cap = b.at(end)
    plate(cap, sign, Math.min(d * 0.6, 1.454), 1.741, 0.052)
    shelves(cap, stock.at(end), items, tag, d - 0.161, 0.369, true)
  }
}

function bar(b: Shop, stock: Shop, f: FreshCase, sign: Print, tag: Tag, items: Line) {
  const w = f.width - 0.107,
    front = f.depth / 2 - 0.06,
    beer = items[0] === 'beer'
  const color = accent(f)
  b.block(0, 1.141, -front + 0.142, w, 2.282, 0.249, 0x503322, wood)
  b.block(0, 0.137, -front + 0.299, w, 0.274, 0.588, ink)
  const back = b.at({ x: 0, z: -front, yaw: pi })
  plate(back, sign, Math.min(w * 0.69, 2.127), 1.397, 0.006)
  for (const y of [0.183, 1.011, 1.763, 2.152]) back.block(0, y, -0.006, w, 0.036, 0.032, brass, steel)
  shelves(b, stock, items, tag, w - 0.091, -front + 0.741)
  plate(b, sign, Math.min(w * 0.72, 2.475), 2.165, -front + 0.303)
  b.block(0, 0.519, front - 0.369, w - 0.128, 1.038, 0.593, color, wood)
  b.block(0, 1.047, front - 0.366, w, 0.078, 0.705, 0xb17a41, wood)
  b.block(0, 0.997, front - 0.052, w - 0.085, 0.022, 0.024, warm, glow)
  plate(b, sign, Math.min(w * 0.48, 1.816), 0.538, front - 0.054)
  const n = Math.floor(w / 0.652)
  for (let j = 0; j < n; j++) {
    const x = ((j + 0.5 - n / 2) * (w - 0.1)) / n,
      z = front - 0.371
    b.block(x, 1.093, z, 0.552, 0.014, 0.366, ink)
    if (beer) {
      b.round(x, 1.277, z - 0.132, 0.086, 0.354, brass, steel)
      b.pipe(x, 1.412, z - 0.12, x, 1.412, z + 0.032, 0.046, silver, steel)
      b.pipe(x, 1.412, z + 0.032, x, 1.552, z + 0.054, 0.035, ink)
      b.round(x, 1.388, z + 0.032, 0.022, 0.063, brass, steel)
    }
    for (const s of [-1, 1]) {
      const u = x + s * 0.18
      bottled(stock, items[0], u, 1.1, z - 0.076, j)
      if (beer) {
        stock.block(u, 1.189, z + 0.077, 0.087, 0.178, 0.087, 0xd68a27, glaze, 0, 0, 0, vase)
        round(stock, u, 1.281, z + 0.077, 0.089, 0.028, ivory)
      } else {
        round(stock, u, 1.104, z + 0.077, 0.079, 0.008, silver)
        round(stock, u, 1.163, z + 0.077, 0.01, 0.111, silver)
        oval(stock, u, 1.248, z + 0.077, 0.087, 0.094, 0.087, j % 2 ? 0x872532 : 0xe4ca80)
        b.oval(u, 1.264, z + 0.077, 0.093, 0.124, 0.093, 0xe7f8fb, windowGlass)
      }
    }
    tag(b, items[(j % (items.length - 1)) + 1], x, 1.131, front - 0.156)
  }
}

export function freshCases(parent: T.Group, cases: FreshCase[]): void {
  const hall = new Shop(parent),
    tag = shelfCards()
  const goods = new T.Group(),
    aisles = new Map<string, Shop>()
  parent.add(goods)
  for (const f of cases) {
    const zone = Math.floor(f.x / 18) + '/' + Math.floor(f.z / 18)
    if (!aisles.has(zone)) aisles.set(zone, new Shop(goods))
    const b = hall.at(f),
      stock = aisles.get(zone)!.at(f),
      sign = brand(f)
    if (['kimura', 'fish', 'sushi', 'meat', 'salmon'].includes(f.kind)) counter(b, stock, f, sign, tag)
    else if (f.kind === 'produce' || f.kind === 'flower' || f.name === 'やおいちのおかず')
      terraces(b, stock, f, sign, tag)
    else if (f.name.endsWith('バー')) bar(b, stock, f, sign, tag, assortment(f))
    else gondola(b, stock, f, sign, tag, assortment(f))
  }
  hall.press.finish(hall, hall)
  hall.finish(78)
  for (const aisle of aisles.values()) aisle.finish(16)
  for (const mesh of goods.children) mesh.castShadow = false
}
