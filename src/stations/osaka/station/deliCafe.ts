import * as T from 'three'
import { glow, label, random, solid, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import {
  bakeTable,
  cafeDoor,
  cafeGlass,
  cafeSeats,
  coffeeBar,
  deli,
  deliStair,
  loftEdge,
  smokingBooth,
  stairU,
  type CafeSeat,
} from './eastCourtLayout.ts'
import {
  downlight,
  glaze,
  ledge,
  pi,
  plaque,
  print,
  Shop,
  side,
  terminal,
  windowGlass,
  wood,
} from '../districts/interiors/interiorArt.ts'
import { cafeDoors, deliTitle, features, menus } from './deliDetails.ts'
import { chair, cup, espresso, iron, ivory, walnut } from '../districts/interiors/interiorDining.ts'

const oak = 0xb47b48,
  cream = 0xf3eada,
  soot = 0x302d2e,
  steelGrey = 0xaea99e
const faces = 0x68462f
const pale = '#fff6da'
const returnMark = plaque('返却口', 'Tray return', '#292721', pale, 369, 143)

function entrance(g: T.Group, b: Shop) {
  for (const [i, [a, c]] of cafeGlass.entries()) {
    const w = c - a,
      mid = (a + c) / 2
    b.block(mid, 1.407, -0.147, w, 2.743, 0.021, 0xb1c9cc, windowGlass)
    b.block(mid, 0.129, -0.141, w, 0.239, 0.157, soot, steel)
    b.block(mid, 1.293, -0.153, w, 0.05, 0.118, soot, steel)
    b.block(mid, 2.251, -0.153, w, 0.047, 0.12, soot, steel)
    b.block(mid, 3.32, -0.153, w, 1.169, 0.182, cream)
    const n = Math.max(2, Math.round(w / 1.418))
    for (let j = 0; j <= n; j++) {
      const u = mid + ((j - n / 2) * (w - 0.108)) / n
      b.block(u, 1.457, -0.15, 0.064, 2.857, 0.173, soot, steel)
      if (j % 4 === 0 && j > 0 && j < n) b.block(u, 1.936, -0.15, 0.338, 3.844, 0.251, cream)
    }
    // Thin etching and suspended, individually illuminated letter boxes.
    const light = b.at({ x: mid + ((i ? 3.5 - n / 2 : 0) * (w - 0.108)) / n, z: -0.55, yaw: 0 })
    light.block(0, 3.169, 0.156, 0.876, 0.063, 0.363, soot, steel)
    for (const [k, word] of ['DELI', 'CAFE'].entries()) {
      const x = (k - 0.5) * 0.421
      light.block(x, 2.866, 0, 0.011, 0.638, 0.024, iron, steel)
      for (const [j, ch] of Array.from(word).entries()) {
        const u = light.at({ x, z: 0, yaw: 0.28 * Math.sin(j + k * 4) })
        const h = 2.443 - j * 0.342
        u.block(x * 0.064, h, 0, 0.328, 0.323, 0.325, 0xffe6bb, glow)
        u.stamp(plaque(ch, '', '', '#292122', 90, 99), x * 0.064, h, 0.17, 0.273, 0.309)
      }
    }
  }
  for (const k of [-1, 1]) {
    b.block(cafeDoor + k * 1.614, 1.381, -0.162, 0.146, 2.754, 0.279, iron, steel)
  }
  b.block(cafeDoor, 3.338, -0.195, 4.847, 1.329, 0.314, soot)
  b.block(cafeDoor, 2.689, -0.158, 3.371, 0.138, 0.271, iron, steel)
  b.block(cafeDoor, 2.634, -0.113, 0.424, 0.107, 0.146, 0x101315)
  b.stamp(deliTitle, cafeDoor, 3.257, -0.029, 4.281, 0.834)
  b.block(cafeDoor, 2.734, -0.365, 3.23, 0.028, 0.117, 0xffddaa, glow)
  b.block(cafeDoor, 0.009, -0.139, 3.119, 0.012, 0.244, steelGrey, steel)
  return cafeDoors(g, cafeDoor, 1.57)
}

const breadTypes = ['練乳ブール', 'クリームチーズ', '塩パン', 'クロワッサン', 'チョコデニッシュ']
const cards = breadTypes.map((name) => plaque(name, 'BAKERY', '#fff8e9', '#3c291b', 191, 74))
const roll = new T.SphereGeometry(0.5, 9, 5)
function bread(b: Shop, x: number, y: number, z: number, kind: number, angle: number) {
  const p = b.at({ x, z, yaw: angle })
  const crust = [0xc87828, 0xffedca, 0xda9236, 0xbe641b, 0x9c4825][kind]
  if (kind === 3) {
    for (let j = -2; j <= 2; j++) {
      const f = 1 - 0.15 * Math.abs(j)
      p.block(
        j * 0.038,
        y + 0.035 * f,
        j * j * 0.014,
        0.086 * f,
        0.079 * f,
        0.131 * f,
        crust,
        solid,
        -0.375 * j,
        0,
        0,
        roll,
      )
    }
  } else {
    p.block(0, y + 0.043, 0, 0.187, 0.096, 0.145, crust, solid, 0, 0, 0, roll)
    if (kind === 4) {
      for (let j = -1; j <= 1; j++)
        p.block(j * 0.038, y + 0.091, 0, 0.015, 0.008, 0.095, 0x5d2b1b, glaze, 0.23)
    } else {
      p.block(0, y + 0.091, 0, 0.111, 0.008, 0.015, kind === 2 ? ivory : 0xffd387, solid, -0.45)
      if (kind === 0) p.block(0, y + 0.046, 0.063, 0.14, 0.013, 0.032, ivory)
    }
  }
}

function bakeryIsland(base: Shop) {
  const b = base.at(bakeTable)
  const { w, d } = bakeTable
  const rng = random(101)
  b.block(0, 0.282, 0, w - 0.172, 0.532, d - 0.203, walnut, wood)
  b.block(0, 0.065, 0, w - 0.078, 0.118, d - 0.124, iron, steel)
  b.block(0, 1.036, 0, w - 0.067, 1.079, 0.109, soot)
  const mast = plaque('BAKERY', '焼きたてパン', '#31241f', '#ffe6ba', 893, 122)
  for (const dir of [-1, 1]) {
    const side = b.at({ x: 0, z: 0, yaw: dir > 0 ? 0 : pi })
    side.block(0, 1.535, 0.079, w - 0.112, 0.364, 0.121, soot)
    side.stamp(mast, 0, 1.54, 0.144, 2.436, 0.334)
    for (let j = 0; j < 3; j++) {
      const y = 0.543 + j * 0.279,
        z = 0.684 - j * 0.207
      side.block(0, y, z, w - 0.049, 0.046, 0.531, 0xd3a06b, wood)
      side.block(0, y - 0.023, z + 0.259, w - 0.063, 0.09, 0.017, faces, wood)
      side.block(0, y - 0.023, z + 0.209, w - 0.179, 0.009, 0.031, 0xffc789, glow)
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.901,
          k = (i + j + 2 + (dir < 0 ? 2 : 0)) % 5
        side.block(x, y + 0.034, z, 0.867, 0.031, 0.481, 0xd3b28c)
        for (let row = 0; row < 2; row++)
          for (let u = 0; u < 4; u++) {
            if (rng() > 0.94) continue
            bread(side, x + (u - 1.5) * 0.201, y + 0.052, z + (row - 0.5) * 0.223, k, (rng() - 0.5) * 0.45)
          }
        side.stamp(cards[k], x, y + 0.013, z + 0.278, 0.34, 0.132, 0, -0.186)
      }
    }
  }
  for (const d of [-1, 1]) b.block(d * (w / 2 - 0.04), 1.058, 0, 0.055, 1.224, 0.467, soot, steel)
}

function service(base: Shop) {
  const b = base.at(coffeeBar),
    { w, d } = coffeeBar
  const till = plaque('お会計', 'CASHIER', '#113831', '#fff7d3', 143, 76)
  b.block(0, 0.476, 1.219, w - 0.047, 0.906, 0.827, 0x3d3934, wood)
  b.block(0, 0.947, 1.239, w - 0.02, 0.067, 0.876, 0xeee1c8, glaze)
  b.block(0, 0.899, 1.598, w - 0.099, 0.025, 0.072, 0xffc77b, glow)
  for (let i = -40; i <= 40; i++) b.block(i * 0.165, 0.452, 1.641, 0.018, 0.82, 0.017, 0x67513c, wood)
  b.block(0, 0.466, -1.238, w - 0.026, 0.882, 0.81, steelGrey, steel)
  b.block(0, 0.922, -1.211, w - 0.046, 0.051, 0.89, iron)
  b.block(0, 1.813, -d / 2 + 0.063, w - 0.026, 1.78, 0.087, 0xf0dac2, wood)
  for (let i = -4; i <= 4; i++) {
    b.block(i * 1.48, 0.48, -0.819, 1.456, 0.795, 0.046, 0xc0c0b5, steel)
    b.block(i * 1.48, 0.739, -0.779, 0.493, 0.029, 0.038, iron)
  }
  for (const x of [-4.9, -1.863, 1.072, 4.372]) espresso(b, x, 0.952, -1.22)
  for (const x of [-4.539, -1.849, 1.09, 4.473]) terminal(b, x, 0.981, 1.344, till)
  for (const x of [-6.013, -3.21, -0.376, 2.763, 5.83]) {
    b.block(x, 1.122, 1.025, 0.601, 0.274, 0.343, iron, steel)
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 0.097
      b.round(u, 1.383, 1.019, 0.077, 0.238, i % 2 ? cream : walnut)
      b.round(u, 1.498, 1.019, 0.082, 0.022, ivory)
    }
  }
  b.block(0, 2.402, 1.31, w - 0.123, 0.725, 0.488, soot)
  const light = plaque('DELI CAFE', '', '#29231f', '#fff3d8', 639, 126)
  b.stamp(light, 0, 2.411, 1.567, 2.382, 0.481)
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 1.298 + Math.sign(i - 3.5) * 1.386
    b.stamp(menus[i % 4], x, 2.408, 1.559, 1.244, 0.684)
    downlight(b, x, 2.051, 1.4, 0.126)
  }
  for (const x of [-5.93, 0, 5.93]) b.block(x, 1.494, 1.187, 0.05, 1.112, 0.072, brassTone, steel)
  b.stamp(returnMark, 5.866, 0.612, 1.662, 1.446, 0.547)
}

const brassTone = 0xc29760
function furniture(base: Shop, f: CafeSeat, index: number) {
  const b = base.at(f)
  const { w, chairs } = f
  const n = chairs.length
  const tint = [0x7a532f, 0x957451, 0x563634, 0x75716a][index % 4]
  for (const [i,seat] of chairs.entries()) {
    // The chair model's +Z is its backrest, not the passenger's gaze.
    chair(b,seat.x,seat.z,seat.yaw+pi,f.bar?(i%2?0x614639:0x784d32):tint,f.bar)
  }
  if (f.bar) {
    const h = 0.984
    ledge(b, 0, h, 0.32, w, 0.597, oak)
    b.block(0, 0.493, 0.548, w - 0.098, 0.94, 0.152, walnut, wood)
    for (const [i,{x}] of chairs.entries()) {
      b.block(x, h + 0.063, 0.539, 0.187, 0.142, 0.056, soot)
      for (const d of [-1, 1]) {
        b.block(x + d * 0.04, h + 0.063, 0.508, 0.057, 0.09, 0.016, cream)
        for (const k of [-1, 1])
          b.block(x + d * 0.04 + k * 0.013, h + 0.063, 0.497, 0.009, 0.029, 0.004, iron)
      }
      if (i % 4 === 1) cup(b, x - 0.146, h, 0.239, ivory)
    }
    return
  }
  const len = n === 2 ? 0.872 : 1.497
  b.block(0, 0.721, 0, 0.818, 0.064, len, index % 3 ? oak : walnut, wood)
  for (const z of n === 2 ? [0] : [-0.402, 0.402]) {
    b.block(0, 0.045, z, 0.586, 0.069, 0.482, soot, steel)
    b.round(0, 0.371, z, 0.083, 0.642, soot, steel)
  }
  if (index % 4 === 1) {
    cup(b, 0.085, 0.753, 0.087, ivory)
    b.block(-0.181, 0.768, 0.032, 0.207, 0.021, 0.297, 0x343e43)
    b.block(-0.181, 0.779, 0.032, 0.198, 0.009, 0.293, 0xf8f4de)
  }
}

const seatingSign = plaque('2F', '客席  SEATING', '#2d2a27', pale, 337, 213)
const upstairs = plaque('喫煙ブース', 'Smoking Booth', '#302e2a', '#fffefa', 384, 131)
function upper(b: Shop) {
  const { width: w, depth: d } = deli
  const depth = d - loftEdge
  const guard = b.at({ x: 0, z: -loftEdge - 0.08, yaw: 0 })
  guard.block(0, 0.539, 0, w - 0.192, 1.061, 0.044, 0xafc4ce, windowGlass)
  guard.block(0, 1.109, 0, w - 0.167, 0.086, 0.111, walnut, wood)
  guard.block(0, 0.083, 0, w - 0.167, 0.137, 0.111, iron, steel)
  for (let i = -8; i <= 8; i++) guard.block(i * 1.476, 0.569, 0, 0.053, 1.117, 0.081, iron, steel)
  // Glazed enclosure at the far side of the upper landing. No through route.
  const p = b.at(smokingBooth),
    a = smokingBooth.w,
    h = smokingBooth.d
  p.block(0, 1.276, -h / 2 + 0.061, a, 2.541, 0.112, 0xece0d3)
  for (const s of [-1, 1]) {
    p.block(s * (a / 2 - 0.052), 1.282, 0, 0.088, 2.529, h, cream)
    p.block(s * (a / 2 - 0.044), 1.298, h / 2 - 0.047, 0.079, 2.56, 0.083, iron, steel)
    p.round(s * 1.019, 0.5, 0.087, 0.104, 0.942, iron, steel)
    p.round(s * 1.019, 0.996, 0.087, 0.677, 0.056, walnut)
  }
  p.block(0, 1.245, h / 2 - 0.072, a - 0.072, 2.411, 0.038, 0xa2bcc1, windowGlass)
  p.block(0, 2.31, h / 2 - 0.075, a, 0.413, 0.13, soot)
  p.stamp(upstairs, 0, 2.318, h / 2 - 0.006, 1.156, 0.386)
  for (const x of [-1.21, -0.614, 0.614, 1.21])
    p.block(x, 1.059, h / 2 - 0.06, 0.039, 2.085, 0.079, iron, steel)
  for (const z of [-d + 0.186, -loftEdge - 0.73]) b.block(0, 2.409, z, w - 0.23, 0.125, 0.242, walnut, wood)
  for (let i = -5; i <= 5; i++) {
    for (let j = 0; j < 4; j++) {
      const x = i * 2.137,
        z = -loftEdge - 1.324 - (j * (depth - 0.675)) / 4
      downlight(b, x, 2.503, z, 0.163)
    }
  }
  for (const side of [-1, 1]) {
    const wall = b.at({ x: side * 11.818, z: -(d + loftEdge) / 2, yaw: (-side * pi) / 2 })
    for (const y of [0.135, 1.175, 2.351]) wall.block(0, y, 0.066, depth - 0.041, 0.08, 0.067, walnut, wood)
    for (let j = -1; j <= 1; j++) {
      const x = j * 3.615
      wall.block(x, 1.724, 0.055, 2.21, 0.925, 0.044, iron, steel)
      wall.stamp(menus[1 + j], x, 1.723, 0.085, 2.157, 0.866)
      wall.light(x, 1.695, 0.087, 2.294, 1.714)
    }
  }
}

function returnWall(b: Shop) {
  const p = b.at({ x: deli.width / 2, z: -deli.depth / 2, yaw: side })
  for (let i = -7; i <= 7; i++) p.block(i * 1.19, 1.98, -0.007, 0.012, 3.89, 0.014, 0xa39485, steel)
  p.block(0, 0.189, 0.006, deli.depth - 0.12, 0.297, 0.017, 0x483628, wood)
  for (const s of [-1, 1]) {
    for (const [i, ad] of features.entries()) {
      const x = s * 4.99 + (i - 1) * 1.482
      p.block(x, 1.573, 0.023, 1.374, 2.036, 0.046, iron, steel)
      p.stamp(ad, x, 1.575, 0.049, 1.322, 1.979)
      p.block(x, 2.624, 0.027, 1.384, 0.06, 0.08, 0xb69f76, steel)
      p.block(x, 2.595, 0.061, 1.311, 0.018, 0.014, 0xffdfac, glow)
    }
  }
  p.block(0, 1.646, 0.024, 4.416, 0.897, 0.048, soot)
  p.stamp(deliTitle, 0, 1.651, 0.053, 4.346, 0.855)
}
function envelope(b: Shop) {
  returnWall(b)
  const { width: w, depth: d } = deli
  b.block(0, 5.608, -d / 2, w, 0.147, d, 0xf1eadd)
  b.block(0, 4.777, -0.16, w, 1.728, 0.294, soot, wood)
  b.block(0, 2.778, -d + 0.092, w, 5.535, 0.172, cream)
  for (const s of [-1, 1]) {
    b.block(s * 11.891, 2.765, -d / 2, 0.207, 5.513, d, 0xe4d7c7)
    b.block(s * 11.87, 0.456, -d / 2, 0.238, 0.909, d, walnut, wood)
    for (let j = 0; j < 12; j++)
      b.block(s * 11.81, 2.669, -0.66 - j * 1.471, 0.074, 5.165, 0.055, faces, wood)
  }
  const warning = b.at({ x: stairU, z: -loftEdge, yaw: 0 })
  warning.block(0, 2.717, 0.024, 3.119, 0.506, 0.224, 0x423731, wood)
  warning.stamp(seatingSign, 0, 2.723, 0.143, 0.806, 0.48)
  for (const s of [-1, 1]) warning.block(s * 0.902, 2.725, 0.145, 0.494, 0.014, 0.012, 0xffda92, glow)
  // The lower ceiling wraps the exact stairwell. The joist above the
  // bread island doubles as an illuminated reveal to the gallery.
  const start = deliStair.to.x - deli.x
  const edge = loftEdge
  const r = deliStair.w
  const under = (x0: number, v0: number, x1: number, v1: number) => {
    b.block((x0 + x1) / 2, 2.846, -(v0 + v1) / 2, x1 - x0, 0.127, v1 - v0, 0xffefdf)
  }
  under(-w / 2, edge, stairU - r, start)
  under(stairU + r, edge, w / 2, start)
  under(-w / 2, start, w / 2, d)
  b.block(0, 2.865, -edge, w, 0.32, 0.179, 0xe7ddd1)
  b.block(0, 2.709, -edge + 0.071, w, 0.024, 0.051, 0xffd88a, glow)
  for (let i = 0; i < 89; i++) {
    const x = -11.91 + i * 0.27
    b.block(x, 2.873, -edge + 0.092, 0.012, 0.293, 0.008, 0xc2b299)
  }
  for (let i = -5; i <= 5; i++) {
    const x = i * 2.11
    for (let j = 0; j < 4; j++) {
      const z = -7.677 - j * 2.79
      if (Math.abs(x - stairU) < r + 0.24 && -z < start + 0.24) continue
      downlight(b, x, 2.784, z, 0.179)
      if (j === 2 && (i === 2 || i === -1)) {
        b.block(x, 2.727, z, 0.887, 0.089, 0.796, steelGrey, steel)
        for (let k = -6; k <= 6; k++) b.block(x + k * 0.06, 2.676, z, 0.026, 0.014, 0.684, iron)
      }
    }
  }
  for (let i = -4; i <= 4; i++) {
    const u = i * 2.516
    b.block(u, 3.831, -3.517, 0.02, 3.431, 0.02, iron, steel)
    b.round(u, 2.447, -3.517, 0.328, 0.2, soot, steel)
    b.oval(u, 2.356, -3.517, 0.263, 0.233, 0.263, 0xffd393, glow)
  }
}
export function deliCafe(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'DELI CAFE Kitchen Osaka mido'
  g.rotation.y = deli.yaw
  g.position.set(deli.x, 0, deli.z)
  scene.add(g)
  const low = new Shop(g),
    top = new T.Group()
  top.position.y = 3
  g.add(top)
  const high = new Shop(top)
  const door = entrance(g, low)
  envelope(low)
  service(low)
  bakeryIsland(low)
  upper(high)
  for (const [i, f] of cafeSeats.entries()) furniture(f.y === 0 ? low : high, f, i)
  const lowerProps = low.compile(),
    upperProps = high.compile()
  return (p: Pos) => {
    const u = p.z - deli.z,
      v = deli.x - p.x
    g.visible = p.y >= -1.3 && p.y < 5.95 && Math.hypot(u, v + 7) < 97
    if (!g.visible) return
    door(u, v, p.y)
    lowerProps.visible = Math.abs(u) < 37 && Math.abs(v + 5) < 34
    top.visible = Math.abs(u) < 34 && Math.abs(v + 10) < 37
    upperProps.visible = p.y > 0.28 || v < 0.44
  }
}
