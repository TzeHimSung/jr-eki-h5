import * as T from 'three'
import { Batch, contact, glow, label, onResetArt, random, solid, steel, warm } from '../../../../core/art.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { signMaterial, umedaFaceMaterial, umedaHangingSign, umedaWallSign } from '../../signage/index.ts'
import { oscRetailPbr, type OscRetailPbrPalette } from '../oscSharedArt.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import {
  HANKYU_9F_CEIL_LOCAL_Y,
  HANKYU_9F_Y,
  HANKYU_ATRIUM_VOID_BOX_UV,
  HANKYU_ESCALATOR_WELLS_UV,
  HANKYU_JR_WINDOW_BAY,
  HANKYU_UPPER_ESCALATORS,
  hankyuSite,
  hankyuUpperOutlineUV,
  inHankyuAtriumVoidUV,
  inHankyuEscalatorWellUV,
  inHankyuUpperOutlineUV,
  type LocalBox,
} from './hankyuUpperLinks.ts'
import {
  HANKYU_9F_A_LE_LOIC_BOX,
  HANKYU_9F_CENTERPIECE,
  HANKYU_9F_EAST_COLUMNS_UV,
  HANKYU_9F_EVERGREEN_TREES,
  HANKYU_9F_FIREPLACE_BOX,
  HANKYU_9F_MARUFUKU,
  HANKYU_9F_PLANT_WALL_BOX,
  HANKYU_9F_STAIR_BACK_WALL,
  HANKYU_9F_STAIR_SEAT_EAST,
  HANKYU_9F_STAIR_SEAT_WEST,
  HANKYU_9F_STARBUCKS_BOX,
  hankyu9fCulturalZones,
  hankyu9fMarketBooths,
  type CulturalZoneSpec,
  type MarketBoothSpec,
} from './hankyu9fPlazaLayout.ts'

// ============================================================================
// Hankyu Department Store Umeda Main Store 9F — Festival Plaza (祝祭広場),
// 2026-12-15 Christmas Market ("Tie the Magic"), Cafés & Cultural Wing Art.
//
// Vertical Ownership Boundary (ZERO overlap with hankyu-10f-souq):
//   - 9F perimeter walls: local y = 0.0 -> 4.85 (world y = 33.0 -> 37.85)
//   - 9F surrounding ceilings: local y = 4.80 (world y = 37.80), void & escalator wells cut cleanly
//   - Atrium soffit fascia: local y = 4.80 -> 6.002 (world y = 37.80 -> 39.002, zero ring slit)
//   - Grand Staircase seating flanks & backing wall: local y = 0.0 -> 5.60 (world y = 33.0 -> 38.60)
//   - South sandstone fireplace arch base & West living plant wall base:
//     local y = 0.0 -> 5.998 (world y = 33.0 -> 38.998, meeting 10F y = 39.002 seamlessly)
//   - Centerpiece Merry-Go-Round + 8 m Mirror-Ball Tree:
//     local y = 0.0 -> 9.45 (world y = 33.0 -> 42.45, cleanly below 10F mirror ball y = 46.2)
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

// Verified 9F palette tokens calibrated for shared PBR textures (zero legacy dark-navy hex)
const ceilCream = 0xf6efe2
const wallIvory = 0xe8dfd0
const sandstoneLight = 0xefe7d6
const sandstoneMid = 0xe4d6be
const sandstoneOchreA = 0xd2ae82
const sandstoneOchreB = 0xdfbe94
const sandstoneOchreC = 0xba966c
const bronzeDark = 0x4d3f35
const bronzeChampagne = 0xb99d77
const timberDark = 0xd8c6b2
const timberHoney = 0xead6b6
const walnutDark = 0xe0ceba
const chaletRed = 0xa22522
const chaletWhite = 0xf4efe4
const sageStripe = 0xb9c9a2
const creamStripe = 0xebe5cf
const starbucksTaupe = 0x9b8c79
const teavanaGold = 0xd69b3a
const charcoalMarufuku = 0x22201e
const awningTaupe = 0x7e766e
const evergreenDeep = 0x1f4722
const evergreenMid = 0x2d5e2b
const evergreenBright = 0x437636
const fairyGold = 0xffcf70
const prismWhite = 0xf8f6f0
const crimsonVelvet = 0x8f1e26

// Dedicated FrontSide specialty materials (shared PBR materials resolved per build via Mats9f)
const foliageMat = new T.MeshStandardMaterial({
  roughness: 0.88,
  metalness: 0.02,
  emissive: 0x102211,
  emissiveIntensity: 0.24,
  side: T.FrontSide,
})
const teavanaGlossMat = new T.MeshStandardMaterial({
  roughness: 0.24,
  metalness: 0.14,
  emissive: 0x4e350d,
  emissiveIntensity: 0.26,
  side: T.FrontSide,
})
const mirrorSilverMat = new T.MeshStandardMaterial({
  roughness: 0.1,
  metalness: 0.92,
  emissive: 0x444c58,
  emissiveIntensity: 0.35,
  side: T.FrontSide,
})
const prismGlassMat = new T.MeshStandardMaterial({
  transparent: true,
  opacity: 0.34,
  roughness: 0.08,
  metalness: 0.72,
  depthWrite: false,
  side: T.FrontSide,
})

const nightWindowMat = new T.MeshStandardMaterial({
  color: 0x182538,
  roughness: 0.14,
  metalness: 0.65,
  emissive: 0x111a2b,
  emissiveIntensity: 0.45,
  side: T.FrontSide,
})

type Mats9f = {
  readonly pbr: OscRetailPbrPalette
  readonly ceilingMat: T.Material
  readonly plasterMat: T.Material
  readonly sandstoneMat: T.Material
  readonly woodMat: T.Material
  readonly walnutMat: T.Material
  readonly displayGlassMat: T.Material
}

const ownedGeos: T.BufferGeometry[] = []
function trackGeo<G extends T.BufferGeometry>(geo: G): G {
  ownedGeos.push(geo)
  return geo
}
onResetArt(() => {
  for (const geo of ownedGeos) geo.dispose()
  ownedGeos.length = 0
})

function ensureWinding(pts: T.Vector2[], wantCW: boolean): T.Vector2[] {
  return T.ShapeUtils.isClockWise(pts) === wantCW ? pts : [...pts].reverse()
}

// Reusable low-poly shared geometries (1 draw call per material across instanced batches)
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 16)
const octGeo = new T.CylinderGeometry(0.5, 0.5, 1, 8)
const coneGeo = new T.ConeGeometry(0.5, 1, 12)
const prismGemGeo = new T.OctahedronGeometry(0.5, 0)
const wheelGeo = new T.TorusGeometry(0.45, 0.055, 6, 16)
const ringThinGeo = new T.TorusGeometry(0.5, 0.026, 6, 28)

// Helper: local offset inside an oriented local box frame
function inFrame(
  cu: number,
  cv: number,
  yaw: number,
  lu: number,
  lv: number,
): [u: number, v: number] {
  return localPoint(cu, cv, yaw, lu, lv)
}

// ============================================================================
// 1. Custom Signage & Branded Canvas Graphics (All FrontSide, Aspect-Matched)
// ============================================================================

function aLeLoicFacadeMat(w: number, h: number) {
  return signMaterial(
    'hankyu9f-a-le-loic-provence',
    w,
    h,
    (c, cw, ch) => {
      // Iconic vertical sage-green & cream Provençal awning stripes
      const stripes = 14
      const sw = cw / stripes
      for (let i = 0; i < stripes; i++) {
        c.fillStyle = i % 2 === 0 ? '#b9c9a2' : '#ebe5cf'
        c.fillRect(i * sw, 0, sw + 1, ch)
      }
      // Subtle scalloped bottom trim band
      c.fillStyle = '#c8d6b2'
      c.fillRect(0, ch * 0.88, cw, ch * 0.12)
      c.strokeStyle = '#92a57a'
      c.lineWidth = Math.max(2, ch * 0.014)
      for (let i = 0; i < 18; i++) {
        const sx = ((i + 0.5) * cw) / 18
        c.beginPath()
        c.arc(sx, ch * 0.9, cw / 36, 0, pi)
        c.stroke()
      }
      // Small Provençal terracotta tree emblem to the left of lettering
      const tx = cw * 0.25
      const ty = ch * 0.52
      const tr = ch * 0.15
      c.fillStyle = '#d96b38'
      c.beginPath()
      c.arc(tx, ty - tr * 0.2, tr * 0.65, 0, pi * 2)
      c.fill()
      c.fillRect(tx - tr * 0.1, ty + tr * 0.3, tr * 0.2, tr * 0.55)

      label(c, 'à le Loïc', cw * 0.56, ch * 0.5, ch * 0.34, '#d65d2c', 700, 'center', cw * 0.56)
      label(c, 'P R O V E N C E', cw * 0.56, ch * 0.72, ch * 0.11, '#824628', 650, 'center', cw * 0.45)
    },
    {
      pxPerMeter: 180,
      maxW: 1024,
      maxH: 512,
      lit: false,
      name: 'Hankyu 9F a le Loic Provence Fascia',
      theme: 'hankyuDept',
      texts: ['à le Loïc', 'PROVENCE'],
      role: 'hankyu9f-cafe-fascia',
    },
  )
}

function marufukuFasciaMat(w: number, h: number) {
  return signMaterial(
    'hankyu9f-marufuku-fascia',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#22201e'
      c.fillRect(0, 0, cw, ch)
      // Thin warm brass bottom reveal
      c.fillStyle = '#8b7355'
      c.fillRect(0, ch - Math.max(3, ch * 0.045), cw, Math.max(3, ch * 0.045))
      c.shadowColor = '#fff7e0'
      c.shadowBlur = Math.max(4, ch * 0.08)
      label(c, 'OSAKA SENNICHIMAE', cw * 0.5, ch * 0.26, ch * 0.17, '#e8dfd0', 600, 'center', cw * 0.52)
      label(c, '丸 福 珈 琲 店', cw * 0.5, ch * 0.65, ch * 0.44, '#ffffff', 760, 'center', cw * 0.62)
      c.shadowBlur = 0
    },
    {
      pxPerMeter: 180,
      maxW: 1024,
      maxH: 256,
      lit: true,
      name: 'Hankyu 9F Marufuku Coffee Fascia',
      theme: 'hankyuDept',
      texts: ['OSAKA SENNICHIMAE', '丸福珈琲店'],
      role: 'hankyu9f-cafe-fascia',
    },
  )
}

function starbucksTeaFasciaMat(w: number, h: number) {
  return signMaterial(
    'hankyu9f-starbucks-tea-fascia',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#9b8c79'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#5c4d3e'
      c.fillRect(0, ch - Math.max(3, ch * 0.05), cw, Math.max(3, ch * 0.05))
      c.shadowColor = '#fff8ea'
      c.shadowBlur = Math.max(4, ch * 0.08)
      label(c, 'STARBUCKS', cw * 0.44, ch * 0.46, ch * 0.44, '#ffffff', 850, 'center', cw * 0.58)
      label(c, 'TEA & CAFÉ', cw * 0.44, ch * 0.8, ch * 0.19, '#f6efe4', 650, 'center', cw * 0.42)
      c.shadowBlur = 0
      // Signature white two-leaf tea emblem on right (observed in real 9F Starbucks Tea & Café photo)
      const lx = cw * 0.77
      const ly = ch * 0.5
      const lr = ch * 0.28
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.ellipse(lx - lr * 0.24, ly, lr * 0.34, lr * 0.75, -0.35, 0, pi * 2)
      c.fill()
      c.beginPath()
      c.ellipse(lx + lr * 0.28, ly + lr * 0.08, lr * 0.3, lr * 0.64, 0.42, 0, pi * 2)
      c.fill()
    },
    {
      pxPerMeter: 180,
      maxW: 1024,
      maxH: 256,
      lit: true,
      name: 'Hankyu 9F Starbucks Tea & Cafe Fascia',
      theme: 'hankyuDept',
      texts: ['STARBUCKS', 'TEA & CAFÉ'],
      role: 'hankyu9f-cafe-fascia',
    },
  )
}

function teavanaWallMat(w: number, h: number) {
  return signMaterial(
    'hankyu9f-teavana-gold-wall',
    w,
    h,
    (c, cw, ch) => {
      const grad = c.createLinearGradient(0, 0, cw, ch)
      grad.addColorStop(0, '#dfa53d')
      grad.addColorStop(0.5, '#d69b3a')
      grad.addColorStop(1, '#c78c2d')
      c.fillStyle = grad
      c.fillRect(0, 0, cw, ch)
      // Vertical architectural panel joints
      c.strokeStyle = 'rgba(110, 74, 18, 0.38)'
      c.lineWidth = 3
      for (const f of [0.25, 0.5, 0.75]) {
        c.beginPath()
        c.moveTo(cw * f, 0)
        c.lineTo(cw * f, ch)
        c.stroke()
      }
      c.shadowColor = 'rgba(84, 52, 8, 0.35)'
      c.shadowBlur = 6
      label(c, 'T E A V A N A', cw * 0.5, ch * 0.36, ch * 0.22, '#ffffff', 800, 'center', cw * 0.84)
      c.shadowBlur = 0
      label(c, 'CRAFTED FOR A VIBRANT LIFE', cw * 0.5, ch * 0.54, ch * 0.068, '#5c4112', 620, 'center', cw * 0.76)
    },
    {
      pxPerMeter: 180,
      maxW: 1024,
      maxH: 512,
      lit: false,
      name: 'Hankyu 9F Starbucks TEAVANA Wall',
      theme: 'hankyuDept',
      texts: ['TEAVANA', 'CRAFTED FOR A VIBRANT LIFE'],
      role: 'hankyu9f-teavana-wall',
    },
  )
}

function teaTapestryMat(variant: 'green' | 'gold', w: number, h: number) {
  return signMaterial(
    `hankyu9f-starbucks-tapestry-${variant}`,
    w,
    h,
    (c, cw, ch) => {
      const grad = c.createLinearGradient(0, 0, cw, ch)
      if (variant === 'green') {
        grad.addColorStop(0, '#c8de7a')
        grad.addColorStop(0.55, '#8db965')
        grad.addColorStop(1, '#4c7b4f')
      } else {
        grad.addColorStop(0, '#f7d863')
        grad.addColorStop(0.55, '#ebac3a')
        grad.addColorStop(1, '#c87c28')
      }
      c.fillStyle = grad
      c.fillRect(0, 0, cw, ch)
      // Layered organic watercolor tea-leaf sweeps
      for (let i = 0; i < 6; i++) {
        c.fillStyle =
          variant === 'green'
            ? i % 2 === 0
              ? 'rgba(235, 245, 190, 0.36)'
              : 'rgba(54, 102, 62, 0.26)'
            : i % 2 === 0
              ? 'rgba(255, 244, 185, 0.38)'
              : 'rgba(182, 86, 32, 0.24)'
        c.beginPath()
        c.ellipse(cw * (0.2 + i * 0.13), ch * (0.3 + (i % 3) * 0.22), cw * 0.32, ch * 0.16, -0.4 + i * 0.22, 0, pi * 2)
        c.fill()
      }
    },
    {
      pxPerMeter: 160,
      maxW: 384,
      maxH: 512,
      lit: false,
      name: `Hankyu 9F Starbucks Tea Tapestry ${variant}`,
      theme: 'hankyuDept',
      texts: [],
      role: 'hankyu9f-art-panel',
    },
  )
}

function marketBoothSignMat(b: MarketBoothSpec, w: number, h: number) {
  return signMaterial(
    `hankyu9f-market-booth-${b.id}`,
    w,
    h,
    (c, cw, ch) => {
      const bg =
        b.style === 'germanFachwerk'
          ? '#2c1816'
          : b.style === 'greenhouseWhite'
            ? '#faf6ee'
            : '#331d19'
      const fg = b.style === 'greenhouseWhite' ? '#2c221b' : '#fff8ec'
      const subInk = b.style === 'greenhouseWhite' ? '#7a4b30' : '#f0cf88'
      c.fillStyle = bg
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = b.accent
      c.fillRect(0, 0, cw, Math.max(4, ch * 0.085))
      c.fillRect(0, ch - Math.max(4, ch * 0.085), cw, Math.max(4, ch * 0.085))
      c.strokeStyle = '#d4b370'
      c.lineWidth = Math.max(2, ch * 0.024)
      c.strokeRect(8, Math.max(6, ch * 0.12), cw - 16, ch - Math.max(12, ch * 0.24))
      label(c, b.jp, cw * 0.5, ch * 0.39, ch * 0.3, fg, 780, 'center', cw * 0.88)
      label(c, b.en, cw * 0.5, ch * 0.72, ch * 0.175, subInk, 640, 'center', cw * 0.86)
    },
    {
      pxPerMeter: 220,
      maxW: 1024,
      maxH: 256,
      lit: true,
      name: `Hankyu 9F Market ${b.en}`,
      theme: 'hankyuDept',
      texts: [b.jp, b.en],
      role: 'hankyu9f-market-sign',
    },
  )
}

function eventHallBannerMat(w: number, h: number) {
  return signMaterial(
    'hankyu9f-event-hall-xmas-2026',
    w,
    h,
    (c, cw, ch) => {
      const grad = c.createLinearGradient(0, 0, cw, 0)
      grad.addColorStop(0, '#5a1620')
      grad.addColorStop(0.5, '#7e1e29')
      grad.addColorStop(1, '#5a1620')
      c.fillStyle = grad
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#e5c67a'
      c.fillRect(0, 0, cw, Math.max(5, ch * 0.055))
      c.fillRect(0, ch - Math.max(5, ch * 0.055), cw, Math.max(5, ch * 0.055))
      label(c, 'クリスマスマーケット 2026  ·  9F 催場', cw * 0.5, ch * 0.39, ch * 0.31, '#fff8e8', 800, 'center', cw * 0.9)
      label(c, 'TIE THE MAGIC  ·  HANKYU CHRISTMAS MARKET EVENT HALL', cw * 0.5, ch * 0.75, ch * 0.17, '#f2d38c', 650, 'center', cw * 0.9)
    },
    {
      pxPerMeter: 140,
      maxW: 1280,
      maxH: 256,
      lit: true,
      name: 'Hankyu 9F Event Hall Christmas 2026 Banner',
      theme: 'hankyuDept',
      texts: ['クリスマスマーケット 2026', '9F 催場', 'TIE THE MAGIC'],
      role: 'hankyu9f-event-banner',
    },
  )
}

function culturalPortalSignMat(z: CulturalZoneSpec, w: number, h: number) {
  return signMaterial(
    `hankyu9f-cultural-${z.id}`,
    w,
    h,
    (c, cw, ch) => {
      if (z.kind === 'hall') {
        // Real photo: backlit warm cream recessed lintel with brushed bronze lettering
        c.fillStyle = '#f5eee0'
        c.fillRect(0, 0, cw, ch)
        c.fillStyle = '#c5a474'
        c.fillRect(0, 0, cw, Math.max(4, ch * 0.05))
        c.fillRect(0, ch - Math.max(4, ch * 0.05), cw, Math.max(4, ch * 0.05))
        label(c, z.jp, cw * 0.5, ch * 0.42, ch * 0.34, '#6b5134', 760, 'center', cw * 0.88)
        label(c, z.en, cw * 0.5, ch * 0.76, ch * 0.16, '#8c6d49', 620, 'center', cw * 0.86)
      } else if (z.kind === 'gallery' || z.kind === 'artStage') {
        c.fillStyle = '#f7f4ec'
        c.fillRect(0, 0, cw, ch)
        c.fillStyle = '#3c322b'
        c.fillRect(0, ch - Math.max(4, ch * 0.06), cw, Math.max(4, ch * 0.06))
        label(c, z.jp, cw * 0.5, ch * 0.4, ch * 0.33, '#2b241e', 760, 'center', cw * 0.88)
        label(c, z.en, cw * 0.5, ch * 0.75, ch * 0.16, '#6e5c4a', 600, 'center', cw * 0.86)
      } else if (z.kind === 'charity') {
        c.fillStyle = '#6c1f2e'
        c.fillRect(0, 0, cw, ch)
        c.fillStyle = '#e6c88a'
        c.fillRect(0, 0, cw, Math.max(4, ch * 0.07))
        label(c, z.jp, cw * 0.5, ch * 0.42, ch * 0.28, '#ffffff', 760, 'center', cw * 0.9)
        label(c, z.en, cw * 0.5, ch * 0.76, ch * 0.16, '#f4d9a6', 600, 'center', cw * 0.88)
      } else {
        c.fillStyle = '#7c1f28'
        c.fillRect(0, 0, cw, ch)
        c.fillStyle = '#e5c67a'
        c.fillRect(0, 0, cw, Math.max(4, ch * 0.065))
        c.fillRect(0, ch - Math.max(4, ch * 0.065), cw, Math.max(4, ch * 0.065))
        label(c, z.jp, cw * 0.5, ch * 0.4, ch * 0.3, '#fff9ee', 760, 'center', cw * 0.9)
        label(c, z.en, cw * 0.5, ch * 0.75, ch * 0.17, '#f2d38c', 620, 'center', cw * 0.88)
      }
    },
    {
      pxPerMeter: 200,
      maxW: 1024,
      maxH: 256,
      lit: true,
      name: `Hankyu 9F ${z.en}`,
      theme: 'hankyuDept',
      texts: [z.jp, z.en],
      role: 'hankyu9f-cultural-sign',
    },
  )
}

function watercolorArtMat(idx: number, w: number, h: number) {
  return signMaterial(
    `hankyu9f-artstage-watercolor-${idx}`,
    w,
    h,
    (c, cw, ch) => {
      const palettes = [
        ['#faf4ec', '#f2c4cf', '#a6d2df', '#e9c88a'],
        ['#f8f5ef', '#b8d7c6', '#e6b8c4', '#f0d69b'],
        ['#f6f2f9', '#c6bce3', '#f4c5b2', '#9ecbd6'],
      ]
      const pal = palettes[idx % palettes.length]
      c.fillStyle = pal[0]
      c.fillRect(0, 0, cw, ch)
      for (let i = 0; i < 7; i++) {
        c.fillStyle = pal[1 + (i % 3)]
        c.globalAlpha = 0.42
        c.beginPath()
        c.arc(cw * (0.22 + ((i * 0.19) % 0.6)), ch * (0.24 + ((i * 0.23) % 0.54)), Math.min(cw, ch) * (0.14 + (i % 3) * 0.06), 0, pi * 2)
        c.fill()
      }
      c.globalAlpha = 1
      c.strokeStyle = '#6c5d52'
      c.lineWidth = 3
      c.strokeRect(10, 10, cw - 20, ch - 20)
      label(c, 'PROFILE', cw * 0.5, ch * 0.84, ch * 0.075, '#4c4038', 650, 'center', cw * 0.72)
    },
    {
      pxPerMeter: 180,
      maxW: 384,
      maxH: 512,
      lit: true,
      name: `Hankyu 9F Art Stage Watercolor ${idx + 1}`,
      theme: 'hankyuDept',
      texts: ['PROFILE'],
      role: 'hankyu9f-art-panel',
    },
  )
}

// ============================================================================
// 2. 9F Surrounding Ceiling (Polygon-Clipped with Void & Escalator Holes)
//    & 9F Outer Perimeter Walls (Inset >= 0.06 m inside hankyuUpperOutlineUV)
// ============================================================================

function buildCeilingAndEnclosure(b: Batch, m: Mats9f) {
  const { pbr, ceilingMat, plasterMat, sandstoneMat } = m
  // 2A. Single seamless downward-facing matte cream ceiling mesh (local y = 4.80 -> world y = 37.80)
  //     Shape coordinates (u, v) rotated +pi/2 around X map to (u, 0, v) with normal (0, -1, 0).
  const shape = new T.Shape(ensureWinding(hankyuUpperOutlineUV.map(([u, v]) => new T.Vector2(u, v)), false))
  const addRectHole = (box: LocalBox) => {
    const hole = new T.Path(
      ensureWinding(
        [
          new T.Vector2(box.u0, box.v0),
          new T.Vector2(box.u0, box.v1),
          new T.Vector2(box.u1, box.v1),
          new T.Vector2(box.u1, box.v0),
        ],
        true,
      ),
    )
    shape.holes.push(hole)
  }
  addRectHole(HANKYU_ATRIUM_VOID_BOX_UV)
  for (const well of HANKYU_ESCALATOR_WELLS_UV) {
    addRectHole(well)
  }
  const ceilGeo = trackGeo(new T.ShapeGeometry(shape))
  b.block(0, HANKYU_9F_CEIL_LOCAL_Y, 0, 1, 1, 1, ceilCream, ceilingMat, 0, halfPi, 0, ceilGeo)

  // Seal top 2 cm seam above hankyuUpperLinksArt well aprons (world 38.981..39.005) cleanly to 10F slab
  for (const well of HANKYU_ESCALATOR_WELLS_UV) {
    addWellCollar(b, {
      x0: well.u0,
      x1: well.u1,
      z0: well.v0,
      z1: well.v1,
      yLo: 5.981,
      yHi: 6.005,
      thickness: 0.125,
      outset: 0.015,
      trim: false,
      wallColor: 0xe6ddd0,
      wallMaterial: pbr.champagneLimestone,
    })
  }

  // 2B. Warm recessed downlight grid & subtle ceiling coffers (strictly outside void & escalator wells)
  const nearOutline = (u: number, v: number, margin: number) =>
    inHankyuUpperOutlineUV(u + margin, v) &&
    inHankyuUpperOutlineUV(u - margin, v) &&
    inHankyuUpperOutlineUV(u, v + margin) &&
    inHankyuUpperOutlineUV(u, v - margin)

  for (let u = -64; u <= 42; u += 5.5) {
    for (let v = -2; v <= 146; v += 5.5) {
      if (!nearOutline(u, v, 2.2)) continue
      if (inHankyuAtriumVoidUV(u, v, 1.5)) continue
      if (inHankyuEscalatorWellUV(u, v, 1.5)) continue
      b.block(u, HANKYU_9F_CEIL_LOCAL_Y - 0.025, v, 0.34, 0.032, 0.34, bronzeDark, steel, 0, 0, 0, discGeo)
      b.block(u, HANKYU_9F_CEIL_LOCAL_Y - 0.044, v, 0.24, 0.018, 0.24, 0xfff0cc, glow, 0, 0, 0, discGeo)
    }
  }

  // 2C. Airtight atrium void soffit fascia aprons sealing plenum local y = 4.80 -> 6.002 (world y = 37.80 -> 39.002)
  const vBox = HANKYU_ATRIUM_VOID_BOX_UV
  const apronH = 1.202
  const apronY = HANKYU_9F_CEIL_LOCAL_Y + apronH / 2 // 5.401
  const apronT = 0.14
  const spanV = vBox.v1 - vBox.v0
  const midV = (vBox.v0 + vBox.v1) / 2

  // West void apron split cleanly around West Living Plant Wall (v:[50.55, 55.6]) so foliage rises uninterrupted to 10F
  for (const [vA, vB] of [
    [vBox.v0, HANKYU_9F_PLANT_WALL_BOX.v0],
    [HANKYU_9F_PLANT_WALL_BOX.v1, vBox.v1],
  ] as const) {
    const segV = vB - vA
    const segMidV = (vA + vB) / 2
    const uPos = vBox.u0 - apronT / 2
    b.block(uPos, apronY, segMidV, apronT, apronH, segV, wallIvory, plasterMat)
    b.block(uPos + apronT / 2 + 0.015, HANKYU_9F_CEIL_LOCAL_Y + 0.04, segMidV, 0.03, 0.08, segV, bronzeChampagne, steel)
    b.block(uPos + apronT / 2 + 0.02, HANKYU_9F_CEIL_LOCAL_Y + 0.13, segMidV, 0.025, 0.045, Math.max(0.2, segV - 0.4), warm, glow)
  }
  // East void apron spanning strictly [vBox.v0, vBox.v1] (zero corner overlap with North/South outer runs)
  {
    const uPos = vBox.u1 + apronT / 2
    b.block(uPos, apronY, midV, apronT, apronH, spanV, wallIvory, plasterMat)
    b.block(uPos - apronT / 2 - 0.015, HANKYU_9F_CEIL_LOCAL_Y + 0.04, midV, 0.03, 0.08, spanV, bronzeChampagne, steel)
    b.block(uPos - apronT / 2 - 0.02, HANKYU_9F_CEIL_LOCAL_Y + 0.13, midV, 0.025, 0.045, spanV - 0.4, warm, glow)
  }
  // South void apron extending to full outer corners [u0 - apronT, u1 + apronT], split around South Sandstone Fireplace Arch
  for (const [uA, uB, trimA, trimB] of [
    [vBox.u0 - apronT, HANKYU_9F_FIREPLACE_BOX.u0, vBox.u0, HANKYU_9F_FIREPLACE_BOX.u0],
    [HANKYU_9F_FIREPLACE_BOX.u1, vBox.u1 + apronT, HANKYU_9F_FIREPLACE_BOX.u1, vBox.u1],
  ] as const) {
    const segU = uB - uA
    const segMidU = (uA + uB) / 2
    const trimU = trimB - trimA
    const trimMidU = (trimA + trimB) / 2
    b.block(segMidU, apronY, vBox.v1 + apronT / 2, segU, apronH, apronT, wallIvory, plasterMat)
    b.block(trimMidU, HANKYU_9F_CEIL_LOCAL_Y + 0.04, vBox.v1 - 0.015, trimU, 0.08, 0.03, bronzeChampagne, steel)
    b.block(trimMidU, HANKYU_9F_CEIL_LOCAL_Y + 0.13, vBox.v1 - 0.02, Math.max(0.2, trimU - 0.4), 0.045, 0.025, warm, glow)
  }

  // North void apron extending to full outer corners [u0 - apronT, u1 + apronT], split around Grand Staircase opening
  for (const [uA, uB, trimA, trimB] of [
    [vBox.u0 - apronT, -34.0, vBox.u0, -34.0],
    [-16.0, vBox.u1 + apronT, -16.0, vBox.u1],
  ] as const) {
    const w = uB - uA
    const cu = (uA + uB) / 2
    const tw = trimB - trimA
    const tcu = (trimA + trimB) / 2
    b.block(cu, apronY, vBox.v0 - apronT / 2, w, apronH, apronT, wallIvory, plasterMat)
    b.block(tcu, HANKYU_9F_CEIL_LOCAL_Y + 0.04, vBox.v0 + 0.015, tw, 0.08, 0.03, bronzeChampagne, steel)
    b.block(tcu, HANKYU_9F_CEIL_LOCAL_Y + 0.13, vBox.v0 + 0.02, tw - 0.2, 0.045, 0.025, warm, glow)
  }
  // Airtight under-slab seal directly above the Grand Staircase backing wall (y = 5.56..6.002 -> world 38.56..39.002)
  b.block(-25.0, 5.781, vBox.v0 - apronT / 2, 18.0, 0.442, apronT, wallIvory, plasterMat)

  // 2D. 9F Outer Perimeter Walls (local y = 0.0 -> 4.85, world y = 33.0 -> 37.85)
  //     Centered 0.14 m inward along inward normal (+dv/len, -du/len), thickness 0.16 m
  //     -> outer back face sits +0.06 m inside outline, inner face +0.22 m inside outline (zero grid/margin hits).
  const wallH = 4.85
  const wallT = 0.16
  const wallInset = 0.14
  const pts = hankyuUpperOutlineUV

  const addWallSegment = (
    u0: number,
    v0: number,
    u1: number,
    v1: number,
    nu: number,
    nv: number,
    windowed = false,
  ) => {
    const segLen = Math.hypot(u1 - u0, v1 - v0)
    if (segLen < 0.2) return
    const cu = (u0 + u1) / 2 + nu * wallInset
    const cv = (v0 + v1) / 2 + nv * wallInset
    const yaw = Math.atan2(nu, nv)

    if (!windowed) {
      b.block(cu, wallH / 2, cv, segLen - 0.06, wallH, wallT, wallIvory, plasterMat, yaw)
      // Baseboard & crown reveal recessed cleanly on inner face
      const [bu, bv] = inFrame(cu, cv, yaw, 0, wallT / 2 + 0.012)
      b.block(bu, 0.09, bv, segLen - 0.1, 0.18, 0.022, bronzeDark, steel, yaw)
      b.block(bu, wallH - 0.08, bv, segLen - 0.1, 0.1, 0.022, bronzeChampagne, steel, yaw)
      return
    }

    // Marufuku Coffee West JR-Side Tall White Steel-Mullioned Night-View Window Wall
    b.block(cu, wallH / 2, cv, segLen - 0.06, wallH, 0.06, 0x162234, nightWindowMat, yaw)
    const [inU, inV] = inFrame(cu, cv, yaw, 0, 0.055)
    // Low charcoal sill & white header transom
    b.block(inU, 0.28, inV, segLen - 0.08, 0.56, 0.09, charcoalMarufuku, steel, yaw)
    b.block(inU, wallH - 0.16, inV, segLen - 0.08, 0.32, 0.09, 0xf2eee4, steel, yaw)
    // Horizontal white steel transoms
    for (const ty of [1.45, 2.85, 3.85]) {
      b.block(inU, ty, inV, segLen - 0.1, 0.08, 0.075, 0xf4f0e8, steel, yaw)
    }
    // Vertical white steel structural mullions every ~2.4 m
    const bays = Math.max(4, Math.round(segLen / 2.4))
    for (let k = 0; k <= bays; k++) {
      const lu = -segLen / 2 + 0.12 + ((segLen - 0.24) * k) / bays
      const [mu, mv] = inFrame(inU, inV, yaw, lu, 0.02)
      b.block(mu, wallH / 2, mv, 0.11, wallH - 0.1, 0.11, 0xf6f3ec, steel, yaw)
    }
    // Distant JR Osaka Station night-city bokeh pinpoints behind the glass
    const rng = random(9901)
    for (let k = 0; k < 32; k++) {
      const lu = (rng() - 0.5) * (segLen - 1.2)
      const ly = 0.95 + rng() * 3.2
      const [du, dv] = inFrame(cu, cv, yaw, lu, 0.036)
      b.block(du, ly, dv, 0.18 + rng() * 0.22, 0.09 + rng() * 0.08, 0.01, k % 3 === 0 ? 0xaad4ff : 0xffe2a4, glow, yaw)
    }
  }

  for (let i = 0; i < pts.length; i++) {
    const [u0, v0] = pts[i]
    const [u1, v1] = pts[(i + 1) % pts.length]
    const len = Math.hypot(u1 - u0, v1 - v0)
    const nu = (v1 - v0) / len
    const nv = -(u1 - u0) / len

    // Edge 1 -> 2 is the sloped west wall containing HANKYU_JR_WINDOW_BAY (v in [75, 97])
    if (i === 1) {
      const tA = (HANKYU_JR_WINDOW_BAY.fromUV[1] - v0) / (v1 - v0)
      const tB = (HANKYU_JR_WINDOW_BAY.toUV[1] - v0) / (v1 - v0)
      const uA = u0 + (u1 - u0) * tA
      const vA = v0 + (v1 - v0) * tA
      const uB = u0 + (u1 - u0) * tB
      const vB = v0 + (v1 - v0) * tB
      addWallSegment(u0, v0, uA, vA, nu, nv, false)
      addWallSegment(uA, vA, uB, vB, nu, nv, true)
      addWallSegment(uB, vB, u1, v1, nu, nv, false)
    } else {
      addWallSegment(u0, v0, u1, v1, nu, nv, false)
    }
  }

  // 2E. Three East Atrium Structural Sandstone Columns (strictly inside 0.84 x 0.84 m collision blocks)
  for (const [cu, cv] of HANKYU_9F_EAST_COLUMNS_UV) {
    b.block(cu, 3.0, cv, 0.74, 5.996, 0.74, sandstoneLight, sandstoneMat)
    b.block(cu, 0.14, cv, 0.8, 0.28, 0.8, bronzeDark, steel)
    b.block(cu, 5.86, cv, 0.82, 0.28, 0.82, bronzeChampagne, steel)
    for (const s of [-1, 1]) {
      b.block(cu + s * 0.39, 3.2, cv, 0.032, 1.35, 0.11, warm, glow)
    }
    contact(b, cu, 0.01, cv, 1.75, 1.75)
  }
}

// ============================================================================
// 3. Grand Staircase Stepped Seating Flanks & Backing Wall
// ============================================================================

function buildGrandStaircaseFlanks(b: Batch, m: Mats9f) {
  const { plasterMat, sandstoneMat } = m
  const buildFlank = (box: LocalBox, side: 'west' | 'east') => {
    const u0 = box.u0 + 0.04
    const u1 = box.u1 - 0.04
    const v0 = box.v0 + 0.04
    const v1 = box.v1 - 0.04
    const w = u1 - u0
    const len = v1 - v0
    const cu = (u0 + u1) / 2

    // 12 broad sandstone amphitheatre bench tiers rising south (v1) -> north (v0)
    const tiers = 12
    const treadD = len / tiers
    const maxH = 5.42
    for (let i = 0; i < tiers; i++) {
      // i = 0 is bottom tier at south end (v1); i = tiers - 1 is top tier at north end (v0)
      const h = ((i + 1) / tiers) * maxH
      const tv1 = v1 - i * treadD
      const tv0 = tv1 - treadD
      const tvMid = (tv0 + tv1) / 2
      // Solid sandstone step mass
      b.block(cu, h / 2, tvMid, w - 0.24, h, treadD - 0.01, sandstoneMid, sandstoneMat)
      // Slightly overhanging warm sandstone seat top slab (recessed cleanly inside collision)
      b.block(cu, h - 0.04, tvMid, w - 0.22, 0.08, treadD, sandstoneLight, sandstoneMat)
      // Subtle dark-bronze anti-slip tread edge strip & warm under-step linear glow
      b.block(cu, h - 0.015, tv1 - 0.02, w - 0.26, 0.022, 0.035, bronzeDark, steel)
      b.block(cu, h - 0.095, tv1 + 0.008, w - 0.36, 0.024, 0.016, 0xffe0a4, glow)
    }

    // Outer stepped warm sandstone parapet cheek wall (3 architectural terrace drops, matching photos)
    const outerU = side === 'west' ? u0 + 0.11 : u1 - 0.11
    const innerU = side === 'west' ? u1 - 0.06 : u0 + 0.06
    for (let seg = 0; seg < 3; seg++) {
      const segLen = len / 3
      const sv0 = v0 + seg * segLen
      const svMid = sv0 + segLen / 2
      const segH = 5.56 - seg * 1.48
      b.block(outerU, segH / 2, svMid, 0.2, segH, segLen - 0.03, sandstoneLight, sandstoneMat)
      b.block(outerU, segH + 0.02, svMid, 0.22, 0.04, segLen - 0.02, bronzeChampagne, steel)
    }
    // Inner sleek cheek trim lining the walkable staircase side (zero protrusion into walk clear)
    for (let seg = 0; seg < 6; seg++) {
      const segLen = len / 6
      const sv0 = v0 + seg * segLen
      const svMid = sv0 + segLen / 2
      const segH = 5.38 - seg * 0.82
      b.block(innerU, segH / 2, svMid, 0.1, segH, segLen - 0.02, sandstoneMid, sandstoneMat)
    }
  }

  buildFlank(HANKYU_9F_STAIR_SEAT_WEST, 'west')
  buildFlank(HANKYU_9F_STAIR_SEAT_EAST, 'east')

  // Solid backing wall core behind Grand Staircase facing North Event Hall (催場)
  const bw = HANKYU_9F_STAIR_BACK_WALL
  const bcu = (bw.u0 + bw.u1) / 2
  const bcv = (bw.v0 + bw.v1) / 2
  const bW = bw.u1 - bw.u0 - 0.08
  const bD = bw.v1 - bw.v0 - 0.08
  const bH = 5.56

  b.block(bcu, bH / 2, bcv, bW, bH, bD, 0xd8cebc, plasterMat)
  b.block(bcu, 0.14, bcv, bW + 0.04, 0.28, bD + 0.04, bronzeDark, steel)
  // Decorative dark-bronze pilasters & festive Christmas Market Event Hall banner on north face (-v)
  const northFaceV = bcv - bD / 2 - 0.015
  for (let u = bw.u0 + 1.2; u <= bw.u1 - 1.2; u += 4.2) {
    b.block(u, bH / 2, northFaceV, 0.16, bH - 0.3, 0.04, bronzeDark, steel)
  }
  b.block(bcu, 3.65, northFaceV - 0.02, 11.4, 1.38, 0.05, 0x4b151e, steel)
  b.wall(bcu, 3.65, northFaceV - 0.055, 11.1, 1.24, pi, eventHallBannerMat(11.1, 1.24))
  // Festive evergreen holiday wreaths along the Event Hall north gallery wall
  for (const wu of [-31.0, -19.0]) {
    b.block(wu, 2.3, northFaceV - 0.04, 1.05, 1.05, 0.14, evergreenMid, foliageMat, 0, 0, 0, wheelGeo)
    b.dot(wu, 2.8, northFaceV - 0.08, 0.22, 0.18, 0.14, chaletRed, solid, true)
    for (let k = 0; k < 8; k++) {
      const a = (k * pi) / 4
      b.dot(wu + Math.cos(a) * 0.44, 2.3 + Math.sin(a) * 0.44, northFaceV - 0.09, 0.06, 0.06, 0.06, fairyGold, glow, true)
    }
  }
}

// ============================================================================
// 4. Lower South Sandstone Fireplace Arch & Lower West Living Plant Wall
//    (Clean vertical seam at local y = 5.998 -> world y = 38.998, meeting 10F y = 39.002)
// ============================================================================

function buildSouthFireplaceBase(b: Batch, m: Mats9f) {
  const { sandstoneMat } = m
  const fp = HANKYU_9F_FIREPLACE_BOX
  const cu = (fp.u0 + fp.u1) / 2 // -25.0
  const cv = (fp.v0 + fp.v1) / 2 // 87.1
  const w = fp.u1 - fp.u0 - 0.08 // 7.92
  const d = fp.v1 - fp.v0 - 0.08 // 2.12
  const h = 5.998
  const frontV = cv - d / 2 // faces north (-v) into Festival Plaza

  // Structural rear & hearth backing core (recessed behind ashlar face blocks)
  b.block(cu, h / 2, cv + 0.34, w - 0.12, h, d - 0.72, sandstoneOchreC, sandstoneMat)

  // Left & right rough-dressed ochre sandstone ashlar piers framing the hearth arch
  const archHalfW = 2.05
  const pierW = (w - archHalfW * 2) / 2
  const tones = [sandstoneOchreA, sandstoneOchreB, sandstoneOchreC]
  const courses = 11
  const courseH = 5.52 / courses

  for (let row = 0; row < courses; row++) {
    const ry = (row + 0.5) * courseH
    const tone = tones[row % tones.length]
    const alt = tones[(row + 1) % tones.length]
    if (ry < 3.42) {
      for (const s of [-1, 1]) {
        const pu = cu + s * (archHalfW + pierW / 2)
        const jitter = (row % 2 === 0 ? 0.02 : -0.02)
        b.block(pu, ry, frontV + 0.42 + jitter, pierW - 0.04, courseH - 0.02, 0.82, s < 0 ? tone : alt, sandstoneMat)
      }
    } else {
      // Full-width upper chimney masonry above the hearth arch
      const segs = 5
      const sw = w / segs
      for (let k = 0; k < segs; k++) {
        const su = cu - w / 2 + (k + 0.5) * sw
        const jitter = ((row + k) % 2 === 0 ? 0.022 : -0.018)
        b.block(su, ry, frontV + 0.42 + jitter, sw - 0.03, courseH - 0.02, 0.82, tones[(row + k) % 3], sandstoneMat)
      }
    }
  }

  // Recessed dark hearth firebox alcove & radial arch voussoir crown
  b.block(cu, 1.72, frontV + 0.86, archHalfW * 1.92, 3.36, 0.16, 0x3b2d23, sandstoneMat)
  b.block(cu, 0.24, frontV + 0.52, archHalfW * 1.9, 0.48, 0.68, 0x5c4738, sandstoneMat)
  // Warm amber hearth glow bar & festive log/lantern hearth light inside alcove
  b.block(cu, 0.62, frontV + 0.68, archHalfW * 1.35, 0.18, 0.28, 0xffb354, glow)
  b.block(cu, 3.18, frontV + 0.72, archHalfW * 1.5, 0.08, 0.16, 0xffd792, glow)

  for (let k = 0; k < 9; k++) {
    const a = (k / 8) * pi
    const vu = cu - Math.cos(a) * (archHalfW - 0.12)
    const vy = 2.45 + Math.sin(a) * 1.02
    b.block(vu, vy, frontV + 0.34, 0.44, 0.32, 0.48, k % 2 === 0 ? sandstoneOchreB : sandstoneOchreA, sandstoneMat, 0, 0, a - halfPi)
  }

  // Twin tall frosted-white warm architectural wall sconces flanking the fireplace (photo 07)
  for (const s of [-1, 1]) {
    const su = cu + s * (archHalfW + pierW * 0.52)
    b.block(su, 2.55, frontV + 0.04, 0.28, 1.18, 0.12, bronzeDark, steel)
    b.block(su, 2.55, frontV - 0.02, 0.22, 1.06, 0.09, 0xfff3d8, glow)
  }

  // Festive evergreen Christmas wreath centered above the hearth arch
  b.block(cu, 4.35, frontV - 0.01, 1.28, 1.28, 0.18, evergreenDeep, foliageMat, 0, 0, 0, wheelGeo)
  b.dot(cu, 4.96, frontV - 0.05, 0.28, 0.22, 0.16, chaletRed, solid, true)
  for (let k = 0; k < 10; k++) {
    const a = (k * pi * 2) / 10
    b.dot(cu + Math.cos(a) * 0.54, 4.35 + Math.sin(a) * 0.54, frontV - 0.06, 0.075, 0.075, 0.075, fairyGold, glow, true)
  }

  // Sandstone mantel cornice at local y = 5.66 + cascading evergreen ivy clusters (meets 10F cleanly at 5.998)
  b.block(cu, 5.66, frontV + 0.42, w + 0.02, 0.32, 0.94, sandstoneOchreB, sandstoneMat)
  b.block(cu, 5.928, cv, w - 0.06, 0.14, d - 0.04, sandstoneOchreA, sandstoneMat)
  const rng = random(9912)
  for (let i = 0; i < 26; i++) {
    const iu = cu - w / 2 + 0.3 + ((w - 0.6) * i) / 25
    const drop = 0.28 + rng() * 0.52
    b.dot(iu, 5.56 - drop * 0.45, frontV - 0.03, 0.36 + rng() * 0.2, drop, 0.24, i % 3 === 0 ? evergreenBright : i % 2 === 0 ? evergreenMid : evergreenDeep, foliageMat, true)
  }
}

function buildWestPlantWallBase(b: Batch) {
  const pw = HANKYU_9F_PLANT_WALL_BOX
  const cu = (pw.u0 + pw.u1) / 2
  const cv = (pw.v0 + pw.v1) / 2
  const d = pw.u1 - pw.u0 - 0.06
  const w = pw.v1 - pw.v0 - 0.06
  const h = 5.998
  const frontU = pw.u1 - 0.04 // faces +u east into Festival Plaza

  // Dark architectural bronze frame & deep-green botanical backing panel
  b.block(cu - 0.12, h / 2, cv, d - 0.22, h, w, bronzeDark, steel)
  b.block(frontU - 0.24, h / 2, cv, 0.12, h - 0.16, w - 0.2, 0x162c17, foliageMat)
  // Top & side bronze border molding
  b.block(frontU - 0.1, 0.14, cv, 0.24, 0.28, w, bronzeDark, steel)
  b.block(frontU - 0.1, h - 0.08, cv, 0.24, 0.16, w, bronzeDark, steel)
  b.block(frontU - 0.06, h - 0.19, cv, 0.05, 0.04, w - 0.32, warm, glow)

  // Dense multi-layered vertical living plant foliage (local y = 0.32 -> 5.72, strictly inside box)
  const rng = random(9927)
  const leafColors = [evergreenDeep, evergreenMid, evergreenBright, 0x265224, 0x56863c]
  for (let row = 0; row < 15; row++) {
    const ly = 0.42 + (row / 14) * 5.2
    for (let col = 0; col < 12; col++) {
      const lv = pw.v0 + 0.26 + (col / 11) * (w - 0.46)
      const jitterU = frontU - 0.12 + (rng() - 0.5) * 0.08
      const sc = 0.28 + rng() * 0.24
      b.dot(
        jitterU,
        ly + (rng() - 0.5) * 0.12,
        lv + (rng() - 0.5) * 0.12,
        0.16 + rng() * 0.08,
        sc,
        sc * 1.15,
        leafColors[Math.floor(rng() * leafColors.length)],
        foliageMat,
        true,
      )
    }
  }
}

// ============================================================================
// 5. 2026-12-15 Christmas Market ("Tie the Magic") Centerpiece:
//    Octagonal Merry-Go-Round & 8 m Mirror-Ball Prism Tree (world y = 33..42.45)
//    + Two Classic Warm-Lit Evergreen Christmas Trees
// ============================================================================

function buildChristmasCenterpiece(b: Batch, m: Mats9f) {
  const { plasterMat, walnutMat } = m
  const { u: cu, v: cv } = HANKYU_9F_CENTERPIECE

  // 5A. Illuminated Octagonal Carousel Stage (local y = 0.0 -> 0.44, radius <= 3.05 m inside 6.4x6.4 box)
  b.block(cu, 0.12, cv, 6.0, 0.24, 6.0, crimsonVelvet, solid, pi / 8, 0, 0, octGeo)
  b.block(cu, 0.32, cv, 5.62, 0.18, 5.62, 0x213928, solid, pi / 8, 0, 0, octGeo)
  b.block(cu, 0.42, cv, 5.68, 0.045, 5.68, bronzeChampagne, steel, pi / 8, 0, 0, octGeo)
  b.block(cu, 0.25, cv, 5.92, 0.04, 5.92, fairyGold, glow, pi / 8, 0, 0, octGeo)
  contact(b, cu, 0.015, cv, 7.6, 7.6)

  // 8 ornate dark-iron perimeter posts crowned with glowing faceted diamond crystal lanterns (photo 04)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4 + pi / 8
    const px = cu + Math.cos(a) * 2.86
    const pz = cv + Math.sin(a) * 2.86
    b.block(px, 0.96, pz, 0.075, 1.5, 0.075, 0x2a2523, steel)
    b.block(px, 1.76, pz, 0.28, 0.46, 0.28, i % 2 === 0 ? 0xfff2d2 : 0xffe0b2, glow, a, 0, 0, prismGemGeo)
    // Low perimeter guardrail bar connecting adjacent posts
    const aNext = ((i + 1) * pi) / 4 + pi / 8
    const nx = cu + Math.cos(aNext) * 2.86
    const nz = cv + Math.sin(aNext) * 2.86
    b.pipe(px, 0.98, pz, nx, 0.98, nz, 0.042, bronzeChampagne, steel)
    b.pipe(px, 0.62, pz, nx, 0.62, nz, 0.032, 0x2f2926, steel)
  }

  // 5B. European Merry-Go-Round Carousel (local y = 0.44 -> 3.12)
  // Central mirrored champagne-and-ivory core column
  b.block(cu, 1.66, cv, 1.04, 2.44, 1.04, 0xf2e9d6, plasterMat, 0, 0, 0, octGeo)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    b.block(cu + Math.cos(a) * 0.54, 1.66, cv + Math.sin(a) * 0.54, 0.045, 2.24, 0.045, fairyGold, glow)
  }

  // 6 sculpted European carousel horses on gleaming brass poles
  for (let i = 0; i < 6; i++) {
    const a = (i * pi * 2) / 6
    const hr = 1.78
    const hx = cu + Math.cos(a) * hr
    const hz = cv + Math.sin(a) * hr
    const tangentYaw = -a // horse faces tangentially around carousel
    const bob = i % 2 === 0 ? 0.14 : -0.1
    const hy = 1.38 + bob

    // Gleaming vertical brass carousel pole
    b.block(hx, 1.66, hz, 0.055, 2.44, 0.055, bronzeChampagne, steel, 0, 0, 0, discGeo)
    // Stylized horse torso, arched neck, head, crimson-and-gold saddle & legs
    b.block(hx, hy, hz, 0.34, 0.34, 0.86, 0xf8f3e8, solid, tangentYaw)
    b.block(hx, hy + 0.18, hz, 0.36, 0.1, 0.36, i % 2 === 0 ? crimsonVelvet : 0x1e4a38, solid, tangentYaw)
    const [nu, nv] = inFrame(hx, hz, tangentYaw, 0, 0.38)
    b.block(nu, hy + 0.28, nv, 0.22, 0.42, 0.26, 0xf8f3e8, solid, tangentYaw, 0.34, 0)
    const [hu, hv] = inFrame(hx, hz, tangentYaw, 0, 0.54)
    b.block(hu, hy + 0.44, hv, 0.2, 0.2, 0.32, 0xf8f3e8, solid, tangentYaw, 0.45, 0)
    // Golden mane & legs
    b.block(nu, hy + 0.34, nv, 0.09, 0.34, 0.12, 0xdfb868, steel, tangentYaw, 0.32, 0)
    const [fu, fv] = inFrame(hx, hz, tangentYaw, 0, 0.28)
    const [bu, bv] = inFrame(hx, hz, tangentYaw, 0, -0.3)
    b.block(fu, hy - 0.28, fv, 0.16, 0.38, 0.14, 0xf2ebd8, solid, tangentYaw, -0.38, 0)
    b.block(bu, hy - 0.28, bv, 0.16, 0.38, 0.14, 0xf2ebd8, solid, tangentYaw, 0.34, 0)
  }

  // Scalloped crimson-and-champagne-gold carousel canopy crown (local y = 2.82 -> 3.16)
  b.block(cu, 2.94, cv, 5.45, 0.26, 5.45, crimsonVelvet, solid, pi / 8, 0, 0, octGeo)
  b.block(cu, 3.1, cv, 5.58, 0.08, 5.58, bronzeChampagne, steel, pi / 8, 0, 0, octGeo)
  for (let i = 0; i < 24; i++) {
    const a = (i * pi * 2) / 24
    b.dot(cu + Math.cos(a) * 2.74, 2.86, cv + Math.sin(a) * 2.74, 0.11, 0.11, 0.11, 0xffe49e, glow, true)
  }

  // 5C. 8 m Mirror-Ball Prism Tree ("Tie the Magic", local y = 3.16 -> 9.45 = world y 36.16 -> 42.45)
  const treeBaseY = 3.25
  const treeApexY = 8.95
  const baseR = 2.82

  // 12 sweeping champagne-silver structural ribs forming the open prism cone
  for (let i = 0; i < 12; i++) {
    const a = (i * pi * 2) / 12
    const bx = cu + Math.cos(a) * baseR
    const bz = cv + Math.sin(a) * baseR
    const tx = cu + Math.cos(a) * 0.14
    const tz = cv + Math.sin(a) * 0.14
    b.pipe(bx, treeBaseY, bz, tx, treeApexY, tz, 0.055, 0xe8e4dc, mirrorSilverMat)
  }

  // 4 horizontal crystalline prism rings & iridescent diamond facets around the cone
  const tiers = [
    { y: 3.45, r: 2.74, facets: 16 },
    { y: 4.75, r: 2.18, facets: 14 },
    { y: 6.1, r: 1.56, facets: 12 },
    { y: 7.45, r: 0.92, facets: 10 },
  ]
  for (const [ti, tier] of tiers.entries()) {
    b.block(cu, tier.y, cv, tier.r * 2, tier.r * 2, 1, 0xebe8e0, mirrorSilverMat, 0, halfPi, 0, ringThinGeo)
    for (let k = 0; k < tier.facets; k++) {
      const a = (k * pi * 2) / tier.facets + ti * 0.2
      const fx = cu + Math.cos(a) * tier.r
      const fz = cv + Math.sin(a) * tier.r
      const facetTint = k % 3 === 0 ? 0xf6f9ff : k % 3 === 1 ? 0xfff2dc : 0xe9dcff
      b.block(fx, tier.y + 0.22, fz, 0.36, 0.62, 0.14, facetTint, prismGlassMat, -a + halfPi, -0.35, 0, prismGemGeo)
      if (k % 2 === 0) {
        b.dot(fx, tier.y, fz, 0.12, 0.12, 0.12, k % 4 === 0 ? 0xfff8e6 : 0xdceeff, glow, true)
      }
    }
  }

  // Two stacked luminous geodesic mirror-ball spheres nested inside the prism cone (photo 01 & 05!)
  const addGeodesicMirrorBall = (cy: number, r: number) => {
    // Gleaming central silver mirror sphere + bright inner sparkle core
    b.dot(cu, cy, cv, r * 1.48, r * 1.48, r * 1.48, 0xf2f4f8, mirrorSilverMat, false)
    // 3 orthogonal + 2 diagonal luminous white-silver geodesic wire rings
    for (const [rx, ry, rz] of [
      [halfPi, 0, 0],
      [0, 0, 0],
      [0, halfPi, 0],
      [0, pi / 4, pi / 4],
      [0, -pi / 4, pi / 4],
    ] as const) {
      b.block(cu, cy, cv, r * 2.02, r * 2.02, 1, 0xf6f9ff, glow, ry, rx, rz, ringThinGeo)
    }
    // Faceted mirror-ball sparkle glints across the sphere surface
    for (let j = 0; j < 20; j++) {
      const phi = Math.acos(1 - (2 * (j + 0.5)) / 20)
      const theta = j * 2.39996
      const gx = cu + r * 0.92 * Math.sin(phi) * Math.cos(theta)
      const gy = cy + r * 0.92 * Math.cos(phi)
      const gz = cv + r * 0.92 * Math.sin(phi) * Math.sin(theta)
      b.dot(gx, gy, gz, 0.13, 0.13, 0.13, j % 3 === 0 ? 0xffecc0 : 0xffffff, glow, true)
    }
  }
  addGeodesicMirrorBall(5.0, 1.32)
  addGeodesicMirrorBall(6.95, 0.84)

  // Sweeping "Tie the Magic" glowing champagne-gold & pearl-white spiral ribbons + evergreen fir coil
  const spiralSteps = 44
  for (let i = 0; i < spiralSteps; i++) {
    const t0 = i / spiralSteps
    const t1 = (i + 1) / spiralSteps
    const a0 = t0 * pi * 5.0
    const a1 = t1 * pi * 5.0
    const y0 = treeBaseY + 0.25 + t0 * (treeApexY - treeBaseY - 0.5)
    const y1 = treeBaseY + 0.25 + t1 * (treeApexY - treeBaseY - 0.5)
    const r0 = baseR * (1 - t0 * 0.91) + 0.08
    const r1 = baseR * (1 - t1 * 0.91) + 0.08
    // Primary glowing champagne-gold ribbon
    b.pipe(
      cu + Math.cos(a0) * r0,
      y0,
      cv + Math.sin(a0) * r0,
      cu + Math.cos(a1) * r1,
      y1,
      cv + Math.sin(a1) * r1,
      0.085,
      i % 2 === 0 ? 0xffe5a0 : 0xfff8e8,
      glow,
    )
    // Opposite evergreen fir garland ribbon (echoing photo 01 & 05 pine wrapping on the prism tree)
    const ga0 = a0 + pi
    const ga1 = a1 + pi
    b.pipe(
      cu + Math.cos(ga0) * r0,
      y0,
      cv + Math.sin(ga0) * r0,
      cu + Math.cos(ga1) * r1,
      y1,
      cv + Math.sin(ga1) * r1,
      0.11,
      evergreenMid,
      foliageMat,
    )
    if (i % 3 === 0) {
      b.dot(cu + Math.cos(ga0) * (r0 + 0.05), y0, cv + Math.sin(ga0) * (r0 + 0.05), 0.11, 0.11, 0.11, fairyGold, glow, true)
    }
  }

  // Floating suspended crystal diamond & mini mirror-ball pendants around the lower rim (local y = 2.95..3.45)
  for (let i = 0; i < 12; i++) {
    const a = (i * pi * 2) / 12 + pi / 12
    const pr = 2.88
    const px = cu + Math.cos(a) * pr
    const pz = cv + Math.sin(a) * pr
    const drop = i % 2 === 0 ? 0.42 : 0.24
    b.pipe(px, treeBaseY + 0.12, pz, px, treeBaseY - drop, pz, 0.015, 0xd8dce0, steel)
    b.block(px, treeBaseY - drop, pz, 0.26, 0.38, 0.26, i % 2 === 0 ? 0xf6f8ff : 0xffeac2, i % 2 === 0 ? mirrorSilverMat : glow, a, 0, 0, prismGemGeo)
  }

  // Radiant 8-point golden-white Christmas star finial (local y = 9.05 -> 9.45 = world 42.05 -> 42.45)
  const starY = 9.22
  b.block(cu, starY, cv, 0.12, 0.46, 0.12, 0xfff6d4, glow)
  b.block(cu, starY, cv, 0.46, 0.12, 0.12, 0xfff6d4, glow)
  b.block(cu, starY, cv, 0.12, 0.12, 0.46, 0xfff6d4, glow)
  b.block(cu, starY, cv, 0.34, 0.34, 0.34, 0xffe290, glow, pi / 4, pi / 4, 0, prismGemGeo)

  // 5D. Two Classic Warm-Lit Evergreen Christmas Trees in Festive Gift-Box Planters
  const rng = random(9944)
  for (const tree of HANKYU_9F_EVERGREEN_TREES) {
    const { u: tu, v: tv } = tree
    // Crimson-and-gold gift-box planter strictly inside 1.8 x 1.8 m collision box
    b.block(tu, 0.34, tv, 1.38, 0.68, 1.38, chaletRed, solid)
    b.block(tu, 0.34, tv, 1.42, 0.66, 0.22, bronzeChampagne, steel)
    b.block(tu, 0.34, tv, 0.22, 0.66, 1.42, bronzeChampagne, steel)
    b.block(tu, 0.7, tv, 1.44, 0.06, 1.44, 0xf2e4c2, solid)
    contact(b, tu, 0.015, tv, 2.2, 2.2)

    // Trunk & 5 layered evergreen pine tiers (keeping lower boughs within 1.65 m inside 1.8 m collision)
    b.block(tu, 1.6, tv, 0.22, 1.8, 0.22, timberDark, walnutMat, 0, 0, 0, discGeo)
    const layers = [
      { y: 1.35, r: 1.56, h: 1.1 },
      { y: 2.02, r: 1.32, h: 1.02 },
      { y: 2.66, r: 1.04, h: 0.94 },
      { y: 3.24, r: 0.76, h: 0.84 },
      { y: 3.74, r: 0.46, h: 0.72 },
    ]
    for (const [li, ly] of layers.entries()) {
      b.block(tu, ly.y, tv, ly.r, ly.h, ly.r, li % 2 === 0 ? evergreenDeep : evergreenMid, foliageMat, li * 0.4, 0, 0, coneGeo)
      const ornaments = 10 - li
      for (let k = 0; k < ornaments; k++) {
        const a = (k * pi * 2) / ornaments + rng() * 0.35
        const or = ly.r * 0.44
        const oy = ly.y - ly.h * 0.16 + rng() * ly.h * 0.34
        b.dot(
          tu + Math.cos(a) * or,
          oy,
          tv + Math.sin(a) * or,
          0.095,
          0.095,
          0.095,
          k % 3 === 0 ? chaletRed : k % 3 === 1 ? fairyGold : 0xfff5d4,
          k % 3 === 0 ? solid : glow,
          true,
        )
      }
    }
    // Glowing golden star topper at local y = 4.22
    b.block(tu, 4.22, tv, 0.28, 0.28, 0.28, 0xffe89e, glow, pi / 4, pi / 4, 0, prismGemGeo)
  }
}

// ============================================================================
// 6. Christmas Market Booths — Plaza A-E & Event Hall (催場) Zones 1-8
//    Strictly inside every collision box (inset >= 0.04 m) for zero grid/margin hits!
// ============================================================================

function buildMarketBooth(b: Batch, spec: MarketBoothSpec, rng: () => number, m: Mats9f) {
  const { plasterMat, woodMat, walnutMat, displayGlassMat } = m
  const cu = (spec.u0 + spec.u1) / 2
  const cv = (spec.v0 + spec.v1) / 2
  const spanU = spec.u1 - spec.u0
  const spanV = spec.v1 - spec.v0
  const eastWest = Math.abs(Math.sin(spec.yaw)) > 0.5
  // Local width along storefront face (x'), depth front-to-back (z')
  const W = (eastWest ? spanV : spanU) - 0.14
  const D = (eastWest ? spanU : spanV) - 0.14
  const yaw = spec.yaw

  const place = (
    lu: number,
    ly: number,
    lv: number,
    w: number,
    h: number,
    d: number,
    ink: number,
    mat: T.Material = solid,
    rx = 0,
    rz = 0,
    geo?: T.BufferGeometry,
  ) => {
    const [u, v] = inFrame(cu, cv, yaw, lu, lv)
    b.block(u, ly, v, w, h, d, ink, mat, yaw, rx, rz, geo)
  }

  const frontZ = D / 2
  const backZ = -D / 2
  const postH = spec.style === 'germanFachwerk' ? 2.75 : 2.55
  const ridgeH = spec.h - 0.08
  const roofRise = ridgeH - postH
  const roofSlope = Math.atan2(roofRise, D / 2)
  const roofSpan = Math.hypot(D / 2, roofRise)

  contact(b, cu, 0.012, cv, spanU + 0.4, spanV + 0.4)

  if (spec.style === 'greenhouseWhite') {
    // Authentic white open gabled timber greenhouse pavilion (photo 01 foreground!)
    // Corner & intermediate crisp white painted timber posts
    const postCols = Math.max(2, Math.round(W / 2.2) + 1)
    const frontPostZ = frontZ - 0.16
    for (let i = 0; i < postCols; i++) {
      const lx = -W / 2 + 0.08 + ((W - 0.16) * i) / (postCols - 1)
      for (const lz of [backZ + 0.08, frontPostZ]) {
        place(lx, postH / 2, lz, 0.12, postH, 0.12, chaletWhite, plasterMat)
      }
      // Open white gable truss rafters & ridge ties
      for (const s of [-1, 1]) {
        place(lx, postH + roofRise / 2, (s * D) / 4, 0.09, 0.1, roofSpan, chaletWhite, plasterMat, s * roofSlope)
      }
      place(lx, postH + 0.04, (backZ + 0.08 + frontPostZ) / 2, 0.08, 0.08, frontPostZ - (backZ + 0.08), chaletWhite, plasterMat)
    }
    // White longitudinal eaves beams, ridge beam & sparkling warm #ffcf70 fairy-light strings
    place(0, ridgeH, 0, W, 0.11, 0.11, chaletWhite, plasterMat)
    for (const [s, eaveZ] of [
      [-1, backZ + 0.08],
      [1, frontPostZ],
    ] as const) {
      place(0, postH, eaveZ, W, 0.12, 0.12, chaletWhite, plasterMat)
      place(0, postH + roofRise * 0.5, s * (D * 0.25), W, 0.06, 0.06, chaletWhite, plasterMat)
      const bulbs = Math.max(6, Math.round(W * 2.2))
      for (let k = 0; k < bulbs; k++) {
        const bx = -W / 2 + 0.2 + ((W - 0.4) * k) / (bulbs - 1)
        const [bu, bv] = inFrame(cu, cv, yaw, bx, eaveZ - s * 0.04)
        b.dot(bu, postH - 0.08, bv, 0.075, 0.075, 0.075, fairyGold, glow, true)
        const [ru, rv] = inFrame(cu, cv, yaw, bx, s * (D * 0.22))
        b.dot(ru, postH + roofRise * 0.54, rv, 0.068, 0.068, 0.068, 0xfff0c2, glow, true)
      }
    }
    // Low cream display counter along front & warm wooden merchandise shelves inside
    place(0, 0.48, frontZ - 0.42, W - 0.24, 0.96, 0.68, 0xf2ead9, plasterMat)
    place(0, 0.98, frontZ - 0.42, W - 0.2, 0.06, 0.74, timberHoney, woodMat)
    place(0, 0.92, backZ + 0.28, W - 0.28, 1.84, 0.36, 0xede3d0, plasterMat)
    // Display goods (ornaments, tea tins, music boxes & pastel gift boxes)
    const items = Math.max(5, Math.floor(W * 1.6))
    const merchColors = [0xc93a3e, 0xe8c474, 0x2c6b4b, 0xf4eee4, 0x8db2c8, 0xd88894]
    for (let k = 0; k < items; k++) {
      const ix = -W / 2 + 0.42 + ((W - 0.84) * k) / Math.max(1, items - 1)
      place(ix, 1.12, frontZ - 0.42, 0.26, 0.22, 0.24, merchColors[k % merchColors.length], solid)
      place(ix, 1.38, backZ + 0.44, 0.28, 0.24, 0.22, merchColors[(k + 2) % merchColors.length], solid)
      if (k % 2 === 0) {
        const [gu, gv] = inFrame(cu, cv, yaw, ix, frontZ - 0.42)
        b.dot(gu, 1.29, gv, 0.1, 0.1, 0.1, 0xffe6a8, glow, true)
      }
    }
  } else if (spec.style === 'germanFachwerk') {
    // Iconic German Käthe Wohlfahrt Bavarian half-timbered Christmas village house (Zone 5)
    place(0, postH / 2, -0.22, W - 0.16, postH, D - 0.52, 0xf0e6d2, plasterMat)
    // Half-timbered dark walnut vertical & diagonal beams on front/sides
    const bays = 6
    for (let i = 0; i <= bays; i++) {
      const lx = -W / 2 + 0.12 + ((W - 0.24) * i) / bays
      place(lx, postH / 2, frontZ - 0.36, 0.14, postH, 0.14, timberDark, walnutMat)
    }
    place(0, 1.18, frontZ - 0.35, W - 0.16, 0.12, 0.14, timberDark, walnutMat)
    place(0, postH - 0.08, frontZ - 0.35, W - 0.16, 0.16, 0.16, timberDark, walnutMat)
    // Deep Bavarian burgundy-and-forest counter & glowing German ornament showcase windows
    place(0, 0.52, frontZ - 0.28, W - 0.24, 1.04, 0.52, 0x264830, plasterMat)
    place(0, 1.06, frontZ - 0.28, W - 0.2, 0.06, 0.58, timberHoney, woodMat)
    place(0, 1.72, frontZ - 0.44, W - 0.56, 1.04, 0.06, 0xffe9be, glow)
    // Spinning German wooden Christmas pyramids & red nutcrackers inside the glowing bay
    for (let k = -4; k <= 4; k++) {
      const kx = k * 1.12
      place(kx, 1.48, frontZ - 0.28, 0.28, 0.72, 0.28, k % 2 === 0 ? timberHoney : chaletRed, woodMat, 0, 0, coneGeo)
      const [pu, pv] = inFrame(cu, cv, yaw, kx, frontZ - 0.28)
      b.dot(pu, 1.9, pv, 0.11, 0.11, 0.11, fairyGold, glow, true)
    }
    // Snow-dusted steep burgundy pitched roof + twin decorative dormer gables
    for (const s of [-1, 1]) {
      place(0, postH + roofRise / 2, (s * D) / 4, W, 0.14, roofSpan + 0.04, 0x6c1d22, solid, s * roofSlope)
      place(0, postH + roofRise / 2 + 0.09, (s * D) / 4, W - 0.1, 0.05, roofSpan - 0.08, 0xf7f5ef, plasterMat, s * roofSlope)
    }
    // Pine garland along eaves with golden lights
    place(0, postH - 0.04, frontZ - 0.1, W - 0.16, 0.22, 0.2, evergreenDeep, foliageMat)
    for (let k = 0; k < 18; k++) {
      const bx = -W / 2 + 0.35 + ((W - 0.7) * k) / 17
      const [bu, bv] = inFrame(cu, cv, yaw, bx, frontZ - 0.04)
      b.dot(bu, postH - 0.08, bv, 0.08, 0.08, 0.08, k % 3 === 0 ? chaletRed : fairyGold, k % 3 === 0 ? solid : glow, true)
    }
  } else {
    // European Christmas Chalet (ヒュッテ): dark timber or warm honey cedar + red/white pitched roof
    const darkChalet = spec.style === 'chaletRedWhite'
    const wallTint = darkChalet ? timberDark : timberHoney
    const wallTimberMat = darkChalet ? walnutMat : woodMat
    const roofStripeA = chaletRed
    const roofStripeB = darkChalet ? chaletWhite : 0x7c1f24

    // Rear cabin wall & half-height side walls (front posts recessed to frontZ - 0.16 to stay cleanly behind signboard)
    place(0, postH / 2, backZ + 0.12, W - 0.16, postH, 0.22, wallTint, wallTimberMat)
    for (const s of [-1, 1]) {
      place(s * (W / 2 - 0.12), postH / 2, -0.14, 0.2, postH, D - 0.44, wallTint, wallTimberMat)
      place(s * (W / 2 - 0.12), postH / 2, frontZ - 0.16, 0.14, postH, 0.14, wallTint, wallTimberMat)
    }
    // Front wooden service counter + warm illuminated showcase + interior wall wash
    place(0, 0.5, frontZ - 0.36, W - 0.32, 1.0, 0.62, wallTint, wallTimberMat)
    place(0, 1.02, frontZ - 0.36, W - 0.26, 0.06, 0.68, 0xf2e2c8, woodMat)
    place(0, 1.32, frontZ - 0.36, W - 0.44, 0.54, 0.52, ARCH_GLASS_COLOR, displayGlassMat)
    place(0, 2.38, frontZ - 0.36, W - 0.48, 0.05, 0.12, 0xffe4ad, glow)

    // Merchandise on counter & back shelves
    const count = Math.max(4, Math.floor(W * 1.4))
    for (let k = 0; k < count; k++) {
      const mx = -W / 2 + 0.45 + ((W - 0.9) * k) / Math.max(1, count - 1)
      const tint = k % 3 === 0 ? 0xd94538 : k % 3 === 1 ? 0xe5b864 : 0x326444
      place(mx, 1.18, frontZ - 0.36, 0.24, 0.24, 0.22, tint, solid)
      place(mx, 1.56, backZ + 0.38, 0.26, 0.28, 0.2, k % 2 === 0 ? 0xf2e4c4 : tint, solid)
    }

    // Striped red-and-white (or crimson-burgundy) pitched chalet roof
    const stripes = Math.max(6, Math.round(W * 1.5))
    const sw = W / stripes
    for (let i = 0; i < stripes; i++) {
      const sx = -W / 2 + (i + 0.5) * sw
      const col = i % 2 === 0 ? roofStripeA : roofStripeB
      for (const s of [-1, 1]) {
        place(sx, postH + roofRise / 2, (s * D) / 4, sw - 0.008, 0.11, roofSpan + 0.02, col, solid, s * roofSlope)
      }
    }
    // Lush pine garland eaves with glowing warm fairy lights (cleanly above signboard)
    place(0, postH + 0.04, frontZ - 0.12, W - 0.14, 0.18, 0.16, evergreenMid, foliageMat)
    const lights = Math.max(7, Math.round(W * 2))
    for (let k = 0; k < lights; k++) {
      const lx = -W / 2 + 0.24 + ((W - 0.48) * k) / (lights - 1)
      const [lu, lv] = inFrame(cu, cv, yaw, lx, frontZ - 0.05)
      b.dot(lu, postH + 0.02, lv, 0.072, 0.072, 0.072, rng() > 0.25 ? fairyGold : 0xfff7dc, glow, true)
    }
  }

  // Branded market booth fascia signboard mounted cleanly IN FRONT of timber posts (frontZ - 0.024 <= frontZ, strictly inside footprint!)
  const signW = Math.min(W - 0.45, 4.6)
  const signH = Math.min(0.66, Math.max(0.52, signW * 0.18))
  const signY = postH - 0.38
  const [sbU, sbV] = inFrame(cu, cv, yaw, 0, frontZ - 0.055)
  b.block(sbU, signY, sbV, signW + 0.06, signH + 0.06, 0.05, bronzeDark, steel, yaw)
  const [sfU, sfV] = inFrame(cu, cv, yaw, 0, frontZ - 0.024)
  b.wall(sfU, signY, sfV, signW, signH, yaw, marketBoothSignMat(spec, signW, signH))
}

function buildMarketBooths(b: Batch, m: Mats9f) {
  const rng = random(20261215)
  for (const booth of hankyu9fMarketBooths) {
    buildMarketBooth(b, booth, rng, m)
  }
}

// ============================================================================
// 7. Verified 2026 9F Cafés: à le Loïc PROVENCE, Marufuku Coffee, Starbucks Tea & Café
// ============================================================================

function buildCafes(b: Batch, m: Mats9f) {
  const { plasterMat, woodMat, walnutMat, displayGlassMat } = m
  // ---- 7A. ア・ル・ロイック (à le Loïc PROVENCE, facing +u east beside Grand Staircase) ----
  {
    const box = HANKYU_9F_A_LE_LOIC_BOX
    const cu = (box.u0 + box.u1) / 2
    const cv = (box.v0 + box.v1) / 2
    const D = box.u1 - box.u0 - 0.12
    const W = box.v1 - box.v0 - 0.12
    const yaw = halfPi
    const frontZ = D / 2

    const p = (lu: number, ly: number, lv: number, w: number, h: number, d: number, ink: number, mat: T.Material = solid) => {
      const [u, v] = inFrame(cu, cv, yaw, lu, lv)
      b.block(u, ly, v, w, h, d, ink, mat, yaw)
    }

    // Back & side Provençal cream plaster shell
    p(0, 2.36, -D / 2 + 0.16, W, 4.72, 0.28, creamStripe, plasterMat)
    for (const s of [-1, 1]) {
      p(s * (W / 2 - 0.14), 2.36, 0, 0.24, 4.72, D - 0.08, creamStripe, plasterMat)
    }
    // Signature tall sage-green & cream vertical-striped upper Provençal facade (local y = 2.55..4.70)
    const [fu, fv] = inFrame(cu, cv, yaw, 0, frontZ - 0.12)
    b.block(fu, 3.62, fv, W - 0.2, 2.16, 0.16, sageStripe, plasterMat, yaw)
    const [su, sv] = inFrame(cu, cv, yaw, 0, frontZ - 0.025)
    b.wall(su, 3.62, sv, W - 0.28, 2.08, yaw, aLeLoicFacadeMat(W - 0.28, 2.08))

    // Open crêpe & gelato bistro counter underneath (strictly inside footprint)
    p(0, 0.5, frontZ - 0.65, W - 0.6, 1.0, 0.84, 0xf2ecdf, plasterMat)
    p(0, 1.02, frontZ - 0.65, W - 0.56, 0.06, 0.9, timberHoney, woodMat)
    p(0, 1.32, frontZ - 0.65, W - 0.8, 0.52, 0.72, ARCH_GLASS_COLOR, displayGlassMat)
    p(0, 2.48, frontZ - 0.65, W - 0.6, 0.05, 0.12, 0xffe9be, glow)
    // Colorful Provençal gelato pans & crêpe display trays
    const gelatoColors = [0xf4d2d8, 0xece3b4, 0xc3d99d, 0xf2b98a, 0xd8b4ce, 0xf7efe0]
    for (let i = 0; i < 6; i++) {
      const gx = -W / 2 + 1.1 + ((W - 2.2) * i) / 5
      p(gx, 1.14, frontZ - 0.65, 0.52, 0.16, 0.42, gelatoColors[i], solid)
    }
    contact(b, cu, 0.012, cv, box.u1 - box.u0 + 0.3, box.v1 - box.v0 + 0.3)
  }

  // ---- 7B. 丸福珈琲店 (OSAKA SENNICHIMAE 丸福珈琲店, sloped west JR window bay) ----
  {
    const { u: cu, v: cv, w: W0, d: D0, yaw } = HANKYU_9F_MARUFUKU
    const W = W0 - 0.16
    const D = D0 - 0.16
    const frontZ = D / 2
    const backZ = -D / 2

    const p = (
      lu: number,
      ly: number,
      lv: number,
      w: number,
      h: number,
      d: number,
      ink: number,
      mat: T.Material = solid,
      rx = 0,
      rz = 0,
      geo?: T.BufferGeometry,
    ) => {
      const [u, v] = inFrame(cu, cv, yaw, lu, lv)
      b.block(u, ly, v, w, h, d, ink, mat, yaw, rx, rz, geo)
    }

    // Warm herringbone walnut terrace deck plinth (strictly inside footprint, y = 0.014)
    p(0, 0.018, -0.35, W - 0.1, 0.03, D - 0.8, walnutDark, walnutMat)

    // Full-width iconic deep charcoal-black fascia (#22201e) rising flush to 9F ceiling + glowing white OSAKA SENNICHIMAE 丸福珈琲店 sign
    p(0, 4.18, frontZ - 0.24, W, 1.24, 0.32, charcoalMarufuku, steel)
    const [msu, msv] = inFrame(cu, cv, yaw, 0, frontZ - 0.065)
    b.wall(msu, 4.02, msv, Math.min(W - 0.6, 12.0), 0.84, yaw, marufukuFasciaMat(Math.min(W - 0.6, 12.0), 0.84))

    // Sloped warm taupe retractable awnings (above local y = 2.95, strictly inside footprint!)
    p(0, 3.3, frontZ - 0.58, W - 0.3, 0.08, 1.02, awningTaupe, plasterMat, 0.22)
    p(0, 3.04, frontZ - 0.14, W - 0.3, 0.28, 0.04, 0x6c655e, plasterMat)

    // Back window parapet & honey-oak half-height wainscoting enclosing the café seating (photos 02/03/07!)
    p(0, 0.54, backZ + 0.18, W - 0.3, 1.08, 0.24, timberHoney, woodMat)
    p(0, 1.24, backZ + 0.18, W - 0.3, 0.34, 0.06, charcoalMarufuku, steel)
    // Mid-depth honey-oak low divider wall with recessed wood panels & glowing white pleated table lamps
    p(1.4, 0.54, 0.42, W - 4.4, 1.08, 0.24, timberHoney, woodMat)
    p(1.4, 1.1, 0.42, W - 4.34, 0.06, 0.3, 0xd6a667, woodMat)
    for (const lx of [-5.2, -1.6, 2.0, 5.6, 8.2]) {
      p(lx, 1.24, 0.42, 0.04, 0.24, 0.04, bronzeChampagne, steel, 0, 0, discGeo)
      p(lx, 1.44, 0.42, 0.26, 0.26, 0.26, 0xfff6e0, glow, 0, 0, coneGeo)
    }

    // 4 iconic oversized rattan-cage floor lamps rising from fern planters (photos 02/03/07!)
    for (const lx of [-4.2, -0.4, 3.4, 7.2]) {
      // Dark charcoal square fern planter box
      p(lx, 0.32, -0.75, 0.92, 0.64, 0.92, 0x2c2926, solid)
      const [fu, fv] = inFrame(cu, cv, yaw, lx, -0.75)
      for (let k = 0; k < 5; k++) {
        const a = (k * pi * 2) / 5
        b.dot(fu + Math.cos(a) * 0.24, 0.72, fv + Math.sin(a) * 0.24, 0.38, 0.32, 0.38, evergreenMid, foliageMat, true)
      }
      // Brass stand + glowing white inner drum shade + tall open rattan rib cage
      p(lx, 1.56, -0.75, 0.065, 2.1, 0.065, bronzeChampagne, steel, 0, 0, discGeo)
      p(lx, 2.48, -0.75, 0.48, 0.56, 0.48, 0xfff6e2, glow, 0, 0, discGeo)
      for (let r = 0; r < 10; r++) {
        const a = (r * pi * 2) / 10
        const [ru, rv] = inFrame(cu, cv, yaw, lx + Math.cos(a) * 0.52, -0.75 + Math.sin(a) * 0.52)
        b.block(ru, 2.52, rv, 0.025, 0.96, 0.025, 0xa87c44, woodMat)
      }
      p(lx, 2.98, -0.75, 1.06, 1.06, 1, 0xa87c44, woodMat, halfPi, 0, ringThinGeo)
      p(lx, 2.06, -0.75, 1.06, 1.06, 1, 0xa87c44, woodMat, halfPi, 0, ringThinGeo)
    }

    // Vintage dark-brown wheeled Marufuku dessert & coffee cart (at local x = -7.6, strictly inside footprint!)
    const cartX = -7.4
    const cartZ = frontZ - 1.15
    p(cartX, 0.52, cartZ, 2.15, 0.72, 1.05, 0xcab6a2, walnutMat)
    p(cartX, 0.9, cartZ, 2.22, 0.06, 1.1, timberHoney, woodMat)
    // Glowing glass pastry showcase & arched taupe-brass canopy roof
    p(cartX, 1.38, cartZ, 1.98, 0.88, 0.92, ARCH_GLASS_COLOR, displayGlassMat)
    p(cartX, 1.76, cartZ, 1.86, 0.05, 0.14, 0xffe4aa, glow)
    for (let k = -2; k <= 2; k++) {
      p(cartX + k * 0.34, 1.05, cartZ, 0.22, 0.16, 0.28, k % 2 === 0 ? 0xeac082 : 0x8b4428, solid)
      p(cartX + k * 0.34, 1.38, cartZ, 0.2, 0.16, 0.24, 0xf4e8d2, solid)
    }
    p(cartX, 1.96, cartZ, 2.24, 0.26, 1.12, awningTaupe, steel)
    p(cartX, 2.12, cartZ, 2.08, 0.12, 0.98, bronzeChampagne, steel)
    // Spoked wooden cart wheels on both ends
    for (const s of [-1, 1]) {
      p(cartX + s * 0.98, 0.36, cartZ + 0.54, 0.68, 0.68, 0.1, 0xd4beaa, walnutMat, 0, 0, wheelGeo)
    }

    // Café tables, grounded black terrace chairs & grounded cream indoor lounge chairs + potted ficus trees
    for (const tx of [-3.6, -1.2, 1.2, 3.6, 6.0, 8.2]) {
      // Front terrace table & chairs (strictly inside footprint at frontZ - 1.3, grounded cleanly onto y = 0.03 plinth)
      p(tx, 0.72, frontZ - 1.3, 0.84, 0.05, 0.66, 0xcab8a8, walnutMat)
      p(tx, 0.36, frontZ - 1.3, 0.12, 0.7, 0.12, 0x22201e, steel)
      p(tx, 0.04, frontZ - 1.3, 0.42, 0.04, 0.42, 0x22201e, steel)
      for (const s of [-1, 1]) {
        const cx = tx + s * 0.56
        const cz = frontZ - 1.3
        p(cx, 0.44, cz, 0.36, 0.06, 0.36, 0x242220, solid)
        p(tx + s * 0.68, 0.68, cz, 0.06, 0.44, 0.34, 0x242220, solid)
        for (const lx of [-0.14, 0.14]) {
          for (const lz of [-0.14, 0.14]) {
            p(cx + lx, 0.22, cz + lz, 0.04, 0.4, 0.04, 0x1d1b1a, steel)
          }
        }
      }
      // Window-side lounge table & grounded cream chairs
      p(tx, 0.72, -1.95, 0.9, 0.05, 0.72, 0xcab8a8, walnutMat)
      p(tx, 0.36, -1.95, 0.12, 0.7, 0.12, 0x22201e, steel)
      p(tx, 0.04, -1.95, 0.44, 0.04, 0.44, 0x22201e, steel)
      for (const s of [-1, 1]) {
        const cx = tx + s * 0.6
        const cz = -1.95
        p(cx, 0.44, cz, 0.42, 0.08, 0.42, 0xebe0c8, solid)
        p(tx + s * 0.74, 0.68, cz, 0.08, 0.44, 0.42, 0xebe0c8, solid)
        for (const lx of [-0.16, 0.16]) {
          for (const lz of [-0.16, 0.16]) {
            p(cx + lx, 0.215, cz + lz, 0.045, 0.39, 0.045, walnutDark, walnutMat)
          }
        }
      }
    }
    // Lush potted ficus trees framing the terrace entrance (strictly inside frontZ - 0.45)
    for (const fx of [-4.9, 0.0, 4.9, 9.2]) {
      p(fx, 0.3, frontZ - 0.5, 0.56, 0.6, 0.56, 0x2b2928, solid)
      p(fx, 1.05, frontZ - 0.5, 0.08, 1.15, 0.08, timberDark, walnutMat, 0, 0, discGeo)
      const [tu, tv] = inFrame(cu, cv, yaw, fx, frontZ - 0.5)
      b.dot(tu, 1.72, tv, 0.78, 0.88, 0.78, evergreenBright, foliageMat, true)
    }
  }

  // ---- 7C. スターバックス (ティー＆カフェ) (STARBUCKS TEA & CAFÉ, east Concourse edge) ----
  {
    const box = HANKYU_9F_STARBUCKS_BOX
    const cu = (box.u0 + box.u1) / 2
    const cv = (box.v0 + box.v1) / 2
    const D = box.u1 - box.u0 - 0.14
    const W = box.v1 - box.v0 - 0.14
    const yaw = -halfPi // faces -u west into Festival Plaza
    const frontZ = D / 2
    const backZ = -D / 2

    const p = (
      lu: number,
      ly: number,
      lv: number,
      w: number,
      h: number,
      d: number,
      ink: number,
      mat: T.Material = solid,
      geo?: T.BufferGeometry,
    ) => {
      const [u, v] = inFrame(cu, cv, yaw, lu, lv)
      b.block(u, ly, v, w, h, d, ink, mat, yaw, 0, 0, geo)
    }

    // Warm greige upper soffit fascia (#9b8c79) + glowing white STARBUCKS + two-leaf tea emblem
    p(0, 4.14, frontZ - 0.24, W, 1.12, 0.32, starbucksTaupe, plasterMat)
    const [su, sv] = inFrame(cu, cv, yaw, 0, frontZ - 0.065)
    b.wall(su, 4.14, sv, 9.6, 0.96, yaw, starbucksTeaFasciaMat(9.6, 0.96))

    // Back gray-tile architectural wall & side return walls
    p(0, 2.36, backZ + 0.14, W, 4.72, 0.24, 0xa89f94, plasterMat)
    for (const s of [-1, 1]) {
      p(s * (W / 2 - 0.14), 2.36, 0, 0.24, 4.72, D - 0.08, 0x9e9284, plasterMat)
    }

    // Iconic golden-ochre lacquered TEAVANA tea display wall (#d69b3a, right/north half of back wall!)
    const teavanaX = 4.6
    const teavanaW = 7.8
    p(teavanaX, 2.15, backZ + 0.42, teavanaW, 3.6, 0.26, teavanaGold, teavanaGlossMat)
    const [twu, twv] = inFrame(cu, cv, yaw, teavanaX, backZ + 0.565)
    b.wall(twu, 2.55, twv, teavanaW - 0.4, 2.45, yaw, teavanaWallMat(teavanaW - 0.4, 2.45))
    // Floating natural-oak tea jar shelf with 8 colorful glass TEAVANA loose-leaf canisters
    p(teavanaX, 1.34, backZ + 0.72, teavanaW - 0.6, 0.08, 0.36, timberHoney, woodMat)
    const jarColors = [0x8c3a24, 0x452e22, 0xc88d3a, 0x5c362c, 0x3b4d2b, 0x7e2a2c, 0xa86b2a, 0x2c4b34]
    for (let k = 0; k < 8; k++) {
      const jx = teavanaX - 3.1 + k * 0.88
      p(jx, 1.56, backZ + 0.72, 0.28, 0.34, 0.28, jarColors[k], solid, discGeo)
      p(jx, 1.58, backZ + 0.72, 0.32, 0.38, 0.32, ARCH_GLASS_COLOR, displayGlassMat, discGeo)
    }

    // Luminous white-and-oak tea service counter in front of the TEAVANA wall
    p(teavanaX, 0.54, frontZ - 1.15, 7.2, 1.04, 1.05, 0xf6f0e4, plasterMat)
    p(teavanaX, 1.08, frontZ - 1.15, 7.26, 0.07, 1.12, timberHoney, woodMat)
    p(teavanaX, 0.54, frontZ - 0.6, 6.8, 0.84, 0.04, 0xfff6e2, glow)
    // Espresso / Teavana brewer station & pastry dome
    p(teavanaX - 1.6, 1.32, frontZ - 1.15, 0.84, 0.44, 0.52, 0x2f2c2a, steel)
    p(teavanaX + 1.4, 1.28, frontZ - 1.15, 1.65, 0.38, 0.54, ARCH_GLASS_COLOR, displayGlassMat)

    // South half: botanical watercolor textile art tapestries + caramel banquette with sage-green backrest
    for (const [idx, tx] of [-6.8, -2.2].entries()) {
      const [au, av] = inFrame(cu, cv, yaw, tx, backZ + 0.32)
      b.wall(au, 2.38, av, 2.45, 2.35, yaw, teaTapestryMat(idx === 0 ? 'green' : 'gold', 2.45, 2.35))
      // Warm vertical architectural sconce pilaster beside each tapestry
      p(tx - 1.65, 2.15, backZ + 0.38, 0.36, 3.8, 0.36, 0x5c534a, plasterMat)
      p(tx - 1.65, 2.25, backZ + 0.58, 0.045, 1.35, 0.045, 0xffe09c, glow)
    }
    // Grounded caramel leather banquette + wooden plinth + sage-green backrest (#6d7a5e) + light oak round café tables
    p(-4.5, 0.13, backZ + 0.68, 9.16, 0.26, 0.58, walnutDark, walnutMat)
    p(-4.5, 0.37, backZ + 0.68, 9.2, 0.22, 0.64, 0xb87634, solid)
    p(-4.5, 0.72, backZ + 0.38, 9.2, 0.48, 0.16, 0x6d7a5e, solid)
    for (const tx of [-7.6, -5.4, -3.2, -1.0]) {
      p(tx, 0.72, backZ + 1.56, 0.72, 0.05, 0.72, 0xddb680, woodMat, discGeo)
      p(tx, 0.36, backZ + 1.56, 0.09, 0.7, 0.09, 0x3b3530, steel, discGeo)
      p(tx, 0.025, backZ + 1.56, 0.44, 0.05, 0.44, 0x3b3530, steel, discGeo)
      // Grounded sculptural caramel armchair with 4 dark-steel legs, backrest & armrests
      const acz = frontZ - 1.25
      for (const lx of [-0.21, 0.21]) {
        for (const lz of [-0.19, 0.19]) {
          p(tx + lx, 0.19, acz + lz, 0.04, 0.38, 0.04, 0x2b2826, steel)
        }
      }
      p(tx, 0.43, acz, 0.54, 0.1, 0.5, 0xb06e32, solid)
      p(tx, 0.66, acz + 0.21, 0.54, 0.38, 0.08, 0xb06e32, solid)
      for (const sideX of [-0.23, 0.23]) {
        p(tx + sideX, 0.56, acz, 0.08, 0.18, 0.44, 0xa3632b, solid)
      }
      // Grounded dark-olive hourglass stool with caramel leather cushion top (y = 0.00 -> 0.47)
      const stx = tx + 0.68
      const stz = backZ + 2.25
      p(stx, 0.1, stz, 0.34, 0.2, 0.34, 0x56594e, solid, discGeo)
      p(stx, 0.25, stz, 0.2, 0.12, 0.2, 0x4c4f45, solid, discGeo)
      p(stx, 0.37, stz, 0.34, 0.12, 0.34, 0x56594e, solid, discGeo)
      p(stx, 0.45, stz, 0.31, 0.04, 0.31, 0xb87634, solid, discGeo)
    }
    contact(b, cu, 0.012, cv, box.u1 - box.u0 + 0.4, box.v1 - box.v0 + 0.4)
  }
}

// ============================================================================
// 8. South Cultural Wing (Gallery, Hall, Art Stage, Gift Wrapping, H2O Santa)
//    & NE / SW Restrooms
// ============================================================================

function buildCulturalWing(b: Batch, m: Mats9f) {
  const { plasterMat, sandstoneMat, woodMat, displayGlassMat } = m
  for (const z of hankyu9fCulturalZones) {
    const cu = (z.u0 + z.u1) / 2
    const cv = (z.v0 + z.v1) / 2
    const spanU = z.u1 - z.u0
    const spanV = z.v1 - z.v0
    const eastWest = Math.abs(Math.sin(z.yaw)) > 0.5
    const W = (eastWest ? spanV : spanU) - 0.12
    const D = (eastWest ? spanU : spanV) - 0.12
    const yaw = z.yaw
    const frontZ = D / 2

    const p = (lu: number, ly: number, lv: number, w: number, h: number, d: number, ink: number, mat: T.Material = solid) => {
      const [u, v] = inFrame(cu, cv, yaw, lu, lv)
      b.block(u, ly, v, w, h, d, ink, mat, yaw)
    }

    contact(b, cu, 0.012, cv, spanU + 0.35, spanV + 0.35)

    if (z.kind === 'charity') {
      // H2O Santa Charity Guide & AED kiosk east of Grand Staircase foot
      p(0, 0.56, 0, W, 1.12, D, 0xf2e9d8, plasterMat)
      p(0, 1.14, 0, W + 0.02, 0.06, D + 0.02, 0x6c1f2e, steel)
      // Rear vertical info panel + red/white AED wall box
      p(0, 1.85, -D / 2 + 0.18, W - 0.14, 1.48, 0.24, 0x6c1f2e, solid)
      const [su, sv] = inFrame(cu, cv, yaw, 0, -D / 2 + 0.32)
      b.wall(su, 2.08, sv, W - 0.22, 0.56, yaw, culturalPortalSignMat(z, W - 0.22, 0.56))
      // AED white-and-red cabinet
      p(W * 0.26, 1.48, -D / 2 + 0.34, 0.42, 0.46, 0.16, 0xf8f6f2, solid)
      p(W * 0.26, 1.48, -D / 2 + 0.43, 0.24, 0.24, 0.02, 0xd4262c, glow)
      continue
    }

    if (z.kind === 'wrapping') {
      // Gallery-Side Event Space: 2026 Christmas Gift Wrapping Counter beneath ART VISION
      p(0, 1.6, -D / 2 + 0.24, W, 3.16, 0.44, sandstoneOchreB, sandstoneMat)
      p(0, 0.52, frontZ - 0.54, W - 0.4, 1.04, 0.88, crimsonVelvet, solid)
      p(0, 1.06, frontZ - 0.54, W - 0.34, 0.07, 0.94, 0xf2e5c8, woodMat)
      // Stacked wrapped Christmas gift boxes & ribbon spools
      const giftColors = [0xc92c34, 0x265c3b, 0xe5c270, 0xf5efe2, 0x8e2432]
      for (let i = 0; i < 9; i++) {
        const gx = -W / 2 + 0.9 + ((W - 1.8) * i) / 8
        p(gx, 1.24, frontZ - 0.54, 0.34, 0.28, 0.3, giftColors[i % giftColors.length], solid)
        p(gx, 1.24, frontZ - 0.54, 0.36, 0.06, 0.32, 0xe6c884, steel)
      }
      // Header sign & warm brass pendant globes
      const [su, sv] = inFrame(cu, cv, yaw, 0, -D / 2 + 0.5)
      b.wall(su, 2.52, sv, Math.min(W - 0.8, 5.8), 0.78, yaw, culturalPortalSignMat(z, Math.min(W - 0.8, 5.8), 0.78))
      for (const lx of [-2.8, 0, 2.8]) {
        const [gu, gv] = inFrame(cu, cv, yaw, lx, frontZ - 0.54)
        b.pipe(gu, 3.1, gv, gu, 2.35, gv, 0.025, bronzeChampagne, steel)
        b.dot(gu, 2.26, gv, 0.26, 0.26, 0.26, 0xffe6ad, glow, false)
      }
      continue
    }

    if (z.kind === 'hall') {
      // Hankyu Umeda Hall (408-seat theater, photo 06): oak paneling, backlit cream lintel + bronze text, copper-glass double doors
      p(0, z.h / 2, -0.18, W, z.h, D - 0.38, 0x242120, plasterMat)
      // Warm honey-oak theater foyer facade
      p(0, z.h / 2, frontZ - 0.18, W, z.h, 0.28, timberHoney, woodMat)
      // Recessed dark-charcoal theater entrance bay with champagne-copper glass double doors
      const doorSpan = 5.4
      p(0, 1.6, frontZ - 0.28, doorSpan, 3.1, 0.26, 0x1a1818, solid)
      // Subtle warm golden stage glow visible behind double doors
      p(0, 1.45, frontZ - 0.36, doorSpan - 0.8, 1.8, 0.06, 0xffd594, glow)
      // Champagne-copper tall glass double doors (4 leaves)
      for (const sx of [-1.95, -0.65, 0.65, 1.95]) {
        p(sx, 1.56, frontZ - 0.08, 1.18, 2.94, 0.05, 0x5c4b3a, displayGlassMat)
        p(sx - 0.6, 1.56, frontZ - 0.06, 0.075, 3.04, 0.08, bronzeChampagne, steel)
        p(sx + 0.6, 1.56, frontZ - 0.06, 0.075, 3.04, 0.08, bronzeChampagne, steel)
      }
      // Backlit warm-cream recessed fascia with brushed-bronze 阪急うめだホール signage
      p(0, 3.74, frontZ - 0.06, 8.8, 1.02, 0.1, bronzeChampagne, steel)
      const [su, sv] = inFrame(cu, cv, yaw, 0, frontZ + 0.005)
      b.wall(su, 3.74, sv, 8.5, 0.92, yaw, culturalPortalSignMat(z, 8.5, 0.92))
      // Flanking illuminated recital poster frames
      for (const sx of [-6.8, 6.8]) {
        p(sx, 1.95, frontZ - 0.02, 1.45, 2.05, 0.06, bronzeDark, steel)
        const [pu, pv] = inFrame(cu, cv, yaw, sx, frontZ + 0.02)
        b.wall(pu, 1.95, pv, 1.28, 1.86, yaw, watercolorArtMat(sx < 0 ? 0 : 2, 1.28, 1.86))
      }
      continue
    }

    if (z.kind === 'gallery') {
      // Hankyu Umeda Gallery: refined limestone exhibition hall portal
      p(0, z.h / 2, -0.15, W, z.h, D - 0.32, wallIvory, plasterMat)
      p(0, z.h / 2, frontZ - 0.16, W, z.h, 0.24, sandstoneLight, sandstoneMat)
      // Recessed gallery entry portal with warm indirect halo & bronze trim
      p(0, 1.6, frontZ - 0.22, 6.2, 3.1, 0.24, 0x3b352f, plasterMat)
      p(0, 1.58, frontZ - 0.08, 5.6, 2.94, 0.05, ARCH_GLASS_COLOR, displayGlassMat)
      p(0, 3.08, frontZ - 0.06, 6.3, 0.08, 0.12, bronzeChampagne, steel)
      p(0, 3.02, frontZ - 0.12, 5.8, 0.045, 0.08, 0xffe9be, glow)
      // Gallery header signage
      p(0, 3.78, frontZ - 0.05, 8.2, 0.98, 0.08, bronzeDark, steel)
      const [su, sv] = inFrame(cu, cv, yaw, 0, frontZ + 0.005)
      b.wall(su, 3.78, sv, 7.9, 0.88, yaw, culturalPortalSignMat(z, 7.9, 0.88))
      // Exhibition showcase vitrines flanking portal
      for (const sx of [-6.4, 6.4]) {
        p(sx, 1.85, frontZ - 0.02, 2.1, 2.1, 0.06, bronzeChampagne, steel)
        const [pu, pv] = inFrame(cu, cv, yaw, sx, frontZ + 0.02)
        b.wall(pu, 1.85, pv, 1.92, 1.92, yaw, watercolorArtMat(sx < 0 ? 1 : 0, 1.92, 1.92))
      }
      continue
    }

    if (z.kind === 'artStage') {
      // Art Stage: minimalist museum-white exhibition cube with watercolor artworks (2026-12 PROFILE)
      p(0, z.h / 2, 0, W, z.h, D, 0xf4f1ea, plasterMat)
      p(0, 0.12, 0, W + 0.02, 0.24, D + 0.02, bronzeDark, steel)
      p(0, z.h - 0.1, 0, W + 0.02, 0.2, D + 0.02, bronzeChampagne, steel)
      // Header sign on both west (-u, facing Hanshin escalator) and east (+u, facing Gallery promenade)
      for (const [dir, faceYaw] of [
        [1, yaw],
        [-1, yaw + pi],
      ] as const) {
        const [su, sv] = inFrame(cu, cv, yaw, 0, dir * (frontZ + 0.01))
        b.wall(su, 3.68, sv, 6.2, 0.78, faceYaw, culturalPortalSignMat(z, 6.2, 0.78))
        // 3 framed backlit watercolor art panels along each side
        for (const [idx, ax] of [-4.2, 0, 4.2].entries()) {
          const [fu, fv] = inFrame(cu, cv, yaw, ax, dir * (frontZ - 0.01))
          b.block(fu, 1.88, fv, 1.66, 2.04, 0.06, bronzeChampagne, steel, faceYaw)
          const [wu, wv] = inFrame(cu, cv, yaw, ax, dir * (frontZ + 0.028))
          b.wall(wu, 1.88, wv, 1.5, 1.88, faceYaw, watercolorArtMat(idx, 1.5, 1.88))
        }
      }
      continue
    }

    // Restrooms (NE, SW Open-Ceiling, SW Accessible & Baby Care)
    p(0, z.h / 2, 0, W, z.h, D, wallIvory, plasterMat)
    p(0, 0.12, 0, W + 0.02, 0.24, D + 0.02, bronzeDark, steel)
    // Recessed warm bronze doorway reveal & official hankyuDept wall sign
    p(0, 1.32, frontZ - 0.08, Math.min(W * 0.42, 2.8), 2.52, 0.18, 0x3b332c, steel)
    p(0, 2.6, frontZ - 0.04, Math.min(W * 0.45, 3.0), 0.05, 0.1, warm, glow)
    const [wu, wv] = inFrame(cu, cv, yaw, 0, frontZ + 0.015)
    umedaWallSign(b, {
      x: wu,
      y: 3.35,
      z: wv,
      w: Math.min(W - 0.8, 3.4),
      h: 0.62,
      rot: yaw,
      theme: 'hankyuDept',
      name: `Hankyu 9F ${z.en}`,
      face: {
        jp: z.jp,
        en: z.en,
        icons: z.kind === 'babyRoom' ? ['wheelchair', 'restroom'] : ['restroom'],
        align: 'center',
      },
    })
  }
}

// ============================================================================
// 9. 9F Overhead Wayfinding Signs (Under 9F Ceiling, Zero Clash with LinksArt)
// ============================================================================

function buildWayfinding(b: Batch) {
  // North Event Hall approach sign (between Grand Staircase back wall & Käthe Wohlfahrt)
  umedaHangingSign(b, {
    x: -25.0,
    y: 3.68,
    z: 31.0,
    w: 3.8,
    h: 0.68,
    rot: 0,
    ceilingY: HANKYU_9F_CEIL_LOCAL_Y,
    theme: 'hankyuDept',
    name: 'Hankyu 9F Event Hall North',
    front: {
      jp: '9F 催場 · クリスマスマーケット',
      en: '9F Event Hall · Christmas Market',
      floor: '9F',
      arrow: 'up',
    },
    back: {
      jp: '祝祭広場 · 大階段 · カフェ',
      en: 'Festival Plaza · Grand Stair · Cafes',
      floor: '9F',
      arrow: 'up',
    },
  })

  // East Concourse promenade sign (facing Starbucks & Gallery)
  umedaHangingSign(b, {
    x: -5.2,
    y: 3.68,
    z: 71.8,
    w: 3.6,
    h: 0.68,
    rot: pi,
    ceilingY: HANKYU_9F_CEIL_LOCAL_Y,
    theme: 'hankyuDept',
    name: 'Hankyu 9F East Promenade',
    front: {
      jp: '阪急うめだギャラリー · ホール',
      en: 'Hankyu Umeda Gallery & Hall',
      floor: '9F',
      arrow: 'up',
    },
    back: {
      jp: '催場 · コンコース側エスカレーター',
      en: 'Event Hall · Concourse Escalators',
      floor: '9F',
      arrow: 'up',
    },
  })

  // South Cultural Corridor sign (between Art Stage & Hankyu Umeda Gallery)
  umedaHangingSign(b, {
    x: -6.8,
    y: 3.68,
    z: 106.0,
    w: 3.6,
    h: 0.68,
    rot: pi,
    ceilingY: HANKYU_9F_CEIL_LOCAL_Y,
    theme: 'hankyuDept',
    name: 'Hankyu 9F Cultural Corridor',
    front: {
      jp: '阪急うめだホール · 開放型トイレ',
      en: 'Hankyu Umeda Hall · Restrooms',
      floor: '9F',
      arrow: 'up',
    },
    back: {
      jp: '祝祭広場 · アートステージ · カフェ',
      en: 'Festival Plaza · Art Stage · Cafes',
      floor: '9F',
      arrow: 'up',
    },
  })

  // West Café Promenade sign (approaching Marufuku Coffee from JR Lift Lobby)
  umedaHangingSign(b, {
    x: -41.6,
    y: 3.68,
    z: 71.0,
    w: 3.4,
    h: 0.68,
    rot: pi,
    ceilingY: HANKYU_9F_CEIL_LOCAL_Y,
    theme: 'hankyuDept',
    name: 'Hankyu 9F West Cafe Walk',
    front: {
      jp: '丸福珈琲店 · 阪神側エスカレーター',
      en: 'Marufuku Coffee · Hanshin Escalators',
      floor: '9F',
      arrow: 'up',
    },
    back: {
      jp: 'JR側エレベーター · ア・ル・ロイック',
      en: 'JR-Side Lifts · a le Loic Cafe',
      floor: '9F',
      arrow: 'up',
    },
  })
}

// ============================================================================
// Public Entry Point
// ============================================================================

export function addHankyu9fPlaza(root: T.Object3D) {
  const pbr = oscRetailPbr()
  const mats: Mats9f = {
    pbr,
    ceilingMat: pbr.matteWhiteCeiling,
    plasterMat: archPlasterMat(),
    sandstoneMat: pbr.travertine,
    woodMat: pbr.warmOak,
    walnutMat: pbr.walnut,
    displayGlassMat: archGlass(),
  }

  const group = new T.Group()
  group.name = 'Hankyu 9F Festival Plaza & Christmas Market 2026'
  group.position.set(hankyuSite.x, HANKYU_9F_Y, hankyuSite.z)
  group.rotation.y = hankyuSite.yaw
  root.add(group)

  const archBatch = new Batch(group)
  buildCeilingAndEnclosure(archBatch, mats)
  buildGrandStaircaseFlanks(archBatch, mats)
  buildSouthFireplaceBase(archBatch, mats)
  buildWestPlantWallBase(archBatch)
  buildWayfinding(archBatch)
  archBatch.finish(160)

  const marketBatch = new Batch(group)
  buildChristmasCenterpiece(marketBatch, mats)
  buildMarketBooths(marketBatch, mats)
  buildCafes(marketBatch, mats)
  buildCulturalWing(marketBatch, mats)
  marketBatch.finish(125)

  return (p: Pos) => {
    group.visible = p.y > 22
  }
}

// Re-export helpers for offline tests
export { HANKYU_UPPER_ESCALATORS, umedaFaceMaterial }
