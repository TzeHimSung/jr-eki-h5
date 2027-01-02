import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, random, steel, warm } from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import { rampPoint, type Pos } from '../../../../core/world.ts'
import { drawArrow, type Ink } from '../../signage/index.ts'
import {
  addOscHoarding,
  drawOscFascia,
  OSC_PALETTE,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
} from '../oscSharedArt.ts'
import {
  DAIMARU_6F_TOKI_THRESHOLD,
  DAIMARU_6F_Y,
  DAIMARU_7F_Y,
  DAIMARU_8F_Y,
  DAIMARU_MID_CEILINGS,
  DAIMARU_MID_FLOORS,
  DAIMARU_MID_LIFT_ZONES,
  DAIMARU_MID_MAIN_RECT,
  DAIMARU_MID_SE_CURVED_CEIL_POLY,
  DAIMARU_MID_SE_STEPPED_WING,
  DAIMARU_MID_SOUTH_BAY,
  DAIMARU_MID_SW_CAFE_ALCOVE,
  daimaru8fFutureEscZones,
  daimaruMidEscalators,
  daimaruMidFixtures,
  daimaruMidRamps,
  daimaruMidShops,
  midEscalatorWellBox,
  subtractMidRects,
  type Bounds2D,
  type DaimaruFaceDir,
  type DaimaruMidEscalatorSpec,
  type DaimaruMidFixtureSpec,
  type DaimaruMidFloorY,
  type DaimaruMidShopSpec,
} from './daimaruMidLayout.ts'

// ============================================================================
// Phase 4 — Daimaru Umeda 6F–8F Full Retail Interiors, SW Flagship Cafes,
// SE Curved Glass Panoramic Overlook, 9 Paired 3F–8F Escalators & Authentic
// 4F/5F Renovation Hoarding Pass-Through Shafts (4K Art Builder)
//
// Quality, VRAM & Contract Guarantees:
//   - Exactly 4 packed OscSignAtlas sheets (<= 4 budget; each <= 2048 x 1600,
//     FrontSide only, <= 12% aspect error, 1 draw call per sheet).
//   - Strict oscFloorVisibility(dy=4.8, detailDy=3.6) per floor (plus floorY=15
//     for 4F/5F hoarding shafts visible continuously from 3F through 6F).
//   - Shared oscRetailPbr() + cached Daimaru 6F–8F procedural PBR materials
//     disposed cleanly on onResetArt() + releaseDrawingSurface().
//   - Zero DoubleSide, zero coplanar overlaps, zero floating furniture legs,
//     zero forbidden bare numbers (36–46 / 56–58), zero CJK in English copy,
//     zero duplicated English on JP escalator blade lines.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 16)
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const orbGeo = new T.SphereGeometry(0.5, 12, 10)

// ----------------------------------------------------------------------------
// 1. Bespoke Cached Daimaru 6F–8F PBR Material Palette (Disposed on resetArt)
// ----------------------------------------------------------------------------

interface DaimaruMidMats {
  readonly ivoryTile6f: T.MeshStandardMaterial
  readonly beigeTile7f: T.MeshStandardMaterial
  readonly naturalOakPlank: T.MeshStandardMaterial
  readonly harbsMosaicFloor: T.MeshStandardMaterial
  readonly darkWalnutFloor: T.MeshStandardMaterial
  readonly galleryGrayPlaster: T.MeshStandardMaterial
  readonly cacaoCocoaWall: T.MeshStandardMaterial
  readonly cacaoOakSlat: T.MeshStandardMaterial
  readonly golfNavyLacquer: T.MeshStandardMaterial
  readonly rankanCrimsonVelvet: T.MeshStandardMaterial
  readonly rankanCreamArch: T.MeshStandardMaterial
  readonly mirrorTrim: T.MeshStandardMaterial
  readonly pastelGradient: T.MeshStandardMaterial
  readonly hoardingGypsum: T.MeshStandardMaterial
  readonly hoardingTrimGray: T.MeshStandardMaterial
  readonly expoRed: T.MeshStandardMaterial
  readonly expoBlue: T.MeshStandardMaterial
  readonly forestOliveWall: T.MeshStandardMaterial
  readonly acousticCeil7f: T.MeshStandardMaterial
}

let cachedMidMats: DaimaruMidMats | null = null

function makeAcousticMineralCeilTex() {
  const rng = random(4707)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#ebe7de'
    c.fillRect(0, 0, 256, 256)
    // 4x4 acoustic mineral fiber ceiling tile grid with recessed T-bar shadow seams & micro-fissures
    const cells = 4
    const step = 256 / cells
    for (let r = 0; r < cells; r++) {
      for (let col = 0; col < cells; col++) {
        const shade = 232 + Math.floor((rng() - 0.5) * 6)
        c.fillStyle = `rgb(${shade},${shade - 3},${shade - 9})`
        c.fillRect(col * step + 2, r * step + 2, step - 4, step - 4)
      }
    }
    for (let i = 0; i < 2400; i++) {
      const px = rng() * 256
      const py = rng() * 256
      c.fillStyle = i % 3 === 0 ? 'rgba(130, 125, 116, 0.34)' : 'rgba(165, 160, 150, 0.24)'
      c.fillRect(px, py, i % 5 === 0 ? 3.2 : 1.5, 1.4)
    }
    c.fillStyle = '#c8c3b8'
    for (let i = 0; i < cells; i++) {
      c.fillRect(0, i * step, 256, 2.2)
      c.fillRect(i * step, 0, 2.2, 256)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(14, 14)
  return tex
}

function makeTileTex(seed: number, baseHex: string, shades: readonly string[], grout: string, rep = 8) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = baseHex
    c.fillRect(0, 0, 256, 256)
    const cells = 4
    const step = 256 / cells
    for (let r = 0; r < cells; r++) {
      for (let col = 0; col < cells; col++) {
        c.fillStyle = shades[Math.floor(rng() * shades.length)]
        c.fillRect(col * step + 1.5, r * step + 1.5, step - 3, step - 3)
      }
    }
    c.fillStyle = grout
    for (let i = 0; i < cells; i++) {
      c.fillRect(0, i * step, 256, 1.5)
      c.fillRect(i * step, 0, 1.5, 256)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(rep, rep)
  return tex
}

function makeOakPlankTex(seed: number, baseHex: string, plankHexes: readonly string[], repX = 8, repY = 8) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = baseHex
    c.fillRect(0, 0, 256, 256)
    const rows = 8
    const rh = 256 / rows
    for (let r = 0; r < rows; r++) {
      const y = r * rh
      c.fillStyle = plankHexes[r % plankHexes.length]
      c.fillRect(0, y + 1, 256, rh - 2)
      for (let k = 0; k < 6; k++) {
        c.fillStyle = k % 2 ? 'rgba(96, 68, 38, 0.14)' : 'rgba(244, 224, 190, 0.12)'
        c.fillRect(0, y + 3 + rng() * (rh - 6), 256, 1.3)
      }
      const joint = ((r * 83 + 29) % 190) + 28
      c.fillStyle = 'rgba(72, 52, 32, 0.34)'
      c.fillRect(joint, y, 1.8, rh)
      c.fillRect(0, y, 256, 1.4)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(repX, repY)
  return tex
}

function makeHarbsMosaicTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#ece6d8'
    c.fillRect(0, 0, 256, 256)
    const cell = 32
    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 8; col++) {
        const checker = (r + col) % 2 === 0
        c.fillStyle = checker ? '#f2ece0' : '#d2cec4'
        c.fillRect(col * cell + 1, r * cell + 1, cell - 2, cell - 2)
        if ((r + col) % 4 === 0) {
          c.fillStyle = '#8b8378'
          c.beginPath()
          c.moveTo(col * cell + cell / 2, r * cell + 6)
          c.lineTo(col * cell + cell - 6, r * cell + cell / 2)
          c.lineTo(col * cell + cell / 2, r * cell + cell - 6)
          c.lineTo(col * cell + 6, r * cell + cell / 2)
          c.closePath()
          c.fill()
        }
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 2)
  return tex
}

function makeGalleryPlasterTex() {
  const rng = random(4701)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#d8d8d4'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1200; i++) {
      const v = 204 + Math.floor(rng() * 24)
      c.fillStyle = `rgba(${v},${v},${v - 3},0.32)`
      c.fillRect(rng() * 256, rng() * 256, 4 + rng() * 10, 3 + rng() * 8)
    }
    // Crisp horizontal gallery picture-rail line
    c.fillStyle = 'rgba(130, 130, 126, 0.25)'
    c.fillRect(0, 64, 256, 1.5)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 1)
  return tex
}

function makeOakSlatWallTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#332216'
    c.fillRect(0, 0, 256, 256)
    const slats = 16
    const sh = 256 / slats
    for (let i = 0; i < slats; i++) {
      const y = i * sh
      const grad = c.createLinearGradient(0, y, 0, y + sh * 0.68)
      grad.addColorStop(0, '#d8b284')
      grad.addColorStop(0.55, '#c89f72')
      grad.addColorStop(1, '#a98054')
      c.fillStyle = grad
      c.fillRect(0, y + 1, 256, sh * 0.64)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 2)
  return tex
}

function makePastelGradientTex() {
  const tex = canvas(256, 256, (c) => {
    const grad = c.createLinearGradient(0, 0, 256, 256)
    grad.addColorStop(0, '#b8ddf2')
    grad.addColorStop(0.5, '#e2e8f8')
    grad.addColorStop(1, '#f7c6d4')
    c.fillStyle = grad
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = 'rgba(255, 255, 255, 0.28)'
    for (const [cx, cy, r] of [
      [48, 56, 24],
      [196, 74, 18],
      [124, 186, 30],
      [214, 204, 16],
    ]) {
      c.beginPath()
      c.arc(cx, cy, r, 0, pi * 2)
      c.fill()
    }
  })
  tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping
  return tex
}

function makeHoardingGypsumTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#edeae3'
    c.fillRect(0, 0, 256, 256)
    // Vertical gypsum board panel seams & subtle muted cool-gray horizontal band
    c.fillStyle = '#d4d0c7'
    for (let x = 0; x < 256; x += 64) c.fillRect(x, 0, 2, 256)
    c.fillStyle = 'rgba(184, 185, 188, 0.34)'
    c.fillRect(0, 178, 256, 22)
    c.fillStyle = 'rgba(0, 95, 99, 0.24)'
    c.fillRect(0, 200, 256, 5)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 1)
  return tex
}

function getMidMats(): DaimaruMidMats {
  if (cachedMidMats) return cachedMidMats
  cachedMidMats = {
    ivoryTile6f: new T.MeshStandardMaterial({
      name: 'Daimaru 6F Warm-Ivory Ceramic Tile',
      map: makeTileTex(4601, '#e8e2d5', ['#ece6da', '#e6dfd1', '#e3dccd', '#efe9de'], 'rgba(165, 156, 142, 0.28)', 6),
      roughness: 0.36,
      metalness: 0.05,
      emissive: 0x3b3730,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    beigeTile7f: new T.MeshStandardMaterial({
      name: 'Daimaru 7F Soft Warm-Beige Stone Tile',
      map: makeTileTex(4702, '#ddd6c8', ['#e1dacd', '#dad2c3', '#d6cebf', '#e4ddd0'], 'rgba(148, 138, 124, 0.28)', 6),
      roughness: 0.42,
      metalness: 0.05,
      emissive: 0x35312a,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    naturalOakPlank: new T.MeshStandardMaterial({
      name: 'Daimaru 7F/8F Natural Oak Plank Flooring',
      map: makeOakPlankTex(4801, '#c9b393', ['#ceb99a', '#c5ae8d', '#d2be9f', '#bfa786'], 10, 6),
      roughness: 0.54,
      metalness: 0.04,
      emissive: 0x2e251a,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    harbsMosaicFloor: new T.MeshStandardMaterial({
      name: 'Daimaru 6F HARBS Geometric Marble Mosaic',
      map: makeHarbsMosaicTex(),
      roughness: 0.32,
      metalness: 0.06,
      emissive: 0x38342c,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    darkWalnutFloor: new T.MeshStandardMaterial({
      name: 'Daimaru 6F/8F Cafe Dark Walnut Plank',
      map: makeOakPlankTex(4609, '#4c3322', ['#533826', '#462e1e', '#5a3d29', '#412a1c'], 6, 6),
      roughness: 0.46,
      metalness: 0.06,
      emissive: 0x1b120b,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    galleryGrayPlaster: new T.MeshStandardMaterial({
      name: 'Daimaru 7F Art Gallery Umeda Pale Gray Plaster',
      map: makeGalleryPlasterTex(),
      roughness: 0.82,
      metalness: 0.03,
      emissive: 0x3c3c3a,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    cacaoCocoaWall: new T.MeshStandardMaterial({
      name: 'Daimaru 7F Cacao Sampaka Deep Bittersweet Cocoa',
      color: 0x3b241a,
      roughness: 0.36,
      metalness: 0.1,
      emissive: 0x1e110b,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    cacaoOakSlat: new T.MeshStandardMaterial({
      name: 'Daimaru 7F Cacao Sampaka Fluted Oak Slats',
      map: makeOakSlatWallTex(),
      roughness: 0.52,
      metalness: 0.05,
      emissive: 0x2e2115,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    golfNavyLacquer: new T.MeshStandardMaterial({
      name: 'Daimaru 8F Golf Deep Navy Fascia',
      color: 0x1b2a4a,
      roughness: 0.3,
      metalness: 0.16,
      emissive: 0x0e182e,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    rankanCrimsonVelvet: new T.MeshStandardMaterial({
      name: 'Daimaru 8F Rankan Deep Crimson Velvet',
      color: 0x7e1f24,
      roughness: 0.88,
      metalness: 0.02,
      emissive: 0x2e0b0e,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    rankanCreamArch: new T.MeshStandardMaterial({
      name: 'Daimaru 8F Rankan Warm-Ivory Portal',
      color: 0xefece2,
      roughness: 0.68,
      metalness: 0.03,
      emissive: 0x403e38,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    mirrorTrim: new T.MeshStandardMaterial({
      name: 'Daimaru 6F Polished Mirror Column Trim',
      color: 0xdbe0e6,
      roughness: 0.14,
      metalness: 0.86,
      emissive: 0x30343a,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    pastelGradient: new T.MeshStandardMaterial({
      name: 'Daimaru 6F TOP TOY Pastel Sky-Blush Acrylic',
      map: makePastelGradientTex(),
      roughness: 0.24,
      metalness: 0.06,
      emissive: 0x424c58,
      emissiveIntensity: 0.32,
      side: T.FrontSide,
    }),
    hoardingGypsum: new T.MeshStandardMaterial({
      name: 'Daimaru 4F-5F Renovation Hoarding Gypsum',
      map: makeHoardingGypsumTex(),
      roughness: 0.84,
      metalness: 0.03,
      emissive: 0x3c3a36,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    hoardingTrimGray: new T.MeshStandardMaterial({
      name: 'Daimaru 4F-5F Hoarding Dark Gray Trim',
      color: 0x4a4d52,
      roughness: 0.46,
      metalness: 0.36,
      emissive: 0x16181a,
      emissiveIntensity: 0.16,
      side: T.FrontSide,
    }),
    expoRed: new T.MeshStandardMaterial({
      name: 'Daimaru 6F EXPO 2025 Vivid Red',
      color: 0xe60012,
      roughness: 0.34,
      metalness: 0.08,
      emissive: 0x4a0408,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    expoBlue: new T.MeshStandardMaterial({
      name: 'Daimaru 6F EXPO 2025 Cobalt Blue',
      color: 0x005bac,
      roughness: 0.34,
      metalness: 0.08,
      emissive: 0x042042,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    forestOliveWall: new T.MeshStandardMaterial({
      name: 'Daimaru 8F Outdoor Forest Olive',
      color: 0x2e4a36,
      roughness: 0.68,
      metalness: 0.04,
      emissive: 0x111d15,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    acousticCeil7f: new T.MeshStandardMaterial({
      name: 'Daimaru 7F Acoustic Mineral Ceiling',
      map: makeAcousticMineralCeilTex(),
      roughness: 0.9,
      metalness: 0.02,
      emissive: 0x262420,
      emissiveIntensity: 0.14,
      side: T.FrontSide,
    }),
  }
  return cachedMidMats
}

onResetArt(() => {
  if (!cachedMidMats) return
  for (const mat of Object.values(cachedMidMats)) {
    if (mat.map instanceof T.CanvasTexture) {
      mat.map.dispose()
      releaseDrawingSurface(mat.map.image)
    }
    mat.dispose()
  }
  cachedMidMats = null
})

// ----------------------------------------------------------------------------
// 2. Reusable 2D Canvas Painters (Packed into 4 Per-Floor OscSignAtlas Sheets)
// ----------------------------------------------------------------------------

function drawMidEscBlade(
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

function drawMidFloorGuide(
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

function drawTokiPortalTransom(c: Ink, w: number, h: number, toPlaza: boolean) {
  c.fillStyle = toPlaza ? '#222832' : '#2d2520'
  c.fillRect(0, 0, w, h)
  c.fillStyle = toPlaza ? '#5eb5f7' : '#d6b87c'
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.08)))
  c.fillRect(0, h - Math.max(4, Math.round(h * 0.06)), w, Math.max(4, Math.round(h * 0.06)))
  if (toPlaza) {
    label(c, '5F 時空の広場  連絡口', w * 0.5, h * 0.34, h * 0.34, '#ffffff', 760, 'center', w * 0.88)
    label(c, 'TOKI-NO-HIROBA PLAZA · JR OSAKA STATION 5F', w * 0.5, h * 0.68, h * 0.18, '#bddaf4', 560, 'center', w * 0.9)
  } else {
    label(c, '大丸梅田店  6F', w * 0.5, h * 0.33, h * 0.36, '#fffaf0', 780, 'center', w * 0.88)
    label(c, 'DAIMARU UMEDA 6F · LADIES · EXPO 2025 · TOP TOY · HARBS', w * 0.5, h * 0.66, h * 0.175, '#e2c995', 580, 'center', w * 0.92)
  }
}

function drawMyakuRing(c: Ink, cx: number, cy: number, r: number, color: string, eyeColor: string) {
  const blobs = 10
  for (let i = 0; i < blobs; i++) {
    const a = (i / blobs) * pi * 2 - halfPi
    const bx = cx + Math.cos(a) * r
    const by = cy + Math.sin(a) * r * 0.94
    const br = r * (i % 2 === 0 ? 0.34 : 0.28)
    c.fillStyle = color
    c.beginPath()
    c.arc(bx, by, br, 0, pi * 2)
    c.fill()
    if (i % 2 === 0) {
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.arc(bx, by, br * 0.48, 0, pi * 2)
      c.fill()
      c.fillStyle = eyeColor
      c.beginPath()
      c.arc(bx + br * 0.08, by, br * 0.24, 0, pi * 2)
      c.fill()
    }
  }
}

function drawExpoHeader(c: Ink, w: number, h: number) {
  c.fillStyle = '#f8f8f6'
  c.fillRect(0, 0, w, h)
  // Signature vivid red & cobalt blue brand stripes
  const stripeH = Math.max(5, Math.round(h * 0.09))
  c.fillStyle = '#e60012'
  c.fillRect(0, 0, w * 0.5, stripeH)
  c.fillStyle = '#005bac'
  c.fillRect(w * 0.5, 0, w * 0.5, stripeH)
  c.fillStyle = '#005bac'
  c.fillRect(0, h - stripeH, w * 0.5, stripeH)
  c.fillStyle = '#e60012'
  c.fillRect(w * 0.5, h - stripeH, w * 0.5, stripeH)
  drawMyakuRing(c, h * 0.72, h * 0.5, h * 0.23, '#e60012', '#005bac')
  drawMyakuRing(c, w - h * 0.72, h * 0.5, h * 0.23, '#e60012', '#005bac')
  label(c, 'EXPO 2025  OFFICIAL STORE', w * 0.5, h * 0.42, h * 0.34, '#e60012', 840, 'center', w * 0.72)
  label(c, 'DAIMARU UMEDA  ·  オフィシャルストア 大丸梅田店', w * 0.5, h * 0.74, h * 0.19, '#005bac', 700, 'center', w * 0.74)
}

function drawExpoArigatoNeon(c: Ink, w: number, h: number) {
  c.fillStyle = '#181a1e'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#32363e'
  c.lineWidth = Math.max(3, Math.round(h * 0.04))
  c.strokeRect(4, 4, w - 8, h - 8)
  c.shadowColor = 'rgba(255, 250, 232, 0.92)'
  c.shadowBlur = 18
  label(c, 'あ り が と う', w * 0.5, h * 0.53, h * 0.56, '#fffdf5', 560, 'center', w * 0.88)
  c.shadowBlur = 0
}

function drawExpoPlinthFront(c: Ink, w: number, h: number) {
  c.fillStyle = '#1e1f22'
  c.fillRect(0, 0, w, h)
  drawMyakuRing(c, w * 0.3, h * 0.52, h * 0.24, '#f4f4f2', '#1e1f22')
  label(c, 'EXPO 2025', w * 0.62, h * 0.54, h * 0.36, '#ffffff', 780, 'center', w * 0.54)
}

function drawExpoBanner(c: Ink, w: number, h: number) {
  c.fillStyle = '#f6f5f0'
  c.fillRect(0, 0, w, h)
  // Blue Myaku-Myaku body silhouette + red ring head matching 6f_expo2025_store_myakumyaku_entry_202602.jpg
  c.fillStyle = '#005bac'
  c.beginPath()
  c.ellipse(w * 0.5, h * 0.44, w * 0.14, h * 0.12, 0, 0, pi * 2)
  c.fill()
  c.beginPath()
  c.arc(w * 0.5, h * 0.28, w * 0.18, 0, pi * 2)
  c.fill()
  drawMyakuRing(c, w * 0.5, h * 0.28, w * 0.22, '#e60012', '#005bac')
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(w * 0.5, h * 0.29, w * 0.08, 0.1, pi - 0.1)
  c.fill()
  label(c, 'EXPO 2025', w * 0.5, h * 0.65, h * 0.064, '#e60012', 820, 'center', w * 0.84)
  label(c, 'OFFICIAL', w * 0.5, h * 0.74, h * 0.072, '#e60012', 800, 'center', w * 0.84)
  label(c, 'STORE', w * 0.5, h * 0.82, h * 0.072, '#005bac', 800, 'center', w * 0.84)
  c.fillStyle = '#2d3238'
  c.fillRect(w * 0.14, h * 0.87, w * 0.72, h * 0.068)
  label(c, 'DAIMARU UMEDA', w * 0.5, h * 0.905, h * 0.04, '#ffffff', 720, 'center', w * 0.66)
}

function drawTopToyFascia(c: Ink, w: number, h: number) {
  const grad = c.createLinearGradient(0, 0, w, 0)
  grad.addColorStop(0, '#b8ddf2')
  grad.addColorStop(0.5, '#d7e6fa')
  grad.addColorStop(1, '#f7c6d4')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  c.fillStyle = 'rgba(255, 255, 255, 0.38)'
  for (let i = 0; i < 8; i++) {
    c.beginPath()
    c.arc(w * (0.08 + i * 0.12), h * (i % 2 ? 0.24 : 0.76), h * 0.14, 0, pi * 2)
    c.fill()
  }
  c.shadowColor = 'rgba(255, 255, 255, 0.9)'
  c.shadowBlur = 10
  label(c, 'TOP TOY', w * 0.5, h * 0.44, h * 0.5, '#ffffff', 860, 'center', w * 0.68)
  c.shadowBlur = 0
  label(c, 'DESIGNER TOYS · BLIND BOX POP-UP', w * 0.5, h * 0.82, h * 0.16, '#485a74', 660, 'center', w * 0.82)
}

function drawHarbsFiligreeFascia(c: Ink, w: number, h: number) {
  // Brushed stainless header w/ fine intertwined botanical scrollwork grille & halo-lit HARBS
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#9fa4a9')
  grad.addColorStop(0.5, '#c4c8cc')
  grad.addColorStop(1, '#92979c')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  // Top & bottom architectural bronze-steel rails
  c.fillStyle = '#3d4044'
  c.fillRect(0, 0, w, Math.max(3, Math.round(h * 0.06)))
  c.fillRect(0, h - Math.max(3, Math.round(h * 0.06)), w, Math.max(3, Math.round(h * 0.06)))

  // Delicate laser-cut intertwined botanical S-scroll vine filigree flanking HARBS
  const drawScrollBay = (x0: number, span: number, flip: boolean) => {
    c.save()
    c.fillStyle = '#3a3b3d'
    c.fillRect(x0, h * 0.1, span, h * 0.8)
    c.strokeStyle = '#c8ccd0'
    c.lineWidth = Math.max(2, Math.round(h * 0.022))
    c.strokeRect(x0 + 2, h * 0.12, span - 4, h * 0.76)

    const units = 3
    const uw = span / units
    c.lineCap = 'round'
    for (let u = 0; u < units; u++) {
      const ux = x0 + u * uw
      const dir = (u % 2 === 0) !== flip ? 1 : -1
      const yTop = dir > 0 ? h * 0.24 : h * 0.76
      const yBot = dir > 0 ? h * 0.76 : h * 0.24
      // Primary sweeping botanical S-vine
      c.strokeStyle = '#cfd3d8'
      c.lineWidth = Math.max(2, Math.round(h * 0.024))
      c.beginPath()
      c.moveTo(ux + uw * 0.06, yBot)
      c.bezierCurveTo(ux + uw * 0.34, yBot, ux + uw * 0.28, yTop, ux + uw * 0.52, h * 0.5)
      c.bezierCurveTo(ux + uw * 0.74, yBot, ux + uw * 0.68, yTop, ux + uw * 0.94, yTop)
      c.stroke()
      // Counter-curling fine tendril vines
      c.strokeStyle = '#aeb4ba'
      c.lineWidth = Math.max(1.5, Math.round(h * 0.017))
      c.beginPath()
      c.moveTo(ux + uw * 0.14, yTop)
      c.bezierCurveTo(ux + uw * 0.38, yTop, ux + uw * 0.62, yBot, ux + uw * 0.86, yBot)
      c.stroke()
      // Fine ornamental spiral curls & leaf buds
      for (const [fx, fy, rad] of [
        [0.26, 0.38, 0.11],
        [0.5, 0.5, 0.14],
        [0.74, 0.62, 0.11],
      ] as const) {
        c.beginPath()
        c.arc(ux + uw * fx, h * fy, h * rad, 0.2, pi * 1.45)
        c.stroke()
      }
      // Small delicate botanical leaf ovals
      c.fillStyle = '#c4c8cc'
      for (const [fx, fy, ang] of [
        [0.36, 0.28, 0.5],
        [0.64, 0.72, -0.5],
      ] as const) {
        c.beginPath()
        c.ellipse(ux + uw * fx, h * fy, h * 0.07, h * 0.03, ang, 0, pi * 2)
        c.fill()
      }
    }
    c.restore()
  }
  drawScrollBay(w * 0.02, w * 0.29, false)
  drawScrollBay(w * 0.69, w * 0.29, true)

  // Central dark charcoal-stainless band behind warm-white halo-lit HARBS
  c.fillStyle = '#484a4e'
  c.fillRect(w * 0.32, h * 0.09, w * 0.36, h * 0.82)
  c.shadowColor = 'rgba(255, 246, 224, 0.96)'
  c.shadowBlur = 16
  label(c, 'HARBS', w * 0.5, h * 0.53, h * 0.6, '#fffdf7', 740, 'center', w * 0.32)
  c.shadowBlur = 0
}

function drawGalleryArtwork(c: Ink, w: number, h: number, variant: 0 | 1 | 2 | 3) {
  c.fillStyle = '#f8f7f3'
  c.fillRect(0, 0, w, h)
  const pad = Math.round(Math.min(w, h) * 0.04)
  const iw = w - pad * 2
  const ih = h - pad * 2
  c.save()
  c.beginPath()
  c.rect(pad, pad, iw, ih)
  c.clip()
  if (variant === 0) {
    // Vivid azure bird & cherry-blossom Fuji pagoda (inspired by 7f_art_gallery_umeda_corridor_202611.jpg)
    c.fillStyle = '#f7f8fa'
    c.fillRect(pad, pad, iw, ih)
    const g1 = c.createLinearGradient(pad, pad, pad + iw, pad + ih)
    g1.addColorStop(0, '#00a6e8')
    g1.addColorStop(0.55, '#1954a6')
    g1.addColorStop(1, '#f4a2c0')
    c.fillStyle = g1
    c.beginPath()
    c.moveTo(pad + iw * 0.12, pad + ih * 0.68)
    c.quadraticCurveTo(pad + iw * 0.45, pad + ih * 0.08, pad + iw * 0.88, pad + ih * 0.24)
    c.quadraticCurveTo(pad + iw * 0.66, pad + ih * 0.84, pad + iw * 0.12, pad + ih * 0.68)
    c.fill()
    // Warm crimson pagoda accent
    c.fillStyle = '#d93848'
    for (let t = 0; t < 3; t++) {
      const rw = iw * (0.18 - t * 0.03)
      c.fillRect(pad + iw * 0.68 - rw / 2, pad + ih * (0.64 - t * 0.11), rw, ih * 0.05)
    }
    // Pink blossom arc
    c.fillStyle = '#f59ab8'
    c.beginPath()
    c.arc(pad + iw * 0.34, pad + ih * 0.28, ih * 0.16, 0, pi * 2)
    c.fill()
  } else if (variant === 1) {
    // Fiery amber-orange twin symmetrical arches (inspired by 7f_art_gallery_umeda_tracklights_202611.jpg)
    c.fillStyle = '#faf8f4'
    c.fillRect(pad, pad, iw, ih)
    const g2 = c.createLinearGradient(pad, pad, pad, pad + ih)
    g2.addColorStop(0, '#ff4818')
    g2.addColorStop(0.55, '#ff9818')
    g2.addColorStop(1, '#684426')
    c.fillStyle = g2
    for (const sx of [-1, 1]) {
      c.beginPath()
      c.ellipse(pad + iw * (0.5 + sx * 0.17), pad + ih * 0.48, iw * 0.16, ih * 0.34, sx * 0.22, 0, pi * 2)
      c.fill()
    }
    c.fillStyle = '#fff5d4'
    c.beginPath()
    c.arc(pad + iw * 0.5, pad + ih * 0.42, ih * 0.11, 0, pi * 2)
    c.fill()
  } else if (variant === 2) {
    // Deep midnight-blue mountain silhouette inside cobalt frame
    c.fillStyle = '#f6f8fb'
    c.fillRect(pad, pad, iw, ih)
    const g3 = c.createLinearGradient(pad, pad, pad, pad + ih)
    g3.addColorStop(0, '#0a2b78')
    g3.addColorStop(0.55, '#2c7ad6')
    g3.addColorStop(1, '#c8e4fa')
    c.fillStyle = g3
    c.beginPath()
    c.arc(pad + iw * 0.5, pad + ih * 0.52, Math.min(iw, ih) * 0.4, 0, pi * 2)
    c.fill()
    c.fillStyle = '#eaf4ff'
    c.beginPath()
    c.moveTo(pad + iw * 0.2, pad + ih * 0.78)
    c.lineTo(pad + iw * 0.48, pad + ih * 0.34)
    c.lineTo(pad + iw * 0.76, pad + ih * 0.78)
    c.closePath()
    c.fill()
  } else {
    // Contemporary Japanese gold-leaf & teal botanical abstraction
    c.fillStyle = '#e8e2d4'
    c.fillRect(pad, pad, iw, ih)
    c.fillStyle = '#1b5a64'
    c.fillRect(pad + iw * 0.08, pad + ih * 0.14, iw * 0.44, ih * 0.72)
    c.fillStyle = '#d4a84e'
    c.beginPath()
    c.arc(pad + iw * 0.62, pad + ih * 0.48, ih * 0.28, 0, pi * 2)
    c.fill()
    c.strokeStyle = '#2d2722'
    c.lineWidth = Math.max(3, ih * 0.02)
    c.beginPath()
    c.moveTo(pad + iw * 0.16, pad + ih * 0.76)
    c.bezierCurveTo(pad + iw * 0.4, pad + ih * 0.3, pad + iw * 0.65, pad + ih * 0.72, pad + iw * 0.88, pad + ih * 0.22)
    c.stroke()
  }
  c.restore()
  c.strokeStyle = '#d0cec8'
  c.lineWidth = Math.max(2, Math.round(pad * 0.5))
  c.strokeRect(pad, pad, iw, ih)
}

function drawMofusandFascia(c: Ink, w: number, h: number) {
  const grad = c.createLinearGradient(0, 0, w, 0)
  grad.addColorStop(0, '#fff4e4')
  grad.addColorStop(0.5, '#d6eefb')
  grad.addColorStop(1, '#fde0e8')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  // Cute pastel cat head icons flanking left & right
  for (const cx of [h * 0.72, w - h * 0.72]) {
    c.fillStyle = '#f8e6cf'
    c.beginPath()
    c.arc(cx, h * 0.54, h * 0.28, 0, pi * 2)
    c.fill()
    for (const sx of [-1, 1]) {
      c.beginPath()
      c.moveTo(cx + sx * h * 0.22, h * 0.34)
      c.lineTo(cx + sx * h * 0.08, h * 0.28)
      c.lineTo(cx + sx * h * 0.16, h * 0.12)
      c.closePath()
      c.fill()
    }
    c.fillStyle = '#4a3a30'
    c.beginPath()
    c.arc(cx - h * 0.09, h * 0.52, h * 0.036, 0, pi * 2)
    c.arc(cx + h * 0.09, h * 0.52, h * 0.036, 0, pi * 2)
    c.fill()
  }
  label(c, 'mofusand  もふもふストア', w * 0.5, h * 0.43, h * 0.38, '#4a3b34', 780, 'center', w * 0.72)
  label(c, 'POP-UP CHARACTER SHOP · DAIMARU UMEDA 7F', w * 0.5, h * 0.78, h * 0.17, '#687b92', 620, 'center', w * 0.76)
}

function drawCacaoHeroWall(c: Ink, w: number, h: number) {
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#462b1f')
  grad.addColorStop(0.5, '#3b241a')
  grad.addColorStop(1, '#2b1912')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  // Soft warm grazing spotlight glow pools along top
  for (const sx of [0.24, 0.5, 0.76]) {
    const rg = c.createRadialGradient(w * sx, h * 0.06, 4, w * sx, h * 0.26, h * 0.54)
    rg.addColorStop(0, 'rgba(255, 224, 172, 0.3)')
    rg.addColorStop(1, 'rgba(59, 36, 26, 0)')
    c.fillStyle = rg
    c.fillRect(0, 0, w, h)
  }
  c.shadowColor = 'rgba(24, 12, 6, 0.72)'
  c.shadowBlur = 8
  label(c, 'CACAO SAMPAKA', w * 0.5, h * 0.5, h * 0.24, '#bfa178', 740, 'center', w * 0.82)
  c.shadowBlur = 0
  label(c, 'BARCELONA · CHOCOLATERIA & CAFE', w * 0.5, h * 0.73, h * 0.095, '#9d7f5a', 560, 'center', w * 0.68)
}

function drawCacaoMenuBoard(c: Ink, w: number, h: number) {
  c.fillStyle = '#1f2326'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#2d4c5c'
  c.fillRect(w * 0.05, h * 0.04, w * 0.9, h * 0.17)
  label(c, 'CACAO SAMPAKA', w * 0.5, h * 0.088, h * 0.044, '#d8c49e', 680, 'center', w * 0.82)
  label(c, 'FOOD MENU', w * 0.5, h * 0.155, h * 0.068, '#ffffff', 820, 'center', w * 0.82)
  c.fillStyle = '#f3f1ec'
  c.fillRect(w * 0.05, h * 0.23, w * 0.9, h * 0.71)
  const items = [
    ['CHOCOLATE PARFAIT', '#523426'],
    ['CACAO ROAST PLATE', '#8a5c3c'],
    ['PRALINE ASSORTMENT', '#42281c'],
    ['XOCOLATA DRINK SET', '#3b241a'],
  ]
  for (let i = 0; i < 4; i++) {
    const col = i % 2
    const row = Math.floor(i / 2)
    const rx = w * (0.09 + col * 0.43)
    const ry = h * (0.28 + row * 0.31)
    c.fillStyle = items[i][1]
    c.fillRect(rx, ry, w * 0.38, h * 0.18)
    label(c, items[i][0], rx + w * 0.19, ry + h * 0.23, h * 0.036, '#2a2420', 680, 'center', w * 0.38)
  }
}

function drawRankanPortalFascia(c: Ink, w: number, h: number) {
  c.fillStyle = '#efece2'
  c.fillRect(0, 0, w, h)
  c.shadowColor = 'rgba(92, 74, 42, 0.38)'
  c.shadowBlur = 4
  label(c, 'COFFEE SALON  蘭館', w * 0.5, h * 0.54, h * 0.52, '#b9974c', 780, 'center', w * 0.84)
  c.shadowBlur = 0
}

function drawRankanStainedGlass(c: Ink, w: number, h: number) {
  c.fillStyle = '#dce6dc'
  c.fillRect(0, 0, w, h)
  const cols = 4
  const rows = 12
  const cw = w / cols
  const rh = h / rows
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const center = col === 1 || col === 2
      const accent = center && (r === 2 || r === 3 || r === 8 || r === 9)
      c.fillStyle = accent ? '#2d7a42' : (r + col) % 2 === 0 ? '#eef2e4' : '#d2dec8'
      c.fillRect(col * cw + 2, r * rh + 2, cw - 4, rh - 4)
    }
  }
  c.strokeStyle = '#383d38'
  c.lineWidth = Math.max(2, w * 0.03)
  for (let col = 0; col <= cols; col++) {
    c.beginPath()
    c.moveTo(col * cw, 0)
    c.lineTo(col * cw, h)
    c.stroke()
  }
  for (let r = 0; r <= rows; r++) {
    c.beginPath()
    c.moveTo(0, r * rh)
    c.lineTo(w, r * rh)
    c.stroke()
  }
}

function drawOverlookPlaque(c: Ink, w: number, h: number) {
  c.fillStyle = '#242934'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#c8a664'
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.08)))
  label(c, '8F 南東パノラマ展望廊', w * 0.5, h * 0.34, h * 0.25, '#fffaf0', 760, 'center', w * 0.9)
  label(c, 'SE CURVED GLASS OVERLOOK · MIDOSUJI VIEW', w * 0.5, h * 0.64, h * 0.16, '#d8c494', 600, 'center', w * 0.9)
  label(c, '御堂筋 ・ 阪神梅田本店 方面', w * 0.5, h * 0.86, h * 0.14, '#c2ccd8', 560, 'center', w * 0.88)
}

function drawRenovationNotice(c: Ink, w: number, h: number) {
  // Authentic 2026 Daimaru renovation aesthetic: matte warm-white #EDEAE3, cool-gray band #B8B9BC, teal #005F63
  c.fillStyle = '#edeae3'
  c.fillRect(0, 0, w, h)
  // Top dark-gray frame & Daimaru teal brand header
  c.fillStyle = '#4a4d52'
  c.fillRect(0, 0, w, h * 0.16)
  c.fillStyle = '#005f63'
  c.fillRect(0, h * 0.16, w, h * 0.045)
  label(c, '大丸梅田店   DAIMARU UMEDA', w * 0.5, h * 0.085, h * 0.085, '#f6f5f0', 740, 'center', w * 0.86)
  // Muted cool-gray status band (#B8B9BC) matching 4f_9f_daimaru_2026_renovation_directory_202607.jpg
  c.fillStyle = '#b8b9bc'
  c.fillRect(w * 0.05, h * 0.27, w * 0.9, h * 0.27)
  label(c, '4F・5F  改装中', w * 0.5, h * 0.41, h * 0.18, '#26282c', 820, 'center', w * 0.82)
  // Bilingual reopening notice + Atelier Future teal accent
  label(c, '2027年春 リニューアルオープン予定', w * 0.5, h * 0.66, h * 0.105, '#005f63', 740, 'center', w * 0.88)
  label(
    c,
    '4F・5F Under Renovation · Reopening Spring 2027',
    w * 0.5,
    h * 0.8,
    h * 0.078,
    '#4a4d52',
    620,
    'center',
    w * 0.88,
  )
  label(c, 'エスカレーターは 6F へ直通運転しております  /  Direct Escalator to 6F', w * 0.5, h * 0.92, h * 0.056, '#5c6066', 540, 'center', w * 0.9)
}

function drawRenovationPortalHeader(c: Ink, w: number, h: number) {
  c.fillStyle = '#edeae3'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#005f63'
  c.fillRect(0, 0, w, Math.max(5, Math.round(h * 0.1)))
  c.fillStyle = '#b8b9bc'
  c.fillRect(w * 0.04, h * 0.18, w * 0.92, h * 0.36)
  label(c, '4F・5F 改装中  →  6F 直通', w * 0.5, h * 0.37, h * 0.25, '#26282c', 820, 'center', w * 0.86)
  label(
    c,
    '4F・5F Under Renovation · Reopening Spring 2027 · Direct to 6F',
    w * 0.5,
    h * 0.76,
    h * 0.16,
    '#005f63',
    660,
    'center',
    w * 0.9,
  )
}

// ----------------------------------------------------------------------------
// 3. Floor Inlays & Ceilings (6F / 7F / 8F, Strictly Disjoint -> 0 Coplanar!)
// ----------------------------------------------------------------------------

function buildMidFloorInlays(main: Batch, y: DaimaruMidFloorY) {
  const dm = getMidMats()
  const pbr = oscRetailPbr()
  const inlayY = y + 0.01
  const h = 0.014
  const wells: Bounds2D[] = [
    ...daimaruMidEscalators.filter((e) => e.toY === y).map((e) => midEscalatorWellBox(e, 0.14)),
    // Exclude lift shafts & aprons cleanly so lift lobby threshold inlays stay 0-coplanar!
    {
      x0: DAIMARU_MID_LIFT_ZONES.eastApron.x0 - 0.2,
      x1: DAIMARU_MID_LIFT_ZONES.eastShaft.x1 + 0.2,
      z0: DAIMARU_MID_LIFT_ZONES.eastApron.z0 - 0.2,
      z1: DAIMARU_MID_LIFT_ZONES.eastApron.z1 + 0.2,
    },
    {
      x0: DAIMARU_MID_LIFT_ZONES.southExtApron.x0 - 0.2,
      x1: DAIMARU_MID_LIFT_ZONES.southExtApron.x1 + 0.2,
      z0: DAIMARU_MID_LIFT_ZONES.southExtApron.z0 - 0.2,
      z1: DAIMARU_MID_LIFT_ZONES.southExtShaft.z1 + 0.2,
    },
  ]

  if (y === 18) {
    // 6F: Warm-ivory main spine accent + Toki welcome marble medallion + HARBS mosaic & walnut cafe floor
    const ivoryStrips = subtractMidRects(
      [
        { x0: -52.0, x1: 44.0, z0: 68.8, z1: 71.4 },
        { x0: -2.9, x1: 2.9, z0: 63.7, z1: 95.8 },
      ],
      wells,
    )
    for (const r of ivoryStrips) {
      main.block((r.x0 + r.x1) / 2, inlayY, (r.z0 + r.z1) / 2, r.x1 - r.x0, h, r.z1 - r.z0, 0xffffff, dm.ivoryTile6f)
    }
    // HARBS geometric marble mosaic entrance threshold + dark-walnut cafe dining plank floor
    main.block(-55.8, inlayY, 105.0, 11.4, h, 2.4, 0xffffff, dm.harbsMosaicFloor)
    main.block(-55.8, inlayY, 112.5, 11.4, h, 12.2, 0xffffff, dm.darkWalnutFloor)
    // Subtle brass threshold inlay at 6F Toki-no-Hiroba entrance (z = 63.48)
    main.block(0, inlayY, 63.48, 5.7, h, 0.12, 0xd8b878, pbr.brushedBronze)
  } else if (y === 22) {
    // 7F: Soft warm-beige central spine + Art Gallery Umeda light oak plank floor!
    const beigeStrips = subtractMidRects(
      [
        { x0: -52.0, x1: 33.4, z0: 68.8, z1: 71.4 },
        { x0: -2.9, x1: 2.9, z0: 71.6, z1: 95.8 },
      ],
      wells,
    )
    for (const r of beigeStrips) {
      main.block((r.x0 + r.x1) / 2, inlayY, (r.z0 + r.z1) / 2, r.x1 - r.x0, h, r.z1 - r.z0, 0xffffff, dm.beigeTile7f)
    }
    // Art Gallery Umeda light wood-plank gallery floor (#CBB89E)
    main.block(39.3, inlayY, 78.3, 10.2, h, 12.4, 0xffffff, dm.naturalOakPlank)
    // Cacao Sampaka warm stone-beige cafe floor inlay
    main.block(-55.8, inlayY, 111.2, 11.2, h, 14.4, 0xffffff, dm.beigeTile7f)
  } else {
    // 8F: Masculine Light Natural-Oak Plank Flooring (#C9B393) across Golf, Men's & SE Panoramic Overlook!
    const oakZones = subtractMidRects(
      [
        { x0: 15.2, x1: 48.0, z0: 68.8, z1: 103.0 },
        { x0: -48.0, x1: 14.8, z0: 68.8, z1: 97.6 },
        { x0: 16.6, x1: 37.8, z0: 103.6, z1: 113.2 },
        { x0: 38.2, x1: 55.6, z0: 103.6, z1: 114.8 },
      ],
      wells,
    )
    for (const r of oakZones) {
      main.block((r.x0 + r.x1) / 2, inlayY, (r.z0 + r.z1) / 2, r.x1 - r.x0, h, r.z1 - r.z0, 0xffffff, dm.naturalOakPlank)
    }
    // Coffee Salon Rankan classic dark-walnut cafe plank floor
    main.block(-55.8, inlayY, 111.2, 11.2, h, 14.2, 0xffffff, dm.darkWalnutFloor)
  }
}

// Phase 5: Exact 8F→10F paired escalator ceiling holes (East / South / West) subtracted
// from the 8F ceiling (y ∈ [29.66, 29.80]) so all three 8F→10F flights rise cleanly.
const DAIMARU_8F_TO_10F_CEILING_HOLES: readonly Bounds2D[] = [
  { x0: 18.24, x1: 29.38, z0: 76.84, z1: 80.72 }, // East_8F_10F
  { x0: -14.76, x1: -4.01, z0: 98.94, z1: 102.9 }, // South_8F_10F
  { x0: -35.82, x1: -25.08, z0: 82.53, z1: 85.47 }, // West_8F_10F
] as const

function buildMidCeilingAndLighting(
  mainGroup: T.Group,
  main: Batch,
  detail: Batch,
  y: DaimaruMidFloorY,
) {
  const pbr = oscRetailPbr()
  const dm = getMidMats()
  const ceil = DAIMARU_MID_CEILINGS[y]
  const ceilH = ceil.top - ceil.underside
  const ceilMidY = (ceil.underside + ceil.top) / 2

  // Cut holes in 6F ceiling for 6F->7F, 7F ceiling for 7F->8F, and 8F ceiling for 8F->10F escalators!
  const upHoles: readonly Bounds2D[] = [
    ...daimaruMidEscalators.filter((e) => e.fromY === y).map((e) => midEscalatorWellBox(e, 0.12)),
    ...(y === 26 ? DAIMARU_8F_TO_10F_CEILING_HOLES : []),
  ]

  const mainCeilRects = subtractMidRects([DAIMARU_MID_MAIN_RECT], upHoles)
  const ceilMat = y === 22 ? dm.acousticCeil7f : pbr.matteWhiteCeiling
  const ceilTint = y === 18 ? 0xf6f3ee : y === 22 ? 0xffffff : 0xf2efe8

  for (const r of mainCeilRects) {
    main.block(
      (r.x0 + r.x1) / 2,
      ceilMidY,
      (r.z0 + r.z1) / 2,
      r.x1 - r.x0,
      ceilH,
      r.z1 - r.z0,
      ceilTint,
      ceilMat,
    )
  }

  // 6F ONLY Toki-no-Hiroba threshold ceiling (strictly disjoint z ∈ [61.92, 63.39])
  if (y === 18) {
    const t = DAIMARU_6F_TOKI_THRESHOLD
    main.block(
      (t.x0 + t.x1) / 2,
      ceilMidY,
      (t.z0 + 63.39) / 2,
      t.x1 - t.x0,
      ceilH,
      63.39 - t.z0,
      ceilTint,
      pbr.matteWhiteCeiling,
    )
  }

  // Disjoint South Bay, SW Cafe Alcove & SE Stepped Wing ceiling slabs
  for (const r of [DAIMARU_MID_SOUTH_BAY, DAIMARU_MID_SW_CAFE_ALCOVE, DAIMARU_MID_SE_STEPPED_WING]) {
    const isHarbsCoffered = y === 18 && r === DAIMARU_MID_SW_CAFE_ALCOVE
    const useAcoustic = y === 22 && r !== DAIMARU_MID_SW_CAFE_ALCOVE
    main.block(
      (r.x0 + r.x1) / 2,
      ceilMidY,
      (r.z0 + r.z1) / 2,
      r.x1 - r.x0,
      ceilH,
      r.z1 - r.z0,
      isHarbsCoffered ? 0xebe3d4 : useAcoustic ? 0xffffff : ceilTint,
      useAcoustic ? dm.acousticCeil7f : pbr.matteWhiteCeiling,
    )
  }

  // Smooth disjoint 13-vertex ExtrudeGeometry ceiling cap over SE Curved Glass Overlook (0 coplanar!)
  const shape = new T.Shape(DAIMARU_MID_SE_CURVED_CEIL_POLY.map(([x, z]) => new T.Vector2(x, -z)))
  const capGeo = new T.ExtrudeGeometry(shape, { depth: ceilH, bevelEnabled: false })
  capGeo.rotateX(-halfPi)
  const capMesh = new T.Mesh(capGeo, ceilMat)
  capMesh.name = `Daimaru ${y === 18 ? '6F' : y === 22 ? '7F' : '8F'} SE Curved Ceiling`
  capMesh.position.y = ceil.underside
  capMesh.userData.drawDistance = 105
  mainGroup.add(capMesh)

  // Recessed 3000K warm circular downlights across retail halls (strictly skipping holes & reserved 8F zones!)
  const skipBoxes: readonly Bounds2D[] = [
    ...upHoles,
    ...(y === 26 ? daimaru8fFutureEscZones : []),
    // Skip Art Gallery Umeda on 7F (uses matte-black tracklights!)
    ...(y === 22 ? [{ x0: 33.8, x1: 44.8, z0: 71.6, z1: 85.0 }] : []),
    // Skip HARBS coffered ceiling zone on 6F (uses crystal chandeliers!)
    ...(y === 18 ? [{ x0: -62.2, x1: -49.5, z0: 103.4, z1: 119.2 }] : []),
  ]
  const inAny = (x: number, z: number, boxes: readonly Bounds2D[]) =>
    boxes.some((b) => x >= b.x0 - 0.5 && x <= b.x1 + 0.5 && z >= b.z0 - 0.5 && z <= b.z1 + 0.5)

  for (let x = -54; x <= 50; x += 6.5) {
    for (const lz of [70.0, 80.5, 90.0, 96.8, 105.0]) {
      if (inAny(x, lz, skipBoxes)) continue
      detail.block(x, ceil.underside - 0.018, lz, 0.24, 0.024, 0.24, 0xfff0d4, glow, 0, 0, 0, discGeo)
    }
  }
  // 7F Matte-Black Track Lighting Rails & Directional Spotlight Canisters across Art Gallery Umeda
  // and 7F main luxury handbag / boutique promenades (strictly disjoint Y below 25.582 -> 0 coplanar!)
  if (y === 22) {
    const railY = ceil.underside - 0.068 // [25.531, 25.573], strictly below cove [25.582, 25.614]
    const canY = ceil.underside - 0.132 // [25.454, 25.522]
    const lensY = ceil.underside - 0.176 // [25.438, 25.450]
    for (const gx of [35.8, 39.3, 42.8]) {
      detail.block(gx, railY, 78.3, 0.055, 0.042, 10.8, 0x1e2024, pbr.darkCharcoalFrame)
      for (let gz = 73.6; gz <= 83.0; gz += 1.88) {
        detail.block(gx, canY, gz, 0.092, 0.068, 0.092, 0x202226, pbr.darkCharcoalFrame, 0, 0.24, 0, cylGeo)
        detail.block(gx, lensY, gz, 0.072, 0.012, 0.072, 0xfff3d8, glow, 0, 0, 0, discGeo)
      }
    }
    const trackRuns: readonly [x0: number, x1: number, z: number][] = [
      [-48.0, -37.2, 85.4],
      [-23.5, -1.6, 85.4],
      [1.6, 16.8, 85.4],
      [-48.0, -1.6, 94.2],
      [1.6, 32.0, 94.2],
      [-42.0, -1.6, 73.8],
      [1.6, 17.0, 73.8],
    ]
    for (const [tx0, tx1, tz] of trackRuns) {
      const tw = tx1 - tx0
      const tcx = (tx0 + tx1) / 2
      detail.block(tcx, railY, tz, tw, 0.042, 0.055, 0x1e2024, pbr.darkCharcoalFrame)
      for (let sx = tx0 + 1.4; sx <= tx1 - 1.2; sx += 3.2) {
        detail.block(sx, canY, tz, 0.088, 0.068, 0.088, 0x202226, pbr.darkCharcoalFrame, 0, 0, 0.18, cylGeo)
        detail.block(sx, lensY, tz, 0.068, 0.012, 0.068, 0xfff1d2, glow, 0, 0, 0, discGeo)
      }
    }
  }
  // Curved-glass SE Overlook warm accent downlights following the arc
  for (const [lx, lz] of [
    [42.0, 109.5],
    [48.5, 111.5],
    [53.8, 106.5],
    [53.0, 113.5],
    [45.5, 117.2],
  ] as const) {
    detail.block(lx, ceil.underside - 0.018, lz, 0.24, 0.024, 0.24, 0xfff0d4, glow, 0, 0, 0, discGeo)
  }
  // Slim warm linear architectural cove strip guiding Central N-S spine (6F–8F)
  main.block(0, ceil.underside - 0.022, 81.5, 0.22, 0.032, 26.0, 0xfff0d4, glow)
}

// ----------------------------------------------------------------------------
// 4. Escalator Architecture + Authentic 2026 "4F・5F 改装中" Hoarding Shafts
// ----------------------------------------------------------------------------

function buildMidEscalator(
  lowerBatch: Batch,
  upperBatch: Batch,
  hoardingBatch: Batch | null,
  e: DaimaruMidEscalatorSpec,
  lowerCeilY: number,
  upperCeilY: number,
  atlasLower: OscSignAtlas,
  atlasUpper: OscSignAtlas,
  atlasHoarding: OscSignAtlas,
) {
  const pbr = oscRetailPbr()
  const dm = getMidMats()
  const ramp = daimaruMidRamps.find(
    (r) =>
      r.from.y === e.fromY &&
      Math.abs(r.from.x - e.from[0]) < 0.05 &&
      Math.abs(r.to.x - e.to[0]) < 0.05,
  )
  if (!ramp) return

  const angle = Math.atan2(ramp.dx, ramp.dz)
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

  // A. For 3F -> 6F: Authentic "4F・5F 改装中" Renovation Hoarding Pass-Through Shaft!
  //    Strictly outside +/- r.w ride width & strictly >= y = 14.65 (3F headroom clear!)
  //    and end-header strictly >= y = 15.80 (3.80 m boarding headroom -> 0 grid obstructions!).
  if (e.fromY === 12 && hoardingBatch) {
    const shaftY0 = 14.65
    const shaftY1 = 17.96
    const shaftH = shaftY1 - shaftY0
    const shaftMidY = (shaftY0 + shaftY1) / 2
    const wallT = 0.1
    const wallLen = ramp.length + 0.28

    for (const s of [-1, 1]) {
      const vCore = s * (ramp.w + 0.14) // spans [r.w + 0.09, r.w + 0.19], strictly clear of escalator & ceiling cut!
      // Outer architectural hoarding flank using addOscHoarding (facing outward toward 3F hall)
      const [ox, oz] = (() => {
        const p = rampPoint(ramp, ramp.length / 2, vCore)
        return [p.x, p.z]
      })()
      // RotY so addOscHoarding local +Z points OUTWARD away from shaft center (along +s * right-normal)
      const outwardRot = angle + (s > 0 ? halfPi : -halfPi)
      addOscHoarding(hoardingBatch, {
        x: ox,
        y: shaftY0,
        z: oz,
        length: wallLen,
        height: shaftH,
        rotY: outwardRot,
        depth: wallT,
        variant: 'renovation',
        brand: '大丸梅田店  DAIMARU UMEDA',
        title: '4F・5F 改装中',
        subtitle: '2027年春リニューアル予定',
        note: '4F・5F UNDER RENOVATION · REOPENING SPRING 2027',
        sides: 'front',
        signCount: 2,
      })

      // Inward-facing sleek matte warm-white gypsum lining & dark-gray trim + bilingual teal/gray notices
      // facing passengers riding UP & DOWN through the 4F/5F closed floors!
      const vInner = s * (ramp.w + 0.064) // >= 0.064 m outside escalator outer handrail edge, disjoint from core!
      const inwardRot = angle + (s > 0 ? -halfPi : halfPi)
      place(hoardingBatch, ramp.length / 2, shaftY0 + 0.07, vInner, 0.018, 0.14, wallLen - 0.04, 0xffffff, dm.hoardingTrimGray)
      place(hoardingBatch, ramp.length / 2, shaftY1 - 0.07, vInner, 0.018, 0.14, wallLen - 0.04, 0xffffff, dm.hoardingTrimGray)
      place(hoardingBatch, ramp.length / 2, shaftMidY, vInner + s * 0.014, 0.012, shaftH - 0.3, wallLen - 0.04, 0xffffff, dm.hoardingGypsum)
      // Two crisp bilingual "4F・5F 改装中" renovation graphics along each inner shaft wall
      for (const frac of [0.3, 0.7]) {
        const gp = rampPoint(ramp, ramp.length * frac, s * (ramp.w + 0.036))
        const gy = 15.65 + frac * 1.15
        atlasHoarding.stamp('4f5f-hoarding-notice', gp.x, gy, gp.z, inwardRot)
      }
    }

    // Foot end-header closing 4F/5F renovation shaft strictly above boarding headroom (y ∈ [15.80, 17.96]!)
    const headY0 = 15.8
    const headH = shaftY1 - headY0
    const headMidY = (headY0 + shaftY1) / 2
    const endSpan = ramp.w * 2 + 0.38
    place(hoardingBatch, -0.14, headMidY, 0, endSpan, headH, 0.12, 0xffffff, dm.hoardingGypsum)
    place(hoardingBatch, -0.14, headY0 + 0.06, 0, endSpan + 0.04, 0.12, 0.16, 0xffffff, dm.hoardingTrimGray)
    const hpOut = rampPoint(ramp, -0.228, 0)
    atlasHoarding.stamp('4f5f-shaft-header', hpOut.x, headMidY, hpOut.z, angle + pi)

    // Head end plenum collar strictly BELOW 6F floor (y ∈ [17.14, 17.96], 0 intrusion onto 6F!)
    place(hoardingBatch, ramp.length + 0.14, 17.55, 0, endSpan, 0.82, 0.12, 0xffffff, dm.hoardingGypsum)
  } else {
    // B. 6F->7F & 7F->8F clean champagne-limestone & brushed-bronze ceiling plenum collar
    const t = 0.1
    const yLo = lowerCeilY - 0.02
    const yHi = e.toY - 0.02
    const apronH = Math.max(0.18, yHi - yLo)
    const yMid = (yLo + yHi) / 2
    const spanU = ramp.length + t * 2
    const spanV = ramp.w * 2 + t * 2
    for (const s of [-1, 1]) {
      place(lowerBatch, ramp.length / 2, yMid, s * (ramp.w + 0.09), t, apronH, spanU, 0xf2ebe0, pbr.champagneLimestone)
      place(lowerBatch, ramp.length / 2, yLo + 0.024, s * (ramp.w + 0.16), 0.12, 0.048, spanU + 0.18, 0xffffff, pbr.brushedBronze)
      place(lowerBatch, ramp.length / 2, yLo + 0.075, s * (ramp.w + 0.02), 0.022, 0.032, ramp.length - 0.3, warm, glow)
    }
    for (const u of [-0.09, ramp.length + 0.09]) {
      place(lowerBatch, u, yMid, 0, spanV, apronH, t, 0xf2ebe0, pbr.champagneLimestone)
    }
  }

  // Yellow safety comb approach strips at both landings (disjoint at y + 0.012!)
  place(lowerBatch, -0.92, e.fromY + 0.012, 0, ramp.w * 1.86, 0.012, 0.24, 0xe8b92e, steel)
  place(upperBatch, ramp.length + 0.92, e.toY + 0.012, 0, ramp.w * 1.86, 0.012, 0.24, 0xe8b92e, steel)

  // Crisp bilingual hanging directional blades (never overlapping stacked flights!)
  const bladeW = 2.46
  const bladeH = 0.44
  const lowSignY = e.fromY === 12 ? 15.32 : e.fromY + 3.06
  const upSignY = e.toY === 26 ? e.toY + 3.1 : e.toY + 3.06

  const lowP = rampPoint(ramp, -1.25, 0)
  const upP = rampPoint(ramp, ramp.length + 1.25, 0)

  const lowTargetBatch = e.fromY === 12 && hoardingBatch ? hoardingBatch : lowerBatch
  lowTargetBatch.block(lowP.x, lowSignY, lowP.z, bladeW + 0.08, bladeH + 0.06, 0.1, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame, angle)
  const lowRodH = Math.max(0.14, lowerCeilY - (lowSignY + bladeH / 2 + 0.03))
  for (const s of [-0.86, 0.86]) {
    const rp = rampPoint(ramp, -1.25, s)
    lowTargetBatch.block(rp.x, lowSignY + bladeH / 2 + 0.03 + lowRodH / 2, rp.z, 0.03, lowRodH, 0.03, 0xffffff, pbr.brushedAluminum)
  }
  const lowFrontP = rampPoint(ramp, -1.25 - 0.062, 0)
  const lowBackP = rampPoint(ramp, -1.25 + 0.062, 0)
  atlasLower.stamp(`esc-${e.id}-up`, lowFrontP.x, lowSignY, lowFrontP.z, angle + pi)
  atlasLower.stamp(`esc-${e.id}-low-back`, lowBackP.x, lowSignY, lowBackP.z, angle)

  upperBatch.block(upP.x, upSignY, upP.z, bladeW + 0.08, bladeH + 0.06, 0.1, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame, angle)
  const upRodH = Math.max(0.14, upperCeilY - (upSignY + bladeH / 2 + 0.03))
  for (const s of [-0.86, 0.86]) {
    const rp = rampPoint(ramp, ramp.length + 1.25, s)
    upperBatch.block(rp.x, upSignY + bladeH / 2 + 0.03 + upRodH / 2, rp.z, 0.03, upRodH, 0.03, 0xffffff, pbr.brushedAluminum)
  }
  const upFrontP = rampPoint(ramp, ramp.length + 1.25 + 0.062, 0)
  const upBackP = rampPoint(ramp, ramp.length + 1.25 - 0.062, 0)
  atlasUpper.stamp(`esc-${e.id}-down`, upFrontP.x, upSignY, upFrontP.z, angle)
  atlasUpper.stamp(`esc-${e.id}-up-back`, upBackP.x, upSignY, upBackP.z, angle + pi)
}

// ----------------------------------------------------------------------------
// 5. Shaded Architectural Retail Boutiques (6F / 7F / 8F — NO Blown-Out Glow!)
// ----------------------------------------------------------------------------

function faceRot(dir: DaimaruFaceDir): number {
  if (dir === 'south') return 0
  if (dir === 'north') return pi
  if (dir === 'east') return halfPi
  return -halfPi
}

function buildMidShop(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  s: DaimaruMidShopSpec,
) {
  const pbr = oscRetailPbr()
  const dm = getMidMats()
  const y0 = s.y
  const cx = (s.x0 + s.x1) / 2
  const cz = (s.z0 + s.z1) / 2
  const w = s.x1 - s.x0
  const d = s.z1 - s.z0
  const h = s.height

  const isGolf = s.theme === 'golfNavy'
  const isDark =
    s.theme === 'charcoalGallery' ||
    s.theme === 'tumiSlate' ||
    s.theme === 'porterOrange' ||
    s.theme === 'paulSmith' ||
    s.theme === 'britCheck'
  const isWalnut =
    s.theme === 'warmWalnut' ||
    s.theme === 'shoeMahogany' ||
    s.theme === 'vipLounge' ||
    s.theme === 'restroomPortal'

  const bodyMat = isGolf
    ? pbr.warmOak
    : isDark
      ? pbr.darkCharcoalFrame
      : isWalnut
        ? pbr.walnut
        : s.theme === 'forestOlive' || s.theme === 'heritageGreen' || s.theme === 'lacosteGreen'
          ? dm.forestOliveWall
          : s.theme === 'outdoorTimber'
            ? pbr.warmOak
            : s.theme === 'luggageSilver'
              ? pbr.brushedAluminum
              : pbr.champagneLimestone

  const bodyTint =
    s.theme === 'minimalIvory' || s.theme === 'boldWhite' || s.theme === 'eventGallery'
      ? 0xf6f3ec
      : s.theme === 'softBlush' || s.theme === 'babySalon'
        ? 0xf5ece8
        : s.theme === 'pastelMint'
          ? 0xeaf2ee
          : s.theme === 'mikiRed'
            ? 0xf6f1e8
            : 0xffffff

  // Recessed main structural volume (inset 0.10 m from face so fascia/piers stay strictly disjoint!)
  main.block(cx, y0 + h / 2, cz, Math.max(0.4, w - 0.14), h - 0.08, Math.max(0.4, d - 0.14), bodyTint, bodyMat)
  // Top crown molding strictly above body (y ∈ [y0+h-0.078, y0+h], disjoint!)
  const crownMat = isGolf ? dm.golfNavyLacquer : isDark ? pbr.brushedAluminum : pbr.brushedBronze
  main.block(cx, y0 + h - 0.036, cz, w - 0.04, 0.072, d - 0.04, 0xffffff, crownMat)

  const faces = s.secondaryFront ? [s.front, s.secondaryFront] : [s.front]
  for (const face of faces) {
    const rotY = faceRot(face)
    const isZ = face === 'north' || face === 'south'
    const span = isZ ? w : d
    const outX = face === 'east' ? s.x1 : face === 'west' ? s.x0 : cx
    const outZ = face === 'south' ? s.z1 : face === 'north' ? s.z0 : cz
    const nx = face === 'east' ? 1 : face === 'west' ? -1 : 0
    const nz = face === 'south' ? 1 : face === 'north' ? -1 : 0

    // Header fascia beam (y ∈ [y0 + 2.66, y0 + 3.24])
    const fasciaY = y0 + 2.95
    const fasciaH = 0.56
    const headerMat = isGolf
      ? dm.golfNavyLacquer
      : isDark
        ? pbr.darkCharcoalFrame
        : isWalnut
          ? pbr.walnut
          : pbr.champagneLimestone
    const trimMat = isDark || isGolf || s.theme === 'luggageSilver' ? pbr.darkCharcoalFrame : pbr.brushedBronze

    main.block(
      isZ ? cx : outX - nx * 0.06,
      fasciaY,
      isZ ? outZ - nz * 0.06 : cz,
      isZ ? span - 0.02 : 0.1,
      fasciaH,
      isZ ? 0.1 : span - 0.02,
      0xffffff,
      headerMat,
    )
    // Slim warm architectural cove under fascia header
    detail.block(
      isZ ? cx : outX - nx * 0.02,
      fasciaY - fasciaH / 2 - 0.02,
      isZ ? outZ - nz * 0.02 : cz,
      isZ ? span - 0.4 : 0.024,
      0.026,
      isZ ? 0.024 : span - 0.4,
      0xffecc8,
      glow,
    )
    // Packed OscSignAtlas fascia proud by +0.026 m of header face
    atlas.stamp(
      `shop-${s.id}-${face}`,
      isZ ? cx : outX + nx * 0.018,
      fasciaY,
      isZ ? outZ + nz * 0.018 : cz,
      rotY,
    )

    // Flanking architectural jamb piers (y ∈ [y0, y0 + 2.64], disjoint from fascia!)
    const bayCount = Math.max(1, Math.min(4, Math.floor((span - 0.4) / 2.8)))
    const bayW = (span - 0.36) / bayCount
    for (let i = 0; i <= bayCount; i++) {
      const off = -span / 2 + 0.18 + i * bayW
      const px = isZ ? cx + off : outX - nx * 0.05
      const pz = isZ ? outZ - nz * 0.05 : cz + off
      main.block(
        px,
        y0 + 1.32,
        pz,
        isZ ? 0.18 : 0.1,
        2.62,
        isZ ? 0.1 : 0.18,
        0xffffff,
        isGolf ? pbr.warmOak : trimMat,
      )
    }

    // Shaded showroom alcoves with grounded apparel racks / golf bags / handbags / shoes
    const displayColors = isGolf
      ? [0x1b2a4a, 0xd43838, 0xf4f2ec, 0x26282c]
      : s.y === 18
        ? [0xe8dcd0, 0x2a3448, 0xc89e8c, 0x423a36]
        : s.y === 22
          ? [0x5c3824, 0x1e4836, 0xd4a45a, 0x222428]
          : [0x262a34, 0x5c3e2b, 0x2b4634, 0xc8a468]

    for (let i = 0; i < bayCount; i++) {
      const bo = -span / 2 + 0.18 + (i + 0.5) * bayW
      const bx = isZ ? cx + bo : outX - nx * 0.05
      const bz = isZ ? outZ - nz * 0.05 : cz + bo
      const vw = Math.max(1.0, bayW - 0.28)

      // Shaded warm showcase backdrop (NO blown-out white glow slab!) + slim top LED strip
      main.block(
        bx - nx * 0.032,
        y0 + 1.32,
        bz - nz * 0.032,
        isZ ? vw : 0.03,
        2.44,
        isZ ? 0.03 : vw,
        isGolf ? 0xe4d4bc : 0xebe4d8,
        isGolf ? pbr.warmOak : pbr.champagneLimestone,
      )
      detail.block(
        bx - nx * 0.008,
        y0 + 2.52,
        bz - nz * 0.008,
        isZ ? vw - 0.16 : 0.02,
        0.028,
        isZ ? 0.02 : vw - 0.16,
        0xfff0d4,
        glow,
      )
      // Grounded plinth & horizontal garment rail / charcoal shelving inside showcase
      detail.block(
        bx + nx * 0.004,
        y0 + 0.22,
        bz + nz * 0.004,
        isZ ? vw - 0.2 : 0.06,
        0.44,
        isZ ? 0.06 : vw - 0.2,
        isGolf ? 0x26282c : 0xeae2d4,
        isGolf ? pbr.darkCharcoalFrame : pbr.travertine,
      )
      detail.block(
        bx + nx * 0.006,
        y0 + 1.94,
        bz + nz * 0.006,
        isZ ? vw - 0.28 : 0.04,
        0.04,
        isZ ? 0.04 : vw - 0.28,
        0x26282c,
        pbr.darkCharcoalFrame,
      )
      // Merchandise silhouettes (hanging garments / golf caddy bags / leather handbags)
      const count = Math.min(3, Math.max(2, Math.floor(vw / 0.85)))
      for (let k = 0; k < count; k++) {
        const io = ((k + 0.5) / count - 0.5) * (vw - 0.55)
        const ix = isZ ? bx + io : bx + nx * 0.012
        const iz = isZ ? bz + nz * 0.012 : bz + io
        const col = displayColors[(i + k) % displayColors.length]
        if (isGolf) {
          // Upright cylindrical golf caddy bag on plinth + hanging golf polo above
          detail.block(ix, y0 + 0.82, iz, 0.22, 0.72, 0.22, col, steel, 0, 0, 0, cylGeo)
          detail.block(ix, y0 + 1.56, iz, isZ ? 0.34 : 0.04, 0.58, isZ ? 0.04 : 0.34, displayColors[(i + k + 1) % 4], steel)
        } else {
          // Hanging fashion garment / leather handbag + upper accessory box
          detail.block(ix, y0 + 1.44, iz, isZ ? 0.32 : 0.04, 0.78, isZ ? 0.04 : 0.32, col, steel)
          detail.block(ix, y0 + 0.62, iz, isZ ? 0.28 : 0.05, 0.32, isZ ? 0.05 : 0.28, displayColors[(i + k + 2) % 4], steel)
        }
      }
      // Clear architectural glass front pane
      main.block(
        bx + nx * 0.036,
        y0 + 1.32,
        bz + nz * 0.036,
        isZ ? vw : 0.02,
        2.48,
        isZ ? 0.02 : vw,
        0xbad4de,
        pbr.clearGlass,
      )
    }
  }
}

// ----------------------------------------------------------------------------
// 6. Hero Showpiece Builders (Matched to All 18 Archived Photos in #313!)
// ----------------------------------------------------------------------------

function build6fTokiWelcomePortal(main: Batch, atlas6f: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const y0 = DAIMARU_6F_Y
  // Lifted champagne-bronze transom spanning [-3.24, +3.24] at z = 63.52 (clears outer y=20.89 crossbar!)
  main.block(0, y0 + 3.28, 63.52, 6.48, 0.56, 0.28, 0x2c2520, pbr.darkCharcoalFrame)
  main.block(0, y0 + 2.98, 63.52, 6.52, 0.04, 0.32, 0xffffff, pbr.brushedBronze)
  main.block(0, y0 + 3.58, 63.52, 6.52, 0.04, 0.32, 0xffffff, pbr.brushedBronze)
  main.block(0, y0 + 2.94, 63.52, 5.7, 0.028, 0.08, 0xfff0d4, glow)
  // North face welcomes players walking in from 5F Toki-no-Hiroba; South face directs back to Toki Plaza!
  atlas6f.stamp('6f-toki-transom-in', 0, y0 + 3.28, 63.354, pi)
  atlas6f.stamp('6f-toki-transom-out', 0, y0 + 3.28, 63.686, 0)
}

function build6fHeroSetpieces(main: Batch, detail: Batch, atlas6f: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const dm = getMidMats()
  const y0 = DAIMARU_6F_Y

  // 1. EXPO 2025 OFFICIAL STORE DAIMARU UMEDA (Myaku-Myaku + "ありがとう" Neon Pavilion Frame!)
  // Back wall: [-24.6, -14.4] x [94.0, 95.4]; Plinth: [-21.0, -18.0] x [89.4, 91.4]
  {
    const px = -19.5
    const pz = 90.4
    // Matte-black display plinth (grounded at y0, height 0.88 m)
    main.block(px, y0 + 0.44, pz, 2.96, 0.88, 1.96, 0x1e1f22, pbr.darkCharcoalFrame)
    atlas6f.stamp('6f-expo-plinth-front', px, y0 + 0.44, 89.394, pi)
    atlas6f.stamp('6f-expo-plinth-front', px, y0 + 0.44, 91.406, 0)

    // Matte-black square-tube pavilion frame rising around plinth to y0 + 3.16 (4 corners + top rails!)
    for (const sx of [-1.42, 1.42]) {
      for (const sz of [-0.92, 0.92]) {
        main.block(px + sx, y0 + 2.0, pz + sz, 0.075, 2.24, 0.075, 0x1a1c20, pbr.darkCharcoalFrame)
      }
      main.block(px + sx, y0 + 3.16, pz, 0.075, 0.075, 1.92, 0x1a1c20, pbr.darkCharcoalFrame)
    }
    for (const sz of [-0.92, 0.92]) {
      main.block(px, y0 + 3.16, pz + sz, 2.92, 0.075, 0.075, 0x1a1c20, pbr.darkCharcoalFrame)
    }
    // Slim & lifted glowing white neon "ありがとう" banner cleanly above Myaku-Myaku's head!
    main.block(px, y0 + 2.88, pz - 0.82, 2.52, 0.44, 0.056, 0x181a1e, pbr.darkCharcoalFrame)
    atlas6f.stamp('6f-expo-arigato', px, y0 + 2.88, pz - 0.874, pi)
    atlas6f.stamp('6f-expo-arigato', px, y0 + 2.88, pz - 0.766, 0)

    // Taller bronze cylindrical pedestal (#8A6B3E) resting cleanly on plinth top (y0 + 0.88..1.38)
    main.block(px, y0 + 1.13, pz, 0.84, 0.5, 0.84, 0x8a6b3e, pbr.brushedBronze, 0, 0, 0, cylGeo)
    // Raised (+0.14 m) Sculpted 3D Blue/Red Myaku-Myaku Centerpiece Statue standing proudly in frame!
    detail.block(px - 0.14, y0 + 1.54, pz, 0.16, 0.34, 0.18, 0xffffff, dm.expoBlue, 0, 0, 0, cylGeo)
    detail.block(px + 0.14, y0 + 1.54, pz, 0.16, 0.34, 0.18, 0xffffff, dm.expoBlue, 0, 0, 0, cylGeo)
    detail.block(px, y0 + 1.86, pz, 0.46, 0.48, 0.32, 0xffffff, dm.expoBlue, 0, 0, 0, orbGeo)
    // Blue waving arms
    detail.block(px - 0.36, y0 + 1.96, pz, 0.14, 0.34, 0.14, 0xffffff, dm.expoBlue, 0, 0, 0.6, cylGeo)
    detail.block(px + 0.36, y0 + 1.96, pz, 0.14, 0.34, 0.14, 0xffffff, dm.expoBlue, 0, 0, -0.6, cylGeo)
    // Blue inner face + crisp white crescent smile
    detail.block(px, y0 + 2.32, pz, 0.44, 0.42, 0.28, 0xffffff, dm.expoBlue, 0, 0, 0, orbGeo)
    detail.block(px, y0 + 2.28, pz - 0.15, 0.22, 0.11, 0.04, 0xffffff, glow)
    // Iconic 10-blob crimson cell ring around head with bright white/cobalt eyes!
    const ringCount = 10
    for (let i = 0; i < ringCount; i++) {
      const a = (i / ringCount) * pi * 2
      const rx = px + Math.cos(a) * 0.35
      const ry = y0 + 2.32 + Math.sin(a) * 0.35
      const rBlob = i % 2 === 0 ? 0.23 : 0.18
      detail.block(rx, ry, pz, rBlob, rBlob, rBlob, 0xffffff, dm.expoRed, 0, 0, 0, orbGeo)
      if (i % 2 === 0) {
        detail.block(rx, ry, pz - rBlob * 0.44, rBlob * 0.52, rBlob * 0.52, 0.04, 0xffffff, glow, 0, 0, 0, discGeo)
        detail.block(rx, ry, pz - rBlob * 0.52, rBlob * 0.25, rBlob * 0.25, 0.03, 0xffffff, dm.expoBlue, 0, 0, 0, discGeo)
      }
    }
  }

  // 2. HARBS SW Flagship Cafe — Brushed-Stainless Scroll Filigree Portal, Dark-Walnut Coffered Beams & Crystal Chandeliers
  {
    // Continuous brushed-stainless scroll filigree fascia portal across north entrance (x ∈ [-61.8, -49.8], z = 103.95)
    main.block(-55.8, y0 + 3.04, 103.95, 11.96, 0.78, 0.26, 0xc2c5c8, pbr.brushedAluminum)
    main.block(-55.8, y0 + 2.63, 103.95, 11.8, 0.03, 0.08, 0xfff0d0, glow)
    atlas6f.stamp('6f-harbs-fascia', -55.8, y0 + 3.04, 103.794, pi)
    atlas6f.stamp('6f-harbs-fascia', -55.8, y0 + 3.04, 104.106, 0)

    // Dark-walnut coffered beams in warm relief against the light cream ceiling infill (6f_harbs_storefront_cafe_official.jpg)
    for (const bz of [107.2, 111.0, 114.8, 118.2]) {
      detail.block(-55.8, y0 + 3.52, bz, 11.6, 0.14, 0.22, 0x4a3222, pbr.walnut)
    }
    for (const bx of [-58.8, -55.8, -52.8]) {
      detail.block(bx, y0 + 3.52, 112.7, 0.22, 0.14, 11.2, 0x4a3222, pbr.walnut)
    }

    // Four fuller warm brass-and-crystal chandeliers illuminating HARBS seating & cake counter
    for (const [cx, cz] of [
      [-57.6, 108.8],
      [-59.2, 111.8],
      [-59.2, 115.6],
      [-53.6, 115.4],
    ] as const) {
      detail.block(cx, y0 + 3.3, cz, 0.036, 0.44, 0.036, 0xd4b06a, pbr.brushedBronze, 0, 0, 0, cylGeo)
      detail.block(cx, y0 + 3.02, cz, 0.72, 0.05, 0.72, 0xd4b06a, pbr.brushedBronze, 0, 0, 0, discGeo)
      detail.block(cx, y0 + 2.88, cz, 0.26, 0.14, 0.26, 0xfff2d2, glow, 0, 0, 0, orbGeo)
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * pi * 2
        detail.block(cx + Math.cos(a) * 0.32, y0 + 3.12, cz + Math.sin(a) * 0.32, 0.065, 0.14, 0.065, 0xfff4d4, glow, 0, 0, 0, cylGeo)
      }
    }

    // Bright arched SW cream-ivory window mullions along z = 118.92 (inside hollowed westStone!)
    main.block(-55.8, y0 + 0.52, 118.94, 11.8, 1.04, 0.18, 0xede7d8, pbr.champagneLimestone)
    main.block(-55.8, y0 + 2.26, 118.96, 11.6, 2.4, 0.04, 0xc8dfe8, pbr.clearGlass)
    for (const mx of [-60.4, -57.4, -54.4, -51.4]) {
      detail.block(mx, y0 + 2.26, 118.9, 0.12, 2.42, 0.14, 0xede7d8, pbr.champagneLimestone)
    }
  }
}

function build7fHeroSetpieces(main: Batch, detail: Batch, atlas7f: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const y0 = DAIMARU_7F_Y

  // 1. NE Art Gallery Umeda — Matte-Black Ceiling Spotlight Tracks, Portal Header & 4 Curated Artworks
  {
    // Portal header beam along open west edge x = 34.15 (y0 + 3.04..3.52, clear headroom 3.0 m!)
    main.block(34.15, y0 + 3.24, 78.3, 0.18, 0.56, 12.6, 0x26282c, pbr.darkCharcoalFrame)
    atlas7f.stamp('7f-art-portal', 34.034, y0 + 3.24, 78.3, -halfPi)

    // Two matte-black suspended spotlight track rails studded with cylindrical black track canisters!
    for (const tx of [36.8, 41.4]) {
      main.block(tx, y0 + 3.36, 78.3, 0.06, 0.06, 10.6, 0x1e2024, pbr.darkCharcoalFrame)
      for (const rz of [74.0, 78.3, 82.6]) {
        detail.block(tx, y0 + 3.49, rz, 0.025, 0.22, 0.025, 0x1e2024, pbr.darkCharcoalFrame)
      }
      for (let i = 0; i < 6; i++) {
        const sz = 73.6 + i * 1.88
        detail.block(tx, y0 + 3.24, sz, 0.09, 0.17, 0.12, 0x1c1e22, pbr.darkCharcoalFrame, 0.35, 0.45)
        detail.block(tx + 0.04, y0 + 3.16, sz, 0.06, 0.03, 0.06, 0xfff3d8, glow, 0, 0, 0, discGeo)
      }
    }

    // Four curated contemporary paintings mounted proud of the pale gray gallery walls!
    atlas7f.stamp('7f-art-canvas-1', 37.6, y0 + 1.86, 72.226, 0)
    atlas7f.stamp('7f-art-canvas-2', 41.4, y0 + 1.86, 72.226, 0)
    atlas7f.stamp('7f-art-canvas-3', 44.174, y0 + 1.86, 76.6, -halfPi)
    atlas7f.stamp('7f-art-canvas-4', 44.174, y0 + 1.86, 81.0, -halfPi)
  }

  // 2. SW Cacao Sampaka — Tall White Roller Blinds & Deep Stone-Pier Window Framing at SW Overlook
  {
    for (const bx of [-59.4, -56.0, -52.6]) {
      // Half-drawn off-white linen roller blinds at upper half of SW window (7f_cacao_sampaka_window_overlook_202611.jpg)
      main.block(bx, y0 + 2.66, 118.92, 2.86, 1.48, 0.04, 0xf2eee4, pbr.matteWhiteCeiling)
      detail.block(bx, y0 + 1.9, 118.9, 2.88, 0.04, 0.05, 0xc8ced4, pbr.brushedAluminum)
    }
    for (const px of [-61.2, -57.7, -54.3, -50.8]) {
      main.block(px, y0 + 2.24, 118.94, 0.24, 2.52, 0.22, 0x7a7874, pbr.travertine)
    }
  }
}

function build8fHeroSetpieces(mainGroup: T.Group, main: Batch, detail: Batch, atlas8f: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const dm = getMidMats()
  const y0 = DAIMARU_8F_Y

  // SW Coffee Salon Rankan — Widened Smooth Rounded-Arch Warm-Ivory Entrance (x ∈ [-60.2, -51.6]),
  // Gold "COFFEE SALON 蘭館", Twin Crimson Sconces, Interior Stained Glass & Classic Prints!
  {
    // Flush warm-ivory arch lintel spanning cleanly between piers (x ∈ [-60.19, -51.61], z ∈ [103.85, 104.15])
    main.block(-55.9, y0 + 3.12, 104.0, 8.58, 0.72, 0.3, 0xffffff, dm.rankanCreamArch)

    // Smooth flush curved-arch corner spandrels (ExtrudeGeometry matching 0.30 m lintel depth, 0 chunky cubes!)
    const archR = 0.58
    const makeArchSpandrel = (signX: -1 | 1, anchorX: number) => {
      const s = new T.Shape()
      const segs = 12
      s.moveTo(0, 0)
      s.lineTo(signX * archR, 0)
      for (let i = 0; i <= segs; i++) {
        const t = (i / segs) * halfPi
        const px = signX * archR * (1 - Math.sin(t))
        const py = -archR * (1 - Math.cos(t))
        s.lineTo(px, py)
      }
      s.closePath()
      const geo = new T.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false })
      const mesh = new T.Mesh(geo, dm.rankanCreamArch)
      mesh.name = `Rankan Arch Spandrel ${signX < 0 ? 'East' : 'West'}`
      mesh.position.set(anchorX, y0 + 2.758, 103.85)
      mesh.userData.drawDistance = 95
      mainGroup.add(mesh)
    }
    makeArchSpandrel(1, -60.19)
    makeArchSpandrel(-1, -51.61)

    // Centered champagne-gold "COFFEE SALON 蘭館" portal fascia across widened arch
    atlas8f.stamp('8f-rankan-fascia', -55.9, y0 + 3.12, 103.824, pi)
    atlas8f.stamp('8f-rankan-fascia', -55.9, y0 + 3.12, 104.176, 0)

    // Twin brass wall sconces with crimson fabric shades (#9A232B) on the west ivory pier!
    for (const sx of [-61.18, -60.82]) {
      detail.block(sx, y0 + 2.04, 103.62, 0.04, 0.16, 0.08, 0xc8a464, pbr.brushedBronze)
      detail.block(sx, y0 + 2.18, 103.58, 0.16, 0.18, 0.16, 0x9a232b, dm.rankanCrimsonVelvet, 0, 0, 0, cylGeo)
      detail.block(sx, y0 + 2.12, 103.58, 0.08, 0.06, 0.08, 0xffecc0, glow, 0, 0, 0, orbGeo)
    }
    // Brass-framed menu plaque right below the crimson sconces
    detail.block(-61.0, y0 + 1.48, 103.65, 0.46, 0.62, 0.05, 0xc8a464, pbr.brushedBronze)
    atlas8f.stamp('8f-rankan-menu', -61.0, y0 + 1.48, 103.598, pi)

    // Interior West Wall (above the 4 crimson velvet waiting chairs, matching photo!):
    // Two framed European prints + vertical green-accented leaded stained-glass side window!
    for (const [pz, tag] of [
      [106.0, '8f-rankan-print-1'],
      [106.85, '8f-rankan-print-2'],
    ] as const) {
      detail.block(-61.93, y0 + 1.84, pz, 0.04, 0.78, 0.64, 0xc8a464, pbr.brushedBronze)
      atlas8f.stamp(tag, -61.884, y0 + 1.84, pz, halfPi)
    }
    main.block(-61.93, y0 + 1.88, 108.35, 0.05, 1.92, 0.72, 0x2f3430, pbr.darkCharcoalFrame)
    atlas8f.stamp('8f-rankan-stained-glass', -61.878, y0 + 1.88, 108.35, halfPi)

    // Warm opal-glass ceiling dome lamp glowing gently inside the Rankan arch!
    detail.block(-55.9, y0 + 3.6, 106.6, 0.92, 0.06, 0.92, 0xc8a464, pbr.brushedBronze, 0, 0, 0, discGeo)
    detail.block(-55.9, y0 + 3.48, 106.6, 0.78, 0.22, 0.78, 0xfff2d2, glow, 0, 0, 0, orbGeo)

    // Bright SW sheer-curtained kissaten window wall at z = 118.92
    main.block(-55.8, y0 + 0.52, 118.94, 11.8, 1.04, 0.18, 0xefece2, dm.rankanCreamArch)
    main.block(-55.8, y0 + 2.26, 118.96, 11.6, 2.42, 0.04, 0xd8e6ec, pbr.frostedGlass)
  }
}

// ----------------------------------------------------------------------------
// 7. Fixture & Furniture Builder (100% Grounded Legs, Zero Coplanar!)
// ----------------------------------------------------------------------------

function buildGroundedChair(
  detail: Batch,
  cx: number,
  y0: number,
  cz: number,
  backDirX: number,
  legMat: T.Material,
  seatColor: number,
  seatMat: T.Material,
) {
  for (const lx of [-0.15, 0.15]) {
    for (const lz of [-0.15, 0.15]) {
      detail.block(cx + lx, y0 + 0.22, cz + lz, 0.034, 0.44, 0.034, 0xffffff, legMat)
    }
  }
  detail.block(cx, y0 + 0.455, cz, 0.4, 0.05, 0.4, seatColor, seatMat)
  detail.block(cx + backDirX * 0.18, y0 + 0.67, cz, 0.05, 0.38, 0.38, seatColor, seatMat)
}

function buildMidFixture(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  f: DaimaruMidFixtureSpec,
) {
  const pbr = oscRetailPbr()
  const dm = getMidMats()
  const y0 = f.y
  const cx = (f.x0 + f.x1) / 2
  const cz = (f.z0 + f.z1) / 2
  const w = f.x1 - f.x0
  const d = f.z1 - f.z0
  const h = f.height

  if (f.kind === 'expressCore') {
    // Non-walkable travertine & bronze express lift core wrap (southLocalLift stops 1F/2F/14F-16F only)
    main.block(cx, y0 + 0.1, cz, w, 0.2, d, 0x38322c, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.202 + (h - 0.344) / 2, cz, w - 0.04, h - 0.344, d - 0.04, 0xeee6d8, pbr.travertine)
    main.block(cx, y0 + h - 0.07, cz, w + 0.02, 0.14, d + 0.02, 0xffffff, pbr.brushedBronze)
    for (const sx of [-1, 1]) {
      detail.block(cx + sx * (w / 2 - 0.01), y0 + h / 2, cz, 0.03, h - 0.44, 0.12, 0xffffff, pbr.brushedBronze)
    }
  } else if (f.kind === 'perimeterWall') {
    // Strictly disjoint vertical tiers (0.002 m gaps) stopping cleanly below ceiling!
    const baseH = 0.18
    const topH = 0.12
    const midH = Math.max(0.4, h - baseH - topH - 0.004)
    const wallTint = y0 === 18 ? 0xf2ece1 : y0 === 22 ? 0xede6da : 0xe9e1d4
    main.block(cx, y0 + baseH / 2, cz, w, baseH, d, 0x3a322c, pbr.darkCharcoalFrame)
    main.block(cx, y0 + baseH + 0.002 + midH / 2, cz, w, midH, d, wallTint, pbr.champagneLimestone)
    main.block(cx, y0 + h - topH / 2, cz, w, topH, d, 0xffffff, pbr.brushedBronze)
  } else if (f.kind === 'tokiPortalJamb') {
    main.block(cx, y0 + h / 2, cz, w, h, d, 0xffffff, pbr.brushedBronze)
  } else if (f.kind === 'column') {
    // Structural columns: mirror-trimmed on 6F, warm travertine on 7F, natural oak/bronze on 8F
    const shaftMat = y0 === 18 ? dm.mirrorTrim : y0 === 22 ? pbr.travertine : pbr.warmOak
    main.block(cx, y0 + 0.12, cz, w + 0.02, 0.24, d + 0.02, 0x38322c, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.242 + (h - 0.444) / 2, cz, w - 0.02, h - 0.444, d - 0.02, 0xffffff, shaftMat)
    main.block(cx, y0 + h - 0.1, cz, w + 0.04, 0.2, d + 0.04, 0xffffff, pbr.brushedBronze)
  } else if (f.kind === 'guideMonolith') {
    const tag = y0 === 18 ? '6f-guide-monolith' : y0 === 22 ? '7f-guide-monolith' : '8f-guide-monolith'
    main.block(cx, y0 + h / 2, cz, w, h, d, 0x2c2520, pbr.darkCharcoalFrame)
    if (f.front === 'east') {
      atlas.stamp(tag, f.x1 + 0.026, y0 + 1.18, cz, halfPi)
      atlas.stamp(tag, f.x0 - 0.026, y0 + 1.18, cz, -halfPi)
    } else {
      atlas.stamp(tag, cx, y0 + 1.18, f.z1 + 0.026, 0)
      atlas.stamp(tag, cx, y0 + 1.18, f.z0 - 0.026, pi)
    }
  } else if (f.kind === 'panoramicBench') {
    // Sculptural grounded oak-and-bronze panoramic bench (4 sturdy legs resting strictly at y0!)
    const isLongX = w >= d
    const legXs = isLongX ? [f.x0 + 0.36, f.x1 - 0.36] : [f.x0 + 0.18, f.x1 - 0.18]
    const legZs = isLongX ? [f.z0 + 0.18, f.z1 - 0.18] : [f.z0 + 0.36, f.z1 - 0.36]
    for (const lx of legXs) {
      for (const lz of legZs) {
        main.block(lx, y0 + 0.2, lz, 0.09, 0.4, 0.09, 0xffffff, pbr.brushedBronze)
      }
    }
    main.block(cx, y0 + 0.44, cz, w - 0.04, 0.08, d - 0.04, 0xffffff, pbr.warmOak)
    main.block(cx, y0 + 0.53, cz, w - 0.12, 0.1, d - 0.12, 0xd8cec0, pbr.champagneLimestone)
    detail.block(
      cx,
      y0 + 0.67,
      cz,
      isLongX ? w - 0.6 : 0.16,
      0.18,
      isLongX ? 0.16 : d - 0.6,
      0xffffff,
      pbr.warmOak,
    )
  } else if (f.kind === 'overlookPlaque') {
    main.block(cx, y0 + 0.03, cz, w, 0.06, d, 0x26292e, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.44, cz, 0.1, 0.76, 0.1, 0xffffff, pbr.brushedBronze)
    main.block(cx, y0 + 0.88, cz, w - 0.04, 0.36, 0.12, 0x242934, pbr.darkCharcoalFrame)
    atlas.stamp('8f-overlook-plaque', cx, y0 + 0.88, cz - 0.086, pi)
    atlas.stamp('8f-overlook-plaque', cx, y0 + 0.88, cz + 0.086, 0)
  } else if (f.kind === 'expoBackWall') {
    // Crisp white lacquer EXPO 2025 feature wall with red/blue header & merch shelves
    main.block(cx, y0 + h / 2, cz, w, h, d - 0.14, 0xf7f7f5, pbr.matteWhiteCeiling)
    main.block(cx, y0 + 2.94, f.z0 + 0.08, w - 0.1, 0.68, 0.12, 0xf8f8f6, pbr.matteWhiteCeiling)
    atlas.stamp('6f-expo-header', cx, y0 + 2.94, f.z0 - 0.006, pi)
    atlas.stamp('6f-expo-header', cx, y0 + 2.94, f.z1 - 0.044, 0)
    // Crisp white souvenir shelves stocked with red & blue Expo gift boxes
    for (const sy of [0.52, 1.16, 1.8]) {
      detail.block(cx, y0 + sy, f.z0 + 0.14, w - 0.6, 0.05, 0.34, 0xf8f8f5, pbr.matteWhiteCeiling)
      for (let i = 0; i < 8; i++) {
        const bx = f.x0 + 0.85 + i * ((w - 1.7) / 7)
        detail.block(bx, y0 + sy + 0.14, f.z0 + 0.14, 0.46, 0.22, 0.24, 0xffffff, i % 2 === 0 ? dm.expoRed : dm.expoBlue)
      }
    }
  } else if (f.kind === 'expoSideShelf') {
    // Crisp white shelving + brushed steel uprights matching 6f_expo2025_store_official_interior_202602.png
    main.block(cx, y0 + 0.34, cz, w - 0.06, 0.68, d - 0.06, 0xf7f7f5, pbr.matteWhiteCeiling)
    for (const uz of [f.z0 + 0.2, cz, f.z1 - 0.2]) {
      main.block(cx, y0 + 1.52, uz, 0.06, 1.68, 0.06, 0xffffff, pbr.brushedAluminum)
    }
    for (const sy of [1.14, 1.66, 2.18]) {
      detail.block(cx, y0 + sy, cz, w - 0.12, 0.05, d - 0.24, 0xf8f8f5, pbr.matteWhiteCeiling)
      for (let i = 0; i < 5; i++) {
        const bz = f.z0 + 0.6 + i * ((d - 1.2) / 4)
        detail.block(cx, y0 + sy + 0.14, bz, 0.32, 0.22, 0.34, 0xffffff, i % 2 === 0 ? dm.expoBlue : dm.expoRed)
      }
    }
  } else if (f.kind === 'expoBannerStand') {
    // White architectural Expo column banner beside West entry
    main.block(cx, y0 + h / 2, cz, w - 0.04, h, d - 0.04, 0xf6f5f0, pbr.matteWhiteCeiling)
    atlas.stamp('6f-expo-banner', cx, y0 + 1.32, f.z0 - 0.006, pi)
    atlas.stamp('6f-expo-banner', cx, y0 + 1.32, f.z1 + 0.006, 0)
  } else if (f.kind === 'topToyShowcase') {
    // Pastel sky-blue/blush gradient blind-box island w/ 4-sided TOP TOY fascias & pastel figure risers!
    main.block(cx, y0 + 0.44, cz, w - 0.06, 0.88, d - 0.06, 0xf8f6f4, pbr.matteWhiteCeiling)
    main.block(cx, y0 + 1.54, cz, w - 0.52, 1.32, d - 0.52, 0xffffff, dm.pastelGradient)
    main.block(cx, y0 + 2.54, cz, w - 0.06, 0.68, d - 0.06, 0xffffff, dm.pastelGradient)
    // Backlit TOP TOY fascia on ALL 4 sides (North, South, West & East!)
    atlas.stamp('6f-toptoy-fascia', cx, y0 + 2.54, f.z0 + 0.004, pi)
    atlas.stamp('6f-toptoy-fascia', cx, y0 + 2.54, f.z1 - 0.004, 0)
    atlas.stamp('6f-toptoy-fascia-end', f.x0 + 0.004, y0 + 2.54, cz, -halfPi)
    atlas.stamp('6f-toptoy-fascia-end', f.x1 - 0.004, y0 + 2.54, cz, halfPi)
    const figColors = [0x589ae6, 0xf29ab8, 0x8ad8c4, 0xf4d478]
    // North & South clear acrylic vitrines + pastel collectible figurines on risers
    for (const sz of [-1, 1]) {
      main.block(cx, y0 + 1.54, cz + sz * (d / 2 - 0.14), w - 0.36, 1.24, 0.03, 0xd8eef8, pbr.clearGlass)
      detail.block(cx, y0 + 2.14, cz + sz * (d / 2 - 0.34), w - 0.72, 0.024, 0.04, 0xfff8f2, glow)
      for (let i = 0; i < 6; i++) {
        const fx = f.x0 + 0.9 + i * ((w - 1.8) / 5)
        detail.block(fx, y0 + 1.0, cz + sz * (d / 2 - 0.36), 0.34, 0.22, 0.26, 0xf8f8fa, pbr.matteWhiteCeiling)
        detail.block(fx, y0 + 1.24, cz + sz * (d / 2 - 0.36), 0.2, 0.26, 0.18, figColors[i % 4], steel, 0, 0, 0, orbGeo)
      }
    }
    // West & East clear acrylic end vitrines + pastel collectible figurines (zero blank end faces!)
    for (const sx of [-1, 1]) {
      const ex = cx + sx * (w / 2 - 0.14)
      main.block(ex, y0 + 1.54, cz, 0.03, 1.24, d - 0.36, 0xd8eef8, pbr.clearGlass)
      detail.block(cx + sx * (w / 2 - 0.32), y0 + 2.14, cz, 0.04, 0.024, d - 0.72, 0xfff8f2, glow)
      for (let k = 0; k < 3; k++) {
        const fz = f.z0 + 0.7 + k * ((d - 1.4) / 2)
        detail.block(cx + sx * (w / 2 - 0.34), y0 + 1.0, fz, 0.26, 0.22, 0.34, 0xf8f8fa, pbr.matteWhiteCeiling)
        detail.block(cx + sx * (w / 2 - 0.34), y0 + 1.24, fz, 0.2, 0.26, 0.2, figColors[(k + 1) % 4], steel, 0, 0, 0, orbGeo)
      }
    }
  } else if (f.kind === 'topToyMascotPlinth') {
    // Detailed cute pastel Nommi plush mascot facing West/NW on powder-blue pedestal (photo match!)
    main.block(cx, y0 + 0.32, cz, 1.18, 0.64, 1.18, 0xc2d8ee, pbr.matteWhiteCeiling, 0, 0, 0, cylGeo)
    main.block(cx, y0 + 0.65, cz, 1.2, 0.03, 1.2, 0xeef4fa, pbr.matteWhiteCeiling, 0, 0, 0, discGeo)
    // Fluffy cream feet & pastel plaid skirt dress w/ crimson trim + white Peter Pan collar & black neck bow
    detail.block(cx, y0 + 0.8, cz - 0.18, 0.26, 0.28, 0.24, 0xf6eedc, pbr.matteWhiteCeiling, 0, 0, 0, cylGeo)
    detail.block(cx, y0 + 0.8, cz + 0.18, 0.26, 0.28, 0.24, 0xf6eedc, pbr.matteWhiteCeiling, 0, 0, 0, cylGeo)
    detail.block(cx, y0 + 1.14, cz, 0.68, 0.5, 0.74, 0x8ea9c4, pbr.matteWhiteCeiling, 0, 0, 0, cylGeo)
    detail.block(cx, y0 + 0.94, cz, 0.71, 0.05, 0.77, 0xd83232, steel, 0, 0, 0, cylGeo)
    detail.block(cx - 0.12, y0 + 1.38, cz, 0.56, 0.08, 0.62, 0xfbf9f4, pbr.matteWhiteCeiling, 0, 0, 0, discGeo)
    detail.block(cx - 0.35, y0 + 1.35, cz, 0.09, 0.14, 0.26, 0x1e2024, pbr.darkCharcoalFrame)
    // Fluffy cream hood & wide pastel-plaid pearl bonnet halo + bright pink hair bow
    detail.block(cx + 0.06, y0 + 1.72, cz, 0.76, 0.72, 0.76, 0xf7f0e0, pbr.matteWhiteCeiling, 0, 0, 0, orbGeo)
    detail.block(cx + 0.16, y0 + 1.74, cz, 0.16, 0.94, 0.96, 0xb0c4d8, pbr.matteWhiteCeiling, 0, 0, 0, cylGeo)
    detail.block(cx - 0.24, y0 + 2.02, cz - 0.22, 0.18, 0.16, 0.28, 0xf46a9c, steel, 0.25, 0, 0.3)
    // Cute round face facing West/NW (-X, -Z) w/ big glossy dark eyes, white catchlights & rosy cheeks!
    detail.block(cx - 0.24, y0 + 1.66, cz, 0.42, 0.44, 0.48, 0xfbe6d4, pbr.matteWhiteCeiling, 0, 0, 0, orbGeo)
    for (const sz of [-0.11, 0.11]) {
      detail.block(cx - 0.43, y0 + 1.68, cz + sz, 0.06, 0.1, 0.09, 0x1e1a18, pbr.darkCharcoalFrame, 0, 0, 0, orbGeo)
      detail.block(cx - 0.455, y0 + 1.71, cz + sz - 0.02, 0.03, 0.03, 0.03, 0xffffff, glow, 0, 0, 0, orbGeo)
      detail.block(cx - 0.42, y0 + 1.59, cz + sz * 1.4, 0.05, 0.06, 0.08, 0xf6a4b4, steel, 0, 0, 0, orbGeo)
    }
  } else if (f.kind === 'harbsPortalPier') {
    main.block(cx, y0 + h / 2, cz, w, h, d, 0xede7d8, pbr.champagneLimestone)
  } else if (f.kind === 'harbsVitrine') {
    // Keep collider [105.2, 107.0] intact; recess visual counter to front [105.2, 106.15] so staff stands cleanly behind!
    const vD = 0.95
    const vCz = f.z0 + vD / 2
    main.block(cx, y0 + 0.05, vCz, w, 0.1, vD, 0xd5d4d0, pbr.travertine)
    main.block(cx, y0 + 0.44, vCz, w - 0.04, 0.68, vD - 0.06, 0xede7d8, pbr.champagneLimestone)
    main.block(cx, y0 + 0.82, vCz, w + 0.04, 0.08, vD + 0.04, 0xd8d6d0, pbr.travertine)
    // Clear glass patisserie dome, warm interior LED bar & walnut top rail
    main.block(cx, y0 + 1.15, vCz, w - 0.08, 0.56, vD - 0.16, 0xd0e6ee, pbr.clearGlass)
    main.block(cx, y0 + 1.44, vCz, w - 0.04, 0.05, 0.14, 0x6e4f37, pbr.walnut)
    detail.block(cx, y0 + 1.4, vCz, w - 0.24, 0.024, 0.04, 0xfff4d8, glow)
    // Six vibrant HARBS layered round cakes on white ceramic plates (strawberry cream, mille-crepe, chocolate!)
    const cakeTones = [0xfffbf2, 0xf6e4b4, 0x5c341c, 0xfff8ec, 0xf4dca0, 0xe8d0b8]
    const garnishTones = [0xe02836, 0xdca038, 0x3b1f10, 0xe02836, 0xf2c852, 0x688c42]
    for (let i = 0; i < 6; i++) {
      const kx = f.x0 + 0.52 + i * ((w - 1.04) / 5)
      detail.block(kx, y0 + 0.88, vCz, 0.44, 0.03, 0.44, 0xffffff, pbr.matteWhiteCeiling, 0, 0, 0, discGeo)
      detail.block(kx, y0 + 1.01, vCz, 0.34, 0.22, 0.34, cakeTones[i], steel, 0, 0, 0, cylGeo)
      // Top berry / cream garnish ring
      for (let b = 0; b < 4; b++) {
        const ba = (b / 4) * pi * 2
        detail.block(kx + Math.cos(ba) * 0.1, y0 + 1.14, vCz + Math.sin(ba) * 0.1, 0.07, 0.05, 0.07, garnishTones[i], steel, 0, 0, 0, orbGeo)
      }
    }
  } else if (f.kind === 'harbsBoxCredenza') {
    // Molded cream patisserie credenza stacked w/ HARBS signature pale-yellow cake boxes (#F2E08A)!
    main.block(cx, y0 + 0.52, cz, w, 1.04, d, 0xede7d8, pbr.champagneLimestone)
    main.block(cx, y0 + 1.08, cz, w + 0.04, 0.08, d + 0.04, 0x6e4f37, pbr.walnut)
    // Two upper floating cream shelves loaded with stacks of signature pale-yellow cake boxes
    for (const sy of [1.56, 2.04]) {
      main.block(cx, y0 + sy, cz, w - 0.12, 0.05, d - 0.3, 0xede7d8, pbr.champagneLimestone)
      for (let i = 0; i < 7; i++) {
        const bx = f.x0 + 0.44 + i * ((w - 0.88) / 6)
        detail.block(bx, y0 + sy + 0.18, cz, 0.44, 0.3, 0.36, 0xf2e08a, steel)
      }
    }
  } else if (f.kind === 'harbsCafeTable') {
    // Grounded white marble bistro table + twin rattan cafe armchairs (every leg strictly at y0!)
    main.block(cx, y0 + 0.025, cz, 0.46, 0.05, 0.46, 0x3d2a1f, pbr.walnut, 0, 0, 0, discGeo)
    main.block(cx, y0 + 0.39, cz, 0.08, 0.68, 0.08, 0x3d2a1f, pbr.walnut, 0, 0, 0, cylGeo)
    main.block(cx, y0 + 0.745, cz, 0.78, 0.045, 0.78, 0xf4f0e8, pbr.travertine, 0, 0, 0, discGeo)
    for (const sx of [-0.62, 0.62]) {
      buildGroundedChair(detail, cx + sx, y0, cz, sx > 0 ? 1 : -1, pbr.walnut, 0x8e6a46, pbr.warmOak)
    }
  } else if (f.kind === 'artGalleryWall') {
    // Museum-grade pale gray plaster wall (#D8D8D4) w/ crisp dark baseboard
    main.block(cx, y0 + 0.07, cz, w, 0.14, d, 0x424448, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.142 + (h - 0.142) / 2, cz, w, h - 0.142, d, 0xffffff, dm.galleryGrayPlaster)
  } else if (f.kind === 'artGalleryCabinet') {
    // Warm-white gallery display cabinet w/ mini wooden easel artworks on top!
    if (f.id === '7f-art-cab-n') {
      // Split around x ∈ [38.5, 39.9] w/ slim front curator reception desk so curator stands cleanly behind (0 clipping!)
      main.block((f.x0 + 38.48) / 2, y0 + h / 2, cz, 38.48 - f.x0, h, d, 0xf2efe9, pbr.matteWhiteCeiling)
      main.block((39.92 + f.x1) / 2, y0 + h / 2, cz, f.x1 - 39.92, h, d, 0xf2efe9, pbr.matteWhiteCeiling)
      main.block(39.2, y0 + h / 2, 72.99, 1.4, h, 0.3, 0xf2efe9, pbr.matteWhiteCeiling)
      for (const [idx, ex] of [36.3, 37.6, 40.8, 42.1].entries()) {
        detail.block(ex, y0 + h + 0.16, cz, 0.32, 0.28, 0.05, 0xc89e68, pbr.warmOak, 0, -0.22)
        detail.block(ex, y0 + h + 0.18, cz + 0.036, 0.24, 0.22, 0.024, [0x246eb9, 0xe85a24, 0x2a8668, 0xd4a442][idx], steel, 0, -0.22)
      }
    } else {
      main.block(cx, y0 + h / 2, cz, w, h, d, 0xf2efe9, pbr.matteWhiteCeiling)
      const count = 4
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count - 0.5
        const ez = cz + t * (d - 1.2)
        detail.block(cx, y0 + h + 0.16, ez, 0.32, 0.28, 0.05, 0xc89e68, pbr.warmOak, halfPi, -0.22)
        detail.block(cx, y0 + h + 0.18, ez, 0.24, 0.22, 0.024, [0x246eb9, 0xe85a24, 0x2a8668, 0xd4a442][i % 4], steel, halfPi, -0.22)
      }
    }
  } else if (f.kind === 'artGalleryPlinth') {
    // Freestanding warm-white sculpture plinth w/ bronze-and-crystal contemporary art piece!
    main.block(cx, y0 + 0.48, cz, w - 0.08, 0.96, d - 0.08, 0xf2efe9, pbr.matteWhiteCeiling)
    main.block(cx, y0 + 0.985, cz, w - 0.04, 0.05, d - 0.04, 0xffffff, pbr.travertine)
    detail.block(cx, y0 + 1.28, cz, 0.34, 0.54, 0.34, 0xc49c5a, pbr.brushedBronze, 0.4, 0.25, 0.2, orbGeo)
    detail.block(cx, y0 + 1.28, cz, 0.78, 0.54, 0.78, 0xd8ecf4, pbr.clearGlass)
  } else if (f.kind === 'mofusandIsland') {
    // Pastel cream/sky/pink mofusand character pop-up island w/ 4-sided fascias & end plush displays!
    main.block(cx, y0 + 0.44, cz, w - 0.06, 0.88, d - 0.06, 0xfff6ea, pbr.matteWhiteCeiling)
    main.block(cx, y0 + 1.5, cz, w - 0.52, 1.24, d - 0.46, 0xfeeaf0, pbr.matteWhiteCeiling)
    main.block(cx, y0 + 2.48, cz, w - 0.06, 0.68, d - 0.06, 0xfff4e4, pbr.matteWhiteCeiling)
    atlas.stamp('7f-mofusand-fascia', cx, y0 + 2.48, f.z0 + 0.004, pi)
    atlas.stamp('7f-mofusand-fascia', cx, y0 + 2.48, f.z1 - 0.004, 0)
    atlas.stamp('7f-mofusand-fascia-end', f.x0 + 0.004, y0 + 2.48, cz, -halfPi)
    atlas.stamp('7f-mofusand-fascia-end', f.x1 - 0.004, y0 + 2.48, cz, halfPi)
    const plushCols = [0xf8e2c4, 0x8cc6ec, 0xf8b8ca, 0xf6e68a]
    // Cute pastel plush cat clusters along North & South display tiers
    for (const sz of [-1, 1]) {
      detail.block(cx, y0 + 2.08, cz + sz * (d / 2 - 0.3), w - 0.72, 0.024, 0.04, 0xfff8f0, glow)
      for (let i = 0; i < 6; i++) {
        const fx = f.x0 + 0.9 + i * ((w - 1.8) / 5)
        detail.block(fx, y0 + 1.12, cz + sz * (d / 2 - 0.32), 0.24, 0.28, 0.22, plushCols[i % 4], steel, 0, 0, 0, orbGeo)
      }
    }
    // West & East end-cap pastel shelves & plush cats (zero blank end faces!)
    for (const sx of [-1, 1]) {
      const ex = cx + sx * (w / 2 - 0.14)
      main.block(ex, y0 + 1.5, cz, 0.03, 1.18, d - 0.36, 0xd8eef8, pbr.clearGlass)
      detail.block(cx + sx * (w / 2 - 0.32), y0 + 1.48, cz, 0.28, 0.04, d - 0.52, 0xfff8f0, pbr.matteWhiteCeiling)
      for (let k = 0; k < 3; k++) {
        const fz = f.z0 + 0.7 + k * ((d - 1.4) / 2)
        detail.block(cx + sx * (w / 2 - 0.32), y0 + 1.06, fz, 0.22, 0.26, 0.22, plushCols[k % 4], steel, 0, 0, 0, orbGeo)
        detail.block(cx + sx * (w / 2 - 0.32), y0 + 1.66, fz, 0.22, 0.26, 0.22, plushCols[(k + 2) % 4], steel, 0, 0, 0, orbGeo)
      }
    }
  } else if (f.kind === 'mofusandStandee') {
    // Adorable sculpted pastel-blue shark-cat mofusand standee facing West/NW!
    main.block(cx, y0 + 0.3, cz, 1.12, 0.6, 1.12, 0xb8ddf2, pbr.matteWhiteCeiling, 0, 0, 0, cylGeo)
    main.block(cx, y0 + 0.61, cz, 1.14, 0.03, 1.14, 0xfff8f2, pbr.matteWhiteCeiling, 0, 0, 0, discGeo)
    // Chubby pastel-blue shark suit body + white belly patch
    detail.block(cx + 0.04, y0 + 1.02, cz, 0.62, 0.74, 0.62, 0x78b2dc, pbr.matteWhiteCeiling, 0, 0, 0, orbGeo)
    detail.block(cx - 0.22, y0 + 0.96, cz, 0.24, 0.44, 0.34, 0xfaf8f2, pbr.matteWhiteCeiling, 0, 0, 0, orbGeo)
    // Shark hood + crisp white hood rim + dorsal fin + tail fin
    detail.block(cx + 0.02, y0 + 1.46, cz, 0.64, 0.62, 0.64, 0x78b2dc, pbr.matteWhiteCeiling, 0, 0, 0, orbGeo)
    detail.block(cx - 0.14, y0 + 1.46, cz, 0.46, 0.5, 0.54, 0xfaf8f4, pbr.matteWhiteCeiling, 0, 0, 0, orbGeo)
    detail.block(cx + 0.22, y0 + 1.82, cz, 0.18, 0.28, 0.09, 0x6aa4d0, pbr.matteWhiteCeiling, 0, 0, -0.35)
    detail.block(cx + 0.34, y0 + 0.94, cz, 0.22, 0.24, 0.1, 0x6aa4d0, pbr.matteWhiteCeiling, 0, 0, 0.4)
    // Cream kitty face inside shark hood w/ dark cat eyes, pink blush, tiny nose & pink-lined cat ears!
    detail.block(cx - 0.2, y0 + 1.46, cz, 0.4, 0.42, 0.44, 0xf7e3c6, pbr.matteWhiteCeiling, 0, 0, 0, orbGeo)
    for (const sz of [-0.14, 0.14]) {
      detail.block(cx - 0.12, y0 + 1.72, cz + sz, 0.1, 0.18, 0.12, 0xf7e3c6, pbr.matteWhiteCeiling, 0, 0, 0.12)
      detail.block(cx - 0.16, y0 + 1.71, cz + sz, 0.04, 0.1, 0.06, 0xf4a4b8, steel)
      detail.block(cx - 0.38, y0 + 1.49, cz + sz * 0.72, 0.05, 0.075, 0.07, 0x2a221e, pbr.darkCharcoalFrame, 0, 0, 0, orbGeo)
      detail.block(cx - 0.37, y0 + 1.41, cz + sz * 1.1, 0.04, 0.055, 0.075, 0xf6a6b8, steel, 0, 0, 0, orbGeo)
    }
    detail.block(cx - 0.4, y0 + 1.44, cz, 0.04, 0.036, 0.045, 0xe87c94, steel, 0, 0, 0, orbGeo)
  } else if (f.kind === 'cacaoHeroWall') {
    // Deep bittersweet cocoa-brown hero wall (#3B241A) w/ embossed bronze CACAO SAMPAKA!
    main.block(cx, y0 + h / 2, cz, w, h, d, 0xffffff, dm.cacaoCocoaWall)
    atlas.stamp('7f-cacao-hero', cx, y0 + 2.16, f.z0 - 0.026, pi)
    // 3 warm grazing spotlights tucked neatly at top edge
    for (const sx of [f.x0 + 1.4, cx, f.x1 - 1.4]) {
      detail.block(sx, y0 + h - 0.12, f.z0 - 0.24, 0.12, 0.1, 0.16, 0x3b241a, pbr.darkCharcoalFrame)
      detail.block(sx, y0 + h - 0.18, f.z0 - 0.24, 0.08, 0.03, 0.08, 0xffe8bc, glow, 0, 0, 0, discGeo)
    }
  } else if (f.kind === 'cacaoSlatWall') {
    main.block(cx, y0 + h / 2, cz, w, h, d, 0xffffff, dm.cacaoOakSlat)
  } else if (f.kind === 'cacaoCornerVitrine') {
    // Fluted light-oak corner column w/ brightly lit glass chocolate showcase & cream/gold gift boxes!
    main.block(cx, y0 + 0.46, cz, w, 0.92, d, 0xffffff, pbr.warmOak)
    main.block(cx, y0 + 2.86, cz, w, 1.0, d, 0xffffff, dm.cacaoOakSlat)
    main.block(cx, y0 + 1.64, cz, w - 0.12, 1.42, d - 0.12, 0xd0e6ee, pbr.clearGlass)
    const boxCols = [0xf4ece0, 0xd8b26e, 0x5c3624, 0xebd8b0]
    for (const [idx, sy] of [1.22, 1.62, 2.02].entries()) {
      detail.block(cx, y0 + sy, cz, w - 0.28, 0.04, d - 0.4, 0xffffff, pbr.warmOak)
      detail.block(cx, y0 + sy + 0.34, cz, 0.06, 0.024, d - 0.6, 0xfff0d0, glow)
      for (let k = 0; k < 4; k++) {
        const bz = f.z0 + 0.72 + k * ((d - 1.44) / 3)
        detail.block(cx, y0 + sy + 0.12, bz, 0.34, 0.18, 0.38, boxCols[(idx + k) % 4], steel)
      }
    }
  } else if (f.kind === 'cacaoPralineCounter') {
    // Keep collider [105.0, 106.4] intact; recess visual counter to front [105.0, 105.82] so staff stands behind!
    const cD = 0.82
    const cCz = f.z0 + cD / 2
    main.block(cx, y0 + 0.06, cCz, w - 0.08, 0.12, cD - 0.08, 0x3b241a, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.48, cCz, w, 0.72, cD, 0xffffff, pbr.warmOak)
    main.block(cx, y0 + 0.87, cCz, w + 0.04, 0.06, cD + 0.04, 0xf3f2ee, pbr.travertine)
    main.block(cx, y0 + 1.14, cCz, w - 0.12, 0.46, cD - 0.14, 0xd0e6ee, pbr.clearGlass)
    detail.block(cx, y0 + 1.34, cCz, w - 0.32, 0.024, 0.04, 0xfff2d6, glow)
    const trayCols = [0xf2e4c8, 0xc89a5a, 0x5c3624, 0xf4eee2, 0xd4aa66]
    for (let i = 0; i < 5; i++) {
      const px = f.x0 + 0.56 + i * ((w - 1.12) / 4)
      detail.block(px, y0 + 0.95, cCz, 0.58, 0.05, 0.48, 0xf6f2ea, pbr.matteWhiteCeiling)
      detail.block(px, y0 + 1.02, cCz, 0.46, 0.08, 0.36, trayCols[i], steel)
    }
  } else if (f.kind === 'cacaoMenuStand') {
    main.block(cx, y0 + 0.04, cz, w, 0.08, d, 0x1e2024, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.82, cz, w - 0.06, 1.48, 0.12, 0x1e2024, pbr.darkCharcoalFrame)
    atlas.stamp('7f-cacao-menu', cx, y0 + 0.88, cz - 0.086, pi)
    atlas.stamp('7f-cacao-menu', cx, y0 + 0.88, cz + 0.086, 0)
  } else if (f.kind === 'cacaoCafeTable') {
    // White marble-top oak-trimmed cafe table + charcoal-leather & oak chairs (grounded at y0!)
    main.block(cx, y0 + 0.025, cz, 0.5, 0.05, 0.5, 0x222428, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.39, cz, 0.09, 0.68, 0.09, 0x222428, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.745, cz, 0.84, 0.045, 0.72, 0xf3f2ee, pbr.travertine)
    for (const sx of [-0.62, 0.62]) {
      buildGroundedChair(
        detail,
        cx + sx,
        y0,
        cz,
        sx > 0 ? 1 : -1,
        pbr.darkCharcoalFrame,
        sx < 0 ? 0x2e2d2f : 0xc89f72,
        sx < 0 ? pbr.darkCharcoalFrame : pbr.warmOak,
      )
    }
  } else if (f.kind === 'cacaoWindowCounter') {
    // Dark-walnut SW window counter (#3D281E) w/ 4 chrome-and-walnut barstools grounded at y0!
    main.block(cx, y0 + 0.42, cz + 0.25, w, 0.84, d - 0.5, 0x3d281e, pbr.walnut)
    main.block(cx, y0 + 1.04, cz + 0.1, w + 0.08, 0.06, 0.56, 0xc89f72, pbr.warmOak)
    for (let i = 0; i < 4; i++) {
      const sx = f.x0 + 1.4 + i * ((w - 2.8) / 3)
      const sz = f.z0 + 0.24
      for (const lx of [-0.16, 0.16]) {
        for (const lz of [-0.14, 0.14]) {
          detail.block(sx + lx, y0 + 0.36, sz + lz, 0.028, 0.72, 0.028, 0xd0d4da, pbr.brushedAluminum)
        }
      }
      detail.block(sx, y0 + 0.74, sz, 0.4, 0.05, 0.36, 0x3d281e, pbr.walnut)
      detail.block(sx, y0 + 0.94, sz - 0.16, 0.38, 0.34, 0.045, 0x3d281e, pbr.walnut)
    }
  } else if (f.kind === 'golfDisplayIsland') {
    // 8F Golf Centerpiece Plinth: light oak deck, upright caddy bags & grounded golfer mannequins!
    main.block(cx, y0 + 0.12, cz, w, 0.24, d, 0xffffff, pbr.warmOak)
    main.block(cx, y0 + 0.25, cz, w + 0.04, 0.04, d + 0.04, 0x1b2a4a, dm.golfNavyLacquer)
    // Upright golf caddy bags (navy, obsidian black, ivory white w/ gold trim)
    for (const [dx, dz, col] of [
      [-2.1, 0.2, 0x1b2a4a],
      [-1.3, -0.2, 0xf2eee4],
      [1.4, 0.15, 0x1c1e22],
      [2.2, -0.2, 0x1b2a4a],
    ] as const) {
      detail.block(cx + dx, y0 + 0.72, cz + dz, 0.34, 0.94, 0.34, col, steel, 0, 0, 0, cylGeo)
      detail.block(cx + dx, y0 + 1.24, cz + dz, 0.22, 0.18, 0.22, 0xc8a464, pbr.brushedBronze, 0, 0, 0, cylGeo)
    }
    // Two grounded golf apparel mannequins at center of plinth
    for (const [dx, shirtCol] of [
      [-0.38, 0xe8642c],
      [0.42, 0xf05852],
    ] as const) {
      detail.block(cx + dx, y0 + 0.68, cz, 0.24, 0.84, 0.2, 0xe4dfd4, pbr.champagneLimestone)
      detail.block(cx + dx, y0 + 1.32, cz, 0.42, 0.56, 0.24, shirtCol, steel)
      detail.block(cx + dx, y0 + 1.72, cz, 0.2, 0.22, 0.2, 0xd8c2a4, pbr.champagneLimestone, 0, 0, 0, orbGeo)
    }
  } else if (f.kind === 'rankanPortalPier') {
    main.block(cx, y0 + 0.09, cz, w, 0.18, d, 0x3b2a1e, pbr.walnut)
    main.block(cx, y0 + 0.182 + (h - 0.182) / 2, cz, w, h - 0.182, d, 0xffffff, dm.rankanCreamArch)
  } else if (f.kind === 'rankanCounter') {
    // Keep collider [105.6, 107.4] intact; recess visual walnut cake counter to front [105.6, 106.48] so staff stands behind!
    const rD = 0.88
    const rCz = f.z0 + rD / 2
    main.block(cx, y0 + 0.48, rCz, w, 0.96, rD, 0xffffff, pbr.walnut)
    main.block(cx, y0 + 0.99, rCz, w + 0.04, 0.06, rD + 0.04, 0xefece2, dm.rankanCreamArch)
    main.block(cx + 0.55, y0 + 1.22, rCz, 1.55, 0.42, rD - 0.18, 0xd0e6ee, pbr.clearGlass)
    detail.block(cx + 0.55, y0 + 1.4, rCz, 1.35, 0.024, 0.04, 0xfff2d6, glow)
    for (let i = 0; i < 4; i++) {
      const kx = f.x0 + 0.44 + i * ((w - 0.88) / 3)
      detail.block(kx, y0 + 1.1, rCz, 0.34, 0.16, 0.34, i < 2 ? 0xe8c47a : 0xfff5e2, steel, 0, 0, 0, cylGeo)
    }
  } else if (f.kind === 'rankanBanquette') {
    // Four classic dark-walnut waiting chairs w/ deep crimson velvet cushions along Rankan west entry!
    for (let i = 0; i < 4; i++) {
      const czChair = f.z0 + 0.48 + i * ((d - 0.96) / 3)
      buildGroundedChair(detail, cx, y0, czChair, -1, pbr.walnut, 0xffffff, dm.rankanCrimsonVelvet)
    }
  } else if (f.kind === 'rankanDivider') {
    // Classic cream-molded half-height kissaten room divider (8f_rankan_coffee_salon_storefront_official.jpg)
    main.block(cx, y0 + 0.07, cz, w, 0.14, d, 0x3d281e, pbr.walnut)
    main.block(cx, y0 + 0.56, cz, w - 0.04, 0.84, d - 0.04, 0xffffff, dm.rankanCreamArch)
    main.block(cx, y0 + 1.03, cz, w + 0.04, 0.08, d + 0.06, 0xffffff, dm.rankanCreamArch)
  } else if (f.kind === 'rankanCafeTable') {
    // Grounded kissaten table w/ crisp white cloth top & dark-walnut crimson-velvet chairs!
    main.block(cx, y0 + 0.025, cz, 0.46, 0.05, 0.46, 0x3b261b, pbr.walnut, 0, 0, 0, discGeo)
    main.block(cx, y0 + 0.39, cz, 0.08, 0.68, 0.08, 0x3b261b, pbr.walnut, 0, 0, 0, cylGeo)
    main.block(cx, y0 + 0.745, cz, 0.8, 0.05, 0.8, 0xf8f6f0, pbr.matteWhiteCeiling)
    for (const sx of [-0.62, 0.62]) {
      buildGroundedChair(detail, cx + sx, y0, cz, sx > 0 ? 1 : -1, pbr.walnut, 0xffffff, dm.rankanCrimsonVelvet)
    }
  }
}

// ----------------------------------------------------------------------------
// 8. Public Scene Builder Entrypoint
// ----------------------------------------------------------------------------

export function daimaruMidArt(scene: T.Scene): (p: Pos) => void {
  const updaters: ((p: Pos) => void)[] = []

  // Exactly 4 packed OscSignAtlas sheets (<= 4 budget; each <= 2048 x 1600, FrontSide, 1 draw call each!)
  const atlas6f = new OscSignAtlas({
    name: 'Daimaru Umeda 6F Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 150,
    theme: 'daimaru',
  })
  const atlas7f = new OscSignAtlas({
    name: 'Daimaru Umeda 7F Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 145,
    theme: 'daimaru',
  })
  const atlas8f = new OscSignAtlas({
    name: 'Daimaru Umeda 8F Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 150,
    theme: 'daimaru',
  })
  const atlasHoarding = new OscSignAtlas({
    name: 'Daimaru Umeda 4F-5F Renovation Shaft Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1024,
    pxPerMeter: 170,
    theme: 'daimaru',
  })

  const atlasByY: Record<DaimaruMidFloorY, OscSignAtlas> = {
    18: atlas6f,
    22: atlas7f,
    26: atlas8f,
  }

  // --- Register Shop Fascias into Their Respective Floor Atlas ---
  for (const s of daimaruMidShops) {
    const atlas = atlasByY[s.y]
    const wX = s.x1 - s.x0
    const wZ = s.z1 - s.z0
    const faces = s.secondaryFront ? [s.front, s.secondaryFront] : [s.front]
    for (const face of faces) {
      const span = face === 'north' || face === 'south' ? wX : wZ
      const signW = Math.max(2.6, Math.min(5.8, span - 0.6))
      const signH = 0.54
      const id = `shop-${s.id}-${face}`
      if (atlas.hasPanel(id)) continue
      atlas.addPanel(
        id,
        signW,
        signH,
        (c, cw, ch) =>
          drawOscFascia(c, cw, ch, {
            title: s.name,
            sub: s.sub,
            bg: s.fasciaBg,
            fg: s.fasciaFg,
            subColor: s.fasciaSub,
            accent: s.accent,
          }),
        { texts: [s.name, s.jp] },
      )
    }
  }

  // --- Register 6F Hero & Guide Panels ---
  atlas6f
    .addPanel('6f-toki-transom-in', 5.4, 0.52, (c, w, h) => drawTokiPortalTransom(c, w, h, false), {
      texts: ['大丸梅田店 6F', 'DAIMARU UMEDA 6F'],
    })
    .addPanel('6f-toki-transom-out', 5.4, 0.52, (c, w, h) => drawTokiPortalTransom(c, w, h, true), {
      texts: ['5F 時空の広場 連絡口', 'TOKI-NO-HIROBA PLAZA'],
    })
    .addPanel('6f-expo-header', 6.4, 0.64, drawExpoHeader, {
      texts: ['EXPO 2025 OFFICIAL STORE', 'DAIMARU UMEDA'],
    })
    .addPanel('6f-expo-arigato', 2.46, 0.42, drawExpoArigatoNeon, { texts: ['ありがとう'] })
    .addPanel('6f-expo-plinth-front', 2.6, 0.68, drawExpoPlinthFront, { texts: ['EXPO 2025'] })
    .addPanel('6f-expo-banner', 0.98, 2.24, drawExpoBanner, {
      texts: ['EXPO 2025', 'OFFICIAL STORE', 'DAIMARU UMEDA'],
    })
    .addPanel('6f-toptoy-fascia', 6.2, 0.62, drawTopToyFascia, { texts: ['TOP TOY'] })
    .addPanel('6f-toptoy-fascia-end', 2.76, 0.62, drawTopToyFascia, { texts: ['TOP TOY'] })
    .addPanel('6f-harbs-fascia', 8.4, 0.72, drawHarbsFiligreeFascia, { texts: ['HARBS'] })
    .addPanel(
      '6f-guide-monolith',
      1.04,
      1.48,
      (c, w, h) =>
        drawMidFloorGuide(c, w, h, '6F', '婦人服・催事・カフェ', 'LADIES · EXPO 2025 · TOP TOY · HARBS', [
          '5F 時空の広場 連絡口 (北中央)',
          'EXPO 2025 オフィシャルストア (中央西)',
          'TOP TOY キャラクター展 (東扶梯北)',
          'HARBS フレッシュケーキ&カフェ (南西)',
          'Theory / UNTITLED / INDIVI / Y’s',
          '南東パノラマガラスラウンジ (南東)',
        ]),
      { texts: ['DAIMARU UMEDA', '6F', 'FLOOR GUIDE', 'EXPO 2025', 'TOP TOY', 'HARBS'] },
    )

  // --- Register 7F Hero, Artworks & Guide Panels ---
  atlas7f
    .addPanel(
      '7f-art-portal',
      5.4,
      0.52,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'ART GALLERY UMEDA',
          sub: 'アートギャラリーウメダ · CONTEMPORARY ART SALON',
          bg: '#26282c',
          fg: '#ffffff',
          subColor: '#d0cfc8',
          accent: '#c8a664',
        }),
      { texts: ['ART GALLERY UMEDA', 'アートギャラリーウメダ'] },
    )
    .addPanel('7f-art-canvas-1', 2.4, 1.56, (c, w, h) => drawGalleryArtwork(c, w, h, 0), { texts: ['ART GALLERY'] })
    .addPanel('7f-art-canvas-2', 2.4, 1.56, (c, w, h) => drawGalleryArtwork(c, w, h, 1), { texts: ['ART GALLERY'] })
    .addPanel('7f-art-canvas-3', 2.4, 1.56, (c, w, h) => drawGalleryArtwork(c, w, h, 2), { texts: ['ART GALLERY'] })
    .addPanel('7f-art-canvas-4', 2.4, 1.56, (c, w, h) => drawGalleryArtwork(c, w, h, 3), { texts: ['ART GALLERY'] })
    .addPanel('7f-mofusand-fascia', 6.2, 0.62, drawMofusandFascia, {
      texts: ['mofusand', 'もふもふストア'],
    })
    .addPanel('7f-mofusand-fascia-end', 2.76, 0.62, drawMofusandFascia, {
      texts: ['mofusand', 'もふもふストア'],
    })
    .addPanel('7f-cacao-hero', 5.8, 1.48, drawCacaoHeroWall, {
      texts: ['CACAO SAMPAKA', 'カカオサンパカ'],
    })
    .addPanel('7f-cacao-menu', 0.82, 1.24, drawCacaoMenuBoard, {
      texts: ['CACAO SAMPAKA', 'FOOD MENU'],
    })
    .addPanel(
      '7f-guide-monolith',
      1.04,
      1.48,
      (c, w, h) =>
        drawMidFloorGuide(c, w, h, '7F', 'アート・バッグ・こども服・カフェ', 'ART · HANDBAGS · KIDS · CAFE', [
          'アートギャラリーウメダ (北東)',
          'mofusand もふもふストア (東扶梯北)',
          'カカオサンパカ カフェ (南西)',
          'COACH / Longchamp / Marc Jacobs',
          'POLO / MIKI HOUSE / ベビーサロン',
          '外商お得意様カウンター・特設会場 (東)',
        ]),
      { texts: ['DAIMARU UMEDA', '7F', 'FLOOR GUIDE', 'ART GALLERY', 'mofusand', 'CACAO SAMPAKA'] },
    )

  // --- Register 8F Hero & Guide Panels ---
  atlas8f
    .addPanel('8f-rankan-fascia', 5.8, 0.62, drawRankanPortalFascia, {
      texts: ['COFFEE SALON 蘭館', 'コーヒーサロン 蘭館'],
    })
    .addPanel('8f-rankan-stained-glass', 0.64, 1.84, drawRankanStainedGlass, { texts: ['蘭館'] })
    .addPanel(
      '8f-rankan-print-1',
      0.56,
      0.7,
      (c, w, h) => {
        c.fillStyle = '#f6f1e4'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#e0d6c2'
        c.fillRect(w * 0.12, h * 0.12, w * 0.76, h * 0.76)
        c.fillStyle = '#92b49a'
        c.fillRect(w * 0.16, h * 0.46, w * 0.68, h * 0.36)
        c.fillStyle = '#c88c68'
        c.fillRect(w * 0.28, h * 0.28, w * 0.38, h * 0.42)
        c.fillStyle = '#6c5240'
        c.fillRect(w * 0.38, h * 0.46, w * 0.16, h * 0.24)
      },
      { texts: ['蘭館'] },
    )
    .addPanel(
      '8f-rankan-print-2',
      0.56,
      0.7,
      (c, w, h) => {
        c.fillStyle = '#f6f1e4'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#dce6ec'
        c.fillRect(w * 0.12, h * 0.12, w * 0.76, h * 0.46)
        c.fillStyle = '#a8ba90'
        c.fillRect(w * 0.12, h * 0.56, w * 0.76, h * 0.32)
        c.fillStyle = '#d4a464'
        c.beginPath()
        c.arc(w * 0.62, h * 0.34, w * 0.14, 0, pi * 2)
        c.fill()
      },
      { texts: ['蘭館'] },
    )
    .addPanel(
      '8f-rankan-menu',
      0.42,
      0.56,
      (c, w, h) => {
        c.fillStyle = '#2d241e'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#c8a464'
        c.lineWidth = 3
        c.strokeRect(6, 6, w - 12, h - 12)
        label(c, 'COFFEE SALON', w * 0.5, h * 0.24, h * 0.085, '#e8cf94', 720, 'center', w * 0.8)
        label(c, '蘭 館', w * 0.5, h * 0.46, h * 0.14, '#ffffff', 780, 'center', w * 0.72)
        label(c, 'ROASTED BLEND', w * 0.5, h * 0.7, h * 0.072, '#d8c8b0', 600, 'center', w * 0.8)
        label(c, 'CHIFFON CAKE', w * 0.5, h * 0.84, h * 0.072, '#d8c8b0', 600, 'center', w * 0.8)
      },
      { texts: ['COFFEE SALON 蘭館'] },
    )
    .addPanel('8f-overlook-plaque', 1.12, 0.34, drawOverlookPlaque, {
      texts: ['南東パノラマ展望廊', 'SE CURVED GLASS OVERLOOK', 'MIDOSUJI VIEW'],
    })
    .addPanel(
      '8f-guide-monolith',
      1.04,
      1.48,
      (c, w, h) =>
        drawMidFloorGuide(c, w, h, '8F', '紳士服・ゴルフ・アウトドア・蘭館', "MEN'S · GOLF · OUTDOOR · OVERLOOK", [
          'PEARLY GATES / adidas / New Balance Golf',
          'Columbia / AIGLE / LACOSTE (北)',
          'Yohji Yamamoto / Porter / TUMI (中央西)',
          'Samsonite / REGAL / 紳士くつ (西・南)',
          'コーヒーサロン 蘭館 (南西)',
          '南東パノラマ展望廊 / 御堂筋ビュー (南東)',
        ]),
      { texts: ['DAIMARU UMEDA', '8F', 'FLOOR GUIDE', 'PEARLY GATES', 'RANKAN'] },
    )

  // --- Register 4F/5F Renovation Hoarding Shaft Panels ---
  atlasHoarding
    .addPanel('4f5f-hoarding-notice', 2.6, 1.12, drawRenovationNotice, {
      texts: ['4F・5F 改装中', '2027年春リニューアル予定', '4F・5F Under Renovation', 'Reopening Spring 2027'],
    })
    .addPanel('4f5f-shaft-header', 3.2, 0.84, drawRenovationPortalHeader, {
      texts: ['4F・5F 改装中', '6F 直通', 'Under Renovation', 'Reopening Spring 2027'],
    })

  // --- Register All 9 Paired Escalator Blades Across the 4 Atlases ---
  const escAtlasForY = (y: 12 | 18 | 22 | 26): OscSignAtlas =>
    y === 12 ? atlasHoarding : atlasByY[y]

  for (const e of daimaruMidEscalators) {
    const lowAtlas = escAtlasForY(e.fromY)
    const upAtlas = escAtlasForY(e.toY)
    lowAtlas.addPanel(
      `esc-${e.id}-up`,
      2.46,
      0.44,
      (c, w, h) => drawMidEscBlade(c, w, h, e.toFloor, e.upJp, e.upEn, 'up'),
      { texts: [e.toFloor, e.upJp, e.upEn] },
    )
    lowAtlas.addPanel(
      `esc-${e.id}-low-back`,
      2.46,
      0.44,
      (c, w, h) => drawMidEscBlade(c, w, h, e.fromFloor, e.downJp, e.downEn, 'down'),
      { texts: [e.fromFloor] },
    )
    upAtlas.addPanel(
      `esc-${e.id}-down`,
      2.46,
      0.44,
      (c, w, h) => drawMidEscBlade(c, w, h, e.fromFloor, e.downJp, e.downEn, 'down'),
      { texts: [e.fromFloor, e.downJp, e.downEn] },
    )
    upAtlas.addPanel(
      `esc-${e.id}-up-back`,
      2.46,
      0.44,
      (c, w, h) => drawMidEscBlade(c, w, h, e.toFloor, e.upJp, e.upEn, 'up'),
      { texts: [e.toFloor] },
    )
  }

  // --- Build Scene Groups & Batches per Floor + 4F/5F Renovation Shafts ---
  const makeFloor = (labelName: string) => {
    const mainGroup = new T.Group()
    mainGroup.name = `${labelName} Interior`
    const detailGroup = new T.Group()
    detailGroup.name = `${labelName} Details`
    scene.add(mainGroup, detailGroup)
    return { mainGroup, detailGroup, main: new Batch(mainGroup), detail: new Batch(detailGroup) }
  }

  const floor6 = makeFloor('Daimaru Umeda 6F')
  const floor7 = makeFloor('Daimaru Umeda 7F')
  const floor8 = makeFloor('Daimaru Umeda 8F')
  const hoardingShafts = makeFloor('Daimaru Umeda 4F-5F Renovation Shafts')

  const floorPackByY: Record<DaimaruMidFloorY, ReturnType<typeof makeFloor>> = {
    18: floor6,
    22: floor7,
    26: floor8,
  }

  for (const y of DAIMARU_MID_FLOORS) {
    const pack = floorPackByY[y]
    const atlas = atlasByY[y]
    buildMidFloorInlays(pack.main, y)
    buildMidCeilingAndLighting(pack.mainGroup, pack.main, pack.detail, y)
    for (const s of daimaruMidShops) {
      if (s.y === y) buildMidShop(pack.main, pack.detail, atlas, s)
    }
    for (const f of daimaruMidFixtures) {
      if (f.y === y) buildMidFixture(pack.main, pack.detail, atlas, f)
    }
  }

  // Hero showpiece overlays for 6F, 7F, 8F
  build6fTokiWelcomePortal(floor6.main, atlas6f)
  build6fHeroSetpieces(floor6.main, floor6.detail, atlas6f)
  build7fHeroSetpieces(floor7.main, floor7.detail, atlas7f)
  build8fHeroSetpieces(floor8.mainGroup, floor8.main, floor8.detail, atlas8f)

  // All 9 paired escalators + 3F->6F "4F・5F 改装中" renovation hoarding pass-through shafts!
  const ceilYByFloor: Record<12 | 18 | 22 | 26, number> = {
    12: 17.14,
    18: DAIMARU_MID_CEILINGS[18].underside,
    22: DAIMARU_MID_CEILINGS[22].underside,
    26: DAIMARU_MID_CEILINGS[26].underside,
  }
  for (const e of daimaruMidEscalators) {
    buildMidEscalator(
      e.fromY === 12 ? hoardingShafts.main : floorPackByY[e.fromY].main,
      floorPackByY[e.toY].main,
      e.fromY === 12 ? hoardingShafts.main : null,
      e,
      ceilYByFloor[e.fromY],
      ceilYByFloor[e.toY],
      escAtlasForY(e.fromY),
      escAtlasForY(e.toY),
      atlasHoarding,
    )
  }

  // Finish Batches, Flush 4 Atlases (1 draw call each!) & Attach Strict oscFloorVisibility
  const finishFloor = (
    pack: ReturnType<typeof makeFloor>,
    atlas: OscSignAtlas,
    floorY: number,
    z0: number,
  ) => {
    pack.main.finish(105)
    pack.detail.finish(70)
    atlas.flush(pack.mainGroup, 105)
    updaters.push(
      oscFloorVisibility({
        floorY,
        x0: -63.0,
        x1: 59.0,
        z0,
        z1: 120.0,
        pad: 65,
        dy: 4.8,
        detailPad: 45,
        detailDy: 3.6,
      }).attach(pack.mainGroup, pack.detailGroup),
    )
  }

  finishFloor(floor6, atlas6f, DAIMARU_6F_Y, 61.5)
  finishFloor(floor7, atlas7f, DAIMARU_7F_Y, 63.0)
  finishFloor(floor8, atlas8f, DAIMARU_8F_Y, 63.0)
  // 4F/5F Renovation Shafts visible continuously from 3F (y=12) through 3F->6F ride to 6F (y=18)!
  finishFloor(hoardingShafts, atlasHoarding, 15.0, 72.0)

  return (p: Pos) => {
    for (const update of updaters) update(p)
  }
}
