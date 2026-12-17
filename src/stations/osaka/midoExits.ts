import * as T from 'three'
import { glow, label, steel } from '../../core/art.ts'
import type { Pos, Ramp } from '../../core/world.ts'
import { cheeks, lawson, portals } from './eastCourtLayout.ts'
import { plaque, print, Shop, windowGlass } from './interiorArt.ts'
import { convenience } from './jrKonbini.ts'

const stone = 0xe8e6e0,
  alu = 0x9b9e9e,
  dark = 0x25272a
const up = plaque('非常口', 'EXIT', '#29876e', '#f3ffef', 138, 78)
function gate(b: Shop, site: (typeof portals)[number]) {
  const { width: w, jp, en } = site
  const north = site === portals[0]
  const outside = print(1098, 206, (c, w, h) => {
    c.fillStyle = north ? '#e5e4da' : '#fffde9'
    c.fillRect(0, 0, w, h)
    c.fillStyle = north ? '#eeeee6' : '#0757a2'
    c.fillRect(0, 0, 227, h)
    label(c, 'JR', 109, 99, 128, north ? '#0970b2' : '#f5fbff', 900, 'center', 195)
    label(c, '大阪駅' + jp, 651, 72, 92, '#25262a', 760, 'center', 791)
    label(c, 'Osaka Station ' + en, 651, 157, 46, '#282829', 640, 'center', 803)
  })
  const inside = print(1098, 206, (c, w, h) => {
    c.fillStyle = '#ffca13'
    c.fillRect(0, 0, w, h)
    label(c, '↑', 93, 103, 149, '#141715', 720, 'center')
    label(c, jp, 420, 71, 93, '#111315', 720, 'center', 467)
    label(c, en, 420, 155, 48, '#17191b', 670, 'center', 477)
    label(c, north ? '阪急電車' : '大阪シティバス', 879, 67, 49, '#111315', 700, 'center', 385)
    label(c, north ? '地下鉄 御堂筋線' : '阪神電車', 879, 139, 49, '#171a18', 630, 'center', 385)
  })
  for (const s of [-1, 0, 1]) {
    const x = (s * w) / 2
    b.block(x, 1.946, 0, 0.889, 3.876, 0.764, stone)
    for (const k of [-1, 1]) {
      b.block(x, 0.139, k * 0.38, 0.895, 0.246, 0.034, 0x5b5651, steel)
      for (const y of [0.314, 1.418, 2.523, 3.615])
        b.block(x, y, k * 0.382, 0.891, 0.015, 0.012, 0x666762, steel)
      if (!s) b.stamp(up, x, 2.562, k * 0.393, 0.353, 0.194, k < 0 ? Math.PI : 0)
      if (s * k === 1) continue
      // Paired narrow leaves fold back against the stone jamb.
      for (let i = 0; i < 3; i++) {
        const u = x + k * (0.487 + i * 0.068)
        b.block(u, 1.279, 0, 0.026, 2.387, 0.688, 0xacc1c9, windowGlass)
        for (const z of [-0.351, 0.351]) b.block(u, 1.278, z, 0.052, 2.407, 0.061, alu, steel)
        for (const y of [0.098, 1.055, 2.498]) b.block(u, y, 0, 0.064, 0.081, 0.766, alu, steel)
        b.block(u + k * 0.031, 1.062, 0, 0.005, 0.178, 0.642, 0x9fa3a1, steel)
      }
    }
  }
  for (const side of [-1, 1]) {
    const x = (side * w) / 4,
      width = w / 2 - 0.9
    b.block(x, 3.27, 0, width, 1.415, 0.763, stone)
    for (const sign of [-1, 1]) {
      const a = sign < 0 ? Math.PI : 0
      b.block(x, 3.19, sign * 0.382, width - 0.046, 0.933, 0.046, dark, steel)
      b.stamp(sign > 0 ? outside : inside, x, 3.19, sign * 0.408, width - 0.104, 0.868, a)
      b.block(x, 2.622, sign * 0.313, width - 0.017, 0.047, 0.136, 0x565a5b, steel)
    }
    b.block(x, 2.568, 0, width - 0.08, 0.065, 0.407, alu, steel)
    b.block(x, 2.529, 0, width - 0.56, 0.017, 0.126, 0xf6f5f0, glow)
    b.block(x, 0.015, 0, width - 0.092, 0.018, 0.41, 0x9f9d95, steel)
    for (let j = -2; j <= 2; j++) b.block(x, 0.026, j * 0.078, width - 0.11, 0.008, 0.012, dark)
  }
}

const metroName = print(978, 174, (c, w, h) => {
  c.fillStyle = '#212326'
  c.fillRect(0, 0, w, h)
  label(c, '↓', 89, 78, 128, '#fff', 720, 'center')
  c.beginPath()
  c.strokeStyle = '#e73542'
  c.lineWidth = 16
  c.arc(248, 86, 70, 0, Math.PI * 2)
  c.stroke()
  label(c, 'M16', 248, 84, 54, '#fff', 700, 'center')
  label(c, '地下鉄 御堂筋線', 645, 53, 69, '#fffdf2', 700, 'center', 560)
  label(c, 'Subway Midosuji Line', 645, 127, 43, '#fffdf2', 600, 'center', 568)
})

function subway(b: Shop, x: number, z: number, upper: boolean, exit: number) {
  const h = upper ? 2.99 : -3.123
  const width = exit === 9 ? 3.32 : 4.76
  const arrow = print(1032, 181, (c, w, h) => {
    c.fillStyle = '#1b1d22'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ffcc26'
    c.fillRect(0, 0, 345, h)
    label(c, '出口 ' + exit, 131, 90, 72, '#222', 780, 'center', 207)
    label(c, '↑', 292, 84, 79, '#222', 790, 'center')
    label(c, 'JR線 大阪駅', 683, 56, 66, '#fff', 760, 'center')
    label(c, exit === 9 ? 'Midosuji Gate' : 'South Gate / Bus', 681, 131, 50, '#fff', 580, 'center')
  })
  b.block(x, h, z, width + 0.103, 0.723, 0.148, dark, steel)
  for (const s of [-1, 1]) {
    b.stamp(s < 0 ? metroName : arrow, x, h, z + s * 0.077, width, 0.678, s > 0 ? 0 : Math.PI)
    const drop = (upper ? 4.034 : -1.672) - h - 0.302
    b.block(x + s * 0.396 * width, h + 0.302 + drop / 2, z, 0.047, drop, 0.046, alu, steel)
  }
}

export function midosujiAccess(group: T.Group, r: Ramp, exit: 8 | 9) {
  const b = new Shop(group)
  const z = (r.to.z + r.from.z) / 2
  // Exit 8 replaces complete panels in the south hall; exit 9 pierces
  // the narrower polygon cut in the subway soffit. Close the reveal against each ceiling.
  const pad = exit === 8 ? 4.46 : r.w + 0.3
  const head = exit === 8 ? 0.55 : 0.414
  const foot = exit === 8 ? 1.153 : 0.8
  const center = r.from.x
  for (const side of [-1, 1]) {
    const edge = r.w + 0.061
    const mid = center + side * (edge + pad) * 0.5
    b.block(mid, -1.756, z, pad - edge, 0.183, r.length, stone)
    if (exit === 8) {
      b.block(mid, -1.854, z, 0.363, 0.056, r.length - 0.082, alu, steel)
      b.block(mid, -1.886, z, 0.223, 0.026, r.length - 0.322, 0xfff5da, glow)
    }
  }
  b.block(center, -1.756, r.to.z - head / 2, pad * 2, 0.183, head, stone)
  b.block(center, -1.756, r.from.z + foot / 2, pad * 2, 0.183, foot, stone)
  // Above the lower suspended ceiling the cut would otherwise expose
  // the void between the suspended panels and the street slab.
  for (const side of [-1, 1]) {
    const x = r.from.x + side * (r.w + 0.078)
    b.block(x, -1.286, z, 0.115, 2.503, r.length, stone)
    for (const y of [-0.219, -1.205, -2.284]) b.block(x, y, z, 0.133, 0.031, r.length, alu, steel)
    for (let i = -4; i <= 4; i++) b.block(x, -1.31, z + (i * r.length) / 9, 0.127, 2.448, 0.013, 0x62636b)
    b.block(x, -0.679, z, 0.13, 0.084, r.length - 0.081, 0xfff8df, glow)
  }
  b.block(r.from.x, -1.285, r.from.z + 0.059, r.w * 2 + 0.201, 2.488, 0.106, stone)
  b.block(r.from.x, -2.402, r.from.z + 0.014, r.w * 2 + 0.215, 0.178, 0.123, alu, steel)
  subway(b, r.to.x, r.to.z - 0.872, true, exit)
  subway(b, r.from.x, r.from.z + (exit === 9 ? 1.694 : 1.13), false, exit)
  b.compile()
}

function exitNine(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'Umeda 9 landing'
  scene.add(g)
  const lower = new T.Group()
  lower.position.y = -6
  g.add(lower)
  const batch = new Shop(lower),
    b = batch.at(lawson)
  const { width: w, depth: d } = lawson
  b.block(0, 1.744, -d + 0.082, w, 3.466, 0.12, stone)
  b.block(0, 3.241, -d / 2, w - 0.025, 0.466, d - 0.056, stone)
  b.block(0, 2.683, -0.565, w - 0.094, 0.691, 1.033, 0x1364ae)
  b.stamp(plaque('LAWSON', '', '#1560a6', '#fff', 1042, 141), 0, 2.69, -0.042, 4.106, 0.537)
  for (const s of [-1, 1]) {
    b.block(s * (w / 2 - 0.115), 1.694, -d / 2, 0.208, 3.367, d - 0.032, stone)
    b.block(0, 2.679 + s * 0.317, -0.038, w - 0.118, 0.024, 0.018, 0xe9faff, glow)
  }
  b.block(0, 2.331, -1.556, w - 0.182, 0.054, 2.931, 0xf6f4ef)
  b.block(0, 1.151, -3.95, w - 0.264, 2.288, 0.198, stone)
  convenience(b.at({ x: 0, z: -0.12, yaw: 0 }), w - 0.46, 3.67, 3, true)
  batch.compile()
  const upper = new Shop(g)
  for (const [lo, hi] of cheeks) {
    const u = (lo + hi) / 2
    upper.block(u, 1.99, 22.183, hi - lo - 0.037, 3.949, 12.272, stone)
    upper.block(u, 0.124, 22.183, hi - lo - 0.018, 0.211, 12.29, 0x524f49, steel)
    for (let i = 0; i <= 7; i++) {
      upper.block(u, 1.96, 16.059 + 1.748 * i, hi - lo - 0.012, 3.831, 0.014, alu, steel)
    }
    for (const h of [0.26, 1.456, 2.652])
      upper.block(u, h, 22.183, hi - lo - 0.012, 0.013, 12.291, alu, steel)
  }
  upper.compile()
  return g
}

export function midoExits(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'Midosuji entrances'
  scene.add(g)
  const batch = new Shop(g)
  for (const portal of portals) gate(batch.at(portal), portal)
  batch.compile()
  const metro = exitNine(scene)
  return (p: Pos) => {
    g.visible = p.y >= -3.5 && p.y < 6.1 && Math.abs(p.x - 138) < 123 && Math.abs(p.z) < 129
    metro.visible = p.y >= -6.21 && p.y < 5.82 && Math.abs(p.x - 145) < 85 && Math.abs(p.z - 32) < 88
  }
}
