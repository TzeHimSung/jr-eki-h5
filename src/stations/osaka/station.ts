import * as T from 'three'
import type { Pos } from '../../core/world.ts'
import {
  Batch,
  canvas,
  contact,
  dark,
  glass,
  glow,
  greenery,
  railing,
  random,
  solid,
  steel,
  steelGray,
  warm,
} from '../../core/art.ts'
import { areas, clocks, fixtures, ramps } from './layout.ts'
import { clockwork } from './stationClocks.ts'
import { atrium, lettering } from './atrium.ts'

// One-way triangular pipe trusses on seventeen bearing lines. The roof pitches
// down from North Gate, with a run of glazed lights over each pair of chords.
function dome(scene: T.Scene) {
  const roof = new T.Group()
  roof.name = 'Dome roof'
  scene.add(roof)
  const b = new Batch(roof)
  const pitch = 0.218,
    angle = Math.atan(pitch),
    span = 100 / Math.cos(angle)
  const y = (z: number) => 41 - z * pitch
  const pearl = 0xf2f1e9,
    zinc = 0x737d85
  for (let i = -8; i <= 8; i++) {
    const x = 11 * i
    b.pipe(x, y(-50) - 3.74, -50, x, y(50) - 3.74, 50, 0.45, pearl)
    for (const d of [-1.78, 1.78]) {
      b.pipe(x + d, y(-50), -50, x + d, y(50), 50, 0.32, pearl)
      b.block(x + d, 41.24, 0, 0.19, 0.34, span, 0xc7c9bd, solid, 0, angle)
      for (let z = -50; z < 50; z += 5) {
        for (const u of [z, z + 5]) b.pipe(x, y(z + 2.5) - 3.74, z + 2.5, x + d, y(u), u, 0.172, pearl)
      }
    }
    b.block(x, 41.4, 0, 3.56, 0.09, span, 0x97c2d5, glass, 0, angle)
    b.block(x, 41.32, 0, 0.11, 0.18, span, pearl, solid, 0, angle)
    for (let z = -50; z <= 50; z += 5) {
      b.pipe(x - 1.78, y(z), z, x + 1.78, y(z), z, 0.17, pearl)
      if (z === 50) continue
      const mid = z + 2.5,
        h = y(mid) - 3.74
      b.block(x, h, mid, 0.535, 0.535, 0.56, 0xccd2d0, solid, 0, angle)
      if (z % 15 === 0) {
        b.block(x, h - 0.4, mid, 2.21, 0.29, 0.58, zinc, steel)
        for (const dx of [-0.74, 0, 0.74]) b.block(x + dx, h - 0.555, mid, 0.63, 0.036, 0.41, 0xfff6da, glow)
      }
    }
    if (i === 8) continue
    b.block(x + 5.5, 41.48, 0, 7.44, 0.14, span, 0x596272, solid, 0, angle)
    for (let j = -5; j <= 5; j++)
      b.block(x + 5.5 + 0.66 * j, 41.347, 0, 0.08, 0.154, span, zinc, steel, 0, angle)
    for (let z = -47.5; z <= 47.5; z += 20) {
      b.pipe(x, y(z) - 3.74, z, x + 11, y(z) - 3.74, z, 0.22, pearl)
      for (const dx of [0, 11]) b.pipe(x + dx, y(z) - 3.74, z, x + 5.5, y(z), z, 0.124, pearl)
    }
  }
  for (let z = -50; z <= 50; z += 2.5) b.block(0, y(z) + 0.19, z, 180, 0.27, 0.115, 0xd7dcd8, solid, 0, angle)
  for (const z of [-50, 50]) {
    b.block(0, y(z) - 4.02, z, 180, 0.72, 0.86, 0xd8dad8)
    b.block(0, y(z) - 0.27, z, 180, 1.55, 0.44, 0xe7ebe9)
    for (let x = -88; x <= 88; x += 11) {
      b.block(x, y(z) - 4.51, z, 1.92, 0.33, 1.44, dark, steel)
      for (const d of [-1.78, 1.78]) b.pipe(x, y(z) - 3.74, z, x + d, y(z), z, 0.25, pearl)
    }
  }
  b.finish()
}

function bridges(b: Batch) {
  const publicDeck = areas.find((a) => a.style === 'bridge' && !a.paid)!
  const paidDeck = areas.find((a) => a.style === 'bridge' && a.paid)!
  const plaza = areas.find((a) => a.style === 'plaza')!
  // Draw the deck edge in section: capped glass, shadow line, metal spandrel,
  // ventilated return. Cut the side rail independently at every flight.
  function edge(x: number, y: number, a: number, c: number, sign: number, flights = false) {
    let start = a
    const z = (a + c) / 2,
      length = c - a
    b.block(x, y - 0.362, z, 0.27, 0.72, length, 0x697884, steel)
    b.block(x + sign * 0.146, y - 0.195, z, 0.052, 0.27, length, 0xe6e2d6)
    b.block(x + sign * 0.147, y - 0.4, z, 0.06, 0.045, length, warm, glow)
    b.block(x + sign * 0.15, y - 0.607, z, 0.09, 0.104, length, dark, steel)
    for (let p = a + 0.28; p < c; p += 2.28)
      b.block(x + sign * 0.165, y - 0.36, p, 0.133, 0.72, 0.054, 0x424751, steel)
    if (flights) {
      const entries = ramps.filter((r) => r.to.y === y && r.dx < 0).sort((r, t) => r.to.z - t.to.z)
      for (const { to, w } of entries) {
        railing(b, x, y, start, x, to.z - w - 0.1)
        start = to.z + w + 0.1
      }
    }
    railing(b, x, y, start, x, c)
  }
  edge(publicDeck.x0, 12, publicDeck.z0, publicDeck.z1, -1)
  edge(publicDeck.x1, 12, publicDeck.z0, paidDeck.z0, 1)
  edge(publicDeck.x1, 12, paidDeck.z1, publicDeck.z1, 1)
  edge(paidDeck.x1, 12, paidDeck.z0, paidDeck.z1, 1, true)
  for (const z of [paidDeck.z0, paidDeck.z1]) railing(b, paidDeck.x0, 12, z, paidDeck.x1, z)
  edge(plaza.x0, 18, plaza.z0, plaza.z1, -1)
  edge(plaza.x1, 18, plaza.z0, plaza.z1, 1)
  for (const deck of [publicDeck, plaza]) {
    for (const z of [deck.z0, deck.z1]) {
      const entry = ramps.find((r) => r.to.y === deck.y && Math.abs(r.to.z - z) < 1)!
      const left = entry.to.x - entry.w - 0.1,
        right = entry.to.x + entry.w + 0.1
      for (const [lo, hi] of [
        [deck.x0, left],
        [right, deck.x1],
      ]) {
        railing(b, lo, deck.y, z, hi, z)
        b.block((lo + hi) / 2, deck.y - 0.376, z, hi - lo, 0.73, 0.29, 0xa7b4ba, steel)
        b.block((lo + hi) / 2, deck.y - 0.26, z, hi - lo, 0.05, 0.32, warm, glow)
      }
    }
  }
  // Deep perimeter beams and a suspended luminous ceiling over the bridge.
  for (let z = -40; z <= 40; z += 4) {
    b.block(0, 17.18, z, 36.91, 0.42, 0.37, 0xb4b7b9)
    for (let x = -15; x <= 15; x += 5) {
      b.block(x, 16.94, z, 3.8, 0.145, 0.56, 0x525c63, steel)
      b.block(x, 16.855, z, 3.69, 0.034, 0.32, 0xfff3d6, glow)
    }
    if (z % 8) continue
    for (const [x, side] of [
      [-12, -1],
      [6, 1],
    ]) {
      if (x === 6 && Math.abs(z) < 8) continue
      b.block(x, 14.35, z, 0.29, 5.23, 0.38, steelGray, steel)
      b.pipe(x, 15.62, z, x + side * 4.2, 17.22, z, 0.225, 0xd6d9d7)
    }
  }
  for (let x = -18; x <= 18; x++) b.block(x, 17.4, 0, 0.984, 0.12, 82.98, x % 5 ? 0xacb0aa : 0x585d64)
  b.finish()
}

function gateBuildings(b: Batch) {
  const ivory = 0xd8d8cf,
    aluminum = 0xc9ced0
  const rng = random(607)
  const rooms = new T.MeshBasicMaterial({
    map: canvas(1024, 1024, (c) => {
      c.fillStyle = '#19222d'
      c.fillRect(0, 0, 1024, 1024)
      for (let j = 0; j < 8; j++) {
        let lit = false
        for (let i = 0; i < 16; i++) {
          const x = i * 64,
            y = j * 128
          if (i % 4 === 0 || rng() > 0.7) lit = rng() > 0.48
          const tint = rng() > 0.4 ? '#ffda9d' : '#d4e4ff'
          const g = c.createLinearGradient(x, y, x + 40, y + 96)
          g.addColorStop(0, lit ? tint : '#607385')
          g.addColorStop(0.24, lit ? '#ac9889' : '#2f475d')
          g.addColorStop(1, lit ? '#585665' : '#162537')
          c.fillStyle = g
          c.fillRect(x + 2, y + 1, 60, 100)
          if (lit) {
            c.fillStyle = tint
            c.fillRect(x + 4, y + 8, 56, 5)
            c.fillStyle = '#27243488'
            for (let k = 0; k < 3; k++) c.fillRect(x + 1 + 18 * k, y + 59 + rng() * 27, 13, 24)
          }
          c.fillStyle = '#1a223288'
          c.fillRect(x + 2, y + 27, 60, 3)
          c.fillRect(x + 2, y + 91, 60, 12)
        }
      }
    }),
  })
  function block(x0: number, x1: number, z0: number, z1: number, y: number, h: number) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2
    const w = x1 - x0,
      d = z1 - z0
    b.block(x, y + h / 2, z, w, h, d, 0x566573)
    b.block(x, y + h, z, w + 0.58, 0.42, d + 0.58, ivory)
    const levels = Math.max(1, Math.round(h / 36))
    for (const s of [-1, 1]) {
      const Z = z + s * (d / 2 + 0.038),
        X = x + s * (w / 2 + 0.038)
      for (let k = 0; k < levels; k++) {
        const Y = y + (h * (k + 0.5)) / levels
        const n = Math.ceil(w / 49)
        for (let i = 0; i < n; i++)
          b.wall(x0 + (w * (i + 0.5)) / n, Y, Z, w / n, h / levels, s < 0 ? Math.PI : 0, rooms)
        b.wall(X, Y, z, d, h / levels, (s * Math.PI) / 2, rooms)
      }
      for (let j = 0; j < levels * 8; j++) {
        const Y = y + ((j + 0.09) * h) / (8 * levels)
        b.block(x, Y, Z, w, 0.49, 0.57, j % 3 ? 0xa5a9a8 : ivory, steel)
      }
      for (let u = x0; u <= x1; u += 6) b.block(u, y + h / 2, Z, 0.19, h, 0.73, ivory)
    }
  }
  block(-120, -18, -73, -52, 17.78, 34)
  block(18, 122, -73, -52, 17.78, 34)
  block(-17.91, 17.91, -73, -56, 30, 21.78)
  block(-120, -21.4, -104, -73.1, 11.28, 40.5)
  block(21.4, 82, -104, -73.1, 11.28, 40.5)
  block(82, 122, -78, -73.1, 11.28, 40.5)
  block(-111, -46, -95, -62, 51.78, 101.2)
  block(-85, -18, 56, 104, 17.78, 45.1)
  block(18, 77, 56, 104, 17.78, 45.1)
  block(-17.91, 17.91, 60, 104, 30, 32.88)
  block(-78, -26, 63, 96, 62.88, 54)
  for (const sign of [-1, 1]) {
    const end = sign < 0 ? 120 : 85,
      z = sign < 0 ? -52 : 56
    const face = sign < 0 ? 0 : Math.PI
    const gate = sign < 0 ? 'N O R T H   G A T E   B U I L D I N G' : 'S O U T H   G A T E   B U I L D I N G'
    for (const [a, c] of [
      [-end, -12.4],
      [6.4, end],
    ]) {
      const x = (a + c) / 2,
        len = c - a
      b.block(x, 14.53, z + sign * 10.24, len, 6.5, 20.38, 0x303c46, steel)
      b.block(x, 16.38, z, len, 0.229, 0.326, 0xc29877, glow)
      b.block(x, 12, z, len, 0.68, 0.84, ivory)
      for (let u = a; u < c; u += 2.72) b.block(u, 14.78, z, 0.116, 5.9, 0.41, aluminum, steel)
    }
    // Keep a double-height opening over the two flights. The name sits on
    // the upper retail link, with the recessed gallery visible underneath.
    b.block(0, 26.87, z, 36.51, 1.18, 4.7, ivory)
    railing(b, -18, 27.46, z - sign * 2.21, 18, z - sign * 2.21)
    b.block(0, 25.15, z - sign * 2.16, 31, 4.84, 0.98, 0x22323b, steel)
    b.wall(0, 25.19, z - sign * 2.67, 23, 4.58, face, lettering('OSAKA   STATION   CITY', gate))
    b.block(0, 22.76, z - sign * 2.25, 31, 0.09, 1.01, 0xffd688, glow)
    const back = sign * 68
    b.block(0, 23.69, back, 36, 12.62, 0.11, 0x6c94a7, glass)
    for (let x = -18; x <= 18; x += 3) {
      b.block(x, 23.69, back, 0.14, 12.62, 0.39, 0x9ca5ad, steel)
      b.block(x, 26.22, z, 0.24, 0.12, 2.95, 0xffe8b9, glow)
    }
    for (const y of [17.38, 22.63, 27.88]) {
      b.block(0, y, back, 36.12, 0.62, 2.36, ivory)
      b.block(0, y - 0.26, back - sign * 1.2, 35.92, 0.043, 0.093, warm, glow)
    }
    for (const s of [-1, 1]) {
      for (const w of [13, 14.72]) {
        b.block(s * w, 19.5, z - sign * 2.45, 0.45, 15.44, 0.69, ivory)
        b.block(s * w, 19.5, z - sign * 2.8, 0.068, 15.44, 0.053, warm, glow)
      }
    }
  }
  // Eave supports stay outside the swept envelope of the nearest train.
  for (let x = -88; x <= 88; x += 11) {
    b.block(x, 46.88, -51.5, 2.29, 1, 3.92, ivory, steel)
    if (Math.abs(x) <= 11) continue
    b.pipe(x, 6, 52.4, x, 21.32, 52.4, 1.14, 0xa5a8ab)
    for (const dx of [-4.6, 4.6]) b.pipe(x, 19.13, 52.4, x + dx, 25.81, 50, 0.56, ivory)
  }
  b.block(0, 25.67, 50, 180, 0.74, 1.8, ivory)
  // Soffits above the 2F retail galleries; open at the central escalator bay.
  for (const [a, c, z, depth] of [
    [-120, -21.4, -91, 26],
    [21.4, 82, -91, 26],
    [-65, 52, 89, 30],
  ]) {
    const x = (a + c) / 2
    b.block(x, 11.57, z, c - a, 0.63, depth, ivory)
    for (let u = a + 1; u < c; u += 3) {
      b.block(u, 11.185, z, 0.133, 0.21, depth, 0x645e59, steel)
      if (u < c - 1)
        for (const dz of [-8, 0, 8]) b.block(u + 0.28, 11.194, z + dz, 0.122, 0.096, 5.65, 0xffefd7, glow)
    }
  }
  b.block(-6.5, 14.7, 89, 117, 6.38, 30, 0x44454b)
  b.wall(-6.5, 14.68, 73.97, 15.83, 3.16, Math.PI, lettering('大 丸 梅 田 店', 'DAIMARU   UMEDA'))
  for (const side of [-1, 1]) {
    b.block(27 * side, 14.41, -104.08, 11.91, 3.18, 0.44, 0x21292e, steel)
    b.block(27 * side, 12.82, -104.17, 11.91, 0.072, 0.44, warm, glow)
  }
  b.block(0, 47.87, -104, 42, 4.36, 1.67, 0x323e4c, steel)
  b.wall(0, 47.89, -104.85, 22, 4.36, Math.PI, lettering('OSAKA  STATION  CITY'))
  b.finish()
}

function cafe(b: Batch) {
  const walnut = 0x774b35,
    cream = 0xe6d8bb,
    bronze = 0x40372e
  const z = 17
  contact(b, 13.7, 18, z, 9.8, 13.9)
  b.block(14.75, 18.52, z, 3.72, 1.04, 9.62, walnut)
  b.block(14.75, 19.07, z, 3.87, 0.11, 9.72, cream)
  b.block(16.52, 20.14, z, 0.24, 2.15, 9.59, bronze)
  b.block(14.13, 21.36, z, 4.98, 0.47, 9.98, 0x243d39, steel)
  b.block(14.13, 21.102, z, 4.95, 0.047, 9.95, 0xba794a)
  b.block(11.664, 21.106, z, 0.062, 0.043, 9.7, warm, glow)
  b.wall(11.612, 21.369, z, 3.78, 0.58, -Math.PI / 2, lettering('CAFFE   DEL   SOLE'))
  const sideMark = lettering('CAFFE   DEL   SOLE')
  for (const s of [-1, 1]) {
    const Z = z + s * 4.76
    b.wall(14.15, 21.357, z + s * 5.002, 3.26, 0.524, s > 0 ? 0 : Math.PI, sideMark)
    b.block(14.74, 20.1, Z, 3.53, 2.06, 0.076, 0x8eabb1, glass)
    b.block(13.04, 20.1, Z, 0.1, 2.06, 0.111, bronze, steel)
    for (const h of [19.44, 19.96, 20.48]) {
      b.block(16.146, h, z + 2.91 * s, 0.59, 0.062, 3.6, walnut)
      b.block(15.932, h - 0.04, z + 2.91 * s, 0.08, 0.025, 3.5, warm, glow)
      for (let k = 0; k < 12; k++) {
        const x = 16.023,
          p = z + s * (1.42 + k * 0.274)
        b.pipe(x, h + 0.033, p, x, h + 0.32, p, 0.131, k % 3 === 0 ? 0x9a692b : 0x465e45, steel)
        b.pipe(x, h + 0.13, p, x, h + 0.217, p, 0.135, cream)
      }
    }
  }
  for (const Z of [13.49, 15.214, 17, 18.786, 20.51]) {
    b.pipe(13.19, 20.61, Z, 13.19, 21.1, Z, 0.023, bronze, steel)
    b.dot(13.19, 20.524, Z, 0.247, 0.237, 0.247, 0xffcf7b, glow)
    b.pipe(13.19, 20.59, Z, 13.19, 20.66, Z, 0.272, bronze, steel)
  }
  for (let i = 0; i < 61; i++)
    b.block(12.874, 18.51, 12.284 + i * 0.157, 0.056, 0.96, 0.121, i % 3 ? 0x986343 : 0xb07451)
  b.block(12.847, 18.142, z, 0.056, 0.035, 9.59, 0xffcd82, glow)
  b.block(13.26, 19.466, 15, 0.58, 0.66, 1.49, steelGray, steel)
  b.block(13.26, 19.644, 15, 0.63, 0.192, 1.51, dark, steel)
  b.block(13.36, 19.485, 19, 0.71, 0.7, 2.5, 0xaccdcc, glass)
  for (const h of [19.19, 19.498, 19.805]) {
    b.block(13.36, h, 19, 0.71, 0.047, 2.5, cream)
    if (h < 19.7)
      for (let k = 0; k < 6; k++)
        b.dot(13.31, h + 0.086, 18 + 0.4 * k, 0.29, 0.151, 0.224, 0xd39b59, solid, true)
  }
  const seat = new T.CylinderGeometry(0.5, 0.5, 1, 20)
  for (const Z of [13.88, 17, 20.12]) {
    const x = 11.524
    b.block(x, 18.793, Z, 0.842, 0.065, 0.842, cream, solid, 0, 0, 0, seat)
    b.pipe(x, 18, Z, x, 18.784, Z, 0.091, bronze, steel)
    b.pipe(x, 18, Z, x, 18.056, Z, 0.49, bronze, steel)
    for (const s of [-1, 1]) {
      const p = Z + 0.68 * s
      b.block(x, 18.46, p, 0.478, 0.07, 0.439, walnut)
      b.block(x, 18.79, p + 0.23 * s, 0.49, 0.28, 0.041, 0x354a3e)
      for (const d of [-1, 1])
        for (const dz of [-1, 1])
          b.pipe(
            x + 0.207 * d,
            18,
            p + 0.206 * dz,
            x + 0.194 * d,
            s === dz ? 18.896 : 18.45,
            p + 0.193 * dz,
            0.036,
            bronze,
            steel,
          )
    }
  }
}

function tokiDetails(b: Batch) {
  for (const { x, z, gold } of clocks) {
    const metal = gold ? 0xd3a75f : 0xb6c8d9
    for (const r of [2.36, 2.49, 4.14])
      b.block(
        x,
        18.016,
        z,
        1,
        1,
        1,
        metal,
        steel,
        0,
        -Math.PI / 2,
        0,
        new T.RingGeometry(r, r + (r > 3 ? 0.08 : 0.041), 96),
      )
    for (let k = 0; k < 60; k++) {
      const a = (k * Math.PI) / 30,
        big = k % 5 === 0
      b.block(
        x + 3.78 * Math.sin(a),
        18.015,
        z + 3.78 * Math.cos(a),
        big ? 0.139 : 0.068,
        0.007,
        big ? 0.54 : 0.193,
        big ? metal : 0x494c52,
        steel,
        a,
      )
    }
  }
  for (const s of [-1, 1]) {
    for (const x of [8.31, 8.72, 14.14])
      b.block(
        s * x,
        18.013,
        0,
        x === 8.72 ? 0.32 : 0.054,
        0.009,
        82.9,
        x === 8.72 ? 0x555962 : 0xb39b62,
        steel,
      )
    for (let z = -40; z <= 40; z += 2.5) {
      b.block(s * 17.77, 18.016, z, 0.37, 0.014, 0.244, 0x414650, steel)
      b.block(s * 17.77, 18.026, z, 0.26, 0.01, 0.124, 0xffd88d, glow)
    }
  }
  const rng = random(742)
  for (const f of fixtures.filter((f) => f.y === 18 && f.x1 - f.x0 === 2)) {
    const x = (f.x0 + f.x1) / 2,
      z = (f.z0 + f.z1) / 2,
      s = Math.sign(x)
    contact(b, x, 18, z, 4, 6.6)
    b.block(x, 18.21, z, 1.89, 0.42, 3.91, 0x393434)
    b.block(x + s * 0.28, 18.612, z, 1.39, 0.49, 3.89, 0x6e5b49)
    b.block(x + s * 0.28, 18.827, z, 1.43, 0.054, 3.96, 0xb0a083, steel)
    b.block(x - s * 0.952, 18.258, z, 0.066, 0.042, 3.76, warm, glow)
    for (let k = 0; k < 22; k++)
      b.block(x - s * 0.697, 18.456, z - 1.86 + k * 0.177, 0.592, 0.082, 0.159, k % 3 ? 0x995d38 : 0xab7552)
    greenery(b, x + s * 0.24, 18.81, z, 0.89)
    for (let i = 0; i < 45; i++)
      b.dot(
        x + s * 0.29 + (rng() - 0.5) * 1.13,
        18.951 + 0.19 * rng(),
        z + (rng() - 0.5) * 3.61,
        0.4,
        0.29,
        0.43,
        [0x638146, 0x5d8448, 0x849a55, 0x415735][i % 4],
        solid,
        true,
      )
  }
  b.finish(74)
  cafe(b)
  b.finish(74)
}

export function station(scene: T.Scene) {
  atrium(scene)
  dome(scene)
  bridges(new Batch(scene))
  gateBuildings(new Batch(scene))
  tokiDetails(new Batch(scene))
  const tick = clockwork(scene)
  tick(0)
  return (time: number, _p: Pos) => tick(time)
}
