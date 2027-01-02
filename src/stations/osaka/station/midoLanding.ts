import * as T from 'three'
import { Batch, glow, label, random, steel } from '../../../core/art.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { addPlenumBulkhead, archPlasterMat } from './plenumKit.ts'
import { across, type Point, type Pos } from '../../../core/world.ts'
import {
  stair57Z,
  midoBanks,
  midoLoopAprons,
  qb,
  qbFront,
  transferLockers,
  stairCupboard,
  type MidoBank,
} from './midoLandingLayout.ts'
import { Shop, plaque, print, pi, side, wood } from '../districts/interiors/interiorArt.ts'
import { tactile } from '../districts/underground/metroTactile.ts'
import { lockerConsole, m2Locker } from './m2Locker.ts'
import { qbHouse } from './qbHouse.ts'
import {
  JR,
  JR_LINES,
  drawArrow,
  drawFloorCircle,
  drawLineBadge,
  drawPictogram,
} from '../signage/index.ts'

const iron = 0x262930,
  metal = 0x919292,
  satinSilver = 0xa9adb1,
  cream = 0xeeeae3,
  offWhiteGrid = 0xe8e9eb,
  stone = 0xd6d2c9,
  light = 0xfff6db

// Original B0 campaign poster sheet helper for 大阪環状線集中シート23 (Loop Line banks 44 & 46
// + 4-wide backlit B0 landing wall in Midosuji Loop M2, matching spec_jr_osaka_sp_spots.pdf p.9
// & m2_midosuji_loop_escalator_corridor_2023.webp).
type LoopSheetCard = readonly [jp: string, en: string, tag: string, bgA: string, bgB: string, accent: string, style: 'city' | 'stage' | 'coaster' | 'rail']
const loopSheetCards: readonly LoopSheetCard[] = [
  ['大阪環状線で巡る', 'OSAKA LOOP LINE', 'KYOBASHI · TENNOJI', '#182442', '#355494', '#ffcf5c', 'rail'],
  ['ユニバーサル・シティへ', 'UNIVERSAL CITY', 'JR YUMESAKI LINE', '#1c1842', '#52348f', '#6be0ff', 'coaster'],
  ['大阪城ホール・森ノ宮', 'OSAKA-JO HALL', 'LIVE & EVENTS', '#2b1b3d', '#8e2d56', '#ffd978', 'stage'],
  ['天王寺・あべの散策', 'TENNOJI & ABENO', 'ART · PARK · VIEWS', '#163847', '#358094', '#ffdf86', 'city'],
  ['冬の関西アートめぐり', 'KANSAI WINTER ART', 'MUSEUM PASS 2026', '#1e2c3a', '#486882', '#f2b866', 'stage'],
  ['京橋・天満グルメ旅', 'TEMMA & KYOBASHI', 'EVENING DINING', '#451d24', '#9e3836', '#ffd97a', 'city'],
  ['新今宮・通天閣', 'SHIN-IMAMIYA', 'OSAKA RETRO NIGHT', '#202640', '#4f4685', '#ffcf66', 'city'],
  ['梅田・大阪駅シティ', 'OSAKA STATION CITY', 'TWILIGHT FANTASY', '#142038', '#2a4d84', '#ffe18c', 'rail'],
]

function loopB0Poster(index: number) {
  const [jp, en, tag, bgA, bgB, accent, style] = loopSheetCards[index % loopSheetCards.length]
  return print(268, 378, (c, w, h) => {
    const rng = random(2300 + index * 31)
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, bgA)
    g.addColorStop(1, bgB)
    c.fillStyle = g
    c.fillRect(0, 0, w, h)

    // Atmospheric graphic motif in upper 62%
    c.fillStyle = accent + '30'
    c.beginPath()
    c.arc(w * 0.52, h * 0.36, w * 0.38, 0, pi * 2)
    c.fill()
    const base = h * 0.62
    c.fillStyle = '#0f162470'
    c.fillRect(0, base, w, h - base)

    if (style === 'rail') {
      // Loop Line 323-series orange-stripe train silhouette
      c.fillStyle = '#e7edf2'
      c.fillRect(w * 0.08, base - 58, w * 0.84, 48)
      c.fillStyle = '#d93025'
      c.fillRect(w * 0.08, base - 26, w * 0.84, 10)
      c.fillStyle = '#182436'
      for (let k = 0; k < 5; k++) c.fillRect(w * (0.12 + k * 0.16), base - 50, w * 0.12, 18)
      c.fillStyle = accent
      c.fillRect(w * 0.1, base - 8, w * 0.8, 5)
    } else if (style === 'coaster') {
      // Sweeping theme-park arc & starry sky
      c.strokeStyle = accent
      c.lineWidth = 6
      c.beginPath()
      c.moveTo(16, base)
      c.bezierCurveTo(w * 0.3, base - 140, w * 0.7, base - 150, w - 16, base - 30)
      c.stroke()
      for (let k = 0; k < 22; k++) {
        c.fillStyle = k % 2 ? '#ffffffcc' : accent
        c.beginPath()
        c.arc(20 + rng() * (w - 40), 28 + rng() * 165, 2 + rng() * 3, 0, pi * 2)
        c.fill()
      }
    } else if (style === 'stage') {
      // Spotlights converging on stage dome
      for (const sx of [w * 0.2, w * 0.5, w * 0.8]) {
        c.fillStyle = accent + '44'
        c.beginPath()
        c.moveTo(sx, 0)
        c.lineTo(w * 0.5 - 46, base)
        c.lineTo(w * 0.5 + 46, base)
        c.closePath()
        c.fill()
      }
      c.fillStyle = '#181c28'
      c.beginPath()
      c.arc(w * 0.5, base, 64, pi, 0)
      c.fill()
    } else {
      // Urban Osaka skyline + warm lit windows
      for (let bIdx = 0; bIdx < 6; bIdx++) {
        const bw = 28 + (bIdx % 3) * 10
        const bh = 62 + ((bIdx * 37) % 88)
        const bx = 18 + bIdx * 40
        c.fillStyle = '#131d2c'
        c.fillRect(bx, base - bh, bw, bh)
        c.fillStyle = accent
        for (let wy = base - bh + 10; wy < base - 10; wy += 12) {
          c.fillRect(bx + 5, wy, bw - 10, 4)
        }
      }
    }

    // Crisp bottom editorial caption band
    c.fillStyle = accent
    c.fillRect(16, base + 14, w - 32, 4)
    label(c, jp, w * 0.5, base + 44, 27, '#ffffff', 820, 'center', w - 28)
    label(c, en, w * 0.5, base + 80, 17, accent, 720, 'center', w - 28)
    label(c, tag, w * 0.5, base + 108, 13, '#d7e0ec', 580, 'center', w - 28)
  })
}

function destination(b: MidoBank, up: boolean) {
  const loop = b.platform === 1
  return print(1248, 170, (c, w, h) => {
    const ink = up ? JR.darkInk : JR.exitInk
    c.fillStyle = up ? JR.darkBg : JR.exitBg
    c.fillRect(0, 0, w, h)
    if (up) {
      const code = loop ? 'O' : 'A'
      const line = JR_LINES[code]
      drawArrow(c, 58, h / 2, 72, 'up', JR.darkInk)
      drawLineBadge(c, 142, h / 2, 64, code)
      c.fillStyle = line.bg
      c.beginPath()
      c.roundRect(188, 22, 152, h - 44, 8)
      c.fill()
      label(c, loop ? '1・2' : '11', 264, h / 2 + 2, 82, line.fg, 820, 'center', 138)
      if (loop) {
        label(c, '大阪環状線', 368, 56, 58, ink, 760, 'left', 840)
        label(c, 'Osaka Loop Line · Kyobashi / Tennoji / Universal City', 370, 122, 31, JR.darkMuted, 560, 'left', 840)
      } else {
        // 2026-12-15 verified Hokuriku Shinkansen transfer at Tsuruga (post-2024 extension)
        label(c, '特急サンダーバード  福井・金沢・富山（敦賀のりかえ 北陸新幹線）', 364, 56, 40, ink, 760, 'left', 856)
        label(c, 'Limited Express Thunderbird · Tsuruga / Hokuriku Shinkansen Transfer', 366, 122, 26, JR.darkMuted, 560, 'left', 856)
      }
      c.fillStyle = line.bg
      c.fillRect(0, h - 8, w, 8)
    } else if (loop) {
      // Authentic split platform-exit sign matching m2_midosuji_loop_escalator_corridor_2023.webp:
      // Left warm-white transfer section (21-24 のりかえ 230m) + right yellow Midosuji/South Exit 1F.
      const splitX = 472
      c.fillStyle = JR.whiteBg
      c.fillRect(0, 0, splitX, h)
      c.fillStyle = '#14161a'
      c.fillRect(splitX - 2, 0, 4, h)
      drawLineBadge(c, 52, 52, 46, 'F')
      label(c, '21–24 のりかえ', 92, 50, 38, JR.exitInk, 780, 'left', 240)
      label(c, '230m', 446, 50, 34, '#2f3540', 740, 'right', 110)
      label(c, 'おおさか東線 · はるか · くろしお', 32, 114, 24, '#2d3138', 600, 'left', 416)
      label(c, 'Transfer to Platforms 21–24', 32, 146, 18, '#4e545f', 540, 'left', 416)

      drawArrow(c, splitX + 58, h / 2, 76, 'down', ink)
      drawFloorCircle(c, splitX + 150, h / 2, 74, '1F', ink, JR.exitBg)
      label(c, '御堂筋出口・南出口', splitX + 216, 56, 58, ink, 780, 'left', 540)
      label(c, 'Midosuji Exit / South Exit', splitX + 218, 122, 34, '#23262c', 580, 'left', 540)
    } else {
      drawArrow(c, 74, h / 2, 82, 'down', ink)
      drawFloorCircle(c, 174, h / 2, 78, '1F', ink, JR.exitBg)
      label(c, '御堂筋口・のりかえ', 246, 56, 62, ink, 780, 'left', 940)
      label(c, 'Midosuji Gate / Transfer to Platforms 1–10', 248, 122, 34, '#23262c', 580, 'left', 940)
    }
  })
}
function flank(d: number, upward: boolean) {
  return print(642, 135, (c, w, h) => {
    const moving = d === (upward ? 1 : -1)
    const ink = upward ? JR.darkInk : JR.exitInk
    const bg = upward ? JR.darkBg : JR.exitBg
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    drawPictogram(c, 66, h / 2, 82, moving ? upward ? 'escalatorUp' : 'escalatorDown' : 'stairs', ink, bg)
    label(c, upward ? '1・2 番のりば' : '御堂筋出口・南出口', 138, 43, 48, ink, 760, 'left', 475)
    const action = moving ? 'Escalator' : 'Stairs'
    label(c, action + (upward ? ' · Osaka Loop Line' : ' · Midosuji / South Exit'), 140, 99, 29, ink, 560, 'left', 475)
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
  const plaster = archPlasterMat()
  const stoneMat = jrPbr().honedMarble
  const dadoMat = jrPbr().flamedGranite
  const stoneTint = 0xf4f1ea
  // Narrow stone returns between the three fixed flights at the south approach.
  for (let i = 1; i < bank.ramps.length; ++i) {
    const a = bank.ramps[i - 1], c = bank.ramps[i]
    if (a.moving || c.moving) continue
    const centre = (offsets[i - 1] + a.w + offsets[i] - c.w) * 0.5
    const slope = Math.atan2(3, r.length)
    const run = Math.hypot(3, r.length)
    p.block(centre, 1.89, r.length / 2, 0.176, 0.92, run - 0.15, stoneTint, stoneMat, 0, -slope)
    p.block(centre, 2.395, r.length / 2, 0.212, 0.048, run - 0.12, metal, steel, 0, -slope)
  }
  const wings = bank.ramps.length === 5
    ? [bank.ramps[0], bank.ramps[4]].map((r, i) => ({
        sign: i ? 1 : -1, up: flank(r.direction!, true), down: flank(r.direction!, false),
      }))
    : []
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
    const middle = wings.length ? 4.22 : w
    p.stamp(up, mid, a, v - 0.073, middle, h, pi)
    p.stamp(down, mid, a, v + 0.073, middle, h)
    for (const wing of wings) {
      const x = mid + wing.sign * (w + middle) / 4
      const span = (w - middle) / 2 - 0.04
      p.stamp(wing.up, x, a, v - 0.073, span, h, pi)
      p.stamp(wing.down, x, a, v + 0.073, span, h)
    }
    const d = low ? 0.145 : y === 6 ? 1.422 : 0.846
    if (y === 6) p.block(mid, y + 4.592, v, w + 0.087, 0.111, 0.138, metal, steel)
    for (const s of [-1, 1]) p.block(mid + w * 0.391 * s, a + 0.5 * (h + d), v, 0.049, d, 0.048, metal, steel)
  }
  // Continue the wall of the landing to the head of the 1F shaft, extending
  // cleanly down to y = 2.808 (deckSoffit = 2.814) so zero interlayer gap shows.
  // Tread margins are measured from the physical inside face of each rail.
  if (r.from.y === 0) {
    const y = 4.253
    p.block(mid, 5.717, r.length * 0.427, width + 0.424, 0.111, r.length + 1.564, cream, plaster)
    for (const x of [lo + 0.39, hi - 0.39]) {
      p.block(x, 5.633, r.length * 0.43, 0.286, 0.062, r.length + 1.274, iron, steel)
      p.block(x, 5.592, r.length * 0.43, 0.183, 0.026, r.length + 1.217, light, glow)
    }
    for (let i = 0; i < 15; i++) p.block(mid, 5.645, -0.951 + i * 0.524, width, 0.035, 0.013, metal, steel)
    for (const s of [-1, 1]) {
      const x = (s < 0 ? lo : hi) + s * 0.023
      p.block(x, y, r.length * 0.5, 0.087, 2.891, r.length, cream, plaster)
      for (const k of [3.077, 3.844, 4.621, 5.392])
        p.block(x, k, r.length * 0.5, 0.101, 0.011, r.length, metal, steel)
      for (let i = 0; i < 6; i++) p.block(x, y, (r.length * i) / 6, 0.105, 2.658, 0.016, metal, steel)
      p.block(x, 5.308, r.length * 0.5, 0.116, 0.081, r.length, 0xcac7be, steel)
    }
    p.block(mid, 4.874, -0.047, width + 0.182, 1.614, 0.094, stoneTint, stoneMat)
    p.block(mid, 4.088, -0.057, width + 0.205, 0.095, 0.131, iron, steel)
  } else {
    if (bank.id !== 46) {
      p.block(mid, 2.839, r.length * 0.5, width + 0.092, 0.155, r.length + 0.012, stoneTint, stoneMat)
      p.block(mid, 4.423, r.length, width + 0.096, 3.112, 0.091, stoneTint, stoneMat)
      for (const s of [-1, 1])
        p.block(mid + s * width * 0.302, 2.738, r.length * 0.5, 0.163, 0.051, r.length - 0.448, light, glow)
    } else {
      const c = stairCupboard
      p.block(mid, 5.598, r.length + 0.095, width + 0.145, 0.583, 0.211, stoneTint, stoneMat)
      b.block(c.x, 4.132, c.z, c.width, 2.236, c.depth, stoneTint, stoneMat)
      b.block(c.x - 0.731, 4.105, c.z, 0.113, 2.155, c.depth - 0.101, 0xaaa7a2, steel)
      for (let i = -3; i <= 3; i++)
        b.block(c.x - 0.805, 4.11, c.z + i * 0.638, 0.021, 2.139, 0.025, 0x5c5956, steel)
      b.block(c.x, 5.231, c.z, c.width, 0.404, c.depth, stoneTint, stoneMat)
    }
    const panel = plaque('足もとにご注意ください', 'Watch your step', '#f4d239', '#24241e', 518, 106)
    for (const s of [-1, 1]) {
      const x = (s < 0 ? lo : hi) + s * 0.013
      // The upper well meets the platform-side parapet at y=6.
      p.block(x, 4.399, r.length * 0.5, 0.093, 3.218, r.length + 0.056, stoneTint, stoneMat)
      p.block(x, 3.484, r.length * 0.5, 0.104, 0.893, r.length + 0.015, 0x96918a, dadoMat)
      for (let j = 1; j < 8; j++) p.block(x, 4.371, (r.length * j) / 8, 0.113, 3.108, 0.012, 0x888681, steel)
      for (const y of [3.287, 3.66, 3.926, 4.784, 5.482])
        p.block(x, y, r.length * 0.5, 0.115, 0.018, r.length + 0.015, 0x7c7c79, steel)
      p.block(x, 5.587, r.length * 0.5, 0.119, 0.058, r.length, metal, steel)
      p.stamp(panel, x - s * 0.053, 5.809, r.length * 0.287, 1.136, 0.237, -s * side)
      // 大阪環状線集中シート23 (spec_jr_osaka_sp_spots.pdf p.9):
      // Mount stepped vertical B0 posters along the lower-to-mid inner beige-stone cheek
      // walls of Loop Line banks 44 & 46 (4 + 4 = 8 posters here, strictly above the
      // 1.08 m handrail and strictly below y=5.95 to clear Platform 1/2 glass landingRails),
      // plus 3 north-wall Loop landing posters + 4-wide backlit B0 showcase = 15 in Midosuji
      // Loop M2 (combined with 4 + 4 = 8 at Sakurabashi & Central Loop stairs = 23 exact total).
      if (bank.id === 44 || bank.id === 46) {
        const mounts: readonly [frac: number, py: number, pw: number, ph: number][] = [
          [0.09, 5.06, 0.84, 1.18],
          [0.24, 5.4, 0.72, 1.02],
        ]
        for (const [k, [frac, py, posterW, posterH]] of mounts.entries()) {
          const pz = r.length * frac
          const frameX = x - s * 0.068
          p.block(frameX, py, pz, 0.02, posterH + 0.036, posterW + 0.036, 0x3b3d42, steel)
          p.stamp(
            loopB0Poster((bank.id === 44 ? 0 : 4) + (s < 0 ? 0 : 2) + k),
            frameX - s * 0.015,
            py,
            pz,
            posterW,
            posterH,
            -s * side,
          )
        }
      }
    }
  }
}

// The roof around 46 is a returned opening in the middle of the main
// span, while stairs 44 and 45 rise directly out of its western ends.
function ceiling(b: Shop) {
  // Midosuji Loop M2: authentic linear satin silver-gray metal slats (#a9adb1) with crisp
  // shadow seams and flush rectangular LED light panels (matching m2_midosuji_loop_qbhouse.jpg).
  function loopField(x: number, z: number, X: number, Z: number) {
    const w = X - x,
      d = Z - z,
      c = (x + X) * 0.5,
      v = (z + Z) * 0.5
    b.block(c, 5.739, v, w, 0.127, d, satinSilver, steel)
    const n = Math.max(1, Math.round(d / 0.19))
    for (let i = 0; i < n; i++) b.block(c, 5.672, z + ((i + 0.5) * d) / n, w, 0.01, 0.014, 0x5c6066, steel)
    const count = Math.ceil(w / 2.85)
    for (let j = 0; j < count; j++) {
      const u = x + ((j + 0.5) * w) / count
      if (d < 1) continue
      b.block(u, 5.654, v, 0.046, 0.032, d - 0.02, 0x767a80, steel)
      if (j % 2 && w > 3.5) continue
      const panelLen = Math.min(d - 0.18, 1.48)
      b.block(u, 5.642, v, 0.44, 0.042, panelLen + 0.05, 0x85898e, steel)
      b.block(u, 5.616, v, 0.39, 0.02, panelLen, 0xfffcf2, glow)
    }
  }
  loopField(64.538, 34.284, 90.773, 44.817)
  loopField(90.773, 39.205, 97.473, 44.817)
  loopField(90.773, 34.284, 97.473, 34.704)
  loopField(97.473, 34.284, 106.637, 44.817)
  loopField(103.117, 26.446, 106.637, 34.284)
  loopField(97.972, stair57Z - 0.308, 107.526, 26.446)

  // Midosuji 11-Track M2 (x in [78.54, 92.17], z in [-56.88, -50.04]):
  // Satin white ribbed aluminum east apron stepping into crisp matte white 600×600 mm
  // square-grid soffit with circular recessed LED downlights (m2_midosuji_11track_stairs_escalator_2023.jpg).
  {
    const x0 = 78.542,
      x1 = 92.172,
      z0 = -56.884,
      z1 = -50.044
    const w = x1 - x0,
      d = z1 - z0,
      cx = (x0 + x1) * 0.5,
      cz = (z0 + z1) * 0.5
    const plaster = archPlasterMat()
    const gridBar = jrPbr().paintedSteel
    b.block(cx, 5.735, cz, w, 0.12, d, offWhiteGrid, plaster)
    // Satin white ribbed aluminum strip bordering east/south arrival (x in [88.6, 92.17], top 5.674 < 5.680)
    const ribW = x1 - 88.6
    b.block(88.6 + ribW * 0.5, 5.656, cz, ribW, 0.036, d, 0xf2f3f5, steel)
    for (let i = 0; i < Math.round(ribW / 0.14); i++) {
      b.block(88.65 + i * 0.14, 5.634, cz, 0.012, 0.012, d, 0xb8bcc2, steel)
    }
    // Crisp 600×600 mm white square-grid joints across main 11-track M2 bay (x in [78.54, 88.6])
    const gridW = 88.6 - x0
    const gx = x0 + gridW * 0.5
    for (let u = x0 + 0.6; u < 88.6; u += 0.6) {
      b.block(u, 5.67, cz, 0.014, 0.01, d, 0xc3c6cc, gridBar)
    }
    for (let v = z0 + 0.6; v < z1; v += 0.6) {
      b.block(gx, 5.67, v, gridW, 0.01, 0.014, 0xc3c6cc, gridBar)
    }
    // Circular recessed LED downlights on clean 2.4 m architectural grid
    for (const lx of [80.2, 82.6, 85.0, 87.4, 90.2]) {
      for (const lz of [-55.4, -53.4, -51.4]) {
        b.round(lx, 5.656, lz, 0.24, 0.036, 0x62666c, steel)
        b.round(lx, 5.636, lz, 0.18, 0.02, 0xfffcf2, glow)
      }
    }
  }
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
    [105.84, 19.62],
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
    b.block(x, 3.037, z, 0.571, 0.014, 0.571, 0xffffff, jrPbr().tactilePbr)
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++)
        b.block(x + 0.077 * i, 3.049, z + 0.077 * j, 0.032, 0.013, 0.032, 0xffffff, jrPbr().tactilePbr)
  }
}

function hallDetails(b: Shop) {
  // Flush maintenance panels on the two blind returns.
  for (const p of [
    b.at({ x: 86.85, z: 44.811, yaw: pi }),
    b.at({ x: 106.634, z: 29.978, yaw: -side }),
    b.at({ x: 89.8, z: -56.879, yaw: 0 }),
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
  const frame = print(768, 126, (c, w, h) => {
    c.fillStyle = JR.darkBg
    c.fillRect(0, 0, w, h)
    c.fillStyle = JR_LINES.O.bg
    c.fillRect(0, h - 10, w, 10)
    drawLineBadge(c, 58, h * 0.46, 68, 'O')
    label(c, '大阪環状線　のりば', 112, 42, 46, JR.darkInk, 760, 'left', 630)
    label(c, 'Osaka Loop Line · Platforms 1 & 2', 114, 92, 26, JR.darkMuted, 560, 'left', 630)
  })
  b.stamp(frame, 106.552, 4.801, 37.073, 3.799, 0.631, -side)
  const directory = print(645, 126, (c, w, h) => {
    c.fillStyle = JR.exitBg
    c.fillRect(0, 0, w, h)
    drawArrow(c, 54, h / 2, 62, 'down', JR.exitInk)
    drawFloorCircle(c, 130, h / 2, 62, '1F', JR.exitInk, JR.exitBg)
    label(c, '御堂筋口・南口', 180, 44, 46, JR.exitInk, 780, 'left', 444)
    label(c, 'Midosuji Gate / South Gate', 182, 94, 25, '#24272e', 580, 'left', 444)
  })
  b.stamp(directory, 70.391, 5.26, 44.736, 3.682, 0.56, pi)

  // Iconic 4-wide backlit B0 poster showcase wall directly facing Midosuji Loop M2 landing
  // beneath the yellow Midosuji/South exit directory (m2_midosuji_loop_escalator_corridor_2023.webp).
  const showcaseW = 4.68
  const showcaseH = 1.48
  const showcaseX = 69.2
  const showcaseY = 4.18
  b.block(showcaseX, showcaseY, 44.73, showcaseW + 0.14, showcaseH + 0.12, 0.08, iron, steel)
  b.block(showcaseX, showcaseY + showcaseH * 0.5 + 0.06, 44.67, showcaseW + 0.04, 0.024, 0.08, 0xfff8e6, glow)
  for (let i = 0; i < 4; i++) {
    const px = showcaseX - showcaseW * 0.5 + (i + 0.5) * (showcaseW / 4)
    b.stamp(loopB0Poster(i), px, showcaseY, 44.68, showcaseW / 4 - 0.06, showcaseH - 0.04, pi)
  }
  // 3 additional 大阪環状線集中シート23 B0 posters along the north Loop M2 wall between
  // the 1F escalator arrival and the east Loop stairs (x in [79.5, 87.5], z = 34.36).
  for (const [idx, px] of [80.6, 83.4, 86.2].entries()) {
    b.block(px, 4.34, 34.36, 1.09, 1.52, 0.04, iron, steel)
    b.stamp(loopB0Poster(4 + idx), px, 4.34, 34.39, 1.03, 1.456, 0)
  }
}

// 2026 storefront polish for QB HOUSE JR大阪駅店 (m2_midosuji_loop_qbhouse.jpg):
// Adds the iconic white backlit ご利用案内 Guide panel with red/yellow/green wait-time bars,
// backlit white vertical QBHOUSE glow trim, blue ICOCA payment flag, and QB HOUSE entry mat.
const qbGuidePanel = print(440, 320, (c, w, h) => {
  c.fillStyle = '#ffffff'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#182b47'
  c.fillRect(14, 14, w - 28, 38)
  label(c, 'ご利用案内  Guide', 28, 34, 23, '#ffffff', 760, 'left', w - 56)
  // 4 service steps on left
  const steps = ['1. チケット購入', '2. 待合席でお待ちください', '3. カット約10分', '4. ICOCA利用可']
  for (const [i, s] of steps.entries()) {
    const y = 78 + i * 48
    c.fillStyle = '#203656'
    c.fillRect(20, y - 14, 26, 26)
    label(c, String(i + 1), 33, y - 1, 18, '#ffffff', 800, 'center')
    label(c, s, 56, y, 18, '#202630', 680, 'left', 218)
  }
  // Right wait-time signal legend (red 15分以上 / yellow 5-10分 / green 0分)
  c.fillStyle = '#dfe4ea'
  c.fillRect(284, 62, 2, 196)
  const bands = [
    ['#d92d27', '15分以上', '15+ min'],
    ['#f2b91b', '5–10分', '5–10 min'],
    ['#27a55b', '0分', 'No wait'],
  ] as const
  for (const [i, [col, jp, en]] of bands.entries()) {
    const y = 78 + i * 62
    c.fillStyle = col
    c.fillRect(298, y - 10, 22, 46)
    label(c, jp, 330, y + 4, 20, '#1e242c', 760, 'left', 98)
    label(c, en, 330, y + 26, 14, '#4e5662', 560, 'left', 98)
  }
  c.fillStyle = '#e7edf2'
  c.fillRect(14, h - 42, w - 28, 28)
  label(c, 'ヘアカット専門店  QB HOUSE  JR大阪駅店', w * 0.5, h - 28, 15, '#182b47', 700, 'center', w - 40)
})

const qbIcocaFlag = print(184, 152, (c, w, h) => {
  c.fillStyle = '#f8fbff'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#009fe3'
  c.fillRect(0, 0, w, 34)
  label(c, 'ICOCA', w * 0.5, 18, 22, '#ffffff', 840, 'center')
  label(c, 'このお店で', w * 0.5, 68, 20, '#16324d', 740, 'center', w - 16)
  label(c, 'お支払いOK', w * 0.5, 102, 22, '#0072bc', 800, 'center', w - 16)
  label(c, 'IC Card OK', w * 0.5, 134, 16, '#385168', 620, 'center', w - 16)
})

const qbWelcomeMat = print(384, 240, (c, w, h) => {
  c.fillStyle = '#473022'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#d4b48a'
  c.lineWidth = 8
  c.strokeRect(14, 14, w - 28, h - 28)
  label(c, 'QB HOUSE', w * 0.5, h * 0.44, 58, '#fff7e8', 860, 'center', w - 56)
  label(c, '10 MINUTES HAIRCUT', w * 0.5, h * 0.76, 24, '#e6cba6', 640, 'center', w - 56)
})

function qbStorefrontPolish(b: Shop) {
  const left = b.at({ x: -qb.width / 2, z: 0, yaw: 0 })
  // Slim vertical backlit halo strips flanking the vertical QBHOUSE pylon edges (zero coplanarity)
  for (const ex of [0.03, 0.61]) {
    left.block(ex, qb.height / 2, -0.022, 0.022, qb.height - 0.14, 0.014, 0xfffaf0, glow)
  }
  // Backlit white ご利用案内 Guide lightbox mounted cleanly 0.03 m proud of the center sliding glass pane
  left.block(4.55, 1.38, 0.01, 1.12, 0.82, 0.055, 0xc4c9ce, steel)
  left.stamp(qbGuidePanel, 4.55, 1.38, 0.044, 1.06, 0.77)
  // Hanging ICOCA payment badge flag on right maple pilaster (matching m2_midosuji_loop_qbhouse.jpg)
  left.block(qb.width - 1.15, 2.02, 0.05, 0.44, 0.36, 0.025, 0x262930, steel)
  left.stamp(qbIcocaFlag, qb.width - 1.15, 2.02, 0.072, 0.41, 0.34)
  // Warm brown QB HOUSE welcome doormat flush on M2 floor in front of sliding door
  left.block(qbFront.centre, 0.01, 0.48, 1.56, 0.01, 0.94, 0x473022, wood)
  left.stamp(qbWelcomeMat, qbFront.centre, 0.022, 0.48, 1.48, 0.88, 0, -side)
}

function transferLobby(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'Midosuji M2 services'
  g.position.y = 3
  scene.add(g)
  const b = new Shop(g)
  const display = lockerConsole(b)
  for (const q of transferLockers) m2Locker(b.at(q), q.width, q.depth, q.ref, q.icOnly, display)
  const title = print(503, 93, (c, w, h) => {
    c.fillStyle = JR.darkBg
    c.fillRect(0, 0, w, h)
    drawPictogram(c, 48, h / 2, 56, 'locker', JR.darkInk, JR.darkBg)
    label(c, 'コインロッカー', 92, 34, 34, JR.darkInk, 740, 'left', 392)
    label(c, 'Coin Lockers', 94, 68, 20, JR.darkMuted, 540, 'left', 392)
  })
  b.block(82, 2.433, 44.113, 3.316, 0.198, 0.192, iron, steel)
  b.stamp(title, 82, 2.442, 44.006, 3.278, 0.19, pi)
  const gate = print(591, 108, (c, w, h) => {
    c.fillStyle = JR.exitBg
    c.fillRect(0, 0, w, h)
    drawArrow(c, 48, h / 2, 54, 'up', JR.exitInk)
    drawFloorCircle(c, 114, h / 2, 54, '1F', JR.exitInk, JR.exitBg)
    label(c, '改札口へ', 158, 38, 42, JR.exitInk, 780, 'left', 414)
    label(c, 'Transfer for the gates', 160, 82, 23, '#24272e', 580, 'left', 414)
  })
  const loop = print(618, 115, (c, w, h) => {
    c.fillStyle = JR.darkBg
    c.fillRect(0, 0, w, h)
    c.fillStyle = JR_LINES.O.bg
    c.fillRect(0, h - 8, w, 8)
    drawArrow(c, 46, h * 0.46, 52, 'up', JR.darkInk)
    drawLineBadge(c, 108, h * 0.46, 48, 'O')
    label(c, '1・2番のりばへ', 148, 38, 42, JR.darkInk, 760, 'left', 382)
    label(c, 'Osaka Loop Line lift', 150, 82, 23, JR.darkMuted, 540, 'left', 382)
    drawPictogram(c, w - 48, h * 0.46, 54, 'elevator', JR.darkInk, JR.darkBg)
  })
  for (const x of [80.82, 89.602]) {
    const u = x > 83 ? 40.071 : 39.127
    b.block(x, 2.406, u, 0.102, 0.401, 2.472, 0x242624, steel)
    b.stamp(gate, x - 0.059, 2.406, u, 2.433, 0.37, -side)
    b.stamp(loop, x + 0.059, 2.406, u, 2.433, 0.37, side)
    for (const offset of [-0.956, 0.956]) b.block(x, 2.615, u + offset, 0.031, 0.192, 0.032, metal, steel)
  }
  const turn = print(693, 236, (c, w, h) => {
    c.fillStyle = JR.darkBg
    c.fillRect(0, 0, w, h)
    c.fillStyle = JR_LINES.O.bg
    c.fillRect(0, 0, 198, h)
    drawLineBadge(c, 99, 54, 58, 'O')
    label(c, '大阪環状線', 99, 128, 34, '#fff', 760, 'center', 180)
    label(c, 'Osaka Loop', 99, 178, 27, '#ffe8e5', 600, 'center', 180)
    drawPictogram(c, 248, 154, 62, 'elevator', JR.darkInk, JR.darkBg)
    label(c, '1・2番のりば', 384, 64, 50, '#fff', 785, 'center', 320)
    label(c, 'エレベーター', 410, 146, 36, '#fff', 680, 'center', 240)
    label(c, 'Elevator', 410, 198, 26, JR.darkMuted, 580, 'center')
    drawArrow(c, 610, 118, 102, 'right', '#fff')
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
  return (p: Pos, time: number) => {
    g.visible = p.y >= 0 && p.y < 6.14 && Math.hypot(p.x - 91, p.z - 37) < 68
    small.visible = Math.abs(p.y - 3) < 2.91
    if (g.visible && small.visible && Math.hypot(p.x - 82, p.z - 44) < 36) for (const tick of b.ticks) tick(time)
  }
}
// Seal the exposed 0.186 m vertical interlayer edge between the 1F undercroft
// soffit (y = 2.814) and the Midosuji M2 slabs (y = 3.00) along all overhanging
// apron edges and under the top combs of banks 56, 57, and 58.
function sealMidoM2Rims(b: Batch) {
  const rimMat = jrPbr().paintedSteel
  const rimColor = 0x7a756c
  const yLo = 2.81
  const yHi = 3.002
  const edge = (x0: number, z0: number, x1: number, z1: number, top = yHi) =>
    addPlenumBulkhead(b, { x0, z0, x1, z1, yLo, yHi: top, thickness: 0.08, color: rimColor, material: rimMat, trim: false })

  const [mainLoop, eastTurn, eastLink] = midoLoopAprons
  // Main Loop M2 overhanging north edge (split cleanly around bank 58 x in [69.01, 78.79])
  edge(mainLoop.x0, mainLoop.z0 + 0.04, 68.96, mainLoop.z0 + 0.04)
  edge(78.84, mainLoop.z0 + 0.04, eastLink.x0, mainLoop.z0 + 0.04)
  edge(mainLoop.x0 + 0.04, mainLoop.z0, mainLoop.x0 + 0.04, mainLoop.z1)
  edge(mainLoop.x0, mainLoop.z1 - 0.04, mainLoop.x1, mainLoop.z1 - 0.04)
  edge(mainLoop.x1 - 0.04, mainLoop.z0, mainLoop.x1 - 0.04, mainLoop.z1)
  // East return & narrow link rims (split cleanly around bank 57 x in [99.33, 105.39])
  edge(eastTurn.x0, eastTurn.z0 + 0.04, 99.27, eastTurn.z0 + 0.04)
  edge(105.45, eastTurn.z0 + 0.04, eastTurn.x1, eastTurn.z0 + 0.04)
  edge(eastTurn.x0 + 0.04, eastTurn.z0, eastTurn.x0 + 0.04, eastTurn.z1)
  edge(eastTurn.x0, eastTurn.z1 - 0.04, eastLink.x0, eastTurn.z1 - 0.04)
  edge(eastLink.x0 + 0.04, eastLink.z0, eastLink.x0 + 0.04, eastLink.z1)
  // 11-Track M2 (78.226..92.172 × -56.884..-50.044) overhanging south & west edges (skip bank 56 x in [83.35, 89.51])
  edge(78.226, -50.044 - 0.04, 83.29, -50.044 - 0.04)
  edge(89.57, -50.044 - 0.04, 92.172, -50.044 - 0.04)
  edge(78.226 + 0.04, -56.884, 78.226 + 0.04, -50.044)
  // Flush under-comb fascia bulkheads at the upper M2 step-off edge of banks 56, 57, 58 (strictly below y = 3.00)
  edge(83.35, -52.42, 89.51, -52.42, 2.995)
  edge(99.33, stair57Z + 0.04, 105.39, stair57Z + 0.04, 2.995)
  edge(69.01, 34.75, 78.79, 34.75, 2.995)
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
  const rims = new Batch(room)
  sealMidoM2Rims(rims)
  rims.finish()
  const shop = new T.Group()
  shop.name = 'Midosuji QB House'
  shop.position.y = 3
  scene.add(shop)
  const salon = new Shop(shop)
  const frame = new T.Group(),
    leaf = new T.Group()
  frame.position.set(qb.x, 0, qb.z)
  frame.rotation.y = qb.yaw
  shop.add(frame)
  frame.add(leaf)
  leaf.userData.slideClosedX = 0
  leaf.userData.slideOpenX = -qbFront.leaf - 0.012
  const sliding = new Shop(leaf)
  qbHouse(salon.at(qb), qb.width, qb.depth, qb.height, sliding)
  sliding.compile()
  qbStorefrontPolish(salon.at(qb))
  const small = salon.compile()
  return (p: Pos, time = 0) => {
    transfer(p, time)
    room.visible = p.y >= -0.25 && p.y < 13 && Math.abs(p.z) < 121 && Math.abs(p.x - 84) < 114
    detail.visible = Math.abs(p.x - 86) < 75
    const d = Math.hypot(p.x - qb.x, p.z - qb.z)
    shop.visible = p.y >= 0.17 && p.y < 6.36 && d < 66
    small.visible = d < 33
    const offset = Math.abs(qb.x + qb.width / 2 - qbFront.centre - p.x)
    const open =
      Math.abs(p.y - qb.y) < 0.63
        ? (1 - T.MathUtils.smoothstep(offset, qbFront.leaf / 2 - 0.16, qbFront.leaf / 2)) *
          (1 - T.MathUtils.smoothstep(Math.abs(p.z - qb.z), 0.87, 1.87))
        : 0
    leaf.position.x = open * leaf.userData.slideOpenX
  }
}
