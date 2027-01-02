import * as T from 'three'
import { applyInstancedWorldUv, Batch, canvas, contact, glow, label, onResetArt, random, solid, steel, warm } from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import { inRing, rampPoint, type Point, type Pos, type Ramp } from '../../../../core/world.ts'
import { drawArrow, type Ink } from '../../signage/index.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import {
  drawOscFascia,
  OSC_PALETTE,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
} from '../oscSharedArt.ts'
import {
  HANSHIN_CENTRAL_LIFT,
  HANSHIN_EAST_LIFT,
  HANSHIN_MID_OUTLINE,
  HANSHIN_MID_RAMPS,
  HANSHIN_UPPER_RAMPS,
  HANSHIN_WEST_LIFT,
  type Box2D,
  type HanshinRampSpec,
} from './hanshinUpperCore.ts'
import {
  HANSHIN_MID_CEIL_BY_Y,
  HANSHIN_MID_FLOORS,
  hanshinMidBenches,
  hanshinMidCafeTables,
  hanshinMidPiersByY,
  hanshinMidProps,
  hanshinMidRamps,
  hanshinMidShops,
  type HanshinBenchSpec,
  type HanshinCafeTableSpec,
  type HanshinFaceDir,
  type HanshinMidFloorY,
  type HanshinMidPropSpec,
  type HanshinMidShopSpec,
} from './hanshinMidLayout.ts'

// ============================================================================
// Wave 1 — Hanshin Department Store Umeda Main Store 3F–7F Mid Retail Floors
// 4K Architectural Interior & Signage Builder
//
// Performance, VRAM & Architectural Guardrails:
//   - Exactly 5 independent per-floor T.Group pairs (3F–7F) wired to
//     oscFloorVisibility({ floorY, x0: 18, x1: 170, z0: 183, z1: 328, dy: 6.8, detailDy: 4.5 }).
//   - Exactly 5 packed OscSignAtlas sheets (1 per floor, <= 2048 x 2048,
//     strictly FrontSide, 1 draw call per floor, zero aspect distortion).
//   - Exact ExtrudeGeometry boomerang ceiling slabs with CCW holes cut for ALL
//     outgoing escalators (3F->4F, 4F->5F, 5F->6F, 6F->7F AND 7F->8F) plus all
//     3 lift shafts (West, Central, East Glass Lift), seated strictly at
//     ceilY = HANSHIN_CEIL_SPECS[floor].ceilY (never colliding with slab above!).
//   - Distinct per-floor real-world finishes (2026-12-15 18:18 JST):
//       3F: Cream sprayed skeleton ceiling + starlight micro-pendant matrix
//       4F: White exposed ceiling + pale oak escalator frames + greenery planters
//       5F: Pale oak escalator canopies + walnut/navy menswear & golf south wing
//       6F: Kids pastel globe pendants + Sesame Street Market (retro mosaic,
//           bright yellow NY newsstand, Christmas tree) + Umeda Loft (vivid
//           yellow metal mesh grid partitions & dense white track-light arrays)
//       7F: Serene natural oak living floor + Afternoon Tea TEAROOM + Koholo
//           Cafe + expansive South Wing MUJI flagship in pale Japanese oak
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const orbGeo = new T.SphereGeometry(0.5, 12, 10)
const coneGeo = new T.ConeGeometry(0.5, 1, 14)

// ============================================================================
// 1. Lazily-Cached Bespoke Hanshin 3F–7F Procedural PBR Materials
//    (Cleanly disposed & nulled on resetArt() for leak-free station re-entry)
// ============================================================================

interface HanshinMidMats {
  readonly terrazzoLight: T.MeshStandardMaterial
  readonly loftTerrazzo: T.MeshStandardMaterial
  readonly paleOakPlank: T.MeshStandardMaterial
  readonly sesameMosaic: T.MeshStandardMaterial
  readonly skeletonCeiling: T.MeshStandardMaterial
  readonly loftYellowMesh: T.MeshStandardMaterial
  readonly loftYellowSolid: T.MeshStandardMaterial
  readonly mujiCrimson: T.MeshStandardMaterial
  readonly hanshinGreen: T.MeshStandardMaterial
  readonly blushPlaster: T.MeshStandardMaterial
  readonly golfNavy: T.MeshStandardMaterial
  readonly heritageGreen: T.MeshStandardMaterial
  readonly mikiRed: T.MeshStandardMaterial
  readonly athleticBlue: T.MeshStandardMaterial
  readonly foliageGreen: T.MeshStandardMaterial
}

let cachedMats: HanshinMidMats | null = null

function makeTerrazzoTex(seed: number, baseHex: string, flecks: readonly string[], rep = 10) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = baseHex
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 650; i++) {
      c.fillStyle = flecks[Math.floor(rng() * flecks.length)]
      c.fillRect(rng() * 256, rng() * 256, 1.5 + rng() * 3.2, 1.5 + rng() * 3.2)
    }
    c.fillStyle = 'rgba(130, 124, 114, 0.16)'
    c.fillRect(0, 127, 256, 1.5)
    c.fillRect(127, 0, 1.5, 256)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(rep, rep)
  return tex
}

function makePaleOakTex(seed: number, repX = 8, repY = 12) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#d4bc96'
    c.fillRect(0, 0, 256, 256)
    const rows = 8
    const rh = 256 / rows
    const tones = ['#d9c29e', '#d1b892', '#dec8a6', '#cbb088']
    for (let r = 0; r < rows; r++) {
      const y = r * rh
      c.fillStyle = tones[r % tones.length]
      c.fillRect(0, y + 1, 256, rh - 2)
      for (let k = 0; k < 5; k++) {
        c.fillStyle = k % 2 ? 'rgba(130, 96, 56, 0.12)' : 'rgba(250, 238, 214, 0.16)'
        c.fillRect(0, y + 3 + rng() * (rh - 6), 256, 1.2)
      }
      const joint = ((r * 79 + 37) % 192) + 28
      c.fillStyle = 'rgba(110, 82, 52, 0.28)'
      c.fillRect(joint, y, 1.6, rh)
      c.fillRect(0, y, 256, 1.2)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(repX, repY)
  return tex
}

function makeSesameMosaicTex() {
  // Retro black-and-white basketweave mosaic tile border (6f_sesame_street_market_osakastyle_02.jpg)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#eeece6'
    c.fillRect(0, 0, 256, 256)
    const cell = 32
    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 8; col++) {
        const x = col * cell
        const y = r * cell
        c.strokeStyle = '#bcb8ae'
        c.lineWidth = 1.4
        c.strokeRect(x + 1, y + 1, cell - 2, cell - 2)
        if ((r + col) % 2 === 0) {
          c.fillStyle = '#252628'
          c.fillRect(x + cell * 0.34, y + cell * 0.34, cell * 0.32, cell * 0.32)
        }
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(5, 2)
  return tex
}

function makeSkeletonCeilingTex() {
  const rng = random(3105)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#ede6d8'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 900; i++) {
      const v = 222 + Math.floor(rng() * 20)
      c.fillStyle = `rgba(${v},${v - 5},${v - 14},0.35)`
      c.fillRect(rng() * 256, rng() * 256, 3 + rng() * 6, 3 + rng() * 6)
    }
    // Subtle acoustic fireproof beam ribs
    c.fillStyle = 'rgba(182, 170, 152, 0.28)'
    c.fillRect(0, 0, 256, 16)
    c.fillRect(0, 128, 256, 14)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(14, 14)
  return tex
}

function makeLoftYellowMeshTex() {
  // Iconic Umeda Loft vivid yellow architectural wire-mesh grid (6f_umeda_loft_osakastyle_02.jpg)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#f2dc7e'
    c.fillRect(0, 0, 256, 256)
    // Open subtle interior depth backdrop
    c.fillStyle = '#e7e2d5'
    const step = 16
    for (let y = 0; y < 256; y += step) {
      for (let x = 0; x < 256; x += step) {
        c.fillRect(x + 3, y + 3, step - 6, step - 6)
      }
    }
    // Bright Loft yellow metal grid bars
    c.fillStyle = '#f4c400'
    for (let i = 0; i <= 256; i += step) {
      c.fillRect(i - 2, 0, 4, 256)
      c.fillRect(0, i - 2, 256, 4)
    }
    // Highlight on grid intersections
    c.fillStyle = '#ffe04a'
    for (let y = 0; y <= 256; y += step * 2) {
      for (let x = 0; x <= 256; x += step * 2) {
        c.fillRect(x - 1, y - 1, 2, 2)
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 2)
  return tex
}

function getMats(): HanshinMidMats {
  if (cachedMats) return cachedMats
  const terrazzoLight = new T.MeshStandardMaterial({
    name: 'Hanshin Mid Light Terrazzo Floor',
    map: makeTerrazzoTex(3001, '#e6e0d4', ['#d8d0c2', '#f2ede4', '#c9c0b0', '#e0d9cc'], 1),
    roughness: 0.44,
    metalness: 0.04,
    emissive: 0x39342c,
    emissiveIntensity: 0.22,
    side: T.FrontSide,
  })
  applyInstancedWorldUv(terrazzoLight, 2.4)
  const loftTerrazzo = new T.MeshStandardMaterial({
    name: 'Hanshin 6F Umeda Loft Warm Gray Terrazzo',
    map: makeTerrazzoTex(6001, '#d2cec6', ['#c2bdb4', '#e0dcd4', '#b4afa6', '#dad6ce'], 1),
    roughness: 0.48,
    metalness: 0.05,
    emissive: 0x34322e,
    emissiveIntensity: 0.22,
    side: T.FrontSide,
  })
  applyInstancedWorldUv(loftTerrazzo, 2.4)
  const paleOakPlank = new T.MeshStandardMaterial({
    name: 'Hanshin Mid Pale Japanese Oak Plank',
    map: makePaleOakTex(7001, 1, 1),
    roughness: 0.54,
    metalness: 0.04,
    emissive: 0x33281c,
    emissiveIntensity: 0.2,
    side: T.FrontSide,
  })
  applyInstancedWorldUv(paleOakPlank, 2.2)
  const sesameMosaic = new T.MeshStandardMaterial({
    name: 'Hanshin 6F Sesame Street Retro Mosaic',
    map: makeSesameMosaicTex(),
    roughness: 0.36,
    metalness: 0.05,
    emissive: 0x383632,
    emissiveIntensity: 0.24,
    side: T.FrontSide,
  })
  sesameMosaic.map!.repeat.set(1, 1)
  applyInstancedWorldUv(sesameMosaic, 1.6)
  const loftYellowMesh = new T.MeshStandardMaterial({
    name: 'Hanshin 6F Umeda Loft Yellow Metal Mesh',
    map: makeLoftYellowMeshTex(),
    roughness: 0.36,
    metalness: 0.32,
    emissive: 0x483804,
    emissiveIntensity: 0.26,
    side: T.FrontSide,
  })
  loftYellowMesh.map!.repeat.set(1, 1)
  applyInstancedWorldUv(loftYellowMesh, 1.8)
  cachedMats = {
    terrazzoLight,
    loftTerrazzo,
    paleOakPlank,
    sesameMosaic,
    skeletonCeiling: new T.MeshStandardMaterial({
      name: 'Hanshin Mid Sprayed Skeleton Ceiling',
      map: makeSkeletonCeilingTex(),
      roughness: 0.88,
      metalness: 0.02,
      emissive: 0x48433b,
      emissiveIntensity: 0.3,
      side: T.FrontSide,
    }),
    loftYellowMesh,
    loftYellowSolid: new T.MeshStandardMaterial({
      name: 'Hanshin 6F Loft Signature Vivid Yellow',
      color: 0xf4c400,
      roughness: 0.34,
      metalness: 0.16,
      emissive: 0x4e3c00,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    mujiCrimson: new T.MeshStandardMaterial({
      name: 'Hanshin 7F MUJI Crimson Burgundy',
      color: 0x7f0019,
      roughness: 0.42,
      metalness: 0.08,
      emissive: 0x2c020a,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    hanshinGreen: new T.MeshStandardMaterial({
      name: 'Hanshin Signature Deep Green',
      color: 0x174e40,
      roughness: 0.44,
      metalness: 0.08,
      emissive: 0x0a221c,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    blushPlaster: new T.MeshStandardMaterial({
      name: 'Hanshin Mid Soft Blush Ivory Plaster',
      color: 0xf4e8e4,
      roughness: 0.72,
      metalness: 0.03,
      emissive: 0x3f3734,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    golfNavy: new T.MeshStandardMaterial({
      name: 'Hanshin 5F Golf Deep Navy',
      color: 0x182848,
      roughness: 0.34,
      metalness: 0.14,
      emissive: 0x0b152a,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    heritageGreen: new T.MeshStandardMaterial({
      name: 'Hanshin 5F Heritage Hunter Green',
      color: 0x1c3a2a,
      roughness: 0.56,
      metalness: 0.06,
      emissive: 0x0c1a12,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    mikiRed: new T.MeshStandardMaterial({
      name: 'Hanshin 6F MIKI HOUSE Crimson',
      color: 0xc8222a,
      roughness: 0.38,
      metalness: 0.08,
      emissive: 0x3a080c,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    athleticBlue: new T.MeshStandardMaterial({
      name: 'Hanshin 3F ASICS Athletic Blue',
      color: 0x10306e,
      roughness: 0.38,
      metalness: 0.1,
      emissive: 0x08183a,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    foliageGreen: new T.MeshStandardMaterial({
      name: 'Hanshin Indoor Planter Foliage',
      color: 0x3c6b3a,
      roughness: 0.82,
      metalness: 0.02,
      emissive: 0x142614,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
  }
  return cachedMats
}

onResetArt(() => {
  if (!cachedMats) return
  for (const mat of Object.values(cachedMats)) {
    if (mat.map instanceof T.CanvasTexture) {
      const surface = mat.map.source?.data ?? mat.map.image
      mat.map.dispose()
      if (surface) releaseDrawingSurface(surface)
    }
    mat.dispose()
  }
  cachedMats = null
})

// ============================================================================
// 2. Reusable 2D Signage Painters (Packed into 5 Per-Floor OscSignAtlas Sheets)
// ============================================================================

function drawHanshinEscBlade(
  c: Ink,
  w: number,
  h: number,
  floorCode: string,
  jp: string,
  en: string,
  dir: 'up' | 'down',
) {
  // Authentic Hanshin deep botanical green escalator hanging sign (2f_8f_interior_escalator_wood_saito_02.jpg)
  c.fillStyle = '#174e40'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#d4ba7e'
  c.fillRect(0, 0, w, Math.max(3, Math.round(h * 0.07)))
  const badgeW = Math.round(h * 0.92)
  c.fillStyle = '#0f382e'
  c.fillRect(Math.round(h * 0.1), Math.round(h * 0.14), badgeW, Math.round(h * 0.72))
  c.strokeStyle = '#d4ba7e'
  c.lineWidth = Math.max(2, Math.round(h * 0.03))
  c.strokeRect(Math.round(h * 0.1), Math.round(h * 0.14), badgeW, Math.round(h * 0.72))
  label(c, floorCode, h * 0.1 + badgeW / 2, h * 0.52, h * 0.44, '#ffffff', 780, 'center', badgeW * 0.84)
  const tx = h * 0.22 + badgeW
  const textMaxW = w - tx - h * 0.94
  label(c, jp, tx, h * 0.38, h * 0.28, '#ffffff', 720, 'left', textMaxW)
  label(c, en, tx, h * 0.74, h * 0.18, '#d2e2da', 560, 'left', textMaxW)
  drawArrow(c, w - h * 0.46, h * 0.52, h * 0.46, dir === 'up' ? 'upRight' : 'downRight', '#f2d98e')
}

function drawHanshinFloorGuide(
  c: Ink,
  w: number,
  h: number,
  floorCode: string,
  jpTitle: string,
  enTitle: string,
  items: readonly string[],
) {
  c.fillStyle = '#f6f2ea'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#174e40'
  c.fillRect(0, 0, w, h * 0.2)
  c.fillStyle = '#d6bc82'
  c.fillRect(0, h * 0.2, w, Math.max(4, Math.round(h * 0.018)))
  label(c, 'HANSHIN UMEDA MAIN STORE', w * 0.5, h * 0.072, h * 0.044, '#e2cea0', 700, 'center', w * 0.88)
  label(c, `${floorCode}  FLOOR GUIDE`, w * 0.5, h * 0.146, h * 0.068, '#ffffff', 780, 'center', w * 0.88)
  label(c, jpTitle, w * 0.5, h * 0.272, h * 0.054, '#1c2420', 740, 'center', w * 0.9)
  label(c, enTitle, w * 0.5, h * 0.326, h * 0.036, '#5c6660', 580, 'center', w * 0.9)
  const startY = h * 0.382
  const step = (h * 0.56) / Math.max(1, items.length)
  for (let i = 0; i < items.length; i++) {
    const ry = startY + i * step
    c.fillStyle = i % 2 === 0 ? '#ebe5d9' : '#e2dacb'
    c.fillRect(w * 0.06, ry, w * 0.88, step * 0.8)
    label(c, items[i], w * 0.5, ry + step * 0.42, step * 0.42, '#222624', 650, 'center', w * 0.82)
  }
}

function drawLoftHeroSign(c: Ink, w: number, h: number) {
  c.fillStyle = '#f4c400'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#181818'
  c.lineWidth = Math.max(4, Math.round(h * 0.045))
  c.strokeRect(4, 4, w - 8, h - 8)
  label(c, 'Loft', w * 0.5, h * 0.46, h * 0.56, '#141414', 900, 'center', w * 0.84)
  label(c, 'UMEDA LOFT · 梅田ロフト', w * 0.5, h * 0.82, h * 0.16, '#1e1e1e', 740, 'center', w * 0.88)
}

function drawSesameCrestSign(c: Ink, w: number, h: number) {
  // Iconic green-and-yellow 123 SESAME STREET MARKET emblem (6f_sesame_street_market_osakastyle_02.jpg)
  c.fillStyle = '#f4eee0'
  c.fillRect(0, 0, w, h)
  // Yellow outer street-sign frame + classic Sesame green body
  c.fillStyle = '#f4c400'
  c.fillRect(w * 0.04, h * 0.16, w * 0.92, h * 0.52)
  c.fillStyle = '#0e7c44'
  c.fillRect(w * 0.06, h * 0.2, w * 0.88, h * 0.44)
  // Tiny "123" dome cap above
  c.fillStyle = '#f4c400'
  c.fillRect(w * 0.36, h * 0.04, w * 0.28, h * 0.15)
  label(c, '123', w * 0.5, h * 0.125, h * 0.11, '#0e7c44', 820, 'center', w * 0.24)
  label(c, 'SESAME STREET', w * 0.5, h * 0.44, h * 0.24, '#ffffff', 860, 'center', w * 0.82)
  label(c, 'MARKET · CAFE & SHOP', w * 0.5, h * 0.84, h * 0.2, '#0e7c44', 780, 'center', w * 0.86)
}

function drawMujiHeroSign(c: Ink, w: number, h: number) {
  c.fillStyle = '#7f0019'
  c.fillRect(0, 0, w, h)
  label(c, '無印良品', w * 0.34, h * 0.52, h * 0.46, '#ffffff', 780, 'center', w * 0.46)
  c.fillStyle = 'rgba(255, 255, 255, 0.36)'
  c.fillRect(w * 0.6, h * 0.2, 3, h * 0.6)
  label(c, 'MUJI', w * 0.78, h * 0.52, h * 0.48, '#ffffff', 820, 'center', w * 0.32)
}

// ============================================================================
// 3. Ceiling Slab with Exact Outgoing Escalator & Lift Shaft Cutouts
// ============================================================================

const ALL_HANSHIN_RAMPS: readonly HanshinRampSpec[] = [...HANSHIN_MID_RAMPS, ...HANSHIN_UPPER_RAMPS]

function rampCutBox(r: HanshinRampSpec, alongPad = 0.55, acrossPad = 0.28): Box2D {
  const isHoriz = Math.abs(r.x1 - r.x0) >= Math.abs(r.z1 - r.z0)
  if (isHoriz) {
    return {
      x0: Math.min(r.x0, r.x1) - alongPad,
      x1: Math.max(r.x0, r.x1) + alongPad,
      z0: r.z0 - r.w - acrossPad,
      z1: r.z0 + r.w + acrossPad,
    }
  }
  return {
    x0: r.x0 - r.w - acrossPad,
    x1: r.x0 + r.w + acrossPad,
    z0: Math.min(r.z0, r.z1) - alongPad,
    z1: Math.max(r.z0, r.z1) + alongPad,
  }
}

const LIFT_SHAFT_CUTS: readonly Box2D[] = [
  {
    x0: HANSHIN_WEST_LIFT.x - HANSHIN_WEST_LIFT.width / 2 - 0.05,
    x1: HANSHIN_WEST_LIFT.x + HANSHIN_WEST_LIFT.width / 2 + 0.05,
    z0: HANSHIN_WEST_LIFT.z - HANSHIN_WEST_LIFT.depth / 2 - 0.05,
    z1: HANSHIN_WEST_LIFT.z + HANSHIN_WEST_LIFT.depth / 2 + 0.05,
  },
  {
    x0: HANSHIN_CENTRAL_LIFT.x - HANSHIN_CENTRAL_LIFT.width / 2 - 0.05,
    x1: HANSHIN_CENTRAL_LIFT.x + HANSHIN_CENTRAL_LIFT.width / 2 + 0.05,
    z0: HANSHIN_CENTRAL_LIFT.z - HANSHIN_CENTRAL_LIFT.depth / 2 - 0.05,
    z1: HANSHIN_CENTRAL_LIFT.z + HANSHIN_CENTRAL_LIFT.depth / 2 + 0.05,
  },
  {
    x0: HANSHIN_EAST_LIFT.x - HANSHIN_EAST_LIFT.width / 2 - 0.04,
    x1: HANSHIN_EAST_LIFT.x + HANSHIN_EAST_LIFT.width / 2 + 0.04,
    z0: HANSHIN_EAST_LIFT.z - HANSHIN_EAST_LIFT.depth / 2 - 0.04,
    z1: HANSHIN_EAST_LIFT.z + HANSHIN_EAST_LIFT.depth / 2 + 0.04,
  },
]

function inAnyBox(x: number, z: number, boxes: readonly Box2D[], pad = 0): boolean {
  for (const b of boxes) {
    if (x >= b.x0 - pad && x <= b.x1 + pad && z >= b.z0 - pad && z <= b.z1 + pad) return true
  }
  return false
}

function buildFloorCeilingAndLighting(
  mainGroup: T.Group,
  main: Batch,
  detail: Batch,
  y: HanshinMidFloorY,
) {
  const pbr = oscRetailPbr()
  const hm = getMats()
  const { ceilY } = HANSHIN_MID_CEIL_BY_Y[y]
  const slabThickness = 0.1

  // Collect ALL outgoing escalator cutouts (including 7F->8F on 7F!) + 3 lift shaft cutouts
  const outRamps = ALL_HANSHIN_RAMPS.filter((r) => r.fromY === y)
  const holes: Box2D[] = [...outRamps.map((r) => rampCutBox(r, 0.55, 0.28)), ...LIFT_SHAFT_CUTS]

  // Outer CW shape in (x, -z), CCW holes in (x, -z), extruded +Z then rotateX(-pi/2) -> +Y
  const shape = new T.Shape(HANSHIN_MID_OUTLINE.map(([px, pz]) => new T.Vector2(px, -pz)))
  for (const h of holes) {
    const hole = new T.Path([
      new T.Vector2(h.x0, -h.z1),
      new T.Vector2(h.x1, -h.z1),
      new T.Vector2(h.x1, -h.z0),
      new T.Vector2(h.x0, -h.z0),
    ])
    shape.holes.push(hole)
  }

  const ceilGeo = new T.ExtrudeGeometry(shape, { depth: slabThickness, bevelEnabled: false })
  ceilGeo.rotateX(-halfPi)
  const ceilMat = y === 12 || y === 15 ? hm.skeletonCeiling : pbr.matteWhiteCeiling
  const ceilMesh = new T.Mesh(ceilGeo, ceilMat)
  ceilMesh.name = `Hanshin Mid Ceiling y=${y}`
  ceilMesh.position.y = ceilY
  ceilMesh.receiveShadow = true
  ceilMesh.userData.drawDistance = 115
  mainGroup.add(ceilMesh)

  // Skip lighting placement inside any cutout hole (plus generous margin)
  const lightSkip = [...holes, ...ALL_HANSHIN_RAMPS.filter((r) => r.toY === y).map((r) => rampCutBox(r, 0.4, 0.2))]
  const outlineRing = HANSHIN_MID_OUTLINE as Point[]

  // Exposed white structural ceiling ribs & floor-specific lighting atmospheres
  if (y === 12) {
    // 3F: Cream sprayed skeleton ceiling + suspended starlight micro-pendant matrix!
    for (let x = 28; x <= 122; x += 8.5) {
      if (inAnyBox(x, 208, holes, 1.5)) continue
      main.block(x, ceilY - 0.06, 210.5, 0.28, 0.12, 34.0, 0xe8e0d2, pbr.matteWhiteCeiling)
    }
    const rng = random(3012)
    for (let x = 28; x <= 156; x += 4.2) {
      for (let z = 192; z <= 316; z += 4.4) {
        if (!inRing(outlineRing, x, z) || inAnyBox(x, z, lightSkip, 0.9)) continue
        const drop = 0.22 + rng() * 0.1
        // Delicate slender metal drop stem + glowing starlight micro-bulb (strictly >= y + 2.34!)
        detail.block(x, ceilY - drop / 2, z, 0.016, drop, 0.016, 0xd8d2c6, pbr.brushedAluminum)
        detail.block(x, ceilY - drop - 0.024, z, 0.065, 0.048, 0.065, 0xfff3d4, glow, 0, 0, 0, orbGeo)
      }
    }
  } else if (y === 15) {
    // 4F: Crisp white track-light rails + warm recessed downlights
    for (const tz of [201.4, 220.4]) {
      main.block(68.0, ceilY - 0.05, tz, 78.0, 0.05, 0.06, 0xf2f0ea, pbr.brushedAluminum)
    }
    for (let x = 28; x <= 156; x += 5.5) {
      for (let z = 192; z <= 316; z += 5.5) {
        if (!inRing(outlineRing, x, z) || inAnyBox(x, z, lightSkip, 1.0)) continue
        detail.block(x, ceilY - 0.06, z, 0.14, 0.1, 0.14, 0xf0eee8, pbr.brushedAluminum, 0, 0, 0, cylGeo)
        detail.block(x, ceilY - 0.115, z, 0.11, 0.024, 0.11, 0xfff2d8, glow, 0, 0, 0, discGeo)
      }
    }
  } else if (y === 18) {
    // 5F: Clean linear track lighting + warm menswear & golf accent beams in South Wing
    for (const tz of [201.4, 220.4]) {
      main.block(68.0, ceilY - 0.08, tz, 78.0, 0.06, 0.08, 0x322b26, pbr.darkCharcoalFrame)
    }
    for (let x = 28; x <= 156; x += 5.6) {
      for (let z = 192; z <= 316; z += 5.6) {
        if (!inRing(outlineRing, x, z) || inAnyBox(x, z, lightSkip, 1.0)) continue
        const southMens = z > 240
        detail.block(x, ceilY - 0.09, z, 0.18, 0.12, 0.18, southMens ? 0x302924 : 0xeae6de, southMens ? pbr.darkCharcoalFrame : pbr.brushedAluminum, 0, 0, 0, cylGeo)
        detail.block(x, ceilY - 0.155, z, 0.14, 0.026, 0.14, southMens ? 0xffe8be : 0xfff4da, glow, 0, 0, 0, discGeo)
      }
    }
  } else if (y === 22) {
    // 6F: Pastel spherical globe pendants over NW Kids Zone + dense crisp white track arrays over Umeda Loft!
    const pastelColors = [0xf8b2cc, 0xa8d4f8, 0xfff4d6, 0xfbe08a]
    let orbIdx = 0
    for (let x = 28; x <= 82; x += 6.2) {
      for (let z = 194; z <= 232; z += 6.2) {
        if (!inRing(outlineRing, x, z) || inAnyBox(x, z, lightSkip, 1.1)) continue
        const drop = 0.42 + (orbIdx % 3) * 0.12
        detail.block(x, ceilY - drop / 2, z, 0.02, drop, 0.02, 0xe4e0d8, pbr.brushedAluminum)
        detail.block(x, ceilY - drop - 0.16, z, 0.34, 0.34, 0.34, pastelColors[orbIdx % pastelColors.length], glow, 0, 0, 0, orbGeo)
        orbIdx++
      }
    }
    // Dense crisp white track-light arrays over East/South Umeda Loft & Sesame Street Market
    for (let z = 242; z <= 314; z += 6.0) {
      if (inAnyBox(140, z, holes, 0.6)) continue
      main.block(138.0, ceilY - 0.14, z, 18.0, 0.05, 0.06, 0xf6f6f2, pbr.matteWhiteCeiling)
    }
    for (let x = 88; x <= 160; x += 5.0) {
      for (let z = 196; z <= 316; z += 5.0) {
        if (!inRing(outlineRing, x, z) || inAnyBox(x, z, lightSkip, 1.0)) continue
        detail.block(x, ceilY - 0.16, z, 0.14, 0.16, 0.14, 0xf4f4f0, pbr.matteWhiteCeiling, 0, 0, 0, cylGeo)
        detail.block(x, ceilY - 0.25, z, 0.12, 0.028, 0.12, 0xfffaf0, glow, 0, 0, 0, discGeo)
      }
    }
  } else {
    // 7F: Serene warm-white living downlights + suspended pale oak linear light bars over MUJI South Wing!
    for (let z = 244; z <= 312; z += 7.5) {
      if (inAnyBox(136, z, holes, 0.6)) continue
      main.block(137.5, ceilY - 0.18, z, 16.0, 0.08, 0.14, 0xffffff, pbr.warmOak)
      detail.block(137.5, ceilY - 0.228, z, 15.6, 0.024, 0.08, 0xfff2d2, glow)
    }
    for (let x = 28; x <= 132; x += 6.0) {
      for (let z = 192; z <= 232; z += 6.0) {
        if (!inRing(outlineRing, x, z) || inAnyBox(x, z, lightSkip, 1.0)) continue
        detail.block(x, ceilY - 0.03, z, 0.24, 0.03, 0.24, 0xfff0cc, glow, 0, 0, 0, discGeo)
      }
    }
  }
}

// ============================================================================
// 4. Floor Zone Inlays (Strictly Disjoint at y + 0.008, Clearing All Wells!)
// ============================================================================

function buildFloorInlays(main: Batch, y: HanshinMidFloorY) {
  const hm = getMats()
  const inlayY = y + 0.008
  const h = 0.012

  // Walk-in NE Window Cafe warm pale-oak deck (Cosme Kitchen / Fruits / Morozov / Sesame / Koholo)
  main.block(121.0, inlayY, 208.0, 18.0, h, 14.5, 0xffffff, hm.paleOakPlank)

  if (y === 12 || y === 15) {
    // 3F & 4F bright pale terrazzo sales corridor inlay across central block
    main.block(68.0, inlayY, 210.5, 62.0, h, 18.0, 0xf6f3ec, hm.terrazzoLight)
  }

  if (y === 22) {
    // 6F Sesame Street Market authentic retro black-and-white pinwheel mosaic border strip!
    main.block(111.5, inlayY + 0.004, 208.5, 1.6, h, 15.5, 0xffffff, hm.sesameMosaic)
    main.block(120.5, inlayY + 0.004, 215.8, 17.5, h, 1.4, 0xffffff, hm.sesameMosaic)
    // 6F Umeda Loft warm gray terrazzo floor across East & South Wing (clearing South Esc [129.8..140.2, 291.5..310.5])
    main.block(138.0, inlayY, 265.0, 26.0, h, 46.0, 0xffffff, hm.loftTerrazzo)
    main.block(151.5, inlayY, 303.5, 18.5, h, 24.0, 0xffffff, hm.loftTerrazzo)
  }

  if (y === 26) {
    // 7F NW Afternoon Tea TEAROOM warm oak parlor floor
    main.block(32.5, inlayY, 200.5, 17.0, h, 21.0, 0xffffff, hm.paleOakPlank)
    // 7F South Wing MUJI flagship continuous pale natural oak plank flooring!
    main.block(138.0, inlayY, 265.0, 26.0, h, 46.0, 0xffffff, hm.paleOakPlank)
    main.block(151.5, inlayY, 303.5, 18.5, h, 24.0, 0xffffff, hm.paleOakPlank)
  }
}

// ============================================================================
// 5. Escalator Pale-Oak Surrounds, Plenum Collars & Hanshin Green Blades
// ============================================================================

const FLOOR_LABEL_BY_Y: Readonly<Record<number, { readonly code: string; readonly jp: string; readonly en: string }>> = {
  6: { code: '2F', jp: 'アクセサリー・化粧品', en: 'Accessories · Cosmetics' },
  12: { code: '3F', jp: 'シューズ・バッグ・ウェルネス', en: 'Shoes · Bags · Wellness' },
  15: { code: '4F', jp: 'レディースファッション・カフェ', en: 'Ladies Fashion · Cafe Fruits' },
  18: { code: '5F', jp: '男女装・ゴルフ・モロゾフ', en: 'Mens · Ladies · Golf · Cafe' },
  22: { code: '6F', jp: '梅田ロフト・セサミ・キッズ', en: 'Umeda Loft · Sesame · Kids' },
  26: { code: '7F', jp: '無印良品・リビング・ティールーム', en: 'MUJI · Living · Tea Room' },
  29.5: { code: '8F', jp: '催場・アートギャラリー', en: 'Event Hall · Art Gallery' },
}

function buildEscalatorArchitecture(
  main: Batch,
  atlas: OscSignAtlas,
  y: HanshinMidFloorY,
) {
  const pbr = oscRetailPbr()
  const hm = getMats()
  const { ceilY } = HANSHIN_MID_CEIL_BY_Y[y]
  const lowHeadroom = ceilY - y < 2.9

  const placeOnRamp = (
    ramp: Ramp,
    u: number,
    wy: number,
    v: number,
    wV: number,
    hY: number,
    dU: number,
    col: number,
    mat: T.Material,
  ) => {
    const angle = Math.atan2(ramp.dx, ramp.dz)
    const pt = rampPoint(ramp, u, v)
    main.block(pt.x, wy, pt.z, wV, hY, dU, col, mat, angle)
  }

  // Convert HanshinRampSpec into Ramp shape for 7F->8F as well
  const allRamps: readonly (Ramp & { readonly specId: string })[] = [
    ...hanshinMidRamps.map((r, idx) => ({ ...r, specId: HANSHIN_MID_RAMPS[idx].id })),
    ...HANSHIN_UPPER_RAMPS.filter((r) => r.fromY === 26).map((r) => {
      const length = Math.hypot(r.x1 - r.x0, r.z1 - r.z0)
      return {
        specId: r.id,
        from: { x: r.x0, y: r.fromY, z: r.z0 },
        to: { x: r.x1, y: r.toY, z: r.z1 },
        dx: (r.x1 - r.x0) / length,
        dz: (r.z1 - r.z0) / length,
        w: r.w,
        length,
        moving: true,
        paired: r.paired,
      }
    }),
  ]

  const bladeW = lowHeadroom ? 2.16 : 2.38
  const bladeH = lowHeadroom ? 0.34 : 0.42
  const signY = lowHeadroom ? y + 2.36 : y + Math.min(3.04, ceilY - y - 0.42)

  // A. Outgoing escalators departing UP from floor y
  for (const r of allRamps) {
    if (r.from.y !== y) continue
    const angle = Math.atan2(r.dx, r.dz)
    const yLo = ceilY - 0.02
    const yHi = r.to.y + 0.018
    const trimH = 0.04
    const bodyLo = yLo + trimH + 0.002
    const bodyHi = yHi - trimH - 0.002
    const apronH = Math.max(0.14, bodyHi - bodyLo)
    const yMid = (bodyLo + bodyHi) / 2
    const t = 0.12
    const spanU = r.length + 1.1
    const spanV = r.w * 2 + 0.56

    // Hanshin pale-oak ceiling surround frame, bronze reveal strips & warm cove glow around escalator well!
    for (const s of [-1, 1]) {
      placeOnRamp(r, r.length / 2, yMid, s * (r.w + 0.32), t, apronH, spanU, 0xffffff, hm.paleOakPlank)
      placeOnRamp(r, r.length / 2, yLo + trimH / 2, s * (r.w + 0.32), t + 0.01, trimH, spanU, 0xffffff, pbr.brushedBronze)
      placeOnRamp(r, r.length / 2, yHi - trimH / 2, s * (r.w + 0.32), t + 0.01, trimH, spanU, 0xffffff, pbr.brushedBronze)
      placeOnRamp(r, r.length / 2, yLo + 0.026, s * (r.w + 0.22), 0.03, 0.032, r.length + 0.4, warm, glow)
    }
    for (const u of [-0.52, r.length + 0.52]) {
      placeOnRamp(r, u, yMid, 0, spanV, apronH, t, 0xffffff, hm.paleOakPlank)
      placeOnRamp(r, u, yLo + trimH / 2, 0, spanV, trimH, t + 0.01, 0xffffff, pbr.brushedBronze)
      placeOnRamp(r, u, yHi - trimH / 2, 0, spanV, trimH, t + 0.01, 0xffffff, pbr.brushedBronze)
    }

    // Pale-oak approach floor inlay & yellow safety comb strip at boarding apron
    placeOnRamp(r, -1.65, y + 0.008, 0, r.w * 2.1, 0.012, 1.5, 0xffffff, hm.paleOakPlank)
    placeOnRamp(r, -0.88, y + 0.013, 0, r.w * 1.88, 0.012, 0.22, 0xe8b92e, steel)

    // Hanshin deep-green hanging blade pointing UP to next floor
    const p = rampPoint(r, -1.18, 0)
    main.block(p.x, signY, p.z, bladeW + 0.08, bladeH + 0.06, 0.1, 0x174e40, hm.hanshinGreen, angle)
    const rodH = Math.max(0.08, ceilY - (signY + bladeH / 2 + 0.03))
    for (const s of [-0.78, 0.78]) {
      const rp = rampPoint(r, -1.18, s)
      main.block(rp.x, signY + bladeH / 2 + 0.03 + rodH / 2, rp.z, 0.026, rodH, 0.026, 0xffffff, pbr.brushedAluminum)
    }
    const frontP = rampPoint(r, -1.18 - 0.062, 0)
    const backP = rampPoint(r, -1.18 + 0.062, 0)
    atlas.stamp(`esc-${r.specId}-up`, frontP.x, signY, frontP.z, angle + pi)
    atlas.stamp(`esc-${r.specId}-up`, backP.x, signY, backP.z, angle)
  }

  // B. Incoming escalators arriving AT floor y (from floor below)
  for (const r of allRamps) {
    if (r.to.y !== y) continue
    const angle = Math.atan2(r.dx, r.dz)
    // Pale-oak landing apron inlay & yellow safety comb strip at arrival landing
    placeOnRamp(r, r.length + 1.65, y + 0.008, 0, r.w * 2.1, 0.012, 1.5, 0xffffff, hm.paleOakPlank)
    placeOnRamp(r, r.length + 0.88, y + 0.013, 0, r.w * 1.88, 0.012, 0.22, 0xe8b92e, steel)

    // Hanshin deep-green hanging blade pointing DOWN to floor below
    const p = rampPoint(r, r.length + 1.18, 0)
    main.block(p.x, signY, p.z, bladeW + 0.08, bladeH + 0.06, 0.1, 0x174e40, hm.hanshinGreen, angle)
    const rodH = Math.max(0.08, ceilY - (signY + bladeH / 2 + 0.03))
    for (const s of [-0.78, 0.78]) {
      const rp = rampPoint(r, r.length + 1.18, s)
      main.block(rp.x, signY + bladeH / 2 + 0.03 + rodH / 2, rp.z, 0.026, rodH, 0.026, 0xffffff, pbr.brushedAluminum)
    }
    const frontP = rampPoint(r, r.length + 1.18 + 0.062, 0)
    const backP = rampPoint(r, r.length + 1.18 - 0.062, 0)
    atlas.stamp(`esc-${r.specId}-down`, frontP.x, signY, frontP.z, angle)
    atlas.stamp(`esc-${r.specId}-down`, backP.x, signY, backP.z, angle + pi)
  }
}

// ============================================================================
// 6. Structural Piers (8 Cylindrical Columns per Floor)
// ============================================================================

function buildFloorPiers(main: Batch, y: HanshinMidFloorY) {
  const pbr = oscRetailPbr()
  const { ceilY } = HANSHIN_MID_CEIL_BY_Y[y]
  const h = ceilY - y - 0.02
  for (const [px, pz] of hanshinMidPiersByY[y]) {
    main.block(px, y + 0.11, pz, 0.95, 0.22, 0.95, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
    main.block(px, y + 0.222 + (h - 0.364) / 2, pz, 0.9, h - 0.364, 0.9, 0xeee8dc, pbr.travertine, 0, 0, 0, cylGeo)
    main.block(px, y + h - 0.07, pz, 0.96, 0.14, 0.96, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
    main.block(px, y + h - 0.155, pz, 0.93, 0.026, 0.93, 0xffecc4, glow, 0, 0, 0, cylGeo)
    contact(main, px, y + 0.011, pz, 2.3, 2.3)
  }
}

// ============================================================================
// 7. Architectural Retail Boutiques & Island Showcases
// ============================================================================

function faceRot(dir: HanshinFaceDir): number {
  if (dir === 'south') return 0
  if (dir === 'north') return pi
  if (dir === 'east') return halfPi
  return -halfPi
}

function buildShop(main: Batch, detail: Batch, atlas: OscSignAtlas, s: HanshinMidShopSpec) {
  const pbr = oscRetailPbr()
  const hm = getMats()
  const y0 = s.y
  const cx = (s.x0 + s.x1) / 2
  const cz = (s.z0 + s.z1) / 2
  const w = s.x1 - s.x0
  const d = s.z1 - s.z0
  const h = s.height

  const bodyMat =
    s.theme === 'luxuryWalnut' || s.theme === 'restroom'
      ? pbr.walnut
      : s.theme === 'darkLuggage' || s.theme === 'parisianMono' || s.theme === 'porterOrange'
        ? pbr.darkCharcoalFrame
        : s.theme === 'heritageGreen'
          ? hm.heritageGreen
          : s.theme === 'golfNavy'
            ? hm.golfNavy
            : s.theme === 'mikiRed' || s.theme === 'redShoe'
              ? hm.mikiRed
              : s.theme === 'athleticBlue'
                ? hm.athleticBlue
                : s.theme === 'blushSalon' || s.theme === 'kidsPastel'
                  ? hm.blushPlaster
                  : s.theme === 'outdoorWood' || s.theme === 'livingWarm' || s.theme === 'mujiOak'
                    ? pbr.warmOak
                    : s.theme === 'loftWhite'
                      ? pbr.matteWhiteCeiling
                      : s.theme === 'silverLuggage'
                        ? pbr.brushedAluminum
                        : pbr.champagneLimestone

  const bodyTint =
    s.theme === 'wellnessIvory' || s.theme === 'minimalStone' || s.theme === 'champagneBoutique'
      ? 0xf4efe6
      : s.theme === 'provenceYellow'
        ? 0xf6de8a
        : s.theme === 'wellnessBotanical'
          ? 0xe8ece4
          : 0xffffff

  const trimMat =
    s.theme === 'darkLuggage' || s.theme === 'parisianMono' || s.theme === 'athleticBlue'
      ? pbr.brushedAluminum
      : s.theme === 'loftWhite'
        ? hm.loftYellowSolid
        : pbr.brushedBronze

  if (s.lowIsland) {
    // Open-sightline island showcase with strictly disjoint vertical tiers (>=0.022 m gaps, zero coplanar!):
    //   - Grounded plinth [0..0.16] -> body cabinet [0.182..0.940] -> travertine tabletop [0.962..1.022]
    //   - Compartmentalized central display spine + flanking category bays (eliminating empty tabletop!)
    //   - Matte warm-white / oak soffit canopy + slim 0.055 m perimeter warm cove strips (NO full-panel glow!)
    const canopyY = Math.min(h - 0.4, 2.22)
    main.block(cx, y0 + 0.08, cz, w, 0.16, d, 0x342f2a, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.561, cz, w - 0.06, 0.758, d - 0.06, bodyTint, bodyMat)
    main.block(cx, y0 + 0.992, cz, w + 0.02, 0.06, d + 0.02, 0xf6f3ec, pbr.travertine)

    const isFashionRack = y0 === 15 || s.theme === 'kidsPastel'
    const isLeatherBags = s.id === '3f-hiroko-admj' || s.id === '3f-motherhouse'
    const isTowelOrLiving = y0 === 26
    const stockPalette =
      s.theme === 'provenceYellow'
        ? [0xf2c830, 0xfff2c6, 0x8eb268, 0xe8a02e]
        : s.theme === 'wellnessBotanical'
          ? [0x4c7450, 0xd8c8a0, 0xf4efe4, 0x7c9a68]
          : s.theme === 'parisianMono'
            ? [0x222428, 0xf4f2ec, 0x5c6068, 0xd6d2c8]
            : s.theme === 'loftWhite'
              ? [0xf4c400, 0x3890d8, 0xe85a48, 0xf6f4ee]
              : s.theme === 'kidsPastel'
                ? [0xf6b8c6, 0xa8d4f0, 0xf8e08e, 0xe2eedc]
                : isLeatherBags
                  ? [0x6e442c, 0x2a2422, 0xc89a64, 0x8c3438]
                  : isTowelOrLiving
                    ? [0xf4efe6, 0xc8d4cc, 0xd8c4a6, 0x9cb0c2]
                    : [0xe6d8c4, 0x322b26, 0xf4efe4, 0xc29868]

    // 1. Central stepped merchandising spine along X (divides North & South showcase bays)
    const spineW = Math.max(2.4, w - 1.35)
    const spineD = Math.min(1.42, d * 0.22)
    const spineMat = s.theme === 'loftWhite' ? hm.loftYellowSolid : isFashionRack ? pbr.warmOak : bodyMat
    main.block(cx, y0 + 1.144, cz, spineW, 0.2, spineD, bodyTint, spineMat)
    main.block(cx, y0 + 1.376, cz, spineW - 0.36, 0.22, Math.max(0.68, spineD - 0.32), 0xf6f3ec, pbr.warmOak)

    // Central spine upper merchandising (garment rails on 4F/6F fashion; tiered stands/bags/bottles on 3F/7F)
    const spineSlots = Math.max(3, Math.floor((spineW - 0.8) / 1.55))
    if (isFashionRack) {
      const railSpan = spineW - 0.9
      for (const rx of [cx - railSpan / 2, cx, cx + railSpan / 2]) {
        main.block(rx, y0 + 1.718, cz, 0.042, 0.42, 0.042, 0xffffff, trimMat)
      }
      main.block(cx, y0 + 1.962, cz, railSpan + 0.08, 0.028, 0.036, 0xffffff, trimMat)
      const hangCount = Math.max(6, Math.floor(railSpan / 0.72))
      for (let i = 0; i < hangCount; i++) {
        const hx = cx - railSpan / 2 + 0.36 + (i * (railSpan - 0.72)) / Math.max(1, hangCount - 1)
        const col = stockPalette[i % stockPalette.length]
        detail.block(hx, y0 + 1.73, cz, 0.14, 0.36, 0.42, col, solid)
      }
    } else {
      for (let i = 0; i < spineSlots; i++) {
        const sx = cx - (spineW - 1.1) / 2 + (i * (spineW - 1.1)) / Math.max(1, spineSlots - 1)
        const colA = stockPalette[i % stockPalette.length]
        const colB = stockPalette[(i + 2) % stockPalette.length]
        if (isLeatherBags) {
          // Structured handbag + clutch riser on central spine
          detail.block(sx - 0.18, y0 + 1.66, cz, 0.34, 0.3, 0.16, colA, solid)
          detail.block(sx - 0.18, y0 + 1.84, cz, 0.2, 0.03, 0.03, 0xffffff, trimMat)
          detail.block(sx + 0.22, y0 + 1.6, cz, 0.26, 0.18, 0.12, colB, solid)
        } else {
          // Tiered cosmetics/living display stand & vessel cluster
          detail.block(sx - 0.18, y0 + 1.62, cz, 0.16, 0.22, 0.16, colA, steel, 0, 0, 0, cylGeo)
          detail.block(sx + 0.14, y0 + 1.66, cz, 0.28, 0.28, 0.24, colB, solid)
          detail.block(sx, y0 + 1.56, cz + 0.2, 0.42, 0.1, 0.04, 0xf6f3ec, pbr.travertine)
        }
      }
    }

    // 2. Compartmentalized North & South display bays (stepped trays, folded apparel/towels, bags, cosmetics & vitrines)
    const bayCount = Math.max(3, Math.floor((w - 1.2) / 2.2))
    const bayStep = (w - 1.2) / bayCount
    const bayW = Math.max(1.2, bayStep - 0.32)
    const sideOffsetZ = Math.min(d * 0.33, d / 2 - 0.62)
    const bayD = Math.min(1.18, Math.max(0.76, d * 0.22))

    for (const side of [-1, 1] as const) {
      const bz = cz + side * sideOffsetZ
      for (let i = 0; i < bayCount; i++) {
        const bx = s.x0 + 0.6 + (i + 0.5) * bayStep
        // Modular compartmentalized display tray resting 0.022 m above travertine tabletop
        main.block(bx, y0 + 1.079, bz, bayW, 0.07, bayD, 0xf3eee4, i % 2 === 0 ? pbr.warmOak : pbr.champagneLimestone)
        const col0 = stockPalette[(i + (side > 0 ? 1 : 0)) % stockPalette.length]
        const col1 = stockPalette[(i + 2) % stockPalette.length]
        const col2 = stockPalette[(i + 3) % stockPalette.length]

        if (isFashionRack) {
          // Folded knitwear/denim stacks + accessory/hat stand
          detail.block(bx - bayW * 0.24, y0 + 1.21, bz, 0.36, 0.14, 0.32, col0, solid)
          detail.block(bx - bayW * 0.24, y0 + 1.35, bz, 0.32, 0.1, 0.28, col1, solid)
          detail.block(bx + bayW * 0.2, y0 + 1.24, bz, 0.05, 0.2, 0.05, 0xffffff, trimMat, 0, 0, 0, cylGeo)
          detail.block(bx + bayW * 0.2, y0 + 1.39, bz, 0.3, 0.12, 0.3, col2, solid, 0, 0, 0, orbGeo)
        } else if (isLeatherBags) {
          // Structured leather bags & angled wallet showcase
          detail.block(bx - bayW * 0.22, y0 + 1.29, bz, 0.34, 0.28, 0.18, col0, solid)
          detail.block(bx + bayW * 0.2, y0 + 1.23, bz, 0.28, 0.18, 0.22, col1, solid)
          if (i % 2 === 0) {
            // Sleek compartmentalized glass vitrine cover over alternate bays
            main.block(bx, y0 + 1.32, bz, bayW - 0.06, 0.36, bayD - 0.06, 0xffffff, pbr.clearGlass)
          }
        } else if (isTowelOrLiving) {
          // Folded Imabari towels / apothecary bottles / craft ceramics
          for (let k = -1; k <= 1; k++) {
            detail.block(bx + k * (bayW * 0.26), y0 + 1.22, bz, 0.28, 0.16, 0.32, stockPalette[(i + k + 4) % stockPalette.length], solid)
            detail.block(bx + k * (bayW * 0.26), y0 + 1.35, bz, 0.22, 0.08, 0.24, stockPalette[(i + k + 5) % stockPalette.length], solid)
          }
        } else {
          // Wellness cosmetics bottles, jars, skincare gift boxes & tester mirror
          detail.block(bx - bayW * 0.26, y0 + 1.25, bz, 0.13, 0.22, 0.13, col0, steel, 0, 0, 0, cylGeo)
          detail.block(bx - bayW * 0.06, y0 + 1.22, bz, 0.24, 0.16, 0.22, col1, steel)
          detail.block(bx + bayW * 0.22, y0 + 1.28, bz, 0.26, 0.28, 0.06, 0xf2ece0, pbr.brushedBronze)
          detail.block(bx + bayW * 0.22, y0 + 1.24, bz + side * 0.14, 0.14, 0.18, 0.14, col2, steel, 0, 0, 0, cylGeo)
        }
      }
    }

    // 3. Four slim corner columns strictly spanning tabletop top (1.044) to canopy soffit bottom (canopyY - 0.024)
    const postH = Math.max(0.4, canopyY - 0.024 - 1.044)
    for (const sx of [s.x0 + 0.18, s.x1 - 0.18]) {
      for (const sz of [s.z0 + 0.18, s.z1 - 0.18]) {
        main.block(sx, y0 + 1.044 + postH / 2, sz, 0.08, postH, 0.08, 0xffffff, trimMat)
      }
    }

    // 4. Airy canopy: matte warm-white soffit plate + slim 0.055 m perimeter warm cove strips + outer fascia box
    //    (Strictly disjoint Y layers >= 0.022 m apart; ZERO full-panel white glow!)
    main.block(cx, y0 + canopyY + 0.012, cz, w - 0.18, 0.024, d - 0.18, 0xf5f0e6, pbr.matteWhiteCeiling)
    const coveY = y0 + canopyY - 0.033
    const coveW = 0.055
    for (const sz of [cz - (d / 2 - 0.22), cz + (d / 2 - 0.22)]) {
      detail.block(cx, coveY, sz, Math.max(0.6, w - 0.44), 0.022, coveW, 0xffe8be, glow)
    }
    for (const sx of [cx - (w / 2 - 0.22), cx + (w / 2 - 0.22)]) {
      detail.block(sx, coveY, cz, coveW, 0.022, Math.max(0.6, d - 0.62), 0xffe8be, glow)
    }
    main.block(
      cx,
      y0 + canopyY + 0.218,
      cz,
      w,
      0.34,
      d,
      0x262422,
      s.theme === 'loftWhite' ? hm.loftYellowSolid : pbr.darkCharcoalFrame,
    )
  } else {
    // Full-height boutique bay: disjoint baseboard, textured retail shell, lit window display & fascia header
    const baseH = 0.16
    const fasciaH = Math.min(0.52, h * 0.2)
    const midH = Math.max(0.8, h - baseH - fasciaH - 0.006)
    main.block(cx, y0 + baseH / 2, cz, w, baseH, d, 0x2c2824, pbr.darkCharcoalFrame)
    main.block(cx, y0 + baseH + 0.003 + midH / 2, cz, w - 0.04, midH, d - 0.04, bodyTint, bodyMat)
    main.block(cx, y0 + h - fasciaH / 2, cz, w + 0.02, fasciaH, d + 0.02, 0x262422, trimMat)

    // Illuminated showcase window niche on front face (disjoint proud trim + folded goods/apparel/shoes!)
    const isNS = s.front === 'north' || s.front === 'south'
    const faceSpan = isNS ? w : d
    const showW = Math.max(1.8, faceSpan - 1.4)
    const showH = Math.min(1.5, midH - 0.35)
    const showY = y0 + baseH + 0.25 + showH / 2
    const signDir = s.front === 'south' || s.front === 'east' ? 1 : -1
    const fx = isNS ? cx : cx + signDir * (w / 2 - 0.01)
    const fz = isNS ? cz + signDir * (d / 2 - 0.01) : cz
    const rot = faceRot(s.front)
    // Subtle dark backing + glass front + warm interior top light bar
    main.block(fx, showY, fz, showW, showH, 0.06, 0x242220, pbr.darkCharcoalFrame, rot)
    const gx = isNS ? cx : cx + signDir * (w / 2 + 0.032)
    const gz = isNS ? cz + signDir * (d / 2 + 0.032) : cz
    detail.block(gx, showY + showH / 2 - 0.06, gz, showW - 0.16, 0.028, 0.04, 0xfff2d2, glow, rot)
    // Curated retail goods silhouettes inside display bay
    const goodsCount = Math.min(6, Math.max(3, Math.floor(showW / 1.5)))
    const goodCols = [0xefe9dc, 0x9c724c, 0x2d384c, 0xb8524a, 0xd4b67a, 0x4c6850]
    for (let k = 0; k < goodsCount; k++) {
      const u = ((k + 0.5) / goodsCount - 0.5) * (showW - 0.6)
      const px = isNS ? cx + u : fx + signDir * 0.04
      const pz = isNS ? fz + signDir * 0.04 : cz + u
      detail.block(px, showY - 0.16, pz, 0.42, 0.66, 0.05, goodCols[(k + Math.round(cx)) % goodCols.length], solid, rot)
    }
  }

  // Stamp primary (and optional secondary) fascia cleanly >= 0.028 m proud of geometry!
  const stampFace = (dir: HanshinFaceDir, suffix: string) => {
    const isNS = dir === 'north' || dir === 'south'
    const faceSpan = isNS ? w : d
    const signW = Math.min(Math.max(2.4, faceSpan - 0.8), 6.2)
    const signH = s.lowIsland ? 0.34 : Math.min(0.46, h * 0.17)
    const signY = s.lowIsland ? y0 + Math.min(h - 0.4, 2.22) + 0.218 : y0 + h - Math.min(0.52, h * 0.2) / 2
    const signDir = dir === 'south' || dir === 'east' ? 1 : -1
    const sx = isNS ? cx : cx + signDir * (w / 2 + 0.032)
    const sz = isNS ? cz + signDir * (d / 2 + 0.032) : cz
    void signW
    void signH
    atlas.stamp(`${s.id}${suffix}`, sx, signY, sz, faceRot(dir))
  }
  stampFace(s.front, '')
  if (s.secondaryFront) stampFace(s.secondaryFront, '')
}

// ============================================================================
// 8. Flagship Walk-In Props (Cafes, Sesame Street, Umeda Loft, MUJI, Planters)
// ============================================================================

function buildProp(main: Batch, detail: Batch, atlas: OscSignAtlas, p: HanshinMidPropSpec) {
  const pbr = oscRetailPbr()
  const hm = getMats()
  const y0 = p.y
  const cx = (p.x0 + p.x1) / 2
  const cz = (p.z0 + p.z1) / 2
  const w = p.x1 - p.x0
  const d = p.z1 - p.z0
  const h = p.height

  if (p.kind === 'cafeCounter') {
    // Recessed front service counter (east half of collider) so staff stands cleanly behind without clipping!
    const counterD = 0.92
    const counterX = p.x1 - counterD / 2
    const isDark = p.theme === 'cafeMorozov' || p.theme === 'koholo'
    const baseMat = isDark ? pbr.walnut : p.theme === 'afternoonTea' ? hm.blushPlaster : pbr.warmOak
    main.block(counterX, y0 + 0.5, cz, counterD, 1.0, d, 0xffffff, baseMat)
    main.block(counterX, y0 + 1.03, cz, counterD + 0.06, 0.06, d + 0.06, 0xf6f3ec, pbr.travertine)
    // Back espresso wall (thin back wall at x0 so interior staff space remains airy!)
    main.block(p.x0 + 0.22, y0 + h / 2, cz, 0.44, h, d, 0xf4efe6, isDark ? pbr.walnut : pbr.champagneLimestone)
    // Overhead menu header canopy linking back wall to front counter
    main.block(cx, y0 + h - 0.24, cz, w, 0.48, d, 0x2a2420, isDark ? pbr.walnut : pbr.darkCharcoalFrame)
    detail.block(counterX, y0 + h - 0.5, cz, 0.14, 0.028, d - 0.4, 0xfff0cc, glow)
    // Glass patisserie/salad vitrine on front counter + colorful tarts/salads/ceramics
    main.block(counterX + 0.08, y0 + 1.28, cz, 0.62, 0.42, d * 0.56, 0xffffff, pbr.clearGlass)
    const dishCols =
      p.theme === 'cosmeKitchen'
        ? [0x5ea048, 0xe87a30, 0xf2d04c, 0xc83e48]
        : p.theme === 'cafeFruits'
          ? [0xe83848, 0xf2b830, 0x8cc858, 0xf8e8d4]
          : [0xf4e4c4, 0x7c4828, 0xe6c88a, 0xd8a868]
    for (let i = 0; i < 4; i++) {
      const dz = cz + ((i - 1.5) * d * 0.46) / 3
      detail.block(counterX + 0.08, y0 + 1.14, dz, 0.34, 0.12, 0.34, dishCols[i], steel, 0, 0, 0, discGeo)
    }
    // Overhead cafe signage facing east toward seating
    atlas.stamp(`prop-${p.id}`, p.x1 + 0.028, y0 + h - 0.24, cz, halfPi)
  } else if (p.kind === 'sesameNewsstand') {
    // 6F Sesame Street Market — Bright Yellow Vintage NY Newsstand Kiosk (6f_sesame_street_market_osakastyle_02.jpg)
    const counterD = 0.94
    const counterX = p.x1 - counterD / 2
    // Iconic vivid yellow paneled front counter + recessed back merchandise rack (staff stands cleanly between!)
    main.block(counterX, y0 + 0.48, cz, counterD, 0.96, d, 0xffffff, hm.loftYellowSolid)
    main.block(counterX, y0 + 0.99, cz, counterD + 0.08, 0.06, d + 0.08, 0xfaf6ec, pbr.travertine)
    main.block(p.x0 + 0.24, y0 + h / 2, cz, 0.48, h, d, 0xffffff, hm.loftYellowSolid)
    // Stepped NY newsstand cornice roof with colorful Sesame character merchandise displays!
    main.block(cx, y0 + h - 0.28, cz, w + 0.16, 0.52, d + 0.16, 0xffffff, hm.loftYellowSolid)
    main.block(cx, y0 + h - 0.01, cz, w + 0.28, 0.08, d + 0.28, 0x0e7c44, hm.hanshinGreen)
    for (const sz of [p.z0 + 0.16, p.z1 - 0.16]) {
      main.block(counterX, y0 + 1.66, sz, 0.16, 1.32, 0.16, 0xffffff, hm.loftYellowSolid)
    }
    // Playful Sesame plush rows (Elmo red, Cookie blue, Big Bird yellow, Oscar green)
    const sesameCols = [0xe42428, 0x1b6ec2, 0xf6c818, 0x2e8c44, 0xf07828]
    for (let i = 0; i < 5; i++) {
      const gz = p.z0 + 0.8 + (i * (d - 1.6)) / 4
      detail.block(counterX, y0 + 1.18, gz, 0.28, 0.3, 0.28, sesameCols[i], steel, 0, 0, 0, orbGeo)
      detail.block(p.x0 + 0.58, y0 + 1.56, gz, 0.24, 0.28, 0.26, sesameCols[(i + 2) % 5], steel, 0, 0, 0, orbGeo)
    }
    atlas.stamp('6f-sesame-crest', p.x1 + 0.106, y0 + h - 0.28, cz, halfPi)
    atlas.stamp('6f-sesame-crest', cx, y0 + h - 0.28, p.z1 + 0.106, 0)
  } else if (p.kind === 'sesamePillarTree') {
    // Signature warm-cream Sesame Street Market column + festive 2026-12-15 Christmas tree + yellow feathered statue!
    // 1. Cream cylindrical architectural column on north half
    const colX = cx + 0.3
    const colZ = p.z0 + 0.8
    main.block(colX, y0 + h / 2, colZ, 1.24, h, 1.24, 0xeee5d2, pbr.champagneLimestone, 0, 0, 0, cylGeo)
    atlas.stamp('6f-sesame-col-crest', colX - 0.65, y0 + 2.18, colZ, -halfPi)
    // 2. Cheerful 2026-12-15 evergreen Christmas tree on south-west half with red/gold ornaments & glowing star
    const tx = p.x0 + 0.72
    const tz = p.z1 - 0.75
    main.block(tx, y0 + 0.18, tz, 0.32, 0.36, 0.32, 0x5c3c24, pbr.walnut, 0, 0, 0, cylGeo)
    for (const [ty, tr, th] of [
      [0.85, 1.18, 0.95],
      [1.48, 0.94, 0.85],
      [2.05, 0.66, 0.75],
      [2.52, 0.38, 0.55],
    ] as const) {
      main.block(tx, y0 + ty, tz, tr, th, tr, 0x1e562c, hm.foliageGreen, 0, 0, 0, coneGeo)
    }
    detail.block(tx, y0 + 2.86, tz, 0.2, 0.2, 0.2, 0xffe464, glow, 0, 0, 0, orbGeo)
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * pi * 2
      const by = y0 + 0.85 + (k % 3) * 0.52
      const br = 0.44 - (k % 3) * 0.1
      detail.block(tx + Math.cos(a) * br, by, tz + Math.sin(a) * br, 0.09, 0.09, 0.09, k % 2 ? 0xd82028 : 0xf4c838, glow, 0, 0, 0, orbGeo)
    }
    // 3. Playful bright yellow feathered tall-bird photo statue plinth facing walkway!
    const bx = p.x0 + 0.55
    const bz = p.z0 + 0.72
    main.block(bx, y0 + 0.04, bz, 0.74, 0.08, 0.74, 0x262628, pbr.darkCharcoalFrame, 0, 0, 0, discGeo)
    detail.block(bx, y0 + 0.96, bz, 0.64, 0.92, 0.64, 0xffe01c, hm.loftYellowSolid, 0, 0, 0, orbGeo)
    detail.block(bx, y0 + 1.68, bz, 0.22, 0.62, 0.22, 0xffe01c, hm.loftYellowSolid, 0, 0, 0, cylGeo)
    detail.block(bx, y0 + 2.04, bz, 0.36, 0.34, 0.36, 0xffe01c, hm.loftYellowSolid, 0, 0, 0, orbGeo)
    detail.block(bx - 0.22, y0 + 2.0, bz, 0.24, 0.12, 0.12, 0xf27a20, steel)
  } else if (p.kind === 'loftGridRack') {
    // 6F Umeda Loft — Iconic Vivid Yellow Metal Mesh Partition + White Shelving Gondolas!
    const isEastFace = p.front === 'east'
    // Tall yellow steel mesh back partition (strictly on the back side, rising cleanly to h!)
    const meshX = isEastFace ? p.x0 + 0.14 : p.x1 - 0.14
    main.block(meshX, y0 + h / 2, cz, 0.12, h, d, 0xffffff, hm.loftYellowMesh)
    // Crisp yellow tubular frame posts along the mesh grid
    main.block(meshX, y0 + h - 0.05, cz, 0.16, 0.1, d + 0.04, 0xffffff, hm.loftYellowSolid)
    main.block(meshX, y0 + 0.06, cz, 0.16, 0.12, d + 0.04, 0xffffff, hm.loftYellowSolid)
    const posts = Math.max(2, Math.round(d / 3.2))
    for (let i = 0; i <= posts; i++) {
      const pz = p.z0 + (i * d) / posts
      main.block(meshX, y0 + h / 2, pz, 0.16, h, 0.09, 0xffffff, hm.loftYellowSolid)
    }
    // Crisp white-framed Loft shelving gondola in front of the yellow mesh (h = 1.44 m)
    const gx = isEastFace ? (p.x0 + 0.35 + p.x1) / 2 : (p.x0 + p.x1 - 0.35) / 2
    const gw = Math.max(0.8, w - 0.5)
    main.block(gx, y0 + 0.14, cz, gw, 0.28, d - 0.24, 0xf6f6f2, pbr.matteWhiteCeiling)
    for (const sy of [0.64, 1.06, 1.44]) {
      main.block(gx, y0 + sy, cz, gw, 0.045, d - 0.26, 0xfafaf8, pbr.matteWhiteCeiling)
    }
    // Colorful Loft stationery/lifestyle/beauty merchandise across shelves
    const loftGoods = [0xf4c400, 0x3b8ed6, 0xe85a48, 0x4ca874, 0xf4a4b8, 0xfaf8f2]
    const nItems = Math.max(4, Math.floor((d - 0.8) / 1.15))
    for (let i = 0; i < nItems; i++) {
      const iz = p.z0 + 0.55 + (i * (d - 1.1)) / Math.max(1, nItems - 1)
      detail.block(gx, y0 + 0.82, iz, gw * 0.68, 0.24, 0.42, loftGoods[i % loftGoods.length], steel)
      detail.block(gx, y0 + 1.24, iz, gw * 0.62, 0.24, 0.38, loftGoods[(i + 2) % loftGoods.length], steel)
    }
    // High-contrast Loft yellow-and-black header sign mounted on the yellow mesh top
    const signX = isEastFace ? meshX + 0.095 : meshX - 0.095
    atlas.stamp(`prop-${p.id}`, signX, y0 + h - 0.38, cz, faceRot(p.front))
  } else if (p.kind === 'loftCashier') {
    // Recessed front white/yellow checkout counter (west side) so staff stands cleanly behind on east side!
    const counterW = 0.92
    const counterX = p.x0 + counterW / 2
    main.block(counterX, y0 + 0.5, cz, counterW, 1.0, d, 0xf6f6f2, pbr.matteWhiteCeiling)
    main.block(counterX, y0 + 1.02, cz, counterW + 0.06, 0.06, d + 0.06, 0xffffff, hm.loftYellowSolid)
    // Back yellow metal mesh wall at x1
    main.block(p.x1 - 0.14, y0 + h / 2, cz, 0.14, h, d, 0xffffff, hm.loftYellowMesh)
    main.block(p.x1 - 0.14, y0 + h - 0.32, cz, 0.22, 0.54, d, 0xffffff, hm.loftYellowSolid)
    atlas.stamp(`prop-${p.id}`, p.x1 - 0.28, y0 + h - 0.32, cz, -halfPi)
  } else if (p.kind === 'loftMarketStage') {
    // Far-South Loft Market & Forum open yellow metal grid pavilion!
    const meshX = p.x1 - 0.14
    main.block(meshX, y0 + h / 2, cz, 0.14, h, d, 0xffffff, hm.loftYellowMesh)
    for (const sz of [p.z0 + 0.12, p.z1 - 0.12]) {
      main.block(cx, y0 + h - 0.06, sz, w, 0.12, 0.14, 0xffffff, hm.loftYellowSolid)
      main.block(p.x0 + 0.14, y0 + h / 2, sz, 0.14, h, 0.14, 0xffffff, hm.loftYellowSolid)
    }
    main.block(p.x0 + 0.14, y0 + h - 0.06, cz, 0.14, 0.12, d, 0xffffff, hm.loftYellowSolid)
    // Low pop-up display tables (keeping back staff zone clear!)
    const tx = p.x0 + 2.1
    main.block(tx, y0 + 0.42, cz - 2.6, 2.4, 0.84, 3.6, 0xf6f6f2, pbr.matteWhiteCeiling)
    main.block(tx, y0 + 0.42, cz + 2.6, 2.4, 0.84, 3.6, 0xffffff, hm.loftYellowSolid)
    atlas.stamp(`prop-${p.id}`, p.x0 + 0.04, y0 + h - 0.32, cz, -halfPi)
  } else if (p.kind === 'mujiGondola') {
    // 7F MUJI — Minimalist pale natural oak long-row shelving gondolas!
    const isEastFace = p.front === 'east'
    main.block(cx, y0 + 0.12, cz, w - 0.08, 0.24, d - 0.08, 0xffffff, pbr.warmOak)
    // Pale oak vertical divider uprights along gondola length
    const bays = Math.max(2, Math.round(d / 2.6))
    for (let i = 0; i <= bays; i++) {
      const bz = p.z0 + 0.12 + (i * (d - 0.24)) / bays
      main.block(cx, y0 + h / 2, bz, w - 0.14, h - 0.04, 0.06, 0xffffff, pbr.warmOak)
    }
    // Four crisp natural oak shelves
    for (const sy of [0.58, 1.04, 1.5, 1.96]) {
      if (sy > h) continue
      main.block(cx, y0 + sy, cz, w - 0.12, 0.04, d - 0.14, 0xffffff, pbr.warmOak)
    }
    // Calm MUJI neutral merchandise palette (ecru, linen beige, charcoal, navy, kraft cardboard, translucent PP)
    const mujiTones = [0xf2ece0, 0xd8cdb8, 0x3b3d42, 0x2a364c, 0xc8aa82, 0xe8e6e0]
    for (let i = 0; i < bays; i++) {
      const mz = p.z0 + 0.12 + ((i + 0.5) * (d - 0.24)) / bays
      for (const [lvl, sy] of [0.74, 1.2, 1.66].entries()) {
        if (sy > h - 0.15) continue
        detail.block(cx, y0 + sy, mz, w * 0.72, 0.24, 0.76, mujiTones[(i + lvl) % mujiTones.length], solid)
      }
    }
    // Crisp dark-gray / MUJI-crimson category header strip on front top edge
    const signX = isEastFace ? p.x1 + 0.028 : p.x0 - 0.028
    atlas.stamp(`prop-${p.id}`, signX, y0 + h - 0.22, cz, faceRot(p.front))
  } else if (p.kind === 'mujiCashier') {
    // Slim pale-oak MUJI checkout counter on east face, leaving west staff space clear!
    const counterW = 0.84
    const counterX = p.x1 - counterW / 2
    main.block(counterX, y0 + 0.48, cz, counterW, 0.96, d, 0xffffff, pbr.warmOak)
    main.block(counterX, y0 + 0.98, cz, counterW + 0.04, 0.05, d + 0.04, 0xf4f0e8, pbr.travertine)
    main.block(p.x0 + 0.18, y0 + h / 2, cz, 0.36, h, d, 0xffffff, pbr.warmOak)
    atlas.stamp(`prop-${p.id}`, p.x0 + 0.39, y0 + h - 0.3, cz, halfPi)
  } else if (p.kind === 'mujiShowroom') {
    // MUJI Living Furniture & Storage Vignette (natural oak sofa, coffee table, PP storage shelves!)
    main.block(p.x1 - 0.2, y0 + h / 2, cz, 0.4, h, d, 0xffffff, pbr.warmOak)
    // Natural linen sofa & oak low coffee table vignette on front half
    main.block(p.x0 + 1.8, y0 + 0.32, cz - 2.2, 2.2, 0.64, 1.0, 0xeee6d8, archPlasterMat())
    main.block(p.x0 + 1.8, y0 + 0.22, cz - 0.4, 1.3, 0.44, 0.72, 0xffffff, pbr.warmOak)
    // Polypropylene storage drawers tower
    main.block(p.x0 + 1.8, y0 + 0.82, cz + 2.6, 1.6, 1.64, 2.8, 0xeeece6, pbr.matteWhiteCeiling)
    atlas.stamp(`prop-${p.id}`, p.x1 - 0.43, y0 + h - 0.32, cz, -halfPi)
  } else if (p.kind === 'greeneryPlanter') {
    // Signature 4F rounded indoor greenery planter island (3f_8f_interior_escalator_hall_saito_03.jpg)!
    main.block(cx, y0 + 0.32, cz, w, 0.64, d, 0xd8d2c6, pbr.travertine)
    main.block(cx, y0 + 0.66, cz, w - 0.24, 0.08, d - 0.24, 0x3a2e24, pbr.walnut)
    const rng = random(4015 + Math.round(cx * 10))
    for (let i = 0; i < 14; i++) {
      const fx = p.x0 + 0.45 + rng() * (w - 0.9)
      const fz = p.z0 + 0.35 + rng() * (d - 0.7)
      const fh = 0.42 + rng() * 0.46
      const fw = 0.42 + rng() * 0.3
      detail.block(fx, y0 + 0.68 + fh / 2, fz, fw, fh, fw, i % 2 ? 0x4c7a42 : 0x366032, hm.foliageGreen, rng() * 3, 0, 0, orbGeo)
    }
    contact(main, cx, y0 + 0.011, cz, w + 0.9, d + 0.9)
  } else if (p.kind === 'guideMonolith') {
    const tag = `guide-${y0}`
    main.block(cx, y0 + h / 2, cz, w, h, d, 0x174e40, hm.hanshinGreen)
    main.block(cx, y0 + h + 0.025, cz, w + 0.04, 0.05, d + 0.04, 0xffffff, pbr.brushedBronze)
    atlas.stamp(tag, cx, y0 + 1.15, p.z0 - 0.028, pi)
    atlas.stamp(tag, cx, y0 + 1.15, p.z1 + 0.028, 0)
  }
}

// ============================================================================
// 9. Grounded Bistro Cafe Tables, Chairs & Lounge Benches (Aligned w/ Seats!)
// ============================================================================

function buildCafeTableAndChairs(main: Batch, detail: Batch, t: HanshinCafeTableSpec) {
  const pbr = oscRetailPbr()
  const hm = getMats()
  const y0 = t.y
  const isDark = t.zone === 'cafeMorozov' || t.zone === 'koholo'
  const isSesame = t.zone === 'sesameStreet'

  // Central grounded pedestal table (resting strictly at y0!)
  main.block(t.x, y0 + 0.025, t.z, 0.44, 0.05, 0.44, 0x2a2624, pbr.darkCharcoalFrame, 0, 0, 0, discGeo)
  main.block(t.x, y0 + 0.39, t.z, 0.08, 0.68, 0.08, 0x2a2624, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
  const topMat = t.zone === 'cafeFruits' || t.zone === 'afternoonTea' ? pbr.travertine : isDark ? pbr.walnut : pbr.warmOak
  main.block(t.x, y0 + 0.745, t.z, 0.76, 0.045, 0.76, 0xffffff, topMat, 0, 0, 0, discGeo)

  // Grounded twin chairs aligned at +/-0.56 m matching hanshinMidSeats!
  const legMat = isDark ? pbr.walnut : pbr.darkCharcoalFrame
  const seatMat = isSesame ? hm.hanshinGreen : isDark ? pbr.walnut : pbr.warmOak
  const seatCols = isSesame ? [0x2a6640, 0x8e2c32] : [0xffffff, 0xffffff]
  const offsets: readonly [number, number, number][] =
    t.axis === 'ew'
      ? [
          [-0.56, 0, -1],
          [0.56, 0, 1],
        ]
      : [
          [0, -0.56, -1],
          [0, 0.56, 1],
        ]

  for (const [idx, [ox, oz, backSign]] of offsets.entries()) {
    const cx = t.x + ox
    const cz = t.z + oz
    for (const lx of [-0.15, 0.15]) {
      for (const lz of [-0.15, 0.15]) {
        detail.block(cx + lx, y0 + 0.22, cz + lz, 0.032, 0.44, 0.032, 0xffffff, legMat)
      }
    }
    detail.block(cx, y0 + 0.455, cz, 0.4, 0.048, 0.4, seatCols[idx], seatMat)
    if (t.axis === 'ew') {
      detail.block(cx + backSign * 0.18, y0 + 0.67, cz, 0.048, 0.38, 0.38, seatCols[idx], seatMat)
    } else {
      detail.block(cx, y0 + 0.67, cz + backSign * 0.18, 0.38, 0.38, 0.048, seatCols[idx], seatMat)
    }
  }
}

function buildBench(main: Batch, b: HanshinBenchSpec) {
  const pbr = oscRetailPbr()
  const hm = getMats()
  const y0 = b.y
  const seatMat = b.style === 'loftYellow' ? hm.loftYellowSolid : pbr.warmOak
  const legMat = b.style === 'mujiOak' ? pbr.warmOak : pbr.darkCharcoalFrame
  const isRot = Math.abs(Math.sin(b.yaw)) > 0.5
  const bw = isRot ? b.d : b.w
  const bd = isRot ? b.w : b.d

  // Grounded bench legs strictly touching y0!
  const legOffX = isRot ? bw * 0.3 : bw * 0.38
  const legOffZ = isRot ? bd * 0.38 : bd * 0.3
  for (const sx of [-legOffX, legOffX]) {
    for (const sz of [-legOffZ, legOffZ]) {
      main.block(b.x + sx, y0 + 0.21, b.z + sz, 0.08, 0.42, 0.08, 0xffffff, legMat)
    }
  }
  // Bench cushion top at y0 + 0.46
  main.block(b.x, y0 + 0.455, b.z, bw, 0.07, bd, 0xffffff, seatMat)
  contact(main, b.x, y0 + 0.011, b.z, bw + 0.5, bd + 0.5)
}

// ============================================================================
// 10. Hero Overhead Portal Framing (6F Umeda Loft + 7F MUJI South Wing Entries)
// ============================================================================

function buildHeroPortals(main: Batch, detail: Batch, atlas: OscSignAtlas, y: HanshinMidFloorY) {
  const pbr = oscRetailPbr()
  const hm = getMats()
  if (y === 22) {
    // 6F Umeda Loft iconic vivid yellow suspended portal cube framing South Wing entrance (clear headroom >= 2.65 m!)
    const px = 135.5
    const pz = 242.0
    main.block(px, y + 3.04, pz, 8.8, 0.68, 0.26, 0xffffff, hm.loftYellowSolid)
    detail.block(px, y + 2.68, pz, 8.6, 0.03, 0.08, 0xfff8d8, glow)
    atlas.stamp('6f-loft-hero', px, y + 3.04, pz - 0.158, pi)
    atlas.stamp('6f-loft-hero', px, y + 3.04, pz + 0.158, 0)
  } else if (y === 26) {
    // 7F MUJI pale natural oak overhead portal framing South Wing entrance (clear headroom >= 2.50 m!)
    const px = 135.5
    const pz = 242.0
    main.block(px, y + 2.78, pz, 8.8, 0.52, 0.26, 0xffffff, pbr.warmOak)
    detail.block(px, y + 2.5, pz, 8.6, 0.028, 0.08, 0xfff0cc, glow)
    atlas.stamp('7f-muji-hero', px, y + 2.78, pz - 0.158, pi)
    atlas.stamp('7f-muji-hero', px, y + 2.78, pz + 0.158, 0)
  }
}

// ============================================================================
// 11. Main Export: hanshinMidArt(scene) -> (p: Pos) => void
// ============================================================================

const FLOOR_GUIDE_CONTENT: Readonly<
  Record<
    HanshinMidFloorY,
    { readonly code: string; readonly jp: string; readonly en: string; readonly items: readonly string[] }
  >
> = {
  12: {
    code: '3F',
    jp: 'シューズ・バッグと、ウェルネスコスメ',
    en: 'SHOES · BAGS · WELLNESS COSMETICS',
    items: [
      'Biople / NIHONDO / ETVOS / SABON / OSAJI (北西)',
      "L'OCCITANE / HIROKO HAYASHI (北中)",
      'Cosme Kitchen Adaptation 窓際カフェ (北東)',
      'COACH / FURLA / Motherhouse (中南)',
      '銀座かねまつ / CAMPER / REGAL (南翼)',
      'COLE HAAN / ASICS Walking (南端)',
    ],
  },
  15: {
    code: '4F',
    jp: 'レディースファッション',
    en: 'LADIES FASHION · CAFE FRUITS',
    items: [
      'ONWARD CLOSET SELECT / agnès b. (北)',
      'PINK HOUSE / Mila Owen / Lingerie (西・中)',
      'Cafe Fruits フレッシュフルーツカフェ (北東)',
      'UNTITLED / INDIVI / 自由区 (南翼西)',
      'Sybilla / Leilian / 23区 (南翼東)',
      '大きいサイズの婦人服サロン (南端)',
    ],
  },
  18: {
    code: '5F',
    jp: 'レディース・メンズ・ゴルフ',
    en: 'DESIGNER · MENS · LUGGAGE · GOLF',
    items: [
      'PLEATS PLEASE / MARGARET HOWELL (北)',
      'agnès b. FEMME & HOMME / ZUCCa (北中)',
      'Cafe Morozov カフェ モロゾフ (北東)',
      'Polo Ralph Lauren / MACKINTOSH (南翼西)',
      'TUMI / PORTER / Samsonite (南翼東)',
      'PEARLY GATES / DESCENTE GOLF (南端)',
    ],
  },
  22: {
    code: '6F',
    jp: 'ベビー＆キッズと、梅田ロフト',
    en: 'KIDS · SESAME STREET · UMEDA LOFT',
    items: [
      'THE NORTH FACE / Columbia (北西)',
      'MIKI HOUSE / petit main / ベビールーム (西)',
      'セサミストリートマーケット＆カフェ (北東)',
      '梅田ロフト 美容・健康雑貨・レジ (南翼北)',
      '梅田ロフト 文具雑貨・生活雑貨 (南翼中)',
      'ロフトマーケット・フォーラム (南端)',
    ],
  },
  26: {
    code: '7F',
    jp: 'リビングと、無印良品',
    en: 'LIVING · TEA ROOMS · MUJI',
    items: [
      'Afternoon Tea TEAROOM ティールーム (北西)',
      '生活の木 / タオル美術館 / CLASKA (北)',
      'Afternoon Tea LIVING / 昭和西川 (中南)',
      '喫茶室コホロ / LAURA ASHLEY (北東)',
      '無印良品 衣服・ビューティー・食品 (南翼)',
      '無印良品 家具・収納・インテリア (南端)',
    ],
  },
}

export function hanshinMidArt(scene: T.Scene): (p: Pos) => void {
  const updaters: ((p: Pos) => void)[] = []

  // Exactly 5 per-floor packed OscSignAtlas sheets (<= 2048 x 2048, FrontSide, 1 draw call each)
  const atlasByY: Record<HanshinMidFloorY, OscSignAtlas> = {
    12: new OscSignAtlas({ name: 'Hanshin 3F Signs', atlasWidth: 2048, maxAtlasHeight: 2048, pxPerMeter: 140, lit: true, theme: 'hanshinDept' }),
    15: new OscSignAtlas({ name: 'Hanshin 4F Signs', atlasWidth: 2048, maxAtlasHeight: 2048, pxPerMeter: 140, lit: true, theme: 'hanshinDept' }),
    18: new OscSignAtlas({ name: 'Hanshin 5F Signs', atlasWidth: 2048, maxAtlasHeight: 2048, pxPerMeter: 140, lit: true, theme: 'hanshinDept' }),
    22: new OscSignAtlas({ name: 'Hanshin 6F Signs', atlasWidth: 2048, maxAtlasHeight: 2048, pxPerMeter: 140, lit: true, theme: 'hanshinDept' }),
    26: new OscSignAtlas({ name: 'Hanshin 7F Signs', atlasWidth: 2048, maxAtlasHeight: 2048, pxPerMeter: 140, lit: true, theme: 'hanshinDept' }),
  }

  // 1. Register shop fascia panels into their floor's atlas
  for (const s of hanshinMidShops) {
    const isNS = s.front === 'north' || s.front === 'south'
    const faceSpan = isNS ? s.x1 - s.x0 : s.z1 - s.z0
    const signW = Math.min(Math.max(2.4, faceSpan - 0.8), 6.2)
    const signH = s.lowIsland ? 0.34 : Math.min(0.46, s.height * 0.17)
    atlasByY[s.y].addPanel(
      s.id,
      signW,
      signH,
      (c, cw, ch) =>
        drawOscFascia(c, cw, ch, {
          title: s.title,
          sub: s.sub,
          bg: s.fasciaBg,
          fg: s.fasciaFg,
          subColor: s.fasciaSub,
          accent: s.accent,
        }),
      { texts: [s.title, s.jp, s.sub] },
    )
  }

  // 2. Register flagship prop signs & per-floor guide monoliths
  for (const prop of hanshinMidProps) {
    const atlas = atlasByY[prop.y]
    if (prop.kind === 'cafeCounter') {
      const signW = Math.min(5.6, prop.z1 - prop.z0 - 1.2)
      const bg = prop.theme === 'cafeMorozov' || prop.theme === 'koholo' ? '#2c221c' : prop.theme === 'afternoonTea' ? '#2b4a3a' : '#f4efe4'
      const fg = bg === '#f4efe4' ? '#262420' : '#faf6ec'
      atlas.addPanel(
        `prop-${prop.id}`,
        signW,
        0.4,
        (c, cw, ch) =>
          drawOscFascia(c, cw, ch, {
            title: prop.label ?? 'CAFE',
            sub: prop.sub,
            bg,
            fg,
            subColor: bg === '#f4efe4' ? '#6a6258' : '#d6c6a4',
            accent: '#c8a664',
          }),
        { texts: [prop.label ?? 'CAFE', prop.sub ?? ''] },
      )
    } else if (prop.kind === 'loftGridRack' || prop.kind === 'loftCashier' || prop.kind === 'loftMarketStage') {
      const span = prop.z1 - prop.z0
      const signW = Math.min(4.8, Math.max(2.6, span - 1.4))
      atlas.addPanel(
        `prop-${prop.id}`,
        signW,
        0.44,
        (c, cw, ch) =>
          drawOscFascia(c, cw, ch, {
            title: prop.label ?? 'UMEDA LOFT',
            sub: prop.sub,
            bg: '#f4c400',
            fg: '#161616',
            subColor: '#36321e',
            accent: '#181818',
          }),
        { texts: [prop.label ?? 'UMEDA LOFT', prop.sub ?? ''] },
      )
    } else if (prop.kind === 'mujiGondola' || prop.kind === 'mujiCashier' || prop.kind === 'mujiShowroom') {
      const span = prop.z1 - prop.z0
      const signW = Math.min(4.8, Math.max(2.6, span - 1.4))
      atlas.addPanel(
        `prop-${prop.id}`,
        signW,
        0.38,
        (c, cw, ch) =>
          drawOscFascia(c, cw, ch, {
            title: prop.label ?? '無印良品 MUJI',
            sub: prop.sub,
            bg: '#7f0019',
            fg: '#ffffff',
            subColor: '#f2d8dc',
            accent: '#d8c2a0',
          }),
        { texts: [prop.label ?? '無印良品 MUJI', prop.sub ?? ''] },
      )
    }
  }

  // Hero signs on 6F (Sesame Street Market & Umeda Loft) and 7F (MUJI)
  atlasByY[22]
    .addPanel('6f-sesame-crest', 3.4, 0.52, drawSesameCrestSign, {
      texts: ['123', 'SESAME STREET MARKET', 'CAFE & SHOP'],
    })
    .addPanel('6f-sesame-col-crest', 1.4, 0.82, drawSesameCrestSign, {
      texts: ['123', 'SESAME STREET MARKET'],
    })
    .addPanel('6f-loft-hero', 3.8, 0.62, drawLoftHeroSign, {
      texts: ['Loft', 'UMEDA LOFT', '梅田ロフト'],
    })

  atlasByY[26].addPanel('7f-muji-hero', 4.4, 0.48, drawMujiHeroSign, {
    texts: ['無印良品', 'MUJI'],
  })

  // Per-floor directory monolith panels + escalator hanging blades
  for (const y of HANSHIN_MID_FLOORS) {
    const atlas = atlasByY[y]
    const guide = FLOOR_GUIDE_CONTENT[y]
    atlas.addPanel(
      `guide-${y}`,
      1.04,
      1.48,
      (c, cw, ch) => drawHanshinFloorGuide(c, cw, ch, guide.code, guide.jp, guide.en, guide.items),
      { texts: ['HANSHIN UMEDA', guide.code, guide.jp, guide.en] },
    )

    const lowHeadroom = HANSHIN_MID_CEIL_BY_Y[y].ceilY - y < 2.9
    const bladeW = lowHeadroom ? 2.16 : 2.38
    const bladeH = lowHeadroom ? 0.34 : 0.42
    for (const r of ALL_HANSHIN_RAMPS) {
      if (r.fromY === y) {
        const dst = FLOOR_LABEL_BY_Y[r.toY]
        if (dst) {
          atlas.addPanel(
            `esc-${r.id}-up`,
            bladeW,
            bladeH,
            (c, cw, ch) => drawHanshinEscBlade(c, cw, ch, dst.code, dst.jp, dst.en, 'up'),
            { texts: [dst.code, dst.jp, dst.en] },
          )
        }
      }
      if (r.toY === y) {
        const dst = FLOOR_LABEL_BY_Y[r.fromY]
        if (dst) {
          atlas.addPanel(
            `esc-${r.id}-down`,
            bladeW,
            bladeH,
            (c, cw, ch) => drawHanshinEscBlade(c, cw, ch, dst.code, dst.jp, dst.en, 'down'),
            { texts: [dst.code, dst.jp, dst.en] },
          )
        }
      }
    }
  }

  // 3. Build 5 Independent Floor Groups + Visibility Guards
  for (const y of HANSHIN_MID_FLOORS) {
    const floorTag = FLOOR_GUIDE_CONTENT[y].code
    const mainGroup = new T.Group()
    mainGroup.name = `Hanshin ${floorTag} Interior`
    const detailGroup = new T.Group()
    detailGroup.name = `Hanshin ${floorTag} Details`
    scene.add(mainGroup, detailGroup)

    const main = new Batch(mainGroup)
    const detail = new Batch(detailGroup)
    const atlas = atlasByY[y]

    buildFloorInlays(main, y)
    buildFloorCeilingAndLighting(mainGroup, main, detail, y)
    buildFloorPiers(main, y)
    buildEscalatorArchitecture(main, atlas, y)
    buildHeroPortals(main, detail, atlas, y)

    for (const s of hanshinMidShops) {
      if (s.y === y) buildShop(main, detail, atlas, s)
    }
    for (const prop of hanshinMidProps) {
      if (prop.y === y) buildProp(main, detail, atlas, prop)
    }
    for (const table of hanshinMidCafeTables) {
      if (table.y === y) buildCafeTableAndChairs(main, detail, table)
    }
    for (const bench of hanshinMidBenches) {
      if (bench.y === y) buildBench(main, bench)
    }

    main.finish(115)
    detail.finish(72)
    atlas.flush(mainGroup, 115)

    updaters.push(
      oscFloorVisibility({
        floorY: y,
        x0: 18,
        x1: 170,
        z0: 183,
        z1: 328,
        dy: 6.8,
        detailDy: 4.5,
      }).attach(mainGroup, detailGroup),
    )
  }

  return (p: Pos) => {
    for (const update of updaters) update(p)
  }
}
