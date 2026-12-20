import * as T from 'three'
import { glow, label, random, solid, steel } from '../../../core/art.ts'
import { glaze, pi, plaque, print, type Shop, side, terminal, windowGlass, wood } from '../districts/interiors/interiorArt.ts'

const iron = 0x302928, paper = 0xfff3dc, oak = 0xd8a275, silver = 0xbdbbb5
const sweet = new T.SphereGeometry(0.5, 9, 5)
const tin = new T.CylinderGeometry(0.5, 0.4, 1, 14)
const payment = plaque('お会計', 'CASHIER', '#323337', '#fff7e3', 168, 96)
const ticket = (title: string) => plaque(title, '', '#fffaec', '#452b23', 168, 40)

function oval(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string, angle = 0) {
  c.fillStyle = fill
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, 2 * pi)
  c.fill()
}

function counter(b: Shop, x: number, width: number, top: number, finish: number) {
  b.block(x, 0.09, -0.45, width - 0.06, 0.138, 0.56, iron, steel)
  b.block(x, 0.145, -0.133, width - 0.04, 0.012, 0.035, 0xffd6a0, glow)
  b.block(x, (top + 0.1) / 2, -0.408, width, top - 0.206, 0.636, finish, wood)
  b.block(x, top - 0.027, -0.399, width, 0.054, 0.706, finish, glaze)
}

function glassCase(b: Shop, x: number, width: number, bottom: number, top: number, trim: number) {
  b.block(x, (bottom + top) / 2, -0.101, width, top - bottom, 0.013, 0xd7edf5, windowGlass)
  b.block(x, top, -0.39, width, 0.014, 0.584, 0xd7edf5, windowGlass)
  b.block(x, top, -0.108, width, 0.038, 0.046, trim, steel)
  b.block(x, top - 0.02, -0.141, width, 0.011, 0.023, paper, glow)
  for (const s of [-1, 1]) {
    const u = x + (width / 2 - 0.018) * s
    b.block(u, (bottom + top) / 2, -0.11, 0.036, top - bottom, 0.047, trim, steel)
    b.block(u, (bottom + top) / 2, -0.407, 0.012, top - bottom, 0.551, 0xc9e0e8, windowGlass)
  }
}

// Tilted food samples show the contents of each box; wrapped stock sits
// behind them. Both branches print the same five inserts and shelf tickets.
const meals = ['旅の幕の内弁当', '牛めし弁当', '柿の葉すし', '関西味めぐり', 'ひれかつサンド']
const sleeves = [0xbf4436, 0x5e3526, 0x6c8546, 0xeeac47, 0x34496a]
const mealTickets = meals.map(ticket)
const inserts = meals.map((_, i) => print(192, 136, (c, w, h) => {
  const rng = random(421 + i)
  c.fillStyle = '#471b14'
  c.fillRect(0, 0, w, h)
  if (i === 2 || i === 4) {
    for (let j = 0; j < 6; j++) {
      const x = 5 + (j % 3) * 61, y = 5 + Math.floor(j / 3) * 65
      c.fillStyle = i === 2 ? (j % 2 ? '#778641' : '#697235') : '#fff3ce'
      c.fillRect(x, y, 57, 60)
      c.fillStyle = i === 2 ? '#adc36a' : '#b9622b'
      c.fillRect(x + 23, y, i === 2 ? 3 : 14, 60)
      if (i === 2) {
        c.strokeStyle = '#adc36a'
        c.beginPath()
        for (let n = 0; n < 4; n++) {
          c.moveTo(x + 3, y + 5 + n * 13)
          c.lineTo(x + 24, y + 11 + n * 13)
          c.lineTo(x + 52, y + 5 + n * 13)
        }
        c.stroke()
      }
    }
    return
  }
  c.fillStyle = '#fff6da'
  c.fillRect(4, 4, i === 1 ? 184 : 82, 128)
  for (let k = 0; k < 100; k++) oval(c, 9 + rng() * 71, 9 + rng() * 117, 3, 2, k % 7 ? '#eddfc0' : '#865c43', k)
  if (i === 1) {
    for (let k = 0; k < 25; k++) oval(c, 29 + rng() * 135, 16 + rng() * 104, 21, 9, k % 2 ? '#984327' : '#bf6838', -0.5)
    oval(c, 96, 70, 25, 20, '#ffe7a1')
    oval(c, 96, 70, 16, 16, '#f2990f')
  } else {
    oval(c, 44, 67, 12, 12, '#b82528')
    for (let k = 0; k < 9; k++) oval(c, 102 + 9 * k, 15 + k % 2 * 11, 10, 12, k % 2 ? '#7baf33' : '#4e771c')
    oval(c, 139, 45, 44, 18, i ? '#bd6635' : '#f07b49', -0.15)
    for (let k = 0; k < 4; k++) oval(c, 110 + 18 * k, 48 - k, 2, 12, '#ffce9d', 0.38)
    c.fillStyle = '#ffcd49'
    c.fillRect(93, 76, 42, 53)
    for (let k = 0; k < 6; k++) oval(c, 163 + 10 * Math.sin(k), 99 + 12 * Math.cos(k), 10, 12, '#e65520')
  }
}))

function drinks(b: Shop, x: number) {
  b.block(x, 1.011, -0.547, 0.856, 1.98, 0.336, 0xf6f7f2)
  b.block(x, 1.117, -0.364, 0.785, 1.7, 0.032, iron)
  for (const s of [-1, 1]) b.block(x + s * 0.411, 1.011, -0.22, 0.034, 1.98, 0.32, silver, steel)
  b.block(x, 0.146, -0.22, 0.788, 0.25, 0.32, 0xf6f7f2)
  b.block(x, 1.981, -0.22, 0.788, 0.04, 0.32, paper, glow)
  const labels = ['お茶', '水', '珈琲'].map(s => plaque(s, '', '#fffbe6', '#224033', 64, 42))
  for (let row = 0; row < 5; row++) {
    const y = 0.31 + row * 0.327
    b.block(x, y, -0.223, 0.784, 0.031, 0.277, silver, steel)
    b.block(x, y - 0.017, -0.12, 0.773, 0.008, 0.038, 0xb2faff, glow)
    for (let j = 0; j < 7; j++) {
      const u = x + (j - 3) * 0.105, idx = (row + Math.floor(j / 4)) % 3
      b.block(u, y + 0.13, -0.198, 0.091, 0.229, 0.091, [0x88af42, 0x8dc7e4, 0x815241][idx], glaze, 0, 0, 0, tin)
      b.block(u, y + 0.263, -0.198, 0.054, 0.036, 0.054, paper)
      b.stamp(labels[idx], u, y + 0.135, -0.151, 0.078, 0.052)
    }
  }
  b.block(x, 1.117, -0.064, 0.779, 1.7, 0.01, 0xc5e6f5, windowGlass)
}

function bento(b: Shop, width: number, depth: number) {
  const platform = depth < 2, span = width - (platform ? 1.86 : 1.08), center = (span - width) / 2 + 0.025
  const count = Math.floor(span / 0.327), slot = span / count, till = center + span / 2 + 0.458
  counter(b, center, span, 0.402, iron)
  glassCase(b, center, span, 0.402, 1.101, iron)
  counter(b, till, 0.906, 1.101, iron)
  terminal(b, till - 0.099, 1.101, -0.41, payment)
  if (platform) drinks(b, width / 2 - 0.458)
  const pitch = 0.74
  for (let row = 0; row < 2; row++) {
    const y = 0.409 + row * 0.35
    b.block(center, y, -0.382, span, 0.026, 0.547, 0x553723, wood)
    b.block(center, y - 0.015, -0.162, span, 0.008, 0.021, paper, glow)
    for (let j = 0; j < count; j++) {
      const x = center + (j - (count - 1) / 2) * slot, idx = (j + row * 3) % meals.length
      b.block(x, y + 0.104, -0.263, 0.284, 0.055, 0.21, 0x302123, glaze, 0, pitch)
      b.stamp(inserts[idx], x, y + 0.127, -0.242, 0.272, 0.194, 0, pitch - side)
      b.stamp(mealTickets[idx], x, y + 0.026, -0.091, 0.238, 0.058)
      for (let k = 0; k <= (j + row) % 3; k++) {
        b.block(x, y + 0.046 + 0.066 * k, -0.524, 0.286, 0.063, 0.22, sleeves[idx])
        b.block(x, y + 0.046 + 0.066 * k, -0.524, 0.078, 0.065, 0.224, paper)
      }
    }
  }
  for (let k = 0; k < 3; k++) {
    const x = (k - 1) * width * 0.31
    b.block(x, 1.131, -depth + 0.24, width * 0.303, 2.211, 0.368, silver, steel)
    b.block(x, 1.442, -depth + 0.43, width * 0.292, 1.31, 0.026, 0xefece5)
    b.block(x + width * 0.119, 1.43, -depth + 0.461, 0.032, 0.49, 0.036, iron, steel)
    b.stamp(inserts[k], x, 1.676, -depth + 0.448, 0.462, 0.328)
    b.stamp(mealTickets[k], x, 1.462, -depth + 0.448, 0.46, 0.099)
  }
}

// Backlit close-ups below Edoya's work window and fruit display.
function mochiPanel(flavour: number) {
  return print(328, 156, (c, w, h) => {
    const rng = random(103)
    c.fillStyle = ['#291d18', '#422834', '#a32731'][flavour]
    c.fillRect(0, 0, w, h)
    for (const [x, y, r] of [[44, 52, 64], [281, 83, 71], [153, 93, 87]]) {
      oval(c, x, y + 12, r, r * 0.77, '#34161177')
      oval(c, x, y, r, r * 0.79, flavour ? '#ffefd9' : '#743417', -0.2)
      if (!flavour) {
        oval(c, x - 9, y - 24, r * 0.85, r * 0.5, '#d09648', -0.2)
        for (let k = 0; k < 450; k++) {
          const a = k * 2.4, radius = Math.sqrt(rng()) * r
          c.fillStyle = k % 3 ? '#ffe29f' : '#ba6420'
          c.fillRect(x - 6 + Math.cos(a) * radius, y - 22 + 0.57 * Math.sin(a) * radius, 2, 2)
        }
      } else if (flavour === 1) {
        for (let k = 0; k < 10; k++) {
          const a = k * pi / 5
          oval(c, x + r * 0.33 * Math.sin(a), y + r * 0.33 * Math.cos(a), r * 0.25, r * 0.113,
            k % 2 ? '#ffa01c' : '#ffbd27', side - a)
        }
      } else {
        oval(c, x, y, r * 0.45, r * 0.61, '#ec2427', 0.25)
        oval(c, x - 5, y + 4, r * 0.32, r * 0.51, '#ff8a61', 0.25)
        for (let k = 0; k < 18; k++) oval(c, x + Math.sin(k) * r * 0.4, y + Math.cos(k) * r * 0.5, 1, 2, '#ffec93')
      }
    }
  })
}

function warabi(b: Shop, width: number, depth: number) {
  const span = (width - 0.08) / 3, prep = -span
  counter(b, 0, width - 0.045, 0.918, 0x2e2220)
  for (let i = 0; i < 3; i++) b.stamp(mochiPanel(i), (i - 1) * span, 0.503, -0.084, span - 0.058, 0.66)
  glassCase(b, prep, span, 0.919, 1.966, iron)
  b.block(prep, 1.977, -0.12, span, 0.199, 0.083, iron)
  b.stamp(plaque('姫路名物   本わらび餅', '', '', '#f8e9cb', 434, 56), prep, 1.978, -0.073, 1.29, 0.166)
  b.block(prep, 0.949, -0.392, span - 0.11, 0.06, 0.501, silver, steel)
  b.block(prep, 0.981, -0.392, span - 0.15, 0.012, 0.457, 0xe8b252)
  const rng = random(526)
  for (let j = 0; j < 18; j++) {
    const x = prep + (j % 6 - 2.5) * 0.153 - 0.114, z = -0.25 - Math.floor(j / 6) * 0.139
    b.block(x, 1.017, z, 0.147, 0.083, 0.136, 0x965421, glaze, rng(), 0, 0, sweet)
    b.block(x, 1.047, z, 0.128, 0.049, 0.133, 0xeab961, solid, rng(), 0, 0, sweet)
  }
  for (const s of [-1, 1]) b.pipe(prep + 0.504 + s * 0.047, 0.998, -0.241, prep + 0.52, 1.092, -0.591, 0.021, silver, steel)

  const names = ['みかん大福', '元祖ぷりん大福', 'いちご大福', '本わらび餅']
  for (let j = 0; j < names.length; j++) {
    const x = span * (j / 2 - 0.25), tone = [0xf9951a, 0xe9a635, 0xd82f39, 0xd09838][j]
    b.block(x, 0.948, -0.38, 0.669, 0.056, 0.526, 0x692420, glaze)
    b.stamp(ticket(names[j]), x, 0.939, -0.043, 0.304, 0.077)
    for (let k = 0; k < 12; k++) {
      const u = x + (k % 4 - 1.5) * 0.158, z = -0.218 - Math.floor(k / 4) * 0.159
      b.block(u, 0.982, z, 0.15, 0.012, 0.152, k % 2 ? 0xf1d9c4 : paper)
      b.block(u, 1.031, z, 0.144, 0.12, 0.141, j === 3 ? tone : 0xfff4dd, solid, 0, 0, 0, sweet)
      if (k === 1 || k === 2) b.block(u, 1.029, z + 0.064, 0.088, 0.083, 0.029, tone, glaze, 0, 0, 0, sweet)
    }
    b.block(x, 1.051, -0.38, 0.658, 0.149, 0.507, 0xfbe1d3, windowGlass)
  }
  b.block(0, 0.484, -depth + 0.39, width - 0.11, 0.922, 0.64, oak, wood)
  terminal(b, 1.37, 0.946, -depth + 0.49, payment)
  for (const y of [1.105, 1.538]) {
    b.block(0.029, y, -depth + 0.231, 1.83, 0.04, 0.363, 0x834928, wood)
    for (let k = 0; k < 6; k++) {
      const x = (k - 2.5) * 0.286
      b.block(x, y + 0.121, -depth + 0.217, 0.264, 0.202, 0.296, k % 2 ? 0xf5cd86 : paper)
      b.block(x, y + 0.121, -depth + 0.217, 0.037, 0.204, 0.302, 0xa72f30)
    }
  }
}

const noodles = ['鶏天うどん', 'かき揚げそば', 'きつねうどん', '肉そば', '月見うどん', 'わかめそば']
const rollMenu = print(302, 644, (c, w, h) => {
  c.fillStyle = '#fff8e9'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#b53015'
  c.fillRect(0, 0, w, 90)
  c.fillRect(0, h - 24, w, 24)
  label(c, 'うどん・そば', 151, 45, 39, '#fff5e0', 700, 'center')
  const rng = random(947)
  noodles.forEach((name, i) => {
    const x = 79 + i % 2 * 144, y = 163 + Math.floor(i / 2) * 164
    oval(c, x, y + 10, 63, 55, '#29201b')
    oval(c, x, y, 59, 51, '#a45720')
    for (let j = -3; j <= 3; j++) {
      c.strokeStyle = i % 2 ? '#d3a06c' : '#ffeebd'
      c.lineWidth = i % 2 ? 3 : 6
      c.beginPath()
      c.moveTo(x - 45, y + 8 * j)
      c.bezierCurveTo(x - 21, y + 44 + j * 5, x + 28, y - 37 + j * 9, x + 44, y + 7 * j)
      c.stroke()
    }
    if (i === 4) {
      oval(c, x - 6, y - 8, 33, 27, '#fffbe4')
      oval(c, x - 6, y - 8, 17, 16, '#ffad28')
    } else if (i === 2) {
      c.fillStyle = '#ce7b29'
      c.fillRect(x - 35, y - 31, 68, 56)
    } else {
      for (let k = 0; k < 17; k++) {
        const fill = i === 5 ? '#305729' : i === 3 ? '#903c1d' : (k % 2 ? '#fbad3e' : '#d77821')
        oval(c, x + 65 * rng() - 34, y + 46 * rng() - 29, i === 1 ? 17 : 10, 9, fill, k)
      }
    }
    for (let k = 0; k < 16; k++) oval(c, x + 10 + 21 * rng(), y + 5 + 19 * rng(), 6, 3, k % 2 ? '#6ca532' : '#265427', k)
    label(c, name, x, y + 88, 21, '#41221b', 700, 'center', 133)
  })
})

const order = print(328, 224, (c, w, h) => {
  c.fillStyle = '#dfedfa'
  c.fillRect(0, 0, w, h)
  label(c, 'うどん    そば    定食', 14, 24, 21, '#294262')
  noodles.forEach((s, i) => {
    const x = 11 + i % 3 * 102, y = 44 + Math.floor(i / 3) * 74
    c.fillStyle = i % 3 ? '#fbd765' : '#d83619'
    c.fillRect(x, y, 97, 69)
    label(c, s, x + 48, y + 34, 19, i % 3 ? '#3a2518' : '#fffaea', 700, 'center', 88)
  })
  label(c, '食券', 284, 206, 18, '#224675')
})

function menya(b: Shop, width: number, depth: number) {
  const door = plaque('自動', '', '#edf3f5', '#385462', 82, 51)
  const udon = plaque('讃岐うどん  五割そば', '', '#fffbf4', '#402924', 332, 77)
  const edge = width / 2 - 0.025
  for (const s of [-1, 1]) {
    const x = s * 1.78, wing = s * (edge + 2.31) / 2
    b.block(wing, 1.169, -0.46, edge - 2.31, 2.294, 0.646, 0xe7dbca)
    b.block(wing, 0.097, -0.125, edge - 2.31, 0.15, 0.032, iron)
    b.block(x, 1.169, -0.763, 1.064, 2.294, 0.109, 0xf0e4d7)
    b.block(s * 1.247, 1.169, -0.476, 0.068, 2.294, 0.678, 0xb09770, steel)
    b.stamp(rollMenu, wing, 1.108, -0.117, 0.877, 1.858)
    for (const y of [0.182, 2.033]) b.block(wing, y, -0.111, 0.956, 0.027, 0.034, iron, steel)

    b.block(x, 0.582, -0.41, 0.851, 1.119, 0.531, 0xe5e8ed, glaze)
    b.block(x, 1.378, -0.449, 0.851, 0.475, 0.445, 0xe5e8ed, glaze)
    b.block(x, 1.36, -0.196, 0.851, 0.507, 0.147, 0xe5e8ed, glaze, 0, -0.268)
    b.block(x, 0.073, -0.396, 0.861, 0.1, 0.554, iron, steel)
    b.block(x, 1.38, -0.144, 0.729, 0.494, 0.074, iron, steel, 0, -0.268)
    b.stamp(order, x, 1.392, -0.102, 0.683, 0.458, 0, -0.268)
    b.block(x, 0.89, -0.137, 0.726, 0.461, 0.098, silver, steel)
    b.block(x - 0.211, 1.017, -0.073, 0.182, 0.134, 0.068, iron)
    b.block(x - 0.211, 1.017, -0.035, 0.116, 0.079, 0.01, 0x3fb1d6, glow)
    b.block(x + 0.218, 1.007, -0.073, 0.181, 0.183, 0.073, iron)
    b.block(x + 0.218, 1.008, -0.034, 0.131, 0.013, 0.009, 0x5da3fa, glow)
    for (const u of [-0.203, 0.083]) b.block(x + u, 0.781, -0.077, 0.208, 0.121, 0.031, iron)
    b.block(x, 1.777, -0.657, 0.887, 0.25, 0.093, iron, steel)
    b.stamp(udon, x, 1.777, -0.605, 0.861, 0.204)
    b.block(s * 0.603, 1.089, -0.686, 1.197, 2.13, 0.022, 0xdaede4, windowGlass)
    b.block(s * 0.282, 1.078, -0.652, 0.034, 0.354, 0.045, silver, steel)
    b.stamp(door, s * 0.465, 1.135, -0.661, 0.138, 0.078)
  }
  b.block(0, 0.033, -0.379, 2.29, 0.021, 0.631, 0x312f32)
  const emblem = print(126, 126, c => {
    oval(c, 63, 63, 60, 60, '#2b211e')
    c.fillStyle = '#fffaea'
    for (let k = 0; k < 6; k++) c.fillRect(40 + 8 * k, 51, 5, 39)
    for (const y of [37, 45]) c.fillRect(19, y, 87, 4)
  })
  b.block(0, 2.289, -0.191, 4.532, 0.043, 0.044, 0x8f5d37, wood)
  for (let i = -2; i <= 2; i++) {
    const mark = Math.abs(i) === 2 ? emblem : plaque(['うどん', '麺家', 'そば'][i + 1], '', '', '#2a211c', 196, 98)
    b.block(i * 0.889, 2.105, -0.174, 0.87, 0.363, 0.014, 0xfff7eb)
    b.stamp(mark, i * 0.889, 2.092, -0.161, Math.abs(i) === 2 ? 0.266 : 0.561, 0.263)
  }

  const pass = b.at({ x: 0, z: -depth + 2.028, yaw: 0 })
  counter(pass, 0, width - 1.82, 1.014, oak)
  glassCase(pass, -0.476, 1.052, 1.019, 1.512, silver)
  pass.block(-0.476, 1.074, -0.379, 0.978, 0.108, 0.441, silver, steel)
  pass.block(-0.476, 1.504, -0.368, 1.058, 0.092, 0.569, silver, steel)
  for (let k = 0; k < 22; k++) {
    const x = -0.942 + k * 0.044
    pass.block(x, 1.504, -0.079, 0.023, 0.056, 0.015, iron)
    pass.block(x, 1.147 + k % 3 * 0.016, -0.217 - k % 3 * 0.109, 0.111, 0.118, 0.116,
      k % 2 ? 0xf4b25a : 0xc07430, solid, k, 0, k, sweet)
  }
  pass.stamp(plaque('お渡し口', '', '#433328', '#fff6dd', 237, 55), 0.588, 0.897, -0.083, 0.632, 0.142)
  for (let k = 0; k < 5; k++) pass.block(0.572, 1.026 + k * 0.021, -0.342, 0.472, 0.019, 0.379, 0x5b3527)
  b.block(0, 1.102, -depth + 0.223, width - 0.312, 2.144, 0.31, silver, steel)
  for (const y of [1.218, 1.591]) {
    b.block(0, y, -depth + 0.512, 3.34, 0.038, 0.339, iron, steel)
    for (let k = -4; k <= 4; k++)
      b.block(k * 0.352, y + 0.093, -depth + 0.523, 0.235, 0.15, 0.235, k % 3 ? iron : paper, glaze, 0, 0, 0, tin)
  }
}

const pastries = ['ポテトアップルパイ', 'スイートポテト', '大学いも']
function pastryBoard(index: number) {
  return print(350, 198, (c, w, h) => {
    c.fillStyle = ['#c02c36', '#532834', '#cd591f'][index]
    c.fillRect(0, 0, w, h)
    label(c, pastries[index], w / 2, 29, 31, '#fff4e0', 700, 'center', w - 26)
    oval(c, 176, 138, 136, 55, '#38191155')
    oval(c, 175, 125, 133, 55, '#fff6dd')
    if (index === 0) {
      oval(c, 175, 123, 113, 54, '#a2421a')
      oval(c, 175, 109, 113, 51, '#ed9e33')
      for (let k = -3; k <= 3; k++)
        oval(c, 175 + k * 29, 106, 12, 46 - k * k * 2, '#ffda83', k * 0.148)
    } else if (index === 1) {
      for (let j = 0; j < 4; j++) {
        const x = 91 + j * 54, y = 128 - j % 2 * 25
        oval(c, x, y, 30, 48, '#85252f', 0.51)
        oval(c, x, y - 8, 27, 42, '#f9ad31', 0.51)
        oval(c, x, y - 13, 22, 33, '#ffe35e', 0.51)
        for (let k = -2; k <= 2; k++) oval(c, x + k * 5, y - 12, 1.6, 4, '#63331b', k)
      }
    } else {
      const rng = random(81)
      for (let k = 0; k < 29; k++) {
        const x = 87 + rng() * 174, y = 83 + rng() * 65
        oval(c, x, y + 3, 27, 11, '#a6371b', k)
        oval(c, x, y, 26, 10, k % 2 ? '#ea8a21' : '#ffbd3e', k)
        oval(c, x, y - 3, 12, 2, '#fff0b4', k)
      }
    }
  })
}

function pie(b: Shop, x: number, y: number, z: number) {
  b.block(x, y + 0.036, z, 0.239, 0.072, 0.239, 0xb35124, solid, 0, 0, 0, tin)
  for (let j = -2; j <= 2; j++) {
    b.block(x + j * 0.043, y + 0.073, z, 0.054, 0.046, 0.224 - j * j * 0.019,
      j % 2 ? 0xf6af3e : 0xffc758, glaze, -j * 0.115, 0, 0, sweet)
  }
}

function potato(b: Shop, width: number, depth: number) {
  const span = width - 1.857, prep = -width / 2 + 0.51, till = width / 2 - 0.443
  counter(b, prep, 0.972, 0.925, 0xf6efe4)
  counter(b, till, 0.844, 0.925, 0xf6efe4)
  terminal(b, till - 0.108, 0.925, -0.348, payment)
  glassCase(b, prep, 0.967, 0.925, 1.281, silver)
  b.block(prep, 0.948, -0.387, 0.866, 0.044, 0.54, silver, steel)
  for (const z of [-0.262, -0.526]) for (let k = -1; k <= 1; k++) pie(b, prep + k * 0.269, 0.97, z)
  const center = 0.065
  counter(b, center, span, 0.548, 0xf6efe4)
  glassCase(b, center, span, 0.548, 1.281, silver)
  b.block(center, 0.916, -0.386, span, 0.027, 0.557, silver, steel)
  b.block(center, 0.899, -0.145, span, 0.009, 0.024, paper, glow)
  b.block(0, 0.103, -0.131, width - 0.12, 0.147, 0.062, 0xce1738)
  const dots = print(420, 68, c => {
    for (let k = 0; k < 27; k++) oval(c, k * 16, 33 + Math.sin(k * pi / 13) * 21, 4, 4, '#d11a3b')
  })
  for (let j = -1; j <= 1; j++) b.stamp(dots, j * 1.48, 0.329, -0.078, 1.48, 0.239)
  for (let i = 0; i < 3; i++) {
    const x = center + (i - 1) * span / 3, tag = ticket(pastries[i])
    b.block(x, 0.942, -0.391, 0.83, 0.025, 0.492, iron)
    b.stamp(tag, x, 0.926, -0.105, 0.324, 0.079)
    for (let j = -1; j <= 1; j++) {
      const u = x + j * 0.261
      b.block(u, 0.679, -0.354, 0.245, 0.259, 0.314, [0xe45651, 0xffba4e, 0x883542][i])
      b.block(u, 0.679, -0.354, 0.046, 0.262, 0.317, paper)
      b.stamp(tag, u, 0.681, -0.192, 0.225, 0.057)
      if (!i) pie(b, u, 0.954, -0.313)
    }
    if (i === 1) for (let j = 0; j < 10; j++) {
      const u = x + (j % 5 - 2) * 0.156, z = j < 5 ? -0.26 : -0.477
      b.block(u, 0.998, z, 0.126, 0.088, 0.204, 0x873436, solid, 0.12, 0, 0, sweet)
      b.block(u, 1.026, z, 0.111, 0.085, 0.185, 0xffc44b, glaze, 0.12, 0, 0, sweet)
      for (let k = -1; k <= 1; k++) b.block(u + k * 0.017, 1.068, z, 0.007, 0.004, 0.015, iron, solid, k)
    }
    if (i === 2) {
      const rng = random(770)
      for (let j = 0; j < 34; j++) {
        const u = x + (j % 8 - 3.5) * 0.093, z = -0.229 - Math.floor(j / 8) * 0.072
        b.block(u, 1.004, z, 0.062, 0.068, 0.129, j % 2 ? 0xe09524 : 0xf8b344, glaze, rng() * 2, 0.4, rng() - 0.5)
      }
    }
    const u = 0.341 + (i - 1) * 1.147
    b.block(u, 1.949, -0.741, 1.084, 0.634, 0.069, iron, steel)
    b.stamp(pastryBoard(i), u, 1.949, -0.701, 1.041, 0.591)
  }
  for (let k = 0; k < 8; k++) b.block(0.341, 1.645 + k * 0.09, -0.798, 3.601, 0.042, 0.047, oak, wood)
  b.block(0, 0.484, -depth + 0.419, width - 0.09, 0.924, 0.746, silver, steel)
  for (let i = 0; i < 2; i++) {
    const y = 1.204 + i * 0.513
    b.block(0.891, y, -depth + 0.418, 1.195, 0.509, 0.702, silver, steel)
    b.block(0.823, y, -depth + 0.775, 0.941, 0.371, 0.034, iron, glaze)
    b.block(0.823, y + 0.175, -depth + 0.829, 0.961, 0.046, 0.093, silver, steel)
    b.block(1.385, y, -depth + 0.786, 0.088, 0.043, 0.028, 0xee4826, glow)
  }
}

export function midoCase(b: Shop, kind: 'bento' | 'warabi' | 'menya' | 'potato', width: number, depth: number): void {
  const displays = { bento, warabi, menya, potato }
  displays[kind](b, width, depth)
}
