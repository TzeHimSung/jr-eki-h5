import * as T from 'three'
import { glow, label, steel } from '../../core/art.ts'
import { across, type Point, type Pos } from '../../core/world.ts'
import {
  stair57Z,
  midoBanks,
  qb,
  transferLockers,
  stairCupboard,
  type MidoBank,
} from './midoLandingLayout.ts'
import { Shop, plaque, print, pi, side } from './interiorArt.ts'
import { tactile } from './metroTactile.ts'
import { lockerBay } from './northServices.ts'
import { qbHouse } from './qbHouse.ts'

const iron = 0x343638,
  metal = 0x919292,
  cream = 0xeeeae3,
  stone = 0xd6d2c9,
  light = 0xfff6db
function destination(b: MidoBank, up: boolean) {
  const loop = b.platform === 1
  return print(1197, 163, (c, w, h) => {
    const ink = up ? '#faf9f6' : '#161714'
    c.fillStyle = up ? '#18191a' : '#ffd12a'
    c.fillRect(0, 0, w, h)
    if (up) {
      c.fillStyle = loop ? '#df2832' : '#1965a4'
      c.fillRect(6, 6, 258, h - 12)
      label(c, loop ? '1・2' : '11', 135, 78, 108, '#fff', 810, 'center', 226)
    } else label(c, '↑', 128, 83, 106, ink, 800, 'center', 134)
    const jp = up ? (loop ? '大阪環状線' : '特急 サンダーバード') : loop ? '御堂筋口・南口' : '御堂筋口'
    const en = up
      ? loop
        ? 'Osaka Loop Line'
        : 'Limited Express Thunderbird'
      : loop
        ? 'Midosuji Gate / South Gate'
        : 'Midosuji Gate'
    label(c, jp, 325, 52, 68, ink, 720, 'left', 801)
    label(c, en, 327, 121, 38, ink, 570, 'left', 808)
  })
}
function bank(b: Shop, bank: MidoBank) {
  const [r] = bank.ramps
  const offsets = bank.ramps.map((q) => across(r, q.from.x, q.from.z))
  const lo = Math.min(...bank.ramps.map((q, i) => offsets[i] - q.w)),
    hi = Math.max(...bank.ramps.map((q, i) => offsets[i] + q.w))
  const width = hi - lo,
    mid = (lo + hi) / 2
  const p = b.at({ x: r.from.x, z: r.from.z, yaw: Math.atan2(r.dx, r.dz) })
  const up = destination(bank, true),
    down = destination(bank, false)
  for (const high of [false, true]) {
    const y = high ? r.to.y : r.from.y,
      low = y === 3
    const v = high ? r.length + 0.989 : -0.989
    const w = width - 0.197,
      h = low ? 0.398 : 0.657
    const a = y + (low ? 2.421 : 2.863)
    p.block(mid, a, v, w + 0.065, h + 0.079, 0.137, iron, steel)
    p.block(mid, a - h / 2 - 0.037, v, w, 0.027, 0.159, light, glow)
    p.stamp(up, mid, a, v - 0.073, w, h, pi)
    p.stamp(down, mid, a, v + 0.073, w, h)
    const d = low ? 0.145 : y === 6 ? 1.422 : 0.846
    if (y === 6) p.block(mid, y + 4.592, v, w + 0.087, 0.111, 0.138, metal, steel)
    for (const s of [-1, 1]) p.block(mid + w * 0.391 * s, a + 0.5 * (h + d), v, 0.049, d, 0.048, metal, steel)
  }
  // Continue the wall of the landing to the head of the 1F shaft.
  // Tread margins are measured from the physical inside face of each rail.
  if (r.from.y === 0) {
    const y = 4.298
    p.block(mid, 5.717, r.length * 0.427, width + 0.424, 0.111, r.length + 1.564, cream)
    for (const x of [lo + 0.39, hi - 0.39]) {
      p.block(x, 5.633, r.length * 0.43, 0.286, 0.062, r.length + 1.274, iron, steel)
      p.block(x, 5.592, r.length * 0.43, 0.183, 0.026, r.length + 1.217, light, glow)
    }
    for (let i = 0; i < 15; i++) p.block(mid, 5.645, -0.951 + i * 0.524, width, 0.035, 0.013, metal, steel)
    for (const s of [-1, 1]) {
      const x = (s < 0 ? lo : hi) + s * 0.023
      p.block(x, y, r.length * 0.5, 0.087, 2.801, r.length, cream)
      for (const k of [3.077, 3.844, 4.621, 5.392])
        p.block(x, k, r.length * 0.5, 0.101, 0.011, r.length, metal, steel)
      for (let i = 0; i < 6; i++) p.block(x, y, (r.length * i) / 6, 0.105, 2.658, 0.016, metal, steel)
      p.block(x, 5.308, r.length * 0.5, 0.116, 0.081, r.length, 0xcac7be, steel)
    }
    p.block(mid, 4.874, -0.047, width + 0.182, 1.614, 0.094, stone)
    p.block(mid, 4.088, -0.057, width + 0.205, 0.095, 0.131, iron, steel)
  } else {
    if (bank.id !== 46) {
      p.block(mid, 2.839, r.length * 0.5, width + 0.092, 0.155, r.length + 0.012, stone)
      p.block(mid, 4.423, r.length, width + 0.096, 3.112, 0.091, stone)
      for (const s of [-1, 1])
        p.block(mid + s * width * 0.302, 2.738, r.length * 0.5, 0.163, 0.051, r.length - 0.448, light, glow)
    } else {
      const c = stairCupboard
      p.block(mid, 5.598, r.length + 0.095, width + 0.145, 0.583, 0.211, stone)
      b.block(c.x, 4.132, c.z, c.width, 2.236, c.depth, stone)
      b.block(c.x - 0.731, 4.105, c.z, 0.113, 2.155, c.depth - 0.101, 0xaaa7a2, steel)
      for (let i = -3; i <= 3; i++)
        b.block(c.x - 0.805, 4.11, c.z + i * 0.638, 0.021, 2.139, 0.025, 0x5c5956, steel)
      b.block(c.x, 5.231, c.z, c.width, 0.404, c.depth, stone)
    }
    const panel = plaque('足もとにご注意ください', 'Watch your step', '#f4d239', '#24241e', 518, 106)
    for (const s of [-1, 1]) {
      const x = (s < 0 ? lo : hi) + s * 0.013
      // The upper well meets the platform-side parapet at y=6.
      p.block(x, 4.399, r.length * 0.5, 0.093, 3.218, r.length + 0.056, stone)
      p.block(x, 3.484, r.length * 0.5, 0.104, 0.893, r.length + 0.015, 0x605c57)
      for (let j = 1; j < 8; j++) p.block(x, 4.371, (r.length * j) / 8, 0.113, 3.108, 0.012, 0x888681, steel)
      for (const y of [3.287, 3.66, 3.926, 4.784, 5.482])
        p.block(x, y, r.length * 0.5, 0.115, 0.018, r.length + 0.015, 0x7c7c79, steel)
      p.block(x, 5.587, r.length * 0.5, 0.119, 0.058, r.length, metal, steel)
      p.stamp(panel, x - s * 0.053, 5.809, r.length * 0.287, 1.136, 0.237, -s * side)
    }
  }
}

// The roof around 46 is a returned opening in the middle of the main
// span, while stairs 44 and 45 rise directly out of its western ends.
function ceiling(b: Shop) {
  function field(x: number, z: number, X: number, Z: number) {
    const w = X - x,
      d = Z - z,
      c = (x + X) * 0.5,
      v = (z + Z) * 0.5
    b.block(c, 5.739, v, w, 0.127, d, cream)
    const n = Math.max(1, Math.round(d / 0.234))
    for (let i = 0; i < n; i++) b.block(c, 5.674, z + ((i + 0.5) * d) / n, w, 0.008, 0.011, 0x989a96, steel)
    const count = Math.ceil(w / 2.905)
    for (let j = 0; j < count; j++) {
      const u = x + ((j + 0.5) * w) / count
      if (d < 1) continue
      b.block(u, 5.653, v, 0.052, 0.036, d - 0.019, metal, steel)
      if (j % 2 && w > 3.5) continue
      b.block(u, 5.63, v, 0.456, 0.074, Math.min(d - 0.146, 1.873), 0x969593, steel)
      b.block(u, 5.581, v, 0.399, 0.026, Math.min(d - 0.15, 1.83), 0xfff9e2, glow)
    }
  }
  field(64.538, 34.284, 90.773, 44.817)
  field(90.773, 39.205, 97.473, 44.817)
  field(90.773, 34.284, 97.473, 34.704)
  field(97.473, 34.284, 106.637, 44.817)
  field(103.117, 26.446, 106.637, 34.284)
  field(97.972, stair57Z - 0.308, 107.526, 26.446)
  field(78.542, -56.884, 92.172, -50.044)
}

function strips(b: Shop) {
  const path = (points: Point[]) => {
    for (let i = 1; i < points.length; i++) tactile(b, ...points[i - 1], ...points[i], 3)
  }
  path([
    [64.946, 40.381],
    [68.081, 39.123],
    [82.144, 39.123],
    [89.407, 40.123],
    [104.887, 40.123],
    [104.887, 22.821],
    [105.962, 22.821],
    [105.962, stair57Z + 1.514],
    [100.681, stair57Z + 1.514],
    [100.681, stair57Z + 0.631],
  ])
  path([
    [105.962, 19.62],
    [104.921, 19.62],
  ])
  path([
    [77.87, 39.123],
    [77.87, 41.418],
  ])
  path([
    [73.901, 39.123],
    [73.901, 35.237],
  ])
  path([
    [98.474, 40.123],
    [98.474, 35.998],
    [97.821, 35.998],
  ])
  path([
    [79.002, -51.687],
    [80.827, -51.687],
    [80.827, -53.851],
    [84.725, -53.851],
    [84.725, -53.003],
  ])
  for (const [x, z] of [
    [98.474, 40.123],
    [73.901, 39.123],
    [104.887, 40.123],
    [105.962, 19.62],
    [84.725, -53.851],
  ]) {
    b.block(x, 3.037, z, 0.571, 0.014, 0.571, 0xe2b22f)
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++)
        b.block(x + 0.077 * i, 3.049, z + 0.077 * j, 0.032, 0.013, 0.032, 0xfdda5a)
  }
}

function hallDetails(b: Shop) {
  // Flush maintenance panels on the two blind returns.
  for (const p of [
    b.at({ x: 86.85, z: 44.811, yaw: pi }),
    b.at({ x: 106.634, z: 29.978, yaw: -side }),
    b.at({ x: 89.8, z: -56.883, yaw: 0 }),
  ]) {
    p.block(0, 4.194, 0.056, 1.897, 2.322, 0.042, metal, steel)
    for (const d of [-1, 1]) {
      p.block(0.453 * d, 4.181, 0.078, 0.886, 2.217, 0.027, 0xbfbeb7, steel)
      p.block(0.082 * d, 4.092, 0.121, 0.029, 0.361, 0.051, iron, steel)
      for (let j = 0; j < 6; j++)
        p.block(0.457 * d, 3.336 + j * 0.059, 0.103, 0.631, 0.029, 0.017, iron, steel)
    }
    p.stamp(plaque('関係者以外立入禁止', '', '#fff', '#333', 372, 85), 0, 4.783, 0.103, 0.691, 0.143)
  }
  const frame = plaque('大阪環状線　のりば', 'Osaka Loop Line', '#ab2131', '#fff', 768, 126)
  b.stamp(frame, 106.552, 4.801, 37.073, 3.799, 0.631, -side)
  const directory = plaque('御堂筋口・南口', 'Midosuji Gate / South Gate', '#f9c638', '#1d1b18', 645, 126)
  b.stamp(directory, 70.391, 4.73, 44.736, 3.682, 0.726, pi)
}

function transferLobby(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'Midosuji M2 services'
  g.position.y = 3
  scene.add(g)
  const b = new Shop(g)
  for (const [i, q] of transferLockers.entries())
    lockerBay(b.at(q), q.width, i + 1, i === 1 ? 'IC' : 'ロッカー', i === 1)
  const title = plaque('コインロッカー', 'Coin Lockers', '#2a4244', '#fffdf2', 503, 93)
  b.block(82, 2.433, 44.113, 3.316, 0.198, 0.192, iron, steel)
  b.stamp(title, 82, 2.442, 44.006, 3.278, 0.19, pi)
  const gate = plaque('改札口へ', 'Transfer for the gates', '#ffce29', '#151b23', 591, 108)
  const loop = plaque('1・2番のりばへ', 'Osaka Loop Line lift', '#242524', '#fffdf8', 618, 115)
  for (const x of [80.82, 89.602]) {
    const u = x > 83 ? 40.071 : 39.127
    b.block(x, 2.406, u, 0.102, 0.401, 2.472, 0x242624, steel)
    b.stamp(gate, x - 0.059, 2.406, u, 2.433, 0.37, -side)
    b.stamp(loop, x + 0.059, 2.406, u, 2.433, 0.37, side)
    for (const offset of [-0.956, 0.956]) b.block(x, 2.615, u + offset, 0.031, 0.192, 0.032, metal, steel)
  }
  const turn = print(693, 236, (c, w, h) => {
    c.fillStyle = '#191d21'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ca2533'
    c.fillRect(0, 0, 197, h)
    label(c, '大阪環状線', 99, 83, 36, '#fff', 740, 'center', 181)
    label(c, 'Osaka Loop', 99, 146, 32, '#fff', 600, 'center', 181)
    label(c, '1・2番のりば', 359, 64, 53, '#fff', 785, 'center', 299)
    label(c, 'エレベーター', 361, 148, 38, '#fff', 650, 'center', 277)
    label(c, 'Elevator', 359, 203, 28, '#ffecab', 630, 'center')
    label(c, '→', 582, 112, 126, '#fff', 850, 'center')
  })
  b.block(107.428, 2.131, 19.605, 0.074, 0.552, 1.626, iron, steel)
  b.stamp(turn, 107.383, 2.131, 19.605, 1.565, 0.514, -side)
  for (const [x, z, length] of [
    [106.465, 27.702, 2.557],
    [106.465, 35.581, 9.106],
    [103.277, 30.382, 7.466],
  ]) {
    for (const y of [0.721, 0.948]) {
      b.pipe(x, y, z - 0.5 * length, x, y, z + 0.5 * length, 0.046, 0x8b7a58, steel)
      const n = Math.ceil(length / 1.648)
      for (let j = 0; j <= n; j++) {
        const v = z - 0.5 * length + ((length - 0.174) * j) / n + 0.087
        const d = x > 105 ? 0.142 : -0.142
        b.pipe(x, y - 0.007, v, x + d, y - 0.086, v, 0.029, metal, steel)
      }
    }
  }
  const small = b.compile()
  return (p: Pos) => {
    g.visible = p.y >= 0 && p.y < 6.14 && Math.hypot(p.x - 91, p.z - 37) < 68
    small.visible = Math.abs(p.y - 3) < 2.91
  }
}
export function midoLandingArt(scene: T.Scene) {
  const transfer = transferLobby(scene)
  const room = new T.Group()
  room.name = 'Midosuji M2'
  scene.add(room)
  const b = new Shop(room)
  strips(b)
  ceiling(b)
  hallDetails(b)
  for (const q of midoBanks) bank(b, q)
  const detail = b.compile()
  const shop = new T.Group()
  shop.name = 'Midosuji QB House'
  shop.position.y = 3
  scene.add(shop)
  const salon = new Shop(shop)
  qbHouse(salon.at(qb), qb.width, qb.depth, qb.height)
  const small = salon.compile()
  return (p: Pos) => {
    transfer(p)
    room.visible = p.y >= -0.25 && p.y < 13 && Math.abs(p.z) < 121 && Math.abs(p.x - 84) < 114
    detail.visible = Math.abs(p.x - 86) < 75
    const d = Math.hypot(p.x - qb.x, p.z - qb.z)
    shop.visible = p.y >= 0.17 && p.y < 6.36 && d < 66
    small.visible = d < 33
  }
}
