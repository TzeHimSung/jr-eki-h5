import * as T from 'three'
import { Batch, contact, glow, label, random, solid, steel, warm } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import { Shop, glaze, pi, plaque, print, windowGlass, wood, type Print } from '../interiors/interiorArt.ts'
import { signMaterial, umedaWallSign } from '../../signage/index.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import {
  ATRIUM_LIFT_SHAFT_BOX,
  CARILLON_LIFT_SHAFT_BOX,
  LUCUA_B2_BARCHICA_ALLEY_BOUNDS,
  LUCUA_B2_BARCHICA_EAST_FLARE,
  LUCUA_B2_BARCHICA_WIDE_BOUNDS,
  LUCUA_B2_Y,
  inLucuaB2Well,
} from './lucuaUndergroundLinks.ts'
import {
  lucuaBarchicaAlcoves,
  lucuaBarchicaShops,
  type BarchicaAlcove,
  type BarchicaDish,
  type BarchicaShop,
} from './lucuaBarchicaLayout.ts'

// ============================================================================
// LUCUA Osaka B2F — LUCUA バルチカ (Barchica) Architectural Art
// Visual cues verified from archived real B2F Barchica photos:
// - Warm beige flat main ceiling (#d9cfb8) + recessed dark charcoal side coves (#2a2521)
//   + warm timber slat accent bays + 2800K recessed downlights + green exit signs
//   + glass smoke baffles kept strictly above y = 3.70 m for camera clearance.
// - Full opaque self-drawn B2 ceiling (cut ONLY over escalator wells via inLucuaB2Well)
//   & full perimeter walls (West x = -16 stays 100% open to LUCUA Food Hall).
// - 26 heterogeneous izakaya/bar/ramen/bistro storefronts with stainless stanchions
//   & red/blue velvet queue ropes strictly inside each shop collision envelope.
// ============================================================================

const halfPi = pi / 2

// Palette tokens (zero legacy dark-navy hex)
const ceilBeige = 0xd9cfb8
const ceilCharcoal = 0x2a2521
const portalBlack = 0x1c1b1d
const wallCream = 0xd4c7b0
const warmOak = 0x9b6d43
const lightHinoki = 0xd7b687
const darkWalnut = 0x4b3324
const darkBrick = 0x2c2623
const glossBlack = 0x18181c
const ironDark = 0x252426
const brass = 0xc9a35f
const bronze = 0x5c4b3c
const chrome = 0xcbd0d4
const ivory = 0xf5ecd9
const ropeRed = 0xa81f28
const ropeBlue = 0x1c3a74

// Shared PBR B2 materials refreshed per visit (all FrontSide — zero flat untextured plaster)
let ceilBeigeMat: T.Material
let ceilDarkMat: T.Material
let wallWarmMat: T.Material
let brickDarkMat: T.Material
let smokeGlassMat: T.Material

function refreshBarchicaMaterials() {
  const retail = oscRetailPbr()
  const jr = jrPbr()
  ceilBeigeMat = retail.matteWhiteCeiling
  ceilDarkMat = archPlasterMat()
  wallWarmMat = archPlasterMat()
  brickDarkMat = jr.flamedGranite
  smokeGlassMat = archGlass()
}

const tileGlossMat = new T.MeshStandardMaterial({
  roughness: 0.2,
  metalness: 0.18,
  emissive: 0x121216,
  emissiveIntensity: 0.08,
})
const norenMat = new T.MeshStandardMaterial({
  roughness: 0.88,
  metalness: 0.02,
  emissive: 0x201912,
  emissiveIntensity: 0.08,
})

const lanternGeo = new T.CylinderGeometry(0.45, 0.45, 1, 12)
const domeGeo = new T.CylinderGeometry(0.24, 0.5, 1, 14)
const bowlGeo = new T.CylinderGeometry(0.13, 0.068, 0.09, 14)

// ============================================================================
// 1. Signage & Printed Artwork Helpers
// ============================================================================

function barchicaPortalSign(key: string, w: number, h: number, subtitle: string) {
  return signMaterial(
    key,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#1c1b1d'
      c.fillRect(0, 0, cw, ch)
      // Glowing white circular Barchica emblem on left + LUCUA / バルチカ red-white lettering
      const cx = cw * 0.17
      const cy = ch * 0.5
      const r = Math.min(cw * 0.115, ch * 0.38)
      const rad = c.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 1.18)
      rad.addColorStop(0, '#ffffff')
      rad.addColorStop(0.8, '#fff7eb')
      rad.addColorStop(1, '#fff0d800')
      c.fillStyle = rad
      c.beginPath()
      c.arc(cx, cy, r * 1.18, 0, pi * 2)
      c.fill()
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.arc(cx, cy, r * 0.92, 0, pi * 2)
      c.fill()
      c.strokeStyle = '#c92a35'
      c.lineWidth = Math.max(3, ch * 0.025)
      c.beginPath()
      c.arc(cx, cy, r * 0.72, 0, pi * 2)
      c.stroke()
      label(c, 'LUCUA', cx, cy - r * 0.14, r * 0.34, '#c92a35', 800, 'center', r * 1.25)
      label(c, 'BARCHICA', cx, cy + r * 0.24, r * 0.22, '#221f20', 700, 'center', r * 1.25)

      const tx = cw * 0.61
      // Subtle red halo behind LUCUA / バルチカ matching real backlit letters
      c.shadowColor = '#e62e3d'
      c.shadowBlur = Math.max(8, ch * 0.12)
      label(c, 'LUCUA', tx, ch * 0.25, ch * 0.21, '#ffffff', 800, 'center', cw * 0.64)
      label(c, 'バルチカ', tx, ch * 0.58, ch * 0.42, '#fff9f5', 900, 'center', cw * 0.68)
      c.shadowBlur = 0
      label(c, subtitle, tx, ch * 0.87, ch * 0.14, '#e5c694', 600, 'center', cw * 0.68)
    },
    {
      pxPerMeter: 280,
      maxW: 1024,
      maxH: 320,
      name: `LUCUA Barchica ${subtitle}`,
      theme: 'lucua',
      texts: ['LUCUA', 'バルチカ', subtitle],
      role: 'lucua-barchica-portal',
    },
  )
}

function emergencyExitMat(dir: 'left' | 'right', w: number, h: number) {
  return signMaterial(
    `barchica-exit-${dir}`,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#008c4f'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#d9f5e6'
      c.lineWidth = 4
      c.strokeRect(5, 5, cw - 10, ch - 10)
      // Japanese standard green exit figure + arrow
      const arrowX = dir === 'right' ? cw * 0.72 : cw * 0.28
      const figX = dir === 'right' ? cw * 0.34 : cw * 0.66
      c.fillStyle = '#ffffff'
      // Door frame silhouette
      c.fillRect(figX - ch * 0.28, ch * 0.14, ch * 0.56, ch * 0.72)
      c.fillStyle = '#008c4f'
      c.beginPath()
      c.arc(figX + (dir === 'right' ? ch * 0.06 : -ch * 0.06), ch * 0.3, ch * 0.09, 0, pi * 2)
      c.fill()
      c.fillRect(figX - ch * 0.08, ch * 0.42, ch * 0.16, ch * 0.24)
      c.fillRect(figX - ch * 0.18, ch * 0.64, ch * 0.14, ch * 0.16)
      c.fillRect(figX + ch * 0.04, ch * 0.64, ch * 0.14, ch * 0.18)
      // Directional white arrow
      c.fillStyle = '#ffffff'
      const s = dir === 'right' ? 1 : -1
      c.beginPath()
      c.moveTo(arrowX + s * ch * 0.26, ch * 0.5)
      c.lineTo(arrowX - s * ch * 0.04, ch * 0.24)
      c.lineTo(arrowX - s * ch * 0.04, ch * 0.39)
      c.lineTo(arrowX - s * ch * 0.28, ch * 0.39)
      c.lineTo(arrowX - s * ch * 0.28, ch * 0.61)
      c.lineTo(arrowX - s * ch * 0.04, ch * 0.61)
      c.lineTo(arrowX - s * ch * 0.04, ch * 0.76)
      c.closePath()
      c.fill()
    },
    {
      pxPerMeter: 320,
      maxW: 256,
      maxH: 160,
      name: `Barchica Emergency Exit ${dir}`,
      theme: 'jrGreen',
      texts: [],
      role: 'barchica-emergency-exit',
    },
  )
}

function directoryBoardMat(w: number, h: number) {
  return signMaterial(
    'lucua-barchica-26-directory',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#1b1918'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#c92a35'
      c.fillRect(0, 0, cw, Math.max(8, ch * 0.035))
      c.strokeStyle = '#c9a35f'
      c.lineWidth = 4
      c.strokeRect(12, 18, cw - 24, ch - 30)
      label(c, 'LUCUA バルチカ  B2F', cw * 0.05, ch * 0.1, ch * 0.068, '#fff7e8', 800, 'left', cw * 0.56)
      label(c, 'BARCHICA FLOOR GUIDE · 26 SHOPS', cw * 0.95, ch * 0.1, ch * 0.038, '#e3c388', 650, 'right', cw * 0.42)
      c.fillStyle = '#6f5b42'
      c.fillRect(cw * 0.04, ch * 0.155, cw * 0.92, 2)

      // 2-column clean list of all 26 verified tenants
      const half = Math.ceil(lucuaBarchicaShops.length / 2)
      const rowH = (ch * 0.78) / half
      for (const [idx, shop] of lucuaBarchicaShops.entries()) {
        const col = idx < half ? 0 : 1
        const row = idx % half
        const x = cw * (col === 0 ? 0.05 : 0.52)
        const y = ch * 0.205 + row * rowH
        c.fillStyle = '#c9a35f'
        c.fillRect(x, y - rowH * 0.18, cw * 0.008, rowH * 0.44)
        label(c, shop.name, x + cw * 0.02, y + rowH * 0.04, rowH * 0.44, '#fff9ee', 650, 'left', cw * 0.28)
        label(c, shop.category, x + cw * 0.42, y + rowH * 0.04, rowH * 0.34, '#ccbda6', 500, 'right', cw * 0.14)
      }
    },
    {
      pxPerMeter: 300,
      maxW: 1024,
      maxH: 640,
      name: 'LUCUA Barchica B2F Floor Guide',
      theme: 'lucua',
      texts: ['LUCUA バルチカ B2F', 'BARCHICA FLOOR GUIDE'],
      role: 'barchica-directory',
    },
  )
}

function kioskScreenMat(w: number, h: number) {
  return signMaterial(
    'lucua-barchica-touch-kiosk',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#181a1f'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#c92a35'
      c.fillRect(0, 0, cw, ch * 0.16)
      label(c, 'LUCUA B2F TOUCH GUIDE', cw * 0.5, ch * 0.09, ch * 0.075, '#ffffff', 760, 'center', cw * 0.9)
      // Stylized schematic floor map graphic
      c.fillStyle = '#2b2d34'
      c.fillRect(cw * 0.06, ch * 0.22, cw * 0.88, ch * 0.44)
      c.fillStyle = '#d4873b'
      c.fillRect(cw * 0.08, ch * 0.26, cw * 0.36, ch * 0.36)
      c.fillStyle = '#c92a35'
      c.fillRect(cw * 0.46, ch * 0.26, cw * 0.46, ch * 0.36)
      label(c, 'FOOD HALL', cw * 0.26, ch * 0.45, ch * 0.065, '#fff6e0', 700, 'center', cw * 0.34)
      label(c, 'バルチカ', cw * 0.69, ch * 0.45, ch * 0.085, '#fff6e0', 800, 'center', cw * 0.42)
      // Language / category buttons
      const labels = ['日本語', 'English', '中文', 'FLOOR MAP']
      for (let i = 0; i < 4; i++) {
        const bx = cw * (0.06 + i * 0.225)
        c.fillStyle = i === 0 ? '#e3b868' : '#353842'
        c.fillRect(bx, ch * 0.74, cw * 0.205, ch * 0.17)
        label(c, labels[i], bx + cw * 0.102, ch * 0.83, ch * 0.06, i === 0 ? '#18181a' : '#f4f0e8', 700, 'center', cw * 0.18)
      }
    },
    {
      pxPerMeter: 360,
      maxW: 512,
      maxH: 384,
      name: 'LUCUA Barchica Touch Kiosk',
      theme: 'lucua',
      texts: ['LUCUA B2F TOUCH GUIDE', 'FOOD HALL', 'バルチカ'],
      role: 'barchica-kiosk',
    },
  )
}

// ============================================================================
// 2. Ceiling & Enclosure (100% Opaque B2 Envelope, Escalator Wells Cut Out)
// ============================================================================

type Rect2D = { x0: number; x1: number; z0: number; z1: number }

function addCeilingSlab(
  b: Batch,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  yLo: number,
  yHi: number,
  color: number,
  mat: T.Material,
  skipWells = true,
) {
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  const w = x1 - x0
  const d = z1 - z0
  if (w <= 0.02 || d <= 0.02) return
  if (skipWells && inLucuaB2Well(cx, cz, 0.04)) return
  b.block(cx, (yLo + yHi) / 2, cz, w, yHi - yLo, d, color, mat)
}

function buildCeiling(b: Batch, detail: Batch) {
  // Exact escalator well hole rectangles with 0.04 m clearance margin
  // midEast: x∈[34.26, 45.86], z∈[-86.22, -82.78]
  // east:    x∈[82.71, 94.31], z∈[-86.22, -82.78]
  const w1x0 = 34.22,
    w1x1 = 45.9
  const w2x0 = 82.67,
    w2x1 = 94.35
  const wz0 = -86.26,
    wz1 = -82.74

  // Layer A: Full watertight dark charcoal upper plenum (y ∈ [4.38, 4.50])
  // Strictly clears lift shaft tops (4.35) and well collars (4.31..4.39) with zero coplanar overlap
  const plenumRects: Rect2D[] = [
    // Wide Section (no escalator wells)
    { x0: LUCUA_B2_BARCHICA_WIDE_BOUNDS.x0, x1: LUCUA_B2_BARCHICA_WIDE_BOUNDS.x1, z0: -104.0, z1: -64.0 },
    // East Alley north & south continuous strips (clear of wells)
    { x0: 24.0, x1: 118.0, z0: -96.0, z1: wz0 },
    { x0: 24.0, x1: 118.0, z0: wz1, z1: -72.0 },
    // East Alley central well-belt segments (cut cleanly around both wells)
    { x0: 24.0, x1: w1x0, z0: wz0, z1: wz1 },
    { x0: w1x1, x1: w2x0, z0: wz0, z1: wz1 },
    { x0: w2x1, x1: 118.0, z0: wz0, z1: wz1 },
    // East Flare (no escalator wells)
    { x0: LUCUA_B2_BARCHICA_EAST_FLARE.x0, x1: LUCUA_B2_BARCHICA_EAST_FLARE.x1, z0: -96.0, z1: -69.5 },
  ]
  for (const r of plenumRects) {
    addCeilingSlab(b, r.x0, r.x1, r.z0, r.z1, 4.38, 4.5, ceilCharcoal, ceilDarkMat, true)
  }

  // Layer B: Warm beige flat main ceiling band (y ∈ [4.26, 4.36])
  // Leaves recessed dark charcoal side coves above shop fronts (matching real photos)
  // and cleanly skips both lift shaft footprints (y = 0..4.35).
  const al = ATRIUM_LIFT_SHAFT_BOX
  const cl = CARILLON_LIFT_SHAFT_BOX
  const beigeRects: Rect2D[] = [
    // Wide Section promenades (non-overlapping exact partition, skipping atriumLift shaft)
    { x0: -15.9, x1: 23.9, z0: -97.6, z1: -90.8 },
    { x0: -15.9, x1: -9.6, z0: -90.8, z1: -79.4 },
    { x0: 9.6, x1: al.x0 - 0.12, z0: -90.8, z1: -70.6 },
    { x0: al.x0 - 0.12, x1: 23.9, z0: -89.4, z1: al.z0 - 0.12 },
    { x0: al.x1 + 0.12, x1: 23.9, z0: al.z0 - 0.12, z1: al.z1 + 0.12 },
    { x0: al.x0 - 0.12, x1: 23.9, z0: al.z1 + 0.12, z1: -64.1 },
    { x0: -15.9, x1: al.x0 - 0.12, z0: -79.4, z1: -70.6 },

    // East Alley central beige band (z ∈ [-88.0, -81.0]), split cleanly around both wells
    { x0: 24.0, x1: w1x0, z0: -88.0, z1: -81.0 },
    { x0: w1x0, x1: w1x1, z0: -88.0, z1: wz0 },
    { x0: w1x0, x1: w1x1, z0: wz1, z1: -81.0 },
    { x0: w1x1, x1: w2x0, z0: -88.0, z1: -81.0 },
    { x0: w2x0, x1: w2x1, z0: -88.0, z1: wz0 },
    { x0: w2x0, x1: w2x1, z0: wz1, z1: -81.0 },
    { x0: w2x1, x1: 118.0, z0: -88.0, z1: -81.0 },

    // East Flare beige ceiling (non-overlapping exact partition, skipping carillonLift shaft)
    { x0: 118.0, x1: 125.9, z0: -88.0, z1: cl.z0 - 0.12 },
    { x0: 118.0, x1: cl.x0 - 0.12, z0: cl.z0 - 0.12, z1: -69.6 },
    { x0: cl.x1 + 0.12, x1: 125.9, z0: cl.z0 - 0.12, z1: cl.z1 + 0.12 },
    { x0: cl.x0 - 0.12, x1: 125.9, z0: cl.z1 + 0.12, z1: -69.6 },
  ]
  for (const r of beigeRects) {
    addCeilingSlab(b, r.x0, r.x1, r.z0, r.z1, 4.26, 4.36, ceilBeige, ceilBeigeMat, true)
  }

  // Layer C: Warm 2800K linear cove glow along East Alley stepped ceiling seams (z = -88.04 & -80.96)
  for (const z of [-88.04, -80.96]) {
    for (const [xa, xb] of [
      [24.2, 54.0],
      [54.2, 86.0],
      [86.2, 117.8],
    ]) {
      b.block((xa + xb) / 2, 4.285, z, xb - xa, 0.036, 0.04, 0xffe0a0, glow)
    }
  }
  // Wide Section perimeter warm cove strips along north/south promenades
  for (const z of [-97.64, -90.76, -79.44, -70.56]) {
    b.block(-2.5, 4.285, z, 25.0, 0.036, 0.04, 0xffe0a0, glow)
  }

  // Layer D: Warm timber slat feature bays (y ∈ [4.16, 4.24], matching b2f_barchica_alley_04.jpg!)
  const timberBays: { x0: number; x1: number; z0: number; z1: number; alongX: boolean }[] = [
    { x0: -14.8, x1: -10.6, z0: -96.4, z1: -91.8, alongX: false },
    { x0: -14.8, x1: -10.6, z0: -78.2, z1: -72.0, alongX: false },
    { x0: 11.4, x1: 23.2, z0: -88.6, z1: -80.6, alongX: true },
    { x0: 51.0, x1: 63.0, z0: -87.4, z1: -81.6, alongX: true },
    { x0: 68.0, x1: 79.0, z0: -87.4, z1: -81.6, alongX: true },
    { x0: 102.0, x1: 114.0, z0: -87.4, z1: -81.6, alongX: true },
  ]
  for (const bay of timberBays) {
    const cx = (bay.x0 + bay.x1) / 2
    const cz = (bay.z0 + bay.z1) / 2
    const w = bay.x1 - bay.x0
    const d = bay.z1 - bay.z0
    if (bay.alongX) {
      const n = Math.floor(d / 0.42)
      for (let i = 0; i < n; i++) {
        const z = bay.z0 + ((i + 0.5) / n) * d
        b.block(cx, 4.2, z, w, 0.08, 0.14, warmOak, wood)
      }
      // Linear warm white architectural light slot flanking the timber bay
      for (const s of [-1, 1]) {
        b.block(cx, 4.22, cz + s * (d / 2 + 0.08), w - 0.2, 0.032, 0.07, 0xffedd0, glow)
      }
    } else {
      const n = Math.floor(w / 0.42)
      for (let i = 0; i < n; i++) {
        const x = bay.x0 + ((i + 0.5) / n) * w
        b.block(x, 4.2, cz, 0.14, 0.08, d, warmOak, wood)
      }
      for (const s of [-1, 1]) {
        b.block(cx + s * (w / 2 + 0.08), 4.22, cz, 0.07, 0.032, d - 0.2, 0xffedd0, glow)
      }
    }
  }

  // Layer E: 2700–3000K recessed warm downlights across all walkways (skipping wells & lift shafts)
  const addLamp = (x: number, z: number) => {
    if (inLucuaB2Well(x, z, 0.65)) return
    if (x >= al.x0 - 0.5 && x <= al.x1 + 0.5 && z >= al.z0 - 0.5 && z <= al.z1 + 0.5) return
    if (x >= cl.x0 - 0.5 && x <= cl.x1 + 0.5 && z >= cl.z0 - 0.5 && z <= cl.z1 + 0.5) return
    detail.block(x, 4.246, z, 0.24, 0.022, 0.24, ironDark, steel)
    detail.block(x, 4.228, z, 0.16, 0.014, 0.16, 0xffe4ad, glow)
  }
  // Wide Section downlight grid
  for (let x = -14; x <= 22; x += 4.5) {
    for (const z of [-94.3, -75.0]) addLamp(x, z)
  }
  for (let z = -90; z <= -78; z += 4.2) {
    addLamp(-12.8, z)
    addLamp(11.6, z)
  }
  for (const x of [16.5, 21.0]) {
    addLamp(x, -84.5)
    addLamp(x, -67.2)
  }
  // East Alley downlight pairs + central row
  for (let x = 26.5; x <= 116.5; x += 4.5) {
    addLamp(x, -87.1)
    addLamp(x, -81.9)
    if (Math.round(x) % 2 === 0) addLamp(x, -84.5)
  }
  // East Flare downlights
  for (const [x, z] of [
    [120.2, -85.5],
    [123.5, -85.5],
    [120.2, -81.5],
    [123.5, -81.5],
    [119.6, -76.5],
    [120.0, -72.2],
    [123.4, -72.2],
  ]) {
    addLamp(x, z)
  }

  // Layer F: Iconic Japanese illuminated green Emergency Exit signs (誘導灯, y = 3.96..4.18, strictly > 3.65)
  const exitRight = emergencyExitMat('right', 0.52, 0.24)
  const exitLeft = emergencyExitMat('left', 0.52, 0.24)
  for (const [x, z] of [
    [27.0, -84.5],
    [60.0, -84.5],
    [100.5, -84.5],
    [121.0, -84.5],
    [-12.8, -94.3],
    [11.8, -75.0],
  ]) {
    b.block(x, 4.02, z, 0.08, 0.26, 0.56, ivory, steel)
    b.wall(x - 0.048, 4.02, z, 0.52, 0.24, -halfPi, exitRight)
    b.wall(x + 0.048, 4.02, z, 0.52, 0.24, halfPi, exitLeft)
    detail.pipe(x, 4.15, z - 0.2, x, 4.26, z - 0.2, 0.016, chrome, steel)
    detail.pipe(x, 4.15, z + 0.2, x, 4.26, z + 0.2, 0.016, chrome, steel)
  }

  // Layer G: Subtle glass smoke baffles (防煙垂れ壁, bottom y = 3.72 > 3.65 camera clearance!)
  // Placed cleanly clear of escalator wells, hanging signs, and pin camera sightlines
  for (const x of [24.8, 55.5, 73.5, 99.5]) {
    b.block(x, 4.245, -84.5, 0.045, 0.028, 6.96, chrome, steel)
    b.block(x, 3.98, -84.5, 0.016, 0.5, 6.94, 0xcbe0e6, smokeGlassMat)
  }
}

function buildPerimeterWalls(b: Batch) {
  // Full opaque perimeter walls from y = 0.004 to y = 4.44 sealing all outer edges.
  // West boundary (x = -16) stays 100% OPEN to LUCUA Food Hall.
  const h = 4.436
  const yMid = 0.004 + h / 2
  const addWall = (x: number, z: number, w: number, d: number) => {
    b.block(x, yMid, z, w, h, d, wallCream, wallWarmMat)
  }
  // Wide Section North (z = -104.08) & South (z = -63.92)
  addWall(4.0, -104.08, 40.0, 0.16)
  addWall(4.0, -63.92, 40.0, 0.16)
  // Step walls at x = 24.08 (NW & SW jogs)
  addWall(24.08, -100.0, 0.16, 8.0)
  addWall(24.08, -68.0, 0.16, 8.0)
  // Alley + East Flare North wall (z = -96.08)
  addWall(75.0, -96.08, 102.0, 0.16)
  // Alley South wall (z = -71.92)
  addWall(71.0, -71.92, 94.0, 0.16)
  // Step wall SE at x = 117.92 (west side of East Flare south extension)
  addWall(117.92, -70.75, 0.16, 2.5)
  // East Flare South wall (z = -69.42) & East wall (x = 126.08)
  addWall(122.0, -69.42, 8.0, 0.16)
  addWall(126.08, -82.75, 0.16, 26.5)

  // Warm bronze skirting along exposed lobby wall segments (strictly outside clear boxes, offset proud)
  // South Atrium Lift Lobby feature wall along z = -64.0 (x ∈ [12.4, 23.8])
  b.block(18.1, 0.09, -64.02, 11.4, 0.16, 0.04, bronze, steel)
  for (let i = 0; i < 24; i++) {
    const x = 12.7 + i * 0.46
    b.block(x, 2.12, -64.03, 0.12, 3.9, 0.04, warmOak, wood)
  }
  b.block(18.1, 4.12, -64.04, 11.4, 0.05, 0.06, 0xffe2a8, glow)
  // Mounted illuminated Barchica 26-shop floor guide on south Atrium Lift lobby wall
  const dirMat = directoryBoardMat(3.0, 1.85)
  b.block(18.1, 1.78, -64.05, 3.12, 1.97, 0.06, portalBlack, steel)
  b.wall(18.1, 1.78, -64.086, 3.0, 1.85, pi, dirMat)
}

function buildPortalsAndEastLobby(b: Batch, detail: Batch) {
  // 1. West Threshold Overhead Beam at x = -15.55 (strictly above y = 3.72 > 3.65 camera clear!)
  // Leaves West edge x = -16 100% open & walkable to LUCUA Food Hall.
  const wx = -15.55
  b.block(wx, 4.02, -84.1, 0.24, 0.58, 27.0, portalBlack, steel)
  b.block(wx, 3.715, -84.1, 0.2, 0.028, 26.8, 0xffdea0, glow)
  const westSignEastFace = barchicaPortalSign('lucua-barchica-west-beam-e', 3.4, 0.56, 'OSAKA YOKOCHO DINING · B2F')
  const westSignWestFace = barchicaPortalSign('lucua-barchica-west-beam-w', 3.4, 0.56, 'B2F バルチカ · 26 SHOPS')
  for (const z of [-94.3, -75.0]) {
    b.wall(wx + 0.132, 4.02, z, 3.4, 0.56, halfPi, westSignEastFace)
    b.wall(wx - 0.132, 4.02, z, 3.4, 0.56, -halfPi, westSignWestFace)
  }

  // 2. Iconic Barchica East Entrance Portal on East wall (x = 125.92, z ∈ [-88.4, -81.4], b2f_barchica_alley_01.jpg!)
  const ex = 125.92
  // Matte-charcoal architectural header beam & flanking portal piers
  b.block(ex, 3.5, -84.9, 0.16, 1.44, 7.0, portalBlack, steel)
  for (const sz of [-88.2, -81.6]) {
    b.block(ex, 1.4, sz, 0.18, 2.78, 0.38, portalBlack, steel)
  }
  // Glowing frosted backlit exit vestibule behind automatic glass doors
  b.block(ex + 0.04, 1.4, -84.9, 0.04, 2.74, 6.2, 0xffe9c8, glow)
  b.block(ex - 0.03, 1.4, -84.9, 0.03, 2.72, 6.2, 0xc8dce2, smokeGlassMat)
  for (const mz of [-86.5, -84.9, -83.3]) {
    b.block(ex - 0.04, 1.4, mz, 0.06, 2.72, 0.08, portalBlack, steel)
  }
  b.block(ex - 0.04, 2.75, -84.9, 0.08, 0.06, 6.4, portalBlack, steel)
  // Signature glowing LUCUA / バルチカ portal header sign facing West (-X) down the alley
  const eastPortalMat = barchicaPortalSign('lucua-barchica-east-portal', 4.6, 1.05, 'VARIOUS DINING & BAR STREET')
  b.wall(ex - 0.095, 3.52, -84.9, 4.6, 1.05, -halfPi, eastPortalMat)
  // Subtle stainless drainage threshold grille on floor right in front of East Portal (b2f_barchica_alley_01.jpg)
  detail.block(125.72, 0.01, -84.9, 0.24, 0.012, 6.4, 0x5c5852, steel)

  // Wall directory sign: → JR線 / 大阪メトロ 御堂筋線 (east wall south of portal, visible down alley)
  umedaWallSign(b, {
    x: 125.93,
    y: 2.38,
    z: -80.1,
    w: 2.1,
    h: 0.56,
    rot: -halfPi,
    theme: 'umedaTransit',
    name: 'Barchica East JR Midosuji Wall Directory',
    face: {
      jp: 'JR線・大阪メトロ 御堂筋線',
      en: 'JR Lines · Osaka Metro Midosuji Line',
      badges: ['JR', 'M16'],
      arrow: 'right',
      icons: ['elevator'],
    },
  })
  // Accompanying east wall guide facing the Carillon Lift B2 south landing (122.65, -74.14)
  umedaWallSign(b, {
    x: 125.93,
    y: 2.42,
    z: -72.8,
    w: 2.8,
    h: 0.62,
    rot: -halfPi,
    theme: 'osc',
    name: 'Barchica East Lift & Exit Guide',
    face: {
      jp: '御堂筋側エレベーター（B2–2F）',
      en: 'Midosuji-side Lift · To B1 / JR / Midosuji',
      badges: ['JR', 'M16'],
      icons: ['elevator'],
      arrow: 'left',
    },
  })

  // 3. SE Accessible Restroom & Baby Care Room Portal along South Wall of East Flare (z = -69.54)
  // Proud of the z = -69.50 perimeter wall yet ≥ 0.18 m outside walkable margin (0% lift intrusion!)
  const rz = -69.54
  b.block(122.0, 2.14, rz, 7.6, 4.22, 0.06, 0xddd4c4, wallWarmMat)
  b.block(122.0, 3.36, rz - 0.04, 7.4, 0.72, 0.06, bronze, steel)
  for (const [dx, tint, jp, en] of [
    [-2.2, 0x3b5875, '男性・女性 お手洗', 'RESTROOMS'],
    [0.0, 0x2f685a, 'だれでもトイレ', 'ACCESSIBLE'],
    [2.2, 0x8f4e5c, 'ベビーケアルーム', 'BABY CARE'],
  ] as const) {
    const px = 122.0 + dx
    b.block(px, 1.24, rz - 0.04, 1.66, 2.46, 0.06, bronze, steel)
    b.block(px, 1.22, rz - 0.065, 1.48, 2.36, 0.03, 0x625244, wood)
    b.block(px, 2.34, rz - 0.075, 1.44, 0.04, 0.03, 0xffe4ae, glow)
    b.block(px - 0.52, 1.06, rz - 0.09, 0.04, 0.56, 0.04, brass, steel)
    const doorBadge = signMaterial(
      `barchica-se-wc-${en}`,
      1.36,
      0.32,
      (c, cw, ch) => {
        c.fillStyle = '#' + tint.toString(16).padStart(6, '0')
        c.fillRect(0, 0, cw, ch)
        label(c, jp, cw * 0.5, ch * 0.38, ch * 0.38, '#ffffff', 750, 'center', cw * 0.9)
        label(c, en, cw * 0.5, ch * 0.76, ch * 0.22, '#e8eef2', 600, 'center', cw * 0.9)
      },
      { pxPerMeter: 300, maxW: 384, maxH: 128, name: `Barchica SE ${en}`, theme: 'osc', texts: [jp, en] },
    )
    b.wall(px, 2.66, rz - 0.088, 1.36, 0.32, pi, doorBadge)
  }
  umedaWallSign(b, {
    x: 122.0,
    y: 3.36,
    z: rz - 0.105,
    w: 5.2,
    h: 0.58,
    rot: pi,
    theme: 'osc',
    name: 'Barchica SE Accessible Restroom & Baby Care',
    face: {
      jp: 'お手洗・だれでもトイレ・ベビーケアルーム',
      en: 'Restrooms · Accessible Toilet · Baby Care Room',
      icons: ['restroom', 'wheelchair'],
    },
  })
}

// ============================================================================
// 3. Shop Interior Props & Menu Illustrations (Packed via Shop Press Atlas)
// ============================================================================

function dishMenuPrint(shop: BarchicaShop, idx: number): Print {
  return print(300, 420, (c, w, h) => {
    const rng = random(idx * 37 + 19)
    c.fillStyle = shop.style === 'kohaku' || shop.style === 'craftBeer' || shop.style === 'manno' ? '#1c1d22' : '#f7f0dc'
    c.fillRect(0, 0, w, h)
    const darkBg = shop.style === 'kohaku' || shop.style === 'craftBeer' || shop.style === 'manno'
    c.strokeStyle = darkBg ? '#d6b470' : '#7b3421'
    c.lineWidth = 4
    c.strokeRect(10, 10, w - 20, h - 20)
    label(c, shop.name, w * 0.5, 56, 30, darkBg ? '#fff5dc' : '#321e17', 800, 'center', w - 34)
    c.fillStyle = darkBg ? '#d6b470' : '#9c3624'
    c.fillRect(28, 86, w - 56, 3)

    const ellipse = (x: number, y: number, rx: number, ry: number, col: string) => {
      c.beginPath()
      c.ellipse(x, y, rx, ry, 0, 0, pi * 2)
      c.fillStyle = col
      c.fill()
    }
    // Stylized plated dish or wine/beer illustration
    ellipse(150, 224, 114, 78, darkBg ? '#2e3139' : '#4a3a33')
    ellipse(150, 220, 104, 70, shop.dish === 'noodles' ? '#c57d3e' : shop.dish === 'curry' ? '#9e5420' : '#fcf8ea')
    if (shop.dish === 'drinks') {
      for (const s of [-1, 1]) {
        const gx = 150 + s * 42
        c.fillStyle = '#d4a66a'
        c.fillRect(gx - 28, 162, 56, 116)
        c.fillStyle = s < 0 ? '#c47218' : '#7d2028'
        c.fillRect(gx - 24, 170, 48, 102)
        ellipse(gx, 166, 26, 12, '#fff9e6')
      }
    } else if (shop.dish === 'noodles') {
      for (let i = 0; i < 32; i++) {
        c.strokeStyle = '#fbe5a8'
        c.lineWidth = 3.5
        c.beginPath()
        c.ellipse(122 + rng() * 56, 196 + rng() * 48, 42, 13, rng() * 2, 0, 3.6)
        c.stroke()
      }
      ellipse(112, 218, 28, 24, '#fffce0')
      ellipse(112, 218, 14, 12, '#ee9b18')
    } else if (shop.dish === 'takoyaki') {
      for (let i = 0; i < 6; i++) {
        const tx = 104 + (i % 3) * 46
        const ty = 196 + Math.floor(i / 3) * 44
        ellipse(tx, ty, 20, 18, '#c87c34')
        ellipse(tx, ty - 5, 16, 10, '#5a2b16')
        ellipse(tx + 4, ty - 6, 8, 4, '#3e6e2c')
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const px = 86 + i * 32
        const py = 216 + Math.sin(i) * 10
        const col =
          shop.dish === 'fish'
            ? i % 2
              ? '#d44d35'
              : '#f49562'
            : shop.dish === 'dumplings'
              ? '#eeb862'
              : shop.dish === 'fried'
                ? '#d69032'
                : '#8f3b1e'
        ellipse(px, py, 19, 38, col)
        ellipse(px, py - 8, 12, 20, '#fff2cf44')
      }
    }
    label(c, shop.category, w * 0.5, 344, 24, darkBg ? '#f2cc84' : '#8d2d1d', 700, 'center', w - 34)
    label(c, shop.sub, w * 0.5, 382, 16, darkBg ? '#c8c4bc' : '#5e4b3e', 560, 'center', w - 34)
  })
}

function drawBottle(b: Shop, x: number, y: number, z: number, i: number) {
  const col = [0x354d2b, 0x6b2c1a, 0x455e5c, 0x524222, 0x242e28][i % 5]
  const h = 0.19 + (i % 3) * 0.022
  b.pipe(x, y, z, x, y + h, z, 0.088, col, glaze)
  b.pipe(x, y + h, z, x, y + h + 0.092, z, 0.038, col, glaze)
  b.pipe(x, y + 0.055, z, x, y + 0.145, z, 0.092, i % 4 ? ivory : 0xa62624)
}

function drawStool(b: Shop, x: number, z: number, seatColor: number) {
  b.round(x, 0.06, z, 0.28, 0.036, ironDark, steel)
  b.pipe(x, 0.08, z, x, 0.67, z, 0.056, ironDark, steel)
  b.round(x, 0.68, z, 0.34, 0.078, seatColor)
}

function drawPlatedDish(b: Shop, x: number, z: number, dish: BarchicaDish, idx: number) {
  if (dish === 'drinks') {
    b.pipe(x, 1.03, z, x, 1.19, z, 0.085, idx % 2 ? 0xd88820 : 0x7d2028, glaze)
    b.pipe(x, 1.19, z, x, 1.225, z, 0.088, ivory, glaze)
    return
  }
  if (dish === 'noodles' || dish === 'curry') {
    b.block(x, 1.072, z, 1, 1, 1, idx % 2 ? ivory : ironDark, glaze, 0, 0, 0, bowlGeo)
    b.round(x, 1.118, z, 0.22, 0.008, dish === 'curry' ? 0xb45c20 : 0xc68a44, glaze)
    b.round(x - 0.04, 1.132, z, 0.056, 0.016, ivory, glaze)
    return
  }
  b.round(x, 1.04, z, 0.24, 0.026, idx % 3 ? ivory : ironDark, glaze)
  for (const d of [-1, 0, 1]) {
    const col =
      dish === 'fish'
        ? d
          ? 0xdf7644
          : 0xb23e28
        : dish === 'fried' || dish === 'takoyaki'
          ? 0xdc9834
          : dish === 'dumplings'
            ? 0xecd096
            : 0x8f4022
    b.oval(x + d * 0.06, 1.074, z, 0.054, 0.044, 0.1, col, solid, 0.2)
  }
}

function drawLantern(b: Shop, x: number, y: number, z: number, color: number, r = 0.26, h = 0.42) {
  b.block(x, y, z, r, h, r, color, glow, 0, 0, 0, lanternGeo)
  for (const s of [-1, 1]) b.round(x, y + s * h * 0.5, z, r * 0.92, 0.036, ironDark, steel)
  for (let i = -2; i <= 2; i++) b.round(x, y + (i * h) / 6, z, r * 0.93, 0.008, 0x7c2f1d)
}

function drawQueueStanchions(b: Shop, w: number, rope: 'red' | 'blue', menu: Print, menuSide: -1 | 1 = -1) {
  // Strictly inside shop collision front (local z ∈ [-0.40, -0.10]) so zero grid clearance hit!
  const ropeCol = rope === 'blue' ? ropeBlue : ropeRed
  const span = Math.min(w - 1.2, 6.4)
  const count = Math.max(2, Math.round(span / 1.85) + 1)
  const zPost = -0.16
  for (let i = 0; i < count; i++) {
    const x = ((i / (count - 1)) - 0.5) * span
    // Skip doorway gap in center for wider shops
    if (count >= 4 && i === Math.floor(count / 2)) continue
    b.round(x, 0.025, zPost, 0.22, 0.034, chrome, steel)
    b.pipe(x, 0.04, zPost, x, 0.84, zPost, 0.044, chrome, steel)
    b.oval(x, 0.86, zPost, 0.068, 0.068, 0.068, chrome, steel)
    if (i > 0 && !(count >= 4 && (i === Math.floor(count / 2) || i - 1 === Math.floor(count / 2)))) {
      const prevX = (((i - 1) / (count - 1)) - 0.5) * span
      const midX = (prevX + x) / 2
      // Draped velvet rope in two segments
      b.pipe(prevX, 0.77, zPost, midX, 0.64, zPost, 0.03, ropeCol, solid)
      b.pipe(midX, 0.64, zPost, x, 0.77, zPost, 0.03, ropeCol, solid)
    }
  }
  // Wooden / dark iron menu easel stand tucked at z = -0.26
  const mx = menuSide * Math.min(w * 0.36, w / 2 - 0.56)
  b.block(mx, 0.04, -0.28, 0.52, 0.04, 0.32, ironDark, steel)
  b.block(mx, 0.66, -0.28, 0.055, 1.2, 0.055, ironDark, steel)
  b.block(mx, 1.18, -0.27, 0.64, 0.86, 0.05, darkWalnut, wood, 0, -0.14)
  b.stamp(menu, mx, 1.18, -0.232, 0.58, 0.8, 0, -0.14)
}

// ============================================================================
// 4. All 26 Bespoke Storefront Renderers
// ============================================================================

function drawCommonCounterInterior(
  b: Shop,
  w: number,
  depth: number,
  shop: BarchicaShop,
  idx: number,
  stain: number,
  counterTop: number,
  backWallCol: number,
  stoolCol: number,
) {
  const usableD = Math.min(depth - 0.12, 2.85)
  const backZ = -usableD
  const frontZ = -0.46
  const innerW = w - 0.16
  // Interior floor mat (y = 0.014..0.036) & upper interior soffit (y = 3.72..4.16)
  b.block(0, 0.025, (frontZ + backZ) / 2, innerW, 0.022, usableD - 0.46, darkWalnut, wood)
  b.block(0, 3.94, (frontZ + backZ) / 2, innerW, 0.44, usableD - 0.44, ceilCharcoal, ceilDarkMat)
  // Back wall & flanking side partition walls (cleanly offset from exterior)
  b.block(0, 1.9, backZ + 0.06, innerW, 3.64, 0.12, backWallCol, wallWarmMat)
  for (const s of [-1, 1]) {
    b.block(s * (w / 2 - 0.1), 2.1, -depth / 2, 0.16, 4.14, depth - 0.08, stain, wood)
  }
  // Full rear enclosing shell for deeper shops so zero interior void ever shows from oblique angles
  if (depth > usableD + 0.35) {
    b.block(0, 2.1, -(usableD + depth) / 2, w - 0.08, 4.16, depth - usableD - 0.08, ceilCharcoal, ceilDarkMat)
  }

  // Open bar counter (local z = -1.24) + stools + plated dishes + back-bar bottle shelves
  const counterW = Math.max(2.4, innerW - 1.1)
  b.block(0, 0.49, -1.24, counterW, 0.88, 0.5, stain, wood)
  b.block(0, 0.965, -1.24, counterW + 0.06, 0.072, 0.66, counterTop, wood)
  b.block(0, 0.895, -0.97, counterW - 0.1, 0.024, 0.036, warm, glow)
  b.block(0, 0.21, -0.94, counterW - 0.12, 0.032, 0.032, brass, steel)

  const nSeats = Math.min(11, Math.max(3, Math.floor(counterW / 0.84)))
  for (let i = 0; i < nSeats; i++) {
    const sx = ((i + 0.5) / nSeats - 0.5) * counterW
    drawStool(b, sx, -0.74, stoolCol)
    if (i % 2 === 0) drawPlatedDish(b, sx, -1.22, shop.dish, idx + i)
  }

  // Back bar stainless prep counter + illuminated double bottle/dish shelves
  b.block(0, 0.48, backZ + 0.38, counterW, 0.86, 0.44, 0x6c6f73, steel)
  b.block(0, 0.94, backZ + 0.38, counterW, 0.052, 0.52, chrome, steel)
  const bottles = Math.min(14, Math.floor(counterW / 0.42))
  for (const sy of [1.24, 1.76]) {
    b.block(0, sy, backZ + 0.3, counterW, 0.056, 0.34, stain, wood)
    b.block(0, sy - 0.042, backZ + 0.44, counterW - 0.1, 0.022, 0.034, warm, glow)
    for (let i = 0; i < bottles; i++) {
      const bx = ((i + 0.5) / bottles - 0.5) * (counterW - 0.24)
      drawBottle(b, bx, sy + 0.028, backZ + 0.3, idx + i)
    }
  }
  b.light(0, 1.65, backZ + 0.16, counterW, 2.3)
}

function drawReturnFace(b: Shop, w: number, depth: number, face: 'west' | 'north' | 'south', shop: BarchicaShop, menu: Print) {
  // Determine which local side (-X, +X, or -Z back) corresponds to the requested world return face
  // World outward normals for shop.yaw:
  // yaw=0 (+Z front): local -X is west (-X), local +X is east (+X)
  // yaw=π (-Z front): local +X is west (-X), local -X is east (+X)
  // yaw=+π/2 (+X front): local +X is north (-Z), local -X is south (+Z)
  // yaw=-π/2 (-X front): local -X is north (-Z), local +X is south (+Z)
  let sideSign: -1 | 1 = -1
  if (Math.abs(shop.yaw) < 0.1) sideSign = face === 'west' ? -1 : 1
  else if (Math.abs(Math.abs(shop.yaw) - pi) < 0.1) sideSign = face === 'west' ? 1 : -1
  else if (shop.yaw > 0.5) sideSign = face === 'north' ? 1 : -1
  else sideSign = face === 'south' ? 1 : -1

  const xFace = sideSign * (w / 2 - 0.04)
  const rot = sideSign * halfPi
  const span = depth - 0.6
  const midZ = -depth / 2
  // Warm timber vertical slat screen + framed menu lightbox + bronze sconce
  b.block(xFace, 2.08, midZ, 0.06, 4.02, span, darkWalnut, wood)
  const nSlats = Math.max(4, Math.floor(span / 0.36))
  for (let i = 0; i < nSlats; i++) {
    const sz = midZ + ((i + 0.5) / nSlats - 0.5) * (span - 0.3)
    b.block(xFace + sideSign * 0.036, 2.08, sz, 0.032, 3.68, 0.08, warmOak, wood)
  }
  // Framed illuminated menu poster on the return wall
  b.block(xFace + sideSign * 0.045, 1.56, midZ, 0.045, 1.26, 0.94, ironDark, steel)
  b.stamp(menu, xFace + sideSign * 0.074, 1.56, midZ, 0.86, 1.18, rot)
  b.block(xFace + sideSign * 0.055, 2.24, midZ, 0.06, 0.038, 0.9, warm, glow)
}

function drawShop(hall: Shop, shop: BarchicaShop, idx: number) {
  const cx = (shop.x0 + shop.x1) / 2
  const cz = (shop.z0 + shop.z1) / 2
  const alongZ = Math.abs(Math.sin(shop.yaw)) > 0.5
  const w = alongZ ? shop.z1 - shop.z0 : shop.x1 - shop.x0
  const depth = alongZ ? shop.x1 - shop.x0 : shop.z1 - shop.z0
  // Local frame origin sits right on the front collision plane (local z = 0),
  // facing outward along +Z; shop interior extends into local z ∈ [-depth, 0].
  const halfD = depth / 2
  const fx = cx + Math.sin(shop.yaw) * halfD
  const fz = cz + Math.cos(shop.yaw) * halfD
  const b = hall.at({ x: fx, z: fz, yaw: shop.yaw })
  const menu = dishMenuPrint(shop, idx)

  // Projecting alley blade sign (strictly at y = 2.86, z = -0.22 inside collision box!)
  const bladePrint = plaque(shop.name, '', shop.accent, '#fff6e4', 520, 124)
  const bladeX = w / 2 - 0.34
  b.block(bladeX, 2.86, -0.24, 0.072, 0.28, 0.44, ironDark, steel)
  for (const s of [-1, 1]) {
    b.stamp(bladePrint, bladeX + s * 0.044, 2.86, -0.24, 0.4, 0.24, s * halfPi)
  }

  // ---- BESPOKE ICON #1: フレンチおでん「赤白」コウハク (b2f_barchica_alley_03.jpg) ----
  if (shop.style === 'kohaku') {
    const navy = 0x141a28
    drawCommonCounterInterior(b, w, depth, shop, idx, 0x262934, ivory, 0x222530, 0x3a2a24)
    // Deep navy upper French fascia with gold calligraphy "Bienvenu en Kōhaku · Heureux mariage"
    b.block(0, 3.36, -0.52, w - 0.12, 1.32, 0.24, navy, wood)
    b.block(0, 2.68, -0.46, w - 0.16, 0.055, 0.12, brass, steel)
    b.block(0, 2.63, -0.48, w - 0.24, 0.03, 0.06, 0xffe4ad, glow)
    const frenchFascia = print(1024, 168, (c, cw, ch) => {
      c.fillStyle = '#141a28'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#c9a35f'
      c.lineWidth = 3
      c.strokeRect(8, 8, cw - 16, ch - 16)
      label(c, 'Bienvenu en Kōhaku   ·   Heureux mariage', cw * 0.5, ch * 0.36, ch * 0.34, '#e5c686', 600, 'center', cw * 0.92)
      label(c, 'フレンチおでん  「赤白」  コウハク', cw * 0.5, ch * 0.76, ch * 0.28, '#fff7e8', 800, 'center', cw * 0.86)
    })
    b.stamp(frenchFascia, 0, 3.36, -0.375, Math.min(w - 0.4, 11.4), 1.04)

    // Glowing side "Le Vin / Kōhaku" navy panel with white grape cluster icon
    const leVin = print(320, 520, (c, cw, ch) => {
      c.fillStyle = '#121826'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#c9a35f'
      c.lineWidth = 3
      c.strokeRect(10, 10, cw - 20, ch - 20)
      // White grape cluster with one crimson berry (exact photo detail!)
      const berries = [
        [0.44, 0.18], [0.52, 0.18], [0.58, 0.2],
        [0.4, 0.24], [0.48, 0.24], [0.56, 0.25],
        [0.44, 0.3], [0.52, 0.31], [0.48, 0.36],
      ]
      berries.forEach(([bx, by], bi) => {
        c.fillStyle = bi === 2 ? '#d9282f' : '#ffffff'
        c.beginPath()
        c.arc(cw * bx, ch * by, 13, 0, pi * 2)
        c.fill()
      })
      label(c, 'Le Vin', cw * 0.5, ch * 0.54, 54, '#fff8ea', 700, 'center', cw * 0.84)
      label(c, 'Rouge et Blanc', cw * 0.5, ch * 0.65, 22, '#e2d2b0', 550, 'center', cw * 0.84)
      label(c, 'Champagne', cw * 0.5, ch * 0.72, 22, '#e2d2b0', 550, 'center', cw * 0.84)
      label(c, 'Kōhaku', cw * 0.5, ch * 0.86, 48, '#d92c34', 800, 'center', cw * 0.84)
    })
    b.block(-w / 2 + 1.15, 1.38, -0.52, 1.65, 2.58, 0.22, navy, wood)
    b.stamp(leVin, -w / 2 + 1.15, 1.42, -0.385, 1.38, 2.24)

    // Twin illuminated floor-to-lintel glass wine-bottle display towers flanking doorway!
    for (const wx of [-w / 2 + 2.45, w / 2 - 1.25]) {
      b.block(wx, 1.36, -0.58, 0.92, 2.54, 0.36, ironDark, steel)
      b.block(wx, 1.36, -0.44, 0.82, 2.44, 0.03, 0xd4e2e6, windowGlass)
      b.block(wx, 1.36, -0.72, 0.82, 2.42, 0.03, 0xffe4ad, glow)
      for (let row = 0; row < 7; row++) {
        const wy = 0.34 + row * 0.32
        b.block(wx, wy, -0.58, 0.84, 0.028, 0.28, brass, steel)
        for (const dx of [-0.24, 0, 0.24]) {
          b.pipe(wx + dx - 0.04, wy + 0.04, -0.56, wx + dx + 0.05, wy + 0.24, -0.56, 0.072, row % 2 ? 0x2d4628 : 0x5c241b, glaze)
        }
      }
    }
    // Tall black-framed glass entrance with translucent strip-curtain sheen + wine-list chalkboard
    b.block(0.5, 1.36, -0.48, w - 5.4, 2.52, 0.03, 0xc8dde0, windowGlass)
    for (const sx of [-1.6, 0.5, 2.6]) {
      b.block(sx, 1.36, -0.46, 0.06, 2.54, 0.08, ironDark, steel)
    }
    // Warm pendant globe lights inside Kohaku
    for (let i = -3; i <= 3; i++) {
      b.pipe(i * 1.4, 3.7, -1.15, i * 1.4, 2.35, -1.15, 0.016, ironDark, steel)
      b.oval(i * 1.4, 2.26, -1.15, 0.22, 0.22, 0.22, 0xffdf9e, glow)
    }
    drawQueueStanchions(b, w, 'blue', menu, -1)
  }

  // ---- BESPOKE ICON #2: 松葉 (b2f_barchica_alley_05.jpg) ----
  else if (shop.style === 'matsuba') {
    drawCommonCounterInterior(b, w, depth, shop, idx, darkWalnut, 0xd6a874, 0x2c2520, 0x3b2c22)
    // Dark charcoal brick upper facade + glowing white kanji sign "串かつ 松葉"
    b.block(0, 3.42, -0.52, w - 0.12, 1.24, 0.22, darkBrick, brickDarkMat)
    const matsubaSign = print(760, 148, (c, cw, ch) => {
      c.fillStyle = '#2b2523'
      c.fillRect(0, 0, cw, ch)
      // Subtle brick mortar lines
      c.strokeStyle = '#1f1b19'
      c.lineWidth = 2
      for (let y = 24; y < ch; y += 26) {
        c.beginPath()
        c.moveTo(0, y)
        c.lineTo(cw, y)
        c.stroke()
      }
      // White diamond Matsuba emblem
      c.save()
      c.translate(cw * 0.22, ch * 0.5)
      c.rotate(pi / 4)
      c.fillStyle = '#ffffff'
      c.fillRect(-24, -24, 48, 48)
      c.fillStyle = '#2b2523'
      c.fillRect(-10, -10, 20, 20)
      c.restore()
      c.shadowColor = '#fff6df'
      c.shadowBlur = 10
      label(c, '串かつ 松葉', cw * 0.58, ch * 0.52, 74, '#ffffff', 900, 'center', cw * 0.62)
      c.shadowBlur = 0
    })
    b.stamp(matsubaSign, 0, 3.42, -0.39, Math.min(w - 1.2, 6.2), 0.94)

    // Signature deep forest-green noren (#183020) with golden geometric diamond band
    b.block(0, 2.74, -0.45, w - 0.24, 0.055, 0.07, brass, steel)
    const norenPanels = Math.max(6, Math.floor((w - 0.4) / 0.88))
    const norenArt = print(1024, 240, (c, cw, ch) => {
      c.fillStyle = '#183020'
      c.fillRect(0, 0, cw, ch)
      // Gold diamond crest lattice band across upper edge (exact photo motif!)
      c.strokeStyle = '#dfc382'
      c.lineWidth = 5
      for (let x = 24; x < cw; x += 64) {
        c.beginPath()
        c.moveTo(x, 14)
        c.lineTo(x + 28, 38)
        c.lineTo(x, 62)
        c.lineTo(x - 28, 38)
        c.closePath()
        c.stroke()
      }
      label(c, '串かつ     松葉     大阪名物     串かつ     松葉', cw * 0.5, ch * 0.68, 56, '#f6ebd0', 800, 'center', cw * 0.94)
    })
    for (let i = 0; i < norenPanels; i++) {
      const nx = ((i + 0.5) / norenPanels - 0.5) * (w - 0.4)
      b.block(nx, 2.26, -0.44, (w - 0.4) / norenPanels - 0.04, 0.92, 0.032, 0x183020, norenMat)
    }
    b.stamp(norenArt, 0, 2.26, -0.41, w - 0.46, 0.88)
    b.block(0, 2.78, -0.48, w - 0.36, 0.032, 0.06, 0xffe4ad, glow)
    drawQueueStanchions(b, w, 'red', menu, 1)
  }

  // ---- BESPOKE ICON #3: クラフトビア マーケット (b2f_barchica_alley_04.jpg) ----
  else if (shop.style === 'craftBeer') {
    drawCommonCounterInterior(b, w, depth, shop, idx, 0x3c342e, warmOak, 0x26282a, 0x4b382a)
    // Matte charcoal-slate fascia + bright teal/lime neon "CRAFT BEER MARKET"
    b.block(0, 3.36, -0.52, w - 0.12, 1.32, 0.24, 0x2d3332, steel)
    const beerFascia = print(860, 148, (c, cw, ch) => {
      c.fillStyle = '#2d3332'
      c.fillRect(0, 0, cw, ch)
      c.shadowColor = '#66ffaa'
      c.shadowBlur = 14
      label(c, 'CRAFT BEER', cw * 0.36, ch * 0.52, 68, '#72e8ff', 900, 'center', cw * 0.54)
      label(c, 'MARKET', cw * 0.78, ch * 0.52, 68, '#d4ff66', 900, 'center', cw * 0.36)
      c.shadowBlur = 0
    })
    b.stamp(beerFascia, 0, 3.34, -0.375, Math.min(w - 0.5, 7.6), 0.96)

    // Matte-black dome pendant lamps over open tap bar (exact photo detail!)
    const nLamps = Math.max(4, Math.floor(w / 2.1))
    for (let i = 0; i < nLamps; i++) {
      const lx = ((i + 0.5) / nLamps - 0.5) * (w - 1.2)
      b.pipe(lx, 3.7, -1.1, lx, 2.48, -1.1, 0.018, ironDark, steel)
      b.block(lx, 2.34, -1.1, 0.42, 0.28, 0.42, portalBlack, steel, 0, 0, 0, domeGeo)
      b.round(lx, 2.2, -1.1, 0.34, 0.026, 0xffe4a8, glow)
    }
    // Row of tap-list chalkboards across back wall
    const chalk = print(760, 180, (c, cw, ch) => {
      c.fillStyle = '#1d1f21'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#73583c'
      c.lineWidth = 6
      c.strokeRect(6, 6, cw - 12, ch - 12)
      label(c, 'TODAY’S CRAFT BEER 30 TAPS · IPA · STOUT · PILSNER · WEIZEN', cw * 0.5, ch * 0.32, 26, '#f6f2e6', 700, 'center', cw - 36)
      label(c, 'ON TAP: OSAKA PALE ALE · KYOTO MATCHA IPA · MINOH STOUT · SAISON', cw * 0.5, ch * 0.68, 22, '#9ce8d6', 550, 'center', cw - 36)
    })
    b.stamp(chalk, 0, 2.42, -2.56, Math.min(w - 1.4, 7.2), 0.88)
    // Stainless steel beer kegs tucked inside pub perimeter
    for (const kx of [-w / 2 + 0.9, w / 2 - 0.9]) {
      b.round(kx, 0.34, -0.78, 0.42, 0.62, chrome, steel)
    }
    drawQueueStanchions(b, w, 'red', menu, 1)
  }

  // ---- BESPOKE ICON #4: やきにく萬野 (b2f_barchica_alley_06.jpg) ----
  else if (shop.style === 'manno') {
    drawCommonCounterInterior(b, w, depth, shop, idx, 0x262220, 0xe8dfd2, 0x1e1d20, 0x6b3a2c)
    // Glossy black subway-tile pier on right + glowing vertical calligraphy "やきにく 萬野"
    const pierW = Math.min(2.6, w * 0.28)
    const pierX = w / 2 - pierW / 2 - 0.12
    b.block(pierX, 2.02, -0.58, pierW, 3.92, 0.32, glossBlack, tileGlossMat)
    const mannoVert = print(280, 680, (c, cw, ch) => {
      c.fillStyle = '#151518'
      c.fillRect(0, 0, cw, ch)
      // Subway tile grout grid
      c.strokeStyle = '#2d2e34'
      c.lineWidth = 2
      for (let y = 0; y < ch; y += 32) {
        c.beginPath()
        c.moveTo(0, y)
        c.lineTo(cw, y)
        c.stroke()
      }
      c.shadowColor = '#fff2c4'
      c.shadowBlur = 18
      const chars = ['や', 'き', 'に', 'く', '萬', '野']
      chars.forEach((chStr, ci) => {
        const big = ci >= 4
        label(c, chStr, cw * 0.5, 76 + ci * (big ? 118 : 74) + (big ? 36 : 0), big ? 112 : 62, '#fffdf5', 900, 'center', cw * 0.86)
      })
      c.shadowBlur = 0
    })
    b.stamp(mannoVert, pierX, 2.06, -0.4, pierW - 0.16, 3.24)

    // Upper dark charcoal fascia across open left bay + Edison string bulb festoon (exact photo cue!)
    const openW = w - pierW - 0.24
    const openCx = -pierW / 2
    b.block(openCx, 3.44, -0.52, openW, 1.18, 0.24, glossBlack, tileGlossMat)
    const mannoTop = plaque('やきにく萬野', 'HORUMON & WAGYU YAKINIKU', '#18181b', '#fff5dc', 640, 128)
    b.stamp(mannoTop, openCx, 3.44, -0.375, Math.min(openW - 0.4, 5.2), 0.78)
    // Festoon string of glowing warm amber Edison filament bulbs
    b.pipe(openCx - openW / 2 + 0.2, 2.74, -0.48, openCx + openW / 2 - 0.2, 2.74, -0.48, 0.016, ironDark, steel)
    const nBulbs = Math.max(6, Math.floor(openW / 0.56))
    for (let i = 0; i < nBulbs; i++) {
      const bx = openCx + ((i + 0.5) / nBulbs - 0.5) * (openW - 0.4)
      b.oval(bx, 2.66, -0.48, 0.09, 0.12, 0.09, 0xffd278, glow)
    }
    drawQueueStanchions(b, w, 'red', menu, -1)
  }

  // ---- BESPOKE ICON #5: 宮崎酒場 ゑびす (b2f_barchica_alley_02.jpg) ----
  else if (shop.style === 'ebisu') {
    drawCommonCounterInterior(b, w, depth, shop, idx, darkWalnut, warmOak, 0x2d241e, 0x453024)
    b.block(0, 3.38, -0.52, w - 0.12, 1.28, 0.24, 0x2d221c, wood)
    const ebisuHead = plaque('宮崎酒場 ゑびす', 'MIYAZAKI CHARCOAL GRILL & SHOCHU', '#281e18', '#fff4dc', 680, 134)
    b.stamp(ebisuHead, 0, 3.38, -0.375, Math.min(w - 0.8, 6.0), 0.86)
    // Iconic deep indigo-navy noren with bold white script (exact photo left foreground!)
    b.block(0, 2.72, -0.45, w - 0.4, 0.055, 0.07, brass, steel)
    const nNoren = Math.max(5, Math.floor((w - 1.6) / 0.92))
    for (let i = 0; i < nNoren; i++) {
      const nx = -0.4 + ((i + 0.5) / nNoren - 0.5) * (w - 2.0)
      b.block(nx, 2.18, -0.44, (w - 2.0) / nNoren - 0.04, 1.02, 0.034, 0x1d2d45, norenMat)
    }
    const ebisuNoren = plaque('宮崎酒場   ゑびす', '', '', '#ffffff', 720, 180)
    b.stamp(ebisuNoren, -0.4, 2.18, -0.405, Math.min(w - 2.4, 5.4), 0.78)
    // Glowing warm orange-red vertical lightbox lantern on right flank (exact photo detail!)
    const lx = w / 2 - 0.85
    b.block(lx, 1.78, -0.48, 0.42, 1.48, 0.24, 0xe85a1c, glow)
    const lanternText = print(128, 420, (c, cw, ch) => {
      c.fillStyle = '#f26b1d'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#3b1a0c'
      c.lineWidth = 6
      c.strokeRect(6, 6, cw - 12, ch - 12)
      ;['宮', '崎', '地', '鶏', 'ゑ', 'び', 'す'].forEach((chStr, ci) => {
        label(c, chStr, cw * 0.5, 42 + ci * 54, 42, '#fff8e2', 900, 'center', cw * 0.84)
      })
    })
    b.stamp(lanternText, lx, 1.78, -0.34, 0.38, 1.4)
    drawQueueStanchions(b, w, 'red', menu, -1)
  }

  // ---- BESPOKE ICON #6: 人類みな麺類 Premium (Modern Dark Ramen Bar) ----
  else if (shop.style === 'ramenModern') {
    drawCommonCounterInterior(b, w, depth, shop, idx, portalBlack, 0x3b3836, 0x1c1d21, 0x2a2b30)
    b.block(0, 3.36, -0.52, w - 0.12, 1.32, 0.24, portalBlack, steel)
    const ramenSign = print(840, 160, (c, cw, ch) => {
      c.fillStyle = '#16171b'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#d4af5c'
      c.fillRect(24, ch - 14, cw - 48, 4)
      label(c, '人類みな麺類', cw * 0.42, ch * 0.46, 68, '#ffffff', 900, 'center', cw * 0.68)
      label(c, 'Premium', cw * 0.83, ch * 0.52, 46, '#e3be6b', 700, 'center', cw * 0.26)
    })
    b.stamp(ramenSign, 0, 3.38, -0.375, Math.min(w - 0.5, 7.6), 0.96)
    // Sleek dark-framed glass ramen facade with warm pendant spotlights
    for (const s of [-1, 1]) {
      b.block(s * (w * 0.34), 1.36, -0.48, w * 0.26, 2.54, 0.03, 0xb8cdd4, windowGlass)
      b.block(s * (w * 0.34), 2.66, -0.46, w * 0.28, 0.06, 0.08, brass, steel)
      drawLantern(b, s * (w * 0.2), 2.26, -0.62, 0xffd282, 0.24, 0.36)
    }
    drawQueueStanchions(b, w, 'red', menu, -1)
  }

  // ---- BESPOKE ICON #7: 銀座 篝 / 本町製麺所 天 (Refined Pale Hinoki & Plaster Ramen/Udon) ----
  else if (shop.style === 'ramenHinoki') {
    drawCommonCounterInterior(b, w, depth, shop, idx, lightHinoki, 0xe8d5b2, 0xeae0ce, darkWalnut)
    b.block(0, 3.38, -0.52, w - 0.12, 1.28, 0.24, 0xeee6d6, wallWarmMat)
    b.block(0, 2.72, -0.46, w - 0.16, 0.06, 0.12, lightHinoki, wood)
    const hinokiSign = plaque(shop.name, shop.sub, '#f2ead9', '#2b221a', 680, 140)
    b.stamp(hinokiSign, 0, 3.38, -0.375, Math.min(w - 0.6, 5.8), 0.92)
    // Vertical hinoki wood lattice flank screens + crisp noren
    for (const s of [-1, 1]) {
      const fxSide = s * (w / 2 - 1.1)
      for (let j = -4; j <= 4; j++) {
        b.block(fxSide + j * 0.17, 1.38, -0.46, 0.055, 2.58, 0.08, lightHinoki, wood)
      }
    }
    const nCol = shop.norenColor ?? 0xf4ecd8
    const nInk = nCol > 0x999999 ? '#261e18' : '#fff7e8'
    b.block(0, 2.68, -0.45, w - 3.6, 0.048, 0.06, bronze, steel)
    for (let i = -2; i <= 2; i++) {
      b.block(i * 0.68, 2.24, -0.44, 0.62, 0.82, 0.032, nCol, norenMat)
    }
    b.stamp(plaque(shop.name, '', '', nInk, 560, 140), 0, 2.24, -0.405, Math.min(w - 4.0, 3.3), 0.64)
    drawQueueStanchions(b, w, shop.ropeColor ?? 'red', menu, 1)
  }

  // ---- BESPOKE ICON #8: 旧ヤム鐵道 (Retro Train Dining-Car Spice Curry) ----
  else if (shop.style === 'retroTrain') {
    const trainGreen = 0x223b2c
    drawCommonCounterInterior(b, w, depth, shop, idx, 0x5c3622, 0xd4a36a, 0x2d221c, 0x7c2d22)
    b.block(0, 3.38, -0.52, w - 0.12, 1.28, 0.24, trainGreen, steel)
    b.block(0, 2.74, -0.46, w - 0.14, 0.075, 0.14, brass, steel)
    const trainHead = print(780, 148, (c, cw, ch) => {
      c.fillStyle = '#223b2c'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#d4af5c'
      c.lineWidth = 4
      c.strokeRect(8, 8, cw - 16, ch - 16)
      label(c, '旧ヤム鐵道', cw * 0.5, ch * 0.44, 64, '#fff4d8', 900, 'center', cw * 0.86)
      label(c, 'DINING CAR SPICE CURRY  ·  OSAKA', cw * 0.5, ch * 0.8, 24, '#e0c07c', 650, 'center', cw * 0.86)
    })
    b.stamp(trainHead, 0, 3.38, -0.375, Math.min(w - 0.6, 7.2), 0.96)
    // Train carriage wainscot + brass-trimmed coach windows flanking entrance
    for (const s of [-1, 1]) {
      const wx = s * (w / 2 - 1.9)
      b.block(wx, 0.52, -0.48, 2.6, 0.98, 0.14, trainGreen, steel)
      b.block(wx, 1.04, -0.46, 2.64, 0.06, 0.16, brass, steel)
      b.block(wx, 1.84, -0.48, 2.5, 1.54, 0.03, 0xd4e2dc, windowGlass)
      for (const dx of [-1.25, 0, 1.25]) b.block(wx + dx, 1.84, -0.46, 0.08, 1.58, 0.1, 0x5c3622, wood)
      b.oval(wx, 2.28, -0.68, 0.26, 0.26, 0.26, 0xffe2a2, glow)
    }
    drawQueueStanchions(b, w, 'red', menu, -1)
  }

  // ---- BESPOKE ICON #9: Sushi Bar (鮨ト酒 日々晴々) ----
  else if (shop.style === 'sushiBar') {
    drawCommonCounterInterior(b, w, depth, shop, idx, lightHinoki, 0xeddab8, 0x263445, 0x2c3c4e)
    b.block(0, 3.38, -0.52, w - 0.12, 1.28, 0.24, 0x223244, wood)
    b.stamp(plaque(shop.name, shop.sub, '#223244', '#fff7e4', 720, 138), 0, 3.38, -0.375, Math.min(w - 0.6, 6.8), 0.92)
    // White sushi noren + warm paper lanterns
    b.block(0, 2.7, -0.45, w - 0.6, 0.05, 0.065, brass, steel)
    const panels = Math.max(5, Math.floor((w - 0.8) / 1.05))
    for (let i = 0; i < panels; i++) {
      const nx = ((i + 0.5) / panels - 0.5) * (w - 0.8)
      b.block(nx, 2.24, -0.44, (w - 0.8) / panels - 0.04, 0.84, 0.032, 0xf4ead4, norenMat)
    }
    b.stamp(plaque('鮨ト酒  日々晴々', '', '', '#1f2d3e', 680, 148), 0, 2.24, -0.405, Math.min(w - 1.2, 5.4), 0.68)
    for (const s of [-1, 1]) drawLantern(b, s * (w / 2 - 0.72), 2.15, -0.54, 0xfff0c8, 0.26, 0.42)
    drawQueueStanchions(b, w, 'blue', menu, 1)
  }

  // ---- BESPOKE ICON #10: European Bistro & Wine Bar (オステリア・ガウダンテ / ギョクロ) ----
  else if (shop.style === 'bistroWine') {
    const wallCol = idx % 2 ? 0x622f24 : 0x4b2422
    drawCommonCounterInterior(b, w, depth, shop, idx, darkWalnut, warmOak, 0x34241e, 0x692b24)
    b.block(0, 3.38, -0.52, w - 0.12, 1.28, 0.24, wallCol, brickDarkMat)
    b.block(0, 2.72, -0.46, w - 0.14, 0.06, 0.12, brass, steel)
    b.stamp(plaque(shop.name, shop.sub, shop.accent, '#fff5df', 760, 144), 0, 3.38, -0.375, Math.min(w - 0.6, 7.6), 0.94)
    // Mullioned bistro windows + warm brass cone pendants
    for (const s of [-1, 1]) {
      const wx = s * (w / 2 - 1.8)
      b.block(wx, 1.4, -0.48, 2.4, 2.48, 0.03, 0xd0dfe4, windowGlass)
      for (const dx of [-1.2, 0, 1.2]) b.block(wx + dx, 1.4, -0.46, 0.06, 2.52, 0.08, ironDark, steel)
      b.block(wx, 0.88, -0.46, 2.46, 0.06, 0.08, ironDark, steel)
      b.pipe(wx, 3.68, -1.0, wx, 2.38, -1.0, 0.016, ironDark, steel)
      b.block(wx, 2.26, -1.0, 0.34, 0.22, 0.34, brass, steel, 0, 0, 0, domeGeo)
      b.round(wx, 2.15, -1.0, 0.28, 0.024, 0xffe4aa, glow)
    }
    drawQueueStanchions(b, w, 'blue', menu, idx % 2 ? -1 : 1)
  }

  // ---- BESPOKE ICON #11: Yakiniku Dark (焼肉トラジ) ----
  else if (shop.style === 'yakinikuDark') {
    drawCommonCounterInterior(b, w, depth, shop, idx, 0x2b201c, 0x403632, 0x221b18, 0x5c2d24)
    b.block(0, 3.38, -0.52, w - 0.12, 1.28, 0.24, 0x261d1a, wood)
    b.block(0, 2.74, -0.46, w - 0.14, 0.065, 0.12, brass, steel)
    b.stamp(plaque(shop.name, shop.sub, '#241b18', '#f6d694', 680, 138), 0, 3.38, -0.375, Math.min(w - 0.6, 6.2), 0.92)
    // Horizontal walnut louver screen flanking upscale entrance
    for (const s of [-1, 1]) {
      const fxSide = s * (w / 2 - 1.4)
      for (let j = 0; j < 11; j++) {
        b.block(fxSide, 0.36 + j * 0.22, -0.48, 2.1, 0.065, 0.09, warmOak, wood)
      }
      b.block(fxSide, 1.44, -0.56, 2.0, 2.3, 0.03, 0xffd896, glow)
    }
    drawQueueStanchions(b, w, 'red', menu, -1)
  }

  // ---- BESPOKE ICON #12: Korean Pocha (韓国酒場 コッキオ) & Asian Bistro (蘭亭 / クンテープ / 鼎's) ----
  else if (shop.style === 'koreanPocha' || shop.style === 'asianBistro') {
    const isThai = shop.id === 'krungTep'
    const trimCol = isThai ? 0x1e5642 : 0x92231c
    drawCommonCounterInterior(b, w, depth, shop, idx, darkWalnut, warmOak, 0x2d211d, trimCol)
    b.block(0, 3.38, -0.52, w - 0.12, 1.28, 0.24, trimCol, wood)
    b.block(0, 2.74, -0.46, w - 0.14, 0.055, 0.12, brass, steel)
    b.stamp(plaque(shop.name, shop.sub, shop.accent, '#fff5dc', 720, 140), 0, 3.38, -0.375, Math.min(w - 0.5, 6.8), 0.92)
    // Glowing Asian red/gold lanterns along front eaves
    const nLant = Math.max(3, Math.floor(w / 2.2))
    for (let i = 0; i < nLant; i++) {
      const lx = ((i + 0.5) / nLant - 0.5) * (w - 1.4)
      drawLantern(b, lx, 2.36, -0.5, isThai ? 0xffd578 : i % 2 ? 0xe54824 : 0xffdf9e, 0.26, 0.38)
    }
    drawQueueStanchions(b, w, 'red', menu, idx % 2 ? -1 : 1)
  }

  // ---- BESPOKE ICON #13: Classic Osaka Izakaya Noren (徳田酒店 / 権兵衛 / 豊祝 / いづも / ふじ子 / やまちゃん / ジャックとマチルダ / たまちゃん / ウッチャン) ----
  else {
    const nCol = shop.norenColor ?? 0x1e2c44
    const lightCloth = nCol > 0x888888
    const woodTone = idx % 2 ? darkWalnut : 0x62422b
    drawCommonCounterInterior(b, w, depth, shop, idx, woodTone, 0xd4a46e, 0x2c231c, 0x4a2f24)
    b.block(0, 3.38, -0.52, w - 0.12, 1.28, 0.24, woodTone, wood)
    b.block(0, 2.75, -0.46, w - 0.16, 0.048, 0.1, brass, steel)
    b.block(0, 2.7, -0.48, w - 0.28, 0.028, 0.06, 0xffe4ab, glow)
    b.stamp(plaque(shop.name, shop.sub, shop.accent, '#fff6e0', 760, 142), 0, 3.38, -0.375, Math.min(w - 0.5, 7.2), 0.92)

    // Traditional segmented cloth noren hanging from brass rod
    b.block(0, 2.66, -0.45, w - 0.5, 0.046, 0.065, brass, steel)
    const nPanels = Math.max(4, Math.floor((w - 0.7) / 0.96))
    for (let i = 0; i < nPanels; i++) {
      const nx = ((i + 0.5) / nPanels - 0.5) * (w - 0.7)
      b.block(nx, 2.24, -0.44, (w - 0.7) / nPanels - 0.04, 0.78, 0.032, nCol, norenMat)
    }
    b.stamp(
      plaque(shop.name, '', '', lightCloth ? '#281d18' : '#fff4da', 720, 148),
      0,
      2.24,
      -0.405,
      Math.min(w - 1.1, 5.4),
      0.64,
    )
    // Flanking warm chochin paper lanterns
    for (const s of [-1, 1]) {
      drawLantern(b, s * (w / 2 - 0.65), 2.1, -0.55, idx % 3 === 0 ? 0xe45224 : 0xffe3a4, 0.27, 0.44)
    }
    drawQueueStanchions(b, w, shop.ropeColor ?? 'red', menu, idx % 2 ? -1 : 1)
  }

  // Optional return facades on island / end-cap corners
  if (shop.returnFaces) {
    for (const face of shop.returnFaces) {
      drawReturnFace(b, w, depth, face, shop, menu)
    }
  }
}

// ============================================================================
// 5. Service Alcoves (Smoking Rooms, Restrooms, East Guide & Touch Kiosk)
// ============================================================================

function drawAlcove(b: Batch, detail: Batch, alcove: BarchicaAlcove) {
  const cx = (alcove.x0 + alcove.x1) / 2
  const cz = (alcove.z0 + alcove.z1) / 2
  const w = alcove.x1 - alcove.x0
  const d = alcove.z1 - alcove.z0
  const dir = Math.cos(alcove.yaw) // +1 faces +Z, -1 faces -Z
  const frontZ = dir > 0 ? alcove.z1 : alcove.z0
  const insetZ = frontZ - dir * 0.42

  // Opaque structural backing core behind inset front
  const backD = d - 0.46
  b.block(cx, 2.1, frontZ - dir * (0.44 + backD / 2), w - 0.04, 4.18, backD, 0x332d28, ceilDarkMat)

  if (alcove.kind === 'smoking') {
    // Dark bronze mullioned frosted-glass smoking lounge (exact B2F floorplan feature)
    b.block(cx, 3.42, insetZ - dir * 0.08, w - 0.08, 1.24, 0.16, portalBlack, steel)
    b.block(cx, 1.38, insetZ - dir * 0.02, w - 0.24, 2.54, 0.04, ARCH_GLASS_COLOR, smokeGlassMat)
    b.block(cx, 1.38, insetZ - dir * 0.26, w - 0.4, 2.4, 0.04, 0x3b3530, wallWarmMat)
    b.block(cx, 2.66, insetZ - dir * 0.18, w - 0.4, 0.04, 0.08, 0xffe4ac, glow)
    for (const s of [-1, 1]) {
      b.block(cx + s * (w / 2 - 0.12), 1.4, insetZ - dir * 0.02, 0.14, 2.64, 0.14, bronze, steel)
    }
    umedaWallSign(b, {
      x: cx,
      y: 3.36,
      z: insetZ + dir * 0.04,
      w: Math.min(w - 0.4, 2.5),
      h: 0.56,
      rot: alcove.yaw,
      theme: 'osc',
      name: `Barchica Smoking ${alcove.id}`,
      face: { jp: alcove.jp, en: alcove.en },
    })
    return
  }

  if (alcove.kind === 'restroom') {
    // Note: for wideRestroom (x ∈ [13.4, 23.9]), x ∈ [17.6, 23.9] sits behind Gonbe;
    // draw visible restroom entry doors cleanly inside the unobstructed left span x ∈ [13.4, 17.6]!
    const visX0 = alcove.x0
    const visX1 = Math.min(alcove.x1, 17.55)
    const visW = visX1 - visX0
    const visCx = (visX0 + visX1) / 2
    b.block(visCx, 3.42, insetZ - dir * 0.08, visW - 0.06, 1.24, 0.16, 0xddd4c4, wallWarmMat)
    for (const [dx, col, jp] of [
      [-visW * 0.24, 0x325273, '男性 MEN'],
      [visW * 0.24, 0x943840, '女性 WOMEN'],
    ] as const) {
      const px = visCx + dx
      b.block(px, 1.24, insetZ - dir * 0.04, 1.38, 2.44, 0.1, bronze, steel)
      b.block(px, 1.22, insetZ - dir * 0.08, 1.22, 2.34, 0.04, 0x5c4a3c, wood)
      b.block(px, 2.34, insetZ - dir * 0.02, 1.22, 0.036, 0.04, 0xffe4ad, glow)
      const plate = signMaterial(
        `barchica-wide-wc-${jp}`,
        1.1,
        0.3,
        (c, cw, ch) => {
          c.fillStyle = '#' + col.toString(16).padStart(6, '0')
          c.fillRect(0, 0, cw, ch)
          label(c, jp, cw * 0.5, ch * 0.52, ch * 0.44, '#ffffff', 750, 'center', cw * 0.88)
        },
        { pxPerMeter: 300, maxW: 320, maxH: 112, name: `Barchica WC ${jp}`, theme: 'osc', texts: [jp] },
      )
      b.wall(px, 2.66, insetZ + dir * 0.02, 1.1, 0.3, alcove.yaw, plate)
    }
    umedaWallSign(b, {
      x: visCx,
      y: 3.42,
      z: insetZ + dir * 0.05,
      w: Math.min(visW - 0.3, 3.2),
      h: 0.54,
      rot: alcove.yaw,
      theme: 'osc',
      name: 'Barchica Wide Restrooms',
      face: { jp: 'お手洗', en: 'RESTROOMS', icons: ['restroom'] },
    })
    return
  }

  // East Guide & Slanted Touch Kiosk Niche (x ∈ [118.0, 125.9], z ∈ [-95.9, -89.4])
  // Recreates the matte-black slanted interactive kiosk from b2f_barchica_alley_01.jpg!
  b.block(cx, 2.1, insetZ - dir * 0.08, w - 0.08, 4.16, 0.16, 0x262321, wallWarmMat)
  // Warm oak vertical slat backdrop
  const nSlats = 16
  for (let i = 0; i < nSlats; i++) {
    const sx = alcove.x0 + 0.3 + ((i + 0.5) / nSlats) * (w - 0.6)
    b.block(sx, 2.1, insetZ - dir * 0.01, 0.12, 3.92, 0.05, warmOak, wood)
  }
  b.block(cx, 4.08, insetZ + dir * 0.02, w - 0.3, 0.04, 0.06, 0xffe2a4, glow)

  // Large backlit 26-tenant Barchica directory board on left half
  const guideMat = directoryBoardMat(3.4, 2.05)
  b.block(cx - 1.35, 1.88, insetZ + dir * 0.06, 3.52, 2.17, 0.08, portalBlack, steel)
  b.wall(cx - 1.35, 1.88, insetZ + dir * 0.112, 3.4, 2.05, alcove.yaw, guideMat)

  // Matte-black slanted touchscreen kiosk on right half (strictly inside z ≤ -89.4!)
  const kx = cx + 2.15
  const kz = frontZ - dir * 0.24
  detail.block(kx, 0.46, kz, 1.08, 0.9, 0.38, portalBlack, steel)
  detail.block(kx, 1.02, kz + dir * 0.04, 1.12, 0.14, 0.48, 0x323438, steel, 0, -0.42 * dir)
  const kScreen = kioskScreenMat(0.96, 0.56)
  detail.block(kx, 1.12, kz + dir * 0.06, 0.96, 0.56, 0.01, 0xffffff, kScreen, alcove.yaw, -0.42 * dir)
  contact(b, kx, 0.01, kz, 1.32, 0.54)
}

// ============================================================================
// 6. Main Entry Point
// ============================================================================

export function addLucuaBarchica(root: T.Object3D) {
  refreshBarchicaMaterials()
  const group = new T.Group()
  group.name = 'LUCUA Barchica B2'
  group.position.y = LUCUA_B2_Y
  root.add(group)

  const shellBatch = new Batch(group)
  const detailBatch = new Batch(group)

  // Full self-drawn B2 opaque ceiling (cut ONLY over escalator wells) & perimeter walls
  buildCeiling(shellBatch, detailBatch)
  buildPerimeterWalls(shellBatch)
  buildPortalsAndEastLobby(shellBatch, detailBatch)

  // Service alcoves (smoking rooms, restrooms, east guide & slanted touch kiosk)
  for (const alcove of lucuaBarchicaAlcoves) {
    drawAlcove(shellBatch, detailBatch, alcove)
  }

  shellBatch.finish(125)
  detailBatch.finish(72)

  // All 26 heterogeneous izakaya/restaurant storefronts packed into shared Shop batches & atlas
  const shopGroup = new T.Group()
  shopGroup.name = 'LUCUA Barchica B2 Storefronts'
  group.add(shopGroup)
  const shops = new Shop(shopGroup)
  for (const [idx, shop] of lucuaBarchicaShops.entries()) {
    drawShop(shops, shop, idx)
  }
  const shopDetail = shops.compile()
  shopDetail.name = 'LUCUA Barchica B2 Shop Details'

  return (p: Pos) => {
    group.visible = p.y < -4
  }
}
