import * as T from 'three'
import { Batch, canvas, contact, glass, glow, label, onResetArt, random, solid, steel, warm } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import {
  JR,
  drawArrow,
  drawFloorCircle,
  drawLineBadge,
  drawPictogram,
  signMaterial,
  umedaFaceMaterial,
} from '../signage/index.ts'
import {
  westPaidAedSpec,
  westPaidBenches,
  westPaidExitPiers,
  westPaidFareAdjSpec,
  westPaidLockerBanks,
  westPaidRestroomSpec,
  westPaidStaffOfficeSpec,
  westPaidVendingBanks,
  westPillarSheets,
  type PillarSheetSpec,
} from './westGateLayout.ts'

const pi = Math.PI
const charcoal = 0x24272d
const darkSteel = 0x353a42
const silver = 0xb8bec4
const oak = 0xa1764d
const tealGlass = 0x1c767c
const tealHighlight = 0x359ea4
const fareYellow = 0xf2c81b
const fareNavy = 0x20354f

let cachedMarble: T.MeshStandardMaterial | null = null
let cachedChecker: T.MeshStandardMaterial | null = null
let cachedGreyStone: T.MeshStandardMaterial | null = null

onResetArt(() => {
  for (const m of [cachedMarble, cachedChecker, cachedGreyStone]) {
    if (!m) continue
    m.map?.dispose()
    m.dispose()
  }
  cachedMarble = null
  cachedChecker = null
  cachedGreyStone = null
})

// Authentic JR Osaka Station West Gate white veined marble with subtle
// vertical striped grey checkerboard tile insets (matches 2024-2026 photos).
export function westMarbleMaterial(): T.MeshStandardMaterial {
  if (cachedMarble) return cachedMarble
  const rng = random(202407)
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#eceae4'
    c.fillRect(0, 0, 512, 512)
    // Soft organic Carrara grey-warm veining
    for (let i = 0; i < 42; i++) {
      c.strokeStyle = i % 3 === 0 ? 'rgba(155,152,146,0.22)' : 'rgba(182,178,170,0.16)'
      c.lineWidth = 1.5 + rng() * 5
      c.beginPath()
      const sx = rng() * 512
      const sy = rng() * 512
      c.moveTo(sx, sy)
      c.bezierCurveTo(
        sx + (rng() - 0.5) * 180,
        sy + (rng() - 0.5) * 180,
        sx + (rng() - 0.5) * 240,
        sy + (rng() - 0.5) * 240,
        sx + (rng() - 0.5) * 320,
        sy + (rng() - 0.5) * 320,
      )
      c.stroke()
    }
    // Signature vertical-striped pale-grey architectural inset squares
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        if ((row + col) % 2 !== 0) continue
        const bx = col * 128 + 14
        const by = row * 128 + 14
        const bw = 100
        const bh = 100
        c.fillStyle = 'rgba(176,178,180,0.28)'
        c.fillRect(bx, by, bw, bh)
        for (let sx = 0; sx < bw; sx += 8) {
          c.fillStyle = sx % 16 === 0 ? 'rgba(122,126,130,0.32)' : 'rgba(218,220,218,0.22)'
          c.fillRect(bx + sx, by, 4, bh)
        }
      }
    }
    // Fine ashlar stone panel joints
    c.fillStyle = 'rgba(110,112,115,0.28)'
    for (let p = 0; p < 512; p += 128) {
      c.fillRect(0, p, 512, 1.5)
      c.fillRect(p, 0, 1.5, 512)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  cachedMarble = new T.MeshStandardMaterial({
    name: 'West Gate white marble',
    map,
    roughness: 0.28,
    metalness: 0.06,
  })
  return cachedMarble
}

// Medium-grey architectural honed granite/stone (restroom returns & east wall bays)
export function westGreyStoneMaterial(): T.MeshStandardMaterial {
  if (cachedGreyStone) return cachedGreyStone
  const rng = random(202587)
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#8b8d8e'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 4800; i++) {
      const sz = 1 + rng() * 4
      c.fillStyle = i % 3 === 0 ? 'rgba(58,61,65,0.16)' : i % 3 === 1 ? 'rgba(182,184,186,0.15)' : 'rgba(105,108,112,0.14)'
      c.fillRect(rng() * 512, rng() * 512, sz, sz)
    }
    c.fillStyle = 'rgba(48,51,55,0.38)'
    for (let y = 0; y < 512; y += 128) c.fillRect(0, y, 512, 2)
    for (let x = 0; x < 512; x += 256) c.fillRect(x, 0, 2, 512)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  cachedGreyStone = new T.MeshStandardMaterial({
    name: 'West Gate honed grey stone',
    map,
    roughness: 0.44,
    metalness: 0.08,
  })
  return cachedGreyStone
}

// Signature JR Osaka Station West Gate black-and-white checkered terrazzo floor
export function westCheckeredMaterial(): T.MeshStandardMaterial {
  if (cachedChecker) return cachedChecker
  const rng = random(202509)
  const map = canvas(512, 512, (c) => {
    // 4x4 tiles per 2.4 m repeat -> 0.60 m authentic terrazzo tile size
    const cell = 128
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        const dark = (r + col) % 2 === 0
        c.fillStyle = dark ? '#292c31' : '#e6e4de'
        c.fillRect(col * cell, r * cell, cell, cell)
        // Subtle polished terrazzo aggregate flecks
        for (let k = 0; k < 55; k++) {
          const fx = col * cell + rng() * (cell - 4) + 2
          const fy = r * cell + rng() * (cell - 4) + 2
          c.fillStyle = dark
            ? k % 2 === 0
              ? 'rgba(84,88,96,0.34)'
              : 'rgba(18,20,24,0.34)'
            : k % 2 === 0
              ? 'rgba(185,182,175,0.36)'
              : 'rgba(255,254,250,0.44)'
          c.fillRect(fx, fy, 2 + rng() * 3, 2 + rng() * 3)
        }
        c.strokeStyle = 'rgba(95,98,104,0.42)'
        c.lineWidth = 2
        c.strokeRect(col * cell + 1, r * cell + 1, cell - 2, cell - 2)
      }
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  cachedChecker = new T.MeshStandardMaterial({
    name: 'West Gate checkered terrazzo',
    map,
    roughness: 0.24,
    metalness: 0.08,
  })
  return cachedChecker
}

// Flush checkered terrazzo floor carpet (top y=0.010, safely clear of y=0 slab
// and safely beneath y=0.015 IC decals & y=0.019 tactile strips!).
export function drawCheckeredCarpet(
  b: Batch,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  yTop = 0.01,
) {
  const w = x1 - x0
  const d = z1 - z0
  const cx = (x0 + x1) * 0.5
  const cz = (z0 + z1) * 0.5
  const mat = westCheckeredMaterial()
  // Charcoal terrazzo framing border around carpet perimeter (top yTop + 0.003 m so zero coplanar with tiles)
  const border = 0.22
  const borderCy = yTop - 0.001
  b.block(cx, borderCy, z0 + border * 0.5, w, 0.008, border, 0x2a2d33)
  b.block(cx, borderCy, z1 - border * 0.5, w, 0.008, border, 0x2a2d33)
  b.block(x0 + border * 0.5, borderCy, cz, border, 0.008, Math.max(0.1, d - border * 2), 0x2a2d33)
  b.block(x1 - border * 0.5, borderCy, cz, border, 0.008, Math.max(0.1, d - border * 2), 0x2a2d33)

  // Tile interior in 2.4 m checkerboard modules using an unscaled plane so UVs stay crisp
  const ix0 = x0 + border
  const ix1 = x1 - border
  const iz0 = z0 + border
  const iz1 = z1 - border
  const iw = ix1 - ix0
  const id = iz1 - iz0
  if (iw <= 0.2 || id <= 0.2) return
  const step = 2.4
  const nx = Math.max(1, Math.round(iw / step))
  const nz = Math.max(1, Math.round(id / step))
  const dx = iw / nx
  const dz = id / nz
  const tileGeo = new T.PlaneGeometry(1, 1)
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const tx = ix0 + (i + 0.5) * dx
      const tz = iz0 + (j + 0.5) * dz
      b.block(tx, yTop, tz, dx, dz, 1, 0xffffff, mat, 0, -pi / 2, 0, tileGeo)
    }
  }
}

// White marble + teal glass-mosaic vertical striped pier (signature West Gate column)
export function drawMarbleTealPier(
  b: Batch,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  opts: { tealFaces?: ('N' | 'S' | 'E' | 'W')[] } = {},
) {
  const marble = westMarbleMaterial()
  const tealFaces = opts.tealFaces ?? ['N', 'S', 'E', 'W']
  const bw = w - 0.04
  const bd = d - 0.04
  b.block(x, h * 0.5, z, bw, h, bd, 0xffffff, marble)
  b.block(x, 0.08, z, w, 0.16, d, charcoal, steel)
  b.block(x, h - 0.05, z, w, 0.1, d, darkSteel, steel)
  contact(b, x, 0.011, z, w + 0.9, d + 0.9)

  // Signature slender teal/cyan vertical glass-mosaic accent bands (3 per marble face)
  const stripeH = h - 0.28
  const stripeY = 0.16 + stripeH * 0.5
  for (const face of tealFaces) {
    const isX = face === 'E' || face === 'W'
    const dir = face === 'E' || face === 'S' ? 1 : -1
    const span = isX ? bd : bw
    const offsets = span >= 1.4 ? [-0.42, 0, 0.42] : [-0.28, 0.28]
    for (const off of offsets) {
      if (isX) {
        const fx = x + dir * (bw * 0.5 + 0.012)
        b.block(fx, stripeY, z + off, 0.022, stripeH, 0.078, tealGlass, steel)
        b.block(fx + dir * 0.012, stripeY, z + off, 0.008, stripeH - 0.04, 0.026, tealHighlight, steel)
        b.block(fx + dir * 0.008, h - 0.13, z + off, 0.018, 0.032, 0.068, 0xfff3d4, glow)
      } else {
        const fz = z + dir * (bd * 0.5 + 0.012)
        b.block(x + off, stripeY, fz, 0.078, stripeH, 0.022, tealGlass, steel)
        b.block(x + off, stripeY, fz + dir * 0.012, 0.026, stripeH - 0.04, 0.008, tealHighlight, steel)
        b.block(x + off, h - 0.13, fz + dir * 0.008, 0.068, 0.032, 0.018, 0xfff3d4, glow)
      }
    }
  }
}

// Official JR West West Gate Pillar Sheet Frame (exact H2.785 m x W1.012 m, FrontSide)
export function drawPillarSheetFrame(b: Batch, spec: PillarSheetSpec) {
  const tealFaces: ('N' | 'S' | 'E' | 'W')[] =
    spec.sheetFace === 'W' ? ['N', 'S', 'E'] : ['N', 'S', 'W']
  drawMarbleTealPier(b, spec.x, spec.z, spec.w, spec.d, spec.h, { tealFaces })

  const dir = spec.sheetFace === 'W' ? -1 : 1
  const rot = spec.sheetFace === 'W' ? -pi / 2 : pi / 2
  const frameX = spec.x + dir * (spec.w * 0.5 - 0.004)
  const faceX = spec.x + dir * (spec.w * 0.5 + 0.038)
  const cy = 1.67

  // Slim matte-charcoal architectural frame around the H2.785 x W1.012 sheet
  b.block(frameX, cy, spec.z, 0.036, spec.sheetH + 0.07, spec.sheetW + 0.07, charcoal, steel)
  b.block(frameX + dir * 0.012, cy + spec.sheetH * 0.5 + 0.04, spec.z, 0.04, 0.028, spec.sheetW + 0.04, 0xfff6e2, glow)

  const mat = signMaterial(
    `west-pillar-sheet-${spec.id}`,
    spec.sheetW,
    spec.sheetH,
    (c, w, h) => {
      c.fillStyle = spec.bg
      c.fillRect(0, 0, w, h)
      // Clean JR West top header bar (low-clutter, harmonious per JR West SP design guidelines)
      c.fillStyle = spec.accent
      c.fillRect(0, 0, w, h * 0.085)
      label(c, 'JR WEST  ·  OSAKA STATION', w * 0.5, h * 0.045, w * 0.068, '#ffffff', 720, 'center', w * 0.88)

      // Stylized geometric travel / station graphic motif in middle field
      const gx = w * 0.5
      const gy = h * 0.38
      const gr = w * 0.34
      c.fillStyle = spec.accent2
      c.globalAlpha = 0.14
      c.beginPath()
      c.arc(gx, gy, gr * 1.18, 0, pi * 2)
      c.fill()
      c.globalAlpha = 1
      c.strokeStyle = spec.accent
      c.lineWidth = Math.max(4, w * 0.018)
      c.beginPath()
      c.arc(gx, gy, gr * 0.84, 0, pi * 2)
      c.stroke()

      // Dynamic railway arc stripes inside emblem
      c.fillStyle = spec.accent
      c.fillRect(w * 0.16, gy - h * 0.025, w * 0.68, h * 0.018)
      c.fillStyle = spec.accent2
      c.fillRect(w * 0.22, gy + h * 0.012, w * 0.56, h * 0.014)

      // Main typography block
      label(c, spec.titleJp, w * 0.5, h * 0.64, w * 0.115, '#191c22', 800, 'center', w * 0.88)
      c.fillStyle = spec.accent
      c.fillRect(w * 0.2, h * 0.695, w * 0.6, Math.max(3, h * 0.004))
      label(c, spec.titleEn, w * 0.5, h * 0.745, w * 0.066, spec.accent, 740, 'center', w * 0.88)
      label(c, spec.subJp, w * 0.5, h * 0.81, w * 0.064, '#3d434c', 600, 'center', w * 0.88)

      // Subtle bottom brand rule
      c.fillStyle = '#23262c'
      c.fillRect(0, h * 0.935, w, h * 0.065)
      label(c, 'OSAKA STATION CITY', w * 0.5, h * 0.968, w * 0.06, '#f4f2eb', 660, 'center', w * 0.84)
    },
    {
      pxPerMeter: 240,
      maxW: 512,
      maxH: 1024,
      lit: true,
      name: `West Gate pillar sheet ${spec.id}`,
      theme: 'jrWhite',
      texts: [spec.titleJp, spec.titleEn, spec.subJp],
      role: 'jr-pillar-sheet',
    },
  )
  b.wall(faceX, cy, spec.z, spec.sheetW, spec.sheetH, rot, mat)
}

// ── Restroom Core Charcoal Vertical Pictogram Panel (1f_west_gate_paid_hall_restrooms_87_89.jpg) ──
function restroomPictogramPanel(side: 'men' | 'women', worldW: number, worldH: number) {
  const isMen = side === 'men'
  const accent = isMen ? '#1a5cc8' : '#d62b39'
  return signMaterial(
    `west-paid-wc-panel-${side}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#212327'
      c.fillRect(0, 0, w, h)
      // Full-height outer vertical color stripe (blue on left edge for Men, red on right edge for Women)
      const stripeW = Math.max(10, w * 0.08)
      c.fillStyle = accent
      c.fillRect(isMen ? 0 : w - stripeW, 0, stripeW, h)

      const cx = isMen ? w * 0.54 : w * 0.46
      // Upper section: Gender pictogram + お手洗 Restroom
      const figX = isMen ? w * 0.28 : w * 0.72
      const txtX = isMen ? w * 0.66 : w * 0.34
      // Head
      c.fillStyle = '#f8f7f2'
      c.beginPath()
      c.arc(figX, h * 0.1, w * 0.075, 0, pi * 2)
      c.fill()
      // Torso / dress silhouette
      c.beginPath()
      if (isMen) {
        c.roundRect(figX - w * 0.095, h * 0.14, w * 0.19, h * 0.125, 8)
        c.fill()
        c.fillRect(figX - w * 0.07, h * 0.25, w * 0.055, h * 0.12)
        c.fillRect(figX + w * 0.015, h * 0.25, w * 0.055, h * 0.12)
      } else {
        c.moveTo(figX - w * 0.07, h * 0.14)
        c.lineTo(figX + w * 0.07, h * 0.14)
        c.lineTo(figX + w * 0.135, h * 0.285)
        c.lineTo(figX - w * 0.135, h * 0.285)
        c.closePath()
        c.fill()
        c.fillRect(figX - w * 0.055, h * 0.285, w * 0.044, h * 0.085)
        c.fillRect(figX + w * 0.011, h * 0.285, w * 0.044, h * 0.085)
      }
      label(c, 'お手洗', txtX, h * 0.175, w * 0.155, '#ffffff', 760, 'center', w * 0.44)
      label(c, 'Restroom', txtX, h * 0.245, w * 0.095, '#d5dae0', 580, 'center', w * 0.44)
      label(c, '洗手间', txtX, h * 0.295, w * 0.068, '#b4bcc6', 500, 'center', w * 0.44)

      // Horizontal primary color rule (blue / red)
      c.fillStyle = accent
      c.fillRect(w * 0.12, h * 0.415, w * 0.76, Math.max(5, h * 0.011))

      // Middle section: Wheelchair accessible pictogram + green bar
      drawPictogram(c, cx, h * 0.535, w * 0.36, 'wheelchair', '#ffffff', '#212327')
      c.fillStyle = '#5eb83c'
      c.fillRect(w * 0.2, h * 0.655, w * 0.6, Math.max(5, h * 0.011))

      // Lower section: Baby care / nursery pictogram + yellow bar
      // Stylized nursing bottle & baby changing table silhouette
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.arc(cx + w * 0.08, h * 0.73, w * 0.055, 0, pi * 2)
      c.fill()
      c.fillRect(cx - w * 0.16, h * 0.79, w * 0.34, h * 0.022)
      c.fillRect(cx - w * 0.14, h * 0.812, w * 0.04, h * 0.075)
      c.fillRect(cx + w * 0.1, h * 0.812, w * 0.04, h * 0.075)
      c.beginPath()
      c.roundRect(cx - w * 0.14, h * 0.745, w * 0.16, h * 0.04, 6)
      c.fill()
      c.fillStyle = '#f2cc1d'
      c.fillRect(w * 0.2, h * 0.915, w * 0.6, Math.max(5, h * 0.011))
    },
    {
      pxPerMeter: 240,
      maxW: 512,
      maxH: 1024,
      lit: true,
      name: `West Gate paid restroom ${side} panel`,
      theme: 'jrDark',
      texts: ['お手洗', 'Restroom'],
      role: 'jr-restroom-sign',
    },
  )
}

function restroomTactileMap(worldW: number, worldH: number) {
  return signMaterial(
    'west-paid-wc-tactile-map',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#f4f2ec'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#6c7076'
      c.lineWidth = 6
      c.strokeRect(4, 4, w - 8, h - 8)
      label(c, 'お手洗いご案内図  Restroom Map', w * 0.5, h * 0.11, h * 0.082, '#1f2329', 740, 'center', w * 0.88)
      // Left blue men's block
      c.fillStyle = '#73a4db'
      c.fillRect(w * 0.09, h * 0.22, w * 0.34, h * 0.58)
      label(c, '男性', w * 0.26, h * 0.5, h * 0.1, '#ffffff', 760, 'center')
      // Center accessible & baby care block
      c.fillStyle = '#e7d9a8'
      c.fillRect(w * 0.45, h * 0.22, w * 0.14, h * 0.42)
      c.fillStyle = '#b9d6a5'
      c.fillRect(w * 0.45, h * 0.66, w * 0.14, h * 0.14)
      // Right pink women's block
      c.fillStyle = '#e08fa0'
      c.fillRect(w * 0.61, h * 0.22, w * 0.3, h * 0.58)
      label(c, '女性', w * 0.76, h * 0.5, h * 0.1, '#ffffff', 760, 'center')
      label(c, '現在地  You are here', w * 0.5, h * 0.9, h * 0.068, '#b82830', 700, 'center')
    },
    {
      pxPerMeter: 280,
      maxW: 512,
      maxH: 384,
      lit: true,
      name: 'West Gate paid restroom layout map',
      theme: 'jrWhite',
      texts: ['お手洗いご案内図', 'Restroom Map'],
      role: 'directory',
    },
  )
}

function drawFreestandingRestroomCore(b: Batch) {
  const { x0, x1, z0, z1, h } = westPaidRestroomSpec
  const w = x1 - x0
  const d = z1 - z0
  const cx = (x0 + x1) * 0.5
  const cz = (z0 + z1) * 0.5
  const marble = westMarbleMaterial()
  const greyStone = westGreyStoneMaterial()

  // Main freestanding core body (recessed slightly inside collision rect)
  b.block(cx, h * 0.5, cz, w - 0.06, h, d - 0.06, 0xffffff, greyStone)
  // Polished white marble front (West) cladding slab
  b.block(x0 + 0.04, h * 0.5, cz, 0.08, h - 0.18, d - 0.1, 0xffffff, marble)
  // Dark stone base plinth & top brushed-steel trim collar
  b.block(cx, 0.075, cz, w, 0.15, d, charcoal, steel)
  b.block(cx, h - 0.045, cz, w, 0.09, d, darkSteel, steel)
  contact(b, cx, 0.011, cz, w + 1.4, d + 1.4)

  // Signature flanking matte-charcoal vertical pictogram panels on West face (x = x0 - 0.025)
  const panelW = 1.72
  const panelH = 3.58
  const panelY = 0.16 + panelH * 0.5
  b.wall(x0 - 0.025, panelY, z0 + panelW * 0.5 + 0.08, panelW, panelH, -pi / 2, restroomPictogramPanel('men', panelW, panelH))
  b.wall(x0 - 0.025, panelY, z1 - panelW * 0.5 - 0.08, panelW, panelH, -pi / 2, restroomPictogramPanel('women', panelW, panelH))

  // Center backlit tactile floor plan + fire strobe indicator
  b.block(x0 - 0.008, 1.56, cz, 0.032, 0.9, 1.24, silver, steel)
  b.wall(x0 - 0.048, 1.56, cz, 1.18, 0.84, -pi / 2, restroomTactileMap(1.18, 0.84))
  b.block(x0 - 0.02, 2.86, cz, 0.06, 0.22, 0.32, 0xe8e2d0, steel)

  // Recessed side entry vestibule baffles on North (Men) and South (Women) return walls
  for (const [sideZ, dir, accent, jp, en] of [
    [z0, -1, 0x265b8c, '男性お手洗・多目的', 'Men / Accessible'],
    [z1, 1, 0x9c4240, '女性お手洗・ベビー休憩室', 'Women / Baby Care'],
  ] as const) {
    const yaw = dir > 0 ? 0 : pi
    const entryX = cx + 0.45
    b.block(entryX, 1.42, sideZ + dir * 0.005, 1.9, 2.52, 0.04, 0x1e2026, steel)
    b.block(entryX, 1.42, sideZ + dir * 0.018, 1.66, 2.38, 0.02, accent)
    b.block(entryX, 2.74, sideZ + dir * 0.022, 2.1, 0.28, 0.06, charcoal, steel)
    b.wall(
      entryX,
      2.74,
      sideZ + dir * 0.076,
      1.96,
      0.22,
      yaw,
      umedaFaceMaterial({ jp, en, align: 'center' }, 1.96, 0.22, 'jrDark', `West WC ${jp}`),
    )
    // Slim vertical direction strip beside side entry (1f_west_gate_paid_hall_restrooms_87_89.jpg right)
    b.block(x0 + 0.92, 1.85, sideZ + dir * 0.012, 0.72, 3.4, 0.02, charcoal, steel)
  }

  // Yellow tactile guidance strips leading from main paid concourse straight to restroom map & entries
  const drawTactileRun = (ax: number, az: number, bx: number, bz: number) => {
    const len = Math.hypot(bx - ax, bz - az)
    const ang = Math.atan2(bx - ax, bz - az)
    b.block((ax + bx) * 0.5, 0.019, (az + bz) * 0.5, 0.34, 0.018, len, 0xe2ac29, solid, ang)
  }
  drawTactileRun(-187.5, cz, x0 - 0.85, cz)
  drawTactileRun(x0 - 0.85, z0 - 1.1, x0 - 0.85, z1 + 1.1)
  drawTactileRun(x0 - 0.85, z0 - 1.1, cx + 0.45, z0 - 1.1)
  drawTactileRun(x0 - 0.85, z1 + 1.1, cx + 0.45, z1 + 1.1)
}

// ── Dark-Framed Glass Staffed Station Office, Fare Adjustment, AED, Lockers & CURICO ──
function drawPaidWestWallAmenities(b: Batch) {
  // 1. Wall AED + Emergency Intercom Bay (immediately south of West Gate)
  {
    const { x0, x1, z0, z1, h } = westPaidAedSpec
    const w = x1 - x0
    const d = z1 - z0
    const cx = (x0 + x1) * 0.5
    const cz = (z0 + z1) * 0.5
    b.block(cx, h * 0.5, cz, w - 0.04, h, d - 0.04, 0xdfe2e4, steel)
    b.block(x1 - 0.04, 1.32, cz, 0.14, 0.76, 0.54, 0xc8222a, steel)
    b.block(x1 + 0.032, 1.32, cz, 0.016, 0.42, 0.36, 0xe8f4f8, glass)
    const aedSign = signMaterial(
      'west-paid-aed-header',
      d - 0.16,
      0.34,
      (c, cw, ch) => {
        c.fillStyle = '#c82028'
        c.fillRect(0, 0, cw, ch)
        label(c, 'AED  自動体外式除細動器', cw * 0.5, ch * 0.38, ch * 0.38, '#ffffff', 800, 'center', cw * 0.9)
        label(c, 'EMERGENCY AED · INTERCOM', cw * 0.5, ch * 0.78, ch * 0.22, '#ffe5e5', 600, 'center', cw * 0.9)
      },
      { pxPerMeter: 260, lit: true, name: 'West Gate paid AED sign', theme: 'alert', texts: ['AED'], role: 'jr-safety' },
    )
    b.wall(x1 + 0.012, 1.88, cz, d - 0.16, 0.34, pi / 2, aedSign)
  }

  // 2. Dark-Framed Glass Staffed Station Office (駅事務室 / 有人改札窓口)
  {
    const { x0, x1, z0, z1, h } = westPaidStaffOfficeSpec
    const w = x1 - x0
    const d = z1 - z0
    const cx = (x0 + x1) * 0.5
    const cz = (z0 + z1) * 0.5
    // Interior floor, warm illuminated ceiling, cream acoustic back wall, desk & station monitors
    b.block(cx, 0.06, cz, w - 0.06, 0.12, d - 0.06, 0x3b3e44)
    b.block(cx, h - 0.16, cz, w - 0.06, 0.32, d - 0.06, charcoal, steel)
    b.block(cx, h - 0.34, cz, w - 0.28, 0.035, d - 0.32, 0xfff5e0, glow)
    b.block(x0 + 0.08, h * 0.5, cz, 0.12, h - 0.2, d - 0.1, 0xeae5db)
    b.block(x0 + 0.82, 0.48, cz, 0.72, 0.92, d - 0.6, 0xd8d2c6)
    b.block(x0 + 0.88, 0.96, cz, 0.82, 0.06, d - 0.56, 0xf2eee4)
    for (const mz of [cz - 1.6, cz, cz + 1.6]) {
      b.block(x0 + 0.98, 1.24, mz, 0.06, 0.38, 0.56, charcoal, steel)
      b.block(x0 + 1.02, 1.24, mz, 0.015, 0.32, 0.5, 0x76b8d8, glow)
    }
    // Dark anodized aluminum curtain-wall glazing on East, North & South faces
    b.block(x1 - 0.06, 0.45, cz, 0.09, 0.88, d - 0.04, charcoal, steel)
    b.block(x1 - 0.06, 2.02, cz, 0.045, 2.26, d - 0.08, 0x9ec0c8, glass)
    for (const endZ of [z0 + 0.06, z1 - 0.06]) {
      b.block(cx, h * 0.5, endZ, w - 0.04, h - 0.04, 0.09, charcoal, steel)
    }
    for (let k = 0; k <= 5; k++) {
      const pz = z0 + 0.06 + ((d - 0.12) * k) / 5
      b.block(x1 - 0.05, h * 0.5, pz, 0.11, h, 0.08, charcoal, steel)
    }
    b.block(x1 - 0.04, 3.36, cz, 0.12, 0.64, d, charcoal, steel)
    const officeHeader = umedaFaceMaterial(
      { jp: '駅事務室・ご案内（係員のいる窓口）', en: 'Station Office · Information', icons: ['info'], align: 'center' },
      d - 0.5,
      0.5,
      'jrDark',
      'West Gate staffed office header',
    )
    b.wall(x1 + 0.045, 3.36, cz, d - 0.5, 0.5, pi / 2, officeHeader)
    contact(b, cx, 0.011, cz, w + 0.7, d + 0.7)
  }

  // 3. JR West Yellow-Topped Fare-Adjustment Machine Bank (のりこし精算機)
  {
    const { x0, x1, z0, z1, h } = westPaidFareAdjSpec
    const w = x1 - x0
    const d = z1 - z0
    const cx = (x0 + x1) * 0.5
    const cz = (z0 + z1) * 0.5
    b.block(cx, h * 0.5, cz, w - 0.08, h, d - 0.04, 0xd8d3c8)
    b.block(x1 - 0.1, h - 0.24, cz, 0.2, 0.44, d, fareYellow, solid)
    const fareSign = umedaFaceMaterial(
      {
        jp: 'のりこし精算機・ICOCAチャージ',
        en: 'Fare Adjustment · ICOCA Charge',
        icons: ['ticket'],
        align: 'center',
      },
      d - 0.36,
      0.38,
      'jrExit',
      'West Gate paid fare adjustment header',
    )
    b.wall(x1 + 0.025, h - 0.24, cz, d - 0.36, 0.38, pi / 2, fareSign)
    for (let i = 0; i < 4; i++) {
      const mz = z0 + 0.68 + i * 1.28
      b.block(x1 - 0.26, 0.95, mz, 0.48, 1.84, 0.96, fareNavy, steel)
      b.block(x1 - 0.24, 1.84, mz, 0.52, 0.16, 0.98, fareYellow, solid)
      b.block(x1 - 0.005, 1.34, mz, 0.02, 0.42, 0.58, 0xd8f1ff, glow)
      b.block(x1 + 0.015, 0.92, mz, 0.1, 0.08, 0.68, silver, steel)
    }
    contact(b, cx, 0.011, cz, w + 0.6, d + 0.5)
  }

  // 4. Two Coin Locker Banks (ICOCA cashless stainless banks)
  for (const bank of westPaidLockerBanks) {
    const w = bank.x1 - bank.x0
    const d = bank.z1 - bank.z0
    const cx = (bank.x0 + bank.x1) * 0.5
    const cz = (bank.z0 + bank.z1) * 0.5
    b.block(cx, bank.h * 0.5, cz, w - 0.06, bank.h, d - 0.04, 0x484e56, steel)
    b.block(bank.x1 - 0.06, bank.h - 0.16, cz, 0.12, 0.32, d, charcoal, steel)
    const signW = Math.min(d - 0.4, 4.4)
    b.wall(
      bank.x1 + 0.024,
      bank.h - 0.16,
      cz,
      signW,
      0.26,
      pi / 2,
      umedaFaceMaterial({ jp: 'コインロッカー', en: 'Coin Lockers', icons: ['locker'], align: 'center' }, signW, 0.26, 'jrDark', `West locker ${bank.id}`),
    )
    const cols = Math.floor((d - 0.3) / 0.58)
    const colD = (d - 0.3) / cols
    for (let c = 0; c < cols; c++) {
      const lz = bank.z0 + 0.15 + (c + 0.5) * colD
      for (let r = 0; r < 4; r++) {
        const ly = 0.3 + r * 0.42
        b.block(bank.x1 - 0.03, ly, lz, 0.05, 0.36, colD - 0.06, c % 2 === 0 ? silver : 0xa5acb4, steel)
        b.block(bank.x1 + 0.005, ly + 0.11, lz + colD * 0.25, 0.014, 0.03, 0.03, (c + r) % 3 ? 0x62d67c : 0xff7b42, glow)
      }
    }
    contact(b, cx, 0.011, cz, w + 0.5, d + 0.4)
  }

  // 5. Two CURICO Beverage Vending & Recycling Banks
  for (const bank of westPaidVendingBanks) {
    const w = bank.x1 - bank.x0
    const d = bank.z1 - bank.z0
    const cx = (bank.x0 + bank.x1) * 0.5
    const cz = (bank.z0 + bank.z1) * 0.5
    const dir = bank.face === 'E' ? 1 : -1
    const rot = bank.face === 'E' ? pi / 2 : -pi / 2
    const faceX = bank.face === 'E' ? bank.x1 : bank.x0
    const unitD = (d - 0.9) / bank.count
    for (let i = 0; i < bank.count; i++) {
      const vz = bank.z0 + 0.1 + (i + 0.5) * unitD
      b.block(cx, 0.98, vz, w - 0.1, 1.94, unitD - 0.08, 0xf2f5f7, steel)
      b.block(faceX - dir * 0.04, 1.76, vz, 0.08, 0.34, unitD - 0.12, 0x0f82c4, solid)
      b.block(faceX - dir * 0.03, 1.24, vz, 0.06, 0.62, unitD - 0.2, 0xe6f6ff, glow)
      b.block(faceX - dir * 0.04, 0.48, vz, 0.08, 0.34, unitD - 0.24, charcoal, steel)
    }
    const headerW = bank.count * unitD - 0.18
    const headerZ = bank.z0 + 0.1 + (bank.count * unitD) * 0.5
    b.wall(
      faceX + dir * 0.026,
      1.76,
      headerZ,
      headerW,
      0.28,
      rot,
      signMaterial(
        `curico-header-${bank.id}`,
        headerW,
        0.28,
        (c, cw, ch) => {
          c.fillStyle = '#0e7dc0'
          c.fillRect(0, 0, cw, ch)
          label(c, 'CURICO  ·  JR WEST DRINKS', cw * 0.5, ch * 0.52, ch * 0.52, '#ffffff', 800, 'center', cw * 0.9)
        },
        { pxPerMeter: 260, lit: true, name: `CURICO vending ${bank.id}`, theme: 'bus', texts: ['CURICO'], role: 'vending' },
      ),
    )
    // Recycling bin beside vending machines
    const binZ = bank.z1 - 0.38
    b.block(cx, 0.52, binZ, w - 0.16, 1.02, 0.68, darkSteel, steel)
    b.block(faceX - dir * 0.06, 0.84, binZ, 0.04, 0.18, 0.52, 0x2b8a57, solid)
    contact(b, cx, 0.011, cz, w + 0.5, d + 0.4)
  }
}

// ── 100 m East Wall Architectural Dark-Stone / Aluminum Cladding & Maps ──
function drawEastWallCladding(b: Batch) {
  const greyStone = westGreyStoneMaterial()
  const wallX = -172.26
  const zMin = -59.2
  const zMax = 40.4
  const span = zMax - zMin
  const midZ = (zMin + zMax) * 0.5

  // Full-length dark stone plinth, continuous top reveal & warm cornice cove
  b.block(wallX, 0.46, midZ, 0.14, 0.92, span, charcoal, steel)
  b.block(wallX, 3.88, midZ, 0.14, 0.24, span, darkSteel, steel)
  b.block(wallX - 0.06, 3.74, midZ, 0.04, 0.045, span - 0.4, 0xfff0cf, glow)

  // Alternating architectural aluminum & honed-stone vertical modules (3.2 m rhythm)
  const mods = Math.round(span / 3.2)
  const dz = span / mods
  for (let i = 0; i < mods; i++) {
    const pz = zMin + (i + 0.5) * dz
    const isStone = i % 2 === 0
    b.block(
      wallX,
      2.34,
      pz,
      0.1,
      2.84,
      dz - 0.04,
      isStone ? 0xd2d1cc : 0x3b4048,
      isStone ? greyStone : steel,
    )
    b.block(wallX - 0.045, 2.34, pz - dz * 0.5, 0.03, 2.86, 0.04, silver, steel)
  }

  // 4 backlit JR Osaka Station West Gate Concourse Maps in clear bays between stairs
  const mapMat = signMaterial(
    'west-paid-east-wall-map',
    2.5,
    1.45,
    (c, w, h) => {
      c.fillStyle = '#faf8f2'
      c.fillRect(0, 0, w, h)
      c.fillStyle = JR.darkBg
      c.fillRect(0, 0, w, h * 0.18)
      label(c, 'JR大阪駅 西口構内ご案内図  Osaka Station West Gate Map', w * 0.5, h * 0.095, h * 0.072, '#ffffff', 740, 'center', w * 0.92)
      // Schematic paid hall diagram
      c.fillStyle = '#d5e9f5'
      c.fillRect(w * 0.08, h * 0.26, w * 0.48, h * 0.62)
      c.strokeStyle = '#1b5d9a'
      c.lineWidth = 4
      c.strokeRect(w * 0.08, h * 0.26, w * 0.48, h * 0.62)
      label(c, '1–11 番のりば', w * 0.32, h * 0.48, h * 0.09, '#14385c', 780, 'center')
      label(c, 'B2 連絡通路 → 21–24 番', w * 0.32, h * 0.66, h * 0.068, '#14385c', 680, 'center')
      // Legend column
      c.fillStyle = JR.exitBg
      c.fillRect(w * 0.61, h * 0.26, w * 0.31, h * 0.16)
      label(c, '西出口  West Exit', w * 0.765, h * 0.34, h * 0.07, JR.exitInk, 780, 'center', w * 0.28)
      label(c, 'イノゲート大阪 (北)', w * 0.62, h * 0.54, h * 0.06, '#23272e', 660, 'left', w * 0.32)
      label(c, 'JPタワー・KITTE (南)', w * 0.62, h * 0.65, h * 0.06, '#23272e', 660, 'left', w * 0.32)
      label(c, 'UMEST (改札外)', w * 0.62, h * 0.76, h * 0.06, '#8a2d34', 700, 'left', w * 0.32)
    },
    {
      pxPerMeter: 220,
      maxW: 768,
      maxH: 512,
      lit: true,
      name: 'West Gate paid east wall directory map',
      theme: 'jrWhite',
      texts: ['JR大阪駅 西口構内ご案内図', 'Osaka Station West Gate Map', 'West Exit'],
      role: 'directory',
    },
  )
  for (const mz of [-45.5, -5.5, 11.2, 27.5]) {
    b.block(wallX - 0.07, 1.88, mz, 0.05, 1.56, 2.62, charcoal, steel)
    b.wall(wallX - 0.118, 1.88, mz, 2.5, 1.45, -pi / 2, mapMat)
  }
}

// ── Bright Yellow "西出口 West Exit" Overhead Beam & Flanking Pier Wraps ──
function drawWestExitWayfinding(b: Batch) {
  // 1. Overhead radiant yellow exit fascia spanning across West Gate paid throat (x=-191.2)
  const bx = -191.2
  const by = 3.38
  const bz = -5.0
  const bw = 10.6
  const bh = 0.72
  b.block(bx, by, bz, 0.22, bh + 0.08, bw + 0.14, charcoal, steel)
  for (const rz of [bz - bw * 0.38, bz, bz + bw * 0.38]) {
    b.block(bx, (4.02 + by + bh * 0.5) * 0.5, rz, 0.055, 4.02 - (by + bh * 0.5), 0.055, darkSteel, steel)
  }

  const exitFront = signMaterial(
    'west-paid-overhead-exit-yellow',
    bw,
    bh,
    (c, w, h) => {
      c.fillStyle = JR.exitBg
      c.fillRect(0, 0, w, h)
      drawArrow(c, w * 0.07, h * 0.5, h * 0.66, 'up', JR.exitInk)
      label(c, '西出口', w * 0.13, h * 0.37, h * 0.44, JR.exitInk, 820, 'left', w * 0.28)
      label(c, 'West Exit   서쪽 출구', w * 0.132, h * 0.77, h * 0.25, '#1e2128', 640, 'left', w * 0.36)
      // Vertical divider
      c.fillStyle = '#2a2b20'
      c.fillRect(w * 0.52, h * 0.14, 3, h * 0.72)
      // Right: INOGATE Osaka + JP Tower Osaka white square badges (matches 1f_west_gate_paid_hall_exit_wayfinding_2025.webp)
      for (const [cy, mark, jp, en] of [
        [h * 0.31, 'IG', 'イノゲート大阪', 'Inogate Osaka'],
        [h * 0.72, 'JP', 'JPタワー大阪', 'JP TOWER OSAKA'],
      ] as const) {
        c.fillStyle = '#ffffff'
        c.fillRect(w * 0.56, cy - h * 0.16, h * 0.32, h * 0.32)
        label(c, mark, w * 0.56 + h * 0.16, cy + 2, h * 0.18, '#1b4f78', 800, 'center')
        label(c, jp, w * 0.615, cy - h * 0.05, h * 0.22, JR.exitInk, 760, 'left', w * 0.34)
        label(c, en, w * 0.615, cy + h * 0.15, h * 0.14, '#272a30', 580, 'left', w * 0.34)
      }
    },
    {
      pxPerMeter: 180,
      maxW: 1536,
      maxH: 192,
      lit: true,
      name: 'West Gate paid overhead yellow exit beam',
      theme: 'jrExit',
      arrows: ['up'],
      texts: ['西出口', 'West Exit', 'イノゲート大阪', 'Inogate Osaka', 'JPタワー大阪', 'JP TOWER OSAKA'],
      role: 'jr-paid-exit',
    },
  )

  const enterBack = signMaterial(
    'west-paid-overhead-enter-platforms',
    bw,
    bh,
    (c, w, h) => {
      c.fillStyle = JR.darkBg
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#0072bc'
      c.fillRect(0, 0, w, 6)
      drawArrow(c, w * 0.06, h * 0.5, h * 0.6, 'up', '#ffffff')
      label(c, '1–11 番のりば', w * 0.12, h * 0.38, h * 0.4, '#ffffff', 800, 'left', w * 0.34)
      label(c, 'Platforms 1–11 (Loop / Kobe / Kyoto / Takarazuka)', w * 0.12, h * 0.77, h * 0.21, '#cfd5de', 560, 'left', w * 0.42)
      c.fillStyle = '#484f5c'
      c.fillRect(w * 0.56, h * 0.14, 3, h * 0.72)
      drawArrow(c, w * 0.61, h * 0.5, h * 0.56, 'left', '#ffd400')
      label(c, '21–24 番のりかえ（B2連絡通路）', w * 0.66, h * 0.38, h * 0.34, '#ffd400', 760, 'left', w * 0.32)
      label(c, 'Transfer to Platforms 21–24 / Umekita (B2)', w * 0.66, h * 0.76, h * 0.2, '#e2e6ee', 560, 'left', w * 0.32)
    },
    {
      pxPerMeter: 180,
      maxW: 1536,
      maxH: 192,
      lit: true,
      name: 'West Gate paid overhead platform entry beam',
      theme: 'jrDark',
      arrows: ['up', 'left'],
      texts: ['1–11 番のりば', 'Platforms 1–11', '21–24 番のりかえ'],
      role: 'jr-paid-entry',
    },
  )

  b.wall(bx + 0.135, by, bz, bw, bh, pi / 2, exitFront)
  b.wall(bx - 0.135, by, bz, bw, bh, -pi / 2, enterBack)

  // 2. Two Flanking Gate-Throat Yellow-Wrapped Marble Piers (1f_west_gate_paid_hall_exit_wayfinding_2025.webp)
  const yellowPierMat = signMaterial(
    'west-paid-exit-pier-yellow-wrap',
    0.84,
    2.48,
    (c, w, h) => {
      c.fillStyle = JR.exitBg
      c.fillRect(0, 0, w, h)
      drawFloorCircle(c, w * 0.5, h * 0.11, w * 0.36, '1F', JR.exitInk, JR.exitBg)
      label(c, '西出口', w * 0.5, h * 0.24, w * 0.24, JR.exitInk, 820, 'center', w * 0.88)
      label(c, 'West Exit', w * 0.5, h * 0.32, w * 0.14, '#1e2128', 660, 'center', w * 0.88)
      label(c, '서쪽 출구', w * 0.5, h * 0.38, w * 0.11, '#262930', 580, 'center', w * 0.88)
      c.fillStyle = '#23252a'
      c.fillRect(w * 0.12, h * 0.44, w * 0.76, 4)
      const items = [
        ['イノゲート大阪', 'Inogate Osaka'],
        ['バルチカ03', 'BARCHICA 03'],
        ['JPタワー大阪', 'JP Tower Osaka'],
        ['KITTE大阪', 'KITTE Osaka'],
        ['UMEST', 'Eki Marche UMEST'],
      ] as const
      for (const [i, [jp, en]] of items.entries()) {
        const y = h * (0.52 + i * 0.09)
        label(c, jp, w * 0.5, y, w * 0.11, JR.exitInk, 720, 'center', w * 0.86)
        label(c, en, w * 0.5, y + h * 0.036, w * 0.075, '#2b2e35', 560, 'center', w * 0.86)
      }
    },
    {
      pxPerMeter: 240,
      maxW: 384,
      maxH: 1024,
      lit: true,
      name: 'West Gate paid yellow exit pier wrap',
      theme: 'jrExit',
      texts: ['西出口', 'West Exit', 'Inogate Osaka', 'KITTE Osaka'],
      role: 'jr-pier-exit',
    },
  )

  for (const p of westPaidExitPiers) {
    const px = (p.x0 + p.x1) * 0.5
    const pz = (p.z0 + p.z1) * 0.5
    const pw = p.x1 - p.x0
    const pd = p.z1 - p.z0
    drawMarbleTealPier(b, px, pz, pw, pd, p.h, { tealFaces: ['N', 'S'] })
    b.wall(p.x1 + 0.022, 1.68, pz, 0.84, 2.48, pi / 2, yellowPierMat)
    b.wall(p.x0 - 0.022, 1.68, pz, 0.84, 2.48, -pi / 2, yellowPierMat)
  }
}

// ── Illuminated Viaduct-Pier Waiting Benches ──
function drawPaidWaitingBenches(b: Batch) {
  for (const bench of westPaidBenches) {
    const w = bench.x1 - bench.x0
    const d = bench.z1 - bench.z0
    const cx = (bench.x0 + bench.x1) * 0.5
    const cz = (bench.z0 + bench.z1) * 0.5
    // Dark granite plinth & under-seat warm LED cove
    b.block(cx, 0.16, cz, w - 0.24, 0.32, d - 0.24, charcoal, steel)
    b.block(cx, 0.34, cz, w - 0.16, 0.036, d - 0.16, 0xffe9ba, glow)
    // Double-sided warm oak slatted seat deck
    for (let s = -2; s <= 2; s++) {
      b.block(cx + s * 0.24, 0.44, cz, 0.19, 0.07, d - 0.06, s % 2 === 0 ? oak : 0xb08458)
    }
    // Central slim dark-steel divider backrest + brushed-steel armrests
    b.block(cx, 0.68, cz, 0.08, 0.44, d - 0.36, darkSteel, steel)
    b.block(cx, 0.89, cz, 0.12, 0.04, d - 0.36, oak)
    for (const az of [cz - d * 0.32, cz, cz + d * 0.32]) {
      b.block(cx, 0.59, az, w - 0.14, 0.045, 0.06, silver, steel)
    }
    contact(b, cx, 0.011, cz, w + 0.9, d + 0.9)
  }
}

// ── Bold North-End Wayfinding Guiding Down to B2 Umekita Transfer (21-24) ──
function drawNorthB2TransferWayfinding(b: Batch) {
  // 1. Primary double-sided overhead B2 transfer gantry at z=-47.5
  const gx = -186.2
  const gy = 3.28
  const gz = -47.5
  const gw = 8.4
  const gh = 0.78
  b.block(gx, gy, gz, gw + 0.14, gh + 0.08, 0.22, charcoal, steel)
  for (const rx of [gx - gw * 0.38, gx, gx + gw * 0.38]) {
    b.block(rx, (4.02 + gy + gh * 0.5) * 0.5, gz, 0.055, 4.02 - (gy + gh * 0.5), 0.055, darkSteel, steel)
  }

  const toB2Mat = signMaterial(
    'west-paid-north-b2-gantry-south',
    gw,
    gh,
    (c, w, h) => {
      c.fillStyle = JR.whiteBg
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#0072bc'
      c.fillRect(0, 0, w, 8)
      c.fillRect(0, h - 8, w, 8)
      drawArrow(c, w * 0.055, h * 0.5, h * 0.62, 'down', JR.exitInk)
      label(c, '21–24', w * 0.175, h * 0.42, h * 0.52, '#00569c', 840, 'center', w * 0.18)
      label(c, 'B2 連絡通路', w * 0.175, h * 0.8, h * 0.22, '#23272e', 720, 'center', w * 0.18)
      drawLineBadge(c, w * 0.31, h * 0.36, h * 0.34, 'F')
      drawPictogram(c, w * 0.31, h * 0.73, h * 0.3, 'airplane', '#14161a', JR.whiteBg)
      label(c, 'おおさか東線・関空特急はるか・くろしお', w * 0.355, h * 0.36, h * 0.3, JR.exitInk, 760, 'left', w * 0.41)
      label(c, 'Platforms 21–24 · Umekita Underground Transfer (Down to B2)', w * 0.355, h * 0.74, h * 0.2, '#2d333d', 580, 'left', w * 0.41)
      // Right yellow Umekita exit box
      c.fillStyle = JR.exitBg
      c.fillRect(w * 0.79, 8, w * 0.21, h - 16)
      drawFloorCircle(c, w * 0.835, h * 0.35, h * 0.36, 'B1', JR.exitInk, JR.exitBg)
      label(c, 'うめきた地下口', w * 0.87, h * 0.35, h * 0.25, JR.exitInk, 780, 'left', w * 0.12)
      label(c, 'Umekita Exit', w * 0.81, h * 0.74, h * 0.2, '#24272d', 620, 'left', w * 0.18)
    },
    {
      pxPerMeter: 190,
      maxW: 1536,
      maxH: 192,
      lit: true,
      name: 'West Gate paid north B2 Umekita transfer gantry',
      theme: 'jrWhite',
      arrows: ['down'],
      texts: ['21–24', 'B2 連絡通路', 'Platforms 21–24', 'Umekita Underground Transfer', 'うめきた地下口'],
      role: 'jr-transfer-gantry',
    },
  )

  const fromB2Mat = signMaterial(
    'west-paid-north-b2-gantry-north',
    gw,
    gh,
    (c, w, h) => {
      c.fillStyle = JR.darkBg
      c.fillRect(0, 0, w, h)
      drawArrow(c, w * 0.06, h * 0.5, h * 0.6, 'up', '#ffffff')
      label(c, '1–11 番のりば', w * 0.12, h * 0.38, h * 0.4, '#ffffff', 800, 'left', w * 0.42)
      label(c, 'Platforms 1–11 · Osaka Loop / Kobe / Kyoto / Takarazuka', w * 0.12, h * 0.77, h * 0.2, '#cfd5de', 560, 'left', w * 0.52)
      c.fillStyle = JR.exitBg
      c.fillRect(w * 0.72, 0, w * 0.28, h)
      drawArrow(c, w * 0.765, h * 0.5, h * 0.56, 'up', JR.exitInk)
      label(c, '西出口', w * 0.815, h * 0.38, h * 0.4, JR.exitInk, 820, 'left', w * 0.17)
      label(c, 'West Exit', w * 0.815, h * 0.77, h * 0.22, '#24272d', 620, 'left', w * 0.17)
    },
    {
      pxPerMeter: 190,
      maxW: 1536,
      maxH: 192,
      lit: true,
      name: 'West Gate paid north B2 return gantry',
      theme: 'jrDark',
      arrows: ['up'],
      texts: ['1–11 番のりば', 'Platforms 1–11', '西出口', 'West Exit'],
      role: 'jr-transfer-gantry',
    },
  )

  b.wall(gx, gy, gz + 0.135, gw, gh, 0, toB2Mat)
  b.wall(gx, gy, gz - 0.135, gw, gh, pi, fromB2Mat)

  // 2. Dedicated overhead Lift sign right before Transfer Lift landing (x=-188.88, z=-54.0)
  const lx = -188.88
  const ly = 3.12
  const lz = -54.0
  const lw = 2.8
  const lh = 0.54
  b.block(lx, ly, lz, lw + 0.1, lh + 0.06, 0.16, charcoal, steel)
  for (const dx of [-1.05, 1.05]) {
    b.block(lx + dx, (4.02 + ly + lh * 0.5) * 0.5, lz, 0.045, 4.02 - (ly + lh * 0.5), 0.045, darkSteel, steel)
  }
  const liftMat = umedaFaceMaterial(
    { jp: 'B2連絡通路 エレベーター', en: 'Transfer Lift to B2 (Platforms 21–24)', icons: ['elevator'], align: 'center' },
    lw,
    lh,
    'jrDark',
    'West Gate B2 transfer lift overhead sign',
  )
  b.wall(lx, ly, lz + 0.105, lw, lh, 0, liftMat)
  b.wall(lx, ly, lz - 0.105, lw, lh, pi, liftMat)

  // 3. Bold Floor Transfer Guidance Decals pointing North (-Z) down to B2
  const floorDecal = signMaterial(
    'west-paid-floor-b2-decal',
    3.6,
    1.12,
    (c, w, h) => {
      c.fillStyle = '#0e5da2'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#ffffff'
      c.lineWidth = 10
      c.strokeRect(8, 8, w - 16, h - 16)
      drawArrow(c, w * 0.1, h * 0.5, h * 0.62, 'up', '#ffd400')
      drawArrow(c, w * 0.9, h * 0.5, h * 0.62, 'up', '#ffd400')
      label(c, '21–24 番のりば · うめきた地下口', w * 0.5, h * 0.36, h * 0.3, '#ffffff', 800, 'center', w * 0.72)
      label(c, 'B2 TRANSFER  ·  HARUKA / OSAKA HIGASHI LINE', w * 0.5, h * 0.74, h * 0.2, '#ffd400', 700, 'center', w * 0.72)
    },
    {
      pxPerMeter: 220,
      maxW: 1024,
      maxH: 320,
      lit: true,
      name: 'West Gate paid floor B2 transfer decal',
      theme: 'bus',
      arrows: ['up'],
      texts: ['21–24 番のりば', 'うめきた地下口', 'B2 TRANSFER'],
      role: 'jr-floor-decal',
    },
  )
  const decalGeo = new T.PlaneGeometry(1, 1)
  for (const dz of [-45.5, -52.5]) {
    b.block(-183.0, 0.02, dz, 3.6, 1.12, 1, 0xffffff, floorDecal, 0, -pi / 2, 0, decalGeo)
  }
}

export function westGateDetail(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'JR West Gate Paid Hall Detail'
  scene.add(g)
  const b = new Batch(g)

  // Checkered terrazzo floor carpets (West Gate throat + 6 platform stair aprons; zero carpet overlap!)
  drawCheckeredCarpet(b, -199.4, -187.4, -12.2, 2.1)
  for (const sz of [-52.84, -36.81, -14.39, 3.37, 18.23, 37.65]) {
    const z0 = sz === 3.37 ? 2.3 : sz - 2.0
    drawCheckeredCarpet(b, -190.2, -186.6, z0, sz + 2.0)
  }

  // 100 m East Wall dark-stone & aluminum cladding + backlit concourse maps
  drawEastWallCladding(b)

  // Freestanding white-marble restroom / accessible / baby-care core (between 7/8 & 9/10)
  drawFreestandingRestroomCore(b)

  // Staffed glass office, fare adjustment machines, wall AED, coin lockers & CURICO vending
  drawPaidWestWallAmenities(b)

  // 6 Paid Official Pillar Sheet Piers (H2.785 x W1.012 m) along x=-192.2
  for (const sheet of westPillarSheets) {
    if (sheet.zone === 'paid') drawPillarSheetFrame(b, sheet)
  }

  // Bright yellow West Exit overhead beam & flanking pier wraps
  drawWestExitWayfinding(b)

  // Illuminated waiting benches in paid concourse bays
  drawPaidWaitingBenches(b)

  // Bold north-end wayfinding guiding passengers down to B2 Umekita transfer
  drawNorthB2TransferWayfinding(b)

  b.finish(96)
  return (p: Pos) => {
    g.visible = p.y >= -6.0 && p.y < 6.0 && p.x > -240 && p.x < -130 && Math.abs(p.z + 6) < 120
  }
}
