import * as T from 'three'
import { glow, label, random, solid, steel } from '../../../core/art.ts'
import { downlight, glaze, pi, plaque, print, Shop, terminal, windowGlass, wood } from '../districts/interiors/interiorArt.ts'
import { bookStudio, midoEpisode, midoIkari } from './eastCourtLayout.ts'

const ink = 0x222023,
  brass = 0xb2915d,
  ivory = 0xfff6dd,
  silver = 0xbcbab1
const sides = [-1, 1]
// The leaves at the bookshop and grocery move independently of these jambs.
function entrance(b: Shop, door:{x:number; z:number; w:number}, trim: number) {
  for (const s of sides)
    b.block(door.x+s*(door.w/2+0.045),1.424,door.z,0.089,2.812,0.162,trim,steel)
}

function shelf(b: Shop, x: number, y: number, z: number, w: number, d: number, color: number) {
  b.block(x, y - 0.021, z, w, 0.042, d, color)
  b.block(x, y - 0.05, z + d / 2 - 0.026, w - 0.026, 0.014, 0.025, ivory, glow)
}

function fascia(b: Shop, width: number, finish: number) {
  b.block(0, 3.347, -0.381, width, 1.046, 0.67, finish)
  b.block(0, 2.818, -0.127, width - 0.012, 0.03, 0.197, ink, steel)
  for (const s of sides) {
    b.block(s * (width / 2 - 0.06), 1.42, -0.113, 0.113, 2.807, 0.146, finish)
    b.block(s * (width / 2 - 0.06), 0.074, -0.094, 0.121, 0.113, 0.151, ink, steel)
  }
}

// A small rack of illustrated travel monthlies. The same covers are also
// faced out among the spines on the high shelves behind the entrance.
const magazines = ['京都', '神戸', '大阪', '北陸', '琵琶湖', '奈良', '瀬戸内', '四国'].map((place, i) =>
  print(100, 146, (c, w, h) => {
    const sea = ['#2879a0', '#477b65', '#ab4930', '#305273'][i % 4]
    c.fillStyle = ['#efac8e', '#ffdf88', '#9dd9ea', '#e8e9dd'][i % 4]
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#fff8d3'
    c.beginPath()
    c.arc(22 + 6 * i, 59, 14, 0, 2 * pi)
    c.fill()
    c.fillStyle = sea
    c.beginPath()
    c.moveTo(0, 98)
    for (let j = 0; j <= 5; j++) c.lineTo(j * 20, 81 + 15 * Math.sin(j * 3 + i))
    c.lineTo(w, h)
    c.lineTo(0, h)
    c.fill()
    label(c, place, 50, 25, 29, '#222d3a', 800, 'center', 91)
    label(c, '週末の旅', 50, 113, 17, '#fff9ea', 700, 'center', 91)
    c.fillStyle = '#fff8e9'
    c.fillRect(8, 128, 47, 3)
    c.fillRect(8, 134, 31, 3)
  }),
)

function books(b: Shop, width: number) {
  const oak = 0xb9844c,
    trim = 0x866949,
    rng = random(182)
  fascia(b, width, 0x262326)
  const door = bookStudio.recess, center = bookStudio.door.x
  const letters = print(922, 163, (c) => {
    c.shadowColor = '#494541'
    c.shadowOffsetX = 5
    c.shadowOffsetY = 8
    c.shadowBlur = 9
    label(c, 'bookstudio', 461, 73, 128, '#fffef1', 650, 'center', 858)
  })
  b.stamp(letters, -door / 2, 3.325, -0.021, 4.467, 0.776)
  b.block(center, 2.665, -0.242, door, 0.297, 0.259, trim, wood)
  b.stamp(plaque('bookstudio', '', '', '#fffcdf', 347, 68), center, 2.719, -0.106, 1.107, 0.192)
  entrance(b,bookStudio.door,trim)
  for (const d of sides) b.block(center+d*(door+bookStudio.door.w)/4,1.244,-0.426,
    (door-bookStudio.door.w)/2-0.016,2.443,0.332,0xe2d8c9)
  const titles = ['新刊', '雑誌', '書籍', '文具']
  const paints = [0xd4945d, 0xe3b647, 0x467a94, 0x589772, 0x343739, 0xc65144, 0xf6ecd5, 0xe9e9e2]
  const front = bookStudio.newReleases
  const stack = b.at(front)
  stack.block(0,1.25,-0.226,front.w,2.438,0.061,0x785339,wood)
  for (let row = 0; row < 7; row++) {
    const y = 0.287 + row * 0.32
    shelf(stack, 0, y, 0, front.w, 0.421, oak)
    const bays = Math.floor(front.w/1.65)
    for (let bay = 0; bay < bays; bay++) {
      const x = front.x+(bay - (bays - 1) / 2) * 1.648
      if (!row) b.block(x - 0.801, 1.241, -2.806, 0.032, 2.42, 0.426, oak, wood)
      for (let j = 0; j < 26; j++) {
        const u = x - 0.783 + j * 0.054,
          h = 0.184 + rng() * 0.086
        b.block(u, y + h / 2, -2.737, 0.051, h, 0.201, paints[Math.floor(rng() * paints.length)])
      }
      b.block(x + 0.696, y + 0.133, -2.677, 0.182, 0.266, 0.059, ivory)
      b.stamp(magazines[(bay + row) % 8], x + 0.696, y + 0.133, -2.644, 0.18, 0.264)
    }
  }
  const span = (width - 0.26 - door) / titles.length
  for (const [i, title] of titles.entries()) {
    const x = -width / 2 + 0.13 + span * (i + 0.5)
    b.block(x, 1.404, -0.144, span, 2.763, 0.017, 0xbaceda, windowGlass)
    b.block(x + span / 2, 1.423, -0.142, 0.053, 2.804, 0.13, trim, steel)
    b.block(x, 2.528, -0.238, span - 0.035, 0.509, 0.145, ivory)
    b.stamp(plaque(title, '', '#fff7df', '#322c24', 286, 76), x, 2.532, -0.16, span - 0.086, 0.466)
    b.block(x, 0.302, -0.602, span - 0.045, 0.569, 0.72, oak, wood)
    b.block(x, 0.086, -0.231, span - 0.051, 0.121, 0.031, trim, steel)
    b.block(x, 1.272, -0.85, span - 0.071, 1.472, 0.203, 0x785339, wood)
    for (let row = 0; row < 4; row++) {
      const y = 0.594 + row * 0.344,
        z = -0.381 - row * 0.096
      shelf(b, x, y, z - 0.104, span - 0.055, 0.378, oak)
      const copies = Math.floor((span - 0.077) / 0.225)
      for (let j = 0; j < copies; j++) {
        const u = x + (j - (copies - 1) / 2) * 0.225,
          face = magazines[(j + row * 3 + i * 5 + 1) % 8]
        b.block(u, y + 0.146, z, 0.2, 0.292, 0.089, ivory)
        b.stamp(face, u, y + 0.146, z + 0.049, 0.198, 0.289)
      }
      b.block(x, y + 0.038, z + 0.065, span - 0.04, 0.014, 0.017, brass, steel)
      for (const edge of sides)
        b.block(x + edge * (span / 2 - 0.046), y + 0.017, z + 0.065, 0.013, 0.054, 0.015, brass, steel)
    }
  }
}

// The Osaka shop's flower ceiling hangs behind the white globe lights.
// Layer cut-out bunches at two depths rather than modelling each petal.
const flowers = print(536, 184, (c, w) => {
  const rng = random(926)
  for (let i = 0; i < 120; i++) {
    const x = rng() * w,
      y = 12 + rng() * 112 + 19 * Math.sin(x * 0.089)
    c.strokeStyle = i % 2 ? '#81854e' : '#485c35'
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(x + 14 * Math.cos(i), 0)
    c.lineTo(x, y)
    c.stroke()
    c.fillStyle = i % 3 ? '#8a994d' : '#577753'
    c.beginPath()
    c.ellipse(x, y * 0.68, 6, 19, i % 2 ? 0.62 : -0.7, 0, 2 * pi)
    c.fill()
    c.fillStyle = ['#ed7c32', '#b74652', '#fff1cc', '#e8a74a', '#e897ae', '#935493'][i % 6]
    const r = 5 + rng() * 7
    for (let j = 0; j < 5; j++) {
      const a = j * 0.4 * pi
      c.beginPath()
      c.arc(x + r * Math.cos(a), y + r * Math.sin(a), r * 0.75, 0, 2 * pi)
      c.fill()
    }
    c.fillStyle = '#ffd77c'
    c.beginPath()
    c.arc(x, y, r * 0.65, 0, 2 * pi)
    c.fill()
  }
})
const handle = new T.TorusGeometry(0.36, 0.043, 5, 12, pi)
const bagSign = plaque('BAG', 'ACCESSORIES', '#f7ede5', '#55393e', 212, 64)
const shades = [0xe5928a, 0xbb4964, 0xffd8bd, 0x94b5aa, 0xd6a5c1, 0xe4b887]
const cosmetics = ['ROSE', 'LIP', 'PEACH', 'MINT', 'LILAC', 'HONEY'].map((name) =>
  plaque(name, '', '#fff8ed', '#542736', 84, 34),
)

function accessories(b: Shop, x: number, w: number, seed: number) {
  b.block(x, 1.303, -0.924, w - 0.025, 2.558, 0.124, 0xf7e8dc, wood)
  b.block(x, 0.249, -0.585, w - 0.012, 0.464, 0.698, 0xe9d4bc, wood)
  b.block(x, 2.294, -0.564, w, 0.402, 0.619, ivory)
  b.stamp(bagSign, x, 2.294, -0.247, w - 0.197, 0.356)
  for (const s of sides) b.block(x + s * w * 0.49, 1.278, -0.327, 0.023, 1.649, 0.024, brass, steel)
  for (let j = 0; j < 3; j++) {
    const y = 0.488 + j * 0.542
    shelf(b, x, y, -0.569, w, 0.641, ivory)
    for (let i = -1; i <= 1; i++) {
      const u = x + i * 0.458
      const tone = [0x804232, 0x464245, 0xd99d71, 0xa6b59a, 0xcb857f, 0x768dac][(i + 2 * j + seed + 2) % 6]
      b.block(u, y + 0.159, -0.533, 0.383, 0.315, 0.181, tone)
      b.block(u, y + 0.31, -0.478, 0.309, 0.334, 0.31, tone, solid, 0, 0, 0, handle)
      b.block(u, y + 0.235, -0.436, 0.375, 0.157, 0.022, tone, glaze)
      b.block(u, y + 0.162, -0.417, 0.044, 0.039, 0.017, brass, steel)
    }
  }
}

function episode(b: Shop, width: number) {
  fascia(b, width, ink)
  const lettering = print(690, 164, (c, w, h) => {
    c.fillStyle = '#fffffc'
    c.font = '145px "Century Gothic","Trebuchet MS",sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('episode', w / 2, h / 2 - 5, w - 12)
  })
  b.stamp(lettering, 0, 3.313, -0.035, 3.669, 0.784)
  for (const x of [-2.12, 0, 2.12]) {
    b.stamp(flowers, x + 0.317, 2.446, -1.816, 2.111, 0.774)
    b.stamp(flowers, x, 2.495, -1.246, 2.109, 0.676)
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.723,
      y = 2.334 + (i % 2 ? 0.194 : 0)
    b.pipe(x, y, -1.071, x, 2.849, -1.071, 0.016, brass, steel)
    b.oval(x, y, -1.071, 0.189, 0.193, 0.189, ivory, glow)
  }
  for (let bay = -2; bay <= 2; bay++) {
    const x = bay * 2.02
    b.block(x, 1.265, -2.925, 1.987, 2.482, 0.129, ivory)
    b.block(x, 2.401, -2.675, 1.967, 0.223, 0.398, shades[bay + 2])
    for (let row = 0; row < 6; row++) {
      const y = 0.375 + row * 0.327
      shelf(b, x, y, -2.645, 1.988, 0.457, ivory)
      for (let i = 0; i < 14; i++) {
        const u = x + (i - 6.5) * 0.134,
          k = (Math.floor(i / 4) + row + bay + 2) % 6
        const h = 0.146 + (k % 3) * 0.044
        b.block(u, y + h / 2, -2.559, 0.124, h, 0.129, shades[k])
        b.stamp(cosmetics[k], u, y + h / 2, -2.49, 0.107, 0.043)
      }
    }
  }
  for (const door of midoEpisode.doors) {
    const s = Math.sign(door.x)
    const w = width / 2 - 3.726,
      center = s * (3.62 + w / 2)
    b.block(center, 1.414, -0.137, w, 2.785, 0.014, 0xcddeec, windowGlass)
    accessories(b, center, w - 0.05, s)
    const x = s * 0.85
    b.block(x, 0.442, -0.775, 1.665, 0.848, 0.823, 0xe9e6dc)
    b.block(x, 0.135, -0.353, 1.66, 0.094, 0.024, silver, steel)
    for (const edge of sides) b.block(x + edge * 0.792, 0.443, -0.35, 0.056, 0.851, 0.051, 0xcda273, wood)
    for (let row = 0; row < 3; row++) {
      const y = 0.882 + 0.258 * row,
        z = -0.462 - row * 0.268
      b.block(x, (y + 0.836) / 2, z, 1.673, y - 0.836, 0.267, ivory)
      b.block(x, y - 0.025, z + 0.14, 1.666, 0.021, 0.021, brass, steel)
      for (let i = -5; i <= 5; i++) {
        const u = x + i * 0.147,
          k = (Math.floor((i + 5) / 3) + row + s + 1) % 6
        b.block(u, y + 0.076, z, 0.113, 0.152, 0.096, shades[k], glaze)
        b.stamp(cosmetics[k], u, y + 0.076, z + 0.053, 0.096, 0.041)
        b.pipe(u, y + 0.152, z, u, y + 0.206, z, 0.079, k % 2 ? ink : brass, steel)
        if (k % 2 === 0) b.block(u + 0.019, y + 0.209, z, 0.087, 0.014, 0.024, ivory)
      }
    }
  }
}

function ikariName(c: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  c.fillStyle = color
  c.font = '900 ' + size + 'px Georgia,"Times New Roman",serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('ikari', x, y, size * 2.54)
}

const checker = print(464, 184, (c) => {
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const dark = (row + col) % 2
      c.fillStyle = dark ? '#201e20' : '#fffef7'
      c.fillRect(col * 116, row * 46, 116, 46)
      ikariName(c, col * 116 + 58, row * 46 + 24, 44, dark ? '#fffef7' : '#424346')
    }
  }
})
const anchor = print(384, 174, (c, w, h) => {
  c.fillStyle = '#f3fbff'
  c.fillRect(0, 0, w, h)
  c.translate(w / 2, h / 2)
  c.fillStyle = '#1478b8'
  c.strokeStyle = '#d3aa57'
  c.lineWidth = 4
  c.beginPath()
  c.ellipse(0, 0, 64, 75, 0, 0, 2 * pi)
  c.fill()
  c.stroke()
  c.strokeStyle = '#ffdc7e'
  c.lineWidth = 7
  c.beginPath()
  c.arc(0, -47, 10, 0, 2 * pi)
  c.moveTo(0, -37)
  c.lineTo(0, 58)
  c.moveTo(-28, -20)
  c.lineTo(28, -20)
  for (const s of sides) {
    c.moveTo(0, 53)
    c.quadraticCurveTo(s * 31, 40, s * 43, 8)
    c.lineTo(s * 27, 15)
    c.moveTo(s * 43, 8)
    c.lineTo(s * 47, 24)
  }
  c.stroke()
})

const bottle = new T.LatheGeometry(
  [
    new T.Vector2(0.5, 0),
    new T.Vector2(0.5, 0.619),
    new T.Vector2(0.448, 0.694),
    new T.Vector2(0.19, 0.762),
    new T.Vector2(0.19, 0.931),
  ],
  9,
)
const drinks = ['ROUGE', 'BLANC', 'ROSE', 'GOLD'].map((name, i) =>
  plaque(name, 'ikari', ['#f6e7d1', '#ede9c9', '#fbdad6', '#fcdf91'][i], '#652633', 92, 96),
)
const pantry = ['チーズ', '紅茶', 'クッキー', '珈琲', 'ジャム', 'パスタ'].map((name) =>
  plaque(name, 'ikari', '#fff8df', '#633925', 98, 68),
)
const boxes = [0xe9b747, 0x518679, 0xcb8958, 0x765138, 0xae4940, 0xf1d19d]

function groceries(b: Shop, x: number, y: number, z: number, w: number, row: number) {
  const n = Math.floor(w / 0.164)
  for (let j = 0; j < n; j++) {
    const u = x + w * ((j + 0.5) / n - 0.5),
      k = (Math.floor(j / 3) + row) % 6
    const h = 0.189 + (k % 3) * 0.043
    b.block(u, y + h / 2, z, 0.151, h, 0.173, boxes[k])
    b.block(u, y + h - 0.014, z, 0.153, 0.02, 0.176, k % 2 ? brass : ivory)
    b.stamp(pantry[k], u, y + h * 0.494, z + 0.091, 0.126, 0.089)
  }
}

function vitrine(b: Shop, x: number, w: number, bay: number, side: number) {
  b.block(x, 1.944, -0.922, w - 0.008, 3.848, 0.135, 0xac7140, wood)
  b.block(x, 1.83, -0.149, w, 2.062, 0.016, 0xb7d6dd, windowGlass)
  for (const [y, h] of [
    [0.45, 0.832],
    [3.337, 1.056],
  ]) {
    b.block(x, y, -0.48, w, h, 0.801, ink)
    b.stamp(bay === 1 && y > 3 ? anchor : checker, x, y, -0.072, w - 0.084, h - 0.124)
  }
  for (const y of [0.056, 0.842, 1.783, 2.832, 3.842])
    b.block(x, y, -0.098, w - 0.013, 0.06, 0.105, ink, steel)
  b.block(x + (side * w) / 2, 1.939, -0.095, 0.071, 3.834, 0.142, ink, steel)
  if (!bay) b.block(x - (side * w) / 2, 1.939, -0.095, 0.071, 3.834, 0.142, ink, steel)
  for (let row = 0; row < 4; row++) {
    const y = 0.872 + row * 0.464
    shelf(b, x, y, -0.533, w - 0.026, 0.655, 0x6a462e)
    b.light(x, y + 0.222, -0.838, w - 0.021, 0.408)
    if (bay === 1 || (bay === 0 && row % 2 === 0)) {
      groceries(b, x, y, -0.392, w - 0.059, row + bay + side + 1)
      continue
    }
    const n = Math.min(13, Math.floor((w - 0.092) / 0.124))
    for (let i = 0; i < n; i++) {
      const u = x + ((i - (n - 1) / 2) * (w - 0.092)) / n,
        k = (Math.floor(i / 4) + row + side + 1) % 4
      const tint =
        side > 0 ? [0x48292a, 0x677344, 0xb46246, 0x3c4129][k] : [0xc6781c, 0xe5aa29, 0xb34819, 0x68713f][k]
      const h = 0.361 + (k % 3) * 0.014
      b.block(u, y, -0.394, 0.115, h, 0.115, tint, glaze, 0, 0, 0, bottle)
      b.pipe(u, y + 0.887 * h, -0.394, u, y + h, -0.394, 0.052, k % 2 ? brass : 0x943f34, steel)
      b.stamp(drinks[k], u, y + 0.13, -0.333, 0.094, 0.111)
    }
  }
}

function ikari(b: Shop, width: number) {
  const pitch = (width / 2 - 3.49) / 3
  const header = print(512, 160, (c) => ikariName(c, 256, 81, 148, '#fff2ce'))
  b.block(0, 3.345, -0.409, 4.236, 1.056, 0.732, ink)
  b.block(0, 3.808, -0.057, 4.225, 0.049, 0.081, 0xffc278, glow)
  b.block(0, 2.836, -0.236, 3.556, 0.049, 0.308, brass, steel)
  b.stamp(header, 0, 3.316, -0.032, 1.759, 0.551)
  const { door } = midoIkari
  entrance(b, door, ink)
  // Fixed panes run behind the sliders and meet the underside of the fascia.
  const pane = door.z - 0.077
  for (const d of sides) b.block(d * 1.383, 1.43, pane, 0.752, 2.746, 0.037, 0xc5e3e6, windowGlass)
  b.block(door.x, 2.662, pane, door.w, 0.286, 0.037, 0xc5e3e6, windowGlass)
  b.block(door.x, 2.521, pane, door.w, 0.032, 0.095, ink, steel)
  b.block(door.x, 2.801, pane, 3.511, 0.043, 0.102, ink, steel)
  b.block(0, 0.027, -1.097, 3.286, 0.021, 0.66, 0x4c4743)
  for (const s of sides) {
    b.block(s * 1.936, 1.425, -0.414, 0.367, 2.82, 0.715, ink)
    b.block(s * 2.072, 1.94, -0.048, 0.045, 3.834, 0.048, 0xffbe79, glow)
    b.block(s * 2.787, 1.941, -0.423, 1.336, 3.846, 0.713, 0xd5d1cb)
    b.block(s * 2.787, 0.109, -0.063, 1.331, 0.166, 0.049, ink, steel)
    for (let j = 0; j < 3; j++) vitrine(b, s * (3.45 + (j + 0.5) * pitch), pitch, j, s)
    const x = s * 1.324
    b.block(x, 0.047, -0.339, 0.641, 0.059, 0.426, ink, steel)
    b.pipe(x, 0.064, -0.346, x, 1.218, -0.346, 0.047, silver, steel)
    b.block(x, 1.219, -0.271, 0.689, 0.855, 0.109, silver, steel)
    const hours =
      s === -1
        ? plaque('営業時間', '7:30 - 22:30', '#fff8ea', '#713125', 198, 96)
        : plaque('本日のおすすめ', 'DELICATESSEN', '#165898', '#fffbf0', 198, 96)
    b.stamp(anchor, x, 1.398, -0.209, 0.645, 0.411)
    b.stamp(hours, x, 1.005, -0.209, 0.645, 0.369)
  }
  for (let row = 0; row < 5; row++) {
    const y = 0.29 + row * 0.354
    shelf(b, 0, y, -2.682, 6.686, 0.624, 0x7e4e31)
    groceries(b, 0, y, -2.535, 6.588, row)
  }
  b.block(0, 2.201, -2.684, 6.66, 0.339, 0.639, 0x55222c, wood)
  b.stamp(plaque('直輸入食品', 'FOOD & WINE', '', '#fff7de', 324, 99), 0, 2.206, -2.357, 1.139, 0.315)
}

// The grocery turns the corner facing the two northern doorways. Keep
// the first bay solid where the main west-facing display returns.
export function groceryReturn(b: Shop, width: number) {
  for (const s of [-1, 1]) b.block(s * (width / 2 - 1.922), 1.966, -0.089, 3.867, 3.896, 0.143, 0xe5e1d5)
  b.block(0, 0.13, -0.117, width - 0.055, 0.233, 0.082, 0x574f47, steel)
  const n = 9,
    pitch = (width - 7.766) / n
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * pitch
    const step = b.at({ x, z: 0, yaw: 0 })
    vitrine(step, 0, pitch - 0.031, i % 3, 1)
  }
}
export function northWindow(b: Shop, id: 8 | 9 | 10, width: number): void {
  const front = width - 0.018
  b.block(0, 2.89, -1.583, front - 0.022, 0.129, 2.93, 0xe8e5d9)
  if (id===9) b.block(0,1.425,-3.036,front-0.012,2.815,0.069,0xf1ecd9)
  if (id===10) b.block(0,1.176,-3.036,midoIkari.entryTable.w,2.298,0.069,0xbd956a)
  const n = Math.ceil(width / 1.5)
  for (let i = 0; i < n; i++) {
    const x = width * ((i + 0.5) / n - 0.5)
    downlight(b, x, 2.84, -0.451, 0.153)
    b.block(x, 2.796, -2.127, 0.128, 0.064, 0.921, ivory, glow)
    if (id===9) b.light(x, 2.305, -2.986, width / n, 0.984)
  }
  if (id === 8) books(b, front)
  else if (id === 9) episode(b, front)
  else ikari(b, front)
}

function innerCeiling(b: Shop, site: {width:number;depth:number}, pitch:number) {
  const end=site.depth-0.197
  const d=end-3.048
  b.block(0,2.891,-end+d/2,site.width-0.393,0.129,d,0xf7f3ea)
  for(let u=-site.width/2+1.14;u<site.width/2-0.54;u+=pitch){
    b.block(u,2.814,-end+d/2,0.202,0.048,d,0x554d40,steel)
    for(let z=-3.31; z>-end+1.49;z-=1.835)
      b.block(u,2.779,z-0.774,0.167,0.027,1.551,0xfffae2,glow)
  }
}

export function bookInterior(b:Shop) {
  const {site,atlas,books,island,till} = bookStudio
  innerCeiling(b,site,1.931)
  const rng=random(3562)
  const paper=[0xffedcb,0xde5d49,0xf9f3eb,0x538895,0x1f394b,0xc7a37a]
  for (const [k,bank] of [atlas,books].entries()) {
    const a=b.at(bank)
    a.block(0,1.208,-0.226,bank.w,2.382,0.103,0x4c3326,wood)
    const header = k ? plaque('文具・ノート','STATIONERY','#443327') : plaque('地図・旅行','TRAVEL','#443327')
    a.block(0,2.277,-0.044,bank.w,0.362,0.46,0x704d35,wood)
    a.stamp(header,0,2.277,0.192,1.406,0.325)
    const n = Math.floor(bank.w/0.277)
    for(let j=0;j<5;j++) {
      const y=0.263+j*0.367
      shelf(a,0,y,0,bank.w,0.529,0x976438)
      for(let i=0;i<n;i++){
        const x=(i-(n-1)/2)*0.277
        if (!k && (j+i)%4!==0) {
          a.block(x,y+0.164,0.089,0.219,0.321,0.166,ivory)
          a.stamp(magazines[(i+j*3)%magazines.length],x,y+0.164,0.179,0.219,0.32)
        } else for(const dx of [-0.089,0,0.089]){
          const h=0.214+rng()*0.107
          a.block(x+dx,y+h/2,0.051,0.081,h,0.238,paper[Math.floor(rng()*paper.length)])
          a.block(x+dx,y+0.061,0.174,0.064,0.029,0.008,ivory)
        }
      }
    }
  }
  const table=b.at(island)
  table.block(0,0.413,0,island.w-0.084,0.78,island.d-0.083,0x875943,wood)
  table.block(0,0.846,0,island.w,0.085,island.d,0xc88c59,wood)
  for (let i=0;i<6;i++) for (const s of sides) {
    const y=0.064+(i%3)*0.022, x=(i-2.5)*0.319
    table.block(x,0.89+y/2,s*0.232,0.251,y,0.372,ivory)
    table.stamp(magazines[(i+(s+1)*2)%8],x,0.893+y,s*0.232,0.251,0.372,s<0?pi:0,-pi/2)
  }
  const desk=b.at(till)
  desk.block(0,0.487,0.482,till.w,0.916,0.647,0x543928,wood)
  desk.block(0,0.975,0.471,till.w,0.066,0.717,0xbb8859,wood)
  const checkout=plaque('お会計','CHECKOUT','#29221f')
  terminal(desk,-0.616,1.008,0.482,checkout)
  desk.stamp(checkout,0,0.621,0.817,1.161,0.268)
  for(let i=0;i<5;i++) desk.block(0.62,1.029+i*0.041,0.49,0.38,0.039,0.284,paper[i])
  b.stamp(plaque('bookstudio','BOOKS & STATIONERY','#292320'),0.827,1.76,-3.055,2.744,0.681,pi)
}

function foodIsland(b: Shop,f:typeof midoIkari.entryTable,kind:number) {
  const a=b.at(f)
  const height = f.h - 0.181
  a.block(0,0.124,0,f.w,0.211,f.d,0x573e30,wood)
  a.block(0,height/2,0,f.w-0.046,height,0.091,0x8b663c)
  a.block(0,height,0,f.w,0.066,f.d,0xbb9971,wood)
  const n = Math.floor(f.w/0.51)
  for (const side of sides) {
    const face=a.at({x:0,z:0,yaw:side<0?pi:0})
    for(let row=0;row<4;row++) {
      const y=0.25+row*0.325
      shelf(face,0,y,0.328,f.w-0.046,0.596,0x93623d)
      for(let i=0;i<n;i++) {
        const k=(kind+row+Math.floor(i/4))%6
        const x=(i-(n-1)/2)*0.51
        face.block(x,y+0.131,0.323,0.481,0.247,0.45,boxes[k])
        face.block(x,y+0.247,0.332,0.487,0.037,0.466,k%2?0xf8efdc:brass)
        face.stamp(pantry[k],x,y+0.127,0.552,0.323,0.143)
      }
    }
  }
  const tag=plaque(['チーズ','輸入食品','お菓子','紅茶・珈琲'][kind], 'ikari','#302825','#ffe5af',278,105)
  for(const s of sides) a.stamp(tag,s*(f.w/2+0.006),1.157,0,1.146,0.43,s*pi/2)
}

export function ikariInterior(b:Shop) {
  const { site, longRuns, deli, wine, bakery, tills, north }=midoIkari
  innerCeiling(b,site,2.511)
  const wall=b.at(north)
  wall.block(0,1.421,-0.491,north.w,2.798,0.074,0xa67d56,wood)
  for(const [i,r] of longRuns.entries()){
    foodIsland(b,r.front,i)
    foodIsland(b,r.rear,(i+2)%4)
  }
  for(const [k,f] of [wine,bakery,deli].entries()) {
    const a=b.at(f)
    const n = Math.floor(f.w/2.41)
    const span=f.w/n
    const title = [plaque('ワイン','WINE','#5c2636'),plaque('ベーカリー','BAKERY','#793b21'),plaque('お惣菜・寿司','DELICATESSEN','#234f51')][k]
    for(let i=0;i<n;i++) {
      const x=(i-(n-1)/2)*span
      a.block(x,1.11,-0.249,span-0.019,2.182,0.183,0x3f342b,wood)
      a.block(x,2.057,0.096,span-0.012,0.378,0.554,ink)
      a.stamp(title,x,2.055,0.382,span-0.148,0.325)
      a.block(x-0.5*span+0.033,1.114,0.073,0.066,2.118,0.441,brass,steel)
      for(let j=0;j<4;j++) {
        const y=0.257+j*0.399
        shelf(a,x,y,0.089,span-0.039,0.521,0xb39472)
        for(let q=0;q<6;q++) {
          const u=x+(q-2.5)*0.363
          if(k===0){
            const tone=(q+i+j)%4
            a.block(u,y,0.135,0.12,0.294,0.12,[0x41372c,0x69512a,0x253d34,0x472222][tone],glaze,0,0,0,bottle)
            a.round(u,y+0.319,0.135,0.048,0.078,brass)
            a.stamp(drinks[tone],u,y+0.12,0.199,0.109,0.112)
          }else if(k===1){
            a.oval(u,y+0.126,0.098,0.298,0.187,0.359,(q+j)%2?0xe7ad55:0xbc722f)
            a.oval(u-0.012,y+0.194,0.051,0.147,0.039,0.219,0xffdb88)
          }else {
            a.block(u,y+0.041,0.063,0.312,0.069,0.372,ink)
            for(const s of sides) {
              a.oval(u+0.065*s,y+0.098,0.09,0.119,0.088,0.234,ivory)
              a.oval(u+0.065*s,y+0.142,0.09,0.123,0.039,0.247,(i+j)%2?0xf89554:0xb4453d)
            }
          }
        }
      }
    }
  }
  const cash = plaque('お会計','CHECKOUT','#25222a')
  for(const till of tills) {
    const a=b.at(till)
    a.block(0,0.441,-0.494,till.w,0.826,0.633,0x6e422c,wood)
    a.block(0,0.887,-0.494,till.w,0.059,0.713,0xe3d8bd)
    a.stamp(cash,0,0.591,-0.819,1.24,0.284,pi)
    terminal(a.at({x:0,z:0,yaw:pi}),0.388,0.92,0.455,cash)
    for(const x of [-1.157,1.157]) a.round(x,1.591,-0.502,0.044,1.377,brass)
    a.block(0,2.298,-0.503,2.765,0.551,0.092,ink)
    for(const s of sides) a.stamp(cash,0,2.302,-0.502+s*0.058,2.19,0.49,s<0?pi:0)
  }
}
