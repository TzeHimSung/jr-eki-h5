import * as T from 'three'
import { servicePanel } from './serviceScreens.ts'
import { jrLockers } from './jrEquipmentKit.ts'
import { applyInstancedWorldUv, Batch, canvas, glow, label, onResetArt, random, steel, steelGray, warm } from '../../../core/art.ts'
import { releaseDrawingSurface } from '../../../core/canvas.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'
import { channelLetters } from './fasciaLetters.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import { rampPoint, rampSections, type Pos, type Ramp } from '../../../core/world.ts'
import { carillonBow, carillonSouth } from '../districts/north/carillonLayout.ts'
import {
  carillonStair,
  eastCoinLockers,
  eastCornerRing,
  skyStairGuards,
  westStairSigns,
  oscInfoDesk,
  westApron,
  westCorridorLift,
  westRestrooms,
  westSpur,
  westStair,
} from './skyCorridorLayout.ts'
import { tracksideSeats } from './bridgeServiceLayout.ts'
import { officeTowerBay } from './bridgeConcourseArt.ts'
import { drawArrow, drawPictogram, signMaterial, umedaFaceMaterial, umedaHangingSign } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const limestone = 0xdad5ca
const warmStone = 0xcac2b4
const bronze = 0x3b3532
const silver = 0xc5cbce
const amberLed = 0xffb85c

const liftDoorMat = new T.MeshStandardMaterial({
  color: 0xc8ccce,
  roughness: 0.28,
  metalness: 0.76,
  side: T.FrontSide,
})
const disc = new T.CylinderGeometry(0.5, 0.5, 1, 14)

let cachedSkyEave: T.MeshStandardMaterial | null = null
let cachedSkyEaveTex: T.CanvasTexture[] = []

function skyEaveSlatMat() {
  if (cachedSkyEave) return cachedSkyEave
  const size = 256
  const meters = 1.4
  const rng = random(866465)
  let pixels: { diffuse: ImageData; normal: ImageData; arm: ImageData } | null | undefined

  const paintAll = (c: CanvasRenderingContext2D) => {
    const diffuse = c.createImageData?.(size, size)
    if (!diffuse?.data?.length) return null
    const normal = c.createImageData(size, size)
    const arm = c.createImageData(size, size)
    const rgb = diffuse.data
    const n = normal.data
    const packed = arm.data
    const height = new Float32Array(size * size)

    for (let y = 0; y < size; y++) {
      const v = (y + 0.5) / size
      // Fine parallel warm dark-grey aluminum slats running E-W along the corridor eaves
      const slat = (v * 14) % 1
      const groove = Math.max(0, 1 - Math.min(slat, 1 - slat) / 0.11)
      const edge = Math.max(0, 1 - Math.abs(slat - 0.16) / 0.08) * 0.35
      for (let x = 0; x < size; x++) {
        const u = (x + 0.5) / size
        const crossJoint = Math.max(0, 1 - Math.abs(u - Math.round(u)) / 0.012)
        const i = y * size + x
        const k = i * 4
        const brush = (rng() - 0.5) * 6
        const base = 96 + brush + 10 * edge - 44 * groove - 20 * crossJoint
        rgb[k] = Math.max(0, Math.min(255, base + 3))
        rgb[k + 1] = Math.max(0, Math.min(255, base + 1))
        rgb[k + 2] = Math.max(0, Math.min(255, base - 2))
        height[i] = 0.25 * edge - 2.6 * groove - 1.0 * crossJoint
        const ao = 1 - 0.48 * groove - 0.18 * crossJoint
        const rough = 0.82 + 0.16 * groove + 0.08 * crossJoint
        packed[k] = Math.max(0, Math.min(255, 255 * ao))
        packed[k + 1] = Math.max(0, Math.min(255, 255 * rough))
        packed[k + 2] = 255
        rgb[k + 3] = packed[k + 3] = n[k + 3] = 255
      }
    }

    const slope = size / (2000 * meters)
    for (let y = 0; y < size; y++) {
      const row = y * size
      const above = ((y + size - 1) % size) * size
      const below = ((y + 1) % size) * size
      for (let x = 0; x < size; x++) {
        const k = (row + x) * 4
        const dx = (height[row + ((x + size - 1) % size)] - height[row + ((x + 1) % size)]) * slope
        const dy = (height[below + x] - height[above + x]) * slope
        const unit = 127.5 / Math.sqrt(dx * dx + dy * dy + 1)
        n[k] = 127.5 + unit * dx
        n[k + 1] = 127.5 + unit * dy
        n[k + 2] = 127.5 + unit
      }
    }
    return { diffuse, normal, arm }
  }

  const layer = (channel: 'diffuse' | 'normal' | 'arm') => {
    const tex = canvas(size, size, (c) => {
      if (pixels === undefined) pixels = paintAll(c)
      if (!pixels) return
      c.putImageData(pixels[channel], 0, 0)
    })
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    if (channel !== 'diffuse') tex.colorSpace = T.NoColorSpace
    return tex
  }

  const map = layer('diffuse')
  const normalMap = layer('normal')
  const arm = layer('arm')
  pixels = null
  cachedSkyEaveTex = [map, normalMap, arm]
  cachedSkyEave = new T.MeshStandardMaterial({
    name: 'North Gate 3F warm dark-grey slatted metal eave',
    map,
    normalMap,
    roughnessMap: arm,
    aoMap: arm,
    metalnessMap: arm,
    roughness: 0.38,
    metalness: 0.56,
    side: T.FrontSide,
  })
  applyInstancedWorldUv(cachedSkyEave, meters, true)
  return cachedSkyEave
}

onResetArt(() => {
  for (const t of cachedSkyEaveTex) {
    t.dispose()
    releaseDrawingSurface(t.source.data)
  }
  cachedSkyEaveTex = []
  if (cachedSkyEave) {
    cachedSkyEave.map = null
    cachedSkyEave.normalMap = null
    cachedSkyEave.roughnessMap = null
    cachedSkyEave.aoMap = null
    cachedSkyEave.metalnessMap = null
    cachedSkyEave.dispose()
    cachedSkyEave = null
  }
})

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
    b.block(cx, y - 0.08, cz, len + 0.02, 0.14, 0.28, 0xeae6dc, jrPbr().honedMarble, yaw)
    b.block(cx, y - 0.36, cz, len, 0.042, 0.29, warm, glow, yaw)
  }
  b.block(cx, y + 0.075, cz, len + 0.01, 0.15, 0.12, 0x5d6469, steel, yaw)
  b.block(cx, y + 0.15 + (height - 0.2) / 2, cz, len - 0.02, height - 0.2, 0.048, ARCH_GLASS_COLOR, archGlass(), yaw)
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
    at(s * w, 0.54, l / 2, 0.044, 0.86, span - 0.04, ARCH_GLASS_COLOR, archGlass(), true)
    at(s * (w + 0.03), -0.18, l / 2, 0.085, 0.42, span + 0.14, 0x626b72, steel, true)
    at(s * (w + 0.05), -0.34, l / 2, 0.04, 0.06, span + 0.12, warmAmber ? amberLed : 0xffe6b8, glow, true)
  }
  // Clean painted underside soffit panel beneath the open-air flight.
  at(0, -0.49, l / 2, 2 * w + 0.06, 0.06, span + 0.1, 0xc9c6bc, jrPbr().paintedSteel, true)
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

function coinLockerBank(b: Batch) {
  const { x0, x1, z0, z1, y, height } = eastCoinLockers
  const pitch = (x1 - x0) / 3
  const width = pitch - 0.08
  // View north to south: the west end, to the right as we face the
  // cabinets, is J-1. The three white bays step back along the wall.
  for (let i = 0; i < 3; ++i) {
    const x = x0 + pitch * (i + 0.5)
    const z = z0 + i * 0.085
    const d = z1 - z
    jrLockers(b, { x, y, z: z + d / 2, yaw: pi, w: width, d, h: height,
      code: i === 0 ? 'J-1' : 'J', columns: 7, rows: i === 2 ? 3 : 2 })
  }
}

function soffitOverhang(b: Batch, x0: number, x1: number, z0: number, z1: number, y = 17.56) {
  const w = x1 - x0
  const d = z1 - z0
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  const eaveMat = skyEaveSlatMat()
  const { paintedSteel } = jrPbr()
  // Warm dark-grey finely slatted metal canopy eaves (matching North Gate 3F outdoor sky corridor)
  b.block(cx, y, cz, w, 0.16, d, 0xffffff, eaveMat)
  b.block(cx, y - 0.08, z1, w, 0.14, 0.16, bronze, paintedSteel)
  const count = Math.max(2, Math.round(w / 4.6))
  for (let i = 0; i <= count; i++) {
    const rx = x0 + (i * w) / count
    b.block(rx, y - 0.082, cz, 0.05, 0.022, d - 0.18, 0x3b3835, paintedSteel)
  }
  for (let i = 0; i < count; i++) {
    const lx = x0 + ((i + 0.5) * w) / count
    for (const lz of d > 4.2 ? [z0 + d * 0.28, z0 + d * 0.72] : [cz]) {
      b.block(lx, y - 0.09, lz, 0.24, 0.03, 0.24, 0x383532, paintedSteel, 0, 0, 0, disc)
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
    b.block(sx, 13.5, z - 0.08, sw, 2.3, 0.12, 0xebe6dc, jrPbr().honedMarble)
  }
  b.block(cx, 14.65 + upperH / 2, z - 0.08, w, upperH, 0.12, 0xddd5c7, jrPbr().honedMarble)
  b.block(cx, topY - 0.22, z - 0.04, w - 0.2, 0.05, 0.08, 0xffeed2, glow)
  const bays = Math.max(1, Math.round(w / 5.4))
  const bayW = w / bays
  for (let i = 0; i <= bays; i++) {
    const px = x0 + bayW * i
    const hitsCut = activeCuts.some(([p0, p1]) => px > p0 - 0.12 && px < p1 + 0.12)
    if (hitsCut) {
      b.block(px, 14.65 + upperH / 2, z - 0.02, 0.34, upperH, 0.18, 0xf2ede4, jrPbr().honedMarble)
    } else {
      b.block(px, 12 + (topY - 12) / 2, z - 0.02, 0.34, topY - 12, 0.18, 0xf2ede4, jrPbr().honedMarble)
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
      b.block(bx, frameCy, z + 0.022, winW - 0.2, frameH - 0.22, 0.018, i % 2 === 0 ? 0x3b444c : 0x4b443e, jrPbr().paintedSteel)
      b.block(bx, frameCy, z + 0.036, winW - 0.18, frameH - 0.18, 0.016, ARCH_GLASS_COLOR, archGlass())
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
    if (wing === 'lucua1100' && i === bays - 1) {
      officeTowerBay(b, bx, z)
      continue
    }
    const winW = Math.max(2.6, bayW - 0.85)
    const isPortal = i === midBay || (bays >= 10 && (i === 2 || i === bays - 3))
    if (isPortal) {
      // Fallback framed doorway when no explicit openPortals override was supplied
      paintOpenPortal(bx - 1.6, bx + 1.6, portalMat)
    } else if (i % 2 === 0) {
      // Illuminated 3F retail display showcase window
      b.block(bx, 13.52, z - 0.005, winW, 2.16, 0.05, 0x3b3632, steel)
      b.block(bx, 13.52, z + 0.024, winW - 0.22, 1.94, 0.02, i % 4 === 0 ? 0xf3e2c6 : 0xe5decb, glow)
      b.block(bx, 13.52, z + 0.04, winW - 0.18, 1.98, 0.016, ARCH_GLASS_COLOR, archGlass())
      for (const h of [12.95, 13.55]) {
        b.block(bx, h, z + 0.032, winW - 0.34, 0.045, 0.024, 0xcca886, jrPbr().architecturalWood)
      }
      for (const s of sides) {
        b.block(bx + s * (winW * 0.26), 13.52, z + 0.048, 0.04, 2.02, 0.03, bronze, steel)
      }
    } else {
      // Architectural glass mullion bay separating retail showcases
      b.block(bx, 13.78, z - 0.004, winW, 2.86, 0.05, bronze, steel)
      b.block(bx, 13.78, z + 0.026, winW - 0.18, 2.68, 0.018, 0x3a434a, jrPbr().paintedSteel)
      b.block(bx, 13.78, z + 0.038, winW - 0.16, 2.7, 0.014, ARCH_GLASS_COLOR, archGlass())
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
  b.block(cx, y + 0.56, cz, w - 0.08, 0.84, d - 0.08, 0xf7f6f2, jrPbr().honedMarble)
  b.block(cx, y + 1.02, cz, w + 0.04, 0.08, d + 0.04, 0xf2efe8, jrPbr().honedMarble)
  b.block(cx, y + 0.94, cz + halfD - 0.01, w - 0.18, 0.036, 0.04, 0xfff3d8, glow)
  // Dark service desk inset recess behind front glass counter
  b.block(cx, y + 1.54, cz - halfD + 0.1, w - 0.14, 1.08, 0.14, 0x2a2d33, steel)

  // Slim silver corner & transom glazing frame around the booth
  for (const sx of sides) {
    for (const sz of sides) {
      b.block(cx + sx * (halfW - 0.06), y + 1.58, cz + sz * (halfD - 0.06), 0.07, 1.12, 0.07, silver, steel)
    }
    b.block(cx + sx * (halfW - 0.05), y + 1.56, cz, 0.032, 1.04, d - 0.18, ARCH_GLASS_COLOR, archGlass())
    // Flanking glass wind-wings on the front counter corners (open central counter window)
    b.block(cx + sx * (halfW - 0.52), y + 1.56, cz + halfD - 0.04, 0.86, 1.04, 0.032, ARCH_GLASS_COLOR, archGlass())
    b.block(cx + sx * (halfW - 0.96), y + 1.58, cz + halfD - 0.05, 0.05, 1.08, 0.06, silver, steel)
  }

  // 3 iconic rear blue LCD monitors mounted on the back wall inside the counter
  const lcdSpecs = ['north','transit','prayer'] as const
  for (const [i,kind] of lcdSpecs.entries()) {
    const mx = cx + (i - 1) * 1.12
    b.block(mx, y + 1.62, cz - halfD + 0.19, 0.92, 0.58, 0.05, 0x16191f, steel)
    servicePanel(b,kind,mx, y + 1.62, cz - halfD + 0.225, 0.86, 0.52)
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
      // Vertical divider + "? 案内所 / Information"
      c.fillStyle = '#c5beb0'
      c.fillRect(cw * 0.54, ch * 0.18, 3, ch * 0.64)
      drawPictogram(c, cw * 0.59, ch * 0.5, ch * 0.66, 'info', '#1d2229', '#fbfaf5')
      label(c, '案内所', cw * 0.645, ch * 0.42, ch * 0.46, '#1a1e24', 820, 'left', cw * 0.18)
      label(c, 'Information', cw * 0.645, ch * 0.8, ch * 0.22, '#4a4e56', 600, 'left', cw * 0.24)
      label(c, '3F', cw * 0.94, ch * 0.52, ch * 0.4, '#1b3564', 820, 'center')
    },
    { pxPerMeter: 320, lit: true, name: 'OSC Info 3F fascia', theme: 'oscLight', role: 'fascia', texts: ['OSAKA STATION CITY', '案内所', 'Information', '3F'] },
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
  for (const s of sides) {
    const z = cz + s * (fasciaD / 2 + 0.02), yaw = s > 0 ? 0 : pi
    b.wall(cx, fasciaY, z, fasciaW - 0.06, fasciaH - 0.04, yaw, fasciaFront)
    channelLetters(b, 'OSAKA STATION CITY', cx - s * (fasciaW - 0.06) * 0.185, fasciaY, z,
      1.71, 0.123, yaw, 0x191c20, 0, 0xffebc0)
  }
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

  const hours = umedaFaceMaterial(
    { jp: 'ご案内  10:00–18:00', en: 'Information hours', align: 'center' },
    0.8, 0.205, 'osc', 'OSC information counter hours',
  )
  b.block(cx, y + 1.18, cz + halfD - 0.16, 0.83, 0.24, 0.05, bronze, steel)
  b.wall(cx, y + 1.18, cz + halfD - 0.125, 0.8, 0.205, 0, hours)

  // Countertop brochure racks & guest guidance tablets
  for (const s of sides) {
    const rx = cx + s * (halfW - 0.54)
    b.block(rx, y + 1.18, cz + halfD - 0.24, 0.52, 0.26, 0.2, bronze, steel)
    for (let k = -1; k <= 1; k++) {
      b.block(rx + k * 0.14, y + 1.24, cz + halfD - 0.2, 0.11, 0.22, 0.04, k === 0 ? 0xf6eedf : 0xdde9f2, archPlasterMat())
    }
    // Tilted counter information tablet
    const tx = cx + s * 0.62
    b.block(tx, y + 1.13, cz + halfD - 0.28, 0.34, 0.18, 0.06, 0x22252b, steel, 0, -0.45)
    b.block(tx, y + 1.14, cz + halfD - 0.25, 0.29, 0.14, 0.02, 0x9cd8ff, glow, 0, -0.45)
  }
}

function skyCorridorFurniture(b: Batch) {
  for (const {item,benchW,benchX} of tracksideSeats) {
    // Architectural slatted cedar bench with dark charcoal steel legs & armrests
    b.block(benchX, item.y + 0.43, item.z, benchW, 0.075, 0.56, 0xdfbfa0, jrPbr().architecturalWood)
    b.block(benchX, item.y + 0.72, item.z + 0.24, benchW, 0.36, 0.065, 0xd0ae8e, jrPbr().architecturalWood)
    for (const dx of [-benchW * 0.4, 0, benchW * 0.4]) {
      b.block(benchX + dx, item.y + 0.22, item.z, 0.07, 0.42, 0.52, 0x2f343a, steel)
    }
    for (const s of sides) {
      b.block(benchX + s * (benchW / 2 - 0.04), item.y + 0.56, item.z, 0.055, 0.045, 0.52, silver, steel)
    }
    if (item.hasPlanter) {
      const px = item.x + item.w / 2 - 0.44
      b.block(px, item.y + 0.34, item.z, 0.76, 0.68, 0.72, 0x8e8378, jrPbr().flamedGranite)
      b.block(px, item.y + 0.69, item.z, 0.8, 0.05, 0.76, 0xe8e2d7, jrPbr().honedMarble)
      b.block(px, item.y + 0.67, item.z, 0.64, 0.04, 0.6, 0x5c4c3c, jrPbr().matteRubber)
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
  const [bowEnd] = carillonBow[carillonBow.length - 1]
  glassBarrier(b, 6, bowEnd, carillonSouth, carillonStair.from.x, carillonSouth, 1.12, false)
  for (const { x0, x1, z, y } of skyStairGuards) glassBarrier(b, y, x0, z, x1, z, 1.12, false)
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
  for (const segment of rampSections(westStair)) dressOpenStair(b, segment, false)
  pedestalSign(
    b,
    westStairSigns[0][0],
    6,
    westStairSigns[0][1],
    pi,
    { jp: '3F 連絡橋口・JR大阪駅', en: '3F Bridge Gate · JR Osaka Sta.', icons: ['stairs'], arrow: 'up', badges: ['JR'] },
    { jp: '風光の庭・イノゲート大阪', en: 'Wind Garden · INOGATE Osaka', arrow: 'up' },
    'Wind Garden 2F-3F stair foot',
  )
  pedestalSign(
    b,
    westStairSigns[1][0],
    12,
    westStairSigns[1][1],
    0,
    { jp: '2F 風光の庭・イノゲート大阪', en: '2F Wind Garden · INOGATE Osaka', icons: ['stairs'], arrow: 'down' },
    { jp: '3F 連絡橋口・アトリウム広場', en: '3F Bridge Gate · Atrium Plaza', arrow: 'up', badges: ['JR'] },
    'West 3F stair top',
  )

  // Cut the slab to the oblique edge of #66. A rectangle buries one
  // side of the last four treads before reaching the east viewing deck.
  const rim = new T.Shape(eastCornerRing.map(([x, z]) => new T.Vector2(x - 130, -z - 53)))
  const corner = new T.ExtrudeGeometry(rim, { depth: 0.52, bevelEnabled: false }).rotateX(-pi / 2)
  b.block(130, 11.44, -53, 1, 1, 1, 0xcac6be, jrPbr().flamedGranite, 0, 0, 0, corner)
  for (const [x0, z0, x1, z1] of [
    [116.2, -54.6, 127.6, -49.6],
    [47.5, -57.6, 116.4, -49.6],
    [47.5, -65.0, 55.5, -57.0],
    [16.0, -65.0, 52.0, -59.25],
    [westApron.west, westApron.north, -12, westApron.south],
    [westSpur.west, westSpur.north, westSpur.east, westApron.north],
  ]) {
    b.block((x0 + x1) / 2, 11.7, (z0 + z1) / 2, x1 - x0, 0.52, z1 - z0, 0xcac6be, jrPbr().flamedGranite)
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
  const { west, north, south } = westApron
  glassBarrier(b, 12, west, south, -12, south)
  // A narrow light well separates the gallery from the lift landing.
  // Its opposite rail at z=-59 does not protect this edge.
  glassBarrier(b, 12, -26.36, north, -12.036, north, 1.12)
  glassBarrier(b, 12, west, south, west, north)
  glassBarrier(b, 12, west, north, westStair.to.x - westStair.w, north)
  glassBarrier(b, 12, westStair.to.x + westStair.w, north, westSpur.west, north)
  glassBarrier(b, 12, westSpur.west, north, westSpur.west, westSpur.north)
  glassBarrier(b, 12, westSpur.west, westSpur.north, westSpur.east, westSpur.north)
  const run = north - westSpur.north
  const z = north - run / 2
  b.block(westSpur.east + 0.09, 14.24, z, 0.16, 4.48, run, 0xc4a892, jrPbr().honedMarble)
  b.block(westSpur.east - 0.02, 12.145, z, 0.07, 0.29, run, bronze, steel)
  const liftFront = westCorridorLift.z + westCorridorLift.shaft.depth / 2
  b.block((westSpur.west + westSpur.east) / 2, 16.47, (liftFront + north) / 2,
    westSpur.east - westSpur.west, 0.18, north - liftFront, 0xffffff, skyEaveSlatMat())
  for (let i = 0; i < 3; ++i) {
    b.block(westSpur.east - 1.8, 16.35, north - 1.7 - 2.8 * i, 0.22, 0.04, 0.22, warm, glow, 0, 0, 0, disc)
  }
  // Face the turn from the gallery, rather than pointing into the side wall.
  const post = westSpur.east + 0.46
  b.block(post, 14.08, north + 0.13, 0.74, 1.48, 0.1, bronze, steel)
  const approach = signMaterial(
    'north-west-lift-approach', 0.7, 1.44,
    (c, w, h) => {
      c.fillStyle = '#252322'
      c.fillRect(0, 0, w, h)
      drawArrow(c, w / 2, h * 0.18, w * 0.43, 'up', 'white')
      drawPictogram(c, w / 2, h * 0.5, w * 0.56, 'elevator', 'white', '#252322')
      label(c, '1・2階行き', w / 2, h * 0.72, w * 0.115, 'white', 560, 'center')
      label(c, 'エレベーター', w / 2, h * 0.81, w * 0.142, 'white', 680, 'center')
      label(c, 'Elevator', w / 2, h * 0.91, w * 0.105, 'white', 520, 'center')
    },
    { pxPerMeter: 320, name: 'West lift A approach', theme: 'jrDark', role: 'direction' },
  )
  b.wall(post, 14.08, north + 0.19, 0.7, 1.44, 0, approach)

  // 5. Recessed north building facades & covered soffit overhangs with circular downlights.
  // Split east facade around x∈[17.70, 19.86] so the 3F Atrium Lift (atriumLift3) lobby
  // opens cleanly northward from the 3F East Sky Corridor (per #69).
  b.block(17.03, 14.18, -65.06, 1.34, 4.36, 0.16, 0xebe6dc, jrPbr().honedMarble)
  b.block(17.03, 12.18, -65.05, 1.34, 0.36, 0.18, bronze, steel)
  // Overhead limestone header above the x∈[17.70, 19.86] Atrium Lift 3F portal (y=15.30..16.36)
  b.block(18.78, 15.83, -65.04, 2.24, 1.06, 0.18, 0xebe6dc, jrPbr().honedMarble)
  b.block(18.78, 15.32, -65.02, 2.2, 0.04, 0.14, 0xffeed2, glow)
  northFacadeWall(
    b,
    19.86,
    55.5,
    -65.0,
    16.36,
    undefined,
    undefined,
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
  soffitOverhang(b, 16.36, 47.5, -65.0, -59.25, 16.36)
  soffitOverhang(b, 47.5, 55.5, -65.0, -57.6, 16.36)
  // Vertical fascia bulkhead closing the 1.20 m ceiling step (y∈[16.36, 17.56]) at the elbow join z=-57.6
  b.block(51.5, 16.96, -57.6, 8.0, 1.2, 0.16, 0x5c5854, jrPbr().paintedSteel)
  b.block(51.5, 17.48, -57.6, 8.0, 0.12, 0.18, bronze, steel)
  b.block(47.5, 16.28, -58.425, 0.16, 0.14, 1.65, bronze, steel)
  soffitOverhang(b, 47.5, 116.4, -57.6, -52.0)
  soffitOverhang(b, 116.4, 127.4, -54.6, -49.6)
  soffitOverhang(b, -120.0, -26.4, -57.6, -52.0)
  // Clean granite portal architrave at the 3F Atrium east opening (x=19.25, z∈[-65.2,-59.2])
  b.block(19.46, 15.96, -62.2, 0.42, 1.08, 6.2, 0xb8aba0, jrPbr().flamedGranite)

  // 6. Real-world facilities along the 3F corridor: Coin Lockers, Restrooms, OSC Info & Trackside Benches.
  coinLockerBank(b)
  oscInfoCounterArt(b)
  skyCorridorFurniture(b)

  // 7. Overhead OSC directional hanging lightboxes along both arms.
  umedaHangingSign(b, {
    x: 22.0,
    y: 14.95,
    z: -62.1,
    w: 4.4,
    h: 0.78,
    rot: -pi / 2,
    ceilingY: 16.32,
    theme: 'osc',
    front: { jp: 'カリヨン広場・阪急・ヨドバシ', en: 'Carillon Plaza · Hankyu · Yodobashi (2F)', arrow: 'up', badges: ['HK'], icons: ['locker', 'stairs'] },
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
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.userData.reactive = 0.8
  return { draw, material }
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
  for (const s of sides) {
    tb.block(s * (hw - 0.12), 8.4, 0, 0.22, 16.8, d - 0.33, 0xe0d8ca, jrPbr().honedMarble)
    tb.block(s * (hw + 0.01), 8.4, 0, 0.04, 16.2, 0.72, ARCH_GLASS_COLOR, archGlass())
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
    g.rotation.y = yaw + (westCorridorLift.shaft.sides[idx] === 1 ? 0 : pi)
    scene.add(g)
    const b = new Batch(g)
    const fh = (westCorridorLift.levels[idx + 1] ?? 16.8) - y
    b.block(0, fh / 2, -hd + 0.14, w - 0.46, fh, 0.24, 0xebe6dc, jrPbr().honedMarble)
    for (const s of sides) {
      b.block(s * (doorHalf + (hw - doorHalf) / 2), fh / 2, hd - 0.08, hw - doorHalf, fh, 0.16, 0xebe6dc, jrPbr().honedMarble)
      b.block(s * (doorHalf + 0.04), doorH / 2, hd + 0.02, 0.09, doorH + 0.06, 0.1, bronze, steel)
    }
    b.block(0, doorH + (fh - doorH) / 2, hd - 0.08, doorHalf * 2, fh - doorH, 0.16, 0xebe6dc, jrPbr().honedMarble)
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
    b.block(0, 0.016, hd + 0.44, 1.56, 0.018, 0.32, 0xffffff, jrPbr().tactilePbr)
    b.finish()

    const leaves = sides.map((s) => {
      const leaf = new T.Group()
      const lb = new Batch(leaf)
      lb.block(0, doorH / 2, 0, doorHalf - 0.02, doorH - 0.04, 0.05, 0xffffff, liftDoorMat)
      lb.block(0, 1.38, 0.03, 0.2, 0.96, 0.015, ARCH_GLASS_COLOR, archGlass())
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
  cb.block(0, 0.03, 0, cw, 0.06, cd, 0x6b6660, jrPbr().flamedGranite)
  cb.block(0, ch + 0.04, 0, cw, 0.08, cd, 0xe6e1d6, archPlasterMat())
  cb.block(0, ch - 0.01, 0, cw - 0.34, 0.03, cd - 0.34, 0xfff4dd, glow)
  for (const s of sides) {
    cb.block(s * (cw / 2 - 0.04), ch / 2, 0, 0.08, ch, cd, 0xe6dfd4, jrPbr().honedMarble)
    cb.block(s * (cw / 2 - 0.12), 0.92, 0, 0.04, 0.04, cd - 0.28, silver, steel)
  }
  for (const side of sides) {
    for (const s of sides)
      cb.block(s * (cw / 2 + doorHalf) / 2, ch / 2, side * (cd / 2 - 0.05),
        cw / 2 - doorHalf, ch, 0.1, 0xc6c3b9, steel)
    cb.block(0, (ch + doorH) / 2, side * (cd / 2 - 0.05), doorHalf * 2, ch - doorH, 0.1, bronze, steel)
    cb.wall(0, (ch + doorH) / 2, side * (cd / 2 - 0.11), 0.38, 0.125, side === 1 ? pi : 0, led.material)
  }
  cb.finish()
  const innerLeaves = sides.flatMap((side) =>
    sides.map((s) => {
      const leaf = new T.Group()
      const lb = new Batch(leaf)
      lb.block(0, doorH / 2, 0, doorHalf - 0.02, doorH - 0.04, 0.04, 0xffffff, liftDoorMat)
      lb.finish()
      leaf.position.set(s * (doorHalf / 2), 0, side * (cd / 2 - 0.06))
      cabin.add(leaf)
      return { leaf, s, side }
    }),
  )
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
      const openSide = westCorridorLift.shaft.sides[westCorridorLift.levels.indexOf(active.y)]
      for (const { leaf, s, side } of innerLeaves)
        leaf.position.x = s * (doorHalf / 2 + (openSide === side ? slide : 0))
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
