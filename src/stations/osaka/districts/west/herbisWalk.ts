import * as T from 'three'
import { moduleCanvas, glow, label, random, steel, warm } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import { landing } from '../../../../core/lift.ts'
import { cafeDoors } from '../../station/deliDetails.ts'
import {
  alcoveDepth,
  archColumns,
  borders,
  galleryGate,
  herbisLift,
  office,
  terraceRing,
} from '../../lifts/herbisLiftLayout.ts'
import { herbisAxis } from './herbisLayout.ts'
import { Shop, downlight, pi, plaque, print, side, windowGlass, glaze } from '../interiors/interiorArt.ts'
import { tactile } from '../underground/metroTactile.ts'
import { drawArrow } from '../../signage/index.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'

const metal = 0xb4b6b5,
  grandGrey = 0x535d65,
  champagne = 0xd5c7aa,
  granite = 0xa9a9ad,
  dark = 0x272928,
  brass = 0x986d45,
  wine = '#98213c'
const backlit = 0xffe8c8
const stone = new T.MeshStandardMaterial({
  roughness: 0.51,
  metalness: 0.167,
  map: moduleCanvas(488, 488, (c) => {
    const r = random(112),
      w = 488
    c.fillStyle = '#efefee'
    c.fillRect(0, 0, w, w)
    for (let i = 0; i < 25000; i++) {
      c.fillStyle = i % 6 ? '#6364672f' : '#27282a44'
      c.fillRect(w * r(), w * r(), 1 + 3 * r(), 1.5 + r())
    }
  }),
})
function signs() {
  const brand = print(684, 343, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#56534e')
    g.addColorStop(0.45, '#888580')
    g.addColorStop(1, '#6c6864')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#454545'
    c.fillRect(0, 0, w, 9)
    c.fillStyle = '#cbc5ba'
    c.fillRect(0, h - 9, w, 9)
    c.shadowColor = '#f6f9ff'
    c.shadowBlur = 11
    c.textAlign = 'center'
    c.font = '54px Georgia, serif'
    c.fillStyle = '#fafafa'
    c.fillText('HERBIS PLAZA', w * 0.5, 158, w - 84)
    c.font = 'italic 79px Georgia, serif'
    c.fillText('ent', w * 0.5, 226)
    c.beginPath()
    c.moveTo(197, 246)
    c.quadraticCurveTo(w * 0.5, 212, w - 197, 246)
    c.quadraticCurveTo(w * 0.5, 234, 197, 246)
    c.fill()
  })
  const way = print(475, 711, (c, w, h) => {
    c.fillStyle = '#faf9ed'
    c.fillRect(0, 0, w, h)
    label(c, '6-71', 170, 118, 141, '#1c2230', 740, 'center', 319)
    label(c, '出口', 406, 86, 35, '#1b2738', 700, 'center')
    label(c, 'Exit', 406, 132, 28, '#1b2738', 600, 'center')
    c.fillStyle = '#14202c'
    c.fillRect(0, 221, w, 185)
    drawArrow(c, 55, 304, 62, 'upLeft', '#ffffff')
    for (const [i, [jp, en]] of [
      ['空港バス', 'Airport Bus'],
      ['高速バス', 'Express Bus'],
    ].entries()) {
      const v = 252 + 87 * i
      label(c, jp, 104, v, 36, 'white', 720)
      label(c, '(ハービス OSAKA)', 249, v + 4, 24, '#fffae8', 510)
      label(c, en + '  (HERBIS OSAKA)', 104, v + 39, 25, 'white', 520, 'left', 348)
    }
    drawArrow(c, 48, 464, 42, 'left', '#273135')
    label(c, '桜橋渡辺病院', 85, 449, 34, '#273135', 670)
    label(c, 'Sakurabashi Watanabe Hospital', 85, 491, 21, '#283432')
    label(c, 'HERBIS', w / 2, 598, 59, wine, 620, 'center')
    label(c, 'B2  /  GARDEN AVENUE', w / 2, 654, 25, '#3a3333', 530, 'center')
  })
  return { way, brand }
}
function lowerHall(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'Garden Avenue to HERBIS'
  g.position.y = -6
  scene.add(g)
  const b = new Shop(g)
  const { way, brand } = signs()
  for (const [i, x] of archColumns.entries()) {
    const k = b.at({ x, z: 146.976, yaw: pi })
    k.block(0, 2.139, 0, 2.066, 4.278, 1.229, champagne, stone)
    k.block(0, 0.116, 0, 2.091, 0.23, 1.237, 0x97938d, steel)
    for (let j = 1; j < 7; j++) k.block(0, j * 0.615, 0, 2.078, 0.008, 1.232, 0xaa9e88)
    const w = i ? 1.916 : 1.464,
      h = i ? 1.008 : 2.223
    k.block(0, 1.813, 0.626, w + 0.042, h + 0.052, 0.073, dark, steel)
    k.stamp(i ? brand : way, 0, 1.813, 0.666, w, h)
    k.stamp(brand, 0, 1.82, -0.622, 1.748, 0.897, pi)
    k.light(0, 2.358, 0.676, w - 0.055, h * 0.413)
  }
  const dispatch = print(1013, 154, (c, w, h) => {
    c.fillStyle = '#24292c'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ffd400'
    c.fillRect(w - 190, 14, 172, h - 28)
    label(c, '6-71', w - 104, h * 0.52, 68, '#14161a', 820, 'center', 156)
    drawArrow(c, 58, h * 0.5, 68, 'left', '#ffffff')
    label(c, '空港バス・高速バス', 118, h * 0.36, 56, '#fffefa', 760, 'left', w - 330)
    label(c, 'Airport & Expressway Bus / HERBIS OSAKA', 118, h * 0.75, 28, '#dfe4e8', 560, 'left', w - 330)
  })
  b.block(-217.672, 3.117, 146.966, 3.609, 0.601, 0.227, 0x393c38, steel)
  b.stamp(dispatch, -217.672, 3.117, 146.849, 3.506, 0.54, pi)
  b.stamp(
    plaque('ガーデンアベニュー', 'Garden Avenue', '#213d34', '#fffdf0', 715, 152),
    -217.672,
    3.117,
    147.083,
    3.506,
    0.54,
  )
  b.block(-217.672, 2.805, 146.963, 3.417, 0.027, 0.182, warm, glow)
  for (const x of [-219.285, -216.027]) b.block(x, 3.844, 146.969, 0.057, 0.921, 0.056, dark, steel)
  // The approach from KITTE bends west at the T, before the glazed entrance.
  // The through lift is recessed on the underground side, not a
  // freestanding post that can also be approached behind its car.
  const reveal = b.at({ ...herbisLift, yaw: herbisLift.shaft.yaw })
  const lip = herbisLift.shaft.width / 2
  for (const d of [-1, 1]) {
    reveal.block(d * 3.513, 2.147, alcoveDepth - 0.545, 4.306, 4.298, 1.09, champagne, stone)
    reveal.block(d * 3.513, 0.139, alcoveDepth, 4.299, 0.282, 0.037, 0x73716d, steel)
    for (let i = 1; i < 7; i++) {
      reveal.block(d * 3.513, i * 0.632, alcoveDepth, 4.296, 0.01, 0.016, 0x847c68)
      reveal.block(d * lip, i * 0.632, 1.818, 0.013, 0.012, 0.565, 0x847c68)
    }
    for (let j = 1; j <= 4; j++)
      reveal.block(d * (lip + j * 0.854), 2.151, alcoveDepth, 0.011, 4.276, 0.017, 0x847c68)
    downlight(reveal, d * 0.786, 3.276, 1.831, 0.186)
  }
  reveal.block(0, 3.763, 1.813, 2.761, 1.04, 0.597, champagne, stone)
  reveal.block(0, 3.238, 1.802, 2.694, 0.021, 0.58, 0xb5ad98, steel)
  const p = landing(herbisLift, -6)
  tactile(b, -216.9, 136.4, -217.8, 152)
  tactile(b, -217.8, 152, p.x, p.z)
  tactile(b, -217.8, 152, -214.951, 152)
  for (const [x, z] of [
    [-216.901, 136.4],
    [-217.8, 152],
  ]) {
    b.block(x, 0.046, z, 0.594, 0.017, 0.594, 0xe3b449)
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) b.block(x + i * 0.084, 0.06, z + j * 0.084, 0.034, 0.011, 0.034, 0xfad873)
  }
  const { x, z, half } = galleryGate
  for (const d of [-1, 1]) {
    const sx = x + d * 1.95
    b.block(sx, 1.429, z, 1.369, 2.838, 0.046, 0x9babbe, windowGlass)
    b.block(sx, 1.076, z, 1.36, 0.063, 0.072, 0xc5c1b9)
    b.block(sx, 0.091, z, 1.36, 0.179, 0.081, granite, steel)
    for (const j of [-1, 1]) b.block(sx + j * 0.635, 1.414, z, 0.082, 2.83, 0.127, 0x585956, steel)
    b.block(sx, 3.58, z, 1.376, 1.47, 0.179, champagne, stone)
  }
  b.block(x, 3.581, z, 2.55, 1.468, 0.153, champagne, stone)
  b.block(x, 2.71, z, 5.321, 0.209, 0.266, dark, steel)
  b.stamp(plaque('HERBIS PLAZA  ent', '', '#1f2221', 'white', 604, 82), x, 2.712, z - 0.14, 1.87, 0.178, pi)
  b.stamp(dispatch, x, 2.711, z + 0.14, 2.983, 0.193)
  const doors = new T.Group()
  doors.position.set(x, 0, z - 0.357)
  doors.rotation.y = pi
  g.add(doors)
  const slide = cafeDoors(doors, 0, half)
  // The ceiling above the east lobby is a rectangular grid of glass
  // blocks, not part of the stair opening or an open hole in the roadway.
  const skyX = -218.754,
    skyZ = 153.69
  b.block(skyX, 4.256, skyZ, 4.872, 0.046, 2.51, 0xaacada, glow)
  for (let i = -10; i <= 10; i++) b.block(skyX + i * 0.243, 4.215, skyZ, 0.015, 0.084, 2.567, 0x8f998c, steel)
  for (let i = -5; i <= 5; i++) b.block(skyX, 4.217, skyZ + 0.252 * i, 4.931, 0.086, 0.013, 0x919b9d)
  for (const u of [-1, 1]) {
    b.block(skyX + u * 2.51, 4.216, skyZ, 0.145, 0.169, 2.827, grandGrey, steel)
    b.block(skyX, 4.216, skyZ + u * 1.334, 5.151, 0.169, 0.142, grandGrey, steel)
  }
  for (let i = 0; i < 5; i++) {
    for (const dx of [-2.584, 2.584]) downlight(b, -217.62 + dx, 4.239, 139.163 + i * 2.599, 0.212)
    downlight(b, -228.101 + i * 2.311, 4.239, 155.224, 0.233)
  }
  const info = b.at({ x: -223.312, z: 146.849, yaw: 0 })
  info.block(0, 1.935, 0, 2.617, 1.64, 0.091, metal, steel)
  info.stamp(way, -0.77, 1.936, 0.051, 0.987, 1.498)
  const busLift = print(449, 151, (c, w, h) => {
    c.fillStyle = wine
    c.fillRect(0, 0, w, h)
    drawArrow(c, 52, h * 0.5, 58, 'left', '#ffffff')
    label(c, 'バスのりば', 102, h * 0.36, 54, '#ffffff', 760, 'left', w - 120)
    label(c, 'BY ELEVATOR', 102, h * 0.74, 28, '#ffe6e0', 580, 'left', w - 120)
  })
  info.stamp(busLift, 0.496, 2.405, 0.052, 1.384, 0.484)
  info.stamp(
    plaque('関西空港　KIX', '大阪（伊丹） ITM', '#eeeae2', '#393730', 458, 237),
    0.496,
    1.669,
    0.052,
    1.384,
    0.899,
  )
  const detail = b.compile()
  return (p: Pos) => {
    const close = Math.hypot(p.x + 217.811, p.z - 150.95)
    g.visible = p.y < 0.2 && close < 91
    if (!g.visible) return
    detail.visible = close < 48
    slide(x - p.x, z - 0.357 - p.z, p.y + 6)
  }
}

const terracotta = moduleCanvas(768, 768, (c) => {
  const r = random(61)
  c.fillStyle = '#685a57'
  c.fillRect(0, 0, 768, 768)
  const tones = [
    '#d8c2ac',
    '#ac8171',
    '#b7977d',
    '#ad8b78',
    '#b4a297',
    '#ceab95',
    '#ae7664',
    '#bb8365',
    '#d8cab4',
  ]
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 12; j++) {
      const u = i * 64,
        v = j * 64
      c.fillStyle = tones[Math.floor(r() * tones.length)]
      c.fillRect(u + 1, v + 1, 62, 62)
      c.fillStyle = '#eee8d97a'
      c.fillRect(u + 1, v, 62, 1)
      c.fillRect(u, v + 1, 1, 62)
    }
  for (let i = 0; i < 10099; i++) {
    c.fillStyle = i % 2 ? '#77554116' : '#faf6ed19'
    c.fillRect(r() * 768, r() * 768, 1 + r() * 4, 2.3)
  }
})
terracotta.wrapS = terracotta.wrapT = T.RepeatWrapping
terracotta.repeat.set(0.2875, 0.2875)
terracotta.anisotropy = 8
const pavers = new T.MeshStandardMaterial({ map: terracotta, roughness: 0.671 })

function officeEntry(b: Shop) {
  const p = b.at(office)
  const lamp = (x: number) => {
    p.block(x, 2.112, 0.709, 0.142, 0.811, 0.109, brass, steel)
    p.round(x, 2.122, 0.794, 0.142, 0.749, 0xffc67b, glow)
    for (const d of [-1, 1]) {
      p.round(x, 2.122 + d * 0.39, 0.794, 0.176, 0.09, brass, steel)
      p.round(x, 2.122 + d * 0.46, 0.794, 0.122, 0.07, brass, steel)
      for (const k of [-1, 1]) p.round(x + d * 0.058, 2.122, 0.794 + k * 0.047, 0.012, 0.744, 0xad7a42, steel)
    }
    p.light(x, 1.872, 0.872, 0.742, 1.63)
  }
  p.block(0, 1.893, 0.021, 6.472, 3.892, 0.083, 0x928572, stone)
  p.block(0, 1.746, 0.191, 4.559, 3.436, 0.032, 0xebcf8e, glow)
  p.block(0, 0.228, 0.253, 4.316, 0.379, 0.059, 0x655543)
  for (const x of [-1.891, -0.455, 0.455, 1.891]) {
    p.block(x, 1.567, 0.236, 0.791, 2.555, 0.087, 0xc1ac93)
    p.block(x, 1.543, 0.296, 0.714, 2.475, 0.052, 0xa99072, steel)
    p.block(x, 1.543, 0.329, 0.011, 2.46, 0.012, 0x524435)
  }
  p.block(0, 2.962, 0.265, 4.389, 0.096, 0.226, 0xffe4a6, glow)
  // Closed private vestibule: the warm entrance is visible through the
  // glass, while the metre-deep reveal remains outside public navigation.
  for (const d of [-1, 1]) {
    const x = d * 2.654
    p.block(x, 2.03, 0.346, 1.246, 4.076, 0.647, granite, stone)
    for (let k = 0; k < 6; k++) p.block(x, 0.567 + k * 0.557, 0.671, 1.245, 0.01, 0.014, 0x626369)
    p.block(x, 0.128, 0.36, 1.246, 0.25, 0.676, 0x4e4f52)
    lamp(x)
    for (const i of [0.51, 1.502]) {
      p.block(d * i, 1.671, 0.503, 0.963, 3.293, 0.036, 0xa9bdc2, windowGlass)
      p.block(d * i, 1.27, 0.531, 0.956, 0.038, 0.034, 0xeee9dd, steel)
      p.block(d * i, 0.134, 0.51, 0.998, 0.201, 0.077, 0xc1b599, steel)
      p.block(d * i, 3.239, 0.514, 1, 0.144, 0.084, metal, steel)
    }
    p.block(d * 0.101, 1.231, 0.569, 0.061, 0.911, 0.087, brass, steel)
  }
  for (let j = -2; j <= 2; j++) p.block(j * 1.006, 1.68, 0.52, 0.041, 3.377, 0.067, 0xe2d8c6, steel)
  p.block(0, 3.645, 0.474, 4.149, 0.661, 0.611, 0x5e5b55, steel)
  p.stamp(plaque('HERBIS ENT', '', '', '#ffe6bc', 812, 142), 0, 3.762, 0.786, 3.124, 0.332)
  p.stamp(plaque('OFFICE TOWER', '', '', '#fff3cd', 512, 68), 0, 3.526, 0.786, 2.283, 0.139)
  p.block(0, 4.088, 1.485, 6.716, 0.177, 3.168, granite, stone)
  for (const s of [-1, 0, 1]) downlight(p, s * 1.527, 4.003, 1.533)
}

function terrace(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'ENT office terrace'
  g.position.set(herbisAxis.x, 6, herbisAxis.z)
  g.rotation.y = herbisAxis.yaw
  scene.add(g)
  const b = new Shop(g),
    kit = greeneryKit(g)
  const outline = new T.Shape(terraceRing.map(([u, v]) => new T.Vector2(u, -v)))
  const deck = new T.ExtrudeGeometry(outline, { depth: 0.274, bevelEnabled: false }).rotateX(-side)
  b.block(0, -0.267, 0, 1, 1, 1, 0xffffff, pavers, 0, 0, 0, deck)
  const rail = (x: number, z: number, X: number, Z: number) => {
    const angle = Math.atan2(z - Z, X - x),
      l = Math.hypot(X - x, Z - z)
    const k = b.at({ x: (x + X) / 2, z: (z + Z) / 2, yaw: angle })
    k.block(0, -0.211, 0, l + 0.029, 0.497, 0.156, champagne, stone)
    k.block(0, 0.076, 0, l + 0.013, 0.098, 0.144, 0xb8ae9d, steel)
    k.block(0, 1.076, 0, l + 0.016, 0.064, 0.096, metal, steel)
    k.block(0, 0.157, 0, l, 0.047, 0.061, grandGrey, steel)
    const n = Math.ceil(l / 1.375)
    for (let i = 0; i < n; i++) {
      const u = (i / n - 0.5) * l
      k.block(u, 0.558, 0, 0.064, 1.051, 0.081, 0x858687, steel)
      for (let j = 1; j <= 9; j++)
        k.block(u + ((j * l) / n) * 0.1, 0.614, 0, 0.023, 0.939, 0.035, metal, steel)
    }
  }
  for (const i of [0, 1, 2, 3, terraceRing.length - 1])
    rail(...terraceRing[i], ...terraceRing[(i + 1) % terraceRing.length])
  for (const [i, x] of borders.entries()) {
    b.block(x, 0.278, -0.482, 1.427, 0.531, 0.376, 0x6f6355, steel)
    b.block(x, 0.532, -0.482, 1.445, 0.081, 0.389, 0x958675)
    b.block(x, 0.581, -0.482, 1.376, 0.024, 0.334, 0x45392f)
    for (let j = -2; j <= 2; j++)
      b.block(
        x + j * 0.264,
        0.574,
        -0.47,
        0.36,
        0.58 + (i % 2 && j === 0 ? 0.324 : 0),
        0.271,
        0xbfd28f,
        kit.mat,
        0,
        0,
        0,
        kit.shrubbery,
      )
  }

  // On the street side the walked line is parallel to the short, angled
  // upper faces of the building. The façades retain their measured bends.
  const front = [
    [-22.366, 3.222],
    [9.027, 1.932],
    [20.451, 2.212],
    [29.645, 3.147],
    [37.44, 4.545],
  ]
  for (let i = 1; i < front.length; i++) {
    const [x, z] = front[i - 1],
      [X, Z] = front[i]
    const len = Math.hypot(X - x, Z - z)
    const k = b.at({ x: (x + X) / 2, z: (z + Z) / 2, yaw: Math.atan2(z - Z, X - x) + pi })
    const count = Math.ceil(len / 3.915),
      w = len / count
    k.block(0, 2.921, 0.011, len + 0.03, 5.831, 0.036, granite, stone)
    k.block(0, 5.743, 0.759, len + 0.11, 0.162, 1.598, champagne, stone)
    k.block(0, 5.642, 1.379, len, 0.041, 0.068, backlit, glow)
    for (let j = 0; j < count; j++) {
      const u = (j + 0.5 - count / 2) * w
      k.block(u, 0.42, 0.055, w - 0.012, 0.838, 0.067, 0xb7b2a6, stone)
      k.block(u, 0.115, 0.076, w, 0.213, 0.044, dark, steel)
      k.block(u, 5.049, 0.043, w - 0.021, 1.406, 0.06, 0xb9b7b1, stone)
      k.block(u, 2.592, 0.048, w - 0.125, 3.473, 0.094, 0x41464d, steel)
      k.block(u, 2.638, 0.094, w - 0.26, 3.256, 0.027, 0x474845, glaze)
      k.block(u, 3.797, 0.11, w - 0.28, 0.642, 0.024, j % 3 ? 0xd5b682 : 0x7b776b)
      for (const t of [-1, 0, 1]) k.block(u + t * w * 0.222, 2.64, 0.131, 0.039, 3.257, 0.037, metal, steel)
      k.block(u, 2.615, 0.138, w - 0.173, 3.331, 0.013, 0x889ba1, windowGlass)
      k.block(u - w / 2 + 0.124, 2.86, 0.057, 0.284, 5.716, 0.147, granite, stone)
      k.block(u, 4.266, 0.138, w - 0.063, 0.092, 0.039, 0x655c4c, steel)
    }
  }
  officeEntry(b)
  const detail = b.compile()
  return (p: Pos) => {
    const d = Math.hypot(p.x - herbisAxis.x, p.z - herbisAxis.z)
    g.visible = p.y > -1.5 && d < 253
    detail.visible = d < 102
  }
}
export function herbisWalk(scene: T.Scene) {
  const lower = lowerHall(scene),
    upper = terrace(scene)
  return (p: Pos) => {
    lower(p)
    upper(p)
  }
}
