import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  dark,
  glass,
  glow,
  label,
  random,
  solid,
  steel,
  steelGray,
  warm,
} from '../../../../core/art.ts'
import { greeneryKit } from './parkFlora.ts'
import { signMaterial, umedaFaceMaterial } from '../../signage/index.ts'
import {
  benches,
  skyGuide,
  skyLights,
  skyTree,
  towerWindows,
  wonderStalls,
  pools,
  banks,
  forestTrees,
} from './landmarkLayout.ts'

const pi = Math.PI,
  tau = 2 * pi
const aluminium = 0xdbe1e1

// Keep the annular soffit separate from the survey's dark roof imagery.
// The underside is a continuous structural plate spanning both tower cores.
function soffit(parent: T.Object3D) {
  const outline = new T.Shape()
  outline.moveTo(-26.65, -27.75)
  outline.lineTo(26.65, -27.75)
  outline.lineTo(26.65, 27.75)
  outline.lineTo(-26.65, 27.75)
  outline.closePath()
  const hole = new T.Path()
  hole.absarc(0, 0, 15.1, 0, tau, true)
  outline.holes.push(hole)
  const plate = new T.ExtrudeGeometry(outline, { depth: 1.32, curveSegments: 48, bevelEnabled: false })
  const map = canvas(1536, 1536, (c) => {
    const rand = random(173)
    c.fillStyle = '#364454'
    c.fillRect(0, 0, 1536, 1536)
    for (let i = 0; i < 1536; i += 48)
      for (let j = 0; j < 1536; j += 96) {
        c.fillStyle = ['#788b99', '#778599', '#758190', '#718193'][Math.floor(rand() * 4)]
        c.fillRect(i + 1, j + 1, 46, 94)
      }
    c.translate(768, 768)
    for (let r = 418; r < 720; r += 41) {
      c.lineWidth = 7
      c.strokeStyle = '#415363'
      c.beginPath()
      c.arc(0, 0, r, 0, tau)
      c.stroke()
    }
    for (let i = 0; i < 96; i++) {
      c.rotate(tau / 96)
      c.fillStyle = '#4a5a6a'
      c.fillRect(416, -2, 296, 4)
    }
  })
  map.repeat.setScalar(1 / 55.5)
  map.offset.setScalar(0.5)
  const slab = new T.Mesh(plate, new T.MeshBasicMaterial({ map }))
  slab.rotation.x = pi / 2
  slab.position.y = 154.92
  parent.add(slab)
}

// PLATEAU supplies the two tower solids. Coordinates here use the axis of
// their central opening: +X to Tower East, +Z to the forest and station.
function observationDeck(b: Batch) {
  soffit(b.parent)
  const n = 96
  const blue = 0x91dcff
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n,
      u = Math.cos(a),
      v = Math.sin(a)
    const U = Math.cos(a + tau / n),
      V = Math.sin(a + tau / n)
    function rim(r: number, y: number, d: number, tint: number, m: T.Material) {
      b.pipe(r * u, y, r * v, r * U, y, r * V, d, tint, m, true)
    }
    rim(18.54, 171.31, 0.19, blue, glow)
    for (const r of [15.36, 18, 21, 25.94]) rim(r, 153.5, 0.2, aluminium, steel)
    if (i % 2 === 0) {
      b.pipe(15.25 * u, 153.45, 15.25 * v, 26 * u, 153.45, 26 * v, 0.16, steelGray, steel, true)
      for (const r of [16.62, 22.42]) b.block(u * r, 153.31, v * r, 0.45, 0.17, 0.36, warm, glow, -a)
    }
    rim(20.79, 169.55, 0.25, 0x879bb0, steel)
    rim(14.82, 153.83, 0.32, aluminium, steel)
    rim(15, 153.32, 0.15, 0xffda92, glow)
    rim(17.98, 153.31, 0.18, blue, glow)
    if (i % 2 === 0) {
      b.pipe(14.55 * u, 153.77, 14.55 * v, 17.65 * u, 165.45, 17.65 * v, 0.16, aluminium, steel, true)
      b.pipe(14.88 * u, 153.74, 14.88 * v, 18.08 * u, 153.74, 18.08 * v, 0.25, steelGray, steel, true)
      b.block(19.5 * u, 169.85, 19.5 * v, 0.14, 1.08, 0.14, aluminium, steel)
    }
  }
  for (const s of [-1, 1]) {
    b.block(0, 154.68, s * 27.68, 52.72, 0.29, 0.42, aluminium, steel)
    b.block(0, 154.48, s * 27.7, 52.69, 0.098, 0.23, warm, glow)
    b.block(0, 161.24, s * 27.77, 36.72, 0.13, 0.16, blue, glow)
    for (let i = -9; i <= 9; i++) {
      b.block(i * 2, 157.75, s * 27.78, 0.11, 5.84, 0.17, steelGray, steel)
      b.block(i * 2, 160.32, s * 27.78, 1.66, 0.17, 0.12, i % 3 ? warm : blue, glow)
    }
    for (const side of [-1, 1]) {
      b.block(side * 35.7, 166.82, s * 26.88, 0.43, 0.48, 0.43, 0xff1824, glow)
      b.block(side * 27.52, 166.71, s * 27.79, 18.09, 0.11, 0.12, 0x9bcbef, glow)
    }
  }

  // Paired, parallel 35F-39F glass escalators. Each tube rises diagonally
  // for about 45 m. Leave a view straight up the centre of the crater.
  const tubes = new T.Group()
  tubes.position.set(-6.88, 149.97, -2.58)
  tubes.rotation.set(-Math.atan2(21.3, 39.91), Math.atan2(20.4, 34.3), 0, 'YXZ')
  b.parent.add(tubes)
  const lifts = new Batch(tubes)
  const hoop = new T.TorusGeometry(1.57, 0.087, 6, 20)
  const tube = new T.CylinderGeometry(1.54, 1.54, 45.22, 20, 1, true)
  for (const s of [-1, 1]) {
    const x = s * 1.86
    lifts.block(x, 0, 0, 1, 1, 1, 0xa2e6ff, glass, 0, pi / 2, 0, tube)
    lifts.block(x, -0.92, 0, 2.35, 0.45, 45.29, 0x8b9dac, steel)
    lifts.block(x, -1.17, 0, 1.53, 0.12, 45.29, 0x576e80, steel)
    for (const side of [-1, 1]) {
      lifts.block(x + side * 0.94, -0.33, 0, 0.18, 0.92, 45.27, aluminium, steel)
      lifts.block(x + side * 1.14, -0.96, 0, 0.087, 0.12, 45.28, 0x83cdff, glow)
      lifts.block(x + side * 0.94, 0.15, 0, 0.15, 0.1, 45.25, warm, glow)
      lifts.block(x + side * 1.47, 0.38, 0, 0.11, 0.12, 45.28, aluminium, steel)
    }
    for (let i = -9; i <= 9; i++) lifts.block(x, 0, i * 2.48, 1, 1, 1, aluminium, steel, 0, 0, 0, hoop)
    for (let i = -47; i <= 47; i++)
      lifts.block(x, -0.72, i * 0.47, 1.68, 0.19, 0.44, i % 3 ? 0x5d6874 : 0x94a4a1, steel, 0, 0.49)
  }
  lifts.finish()
}

function offices(b: Batch) {
  const rand = random(222)
  const window = new T.MeshBasicMaterial()
  const colors = [0xc2a580, 0x7a7981, 0xcab89b, 0x6c7e8c, 0x9d9078, 0x75878a]
  // Mullion lines sit just outside the measured planes; leave dark suites
  // unmodified so the original surface imagery shows through the grid.
  function face(x: number, z: number, length: number, turns: number, bottom: number, top: number) {
    const angle = (turns * pi) / 2,
      c = Math.cos(angle),
      s = Math.sin(angle)
    const n = Math.round(length / 2.67),
      step = length / n
    for (let j = 0; j <= n; j++) {
      const o = j * step - length / 2
      b.block(x + c * o, (bottom + top) / 2, z - s * o, 0.086, top - bottom, 0.12, 0x7c909e, steel, angle)
    }
    for (let y = bottom; y < top - 2.8; y += 4.02) {
      b.block(x, y, z, length, 0.135, 0.14, 0xa4b1ba, steel, angle)
      const fill = rand() * 0.67
      for (let i = 0; i < n; i++) {
        if (rand() >= fill) continue
        const o = step * (i + 0.5) - length / 2
        const X = x + c * o,
          Z = z - s * o
        const tone = colors[Math.floor(rand() * colors.length)]
        b.wall(X, y + 2.12, Z, step - 0.16, 2.48, angle, window, tone)
        b.block(
          X + s * 0.05,
          y + 2.97,
          Z + c * 0.05,
          step - 0.62,
          0.095,
          0.04,
          rand() < 0.65 ? warm : 0xccf2ff,
          glow,
          angle,
        )
      }
    }
  }
  for (const s of [-1, 1]) {
    const z = s < 0 ? -27.85 : 27.79,
      angle = s < 0 ? 2 : 0
    face(40.48, z, 28.61, angle, 14.3, 144)
    face(-40.66, z, 28.18, angle, 47.59, 144)
    face(-43.81, z, 34.51, angle, 18.12, 39.91)
    for (const x of [-54.82, -26.57, 26.13, 54.84]) {
      const y = x < -50 ? 47.5 : 14
      b.block(x, (y + 144.9) / 2, z, 0.41, 144.9 - y, 0.39, aluminium, steel)
      b.block(x, (y + 144.9) / 2, z + s * 0.22, 0.075, 144.9 - y, 0.06, 0x8cacc3, glow)
    }
    // The metallic recesses between the reflective inner tower faces.
    const x = s < 0 ? -26.45 : 26.02
    for (const offset of [-1, 1]) face(x, offset * 17.86, 18.94, -s, 18.25, 154.56)
  }
  face(54.96, 0, 55.29, 1, 14.3, 140.2)
  face(-54.96, 0, 55.29, -1, 47.59, 140.2)
  // Glazed lift shafts projecting into the plaza have their own, much
  // tighter grid separate from the curtain wall on the main office towers.
  for (const [x, z, w, h] of [
    [-17.35, -17.94, 5.89, 136.31],
    [16.45, 21.33, 3.26, 82.78],
  ]) {
    b.block(x, h / 2, z, w, h, 0.12, 0x486675, steel)
    for (const i of [-1, 0, 1]) {
      const X = x + i * (w / 2 - 0.08)
      b.block(X, h / 2, z + 0.13, 0.19, h, 0.19, aluminium, steel)
      b.block(X, h / 2, z + 0.24, 0.042, h, 0.043, 0x89c0d9, glow)
    }
    for (let y = 0.68; y < h; y += 4.02) {
      b.block(x, y, z + 0.17, w, 0.28, 0.17, steelGray, steel)
      b.block(x, y + 0.19, z + 0.18, w - 0.47, 0.055, 0.095, warm, glow)
      b.block(x, y + 2.01, z + 0.11, w, 0.061, 0.079, steelGray, steel)
    }
  }
  // Enclosed cross passage between the two 22F elevator banks.
  b.block(0, 88.65, -20.4, 29.28, 3.94, 3.24, 0x20304a, steel)
  for (const y of [86.81, 90.48]) {
    b.block(0, y, -20.4, 29.38, 0.48, 3.48, aluminium, steel)
    b.block(0, y, -18.61, 29.38, 0.11, 0.14, 0xb5edff, glow)
  }
  for (let i = 0; i < 16; i++) {
    const x = (i - 7.5) * 1.8
    b.block(x, 88.73, -18.73, 1.66, 2.86, 0.09, 0xa1a2a5, window)
    b.block(x, 89.82, -18.62, 1.63, 0.15, 0.07, warm, glow)
  }
}

function lobbies(b: Batch) {
  const map = canvas(1536, 512, (c) => {
    const light = c.createLinearGradient(0, 0, 0, 512)
    light.addColorStop(0, '#2d3c49')
    light.addColorStop(0.23, '#d4ba95')
    light.addColorStop(0.46, '#fff4d6')
    light.addColorStop(0.85, '#92806a')
    light.addColorStop(1, '#d1b28b')
    c.fillStyle = light
    c.fillRect(0, 0, 1536, 512)
    for (let i = 0; i < 9; i++) {
      const x = i * 175 + 59
      c.fillStyle = '#473d35'
      c.fillRect(x, 186, 147, 213)
      c.fillStyle = '#868074'
      c.fillRect(x + 4, 190, 68, 209)
      c.fillRect(x + 76, 190, 67, 209)
      c.fillStyle = '#fffce8'
      c.fillRect(x + 42, 163, 62, 11)
      c.fillRect(x, 115, 136, 7)
      c.fillStyle = '#706657'
      c.fillRect(x - 25, 142, 8, 260)
      c.fillStyle = '#fff4da'
      c.fillRect(x - 14, 178, 8, 203)
    }
    for (let j = -2; j <= 2; j++) {
      const x = 768 + j * 345
      c.fillStyle = '#fffef7'
      c.fillRect(x - 82, 44, 164, 14)
      c.fillStyle = '#564c43'
      c.fillRect(x - 47, 51, 94, 389)
      c.fillStyle = '#b9aca0'
      c.fillRect(x - 42, 54, 68, 384)
      c.fillStyle = '#f1dabc'
      c.fillRect(x - 27, 55, 21, 382)
    }
    c.fillStyle = '#27282b'
    c.fillRect(461, 340, 587, 98)
    c.fillStyle = '#e9cd9c'
    c.fillRect(485, 353, 536, 73)
    label(c, 'INFORMATION', 755, 387, 26, '#3b2d1b', 600, 'center')
  })
  const interior = new T.MeshBasicMaterial({ map })
  const plaque = canvas(1536, 128, (c) => {
    label(c, 'U M E D A    S K Y    B U I L D I N G', 768, 64, 79, '#ffedcb', 500, 'center', 1480)
  })
  const letters = new T.MeshBasicMaterial({ map: plaque, alphaTest: 0.3, color: new T.Color(2, 2, 2) })
  const names = [
    umedaFaceMaterial(
      { jp: 'タワーイースト', en: 'TOWER EAST', align: 'center' },
      5.18,
      0.92,
      'sky',
      'Sky Building Tower East',
    ),
    umedaFaceMaterial(
      { jp: 'タワーウエスト', en: 'TOWER WEST', align: 'center' },
      5.18,
      0.92,
      'sky',
      'Sky Building Tower West',
    ),
  ]
  function panes(x: number, z: number, yaw: number, width: number, tower: number) {
    const s = Math.sin(yaw),
      c = Math.cos(yaw)
    function strip(
      u: number,
      y: number,
      depth: number,
      w: number,
      h: number,
      d: number,
      tint: number,
      material: T.Material = steel,
    ) {
      b.block(x + u * c + s * depth, y, z - u * s + c * depth, w, h, d, tint, material, yaw)
    }
    const count = Math.round(width / 1.84)
    strip(0, 6.42, -0.04, width, 12.84, 0.066, 0x21384b)
    for (let row = 0; row < 3; row++) {
      const y = 4.24 * row
      const rooms = Math.round(width / 11.5)
      for (let i = 0; i < rooms; i++) {
        const u = width * ((i + 0.5) / rooms - 0.5)
        b.wall(
          x + u * c + 0.02 * s,
          y + 2.08,
          z - u * s + 0.02 * c,
          width / rooms - 0.02,
          4.12,
          yaw,
          interior,
          row ? 0x7a8492 : 0xf1e1ce,
        )
      }
      strip(0, y + 2.08, 0.37, width, 4.16, 0.04, 0x96bfce, glass)
      strip(0, y + 4.19, 0.35, width, 0.24, 0.34, aluminium)
      strip(0, y + 3.98, 0.28, width, 0.068, 0.12, warm, glow)
      strip(0, y + 3.12, 0.44, width, 0.093, 0.12, steelGray)
    }
    for (let i = 0; i <= count; i++) {
      const u = width * (i / count - 0.5)
      strip(u, 6.47, 0.46, 0.11, 12.93, 0.18, aluminium)
      strip(u, 1.12, 0.51, 0.16, 0.14, 0.03, 0xf9eee2, glow)
      if (i % 3 === 0) {
        strip(u, 6.47, 0.59, 0.21, 12.93, 0.2, 0x86929a)
        strip(u, 2.03, 0.7, 0.043, 3.95, 0.04, 0xf8cc84, glow)
      }
    }
    for (const y of [0.11, 2.91]) strip(0, y, 0.47, width, 0.17, 0.12, aluminium)
    if (tower < 0) return
    strip(0, 4.35, 1.62, 12.3, 0.27, 3.67, 0x777d82)
    strip(0, 4.16, 3.39, 12.21, 0.083, 0.092, warm, glow)
    strip(0, 3.57, 0.66, 5.27, 0.97, 0.16, dark)
    b.wall(x + 0.75 * s, 3.57, z + 0.75 * c, 5.18, 0.92, yaw, names[tower])
    for (const side of [-1, 1]) {
      const X = x + c * side * 5.41,
        Z = z - s * side * 5.41
      b.pipe(X + 0.58 * s, 6.59, Z + 0.58 * c, X + 3.18 * s, 4.46, Z + 3.18 * c, 0.086, aluminium, steel)
    }
    for (let j = -4; j <= 4; j++) strip(j * 1.36, 4.2, 1.8, 0.12, 0.045, 1.86, warm, glow)
  }
  for (const row of towerWindows) panes(...row)
  b.block(33.92, 10.73, 28.64, 28.54, 3.74, 0.41, 0x202834, steel)
  b.wall(33.92, 10.73, 28.87, 26.9, 2.27, 0, letters)
  b.block(55.81, 10.73, 0, 0.41, 3.74, 28.54, 0x202834, steel)
  b.wall(56.04, 10.73, 0, 26.9, 2.27, pi / 2, letters)
  b.wall(0, 10.74, -21.88, 19.93, 1.61, 0, letters)
  b.block(0, 10.74, -22, 22, 2.83, 0.19, 0x202834, steel)
  for (const z of [30.1, 33.92, 34.19, 38.89])
    b.block(38.5, 0.013, z, 114.3, 0.012, z < 31 || z > 38 ? 0.31 : 0.055, 0x726d63)
}

function streetLevel(b: Batch) {
  const [x, z] = skyGuide
  const name = umedaFaceMaterial(
    { jp: '梅田スカイビル', en: 'UMEDA SKY BUILDING', align: 'center' },
    2.51,
    0.67,
    'sky',
    'Sky Building monolith title',
  )
  const entrance = umedaFaceMaterial(
    { jp: '空中庭園展望台', en: 'KUCHU TEIEN OBSERVATORY', arrow: 'up' },
    2.51,
    0.67,
    'sky',
    'Sky Building monolith observatory',
  )
  const backStation = umedaFaceMaterial(
    { jp: 'JR大阪駅・うめきた公園', en: 'JR Osaka Station / Umekita Park', badges: ['JR'], arrow: 'up' },
    2.51,
    0.67,
    'umedaTransit',
    'Sky Building monolith return',
  )
  const forestSign = umedaFaceMaterial(
    { jp: '中自然の森', en: 'NAKA-SHIZEN NO MORI', align: 'center' },
    2.51,
    0.63,
    'grandGreen',
    'Sky Building monolith forest',
  )
  const canopySign = umedaFaceMaterial(
    { jp: '空中庭園展望台', en: 'KUCHU TEIEN OBSERVATORY', arrow: 'up' },
    10.64,
    1.91,
    'sky',
    'Sky Building Observatory canopy',
  )
  b.block(x, 2.12, z, 0.46, 4.24, 2.68, 0x34424e, steel)
  for (const side of [-1, 1]) {
    const yaw = (side * pi) / 2
    b.wall(x + side * 0.24, 3.6, z, 2.51, 0.67, yaw, name)
    b.wall(x + side * 0.24, 2.84, z, 2.51, 0.67, yaw, side > 0 ? entrance : backStation)
    b.wall(x + side * 0.24, 2.15, z, 2.51, 0.63, yaw, forestSign)
  }
  b.block(x, 4.21, z, 0.55, 0.075, 2.7, warm, glow)
  b.block(x, 0.14, z, 0.69, 0.28, 2.84, 0x9aa0a1)
  contact(b, x, 0, z, 1.76, 4.46)
  for (const [X, Z] of skyLights) {
    b.pipe(X, 0, Z, X, 0.61, Z, 0.34, dark, steel)
    b.pipe(X, 0.6, Z, X, 3.72, Z, 0.14, steelGray, steel)
    b.pipe(X, 3.49, Z, X, 4.47, Z, 0.36, warm, glow)
    for (const y of [3.48, 3.65, 4.33, 4.46]) b.pipe(X, y, Z, X, y + 0.043, Z, 0.43, dark, steel)
    b.pipe(X, 4.52, Z, X, 4.59, Z, 0.69, steelGray, steel)
    contact(b, X, 0, Z, 1.2, 1.2)
  }
  for (const [X, Z] of benches) {
    for (const side of [-1, 1]) b.block(X + 0.86 * side, 0.23, Z, 0.27, 0.46, 0.55, 0x838080)
    for (let i = -3; i <= 3; i++)
      b.block(X, 0.48, Z + i * 0.098, 2.29, 0.086, 0.089, i % 2 ? 0x9f754a : 0xbc935c)
    b.block(X, 0.36, Z - 0.22, 1.69, 0.044, 0.078, warm, glow)
    contact(b, X, 0, Z, 3.12, 1.73)
  }
  b.block(0, 4.92, -20.84, 18.4, 0.36, 4.9, aluminium, steel)
  b.block(0, 4.75, -18.38, 18.5, 0.059, 0.11, warm, glow)
  b.block(0, 5.89, -18.72, 10.8, 1.99, 0.21, dark, steel)
  b.wall(0, 5.91, -18.58, 10.64, 1.91, 0, canopySign)
}

function forest(b: Batch) {
  const rand = random(3667)
  const ripples = canvas(256, 256, (c) => {
    c.fillStyle = '#8080ff'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) {
      const x = rand() * 256,
        y = rand() * 256
      c.fillStyle = rand() < 0.5 ? '#5f57f4' : '#9ab3f6'
      c.fillRect(x, y, 1 + rand() * 13, 0.5 + rand() * 1.6)
    }
  })
  ripples.colorSpace = T.NoColorSpace
  ripples.wrapS = ripples.wrapT = T.RepeatWrapping
  ripples.repeat.set(3, 5)
  const water = new T.MeshStandardMaterial({
    normalMap: ripples,
    normalScale: new T.Vector2(0.47, 0.51),
    roughness: 0.138,
    metalness: 0.56,
    emissive: 0x0c2d36,
  })
  const drops = canvas(256, 512, (c) => {
    c.fillStyle = '#21455299'
    c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 970; i++) {
      const x = rand() * 256,
        y = rand() * 512,
        h = 5 + rand() * 149
      c.fillStyle = rand() < 0.7 ? '#9fdded7e' : '#daf6ffbd'
      c.fillRect(x, y, 1.6, h)
      c.fillRect(x, y - 512, 1.6, h)
    }
  })
  drops.wrapT = T.RepeatWrapping
  const falls = new T.MeshBasicMaterial({
    map: drops,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const { mat: foliage, trees, grass, shrubbery } = greeneryKit(b.parent)
  const curtain = new T.PlaneGeometry()
  const stone = [0x6e7771, 0x536056, 0x666154, 0x544e47]
  let bankIndex = 0
  for (const [left, right] of pools) {
    const width = right - left,
      x = (left + right) / 2
    for (const [start, end] of banks) {
      const length = end - start,
        z = (start + end) / 2
      b.block(x, 0.042, z, width, 0.119, length, 0x42727c, water)
      for (const X of [left, right]) {
        b.block(X, 0.16, z, 0.18, 0.31, length, 0x8e8e87)
        b.block(X, 0.26, z, 0.194, 0.039, length - 0.3, warm, glow)
        for (let j = 0; j < 14; j++) {
          const Z = start + 0.48 + (j * (length - 0.96)) / 13
          const dx = (X === left ? 1 : -1) * (0.42 + rand() * 0.4)
          const h = 0.21 + rand() * 0.94
          b.dot(X + dx, 0.08 + h * 0.18, Z, 1.12, h, 1.06, stone[j % 4], solid, true)
          if (rand() > 0.44) {
            const s = 0.55 + rand() * 0.38
            const reed = j % 3 === 0
            b.block(
              X + dx,
              h * 0.36,
              Z,
              s,
              reed ? s * 0.95 : s * 0.72,
              s,
              reed ? 0xcab677 : j % 2 ? 0x99ae76 : 0x7e8f61,
              foliage,
              rand() * tau,
              0,
              0,
              reed ? grass : shrubbery,
            )
          }
        }
      }
      for (const Z of [start, end]) b.block(x, 0.14, Z, width, 0.28, 0.2, 0x797b78)
      // Face the falls toward the central bridge rather than the boundary.
      const dir = start < 50 ? 1 : -1
      const bank = dir > 0 ? start : end
      for (const side of [-1, 1]) {
        const s = 0.52 + rand() * 0.26
        const kind = [0, 1, 3, 2][bankIndex++ % 4]
        const tx = x + side * (width / 2 - 1.2)
        const tz = bank + dir * (length - 1.45)
        b.block(tx, 0.18, tz, s * 0.78, s, s * 0.78, kind === 0 ? 0xd9e8c5 : 0xfff1dc, foliage, rand() * tau, 0, 0, trees[kind])
      }
      // Tiered basalt banks and a recirculating curtain below the trees.
      for (let i = 0; i < 3; i++) {
        const h = 0.78 * i + 0.49
        b.block(x, h / 2, bank + dir * (1.83 - i * 0.31), width - 1.9, h, 1.76, stone[i])
        for (const s of [-1, 1])
          b.dot(
            x + s * 2.25,
            h * 0.93,
            bank + dir * (2.42 - i * 0.27),
            1.78,
            1.18,
            1.56,
            stone[3 - i],
            solid,
            true,
          )
      }
      for (let j = 0; j < 12; j++) {
        const X = left + 0.61 + ((width - 1.22) * j) / 11
        const Z = bank + dir * (0.88 + rand() * 0.54)
        const h = 1.71 + rand() * 0.75
        b.dot(X, h / 2, Z, 1.61, h, 1.73, stone[j % 4], solid, true)
        const s = 0.68 + rand() * 0.34
        b.block(
          X,
          h * 0.88,
          Z,
          s,
          s * 0.78,
          s,
          j % 3 === 0 ? 0xc2ab70 : j % 3 === 1 ? 0x91a66f : 0xa5744a,
          foliage,
          rand() * tau,
          0,
          0,
          j % 3 === 0 ? grass : shrubbery,
        )
      }
      b.block(x, 1.12, bank + dir * 2.49, 3.3, 2.36, 1, 0xb8e5ef, falls, 0, -dir * 0.36, 0, curtain)
      b.block(x, 0.15, bank + dir * 2.96, 3.65, 0.085, 0.21, 0x7bc2e4, glow)
      for (let i = 0; i < 45; i++)
        b.dot(
          x + (rand() - 0.5) * 3.7,
          0.16,
          bank + dir * (2.98 + rand() * 0.42),
          0.22,
          0.14,
          0.28,
          0x91cbd1,
          glow,
          true,
        )
    }
  }
  for (const [idx, [x, z]] of forestTrees.entries()) {
    const kind = [0, 1, 3, 0, 2, 3, 1, 0][idx % 8]
    const s = 0.56 + rand() * 0.34
    const w = s * (0.68 + rand() * 0.22)
    b.block(x, 0, z, w, s, w, kind === 0 ? 0xd9e9c7 : 0xfff3de, foliage, rand() * tau, 0, 0, trees[kind])
    contact(b, x, 0.016, z, 2.8 * w, 2.8 * w)
  }
  for (const z of [47, 62.5]) {
    for (const x of [-2.84, 2.84]) {
      b.block(x, 1, z, 0.11, 0.09, 9.23, 0xc6bba2, steel)
      b.block(x, 0.51, z, 0.04, 0.92, 9.21, 0xa7c9ce, glass)
      for (let i = -3; i <= 3; i++) b.block(x, 0.52, z + i * 1.52, 0.08, 1.04, 0.08, steelGray, steel)
    }
  }
  return (time: number) => {
    if (!b.parent.visible) return
    ripples.offset.set((time * 0.054) % 1, (time * 0.137) % 1)
    drops.offset.y = (time * 1.18) % 1
  }
}

// UMEDA SKY BUILDING Christmas 2026 ("THE STARLIGHT TOWN", 2026-11-13 to 12-25, 12:00-23:00):
// 25 m giant LED mapping symbol tree in Wonder Square + 4 European timber Hütte market stalls.
function wonderChristmas(midBatch: Batch, nearBatch: Batch, midGroup: T.Group) {
  const { x: tx, z: tz } = skyTree
  // 1. Stepped octagonal Starlight dais & illuminated bilingual stage plaque (near)
  contact(nearBatch, tx, 0.015, tz, 7.6, 7.6)
  nearBatch.pipe(tx, 0, tz, tx, 0.36, tz, 3.2, 0x1a2335, steel)
  nearBatch.pipe(tx, 0.36, tz, tx, 0.44, tz, 3.04, 0xffdf99, glow)
  nearBatch.pipe(tx, 0.44, tz, tx, 0.78, tz, 2.94, 0x22304a, steel)
  nearBatch.pipe(tx, 0.78, tz, tx, 0.84, tz, 2.98, 0xd9b366, steel)
  nearBatch.block(tx, 0.92, tz + 3.06, 2.16, 0.74, 0.1, 0x182236, steel)
  nearBatch.wall(
    tx,
    0.92,
    tz + 3.12,
    2.04,
    0.64,
    0,
    signMaterial(
      'sky-christmas-2026-plaque',
      2.04,
      0.64,
      (c, w, h) => {
        c.fillStyle = '#111b30'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#e6c172'
        c.lineWidth = 4
        c.strokeRect(5, 5, w - 10, h - 10)
        label(c, 'UMEDA SKY BUILDING Christmas 2026', w * 0.5, h * 0.27, h * 0.19, '#f7da8c', 800, 'center', w * 0.92)
        label(c, 'THE STARLIGHT TOWN  ·  25m SYMBOL TREE', w * 0.5, h * 0.57, h * 0.16, '#ffffff', 700, 'center', w * 0.92)
        label(c, '2026.11.13 – 12.25   12:00–23:00   Wonder Square', w * 0.5, h * 0.83, h * 0.13, '#b8d7f5', 560, 'center', w * 0.92)
      },
      { pxPerMeter: 260, lit: true, name: 'Umeda Sky Christmas 2026 plaque', theme: 'sky', role: 'directory' },
    ),
  )

  // 2. Towering 25 m conical LED symbol tree visible from across Umekita Park (mid)
  const coneGeo = new T.CylinderGeometry(0.54, 1, 1, 18)
  const treeMat = new T.MeshStandardMaterial({ color: 0x1e4a38, roughness: 0.78, emissive: 0x0b1f18 })
  for (let tier = 0; tier < 16; tier++) {
    const f = tier / 15
    const y0 = 0.86 + tier * 1.44
    const h = 1.72 - f * 0.18
    const r = 3.05 * (1 - f * 0.88)
    const tint = tier % 2 === 0 ? 0x204f3b : 0x1a3e38
    midBatch.block(tx, y0 + h * 0.5, tz, r, h, r, tint, treeMat, tier * 0.31, 0, 0, coneGeo)
    if (tier < 15) midBatch.pipe(tx, y0 + 0.08, tz, tx, y0 + 0.14, tz, r * 0.99, 0xf2cf7d, glow)
  }
  // Radiant 1.9 m Bethlehem Starlight crown finial at y = 24.75 m
  midBatch.block(tx, 24.75, tz, 0.18, 1.85, 0.14, 0xfff0b2, glow)
  midBatch.block(tx, 24.75, tz, 1.85, 0.18, 0.14, 0xfff0b2, glow)
  midBatch.block(tx, 24.75, tz, 0.14, 1.85, 0.18, 0xfff0b2, glow)
  midBatch.block(tx, 24.75, tz, 1.24, 1.24, 0.12, 0xffd978, glow, 0, 0, pi / 4)
  midBatch.block(tx, 24.75, tz, 0.12, 1.24, 1.24, 0xffd978, glow, 0, pi / 4, 0)
  midBatch.dot(tx, 24.75, tz, 0.58, 0.58, 0.58, 0xfffbe0, glow)

  // Single-draw-call GPU-instanced animated Starlight LED mapping array (840 tightly-fitted pixel gems)
  const ledCount = 840
  const gemGeo = new T.OctahedronGeometry(0.072, 0)
  const gemMat = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
  const leds = new T.InstancedMesh(gemGeo, gemMat, ledCount)
  leds.name = 'Sky Building Starlight LEDs'
  leds.frustumCulled = false
  midGroup.add(leds)
  const m4 = new T.Matrix4()
  const pos = new T.Vector3()
  const quat = new T.Quaternion()
  const scl = new T.Vector3(1, 1, 1)
  const ledMeta: { frac: number; angle: number }[] = []
  for (let i = 0; i < ledCount; i++) {
    const frac = (i + 0.5) / ledCount
    const y = 0.98 + frac * 22.9
    // Interpolate exact outer radius on the host cone tier so every LED hugs the foliage tightly
    const tierFloat = Math.min(15.99, Math.max(0, (y - 0.86) / 1.44))
    const tier = Math.floor(tierFloat)
    const localT = tierFloat - tier
    const f = tier / 15
    const rBase = 3.05 * (1 - f * 0.88)
    const r = rBase * (1 - localT * 0.44) + 0.045
    const angle = frac * tau * 26 + (i % 7) * 0.31
    pos.set(tx + Math.cos(angle) * r, y, tz + Math.sin(angle) * r)
    const s = 0.82 + (1 - frac) * 0.38
    scl.set(s, s, s)
    m4.compose(pos, quat, scl)
    leds.setMatrixAt(i, m4)
    ledMeta.push({ frac, angle })
  }
  leds.instanceMatrix.needsUpdate = true
  const palette = [new T.Color(0xffe796), new T.Color(0x5ec2ff), new T.Color(0xfffaf0), new T.Color(0x63e8c9)]
  const curCol = new T.Color()
  const animateLeds = (time: number) => {
    if (!midGroup.visible) return
    const phase = T.MathUtils.euclideanModulo(-time * 0.36, palette.length)
    for (let i = 0; i < ledCount; i++) {
      const { frac, angle } = ledMeta[i]
      const wave = (frac * 3.4 + angle * 0.08 + phase) % palette.length
      const idx = Math.floor(wave)
      const mix = wave - idx
      curCol.copy(palette[idx]).lerp(palette[(idx + 1) % palette.length], mix)
      const sparkle = 0.85 + 0.35 * Math.sin(time * 2.8 + i * 1.7)
      curCol.multiplyScalar(sparkle)
      leds.setColorAt(i, curCol)
    }
    if (leds.instanceColor) leds.instanceColor.needsUpdate = true
  }
  animateLeds(0)

  // 3. Wonder Christmas Marche — 4 European timber Hütte wooden market stalls (near)
  const timber = 0x996542
  const darkWood = 0x5c3b25
  const snowWhite = 0xf0f4f8
  const firGreen = 0x245a40
  for (const [idx, stall] of wonderStalls.entries()) {
    const { x, z, yaw, title, sub, banner, accent } = stall
    const s = Math.sin(yaw),
      c = Math.cos(yaw)
    const put = (
      u: number,
      y: number,
      v: number,
      w: number,
      h: number,
      d: number,
      tint: number,
      mat: T.Material = solid,
      pitch = 0,
      roll = 0,
    ) => nearBatch.block(x + u * c + v * s, y, z - u * s + v * c, w, h, d, tint, mat, yaw, pitch, roll)

    contact(nearBatch, x, 0.015, z, 4.9, 3.4)
    // Lower cedar counter wall & timber side/back enclosure
    put(0, 0.52, 0, 3.96, 1.04, 2.26, timber)
    put(0, 1.06, 0.06, 4.04, 0.07, 2.38, darkWood)
    put(0, 1.76, -0.98, 3.96, 1.38, 0.24, timber)
    for (const side of [-1, 1]) {
      put(side * 1.88, 1.76, 0, 0.2, 1.38, 2.26, timber)
      put(side * 1.94, 1.32, 1.1, 0.14, 2.48, 0.14, darkWood)
    }
    // Warm cozy interior backwall with wooden display shelves, holiday wares & under-eave counter light
    put(0, 1.76, -0.82, 3.46, 1.18, 0.04, 0xe8b976, glow)
    for (const sy of [1.46, 1.86]) put(0, sy, -0.72, 3.36, 0.055, 0.18, darkWood)
    for (let k = -4; k <= 4; k++) {
      const col = (k + idx) % 3 === 0 ? 0xb82e3b : (k + idx) % 3 === 1 ? 0x1e4d37 : accent
      put(k * 0.36, 1.56, -0.71, 0.12, 0.15, 0.12, col, steel)
      if (k % 2 === 0) put(k * 0.36, 1.97, -0.71, 0.14, 0.16, 0.12, 0xf2e4cc, steel)
    }
    put(0, 2.36, 0.92, 3.6, 0.04, 0.08, 0xffe4aa, glow)
    for (let k = -3; k <= 3; k++) {
      const col = (k + idx) % 2 === 0 ? 0xb82e3b : accent
      put(k * 0.44, 1.18, 0.72, 0.14, 0.16, 0.14, col, steel)
    }
    // Pitched Alpine gable roof with snow-frosted eaves
    put(0, 2.94, 0.68, 4.34, 0.12, 1.62, darkWood, solid, 0.44)
    put(0, 2.94, -0.68, 4.34, 0.12, 1.62, darkWood, solid, -0.44)
    put(0, 3.01, 0.68, 4.36, 0.05, 1.56, snowWhite, solid, 0.44)
    put(0, 3.01, -0.68, 4.36, 0.05, 1.56, snowWhite, solid, -0.44)
    put(0, 3.38, 0, 4.38, 0.14, 0.22, snowWhite)
    // Evergreen garland & warm golden fairy bulbs along front eave
    put(0, 2.44, 1.24, 3.98, 0.14, 0.14, firGreen)
    for (let k = -3; k <= 3; k++) put(k * 0.56, 2.38, 1.34, 0.075, 0.075, 0.075, 0xffe49c, glow)
    // Backlit bilingual Wonder Christmas Marche wooden chalet signboard
    put(0, 2.74, 1.24, 3.54, 0.52, 0.08, darkWood, steel)
    const signMat = signMaterial(
      `wonder-hutte-${idx}`,
      3.42,
      0.46,
      (ctx, w, h) => {
        ctx.fillStyle = banner
        ctx.fillRect(0, 0, w, h)
        ctx.strokeStyle = '#f0cc78'
        ctx.lineWidth = 4
        ctx.strokeRect(4, 4, w - 8, h - 8)
        label(ctx, title, w * 0.5, h * 0.39, h * 0.36, '#fffaf0', 800, 'center', w * 0.92)
        label(ctx, sub, w * 0.5, h * 0.77, h * 0.23, '#f6dfb0', 620, 'center', w * 0.92)
      },
      { pxPerMeter: 220, lit: true, name: `Wonder Marche ${title}`, theme: 'sky', role: 'fascia' },
    )
    nearBatch.wall(x + 1.29 * s, 2.74, z + 1.29 * c, 3.42, 0.46, yaw, signMat)
  }

  // 4. Warm golden overhead fairy-light strands spanning between west & east Hütte rows (y >= 4.65 m)
  for (const lz of [12.6, 16.8, 21.0]) {
    for (const side of [-1, 1]) nearBatch.pipe(side * 7.2, 3.05, lz, side * 7.2, 5.05, lz, 0.045, darkWood, steel)
    let px = -7.2,
      py = 5.02
    for (let k = 1; k <= 12; k++) {
      const t = k / 12
      const nx = -7.2 + t * 14.4
      const ny = 5.02 - 0.38 * 4 * t * (1 - t)
      nearBatch.pipe(px, py, lz, nx, ny, lz, 0.014, 0x2c2824, steel)
      if (k < 12) nearBatch.block(nx, ny - 0.055, lz, 0.08, 0.08, 0.08, k % 2 ? 0xffe49c : 0xffca7a, glow)
      px = nx
      py = ny
    }
  }
  return animateLeds
}

export function skyBuilding(silhouette: T.Group, mid: T.Group, ground: T.Group) {
  const crown = new Batch(silhouette),
    walls = new Batch(mid),
    near = new Batch(ground)
  observationDeck(crown)
  offices(walls)
  lobbies(near)
  streetLevel(near)
  const animateWater = forest(near)
  const animateLeds = wonderChristmas(walls, near, mid)
  crown.finish()
  walls.finish()
  near.finish()
  return (time: number) => {
    animateWater(time)
    animateLeds(time)
  }
}
