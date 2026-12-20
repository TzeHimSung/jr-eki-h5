import * as T from 'three'
import { glass, glow, label, solid, steel, warm } from '../../../core/art.ts'
import { JR, JR_LINES, signMaterial } from '../signage/index.ts'
import type { Bay } from './platformRoof.ts'
import type { Platform } from './rail.ts'
import {
  platformKiosks,
  platformVendingBanks,
  platformWaitingRooms,
  type PlatformKioskSpec,
  type VendingBankSpec,
  type WaitingRoomSpec,
} from './platformAmenitiesLayout.ts'

const charcoal = 0x2a3137
const frameAlum = 0x9aa4a9
const brightAlum = 0xcfd6d8
const cedar = 0xb98552
const cedarDark = 0x7c5432
const ceilingOff = 0xe9ece8

function waitingRoomFascia(w: number, h: number, underground: boolean) {
  const key = `plat-waiting-fascia-${underground ? 'ug' : 'el'}-${w.toFixed(2)}`
  return signMaterial(
    key,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = underground ? '#1d2630' : '#242b33'
      c.fillRect(0, 0, cw, ch)
      // Accent bar (cool cyan on Umekita, JR blue on elevated platforms)
      c.fillStyle = underground ? '#5ec2e6' : JR_LINES.A.bg
      c.fillRect(0, ch - Math.max(4, ch * 0.14), cw, Math.max(4, ch * 0.14))
      // Crisp icon badge on left
      const pad = ch * 0.18
      const bsz = ch * 0.6
      c.fillStyle = '#f5f6f2'
      c.beginPath()
      c.roundRect(pad, (ch - bsz) * 0.44, bsz * 1.15, bsz, 6)
      c.fill()
      label(c, '待', pad + bsz * 0.575, (ch - bsz) * 0.44 + bsz * 0.52, bsz * 0.66, '#182028', 800, 'center')
      // Bilingual title
      const cx = cw * 0.52
      label(c, '待合室　Waiting Room', cx, ch * 0.36, ch * 0.34, '#ffffff', 760, 'center', cw * 0.72)
      label(c, '空調完備・禁煙　Air-Conditioned · Non-Smoking', cx, ch * 0.72, ch * 0.19, '#c7d2dc', 540, 'center', cw * 0.74)
    },
    {
      pxPerMeter: 240,
      maxW: 1024,
      maxH: 128,
      name: underground ? 'Umekita waiting room fascia' : 'Platform waiting room fascia',
      theme: 'jrDark',
      texts: ['待合室', 'Waiting Room'],
      role: 'platform-waiting-fascia',
    },
  )
}

function kioskFascia(k: PlatformKioskSpec, w: number, h: number) {
  const isHeart = k.kind === 'heart'
  return signMaterial(
    `plat-kiosk-fascia-${k.id}`,
    w,
    h,
    (c, cw, ch) => {
      if (isHeart) {
        c.fillStyle = '#faf9f5'
        c.fillRect(0, 0, cw, ch)
        // Authentic 7-Eleven Heart-in tri-color stripe band
        const sh = ch * 0.11
        c.fillStyle = '#f08300'
        c.fillRect(0, 0, cw, sh)
        c.fillStyle = '#008651'
        c.fillRect(0, sh, cw, sh)
        c.fillStyle = '#d9281c'
        c.fillRect(0, sh * 2, cw, sh)
        label(c, '7-ELEVEN  Heart・in', cw * 0.5, ch * 0.56, ch * 0.33, '#173e2d', 820, 'center', cw * 0.9)
        label(c, k.jp, cw * 0.5, ch * 0.84, ch * 0.17, '#3c454a', 620, 'center', cw * 0.9)
      } else {
        c.fillStyle = '#1b2b3e'
        c.fillRect(0, 0, cw, ch)
        c.fillStyle = '#c88c46'
        c.fillRect(0, 0, cw, ch * 0.1)
        c.fillRect(0, ch * 0.9, cw, ch * 0.1)
        label(c, '麺家・キヨスク　うどん・そば・弁当', cw * 0.5, ch * 0.4, ch * 0.29, '#fff7e6', 780, 'center', cw * 0.9)
        label(c, 'MENYA & KIOSK · Udon · Soba · Bento', cw * 0.5, ch * 0.74, ch * 0.19, '#e7c996', 600, 'center', cw * 0.9)
      }
    },
    {
      pxPerMeter: 240,
      maxW: 1024,
      maxH: 160,
      name: `Platform kiosk ${k.id}`,
      theme: isHeart ? 'oscLight' : 'jrDark',
      texts: [isHeart ? '7-ELEVEN Heart-in' : '麺家・キヨスク', k.en],
      role: 'platform-kiosk-fascia',
    },
  )
}

function kioskShowcase(kind: 'heart' | 'menya', w: number, h: number) {
  return signMaterial(
    `plat-kiosk-shelf-${kind}`,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = kind === 'heart' ? '#edf2f4' : '#332820'
      c.fillRect(0, 0, cw, ch)
      const rows = 4
      const rowH = ch / rows
      const palette =
        kind === 'heart'
          ? ['#2a8a4b', '#e34935', '#1d6fb8', '#f2b71d', '#f5f4ef', '#9c5a2b']
          : ['#d97e2b', '#c7422a', '#e8d49c', '#5b7a3f', '#f4ede0', '#915229']
      for (let r = 0; r < rows; r++) {
        const y = r * rowH
        c.fillStyle = kind === 'heart' ? '#cfd8dc' : '#574333'
        c.fillRect(0, y + rowH - 8, cw, 8)
        for (let i = 0; i < 16; i++) {
          const x = (i + 0.14) * (cw / 16)
          const bw = (cw / 16) * 0.72
          c.fillStyle = palette[(i + r * 3) % palette.length]
          c.fillRect(x, y + rowH * 0.22, bw, rowH * 0.66)
          c.fillStyle = '#ffffff66'
          c.fillRect(x + 2, y + rowH * 0.26, bw * 0.25, rowH * 0.56)
        }
      }
    },
    {
      pxPerMeter: 220,
      maxW: 768,
      maxH: 384,
      name: `Platform kiosk shelf ${kind}`,
      theme: 'oscLight',
      texts: [],
      role: 'platform-kiosk-display',
    },
  )
}

function curicoFace(w: number, h: number) {
  return signMaterial(
    'plat-curico-vending-face',
    w,
    h,
    (c, cw, ch) => {
      // JR West CURICO white/charcoal beverage vending machine face
      c.fillStyle = '#f3f5f6'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#0072bc'
      c.fillRect(0, 0, cw, ch * 0.13)
      label(c, 'CURICO', cw * 0.08, ch * 0.068, ch * 0.06, '#ffffff', 820, 'left', cw * 0.48)
      c.fillStyle = '#0c4f8a'
      c.beginPath()
      c.roundRect(cw * 0.62, ch * 0.032, cw * 0.32, ch * 0.072, 6)
      c.fill()
      label(c, 'ICOCA', cw * 0.78, ch * 0.068, ch * 0.042, '#9ce4ff', 760, 'center', cw * 0.28)
      // Chilled drinks glass window
      const pad = cw * 0.07
      const winY = ch * 0.16
      const winH = ch * 0.44
      c.fillStyle = '#dff0f7'
      c.fillRect(pad, winY, cw - pad * 2, winH)
      const colors = ['#1e7a3d', '#d93829', '#1f6db5', '#e8a825', '#7c4829', '#4aa8c7', '#f0f2f0']
      for (let r = 0; r < 3; r++) {
        const ry = winY + r * (winH / 3)
        c.fillStyle = '#9db4c0'
        c.fillRect(pad, ry + winH / 3 - 5, cw - pad * 2, 5)
        for (let i = 0; i < 7; i++) {
          const bx = pad + 8 + i * ((cw - pad * 2 - 16) / 7)
          const bw = (cw - pad * 2 - 16) / 7 - 5
          c.fillStyle = colors[(i + r * 2) % colors.length]
          c.fillRect(bx, ry + 10, bw, winH / 3 - 18)
          c.fillStyle = r === 2 ? '#e64233' : '#1b79c9'
          c.fillRect(bx, ry + winH / 3 - 10, bw, 5)
        }
      }
      // Control panel & IC reader
      c.fillStyle = '#252c33'
      c.fillRect(pad, ch * 0.64, cw - pad * 2, ch * 0.13)
      c.fillStyle = '#38b5ff'
      c.fillRect(cw * 0.64, ch * 0.665, cw * 0.22, ch * 0.08)
      // Pickup chute
      c.fillStyle = '#1b2025'
      c.fillRect(pad, ch * 0.81, cw - pad * 2, ch * 0.14)
    },
    {
      pxPerMeter: 300,
      maxW: 384,
      maxH: 640,
      name: 'CURICO vending machine',
      theme: 'oscLight',
      texts: ['CURICO', 'ICOCA'],
      role: 'platform-vending',
    },
  )
}

function drawWaitingRoom(b: Bay, w: WaitingRoomSpec) {
  b.origin = { x: w.x, z: w.z, yaw: w.yaw }
  const L = w.length
  const D = w.depth
  const H = w.height
  const halfL = L / 2
  const halfD = D / 2
  const fasciaH = 0.34
  const glassTop = H - fasciaH
  const doorW = 1.24
  const sideGlassL = (L - doorW) / 2 - 0.1

  // Floor threshold & recessed interior curb (clear of perimeter mullions)
  b.block(0, 0.03, 0, L, 0.06, D, 0xc3c6c2)
  b.block(0, 0.066, 0, L - 0.24, 0.012, D - 0.24, 0x9aa2a6)

  // Roof slab, upper fascia & soffit light
  b.block(0, H - fasciaH / 2, 0, L, fasciaH, D, charcoal, steel)
  b.block(0, H - 0.015, 0, L + 0.08, 0.04, D + 0.08, frameAlum, steel)
  b.block(0, glassTop - 0.025, 0, L - 0.16, 0.04, D - 0.16, ceilingOff)
  // Interior warm ceiling linear LED strips + AC diffuser grille
  for (const dz of [-0.36, 0.36]) {
    b.block(0, glassTop - 0.055, dz, L - 0.9, 0.024, 0.11, 0xfff2d8, glow)
  }
  b.block(0, glassTop - 0.05, 0, 1.4, 0.03, 0.36, 0x727a7f, steel)
  // Low roof HVAC condenser module on elevated platforms
  if (!w.underground) {
    b.block(0, H + 0.14, 0, 1.5, 0.24, 0.86, 0x879094, steel)
  }

  // Bilingual illuminated fascia on both track-facing sides
  const fasciaMat = waitingRoomFascia(L - 0.12, fasciaH - 0.04, w.underground)
  for (const s of [-1, 1]) {
    b.wall(0, H - fasciaH / 2, s * (halfD + 0.012), L - 0.12, fasciaH - 0.04, s > 0 ? 0 : Math.PI, fasciaMat)
  }

  // Corner & mid mullions + glazed walls on ±Z sides (with central sliding door portals)
  for (const s of [-1, 1]) {
    const z = s * (halfD - 0.04)
    for (const sx of [-1, 1]) {
      // Corner post & door jamb
      b.block(sx * (halfL - 0.045), glassTop / 2, z, 0.09, glassTop, 0.09, charcoal, steel)
      b.block(sx * (doorW / 2 + 0.04), glassTop / 2, z, 0.08, glassTop, 0.09, charcoal, steel)
      // Mid mullion
      const midX = sx * (doorW / 2 + 0.08 + sideGlassL / 2)
      b.block(midX, glassTop / 2, z, 0.055, glassTop, 0.07, frameAlum, steel)
      // Fixed safety glass wing
      b.block(midX, glassTop / 2 + 0.04, z, sideGlassL, glassTop - 0.16, 0.024, 0xa8c8d4, glass)
      // Horizontal safety stripe & base rail
      b.block(midX, 1.12, z + s * 0.018, sideGlassL - 0.04, 0.055, 0.01, brightAlum, steel)
      b.block(midX, 0.14, z, sideGlassL, 0.12, 0.06, charcoal, steel)
    }
    // Sliding glass automatic door leaf + stainless transom
    b.block(0, 2.16, z, doorW, 0.08, 0.085, frameAlum, steel)
    b.block(0, 1.12, z - s * 0.015, doorW - 0.04, 2.02, 0.022, 0x9ec4d4, glass)
    b.block(0, 1.12, z + s * 0.008, doorW - 0.08, 0.05, 0.01, w.underground ? 0x5ec2e6 : 0x0072bc)
  }

  // End glass walls clear of corner posts
  for (const sx of [-1, 1]) {
    const x = sx * (halfL - 0.04)
    b.block(x, glassTop / 2 + 0.06, 0, 0.024, glassTop - 0.22, D - 0.22, 0xa8c8d4, glass)
    b.block(x, 1.12, 0, 0.05, 0.055, D - 0.2, brightAlum, steel)
    b.block(x, 0.12, 0, 0.07, 0.11, D - 0.2, charcoal, steel)
    b.block(x, glassTop / 2, 0, 0.055, glassTop - 0.04, 0.06, frameAlum, steel)
  }

  // Interior warm wooden waiting benches visible through the glass
  for (const sx of [-1, 1]) {
    // End benches facing inward
    const bx = sx * (halfL - 0.34)
    b.block(bx, 0.44, 0, 0.44, 0.065, D - 0.38, cedar, solid)
    b.block(bx + sx * 0.18, 0.72, 0, 0.055, 0.38, D - 0.42, cedarDark, solid)
    b.block(bx, 0.24, 0, 0.3, 0.36, D - 0.62, charcoal, steel)
  }
  // Longitudinal side benches flanking the door opening
  const sideBenchL = Math.max(0.8, sideGlassL - 0.32)
  for (const s of [-1, 1]) {
    for (const sx of [-1, 1]) {
      const bx = sx * (doorW / 2 + 0.22 + sideBenchL / 2)
      const bz = s * (halfD - 0.34)
      b.block(bx, 0.44, bz, sideBenchL, 0.065, 0.42, cedar, solid)
      b.block(bx, 0.24, bz, sideBenchL - 0.2, 0.36, 0.26, charcoal, steel)
    }
  }
}

function drawPlatformKiosk(b: Bay, k: PlatformKioskSpec) {
  b.origin = { x: k.x, z: k.z, yaw: k.yaw }
  const L = k.length
  const D = k.depth
  const H = k.height
  const isHeart = k.kind === 'heart'
  const fasciaH = 0.56
  const bodyH = H - fasciaH
  const bodyColor = isHeart ? 0xe9ebe8 : 0x4b382a
  const counterColor = isHeart ? 0xd9dde0 : 0xa67446

  // Core service booth & fascia canopy
  b.block(0, bodyH / 2, 0, L - 0.08, bodyH, D - 0.08, bodyColor, solid)
  b.block(0, H - fasciaH / 2, 0, L, fasciaH, D, isHeart ? 0xf6f6f3 : 0x1d2d40, solid)
  b.block(0, H - 0.015, 0, L + 0.08, 0.04, D + 0.08, frameAlum, steel)

  // Illuminated sign fascia & refrigerated/noodle showcases on both track-facing sides
  const fasciaMat = kioskFascia(k, L - 0.08, fasciaH - 0.04)
  const shelfMat = kioskShowcase(k.kind, L - 0.72, 1.12)
  for (const s of [-1, 1]) {
    const faceZ = s * (D / 2)
    b.wall(0, H - fasciaH / 2, faceZ + s * 0.012, L - 0.08, fasciaH - 0.04, s > 0 ? 0 : Math.PI, fasciaMat)
    // Service counter ledge
    b.block(0, 0.9, faceZ - s * 0.02, L - 0.24, 0.075, 0.22, counterColor, steel)
    // Lower kickplate
    b.block(0, 0.44, faceZ - s * 0.03, L - 0.14, 0.86, 0.06, isHeart ? 0x2c363e : 0x35271d, solid)
    // Warm under-canopy glow strip
    b.block(0, bodyH - 0.04, faceZ - s * 0.03, L - 0.4, 0.04, 0.07, warm, glow)
    // Product display showcase wall + clear glass
    b.wall(0, 1.56, faceZ - s * 0.03, L - 0.72, 1.12, s > 0 ? 0 : Math.PI, shelfMat)
    b.block(0, 1.56, faceZ - s * 0.006, L - 0.66, 1.18, 0.018, 0xdff2fa, glass)
  }
  // End trim pilasters
  for (const sx of [-1, 1]) {
    b.block(sx * (L / 2 - 0.05), bodyH / 2, 0, 0.1, bodyH, D - 0.06, charcoal, steel)
  }
}

function drawVendingBank(b: Bay, v: VendingBankSpec) {
  b.origin = { x: v.x, z: v.z, yaw: v.yaw }
  const faceMat = curicoFace(0.82, 1.72)
  // Twin CURICO beverage machines side-by-side (-0.72, +0.20) + 3-bin recycling station (+0.96)
  for (const ux of [-0.72, 0.18]) {
    b.block(ux, 0.94, 0, 0.84, 1.88, 0.78, 0xeaecee, steel)
    b.block(ux, 1.9, 0, 0.86, 0.05, 0.8, 0x0072bc, steel)
    b.block(ux, 0.05, 0, 0.82, 0.1, 0.76, charcoal, steel)
    for (const s of [-1, 1]) {
      b.wall(ux, 0.96, s * 0.4, 0.82, 1.72, s > 0 ? 0 : Math.PI, faceMat)
    }
  }
  // 3-compartment station recycling bin unit (PET / Cans / Burnables)
  const rx = 0.95
  b.block(rx, 0.47, 0, 0.56, 0.94, 0.72, 0x5c666d, steel)
  b.block(rx, 0.96, 0, 0.58, 0.08, 0.74, 0x2f373d, steel)
  const binColors = [0x1c7ed6, 0xe03131, 0xf08c00]
  for (const [i, col] of binColors.entries()) {
    const bz = (i - 1) * 0.21
    b.block(rx, 0.99, bz, 0.44, 0.04, 0.15, col)
  }
  // Subtle overhead sign bar linking the twin machines
  b.block(-0.27, 1.92, 0, 1.74, 0.04, 0.12, JR.frame, steel)
}

export function platformAmenities(b: Bay, p: Platform) {
  for (const w of platformWaitingRooms) {
    if (w.platform === p.number) drawWaitingRoom(b, w)
  }
  for (const k of platformKiosks) {
    if (k.platform === p.number) drawPlatformKiosk(b, k)
  }
  for (const v of platformVendingBanks) {
    if (v.platform === p.number) drawVendingBank(b, v)
  }
}
