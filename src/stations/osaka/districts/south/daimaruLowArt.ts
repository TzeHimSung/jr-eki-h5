import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, random, steel, warm } from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import { rampPoint, type Pos } from '../../../../core/world.ts'
import { drawArrow, type Ink } from '../../signage/index.ts'
import {
  drawOscFascia,
  OSC_PALETTE,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
} from '../oscSharedArt.ts'
import {
  DAIMARU_1F_Y,
  DAIMARU_2F_Y,
  DAIMARU_3F_CEIL_TOP_Y,
  DAIMARU_3F_CEIL_Y,
  DAIMARU_3F_ENVELOPES,
  DAIMARU_3F_Y,
  daimaru1fFeatures,
  daimaru1fSconcePillars,
  daimaru2fCanopies,
  daimaru2fCounters,
  daimaru2fGuideMonolith,
  daimaru2fStarbucksProps,
  daimaru3fFixtures,
  daimaru3fPortals,
  daimaru3fShops,
  daimaruLowEscalators,
  daimaruLowRamps,
  escalatorWellBox,
  subtractRects,
  type Bounds2D,
  type Daimaru2fCanopySpec,
  type Daimaru2fCounterSpec,
  type Daimaru3fFixtureSpec,
  type Daimaru3fShopSpec,
  type DaimaruFaceDir,
  type DaimaruLowEscalatorSpec,
} from './daimaruLowLayout.ts'

// ============================================================================
// Phase 3 — Daimaru Umeda 1F–2F Interior Completions, Full 3F Luxury Boutiques,
// Fine Jewelry & Tax-Free Hall, and 4 Paired 1F–3F Escalators (4K Art Builder)
//
// Quality, VRAM & Contract Guarantees:
//   - Exactly 3 packed OscSignAtlas sheets (1F, 2F, 3F; <= 4 budget, each
//     2048 x <= 1600, FrontSide only, <= 12% aspect error, 1 draw call / floor).
//   - Strict oscFloorVisibility() culling (1F/2F: dy=5.4, detailDy=4.2;
//     3F: dy=6.4, detailDy=5.2 so the 5.14 m high ceiling never pops out).
//   - Shared oscRetailPbr() + 9 bespoke Daimaru procedural PBR materials cleanly
//     disposed via onResetArt() + releaseDrawingSurface().
//   - Zero DoubleSide, zero coplanar overlaps, zero floating furniture legs,
//     zero forbidden bare numbers (36–46 / 56–58), zero CJK in English copy.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const orbGeo = new T.SphereGeometry(0.5, 12, 8)

// ----------------------------------------------------------------------------
// 1. Bespoke Cached Daimaru 1F–3F PBR Material Palette (Disposed on resetArt)
// ----------------------------------------------------------------------------

interface DaimaruLowCustomMats {
  readonly espressoPromenade: T.MeshStandardMaterial
  readonly veinedBronzeMarble: T.MeshStandardMaterial
  readonly royalAsscherNavy: T.MeshStandardMaterial
  readonly pradaCheckMarble: T.MeshStandardMaterial
  readonly miuMiuPleat: T.MeshStandardMaterial
  readonly blackGlossLacquer: T.MeshStandardMaterial
  readonly ivoryMarbleGloss: T.MeshStandardMaterial
  readonly crimsonCarpet: T.MeshStandardMaterial
  readonly starJewelryLavender: T.MeshStandardMaterial
  readonly dieselConcrete: T.MeshStandardMaterial
  readonly terracottaStucco: T.MeshStandardMaterial
}

let cachedDaimaruMats: DaimaruLowCustomMats | null = null

function makeEspressoPromenadeTex() {
  const rng = random(3101)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#3e3630'
    c.fillRect(0, 0, 256, 256)
    // Wood-grain / dark slate elongated ashlar planks matching 3f_daimaru_star_jewelry_corridor_2026.jpg
    for (let row = 0; row < 8; row++) {
      const y = row * 32
      const shade = Math.round((rng() - 0.5) * 14)
      c.fillStyle = `rgb(${62 + shade},${54 + shade},${48 + shade})`
      c.fillRect(0, y + 1, 256, 30)
      for (let g = 0; g < 6; g++) {
        c.fillStyle = g % 2 ? 'rgba(28, 22, 18, 0.22)' : 'rgba(94, 82, 72, 0.16)'
        c.fillRect(0, y + 4 + g * 4.5, 256, 1.5)
      }
      const joint = ((row * 97) % 180) + 32
      c.fillStyle = 'rgba(20, 17, 15, 0.52)'
      c.fillRect(joint, y, 2, 32)
    }
    c.fillStyle = 'rgba(20, 17, 15, 0.42)'
    for (let row = 0; row < 8; row++) c.fillRect(0, row * 32, 256, 1.5)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(16, 2)
  return tex
}

function makeVeinedBronzeMarbleTex() {
  const rng = random(3102)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#3d332a'
    c.fillRect(0, 0, 256, 256)
    // Faceted diagonal dark-bronze veined marble (3f_daimaru_star_jewelry_corridor_2026.jpg)
    for (let i = 0; i < 42; i++) {
      c.strokeStyle = i % 3 === 0 ? 'rgba(218, 196, 156, 0.34)' : 'rgba(136, 114, 92, 0.28)'
      c.lineWidth = 1 + rng() * 2.8
      c.beginPath()
      const sx = rng() * 256
      const sy = rng() * 256
      c.moveTo(sx, sy)
      c.bezierCurveTo(sx + 60, sy + (rng() - 0.5) * 90, sx + 120, sy + (rng() - 0.5) * 90, sx + 190, sy + (rng() - 0.5) * 60)
      c.stroke()
    }
    // Crisp architectural diagonal diamond facet seams
    c.strokeStyle = 'rgba(24, 19, 15, 0.48)'
    c.lineWidth = 2
    for (let x = -256; x <= 512; x += 96) {
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x + 256, 256)
      c.stroke()
      c.beginPath()
      c.moveTo(x + 256, 0)
      c.lineTo(x, 256)
      c.stroke()
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 1)
  return tex
}

function makePradaCheckMarbleTex() {
  const tex = canvas(256, 256, (c) => {
    const cell = 64
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        c.fillStyle = (r + col) % 2 === 0 ? '#cde0d4' : '#24272b'
        c.fillRect(col * cell, r * cell, cell, cell)
        c.strokeStyle = 'rgba(155, 165, 160, 0.22)'
        c.lineWidth = 1.5
        c.strokeRect(col * cell + 0.75, r * cell + 0.75, cell - 1.5, cell - 1.5)
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(2, 6)
  return tex
}

function makeMiuMiuPleatTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#b4cae0'
    c.fillRect(0, 0, 256, 256)
    for (let x = 0; x < 256; x += 16) {
      const grad = c.createLinearGradient(x, 0, x + 16, 0)
      grad.addColorStop(0, '#9bb4ce')
      grad.addColorStop(0.45, '#cde0f2')
      grad.addColorStop(1, '#8ea9c4')
      c.fillStyle = grad
      c.fillRect(x, 0, 16, 256)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(6, 1)
  return tex
}

function makeLavenderWallTex() {
  const rng = random(3105)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#7f7696'
    c.fillRect(0, 0, 256, 256)
    for (let y = 0; y < 256; y += 16) {
      for (let x = 0; x < 256; x += 16) {
        c.fillStyle = (x + y) % 32 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(42,36,64,0.09)'
        c.fillRect(x + 1, y + 1, 14, 14)
      }
    }
    for (let i = 0; i < 350; i++) {
      c.fillStyle = 'rgba(240, 234, 255, 0.08)'
      c.fillRect(rng() * 256, rng() * 256, 2, 2)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 2)
  return tex
}

function makeDieselConcreteTex() {
  const rng = random(3106)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#8b8882'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1600; i++) {
      const v = 118 + Math.floor(rng() * 42)
      c.fillStyle = `rgba(${v},${v - 2},${v - 6},0.35)`
      c.fillRect(rng() * 256, rng() * 256, 3 + rng() * 6, 2 + rng() * 5)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 2)
  return tex
}

function makeIvoryMarbleTex() {
  const rng = random(3107)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#f2ede4'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 24; i++) {
      c.strokeStyle = 'rgba(196, 184, 166, 0.28)'
      c.lineWidth = 1 + rng() * 2.2
      const sy = rng() * 256
      c.beginPath()
      c.moveTo(0, sy)
      c.bezierCurveTo(85, sy + (rng() - 0.5) * 44, 175, sy + (rng() - 0.5) * 44, 256, sy + (rng() - 0.5) * 20)
      c.stroke()
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}

function getDaimaruMats(): DaimaruLowCustomMats {
  if (cachedDaimaruMats) return cachedDaimaruMats
  cachedDaimaruMats = {
    espressoPromenade: new T.MeshStandardMaterial({
      name: 'Daimaru 3F Espresso Promenade Slate',
      map: makeEspressoPromenadeTex(),
      roughness: 0.44,
      metalness: 0.06,
      emissive: 0x1a1511,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    veinedBronzeMarble: new T.MeshStandardMaterial({
      name: 'Daimaru 3F Star Jewelry Veined Bronze Marble',
      map: makeVeinedBronzeMarbleTex(),
      roughness: 0.26,
      metalness: 0.14,
      emissive: 0x1e1812,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    royalAsscherNavy: new T.MeshStandardMaterial({
      name: 'Daimaru 3F Royal Asscher Deep Navy Lacquer',
      color: 0x162238,
      roughness: 0.2,
      metalness: 0.14,
      emissive: 0x0d1a34,
      emissiveIntensity: 0.32,
      side: T.FrontSide,
    }),
    pradaCheckMarble: new T.MeshStandardMaterial({
      name: 'Daimaru 3F PRADA Checkered Mint-Black Marble',
      map: makePradaCheckMarbleTex(),
      roughness: 0.28,
      metalness: 0.06,
      emissive: 0x262c28,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    miuMiuPleat: new T.MeshStandardMaterial({
      name: 'Daimaru 3F MIU MIU Powder Blue Pleat',
      map: makeMiuMiuPleatTex(),
      roughness: 0.62,
      metalness: 0.04,
      emissive: 0x2c3846,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    blackGlossLacquer: new T.MeshStandardMaterial({
      name: 'Daimaru 2F Cosmetics Black Gloss Lacquer',
      color: 0x18191d,
      roughness: 0.16,
      metalness: 0.24,
      emissive: 0x0e0f12,
      emissiveIntensity: 0.18,
      side: T.FrontSide,
    }),
    ivoryMarbleGloss: new T.MeshStandardMaterial({
      name: 'Daimaru 2F Cosmetics Ivory Champagne Marble',
      map: makeIvoryMarbleTex(),
      roughness: 0.24,
      metalness: 0.06,
      emissive: 0x3f3a32,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    crimsonCarpet: new T.MeshStandardMaterial({
      name: 'Daimaru 1F OMEGA Deep Crimson Carpet',
      color: 0xa8141c,
      roughness: 0.88,
      metalness: 0.02,
      emissive: 0x3b070b,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    starJewelryLavender: new T.MeshStandardMaterial({
      name: 'Daimaru 3F Star Jewelry Lavender Feature Wall',
      map: makeLavenderWallTex(),
      roughness: 0.68,
      metalness: 0.04,
      emissive: 0x2b263c,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    dieselConcrete: new T.MeshStandardMaterial({
      name: 'Daimaru 3F DIESEL Industrial Concrete',
      map: makeDieselConcreteTex(),
      roughness: 0.86,
      metalness: 0.04,
      emissive: 0x262523,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    terracottaStucco: new T.MeshStandardMaterial({
      name: 'Daimaru 3F LOEWE Warm Terracotta Stucco',
      color: 0xb66c4c,
      roughness: 0.74,
      metalness: 0.04,
      emissive: 0x361c12,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
  }
  return cachedDaimaruMats
}

onResetArt(() => {
  if (!cachedDaimaruMats) return
  for (const mat of Object.values(cachedDaimaruMats)) {
    if (mat.map instanceof T.CanvasTexture) {
      mat.map.dispose()
      releaseDrawingSurface(mat.map.image)
    }
    mat.dispose()
  }
  cachedDaimaruMats = null
})

// ----------------------------------------------------------------------------
// 2. Reusable 2D Canvas Painters (Packed into 3 Per-Floor OscSignAtlas Sheets)
// ----------------------------------------------------------------------------

function drawCrown(c: Ink, cx: number, cy: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.moveTo(cx - r * 0.72, cy + r * 0.56)
  c.lineTo(cx - r * 0.96, cy - r * 0.24)
  c.lineTo(cx - r * 0.42, cy + r * 0.14)
  c.lineTo(cx - r * 0.28, cy - r * 0.52)
  c.lineTo(cx, cy + r * 0.08)
  c.lineTo(cx + r * 0.28, cy - r * 0.52)
  c.lineTo(cx + r * 0.42, cy + r * 0.14)
  c.lineTo(cx + r * 0.96, cy - r * 0.24)
  c.lineTo(cx + r * 0.72, cy + r * 0.56)
  c.closePath()
  c.fill()
  for (const [px, py] of [
    [-0.96, -0.32],
    [-0.28, -0.6],
    [0.28, -0.6],
    [0.96, -0.32],
  ]) {
    c.beginPath()
    c.arc(cx + px * r, cy + py * r, r * 0.12, 0, pi * 2)
    c.fill()
  }
  c.fillRect(cx - r * 0.72, cy + r * 0.62, r * 1.44, r * 0.16)
}

function drawRolexLintel(c: Ink, w: number, h: number) {
  // Warm veined travertine lintel calibrated to pbr.travertine under 1F lighting
  c.fillStyle = '#cfbfa3'
  c.fillRect(0, 0, w, h)
  for (let y = 7; y < h; y += 13) {
    c.fillStyle = y % 26 === 0 ? 'rgba(138, 118, 88, 0.28)' : 'rgba(238, 228, 206, 0.24)'
    c.fillRect(0, y, w, 2)
  }
  c.strokeStyle = '#8b714a'
  c.lineWidth = Math.max(3, Math.round(h * 0.035))
  c.strokeRect(2, 2, w - 4, h - 4)
  drawCrown(c, w * 0.24, h * 0.5, h * 0.34, '#c4983e')
  drawCrown(c, w * 0.76, h * 0.5, h * 0.34, '#c4983e')
  c.shadowColor = 'rgba(7, 62, 38, 0.32)'
  c.shadowBlur = 5
  label(c, 'ROLEX', w * 0.5, h * 0.54, h * 0.6, '#0a7a4f', 820, 'center', w * 0.44)
  c.shadowBlur = 0
}

function drawRolexAquaWave(c: Ink, w: number, h: number) {
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#0a5e40')
  grad.addColorStop(0.5, '#0f865a')
  grad.addColorStop(1, '#084730')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 16; i++) {
    const wy = (i + 0.5) * (h / 16)
    c.strokeStyle = i % 2 === 0 ? 'rgba(130, 238, 194, 0.22)' : 'rgba(4, 48, 32, 0.34)'
    c.lineWidth = Math.max(2, h * 0.016)
    c.beginPath()
    c.moveTo(0, wy)
    c.bezierCurveTo(w * 0.33, wy - h * 0.04, w * 0.66, wy + h * 0.04, w, wy)
    c.stroke()
  }
  drawCrown(c, w * 0.5, h * 0.36, h * 0.13, '#d9b562')
  label(c, 'ROLEX', w * 0.5, h * 0.58, h * 0.16, '#e2c276', 780, 'center', w * 0.72)
}

function drawOmegaLintel(c: Ink, w: number, h: number) {
  c.fillStyle = '#f3eee5'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#b99352'
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.08)))
  c.fillRect(0, h - Math.max(4, Math.round(h * 0.08)), w, Math.max(4, Math.round(h * 0.08)))
  label(c, 'Ω', w * 0.5, h * 0.3, h * 0.34, '#a8141c', 760, 'center', w * 0.3)
  label(c, 'OMEGA', w * 0.5, h * 0.69, h * 0.42, '#a8141c', 800, 'center', w * 0.7)
}

function drawDaimaruEscBlade(
  c: Ink,
  w: number,
  h: number,
  floorCode: string,
  jp: string,
  en: string,
  dir: 'up' | 'down',
) {
  c.fillStyle = '#2c2520'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#d6b87c'
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.07)))
  const badgeW = Math.round(h * 0.94)
  c.fillStyle = '#4e3f35'
  c.fillRect(Math.round(h * 0.1), Math.round(h * 0.15), badgeW, Math.round(h * 0.7))
  c.strokeStyle = '#d6b87c'
  c.lineWidth = Math.max(2, Math.round(h * 0.03))
  c.strokeRect(Math.round(h * 0.1), Math.round(h * 0.15), badgeW, Math.round(h * 0.7))
  label(c, floorCode, h * 0.1 + badgeW / 2, h * 0.52, h * 0.42, '#fbf5e8', 780, 'center', badgeW * 0.86)
  const tx = h * 0.22 + badgeW
  const textMaxW = w - tx - h * 0.96
  label(c, jp, tx, h * 0.38, h * 0.27, '#fffaf0', 700, 'left', textMaxW)
  label(c, en, tx, h * 0.74, h * 0.18, '#dcd0bc', 540, 'left', textMaxW)
  drawArrow(c, w - h * 0.48, h * 0.52, h * 0.46, dir === 'up' ? 'upRight' : 'downRight', '#e9c882')
}

function drawDaimaruInfoBlade(c: Ink, w: number, h: number) {
  c.fillStyle = '#2d2621'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#d6b87c'
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.08)))
  // Crisp white ? circle emblem
  const r = h * 0.31
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(h * 0.56, h * 0.52, r, 0, pi * 2)
  c.fill()
  label(c, '?', h * 0.56, h * 0.54, h * 0.48, '#2d2621', 840, 'center', r * 1.6)
  const tx = h * 1.12
  label(c, 'ご案内所 ・ ベビーカー貸出 ・ AED', tx, h * 0.39, h * 0.27, '#fffbf2', 720, 'left', w - tx - h * 0.2)
  label(c, 'INFORMATION · CONCIERGE · AED', tx, h * 0.75, h * 0.19, '#e0d2bc', 560, 'left', w - tx - h * 0.2)
}

function drawFloorGuideMonolith(
  c: Ink,
  w: number,
  h: number,
  floorCode: string,
  jpTitle: string,
  enTitle: string,
  items: readonly string[],
) {
  c.fillStyle = '#f5f0e7'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#2c2520'
  c.fillRect(0, 0, w, h * 0.2)
  c.fillStyle = '#d6b87c'
  c.fillRect(0, h * 0.2, w, Math.max(4, Math.round(h * 0.02)))
  label(c, 'DAIMARU UMEDA', w * 0.5, h * 0.075, h * 0.048, '#e3c88e', 680, 'center', w * 0.88)
  label(c, `${floorCode}  FLOOR GUIDE`, w * 0.5, h * 0.148, h * 0.068, '#ffffff', 780, 'center', w * 0.88)
  label(c, jpTitle, w * 0.5, h * 0.275, h * 0.056, '#2b241f', 740, 'center', w * 0.9)
  label(c, enTitle, w * 0.5, h * 0.33, h * 0.036, '#6e6258', 580, 'center', w * 0.9)
  const startY = h * 0.385
  const step = (h * 0.56) / Math.max(1, items.length)
  for (let i = 0; i < items.length; i++) {
    const ry = startY + i * step
    c.fillStyle = i % 2 === 0 ? '#ebe3d5' : '#e2d8c7'
    c.fillRect(w * 0.06, ry, w * 0.88, step * 0.8)
    label(c, items[i], w * 0.5, ry + step * 0.42, step * 0.42, '#2a231e', 650, 'center', w * 0.82)
  }
}

function drawStarbucksSiren(c: Ink, w: number, h: number) {
  c.fillStyle = '#1f2326'
  c.fillRect(0, 0, w, h)
  const cx = w / 2
  const cy = h / 2
  const r = Math.min(w, h) * 0.45
  c.fillStyle = '#00704a'
  c.beginPath()
  c.arc(cx, cy, r, 0, pi * 2)
  c.fill()
  c.strokeStyle = '#ffffff'
  c.lineWidth = r * 0.08
  c.beginPath()
  c.arc(cx, cy, r * 0.88, 0, pi * 2)
  c.stroke()
  drawCrown(c, cx, cy - r * 0.28, r * 0.22, '#ffffff')
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(cx, cy + r * 0.08, r * 0.22, 0, pi * 2)
  c.fill()
  c.strokeStyle = '#ffffff'
  c.lineWidth = r * 0.07
  for (const s of [-1, 1]) {
    c.beginPath()
    c.arc(cx + s * r * 0.42, cy + r * 0.22, r * 0.24, s > 0 ? 0.3 : pi - 0.3, s > 0 ? pi * 1.1 : -0.1, s < 0)
    c.stroke()
  }
  label(c, 'STARBUCKS', cx, cy + r * 0.58, r * 0.19, '#ffffff', 800, 'center', r * 1.3)
}

function drawRoyalAsscherBackwall(c: Ink, w: number, h: number) {
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#101a2e')
  grad.addColorStop(0.5, '#192944')
  grad.addColorStop(1, '#0f182a')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  drawCrown(c, w * 0.27, h * 0.48, h * 0.22, '#ffffff')
  label(c, 'ROYAL', w * 0.56, h * 0.37, h * 0.26, '#ffffff', 740, 'center', w * 0.48)
  label(c, 'ASSCHER', w * 0.56, h * 0.6, h * 0.26, '#ffffff', 760, 'center', w * 0.48)
  label(c, 'Since 1854', w * 0.56, h * 0.78, h * 0.11, '#d8c89c', 560, 'center', w * 0.36)
}

function drawTaxFreeHeader(c: Ink, w: number, h: number) {
  c.fillStyle = '#25282d'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#d6b87c'
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.07)))
  // Crisp Global Blue / Japan Tax-Free badge on left
  const bw = h * 1.55
  c.fillStyle = '#125ba8'
  c.fillRect(h * 0.18, h * 0.16, bw, h * 0.68)
  label(c, 'TAX-FREE', h * 0.18 + bw / 2, h * 0.42, h * 0.26, '#ffffff', 820, 'center', bw * 0.88)
  label(c, 'SHOPPING', h * 0.18 + bw / 2, h * 0.7, h * 0.15, '#bfe2ff', 620, 'center', bw * 0.88)
  const cx = h * 0.28 + bw + (w - (h * 0.28 + bw)) * 0.5
  const maxW = w - (h * 0.45 + bw)
  label(c, '免税カウンター  ·  TAX-FREE COUNTER', cx, h * 0.42, h * 0.34, '#ffffff', 760, 'center', maxW)
  label(c, 'CUSTOMER SERVICES  ·  TAX REFUND & LOUNGE', cx, h * 0.76, h * 0.19, '#d8ccb8', 560, 'center', maxW)
}

function drawTaxFreeKioskScreen(c: Ink, w: number, h: number) {
  c.fillStyle = '#132742'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#176bc4'
  c.fillRect(0, 0, w, h * 0.22)
  label(c, 'TAX-FREE', w * 0.5, h * 0.11, h * 0.11, '#ffffff', 820, 'center', w * 0.88)
  label(c, '免税セルフ端末', w * 0.5, h * 0.34, h * 0.08, '#ffffff', 720, 'center', w * 0.88)
  label(c, 'SELF TAX REFUND', w * 0.5, h * 0.43, h * 0.055, '#9ed2ff', 600, 'center', w * 0.88)
  // Step buttons
  const steps = ['1. SCAN PASSPORT', '2. SCAN RECEIPTS', '3. RECEIVE REFUND']
  for (let i = 0; i < steps.length; i++) {
    const sy = h * 0.52 + i * h * 0.13
    c.fillStyle = i === 0 ? '#1d7ee0' : '#1f395c'
    c.fillRect(w * 0.1, sy, w * 0.8, h * 0.1)
    label(c, steps[i], w * 0.5, sy + h * 0.052, h * 0.048, '#ffffff', 660, 'center', w * 0.72)
  }
  label(c, 'JP / EN / ZH / KO', w * 0.5, h * 0.94, h * 0.045, '#b8d4ee', 580, 'center', w * 0.86)
}

function drawBridgeWelcomeTransom(c: Ink, w: number, h: number, inwardToJr: boolean) {
  c.fillStyle = inwardToJr ? '#1f252e' : '#2d2520'
  c.fillRect(0, 0, w, h)
  c.fillStyle = inwardToJr ? '#35a3ff' : '#d6b87c'
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.08)))
  c.fillRect(0, h - Math.max(4, Math.round(h * 0.06)), w, Math.max(4, Math.round(h * 0.06)))
  if (inwardToJr) {
    label(c, 'JR 大阪駅  南北連絡橋口', w * 0.5, h * 0.4, h * 0.36, '#ffffff', 760, 'center', w * 0.88)
    label(c, 'JR OSAKA STATION · NORTH–SOUTH BRIDGE', w * 0.5, h * 0.76, h * 0.2, '#b9d8f4', 560, 'center', w * 0.88)
  } else {
    label(c, '大丸梅田店  3F', w * 0.5, h * 0.39, h * 0.38, '#fffaf0', 780, 'center', w * 0.88)
    label(c, 'DAIMARU UMEDA 3F · BOUTIQUES · JEWELRY · TAX-FREE', w * 0.5, h * 0.76, h * 0.185, '#e2c995', 580, 'center', w * 0.9)
  }
}

// ----------------------------------------------------------------------------
// 3. Escalator Well Architecture (Paired 1F–3F Flights)
// ----------------------------------------------------------------------------

function buildEscalatorArchitecture(
  lowerBatch: Batch,
  upperBatch: Batch,
  e: DaimaruLowEscalatorSpec,
  lowerCeilY: number,
  upperCeilY: number,
  atlasLower: OscSignAtlas,
  atlasUpper: OscSignAtlas,
) {
  const pbr = oscRetailPbr()
  const ramp = daimaruLowRamps.find(
    (r) =>
      r.from.y === e.fromY &&
      Math.abs(r.from.x - e.from[0]) < 0.05 &&
      Math.abs(r.to.x - e.to[0]) < 0.05,
  )
  if (!ramp) return

  const angle = Math.atan2(ramp.dx, ramp.dz)
  const t = 0.12
  const yLo = lowerCeilY - 0.02
  const yHi = e.toY - 0.005
  const apronH = Math.max(0.2, yHi - yLo)
  const yMid = (yLo + yHi) / 2
  const spanU = ramp.length + t * 2
  const spanV = ramp.w * 2 + t * 2

  const place = (
    target: Batch,
    u: number,
    y: number,
    v: number,
    wV: number,
    hY: number,
    dU: number,
    col: number,
    mat: T.Material,
  ) => {
    const p = rampPoint(ramp, u, v)
    target.block(p.x, y, p.z, wV, hY, dU, col, mat, angle)
  }

  // Champagne-limestone & brushed-bronze plenum collar sealing ceiling cut cleanly
  for (const s of [-1, 1]) {
    place(lowerBatch, ramp.length / 2, yMid, s * (ramp.w + t / 2), t, apronH, spanU, 0xf2ebe0, pbr.champagneLimestone)
    place(lowerBatch, ramp.length / 2, yLo + 0.026, s * (ramp.w + t + 0.07), 0.16, 0.052, spanU + 0.24, 0xffffff, pbr.brushedBronze)
    place(lowerBatch, ramp.length / 2, yLo + 0.09, s * (ramp.w - 0.01), 0.025, 0.036, ramp.length - 0.3, warm, glow)
  }
  for (const u of [-t / 2, ramp.length + t / 2]) {
    place(lowerBatch, u, yMid, 0, spanV, apronH, t, 0xf2ebe0, pbr.champagneLimestone)
  }

  // Upper floor sleek glass balustrade guard around the open well (top exit end u = ramp.length stays 100% open!)
  const guardH = 1.04
  for (const s of [-1, 1]) {
    const v = s * (ramp.w + 0.06)
    place(upperBatch, ramp.length / 2, e.toY + 0.09, v, 0.11, 0.18, ramp.length + 0.14, 0xffffff, pbr.brushedAluminum)
    place(upperBatch, ramp.length / 2, e.toY + 0.56, v, 0.036, 0.76, ramp.length - 0.08, 0xb4c4ca, pbr.clearGlass)
    place(upperBatch, ramp.length / 2, e.toY + guardH, v, 0.084, 0.056, ramp.length + 0.16, 0xffffff, pbr.brushedBronze)
    const posts = Math.max(4, Math.round(ramp.length / 1.6))
    for (let i = 0; i <= posts; i++) {
      place(upperBatch, (ramp.length * i) / posts, e.toY + guardH / 2, v, 0.048, guardH - 0.04, 0.048, 0xffffff, pbr.brushedAluminum)
    }
  }
  // Closed rear drop-guard at u = -0.06
  place(upperBatch, -0.06, e.toY + 0.09, 0, ramp.w * 2 + 0.24, 0.18, 0.11, 0xffffff, pbr.brushedAluminum)
  place(upperBatch, -0.06, e.toY + 0.56, 0, ramp.w * 2 + 0.1, 0.76, 0.036, 0xb4c4ca, pbr.clearGlass)
  place(upperBatch, -0.06, e.toY + guardH, 0, ramp.w * 2 + 0.26, 0.056, 0.084, 0xffffff, pbr.brushedBronze)

  // High-visibility yellow safety comb approach strips at lower boarding & upper exit
  place(lowerBatch, -0.92, e.fromY + 0.01, 0, ramp.w * 1.88, 0.012, 0.26, 0xe8b92e, steel)
  place(upperBatch, ramp.length + 0.92, e.toY + 0.01, 0, ramp.w * 1.88, 0.012, 0.26, 0xe8b92e, steel)

  // Crisp bilingual hanging directional blades at both landings
  const bladeW = 2.5
  const bladeH = 0.46
  const lowSignY = e.fromY + 3.45
  const upSignY = e.toY === 12 ? e.toY + 3.62 : e.toY + 3.45

  const lowP = rampPoint(ramp, -1.25, 0)
  const upperSign = ramp.length + (e.upperSignOffset ?? 1.25)
  const upP = rampPoint(ramp, upperSign, 0)

  lowerBatch.block(lowP.x, lowSignY, lowP.z, bladeW + 0.08, bladeH + 0.06, 0.1, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame, angle)
  const lowRodH = Math.max(0.14, lowerCeilY - (lowSignY + bladeH / 2 + 0.03))
  for (const s of [-0.88, 0.88]) {
    const rp = rampPoint(ramp, -1.25, s)
    lowerBatch.block(rp.x, lowSignY + bladeH / 2 + 0.03 + lowRodH / 2, rp.z, 0.032, lowRodH, 0.032, 0xffffff, pbr.brushedAluminum)
  }
  const lowFrontP = rampPoint(ramp, -1.25 - 0.062, 0)
  const lowBackP = rampPoint(ramp, -1.25 + 0.062, 0)
  atlasLower.stamp(`esc-${e.id}-up`, lowFrontP.x, lowSignY, lowFrontP.z, angle + pi)
  atlasLower.stamp(`esc-${e.id}-low-back`, lowBackP.x, lowSignY, lowBackP.z, angle)

  upperBatch.block(upP.x, upSignY, upP.z, bladeW + 0.08, bladeH + 0.06, 0.1, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame, angle)
  const upRodH = Math.max(0.14, upperCeilY - (upSignY + bladeH / 2 + 0.03))
  for (const s of [-0.88, 0.88]) {
    const rp = rampPoint(ramp, upperSign, s)
    upperBatch.block(rp.x, upSignY + bladeH / 2 + 0.03 + upRodH / 2, rp.z, 0.032, upRodH, 0.032, 0xffffff, pbr.brushedAluminum)
  }
  const upFrontP = rampPoint(ramp, upperSign + 0.062, 0)
  const upBackP = rampPoint(ramp, upperSign - 0.062, 0)
  atlasUpper.stamp(`esc-${e.id}-down`, upFrontP.x, upSignY, upFrontP.z, angle)
  atlasUpper.stamp(`esc-${e.id}-up-back`, upBackP.x, upSignY, upBackP.z, angle + pi)
}

// ----------------------------------------------------------------------------
// 4. 1F (y = 0) Daimaru Interior Completions (Strictly East of x = -33.5!)
// ----------------------------------------------------------------------------

function build1fDaimaruPolish(main: Batch, detail: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const dm = getDaimaruMats()

  // A. Travertine Art-Deco vertical wall sconces on existing east-of-(-33.5) arcPillars
  // (arcPillars are 0.889 x 0.889 m with 0.906 m metal trim -> mount proud at ±0.50 m, zero coplanar!)
  for (const [px, pz] of daimaru1fSconcePillars) {
    for (const sz of [-1, 1]) {
      const zFace = pz + sz * 0.505
      detail.block(px, 2.95, zFace - sz * 0.032, 0.28, 0.96, 0.036, 0x3b3129, pbr.darkCharcoalFrame)
      detail.block(px, 2.95, zFace + sz * 0.008, 0.22, 0.86, 0.044, 0xfff0d0, glow)
      for (const dy of [-0.32, -0.11, 0.11, 0.32]) {
        detail.block(px, 2.95 + dy, zFace + sz * 0.036, 0.25, 0.028, 0.02, 0x4a3a2c, steel)
      }
    }
  }

  // B. East ROLEX Flagship Architectural Portal Overlay (1f_daimaru_east_rolex_boutique_2026.jpg)
  // Strictly inside x ∈ [20.4, 40.0], z ∈ [72.84, 73.54], proud of Row 0 (z = 72.80) by >= 0.04 m!
  {
    const zBack = 72.86
    const zFront = 73.12
    // Travertine portal framing piers (4 vertical stone piers resting cleanly at y = 0)
    for (const px of [20.85, 25.1, 35.3, 39.55]) {
      main.block(px, 1.92, zFront, 0.72, 3.84, 0.24, 0xf2eadc, pbr.travertine)
      main.block(px, 0.12, zFront + 0.012, 0.76, 0.24, 0.26, 0x4a3a2c, pbr.darkCharcoalFrame)
    }
    // Continuous travertine portal lintel (y ∈ [3.16, 3.86])
    main.block(30.2, 3.51, zFront, 19.4, 0.68, 0.26, 0xf2eadc, pbr.travertine)
    // Dark-bronze horizontal louvered/slatted transom frieze above lintel (y ∈ [3.88, 4.52])
    main.block(30.2, 4.2, zBack + 0.06, 19.4, 0.62, 0.14, 0x2a2119, pbr.darkCharcoalFrame)
    for (let i = 0; i < 6; i++) {
      const ly = 3.94 + i * 0.1
      detail.block(30.2, ly, zFront + 0.05, 19.32, 0.036, 0.18, 0x4a3a2c, pbr.brushedBronze)
    }
    // Crisp emerald ROLEX + twin gold crowns on travertine lintel
    atlas.stamp('1f-rolex-lintel', 30.2, 3.51, zFront + 0.156, 0)

    // Continuous dark-walnut backing behind the fluted zone so no background seam peeks through
    main.block(30.2, 1.58, zBack + 0.015, 9.6, 3.14, 0.03, 0x3b281a, pbr.walnut)
    // Vertical walnut fluted wall backdrop flanking & crowning the central emerald aqua-wave vitrine
    for (let x = 25.65; x <= 34.75; x += 0.22) {
      if (x > 27.9 && x < 32.5) {
        // Fill upper walnut flutes cleanly above the aqua-wave panel (y ∈ [3.00, 3.16], disjoint from y1 = 2.99)
        detail.block(x, 3.08, zBack + 0.08, 0.09, 0.16, 0.08, 0x6b4b32, pbr.walnut)
        continue
      }
      detail.block(x, 1.58, zBack + 0.08, 0.09, 3.12, 0.08, 0x6b4b32, pbr.walnut)
    }
    // Glowing emerald aqua-wave backlit feature wall (x ∈ [28.1, 32.3], y ∈ [0.88, 2.98])
    main.block(30.2, 1.93, zBack + 0.08, 4.24, 2.12, 0.08, 0x0b5237, pbr.brushedBronze)
    atlas.stamp('1f-rolex-aquawave', 30.2, 1.93, zBack + 0.146, 0)

    // Slender travertine & walnut watch showcase table in front of aqua-wave wall (grounded at y = 0!)
    main.block(30.2, 0.05, 73.32, 5.2, 0.1, 0.42, 0x5c402c, pbr.walnut)
    main.block(30.2, 0.48, 73.32, 3.2, 0.76, 0.36, 0xf2eadc, pbr.travertine)
    for (const lx of [27.7, 32.7]) {
      main.block(lx, 0.48, 73.32, 0.08, 0.76, 0.36, 0x6c4c33, pbr.walnut)
    }
    main.block(30.2, 0.9, 73.32, 5.24, 0.06, 0.44, 0xf2eadc, pbr.travertine)
    main.block(30.2, 0.855, 73.46, 3.1, 0.022, 0.03, warm, glow)
    // Two clear glass watch display vitrines atop the showcase table
    for (const vx of [29.4, 31.0]) {
      detail.block(vx, 1.12, 73.32, 1.24, 0.36, 0.34, 0xb8d8de, pbr.clearGlass)
      for (const wx of [-0.36, 0, 0.36]) {
        detail.block(vx + wx, 0.99, 73.32, 0.14, 0.1, 0.14, 0xe8ddc8, pbr.champagneLimestone)
        detail.block(vx + wx, 1.09, 73.34, 0.08, 0.08, 0.04, 0xd8b25a, pbr.brushedBronze, 0, 0, 0, discGeo)
      }
    }
  }

  // C. Central-East ? Information, Stroller Rental & AED Concierge Desk + Bilingual Floor Guide
  // Strictly inside x ∈ [1.6, 5.6], z ∈ [83.4, 85.2]
  {
    const cx = 3.6
    const cz = 84.3
    // Grounded dark-bronze recessed kickplate + champagne travertine desk body (height 1.06 m)
    main.block(cx, 0.09, cz, 3.76, 0.18, 1.56, 0x3b312b, pbr.darkCharcoalFrame)
    main.block(cx, 0.6, cz, 3.88, 0.84, 1.66, 0xf2eadc, pbr.travertine)
    main.block(cx, 1.055, cz, 3.96, 0.07, 1.74, 0xffffff, pbr.champagneLimestone)
    // Warm LED cove beneath desk overhang on north & south faces
    for (const sz of [-1, 1]) {
      main.block(cx, 1.0, cz + sz * 0.84, 3.6, 0.025, 0.03, warm, glow)
    }
    // Dual concierge desktop terminals
    for (const dx of [2.9, 4.3]) {
      detail.block(dx, 1.24, cz, 0.42, 0.28, 0.06, 0x26292e, pbr.darkCharcoalFrame)
      detail.block(dx, 1.24, cz + 0.04, 0.36, 0.22, 0.012, 0xd9ecfa, glow)
    }
    // West flank AED wall-mount cabinet (grounded pedestal x = 1.84, z = 84.3)
    main.block(1.86, 0.96, cz, 0.46, 1.92, 0.62, 0xeeece7, pbr.matteWhiteCeiling)
    main.block(1.86, 1.62, cz, 0.48, 0.48, 0.64, 0xc81e28, steel)
    atlas.stamp('1f-aed-sign', 1.605, 1.42, cz, -halfPi)
    // East flank bilingual Daimaru 1F Floor Guide monolith (grounded at x = 5.36, z = 84.3)
    main.block(5.36, 1.04, cz, 0.44, 2.08, 1.12, 0x2c2520, pbr.darkCharcoalFrame)
    atlas.stamp('1f-guide-monolith', 5.606, 1.18, cz, halfPi)
    atlas.stamp('1f-guide-monolith', 5.114, 1.18, cz, -halfPi)
    // Suspended champagne-bronze ? INFORMATION canopy overhead (y = 3.42, rods to 1F ceil y = 4.85)
    main.block(cx, 3.42, cz, 3.84, 0.56, 0.2, 0x2c2520, pbr.darkCharcoalFrame)
    main.block(cx, 3.12, cz, 3.7, 0.03, 0.12, warm, glow)
    for (const rx of [2.1, 5.1]) {
      main.block(rx, 4.275, cz, 0.036, 1.15, 0.036, 0xffffff, pbr.brushedBronze)
    }
    atlas.stamp('1f-info-blade', cx, 3.42, cz - 0.126, pi)
    atlas.stamp('1f-info-blade', cx, 3.42, cz + 0.126, 0)
  }

  // D. East Ladies' Accessories & Handbags Showcase Island (x ∈ [30.6, 37.8], z ∈ [87.0, 89.0])
  {
    const cx = 34.2
    const cz = 88.0
    main.block(cx, 0.09, cz, 6.96, 0.18, 1.76, 0x3b312b, pbr.darkCharcoalFrame)
    main.block(cx, 0.56, cz, 7.1, 0.76, 1.88, 0xf3ece1, pbr.champagneLimestone)
    main.block(cx, 0.97, cz, 7.18, 0.06, 1.96, 0xffffff, pbr.travertine)
    for (const sz of [-1, 1]) {
      main.block(cx, 0.92, cz + sz * 0.95, 6.9, 0.025, 0.03, warm, glow)
    }
    // Clear glass jewelry/handbag hood & curated leather handbag / scarf displays
    main.block(cx, 1.24, cz, 6.86, 0.46, 1.66, 0xc2dce4, pbr.clearGlass)
    const bagColors = [0x8b4528, 0x282524, 0xc99c68, 0x7c2232, 0x32463c, 0xd8c3a2]
    for (let i = 0; i < 6; i++) {
      const bx = 31.45 + i * 1.1
      detail.block(bx, 1.07, cz, 0.58, 0.14, 0.62, 0xf2ebe0, pbr.champagneLimestone)
      detail.block(bx, 1.28, cz, 0.28, 0.28, 0.14, bagColors[i], steel)
      detail.block(bx, 1.44, cz, 0.16, 0.06, 0.04, 0xd2ae66, pbr.brushedBronze)
    }
    // Overhead suspended category canopy
    main.block(cx, 3.45, cz, 4.4, 0.48, 0.14, 0x2c2520, pbr.darkCharcoalFrame)
    for (const rx of [32.4, 36.0]) {
      main.block(rx, 4.27, cz, 0.032, 1.16, 0.032, 0xffffff, pbr.brushedBronze)
    }
    atlas.stamp('1f-accessories-blade', cx, 3.45, cz - 0.096, pi)
    atlas.stamp('1f-accessories-blade', cx, 3.45, cz + 0.096, 0)
  }

  // E. South-East Umbrellas, Parasols, Silk Scarves & Register Island (x ∈ [33.8, 36.8], z ∈ [93.6, 98.0])
  {
    const cx = 35.3
    const cz = 95.8
    main.block(cx, 0.09, cz, 2.76, 0.18, 4.16, 0x3b312b, pbr.darkCharcoalFrame)
    main.block(cx, 0.56, cz, 2.9, 0.76, 4.3, 0x6c4c34, pbr.walnut)
    main.block(cx, 0.97, cz, 2.98, 0.06, 4.38, 0xf3ece0, pbr.champagneLimestone)
    // Parasol / umbrella upright brass display sleeves on north half
    const parasolCols = [0x263a52, 0xa83848, 0xd8c8ae, 0x3c5c48, 0x8a6442]
    for (let i = 0; i < 5; i++) {
      const pz = 94.1 + i * 0.44
      for (const sx of [-0.65, 0.65]) {
        detail.block(cx + sx, 1.24, pz, 0.06, 0.48, 0.06, parasolCols[i], steel, 0, 0, 0, cylGeo)
        detail.block(cx + sx, 1.49, pz, 0.08, 0.04, 0.08, 0xd2ae66, pbr.brushedBronze, 0, 0, 0, cylGeo)
      }
    }
    // Register & silk scarf vitrine on south half
    detail.block(cx, 1.18, 97.1, 2.4, 0.36, 1.2, 0xc2dce4, pbr.clearGlass)
    detail.block(cx + 0.6, 1.2, 97.4, 0.42, 0.28, 0.34, 0x26292e, pbr.darkCharcoalFrame)
    // Overhead suspended parasol/scarf category blade
    main.block(cx, 3.45, cz, 0.14, 0.48, 3.4, 0x2c2520, pbr.darkCharcoalFrame)
    for (const rz of [94.5, 97.1]) {
      main.block(cx, 4.27, rz, 0.032, 1.16, 0.032, 0xffffff, pbr.brushedBronze)
    }
    atlas.stamp('1f-umbrella-blade', cx + 0.096, 3.45, cz, halfPi)
    atlas.stamp('1f-umbrella-blade', cx - 0.096, 3.45, cz, -halfPi)
  }

  // F. Subtle OMEGA Brass-Framed Showcase Portal & Crimson Carpet (Strictly East of x = -33.5!)
  // Inside x ∈ [-31.0, -19.6], z ∈ [91.48, 91.90], proud of Row 4 (z = 91.94) by >= 0.04 m!
  {
    const cx = -25.3
    const zFace = 91.68
    // Brushed-brass perimeter pilasters & lintel framing the watch showcase
    for (const px of [-30.82, -27.4, -23.2, -19.78]) {
      main.block(px, 1.92, zFace, 0.24, 3.84, 0.32, 0xe8c77a, pbr.brushedBronze)
    }
    main.block(cx, 4.18, zFace, 11.36, 0.68, 0.34, 0xf2ece2, pbr.champagneLimestone)
    main.block(cx, 3.8, zFace, 11.36, 0.06, 0.36, 0xe8c77a, pbr.brushedBronze)
    atlas.stamp('1f-omega-lintel', cx, 4.18, zFace - 0.196, pi)
    // Zebrawood watch display pedestals inside the flanking brass bays
    for (const vx of [-29.1, -21.5]) {
      detail.block(vx, 0.56, zFace - 0.02, 1.6, 1.12, 0.26, 0xa7784b, pbr.warmOak)
      detail.block(vx, 1.36, zFace - 0.02, 1.54, 0.44, 0.24, 0xc4dce2, pbr.clearGlass)
      detail.block(vx, 1.24, zFace - 0.02, 0.22, 0.16, 0.14, 0xe2c06b, pbr.brushedBronze)
    }
    // Signature deep crimson OMEGA threshold carpet runner (strictly east of x = -33.5; y = 0.012!)
    main.block(cx, 0.008, 91.02, 6.8, 0.016, 0.88, 0xffffff, dm.crimsonCarpet)
    // Cascading gold-tube overhead chandelier (1f_daimaru_west_omega_escalator_2023.jpg)
    main.block(cx, 4.74, 91.1, 3.2, 0.08, 0.84, 0xd8b25a, pbr.brushedBronze)
    for (let i = 0; i < 11; i++) {
      const tx = -26.7 + i * 0.28
      const drop = 0.72 + ((i * 5) % 4) * 0.18
      detail.block(tx, 4.7 - drop / 2, 91.1 + ((i % 3) - 1) * 0.18, 0.036, drop, 0.036, 0xe2be6b, pbr.brushedBronze, 0, 0, 0, cylGeo)
      detail.block(tx, 4.7 - drop - 0.08, 91.1 + ((i % 3) - 1) * 0.18, 0.04, 0.16, 0.04, 0xfff0c4, glow, 0, 0, 0, cylGeo)
    }
  }
}

// ----------------------------------------------------------------------------
// 5. 2F (y = 6) Cosmetics Grand Hall & SW Starbucks Terrace Lounge
// ----------------------------------------------------------------------------

function build2fCosmeticsCounter(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  c: Daimaru2fCounterSpec,
) {
  const pbr = oscRetailPbr()
  const dm = getDaimaruMats()
  const cx = (c.x0 + c.x1) / 2
  const cz = (c.z0 + c.z1) / 2
  const w = c.x1 - c.x0
  const d = c.z1 - c.z0
  const dark = c.theme === 'blackGloss'
  const baseMat = dark ? dm.blackGlossLacquer : dm.ivoryMarbleGloss
  const trimMat = dark ? pbr.brushedAluminum : pbr.brushedBronze
  const topTint = dark ? 0xf4f2ee : 0xfffaf2

  // Grounded toe-kick plinth + lacquered marble counter + crisp illuminated tester top
  main.block(cx, DAIMARU_2F_Y + 0.07, cz, w - 0.12, 0.14, d - 0.12, 0x2a2725, pbr.darkCharcoalFrame)
  main.block(cx, DAIMARU_2F_Y + 0.52, cz, w - 0.02, 0.76, d - 0.02, 0xffffff, baseMat)
  main.block(cx, DAIMARU_2F_Y + 0.935, cz, w + 0.04, 0.07, d + 0.04, topTint, pbr.champagneLimestone)
  // Warm 4000K tester bar under-lip LED glow
  for (const sz of [-1, 1]) {
    main.block(cx, DAIMARU_2F_Y + 0.89, cz + sz * (d / 2), w - 0.24, 0.026, 0.03, 0xfff6e4, glow)
  }

  // Backlit vanity mirrors & cosmetic tester bottles along the counter top
  const stations = Math.max(2, Math.floor((w - 0.6) / 1.45))
  const step = (w - 0.8) / stations
  const bottleColors = dark ? [0x1c1d22, 0x9c1e34, 0xd8b25a] : [0xf4e8dc, 0xb82438, 0xd8ba78]
  for (let i = 0; i < stations; i++) {
    const sx = c.x0 + 0.4 + (i + 0.5) * step
    // Backlit standing vanity mirror frame
    detail.block(sx, DAIMARU_2F_Y + 1.19, cz, 0.42, 0.44, 0.06, dark ? 0x202226 : 0xc8a664, trimMat)
    detail.block(sx, DAIMARU_2F_Y + 1.19, cz + 0.036, 0.34, 0.36, 0.012, 0xfcf8f0, glow)
    detail.block(sx, DAIMARU_2F_Y + 1.19, cz - 0.036, 0.34, 0.36, 0.012, 0xfcf8f0, glow)
    // Tester tray & flanking perfume / skincare bottles
    for (const dz of [-0.52, 0.52]) {
      detail.block(sx, DAIMARU_2F_Y + 0.99, cz + dz, 0.52, 0.035, 0.32, dark ? 0x26282e : 0xeae0d0, baseMat)
      for (const k of [-1, 0, 1]) {
        detail.block(
          sx + k * 0.13,
          DAIMARU_2F_Y + 1.1,
          cz + dz,
          0.065,
          0.18 + (k === 0 ? 0.05 : 0),
          0.065,
          bottleColors[(i + k + 3) % 3],
          steel,
          0,
          0,
          0,
          cylGeo,
        )
      }
    }
  }

  // Suspended floating overhead brand canopy (y = 9.65, rods up to 2F ceiling y = 10.89!)
  const canopyY = 9.65
  const canopyH = 0.44
  main.block(cx, canopyY, cz, w - 0.16, canopyH, d - 0.24, 0xffffff, baseMat)
  main.block(cx, canopyY - canopyH / 2 - 0.018, cz, w - 0.44, 0.024, d - 0.52, 0xfff8ec, glow)
  const rodH = Math.max(0.2, 10.89 - (canopyY + canopyH / 2))
  for (const rx of [c.x0 + 0.55, c.x1 - 0.55]) {
    main.block(rx, canopyY + canopyH / 2 + rodH / 2, cz, 0.036, rodH, 0.036, 0xffffff, trimMat)
  }
  const signZ = d / 2 - 0.12 + 0.026
  atlas.stamp(`2f-counter-${c.id}`, cx, canopyY, cz - signZ, pi)
  atlas.stamp(`2f-counter-${c.id}`, cx, canopyY, cz + signZ, 0)
}

function build2fOverheadCanopy(main: Batch, atlas: OscSignAtlas, c: Daimaru2fCanopySpec) {
  const pbr = oscRetailPbr()
  const dm = getDaimaruMats()
  const dark = c.theme === 'blackGloss'
  const mat = dark ? dm.blackGlossLacquer : dm.ivoryMarbleGloss
  const rodMat = dark ? pbr.brushedAluminum : pbr.brushedBronze
  const canopyY = 9.65
  const canopyH = 0.42

  main.block(c.x, canopyY, c.z, c.w, canopyH, c.d, 0xffffff, mat)
  main.block(c.x, canopyY - canopyH / 2 - 0.018, c.z, c.w - 0.36, 0.024, c.d - 0.36, 0xfff8ec, glow)
  const rodH = Math.max(0.2, 10.89 - (canopyY + canopyH / 2))
  for (const sx of [-1, 1]) {
    main.block(c.x + sx * (c.w / 2 - 0.5), canopyY + canopyH / 2 + rodH / 2, c.z, 0.036, rodH, 0.036, 0xffffff, rodMat)
  }
  const signZ = c.d / 2 + 0.026
  atlas.stamp(`2f-canopy-${c.id}`, c.x, canopyY, c.z - signZ, pi)
  atlas.stamp(`2f-canopy-${c.id}`, c.x, canopyY, c.z + signZ, 0)
}

function build2fStarbucksTerrace(main: Batch, detail: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const y0 = DAIMARU_2F_Y

  // 1. Brushed-stainless architectural portal framing Row 9 (z = 104.10; proud at z ∈ [104.14, 104.40]!)
  const px = -51.8
  const pz = 104.27
  // Flanking stainless piers grounded at y = 6.00
  main.block(-54.22, y0 + 2.2, pz, 0.52, 4.4, 0.26, 0xc8ced4, pbr.brushedAluminum)
  main.block(-49.38, y0 + 2.2, pz, 0.52, 4.4, 0.26, 0xc8ced4, pbr.brushedAluminum)
  // Stainless header transom spanning the portal opening
  main.block(px, y0 + 4.06, pz, 5.36, 0.68, 0.28, 0xb6bcc2, pbr.brushedAluminum)
  main.block(px, y0 + 3.69, pz + 0.06, 4.3, 0.03, 0.04, warm, glow)
  atlas.stamp('2f-sbux-portal', px, y0 + 4.06, pz + 0.166, 0)

  // Illuminated circular green Siren emblem hanging inside right bay (2f_daimaru_sw_starbucks_deck_2023.jpg)
  main.block(-47.4, y0 + 2.86, 104.24, 1.02, 1.02, 0.1, 0x22262a, pbr.darkCharcoalFrame)
  main.block(-47.4, y0 + 3.92, 104.24, 0.036, 1.1, 0.036, 0xc8ced4, pbr.brushedAluminum)
  atlas.stamp('2f-sbux-siren', -47.4, y0 + 2.86, 104.316, 0)

  // 2. Warm oak baffle canopy overhead (y = 10.22..10.52) with suspended warm brass cafe pendants
  for (let i = 0; i < 12; i++) {
    const bx = -58.0 + i * 1.12
    detail.block(bx, y0 + 4.32, 106.6, 0.09, 0.26, 4.2, 0xd2a472, pbr.warmOak)
  }
  for (const lx of [-56.8, -52.2, -47.2]) {
    detail.block(lx, y0 + 4.02, 108.4, 0.022, 0.88, 0.022, 0x2a2623, pbr.darkCharcoalFrame)
    detail.block(lx, y0 + 3.52, 108.4, 0.22, 0.14, 0.22, 0xc89852, pbr.brushedBronze, 0, 0, 0, cylGeo)
    detail.block(lx, y0 + 3.4, 108.4, 0.18, 0.16, 0.18, 0xffe9be, glow, 0, 0, 0, orbGeo)
  }

  // 3. Grounded terrace furniture matching 2f_daimaru_sw_starbucks_deck_2023.jpg (ZERO floating legs!)
  for (const p of daimaru2fStarbucksProps) {
    const cx = (p.x0 + p.x1) / 2
    const cz = (p.z0 + p.z1) / 2
    if (p.kind === 'menuPodium') {
      main.block(cx, y0 + 0.025, cz, 0.48, 0.05, 0.42, 0x1e2024, pbr.darkCharcoalFrame)
      main.block(cx, y0 + 0.56, cz, 0.08, 1.02, 0.08, 0x1e2024, pbr.darkCharcoalFrame)
      main.block(cx, y0 + 1.1, cz, 0.52, 0.36, 0.06, 0x1e2024, pbr.darkCharcoalFrame, 0, -0.35)
      atlas.stamp('2f-sbux-menu', cx, y0 + 1.11, cz + 0.056, 0, { pitch: -0.35 })
    } else if (p.kind === 'chalkboard') {
      // Grounded dark-wood A-frame chalkboard easel (two sturdy grounded legs)
      for (const sx of [-0.24, 0.24]) {
        detail.block(cx + sx, y0 + 0.55, cz - 0.12, 0.045, 1.1, 0.045, 0x422d20, pbr.walnut, 0, 0.14)
        detail.block(cx + sx, y0 + 0.55, cz + 0.12, 0.045, 1.1, 0.045, 0x422d20, pbr.walnut, 0, -0.14)
      }
      main.block(cx, y0 + 0.68, cz + 0.04, 0.5, 0.68, 0.04, 0x26292c, pbr.darkCharcoalFrame, 0, -0.14)
      atlas.stamp('2f-sbux-chalk', cx, y0 + 0.68, cz + 0.086, 0, { pitch: -0.14 })
    } else if (p.kind === 'bistroSet') {
      // Round café bistro table grounded on heavy pedestal base
      main.block(cx, y0 + 0.025, cz, 0.44, 0.05, 0.44, 0x232528, pbr.darkCharcoalFrame, 0, 0, 0, discGeo)
      main.block(cx, y0 + 0.39, cz, 0.075, 0.68, 0.075, 0x232528, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      main.block(cx, y0 + 0.745, cz, 0.74, 0.04, 0.74, 0xc89a6a, pbr.warmOak, 0, 0, 0, discGeo)
      // Twin grounded cafe chairs flanking east & west of table (4 legs touching y = 6.00!)
      for (const sx of [-0.56, 0.56]) {
        const chx = cx + sx
        for (const lx of [-0.15, 0.15]) {
          for (const lz of [-0.15, 0.15]) {
            detail.block(chx + lx, y0 + 0.22, cz + lz, 0.032, 0.44, 0.032, 0x232528, pbr.darkCharcoalFrame)
          }
        }
        detail.block(chx, y0 + 0.455, cz, 0.38, 0.038, 0.38, 0x5c3e2b, pbr.walnut)
        detail.block(chx + (sx > 0 ? 0.17 : -0.17), y0 + 0.65, cz, 0.038, 0.38, 0.36, 0x5c3e2b, pbr.walnut)
      }
    }
  }
}

function build2fCompletion(main: Batch, detail: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  for (const c of daimaru2fCounters) build2fCosmeticsCounter(main, detail, atlas, c)
  for (const cap of daimaru2fCanopies) build2fOverheadCanopy(main, atlas, cap)
  build2fStarbucksTerrace(main, detail, atlas)

  // 2F Cosmetics Floor Guide monolith
  const gm = daimaru2fGuideMonolith
  const gmx = (gm.x0 + gm.x1) / 2
  const gmz = (gm.z0 + gm.z1) / 2
  main.block(gmx, DAIMARU_2F_Y + gm.height / 2, gmz, gm.x1 - gm.x0, gm.height, gm.z1 - gm.z0, 0x2c2520, pbr.darkCharcoalFrame)
  atlas.stamp('2f-guide-monolith', gmx, DAIMARU_2F_Y + 1.18, gm.z0 - 0.026, pi)
  atlas.stamp('2f-guide-monolith', gmx, DAIMARU_2F_Y + 1.18, gm.z1 + 0.026, 0)
}

// ----------------------------------------------------------------------------
// 6. FULL 3F (y = 12, 6.0 m Loft) — Flooring, Coffered Ceiling, Boutiques,
//    Fine Jewelry Salons, Tax-Free Lounge & Twin JR Bridge Portals
// ----------------------------------------------------------------------------

function build3fPromenadeInlays(main: Batch) {
  const pbr = oscRetailPbr()
  const dm = getDaimaruMats()
  const wells3f = daimaruLowEscalators.filter((e) => e.toY === 12).map((e) => escalatorWellBox(e, 0.12))

  // Signature dark espresso wood-grain/slate central promenade strip (#3e3630) contrasting
  // against pale champagne-limestone salon floor (3f_daimaru_star_jewelry_corridor_2026.jpg)
  const promenadeStrips: readonly Bounds2D[] = [
    // Main E-W luxury spine (z ∈ [86.0, 89.2], x ∈ [-51.6, 44.2])
    { x0: -51.6, x1: 44.2, z0: 86.0, z1: 89.2 },
    // East JR Bridge Vestibule spur (x ∈ [7.4, 10.6], z ∈ [57.2, 86.0])
    { x0: 7.4, x1: 10.6, z0: 57.2, z1: 86.0 },
    // West JR Bridge Vestibule spur (x ∈ [-16.6, -13.4], z ∈ [57.2, 86.0])
    { x0: -16.6, x1: -13.4, z0: 57.2, z1: 86.0 },
  ]
  const cleanStrips = subtractRects(promenadeStrips, wells3f)
  for (const r of cleanStrips) {
    main.block(
      (r.x0 + r.x1) / 2,
      DAIMARU_3F_Y + 0.008,
      (r.z0 + r.z1) / 2,
      r.x1 - r.x0,
      0.016,
      r.z1 - r.z0,
      0xffffff,
      dm.espressoPromenade,
    )
  }
  // Brushed-brass inlay borders flanking the main E-W espresso promenade (disjoint in Z!)
  for (const bz of [85.94, 89.26]) {
    main.block(-3.7, DAIMARU_3F_Y + 0.008, bz, 95.8, 0.016, 0.08, 0xd8b878, pbr.brushedBronze)
  }

  // PRADA signature pale mint & black checkered marble forecourt threshold (strictly disjoint from E-W strip!)
  for (const [z0, z1] of [
    [79.2, 85.82],
    [89.38, 96.4],
  ] as const) {
    main.block(-53.4, DAIMARU_3F_Y + 0.009, (z0 + z1) / 2, 3.0, 0.018, z1 - z0, 0xffffff, dm.pradaCheckMarble)
  }
}

function build3fCeilingAndLighting(main: Batch, detail: Batch) {
  const pbr = oscRetailPbr()
  const ceilH = DAIMARU_3F_CEIL_TOP_Y - DAIMARU_3F_CEIL_Y // 0.10 m slab: y ∈ [17.14, 17.24]
  const ceilMidY = (DAIMARU_3F_CEIL_Y + DAIMARU_3F_CEIL_TOP_Y) / 2
  // Phase 4: Exact 3F->6F escalator ceiling cutout boxes (East, South, West stacks)
  const daimaru3fMidEscalatorCeilingCuts: readonly Bounds2D[] = [
    { x0: 17.86, x1: 29.76, z0: 76.76, z1: 80.8 }, // East_3F_6F
    { x0: -15.14, x1: -3.63, z0: 98.86, z1: 102.98 }, // South_3F_6F
    { x0: -36.2, x1: -24.7, z0: 82.45, z1: 85.55 }, // West_3F_6F
  ]

  // Warm matte ivory high ceiling spanning all 4 envelopes minus the 3F->6F escalator wells
  const ceilTiles = subtractRects(DAIMARU_3F_ENVELOPES, daimaru3fMidEscalatorCeilingCuts)
  for (const r of ceilTiles) {
    main.block(
      (r.x0 + r.x1) / 2,
      ceilMidY,
      (r.z0 + r.z1) / 2,
      r.x1 - r.x0,
      ceilH,
      r.z1 - r.z0,
      0xf5efe4,
      pbr.matteWhiteCeiling,
    )
  }

  // Warm 3000K recessed architectural coffered ribs & linear cove troughs framing the central promenade
  const ribY = DAIMARU_3F_CEIL_Y - 0.075
  // Split north promenade rib (z ∈ [85.48, 85.72]) cleanly around West_3F_6F (x ∈ [-36.20, -24.70], z1=85.55)
  for (const [rx0, rx1] of [
    [-53.0, -36.2],
    [-24.7, 45.0],
  ] as const) {
    main.block((rx0 + rx1) / 2, ribY, 85.6, rx1 - rx0, 0.13, 0.24, 0xf2ebe0, pbr.champagneLimestone)
    main.block((rx0 + rx1) / 2, DAIMARU_3F_CEIL_Y - 0.025, 85.76, rx1 - rx0 - 0.2, 0.036, 0.06, 0xffebd0, glow)
  }
  main.block(-4.0, ribY, 89.6, 98.0, 0.13, 0.24, 0xf2ebe0, pbr.champagneLimestone)
  main.block(-4.0, DAIMARU_3F_CEIL_Y - 0.025, 89.44, 97.6, 0.036, 0.06, 0xffebd0, glow)
  // Cross coffer ribs across the 5.14 m salon hall (skipping future Phase 4 3F->6F escalator zones cleanly!)
  for (let x = -56; x <= 48; x += 8) {
    // North half coffer rib (z ∈ [75.2, 85.4])
    const inFutureEast = x >= 17 && x <= 31
    const inFutureWest = x >= -38 && x <= -24
    if (!inFutureEast && !inFutureWest) {
      detail.block(x, ribY, 80.3, 0.2, 0.13, 9.8, 0xefe7da, pbr.champagneLimestone)
    }
    // South half coffer rib (z ∈ [89.8, 102.6])
    const inFutureSouth = x >= -17 && x <= -2
    if (!inFutureSouth) {
      detail.block(x, ribY, 96.2, 0.2, 0.13, 12.2, 0xefe7da, pbr.champagneLimestone)
    }
  }

  // Pinpoint warm spotlights & luxury ceiling light bars across Main, South Wing & Twin Vestibules
  for (let x = -54; x <= 46; x += 6.25) {
    for (const lz of [87.6, 78.6, 94.8]) {
      if (lz === 78.6 && x > 17 && x < 31) continue
      detail.block(x, DAIMARU_3F_CEIL_Y - 0.02, lz, 0.26, 0.03, 0.26, 0xfff0d4, glow, 0, 0, 0, discGeo)
    }
  }
  // Vestibule linear coves guiding players from the JR 3F Bridge into Daimaru 3F
  for (const vx of [9.0, -15.0]) {
    main.block(vx, DAIMARU_3F_CEIL_Y - 0.03, 71.0, 0.28, 0.04, 24.0, 0xfff0d4, glow)
  }
  for (const [x0, x1] of [
    [14.0, 48.0],
    [-54.0, -19.0],
  ] as const) {
    main.block((x0 + x1) / 2, DAIMARU_3F_CEIL_Y - 0.03, 66.8, x1 - x0, 0.04, 0.26, 0xfff0d4, glow)
  }
  // South Expansion Wing warm gallery cove
  main.block(-14.6, DAIMARU_3F_CEIL_Y - 0.03, 103.6, 60.0, 0.04, 0.24, 0xfff0d4, glow)
  // Recessed slotted linear HVAC diffusers flanking the 3F luxury promenade (strictly below 17.14 -> 0 coplanar)
  for (let x = -50; x <= 42; x += 8) {
    for (const dz of [84.3, 91.0]) {
      if (dz === 84.3 && x > -38 && x < -23) continue
      detail.block(x, DAIMARU_3F_CEIL_Y - 0.022, dz, 3.2, 0.028, 0.14, 0x26282c, pbr.darkCharcoalFrame)
      detail.block(x, DAIMARU_3F_CEIL_Y - 0.042, dz, 3.28, 0.008, 0.18, 0xd8dce0, pbr.brushedAluminum)
    }
  }
}

function faceRot(dir: DaimaruFaceDir): number {
  if (dir === 'south') return 0
  if (dir === 'north') return pi
  if (dir === 'east') return halfPi
  return -halfPi
}

function register3fShopPanels(atlas: OscSignAtlas) {
  for (const s of daimaru3fShops) {
    if (s.theme === 'starJewelry' || s.theme === 'royalAsscher' || s.theme === 'taxFree') continue
    const wX = s.x1 - s.x0
    const wZ = s.z1 - s.z0
    const faces = s.secondaryFront ? [s.front, s.secondaryFront] : [s.front]
    for (const face of faces) {
      const span = face === 'north' || face === 'south' ? wX : wZ
      const signW = Math.max(2.6, Math.min(6.4, span - 0.8))
      const signH = 0.72
      const id = `3f-shop-${s.id}-${face}`
      if (atlas.hasPanel(id)) continue
      atlas.addPanel(
        id,
        signW,
        signH,
        (c, cw, ch) => {
          drawOscFascia(c, cw, ch, {
            title: s.name,
            sub: s.sub,
            bg: s.fasciaBg,
            fg: s.fasciaFg,
            subColor: s.fasciaSub,
            accent: s.accent,
          })
        },
        { texts: [s.name, s.jp] },
      )
    }
  }
}

function build3fLuxuryBoutique(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  s: Daimaru3fShopSpec,
) {
  const pbr = oscRetailPbr()
  const dm = getDaimaruMats()
  const cx = (s.x0 + s.x1) / 2
  const cz = (s.z0 + s.z1) / 2
  const w = s.x1 - s.x0
  const d = s.z1 - s.z0
  const h = s.height // ~4.82..4.92 m in 5.14 m loft
  const fasciaH = 0.72
  // Position brand fascia at comfortable corridor eye-line (y0 + 3.74) with monumental
  // stone/bronze architectural transom frieze continuing cleanly up to y0 + h
  const fasciaY = DAIMARU_3F_Y + 3.74
  const showH = 3.22

  const bodyMat =
    s.theme === 'miuMiu'
      ? dm.miuMiuPleat
      : s.theme === 'diesel'
        ? dm.dieselConcrete
        : s.theme === 'loewe'
          ? dm.terracottaStucco
          : s.theme === 'bottegaVeneta' || s.theme === 'coach' || s.theme === 'mcm'
            ? pbr.walnut
            : s.theme === 'prada' || s.theme === 'balenciaga' || s.theme === 'tasaki'
              ? pbr.darkCharcoalFrame
              : s.theme === 'gucci' || s.theme === 'burberry'
                ? pbr.travertine
                : pbr.champagneLimestone

  const bodyTint =
    s.theme === 'swarovski' || s.theme === 'ponteVecchio' || s.theme === 'agete'
      ? 0xf7f3eb
      : 0xffffff

  // Recessed interior architectural core (inset 0.08 m so portal frames stay cleanly disjoint!)
  main.block(cx, DAIMARU_3F_Y + h / 2, cz, Math.max(0.3, w - 0.1), h, Math.max(0.3, d - 0.1), bodyTint, bodyMat)
  // Crown cornice band at top of boutique volume
  main.block(cx, DAIMARU_3F_Y + h + 0.04, cz, w - 0.02, 0.08, d - 0.02, 0xffffff, pbr.brushedBronze)

  const faces = s.secondaryFront ? [s.front, s.secondaryFront] : [s.front]
  for (const face of faces) {
    const rotY = faceRot(face)
    const isZ = face === 'north' || face === 'south'
    const span = isZ ? w : d
    const outX = face === 'east' ? s.x1 : face === 'west' ? s.x0 : cx
    const outZ = face === 'south' ? s.z1 : face === 'north' ? s.z0 : cz
    const nx = face === 'east' ? 1 : face === 'west' ? -1 : 0
    const nz = face === 'south' ? 1 : face === 'north' ? -1 : 0

    const headerMat =
      s.theme === 'prada' || s.theme === 'balenciaga' || s.theme === 'tasaki'
        ? pbr.darkCharcoalFrame
        : s.theme === 'diesel'
          ? dm.dieselConcrete
          : s.theme === 'gucci' || s.theme === 'bottegaVeneta' || s.theme === 'burberry'
            ? pbr.travertine
            : pbr.champagneLimestone
    const trimMat =
      s.theme === 'prada' || s.theme === 'balenciaga' || s.theme === 'swarovski'
        ? pbr.brushedAluminum
        : pbr.brushedBronze
    const showWallMat =
      s.theme === 'prada' || s.theme === 'balenciaga' || s.theme === 'tasaki'
        ? pbr.darkCharcoalFrame
        : s.theme === 'miuMiu'
          ? dm.miuMiuPleat
          : s.theme === 'loewe'
            ? dm.terracottaStucco
            : s.theme === 'diesel'
              ? dm.dieselConcrete
              : s.theme === 'bottegaVeneta' || s.theme === 'coach' || s.theme === 'mcm'
                ? pbr.walnut
                : s.theme === 'gucci' || s.theme === 'burberry'
                  ? pbr.travertine
                  : pbr.champagneLimestone
    const showWallTint =
      s.theme === 'prada' || s.theme === 'balenciaga' || s.theme === 'tasaki'
        ? 0x363940
        : s.theme === 'swarovski' || s.theme === 'ponteVecchio' || s.theme === 'agete'
          ? 0xece3d5
          : s.theme === 'gucci' || s.theme === 'burberry'
            ? 0xe8dcc8
            : 0xffffff

    // Full-span architectural header band (y ∈ [15.31, 16.17]) + recessed warm cove light underneath
    main.block(
      outX - nx * 0.04,
      fasciaY,
      outZ - nz * 0.04,
      isZ ? span - 0.02 : 0.1,
      fasciaH + 0.14,
      isZ ? 0.1 : span - 0.02,
      0xffffff,
      headerMat,
    )
    // Upper monumental stone/bronze architectural transom above fascia (y ∈ [16.22, y0 + h])
    const upperBottom = fasciaY + fasciaH / 2 + 0.12
    const upperH = Math.max(0.24, DAIMARU_3F_Y + h - upperBottom - 0.04)
    main.block(
      outX - nx * 0.03,
      fasciaY + fasciaH / 2 + 0.09,
      outZ - nz * 0.03,
      isZ ? span - 0.04 : 0.12,
      0.045,
      isZ ? 0.12 : span - 0.04,
      0xffffff,
      trimMat,
    )
    main.block(
      outX - nx * 0.04,
      upperBottom + upperH / 2,
      outZ - nz * 0.04,
      isZ ? span - 0.06 : 0.09,
      upperH,
      isZ ? 0.09 : span - 0.06,
      bodyTint,
      headerMat,
    )
    // Warm cove strip directly under fascia band
    main.block(
      outX - nx * 0.01,
      fasciaY - fasciaH / 2 - 0.085,
      outZ - nz * 0.01,
      isZ ? span - 0.36 : 0.04,
      0.032,
      isZ ? 0.04 : span - 0.36,
      0xfff0d4,
      glow,
    )
    // Stamp dual evenly spaced logos on wide flagships (span >= 18 m: PRADA, GUCCI, MIU MIU)
    const signOffsets = span >= 18 ? [-span * 0.24, span * 0.24] : [0]
    for (const off of signOffsets) {
      const sx = isZ ? outX + off : outX + nx * 0.036
      const sz = isZ ? outZ + nz * 0.036 : outZ + off
      atlas.stamp(`3f-shop-${s.id}-${face}`, sx, fasciaY, sz, rotY)
    }

    // Illuminated grand showcase vitrines + flanking architectural portal piers
    const bayCount = Math.max(1, Math.min(4, Math.floor(span / 4.4)))
    const bayW = (span - 0.32) / bayCount
    const winH = Math.max(2.2, showH - 0.22)
    const winMidY = DAIMARU_3F_Y + 0.16 + winH / 2
    const displayTones =
      s.theme === 'gucci'
        ? [0x224a34, 0x8e2428, 0xd2b076]
        : s.theme === 'prada'
          ? [0x1c1e22, 0xc2d8cc, 0xd8d8d6]
          : s.theme === 'miuMiu'
            ? [0xd8b8c4, 0xb6cde0, 0xf2e4cc]
            : s.theme === 'diesel'
              ? [0xc41a24, 0x26282c, 0xd4d0c8]
              : [0xc8a472, 0x3b322b, 0xe8dfd0]

    for (let i = 0; i <= bayCount; i++) {
      const po = -span / 2 + 0.16 + i * bayW
      const px = isZ ? cx + po : outX - nx * 0.02
      const pz = isZ ? outZ - nz * 0.02 : cz + po
      main.block(
        px,
        DAIMARU_3F_Y + (showH + 0.06) / 2,
        pz,
        isZ ? 0.26 : 0.14,
        showH + 0.06,
        isZ ? 0.14 : 0.26,
        0xffffff,
        trimMat,
      )
    }

    for (let i = 0; i < bayCount; i++) {
      const bo = -span / 2 + 0.16 + (i + 0.5) * bayW
      const bx = isZ ? cx + bo : outX - nx * 0.04
      const bz = isZ ? outZ - nz * 0.04 : cz + bo
      const vw = Math.max(1.2, bayW - 0.36)

      // Shaded architectural showroom backdrop (NO blown-out white glow wall!) + slim warm top/bottom coves
      main.block(
        bx - nx * 0.036,
        winMidY,
        bz - nz * 0.036,
        isZ ? vw : 0.036,
        winH,
        isZ ? 0.036 : vw,
        showWallTint,
        showWallMat,
      )
      // Slim warm architectural cove strips at top & bottom of showcase bay
      detail.block(
        bx - nx * 0.008,
        winMidY + winH / 2 - 0.04,
        bz - nz * 0.008,
        isZ ? vw - 0.18 : 0.02,
        0.036,
        isZ ? 0.02 : vw - 0.18,
        0xffefd0,
        glow,
      )
      detail.block(
        bx - nx * 0.008,
        DAIMARU_3F_Y + 0.22,
        bz - nz * 0.008,
        isZ ? vw - 0.18 : 0.02,
        0.028,
        isZ ? 0.02 : vw - 0.18,
        0xffe7be,
        glow,
      )
      main.block(
        bx + nx * 0.034,
        winMidY,
        bz + nz * 0.034,
        isZ ? vw : 0.024,
        winH,
        isZ ? 0.024 : vw,
        0xbad4de,
        pbr.clearGlass,
      )

      // Curated luxury plinth, floating boutique display shelves & handbag/garment accents
      const pedestalY = DAIMARU_3F_Y + 0.56
      detail.block(
        bx + nx * 0.004,
        pedestalY,
        bz + nz * 0.004,
        isZ ? vw - 0.36 : 0.04,
        0.54,
        isZ ? 0.04 : vw - 0.36,
        0xf2ebe0,
        pbr.champagneLimestone,
      )
      // Upper floating brass/oak boutique display shelf inside showcase
      const shelfY = DAIMARU_3F_Y + 1.98
      detail.block(
        bx + nx * 0.004,
        shelfY,
        bz + nz * 0.004,
        isZ ? vw - 0.52 : 0.04,
        0.055,
        isZ ? 0.04 : vw - 0.52,
        0xffffff,
        trimMat,
      )
      const props = Math.min(3, Math.max(2, Math.floor(vw / 1.1)))
      for (let k = 0; k < props; k++) {
        const io = ((k + 0.5) / props - 0.5) * (vw - 0.72)
        const ix = isZ ? bx + io : bx + nx * 0.006
        const iz = isZ ? bz + nz * 0.006 : bz + io
        const tone = displayTones[(i + k) % displayTones.length]
        // Lower plinth luxury handbag / sculptural accent
        detail.block(
          ix,
          pedestalY + 0.52,
          iz,
          isZ ? 0.34 : 0.04,
          0.44,
          isZ ? 0.04 : 0.34,
          tone,
          steel,
        )
        // Upper shelf framed leather bag / accessory piece
        detail.block(
          ix,
          shelfY + 0.24,
          iz,
          isZ ? 0.26 : 0.036,
          0.34,
          isZ ? 0.036 : 0.26,
          displayTones[(i + k + 1) % displayTones.length],
          steel,
        )
      }
    }
  }
}

function build3fHeroSalonsAndTaxFree(main: Batch, detail: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const dm = getDaimaruMats()
  const y0 = DAIMARU_3F_Y

  // ------------------------------------------------------------------
  // 1. STAR JEWELRY Hero Walk-In Salon (3f_daimaru_star_jewelry_corridor_2026.jpg)
  //    Back wall: x ∈ [42.4, 44.0], z ∈ [75.8, 84.8]; Vitrines at x ∈ [34.4, 38.8]
  // ------------------------------------------------------------------
  {
    // Lavender-mauve textured back wall facing west into salon + champagne-limestone east gallery back
    main.block(43.2, y0 + 2.46, 80.3, 1.54, 4.92, 8.94, 0xffffff, dm.starJewelryLavender)
    // East rear gallery dressing so walking down East Corridor (x = 44..51) looks refined
    main.block(43.99, y0 + 2.46, 80.3, 0.06, 4.86, 8.86, 0xf2ebe0, pbr.champagneLimestone)
    for (const nz of [77.6, 80.3, 83.0]) {
      // Shaded architectural jewelry shadow-box niches on west lavender feature wall (top LED bar + busts)
      main.block(42.4, y0 + 2.1, nz, 0.08, 1.18, 1.64, 0x2b2d30, pbr.darkCharcoalFrame)
      main.block(42.34, y0 + 2.1, nz, 0.03, 1.04, 1.48, 0xeae1d2, pbr.champagneLimestone)
      detail.block(42.31, y0 + 2.58, nz, 0.02, 0.032, 1.38, 0xfff0d4, glow)
      for (const dz of [-0.4, 0, 0.4]) {
        detail.block(42.31, y0 + 1.88, nz + dz, 0.024, 0.28, 0.16, 0x2b2832, steel)
      }
      // Rear east corridor display frames (shaded champagne niche + top accent strip)
      main.block(44.04, y0 + 2.1, nz, 0.04, 1.18, 1.64, 0xffffff, pbr.brushedBronze)
      main.block(44.07, y0 + 2.1, nz, 0.02, 1.02, 1.46, 0xeae0cf, pbr.champagneLimestone)
      detail.block(44.09, y0 + 2.57, nz, 0.016, 0.032, 1.36, 0xfff0d4, glow)
    }
    atlas.stamp('3f-sj-wall-logo', 42.38, y0 + 3.45, 80.3, -halfPi)

    // Matte charcoal-black bridge fascia spanning the open salon front (west x = 33.4 & south z = 85.0)
    // Supported cleanly on the back wall & slender charcoal corner piers (clear of vitrines & aisles!)
    const bridgeY = y0 + 3.92
    main.block(33.5, bridgeY, 80.3, 0.24, 0.84, 9.2, 0x2b2d30, pbr.darkCharcoalFrame)
    main.block(38.6, bridgeY, 84.9, 10.2, 0.84, 0.24, 0x2b2d30, pbr.darkCharcoalFrame)
    main.block(38.6, bridgeY, 75.7, 10.2, 0.84, 0.24, 0x2b2d30, pbr.darkCharcoalFrame)
    // Hanger rods connecting bridge fascia cleanly up to 3F ceiling (y = 17.14)
    const rodH = DAIMARU_3F_CEIL_Y - (bridgeY + 0.42)
    for (const [rx, rz] of [
      [33.5, 76.0],
      [33.5, 84.6],
      [38.6, 84.9],
      [38.6, 75.7],
    ] as const) {
      main.block(rx, bridgeY + 0.42 + rodH / 2, rz, 0.048, rodH, 0.048, 0x2b2d30, pbr.darkCharcoalFrame)
    }
    // Crisp white backlit STAR JEWELRY lettering on both west & south charcoal bridge faces!
    atlas.stamp('3f-sj-bridge', 33.354, bridgeY, 80.3, -halfPi)
    atlas.stamp('3f-sj-bridge', 38.6, bridgeY, 85.046, 0)
  }

  // ------------------------------------------------------------------
  // 2. ROYAL ASSCHER SALON Hero Boutique (3f_daimaru_royal_asscher_salon_202611.webp)
  //    Back wall: x ∈ [6.2, 14.8], z ∈ [98.2, 99.8]; Vitrines at z ∈ [93.2, 94.8]
  // ------------------------------------------------------------------
  {
    const cx = 10.5
    // Core back volume
    main.block(cx, y0 + 2.46, 99.0, 8.54, 4.92, 1.54, 0xf3ece0, pbr.champagneLimestone)
    // Lower crisp white panelled wainscot on north salon face (y ∈ [12.0, 13.0])
    main.block(cx, y0 + 0.5, 98.18, 7.6, 1.0, 0.06, 0xf7f4ee, pbr.matteWhiteCeiling)
    // Signature deep royal-navy glossy backlit feature panel (y ∈ [13.02, 15.14])
    main.block(cx, y0 + 2.08, 98.18, 6.2, 2.08, 0.08, 0xffffff, dm.royalAsscherNavy)
    atlas.stamp('3f-ra-backwall', cx, y0 + 2.08, 98.114, pi)
    // Flanking warm vertical fluted walnut/oak feature panels (matching photo!)
    for (const [x0, x1] of [
      [6.35, 7.35],
      [13.65, 14.65],
    ] as const) {
      main.block((x0 + x1) / 2, y0 + 2.9, 98.19, x1 - x0, 3.7, 0.06, 0x6c4c32, pbr.walnut)
      for (let fx = x0 + 0.08; fx < x1; fx += 0.14) {
        detail.block(fx, y0 + 2.9, 98.14, 0.045, 3.64, 0.036, 0x866141, pbr.warmOak)
      }
    }
    // Overhead warm champagne coffered canopy above Royal Asscher salon
    main.block(cx, y0 + 4.34, 95.8, 8.6, 0.18, 5.2, 0xefe7da, pbr.champagneLimestone)
    main.block(cx, y0 + 4.22, 95.8, 7.8, 0.03, 4.4, 0xfff0d4, glow)
    const canopyRodH = DAIMARU_3F_CEIL_Y - (y0 + 4.43)
    for (const rx of [6.6, 14.4]) {
      for (const rz of [93.6, 98.0]) {
        main.block(rx, y0 + 4.43 + canopyRodH / 2, rz, 0.044, canopyRodH, 0.044, 0xffffff, pbr.brushedBronze)
      }
    }
    // South rear wall facing South Expansion Promenade dressed with shaded bronze vitrine frames
    main.block(cx, y0 + 2.46, 99.8, 8.5, 4.86, 0.06, 0xf2ebe0, pbr.champagneLimestone)
    for (const vx of [8.2, 12.8]) {
      main.block(vx, y0 + 2.1, 99.85, 2.2, 1.35, 0.04, 0xffffff, pbr.brushedBronze)
      main.block(vx, y0 + 2.1, 99.88, 2.02, 1.18, 0.02, 0x162238, dm.royalAsscherNavy)
      detail.block(vx, y0 + 2.65, 99.9, 1.88, 0.032, 0.016, 0xfff0d4, glow)
    }
  }

  // ------------------------------------------------------------------
  // 3. TAX-FREE / 免税カウンター (East Wing beside East Bank #7–10!)
  //    x ∈ [39.6, 51.1], z ∈ [99.6, 103.1]
  // ------------------------------------------------------------------
  {
    const cx = 45.35
    // Rear service wall (z ∈ [102.3, 103.1])
    main.block(cx, y0 + 2.43, 102.7, 11.4, 4.86, 0.78, 0xf4eee4, pbr.champagneLimestone)
    // Bright champagne-limestone service reception counter (z ∈ [99.6, 100.6], grounded at y = 12.0!)
    main.block(cx, y0 + 0.08, 100.1, 11.2, 0.16, 0.88, 0x2c2824, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.56, 100.1, 11.34, 0.8, 0.96, 0xf5efe6, pbr.champagneLimestone)
    main.block(cx, y0 + 0.995, 100.1, 11.44, 0.07, 1.04, 0xffffff, pbr.travertine)
    main.block(cx, y0 + 0.94, 99.62, 11.1, 0.026, 0.03, 0xfff3d8, glow)
    // End return walls enclosing behind-counter staff zone
    for (const ex of [39.75, 50.95]) {
      main.block(ex, y0 + 0.54, 101.4, 0.28, 1.08, 1.8, 0xf4eee4, pbr.champagneLimestone)
    }
    // Three customer service stations with frosted dividers & desktop refund terminals
    for (const sx of [41.8, 45.35, 48.9]) {
      detail.block(sx, y0 + 1.24, 100.15, 0.46, 0.34, 0.06, 0x26292e, pbr.darkCharcoalFrame)
      detail.block(sx, y0 + 1.24, 100.11, 0.38, 0.26, 0.012, 0xd8f0ff, glow)
    }
    for (const dx of [43.55, 47.15]) {
      detail.block(dx, y0 + 1.28, 100.1, 0.036, 0.5, 0.72, 0xdce8f0, pbr.frostedGlass)
    }
    // Crisp dark-charcoal overhead Tax-Free fascia header (y = 15.65, rods up to 3F ceiling!)
    main.block(cx, y0 + 3.65, 99.85, 11.36, 0.88, 0.26, 0x25282d, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 3.19, 99.85, 10.9, 0.03, 0.14, 0xfff4dc, glow)
    const tfRodH = DAIMARU_3F_CEIL_Y - (y0 + 4.09)
    for (const rx of [40.2, 45.35, 50.5]) {
      main.block(rx, y0 + 4.09 + tfRodH / 2, 99.85, 0.048, tfRodH, 0.048, 0xffffff, pbr.brushedBronze)
    }
    atlas.stamp('3f-taxfree-header', cx, y0 + 3.65, 99.694, pi)
  }
}

function build3fFixture(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  f: Daimaru3fFixtureSpec,
) {
  const pbr = oscRetailPbr()
  const dm = getDaimaruMats()
  const y0 = DAIMARU_3F_Y
  const cx = (f.x0 + f.x1) / 2
  const cz = (f.z0 + f.z1) / 2
  const w = f.x1 - f.x0
  const d = f.z1 - f.z0

  if (f.kind === 'starJewelryVitrine') {
    // Faceted dark-bronze veined marble vitrine w/ warm 3000K LED toe-kick cove (photo match!)
    main.block(cx, y0 + 0.06, cz, w - 0.18, 0.12, d - 0.18, 0x26201a, pbr.darkCharcoalFrame)
    // Glowing 3000K toe-kick cove light around all 4 plinth edges
    main.block(cx, y0 + 0.055, f.z0 + 0.08, w - 0.14, 0.035, 0.025, 0xffdfa0, glow)
    main.block(cx, y0 + 0.055, f.z1 - 0.08, w - 0.14, 0.035, 0.025, 0xffdfa0, glow)
    main.block(f.x0 + 0.08, y0 + 0.055, cz, 0.025, 0.035, d - 0.14, 0xffdfa0, glow)
    main.block(f.x1 - 0.08, y0 + 0.055, cz, 0.025, 0.035, d - 0.14, 0xffdfa0, glow)
    // Veined dark-bronze marble counter body
    main.block(cx, y0 + 0.5, cz, w - 0.02, 0.76, d - 0.02, 0xffffff, dm.veinedBronzeMarble)
    main.block(cx, y0 + 0.905, cz, w + 0.02, 0.05, d + 0.02, 0xe8d5b2, pbr.brushedBronze)
    // Clear crystal jewelry hood + white velvet ring trays & glowing micro-spots
    main.block(cx, y0 + 1.09, cz, w - 0.08, 0.3, d - 0.08, 0xc8e2ea, pbr.clearGlass)
    for (let i = 0; i < 4; i++) {
      const tx = f.x0 + 0.56 + i * ((w - 1.12) / 3)
      detail.block(tx, y0 + 0.96, cz, 0.48, 0.05, 0.72, 0xf8f5ef, pbr.matteWhiteCeiling)
      detail.block(tx, y0 + 1.02, cz, 0.16, 0.07, 0.16, 0xfff3d4, glow)
    }
  } else if (f.kind === 'royalAsscherVitrine') {
    // Champagne-gold framed jewelry vitrine w/ deep-navy velvet busts (photo match!)
    main.block(cx, y0 + 0.06, cz, w - 0.14, 0.12, d - 0.14, 0x302820, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.055, f.z0 + 0.06, w - 0.12, 0.032, 0.024, 0xffdfa0, glow)
    main.block(cx, y0 + 0.5, cz, w - 0.02, 0.76, d - 0.02, 0xd8c39c, pbr.champagneLimestone)
    main.block(cx, y0 + 0.905, cz, w + 0.02, 0.05, d + 0.02, 0xd6b576, pbr.brushedBronze)
    main.block(cx, y0 + 1.09, cz, w - 0.08, 0.3, d - 0.08, 0xc8e2ea, pbr.clearGlass)
    for (let i = 0; i < 3; i++) {
      const tx = f.x0 + 0.52 + i * ((w - 1.04) / 2)
      detail.block(tx, y0 + 0.97, cz, 0.54, 0.07, 0.68, 0x162238, dm.royalAsscherNavy)
      detail.block(tx, y0 + 1.06, cz, 0.12, 0.12, 0.1, 0xfff8e6, glow)
    }
  } else if (f.kind === 'taxFreeKiosk') {
    // Illuminated self-serve Tax Refund Kiosk grounded cleanly at y = 12.00
    main.block(cx, y0 + 0.04, cz, w, 0.08, d, 0x26292e, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 1.04, cz, w - 0.12, 1.92, d - 0.06, 0xf2ece2, pbr.champagneLimestone)
    main.block(cx - w / 2 + 0.06, y0 + 1.96, cz, 0.08, 0.12, d - 0.04, 0x125ba8, glow)
    atlas.stamp('3f-tf-kiosk-ui', f.x0 + 0.034, y0 + 1.24, cz, -halfPi)
  } else if (f.kind === 'loungeBench') {
    // Grounded oak & warm taupe leather waiting bench (4 sturdy legs resting at y = 12.00!)
    for (const lx of [f.x0 + 0.24, f.x1 - 0.24]) {
      for (const lz of [f.z0 + 0.16, f.z1 - 0.16]) {
        main.block(lx, y0 + 0.2, lz, 0.08, 0.4, 0.08, 0x5c3e2b, pbr.walnut)
      }
    }
    main.block(cx, y0 + 0.43, cz, w - 0.04, 0.06, d - 0.04, 0x6b4b34, pbr.walnut)
    main.block(cx, y0 + 0.52, cz, w - 0.08, 0.12, d - 0.08, 0xcabaa4, pbr.champagneLimestone)
    // Centered low upholstered backrest
    main.block(cx, y0 + 0.68, cz, w - 0.4, 0.2, 0.16, 0xb8a58e, pbr.travertine)
  } else if (f.kind === 'courtPlanterBench') {
    // Sculptural champagne-limestone court bench w/ integrated center botanical urn
    main.block(cx, y0 + 0.22, cz, w, 0.44, d, 0xede5d8, pbr.champagneLimestone)
    main.block(cx, y0 + 0.465, cz, w + 0.04, 0.05, d + 0.04, 0xc8a468, pbr.brushedBronze)
    // Center bronze planter plinth & sculptural olive/fiddleleaf foliage cluster
    main.block(cx, y0 + 0.72, cz, 1.05, 0.46, 0.95, 0x4a3c32, pbr.darkCharcoalFrame)
    detail.block(cx, y0 + 1.15, cz, 0.1, 0.46, 0.1, 0x5c402c, pbr.walnut, 0, 0, 0, cylGeo)
    for (const [dx, dy, dz, r] of [
      [0, 1.48, 0, 0.58],
      [-0.28, 1.32, 0.16, 0.42],
      [0.26, 1.36, -0.14, 0.44],
    ] as const) {
      detail.block(cx + dx, y0 + dy, cz + dz, r, r * 0.85, r, 0x3b5c3a, steel, 0, 0, 0, orbGeo)
    }
  } else if (f.kind === 'guideMonolith') {
    main.block(cx, y0 + f.height / 2, cz, w, f.height, d, 0x2c2520, pbr.darkCharcoalFrame)
    if (f.front === 'west') {
      atlas.stamp('3f-guide-monolith', f.x0 - 0.026, y0 + 1.2, cz, -halfPi)
    } else {
      atlas.stamp('3f-guide-monolith', cx, y0 + 1.2, f.z0 - 0.026, pi)
      atlas.stamp('3f-guide-monolith', cx, y0 + 1.2, f.z1 + 0.026, 0)
    }
  } else if (f.kind === 'column') {
    main.block(cx, y0 + 0.14, cz, w + 0.04, 0.28, d + 0.04, 0x3c342e, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 2.58, cz, w, 4.6, d, 0xefe7da, pbr.travertine)
    main.block(cx, y0 + 5.0, cz, w + 0.08, 0.24, d + 0.08, 0xffffff, pbr.brushedBronze)
    main.block(cx, y0 + 4.86, cz, w + 0.06, 0.036, d + 0.06, 0xfff0d0, glow)
  } else if (f.kind === 'portalJamb') {
    main.block(cx, y0 + 2.56, cz, w, 5.12, d, 0xffffff, pbr.brushedBronze)
  } else if (f.kind === 'perimeterWall') {
    // Disjoint baseboard + travertine lining + bronze top molding stopping strictly at y = 17.12
    main.block(cx, y0 + 0.1, cz, w, 0.2, d, 0x3a322c, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 2.6, cz, w, 4.78, d, 0xf2ebe0, pbr.champagneLimestone)
    main.block(cx, y0 + 5.05, cz, w, 0.12, d, 0xffffff, pbr.brushedBronze)
  } else if (f.kind === 'windowSill') {
    // South Expansion Wing panoramic window wall (low 0.68 m sill + slim bronze mullions + clear glass!)
    main.block(cx, y0 + 0.34, cz, w, 0.68, d, 0xefe7da, pbr.champagneLimestone)
    main.block(cx, y0 + 0.71, cz, w, 0.06, d + 0.04, 0xffffff, pbr.brushedBronze)
    main.block(cx, y0 + 2.9, cz, w, 4.3, 0.04, 0xb8d4de, pbr.clearGlass)
    main.block(cx, y0 + 5.06, cz, w, 0.12, d, 0xffffff, pbr.brushedBronze)
    for (let mx = f.x0 + 1.2; mx < f.x1 - 0.6; mx += 3.2) {
      detail.block(mx, y0 + 2.9, cz, 0.09, 4.32, 0.14, 0x423830, pbr.darkCharcoalFrame)
    }
  }
}

function build3fBridgePortals(main: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const y0 = DAIMARU_3F_Y
  for (const p of daimaru3fPortals) {
    const cz = (p.z0 + p.z1) / 2
    const spanZ = p.z1 - p.z0
    // Monumental champagne-bronze portal transom header (y ∈ [15.45, 16.55] -> 3.45 m clear walk-through!)
    main.block(p.x, y0 + 4.0, cz, 0.34, 1.06, spanZ + 0.04, 0x2d2520, pbr.darkCharcoalFrame)
    main.block(p.x, y0 + 3.45, cz, 0.38, 0.06, spanZ + 0.08, 0xffffff, pbr.brushedBronze)
    main.block(p.x, y0 + 4.55, cz, 0.38, 0.06, spanZ + 0.08, 0xffffff, pbr.brushedBronze)
    main.block(p.x, y0 + 3.4, cz, 0.14, 0.03, spanZ - 0.56, 0xfff0d4, glow)
    // Upper transom infill sealing up to 3F ceiling (y = 17.12)
    main.block(p.x, y0 + 4.85, cz, 0.24, 0.52, spanZ - 0.08, 0xf2ebe0, pbr.champagneLimestone)
    // Outward face greets players on JR 3F North-South Bridge; inward face directs back to JR Bridge!
    const outRot = p.outwardNormalX < 0 ? -halfPi : halfPi
    const inRot = p.outwardNormalX < 0 ? halfPi : -halfPi
    atlas.stamp('3f-portal-welcome', p.x + p.outwardNormalX * 0.196, y0 + 4.0, cz, outRot)
    atlas.stamp('3f-portal-jr', p.x - p.outwardNormalX * 0.196, y0 + 4.0, cz, inRot)
  }
}

// ----------------------------------------------------------------------------
// 7. Public Scene Builder Entrypoint
// ----------------------------------------------------------------------------

export function daimaruLowArt(scene: T.Scene): (p: Pos) => void {
  const updaters: ((p: Pos) => void)[] = []

  // Exactly 3 packed OscSignAtlas sheets (<= 4 budget; each <= 2048 x 1600, FrontSide, 1 draw call/floor)
  const atlas1f = new OscSignAtlas({
    name: 'Daimaru Umeda 1F Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    theme: 'daimaru',
  })
  const atlas2f = new OscSignAtlas({
    name: 'Daimaru Umeda 2F Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    theme: 'daimaru',
  })
  const atlas3f = new OscSignAtlas({
    name: 'Daimaru Umeda 3F Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 160,
    theme: 'daimaru',
  })

  // --- Register 1F Atlas Panels ---
  atlas1f
    .addPanel('1f-rolex-lintel', 6.4, 0.64, drawRolexLintel, { texts: ['ROLEX', 'ロレックス'] })
    .addPanel('1f-rolex-aquawave', 4.16, 2.04, drawRolexAquaWave, { texts: ['ROLEX'] })
    .addPanel('1f-omega-lintel', 5.2, 0.62, drawOmegaLintel, { texts: ['OMEGA', 'オメガ'] })
    .addPanel('1f-info-blade', 3.72, 0.5, drawDaimaruInfoBlade, {
      texts: ['ご案内所', 'INFORMATION', 'AED'],
    })
    .addPanel(
      '1f-aed-sign',
      0.56,
      0.56,
      (c, w, h) => {
        c.fillStyle = '#c81e28'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#ffffff'
        c.fillRect(w * 0.08, h * 0.08, w * 0.84, h * 0.84)
        label(c, 'AED', w * 0.5, h * 0.44, h * 0.34, '#c81e28', 840, 'center', w * 0.72)
        label(c, '自動体外式除細動器', w * 0.5, h * 0.74, h * 0.09, '#2b2420', 640, 'center', w * 0.76)
      },
      { texts: ['AED'] },
    )
    .addPanel(
      '1f-guide-monolith',
      1.04,
      1.56,
      (c, w, h) =>
        drawFloorGuideMonolith(c, w, h, '1F', '婦人洋品・時計・案内所', 'ACCESSORIES · WATCHES · INFO', [
          'ROLEX / ロレックス (東)',
          '婦人洋品・ハンドバッグ (東)',
          'かさ・パラソル・ハンカチ (南東)',
          'ご案内所 ・ AED (中央東)',
          'OMEGA / Cartier (西)',
          '2F 化粧品 / 3F ブティック・免税',
        ]),
      { texts: ['DAIMARU UMEDA', '1F', 'FLOOR GUIDE', 'ROLEX', 'OMEGA'] },
    )
    .addPanel(
      '1f-accessories-blade',
      4.28,
      0.42,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: '婦人洋品 ・ ハンドバッグ',
          sub: 'LADIES’ ACCESSORIES · EVENT SPACE',
          bg: '#2c2520',
          fg: '#fffaf0',
          subColor: '#dfc896',
          accent: '#d6b87c',
        }),
      { texts: ['婦人洋品', 'ACCESSORIES'] },
    )
    .addPanel(
      '1f-umbrella-blade',
      3.28,
      0.42,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'かさ ・ パラソル ・ ハンカチ',
          sub: 'PARASOLS · SILK SCARVES · REGISTER',
          bg: '#2c2520',
          fg: '#fffaf0',
          subColor: '#dfc896',
          accent: '#d6b87c',
        }),
      { texts: ['かさ', 'PARASOLS'] },
    )

  // --- Register 2F Atlas Panels ---
  for (const counter of daimaru2fCounters) {
    const w = counter.x1 - counter.x0 - 0.24
    const dark = counter.theme === 'blackGloss'
    atlas2f.addPanel(
      `2f-counter-${counter.id}`,
      w,
      0.4,
      (c, cw, ch) =>
        drawOscFascia(c, cw, ch, {
          title: counter.brand,
          sub: counter.sub,
          bg: dark ? '#16171a' : '#f3eee5',
          fg: dark ? '#ffffff' : '#26201b',
          subColor: dark ? '#d2d4d8' : '#786858',
          accent: counter.accent,
        }),
      { texts: [counter.brand, counter.jp] },
    )
  }
  for (const cap of daimaru2fCanopies) {
    const dark = cap.theme === 'blackGloss'
    atlas2f.addPanel(
      `2f-canopy-${cap.id}`,
      cap.w - 0.16,
      0.38,
      (c, cw, ch) =>
        drawOscFascia(c, cw, ch, {
          title: cap.brand,
          sub: cap.sub,
          bg: dark ? '#16171a' : '#f3eee5',
          fg: dark ? '#ffffff' : '#26201b',
          subColor: dark ? '#cfd2d8' : '#766656',
          accent: cap.accent,
        }),
      { texts: [cap.brand] },
    )
  }
  atlas2f
    .addPanel(
      '2f-sbux-portal',
      4.9,
      0.56,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'STARBUCKS COFFEE',
          bg: '#aeb4ba',
          fg: '#ffffff',
          accent: '#00704a',
        }),
      { texts: ['STARBUCKS COFFEE'] },
    )
    .addPanel('2f-sbux-siren', 0.96, 0.96, drawStarbucksSiren, { texts: ['STARBUCKS'] })
    .addPanel(
      '2f-sbux-menu',
      0.46,
      0.32,
      (c, w, h) => {
        c.fillStyle = '#1b1d20'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#00704a'
        c.fillRect(0, 0, w, h * 0.22)
        label(c, 'STARBUCKS', w * 0.5, h * 0.12, h * 0.14, '#ffffff', 780, 'center', w * 0.88)
        label(c, 'SEASONAL ESPRESSO', w * 0.5, h * 0.48, h * 0.14, '#f6efe4', 660, 'center', w * 0.88)
        label(c, 'OPEN 07:00 - 22:00', w * 0.5, h * 0.78, h * 0.12, '#cbd4d0', 540, 'center', w * 0.88)
      },
      { texts: ['STARBUCKS'] },
    )
    .addPanel(
      '2f-sbux-chalk',
      0.44,
      0.62,
      (c, w, h) => {
        c.fillStyle = '#24272b'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#d4c8b4'
        c.lineWidth = 3
        c.strokeRect(8, 8, w - 16, h - 16)
        const mw = w * 0.74
        label(c, 'TODAY’S COFFEE', w * 0.5, h * 0.22, h * 0.08, '#f4d99e', 740, 'center', mw)
        label(c, 'CAFFE LATTE', w * 0.5, h * 0.44, h * 0.072, '#ffffff', 640, 'center', mw)
        label(c, 'MATCHA CREAM', w * 0.5, h * 0.62, h * 0.072, '#c8e4ce', 640, 'center', mw)
        label(c, 'TERRACE SEATS', w * 0.5, h * 0.81, h * 0.064, '#e2d8c8', 580, 'center', mw)
      },
      { texts: ['COFFEE'] },
    )
    .addPanel(
      '2f-guide-monolith',
      0.74,
      1.48,
      (c, w, h) =>
        drawFloorGuideMonolith(c, w, h, '2F', '化粧品フロア・カフェ', 'COSMETICS GRAND HALL · CAFE', [
          'CHANEL / Dior / NARS',
          'YSL BEAUTY / RMK',
          'SK-II / Clé de Peau Beauté',
          'SHISEIDO / LANCÔME',
          'STARBUCKS COFFEE (南西)',
          '3F ブティック・免税へ',
        ]),
      { texts: ['DAIMARU UMEDA', '2F', 'FLOOR GUIDE', 'CHANEL', 'Dior'] },
    )

  // --- Register 3F Atlas Panels ---
  register3fShopPanels(atlas3f)
  atlas3f
    .addPanel(
      '3f-sj-bridge',
      5.6,
      0.74,
      (c, w, h) => {
        c.fillStyle = '#2b2d30'
        c.fillRect(0, 0, w, h)
        c.shadowColor = 'rgba(255, 252, 244, 0.72)'
        c.shadowBlur = 10
        label(c, 'STAR JEWELRY', w * 0.5, h * 0.53, h * 0.54, '#ffffff', 720, 'center', w * 0.86)
        c.shadowBlur = 0
      },
      { texts: ['STAR JEWELRY', 'スタージュエリー'] },
    )
    .addPanel(
      '3f-sj-wall-logo',
      3.2,
      0.54,
      (c, w, h) => {
        c.fillStyle = '#7f7696'
        c.fillRect(0, 0, w, h)
        label(c, 'STAR JEWELRY', w * 0.5, h * 0.54, h * 0.52, '#ffffff', 720, 'center', w * 0.88)
      },
      { texts: ['STAR JEWELRY'] },
    )
    .addPanel('3f-ra-backwall', 6.1, 2.02, drawRoyalAsscherBackwall, {
      texts: ['ROYAL ASSCHER', 'ロイヤル・アッシャーサロン'],
    })
    .addPanel('3f-taxfree-header', 10.8, 0.82, drawTaxFreeHeader, {
      texts: ['免税カウンター', 'TAX-FREE COUNTER', 'CUSTOMER SERVICES'],
    })
    .addPanel('3f-tf-kiosk-ui', 0.72, 1.08, drawTaxFreeKioskScreen, {
      texts: ['TAX-FREE', '免税セルフ端末'],
    })
    .addPanel(
      '3f-portal-welcome',
      4.4,
      0.94,
      (c, w, h) => drawBridgeWelcomeTransom(c, w, h, false),
      { texts: ['大丸梅田店 3F', 'DAIMARU UMEDA 3F', 'TAX-FREE'] },
    )
    .addPanel(
      '3f-portal-jr',
      4.4,
      0.94,
      (c, w, h) => drawBridgeWelcomeTransom(c, w, h, true),
      { texts: ['JR 大阪駅', '南北連絡橋口', 'NORTH–SOUTH BRIDGE'] },
    )
    .addPanel(
      '3f-guide-monolith',
      1.12,
      1.56,
      (c, w, h) =>
        drawFloorGuideMonolith(c, w, h, '3F', 'ブティック・ジュエリー・免税', 'LUXURY BOUTIQUES · JEWELRY · TAX-FREE', [
          'STAR JEWELRY / ROYAL ASSCHER',
          '免税カウンター / TAX-FREE (東)',
          'BOTTEGA VENETA / agete (北東)',
          'MIU MIU / LOEWE (北西)',
          'PRADA / BURBERRY / DIESEL (西)',
          'GUCCI / BALENCIAGA / MCM (南)',
        ]),
      { texts: ['DAIMARU UMEDA', '3F', 'FLOOR GUIDE', 'TAX-FREE', 'GUCCI', 'PRADA'] },
    )

  // --- Register Escalator Blades across 1F, 2F & 3F Atlases ---
  const atlasByY: Record<0 | 6 | 12, OscSignAtlas> = { 0: atlas1f, 6: atlas2f, 12: atlas3f }
  for (const e of daimaruLowEscalators) {
    const lowAtlas = atlasByY[e.fromY]
    const upAtlas = atlasByY[e.toY]
    lowAtlas.addPanel(
      `esc-${e.id}-up`,
      2.5,
      0.46,
      (c, w, h) => drawDaimaruEscBlade(c, w, h, e.toFloor, e.upJp, e.upEn, 'up'),
      { texts: [e.toFloor, e.upJp, e.upEn] },
    )
    lowAtlas.addPanel(
      `esc-${e.id}-low-back`,
      2.5,
      0.46,
      (c, w, h) => drawDaimaruEscBlade(c, w, h, e.fromFloor, e.downJp, e.downEn, 'down'),
      { texts: [e.fromFloor] },
    )
    upAtlas.addPanel(
      `esc-${e.id}-down`,
      2.5,
      0.46,
      (c, w, h) => drawDaimaruEscBlade(c, w, h, e.fromFloor, e.downJp, e.downEn, 'down'),
      { texts: [e.fromFloor, e.downJp, e.downEn] },
    )
    upAtlas.addPanel(
      `esc-${e.id}-up-back`,
      2.5,
      0.46,
      (c, w, h) => drawDaimaruEscBlade(c, w, h, e.toFloor, e.upJp, e.upEn, 'up'),
      { texts: [e.toFloor] },
    )
  }

  // --- Build Scene Groups & Batches per Floor ---
  const makeFloor = (labelName: string) => {
    const mainGroup = new T.Group()
    mainGroup.name = `${labelName} Interior`
    const detailGroup = new T.Group()
    detailGroup.name = `${labelName} Details`
    scene.add(mainGroup, detailGroup)
    return { mainGroup, detailGroup, main: new Batch(mainGroup), detail: new Batch(detailGroup) }
  }

  const floor1 = makeFloor('Daimaru Umeda 1F')
  const floor2 = makeFloor('Daimaru Umeda 2F')
  const floor3 = makeFloor('Daimaru Umeda 3F')

  // 1F Daimaru Interior Polish (strictly east of x = -33.5)
  build1fDaimaruPolish(floor1.main, floor1.detail, atlas1f)

  // 2F Cosmetics Grand Hall & SW Starbucks Terrace Lounge
  build2fCompletion(floor2.main, floor2.detail, atlas2f)

  // 3F Full 6.0 m Luxury Boutiques, Fine Jewelry, Tax-Free & Twin JR Bridge Portals
  build3fPromenadeInlays(floor3.main)
  build3fCeilingAndLighting(floor3.main, floor3.detail)
  for (const s of daimaru3fShops) {
    if (s.theme === 'starJewelry' || s.theme === 'royalAsscher' || s.theme === 'taxFree') continue
    build3fLuxuryBoutique(floor3.main, floor3.detail, atlas3f, s)
  }
  build3fHeroSalonsAndTaxFree(floor3.main, floor3.detail, atlas3f)
  for (const f of daimaru3fFixtures) {
    build3fFixture(floor3.main, floor3.detail, atlas3f, f)
  }
  build3fBridgePortals(floor3.main, atlas3f)

  // Paired 1F–3F Escalator Wells, Glass Balustrades & Bilingual Blades
  const floorBatchByY = { 0: floor1.main, 6: floor2.main, 12: floor3.main } as const
  const ceilYByFloor = { 0: 4.85, 6: 10.91, 12: DAIMARU_3F_CEIL_Y } as const
  for (const e of daimaruLowEscalators) {
    buildEscalatorArchitecture(
      floorBatchByY[e.fromY],
      floorBatchByY[e.toY],
      e,
      ceilYByFloor[e.fromY],
      ceilYByFloor[e.toY],
      atlasByY[e.fromY],
      atlasByY[e.toY],
    )
  }

  // Finish Batches, Flush 3 Atlases (1 draw call each!) & Attach Strict oscFloorVisibility
  floor1.main.finish(95)
  floor1.detail.finish(65)
  atlas1f.flush(floor1.mainGroup, 95)
  updaters.push(
    oscFloorVisibility({
      floorY: DAIMARU_1F_Y,
      x0: -33.5,
      x1: 52.0,
      z0: 62.0,
      z1: 104.0,
      pad: 65,
      dy: 5.4,
      detailPad: 45,
      detailDy: 4.2,
    }).attach(floor1.mainGroup, floor1.detailGroup),
  )

  floor2.main.finish(95)
  floor2.detail.finish(65)
  atlas2f.flush(floor2.mainGroup, 95)
  updaters.push(
    oscFloorVisibility({
      floorY: DAIMARU_2F_Y,
      x0: -60.0,
      x1: 52.5,
      z0: 62.0,
      z1: 111.0,
      pad: 65,
      dy: 5.4,
      detailPad: 45,
      detailDy: 4.2,
    }).attach(floor2.mainGroup, floor2.detailGroup),
  )

  floor3.main.finish(105)
  floor3.detail.finish(70)
  atlas3f.flush(floor3.mainGroup, 105)
  updaters.push(
    oscFloorVisibility({
      floorY: DAIMARU_3F_Y,
      x0: -64.0,
      x1: 52.0,
      z0: 56.5,
      z1: 112.0,
      pad: 65,
      dy: 6.4,
      detailPad: 45,
      detailDy: 5.2,
    }).attach(floor3.mainGroup, floor3.detailGroup),
  )

  return (p: Pos) => {
    for (const update of updaters) update(p)
  }
}

export { daimaru1fFeatures }
