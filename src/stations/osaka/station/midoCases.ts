import * as T from 'three'
import { glow, label, random, solid, steel } from '../../../core/art.ts'
import { menyaInset, menyaStanding, menyaRow, menyaTicketU } from './menyaLayout.ts'
import { midoNoodles } from './eastCourtLayout.ts'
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

function bentoDisplay(b: Shop, center: number, span: number, bottom: number, rows: number, step: number) {
  const count = Math.floor(span / 0.327),
    slot = span / count
  counter(b, center, span, bottom, iron)
  glassCase(b, center, span, bottom, bottom + rows * step - 0.001, iron)
  const pitch = 0.74
  for (let row = 0; row < rows; row++) {
    const y = bottom + 0.007 + row * step
    b.block(center, y, -0.382, span, 0.026, 0.547, 0x553723, wood)
    b.block(center, y - 0.015, -0.162, span, 0.008, 0.021, paper, glow)
    for (let j = 0; j < count; j++) {
      const x = center + (j - (count - 1) / 2) * slot,
        idx = (j + row * 3) % meals.length
      b.block(x, y + 0.104, -0.263, 0.284, 0.055, 0.21, 0x302123, glaze, 0, pitch)
      b.stamp(inserts[idx], x, y + 0.127, -0.242, 0.272, 0.194, 0, pitch - side)
      b.stamp(mealTickets[idx], x, y + 0.026, -0.091, 0.238, 0.058)
      for (let k = 0; k <= (j + row) % 3; k++) {
        b.block(x, y + 0.046 + 0.066 * k, -0.524, 0.286, 0.063, 0.22, sleeves[idx])
        b.block(x, y + 0.046 + 0.066 * k, -0.524, 0.078, 0.065, 0.224, paper)
      }
    }
  }
}

function bento(b: Shop, width: number, depth: number) {
  // In shallow rectangular cases the cooler shares the front counter.
  const shallow = depth < 2
  const span = width - (shallow ? 1.86 : 1.08),
    center = (span - width) / 2 + 0.025,
    till = center + span / 2 + 0.458
  bentoDisplay(b, center, span, 0.402, 2, 0.35)
  counter(b, till, 0.906, 1.101, iron)
  terminal(b, till - 0.099, 1.101, -0.41, payment)
  if (shallow) drinks(b, width / 2 - 0.458)
  for (let k = 0; k < 3; k++) {
    const x = (k - 1) * width * 0.31
    b.block(x, 1.131, -depth + 0.24, width * 0.303, 2.211, 0.368, silver, steel)
    b.block(x, 1.442, -depth + 0.43, width * 0.292, 1.31, 0.026, 0xefece5)
    b.block(x + width * 0.119, 1.43, -depth + 0.461, 0.032, 0.49, 0.036, iron, steel)
    b.stamp(inserts[k], x, 1.676, -depth + 0.448, 0.462, 0.328)
    b.stamp(mealTickets[k], x, 1.462, -depth + 0.448, 0.46, 0.099)
  }
}

// Platform 11 has a projecting corner with a separate, angled eastern
// window. Leave the service hatch uncovered above the payment terminal.
function platformBento(b: Shop, width: number, depth: number) {
  const w = width / 2 - 0.059,
    cream = 0xf2eee0
  bentoDisplay(b, -w / 2 - 0.021, w - 0.063, 0.302, 3, 0.314)
  b.block(0, 1.16, -0.078, 0.079, 2.297, 0.118, cream, steel)
  b.block(-w / 2, 2.21, -0.126, w, 0.184, 0.133, silver, steel)
  b.block(-w / 2, 2.096, -0.147, w - 0.07, 0.026, 0.092, 0xfff6de, glow)
  b.block(-w / 2, 1.684, -0.096, w - 0.134, 0.839, 0.023, 0xd6e5e4, windowGlass)
  const right = b.at({ x: 0.043, z: -0.036, yaw: 0.354 })
  const span = w - 0.667
  counter(right, 0.338, 0.649, 1.071, iron)
  terminal(right, 0.316, 1.071, -0.224, payment)
  bentoDisplay(right, 0.667 + span / 2, span, 0.319, 3, 0.306)
  right.block(w / 2, 2.21, -0.124, w - 0.061, 0.184, 0.137, silver, steel)
  right.block(w / 2, 2.098, -0.157, w - 0.111, 0.026, 0.084, 0xfff9e7, glow)
  right.block(0.667 + span / 2, 1.687, -0.113, span, 0.823, 0.024, 0xd3e8ec, windowGlass)
  for (const u of [0.668, w - 0.018]) right.block(u, 1.654, -0.114, 0.039, 0.913, 0.072, silver, steel)
  b.block(width / 2 - 0.112, 1.145, -0.417, 0.024, 2.216, 0.733, 0xcbdee3, windowGlass)
  b.block(width / 2 - 0.133, 1.117, -0.762, 0.071, 2.174, 0.056, cream, steel)
  b.block(0, 1.263, -depth + 0.047, width - 0.182, 2.084, 0.047, silver, steel)
  drinks(b.at({ x: 0, z: -depth + 0.799, yaw: 0 }), -1.455)
  for (let k = -1; k <= 2; k++) {
    const x = k * 0.674
    b.block(x, 1.155, -depth + 0.107, 0.646, 1.907, 0.058, cream)
    b.block(x + 0.249, 1.26, -depth + 0.163, 0.029, 0.42, 0.041, silver, steel)
    b.stamp(inserts[k + 2], x, 1.664, -depth + 0.142, 0.388, 0.286)
    b.stamp(mealTickets[k + 2], x, 1.453, -depth + 0.144, 0.404, 0.102)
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

const noodles = [
  '鶏天うどん',
  'かき揚げそば',
  '麺家定食',
  'きつねうどん',
  '肉そば',
  '月見うどん',
]

const rollMenu = print(302, 644, (c, w, h) => {
  c.fillStyle = '#fffaf0'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#2d211b'
  c.fillRect(0, 0, w, 92)
  c.fillStyle = '#b8321b'
  c.fillRect(0, 92, w, 8)
  c.fillRect(0, h - 22, w, 22)
  label(c, 'おすすめメニュー', 151, 34, 24, '#f5d7a1', 680, 'center')
  label(c, 'うどん・そば', 151, 68, 34, '#fff9ee', 780, 'center')
  const rng = random(947)
  noodles.forEach((name, i) => {
    const x = 79 + (i % 2) * 144,
      y = 172 + Math.floor(i / 2) * 160
    oval(c, x, y + 9, 58, 50, '#29201b')
    oval(c, x, y, 54, 46, '#9e5621')
    for (let j = -3; j <= 3; j++) {
      c.strokeStyle = i % 2 ? '#d3a06c' : '#ffeebd'
      c.lineWidth = i % 2 ? 3 : 6
      c.beginPath()
      c.moveTo(x - 41, y + 7 * j)
      c.bezierCurveTo(x - 19, y + 40 + j * 5, x + 26, y - 33 + j * 8, x + 40, y + 6 * j)
      c.stroke()
    }
    if (i === 5) {
      oval(c, x - 5, y - 7, 30, 24, '#fffbe4')
      oval(c, x - 5, y - 7, 15, 14, '#ffad28')
    } else if (i === 3) {
      c.fillStyle = '#ce7b29'
      c.fillRect(x - 32, y - 28, 62, 50)
    } else {
      for (let k = 0; k < 17; k++) {
        const fill = i === 4 ? '#8a3a1d' : k % 2 ? '#fbad3e' : '#d77821'
        oval(c, x + 58 * rng() - 30, y + 42 * rng() - 26, i === 1 ? 15 : 10, 8, fill, k)
      }
    }
    for (let k = 0; k < 14; k++)
      oval(c, x + 9 + 18 * rng(), y + 4 + 16 * rng(), 5, 3, k % 2 ? '#6ca532' : '#265427', k)
    label(c, name, x, y + 74, 19, '#381e17', 740, 'center', 132)
  })
})

const order = print(328, 224, (c, w, h) => {
  c.fillStyle = '#f5f8fc'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#234a78'
  c.fillRect(0, 0, w, 34)
  label(c, 'うどん    そば    定食', 164, 17, 18, '#ffffff', 700, 'center', 308)
  noodles.forEach((s, i) => {
    const x = 11 + (i % 3) * 102,
      y = 44 + Math.floor(i / 3) * 72
    c.fillStyle = i < 3 ? '#c83a1d' : '#f7d56a'
    c.beginPath()
    c.roundRect(x, y, 96, 64, 6)
    c.fill()
    label(c, s, x + 48, y + 32, 16, i < 3 ? '#fffbf0' : '#352218', 740, 'center', 88)
  })
  c.fillStyle = '#1b6f9c'
  c.fillRect(11, 192, 146, 24)
  label(c, 'ICOCA / 交通系IC', 84, 204, 13, '#ffffff', 700, 'center', 136)
  label(c, '食券', 284, 204, 18, '#224675', 740, 'center')
})

const waterSign = plaque('お冷や', 'WATER', '#204f75', '#f2f9ff', 148, 64)
const returnSign = plaque('返却口', 'RETURN', '#433328', '#fff6dd', 180, 52)
const ticketHeader = plaque('食券をお求めください', '', '#2c221d', '#fff7e6', 280, 62)

const hinoki = 0xdec299, paleOak = 0xd3af80, creamPlaster = 0xf4ecde, whiteGloss = 0xf3f6f8

// The public store has its machines inside on the right. The sample
// display beside its curtain is not the entrance to the other (paid) shop.
function eastNoodleInterior(b: Shop, width:number, depth:number) {
  const {door,kitchen,tickets,counters,bags}=midoNoodles
  b.block(0,0.032,-depth/2,width-0.408,0.017,depth-0.068,0xb8a78c)
  for (const [u0,u1] of [[-width/2+0.202,door.left],[door.right,width/2-0.202]]) {
    const end = u0>0
    b.block((u0+u1)/2,1.168,-0.231,u1-u0,2.284,0.059,0x3b2824,wood)
    const panel = end ? 2.865 : -2.154
    const outside = end ? u1 : u0
    b.block((panel+outside)/2,1.169,-0.128,Math.abs(outside-panel),2.287,0.162,0xe7ded0)
    b.block(end?1.921:-1.567,2.011,-0.101,end?1.858:1.139,0.585,0.153,iron)
    b.block((u0+u1)/2,0.106,-0.026,u1-u0,0.129,0.026,iron,steel)
    b.block(end?u0:u1,1.176,-0.133,0.069,2.271,0.214,0x1e1b19,steel)
  }
  b.stamp(rollMenu,-1.592,1.18,-0.021,0.963,2.063)
  b.stamp(plaque('うどん・そば','UDON / SOBA','#4b2925','#fff3dc',286,96),-3.372,1.348,-0.021,1.862,0.592)
  b.stamp(plaque('鶏天うどん','UDON','#fff4de','#442a20',276,96),1.915,1.94,-0.027,1.606,0.608)
  b.stamp(plaque('麺家','大阪みどう店','#312120','#f5dfbf',216,96),3.529,1.239,-0.029,1.219,0.608)
  b.block(1.908,0.494,-0.133,1.826,0.915,0.19,iron)
  b.block(1.908,1.308,-0.049,1.804,0.707,0.015,0xc9e2f2,windowGlass)
  for (const y of [0.945,1.328,1.691]) {
    b.block(1.91,y,-0.11,1.807,0.032,0.195,oak,wood)
    b.block(1.91,y-0.024,-0.072,1.79,0.021,0.026,0xffedb8,glow)
  }
  for(let k=0;k<3;k++) {
    const u=1.386+k*0.524
    b.stamp(ticket(noodles[k]),u,0.751,-0.026,0.48,0.141)
    for (const y of [1.023,1.405]) {
      b.block(u,y,-0.134,0.315,0.137,0.172,k===1?iron:paper,glaze,0,0,0,tin)
      b.oval(u,y+0.083,-0.14,0.279,0.092,0.152,0xebc06f)
      b.oval(u+0.054,y+0.133,-0.13,0.122,0.07,0.107,0xf8db83)
    }
  }
  for(const s of [-1,1]) {
    const x=s*(width/2-0.231)
    b.block(x,0.603,-depth/2,0.049,1.122,depth-0.428,0x8e5d3e,wood)
    b.block(x-s*0.014,1.168,-depth/2,0.068,0.041,depth-0.428,silver,steel)
    for (const z of [-1.47,-3.582]) {
      b.block(x,1.757,z,0.047,1.034,0.59,iron)
      b.stamp(rollMenu,x-s*0.029,1.757,z,0.468,0.995,-s*side)
    }
  }
  for (let i=-1;i<=1;i++) {
    b.block(i*0.64,2.182,-0.108,0.615,0.245,0.014,0x59222e)
    b.stamp(plaque(['うどん','麺家','そば'][i+1],'','','#fff4d8',192,82),i*0.64,2.18,-0.091,0.492,0.192)
  }
  for(const t of tickets) {
    const m=b.at(t)
    m.block(0,0.984,0,t.w,1.92,t.d-0.111,0x36302f,steel)
    m.block(0,1.368,0.191,0.82,0.64,0.047,whiteGloss)
    m.stamp(order,0,1.368,0.222,0.774,0.525)
    m.stamp(ticketHeader,0,1.806,0.191,0.809,0.171)
    for(const y of [0.827,0.565]) m.block(0.024,y,0.204,0.364,0.054,0.056,silver,steel)
    m.block(-0.259,0.926,0.201,0.18,0.118,0.034,0x43aaba,glow)
  }
  const luggage=b.at(bags)
  for(const y of [0.206,0.798,1.393]) luggage.block(0,y,0,bags.w,0.049,bags.d,hinoki,wood)
  for(const s of [-1,1]) luggage.block(s*0.519,0.733,0,0.054,1.341,bags.d,iron,steel)
  luggage.stamp(plaque('荷物置き','LUGGAGE','#30281f','#fff9e8',168,48),0,1.279,0.018,0.705,0.178)
  for(const [i,f] of counters.entries()) {
    const a=b.at(f)
    a.block(0,1.017,0,f.w,0.058,f.d,paleOak,wood)
    a.block(0,0.508,0,f.w-0.087,0.959,0.099,0x4a392f,wood)
    a.block(0,0.28,0,f.w-0.099,0.045,f.d-0.05,hinoki)
    a.pipe(-f.w/2+0.021,0.18,0.16,f.w/2-0.021,0.18,0.16,0.027,silver,steel)
    const n=Math.max(1,Math.round(f.w/0.733))
    for(let j=0;j<n;j++){
      const x=f.w*((j+0.5)/n-0.5)
      a.block(x,1.104,-0.023,0.185,0.109,0.093,iron)
      a.round(x+0.148,1.12,-0.024,0.056,0.141,0xad3a28,glaze)
      a.block(x,1.234,-0.017,0.218,0.035,0.055,0xf9e1b4,wood)
    }
    if(i===0) a.block(0,1.205,0.005,f.w,0.319,0.014,0xd7eced,windowGlass)
  }
  const pass=b.at({...kitchen,z:kitchen.z+kitchen.d/2})
  counter(pass,0,kitchen.w,1.015,paleOak)
  const pickup = plaque('お渡し口','PICK UP','#473424','#fff7d6',207,58)
  pass.stamp(pickup,-0.538,0.788,-0.074,0.918,0.236)
  pass.stamp(returnSign,0.532,0.787,-0.076,0.91,0.261)
  for(let i=0;i<5;i++) pass.block(0.552,1.035+i*0.021,-0.355,0.518,0.018,0.415,0x4f2927)
  pass.block(0,1.125,-1.602,kitchen.w,2.176,0.209,silver,steel)
  for(let i=0;i<2;i++) {
    const y=1.37+i*0.39
    pass.block(0,y,-1.438,kitchen.w-0.094,0.04,0.241,iron)
    for(let j=0;j<6;j++) pass.block((j-2.5)*0.323,y+0.098,-1.434,0.224,0.161,0.224,paper,glaze,0,0,0,tin)
  }
  for(const [u,sign] of [[-0.53,pickup],[0.53,returnSign]] as const) {
    pass.block(u,2.15,-0.346,1.012,0.31,0.088,iron)
    pass.stamp(sign,u,2.152,-0.294,0.976,0.271)
  }
}

function paidNoodleInterior(b: Shop, width: number, depth: number) {
  const diningZ = menyaStanding.v + menyaInset
  const menus = [ticket('鶏天うどん'),ticket('そば'),ticket('うどん')]
  for (const s of [-1, 1]) {
    const x = s * (width/2 - 0.083)
    const len = depth - 2.84
    const z = -0.891 - len/2
    b.block(x,1.164,z,0.13,2.272,len,creamPlaster)
    b.block(x-s*0.113,0.477,z,0.073,0.849,len-0.018,hinoki,wood)
    b.block(x-s*0.316,0.772,z,0.497,0.053,len,paleOak,wood)
    b.block(x-s*0.269,0.699,z,0.382,0.091,len-0.018,hinoki)
    b.pipe(x-s*0.216,0.214,z-len/2+0.066,x-s*0.216,0.214,z+len/2-0.066,0.027,silver,steel)
    b.block(x-s*0.224,2.248,z,0.198,0.073,len,0xffebc4,glow)
    for(const [i,v] of menyaRow.positions.entries()){
      const cz=v+menyaInset, u=s*menyaRow.side
      const h=menyaRow.seatHeight
      b.block(u,h-0.035,cz,0.402,0.07,0.454,0x3b352a)
      b.block(u,h-0.094,cz,0.411,0.052,0.441,paleOak,wood)
      for(const a of [-1,1]) {
        b.block(u+0.161*a,0.217,cz,0.054,0.369,0.421,hinoki,wood)
        b.block(u,0.112,cz+a*0.17,0.319,0.048,0.043,paleOak,wood)
      }
      if(i%2===0) {
        const tone=[0xbc4e27,0xc38122,0x55352f][(i/2)%3]
        b.block(x-s*0.109,1.679,cz,0.056,0.918,0.482,tone)
        b.stamp(menus[(i/2)%3],x-s*0.147,1.724,cz,0.408,0.147,-s*side)
        for(let j=0;j<4;j++)b.block(x-s*0.141,1.429+j*0.035,cz,0.014,0.012,0.174,0xffebcf)
      } else {
        b.block(x-s*0.109,1.677,cz,0.068,0.887,0.537,iron)
        b.stamp(rollMenu,x-s*0.15,1.676,cz,0.493,0.856,-s*side)
        b.block(x-s*0.232,0.875,cz,0.112,0.149,0.142,iron,glaze)
        for(let j=0;j<5;j++) b.round(x-s*0.232,0.978,cz+(j-2)*0.017,0.011,0.184,hinoki)
      }
    }
    for (const v of [-5.821,-4.16,-2.563]) b.block(s*1.49,2.273,v,0.283,0.078,0.144,0xfff7d5,glow)
  }
  // Four standing places flank a short central partition. The cross-aisles
  // at the door and kitchen pass stay open.
  const {w,d}=menyaStanding
  b.block(0,0.534,diningZ,0.148,1.005,d-0.045,hinoki,wood)
  b.block(0,1.041,diningZ,w-0.016,0.056,d,paleOak,wood)
  b.block(0,1.299,diningZ,0.093,0.459,d-0.022,hinoki,wood)
  b.block(0,1.627,diningZ,0.033,0.344,d-0.055,0xe2f0f0,windowGlass)
  b.block(0,1.809,diningZ,0.071,0.037,d-0.029,paleOak,wood)
  for(const i of [-1,0,1]){
    const v=diningZ+i*(d/2-0.041)
    b.block(0,0.532,v,w-0.067,0.992,0.053,hinoki,wood)
    b.block(0,1.444,v,0.095,0.727,0.043,paleOak,wood)
  }
  for(const s of [-1,1]){
    b.block(s*(w/2-0.067),0.269,diningZ,0.024,0.042,d-0.073,silver,steel)
    b.block(s*0.197,1.154,diningZ,0.149,0.163,0.118,0x543725)
    b.round(s*0.211,1.112,diningZ+0.138,0.066,0.081,0x923626)
  }
  const wx=-1.987, wz=-depth+1.731
  b.block(wx,1.339,wz,0.46,0.634,0.438,whiteGloss,steel)
  b.block(wx,1.216,wz+0.22,0.341,0.258,0.037,iron,steel)
  b.stamp(waterSign,wx,1.511,wz+0.224,0.364,0.163)
  for(let k=0;k<5;k++)b.round(wx-0.338,1.036+k*0.049,wz+0.061,0.104,0.068,0x82b0ba,glaze)
}

function menya(b: Shop, width: number, depth: number) {
  const edge = width / 2 - 0.025

  // 2025-03-10 Renovated open walkable doorway flanked by twin glossy-white touchscreen
  // ticket machines (at x = ±1.78) and light hinoki vertical-slat wing menu lightboxes.
  // Strictly bounded inside |x| <= width/2, y in [0.02, 2.32], z in [-depth, 0].
  for (const x of menyaTicketU) {
    const s=Math.sign(x)
    const wing = (s * (edge + 2.31)) / 2
    const wingW = edge - 2.31
    b.block(wing, 1.169, -0.46, wingW, 2.294, 0.646, creamPlaster)
    b.block(wing, 0.097, -0.125, wingW, 0.15, 0.032, iron, steel)
    // Light vertical hinoki timber slats wrapping outer wing facade
    const wingSlats = Math.max(5, Math.floor((wingW - 0.14) / 0.14))
    for (let i = 0; i <= wingSlats; i++) {
      const sx = s * (2.36 + ((wingW - 0.1) * i) / wingSlats)
      b.block(sx, 1.18, -0.122, 0.05, 2.22, 0.032, i % 2 ? hinoki : paleOak, wood)
    }
    // Illuminated menu lightbox proud of the timber slats (strictly z <= -0.05)
    b.block(wing, 1.12, -0.092, 0.98, 1.92, 0.048, 0x352923, steel)
    b.block(wing, 1.12, -0.072, 0.94, 1.88, 0.016, 0xfff3d8, glow)
    b.stamp(rollMenu, wing, 1.12, -0.056, 0.89, 1.84)

    // Recessed ticket machine niche backing & light-timber doorway jamb
    b.block(x, 1.169, -0.715, 1.064, 2.294, 0.055, creamPlaster)
    b.block(s * 1.247, 1.169, -0.437, 0.068, 2.294, 0.603, paleOak, wood)

    // Modern 2025 glossy-white touchscreen ticket vending kiosk at x = ±1.78
    b.block(x, 0.582, -0.41, 0.851, 1.119, 0.531, whiteGloss, glaze)
    b.block(x, 1.378, -0.449, 0.851, 0.475, 0.445, whiteGloss, glaze)
    b.block(x, 1.36, -0.196, 0.851, 0.507, 0.147, whiteGloss, glaze, 0, -0.268)
    b.block(x, 0.073, -0.396, 0.861, 0.1, 0.554, iron, steel)
    b.block(x, 1.38, -0.144, 0.729, 0.494, 0.074, 0x25282e, steel, 0, -0.268)
    b.stamp(order, x, 1.392, -0.102, 0.683, 0.458, 0, -0.268)
    b.block(x, 0.89, -0.137, 0.726, 0.461, 0.098, 0xe8ecf0, steel)
    // ICOCA contactless pad & cash/ticket slot
    b.block(x - 0.211, 1.017, -0.073, 0.182, 0.134, 0.068, 0x22262c)
    b.block(x - 0.211, 1.017, -0.035, 0.116, 0.079, 0.01, 0x38b6e6, glow)
    b.block(x + 0.218, 1.007, -0.073, 0.181, 0.183, 0.073, 0x262a30)
    b.block(x + 0.218, 1.008, -0.034, 0.131, 0.013, 0.009, 0x5ca4f8, glow)
    for (const u of [-0.203, 0.083]) b.block(x + u, 0.781, -0.077, 0.208, 0.121, 0.031, iron)
    // Illuminated ticket-machine header box
    b.block(x, 1.78, -0.65, 0.88, 0.24, 0.09, 0x2d231e, steel)
    b.stamp(ticketHeader, x, 1.78, -0.602, 0.84, 0.2)
  }

  // Open entrance threshold mat & warm terrazzo dining floor (strictly y >= 0.022)
  b.block(0, 0.033, -0.379, 2.29, 0.021, 0.631, 0x3b3836)
  b.block(0,0.028,-depth/2,width-0.128,0.012,depth-0.06,0x826455,wood)

  // Hanging 5-panel natural-linen noren (y in [1.93, 2.30], strictly <= 2.32)
  const emblem = print(126, 126, (c) => {
    oval(c, 63, 63, 58, 58, '#b8321b')
    c.fillStyle = '#fff9ee'
    for (let k = 0; k < 6; k++) c.fillRect(40 + 8 * k, 51, 5, 39)
    for (const y of [37, 45]) c.fillRect(19, y, 87, 4)
  })
  b.block(0, 2.285, -0.19, 4.46, 0.04, 0.04, 0x9b6d41, wood)
  for (let i = -2; i <= 2; i++) {
    const mark =
      Math.abs(i) === 2 ? emblem : plaque(['うどん', '麺家', 'そば'][i + 1], '', '', '#2d201a', 196, 98)
    b.block(i * 0.87, 2.1, -0.172, 0.83, 0.34, 0.014, 0xfcf5e6)
    b.stamp(mark, i * 0.87, 2.092, -0.158, Math.abs(i) === 2 ? 0.25 : 0.54, 0.25)
  }

  paidNoodleInterior(b, width, depth)

  // Open kitchen pass (お渡し口 / 返却口), tempura display & stainless back kitchen
  const pass = b.at({ x: 0, z: -depth + 2.028, yaw: 0 })
  counter(pass, 0, width - 1.72, 1.014, paleOak)
  glassCase(pass, -0.476, 1.052, 1.019, 1.512, silver)
  pass.block(-0.476, 1.074, -0.379, 0.978, 0.108, 0.441, silver, steel)
  pass.block(-0.476, 1.504, -0.368, 1.058, 0.092, 0.569, silver, steel)
  for (let k = 0; k < 22; k++) {
    const x = -0.942 + k * 0.044
    pass.block(x, 1.504, -0.079, 0.023, 0.056, 0.015, iron)
    pass.block(
      x,
      1.147 + (k % 3) * 0.016,
      -0.217 - (k % 3) * 0.109,
      0.111,
      0.118,
      0.116,
      k % 2 ? 0xf4b25a : 0xc07430,
      solid,
      k,
      0,
      k,
      sweet,
    )
  }
  pass.stamp(plaque('お渡し口', 'PICK UP', '#433328', '#fff6dd', 237, 62), 0.588, 0.897, -0.083, 0.632, 0.16)
  pass.stamp(returnSign, 1.78, 0.897, -0.083, 0.54, 0.155)
  for (let k = 0; k < 5; k++) pass.block(0.572, 1.026 + k * 0.021, -0.342, 0.472, 0.019, 0.379, 0x5b3527)
  b.block(0, 1.102, -depth + 0.223, width - 0.312, 2.144, 0.31, silver, steel)
  for (const y of [1.218, 1.591]) {
    b.block(0, y, -depth + 0.512, 3.34, 0.038, 0.339, iron, steel)
    for (let k = -4; k <= 4; k++)
      b.block(
        k * 0.352,
        y + 0.093,
        -depth + 0.523,
        0.235,
        0.15,
        0.235,
        k % 3 ? iron : paper,
        glaze,
        0,
        0,
        0,
        tin,
      )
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

export function midoCase(
  b: Shop,
  kind: 'bento' | 'platformBento' | 'warabi' | 'menya' | 'menyaPaid' | 'potato',
  width: number,
  depth: number,
): void {
  if (kind === 'menyaPaid') return menya(b, width, depth)
  const displays = { bento, platformBento, warabi, menya: eastNoodleInterior, potato }
  displays[kind](b, width, depth)
}
