import * as T from 'three'
import { Batch, contact, glow, label, onResetArt, random, solid, steel, warm } from '../../../../core/art.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { signMaterial, umedaHangingSign } from '../../signage/index.ts'
import { oscRetailPbr, type OscRetailPbrPalette } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import {
  HANKYU_10F_CEIL_LOCAL_Y,
  HANKYU_10F_Y,
  HANKYU_ATRIUM_COVE_Y,
  HANKYU_ATRIUM_ROOF_Y,
  HANKYU_ATRIUM_VOID_BOX_UV,
  HANKYU_ATRIUM_VOID_UV,
  HANKYU_JR_WINDOW_BAY,
  hankyuSite,
  hankyuUpperOutlineUV,
  inHankyuAtriumVoidUV,
  inHankyuUpperOutlineUV,
} from './hankyuUpperLinks.ts'
import {
  HANKYU_10F_CEIL_CUTS_UV,
  inAnyLocalBox,
  localBoxRingUV,
} from './hankyuMidCore.ts'
import {
  HANKYU_CRYSTAL_SALON_UV,
  hankyu10fBooths,
  type Hankyu10fBooth,
} from './hankyu10fSouqLayout.ts'

// ============================================================================
// Hankyu Dept 10F Umeda Souq, 2026-11 HANKYU BEAUTY MAISON &
// 4-Storey 9F-12F Festival Plaza Atrium Architecture / Ceiling Ring
//
// Vertical ownership (zero overlap with hankyu-9f-plaza or 11F/12F floors):
//   - 10F interior, outer perimeter walls & ceilings: world y = 39.0 -> 43.85
//     (with HANKYU_10F_CEIL_CUTS_UV holes + slim ivory plenum liners y = 43.805..44.98)
//   - 10F atrium glass-and-brass balustrades: centered on HANKYU_ATRIUM_VOID_BOX_UV
//     (thickness <= 0.12 m, matching galleryRims, clean opening u in [-29.85, -20.15]
//     at v = 38 for the Grand Staircase top landing)
//   - Open 4-storey 9F-12F Festival Plaza atrium architecture: inter-floor slab edge
//     fascias (10F->11F y = 43.80..45.00, 11F->12F y = 49.80..51.00, 12F->Roof
//     y = 55.10..55.60) leaving 11F (y = 45) & 12F (y = 51) balconies completely open,
//     south ochre sandstone fireplace tower (y = 39.04..55.54) + ivy + sconces +
//     Christmas banner (y = 47.4) + 6m x 6m ART VISION screen + diagonal 11F->12F
//     escalator bridge, west vertical living plant wall + vintage dark-bronze hanging
//     clock, H umeda SOUQ sign, 4 vertical 祝祭広場 banners, ivory roof y = 55.6,
//     8.5 m circular tubular truss lighting ring y = 52.84..53.42, central silver
//     mirror ball y = 51.4): world y = 39.0 -> 55.84
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

// Palette calibrated from archived real Hankyu 9F/10F photos for shared PBR textures
const ivoryRoof = 0xf2ebde
const creamPlaster = 0xeae0d0
const souqCeiling = 0xf6f0e4
const birchWood = 0xf4e4cc
const honeyOak = 0xe6cda6
const walnutWood = 0xe0ccb4
const darkEspresso = 0x261f1b
const marbleWhite = 0xf7f4ee
const marbleWarm = 0xf0eae0
const onyxDark = 0xd6d6dc
const champagneGold = 0xc9ae7d
const brushedBrass = 0xd2b16e
const darkBronze = 0x3b2c22
const bronzePbrTint = 0xd4c0a8
const satinSteel = 0xc6bfb2
const sandstoneA = 0xc9a882
const sandstoneB = 0xdec29c
const sageSlate = 0x334e54
const foliageDark = 0x264d2b
const foliageMid = 0x386a35
const foliageLight = 0x528842

// Dedicated FrontSide specialty materials (shared PBR materials resolved per build via Mats10f)
const trussWhiteMat = new T.MeshStandardMaterial({
  roughness: 0.38,
  metalness: 0.32,
  emissive: 0x44423e,
  emissiveIntensity: 0.34,
  side: T.FrontSide,
})

const foliageMat = new T.MeshStandardMaterial({
  roughness: 0.84,
  metalness: 0.02,
  emissive: 0x162b16,
  emissiveIntensity: 0.24,
  side: T.FrontSide,
})

type Mats10f = {
  readonly pbr: OscRetailPbrPalette
  readonly plasterMat: T.Material
  readonly ceilingPlasterMat: T.Material
  readonly birchMat: T.Material
  readonly walnutMat: T.Material
  readonly marbleMat: T.Material
  readonly onyxMat: T.Material
  readonly sandstoneMat: T.Material
  readonly bronzeMat: T.Material
  readonly glassMat: T.Material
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

// Shared low-poly procedural geometries
const drumGeo = new T.CylinderGeometry(0.5, 0.5, 1, 14)
const conePendantGeo = new T.CylinderGeometry(0.14, 0.5, 1, 12)
const sphereHiGeo = new T.SphereGeometry(0.5, 24, 18)

// ============================================================================
// High-Craft Signage & Artwork Canvas Materials (all via signMaterial -> FrontSide)
// ============================================================================

function boothFasciaSign(b: Hankyu10fBooth, w: number, h: number) {
  return signMaterial(
    `hankyu-10f-booth|${b.id}`,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = b.bg
      c.fillRect(0, 0, cw, ch)
      // Top & bottom thin accent hairlines
      const bar = Math.max(3, ch * 0.055)
      c.fillStyle = b.accent
      c.fillRect(0, 0, cw, bar)
      c.fillRect(0, ch - bar, cw, bar)

      if (b.style === 'itoya') {
        // Signature minimalist white-on-black ITOYA graphic with red-accent clip rule
        c.fillStyle = '#c42e2e'
        c.fillRect(cw * 0.06, ch * 0.18, Math.max(6, ch * 0.09), ch * 0.64)
        label(c, 'itoya   伊東屋', cw * 0.52, ch * 0.42, ch * 0.44, '#ffffff', 800, 'center', cw * 0.8)
        label(c, b.sub, cw * 0.52, ch * 0.78, ch * 0.19, '#dfd0b4', 600, 'center', cw * 0.8)
        return
      }
      if (b.style === 'beautyMarble' || b.style === 'beautyDark') {
        // Luxury cosmetics typography: wide letter-spaced Latin brand + refined JP subhead
        label(c, b.en, cw * 0.5, ch * 0.41, ch * 0.4, b.fg, 760, 'center', cw * 0.88)
        label(c, b.jp, cw * 0.5, ch * 0.77, ch * 0.21, b.accent, 600, 'center', cw * 0.86)
        return
      }
      label(c, b.jp, cw * 0.5, ch * 0.4, ch * 0.39, b.fg, 800, 'center', cw * 0.88)
      label(c, b.en, cw * 0.5, ch * 0.76, ch * 0.22, b.accent, 620, 'center', cw * 0.88)
    },
    {
      pxPerMeter: 220,
      maxW: 1024,
      maxH: 256,
      name: `Hankyu 10F ${b.en}`,
      theme: 'hankyuDept',
      texts: [b.jp, b.en, b.sub],
      role: 'hankyu-10f-storefront',
    },
  )
}

function itoyaSquareLogo(size: number) {
  return signMaterial(
    'hankyu-10f-itoya-square-logo',
    size,
    size,
    (c, w, h) => {
      c.fillStyle = '#141414'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#e8dfd2'
      c.lineWidth = Math.max(4, w * 0.03)
      c.strokeRect(w * 0.04, h * 0.04, w * 0.92, h * 0.92)
      // Playful staggered modernist 'i t o y a' mark matching archived 10F Itoya photo
      label(c, 'i', w * 0.26, h * 0.42, h * 0.34, '#ffffff', 800, 'center', w * 0.24)
      label(c, 't', w * 0.42, h * 0.46, h * 0.34, '#ffffff', 800, 'center', w * 0.24)
      label(c, 'o', w * 0.62, h * 0.34, h * 0.32, '#ffffff', 800, 'center', w * 0.26)
      label(c, 'y', w * 0.49, h * 0.71, h * 0.34, '#ffffff', 800, 'center', w * 0.26)
      label(c, 'a', w * 0.73, h * 0.58, h * 0.32, '#ffffff', 800, 'center', w * 0.26)
    },
    {
      pxPerMeter: 260,
      maxW: 256,
      maxH: 256,
      name: 'Hankyu 10F Itoya Square Logo',
      theme: 'lucua',
      texts: ['itoya'],
      role: 'hankyu-10f-logo',
    },
  )
}

function hUmedaSouqSign(w: number, h: number) {
  return signMaterial(
    'hankyu-10f-h-umeda-souq',
    w,
    h,
    (c, cw, ch) => {
      // Iconic cobalt-blue glowing illuminated header above Grand Staircase north edge
      const grad = c.createLinearGradient(0, 0, cw, 0)
      grad.addColorStop(0, '#144482')
      grad.addColorStop(0.5, '#1b58a6')
      grad.addColorStop(1, '#144482')
      c.fillStyle = grad
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#9ec7ff'
      c.lineWidth = Math.max(3, ch * 0.04)
      c.strokeRect(4, 4, cw - 8, ch - 8)
      // Stylized ornate white 'H' monogram badge on left
      const bx = cw * 0.14
      const br = ch * 0.35
      c.strokeStyle = '#ffffff'
      c.lineWidth = Math.max(4, ch * 0.045)
      c.beginPath()
      c.arc(bx, ch * 0.5, br, 0, pi * 2)
      c.stroke()
      label(c, 'H', bx, ch * 0.53, ch * 0.54, '#ffffff', 900, 'center', br * 1.6)
      label(c, 'umeda SOUQ', cw * 0.57, ch * 0.46, ch * 0.54, '#ffffff', 800, 'center', cw * 0.72)
      label(c, '10F  うめだスーク', cw * 0.57, ch * 0.82, ch * 0.19, '#d8e9ff', 600, 'center', cw * 0.68)
    },
    {
      pxPerMeter: 220,
      maxW: 1024,
      maxH: 256,
      name: 'Hankyu 10F H umeda SOUQ Atrium Sign',
      theme: 'hankyuDept',
      texts: ['H', 'umeda SOUQ', '10F うめだスーク'],
      role: 'hankyu-10f-souq-sign',
    },
  )
}

function shukusaiBannerSign(variant: string, bg: string, fg: string, trim: string, w: number, h: number) {
  return signMaterial(
    `hankyu-10f-shukusai-banner|${variant}`,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = bg
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = trim
      c.fillRect(0, 0, cw, Math.max(6, ch * 0.035))
      c.fillRect(0, ch - Math.max(6, ch * 0.035), cw, Math.max(6, ch * 0.035))
      // Crisp 2x2 vertical calligraphy layout matching real Festival Plaza banners (祝 祭 / 広 場)
      label(c, '祝', cw * 0.65, ch * 0.32, cw * 0.34, fg, 760, 'center', cw * 0.42)
      label(c, '祭', cw * 0.65, ch * 0.56, cw * 0.34, fg, 760, 'center', cw * 0.42)
      label(c, '広', cw * 0.35, ch * 0.44, cw * 0.34, fg, 760, 'center', cw * 0.42)
      label(c, '場', cw * 0.35, ch * 0.68, cw * 0.34, fg, 760, 'center', cw * 0.42)
      label(c, 'SHUKUSAI', cw * 0.5, ch * 0.88, cw * 0.14, trim, 650, 'center', cw * 0.86)
    },
    {
      pxPerMeter: 260,
      maxW: 256,
      maxH: 512,
      lit: false,
      name: `Hankyu 10F Festival Plaza Banner (${variant})`,
      theme: 'hankyuDept',
      texts: ['祝祭広場', 'SHUKUSAI'],
      role: 'hankyu-atrium-banner',
    },
  )
}

function artVisionScreenMaterial(w: number, h: number) {
  return signMaterial(
    'hankyu-atrium-art-vision-2026',
    w,
    h,
    (c, cw, ch) => {
      // Rich midnight-sapphire & golden-ribbon "Tie the Magic 2026" Christmas visual
      const bg = c.createLinearGradient(0, 0, 0, ch)
      bg.addColorStop(0, '#0d224c')
      bg.addColorStop(0.52, '#1b3f7d')
      bg.addColorStop(0.86, '#271e46')
      bg.addColorStop(1, '#12192b')
      c.fillStyle = bg
      c.fillRect(0, 0, cw, ch)

      // Glowing mirror-ball burst behind tree silhouette
      const glowG = c.createRadialGradient(cw * 0.5, ch * 0.42, cw * 0.04, cw * 0.5, ch * 0.42, cw * 0.46)
      glowG.addColorStop(0, 'rgba(255, 245, 210, 0.92)')
      glowG.addColorStop(0.35, 'rgba(255, 211, 130, 0.42)')
      glowG.addColorStop(0.7, 'rgba(130, 190, 255, 0.16)')
      glowG.addColorStop(1, 'rgba(13, 34, 76, 0)')
      c.fillStyle = glowG
      c.fillRect(0, 0, cw, ch)

      // Flowing champagne-gold ribbons ("Tie the Magic")
      c.save()
      for (let i = 0; i < 4; i++) {
        c.strokeStyle = i % 2 === 0 ? 'rgba(255, 224, 148, 0.78)' : 'rgba(255, 250, 232, 0.65)'
        c.lineWidth = Math.max(4, cw * (0.012 - i * 0.002))
        c.beginPath()
        c.moveTo(0, ch * (0.68 - i * 0.08))
        c.bezierCurveTo(
          cw * 0.28,
          ch * (0.24 + i * 0.07),
          cw * 0.72,
          ch * (0.66 - i * 0.06),
          cw,
          ch * (0.26 + i * 0.08),
        )
        c.stroke()
      }
      c.restore()

      // Stylized prism Christmas tree & star crest
      c.fillStyle = 'rgba(255, 250, 236, 0.22)'
      c.beginPath()
      c.moveTo(cw * 0.5, ch * 0.22)
      c.lineTo(cw * 0.34, ch * 0.64)
      c.lineTo(cw * 0.66, ch * 0.64)
      c.closePath()
      c.fill()
      c.strokeStyle = '#ffdf95'
      c.lineWidth = Math.max(3, cw * 0.006)
      c.stroke()

      // Twinkling snow & starlight bokeh dots
      const rng = random(202612)
      for (let i = 0; i < 48; i++) {
        const px = rng() * cw
        const py = rng() * ch * 0.85
        const pr = (0.003 + rng() * 0.008) * cw
        c.fillStyle = i % 3 === 0 ? 'rgba(255, 236, 178, 0.85)' : 'rgba(255, 255, 255, 0.72)'
        c.beginPath()
        c.arc(px, py, pr, 0, pi * 2)
        c.fill()
      }

      // Typography
      label(c, 'HANKYU CHRISTMAS 2026', cw * 0.5, ch * 0.11, ch * 0.048, '#f6dca0', 700, 'center', cw * 0.86)
      label(c, 'Tie the Magic', cw * 0.5, ch * 0.42, ch * 0.115, '#ffffff', 850, 'center', cw * 0.86)
      label(c, '心と心をつなぐ、魔法のクリスマス', cw * 0.5, ch * 0.54, ch * 0.044, '#fff2d2', 700, 'center', cw * 0.86)
      label(c, '9F 祝祭広場 クリスマスマーケット', cw * 0.5, ch * 0.74, ch * 0.046, '#ffffff', 760, 'center', cw * 0.86)
      label(c, '11.18 WED — 12.25 FRI', cw * 0.5, ch * 0.82, ch * 0.036, '#d9e7ff', 650, 'center', cw * 0.8)

      // Bottom silver-gray architectural caption bar matching real ART VISION screen
      c.fillStyle = '#c8c4bc'
      c.fillRect(0, ch * 0.91, cw, ch * 0.09)
      label(c, 'A R T   V I S I O N', cw * 0.5, ch * 0.958, ch * 0.042, '#3a3836', 760, 'center', cw * 0.84)
    },
    {
      pxPerMeter: 120,
      maxW: 768,
      maxH: 768,
      name: 'Hankyu Festival Plaza ART VISION 6m x 6m Screen',
      theme: 'hankyuDept',
      texts: ['HANKYU CHRISTMAS 2026', 'Tie the Magic', '9F 祝祭広場 クリスマスマーケット', 'ART VISION'],
      role: 'hankyu-art-vision',
    },
  )
}

function fireplaceChristmasBanner(w: number, h: number) {
  return signMaterial(
    'hankyu-atrium-fireplace-banner-2026',
    w,
    h,
    (c, cw, ch) => {
      // Deep festive crimson-and-midnight vertical tapestry with champagne gold frame
      const grad = c.createLinearGradient(0, 0, 0, ch)
      grad.addColorStop(0, '#7c1822')
      grad.addColorStop(0.55, '#591119')
      grad.addColorStop(1, '#1e2844')
      c.fillStyle = grad
      c.fillRect(0, 0, cw, ch)

      // Ornate double gold border
      c.strokeStyle = '#e5c176'
      c.lineWidth = Math.max(5, cw * 0.014)
      c.strokeRect(cw * 0.05, ch * 0.04, cw * 0.9, ch * 0.92)
      c.strokeStyle = 'rgba(255, 240, 200, 0.55)'
      c.lineWidth = Math.max(2, cw * 0.005)
      c.strokeRect(cw * 0.08, ch * 0.065, cw * 0.84, ch * 0.87)

      // Radiant golden star-ribbon medallion
      const cx = cw * 0.5
      const cy = ch * 0.34
      const r = cw * 0.24
      c.strokeStyle = '#f5d68e'
      c.lineWidth = Math.max(3, cw * 0.008)
      for (let i = 0; i < 12; i++) {
        const a = (i * pi) / 6
        c.beginPath()
        c.moveTo(cx, cy)
        c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
        c.stroke()
      }
      c.fillStyle = '#fff5d8'
      c.beginPath()
      c.arc(cx, cy, r * 0.24, 0, pi * 2)
      c.fill()

      label(c, 'HANKYU UMEDA', cw * 0.5, ch * 0.13, ch * 0.048, '#f5d896', 740, 'center', cw * 0.8)
      label(c, 'Tie the', cw * 0.5, ch * 0.56, ch * 0.095, '#ffffff', 850, 'center', cw * 0.82)
      label(c, 'Magic', cw * 0.5, ch * 0.67, ch * 0.105, '#ffe29c', 880, 'center', cw * 0.82)
      label(c, 'クリスマスマーケット', cw * 0.5, ch * 0.79, ch * 0.048, '#fff7e6', 740, 'center', cw * 0.8)
      label(c, '2026 WINTER', cw * 0.5, ch * 0.88, ch * 0.04, '#e5c782', 660, 'center', cw * 0.76)
    },
    {
      pxPerMeter: 110,
      maxW: 512,
      maxH: 640,
      lit: false,
      name: 'Hankyu Festival Plaza Fireplace Christmas Banner',
      theme: 'hankyuDept',
      texts: ['HANKYU UMEDA', 'Tie the Magic', 'クリスマスマーケット', '2026 WINTER'],
      role: 'hankyu-fireplace-banner',
    },
  )
}

function vintageClockFaceMaterial(diam: number) {
  return signMaterial(
    'hankyu-atrium-vintage-clock-face',
    diam,
    diam,
    (c, w, h) => {
      // Antique parchment brass clock dial matching 9f_10f_hankyu_lifts_signage_03.jpg
      c.fillStyle = '#382a1e'
      c.fillRect(0, 0, w, h)
      const cx = w * 0.5
      const cy = h * 0.5
      const r = w * 0.46
      const grad = c.createRadialGradient(cx, cy, r * 0.1, cx, cy, r)
      grad.addColorStop(0, '#c8ae7c')
      grad.addColorStop(0.78, '#a68956')
      grad.addColorStop(1, '#715834')
      c.fillStyle = grad
      c.beginPath()
      c.arc(cx, cy, r, 0, pi * 2)
      c.fill()

      c.strokeStyle = '#3a2a1a'
      c.lineWidth = Math.max(3, w * 0.02)
      c.beginPath()
      c.arc(cx, cy, r * 0.94, 0, pi * 2)
      c.stroke()
      c.lineWidth = Math.max(2, w * 0.01)
      c.beginPath()
      c.arc(cx, cy, r * 0.68, 0, pi * 2)
      c.stroke()

      const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
      for (let i = 0; i < 12; i++) {
        const a = (i * pi) / 6 - halfPi
        label(c, romans[i], cx + Math.cos(a) * r * 0.81, cy + Math.sin(a) * r * 0.81, w * 0.075, '#251a10', 760, 'center', w * 0.14)
      }

      label(c, 'HANKYU', cx, cy + r * 0.22, w * 0.068, '#281c12', 800, 'center', r * 1.1)
      label(c, 'DEPT STORE', cx, cy + r * 0.36, w * 0.052, '#281c12', 700, 'center', r * 1.1)

      // Clock hands set to 18:18 (6:18) matching Osaka simulation clock
      c.strokeStyle = '#1b140d'
      c.lineCap = 'round'
      // Hour hand (6:18 -> 6.3 hours = 189 deg clockwise from 12)
      const hAng = ((6.3 / 12) * pi * 2) - halfPi
      c.lineWidth = Math.max(5, w * 0.032)
      c.beginPath()
      c.moveTo(cx, cy)
      c.lineTo(cx + Math.cos(hAng) * r * 0.44, cy + Math.sin(hAng) * r * 0.44)
      c.stroke()
      // Minute hand (18 min -> 108 deg clockwise from 12)
      const mAng = ((18 / 60) * pi * 2) - halfPi
      c.lineWidth = Math.max(3, w * 0.022)
      c.beginPath()
      c.moveTo(cx, cy)
      c.lineTo(cx + Math.cos(mAng) * r * 0.64, cy + Math.sin(mAng) * r * 0.64)
      c.stroke()

      c.fillStyle = '#251a10'
      c.beginPath()
      c.arc(cx, cy, w * 0.036, 0, pi * 2)
      c.fill()
    },
    {
      pxPerMeter: 260,
      maxW: 256,
      maxH: 256,
      lit: false,
      name: 'Hankyu Vintage Hanging Clock Face',
      theme: 'hankyuDept',
      texts: ['HANKYU', 'DEPT STORE'],
      role: 'hankyu-vintage-clock',
    },
  )
}

function vintageClockScrollMaterial(w: number, h: number) {
  return signMaterial(
    'hankyu-atrium-vintage-clock-scroll',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#6f5534'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#e5c888'
      c.lineWidth = Math.max(3, ch * 0.08)
      c.strokeRect(4, 4, cw - 8, ch - 8)
      label(c, '阪急百貨店', cw * 0.5, ch * 0.54, ch * 0.62, '#fff8e2', 850, 'center', cw * 0.88)
    },
    {
      pxPerMeter: 260,
      maxW: 512,
      maxH: 128,
      lit: true,
      name: 'Hankyu Vintage Clock Scroll',
      theme: 'hankyuDept',
      texts: ['阪急百貨店'],
      role: 'hankyu-vintage-clock-scroll',
    },
  )
}

function crystalSalonPlaque(w: number, h: number) {
  return signMaterial(
    'hankyu-10f-crystal-salon-plaque',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#2b2420'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#d9bd82'
      c.lineWidth = Math.max(4, ch * 0.045)
      c.strokeRect(8, 8, cw - 16, ch - 16)
      label(c, 'CRYSTAL SALON', cw * 0.5, ch * 0.34, ch * 0.3, '#f7e6bf', 760, 'center', cw * 0.86)
      label(c, 'クリスタルサロン（会員専用）', cw * 0.5, ch * 0.64, ch * 0.2, '#f5efe4', 700, 'center', cw * 0.88)
      label(c, 'MEMBERS ONLY LOUNGE', cw * 0.5, ch * 0.84, ch * 0.14, '#cbb589', 580, 'center', cw * 0.82)
    },
    {
      pxPerMeter: 220,
      maxW: 768,
      maxH: 256,
      name: 'Hankyu 10F Crystal Salon Members Only',
      theme: 'hankyuDept',
      texts: ['CRYSTAL SALON', 'クリスタルサロン（会員専用）', 'MEMBERS ONLY LOUNGE'],
      role: 'hankyu-crystal-salon',
    },
  )
}

function beautyMaisonArchSign(w: number, h: number) {
  return signMaterial(
    'hankyu-10f-beauty-maison-header',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#f6f3ec'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#c8aa70'
      c.fillRect(0, 0, cw, Math.max(4, ch * 0.06))
      c.fillRect(0, ch - Math.max(4, ch * 0.06), cw, Math.max(4, ch * 0.06))
      label(c, 'H A N K Y U   B E A U T Y   M A I S O N', cw * 0.5, ch * 0.44, ch * 0.38, '#231f1d', 760, 'center', cw * 0.9)
      label(c, '化粧品・フレグランス・ウィッグ  ｜  10F SOUTH', cw * 0.5, ch * 0.78, ch * 0.2, '#7d6644', 620, 'center', cw * 0.86)
    },
    {
      pxPerMeter: 220,
      maxW: 1280,
      maxH: 192,
      name: 'Hankyu 10F HANKYU BEAUTY MAISON Header',
      theme: 'oscLight',
      texts: ['HANKYU BEAUTY MAISON', '化粧品・フレグランス・ウィッグ'],
      role: 'hankyu-beauty-header',
    },
  )
}

function mirrorBallMaterial() {
  return signMaterial(
    'hankyu-atrium-mirror-ball-facets',
    4,
    2,
    (c, cw, ch) => {
      // Sparkling faceted silver mirror-tile mosaic (matching 10f_umeda_souq_balcony_03.jpg)
      c.fillStyle = '#bfc4cc'
      c.fillRect(0, 0, cw, ch)
      const cols = 32
      const rows = 16
      const tw = cw / cols
      const th = ch / rows
      const rng = random(9910)
      const shades = ['#f8fbff', '#e4e9f0', '#cdd4de', '#9aa4b2', '#fff7e4', '#d8e6f8']
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const bandBright = Math.abs(r - rows * 0.45) < 2.5
          const pick = bandBright && rng() > 0.35 ? 0 : Math.floor(rng() * shades.length)
          c.fillStyle = shades[pick]
          c.fillRect(col * tw + 1, r * th + 1, tw - 2, th - 2)
        }
      }
    },
    {
      pxPerMeter: 128,
      maxW: 512,
      maxH: 256,
      lit: true,
      name: 'Hankyu Atrium Central Silver Mirror Ball',
      theme: 'grandFront',
      texts: [],
      role: 'hankyu-mirror-ball',
    },
  )
}

function ceilingGoboHaloMaterial() {
  const mat = signMaterial(
    'hankyu-atrium-ceiling-gobo-projection',
    12,
    12,
    (c, cw, ch) => {
      c.clearRect(0, 0, cw, ch)
      const cx = cw * 0.5
      const cy = ch * 0.5
      const grad = c.createRadialGradient(cx, cy, cw * 0.14, cx, cy, cw * 0.48)
      grad.addColorStop(0, 'rgba(255, 244, 214, 0.38)')
      grad.addColorStop(0.55, 'rgba(205, 224, 255, 0.24)')
      grad.addColorStop(0.82, 'rgba(255, 226, 178, 0.14)')
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)')
      c.fillStyle = grad
      c.beginPath()
      c.arc(cx, cy, cw * 0.48, 0, pi * 2)
      c.fill()

      // Delicate projected snowflake / truss light petals on ivory ceiling
      c.strokeStyle = 'rgba(255, 250, 232, 0.42)'
      c.lineWidth = 4
      for (let i = 0; i < 24; i++) {
        const a = (i * pi) / 12
        c.beginPath()
        c.moveTo(cx + Math.cos(a) * cw * 0.22, cy + Math.sin(a) * cw * 0.22)
        c.lineTo(cx + Math.cos(a) * cw * 0.43, cy + Math.sin(a) * cw * 0.43)
        c.stroke()
      }
      c.beginPath()
      c.arc(cx, cy, cw * 0.33, 0, pi * 2)
      c.stroke()
    },
    {
      pxPerMeter: 42,
      maxW: 512,
      maxH: 512,
      lit: true,
      transparent: true,
      name: 'Hankyu Atrium Ceiling Light Projection Halo',
      theme: 'grandFront',
      texts: [],
      role: 'hankyu-ceiling-gobo',
    },
  )
  mat.depthWrite = false
  return mat
}

function jrWindowNightBackdrop(w: number, h: number) {
  return signMaterial(
    'hankyu-10f-jr-window-night-backdrop',
    w,
    h,
    (c, cw, ch) => {
      // Deep evening Osaka Station / Umekita skyline unified with 9F Marufuku night window (#162234)
      const grad = c.createLinearGradient(0, 0, 0, ch)
      grad.addColorStop(0, '#0b1424')
      grad.addColorStop(0.55, '#132036')
      grad.addColorStop(1, '#1d2c42')
      c.fillStyle = grad
      c.fillRect(0, 0, cw, ch)
      const rng = random(101818)
      // Distant illuminated tower bands
      for (let i = 0; i < 18; i++) {
        const bx = (i / 18) * cw
        const bw = cw / 20
        const bh = ch * (0.28 + rng() * 0.48)
        c.fillStyle = i % 2 === 0 ? '#0f1a2d' : '#162338'
        c.fillRect(bx, ch - bh, bw, bh)
        for (let wy = ch - bh + 10; wy < ch - 12; wy += 16) {
          for (let wx = bx + 5; wx < bx + bw - 8; wx += 12) {
            if (rng() < 0.52) {
              c.fillStyle = rng() < 0.72 ? 'rgba(255, 224, 158, 0.82)' : 'rgba(195, 224, 255, 0.65)'
              c.fillRect(wx, wy, 7, 7)
            }
          }
        }
      }
    },
    {
      pxPerMeter: 54,
      maxW: 1024,
      maxH: 256,
      lit: true,
      name: 'Hankyu 10F JR West Window Evening Skyline',
      theme: 'sky',
      texts: [],
      role: 'hankyu-10f-window-view',
    },
  )
}

// ============================================================================
// 1. 10F Outer Perimeter Walls (local y = 0 -> 4.85) & Surrounding Ceiling (y = 4.80)
// ============================================================================

function build10fShellAndCeiling(b: Batch, detail: Batch, m: Mats10f) {
  const { pbr, plasterMat, ceilingPlasterMat, birchMat, marbleMat, glassMat } = m
  const ceilH = HANKYU_10F_CEIL_LOCAL_Y // 4.80

  // Outer perimeter walls strictly OUTSIDE hankyuUpperOutlineUV (v_local = -0.16, thickness = 0.24)
  // so zero protrusion into walkable 10F floor!
  wallRuns(hankyuUpperOutlineUV as Point[], (cx, cz, yaw, len, edgeIdx) => {
    const isSouthBeauty = cz > 88
    const wallColor = isSouthBeauty ? marbleWhite : creamPlaster
    const wallMat = isSouthBeauty ? marbleMat : plasterMat
    const place = (
      along: number,
      yMid: number,
      inward: number,
      W: number,
      H: number,
      D: number,
      ink: number,
      mat: T.Material,
      target = b,
    ) => {
      const [u, v] = localPoint(cx, cz, yaw, along, inward)
      target.block(u, yMid, v, W, H, D, ink, mat, yaw)
    }

    // West JR Window Bay along edge 1 (V1 [-61.5, 62] -> V2 [-44.5, 115], length 55.66 m)
    if (edgeIdx === 1) {
      // Split cleanly around HANKYU_JR_WINDOW_BAY (v in [75, 97] -> along in [-14.4, +8.7])
      const tStart = Math.hypot(HANKYU_JR_WINDOW_BAY.fromUV[0] - -61.5, HANKYU_JR_WINDOW_BAY.fromUV[1] - 62.0)
      const tEnd = tStart + HANKYU_JR_WINDOW_BAY.width
      const half = len / 2
      const winStart = tStart - half
      const winEnd = tEnd - half
      // North solid segment (strictly outside outline at inward = +0.20)
      const nLen = winStart - -half
      if (nLen > 0.2) {
        place(-half + nLen / 2, 2.42, 0.20, nLen, 4.84, 0.24, creamPlaster, plasterMat)
      }
      // South solid segment
      const sLen = half - winEnd
      if (sLen > 0.2) {
        place(winEnd + sLen / 2, 2.42, 0.20, sLen, 4.84, 0.24, marbleWhite, marbleMat)
      }
      // Tall white steel-mullion glass curtain window bay + night skyline backing facing inward (yaw + pi)
      const wMid = (winStart + winEnd) / 2
      const wSpan = winEnd - winStart
      place(wMid, 0.24, 0.20, wSpan, 0.48, 0.24, marbleWarm, marbleMat)
      place(wMid, 4.62, 0.20, wSpan, 0.44, 0.24, creamPlaster, plasterMat)
      place(wMid, 2.44, 0.20, wSpan, 3.92, 0.05, ARCH_GLASS_COLOR, glassMat)
      const [bx, bz] = localPoint(cx, cz, yaw, wMid, 0.46)
      b.wall(bx, 2.44, bz, wSpan, 3.96, yaw + pi, jrWindowNightBackdrop(wSpan, 3.96))
      const mullions = Math.ceil(wSpan / 2.3)
      // End border jamb mullions framing winStart & winEnd cleanly (inset 0.05 m from solid wall ends)
      place(winStart + 0.05, 2.44, 0.16, 0.09, 3.88, 0.14, 0xf2eee6, steel, detail)
      place(winEnd - 0.05, 2.44, 0.16, 0.09, 3.88, 0.14, 0xf2eee6, steel, detail)
      for (let k = 1; k < mullions; k++) {
        const a = winStart + (wSpan * k) / mullions
        place(a, 2.44, 0.16, 0.08, 3.88, 0.14, 0xf2eee6, steel, detail)
      }
      place(wMid, 2.44, 0.15, wSpan - 0.24, 0.07, 0.12, 0xf2eee6, steel, detail)
      return
    }

    // Standard perimeter wall strictly OUTSIDE outline (inward = +0.20, depth 0.24 -> +0.08..+0.32 outside!)
    // Trim reflex corner V12 (edge 12 south end) by 0.08 m so it stays strictly outside the polygon.
    const trimAlong = edgeIdx === 12 ? 0.04 : 0
    const effLen = edgeIdx === 12 ? len - 0.08 : len
    place(trimAlong, 0.09, 0.20, effLen, 0.18, 0.24, isSouthBeauty ? champagneGold : birchWood, isSouthBeauty ? steel : birchMat)
    place(trimAlong, 2.42, 0.21, effLen, 4.48, 0.24, wallColor, wallMat)
    place(trimAlong, 4.76, 0.20, effLen, 0.2, 0.24, souqCeiling, plasterMat)
    // Indirect warm top wall-wash cove along inner top edge (above head height)
    place(0, 4.58, 0.05, Math.max(0.5, len - 0.5), 0.045, 0.045, warm, glow, detail)
    if (isSouthBeauty) {
      // Subtle vertical champagne-gold architectural pilasters every 6 m (strictly outside slab edge)
      const nPil = Math.floor(len / 6.0)
      for (let k = 1; k < nPil; k++) {
        const a = -len / 2 + (len * k) / nPil
        place(a, 2.42, 0.06, 0.08, 4.42, 0.04, champagneGold, steel, detail)
      }
    }
  })

  // Seamless airtight downward-facing FrontSide 10F surrounding ceiling at local y = 4.80 (world y = 43.80)
  // Exact 15-vertex polygon with HANKYU_ATRIUM_VOID_UV and HANKYU_10F_CEIL_CUTS_UV cleanly cut out!
  const ceilShape = new T.Shape(ensureWinding(hankyuUpperOutlineUV.map(([u, v]) => new T.Vector2(u, v)), false))
  ceilShape.holes.push(new T.Path(ensureWinding(HANKYU_ATRIUM_VOID_UV.map(([u, v]) => new T.Vector2(u, v)), true)))
  for (const cut of HANKYU_10F_CEIL_CUTS_UV) {
    ceilShape.holes.push(new T.Path(ensureWinding(localBoxRingUV(cut).map(([u, v]) => new T.Vector2(u, v)), true)))
  }
  const ceilGeo = trackGeo(new T.ShapeGeometry(ceilShape))
  b.block(0, ceilH, 0, 1, 1, 1, souqCeiling, ceilingPlasterMat, 0, halfPi, 0, ceilGeo)

  // Airtight escalator well collars sealing 10F->11F plenum (local y = 4.78..6.002 -> world 43.78..45.002)
  for (const cut of HANKYU_10F_CEIL_CUTS_UV) {
    addWellCollar(b, {
      x0: cut.u0,
      x1: cut.u1,
      z0: cut.v0,
      z1: cut.v1,
      yLo: ceilH - 0.02,
      yHi: 6.002,
      thickness: 0.08,
      outset: 0.015,
      wallColor: souqCeiling,
      wallMaterial: plasterMat,
      trimColor: 0xffffff,
      trimMaterial: pbr.brushedBronze,
    })
  }

  // Recessed LED ceiling downlight grid & zone-specific ceiling articulation (all strictly below y = 4.79)
  for (let u = -64; u <= 40; u += 4.8) {
    for (let v = -2; v <= 146; v += 4.8) {
      if (!inHankyuUpperOutlineUV(u, v)) continue
      if (inHankyuAtriumVoidUV(u, v, 1.35)) continue
      if (inAnyLocalBox(HANKYU_10F_CEIL_CUTS_UV, u, v, 1.6)) continue
      // Skip closed Crystal Salon interior
      if (u > 11.8 && v > 94.0) continue
      const beauty = v >= 89.5
      // Subtle downlight trim ring + warm LED emitter (stacked cleanly below ceiling)
      detail.block(u, ceilH - 0.025, v, 0.28, 0.02, 0.28, beauty ? champagneGold : 0xdad3c6, steel, 0, 0, 0, drumGeo)
      detail.block(u, ceilH - 0.045, v, 0.21, 0.016, 0.21, beauty ? 0xfff7e6 : 0xffe8bd, glow, 0, 0, 0, drumGeo)
    }
  }

  // Luminous architectural ceiling coves along HANKYU BEAUTY MAISON main boulevards
  for (const [u0, u1, vc] of [
    [-19.5, 4.5, 99.4],
    [-19.5, 4.5, 117.5],
    [-19.5, 4.5, 131.5],
  ] as const) {
    if (
      HANKYU_10F_CEIL_CUTS_UV.some(
        (c) => u1 >= c.u0 - 1.6 && u0 <= c.u1 + 1.6 && vc + 0.62 >= c.v0 - 1.6 && vc - 0.62 <= c.v1 + 1.6,
      )
    ) {
      continue
    }
    const cx = (u0 + u1) / 2
    const w = u1 - u0
    b.block(cx, ceilH - 0.07, vc, w, 0.08, 1.24, marbleWhite, marbleMat)
    detail.block(cx, ceilH - 0.12, vc, w - 0.3, 0.025, 0.14, 0xfff5e0, glow)
  }

  // Brushed-brass teardrop/cone pendants along Umeda SOUQ north balcony & craft lanes
  for (const [u, v] of [
    [-27.2, 32.1],
    [-25.6, 32.1],
    [-24.0, 32.1],
    [-17.2, 32.1],
    [-14.4, 32.1],
    [-11.6, 32.1],
    [-3.0, 31.8],
    [-1.0, 60.5],
    [-1.0, 69.5],
    [-1.0, 79.0],
  ] as const) {
    if (inAnyLocalBox(HANKYU_10F_CEIL_CUTS_UV, u, v, 1.6)) continue
    detail.pipe(u, 3.65, v, u, ceilH - 0.04, v, 0.022, darkBronze, steel)
    detail.block(u, 3.52, v, 0.28, 0.28, 0.28, brushedBrass, steel, 0, 0, 0, conePendantGeo)
    detail.block(u, 3.37, v, 0.12, 0.03, 0.12, warm, glow, 0, 0, 0, drumGeo)
  }
}

// ============================================================================
// 2. 10F Frameless Glass & Champagne-Stainless Atrium Overlook Balustrades
//    Centered cleanly on HANKYU_ATRIUM_VOID_BOX_UV (thickness <= 0.10 m,
//    strictly within galleryRims +-0.075 m -> 0 grid/routes hits!).
//    Clean opening across u in [-29.85, -20.15], v = 38 for Grand Staircase!
// ============================================================================

function buildAtriumBalustrades(b: Batch, detail: Batch, m: Mats10f) {
  const { glassMat } = m
  const { u0, u1, v0, v1 } = HANKYU_ATRIUM_VOID_BOX_UV // u:[-39,-11], v:[38,86]

  const addRailSegment = (ax: number, az: number, bx: number, bz: number) => {
    const dx = bx - ax
    const dz = bz - az
    const len = Math.hypot(dx, dz)
    if (len < 0.2) return
    const cx = (ax + bx) / 2
    const cz = (az + bz) / 2
    const rot = Math.atan2(-dz, dx)

    // Base metal shoe (y = 0.005..0.085, depth 0.096 m)
    b.block(cx, 0.045, cz, len, 0.08, 0.096, satinSteel, steel, rot)
    // Frameless tempered glass panel (y = 0.085..1.095, depth 0.036 m, strictly FrontSide)
    b.block(cx, 0.59, cz, len - 0.04, 1.01, 0.036, ARCH_GLASS_COLOR, glassMat, rot)
    // Slim brushed champagne-stainless top handrail (y = 1.095..1.155, depth 0.094 m)
    b.block(cx, 1.125, cz, len + 0.02, 0.06, 0.094, champagneGold, steel, rot)

    // Subtle glass-clamp spigots every 1.85 m (strictly <= 0.086 m thick)
    const count = Math.max(2, Math.round(len / 1.85))
    for (let i = 0; i <= count; i++) {
      const t = i / count
      const px = ax + dx * t
      const pz = az + dz * t
      detail.block(px, 0.59, pz, 0.044, 1.0, 0.078, satinSteel, steel, rot)
    }
  }

  // North rim (v = 38): split cleanly around Grand Staircase mouth [-29.85, -20.15]
  addRailSegment(u0, v0, -29.85, v0)
  addRailSegment(-20.15, v0, u1, v0)
  // West rim (u = -39): full continuous 48 m overlook
  addRailSegment(u0, v0, u0, v1)
  // East rim (u = -11): full continuous 48 m overlook
  addRailSegment(u1, v0, u1, v1)
  // South rim (v = 86): open glass balustrade on West [-39, -29.05] and East [-13.35, -11]
  // flanking the architectural backing wall behind the south fireplace tower & ART VISION!
  addRailSegment(u0, v1, -29.05, v1)
  addRailSegment(-13.35, v1, u1, v1)
}

// ============================================================================
// 3. 10F Booths, Counters, ITOYA Flagship, HANKYU BEAUTY MAISON & Crystal Salon
//    CRITICAL HYGIENE: Every floor-level mesh (local y < 2.6) stays strictly
//    inset >= 0.02 m inside its layout collision solid -> 0 routes/grid hits!
// ============================================================================

function build10fBooth(b: Batch, detail: Batch, booth: Hankyu10fBooth, m: Mats10f) {
  const { plasterMat, birchMat, walnutMat, marbleMat, onyxMat, glassMat } = m
  const { u, v, w, d, angle, height: H, style, face } = booth
  const insetW = Math.max(0.4, w - 0.08)
  const insetD = Math.max(0.4, d - 0.08)

  const put = (
    lu: number,
    yMid: number,
    lv: number,
    W: number,
    HH: number,
    D: number,
    ink: number,
    mat: T.Material = solid,
    extraRot = 0,
    target = b,
    geo?: T.BufferGeometry,
    rz = 0,
  ) => {
    const [x, z] = localPoint(u, v, angle, lu, lv)
    target.block(x, yMid, z, W, HH, D, ink, mat, angle + extraRot, 0, rz, geo)
  }

  const putWall = (lu: number, yMid: number, lv: number, W: number, HH: number, faceRot: number, mat: T.Material) => {
    const [x, z] = localPoint(u, v, angle, lu, lv)
    b.wall(x, yMid, z, W, HH, angle + faceRot, mat)
  }

  if (style === 'bench') {
    // Upholstered marble-base Hanshin-side lounge bench cluster (strictly inside collision box)
    put(0, 0.14, 0, insetW * 0.88, 0.28, insetD * 0.88, marbleWhite, marbleMat)
    put(0, 0.37, 0, insetW * 0.84, 0.18, insetD * 0.84, 0xd8cbb8, plasterMat)
    put(0, 0.68, 0, insetW * 0.36, 0.44, insetD * 0.36, champagneGold, steel)
    put(0, 1.02, 0, 0.65, 0.24, 0.65, foliageMid, foliageMat, 0, detail)
    contact(b, u, 0.008, v, w + 0.35, d + 0.35)
    return
  }

  // Primary orientation in booth local frame
  const faceIsNS = face === 'N' || face === 'S'
  const faceSign = face === 'S' || face === 'E' ? 1 : -1
  const frontSpan = faceIsNS ? insetW : insetD
  const depthSpan = faceIsNS ? insetD : insetW
  const faceRot = face === 'S' ? 0 : face === 'N' ? pi : face === 'E' ? halfPi : -halfPi

  // Place fascia & counter elements oriented to faceRot
  const fPut = (
    along: number,
    yMid: number,
    outward: number,
    W: number,
    HH: number,
    D: number,
    ink: number,
    mat: T.Material = solid,
    target = b,
    geo?: T.BufferGeometry,
    rz = 0,
  ) => {
    const [lu, lv] = localPoint(0, 0, faceRot, along, outward)
    put(lu, yMid, lv, W, HH, D, ink, mat, faceRot, target, geo, rz)
  }

  const fWall = (along: number, yMid: number, outward: number, W: number, HH: number, mat: T.Material) => {
    const [lu, lv] = localPoint(0, 0, faceRot, along, outward)
    putWall(lu, yMid, lv, W, HH, faceRot, mat)
  }

  const halfDepth = depthSpan / 2
  // Exact back-wall geometry: backCenter + backDepth / 2 = backFront (strictly rear-aligned)
  const backDepth = Math.min(0.95, depthSpan * 0.22)
  const backCenter = -halfDepth + backDepth / 2 + 0.04
  const backFront = backCenter + backDepth / 2

  // 1. Service Restroom Alcoves (NE & South Midosuji)
  if (style === 'restroom') {
    const isSouth = booth.id === 'southRestroom'
    const baseInk = isSouth ? marbleWhite : creamPlaster
    const baseMat = isSouth ? marbleMat : plasterMat
    fPut(0, 0.08, 0, frontSpan, 0.16, depthSpan, champagneGold, steel)
    fPut(0, H / 2 + 0.04, 0, frontSpan - 0.04, H - 0.24, depthSpan - 0.04, baseInk, baseMat)
    fPut(0, H - 0.04, 0, frontSpan, 0.08, depthSpan, darkBronze, steel)
    // Recessed twin restroom doorway portals (above baseboard y = 0.16..2.42, zero coplanar overlap)
    for (const sx of [-frontSpan * 0.24, frontSpan * 0.24]) {
      fPut(sx, 1.30, halfDepth - 0.035, 1.5, 2.26, 0.05, darkBronze, steel, detail)
      fPut(sx, 1.28, halfDepth - 0.004, 1.32, 2.16, 0.02, 0xc8b4a0, walnutMat, detail)
    }
    const sw = Math.min(frontSpan - 0.6, 5.2)
    fPut(0, 3.25, halfDepth - 0.06, sw + 0.16, 0.78, 0.12, darkBronze, steel)
    fWall(0, 3.25, halfDepth + 0.015, sw, 0.68, boothFasciaSign(booth, sw, 0.68))
    contact(b, u, 0.008, v, w + 0.3, d + 0.3)
    return
  }

  // 2. Luxury HANKYU BEAUTY MAISON Counters (white Carrara marble + satin onyx + champagne gold)
  if (style === 'beautyMarble' || style === 'beautyDark') {
    const darkTheme = style === 'beautyDark'
    const bodyInk = darkTheme ? onyxDark : marbleWhite
    const bodyMat = darkTheme ? onyxMat : marbleMat
    const trimInk = champagneGold

    // Recessed back consultation wall + tall illuminated brand monument (rear of footprint)
    fPut(0, 0.08, backCenter, frontSpan - 0.04, 0.16, backDepth + 0.04, trimInk, steel)
    fPut(0, H / 2 + 0.02, backCenter, frontSpan - 0.08, H - 0.28, backDepth, bodyInk, bodyMat)
    fPut(0, H - 0.06, backCenter, frontSpan - 0.04, 0.12, backDepth + 0.04, trimInk, steel)

    // Backlit skincare & perfume display shelf niche strictly proud of backFront
    const nicheW = Math.min(frontSpan - 0.8, 4.6)
    fPut(0, 1.71, backFront + 0.025, nicheW + 0.14, 1.5, 0.04, trimInk, steel, detail)
    fPut(0, 1.71, backFront + 0.055, nicheW, 1.38, 0.02, 0xfff4df, glow, detail)
    for (let s = 0; s < 3; s++) {
      const sy = 1.24 + s * 0.44
      fPut(0, sy, backFront + 0.14, nicheW - 0.08, 0.036, 0.14, trimInk, steel, detail)
      const bottles = Math.max(4, Math.floor(nicheW / 0.55))
      for (let k = 0; k < bottles; k++) {
        const bx = -nicheW * 0.42 + (nicheW * 0.84 * k) / Math.max(1, bottles - 1)
        fPut(bx, sy + 0.11, backFront + 0.14, 0.1, 0.18, 0.1, k % 2 === 0 ? 0xf2dfc0 : 0x2a2428, solid, detail, drumGeo)
        fPut(bx, sy + 0.23, backFront + 0.14, 0.06, 0.05, 0.06, brushedBrass, steel, detail, drumGeo)
      }
    }

    // Front luxury glass & marble showcase counter (cleanly inset inside front half)
    const counterZ = halfDepth * 0.56
    const counterDepth = Math.min(1.1, depthSpan * 0.34)
    fPut(0, 0.07, counterZ, frontSpan - 0.16, 0.14, counterDepth, trimInk, steel)
    fPut(0, 0.52, counterZ, frontSpan - 0.2, 0.76, counterDepth - 0.04, bodyInk, bodyMat)
    fPut(0, 0.94, counterZ, frontSpan - 0.14, 0.08, counterDepth + 0.02, marbleWhite, marbleMat)
    fPut(0, 1.15, counterZ, frontSpan - 0.24, 0.34, counterDepth - 0.08, ARCH_GLASS_COLOR, glassMat)
    // Warm under-lip LED strip along counter toe/apron
    fPut(0, 0.88, counterZ + counterDepth / 2 + 0.01, frontSpan - 0.34, 0.035, 0.03, 0xffe6ba, glow, detail)

    // Illuminated makeup tester mirrors along counter top
    const mirrors = Math.max(2, Math.floor(frontSpan / 2.2))
    for (let i = 0; i < mirrors; i++) {
      const mx = -frontSpan * 0.35 + (frontSpan * 0.7 * i) / Math.max(1, mirrors - 1)
      fPut(mx, 1.38, counterZ - 0.06, 0.44, 0.5, 0.05, trimInk, steel, detail)
      fPut(mx, 1.38, counterZ - 0.025, 0.36, 0.42, 0.03, 0xfff8eb, glow, detail)
    }

    // High-contrast overhead luxury brand fascia strictly proud of backFront (y = 2.74..3.38)
    const sw = Math.min(frontSpan - 0.3, 6.2)
    fPut(0, 3.06, backFront + 0.06, sw + 0.14, 0.66, 0.1, darkTheme ? 0x1b1a1c : trimInk, steel)
    fWall(0, 3.06, backFront + 0.125, sw, 0.58, boothFasciaSign(booth, sw, 0.58))
    contact(b, u, 0.008, v, w + 0.35, d + 0.35)
    return
  }

  // 3. ITOYA 2025-10 Wood-Framed Stationery Flagship (matching 10f_umeda_souq_balcony_01/02.jpg!)
  if (style === 'itoya') {
    // Birch & honey-oak wall pavilion
    fPut(0, 0.08, backCenter, frontSpan - 0.04, 0.16, backDepth + 0.04, darkBronze, steel)
    fPut(0, H / 2 + 0.02, backCenter, frontSpan - 0.08, H - 0.26, backDepth, birchWood, birchMat)
    fPut(0, H - 0.06, backCenter, frontSpan - 0.04, 0.12, backDepth + 0.04, walnutWood, walnutMat)

    // Grounded open white gabled craft-house workshop alcove (matching 10f_umeda_souq_balcony_02.jpg!)
    const gableX = frontSpan * 0.28
    const gableW = Math.min(2.6, frontSpan * 0.3)
    const gableD = Math.min(1.9, depthSpan * 0.32)
    const gableZ = backFront + 0.06 + gableD / 2
    const sideT = 0.2
    // Left & right grounded white walls flush to y = 0.00..2.38
    fPut(gableX - gableW / 2 + sideT / 2, 1.19, gableZ, sideT, 2.38, gableD, 0xf7f4ee, plasterMat)
    fPut(gableX + gableW / 2 - sideT / 2, 1.19, gableZ, sideT, 2.38, gableD, 0xf7f4ee, plasterMat)
    // Warm honey-oak open interior alcove backing, grounded writing desk & upper display shelf
    const innerW = gableW - sideT * 2 - 0.04
    fPut(gableX, 1.56, backFront + 0.08, innerW, 1.52, 0.06, honeyOak, birchMat)
    fPut(gableX, 0.41, gableZ - 0.06, innerW, 0.82, gableD - 0.24, honeyOak, birchMat)
    fPut(gableX, 0.84, gableZ - 0.02, innerW + 0.02, 0.05, gableD - 0.16, birchWood, birchMat)
    fPut(gableX, 1.62, backFront + 0.34, innerW - 0.04, 0.05, 0.44, birchWood, birchMat, detail)
    fPut(gableX, 2.32, gableZ, innerW - 0.2, 0.04, 0.18, warm, glow, detail)
    // Stationery boxes resting on oak desk inside open alcove
    for (const dx of [-0.48, 0, 0.48]) {
      fPut(gableX + dx, 0.98, gableZ - 0.06, 0.28, 0.22, 0.26, dx === 0 ? 0x262426 : 0xb83b36, solid, detail)
    }
    // Crisp pitched triangular white house-frame gable roof resting directly on side walls (y = 2.38..3.04)
    const roofSlope = 0.48
    const halfSpan = gableW * 0.56
    fPut(gableX - gableW * 0.24, 2.7, gableZ, halfSpan, 0.16, gableD + 0.04, 0xf7f4ee, plasterMat, b, undefined, roofSlope)
    fPut(gableX + gableW * 0.24, 2.7, gableZ, halfSpan, 0.16, gableD + 0.04, 0xf7f4ee, plasterMat, b, undefined, -roofSlope)

    // Walnut-framed backlit ROMEO pen & stationery showcase niche behind counter (photo 01)
    const romX = -frontSpan * 0.18
    const romW = Math.min(3.8, frontSpan * 0.42)
    fPut(romX, 1.82, backFront + 0.03, romW + 0.16, 1.48, 0.05, walnutWood, walnutMat, detail)
    fPut(romX, 1.82, backFront + 0.065, romW, 1.34, 0.02, 0xeae2d4, plasterMat, detail)
    fPut(romX, 2.44, backFront + 0.09, romW - 0.16, 0.035, 0.035, warm, glow, detail)
    for (const sy of [1.4, 1.86]) {
      fPut(romX, sy, backFront + 0.14, romW - 0.16, 0.04, 0.14, birchWood, birchMat, detail)
    }

    // Iconic square black-and-white 'itoya' glowing wall logo strictly proud of backFront
    const logoX = gableX - gableW / 2 - 0.62
    fPut(logoX, 2.15, backFront + 0.04, 0.96, 0.96, 0.06, darkEspresso, steel, detail)
    fWall(logoX, 2.15, backFront + 0.085, 0.88, 0.88, itoyaSquareLogo(0.88))

    // Walnut fluted-front ROMEO fountain-pen tasting counter (front-left)
    const counterW = Math.min(4.6, frontSpan * 0.52)
    const counterX = -frontSpan * 0.16
    const counterZ = halfDepth * 0.52
    fPut(counterX, 0.07, counterZ, counterW, 0.14, 0.96, darkEspresso, steel)
    fPut(counterX, 0.55, counterZ, counterW - 0.08, 0.82, 0.9, 0xe8dfd0, plasterMat)
    fPut(counterX, 1.0, counterZ, counterW + 0.04, 0.08, 1.0, walnutWood, walnutMat)
    // Vertical walnut framing ribs along counter face
    for (let r = -counterW * 0.44; r <= counterW * 0.44; r += 0.24) {
      fPut(counterX + r, 0.55, counterZ + 0.46, 0.045, 0.78, 0.04, walnutWood, walnutMat, detail)
    }
    // Warm under-counter LED strip
    fPut(counterX, 0.92, counterZ + 0.49, counterW - 0.2, 0.035, 0.03, warm, glow, detail)

    // Overhead ITOYA fascia strictly proud of backFront (y = 3.38)
    const sw = Math.min(frontSpan - 0.6, 6.4)
    fPut(0, 3.38, backFront + 0.06, sw + 0.16, 0.72, 0.1, darkEspresso, steel)
    fWall(0, 3.38, backFront + 0.125, sw, 0.62, boothFasciaSign(booth, sw, 0.62))
    contact(b, u, 0.008, v, w + 0.4, d + 0.4)
    return
  }

  // 4. SPECIALTY COFFEE UNIR Stand (directly north of Grand Staircase)
  if (style === 'coffee') {
    fPut(0, 0.08, backCenter, frontSpan - 0.06, 0.16, backDepth + 0.04, darkEspresso, steel)
    fPut(0, H / 2 + 0.02, backCenter, frontSpan - 0.1, H - 0.26, backDepth, walnutWood, walnutMat)
    fPut(0, H - 0.06, backCenter, frontSpan - 0.06, 0.12, backDepth + 0.04, brushedBrass, steel)
    // Warm oak roast-bag & menu display shelf proud of backFront
    fPut(0, 1.85, backFront + 0.12, frontSpan - 1.2, 0.05, 0.22, birchWood, birchMat, detail)
    fPut(0, 1.79, backFront + 0.09, frontSpan - 1.4, 0.03, 0.04, warm, glow, detail)

    // Espresso pour-over bar counter facing Grand Staircase
    const cz = halfDepth * 0.48
    fPut(0, 0.07, cz, frontSpan - 0.18, 0.14, 1.05, darkEspresso, steel)
    fPut(0, 0.54, cz, frontSpan - 0.22, 0.8, 0.98, birchWood, birchMat)
    fPut(0, 0.98, cz, frontSpan - 0.14, 0.08, 1.06, marbleWhite, marbleMat)
    fPut(0, 0.9, cz + 0.52, frontSpan - 0.36, 0.035, 0.03, warm, glow, detail)
    // Chrome espresso machine + brushed-brass pour-over kettle station
    fPut(-1.2, 1.24, cz - 0.08, 0.95, 0.44, 0.54, satinSteel, steel, detail)
    fPut(0.8, 1.18, cz + 0.04, 0.85, 0.32, 0.46, ARCH_GLASS_COLOR, glassMat, detail)
    fPut(1.9, 1.15, cz, 0.26, 0.26, 0.26, brushedBrass, steel, detail, drumGeo)

    const sw = Math.min(frontSpan - 0.4, 5.8)
    fPut(0, 3.02, backFront + 0.06, sw + 0.14, 0.7, 0.1, darkEspresso, steel)
    fWall(0, 3.02, backFront + 0.125, sw, 0.6, boothFasciaSign(booth, sw, 0.6))
    contact(b, u, 0.008, v, w + 0.35, d + 0.35)
    return
  }

  // 5. Umeda SOUQ Birch-Wood / White Gabled Craft Booths & Gift Salon Counters
  const isGift = style === 'giftSalon'
  const isGable = style === 'woodGable'
  const wallInk = isGift ? creamPlaster : isGable ? birchWood : 0xe9dfd0
  const wallMat = isGift ? plasterMat : isGable ? birchMat : plasterMat
  const frameInk = isGift ? sageSlate : isGable ? 0xf7f3ec : honeyOak
  const frameMat = isGift ? plasterMat : isGable ? plasterMat : birchMat

  // Back showcase wall cleanly aligned at rear of booth
  fPut(0, 0.08, backCenter, frontSpan - 0.06, 0.16, backDepth + 0.04, isGift ? darkBronze : honeyOak, isGift ? steel : birchMat)
  fPut(0, H / 2 + 0.02, backCenter, frontSpan - 0.1, H - 0.26, backDepth, wallInk, wallMat)
  fPut(0, H - 0.06, backCenter, frontSpan - 0.06, 0.12, backDepth + 0.04, isGift ? champagneGold : birchWood, isGift ? steel : birchMat)

  // Illuminated back-wall showcase shelves proud of backFront
  const shelfW = Math.min(frontSpan - 1.0, 5.2)
  for (const sy of [1.45, 2.02]) {
    fPut(0, sy, backFront + 0.12, shelfW, 0.045, 0.22, isGift ? champagneGold : honeyOak, isGift ? steel : birchMat, detail)
  }
  fPut(0, 2.48, backFront + 0.08, shelfW - 0.2, 0.032, 0.04, warm, glow, detail)

  // Signature Umeda SOUQ white/birch open gabled craft house posts & eaves
  if (isGable) {
    const bays = Math.max(1, Math.min(3, Math.round(frontSpan / 4.2)))
    const bayW = (frontSpan - 0.3) / bays
    for (let k = 0; k <= bays; k++) {
      const px = -frontSpan / 2 + 0.15 + k * bayW
      fPut(px, (H - 0.2) / 2, halfDepth * 0.72, 0.12, H - 0.24, 0.12, frameInk, frameMat)
    }
    // Continuous front fascia beam + warm LED under-eave accent
    fPut(0, H - 0.22, halfDepth * 0.72, frontSpan - 0.18, 0.18, 0.14, frameInk, frameMat)
    fPut(0, H - 0.34, halfDepth * 0.72, frontSpan - 0.42, 0.035, 0.04, warm, glow, detail)
  }

  // Front craft / consultation display table (inset cleanly inside front half)
  const cz = halfDepth * 0.44
  const cd = Math.min(1.05, depthSpan * 0.34)
  fPut(0, 0.07, cz, frontSpan - 0.34, 0.14, cd, isGift ? darkBronze : walnutWood, isGift ? steel : walnutMat)
  fPut(0, 0.52, cz, frontSpan - 0.38, 0.76, cd - 0.04, isGift ? creamPlaster : birchWood, isGift ? plasterMat : birchMat)
  fPut(0, 0.94, cz, frontSpan - 0.3, 0.08, cd + 0.02, isGift ? marbleWhite : 0xf2eadc, isGift ? marbleMat : plasterMat)

  // Colorful craft goods, fabric rolls, or gift boxes arranged on display tables
  const propCount = Math.max(3, Math.min(8, Math.floor(frontSpan / 1.15)))
  const propColors = isGift
    ? [0x9e3038, 0x2e4a52, 0xe8d5b0, 0xc9a86e]
    : [0xc95a4b, 0x3b6a8c, 0x4b8058, 0xdca444, 0x8f5b82, 0xe8dcc4]
  for (let i = 0; i < propCount; i++) {
    const px = -frontSpan * 0.36 + (frontSpan * 0.72 * i) / Math.max(1, propCount - 1)
    const ink = propColors[(i + booth.id.length) % propColors.length]
    fPut(px, 1.12, cz, 0.36, 0.28, 0.32, ink, solid, detail)
  }

  // Crisp storefront fascia sign strictly proud of backFront
  const sw = Math.min(frontSpan - 0.4, 5.6)
  fPut(0, H - 0.56, backFront + 0.06, sw + 0.14, 0.68, 0.1, darkBronze, steel)
  fWall(0, H - 0.56, backFront + 0.125, sw, 0.58, boothFasciaSign(booth, sw, 0.58))
  contact(b, u, 0.008, v, w + 0.35, d + 0.35)
}

function buildCrystalSalonFacade(b: Batch, detail: Batch, m: Mats10f) {
  const { ceilingPlasterMat, walnutMat, marbleMat } = m
  // Solid members-only クリスタルサロン exterior monolith along u = 11.8 (v = 94.2..146.0)
  // Strictly inside HANKYU_CRYSTAL_SALON_UV (u >= 11.82) -> 0 protrusion into walkable aisle!
  const vStart = 94.2
  const vEnd = 145.9
  const vMid = (vStart + vEnd) / 2
  const vLen = vEnd - vStart
  b.block(12.02, 0.09, vMid, 0.34, 0.18, vLen, champagneGold, steel)
  b.block(12.06, 2.42, vMid, 0.38, 4.48, vLen - 0.04, marbleWarm, marbleMat)
  b.block(12.02, 4.74, vMid, 0.34, 0.16, vLen, darkBronze, steel)

  // Refined closed double entrance doors & plaque at v = 131.5..143.5 facing west (-u)
  const doorV = 137.5
  b.block(11.88, 1.56, doorV, 0.12, 2.94, 4.4, darkBronze, steel)
  b.block(11.85, 1.52, doorV - 0.9, 0.06, 2.8, 1.65, 0xcab6a2, walnutMat)
  b.block(11.85, 1.52, doorV + 0.9, 0.06, 2.8, 1.65, 0xcab6a2, walnutMat)
  // Long vertical champagne-gold pulls & frosted backlit sidelights
  for (const s of [-1, 1]) {
    detail.block(11.81, 1.35, doorV + s * 0.14, 0.04, 1.25, 0.045, champagneGold, steel)
    detail.block(11.84, 1.55, doorV + s * 2.7, 0.06, 2.85, 0.62, 0xfff0d4, glow)
    detail.block(11.85, 1.55, doorV + s * 3.15, 0.08, 2.95, 0.16, champagneGold, steel)
  }
  b.wall(11.82, 3.62, doorV, 4.6, 0.92, -halfPi, crystalSalonPlaque(4.6, 0.92))

  // Solid downward-facing FrontSide cap sealing behind Crystal Salon polygon (invisible from public, blocks any gap)
  const csShape = new T.Shape(ensureWinding(HANKYU_CRYSTAL_SALON_UV.map(([u, v]) => new T.Vector2(u, v)), false))
  b.block(0, 4.74, 0, 1, 1, 1, marbleWarm, ceilingPlasterMat, 0, halfPi, 0, trackGeo(new T.ShapeGeometry(csShape)))
}

function build10fHangingWayfinding(b: Batch) {
  // Keep strictly clear of Stage 1A signs at [-6.5, 35.4], [-25.0, 110.6], [-42.6, 61.0]
  // 1. Grand HANKYU BEAUTY MAISON south threshold portal sign (at u = -6.8, v = 89.2)
  b.block(-6.8, 3.88, 89.2, 6.8, 0.86, 0.14, champagneGold, steel)
  b.wall(-6.8, 3.88, 89.2 - 0.085, 6.6, 0.74, pi, beautyMaisonArchSign(6.6, 0.74))
  b.wall(-6.8, 3.88, 89.2 + 0.085, 6.6, 0.74, 0, beautyMaisonArchSign(6.6, 0.74))
  for (const s of [-2.8, 2.8]) b.block(-6.8 + s, 4.54, 89.2, 0.045, 0.46, 0.045, champagneGold, steel)

  // 2. NW Gift Salon & Umeda SOUQ directional hanging sign (at u = -43.5, v = 34.8)
  umedaHangingSign(b, {
    x: -43.5,
    y: 3.68,
    z: 34.8,
    w: 3.6,
    h: 0.68,
    rot: halfPi,
    ceilingY: HANKYU_10F_CEIL_LOCAL_Y,
    theme: 'hankyuDept',
    name: 'Hankyu 10F NW Gift Salon & Souq',
    front: {
      jp: 'ギフトサロン・阪急友の会',
      en: 'Gift Salon · Hankyu Tomonokai',
      floor: '10F',
      arrow: 'up',
    },
    back: {
      jp: 'うめだスーク・伊東屋・大階段',
      en: 'Umeda SOUQ · Itoya · Grand Stair',
      floor: '10F',
      arrow: 'up',
    },
  })

  // 3. East Souq Craft Corridor hanging sign (at u = -1.0, v = 53.5)
  umedaHangingSign(b, {
    x: -1.0,
    y: 3.68,
    z: 53.5,
    w: 3.5,
    h: 0.68,
    rot: pi,
    ceilingY: HANKYU_10F_CEIL_LOCAL_Y,
    theme: 'hankyuDept',
    name: 'Hankyu 10F East Souq Craft Alley',
    front: {
      jp: 'セッセ・ホビーラホビーレ・コッカ',
      en: 'Sesse · Hobbyra Hobbyre · Cocca',
      floor: '10F',
      arrow: 'up',
    },
    back: {
      jp: 'スークパーク・伊東屋・コンコース扶梯',
      en: 'SOUQ Park · Itoya · Escalators',
      floor: '10F',
      arrow: 'up',
    },
  })
}

// ============================================================================
// 4. Open 4-Storey 9F-12F Festival Plaza Atrium Architecture (world y = 39.0 -> 55.6)
//    11F (y = 45) & 12F (y = 51) are real walkable floors with open frameless glass
//    balustrades, framed cleanly by horizontal inter-floor slab edge fascias!
// ============================================================================

function buildUpperAtriumWalls(b: Batch, detail: Batch, m: Mats10f) {
  const { plasterMat, marbleMat, sandstoneMat, bronzeMat, glassMat } = m
  const { u0, u1, v0, v1 } = HANKYU_ATRIUM_VOID_BOX_UV // u:[-39,-11], v:[38,86]
  const yRoof = HANKYU_ATRIUM_ROOF_Y // 55.60
  const uMid = (u0 + u1) / 2 // -25.0
  const vMid = (v0 + v1) / 2 // 62.0
  const spanU = u1 - u0 // 28.0
  const spanV = v1 - v0 // 48.0

  // ---- A. 10F North Edge Glowing 'H umeda SOUQ' Sign above Grand Staircase ----
  // Mounted at v = 38.05, world y = 42.85 (local y = 3.85 above 10F — clear of all walkers)
  b.block(-25.0, 42.85, v0 + 0.08, 5.64, 0.96, 0.16, 0x163868, steel)
  b.wall(-25.0, 42.85, v0 + 0.175, 5.44, 0.84, 0, hUmedaSouqSign(5.44, 0.84))
  // Iconic horizontal uplight dot bar directly above 'H umeda SOUQ' (seen in 06.jpg)
  b.block(-25.0, 43.54, v0 + 0.18, 4.2, 0.12, 0.24, 0xf2ece0, plasterMat)
  for (let lu = -26.8; lu <= -23.2; lu += 0.45) {
    detail.block(lu, 43.62, v0 + 0.22, 0.09, 0.04, 0.09, warm, glow, 0, 0, 0, drumGeo)
  }

  // ---- B. 4 Vertical Fabric Banners '祝祭広場' along East Void Edge (u = -11.28) ----
  const bannerSpecs: readonly [number, string, string, string, string][] = [
    [51.0, 'emerald', '#1d6b45', '#ffffff', '#c5e2d0'],
    [55.2, 'navy', '#213a63', '#f8f2e4', '#b8cde8'],
    [59.4, 'burgundy', '#8c2329', '#fff6e8', '#e6b898'],
    [63.6, 'ivory', '#ede4d2', '#2d2620', '#96805c'],
  ]
  for (const [bv, id, bg, fg, trim] of bannerSpecs) {
    // Slender stainless cantilever rod anchored at east void fascia (u = -11.06 -> -11.34)
    detail.pipe(u1 - 0.05, 39.24, bv, u1 - 0.36, 39.24, bv, 0.032, satinSteel, steel)
    detail.block(u1 - 0.28, 39.22, bv, 0.04, 0.04, 0.7, satinSteel, steel)
    // Thin opaque core + two separate FrontSide fabric faces (0 DoubleSide!)
    const mat = shukusaiBannerSign(id, bg, fg, trim, 0.64, 1.28)
    b.block(u1 - 0.28, 38.56, bv, 0.022, 1.28, 0.64, 0x3b3530, solid)
    b.wall(u1 - 0.3, 38.56, bv, 0.64, 1.28, -halfPi, mat)
    b.wall(u1 - 0.26, 38.56, bv, 0.64, 1.28, halfPi, mat)
  }

  // ---- C. Airtight Inter-Floor Atrium Slab Edge Fascias (strictly between floors!) ----
  // Placed strictly on the outer/void rim (v0 - 0.18..v0, v1..v1 + 0.18, u0 - 0.18..u0, u1..u1 + 0.18)
  // with non-overlapping corners, leaving 11F (y = 45..49.8) & 12F (y = 51..55.1) balconies 100% OPEN!
  const addSlabFasciaBand = (
    yLo: number,
    yHi: number,
    thickness: number,
    ink: number,
    withGlowTrim: boolean,
    withSouthTrimClear: boolean,
  ) => {
    const h = yHi - yLo
    const yMid = (yLo + yHi) / 2
    const t = thickness
    // West & East spans strictly between [v0, v1]; North & South extend by +2t to seal corners cleanly
    b.block(u0 - t / 2, yMid, vMid, t, h, spanV, ink, plasterMat)
    b.block(u1 + t / 2, yMid, vMid, t, h, spanV, ink, plasterMat)
    b.block(uMid, yMid, v0 - t / 2, spanU + t * 2, h, t, ink, plasterMat)
    b.block(uMid, yMid, v1 + t / 2, spanU + t * 2, h, t, ink, plasterMat)

    if (!withGlowTrim) return
    const trimY = yHi - 0.06
    const glowY = yLo + 0.14
    // North, West, East subtle champagne-gold top reveal & warm indirect soffit glow strip
    b.block(uMid, trimY, v0 + 0.02, spanU - 0.08, 0.055, 0.04, champagneGold, steel)
    detail.block(uMid, glowY, v0 + 0.02, spanU - 0.24, 0.04, 0.03, 0xffe8be, glow)
    b.block(u0 + 0.02, trimY, vMid, 0.04, 0.055, spanV - 0.08, champagneGold, steel)
    detail.block(u0 + 0.02, glowY, vMid, 0.03, 0.04, spanV - 0.24, 0xffe8be, glow)
    b.block(u1 - 0.02, trimY, vMid, 0.04, 0.055, spanV - 0.08, champagneGold, steel)
    detail.block(u1 - 0.02, glowY, vMid, 0.03, 0.04, spanV - 0.24, 0xffe8be, glow)
    // South void trim strictly west of Fireplace Tower (u <= -29.08) and east of ART VISION / bridge (u >= -13.15)
    const westU0 = u0 + 0.04
    const westU1 = -29.08
    b.block((westU0 + westU1) / 2, trimY, v1 - 0.02, westU1 - westU0, 0.055, 0.04, champagneGold, steel)
    detail.block((westU0 + westU1) / 2, glowY, v1 - 0.02, westU1 - westU0 - 0.16, 0.04, 0.03, 0xffe8be, glow)
    if (withSouthTrimClear) {
      const eastU0 = -13.15
      const eastU1 = u1 - 0.04
      b.block((eastU0 + eastU1) / 2, trimY, v1 - 0.02, eastU1 - eastU0, 0.055, 0.04, champagneGold, steel)
      detail.block((eastU0 + eastU1) / 2, glowY, v1 - 0.02, eastU1 - eastU0 - 0.16, 0.04, 0.03, 0xffe8be, glow)
    }
  }

  // 1. 10F -> 11F slab edge fascia (world y = 43.79..45.002, zero hairline slit)
  addSlabFasciaBand(43.79, 45.002, 0.18, creamPlaster, true, true)
  // 2. 11F -> 12F slab edge fascia (world y = 49.79..51.002, zero hairline slit)
  addSlabFasciaBand(49.79, 51.002, 0.18, creamPlaster, true, false)
  // 3. 12F -> Atrium Roof upper frieze fascia sealing cleanly to yRoof = 55.60 (world y = 55.09..55.604)
  addSlabFasciaBand(55.09, yRoof + 0.004, 0.18, ivoryRoof, false, false)

  // Evergreen planter trough accents cantilevered strictly on VOID face of 10F->11F slab fascia
  // (y = 44.52..45.06, 0.26 m clear of 11F frameless glass balustrades & landmarks)
  const addLedgePlanter = (u: number, v: number, len: number, alongV: boolean) => {
    const w = alongV ? 0.34 : len
    const d = alongV ? len : 0.34
    detail.block(u, 44.66, v, w, 0.24, d, 0x4b433c, plasterMat)
    const tufts = Math.max(3, Math.floor(len / 1.35))
    for (let i = 0; i < tufts; i++) {
      const t = -len * 0.4 + (len * 0.8 * i) / Math.max(1, tufts - 1)
      const px = alongV ? u : u + t
      const pz = alongV ? v + t : v
      detail.dot(px, 44.92, pz, 0.46, 0.34, 0.42, i % 2 === 0 ? foliageMid : foliageLight, foliageMat, true)
    }
  }
  addLedgePlanter(-34.0, v0 + 0.28, 7.0, false)
  addLedgePlanter(-16.0, v0 + 0.28, 7.0, false)
  addLedgePlanter(u0 + 0.28, 45.2, 7.4, true)
  addLedgePlanter(u0 + 0.28, 72.5, 9.2, true)
  addLedgePlanter(u1 - 0.28, 45.2, 7.4, true)
  addLedgePlanter(u1 - 0.28, 72.5, 9.2, true)

  // ---- D. South Landmark Wall (v = 86, strictly VOID side v <= 85.94):
  //        Ochre Sandstone Fireplace Tower (y = 39.002..55.60) + Ivy + Twin Sconces
  //        + Giant Christmas Banner (y = 47.4) + 6 m x 6 m ART VISION Screen
  //        + Iconic Diagonal 11F -> 12F Glazed Escalator Visual Bridge ----

  // 1. Finished warm-limestone 10F south gallery backing wall (u in [-29.05, -13.35], world y = 39.002 -> 43.802)
  b.block(-21.2, 41.402, v1 - 0.11, 15.7, 4.8, 0.1, marbleWarm, marbleMat)

  // 2. Full 4-Storey Warm-Ochre Sandstone Fireplace Tower (u in [-29.0, -21.0], world y = 39.002 -> 55.60)
  //    Aligned flush above 9F lower fireplace arch (u in [-29, -21], y = 33..38.998) all the way to yRoof!
  const towerU = -25.0
  const towerW = 8.0
  const towerCourses = 15
  const towerY0 = 39.002
  const towerY1 = 55.6
  const courseH = (towerY1 - towerY0) / towerCourses // 1.107 m
  // Coursed sandstone blocks alternating warm ochre tones (#a88762 / #c3a47d)
  for (let row = 0; row < towerCourses; row++) {
    const ryLo = towerY0 + row * courseH
    const ryHi = Math.min(towerY1, ryLo + courseH)
    const ryMid = (ryLo + ryHi) / 2
    const rh = ryHi - ryLo - 0.02
    const cols = 4
    const cw = towerW / cols
    for (let col = 0; col < cols; col++) {
      const cu = towerU - towerW / 2 + (col + 0.5) * cw
      const ink = (row + col) % 2 === 0 ? sandstoneA : sandstoneB
      b.block(cu, ryMid, v1 - 0.46, cw - 0.04, rh, 0.72, ink, sandstoneMat)
    }
  }
  // Projecting sandstone mantel cornice ledge at y = 39.65 with lush trailing emerald ivy!
  b.block(towerU, 39.65, v1 - 0.88, towerW + 0.36, 0.24, 0.32, sandstoneB, sandstoneMat)
  const ivyRng = random(9086)
  for (let iu = towerU - 3.7; iu <= towerU + 3.7; iu += 0.42) {
    const drop = 0.28 + ivyRng() * 0.62
    const tint = ivyRng() < 0.35 ? foliageDark : ivyRng() < 0.72 ? foliageMid : foliageLight
    detail.dot(iu, 39.78, v1 - 0.96, 0.48, 0.32, 0.38, tint, foliageMat, true)
    detail.dot(iu, 39.65 - drop * 0.55, v1 - 1.0, 0.34, drop, 0.26, tint, foliageMat, true)
  }
  // Twin vertical warm glowing architectural sconces flanking the sandstone tower face
  for (const su of [towerU - 3.05, towerU + 3.05]) {
    b.block(su, 40.55, v1 - 0.88, 0.28, 1.06, 0.14, bronzePbrTint, bronzeMat)
    detail.block(su, 40.55, v1 - 0.96, 0.18, 0.92, 0.08, 0xffe6b3, glow)
  }
  // Giant festive vertical Christmas Banner mounted on upper sandstone tower (centered at y = 47.4, facing -v)
  b.block(towerU, 47.4, v1 - 0.86, 5.4, 6.24, 0.08, darkBronze, steel)
  b.wall(towerU, 47.4, v1 - 0.92, 5.2, 6.0, pi, fireplaceChristmasBanner(5.2, 6.0))
  // Crown warm uplight dots at tower top (y = 55.25, directly below 55.6 atrium ceiling)
  for (let ku = towerU - 3.4; ku <= towerU + 3.4; ku += 0.95) {
    detail.block(ku, 55.25, v1 - 0.92, 0.14, 0.08, 0.14, warm, glow, 0, 0, 0, drumGeo)
  }

  // 3. Glowing 6 m x 6 m ART VISION Square Screen right east of fireplace tower (u in [-19.4, -13.4], y = 39.2 -> 45.2)
  const avU = -16.4
  const avY = 42.2
  b.block(avU, avY, v1 - 0.3, 6.36, 6.36, 0.32, 0xc4beb4, steel)
  b.block(avU, avY, v1 - 0.48, 6.14, 6.14, 0.08, 0x1a1e26, steel)
  b.wall(avU, avY, v1 - 0.54, 6.0, 6.0, pi, artVisionScreenMaterial(6.0, 6.0))

  // 4. Iconic Diagonal 11F -> 12F Glazed Escalator Visual Bridge above ART VISION (u = -16.8, v = 85.32)
  // Spans cleanly from East 11F landing (y = 45.2) up to West 12F level (y = 51.0) beside the fireplace tower!
  const escSlope = Math.atan2(-5.4, 8.0) // -0.5937 rad (+X tilts down-east to 11F, -X rises up-west to 12F)
  // East 11F landing balcony deck & balustrade tying bridge cleanly into East 11F void rim
  b.block(-12.05, 45.45, v1 - 0.68, 2.1, 0.54, 1.08, 0xd6cbb8, plasterMat)
  b.block(-12.05, 46.2, v1 - 1.18, 2.06, 0.9, 0.045, ARCH_GLASS_COLOR, glassMat)
  detail.block(-12.05, 46.68, v1 - 1.18, 2.1, 0.08, 0.1, 0x2e2a28, steel)
  // Inclined structural underside truss soffit (clears ART VISION top at y = 45.38 cleanly!)
  b.block(-16.8, 48.35, v1 - 0.68, 9.6, 0.62, 1.04, 0xd4c8b5, plasterMat, 0, 0, escSlope)
  // Dark-bronze bottom stringer molding & recessed charcoal escalator step-well shadow trough
  detail.block(-16.8, 48.03, v1 - 1.18, 9.54, 0.09, 0.09, darkBronze, steel, 0, 0, escSlope)
  b.block(-16.8, 48.72, v1 - 0.66, 9.5, 0.18, 0.92, 0x35312e, steel, 0, 0, escSlope)
  // Inclined glass balustrade panel & sleek charcoal handrail along atrium face
  b.block(-16.8, 49.26, v1 - 1.15, 9.42, 0.94, 0.045, ARCH_GLASS_COLOR, glassMat, 0, 0, escSlope)
  detail.block(-16.8, 49.76, v1 - 1.15, 9.46, 0.09, 0.11, 0x2a2623, steel, 0, 0, escSlope)
  // Subtle recessed warm accent strip tucked cleanly inside glass base shoe
  detail.block(-16.8, 48.77, v1 - 1.16, 9.2, 0.035, 0.04, 0xffe4b0, glow, 0, 0, escSlope)

  // ---- E. West Landmark Wall (u = -39, world y = 39.002 -> 43.802):
  //        Upper Vertical Evergreen Living Plant Wall + Vintage Dark-Bronze Hanging Clock ----
  // Living plant wall sits strictly on VOID side (u in [-38.94, -38.56], v in [50.55, 55.6])
  // aligned flush above 9F lower plant wall (v in [50.55, 55.6], y = 33..38.998)!
  const plantV0 = 50.55
  const plantV1 = 55.6
  const plantMidV = (plantV0 + plantV1) / 2
  b.block(u0 + 0.16, 41.402, plantMidV, 0.24, 4.8, plantV1 - plantV0, 0x223222, plasterMat)
  // Crisp white/cream vertical reveal trim framing the green wall
  b.block(u0 + 0.22, 41.402, plantV0 - 0.08, 0.34, 4.8, 0.14, creamPlaster, plasterMat)
  b.block(u0 + 0.22, 41.402, plantV1 + 0.08, 0.34, 4.8, 0.14, creamPlaster, plasterMat)
  const plantRng = random(3959)
  for (let pv = plantV0 + 0.32; pv <= plantV1 - 0.32; pv += 0.52) {
    for (let py = 39.32; py <= 43.48; py += 0.52) {
      const ink = plantRng() < 0.34 ? foliageDark : plantRng() < 0.72 ? foliageMid : foliageLight
      const sx = 0.22 + plantRng() * 0.14
      detail.dot(u0 + 0.34 + plantRng() * 0.06, py, pv, sx, 0.44 + plantRng() * 0.16, 0.46 + plantRng() * 0.16, ink, foliageMat, true)
    }
  }

  // Ornate Vintage Dark-Bronze Double-Sided Hanging Clock protruding into the atrium
  // (matching 9f_10f_hankyu_lifts_signage_03.jpg & 9f_festival_plaza_christmas_07.jpg!)
  const clkU = u0 + 1.85 // -37.15 (protruding 1.85 m cleanly into the open void)
  const clkV = 55.2
  const clkY = 41.25
  // Ornate curved/scrolled bronze cantilever wall bracket from living wall (u = -38.8 -> -37.15)
  b.block(u0 + 0.92, clkY + 1.24, clkV, 1.88, 0.18, 0.18, bronzePbrTint, bronzeMat)
  detail.pipe(u0 + 0.14, clkY + 0.55, clkV, clkU - 0.1, clkY + 1.22, clkV, 0.13, bronzePbrTint, bronzeMat)
  detail.pipe(u0 + 0.28, clkY + 1.18, clkV, u0 + 1.15, clkY + 1.56, clkV, 0.11, bronzePbrTint, bronzeMat)
  detail.dot(u0 + 1.12, clkY + 1.52, clkV, 0.36, 0.28, 0.22, bronzePbrTint, bronzeMat, true)
  // Vertical hanging finial stem connecting bracket -> clock body -> illuminated scroll
  detail.pipe(clkU, clkY - 1.95, clkV, clkU, clkY + 1.48, clkV, 0.09, bronzePbrTint, bronzeMat)
  // Sculpted dark-bronze clock drum housing & decorative crest lobes
  b.block(clkU, clkY, clkV, 1.44, 1.44, 0.32, bronzePbrTint, bronzeMat, 0, halfPi, 0, drumGeo)
  b.block(clkU, clkY, clkV, 1.56, 1.56, 0.14, 0xe2cfb4, bronzeMat, 0, halfPi, 0, drumGeo)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    detail.dot(clkU + Math.cos(a) * 0.78, clkY + Math.sin(a) * 0.78, clkV, 0.24, 0.24, 0.18, bronzePbrTint, bronzeMat, true)
  }
  // Two separate FrontSide antique clock dials (North & South facing, 0 DoubleSide!)
  const clockDial = vintageClockFaceMaterial(1.24)
  b.wall(clkU, clkY, clkV + 0.18, 1.24, 1.24, 0, clockDial)
  b.wall(clkU, clkY, clkV - 0.18, 1.24, 1.24, pi, clockDial)

  // Glowing '阪急百貨店' bronze scroll suspended beneath the clock (y = 39.92)
  const scrollMat = vintageClockScrollMaterial(1.68, 0.42)
  b.block(clkU, clkY - 1.32, clkV, 1.76, 0.48, 0.12, bronzePbrTint, bronzeMat)
  b.wall(clkU, clkY - 1.32, clkV + 0.075, 1.68, 0.42, 0, scrollMat)
  b.wall(clkU, clkY - 1.32, clkV - 0.075, 1.68, 0.42, pi, scrollMat)
  // Bottom ornamental finial flourish
  detail.dot(clkU, clkY - 1.88, clkV, 0.26, 0.32, 0.16, bronzePbrTint, bronzeMat, true)
}

// ============================================================================
// 5. Atrium Roof (world y = 55.6), Warm Cove (y = 55.0), 8.5 m White Circular
//    Tubular Truss Lighting Ring (y = 52.84..53.42), Central Silver Mirror Ball
//    (y = 51.4, eye level with 12F Shukusai Dining) & Starry Ceiling Projections!
// ============================================================================

function buildAtriumRoofAndLightingRing(b: Batch, detail: Batch, m: Mats10f) {
  const { plasterMat } = m
  const { u0, u1, v0, v1 } = HANKYU_ATRIUM_VOID_BOX_UV
  const yRoof = HANKYU_ATRIUM_ROOF_Y // 55.6
  const yCove = HANKYU_ATRIUM_COVE_Y // 55.0
  const ringU = -25.0
  const ringV = 66.0 // Concentric directly above 9F Christmas Tree & Merry-Go-Round (-25, 66)!

  // 1. Smooth warm ivory flat ceiling spanning the entire 4-story atrium (world y = 55.6)
  const roofW = u1 - u0 + 1.2
  const roofD = v1 - v0 + 1.2
  b.block(-25.0, yRoof + 0.12, 62.0, roofW, 0.24, roofD, ivoryRoof, plasterMat)

  // 2. Perimeter warm glowing indirect cove around all 4 ceiling edges (y = 55.0)
  //    North cove runs full width; South cove splits cleanly around the Fireplace Tower (u in [-29.05, -20.95]).
  b.block(-25.0, yCove - 0.16, v0 + 0.26, u1 - u0 - 0.4, 0.14, 0.42, ivoryRoof, plasterMat)
  b.block(-25.0, yCove, v0 + 0.26, u1 - u0 - 0.6, 0.08, 0.14, 0xffe8be, glow)
  for (const [su0, su1] of [
    [u0 + 0.2, -29.05],
    [-20.95, u1 - 0.2],
  ] as const) {
    const sw = su1 - su0
    const sc = (su0 + su1) / 2
    b.block(sc, yCove - 0.16, v1 - 0.26, sw, 0.14, 0.42, ivoryRoof, plasterMat)
    b.block(sc, yCove, v1 - 0.26, sw - 0.2, 0.08, 0.14, 0xffe8be, glow)
  }
  for (const ux of [u0 + 0.26, u1 - 0.26]) {
    b.block(ux, yCove - 0.16, 62.0, 0.42, 0.14, v1 - v0 - 0.4, ivoryRoof, plasterMat)
    b.block(ux, yCove, 62.0, 0.14, 0.08, v1 - v0 - 0.6, 0xffe8be, glow)
  }

  // 3. Soft projected snowflake/truss gobo halo on the ivory ceiling directly above lighting ring
  b.block(ringU, yRoof - 0.03, ringV, 13.5, 13.5, 1, 0xffffff, ceilingGoboHaloMaterial(), 0, halfPi, 0, trackGeo(new T.PlaneGeometry()))

  // 4. 8.5 m Diameter White Circular Tubular Truss Lighting Ring (y = 52.84..53.42)
  const rOuter = 4.25 // diameter = 8.5 m
  const rInner = 3.25
  const yLo = 52.84
  const yHi = 53.42
  const hubY = 53.12
  const segs = 24

  for (let i = 0; i < segs; i++) {
    const a0 = (i * pi * 2) / segs
    const a1 = ((i + 1) * pi * 2) / segs
    const ox0 = ringU + Math.cos(a0) * rOuter
    const oz0 = ringV + Math.sin(a0) * rOuter
    const ox1 = ringU + Math.cos(a1) * rOuter
    const oz1 = ringV + Math.sin(a1) * rOuter
    const ix0 = ringU + Math.cos(a0) * rInner
    const iz0 = ringV + Math.sin(a0) * rInner
    const ix1 = ringU + Math.cos(a1) * rInner
    const iz1 = ringV + Math.sin(a1) * rInner

    // Four circular white tubular chords (outer/inner x lower/upper)
    detail.pipe(ox0, yLo, oz0, ox1, yLo, oz1, 0.095, 0xf6f2ea, trussWhiteMat)
    detail.pipe(ox0, yHi, oz0, ox1, yHi, oz1, 0.095, 0xf6f2ea, trussWhiteMat)
    detail.pipe(ix0, yLo, iz0, ix1, yLo, iz1, 0.085, 0xf6f2ea, trussWhiteMat)
    detail.pipe(ix0, yHi, iz0, ix1, yHi, iz1, 0.085, 0xf6f2ea, trussWhiteMat)

    // Zig-zag diagonal web struts (outer & inner faces)
    const even = i % 2 === 0
    detail.pipe(ox0, even ? yLo : yHi, oz0, ox1, even ? yHi : yLo, oz1, 0.055, 0xeee9df, trussWhiteMat)
    detail.pipe(ix0, even ? yHi : yLo, iz0, ix1, even ? yLo : yHi, iz1, 0.05, 0xeee9df, trussWhiteMat)

    // Radial cross-tie beams every 2 segments
    if (even) {
      detail.pipe(ix0, yLo, iz0, ox0, yLo, oz0, 0.065, 0xf2ede4, trussWhiteMat)
      detail.pipe(ix0, yHi, iz0, ox0, yHi, oz0, 0.065, 0xf2ede4, trussWhiteMat)
      detail.pipe(ox0, yLo, oz0, ox0, yHi, oz0, 0.055, 0xf2ede4, trussWhiteMat)
    }

    // 8 sturdy white tubular hangers suspending the truss ring from y = 55.6 ivory ceiling
    if (i % 3 === 0) {
      detail.pipe(ix0, yHi, iz0, ix0, yRoof, iz0, 0.11, 0xf2ede4, trussWhiteMat)
      detail.pipe(ox0, yHi, oz0, ox0, yRoof, oz0, 0.045, 0xded9cf, steel)
    }

    // 12 theatrical stage spotlights & moving-head projectors mounted along truss ring
    if (i % 2 === 0) {
      const mx = (ox0 + ix0) / 2
      const mz = (oz0 + iz0) / 2
      detail.block(mx, yLo - 0.18, mz, 0.24, 0.28, 0.24, 0xebe6dc, steel, -a0, 0, 0, drumGeo)
      detail.block(mx, yLo - 0.34, mz, 0.16, 0.06, 0.16, i % 4 === 0 ? 0xfff0cc : 0xdceeff, glow, 0, 0, 0, drumGeo)
    }
  }

  // Central hub spoke spider supporting the mirror ball at y = 53.12
  for (let i = 0; i < 6; i++) {
    const a = (i * pi) / 3
    detail.pipe(ringU, hubY, ringV, ringU + Math.cos(a) * rInner, hubY, ringV + Math.sin(a) * rInner, 0.07, 0xf2ede4, trussWhiteMat)
  }
  b.block(ringU, hubY, ringV, 0.86, 0.16, 0.86, 0xf2ede4, trussWhiteMat, 0, 0, 0, drumGeo)

  // 5. Gleaming Central Silver Mirror Ball (y = 51.4, diameter = 1.72 m -> y in [50.54, 52.26],
  //    gleaming directly across from 12F Shukusai Dining eye level!)
  const ballY = 51.4
  detail.pipe(ringU, ballY + 0.82, ringV, ringU, hubY, ringV, 0.1, 0xede9e0, steel)
  for (let i = 0; i < 4; i++) {
    const a = (i * pi) / 2 + pi / 4
    detail.pipe(ringU + Math.cos(a) * 0.22, ballY + 0.78, ringV + Math.sin(a) * 0.22, ringU + Math.cos(a) * 0.42, hubY - 0.07, ringV + Math.sin(a) * 0.42, 0.032, 0xe4e0d8, steel)
  }
  b.block(ringU, ballY, ringV, 1.72, 1.72, 1.72, 0xffffff, mirrorBallMaterial(), 0, 0, 0, sphereHiGeo)

  // 6 delicate hanging silver/champagne accent mini-orbs encircling the upper ring (y = 51.65..52.0)
  for (let i = 0; i < 6; i++) {
    const a = (i * pi) / 3 + pi / 6
    const ox = ringU + Math.cos(a) * 2.55
    const oz = ringV + Math.sin(a) * 2.55
    const oy = i % 2 === 0 ? 51.65 : 52.0
    detail.pipe(ox, oy + 0.2, oz, ox, yLo, oz, 0.018, 0xd9c8a4, steel)
    detail.block(ox, oy, oz, 0.34, 0.34, 0.34, 0xfff8e8, glow, 0, 0, 0, sphereHiGeo)
  }

  // 6. Starry Projected Mirror-Ball Light Spots across the Ivory Ceiling & Upper Cove Face
  const starRng = random(181810)
  for (let i = 0; i < 72; i++) {
    const su = u0 + 1.2 + starRng() * (u1 - u0 - 2.4)
    const sv = v0 + 1.2 + starRng() * (v1 - v0 - 2.4)
    const sz = 0.09 + starRng() * 0.11
    const ink = i % 3 === 0 ? 0xfff2d2 : i % 3 === 1 ? 0xffffff : 0xdce8ff
    detail.block(su, yRoof - 0.035, sv, sz, 0.018, sz, ink, glow, 0, 0, 0, drumGeo)
  }
  // Sparkling flecks strictly on the upper perimeter cove plaster face at y = 54.8 (zero flecks in 11F/12F balcony air!)
  for (let i = 0; i < 36; i++) {
    const onWest = i % 2 === 0
    const su = onWest ? u0 + 0.48 : u1 - 0.48
    const sv = v0 + 2.0 + starRng() * (v1 - v0 - 4.0)
    const sy = 54.8 + (starRng() - 0.5) * 0.06
    const sz = 0.07 + starRng() * 0.06
    detail.block(su, sy, sv, 0.018, sz, sz, i % 3 === 0 ? 0xfff0cc : 0xffffff, glow)
  }
}

// ============================================================================
// Public Assembly Entrypoint (Stage 2 district.ts hook)
// ============================================================================

export function addHankyu10fSouq(root: T.Object3D): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const mats: Mats10f = {
    pbr,
    plasterMat: archPlasterMat(),
    ceilingPlasterMat: pbr.matteWhiteCeiling,
    birchMat: pbr.warmOak,
    walnutMat: pbr.walnut,
    marbleMat: jrPbr().honedMarble,
    onyxMat: pbr.darkCharcoalFrame,
    sandstoneMat: pbr.travertine,
    bronzeMat: pbr.brushedBronze,
    glassMat: archGlass(),
  }

  const group = new T.Group()
  group.name = 'Hankyu 10F Umeda Souq, Beauty Maison & Upper Festival Plaza Atrium'
  root.add(group)

  // 1. 10F Floor-Level Architecture (arcade-local frame at world y = 39)
  const floor10 = new T.Group()
  floor10.name = 'Hankyu 10F Umeda Souq & Beauty Maison'
  floor10.position.set(hankyuSite.x, HANKYU_10F_Y, hankyuSite.z)
  floor10.rotation.y = hankyuSite.yaw
  group.add(floor10)

  const b10 = new Batch(floor10)
  const d10 = new Batch(floor10)

  build10fShellAndCeiling(b10, d10, mats)
  buildAtriumBalustrades(b10, d10, mats)
  for (const booth of hankyu10fBooths) {
    build10fBooth(b10, d10, booth, mats)
  }
  buildCrystalSalonFacade(b10, d10, mats)
  build10fHangingWayfinding(b10)

  b10.finish(165)
  d10.finish(105)

  // 2. Upper 10F-12F Festival Plaza Atrium & Roof (arcade-local frame at world y = 0 -> uses world Y 39..55.6)
  const atriumUpper = new T.Group()
  atriumUpper.name = 'Hankyu Festival Plaza Upper Atrium (9F-12F Open Atrium & Lighting Ring)'
  atriumUpper.position.set(hankyuSite.x, 0, hankyuSite.z)
  atriumUpper.rotation.y = hankyuSite.yaw
  group.add(atriumUpper)

  const bUp = new Batch(atriumUpper)
  const dUp = new Batch(atriumUpper)

  buildUpperAtriumWalls(bUp, dUp, mats)
  buildAtriumRoofAndLightingRing(bUp, dUp, mats)

  bUp.finish(190)
  dUp.finish(145)

  return (p: Pos) => {
    group.visible = p.y > 22
  }
}
