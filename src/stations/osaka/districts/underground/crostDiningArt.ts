import { TorusGeometry, type Group } from 'three'
import { glow, label, steel } from '../../../../core/art.ts'
import type { Pos, Rect } from '../../../../core/world.ts'
import { downlight, glaze, plaque, print, Shop, side, terminal, windowGlass, wood } from '../interiors/interiorArt.ts'
import { diningFurniture } from '../../station/diningFurniture.ts'
import { automaticDoor } from '../../station/publicDoor.ts'
import { crostDiners } from './crostLayout.ts'

const dark = 0x2c2622,
  brown = 0x613624,
  red = 0x973027,
  caramel = 0xb77842,
  chrome = 0xa39e91
const wheelRim = new TorusGeometry(0.5, 0.036, 4, 20)
const blackMetal = 0x282829
const pair = [-1, 1] as const
const circled = print(246, 212, (c, w, h) => {
  c.fillStyle = '#25272b'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#ffd23d'
  c.lineWidth = 17
  c.beginPath()
  c.moveTo(42, 147)
  c.bezierCurveTo(53, -3, 106, -8, 123, 133)
  c.bezierCurveTo(140, -8, 193, -3, 204, 147)
  c.stroke()
  label(c, 'McDonald’s', w / 2, h * 0.84, 29, '#ffffff', 650, 'center', 208)
})
function menuChannel(b: Shop, phase: number) {
  const w = 277,
    h = 398
  const screen = b.screen(w, h, 9, (c, index) => {
    const hot = (index + phase) % 2 === 0
    if (!hot) {
      c.fillStyle = '#34221b'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#703a29'
      c.beginPath()
      c.arc(w / 2, h / 2, 123, 0, Math.PI * 2)
      c.fill()
      label(c, 'CAFE', w / 2, 48, 49, '#fbdec5', 760, 'center')
      for (const s of pair) {
        const x = w / 2 + s * 49
        c.fillStyle = s < 0 ? '#af5327' : '#bd9262'
        c.fillRect(x - 34, 153, 68, 112)
        c.fillStyle = '#f7efd9'
        c.fillRect(x - 39, 143, 78, 16)
        c.fillRect(x - 28, 186, 56, 52)
        label(c, s < 0 ? 'HOT' : 'ICE', x, 214, 21, '#663123', 750, 'center', 51)
      }
      label(c, 'Coffee  &  Latte', w / 2, h - 48, 25, '#ffead2', 710, 'center', 236)
      return
    }
    c.fillStyle = '#fff7ec'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#a41e15'
    c.fillRect(0, 0, w, 64)
    label(c, 'MENU', w / 2, 34, 37, '#fff5dc', 750, 'center')
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        const x = 75 + i * 127,
          y = 129 + j * 154
        for (const [k, tone] of ['#d08939', '#562d17', '#eeaa36', '#96a83b', '#de9a3d'].entries()) {
          c.fillStyle = tone
          c.beginPath()
          c.ellipse(x, y + 19 - 9 * k, 47, k === 4 ? 20 : 10, 0, 0, Math.PI * 2)
          c.fill()
        }
        label(c, ['Burger', 'Cheese', 'Double', 'Chicken'][2 * j + i], x, y + 59, 19, '#372721', 710, 'center', 119)
      }
  })
  screen.name = 'CROST food menu'
  return screen
}
const japanese = print(287, 379, (c, w, h) => {
  c.fillStyle = '#e8d3a2'
  c.fillRect(0, 0, w, h)
  label(c, 'おしながき', w / 2, 42, 35, '#3c2016', 720, 'center', 238)
  c.fillStyle = '#8d3921'
  c.fillRect(16, 78, w - 32, 3)
  for (let i = 0; i < 5; i++) {
    const item = ['季節のおすすめ', '定食', 'トッピング', '小鉢・一品', 'お飲みもの'][i]
    label(c, item, 24, 111 + i * 53, 23, '#482819', 600, 'left', 216)
    c.fillStyle = '#96472b'
    c.beginPath()
    c.arc(244, 111 + i * 53, 7, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#bda370'
    c.fillRect(24, 132 + 53 * i, 188, 6)
  }
})
const diningPanel = print(469, 286, (c, w, h) => {
  c.fillStyle = '#ad3526'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#d7843c'
  c.beginPath()
  c.arc(w * 0.7, h * 0.38, 104, 0, Math.PI * 2)
  c.fill()
  for (let i = 0; i < 19; i++) {
    const left = i * 26
    c.fillStyle = ['#503436', '#62393a', '#422826'][i % 3]
    const top = 142 + ((i * 29) % 96)
    c.fillRect(left, top, 25, h - top)
    for (let j = 0; j < 5; j++) {
      c.fillStyle = '#eacb79'
      c.fillRect(left + 7, top + 7 + j * 18, 5, 6)
    }
  }
  c.fillStyle = '#29272a'
  c.fillRect(0, h - 52, w, 52)
  c.fillRect(0, h - 113, w, 11)
  for (let i = 1; i < 10; i++) c.fillRect(i * 46, h - 109, 6, 64)
  label(c, 'OSAKA', 28, 68, 54, '#fff3d1', 760, 'left', 228)
  label(c, 'SAKURABASHI', 31, 107, 23, '#ffedb3', 580, 'left', 208)
})
const till = plaque('レジ', 'CHECKOUT', '#303638', '#ffffff', 180, 110)
const waiter = plaque('お受け取り', 'Pick Up', '#16181c', '#ffffff', 256, 92)
const script = plaque('あらうま堂', 'らーめん', '#dcc094', '#3d251d', 369, 107)
const grillMark = plaque('五郎っぺ食堂', 'お好み焼き  串焼料理', '#543420', '#fff5dc', 426, 106)
const bottles = [0x4c622f, 0x84602b, 0x655537, 0x273f38, 0x624134]

type Diner = typeof crostDiners.ramen
const center = (r: Rect) => ({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, w: r.x1 - r.x0, d: r.z1 - r.z0 })

function interior(b: Shop, r: Rect, ground: number, lid: number) {
  const { x, z, w, d } = center(r)
  b.block(x, 0.015, z, w - 0.044, 0.039, d - 0.006, ground, wood)
  b.block(x, 3.512, z, w - 0.016, 0.168, d - 0.031, lid)
  const countX = Math.max(2, Math.round(w / 2.671))
  const countZ = Math.max(2, Math.round(d / 2.683))
  for (let i = 0; i < countX; i++) {
    const u = x + ((i + 0.5) / countX - 0.5) * w
    b.block(u, 3.406, z, 0.082, 0.046, d - 0.249, 0x47382c, steel)
    for (let j = 0; j < countZ; j++) {
      const v = z + ((j + 0.5) / countZ - 0.5) * d
      downlight(b, u, 3.378, v, 0.169)
    }
  }
}
function cladding(b: Shop, r: Rect, col: number) {
  const { x, z, w, d } = center(r)
  b.block(x, 1.739, z, w - 0.017, 3.463, d - 0.016, col)
  b.block(x, 0.538, z, w + 0.004, 1.087, d + 0.006, brown, wood)
  b.block(x, 1.09, z, w + 0.021, 0.041, d + 0.027, caramel, wood)
}
function bowl(b: Shop, x: number, y: number, z: number) {
  b.oval(x, y + 0.107, z, 0.341, 0.198, 0.341, 0xe9e1cc, glaze)
  b.round(x, y + 0.198, z, 0.314, 0.021, 0xa9662d)
  b.round(x + 0.063, y + 0.218, z - 0.017, 0.104, 0.024, 0xffe8bd)
  b.round(x + 0.063, y + 0.23, z - 0.017, 0.067, 0.013, 0xe29b2e)
  for (let i = 0; i < 5; i++) b.round(x - 0.071 + i * 0.019, y + 0.216, z - 0.029 + i * 0.017, 0.048, 0.012, 0x698144)
}
function sampleCart(b: Shop) {
  const { x, z, w, d } = center(crostDiners.cart)
  for (const s of pair) {
    b.block(x + s * (w / 2 - 0.157), 0.311, z + 0.273, 0.592, 0.592, 0.312, brown, wood, 0, 0, 0, wheelRim)
    for (let j = 0; j < 4; j++)
      b.block(x + s * (w / 2 - 0.157), 0.311, z + 0.273, 0.51, 0.021, 0.028, caramel, wood, 0, 0, (j * Math.PI) / 4)
    for (const a of pair)
      b.block(x + s * (w / 2 - 0.042), 1.174, z + a * (d / 2 - 0.041), 0.059, 1.438, 0.064, brown, wood)
  }
  b.block(x, 0.529, z, w, 0.245, d - 0.124, caramel, wood)
  b.block(x, 1.227, z + d / 2 - 0.03, w - 0.097, 1.12, 0.026, 0xe8f0f2, windowGlass)
  for (const y of [0.674, 1.222, 1.821]) {
    b.block(x, y, z, w, 0.078, d, brown, wood)
    b.block(x, y - 0.05, z + 0.215, w - 0.125, 0.017, 0.047, 0xffecb7, glow)
    if (y < 1.5) for (let i = -2; i <= 2; i++) bowl(b, x + i * 0.396, y + 0.034, z)
  }
}

function windowBay(b: Shop, r: Rect, grill: boolean, display = false) {
  const { x, z, w, d } = center(r)
  const sill = display ? 0.159 : grill ? 0.667 : 0.835,
    width = w - 0.103
  b.block(x, sill / 2 + 0.01, z, width, sill - 0.02, d - 0.084, grill ? 0xcd8549 : 0xbba06e, wood)
  b.block(x, 1.735, z, width, 2.081, 0.041, 0xc6d8dc, windowGlass)
  for (const y of [0.133, sill, 2.669]) b.block(x, y, z, width, 0.077, d - 0.015, dark, wood)
  const n = Math.max(1, Math.round(w / (display ? 2 : grill ? 1.34 : 0.93)))
  for (let i = 0; i <= n; i++)
    b.block(x + (i / n - 0.5) * (width - 0.073), 1.437, z, 0.066, 2.677, 0.102, brown, wood)
  if (!grill)
    for (let j = 0; j < Math.floor(width / 0.247); j++) {
      b.block(x - width / 2 + 0.117 + j * 0.247, 2.421, z + 0.064, 0.038, 0.476, 0.041, dark, wood)
    }
}

function kitchen(b: Shop, r: Diner, grill: boolean) {
  const k = r.kitchen,
    { x, w, z, d } = center(k)
  b.block(x, 0.522, k.z1 - 0.283, w, 1.049, 0.486, brown, wood)
  b.block(x, 1.04, k.z1 - 0.254, w, 0.069, 0.509, 0xd4ab73, wood)
  b.block(x, 0.78, k.z0 + 0.321, w, 1.564, 0.57, 0x857c6e, steel)
  b.block(x, 2.96, z, w, 1.184, d, dark, wood)
  b.block(x, 2.514, k.z1 - 0.173, w, 0.309, 0.277, caramel, wood)
  b.block(x, 2.349, k.z1 - 0.116, w - 0.323, 0.034, 0.065, 0xffd996, glow)
  b.block(x, 1.801, k.z0 + 0.206, w, 0.077, 0.414, 0x804f27, wood)
  for (let i = 0; i < Math.floor(w / 0.209) - 1; i++) {
    const u = k.x0 + 0.267 + i * 0.209,
      col = bottles[i % bottles.length]
    const y = 2.028 + (i % 3) * 0.027
    b.round(u, y - 0.042, k.z0 + 0.284, 0.124, 0.37, col, glaze)
    b.round(u, y + 0.17, k.z0 + 0.284, 0.057, 0.151, col, glaze)
    b.round(u, y - 0.088, k.z0 + 0.284, 0.125, 0.153, 0xf9e8c6)
  }
  const lamps = grill ? [0xfbb939, 0xd23f38, 0x66a27f, 0xffdf9d, 0xe98345] : [0xeb7846, 0xf5e2b6, 0xeb7846, 0xf5e2b6]
  for (const [i, light] of lamps.entries()) {
    const u = x + ((i + 0.5) / lamps.length - 0.5) * (w - 0.31)
    b.pipe(u, 3.422, k.z1 + 0.696, u, 2.43, k.z1 + 0.696, 0.017, dark, steel)
    b.oval(u, 2.316, k.z1 + 0.696, 0.25, 0.296, 0.25, light, glow)
    b.round(u, 2.436, k.z1 + 0.696, 0.127, 0.07, blackMetal, steel)
  }
  b.stamp(grill ? grillMark : script, x, 2.947, k.z1 + 0.011, grill ? 3.055 : 2.681, 0.749)
  terminal(b, k.x0 + 0.461, 1.079, k.z1 - 0.302, till)
  for (let i = 0; i < r.bar.seats.length; i++) {
    const p = r.bar.seats[i]
    if (i % 3 === 0) {
      b.round(p.x, 0.914, r.bar.z - 0.328, 0.109, 0.243, 0x483326)
      b.round(p.x, 1.044, r.bar.z - 0.328, 0.113, 0.027, red)
    }
    if (!grill && i % 3 === 2) bowl(b, p.x, 0.794, r.bar.z - 0.253)
  }
}

function dinner(b: Shop, r: Diner, grill: boolean) {
  const { a, entry, span } = r
  interior(b, { ...a, y: -6 }, grill ? 0x985d35 : 0x694328, grill ? 0xf1dfb3 : 0xc7ae88)
  for (const v of r.walls) cladding(b, v, grill ? 0xd8aa72 : 0xc19865)
  kitchen(b, r, grill)
  windowBay(b, r.left, grill)
  windowBay(b, r.right, grill, !grill)
  b.block(entry, 2.628, a.z1 - 0.237, span, 0.406, 0.289, brown, wood)
  b.block(entry, 0.041, a.z1 - 0.472, span, 0.024, 0.897, 0x483529)
  for (const s of pair) b.block(entry + s * (span / 2 + 0.017), 1.346, a.z1 - 0.191, 0.073, 2.71, 0.248, dark, wood)
  if (grill) {
    // Partial cloth above the entry, not a second door.
    for (const [i, glyph] of [...a.jp].entries()) {
      const x = entry + (i - (a.jp.length - 1) / 2) * 0.422
      b.block(x, 2.536, a.z1 - 0.045, 0.414, 0.517, 0.032, 0x802b1c)
      b.stamp(plaque(glyph, '', '#802b1c', '#fff6da', 77, 82), x, 2.532, a.z1 - 0.024, 0.33, 0.34)
    }
    const host = center(crostDiners.host)
    b.block(host.x, 0.534, host.z, host.w, 1.027, host.d, brown, wood)
    b.block(host.x, 1.323, host.z - 0.115, 0.449, 0.593, 0.049, dark, wood)
    b.stamp(japanese, host.x, 1.324, host.z - 0.081, 0.419, 0.556)
    for (const [i, table] of r.dining.tables.entries()) {
      if (!i) continue
      const space = i % 4 === 1 || i % 5 === 2
      const x = table.x + (space ? 0.206 : 0)
      const width = space ? 0.465 : 0.764
      b.block(x, 0.743, table.z, width, 0.018, 0.391, 0x544d4a, steel)
      b.block(x, 0.758, table.z, width - 0.056, 0.014, 0.354, 0x242524, steel)
    }
  } else {
    sampleCart(b)
    const x = entry + span / 2 + 0.467
    b.pipe(x, 2.79, a.z1 - 0.482, x, 2.354, a.z1 - 0.482, 0.018, dark, steel)
    b.oval(x, 1.873, a.z1 - 0.482, 0.517, 0.974, 0.514, 0xffda98, glow)
    for (let j = -4; j <= 4; j++)
      b.round(x, 1.873 + j * 0.115, a.z1 - 0.482, 0.523 * Math.sqrt(1 - (j * 0.229) ** 2), 0.016, brown)
  }
  for (const s of pair) {
    const x = s < 0 ? a.x0 + 0.253 : a.x1 - 0.253
    for (let i = 0; i < 4; i++) {
      const z = r.kitchen.z1 + 1.197 + i * 2.674
      b.block(x, 1.994, z, 0.071, 1.204, 0.928, dark, wood)
      b.stamp(japanese, x - s * 0.04, 1.994, z, 0.842, 1.109, -s * side)
    }
  }
}

function burgers(b: Shop) {
  const menus = [menuChannel(b, 0), menuChannel(b, 1)]
  const { a, wing, dining, entrance, walls, left, right, kitchen: k, kiosk } = crostDiners.burger
  interior(b, { ...a, y: -6 }, 0xa07754, 0xe2dfd6)
  interior(b, { ...wing, y: -6 }, 0xa07754, 0xe2dfd6)
  for (const w of walls) cladding(b, w, 0xccb99e)
  // Black sign, side glazing and timber fins face the landing, not the through passage.
  b.block(a.x1 - 0.15, 3.081, entrance.z, 0.3, 1.024, 4.812, 0x212126)
  b.stamp(
    plaque("McDonald's", '', '#212126', '#ffffff', 581, 102),
    a.x1 + 0.012,
    3.06,
    entrance.z,
    4.051,
    0.727,
    side,
  )
  for (const p of [left, right]) {
    const { z, d } = center(p)
    b.block(a.x1 - 0.116, 1.365, z, 0.033, 2.57, d - 0.054, 0xb4d9e1, windowGlass)
    for (const s of pair) b.block(a.x1 - 0.095, 1.349, z + s * (d / 2 - 0.037), 0.148, 2.654, 0.071, dark, steel)
    if (p === left) {
      b.block(a.x1 - 0.077, 1.321, z, 0.103, 2.504, d - 0.107, red)
      b.stamp(circled, a.x1 - 0.015, 1.703, z, d - 0.18, 0.764, side)
    } else
      for (let i = 0; i < 14; i++) b.block(a.x1 - 0.065, 0.191 + i * 0.175, z, 0.065, 0.103, d - 0.13, caramel, wood)
  }
  const wallZ = wing.z1
  for (let x = wing.x0 + 0.147; x < wing.x1 - 0.04; x += 0.176)
    b.block(x, 1.721, wallZ + 0.027, 0.082, 3.414, 0.047, 0x845738, wood)
  b.block(wing.x0 + 1.553, 1.463, wallZ + 0.069, 2.809, 2.749, 0.093, blackMetal, steel)
  b.stamp(circled, wing.x0 + 1.551, 1.46, wallZ + 0.123, 2.46, 2.126)

  const order = center(kiosk)
  b.stamp(
    plaque('ご注文はこちら', 'Order here', '#252528', '#fff8ef', 312, 94),
    order.x,
    2.547,
    a.z1 - 0.213,
    1.794,
    0.548,
    Math.PI,
  )
  for (const s of pair) {
    const x = order.x + s * 0.448
    b.block(x, 0.991, order.z, 0.724, 1.967, 0.389, 0xd8d1bc)
    b.block(x, 1.467, order.z - 0.216, 0.719, 1.073, 0.121, blackMetal, steel)
    b.wall(x, 1.467, order.z - 0.286, 0.657, 0.963, Math.PI, menus[s === 1 ? 0 : 1])
    b.block(x, 0.839, order.z - 0.303, 0.211, 0.112, 0.152, dark, steel)
    b.block(x, 0.627, order.z - 0.208, 0.318, 0.079, 0.049, dark, steel)
  }
  const line = center(k)
  b.block(k.x1 - 0.356, 0.507, line.z, 0.683, 0.981, line.d - 0.039, 0x935938, wood)
  b.block(k.x1 - 0.349, 1.033, line.z, 0.718, 0.102, line.d - 0.031, 0xd5c9b7, glaze)
  b.block(line.x, 2.924, line.z, line.w, 1.105, line.d, blackMetal, steel)
  b.block(k.x0 + 0.287, 0.657, line.z, 0.513, 1.241, line.d, chrome, steel)
  for (let j = 0; j < 5; j++) {
    const z = k.z0 + 1.171 + j * 1.635
    b.block(k.x0 + 0.403, 1.425, z, 0.601, 0.637, 1.22, 0xbec1bc, steel)
    b.block(k.x0 + 0.723, 1.425, z, 0.081, 0.441, 1.127, dark, steel)
    b.wall(k.x1 + 0.013, 2.919, z - 0.337, 0.652, 0.937, side, menus[j % 2])
    b.wall(k.x1 + 0.013, 2.919, z + 0.337, 0.652, 0.937, side, menus[(j + 1) % 2])
    if (j % 2 === 0) terminal(b.at({ x: k.x1 - 0.337, z, yaw: side }), 0, 1.084, 0, till)
  }
  b.block(k.x1 - 0.05, 2.173, 38.12, 0.104, 0.481, 1.633, blackMetal, steel)
  b.stamp(waiter, k.x1 + 0.014, 2.177, 38.12, 1.294, 0.43, side)
  for (const x of [-111.48, -106.53, -101.366]) {
    b.block(x, 1.986, wing.z0 + 0.24, 2.713, 1.679, 0.07, blackMetal, steel)
    b.stamp(diningPanel, x, 1.984, wing.z0 + 0.286, 2.64, 1.613)
  }
  for (const s of pair) {
    const z = 36.718 + s * 2.692
    b.block(wing.x1 - 0.244, 2.194, z, 0.078, 1.905, 3.095, blackMetal, steel)
    b.stamp(s < 0 ? diningPanel : circled, wing.x1 - 0.291, 2.192, z, s < 0 ? 3.022 : 2.156, 1.849, -side)
    for (let i = 0; i < 6; i++) {
      const x = -112.91 + i * 2.527
      b.pipe(x, 3.452, z, x, 2.682, z, 0.014, blackMetal, steel)
      b.round(x, 2.598, z, 0.431, 0.218, i % 3 ? blackMetal : 0x8b3428, steel)
      b.round(x, 2.489, z, 0.389, 0.017, 0xffe9b8, glow)
    }
  }
  for (const [i, t] of dining.tables.entries())
    if (i % 6 === 1) {
      b.block(t.x, 0.752, t.z, 0.405, 0.019, 0.327, 0x473429)
      b.block(t.x, 0.813, t.z, 0.213, 0.104, 0.188, red)
      b.block(t.x, 0.866, t.z, 0.218, 0.022, 0.19, 0xf9d881)
    }
}

export function crostDiningArt(basement: Group, root: Group) {
  const { ramen, grill, burger } = crostDiners
  const local = new Shop(basement)
  dinner(local, ramen, false)
  dinner(local, grill, true)
  burgers(local)
  const detail = local.compile()
  // Dining furniture stores absolute coordinates, including the seat
  // return point. Do not apply the B1 displacement a second time.
  const tables = new Shop(root)
  diningFurniture(tables, ramen.dining, {
    wood: brown,
    top: 0x965f33,
    fabric: 0x5a3728,
    alternate: 0x704534,
    stools: true,
  })
  diningFurniture(tables, grill.dining, {
    wood: brown,
    top: 0xc99355,
    fabric: 0x643e24,
    alternate: 0x994a2b,
    stools: true,
  })
  diningFurniture(tables, burger.dining, { wood: 0x5a4031, top: 0xd9b58e, fabric: 0x4b4640, alternate: 0xa33521 })
  const chairs = tables.compile()
  const slide = automaticDoor(root, burger.entrance)
  return (p: Pos, time = 0) => {
    detail.visible = chairs.visible = p.x > -169 && p.x < -18 && Math.abs(p.z - 41) < 60
    if (Math.abs(p.y - burger.hall.y) < 2.1 && Math.hypot(p.x - burger.entrance.x, p.z - burger.entrance.z) < 43)
      for (const tick of local.ticks) tick(time)
    slide(p)
  }
}
