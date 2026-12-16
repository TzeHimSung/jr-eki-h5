import { windLanding } from './inogateLayout.ts'
import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  glass,
  glow,
  label,
  railing,
  random,
  steel,
  steelGray,
  warm,
} from '../../core/art.ts'
import { areas, fixtures } from './layout.ts'

import { flightX as longFlightX } from './northRoofLayout.ts'
const pi = Math.PI
const ivory = 0xf1e9db,
  aluminum = 0xc9ced0,
  bronze = 0x423c39
const stone = new T.MeshStandardMaterial({
  roughness: 0.76,
  metalness: 0.08,
  emissive: 0x655745,
  emissiveIntensity: 0.77,
})
const plane = new T.PlaneGeometry()
const landing = areas.find((a) => a.style === 'bridge' && a.z0 === -70)!
const apron = fixtures.find((f) => f.y === 6 && f.z0 < -82.4 && f.z1 > -82.4 && f.x1 - f.x0 > 16)!
const mid = (apron.x0 + apron.x1) / 2

export const lightClock = { x: mid, y: landing.y - 0.44, z: landing.z0 - 0.73 }

export function lettering(title: string, subtitle = '', color = '#fff7e9') {
  const map = canvas(1280, 256, (c) => {
    label(c, title, 640, subtitle ? 92 : 128, subtitle ? 141 : 181, color, 500, 'center', 1210)
    if (subtitle) label(c, subtitle, 640, 211, 48, '#f3cb8a', 500, 'center', 1190)
  })
  return new T.MeshBasicMaterial({
    map,
    alphaTest: 0.25,
    toneMapped: false,
    color: new T.Color(1.6, 1.6, 1.6),
  })
}

// OSC's two displays share a feed. Paint a night view of the sloping station
// roof and the white interstitial once; no video or texture upload per frame.
function stationFeed() {
  const map = canvas(1280, 1440, (c) => {
    const rng = random(8842)
    const sky = c.createLinearGradient(0, 0, 0, 720)
    for (const [i, tone] of ['#101d46', '#234b98', '#f1a270', '#0b213e'].entries())
      sky.addColorStop(i / 3, tone)
    c.fillStyle = sky
    c.fillRect(0, 0, 1280, 720)
    for (let x = 0; x < 1280; ) {
      const w = 31 + rng() * 89,
        y = 275 + rng() * 192 - (x > 1020 ? 162 : 0)
      c.fillStyle = rng() < 0.5 ? '#14375c' : '#202947'
      c.fillRect(x, y, w, 720 - y)
      for (let v = y + 11; v < 680; v += 15)
        for (let u = x + 8; u < x + w - 8; u += 12) {
          if (rng() < 0.38) continue
          c.fillStyle = rng() < 0.5 ? '#ffe1a3' : '#a4d8f8'
          c.fillRect(u, v, 8, 6)
        }
      x += w + 2
    }
    const hall = c.createLinearGradient(0, 370, 0, 706)
    hall.addColorStop(0, '#ffdaa0')
    hall.addColorStop(0.42, '#ef9c3c')
    hall.addColorStop(1, '#994a34')
    c.save()
    c.transform(1, -0.304, 0, 1, 0, 0)
    c.fillStyle = hall
    c.fillRect(0, 656, 1280, 562)
    c.fillStyle = '#362e46'
    c.fillRect(0, 644, 1280, 73)
    c.fillRect(0, 733, 1280, 16)
    for (let j = 0; j < 17; j++) {
      const x = j * 76
      c.fillStyle = '#f1be7b'
      c.fillRect(x, 643, 9, 430)
      c.fillStyle = '#182a44'
      c.fillRect(x + 7, 712, 11, 402)
      for (let k = 0; k < 6; k++) {
        c.fillStyle = k % 2 ? '#f5b351ab' : '#ffe190cc'
        c.fillRect(x + 21, 750 + k * 57, 48, 36)
        c.fillStyle = '#7e412c'
        c.fillRect(x, 739 + k * 57, 76, 7)
      }
      c.beginPath()
      c.moveTo(x, 641)
      c.lineTo(x + 38, 707)
      c.lineTo(x + 76, 641)
      c.strokeStyle = '#fff2cc'
      c.lineWidth = 6
      c.stroke()
    }
    c.fillStyle = '#fff4d4'
    c.fillRect(0, 636, 1280, 8)
    c.fillRect(0, 706, 1280, 7)
    c.restore()
    c.fillStyle = '#f5f4ee'
    c.fillRect(0, 720, 1280, 720)
    for (const j of [0, 1]) {
      const h = j ? 1080 : 180
      c.fillStyle = '#fed740'
      c.strokeStyle = j ? '#26323d' : '#fff8e6'
      c.lineWidth = 18
      c.beginPath()
      c.arc(150, h, 52, 0, 2 * pi)
      c.fill()
      c.stroke()
      label(c, 'OSAKA  STATION  CITY', 241, h, 87, j ? '#27313c' : '#fff', 700, 'left', 942)
    }
    c.fillStyle = '#0b192d1c'
    for (let y = 0; y < 1440; y += 4) c.fillRect(0, y, 1280, 1)
  })
  map.repeat.y = 0.5
  map.offset.y = 0.5
  const material = new T.MeshBasicMaterial({ map, toneMapped: false, color: new T.Color(1.32, 1.32, 1.32) })
  material.name = 'O-Vision'
  return material
}

function displays(b: Batch) {
  const feed = stationFeed()
  const maker = lettering('O-Vision', '', '#273143')
  const z = (apron.z0 + apron.z1) / 2
  const width = ((175 * 0.0254) / Math.hypot(16, 9)) * 16
  for (const sign of [-1, 1]) {
    const x = mid + sign * 4.9
    b.block(x, 7.75, z + 0.195, 4.21, 3.48, 0.54, 0xe1e1df, stone)
    b.block(x, 6.09, z + 0.18, 4.28, 0.18, 0.61, 0x505863, steel)
    b.block(x, 8.2, z - 0.091, 4.02, 2.32, 0.052, 0x191d25, steel)
    b.wall(x, 8.2, z - 0.12, width, (width * 9) / 16, pi, feed)
    b.wall(x, 6.9, z - 0.08, 0.83, 0.16, pi, maker)
    b.block(x, 6.56, z - 0.079, 1.68, 0.518, 0.032, 0xb9c3c8, steel)
    b.block(x, 6.557, z - 0.102, 1.41, 0.284, 0.027, 0xe5e9ec, stone)
    for (let k = -3; k <= 3; k++)
      b.block(x + k * 0.176, 6.556, z - 0.122, 0.096, 0.096, 0.016, 0x6b8896, steel)
    b.block(x, 9.505, z + 0.19, 4.26, 0.06, 0.57, aluminum, steel)
    for (const s of [-1, 1]) {
      b.block(x + 2.08 * s, 7.851, z + 0.189, 0.064, 3.31, 0.565, steelGray, steel)
      b.block(x + 2.023 * s, 7.857, z - 0.094, 0.009, 3.22, 0.021, 0x465260, steel)
      b.block(x + 1.926 * s, 6.247, z - 0.092, 0.074, 0.035, 0.026, 0xd8e0eb, glow)
      for (let k = 0; k < 11; k++)
        b.block(x + 1.49 * s, 6.385 + 0.047 * k, z - 0.084, 0.826, 0.023, 0.022, 0x737a82, steel)
      b.block(x + 1.03 * s, 7.812, z + 0.476, 1.968, 3.14, 0.042, 0x9fa8af, steel)
      b.block(x + 1.03 * s, 8.52, z + 0.503, 1.75, 0.41, 0.019, 0x555d60, steel)
      for (let k = 0; k < 6; k++)
        b.block(x + 1.03 * s, 8.367 + 0.062 * k, z + 0.521, 1.75, 0.02, 0.036, aluminum, steel)
    }
    contact(b, x, 6, z - 0.36, 5.98, 0.73)
  }
  railing(b, apron.x0, 6, z + 0.125, apron.x1, z + 0.125)
  b.block(mid, 5.76, z + 0.125, 16.75, 0.48, 0.3, 0x99958d, steel)
  b.block(mid, 5.53, z + 0.162, 16.44, 0.052, 0.31, warm, glow)
  return (time: number) => {
    feed.map!.offset.y = time % 22 < 16 ? 0.5 : 0
  }
}

function flightSigns(b: Batch) {
  const headings = [
    ['中央口', 'Central Gate', '1F'],
    ['連絡橋口', 'Bridge Gate', '3F'],
    ['アトリウム広場', 'Atrium Plaza', '2F'],
  ].map(
    ([jp, en, floor]) =>
      new T.MeshBasicMaterial({
        map: canvas(896, 312, (c) => {
          c.fillStyle = '#1e2834'
          c.fillRect(0, 0, 896, 312)
          label(c, '↑', 99, 149, 160, '#fff', 700, 'center')
          label(c, jp, 218, 91, 114, '#fffcf0', 600, 'left', 434)
          label(c, floor, 784, 97, 92, '#fffcf0', 600, 'center', 153)
          c.fillStyle = '#dcdfdb'
          c.fillRect(203, 177, 666, 5)
          label(c, en, 218, 239, 65, '#fff', 500)
        }),
        toneMapped: false,
      }),
  )
  for (const s of [-1, 1]) {
    for (const i of [0, 1]) {
      const x = mid + s * (i ? 16.88 : 8.22)
      const z = -82.21
      b.block(x, 7.62, z, 0.156, 3.24, 0.196, 0x353e4b, steel)
      b.block(x, 6.32, z, 0.29, 0.64, 0.26, 0x454e59, steel)
      const u = x + (i ? -1 : 1) * s * 0.85
      b.block(u, 9.03, z, 1.92, 0.741, 0.184, 0x363b43, steel)
      b.wall(u, 9.03, z - 0.1, 1.83, 0.64, pi, headings[i])
      b.block(u, 8.633, z, 1.82, 0.049, 0.174, warm, glow)
    }
    const x = mid + 12.5 * s
    railing(b, x, 6, -71.51, x, -60)
    b.block(x, 5.615, -71.18, 0.176, 0.77, 22.36, aluminum, steel)
    b.block(x, 5.293, -71.18, 0.196, 0.044, 22.36, warm, glow)
    b.block(x - s * 0.31, 8.33, -70.54, 0.61, 4.97, 0.61, 0xc8b994, steel)
    for (const dx of [-0.265, 0.265])
      b.block(x - s * 0.31 + dx, 8.33, -70.857, 0.037, 4.87, 0.04, 0xc3c6c4, steel)
    b.block(x - s * 0.31, 10.382, -70.525, 0.696, 0.158, 0.72, 0xffda9e, glow)
    const X = x + 0.11 * s
    b.block(X, 13.344, -70.071, 0.099, 2.69, 0.125, bronze, steel)
    b.block(X - s * 0.886, 14.208, -70.071, 1.882, 0.708, 0.136, 0x392c26, steel)
    b.wall(X - s * 0.886, 14.208, -70.145, 1.785, 0.621, pi, headings[1])
    b.wall(X - s * 0.886, 14.208, -69.996, 1.785, 0.621, 0, headings[2])
  }
}

function liftBank(b: Batch) {
  const f = fixtures.find((f) => f.y === 6 && f.x0 > 13 && f.x0 < 14 && f.z0 < -80)!
  const x = (f.x0 + f.x1) / 2,
    z = (f.z0 + f.z1) / 2
  const w = f.x1 - f.x0,
    d = f.z1 - f.z0
  const h = 42.6
  const tint = new T.MeshStandardMaterial({
    transparent: true,
    opacity: 0.33,
    depthWrite: false,
    metalness: 0.5,
    roughness: 0.16,
    side: T.DoubleSide,
  })
  const upright = 0xc9c9c5
  b.wall(f.x0 + 0.023, h / 2, z, d, h, -pi / 2, tint, 0xabcddd)
  b.wall(x, h / 2, f.z0 + 0.021, w, h, pi, tint, 0x95c1d7)
  b.block(f.x1 - 0.22, h / 2, z, 0.44, h, d, 0x8f867d)
  b.block(f.x1 - 0.91, h / 2, f.z0 + 0.08, 1.81, h, 0.16, ivory, stone)
  b.block(x, h / 2, f.z1 - 0.071, w, h, 0.14, 0x757571)
  for (let i = 0; i <= 6; i++) {
    const Z = f.z0 + (i * d) / 6
    b.block(f.x0 + 0.052, h / 2, Z, 0.111, h, i % 2 ? 0.045 : 0.115, upright, steel)
    if (i % 2) continue
    b.block(x, h / 2, Z, 0.147, h, 0.146, 0x3d4853, steel)
    b.block(x + 1.43, h / 2, Z, 0.175, h, 0.177, 0x4c5964, steel)
  }
  for (let y = 0.27; y < h; y += 2.75) {
    b.block(f.x0 + 0.068, y, z, 0.129, 0.067, d, upright, steel)
    b.block(x, y, f.z0 + 0.056, w, 0.066, 0.1, upright, steel)
    b.block(x, y, f.z1 - 0.135, w, 0.11, 0.08, aluminum, steel)
    b.block(f.x1 - 0.91, y, f.z0 - 0.009, 1.81, 0.017, 0.042, 0x857f75)
  }
  const car = new T.Group()
  car.name = 'North Gate observation lift'
  b.parent.add(car)
  for (let i = -1; i <= 1; i++) {
    const Z = z + (i * d) / 3
    const X = x - 0.15
    for (const side of [-1, 1]) {
      b.pipe(X, 0, Z + side * 1.38, X, h, Z + side * 1.38, 0.047, bronze, steel)
      b.block(f.x1 + 0.004, 7.28, Z + side * 0.492, 0.029, 2.56, 0.974, 0x939395, steel)
      b.block(f.x1 + 0.041, 7.33, Z + side * 1.027, 0.076, 2.67, 0.084, aluminum, steel)
    }
    b.block(f.x1 + 0.051, 8.72, Z, 0.099, 0.17, 2.15, aluminum, steel)
    b.block(f.x1 + 0.111, 8.713, Z, 0.043, 0.12, 0.43, 0xffdb90, glow)
    const cab = i === 0 ? new Batch(car) : b
    const y = i < 0 ? 12 : i > 0 ? 27 : 0
    cab.block(X, y + 1.36, Z, 2.61, 2.48, 2.54, 0x7f9aa1, glass)
    cab.block(X + 1.11, y + 1.36, Z, 0.16, 2.59, 2.59, 0xa69376, steel)
    for (const up of [0, 2.68]) {
      cab.block(X, y + up, Z, 2.7, 0.34, 2.72, aluminum, steel)
      cab.block(X, y + up + 0.133, Z, 2.71, 0.04, 2.73, 0x7d898e, steel)
    }
    for (const side of [-1, 1]) {
      cab.block(X - 1.28, y + 1.36, Z + 1.286 * side, 0.11, 2.62, 0.11, upright, steel)
      cab.block(X, y + 1.36, Z + 1.286 * side, 0.075, 2.62, 0.075, upright, steel)
      cab.block(X - 1.33, y + 0.53, Z + 0.63 * side, 0.057, 0.72, 1.248, 0x475161, steel)
      cab.block(X - 1.36, y + 0.67, Z + 0.63 * side, 0.064, 0.04, 1.225, 0xffd68d, glow)
    }
    cab.block(X, y + 2.48, Z, 2.51, 0.094, 2.39, 0xffebc5, glow)
    cab.block(X - 1.27, y + 0.91, Z, 0.061, 0.052, 2.51, upright, steel)
    if (cab !== b) cab.finish(94)
  }
  return (t: number) => {
    const u = (t + 6) % 36
    const travel = Math.min(u, 36 - u)
    car.position.y = 6 + 12 * T.MathUtils.smoothstep(travel, 3, 15)
  }
}

// Real opening behind the 5F bridge. The half ellipse above the 3F approach
// turns into parallel returns, so it never closes over the top of the flight.
function links(b: Batch) {
  const edge = new T.Shape()
  edge.moveTo(-26, -72)
  edge.lineTo(19, -72)
  edge.lineTo(19, -41.5)
  edge.lineTo(11, -41.5)
  edge.lineTo(11, -55)
  edge.absellipse(0, -55, 11, 9.4, 0, pi, true)
  edge.lineTo(-11, -41.5)
  edge.lineTo(-26, -41.5)
  edge.closePath()
  const deck = new T.ExtrudeGeometry(edge, { depth: 1.1, bevelEnabled: false, curveSegments: 24 })
  const finish = stone.clone()
  finish.map = canvas(512, 512, (c) => {
    c.fillStyle = '#f0ede6'
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = '#a5a196'
    c.fillRect(0, 0, 512, 2)
    c.fillRect(0, 0, 2, 512)
    c.fillRect(254, 0, 2, 512)
    const g = c.createRadialGradient(136, 202, 26, 118, 218, 246)
    g.addColorStop(0, '#fffceabb')
    g.addColorStop(1, '#ffd48b00')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 512)
  })
  finish.map.wrapS = finish.map.wrapT = T.RepeatWrapping
  finish.map.repeat.set(1 / 3.6, 1 / 2.4)
  b.block(0, 17.964, 0, 1, 1, 1, ivory, finish, 0, pi / 2, 0, deck)
  for (let i = 0; i < 32; i++) {
    const a = (pi * i) / 32,
      A = (pi * (i + 1)) / 32
    const x = 11 * Math.cos(a),
      z = -55 - 9.4 * Math.sin(a)
    const X = 11 * Math.cos(A),
      Z = -55 - 9.4 * Math.sin(A)
    b.pipe(x, 19.13, z, X, 19.13, Z, 0.084, aluminum, steel)
    b.block(
      (x + X) / 2,
      18.55,
      (z + Z) / 2,
      Math.hypot(x - X, z - Z),
      1.09,
      0.042,
      0x97c0c4,
      glass,
      Math.atan2(z - Z, X - x),
    )
    if (!(i % 2)) b.block(x, 18.55, z, 0.082, 1.15, 0.082, aluminum, steel)
  }
  for (const side of [-1, 1]) railing(b, 11 * side, 18, -55, 11 * side, -41.5)
  for (const [y, z, x0, x1, depth] of [
    [18, -72, -26, 19, 7.12],
    [26, -76, -26, 13.92, 4.76],
  ]) {
    const w = x1 - x0,
      x = (x0 + x1) / 2
    if (y > 18) b.block(x, y - 0.614, z + depth / 2, w, 1.16, depth, ivory, stone)
    if (y === 18) railing(b, x0, y, z, x1, z)
    else {
      railing(b, x0, y, z, longFlightX - 1.86, z)
      railing(b, longFlightX + 1.86, y, z, x1, z)
    }
    b.block(x, y - 0.55, z, w, 1.1, 0.23, 0xe4e0d6, stone)
    b.block(x, y - 0.98, z - 0.126, w, 0.052, 0.048, bronze, steel)
    for (let u = x0; u < x1; u += 1.42) {
      b.block(u, y - 0.56, z - 0.122, 0.021, 1.11, 0.024, steelGray, steel)
      if (u < x1 - 0.6) b.block(u + 0.62, y - 1.171, z + 1.18, 0.14, 0.036, 0.14, 0xfff1ce, glow)
    }
  }
  for (const [x, end] of [
    [-26, -18.5],
    [19, 18.5],
  ]) {
    railing(b, x, 18, -52, x, -41.5)
    railing(b, x, 18, -41.5, end, -41.5)
  }
  railing(b, -26, 26, -71.24, longFlightX - 1.86, -71.24)
  railing(b, longFlightX + 1.86, 26, -71.24, 6.5, -71.24)
  b.block(mid, 17.37, -71.8, 20.44, 1.18, 1.71, 0xe6e6e1, stone)
  for (let u = -6; u <= 6; u++) b.block(mid + u * 1.46, 17.53, -72.662, 0.017, 1.29, 0.024, 0x958a76)
  b.block(mid, 17.027, -72.669, 20.39, 0.081, 0.07, 0x777570, steel)
  for (const s of [-1, 1]) {
    const x = mid + 5.9 * s
    b.block(x, 14.32, -70.49, 0.76, 5.23, 0.65, ivory, stone)
    for (const u of [-0.33, 0.33]) b.block(x + u, 14.38, -70.822, 0.052, 5.12, 0.023, aluminum, steel)
    b.block(x, 13.94, -70.835, 0.063, 3.39, 0.024, warm, glow)
    for (const y of [12.21, 13.56, 14.91, 16.26]) b.block(x, y, -70.495, 0.768, 0.025, 0.668, 0x726a5f, steel)
    b.block(x, 16.824, -70.485, 0.96, 0.15, 0.88, aluminum, steel)
    b.block(x, 12.024, -70.476, 0.81, 0.15, 0.77, aluminum, steel)
    b.block(x, 11.211, -70.513, 0.63, 1.467, 0.521, 0xbbbcb9, stone)
    b.block(x, 10.48, -70.504, 0.71, 0.059, 0.455, bronze, steel)
    b.block(x, 10.421, -70.517, 0.582, 0.046, 0.35, warm, glow)
    b.block(x + 2.16 * s, 10.47, -70.292, 2.11, 0.073, 0.26, 0x625953, steel)
    b.block(x + 2.16 * s, 10.427, -70.296, 1.995, 0.044, 0.19, 0xffedbc, glow)
  }
  // Warm pools recessed into the ash soffit below the 3F split landing.
  b.block(mid, 11.32, -64.5, 25.6, 1.25, 10.94, 0xb99a76, stone)
  for (let x = mid - 12.8; x <= mid + 12.85; x += 0.32)
    b.block(x, 10.694, -64.49, 0.022, 0.023, 10.94, 0x926941)
  for (let i = -5; i <= 5; i++) {
    const x = mid + i * 2.28
    for (const z of [-68.88, -65.16, -61.44]) {
      b.block(x, 10.666, z, 0.264, 0.051, 0.287, 0x644634, steel)
      b.block(x, 10.637, z, 0.198, 0.024, 0.212, 0xffe6ac, glow)
    }
  }
  for (const x of [-20, -14, 14, 17])
    for (let z = -63; z < -42; z += 2.48) b.block(x, 16.883, z, 0.203, 0.049, 0.203, 0xfff2d5, glow)
}

function recessedShops(b: Batch, windows: T.Material) {
  // At the back of the double-height opening the gallery has a lit return.
  // The lower concourse underneath it stays open, including both landing bays.
  for (const sign of [-1, 1]) {
    const x = mid + sign * 6.28
    b.wall(x, 8.337, -60.255, 12.56, 4.54, pi, windows)
    b.block(x, 8.33, -60.367, 12.56, 4.58, 0.045, 0x96bcbb, glass)
    const side = sign === -1 ? -26.24 : 16.24
    b.wall(side, 14.34, -64.46, 11.06, 4.41, (-sign * pi) / 2, windows)
    b.block(side - sign * 0.081, 14.34, -64.46, 0.053, 4.41, 11.06, 0x89b6c7, glass)
    for (let i = -3; i <= 3; i++)
      b.block(side - sign * 0.132, 14.34, -64.46 + i * 1.59, 0.131, 4.46, 0.064, 0x69767c, steel)
    b.block(side - sign * 0.048, 16.727, -64.46, 0.264, 0.411, 11.09, ivory, stone)
    b.block(side - sign * 0.206, 16.517, -64.46, 0.056, 0.052, 11.09, 0xf2d3a4, glow)
    b.block(side, 13.99, -70.14, 0.517, 5.77, 0.264, ivory, stone)
  }
  for (let i = -8; i < 8; i++) {
    const x = mid + (i + 0.5) * 1.56
    b.block(x, 8.35, -60.411, 0.142, 4.8, 0.181, 0x68594b, steel)
    if (i % 4 === 0) b.block(x, 8.35, -60.568, 0.306, 4.8, 0.467, 0x968c7e, steel)
    b.block(x, 6.085, -60.76, 1.53, 0.331, 0.818, 0x9a8872)
  }
  b.block(mid, 10.457, -60.464, 25.4, 0.29, 0.68, bronze, steel)
  b.block(mid, 10.276, -60.709, 25.27, 0.081, 0.187, 0xffe3ac, glow)
  b.block(mid, 5.596, -60.412, 25.1, 0.647, 1.458, 0xb9b4a1, steel)
  b.block(mid, 5.252, -60.563, 24.43, 0.041, 0.616, warm, glow)
}

function flank(b: Batch, sign: number, windows: T.Material) {
  const x = sign < 0 ? -26.4 : 19.25
  const rng = random(sign < 0 ? 531 : 677)
  // Deep reveals, limestone spandrels and a narrow gallery beside the entrance.
  for (let level = 0; level < 6; level++) {
    const y = 12 + level * 4.5
    b.block(x + sign * 1.71, y - 0.61, -83, 3.62, 1.22, 42, ivory, stone)
    const gap = sign < 0 ? [-76, -71.24] : [-71.39, -65.43]
    const spans =
      level === 3
        ? [
            [-104, gap[0]],
            [gap[1], -62],
          ]
        : [[-104, -62]]
    for (const [a, c] of spans) {
      b.block(x + sign * 0.48, y + 1.61, (a + c) / 2, 0.34, 3.3, c - a, 0x284654, steel)
      b.block(x + sign * 0.13, y + 1.61, (a + c) / 2, 0.079, 3.3, c - a, 0x84adb3, glass)
    }
    for (let i = 0; i < 24; i++) {
      const z = -103.125 + 1.75 * i
      if (level === 3 && z + 0.92 > gap[0] && z - 0.92 < gap[1]) continue
      b.block(x + sign * 0.21, y + 1.56, z + 0.875, 0.21, 3.4, 0.044, 0x7a7773, steel)
      b.block(x - 0.104 * sign, y - 0.63, z + 0.875, 0.024, 1.19, 0.022, 0x948577)
      if (rng() < 0.43) b.block(x + sign * 0.175, y + 1.63, z, 0.027, 3.21, 1.688, 0x284652, steel)
      if (i % 8 === 0 && level !== 3)
        b.wall(
          x + sign * 0.222,
          y + 1.63,
          z + 6.125,
          14,
          3.21,
          (-sign * pi) / 2,
          windows,
          level > 3 ? 0xcec0b2 : 0xfff3e7,
        )
    }
    b.block(x - sign * 0.116, y - 0.61, -83, 0.036, 0.024, 42, 0x92857d)
    b.block(x - sign * 1.49, y - 0.61, -96.65, 2.99, 1.22, 14.7, 0xece6da, stone)
    b.block(x - sign * 3.01, y - 1.09, -96.65, 0.057, 0.036, 14.7, 0x87765e, steel)
    railing(b, x - sign * 2.91, y, -104, x - sign * 2.91, -89.3)
    railing(b, x - sign * 2.91, y, -89.3, x, -89.3)
    for (let z = -103.2; z < -89.3; z += 2.1) {
      b.block(x - sign * 3, y - 0.63, z, 0.022, 1.18, 0.024, 0x948577)
      b.block(x - sign * 2.19, y - 1.24, z, 0.174, 0.041, 0.174, 0xffefc9, glow)
    }
  }
  for (const z of [-103.46, -89.44, -80.64, sign < 0 ? -70.57 : -72.19, -63.17]) {
    b.block(x, 24.76, z, 0.74, 27.94, 1.12, 0xe7decd, stone)
    for (let y = 11.87; y < 38.7; y += 0.9) b.block(x - 0.379 * sign, y, z, 0.019, 0.016, 1.12, 0x908678)
  }
}

function ceiling(b: Batch) {
  // The upper gallery spans the court above the crosswalk. Baked light pools
  // keep its underside warm even when the player stands on the outside deck.
  const oak = new T.MeshBasicMaterial({
    map: canvas(1536, 768, (c) => {
      const wash = c.createLinearGradient(0, 0, 0, 768)
      wash.addColorStop(0, '#8c7353')
      wash.addColorStop(0.37, '#d3bc92')
      wash.addColorStop(1, '#a68c70')
      c.fillStyle = wash
      c.fillRect(0, 0, 1536, 768)
      for (let y = 0; y < 768; y += 16) {
        c.fillStyle = '#7154397a'
        c.fillRect(0, y, 1536, y % 128 === 0 ? 5 : 2)
        c.fillStyle = '#fff4cd66'
        c.fillRect(0, y + 3, 1536, 1)
      }
      for (let x = 0; x < 1536; x += 96)
        for (let y = 0; y < 768; y += 128) {
          c.fillStyle = '#725835'
          c.fillRect(x + 43, y - 2, 11, 9)
          const light = c.createRadialGradient(x + 48, y, 0, x + 48, y, 82)
          light.addColorStop(0, '#ffffddaa')
          light.addColorStop(1, '#ffdd9700')
          c.fillStyle = light
          c.fillRect(x - 34, y - 82, 164, 164)
          c.fillStyle = '#fffedd'
          c.fillRect(x + 45, y + 1, 7, 5)
        }
    }),
  })
  b.block(mid, 36.072, -63.65, 46.15, 24.29, 1, 0xffffff, oak, 0, pi / 2, 0, plane)
  b.wall(mid, 37.405, -73.62, 46.15, 2.748, pi, oak, 0xddd3c1)
  // An oval reveal in the upper suspended ceiling frames the long
  // 7F-10F escalators. The walking surface above has its own through cut.
  const ledge = new T.Shape()
  ledge.moveTo(-26.78, 75.73)
  ledge.lineTo(19.86, 75.73)
  ledge.lineTo(19.86, 102.91)
  ledge.lineTo(-26.78, 102.91)
  ledge.closePath()
  const cutout = new T.Path(),
    x = longFlightX
  cutout.moveTo(x - 2.13, 90.03)
  cutout.absellipse(x, 90.03, 2.13, 3.79, pi, 2 * pi, false)
  cutout.lineTo(x + 2.13, 98.8)
  cutout.absellipse(x, 98.8, 2.13, 1.23, 0, pi, false)
  cutout.closePath()
  ledge.holes.push(cutout)
  const underside = new T.MeshStandardMaterial({ emissive: 0x696354, side: T.DoubleSide })
  b.block(0, 37.71, 0, 1, 1, 1, 0xd9d4c9, underside, 0, -pi / 2, 0, new T.ShapeGeometry(ledge, 32))
  for (let j = 0; j < 28; j++) {
    const a = (pi * j) / 28,
      c = (pi * (j + 1)) / 28
    b.pipe(
      x + 2.13 * Math.cos(a),
      37.67,
      -90.03 + 3.79 * Math.sin(a),
      x + 2.13 * Math.cos(c),
      37.67,
      -90.03 + 3.79 * Math.sin(c),
      0.09,
      aluminum,
      steel,
    )
  }
  for (let X = -26.57; X <= 19.72; X += 0.58) {
    const gap = Math.abs(X - x) < 2.24,
      length = gap ? 10.46 : 26.93
    b.block(X, 37.671, -75.89 - length / 2, 0.047, 0.061, length, 0x968e7a, steel)
  }
  for (let X = -24.26; X <= 17.5; X += 4.16)
    for (let z = -78.83; z > -100; z -= 4.82)
      if (z > -86 || Math.abs(X - x) > 2.34) b.block(X, 37.595, z, 0.177, 0.059, 0.189, warm, glow)
  for (let x = mid - 20.7; x <= mid + 20.7; x += 4.6)
    b.block(x, 36.062, -63.65, 0.028, 0.033, 24.296, 0x907d60, steel)
  for (let i = 0; i < 7; i++) {
    const z = -74.83 + 3.63 * i
    b.block(mid, 35.968, z, 45.91, 0.073, 0.141, 0x9e805e, steel)
    for (let k = -6; k <= 6; k++) b.block(mid + 3.47 * k, 35.903, z, 0.217, 0.077, 0.171, 0xffe6af, glow)
  }
  // At the north mouth the underside is ribbed, not another glazed train roof.
  b.block(mid, 43.45, -90, 47, 1.59, 28, ivory, stone)
  for (let z = -103.86; z < -76; z += 0.46) b.block(mid, 42.628, z, 46.45, 0.069, 0.037, 0x9c8e79, steel)
  for (let z = -102; z < -78; z += 5.63) {
    b.block(mid, 42.516, z, 46.45, 0.17, 0.27, 0x75674e, steel)
    for (let i = -6; i <= 6; i++) b.block(mid + i * 3.41, 42.39, z, 0.31, 0.102, 0.248, 0xffebc4, glow)
  }
}

export function atrium(scene: T.Scene, windows: T.Material) {
  const b = new Batch(scene)
  const feed = displays(b)
  flightSigns(b)
  const lift = liftBank(b)
  recessedShops(b, windows)
  b.finish(93)
  links(b)
  flank(b, -1, windows)
  flank(b, 1, windows)
  ceiling(b)
  b.finish(182)
  // The central deck opens to Grand Front on an offset axis, not on x=0.
  for (const [a, c] of [
    [-120, -29],
    [-25, -4.5],
    [13.9, 122],
  ])
    railing(b, a, 6, -104, c, -104)
  railing(b, -120, 6, -104, -120, windLanding.north)
  railing(b, -120, 6, windLanding.south, -120, -60)
  railing(b, -120, 6, -60, -16.25, -60)
  railing(b, 8.75, 6, -60, 122, -60)
  railing(b, 122, 6, -104, 122, -87.63)
  railing(b, 122, 6, -80.16, 122, -60)
  b.finish(122)
  return (time: number) => {
    feed(time)
    lift(time)
  }
}
