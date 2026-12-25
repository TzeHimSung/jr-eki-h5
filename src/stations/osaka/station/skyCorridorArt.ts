import * as T from 'three'
import { Batch, canvas, dark, glass, glow, label, steel, steelGray, warm } from '../../../core/art.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import { rampPoint, type Point, type Pos, type Ramp } from '../../../core/world.ts'
import {
  carillonStair,
  eastCoinLockers,
  eastRestrooms,
  oscInfoDesk,
  westCorridorLift,
  westRestrooms,
  westStair,
} from './skyCorridorLayout.ts'
import { skyCorridorAmenities } from './concourseFacilityLayout.ts'
import { drawPictogram, signMaterial, umedaFaceMaterial, umedaHangingSign } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const limestone = 0xdad5ca
const warmStone = 0xcac2b4
const bronze = 0x3b3532
const silver = 0xc5cbce
const amberLed = 0xffb85c

const stoneMat = new T.MeshStandardMaterial({
  roughness: 0.66,
  metalness: 0.06,
  emissive: 0x39342d,
  emissiveIntensity: 0.24,
})
const liftDoorMat = new T.MeshStandardMaterial({
  color: 0xc2c6c7,
  roughness: 0.28,
  metalness: 0.72,
  emissive: 0x26292c,
  emissiveIntensity: 0.2,
})
const disc = new T.CylinderGeometry(0.5, 0.5, 1, 14)

// Carillon Plaza rounded southeast landing bow vertices (matching carillonLayout.ts)
const carillonBow: Point[] = [
  [143.84, -64.2],
  [145.1, -62.5],
  [145.8, -60.6],
  [145.8, -58.6],
  [145.1, -56.9],
  [143.7, -56.0],
]

// Exclude generic steel footbridge panels along the curved southeast bow where
// this module renders the open-air clear glass balustrade from Pixta 86646598/99.
export function onCarillonBow(x: number, z: number) {
  return x >= 143.3 && x <= 146.2 && z >= -64.4 && z <= -55.7
}

function glassBarrier(b: Batch, y: number, x0: number, z0: number, x1: number, z1: number, height = 1.54, fascia = true) {
  const dx = x1 - x0
  const dz = z1 - z0
  const len = Math.hypot(dx, dz)
  if (len < 0.08) return
  const yaw = Math.atan2(-dz, dx)
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  if (fascia) {
    b.block(cx, y - 0.29, cz, len + 0.02, 0.58, 0.24, 0x5c666e, steel, yaw)
    b.block(cx, y - 0.08, cz, len + 0.02, 0.14, 0.28, 0xdedad0, stoneMat, yaw)
    b.block(cx, y - 0.36, cz, len, 0.042, 0.29, warm, glow, yaw)
  }
  b.block(cx, y + 0.075, cz, len + 0.01, 0.15, 0.12, 0x5d6469, steel, yaw)
  b.block(cx, y + 0.15 + (height - 0.2) / 2, cz, len - 0.02, height - 0.2, 0.048, 0x8eb4c2, glass, yaw)
  b.block(cx, y + height - 0.025, cz, len + 0.03, 0.055, 0.086, silver, steel, yaw)
  if (height > 1.3) {
    b.block(cx, y + 0.94, cz, len + 0.01, 0.038, 0.072, silver, steel, yaw)
  }
  const bays = Math.max(1, Math.round(len / 1.85))
  for (let i = 0; i <= bays; i++) {
    const t = i / bays
    const px = x0 + dx * t
    const pz = z0 + dz * t
    b.block(px, y + height / 2, pz, 0.064, height + 0.02, 0.076, 0x9aa3a8, steel, yaw)
  }
}

function tactilePath(b: Batch, y: number, pts: Point[]) {
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1]
    const [x1, z1] = pts[i]
    const len = Math.hypot(x1 - x0, z1 - z0)
    if (len < 0.05) continue
    const yaw = Math.atan2(x1 - x0, z1 - z0)
    b.block((x0 + x1) / 2, y + 0.014, (z0 + z1) / 2, 0.31, 0.016, len + 0.24, 0xe4b331, undefined, yaw)
  }
}

function dressOpenStair(b: Batch, r: Ramp, warmAmber: boolean) {
  const h = r.to.y - r.from.y
  const l = r.length
  const w = r.w
  const span = Math.hypot(h, l)
  const slope = Math.atan2(h, l)
  const yaw = Math.atan2(r.dx, r.dz)
  const at = (u: number, yOff: number, v: number, W: number, H: number, D: number, col: number, mat: T.Material = steel, pitched = false) => {
    const p = rampPoint(r, v, u)
    b.block(p.x, p.y + yOff, p.z, W, H, D, col, mat, yaw, pitched ? -slope : 0)
  }
  // Outer clear-glass infill panels & brushed stainless fascia stringers (Pixta 86646598/99).
  for (const s of sides) {
    at(s * w, 0.54, l / 2, 0.044, 0.86, span - 0.04, 0x97bbc8, glass, true)
    at(s * (w + 0.03), -0.18, l / 2, 0.085, 0.42, span + 0.14, 0x626b72, steel, true)
    at(s * (w + 0.05), -0.34, l / 2, 0.04, 0.06, span + 0.12, warmAmber ? amberLed : 0xffe6b8, glow, true)
  }
  // Clean painted underside soffit panel beneath the open-air flight.
  at(0, -0.49, l / 2, 2 * w + 0.06, 0.06, span + 0.1, 0xc9c6bc, stoneMat, true)
  // Central stainless-steel handrail divider with warm amber LED under-lighting
  // (kept cleanly within [0.12, l-0.12] so both stair landings stay clear).
  at(0, 0.96, l / 2, 0.066, 0.056, span - 0.18, silver, steel, true)
  at(0, 0.905, l / 2, 0.044, 0.036, span - 0.24, warmAmber ? amberLed : 0xffdf9e, glow, true)
  const posts = Math.max(5, Math.round(l / 1.55))
  for (let i = 0; i <= posts; i++) {
    const v = 0.12 + ((l - 0.24) * i) / posts
    at(0, 0.48, v, 0.046, 0.96, 0.046, silver, steel, false)
  }
}

function pedestalSign(
  b: Batch,
  x: number,
  y: number,
  z: number,
  yaw: number,
  front: Parameters<typeof umedaFaceMaterial>[0],
  back: Parameters<typeof umedaFaceMaterial>[0],
  name: string,
) {
  const w = 2.45
  const h = 0.68
  b.block(x, y + 1.48, z, 0.08, 2.96, 0.08, bronze, steel, yaw)
  b.block(x, y + 0.05, z, 0.34, 0.1, 0.34, 0x4b4642, steel, yaw)
  b.block(x, y + 2.62, z, w + 0.08, h + 0.08, 0.12, bronze, steel, yaw)
  const dx = Math.sin(yaw) * 0.066
  const dz = Math.cos(yaw) * 0.066
  b.wall(x + dx, y + 2.62, z + dz, w, h, yaw, umedaFaceMaterial(front, w, h, 'osc', name + ' front'))
  b.wall(x - dx, y + 2.62, z - dz, w, h, yaw + pi, umedaFaceMaterial(back, w, h, 'osc', name + ' back'))
}

function restroomPortico(b: Batch, x0: number, x1: number, zWall: number, y: number, name: string) {
  const w = x1 - x0
  const cx = (x0 + x1) / 2
  const frontZ = zWall + 0.64
  b.block(cx, y + 1.72, zWall + 0.3, w, 3.44, 0.58, 0x4a433d, stoneMat)
  // Warm vertical timber slat facade (recessed exterior portico, no private interior).
  const slats = Math.round(w / 0.24)
  for (let i = 0; i < slats; i++) {
    const sx = x0 + 0.12 + ((w - 0.24) * i) / (slats - 1)
    b.block(sx, y + 1.56, frontZ - 0.03, 0.075, 2.96, 0.05, i % 2 ? 0x8e6b4f : 0x7a593f)
  }
  b.block(cx, y + 3.18, frontZ, w + 0.08, 0.44, 0.12, bronze, steel)
  b.block(cx, y + 2.94, frontZ + 0.02, w - 0.2, 0.04, 0.05, warm, glow)
  const signW = Math.min(4.6, w - 1.2)
  const signH = 0.56
  const map = canvas(920, 112, (c) => {
    c.fillStyle = '#252120'
    c.fillRect(0, 0, 920, 112)
    c.fillStyle = '#d4b886'
    c.fillRect(0, 0, 920, 4)
    c.fillRect(0, 108, 920, 4)
    drawPictogram(c, 84, 56, 62, 'restroom', '#ffffff', '#252120')
    drawPictogram(c, 168, 56, 62, 'restroomMulti', '#86d4ff', '#252120')
    label(c, 'お手洗い', 238, 44, 38, '#fffaf0', 720, 'left')
    label(c, 'Restrooms · 多機能トイレ', 238, 84, 22, '#dcd2c2', 520, 'left')
  })
  const mat = new T.MeshBasicMaterial({ map, toneMapped: false, name })
  b.wall(cx, y + 2.52, frontZ + 0.05, signW, signH, 0, mat)
}

function coinLockerBank(b: Batch) {
  const { x0, x1, z0, z1, y, height } = eastCoinLockers
  const w = x1 - x0
  const d = z1 - z0
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  b.block(cx, y + height / 2, cz, w, height, d - 0.08, 0x35393e, steel)
  b.block(cx, y + height + 0.14, cz + 0.04, w + 0.08, 0.28, d, bronze, steel)
  b.block(cx, y + height - 0.02, z1 + 0.02, w - 0.16, 0.04, 0.04, warm, glow)
  const frontMat = new T.MeshBasicMaterial({
    toneMapped: false,
    name: '3F East coin lockers',
    map: canvas(1024, 256, (c) => {
      c.fillStyle = '#2a2f35'
      c.fillRect(0, 0, 1024, 256)
      for (let col = 0; col < 10; col++) {
        const x = 14 + col * 100
        if (col === 4) {
          // Central touch payment kiosk
          c.fillStyle = '#1a2430'
          c.fillRect(x + 4, 18, 88, 222)
          c.fillStyle = '#5ac8fa'
          c.fillRect(x + 14, 42, 68, 56)
          label(c, 'IC / 現金', x + 48, 70, 15, '#0c1a24', 760, 'center')
          c.fillStyle = '#e4ebf0'
          c.fillRect(x + 24, 118, 48, 12)
          c.fillStyle = '#ffd166'
          c.fillRect(x + 24, 146, 48, 26)
          continue
        }
        const rows = col < 4 ? 4 : col < 7 ? 3 : 2
        const rh = 216 / rows
        for (let r = 0; r < rows; r++) {
          c.fillStyle = col % 2 ? '#cfd5da' : '#bcc4cb'
          c.fillRect(x + 3, 20 + r * rh, 90, rh - 5)
          c.fillStyle = '#3a424a'
          c.fillRect(x + 70, 28 + r * rh, 14, 18)
          c.fillStyle = (col + r) % 3 === 0 ? '#ff6b57' : '#4ce08a'
          c.fillRect(x + 74, 33 + r * rh, 6, 6)
        }
      }
    }),
  })
  b.wall(cx, y + height * 0.48, z1 + 0.01, w - 0.12, height - 0.14, 0, frontMat)
  b.wall(
    cx,
    y + height + 0.14,
    z1 + 0.06,
    4.6,
    0.26,
    0,
    umedaFaceMaterial(
      { jp: 'コインロッカー', en: 'Coin Lockers', icons: ['locker'], align: 'center' },
      4.6,
      0.26,
      'osc',
      '3F East lockers sign',
    ),
  )
}

function soffitOverhang(b: Batch, x0: number, x1: number, z0: number, z1: number, y = 17.56) {
  const w = x1 - x0
  const d = z1 - z0
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  b.block(cx, y, cz, w, 0.16, d, 0xddd8ce, stoneMat)
  b.block(cx, y - 0.08, z1, w, 0.14, 0.16, bronze, steel)
  const count = Math.max(2, Math.round(w / 4.6))
  for (let i = 0; i < count; i++) {
    const lx = x0 + ((i + 0.5) * w) / count
    for (const lz of d > 4.2 ? [z0 + d * 0.28, z0 + d * 0.72] : [cz]) {
      b.block(lx, y - 0.09, lz, 0.24, 0.03, 0.24, 0x4b4642, steel, 0, 0, 0, disc)
      b.block(lx, y - 0.105, lz, 0.17, 0.018, 0.17, 0xfff3d8, glow, 0, 0, 0, disc)
    }
  }
}

function northFacadeWall(
  b: Batch,
  x0: number,
  x1: number,
  z: number,
  topY = 17.56,
  wing?: 'lucua' | 'lucua1100',
  skipRanges?: readonly (readonly [number, number])[],
  openPortals?: readonly (readonly [number, number])[],
) {
  const w = x1 - x0
  if (w < 0.2) return
  const cx = (x0 + x1) / 2
  const upperH = Math.max(1.2, topY - 14.66)
  // Split lower dado & limestone wall (y ∈ [12.0, 14.65]) around walk-through 3F
  // portal openings into LUCUA / LUCUA 1100 3F while preserving the continuous upper fascia.
  const activeCuts = (openPortals ?? [])
    .filter(([p0, p1]) => p1 > x0 + 0.05 && p0 < x1 - 0.05)
    .map(([p0, p1]) => [Math.max(x0, p0), Math.min(x1, p1)] as const)
    .sort((a, c) => a[0] - c[0])
  const lowerSegs: [number, number][] = []
  let cursor = x0
  for (const [p0, p1] of activeCuts) {
    if (p0 > cursor + 0.04) lowerSegs.push([cursor, p0])
    cursor = Math.max(cursor, p1)
  }
  if (cursor < x1 - 0.04) lowerSegs.push([cursor, x1])
  for (const [s0, s1] of lowerSegs) {
    const sw = s1 - s0
    const sx = (s0 + s1) / 2
    b.block(sx, 12.18, z - 0.06, sw, 0.36, 0.14, bronze, steel)
    b.block(sx, 13.5, z - 0.08, sw, 2.3, 0.12, limestone, stoneMat)
  }
  b.block(cx, 14.65 + upperH / 2, z - 0.08, w, upperH, 0.12, warmStone, stoneMat)
  b.block(cx, topY - 0.22, z - 0.04, w - 0.2, 0.05, 0.08, 0xffeed2, glow)
  const bays = Math.max(1, Math.round(w / 5.4))
  const bayW = w / bays
  for (let i = 0; i <= bays; i++) {
    const px = x0 + bayW * i
    const hitsCut = activeCuts.some(([p0, p1]) => px > p0 - 0.12 && px < p1 + 0.12)
    if (hitsCut) {
      b.block(px, 14.65 + upperH / 2, z - 0.02, 0.34, upperH, 0.18, 0xe2ddd2, stoneMat)
    } else {
      b.block(px, 12 + (topY - 12) / 2, z - 0.02, 0.34, topY - 12, 0.18, 0xe2ddd2, stoneMat)
    }
  }
  const skipped = (bx: number, halfSpan: number) =>
    !!skipRanges?.some(([s0, s1]) => bx + halfSpan > s0 - 0.45 && bx - halfSpan < s1 + 0.45)

  const paintOpenPortal = (p0: number, p1: number, mat: T.MeshBasicMaterial) => {
    const pw = p1 - p0
    const px = (p0 + p1) / 2
    // Crisp bronze portal jambs, warm overhead lintel, threshold strip & recessed glass side-leaves
    for (const jx of [p0 + 0.07, p1 - 0.07]) {
      b.block(jx, 13.32, z - 0.04, 0.14, 2.64, 0.22, bronze, steel)
    }
    b.block(px, 14.62, z - 0.04, pw + 0.12, 0.12, 0.24, bronze, steel)
    b.block(px, 14.54, z - 0.02, pw - 0.28, 0.036, 0.08, 0xffefd2, glow)
    b.block(px, 12.008, z - 0.04, pw - 0.24, 0.014, 0.34, 0x45494e, steel)
    const signW = Math.min(3.4, pw - 0.12)
    b.block(px, 15.05, z + 0.02, signW + 0.16, 0.48, 0.06, 0x191a1d, steel)
    b.wall(px, 15.05, z + 0.056, signW, 0.42, 0, mat)
  }

  if (!wing) {
    const elbowPortalMat =
      activeCuts.length > 0
        ? umedaFaceMaterial(
            { jp: 'ルクア 3F 入口', en: 'LUCUA 3F Entrance', align: 'center' },
            3.2,
            0.42,
            'lucua',
            '3F LUCUA elbow sky corridor entrance',
          )
        : null
    if (elbowPortalMat) {
      for (const [p0, p1] of activeCuts) paintOpenPortal(p0, p1, elbowPortalMat)
    }
    // Enrich blank curtain-wall segments with dark-framed architectural glass bays,
    // slim silver mullions, warm transom glow, and OSC gallery showcase frames.
    const galleryMat = signMaterial(
      'sky-corridor-osc-showcase',
      1.72,
      1.18,
      (c, cw, ch) => {
        const g = c.createLinearGradient(0, 0, cw, ch)
        g.addColorStop(0, '#272426')
        g.addColorStop(1, '#3b3430')
        c.fillStyle = g
        c.fillRect(0, 0, cw, ch)
        c.strokeStyle = '#d6b87c'
        c.lineWidth = 4
        c.strokeRect(10, 10, cw - 20, ch - 20)
        c.beginPath()
        c.arc(cw * 0.5, ch * 0.32, ch * 0.14, 0, pi * 2)
        c.fillStyle = '#f4d13b'
        c.fill()
        c.lineWidth = 5
        c.strokeStyle = '#fff9eb'
        c.stroke()
        label(c, 'OSAKA STATION CITY', cw * 0.5, ch * 0.62, ch * 0.14, '#fffaf0', 760, 'center', cw * 0.86)
        label(c, 'NORTH GATE BLDG. · 3F SKY CORRIDOR', cw * 0.5, ch * 0.8, ch * 0.085, '#dfd4c0', 540, 'center', cw * 0.86)
      },
      { pxPerMeter: 220, lit: true, name: '3F Sky Corridor gallery panel', theme: 'osc', role: 'showcase' },
    )
    for (let i = 0; i < bays; i++) {
      const bx = x0 + (i + 0.5) * bayW
      if (skipped(bx, bayW * 0.48)) continue
      if (activeCuts.some(([p0, p1]) => bx + bayW * 0.48 > p0 - 0.1 && bx - bayW * 0.48 < p1 + 0.1)) continue
      const winW = Math.max(1.8, bayW - 0.72)
      const frameH = Math.min(3.55, topY - 12.62)
      const frameCy = 12.42 + frameH / 2
      b.block(bx, frameCy, z - 0.004, winW, frameH, 0.06, bronze, steel)
      b.block(bx, frameCy, z + 0.022, winW - 0.2, frameH - 0.22, 0.018, i % 2 === 0 ? 0x3b444c : 0x4b443e, stoneMat)
      b.block(bx, frameCy, z + 0.036, winW - 0.18, frameH - 0.18, 0.016, 0x8bb2c0, glass)
      // Intermediate vertical mullions & transom bar
      const subs = Math.max(2, Math.round(winW / 1.45))
      for (let m = 1; m < subs; m++) {
        b.block(bx - winW / 2 + (winW * m) / subs, frameCy, z + 0.044, 0.052, frameH - 0.08, 0.048, silver, steel)
      }
      b.block(bx, 12.42 + frameH * 0.68, z + 0.044, winW - 0.08, 0.06, 0.048, silver, steel)
      b.block(bx, 12.42 + frameH - 0.18, z + 0.03, winW - 0.24, 0.038, 0.03, 0xffebc5, glow)
      if (winW >= 2.2 && i % 2 === 0) {
        b.block(bx, 13.78, z + 0.052, 1.82, 1.26, 0.04, 0x262425, steel)
        b.wall(bx, 13.78, z + 0.078, 1.72, 1.18, 0, galleryMat)
      }
    }
    return
  }
  const portalMat = umedaFaceMaterial(
    {
      jp: wing === 'lucua' ? 'ルクア 3F 入口' : 'ルクア イーレ 3F 入口',
      en: wing === 'lucua' ? 'LUCUA 3F Entrance' : 'LUCUA 1100 3F Entrance',
      align: 'center',
    },
    3.4,
    0.42,
    'lucua',
    `3F ${wing} sky corridor entrance`,
  )
  for (const [p0, p1] of activeCuts) paintOpenPortal(p0, p1, portalMat)
  const midBay = Math.floor(bays / 2)
  for (let i = 0; i < bays; i++) {
    const bx = x0 + (i + 0.5) * bayW
    if (skipped(bx, bayW * 0.5)) continue
    if (activeCuts.some(([p0, p1]) => bx + bayW * 0.45 > p0 && bx - bayW * 0.45 < p1)) continue
    const winW = Math.max(2.6, bayW - 0.85)
    const isPortal = i === midBay || (bays >= 10 && (i === 2 || i === bays - 3))
    if (isPortal) {
      // Fallback framed doorway when no explicit openPortals override was supplied
      paintOpenPortal(bx - 1.6, bx + 1.6, portalMat)
    } else if (i % 2 === 0) {
      // Illuminated 3F retail display showcase window
      b.block(bx, 13.52, z - 0.005, winW, 2.16, 0.05, 0x3b3632, steel)
      b.block(bx, 13.52, z + 0.024, winW - 0.22, 1.94, 0.02, i % 4 === 0 ? 0xf3e2c6 : 0xe5decb, glow)
      b.block(bx, 13.52, z + 0.04, winW - 0.18, 1.98, 0.016, 0x9ac0ce, glass)
      for (const h of [12.95, 13.55]) {
        b.block(bx, h, z + 0.032, winW - 0.34, 0.045, 0.024, 0x6c5e50)
      }
      for (const s of sides) {
        b.block(bx + s * (winW * 0.26), 13.52, z + 0.048, 0.04, 2.02, 0.03, bronze, steel)
      }
    } else {
      // Architectural glass mullion bay separating retail showcases
      b.block(bx, 13.78, z - 0.004, winW, 2.86, 0.05, bronze, steel)
      b.block(bx, 13.78, z + 0.026, winW - 0.18, 2.68, 0.018, 0x3a434a, stoneMat)
      b.block(bx, 13.78, z + 0.038, winW - 0.16, 2.7, 0.014, 0x8bb0be, glass)
      for (const s of [-0.25, 0, 0.25]) {
        b.block(bx + s * winW, 13.78, z + 0.048, 0.044, 2.74, 0.04, silver, steel)
      }
      b.block(bx, 14.32, z + 0.048, winW - 0.08, 0.05, 0.04, silver, steel)
    }
  }
}

function oscInfoCounterArt(b: Batch) {
  const cx = (oscInfoDesk.x0 + oscInfoDesk.x1) / 2
  const cz = (oscInfoDesk.z0 + oscInfoDesk.z1) / 2
  const w = oscInfoDesk.x1 - oscInfoDesk.x0 // 4.4 m
  const d = oscInfoDesk.z1 - oscInfoDesk.z0 // 1.6 m
  const y = oscInfoDesk.y
  const halfW = w / 2
  const halfD = d / 2

  // Authentic Osaka Station City 3F Glass Information Counter (3f_ns_bridge_osc_info_counter_10.webp):
  // sleek white counter base, dark kick plinth, glass enclosure framing, glowing white fascia with
  // matte-black roof cap, 3 rear blue LCD displays, desktop brochures, and Prayer Room / AED / Wi-Fi signage.
  b.block(cx, y + 0.08, cz, w - 0.02, 0.16, d - 0.02, 0x25282e, steel)
  b.block(cx, y + 0.56, cz, w - 0.08, 0.84, d - 0.08, 0xf3f2ed, stoneMat)
  b.block(cx, y + 1.02, cz, w + 0.04, 0.08, d + 0.04, 0xebe8e0, stoneMat)
  b.block(cx, y + 0.94, cz + halfD - 0.01, w - 0.18, 0.036, 0.04, 0xfff3d8, glow)
  // Dark service desk inset recess behind front glass counter
  b.block(cx, y + 1.54, cz - halfD + 0.1, w - 0.14, 1.08, 0.14, 0x2a2d33, steel)

  // Slim silver corner & transom glazing frame around the booth
  for (const sx of sides) {
    for (const sz of sides) {
      b.block(cx + sx * (halfW - 0.06), y + 1.58, cz + sz * (halfD - 0.06), 0.07, 1.12, 0.07, silver, steel)
    }
    b.block(cx + sx * (halfW - 0.05), y + 1.56, cz, 0.032, 1.04, d - 0.18, 0x9ec2cf, glass)
    // Flanking glass wind-wings on the front counter corners (open central counter window)
    b.block(cx + sx * (halfW - 0.52), y + 1.56, cz + halfD - 0.04, 0.86, 1.04, 0.032, 0xa8cad6, glass)
    b.block(cx + sx * (halfW - 0.96), y + 1.58, cz + halfD - 0.05, 0.05, 1.08, 0.06, silver, steel)
  }

  // 3 iconic rear blue LCD monitors mounted on the back wall inside the counter
  const lcdSpecs = [
    ['OSAKA STATION CITY', 'フロア・施設案内', 'Floor & Facility Guide'],
    ['周辺交通・乗換案内', 'JR · 阪急 · 阪神 · Metro', 'Transit & Transfer Info'],
    ['祈祷室・多言語案内', 'Prayer Room · Free Wi-Fi', 'Multilingual Support'],
  ] as const
  for (let i = 0; i < 3; i++) {
    const mx = cx + (i - 1) * 1.12
    const [top, mid, bot] = lcdSpecs[i]
    const lcdMat = signMaterial(
      `osc-info-3f-lcd-${i}`,
      0.86,
      0.52,
      (c, cw, ch) => {
        const g = c.createLinearGradient(0, 0, 0, ch)
        g.addColorStop(0, '#0f4c85')
        g.addColorStop(0.55, '#1969b2')
        g.addColorStop(1, '#123d6b')
        c.fillStyle = g
        c.fillRect(0, 0, cw, ch)
        c.fillStyle = '#6ec6ff'
        c.fillRect(0, 0, cw, 10)
        label(c, top, cw * 0.5, ch * 0.28, ch * 0.18, '#ffffff', 760, 'center', cw * 0.9)
        label(c, mid, cw * 0.5, ch * 0.56, ch * 0.17, '#ffe79e', 700, 'center', cw * 0.9)
        label(c, bot, cw * 0.5, ch * 0.82, ch * 0.13, '#d9efff', 540, 'center', cw * 0.9)
      },
      { pxPerMeter: 360, lit: true, name: `OSC Info 3F LCD ${i + 1}`, theme: 'osc', role: 'info-screen' },
    )
    b.block(mx, y + 1.62, cz - halfD + 0.19, 0.92, 0.58, 0.05, 0x16191f, steel)
    b.wall(mx, y + 1.62, cz - halfD + 0.225, 0.86, 0.52, 0, lcdMat)
  }

  // Glowing white architectural canopy fascia + matte-black cap (y=14.12..14.66)
  const fasciaW = w + 0.16
  const fasciaD = d + 0.16
  const fasciaY = y + 2.34
  const fasciaH = 0.42
  b.block(cx, fasciaY, cz, fasciaW, fasciaH, fasciaD, 0xfaf8f2, glow)
  b.block(cx, fasciaY + fasciaH / 2 + 0.055, cz, fasciaW + 0.08, 0.11, fasciaD + 0.08, 0x1e2024, steel)
  b.block(cx, fasciaY - fasciaH / 2 - 0.025, cz, fasciaW + 0.04, 0.05, fasciaD + 0.04, 0x262930, steel)

  const fasciaFront = signMaterial(
    'osc-info-3f-fascia-front',
    fasciaW - 0.06,
    fasciaH - 0.04,
    (c, cw, ch) => {
      c.fillStyle = '#fbfaf5'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#e5e0d4'
      c.fillRect(0, ch - 5, cw, 5)
      // Yellow-ring Osaka Station City emblem on the left
      const r = ch * 0.28
      c.beginPath()
      c.arc(cw * 0.075, ch * 0.5, r, 0, pi * 2)
      c.fillStyle = '#ffd52b'
      c.fill()
      c.lineWidth = Math.max(3, ch * 0.065)
      c.strokeStyle = '#252930'
      c.stroke()
      label(c, 'OSAKA STATION CITY', cw * 0.125, ch * 0.52, ch * 0.34, '#24272d', 740, 'left', cw * 0.38)
      // Vertical divider + "? 案内所 / Information"
      c.fillStyle = '#c5beb0'
      c.fillRect(cw * 0.54, ch * 0.18, 3, ch * 0.64)
      drawPictogram(c, cw * 0.59, ch * 0.5, ch * 0.66, 'info', '#1d2229', '#fbfaf5')
      label(c, '案内所', cw * 0.645, ch * 0.42, ch * 0.46, '#1a1e24', 820, 'left', cw * 0.18)
      label(c, 'Information', cw * 0.645, ch * 0.8, ch * 0.22, '#4a4e56', 600, 'left', cw * 0.24)
      label(c, '3F', cw * 0.94, ch * 0.52, ch * 0.4, '#1b3564', 820, 'center')
    },
    { pxPerMeter: 320, lit: true, name: 'OSC Info 3F fascia', theme: 'oscLight', role: 'fascia' },
  )
  const fasciaSide = signMaterial(
    'osc-info-3f-fascia-side',
    fasciaD - 0.06,
    fasciaH - 0.04,
    (c, cw, ch) => {
      c.fillStyle = '#fbfaf5'
      c.fillRect(0, 0, cw, ch)
      drawPictogram(c, cw * 0.24, ch * 0.5, ch * 0.66, 'info', '#1d2229', '#fbfaf5')
      label(c, '案内所', cw * 0.42, ch * 0.42, ch * 0.44, '#1a1e24', 800, 'left', cw * 0.52)
      label(c, 'Info', cw * 0.42, ch * 0.8, ch * 0.24, '#4a4e56', 600, 'left', cw * 0.52)
    },
    { pxPerMeter: 320, lit: true, name: 'OSC Info 3F side fascia', theme: 'oscLight', role: 'fascia' },
  )
  b.wall(cx, fasciaY, cz + fasciaD / 2 + 0.02, fasciaW - 0.06, fasciaH - 0.04, 0, fasciaFront)
  b.wall(cx, fasciaY, cz - fasciaD / 2 - 0.02, fasciaW - 0.06, fasciaH - 0.04, pi, fasciaFront)
  b.wall(cx + fasciaW / 2 + 0.02, fasciaY, cz, fasciaD - 0.06, fasciaH - 0.04, pi / 2, fasciaSide)
  b.wall(cx - fasciaW / 2 - 0.02, fasciaY, cz, fasciaD - 0.06, fasciaH - 0.04, -pi / 2, fasciaSide)

  // Prayer Room Reception, AED & Free Wi-Fi service plaque on the east counter flank
  const serviceMat = signMaterial(
    'osc-info-3f-services',
    0.96,
    0.76,
    (c, cw, ch) => {
      c.fillStyle = '#1e2228'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#d6b87c'
      c.fillRect(0, 0, cw, 8)
      label(c, 'ご案内サービス / Services', cw * 0.5, ch * 0.16, ch * 0.11, '#f4e8ce', 720, 'center', cw * 0.9)
      const items = [
        ['祈祷室受付', 'Prayer Room Reception', '#4aa89a'],
        ['AED 設置場所', 'Automated External Defibrillator', '#d83832'],
        ['Free Wi-Fi / 充電', 'OSC Free Wi-Fi · Guide Maps', '#3588d8'],
      ] as const
      for (let i = 0; i < items.length; i++) {
        const ry = ch * (0.34 + i * 0.24)
        c.fillStyle = items[i][2]
        c.fillRect(16, ry - ch * 0.07, 14, ch * 0.14)
        label(c, items[i][0], 44, ry - ch * 0.02, ch * 0.11, '#ffffff', 740, 'left', cw - 56)
        label(c, items[i][1], 44, ry + ch * 0.08, ch * 0.075, '#cfd5de', 520, 'left', cw - 56)
      }
    },
    { pxPerMeter: 360, lit: true, name: 'OSC Info 3F services plaque', theme: 'osc', role: 'directory' },
  )
  b.block(cx + halfW + 0.015, y + 0.62, cz, 0.03, 0.82, 1.02, 0x262930, steel)
  b.wall(cx + halfW + 0.04, y + 0.62, cz, 0.96, 0.76, pi / 2, serviceMat)

  // Countertop brochure racks & guest guidance tablets
  for (const s of sides) {
    const rx = cx + s * (halfW - 0.54)
    b.block(rx, y + 1.18, cz + halfD - 0.24, 0.52, 0.26, 0.2, bronze, steel)
    for (let k = -1; k <= 1; k++) {
      b.block(rx + k * 0.14, y + 1.24, cz + halfD - 0.2, 0.11, 0.22, 0.04, k === 0 ? 0xf6eedf : 0xdde9f2)
    }
    // Tilted counter information tablet
    const tx = cx + s * 0.62
    b.block(tx, y + 1.13, cz + halfD - 0.28, 0.34, 0.18, 0.06, 0x22252b, steel, 0, -0.45)
    b.block(tx, y + 1.14, cz + halfD - 0.25, 0.29, 0.14, 0.02, 0x9cd8ff, glow, 0, -0.45)
  }
}

function skyCorridorFurniture(b: Batch) {
  for (const item of skyCorridorAmenities) {
    const benchW = item.hasPlanter ? item.w - 0.96 : item.w
    const benchX = item.hasPlanter ? item.x - 0.48 : item.x
    // Architectural slatted cedar bench with dark charcoal steel legs & armrests
    b.block(benchX, item.y + 0.43, item.z, benchW, 0.075, 0.56, 0x9e744e)
    b.block(benchX, item.y + 0.72, item.z - 0.24, benchW, 0.36, 0.065, 0x916744)
    for (const dx of [-benchW * 0.4, 0, benchW * 0.4]) {
      b.block(benchX + dx, item.y + 0.22, item.z, 0.07, 0.42, 0.52, 0x2f343a, steel)
    }
    for (const s of sides) {
      b.block(benchX + s * (benchW / 2 - 0.04), item.y + 0.56, item.z, 0.055, 0.045, 0.52, silver, steel)
    }
    if (item.hasPlanter) {
      const px = item.x + item.w / 2 - 0.44
      b.block(px, item.y + 0.34, item.z, 0.76, 0.68, 0.72, 0x5c5249, stoneMat)
      b.block(px, item.y + 0.69, item.z, 0.8, 0.05, 0.76, 0xd8d2c6, stoneMat)
      b.block(px, item.y + 0.67, item.z, 0.64, 0.04, 0.6, 0x352b22)
      // Sculptural evergreen foliage crown (clean low-poly botanical cluster)
      b.dot(px, item.y + 0.96, item.z, 0.56, 0.42, 0.52, 0x3a633b)
      b.dot(px - 0.14, item.y + 1.12, item.z + 0.08, 0.38, 0.34, 0.36, 0x4b7a49)
      b.dot(px + 0.14, item.y + 1.08, item.z - 0.08, 0.36, 0.32, 0.34, 0x2f5332)
    }
  }

  // East Sky Deck panoramic railway overlook plaque along south glass rail (x=129.4, z=-49.72)
  const deckPlaque = signMaterial(
    'east-sky-deck-overlook-plaque',
    1.64,
    0.42,
    (c, cw, ch) => {
      c.fillStyle = '#20242a'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#d6b87c'
      c.fillRect(0, 0, cw, 6)
      label(c, '大阪駅 大屋根・1–11番線 展望デッキ', cw * 0.5, ch * 0.36, ch * 0.28, '#fffaf0', 760, 'center', cw * 0.92)
      label(c, 'Great Roof & JR Tracks 1–11 Panoramic Overlook', cw * 0.5, ch * 0.74, ch * 0.19, '#d6dde6', 540, 'center', cw * 0.92)
    },
    { pxPerMeter: 360, lit: true, name: 'East Sky Deck overlook plaque', theme: 'osc', role: 'plaque' },
  )
  b.block(129.4, 13.08, -49.72, 1.72, 0.48, 0.06, bronze, steel)
  b.wall(129.4, 13.08, -49.76, 1.64, 0.42, pi, deckPlaque)
}

export function skyCorridorArt(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'North Gate 3F Sky Corridor'
  scene.add(root)
  const b = new Batch(root)

  // 1. East Carillon Staircase (#66) & curved 2F glass-balustrade landing bow.
  dressOpenStair(b, carillonStair, true)
  for (let i = 1; i < carillonBow.length; i++) {
    const [x0, z0] = carillonBow[i - 1]
    const [x1, z1] = carillonBow[i]
    glassBarrier(b, 6, x0, z0, x1, z1, 1.12, false)
  }
  pedestalSign(
    b,
    144.8,
    6,
    -62.8,
    2.52,
    { jp: '3F 連絡橋口・ノースゲートビル 3F', en: '3F Bridge Gate · North Gate 3F', icons: ['stairs'], arrow: 'up', badges: ['JR'] },
    { jp: 'カリヨン広場・阪急電車', en: 'Carillon Plaza · Hankyu', arrow: 'down', badges: ['HK'] },
    'Carillon 2F-3F stair foot',
  )
  pedestalSign(
    b,
    129.0,
    12,
    -55.4,
    0,
    { jp: '2F カリヨン広場・阪急・ヨドバシ', en: '2F Carillon Plaza · Hankyu · Yodobashi', icons: ['stairs'], arrow: 'down', badges: ['HK'] },
    { jp: '3F 連絡橋口・時空の広場', en: '3F Bridge Gate · Toki-no-Hiroba', arrow: 'up', badges: ['JR'] },
    'Carillon 3F stair top',
  )

  // 2. West Wind Garden Staircase (#1).
  dressOpenStair(b, westStair, false)
  pedestalSign(
    b,
    -135.4,
    6,
    -64.4,
    -pi / 2,
    { jp: '3F 連絡橋口・JR大阪駅', en: '3F Bridge Gate · JR Osaka Sta.', icons: ['stairs'], arrow: 'up', badges: ['JR'] },
    { jp: '風光の庭・イノゲート大阪', en: 'Wind Garden · INOGATE Osaka', arrow: 'up' },
    'Wind Garden 2F-3F stair foot',
  )
  pedestalSign(
    b,
    -126.5,
    12,
    -58.8,
    pi / 2,
    { jp: '2F 風光の庭・イノゲート大阪', en: '2F Wind Garden · INOGATE Osaka', icons: ['stairs'], arrow: 'down' },
    { jp: '3F 連絡橋口・アトリウム広場', en: '3F Bridge Gate · Atrium Plaza', arrow: 'up', badges: ['JR'] },
    'West 3F stair top',
  )

  // 3. Structural underside slabs for all 3F sky corridor decks (y=11.44..11.96).
  for (const [x0, z0, x1, z1] of [
    [127.4, -55.4, 131.6, -49.6],
    [116.2, -54.6, 127.6, -49.6],
    [47.5, -57.6, 116.4, -49.6],
    [47.5, -65.0, 55.5, -57.0],
    [16.0, -65.0, 52.0, -59.25],
    [-126.5, -57.6, -12.0, -49.6],
    [-126.5, -69.6, -120.3, -57.0],
  ]) {
    b.block((x0 + x1) / 2, 11.7, (z0 + z1) / 2, x1 - x0, 0.52, z1 - z0, 0xa8a69e, stoneMat)
  }

  // 4. Tall trackside clear glass-and-aluminum windbreak railings (1.54 m tall).
  const topN = rampPoint(carillonStair, carillonStair.length, -carillonStair.w)
  const topS = rampPoint(carillonStair, carillonStair.length, carillonStair.w)
  // East arm south edge & open east viewing corner
  glassBarrier(b, 12, 47.5, -49.6, 132.15, -49.6, 1.54, true)
  glassBarrier(b, 12, 132.15, -49.6, topS.x, topS.z, 1.54, true)
  glassBarrier(b, 12, topN.x, topN.z, 130.15, -55.4, 1.54, true)
  glassBarrier(b, 12, 130.15, -55.4, 127.4, -55.4, 1.54, true)
  // East elbow west rail & public north barrier overlooking 3F Paid Bridge Concourse
  glassBarrier(b, 12, 47.5, -59.25, 47.5, -49.6, 1.54, true)
  glassBarrier(b, 12, 16.0, -59.25, 47.5, -59.25, 1.54, true)
  // West arm south edge & west corner deck edges (leaving westStair mouth open)
  glassBarrier(b, 12, -126.5, -49.6, -12.0, -49.6, 1.54, true)
  glassBarrier(b, 12, -126.5, -49.6, -126.5, -59.55, 1.54, true)
  glassBarrier(b, 12, -126.5, -62.85, -126.5, -69.6, 1.54, true)
  glassBarrier(b, 12, -126.5, -69.6, -120.3, -69.6, 1.54, true)
  glassBarrier(b, 12, -120.3, -69.6, -120.3, -66.1, 1.54, false)
  glassBarrier(b, 12, -120.3, -63.5, -120.3, -57.6, 1.54, false)

  // 5. Recessed north building facades & covered soffit overhangs with circular downlights.
  // Split east facade around x∈[17.70, 19.86] so the 3F Atrium Lift (atriumLift3) lobby
  // opens cleanly northward from the 3F East Sky Corridor (per #69).
  b.block(17.03, 14.18, -65.06, 1.34, 4.36, 0.16, limestone, stoneMat)
  b.block(17.03, 12.18, -65.05, 1.34, 0.36, 0.18, bronze, steel)
  // Overhead limestone header above the x∈[17.70, 19.86] Atrium Lift 3F portal (y=15.30..16.36)
  b.block(18.78, 15.83, -65.04, 2.24, 1.06, 0.18, limestone, stoneMat)
  b.block(18.78, 15.32, -65.02, 2.2, 0.04, 0.14, 0xffeed2, glow)
  northFacadeWall(
    b,
    19.86,
    55.5,
    -65.0,
    16.36,
    undefined,
    [
      [eastRestrooms.x0, eastRestrooms.x1],
      [eastCoinLockers.x0, eastCoinLockers.x1],
    ],
    [
      [20.2, 23.2],
      [47.4, 51.0],
    ],
  )
  northFacadeWall(b, 55.5, 116.4, -57.6, 17.56, 'lucua', undefined, [
    [67.7, 70.9],
    [84.4, 87.6],
    [101.0, 104.2],
  ])
  northFacadeWall(b, 116.4, 127.4, -54.56)
  northFacadeWall(b, -120.3, -26.4, -57.6, 17.56, 'lucua1100', [[westRestrooms.x0, westRestrooms.x1]], [
    [-108.1, -104.9],
    [-41.8, -38.6],
  ])
  soffitOverhang(b, 16.36, 52.0, -65.0, -59.25, 16.36)
  soffitOverhang(b, 47.5, 116.4, -57.6, -52.0)
  soffitOverhang(b, 116.4, 127.4, -54.6, -49.6)
  soffitOverhang(b, -120.0, -26.4, -57.6, -52.0)
  // Clean granite portal architrave at the 3F Atrium east opening (x=19.25, z∈[-65.2,-59.2])
  b.block(19.46, 15.96, -62.2, 0.42, 1.08, 6.2, 0x8a7d70, stoneMat)

  // 6. Real-world facilities along the 3F corridor: Coin Lockers, Restrooms, OSC Info & Trackside Benches.
  coinLockerBank(b)
  restroomPortico(b, eastRestrooms.x0, eastRestrooms.x1, eastRestrooms.z0, eastRestrooms.y, '3F East restrooms')
  restroomPortico(b, westRestrooms.x0, westRestrooms.x1, westRestrooms.z0, westRestrooms.y, '3F West restrooms')
  oscInfoCounterArt(b)
  skyCorridorFurniture(b)

  // 7. Continuous yellow tactile paving along both 3F arms.
  tactilePath(b, 12, [
    [16.0, -62.2],
    [50.6, -62.2],
    [50.6, -56.0],
    [115.0, -56.0],
    [118.0, -53.2],
    [129.6, -53.2],
  ])
  tactilePath(b, 12, [
    [-12.0, -56.0],
    [-124.2, -56.0],
    [-124.2, -61.2],
  ])
  tactilePath(b, 12, [
    [-124.2, -61.2],
    [-124.2, -67.7],
    [-121.6, -67.7],
  ])

  // 8. Overhead OSC directional hanging lightboxes along both arms.
  umedaHangingSign(b, {
    x: 22.0,
    y: 14.95,
    z: -62.1,
    w: 4.4,
    h: 0.78,
    rot: -pi / 2,
    ceilingY: 16.32,
    theme: 'osc',
    front: { jp: 'カリヨン広場・阪急・ヨドバシ', en: 'Carillon Plaza · Hankyu · Yodobashi (2F)', arrow: 'up', badges: ['HK'], icons: ['stairs'] },
    back: { jp: '連絡橋口・時空の広場・アトリウム', en: 'Bridge Gate · Toki-no-Hiroba · Atrium', arrow: 'up', badges: ['JR'] },
    name: '3F East junction sign',
  })
  umedaHangingSign(b, {
    x: 88.0,
    y: 15.35,
    z: -54.8,
    w: 4.4,
    h: 0.78,
    rot: -pi / 2,
    ceilingY: 17.5,
    theme: 'osc',
    front: { jp: '2F カリヨン広場・阪急電車', en: '2F Carillon Plaza · Hankyu', arrow: 'up', badges: ['HK'], icons: ['stairs'] },
    back: { jp: '3F 連絡橋口・コインロッカー', en: '3F Bridge Gate · Coin Lockers', arrow: 'up', badges: ['JR'], icons: ['locker'] },
    name: '3F East corridor mid sign',
  })
  umedaHangingSign(b, {
    x: -17.5,
    y: 15.35,
    z: -54.8,
    w: 4.4,
    h: 0.78,
    rot: pi / 2,
    ceilingY: 17.5,
    theme: 'osc',
    front: { jp: '風光の庭・イノゲート大阪 (2F)', en: 'Wind Garden · INOGATE Osaka (2F)', arrow: 'up', icons: ['stairs', 'elevator'] },
    back: { jp: '3F 連絡橋口・時空の広場・ルクア', en: '3F Bridge Gate · Toki-no-Hiroba · LUCUA', arrow: 'up', badges: ['JR'] },
    name: '3F West junction sign',
  })
  umedaHangingSign(b, {
    x: -86.0,
    y: 15.35,
    z: -54.8,
    w: 4.4,
    h: 0.78,
    rot: pi / 2,
    ceilingY: 17.5,
    theme: 'osc',
    front: { jp: '2F 風光の庭・イノゲート大阪', en: '2F Wind Garden · INOGATE Osaka', arrow: 'up', icons: ['stairs', 'elevator'] },
    back: { jp: '3F 連絡橋口・アトリウム広場', en: '3F Bridge Gate · Atrium Plaza', arrow: 'up', badges: ['JR'] },
    name: '3F West corridor mid sign',
  })

  b.finish(190)
  return (p: Pos) => {
    root.visible = p.y >= -1 && p.z > -150 && p.z < 75 && p.x > -210 && p.x < 210
  }
}

// ── 41st Interactive Lift: North Gate West Elevator (1F-2F-3F, JR Map A) ────
function floorDisplay(initial: string) {
  let last = ''
  const map = canvas(256, 128, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = text + '|' + dir
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#1b1d20'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#c4a97a'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ffd27a'
      c.beginPath()
      if (dir > 0) {
        c.moveTo(44, 34)
        c.lineTo(72, 86)
        c.lineTo(16, 86)
      } else {
        c.moveTo(44, 94)
        c.lineTo(72, 42)
        c.lineTo(16, 42)
      }
      c.closePath()
      c.fill()
    }
    label(c, text, dir === 0 ? 128 : 156, 66, 62, '#fff1ce', 740, 'center', 150)
    map.needsUpdate = true
  }
  draw(initial, 0)
  return { draw, material: new T.MeshBasicMaterial({ map, toneMapped: false }) }
}

function westLiftDirectory() {
  const map = canvas(384, 384, (c) => {
    c.fillStyle = '#1e1c1a'
    c.fillRect(0, 0, 384, 384)
    c.fillStyle = '#c8ab7a'
    c.fillRect(0, 0, 384, 8)
    label(c, 'NORTH GATE BLDG.', 192, 42, 22, '#e6d8be', 700, 'center')
    label(c, '西側エレベーター', 192, 74, 22, '#fff9ee', 620, 'center')
    const rows = [
      ['3F', '3F 西側連絡通路・連絡橋口'],
      ['2F', '風光の庭・ルクア イーレ 2F'],
      ['1F', '1F 西口北側コンコース'],
    ] as const
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 140 + i * 82
      c.fillStyle = '#4c4640'
      c.fillRect(24, y - 20, 336, 2)
      label(c, fl, 38, y + 14, 34, '#ffd482', 760, 'left')
      label(c, desc, 110, y + 14, 19, '#f4efe6', 540, 'left', 252)
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

export function westCorridorLiftArt(scene: T.Scene) {
  const led = floorDisplay('2F')
  const { width: w, depth: d, yaw } = westCorridorLift.shaft
  const hw = w / 2
  const hd = d / 2
  const doorHalf = 0.82
  const doorH = 2.34

  // Continuous shaft tower (y=0..16.8 m) with warm limestone cladding & observation glass slot.
  const tower = new T.Group()
  tower.name = 'North Gate West lift shaft'
  tower.position.set(westCorridorLift.x, 0, westCorridorLift.z)
  tower.rotation.y = yaw
  scene.add(tower)
  const tb = new Batch(tower)
  tb.block(0, 8.4, -hd + 0.14, w - 0.46, 16.8, 0.24, limestone, stoneMat)
  for (const s of sides) {
    tb.block(s * (hw - 0.12), 8.4, -0.11, 0.22, 16.8, d - 0.22, warmStone, stoneMat)
    tb.block(s * (hw + 0.01), 8.4, 0, 0.04, 16.2, 0.72, 0x87acb8, glass)
    tb.block(s * (hw + 0.02), 8.4, 0, 0.06, 16.8, 0.06, bronze, steel)
  }
  tb.block(0, 16.88, 0, w + 0.16, 0.22, d + 0.16, bronze, steel)
  tb.finish()

  const dirMat = westLiftDirectory()
  const portals = westCorridorLift.levels.map((y, idx) => {
    const code = liftFloor(westCorridorLift.numbers[idx])
    const g = new T.Group()
    g.name = `North Gate West lift ${code}`
    g.position.set(westCorridorLift.x, y, westCorridorLift.z)
    g.rotation.y = yaw
    scene.add(g)
    const b = new Batch(g)
    const fh = y === 0 ? 3.96 : 4.46
    for (const s of sides) {
      b.block(s * (doorHalf + (hw - doorHalf) / 2), fh / 2, hd - 0.08, hw - doorHalf, fh, 0.16, limestone, stoneMat)
      b.block(s * (doorHalf + 0.04), doorH / 2, hd + 0.02, 0.09, doorH + 0.06, 0.1, bronze, steel)
    }
    b.block(0, doorH + (fh - doorH) / 2, hd - 0.08, doorHalf * 2, fh - doorH, 0.16, limestone, stoneMat)
    b.block(0, doorH + 0.05, hd + 0.02, doorHalf * 2 + 0.24, 0.1, 0.1, bronze, steel)
    b.block(0, 0.02, hd + 0.02, doorHalf * 2, 0.04, 0.14, steelGray, steel)
    // Header sign, LED indicator, call panel & directory
    b.block(0, doorH + 0.64, hd + 0.04, 2.26, 0.42, 0.08, bronze, steel)
    b.wall(
      0,
      doorH + 0.64,
      hd + 0.09,
      2.14,
      0.36,
      0,
      umedaFaceMaterial(
        { jp: 'エレベーター', en: 'Elevator  1F–3F', icons: ['elevator'], align: 'center' },
        2.14,
        0.36,
        'osc',
        `North Gate West lift ${code} sign`,
      ),
    )
    b.block(0, doorH + 0.24, hd + 0.04, 0.48, 0.22, 0.06, 0x1a1c1f, steel)
    b.wall(0, doorH + 0.24, hd + 0.075, 0.42, 0.19, 0, led.material)
    b.block(doorHalf + 0.24, 1.08, hd + 0.04, 0.13, 0.34, 0.05, bronze, steel)
    b.block(doorHalf + 0.24, 1.14, hd + 0.07, 0.05, 0.05, 0.015, 0xffe49e, glow)
    b.block(doorHalf + 0.24, 1.02, hd + 0.07, 0.05, 0.05, 0.015, 0xffe49e, glow)
    b.wall(-(doorHalf + 0.24), 1.48, hd + 0.02, 0.42, 0.42, 0, dirMat)
    // Yellow tactile warning pad
    b.block(0, 0.016, hd + 0.44, 1.56, 0.018, 0.32, 0xe4b331)
    b.finish()

    const leaves = sides.map((s) => {
      const leaf = new T.Group()
      const lb = new Batch(leaf)
      lb.block(0, doorH / 2, 0, doorHalf - 0.02, doorH - 0.04, 0.05, 0xffffff, liftDoorMat)
      lb.block(0, 1.38, 0.03, 0.2, 0.96, 0.015, 0x7ca0b0, glass)
      lb.finish()
      leaf.position.set(s * (doorHalf / 2), 0, hd - 0.04)
      g.add(leaf)
      return { leaf, s }
    })
    return { g, y, leaves }
  })

  // Animated inner cabin on cabinLayer
  const cabin = new T.Group()
  cabin.name = 'North Gate West lift cabin'
  cabin.position.set(westCorridorLift.x, 6, westCorridorLift.z)
  cabin.rotation.y = yaw
  scene.add(cabin)
  const cb = new Batch(cabin)
  const cw = w - 0.56
  const cd = d - 0.56
  const ch = 2.48
  cb.block(0, 0.03, 0, cw, 0.06, cd, 0x3b3835, stoneMat)
  cb.block(0, ch + 0.04, 0, cw, 0.08, cd, 0xd8d3c8, stoneMat)
  cb.block(0, ch - 0.01, 0, cw - 0.34, 0.03, cd - 0.34, 0xfff4dd, glow)
  cb.block(0, ch / 2, -cd / 2 + 0.04, cw, ch, 0.08, 0xdad4c8, stoneMat)
  cb.block(0, 1.48, -cd / 2 + 0.09, cw * 0.56, 1.18, 0.02, 0x9ab3bc, glass)
  for (const s of sides) {
    cb.block(s * (cw / 2 - 0.04), ch / 2, 0, 0.08, ch, cd, 0xd3ccc0, stoneMat)
    cb.block(s * (cw / 2 - 0.12), 0.92, 0, 0.04, 0.04, cd - 0.28, silver, steel)
  }
  cb.block(0, 0.92, -cd / 2 + 0.14, cw - 0.28, 0.04, 0.04, silver, steel)
  cb.wall(0, ch - 0.26, cd / 2 - 0.1, 0.42, 0.19, pi, led.material)
  cb.finish()
  const innerLeaves = sides.map((s) => {
    const leaf = new T.Group()
    const lb = new Batch(leaf)
    lb.block(0, doorH / 2, 0, doorHalf - 0.02, doorH - 0.04, 0.04, 0xffffff, liftDoorMat)
    lb.finish()
    leaf.position.set(s * (doorHalf / 2), 0, cd / 2 - 0.06)
    cabin.add(leaf)
    return { leaf, s }
  })
  cabin.traverse((o) => {
    o.layers.set(cabinLayer)
  })
  cabin.visible = false

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const active = ride?.lift === westCorridorLift ? ride : undefined
    const near = Math.hypot(p.x - westCorridorLift.x, p.z - westCorridorLift.z) < 88 && p.y >= -1
    tower.visible = near
    const docked = active && !active.moving
    if (active) {
      const motion = active.moving ? (active.to > active.from ? 1 : -1) : 0
      led.draw(liftFloor(active.floor), motion)
      cabin.visible = true
      cabin.position.y = active.y
      const slide = docked ? active.open * (doorHalf - 0.04) : 0
      for (const { leaf, s } of innerLeaves) leaf.position.x = s * (doorHalf / 2 + slide)
    } else {
      cabin.visible = false
      const nearest = westCorridorLift.levels.reduce((best, lv) =>
        Math.abs(lv - p.y) < Math.abs(best - p.y) ? lv : best,
      )
      led.draw(liftFloor(westCorridorLift.numbers[westCorridorLift.levels.indexOf(nearest)]), 0)
    }
    for (const { g, y, leaves } of portals) {
      g.visible = near && Math.abs(p.y - y) < 8.5
      const open = docked && active.y === y ? active.open * (doorHalf - 0.04) : 0
      for (const { leaf, s } of leaves) leaf.position.x = s * (doorHalf / 2 + open)
    }
  }
}
