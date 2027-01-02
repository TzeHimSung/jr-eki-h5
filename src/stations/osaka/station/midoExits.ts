import * as T from 'three'
import { glow, label, steel } from '../../../core/art.ts'
import type { Pos, Ramp } from '../../../core/world.ts'
import { cheeks, lawson, metro9, portals } from './eastCourtLayout.ts'
import { plaque, print, Shop } from '../districts/interiors/interiorArt.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'
import { convenience } from './jrKonbini.ts'
import { midoExit9EscalatorPosters } from '../signage/jrEscalatorPosters.ts'
import {
  JR,
  drawArrow,
  drawExitCodeBox,
  drawJrMonogram,
  drawOperatorBadge,
} from '../signage/index.ts'

const stone = 0xf4f2ec,
  taupeGranite = 0xaba79d,
  alu = 0x9b9e9e,
  dark = 0x25272a,
  pewter = 0xc4c8ca
const up = plaque('非常口', 'EXIT', '#29876e', '#f3ffef', 138, 78)

// Official backlit white Osaka Metro Exit 9 overhead lintel fascia
// (1f_midosuji_exit9_escalator_walls_2023.webp):
// Osaka Metro | 梅田駅 Umeda Station | 9 出入口 | M 御堂筋線 Midosuji Line
const exit9LintelNorth = print(1184, 224, (c, w, h) => {
  c.fillStyle = '#f8f9fb'
  c.fillRect(0, 0, w, h)
  // Official Osaka Metro deep-blue bottom stripe
  c.fillStyle = '#153b82'
  c.fillRect(0, h - 18, w, 18)

  // Left Osaka Metro blue corporate block + stylized M emblem
  c.fillStyle = '#164596'
  c.fillRect(0, 0, 148, h - 18)
  c.strokeStyle = '#ffffff'
  c.lineWidth = 10
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(34, 134)
  c.lineTo(48, 56)
  c.lineTo(74, 114)
  c.lineTo(100, 56)
  c.lineTo(114, 134)
  c.stroke()
  label(c, 'Osaka Metro', 74, 174, 21, '#ffffff', 720, 'center', 132)

  // Station name: 梅田駅 / Umeda Station
  label(c, '梅田駅', 182, 74, 68, '#1b1f26', 780, 'left', 260)
  label(c, 'Umeda Station', 184, 148, 34, '#323842', 580, 'left', 260)

  // Dark charcoal circular exit badge "9" + "出入口 / Exit"
  c.fillStyle = '#252930'
  c.beginPath()
  c.arc(482, 82, 42, 0, Math.PI * 2)
  c.fill()
  label(c, '9', 482, 85, 56, '#ffffff', 840, 'center')
  label(c, '出入口', 538, 66, 36, '#1f232a', 760, 'left', 124)
  label(c, 'Exit', 540, 108, 24, '#444a54', 600, 'left', 124)

  // Hairline divider
  c.fillStyle = '#cbd0d8'
  c.fillRect(676, 30, 3, h - 78)

  // Iconic Osaka Metro Midosuji Line crimson red "M" circle + line title
  c.fillStyle = '#e5171f'
  c.beginPath()
  c.arc(746, 86, 48, 0, Math.PI * 2)
  c.fill()
  label(c, 'M', 746, 90, 62, '#ffffff', 860, 'center')
  label(c, '御堂筋線', 816, 68, 58, '#1b1f26', 780, 'left', 340)
  c.fillStyle = '#e5171f'
  c.fillRect(816, 110, 322, 6)
  label(c, 'Midosuji Line', 818, 150, 34, '#363c46', 600, 'left', 340)
})

const exit9LintelSouth = print(1184, 224, (c, w, h) => {
  c.fillStyle = JR.darkBg
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffd200'
  c.fillRect(0, 0, 370, h)
  drawExitCodeBox(c, 134, h / 2, 208, 128, '出口 9', JR.exitInk, '#ffd200')
  drawArrow(c, 302, h / 2, 88, 'up', JR.exitInk)
  drawOperatorBadge(c, 456, h / 2, 98, 'JR')
  label(c, 'JR線 大阪駅・御堂筋口', 536, 72, 64, '#ffffff', 780, 'left', 610)
  label(c, 'JR Osaka Station · Midosuji Gate', 538, 152, 38, JR.darkMuted, 560, 'left', 610)
})
function gate(b: Shop, site: (typeof portals)[number]) {
  const { width: w, jp, en } = site
  const north = site === portals[0]
  const outside = print(1098, 206, (c, w, h) => {
    c.fillStyle = north ? '#efeee6' : '#faf9f2'
    c.fillRect(0, 0, w, h)
    c.fillStyle = north ? '#0072bc' : '#0072bc'
    c.fillRect(0, 0, 224, h)
    drawJrMonogram(c, 34, 62, 1.75, '#ffffff')
    label(c, '大阪駅' + jp, 654, 72, 86, JR.exitInk, 780, 'center', 810)
    label(c, 'Osaka Station ' + en, 654, 155, 44, '#2b2f38', 600, 'center', 810)
  })
  const inside = print(1098, 206, (c, w, h) => {
    c.fillStyle = JR.exitBg
    c.fillRect(0, 0, w, h)
    drawArrow(c, 78, h / 2, 102, 'up', JR.exitInk)
    label(c, jp, 152, 70, 82, JR.exitInk, 780, 'left', 490)
    label(c, en, 154, 154, 42, '#24272e', 600, 'left', 490)
    c.fillStyle = '#1e2026'
    c.fillRect(660, 28, 3, h - 56)
    drawOperatorBadge(c, 712, 68, 52, north ? 'HK' : 'BUS')
    drawOperatorBadge(c, 712, 142, 52, north ? 'M16' : 'HS')
    label(c, north ? '阪急電車' : '大阪シティバス', 754, 68, 44, JR.exitInk, 720, 'left', 324)
    label(c, north ? '地下鉄 御堂筋線' : '阪神電車', 754, 142, 44, JR.exitInk, 700, 'left', 324)
  })
  const stoneMat = jrPbr().honedMarble
  const painted = jrPbr().paintedSteel
  for (const s of [-1, 0, 1]) {
    const x = (s * w) / 2
    b.block(x, 1.946, 0, 0.889, 3.876, 0.764, stone, stoneMat)
    for (const k of [-1, 1]) {
      b.block(x, 0.139, k * 0.38, 0.895, 0.246, 0.034, 0x5b5651, steel)
      for (const y of [0.314, 1.418, 2.523, 3.615])
        b.block(x, y, k * 0.382, 0.891, 0.015, 0.012, 0x666762, steel)
      if (!s) b.stamp(up, x, 2.562, k * 0.393, 0.353, 0.194, k < 0 ? Math.PI : 0)
      if (s * k === 1) continue
      // Paired narrow leaves fold back against the stone jamb.
      for (let i = 0; i < 3; i++) {
        const u = x + k * (0.487 + i * 0.068)
        b.block(u, 1.279, 0, 0.026, 2.387, 0.688, ARCH_GLASS_COLOR, archGlass())
        for (const z of [-0.351, 0.351]) b.block(u, 1.278, z, 0.052, 2.407, 0.061, alu, steel)
        for (const y of [0.098, 1.055, 2.498]) b.block(u, y, 0, 0.064, 0.081, 0.766, alu, steel)
        b.block(u + k * 0.031, 1.062, 0, 0.005, 0.178, 0.642, 0x9fa3a1, steel)
      }
    }
  }
  for (const side of [-1, 1]) {
    const x = (side * w) / 4,
      width = w / 2 - 0.9
    b.block(x, 3.27, 0, width, 1.415, 0.763, stone, stoneMat)
    for (const sign of [-1, 1]) {
      const a = sign < 0 ? Math.PI : 0
      b.block(x, 3.19, sign * 0.382, width - 0.046, 0.933, 0.046, dark, steel)
      b.stamp(sign > 0 ? outside : inside, x, 3.19, sign * 0.408, width - 0.104, 0.868, a)
      b.block(x, 2.622, sign * 0.313, width - 0.017, 0.047, 0.136, 0x565a5b, steel)
    }
    b.block(x, 2.568, 0, width - 0.08, 0.065, 0.407, alu, steel)
    b.block(x, 2.529, 0, width - 0.56, 0.017, 0.126, 0xf6f5f0, glow)
    b.block(x, 0.015, 0, width - 0.092, 0.018, 0.41, 0x9f9d95, steel)
    for (let j = -2; j <= 2; j++) b.block(x, 0.026, j * 0.078, width - 0.11, 0.008, 0.012, dark, painted)
  }
}

const metroName = print(978, 174, (c, w, h) => {
  c.fillStyle = '#1c2026'
  c.fillRect(0, 0, w, h)
  drawArrow(c, 74, h / 2, 92, 'down', '#ffffff')
  drawOperatorBadge(c, 222, h / 2, 128, 'M16')
  label(c, '地下鉄 御堂筋線　梅田駅', 322, 56, 56, '#ffffff', 760, 'left', 626)
  label(c, 'Osaka Metro Midosuji Line · Umeda', 324, 124, 34, '#cfd5de', 560, 'left', 626)
})

function subway(b: Shop, x: number, z: number, upper: boolean, exit: number) {
  const h = upper ? 2.99 : -3.123
  const width = exit === 9 ? 3.32 : 4.76
  const arrow = print(1032, 181, (c, w, h) => {
    c.fillStyle = JR.darkBg
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ffd200'
    c.fillRect(0, 0, 360, h)
    drawExitCodeBox(c, 132, h / 2, 200, 118, '出口 ' + exit, JR.exitInk, '#ffd200')
    drawArrow(c, 294, h / 2, 82, 'up', JR.exitInk)
    drawOperatorBadge(c, 434, h / 2, 88, 'JR')
    label(c, 'JR線 大阪駅', 506, 56, 62, '#ffffff', 780, 'left', 498)
    label(c, exit === 9 ? 'Midosuji Gate' : 'South Gate / Bus', 508, 128, 42, JR.darkMuted, 560, 'left', 498)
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
  const plaster = archPlasterMat()
  const stoneMat = jrPbr().honedMarble
  for (const side of [-1, 1]) {
    const edge = r.w + 0.061
    const mid = center + side * (edge + pad) * 0.5
    b.block(mid, -1.756, z, pad - edge, 0.183, r.length, 0xe8e6e0, plaster)
    if (exit === 8) {
      b.block(mid, -1.854, z, 0.363, 0.056, r.length - 0.082, alu, steel)
      b.block(mid, -1.886, z, 0.223, 0.026, r.length - 0.322, 0xfff5da, glow)
    }
  }
  b.block(center, -1.756, r.to.z - head / 2, pad * 2, 0.183, head, 0xe8e6e0, plaster)
  b.block(center, -1.756, r.from.z + foot / 2, pad * 2, 0.183, foot, 0xe8e6e0, plaster)
  // Above the lower suspended ceiling the cut would otherwise expose
  // the void between the suspended panels and the street slab.
  const isExit9 = exit === 9
  const wallTint = isExit9 ? taupeGranite : stone
  for (const side of [-1, 1]) {
    const x = r.from.x + side * (r.w + 0.078)
    b.block(x, -1.286, z, 0.115, 2.503, r.length, wallTint, stoneMat)
    for (const y of [-0.219, -1.205, -2.284]) b.block(x, y, z, 0.133, 0.024, r.length, alu, steel)
    for (let i = -4; i <= 4; i++) b.block(x, -1.31, z + (i * r.length) / 9, 0.127, 2.448, 0.013, 0x62636b, steel)
    if (!isExit9) b.block(x, -0.679, z, 0.13, 0.084, r.length - 0.081, 0xfff8df, glow)
  }
  b.block(r.from.x, -1.285, r.from.z + 0.059, r.w * 2 + 0.201, 2.488, 0.106, wallTint, stoneMat)
  b.block(r.from.x, -2.402, r.from.z + 0.014, r.w * 2 + 0.215, 0.178, 0.123, alu, steel)
  // Exit 9's 1F entry uses the integrated backlit white Osaka Metro portal lintel
  // in exitNine(), keeping Exit 8's hanging entrance sign untouched.
  if (!isExit9) subway(b, r.to.x, r.to.z - 0.872, true, exit)
  subway(b, r.from.x, r.from.z + (isExit9 ? 1.694 : 1.13), false, exit)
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
  const plaster = archPlasterMat()
  const painted = jrPbr().paintedSteel
  const stoneMat = jrPbr().honedMarble
  b.block(0, 1.744, -d + 0.082, w, 3.466, 0.12, 0xe8e6e0, plaster)
  b.block(0, 3.241, -d / 2, w - 0.025, 0.466, d - 0.056, 0xe8e6e0, plaster)
  b.block(0, 2.683, -0.565, w - 0.094, 0.691, 1.033, 0x1364ae, painted)
  b.stamp(plaque('LAWSON', '', '#1560a6', '#fff', 1042, 141), 0, 2.69, -0.042, 4.106, 0.537)
  for (const s of [-1, 1]) {
    b.block(s * (w / 2 - 0.115), 1.694, -d / 2, 0.208, 3.367, d - 0.032, 0xe8e6e0, plaster)
    b.block(0, 2.679 + s * 0.317, -0.038, w - 0.118, 0.024, 0.018, 0xe9faff, glow)
  }
  b.block(0, 2.331, -1.556, w - 0.182, 0.054, 2.931, 0xf6f4ef, plaster)
  b.block(0, 1.151, -3.95, w - 0.264, 2.288, 0.198, 0xe8e6e0, plaster)
  convenience(b.at({ x: 0, z: -0.12, yaw: 0 }), w - 0.46, 3.67, 3, true)
  batch.compile()
  const upper = new Shop(g)
  // 1F cheek piers clad in polished warm taupe-gray granite (#96948c) with crisp panel grid
  for (const [lo, hi] of cheeks) {
    const u = (lo + hi) / 2
    upper.block(u, 1.99, 22.183, hi - lo - 0.037, 3.949, 12.272, taupeGranite, stoneMat)
    upper.block(u, 0.124, 22.183, hi - lo - 0.018, 0.211, 12.29, 0x464542, steel)
    for (let i = 0; i <= 7; i++) {
      upper.block(u, 1.96, 16.059 + 1.748 * i, hi - lo - 0.012, 3.831, 0.014, 0x7a7870, steel)
    }
    for (const h of [0.26, 1.456, 2.652])
      upper.block(u, h, 22.183, hi - lo - 0.012, 0.013, 12.291, 0x7a7870, steel)
  }
  // Lower B1 escalator flank granite walls (y = -5.91..-2.57, z in [24.0, 27.9]) continuing the
  // polished taupe-gray granite lining strictly under the unwalkable lower escalator belly so
  // B1 walkway under the upper slope (z in [21, 23]) stays 100% open while bottom posters sit on stone.
  for (const side of [-1, 1]) {
    const x = metro9.from.x + side * (metro9.w + 0.078)
    upper.block(x, -4.24, 25.95, 0.115, 3.34, 3.9, taupeGranite, stoneMat)
    upper.block(x, -5.84, 25.95, 0.132, 0.18, 3.92, 0x464542, steel)
    for (let i = 0; i <= 2; i++) {
      upper.block(x, -4.24, 24.08 + i * 1.87, 0.128, 3.28, 0.014, 0x7a7870, steel)
    }
    for (const y of [-3.4, -4.6]) upper.block(x, y, 25.95, 0.128, 0.013, 3.92, 0x7a7870, steel)
  }
  // Backlit white Osaka Metro Exit 9 overhead portal lintel spanning flush between the granite cheeks
  const cx = metro9.to.x
  const lintelZ = 16.08
  const lintelY = 3.44
  const lintelW = 3.84
  const lintelH = 0.72
  upper.block(cx, lintelY, lintelZ, lintelW + 0.12, lintelH + 0.08, 0.22, 0x5c6064, steel)
  upper.block(cx, 3.92, lintelZ + 0.04, lintelW + 0.14, 0.22, 0.28, taupeGranite, stoneMat)
  upper.stamp(exit9LintelNorth, cx, lintelY, lintelZ - 0.122, lintelW, lintelH, Math.PI)
  upper.stamp(exit9LintelSouth, cx, lintelY, lintelZ + 0.122, lintelW, lintelH, 0)
  // Small ceiling security dome camera housing centered above the Exit 9 lintel (matching photo)
  upper.round(cx - 0.42, 3.88, lintelZ - 0.14, 0.16, 0.12, 0x3b3d40, steel)

  // Chamfered metallic ceiling with twin recessed fluorescent light strips:
  // Flat metallic soffit entry (z in [16.18, 17.12] at y=3.06) stepping cleanly into the
  // sloped escalator tunnel ceiling (z in [17.10, 26.72], y=3.06 -> -1.75, slope=-0.50 -> +26.57 deg).
  // Under 'YXZ' rotation order, rz = -s * 0.68 tilts each side cove downward into the wall
  // so its underside normal points inward (+X on west s=-1, -X on east s=+1) and downward.
  const flatLen = 0.96
  upper.block(cx, 3.06, 16.64, 2.52, 0.08, flatLen, pewter, painted)
  for (const s of [-1, 1]) {
    upper.block(cx + s * 1.44, 2.9, 16.64, 0.52, 0.08, flatLen, 0xd4d8da, painted, 0, 0, -s * 0.68)
    upper.block(cx + s * 1.38, 2.85, 16.64, 0.16, 0.03, flatLen - 0.14, 0xf9fff4, glow, 0, 0, -s * 0.68)
  }
  const slopeZ0 = 17.1
  const slopeZ1 = 26.72
  const slopeRun = slopeZ1 - slopeZ0
  const slopeDrop = 3.06 - -1.75
  const slopeLen = Math.hypot(slopeRun, slopeDrop)
  const slopePitch = Math.atan2(slopeDrop, slopeRun)
  const slopeMidZ = (slopeZ0 + slopeZ1) / 2
  const slopeMidY = (3.06 + -1.75) / 2
  // Central satin metallic ceiling deck + transverse panel seams
  upper.block(cx, slopeMidY, slopeMidZ, 2.52, 0.09, slopeLen, pewter, painted, 0, slopePitch, 0)
  for (let i = 1; i < 8; i++) {
    const f = i / 8
    upper.block(
      cx,
      3.06 - f * slopeDrop - 0.048,
      slopeZ0 + f * slopeRun,
      2.52,
      0.016,
      0.022,
      0x686c70,
      steel,
      0,
      slopePitch,
      0,
    )
  }
  // Left & right chamfered metallic coves + continuous twin fluorescent light bars proud inward-downward
  for (const s of [-1, 1]) {
    upper.block(
      cx + s * 1.44,
      slopeMidY - 0.16,
      slopeMidZ,
      0.54,
      0.08,
      slopeLen,
      0xd4d8da,
      painted,
      0,
      slopePitch,
      -s * 0.68,
    )
    for (let k = 0; k < 5; k++) {
      const f = (k + 0.5) / 5
      const ly = 3.06 - f * slopeDrop - 0.16
      const lz = slopeZ0 + f * slopeRun
      upper.block(cx + s * 1.4, ly - 0.032, lz - 0.015, 0.2, 0.034, 1.44, 0x52565c, steel, 0, slopePitch, -s * 0.68)
      upper.block(cx + s * 1.36, ly - 0.052, lz - 0.025, 0.14, 0.028, 1.34, 0xf9fff4, glow, 0, slopePitch, -s * 0.68)
    }
  }
  // Short B1 horizontal metallic closure (z in [26.70, 28.34] at y = -1.75) joining B1 soffit cleanly
  upper.block(cx, -1.75, 27.52, 3.28, 0.08, 1.64, pewter, painted)

  // Official 14 framed wall posters (4 × H1030×W1456 + 10 × H697×W977) along West & East granite walls
  midoExit9EscalatorPosters(upper, metro9.from.x, metro9.from.z, metro9.to.z, metro9.w)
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
