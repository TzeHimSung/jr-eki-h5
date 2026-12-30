import * as T from 'three'
import { canvas, contact, glow, label, moduleCanvas, random, solid, steel } from '../../../../core/art.ts'
import { localPoint, rampPoint, type Point, type Ramp } from '../../../../core/world.ts'
import { pi, print, Shop, side } from '../interiors/interiorArt.ts'
import { d31, maruAt, itmCoach, northRack, stoneMarker, u3, u3Apron, u3Kerb } from './marubiruLayout.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'
import { tactile } from '../underground/metroTactile.ts'

const silver = 0xa6a5a2,
  black = 0x25262b,
  chalk = 0xdcded9
const wheel = new T.TorusGeometry(0.301, 0.021, 6, 26)
const rim = new T.TorusGeometry(0.272, 0.012, 4, 24)
function bicycle(b: Shop, tone: number, basket: boolean) {
  for (const k of [-1, 1]) {
    const z = k * 0.513
    b.block(0, 0.353, z, 1, 1, 1, 0x222324, solid, side, 0, 0, wheel)
    b.block(0, 0.353, z, 1, 1, 1, 0xbdbbb6, steel, side, 0, 0, rim)
    b.pipe(-0.082, 0.353, z, 0.082, 0.353, z, 0.041, silver, steel)
    for (let i = 0; i < 12; i++) {
      const a = (pi * i) / 6
      b.pipe(
        i % 2 ? 0.041 : -0.041,
        0.353,
        z,
        0,
        0.353 + 0.27 * Math.cos(a),
        z + 0.27 * Math.sin(a),
        0.007,
        silver,
        steel,
      )
    }
    b.pipe(k * 0.062, 0.353, -0.513, k * 0.05, 0.78, -0.187, 0.023, tone, steel)
    b.pipe(k * 0.062, 0.353, -0.513, k * 0.049, 0.336, -0.038, 0.028, tone, steel)
    b.pipe(k * 0.062, 0.353, 0.513, k * 0.052, 0.766, 0.372, 0.028, tone, steel)
    b.pipe(k * 0.051, 0.799, -0.344, k * 0.051, 0.811, -0.717, 0.018, silver, steel)
    b.pipe(k * 0.062, 0.353, -0.513, k * 0.051, 0.811, -0.665, 0.017, silver, steel)
  }
  b.pipe(0, 0.339, -0.047, 0, 0.773, -0.188, 0.051, tone, steel)
  b.pipe(0, 0.36, -0.051, 0, 0.457, 0.186, 0.064, tone, steel)
  b.pipe(0, 0.457, 0.186, 0, 0.76, 0.377, 0.064, tone, steel)
  b.pipe(0, 0.752, -0.19, 0, 0.89, -0.213, 0.03, silver, steel)
  b.pipe(0, 0.754, 0.375, 0, 1.011, 0.314, 0.042, silver, steel)
  b.soft(0, 0.916, -0.196, 0.198, 0.083, 0.219, black)
  b.pipe(-0.239, 1.054, 0.252, 0.239, 1.054, 0.252, 0.032, silver, steel)
  b.pipe(0, 1.011, 0.314, 0, 1.054, 0.252, 0.032, silver, steel)
  b.pipe(-0.08, 0.351, -0.054, 0.083, 0.351, -0.054, 0.229, 0x48494a, steel)
  b.block(0, 0.796, -0.692, 0.062, 0.037, 0.051, 0xb34430)
  for (const k of [-1, 1]) {
    b.pipe(0.232 * k, 1.054, 0.28, 0.261 * k, 1.054, 0.124, 0.044, black)
    b.block(k * 0.139, 0.354 + 0.123 * k, -0.05, 0.117, 0.024, 0.065, black)
    b.pipe(k * 0.073, 0.354, -0.054, k * 0.095, 0.354 + 0.123 * k, -0.054, 0.021, silver, steel)
  }
  if (basket) {
    b.block(0, 0.786, 0.579, 0.356, 0.031, 0.291, black)
    for (const y of [0.838, 0.889, 0.943, 0.996]) {
      for (const k of [-1, 1]) {
        b.block(0, y, 0.579 + 0.151 * k, 0.383, 0.014, 0.014, black)
        b.block(0.185 * k, y, 0.579, 0.016, 0.014, 0.298, black)
      }
    }
    for (const k of [-1, 1]) {
      for (let i = -3; i <= 3; i++) b.block(i * 0.059, 0.889, 0.579 + 0.151 * k, 0.013, 0.208, 0.013, black)
      for (let i = -2; i <= 2; i++) b.block(0.185 * k, 0.889, 0.579 + i * 0.051, 0.014, 0.208, 0.014, black)
    }
  }
  contact(b, 0, 0.03, 0, 0.84, 2.071)
}
function cycleParking(b: Shop, count: number, length: number) {
  const tones = [0x245b75, 0xc6c1a7, 0x912928, 0x3b3a39, 0xccb66b, 0x4e5450, 0xc5d1d2]
  const r = random(32 + count)
  for (let j = 0; j < count; j++) {
    const x = length * ((j + 0.5) / count - 0.5)
    b.block(x, 0.042, -0.077, 0.131, 0.082, 1.54, 0x626463, steel)
    for (const k of [-1, 1]) b.block(x + 0.084 * k, 0.113, 0.382, 0.043, 0.182, 0.671, 0x8f9293, steel)
    if (j !== 3 && j !== 6 && j !== 8)
      bicycle(b.at({ x, z: -0.039, yaw: 0.087 * r() - 0.043 }), tones[(j * 3) % 7], j % 3 !== 1)
  }
  const posts = Math.ceil(length / 1.436),
    bars = Math.ceil(length / 0.104)
  for (let j = 0; j <= posts; j++) {
    const x = length * (j / posts - 0.5)
    b.block(x, 0.62, 0.971, 0.08, 1.22, 0.08, 0x393937, steel)
    b.block(x, 1.24, 0.971, 0.126, 0.041, 0.126, 0x555454, steel)
    b.block(x, 0.082, 0.971, 0.113, 0.164, 0.142, 0x353434, steel)
  }
  for (let i = 1; i < bars; i++)
    b.block(length * (i / bars - 0.5), 0.659, 0.97, 0.018, 1.046, 0.021, 0x343636, steel)
  for (const y of [0.166, 0.714, 1.156]) b.block(0, y, 0.978, length, 0.043, 0.043, 0x282b2b, steel)
}

// Survey n3646929294: a small stone pair between the two cycle racks.
// Faceted silhouettes and a flecked stone finish, not a photograph or scan.
function flowers(b: Shop) {
  const rng = random(3646929294)
  const grain = canvas(384, 384, (c) => {
    c.fillStyle = '#afa9a2'
    c.fillRect(0, 0, 384, 384)
    for (let j = 0; j < 57000; j++) {
      const size = 0.54 + rng() * 2.16
      c.fillStyle = ['#fff9f25f', '#29272268', '#49474759', '#fcf5ed83'][j % 4]
      c.fillRect(rng() * 384, rng() * 384, size, size)
    }
  })
  const granite = new T.MeshStandardMaterial({
    map: grain,
    roughness: 0.937,
    bumpMap: grain,
    bumpScale: 0.006,
  })
  const pale = 0xe5dfd8,
    body = 0xb3afab
  const head = new T.SphereGeometry(0.5, 16, 10)
  b.block(0, 0.092, 0, 1.592, 0.164, 1.311, pale, granite)
  b.block(0, 0.413, 0, 1.066, 0.538, 0.872, 0xd3cdc4, granite)
  b.block(0, 0.717, 0, 1.482, 0.23, 1.21, pale, granite)
  b.block(0, 0.603, 0, 1.371, 0.034, 1.133, body, granite)
  const carving = print(370, 65, (c) => label(c, '花の二人', 185, 35, 48, '#655e56', 610, 'center'))
  b.stamp(carving, 0, 0.714, 0.609, 0.751, 0.139)
  for (const k of [-1, 1]) {
    b.soft(k * 0.196, 0.925, 0.087, 0.218, 0.214, 0.342, body, granite)
    b.soft(k * 0.213, 1.122, -0.051, 0.579, 0.512, 0.574, body, granite, 0, 0.043)
    b.oval(k * 0.271, 1.282, -0.044, 0.654, 0.508, 0.615, body, granite)
    b.block(
      k * 0.274,
      1.495,
      0.045,
      0.49,
      k === 1 ? 0.391 : 0.345,
      0.512,
      body,
      granite,
      0,
      0.12,
      k * 0.47,
      head,
    )
    b.pipe(k * 0.405, 1.076, 0.221, k * 0.058, 1.219, 0.27, 0.151, body, granite, true)
    b.pipe(k * 0.431, 1.297, 0.121, k * 0.407, 1.089, 0.222, 0.146, body, granite, true)
    for (let i = 0; i < 3; i++)
      b.pipe(
        k * 0.161,
        1.135 + 0.038 * i,
        0.324,
        k * 0.029,
        1.227 + 0.028 * i,
        0.331,
        0.029,
        0xcdc9be,
        granite,
      )
  }
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4,
      r = 0.037 + Math.sqrt(i) * 0.031
    b.oval(r * Math.cos(a), 1.338 + r * 0.671 * Math.sin(a), 0.285, 0.058, 0.064, 0.069, 0xc2bdb5, granite)
  }
  contact(b, 0, 0.025, 0, 2.469, 1.884)
}

const pedestrian = print(216, 216, (c, w, h) => {
  c.fillStyle = '#13528e'
  c.fillRect(0, 0, w, h)
  c.fillStyle = 'white'
  c.beginPath()
  c.moveTo(108, 12)
  c.lineTo(204, 196)
  c.lineTo(12, 196)
  c.fill()
  c.fillStyle = '#17477c'
  c.beginPath()
  c.arc(116, 69, 13, 0, pi * 2)
  c.fill()
  c.lineWidth = 11
  c.strokeStyle = '#17477c'
  for (const [x, y, a, d] of [
    [112, 88, 101, 126],
    [101, 126, 76, 157],
    [101, 126, 131, 157],
    [96, 96, 78, 123],
    [113, 96, 140, 111],
  ]) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(a, d)
    c.stroke()
  }
  for (let i = 0; i < 5; i++) c.fillRect(49 + i * 25, 169, 17, 11)
})
function verge(b: Shop) {
  const { trees, lights, lightMat, mat, shrubbery } = greeneryKit(b.parent)
  b.block(-17.357, 0.061, -3.196, 3.004, 0.118, 1.617, 0x7b7973)
  b.block(-17.357, 0.119, -3.196, 2.786, 0.053, 1.414, 0x4d4634)
  b.block(-17.336, 0.135, -3.286, 0.735, 0.868, 0.794, 0xffefd5, mat, 1.125, 0, 0, trees[3])
  b.block(-17.336, 0.135, -3.286, 0.735, 0.868, 0.794, 0xffd482, lightMat, 1.125, 0, 0, lights[3])
  for (let i = 0; i < 7; i++) {
    const x = -18.52 + i * 0.386
    b.block(
      x,
      0.136,
      -3.33 + 0.217 * Math.sin(i * 3.62),
      0.527,
      0.67,
      0.65,
      0xe2d696,
      mat,
      i * 1.176,
      0,
      0,
      shrubbery,
    )
  }
  const x = -20.715,
    z = -4.147
  b.round(x, 2.797, z, 0.147, 5.585, 0x898f92, steel)
  b.round(x, 0.342, z, 0.234, 0.651, 0x686f70, steel)
  b.round(x, 0.739, z, 0.186, 0.147, black, steel)
  for (const k of [-1, 1]) {
    b.block(x, 0.956 + 0.428 * k, z, 0.209, 0.091, 0.204, 0xf2b03c)
    b.pipe(x, 4.1 + k * 0.216, z, x, 4.1 + k * 0.216, z - 0.517, 0.058, silver, steel)
  }
  b.block(x, 4.104, z - 0.537, 0.127, 0.739, 0.733, 0x777a7c, steel)
  for (const k of [-1, 1]) b.stamp(pedestrian, x + k * 0.072, 4.104, z - 0.537, 0.718, 0.718, side * k)
  b.pipe(x, 5.451, z, x, 6.135, z - 1.048, 0.097, silver, steel)
  b.pipe(x, 6.135, z - 1.048, x, 6.25, z - 2.135, 0.097, silver, steel)
  b.soft(x, 6.251, z - 2.237, 0.387, 0.186, 0.887, 0xb0ada7, steel)
  b.block(x, 6.152, z - 2.254, 0.293, 0.022, 0.762, 0xffebc5, glow)
}

const flagstones = moduleCanvas(768, 384, (c) => {
  const r = random(9812)
  c.fillStyle = '#5e5c59'
  c.fillRect(0, 0, 768, 384)
  for (let j = 0; j < 8; j++) {
    for (let i = -1; i < 8; i++) {
      const x = i * 96 + (j % 2) * 48,
        y = 48 * j
      c.fillStyle = ['#b4aea3', '#aeada7', '#afaba8', '#c9c2b9', '#bab9b3'][Math.floor(5 * r())]
      c.fillRect(x + 0.61, y + 0.61, 94.71, 46.7)
      c.fillStyle = '#ddd9cb'
      c.fillRect(x + 0.61, y + 0.61, 94.71, 1.254)
    }
  }
  for (let i = 0; i < 54003; i++) {
    c.fillStyle = i % 2 ? '#39352f23' : '#fcf8e627'
    c.fillRect(r() * 768, r() * 384, 1.61, 1.41)
  }
})
flagstones.wrapS = flagstones.wrapT = T.RepeatWrapping
flagstones.repeat.set(11.9, 2.32)
flagstones.anisotropy = 8
const stone = new T.MeshStandardMaterial({ map: flagstones, roughness: 0.799 })
const pavement = new T.PlaneGeometry()
const joint = 8.836
const westLength = joint + 32.4265
const westCenter = joint - westLength * 0.5
function painted(b: Shop) {
  const y = itmCoach.y
  const road = new T.ShapeGeometry(
    new T.Shape(
      u3Apron.map(([x, z]) => {
        const [a, c] = localPoint(0, 0, -u3.yaw, x - u3.x, z - u3.z)
        return new T.Vector2(a, -c)
      }),
    ),
  ).rotateX(-side)
  b.block(0, y, 0, 1, 1, 1, 0x46474a, solid, 0, 0, 0, road)
  b.block(westCenter, 0.009, -1.785, westLength, 4.423, 1, 0xc4c6cf, stone, 0, -side, 0, pavement)
  b.block(westCenter, 0.019, 0.16, westLength, 0.018, 0.414, 0x514d49)
  b.block(westCenter, 0.019, -2.165, westLength, 0.022, 0.163, 0x99938a)
  tactile(b, -32.284, -0.813, joint, -0.813, 0.004)
  for (const x of [-11.548, 6.218]) tactile(b, x, -0.813, x, -3.72, 0.004)
  for (const z of [-3.538, -0.806]) {
    for (const x of [-11.548, 6.218]) {
      b.block(x, 0.044, z, 0.574, 0.014, 0.449, 0xf2b63c)
      for (let i = -3; i <= 3; i++)
        for (let j = -2; j <= 2; j++) b.round(x + i * 0.078, 0.055, z + j * 0.078, 0.04, 0.013, 0xffda69)
    }
  }
  b.block(-2.583, -0.028, u3Kerb + 0.035, 25.659, 0.117, 0.211, 0xa8a6a0)
  b.block(-2.583, -0.059, u3Kerb - 0.209, 25.659, 0.044, 0.242, 0x7f7b74)
  for (let i = 0; i <= 29; i++)
    b.block(-15.36 + i * 0.873, 0.032, u3Kerb + 0.035, 0.014, 0.009, 0.209, 0x726e6a)
  for (const x of [-14.086, -6.533, 4.597, 9.672]) {
    b.block(x, -0.031, u3Kerb - 0.207, 0.696, 0.026, 0.234, 0x343331, steel)
    for (let j = -7; j <= 7; j++)
      b.block(x + j * 0.043, -0.014, u3Kerb - 0.206, 0.014, 0.017, 0.219, 0x95918a, steel)
  }
  // Both the OSM road surface and the apron meet the box at the far edge.
  for (const x of [-13.462, 0.082]) b.block(x, -0.054, -5.7445, 0.127, 0.011, 2.794, chalk)
  for (const z of [-4.403, -7.086]) b.block(-6.69, -0.054, z, 13.421, 0.011, 0.107, chalk)
  for (let i = 0; i < 6; i++) b.block(-18.003 + i * 5.1, -0.05, -7.221, 3.055, 0.012, 0.124, chalk)
  b.block(-12.672, -0.056, -10.11, 38.431, 0.013, 0.129, chalk, solid, -0.021)
  for (const k of [-1, 1])
    for (const m of [-1, 1])
      b.block(
        -24.928 + k * 1.035,
        -0.046,
        -8.824 + m * 0.331,
        2.239,
        0.011,
        0.132,
        chalk,
        solid,
        m * k * 0.298,
      )
  for (let i = 0; i < 4; i++)
    b.block(-13.059 - i * 0.591, -0.05, -5.694, 0.204, 0.012, 2.598, chalk, solid, -0.343)
  const wording = print(204, 712, (c, w) => {
    for (const [i, s] of ['バ', 'ス', '停'].entries())
      label(c, s, w * 0.5, 122 + i * 235, 177, '#eeebe0', 560, 'center', 166)
  })
  b.stamp(wording, 4.652, -0.055, -5.481, 1.316, 5.742, side, -side)
}
export function marubiruStreet(b: Shop) {
  painted(b)
  verge(b)
  cycleParking(b.at({ x: -26.429, z: -3.62, yaw: 0 }), 10, 7.028)
}

export function fitPavers(b: Shop, edge: Point[], holes: Ramp[]) {
  const outline = new T.Shape(edge.map(([x, z]) => new T.Vector2(x, -z)))
  for (const r of holes) {
    const corner = (end: number, k: number) => {
      const { x, z } = rampPoint(r, end, k * r.w)
      return new T.Vector2(x, -z)
    }
    outline.holes.push(new T.Path([corner(0, -1), corner(0, 1), corner(r.length, 1), corner(r.length, -1)]))
  }
  const geo = new T.ShapeGeometry(outline)
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 52) / westLength, (uv.getY(i) + 254) / 4.423)
  b.block(0, 0.006, 0, 1, 1, 1, 0xc4c6cf, stone, 0, -side, 0, geo)
}

export function northPavement(b: Shop) {
  const rack = b.at(northRack)
  cycleParking(rack.at({ x: -2.238, z: 0, yaw: 0 }), 3, 2.578)
  cycleParking(rack.at({ x: 2.357, z: 0, yaw: 0 }), 3, 2.297)
  flowers(b.at(stoneMarker))
  const edge: Point[] = [
    maruAt(joint, -3.993),
    [-86.36, 260.002],
    [-80.414, 255.872],
    [-73.199, 253.437],
    [-65.75, 252.437],
    [-29.336, 252.537],
    [-29.336, 258.816],
    [-62, 258.204],
    [-71.611, 259.405],
    [-78, 261.7],
    [-84.107, 265.799],
    maruAt(joint, 0.527),
  ]
  fitPavers(b, edge, [d31])
  for (let i = 0; i < 5; i++) {
    const [x, z] = edge[i],
      [X, Z] = edge[i + 1]
    b.block(
      (x + X) / 2,
      -0.035,
      (z + Z) / 2,
      Math.hypot(X - x, Z - z),
      0.102,
      0.171,
      0xada99f,
      steel,
      Math.atan2(z - Z, X - x),
    )
  }
  const along: Point[] = [
    maruAt(joint, -0.813),
    [-83.76, 263.441],
    [-78.46, 259.508],
    [-72.6, 257.169],
    [-62, 256.288],
    [-53, 256.526],
    [-29.51, 256.923],
  ]
  for (let i = 1; i < along.length; i++) tactile(b, ...along[i - 1], ...along[i], 0.006)
  tactile(b, -72.61, 257.169, -72.84, 256.024, 0.006)
  tactile(b, -53.035, 256.52, -53.033, 254.364, 0.006)
  tactile(b, -53.04, 254.36, -51.911, 254.386, 0.006)
  for (const [x, z] of [along[3], along[5], [-53.029, 254.355]]) {
    b.block(x, 0.04, z, 0.51, 0.013, 0.514, 0xe9b735)
    for (let j = -3; j <= 3; j++)
      for (let k = -3; k <= 3; k++) b.round(x + j * 0.068, 0.052, z + k * 0.068, 0.038, 0.012, 0xffd569)
  }
}
