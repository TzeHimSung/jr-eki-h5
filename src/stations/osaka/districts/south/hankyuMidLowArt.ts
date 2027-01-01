import * as T from 'three'
import { Batch, contact, glow, label, onResetArt, random, solid, steel, warm } from '../../../../core/art.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { drawArrow, type Ink } from '../../signage/index.ts'
import {
  drawOscFascia,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
  type OscRetailPbrPalette,
} from '../oscSharedArt.ts'
import {
  HANKYU_LIFT_SHAFT_UV,
  HANKYU_MID_COLUMNS_UV,
  HANKYU_MIDHIGH_RAMPS,
  HANKYU_MIDLOW_RAMPS,
  hankyuDepartingWells,
  hankyuSite,
  hankyuUpperOutlineUV,
  hankyuWellsOnFloor,
  inHankyuLiftClearUV,
  inHankyuUpperOutlineUV,
  inLocalBox,
  type HankyuMidRampSpec,
  type LocalBox,
} from './hankyuMidCore.ts'
import {
  HANKYU_MIDLOW_CEIL_BY_Y,
  HANKYU_MIDLOW_FLOORS,
  hankyuMidLowBenches,
  hankyuMidLowCafeCounters,
  hankyuMidLowCafeTables,
  hankyuMidLowGuides,
  hankyuMidLowPortalPiers,
  hankyuMidLowShops,
  type HankyuCafeCounterSpec,
  type HankyuCafeTableSpec,
  type HankyuFaceDir,
  type HankyuGuideMonolithSpec,
  type HankyuLoungeBenchSpec,
  type HankyuMidLowFloorY,
  type HankyuMidLowShopSpec,
  type HankyuPortalPierSpec,
} from './hankyuMidLowLayout.ts'

// ============================================================================
// Wave 3 — Hankyu Department Store Umeda Main Store 3F–5F (y = 12, 15, 18)
// 4K Architectural Interior, Merchandising, Lighting & Signage Builder
//
// Performance, Shader, VRAM & Grid Guardrails:
//   - ZERO custom MeshStandardMaterials / ZERO extra resident shaders:
//     strictly reuses oscRetailPbr(), solid, steel, glow, warm, contact, and
//     1 SINGLE shared OscSignAtlas (2048 x <= 2048, FrontSide) flushed per floor.
//   - 3 independent per-floor T.Group pairs (3F, 4F, 5F) positioned in hankyuSite
//     frame and culled via oscFloorVisibility().
//   - Low-ceiling safety on 3F & 4F (localCeilY = 2.42): ZERO overhead signs or
//     protruding boxes below localY = 2.25; slim wayfinding headers sit cleanly
//     at localY = 2.26..2.41.
//   - Every floor-level visual mesh (localY < 2.25) is strictly inset >= 0.05 m
//     inside its layout collision box (fixtures) -> ZERO npm run grid hits.
//   - Ceiling ShapeGeometries cut cleanly around hankyuDepartingWells(y) & lift
//     shaft, sealed by non-overlapping plenum liners strictly OUTSIDE each well
//     (ceilY + 0.004 .. nextFloorY - 0.01) -> ZERO coplanar faces.
//   - Perimeter walls placed strictly OUTSIDE hankyuUpperOutlineUV
//     (inward = +0.20, depth = 0.24, reflex corner V12 trimmed cleanly).
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

// Reusable module-level unit primitives (zero per-visit allocations)
const cyl18 = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const cyl12 = new T.CylinderGeometry(0.5, 0.5, 1, 12)
const orb10 = new T.SphereGeometry(0.5, 10, 8)
const cone12 = new T.ConeGeometry(0.5, 1, 12)

// Track dynamically built ShapeGeometries for leak-free disposal on resetArt()
const ownedGeos: T.BufferGeometry[] = []
function trackGeo<G extends T.BufferGeometry>(geo: G): G {
  ownedGeos.push(geo)
  return geo
}

onResetArt(() => {
  for (const geo of ownedGeos) geo.dispose()
  ownedGeos.length = 0
})

// ============================================================================
// 1. ShapeGeometry Builders (Exact FrontSide Winding & World-Meter UV Tiling)
// ============================================================================

function ensureWinding(pts: T.Vector2[], wantCW: boolean): T.Vector2[] {
  return T.ShapeUtils.isClockWise(pts) === wantCW ? pts : [...pts].reverse()
}

function boxToUVRing(b: LocalBox, pad = 0): readonly Point[] {
  return [
    [b.u0 - pad, b.v0 - pad],
    [b.u1 + pad, b.v0 - pad],
    [b.u1 + pad, b.v1 + pad],
    [b.u0 - pad, b.v1 + pad],
  ]
}

/** Upward-facing floor ShapeGeometry in arcade (u, v) frame (rotateX = -pi/2 -> normal +Y). */
function makeFloorShapeUV(
  outer: readonly Point[],
  holes: readonly (readonly Point[])[],
  tileMeters = 3.2,
): T.ShapeGeometry {
  const outerVecs = ensureWinding(
    outer.map(([u, v]) => new T.Vector2(u, -v)),
    false,
  )
  const shape = new T.Shape(outerVecs)
  for (const h of holes) {
    const holeVecs = ensureWinding(
      h.map(([u, v]) => new T.Vector2(u, -v)),
      true,
    )
    shape.holes.push(new T.Path(holeVecs))
  }
  const geo = trackGeo(new T.ShapeGeometry(shape))
  const uv = geo.getAttribute('uv') as T.BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
  uv.needsUpdate = true
  return geo
}

/** Downward-facing ceiling ShapeGeometry in arcade (u, v) frame (rotateX = +pi/2 -> normal -Y). */
function makeCeilingShapeUV(
  outer: readonly Point[],
  holes: readonly (readonly Point[])[],
  tileMeters = 3.2,
): T.ShapeGeometry {
  const outerVecs = ensureWinding(
    outer.map(([u, v]) => new T.Vector2(u, v)),
    false,
  )
  const shape = new T.Shape(outerVecs)
  for (const h of holes) {
    const holeVecs = ensureWinding(
      h.map(([u, v]) => new T.Vector2(u, v)),
      true,
    )
    shape.holes.push(new T.Path(holeVecs))
  }
  const geo = trackGeo(new T.ShapeGeometry(shape))
  const uv = geo.getAttribute('uv') as T.BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
  uv.needsUpdate = true
  return geo
}

// ============================================================================
// 2. Shared 2D Canvas Artwork Painters (Packed into ONE OscSignAtlas)
// ============================================================================

const FLOOR_META: Readonly<
  Record<
    HankyuMidLowFloorY,
    {
      readonly code: '3F' | '4F' | '5F'
      readonly jp: string
      readonly en: string
      readonly items: readonly string[]
    }
  >
> = {
  12: {
    code: '3F',
    jp: 'BEYOND WORLD · モード · 香氛街',
    en: 'BEYOND WORLD · MODE · FRAGRANCE',
    items: [
      'BEYOND WORLD: AMI PARIS · Gentle Monster · TAMBURINS',
      'BEYOND WORLD: ADERERROR · DIESEL · Marc Jacobs · KENZO',
      'MODE: Comme des Garcons · Maison Margiela · Balenciaga',
      'MODE: Loewe · Moncler · The Row · D-LAB · Marni Cafe',
      'HANKYU BEAUTY: Jo Malone · Diptyque · Aesop · Le Labo',
    ],
  },
  15: {
    code: '4F',
    jp: '婦人服コンテンポラリー · シューズギャラリー',
    en: 'CONTEMPORARY FASHION · SHOES GALLERY',
    items: [
      'CONTEMPORARY: SNIDEL · Theory · Enfold · Polo Ralph Lauren',
      'CONTEMPORARY: FRAY I.D · CLANE · Paul Smith · Tomorrowland',
      'CAFE SALON: Al Bicerin (Torino 1763 · NW JR-Side)',
      'SHOES GALLERY: Hermes · Chanel · Dior · Gucci · Prada',
      'SHOES GALLERY: Louboutin · Manolo Blahnik · Jimmy Choo',
    ],
  },
  18: {
    code: '5F',
    jp: 'HANKYU LUXURY · インターナショナル · ジュエリー',
    en: 'HANKYU LUXURY · BOUTIQUES · JEWELRY',
    items: [
      'MAISONS: Chanel · Louis Vuitton · Dior · Prada · Fendi',
      'MAISONS: Celine · Saint Laurent · Gucci · Max Mara',
      'ITALIAN: Loro Piana · Brunello Cucinelli · Tod\'s · Etro',
      'JEWELRY: Harry Winston · Tiffany · Cartier · Van Cleef · Graff',
      'LUXURY CAFE: BVLGARI OSAKA CAFE (NW beside JR Lift)',
    ],
  },
}

const DEST_LABELS: Readonly<Record<number, { readonly code: string; readonly jp: string; readonly en: string }>> = {
  6: { code: '2F', jp: 'コスメ・バッグ・歩道橋連絡口', en: 'HANKYU BEAUTY · SKYBRIDGE' },
  12: { code: '3F', jp: 'BEYOND WORLD・モード・香氛街', en: 'BEYOND WORLD · MODE' },
  15: { code: '4F', jp: 'コンテンポラリー・シューズギャラリー', en: 'CONTEMPORARY · SHOES' },
  18: { code: '5F', jp: 'HANKYU LUXURY・ジュエリー', en: 'HANKYU LUXURY · JEWELRY' },
  22: { code: '6F', jp: 'HANKYU LUXURY・ウォッチ・エルメス', en: 'LUXURY · WATCHES · HERMES' },
}

function drawHankyuDirectory(
  c: Ink,
  w: number,
  h: number,
  code: string,
  jp: string,
  en: string,
  items: readonly string[],
) {
  c.fillStyle = '#f6f2ea'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#3d284d' // Signature Hankyu plum header
  c.fillRect(0, 0, w, h * 0.21)
  c.fillStyle = '#d4b476'
  c.fillRect(0, h * 0.21, w, Math.max(3, Math.round(h * 0.016)))
  label(c, 'HANKYU UMEDA MAIN STORE', w * 0.5, h * 0.068, h * 0.036, '#ead8b0', 700, 'center', w * 0.9)
  label(c, `${code}  FLOOR GUIDE`, w * 0.5, h * 0.146, h * 0.068, '#ffffff', 820, 'center', w * 0.88)
  label(c, jp, w * 0.5, h * 0.275, h * 0.044, '#241e1a', 760, 'center', w * 0.92)
  label(c, en, w * 0.5, h * 0.326, h * 0.031, '#685e52', 620, 'center', w * 0.92)
  const startY = h * 0.38
  const step = (h * 0.56) / Math.max(1, items.length)
  for (let i = 0; i < items.length; i++) {
    const ry = startY + i * step
    c.fillStyle = i % 2 === 0 ? '#ece5d8' : '#e4dccd'
    c.fillRect(w * 0.04, ry, w * 0.92, step * 0.82)
    c.fillStyle = '#3d284d'
    c.fillRect(w * 0.04, ry, w * 0.016, step * 0.82)
    label(c, items[i], w * 0.51, ry + step * 0.42, step * 0.34, '#221e1a', 640, 'center', w * 0.86)
  }
}

function drawHankyuEscBand(
  c: Ink,
  w: number,
  h: number,
  code: string,
  jp: string,
  en: string,
  dir: 'up' | 'down',
  luxury: boolean,
  compact: boolean,
) {
  c.fillStyle = luxury ? '#1f1b18' : '#3a2848'
  c.fillRect(0, 0, w, h)
  c.fillStyle = luxury ? '#c9a96e' : '#dcc084'
  c.fillRect(0, 0, w, Math.max(2, Math.round(h * 0.09)))
  c.fillRect(0, h - Math.max(2, Math.round(h * 0.07)), w, Math.max(2, Math.round(h * 0.07)))
  const badgeW = Math.round(h * 1.2)
  c.fillStyle = luxury ? '#3a3026' : '#523866'
  c.fillRect(Math.round(h * 0.12), Math.round(h * 0.14), badgeW, Math.round(h * 0.72))
  label(c, code, h * 0.12 + badgeW / 2, h * 0.52, h * 0.52, '#ffffff', 840, 'center', badgeW * 0.86)
  const tx = h * 0.28 + badgeW
  const textW = w - tx - h * 0.98
  if (compact) {
    // Low-ceiling single-line crisp header on 3F & 4F (localY = 2.27..2.41)
    label(c, `${jp}  /  ${en}`, tx, h * 0.53, h * 0.44, '#ffffff', 740, 'left', textW)
  } else {
    label(c, jp, tx, h * 0.38, h * 0.3, '#ffffff', 720, 'left', textW)
    label(c, en, tx, h * 0.74, h * 0.2, '#e2d4b8', 560, 'left', textW)
  }
  drawArrow(c, w - h * 0.48, h * 0.52, h * 0.56, dir === 'up' ? 'upRight' : 'downRight', '#f2d896')
}

function drawMarniFloralMural(c: Ink, w: number, h: number) {
  // Vibrant Italian Marni Flower Cafe botanical mosaic artwork
  c.fillStyle = '#f6efe4'
  c.fillRect(0, 0, w, h)
  const palette = ['#d84336', '#f2a429', '#2b7a5e', '#26538d', '#e8789a', '#e9d346']
  const rng = random(301201)
  // Geometric color-block background bands
  for (let i = 0; i < 12; i++) {
    c.fillStyle = palette[i % palette.length]
    c.globalAlpha = 0.16
    c.fillRect((i / 12) * w, 0, w / 12, h)
  }
  c.globalAlpha = 1
  // Stylized bold Marni blooms & foliage medallions
  for (let i = 0; i < 18; i++) {
    const cx = w * (0.06 + (i / 17) * 0.88)
    const cy = h * (0.28 + ((i * 37) % 100) * 0.0048)
    const r = Math.min(w, h) * (0.12 + rng() * 0.1)
    const petalCol = palette[i % palette.length]
    c.fillStyle = petalCol
    for (let p = 0; p < 6; p++) {
      const a = (p * pi) / 3 + i * 0.3
      c.beginPath()
      c.arc(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r * 0.44, 0, pi * 2)
      c.fill()
    }
    c.fillStyle = '#fff5d8'
    c.beginPath()
    c.arc(cx, cy, r * 0.34, 0, pi * 2)
    c.fill()
  }
  c.fillStyle = 'rgba(28, 22, 20, 0.82)'
  c.fillRect(w * 0.28, h * 0.32, w * 0.44, h * 0.36)
  label(c, 'MARNI FLOWER CAFE', w * 0.5, h * 0.48, h * 0.16, '#ffffff', 820, 'center', w * 0.4)
  label(c, 'MILANO · HANKYU UMEDA 3F', w * 0.5, h * 0.61, h * 0.09, '#f6d8a2', 600, 'center', w * 0.4)
}

function drawBicerinPoster(c: Ink, w: number, h: number) {
  // Historic 1763 Turin Al Bicerin salon graphic matching 4f_hankyu_bicerin_facade_01.jpg
  c.fillStyle = '#203328'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#d4b472'
  c.lineWidth = Math.max(3, Math.round(w * 0.02))
  c.strokeRect(w * 0.06, h * 0.05, w * 0.88, h * 0.9)
  c.strokeRect(w * 0.1, h * 0.08, w * 0.8, h * 0.84)
  label(c, 'CAFFE AL BICERIN', w * 0.5, h * 0.22, h * 0.09, '#f6ebd2', 780, 'center', w * 0.74)
  label(c, 'DAL 1763 · TORINO', w * 0.5, h * 0.33, h * 0.06, '#d4b472', 660, 'center', w * 0.72)
  // Stylized gold layered Bicerin chalice emblem
  c.fillStyle = '#c89e5a'
  c.beginPath()
  c.arc(w * 0.5, h * 0.56, w * 0.18, 0, pi)
  c.fill()
  c.fillStyle = '#5a3622'
  c.fillRect(w * 0.35, h * 0.48, w * 0.3, h * 0.07)
  c.fillStyle = '#f8f0dc'
  c.fillRect(w * 0.36, h * 0.42, w * 0.28, h * 0.06)
  c.fillStyle = '#d4b472'
  c.fillRect(w * 0.48, h * 0.65, w * 0.04, h * 0.11)
  c.fillRect(w * 0.38, h * 0.75, w * 0.24, h * 0.03)
  label(c, 'ESPRESSO · CIOCCOLATO · CREMA', w * 0.5, h * 0.86, h * 0.05, '#eadbc0', 600, 'center', w * 0.74)
}

function drawBvlgariWallPlaque(c: Ink, w: number, h: number) {
  // Honed travertine wall with champagne-gold BVLGARI CAFE typography (5f_hankyu_luxury_bvlgari_facade_01.jpg)
  c.fillStyle = '#e8dfd0'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#c4a66e'
  c.lineWidth = Math.max(2, Math.round(h * 0.014))
  c.strokeRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9)
  label(c, 'B V L G A R I', w * 0.5, h * 0.44, h * 0.16, '#8b6d3b', 760, 'center', w * 0.84)
  label(c, 'C A F E', w * 0.5, h * 0.63, h * 0.1, '#9c7c46', 640, 'center', w * 0.66)
  label(c, 'OSAKA · HANKYU UMEDA 5F', w * 0.5, h * 0.78, h * 0.055, '#7a6850', 560, 'center', w * 0.78)
}

function drawBvlgariCinemaFrames(c: Ink, w: number, h: number) {
  // Monochrome Dolce Vita Italian cinema portrait triptych on fluted walnut wall (5f_hankyu_luxury_bvlgari_interior_02.jpg)
  c.fillStyle = '#4a3120'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 3; i++) {
    const fx = w * (0.05 + i * 0.31)
    const fw = w * 0.27
    const fy = h * 0.12
    const fh = h * 0.76
    c.fillStyle = '#d4b882'
    c.fillRect(fx - 3, fy - 3, fw + 6, fh + 6)
    c.fillStyle = '#f2efe8'
    c.fillRect(fx, fy, fw, fh)
    c.fillStyle = '#1c1c1e'
    c.fillRect(fx + fw * 0.1, fy + fh * 0.1, fw * 0.8, fh * 0.8)
    // Stylized silver-gelatin portrait silhouette & specular keylight
    const g = c.createRadialGradient(
      fx + fw * 0.48,
      fy + fh * 0.42,
      fw * 0.04,
      fx + fw * 0.5,
      fy + fh * 0.5,
      fw * 0.42,
    )
    g.addColorStop(0, '#eceae4')
    g.addColorStop(0.45, '#868480')
    g.addColorStop(1, '#1a1a1c')
    c.fillStyle = g
    c.beginPath()
    c.arc(fx + fw * 0.5, fy + fh * 0.44, fw * 0.22, 0, pi * 2)
    c.fill()
    c.fillStyle = '#d8d5ce'
    c.fillRect(fx + fw * 0.26, fy + fh * 0.64, fw * 0.48, fh * 0.24)
  }
}

// ============================================================================
// 3. Floor Shell: Floor Finishes, Specialty Zone Inlays, Ceilings, Lighting,
//    Perimeter Walls (Strictly OUTSIDE Outline) & Escalator Well Plenum Liners
// ============================================================================

const ALL_RELEVANT_RAMPS: readonly HankyuMidRampSpec[] = [
  ...HANKYU_MIDLOW_RAMPS,
  ...HANKYU_MIDHIGH_RAMPS.filter((r) => r.fromY === 18),
]

function buildShellAndCeilings(
  mainGroup: T.Group,
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  atlas: OscSignAtlas,
  y: HankyuMidLowFloorY,
) {
  const spec = HANKYU_MIDLOW_CEIL_BY_Y[y]
  const ceilH = spec.localCeilY
  const nextLocalY = spec.topY - spec.floorY
  const shellBatch = new Batch(mainGroup)

  // --- A. Floor Finish Overlay at localY = 0.006 (Cut cleanly for ALL wells on floor & lift shaft!) ---
  const floorHoles: Point[][] = [
    boxToUVRing(HANKYU_LIFT_SHAFT_UV, 0.06) as Point[],
    ...hankyuWellsOnFloor(y).map((w) => boxToUVRing(w, 0.04) as Point[]),
  ]
  const floorGeo = makeFloorShapeUV(hankyuUpperOutlineUV, floorHoles, y === 18 ? 2.8 : 3.2)
  const floorMat = y === 18 ? pbr.travertine : pbr.champagneLimestone
  const floorTint = y === 12 ? 0xf6f5f2 : y === 15 ? 0xf3ede2 : 0xf0e8da
  shellBatch.block(0, 0.006, 0, 1, 1, 1, floorTint, floorMat, 0, -halfPi, 0, floorGeo)

  // --- B. Specialty Zone Floor Inlays (strictly clear of wells & lift, localY = 0.011 top = 0.014!) ---
  const addInlay = (u0: number, u1: number, v0: number, v1: number, tint: number, mat: T.Material) => {
    shellBatch.block((u0 + u1) / 2, 0.012, (v0 + v1) / 2, u1 - u0, 0.004, v1 - v0, tint, mat)
  }
  if (y === 12) {
    // 3F BEYOND WORLD crisp white gallery deck + Marni Flower Cafe warm oak patio
    addInlay(-46.0, -20.5, 22.0, 54.5, 0xfafbfa, pbr.champagneLimestone)
    addInlay(-33.5, -21.5, 65.2, 74.6, 0xf5ead8, pbr.warmOak)
  } else if (y === 15) {
    // 4F Al Bicerin dark walnut herringbone-tone salon floor + Shoes Gallery plush greige stone court
    addInlay(-59.5, -43.8, 42.2, 53.8, 0xffffff, pbr.walnut)
    addInlay(-12.5, 13.5, 96.5, 120.0, 0xeae3d6, pbr.travertine)
  } else if (y === 18) {
    // 5F BVLGARI OSAKA CAFE warm chestnut oak lounge + Roman marble entrance threshold with dark 8-pointed star
    addInlay(-58.6, -44.2, 47.6, 54.2, 0xf4e4ce, pbr.warmOak)
    addInlay(-44.0, -42.2, 47.6, 54.2, 0xf2ece0, pbr.champagneLimestone)
    // Roman dark-bronze 8-pointed Bvlgari star inlay on marble entry mat (disjoint Y -> zero coplanar!)
    shellBatch.block(-43.1, 0.0155, 51.0, 0.92, 0.002, 0.92, 0x2b241d, pbr.darkCharcoalFrame, 0)
    shellBatch.block(-43.1, 0.018, 51.0, 0.92, 0.002, 0.92, 0x2b241d, pbr.darkCharcoalFrame, pi / 4)
  }

  // --- C. Ceiling Slab at localCeilY (Cut strictly for departing wells & lift shaft!) ---
  const depWells = hankyuDepartingWells(y)
  const ceilHoles: Point[][] = [
    boxToUVRing(HANKYU_LIFT_SHAFT_UV, 0.06) as Point[],
    ...depWells.map((w) => boxToUVRing(w, 0.02) as Point[]),
  ]
  const ceilGeo = makeCeilingShapeUV(hankyuUpperOutlineUV, ceilHoles, 3.2)
  const ceilTint = y === 12 ? 0xf8f8f6 : y === 15 ? 0xf6f1e7 : 0xf2eadc
  shellBatch.block(0, ceilH, 0, 1, 1, 1, ceilTint, pbr.matteWhiteCeiling, 0, halfPi, 0, ceilGeo)
  shellBatch.finish(135, { castShadow: false })

  // --- D. Non-Overlapping Escalator Well Plenum Liners (ceilY + 0.004 .. nextFloorY - 0.01) ---
  const linerY0 = ceilH + 0.004
  const linerY1 = nextLocalY - 0.01
  const linerH = linerY1 - linerY0
  const linerMidY = (linerY0 + linerY1) / 2
  const linerMat = y === 18 ? pbr.travertine : pbr.champagneLimestone
  const linerTint = y === 12 ? 0xf4f2ec : y === 15 ? 0xefe9dd : 0xe9dfd0
  const t = 0.06
  const pad = 0.02
  for (const well of depWells) {
    const u0 = well.u0 - pad
    const u1 = well.u1 + pad
    const v0 = well.v0 - pad
    const v1 = well.v1 + pad
    const spanU = u1 - u0
    const spanV = v1 - v0
    const cu = (u0 + u1) / 2
    const cv = (v0 + v1) / 2
    // West & East liners span exact [v0, v1]; North & South span full [u0 - t, u1 + t] -> ZERO corner overlap!
    main.block(u0 - t / 2, linerMidY, cv, t, linerH, spanV, linerTint, linerMat)
    main.block(u1 + t / 2, linerMidY, cv, t, linerH, spanV, linerTint, linerMat)
    main.block(cu, linerMidY, v0 - t / 2, spanU + 2 * t, linerH, t, linerTint, linerMat)
    main.block(cu, linerMidY, v1 + t / 2, spanU + 2 * t, linerH, t, linerTint, linerMat)

    // Slim bronze ceiling trim collar strictly OUTSIDE cut hole & strictly >= 2.38 m (well above 2.25 m!)
    const trimY = ceilH - 0.024
    const trimH = 0.022
    const trimMat = y === 12 ? pbr.brushedAluminum : pbr.brushedBronze
    main.block(u0 - t / 2, trimY, cv, t, trimH, spanV, 0xffffff, trimMat)
    main.block(u1 + t / 2, trimY, cv, t, trimH, spanV, 0xffffff, trimMat)
    main.block(cu, trimY, v0 - t / 2, spanU + 2 * t, trimH, t, 0xffffff, trimMat)
    main.block(cu, trimY, v1 + t / 2, spanU + 2 * t, trimH, t, 0xffffff, trimMat)
  }

  // --- E. Outer Perimeter Walls (Strictly OUTSIDE hankyuUpperOutlineUV: inward = +0.20, depth = 0.24) ---
  wallRuns(hankyuUpperOutlineUV as Point[], (cx, cz, yaw, len, edgeIdx) => {
    // Trim reflex corner V12 (edge 11 end & edge 12 start) by 0.36 m so thickness never pokes inside polygon!
    let trimStart = 0
    let trimEnd = 0
    if (edgeIdx === 11) trimEnd = 0.36
    if (edgeIdx === 12) trimStart = 0.36
    const effLen = Math.max(0.4, len - trimStart - trimEnd)
    const alongOff = (trimStart - trimEnd) / 2

    const placeWall = (
      y0: number,
      y1: number,
      inward: number,
      depth: number,
      tint: number,
      mat: T.Material,
      target = main,
    ) => {
      const [u, v] = localPoint(cx, cz, yaw, alongOff, inward)
      target.block(u, (y0 + y1) / 2, v, effLen, y1 - y0, depth, tint, mat, yaw)
    }

    const baseMat = y === 12 ? pbr.darkCharcoalFrame : pbr.brushedBronze
    const wallMat = y === 18 ? pbr.travertine : pbr.champagneLimestone
    const wallTint = y === 12 ? 0xf6f5f2 : y === 15 ? 0xf0e9dc : 0xece3d4
    const corniceMat = y === 12 ? pbr.brushedAluminum : pbr.brushedBronze

    // Disjoint vertical tiers (0.004 m gaps -> ZERO coplanar faces)
    placeWall(0.0, 0.16, 0.2, 0.24, 0xffffff, baseMat)
    placeWall(0.164, ceilH - 0.144, 0.2, 0.24, wallTint, wallMat)
    placeWall(ceilH - 0.14, ceilH - 0.004, 0.2, 0.24, 0xffffff, corniceMat)
    // Indirect top wall-wash LED cove strictly outside outline & strictly above 2.25 m
    const coveY = ceilH - 0.085
    if (coveY > 2.26 && effLen > 1.2) {
      const [u, v] = localPoint(cx, cz, yaw, alongOff, 0.065)
      detail.block(u, coveY, v, effLen - 0.4, 0.03, 0.03, y === 12 ? 0xfffaf0 : warm, glow, yaw)
    }
  })

  // --- F. Recessed Architectural Downlights, Boulevard Coves & 5F Yanagihara Stone Portals ---
  const skipWells = [...hankyuWellsOnFloor(y), HANKYU_LIFT_SHAFT_UV]
  for (let u = -62; u <= 40; u += 5.4) {
    for (let v = 0; v <= 144; v += 5.4) {
      if (!inHankyuUpperOutlineUV(u, v)) continue
      if (inHankyuLiftClearUV(u, v, 0.4)) continue
      if (skipWells.some((b) => inLocalBox(b, u, v, 0.9))) continue
      const beyond = y === 12 && u < -15 && v < 56
      const ringCol = beyond ? 0xd8dce2 : y === 18 ? 0xb89c70 : 0xc8b89a
      const lampCol = beyond ? 0xffffff : y === 18 ? 0xffe8c0 : 0xfff3de
      detail.block(u, ceilH - 0.016, v, 0.26, 0.014, 0.26, ringCol, steel, 0, 0, 0, cyl12)
      detail.block(u, ceilH - 0.032, v, 0.18, 0.012, 0.18, lampCol, glow, 0, 0, 0, cyl12)
    }
  }

  // Linear ceiling coves along primary boulevards (strictly >= localCeilY - 0.07 -> >= 2.35 m on 3F/4F!)
  const coves: readonly [u0: number, u1: number, v0: number, v1: number][] = [
    [-15.4, -15.0, 22.0, 84.0],
    [-13.4, -13.0, 88.0, 132.0],
    [-38.0, 2.0, 87.3, 87.7],
    [-18.0, 36.0, 94.8, 95.2],
    [20.4, 20.8, 97.0, 134.0],
  ]
  for (const [u0, u1, v0, v1] of coves) {
    const cu = (u0 + u1) / 2
    const cv = (v0 + v1) / 2
    const wu = u1 - u0
    const dv = v1 - v0
    const beamH = y === 18 ? 0.12 : 0.04
    const beamY = ceilH - beamH / 2 - 0.008
    main.block(cu, beamY, cv, wu + 0.24, beamH, dv + 0.24, y === 18 ? 0xe8ded0 : 0xf4f0e8, y === 18 ? pbr.travertine : pbr.champagneLimestone)
    detail.block(cu, beamY - beamH / 2 - 0.014, cv, wu, 0.02, dv, y === 12 ? 0xfffcf4 : 0xffeec8, glow)
  }

  // 5F Teruhiro Yanagihara Honed Travertine Stone Portals (overhead stone lintels at localY = 2.78..3.38!)
  if (y === 18) {
    const portals: readonly { u: number; v: number; w: number; d: number; rot: number }[] = [
      { u: -39.5, v: 61.0, w: 0.72, d: 8.6, rot: 0 }, // JR Lift Lobby Luxury Stone Gateway
      { u: -15.2, v: 56.8, w: 5.8, d: 0.72, rot: 0 }, // Central Grand Avenue Stone Portal
      { u: -1.8, v: 56.8, w: 4.8, d: 0.72, rot: 0 }, // Jewelry Gallery East Portal
      { u: 20.6, v: 95.5, w: 4.8, d: 0.72, rot: 0 }, // Southeast Boutiques Portal
      { u: -13.2, v: 95.0, w: 5.6, d: 0.72, rot: 0 }, // South Luxury Wing Portal
    ]
    for (const pt of portals) {
      main.block(pt.u, 3.08, pt.v, pt.w, 0.56, pt.d, 0xeae0d0, pbr.travertine, pt.rot)
      main.block(pt.u, 2.775, pt.v, pt.w + 0.06, 0.036, pt.d + 0.06, 0xffffff, pbr.brushedBronze, pt.rot)
      detail.block(pt.u, 2.742, pt.v, pt.w - 0.24, 0.018, 0.05, 0xffe8bc, glow, pt.rot)
    }
  }

  // --- G. Escalator Wayfinding Fascia Bands ---
  // 3F & 4F (low ceiling 2.42 m): slim flush soffit headers strictly at localY = 2.27..2.41 (NEVER < 2.25!)
  // 5F (tall ceiling 3.40 m): graceful bronze-suspended blades at localY = 2.86 (2.68..3.04 m)
  const lowCeil = ceilH < 2.8
  const signH = lowCeil ? 0.14 : 0.34
  const signW = lowCeil ? 1.68 : 2.5
  const signY = lowCeil ? 2.34 : 2.86

  for (const r of ALL_RELEVANT_RAMPS) {
    if (r.fromY !== y && r.toY !== y) continue
    const isUp = r.fromY === y
    const destY = isUp ? r.toY : r.fromY
    const alongV = Math.abs(r.toUV[0] - r.fromUV[0]) < 0.01
    const panelId = `esc-${r.id}-${isUp ? 'up' : 'down'}`
    if (!atlas.hasPanel(panelId)) continue

    // Position directly above escalator approach threshold (outside well by 0.65 m)
    const [endU, endV] = isUp ? r.fromUV : r.toUV
    const [otherU, otherV] = isUp ? r.toUV : r.fromUV
    const dirU = Math.sign(endU - otherU)
    const dirV = Math.sign(endV - otherV)
    const su = endU + dirU * 0.65
    const sv = endV + dirV * 0.65
    const rot = alongV ? 0 : halfPi
    const boxThick = 0.08
    const faceOff = boxThick / 2 + 0.008

    main.block(su, signY, sv, signW + 0.08, signH + 0.02, boxThick, y === 18 ? 0x241e18 : 0x3a2848, pbr.darkCharcoalFrame, rot)
    if (!lowCeil) {
      const rodH = Math.max(0.06, ceilH - (signY + signH / 2 + 0.01))
      for (const s of [-0.85, 0.85]) {
        const [ru, rv] = localPoint(su, sv, rot, s, 0)
        main.block(ru, signY + signH / 2 + 0.01 + rodH / 2, rv, 0.024, rodH, 0.024, 0xffffff, pbr.brushedBronze)
      }
    }
    const [fu, fv] = localPoint(su, sv, rot, 0, faceOff)
    const [bu, bv] = localPoint(su, sv, rot, 0, -faceOff)
    atlas.stamp(panelId, fu, signY, fv, rot)
    atlas.stamp(panelId, bu, signY, bv, rot + pi)

    // Subtle brushed-bronze/yellow threshold comb line on floor directly at escalator landing
    const [cu, cv] = localPoint(endU, endV, rot, 0, (alongV ? dirV : dirU) * 0.22)
    detail.block(cu, 0.014, cv, r.w * 1.84, 0.006, 0.16, 0xd8b24c, steel, rot)
    void destY
  }
}

// ============================================================================
// 4. Structural Columns (13 per Floor; Strictly Inset >= 0.05 m Below 2.25 m!)
//    Includes Iconic 3F BEYOND WORLD Sculpted Brushed-Stainless Mushroom Columns!
// ============================================================================

function buildColumns(main: Batch, detail: Batch, pbr: OscRetailPbrPalette, y: HankyuMidLowFloorY) {
  const ceilH = HANKYU_MIDLOW_CEIL_BY_Y[y].localCeilY
  for (const [cu, cv] of HANKYU_MID_COLUMNS_UV) {
    // Collision box is 0.78 x 0.78 (half-width = 0.39 m) -> ALL visual parts below 2.25 m stay <= 0.66 m (>= 0.06 m inset!)
    const isBeyondMushroom = y === 12 && cu <= -17.5 && cv <= 46.0
    if (isBeyondMushroom) {
      // Sculpted brushed-stainless undulating mushroom column (3f_beyond_world_01.jpg):
      //   - Below localY = 2.25: organic wave-ribbed stainless drums strictly <= 0.66 m diameter!
      //   - Above localY = 2.25 (2.26..2.41): dramatic flared brushed-aluminum mushroom canopy!
      const segments: readonly [y0: number, y1: number, diam: number][] = [
        [0.01, 0.18, 0.64],
        [0.184, 0.48, 0.56],
        [0.484, 0.84, 0.65],
        [0.844, 1.18, 0.58],
        [1.184, 1.54, 0.5],
        [1.544, 1.88, 0.58],
        [1.884, 2.24, 0.66],
      ]
      for (const [y0, y1, diam] of segments) {
        main.block(cu, (y0 + y1) / 2, cv, diam, y1 - y0, diam, 0xffffff, pbr.brushedAluminum, 0, 0, 0, cyl18)
      }
      // Sculpted ceiling canopy petals strictly ABOVE 2.25 m (localY = 2.26..2.41)
      main.block(cu, 2.285, cv, 0.96, 0.044, 0.96, 0xf2f4f7, pbr.brushedAluminum, 0, 0, 0, cyl18)
      main.block(cu, 2.335, cv, 1.48, 0.044, 1.48, 0xe8ecf0, pbr.brushedAluminum, 0, 0, 0, cyl18)
      main.block(cu, 2.382, cv, 2.1, 0.04, 2.1, 0xdfe4ea, pbr.brushedAluminum, 0, 0, 0, cyl18)
      detail.block(cu, 2.356, cv, 1.62, 0.018, 1.62, 0xffffff, glow, 0, 0, 0, cyl18)
      contact(main, cu, 0.012, cv, 1.5, 1.5)
    } else if (y === 12) {
      // 3F Mode / Fragrance crisp architectural gallery square column (0.64 x 0.64 -> 0.07 m inset!)
      main.block(cu, 0.08, cv, 0.66, 0.16, 0.66, 0xffffff, pbr.darkCharcoalFrame)
      main.block(cu, 0.164 + (ceilH - 0.308) / 2, cv, 0.62, ceilH - 0.308, 0.62, 0xf6f5f2, pbr.champagneLimestone)
      main.block(cu, ceilH - 0.07, cv, 0.66, 0.13, 0.66, 0xffffff, pbr.brushedAluminum)
      contact(main, cu, 0.012, cv, 1.45, 1.45)
    } else if (y === 15) {
      // 4F Contemporary / Shoes Gallery honed cylindrical limestone column (diam 0.64 m -> 0.07 m inset!)
      main.block(cu, 0.085, cv, 0.66, 0.17, 0.66, 0xffffff, pbr.brushedBronze, 0, 0, 0, cyl18)
      main.block(cu, 0.174 + (ceilH - 0.328) / 2, cv, 0.62, ceilH - 0.328, 0.62, 0xf1e9dc, pbr.champagneLimestone, 0, 0, 0, cyl18)
      main.block(cu, ceilH - 0.075, cv, 0.66, 0.14, 0.66, 0xffffff, pbr.brushedBronze, 0, 0, 0, cyl18)
      detail.block(cu, ceilH - 0.15, cv, 0.64, 0.02, 0.64, 0xffecc4, glow, 0, 0, 0, cyl18)
      contact(main, cu, 0.012, cv, 1.45, 1.45)
    } else {
      // 5F HANKYU LUXURY fluted Roman travertine & champagne-bronze pier (0.64 x 0.64 below 2.25 m!)
      main.block(cu, 0.11, cv, 0.66, 0.22, 0.66, 0xffffff, pbr.brushedBronze)
      main.block(cu, 0.224 + (ceilH - 0.448) / 2, cv, 0.62, ceilH - 0.448, 0.62, 0xeee4d4, pbr.travertine)
      // Slim vertical bronze reveal channels strictly inset (<= 0.664 m total width, zero overlap with shaft!)
      for (const s of [-0.322, 0.322]) {
        detail.block(cu + s, 0.24 + (ceilH - 0.48) / 2, cv, 0.016, ceilH - 0.5, 0.06, 0xffffff, pbr.brushedBronze)
        detail.block(cu, 0.24 + (ceilH - 0.48) / 2, cv + s, 0.06, ceilH - 0.5, 0.016, 0xffffff, pbr.brushedBronze)
      }
      // Sculpted stone capital above 3.16 m
      main.block(cu, ceilH - 0.11, cv, 0.82, 0.2, 0.82, 0xeae0d0, pbr.travertine)
      detail.block(cu, ceilH - 0.215, cv, 0.68, 0.024, 0.68, 0xffe7ba, glow)
      contact(main, cu, 0.012, cv, 1.55, 1.55)
    }
  }
}

// ============================================================================
// 5. Architectural Boutiques, Jewelry Pavilions, Fragrance Walls & Shoes Salons
//    Every mesh below localY = 2.25 stays strictly >= 0.06 m inset inside its
//    layout collision box! Zero coplanar faces!
// ============================================================================

function faceToRot(face: HankyuFaceDir): number {
  if (face === 'S') return 0
  if (face === 'N') return pi
  if (face === 'E') return halfPi
  return -halfPi
}

function shopFasciaDims(s: HankyuMidLowShopSpec): { readonly w: number; readonly h: number } {
  const ew = Math.max(0.8, s.w - 0.16)
  const ed = Math.max(0.8, s.d - 0.16)
  const spanFor = (f: HankyuFaceDir) => (f === 'N' || f === 'S' ? ew : ed)
  const minSpan = s.secondaryFace ? Math.min(spanFor(s.face), spanFor(s.secondaryFace)) : spanFor(s.face)
  if (s.lowIsland) {
    return { w: Math.max(1.2, Math.min(minSpan - 0.44, 3.6)), h: 0.24 }
  }
  const isTall = s.y === 18
  return {
    w: Math.max(1.4, Math.min(minSpan - 0.48, isTall ? 4.4 : 3.8)),
    h: isTall ? 0.42 : 0.28,
  }
}

function shopPalette(s: HankyuMidLowShopSpec, pbr: OscRetailPbrPalette) {
  switch (s.style) {
    case 'beyondWhite':
      return { bodyMat: pbr.matteWhiteCeiling, bodyTint: 0xf8f8f6, trimMat: pbr.brushedAluminum, trimTint: 0xffffff, accentHex: 0xd8dce2 }
    case 'beyondMetal':
      return { bodyMat: pbr.brushedAluminum, bodyTint: 0xebeef2, trimMat: pbr.darkCharcoalFrame, trimTint: 0xffffff, accentHex: 0xc8ced6 }
    case 'beyondDark':
      return { bodyMat: pbr.darkCharcoalFrame, bodyTint: 0xffffff, trimMat: pbr.brushedAluminum, trimTint: 0xffffff, accentHex: 0xffe01a }
    case 'beyondCobalt':
      return { bodyMat: solid, bodyTint: 0x1638b8, trimMat: pbr.brushedAluminum, trimTint: 0xffffff, accentHex: 0x2654e8 }
    case 'beyondCrimson':
      return { bodyMat: solid, bodyTint: 0xb8122b, trimMat: pbr.brushedAluminum, trimTint: 0xffffff, accentHex: 0xdc1a36 }
    case 'modeGallery':
      return { bodyMat: pbr.champagneLimestone, bodyTint: 0xf6f4ef, trimMat: pbr.darkCharcoalFrame, trimTint: 0xffffff, accentHex: 0x28282c }
    case 'modeObsidian':
      return { bodyMat: pbr.darkCharcoalFrame, bodyTint: 0xf0f0f2, trimMat: pbr.brushedAluminum, trimTint: 0xffffff, accentHex: 0xd6d2c8 }
    case 'modeWarm':
      return { bodyMat: pbr.travertine, bodyTint: 0xf2e9dc, trimMat: pbr.brushedBronze, trimTint: 0xffffff, accentHex: 0xc4a272 }
    case 'fragranceCream':
      return { bodyMat: pbr.champagneLimestone, bodyTint: 0xf7f1e3, trimMat: pbr.darkCharcoalFrame, trimTint: 0xffffff, accentHex: 0x1f1d1b }
    case 'fragranceApothecary':
      return { bodyMat: pbr.walnut, bodyTint: 0xf2e6d8, trimMat: pbr.brushedBronze, trimTint: 0xffffff, accentHex: 0xc8a470 }
    case 'contemporaryIvory':
      return { bodyMat: pbr.champagneLimestone, bodyTint: 0xf6efe4, trimMat: pbr.brushedBronze, trimTint: 0xffffff, accentHex: 0xcfb07e }
    case 'contemporaryHeritage':
      return { bodyMat: pbr.walnut, bodyTint: 0xffffff, trimMat: pbr.brushedBronze, trimTint: 0xffffff, accentHex: 0x1a4232 }
    case 'contemporaryMinimal':
      return { bodyMat: pbr.matteWhiteCeiling, bodyTint: 0xf2f0ec, trimMat: pbr.darkCharcoalFrame, trimTint: 0xffffff, accentHex: 0x2a2c30 }
    case 'shoesCrimson':
      return { bodyMat: pbr.darkCharcoalFrame, bodyTint: 0xf2e8ea, trimMat: pbr.brushedBronze, trimTint: 0xffffff, accentHex: 0xc41428 }
    case 'shoesHermes':
      return { bodyMat: pbr.travertine, bodyTint: 0xf5eadc, trimMat: pbr.warmOak, trimTint: 0xf6e6d0, accentHex: 0xd4622a }
    case 'shoesNoir':
      return { bodyMat: pbr.darkCharcoalFrame, bodyTint: 0xf6f4f0, trimMat: pbr.brushedBronze, trimTint: 0xffffff, accentHex: 0xd4b67c }
    case 'shoesLuxury':
      return { bodyMat: pbr.champagneLimestone, bodyTint: 0xf5efe6, trimMat: pbr.brushedBronze, trimTint: 0xffffff, accentHex: 0xcfa86c }
    case 'luxuryTravertine':
      return { bodyMat: pbr.travertine, bodyTint: 0xf2e8d8, trimMat: pbr.brushedBronze, trimTint: 0xffffff, accentHex: 0xc4a268 }
    case 'luxuryMonochrome':
      return { bodyMat: pbr.champagneLimestone, bodyTint: 0xf7f6f2, trimMat: pbr.darkCharcoalFrame, trimTint: 0xffffff, accentHex: 0x1a1a1e }
    case 'luxuryNoir':
      return { bodyMat: pbr.darkCharcoalFrame, bodyTint: 0xf0eee8, trimMat: pbr.brushedBronze, trimTint: 0xffffff, accentHex: 0xd4bc8a }
    case 'luxuryDior':
      return { bodyMat: pbr.champagneLimestone, bodyTint: 0xf8f5f0, trimMat: pbr.brushedBronze, trimTint: 0xffffff, accentHex: 0xd2be96 }
    case 'luxuryPrada':
      return { bodyMat: solid, bodyTint: 0xc6dac9, trimMat: pbr.darkCharcoalFrame, trimTint: 0xffffff, accentHex: 0x242628 }
    case 'luxuryWalnut':
      return { bodyMat: pbr.walnut, bodyTint: 0xf6eadc, trimMat: pbr.brushedBronze, trimTint: 0xffffff, accentHex: 0xc8a464 }
    case 'jewelryTiffany':
      return { bodyMat: solid, bodyTint: 0xd4eeec, trimMat: pbr.brushedAluminum, trimTint: 0xffffff, accentHex: 0x72cfc4 }
    case 'jewelryCartier':
      return { bodyMat: pbr.champagneLimestone, bodyTint: 0xf6f0e4, trimMat: pbr.brushedBronze, trimTint: 0xffffff, accentHex: 0x941b28 }
    case 'jewelryGold':
      return { bodyMat: pbr.travertine, bodyTint: 0xf4ece0, trimMat: pbr.brushedBronze, trimTint: 0xffffff, accentHex: 0xd4b26e }
    case 'jewelryObsidian':
      return { bodyMat: pbr.darkCharcoalFrame, bodyTint: 0xecf0f4, trimMat: pbr.brushedBronze, trimTint: 0xffffff, accentHex: 0xd2bc8c }
  }
}

function buildShop(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  s: HankyuMidLowShopSpec,
) {
  const pal = shopPalette(s, pbr)
  const h = s.height
  // STRICT inset >= 0.08 m on all 4 sides so even proud trims (+0.015 m) & sign planes (+0.024 m)
  // stay strictly >= 0.056 m INSIDE the layout collision box!
  const ew = Math.max(0.8, s.w - 0.16)
  const ed = Math.max(0.8, s.d - 0.16)

  const place = (
    lu: number,
    ly: number,
    lv: number,
    w: number,
    bh: number,
    d: number,
    tint: number,
    mat: T.Material,
    target = main,
    geo?: T.BufferGeometry,
  ) => {
    const [u, v] = localPoint(s.u, s.v, s.angle, lu, lv)
    target.block(u, ly, v, w, bh, d, tint, mat, s.angle, 0, 0, geo)
  }

  const stampFace = (face: HankyuFaceDir, panelId: string, faceY: number, signW: number, signH: number) => {
    const isNS = face === 'N' || face === 'S'
    const dir = face === 'S' || face === 'E' ? 1 : -1
    const halfSpan = (isNS ? ed : ew) / 2
    // Carrier frame at halfSpan + 0.008, sign plane at halfSpan + 0.018 (still >= 0.06 m inside collider!)
    const fOff = halfSpan + 0.008
    const sOff = halfSpan + 0.018
    if (isNS) {
      place(0, faceY, dir * fOff, signW + 0.08, signH + 0.06, 0.012, pal.trimTint, pal.trimMat)
      const [su, sv] = localPoint(s.u, s.v, s.angle, 0, dir * sOff)
      atlas.stamp(panelId, su, faceY, sv, s.angle + faceToRot(face), { w: signW, h: signH })
    } else {
      place(dir * fOff, faceY, 0, 0.012, signH + 0.06, signW + 0.08, pal.trimTint, pal.trimMat)
      const [su, sv] = localPoint(s.u, s.v, s.angle, dir * sOff, 0)
      atlas.stamp(panelId, su, faceY, sv, s.angle + faceToRot(face), { w: signW, h: signH })
    }
  }

  const addFrontMerchandising = (face: HankyuFaceDir) => {
    const isNS = face === 'N' || face === 'S'
    const dir = face === 'S' || face === 'E' ? 1 : -1
    const span = isNS ? ew : ed
    const depthHalf = (isNS ? ed : ew) / 2
    const nicheCount = Math.max(2, Math.min(6, Math.floor((span - 0.8) / 2.6)))
    const step = (span - 0.9) / nicheCount
    const bayW = Math.min(2.0, step - 0.36)
    const vitrineH = s.y === 18 ? 1.56 : 1.18
    const vitrineY = s.y === 18 ? 1.24 : 0.98

    for (let i = 0; i < nicheCount; i++) {
      const along = -(span - 0.9) / 2 + (i + 0.5) * step
      const off = depthHalf + 0.008 // +0.002 .. +0.014 (disjoint from wall at +0.000)
      const itemOff = depthHalf + 0.018 // +0.015 .. +0.021 (disjoint from backing)
      const glassOff = depthHalf + 0.025 // +0.023 .. +0.027 (strictly >= 0.053 m inside collider!)
      // Illuminated recessed vitrine backdrop + glass pane + miniature curated goods (shoes / jewelry / bags / bottles)
      if (isNS) {
        place(along, vitrineY, dir * off, bayW, vitrineH, 0.012, 0xf8f3e8, pbr.champagneLimestone)
        place(along, vitrineY + vitrineH / 2 - 0.025, dir * itemOff, bayW - 0.08, 0.022, 0.006, 0xfff0ce, glow, detail)
        place(along, vitrineY, dir * glassOff, bayW - 0.04, vitrineH - 0.04, 0.004, 0xffffff, pbr.clearGlass, detail)
        // Curated merchandise silhouettes inside vitrine
        const itemCount = s.zone === 'shoes' ? 4 : s.zone === 'fragrance' ? 5 : 3
        for (let k = 0; k < itemCount; k++) {
          const ix = along - (bayW * 0.34) + (k / Math.max(1, itemCount - 1)) * (bayW * 0.68)
          const itemY = vitrineY - vitrineH * 0.22 + (k % 2) * 0.28
          const itemCol =
            s.zone === 'shoes'
              ? k % 2 === 0 ? pal.accentHex : 0x26201c
              : s.zone === 'jewelry'
                ? 0xf4dca4
                : s.zone === 'fragrance'
                  ? k % 2 === 0 ? 0xe8d09a : 0x3c2e24
                  : k % 2 === 0 ? 0x282422 : pal.accentHex
          const itemW = s.zone === 'fragrance' ? 0.07 : s.zone === 'jewelry' ? 0.09 : 0.16
          const itemH = s.zone === 'fragrance' ? 0.16 : s.zone === 'jewelry' ? 0.12 : 0.22
          place(ix, itemY, dir * itemOff, itemW, itemH, 0.006, itemCol, s.zone === 'jewelry' ? steel : solid, detail)
        }
      } else {
        place(dir * off, vitrineY, along, 0.012, vitrineH, bayW, 0xf8f3e8, pbr.champagneLimestone)
        place(dir * itemOff, vitrineY + vitrineH / 2 - 0.025, along, 0.006, 0.022, bayW - 0.08, 0xfff0ce, glow, detail)
        place(dir * glassOff, vitrineY, along, 0.004, vitrineH - 0.04, bayW - 0.04, 0xffffff, pbr.clearGlass, detail)
        const itemCount = s.zone === 'shoes' ? 4 : s.zone === 'fragrance' ? 5 : 3
        for (let k = 0; k < itemCount; k++) {
          const iz = along - (bayW * 0.34) + (k / Math.max(1, itemCount - 1)) * (bayW * 0.68)
          const itemY = vitrineY - vitrineH * 0.22 + (k % 2) * 0.28
          const itemCol =
            s.zone === 'shoes'
              ? k % 2 === 0 ? pal.accentHex : 0x26201c
              : s.zone === 'jewelry'
                ? 0xf4dca4
                : s.zone === 'fragrance'
                  ? k % 2 === 0 ? 0xe8d09a : 0x3c2e24
                  : k % 2 === 0 ? 0x282422 : pal.accentHex
          const itemD = s.zone === 'fragrance' ? 0.07 : s.zone === 'jewelry' ? 0.09 : 0.16
          const itemH = s.zone === 'fragrance' ? 0.16 : s.zone === 'jewelry' ? 0.12 : 0.22
          place(dir * itemOff, itemY, iz, 0.006, itemH, itemD, itemCol, s.zone === 'jewelry' ? steel : solid, detail)
        }
      }
    }
  }

  if (s.lowIsland) {
    // Open-sightline island showcase with strictly disjoint vertical tiers & central display spine
    const plinthH = 0.14
    const bodyH = 0.78
    const topY = plinthH + 0.004 + bodyH + 0.004
    const topThick = 0.056
    place(0, plinthH / 2, 0, ew, plinthH, ed, 0xffffff, pbr.darkCharcoalFrame)
    place(0, plinthH + 0.004 + bodyH / 2, 0, ew - 0.04, bodyH, ed - 0.04, pal.bodyTint, pal.bodyMat)
    place(0, topY + topThick / 2, 0, ew + 0.01, topThick, ed + 0.01, 0xf6f3ec, pbr.travertine)

    // Stepped central display monolith rising cleanly to canopy header (open sightlines around corners!)
    const spineW = Math.max(1.2, ew * 0.66)
    const spineD = Math.max(0.7, ed * 0.42)
    const spineY0 = topY + topThick + 0.006
    const spineY1 = h - 0.34
    if (spineY1 > spineY0 + 0.2) {
      place(0, (spineY0 + spineY1) / 2, 0, spineW, spineY1 - spineY0, spineD, pal.bodyTint, pal.bodyMat)
    }

    // Slim corner posts + upper fascia crown band
    const crownY0 = h - 0.32
    const crownH = 0.3
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        place(
          sx * (ew / 2 - 0.08),
          (spineY0 + crownY0) / 2,
          sz * (ed / 2 - 0.08),
          0.07,
          crownY0 - spineY0,
          0.07,
          pal.trimTint,
          pal.trimMat,
        )
      }
    }
    place(0, crownY0 + crownH / 2, 0, ew, crownH, ed, pal.bodyTint, pal.bodyMat)
    // Slim warm under-crown glow ribbon (not a big glow slab!)
    place(0, crownY0 - 0.012, 0, ew - 0.24, 0.016, ed - 0.24, 0xfff0cc, glow, detail)

    // Tabletop merchandise displays (shoes, bags, fragrance bottles, eyewear risers)
    const countU = Math.max(2, Math.floor((ew - 0.8) / 1.8))
    for (let i = 0; i < countU; i++) {
      const lu = -(ew - 1.2) / 2 + (i / Math.max(1, countU - 1)) * (ew - 1.2)
      for (const side of [-1, 1]) {
        const lv = side * (ed / 2 - 0.42)
        place(lu, topY + topThick + 0.08, lv, 0.44, 0.14, 0.32, 0xf8f5ef, pbr.champagneLimestone, detail)
        place(
          lu,
          topY + topThick + 0.24,
          lv,
          s.zone === 'shoes' ? 0.22 : 0.18,
          0.18,
          0.16,
          i % 2 === 0 ? pal.accentHex : 0x262422,
          s.zone === 'beyond' ? steel : solid,
          detail,
        )
      }
    }

    // Stamp fascia on primary (and optional secondary) faces cleanly on upper crown band (0% aspect skew!)
    const fDim = shopFasciaDims(s)
    stampFace(s.face, `shop-${s.id}`, crownY0 + crownH / 2, fDim.w, fDim.h)
    if (s.secondaryFace) {
      stampFace(s.secondaryFace, `shop-${s.id}`, crownY0 + crownH / 2, fDim.w, fDim.h)
    }
    return
  }

  // Full-height boutique pavilion (strictly disjoint vertical tiers: plinth -> body -> frieze -> cornice!)
  const plinthH = 0.16
  const corniceH = s.y === 18 ? 0.14 : 0.09
  const friezeH = s.y === 18 ? 0.54 : 0.36
  const bodyY0 = plinthH + 0.004
  const bodyY1 = h - corniceH - friezeH - 0.008
  const friezeY0 = bodyY1 + 0.004
  const friezeY1 = h - corniceH - 0.004
  const corniceY0 = h - corniceH

  place(0, plinthH / 2, 0, ew, plinthH, ed, 0xffffff, pbr.darkCharcoalFrame)
  place(0, (bodyY0 + bodyY1) / 2, 0, ew, bodyY1 - bodyY0, ed, pal.bodyTint, pal.bodyMat)
  place(0, (friezeY0 + friezeY1) / 2, 0, ew, friezeY1 - friezeY0, ed, pal.bodyTint, pal.bodyMat)
  place(0, corniceY0 + corniceH / 2, 0, ew + 0.02, corniceH, ed + 0.02, pal.trimTint, pal.trimMat)

  // Signature architectural pilasters aligned cleanly between vitrine bays (zero overlap with vitrines!)
  const isNS = s.face === 'N' || s.face === 'S'
  const dir = s.face === 'S' || s.face === 'E' ? 1 : -1
  const frontSpan = isNS ? ew : ed
  const pilBays = Math.max(2, Math.min(6, Math.floor((frontSpan - 0.8) / 2.6)))
  const pilStep = (frontSpan - 0.9) / pilBays
  const pilOff = (isNS ? ed : ew) / 2 + 0.01
  for (let i = 0; i <= pilBays; i++) {
    const along = -(frontSpan - 0.9) / 2 + i * pilStep
    if (isNS) {
      place(along, (bodyY0 + bodyY1) / 2, dir * pilOff, 0.12, bodyY1 - bodyY0 - 0.04, 0.016, pal.trimTint, pal.trimMat, detail)
    } else {
      place(dir * pilOff, (bodyY0 + bodyY1) / 2, along, 0.016, bodyY1 - bodyY0 - 0.04, 0.12, pal.trimTint, pal.trimMat, detail)
    }
  }

  // Illuminated shopfront showcase vitrines
  addFrontMerchandising(s.face)
  if (s.secondaryFace) addFrontMerchandising(s.secondaryFace)

  // Crisp backlit brand fascia stamped cleanly into the upper frieze band (0% aspect skew!)
  const signY = (friezeY0 + friezeY1) / 2
  const fDim = shopFasciaDims(s)
  stampFace(s.face, `shop-${s.id}`, signY, fDim.w, fDim.h)
  if (s.secondaryFace) {
    stampFace(s.secondaryFace, `shop-${s.id}`, signY, fDim.w, fDim.h)
  }
}

// ============================================================================
// 6. Signature Walk-In Cafes (Marni Flower Cafe 3F, Al Bicerin 4F,
//    BVLGARI OSAKA CAFE 5F), Seating Tables, Poufs, Benches & Directory Guides
// ============================================================================

function buildCafeCounter(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  c: HankyuCafeCounterSpec,
) {
  const cu = (c.u0 + c.u1) / 2
  const cv = (c.v0 + c.v1) / 2
  const ew = c.u1 - c.u0 - 0.14 // >= 0.07 m inset on every side!
  const ed = c.v1 - c.v0 - 0.14
  const h = c.height

  if (c.zone === 'marni') {
    // 3F Marni Flower Cafe: back floral mosaic wall + warm oak espresso bar + glass pastry vitrine
    // Back wall sits in north half of counter box (v0+0.07 .. v0+0.55), raised to y=0.018 above floor inlay
    const wallV = c.v0 + 0.34
    const wallH = h - 0.022
    main.block(cu, 0.018 + wallH / 2, wallV, ew, wallH, 0.36, 0xf7f1e8, pbr.champagneLimestone)
    atlas.stamp('marni-floral-mural', cu, 1.38, wallV + 0.2, 0, { w: Math.min(6.4, ew - 0.6), h: 1.32 })
    // Espresso & pastry service counter in south half of box (strictly inside v1 - 0.07!)
    const barV = c.v1 - 0.62
    main.block(cu, 0.47, barV, ew - 0.1, 0.9, 0.84, 0xf4e4ce, pbr.warmOak)
    main.block(cu, 0.955, barV, ew - 0.04, 0.06, 0.88, 0xf9f6f0, pbr.champagneLimestone)
    // Illuminated glass pastry case + Italian espresso machine on counter
    detail.block(cu - 2.2, 1.18, barV, 2.2, 0.38, 0.56, 0xffffff, pbr.clearGlass)
    detail.block(cu - 2.2, 1.04, barV, 1.9, 0.1, 0.42, 0xe86b4a, solid)
    detail.block(cu + 2.2, 1.2, barV, 0.92, 0.42, 0.48, 0xd8dce2, pbr.brushedAluminum)
    // Overhead fascia beam strictly inside box top (localY = 2.12..2.31)
    main.block(cu, h - 0.12, barV, ew, 0.22, 0.22, 0xf7f1e8, pbr.champagneLimestone)
    atlas.stamp(`cafe-${c.id}`, cu, h - 0.12, barV + 0.125, 0, { w: 3.6, h: 0.18 })
  } else if (c.zone === 'bicerin') {
    // 4F Al Bicerin (4f_hankyu_bicerin_facade_01.jpg): walnut espresso backbar, cream wainscot & pastry vitrine
    const wallU = c.u0 + 0.34
    const wallH = h - 0.022
    main.block(wallU, 0.018 + wallH / 2, cv, 0.36, wallH, ed, 0xffffff, pbr.walnut)
    atlas.stamp('bicerin-poster', wallU + 0.2, 1.32, cv, halfPi, { w: 1.5, h: 1.48 })
    // Front cream-and-walnut counter bar (east half of counter collider)
    const barU = c.u1 - 0.64
    main.block(barU, 0.11, cv, 0.88, 0.18, ed - 0.1, 0xffffff, pbr.walnut)
    main.block(barU, 0.56, cv, 0.84, 0.7, ed - 0.14, 0xf4eee0, pbr.champagneLimestone)
    main.block(barU, 0.95, cv, 0.9, 0.07, ed - 0.06, 0xffffff, pbr.walnut)
    // Illuminated glass pastry vitrine & brass espresso machine
    detail.block(barU, 1.19, cv - 2.1, 0.58, 0.4, 2.4, 0xffffff, pbr.clearGlass)
    detail.block(barU, 1.05, cv - 2.1, 0.44, 0.12, 2.1, 0xf2dfc0, solid)
    detail.block(barU, 1.22, cv + 2.1, 0.52, 0.44, 0.95, 0xffffff, pbr.brushedBronze)
    // Header fascia on top of backbar
    main.block(barU, h - 0.13, cv, 0.22, 0.24, ed, 0x1c1816, pbr.darkCharcoalFrame)
    atlas.stamp(`cafe-${c.id}`, barU + 0.125, h - 0.13, cv, halfPi, { w: 3.4, h: 0.19 })
  } else {
    // 5F BVLGARI OSAKA CAFE (5f_hankyu_luxury_bvlgari_facade_01.jpg & 02.jpg):
    // Fluted walnut salon back wall + monochrome Italian cinema portrait triptych + matte-black chocolate bar
    // + warm amber glass chocolate vitrine!
    const wallU = c.u0 + 0.34
    const wallH = h - 0.022
    main.block(wallU, 0.018 + wallH / 2, cv, 0.36, wallH, ed, 0xf2dcc2, pbr.walnut)
    // Vertical walnut fluting ribs
    for (let z = c.v0 + 0.35; z <= c.v1 - 0.35; z += 0.36) {
      detail.block(wallU + 0.19, h / 2, z, 0.03, h - 0.18, 0.08, 0x5c3c24, pbr.walnut)
    }
    atlas.stamp('bvlgari-cinema', wallU + 0.22, 1.92, cv, halfPi, { w: Math.min(4.6, ed - 0.6), h: 0.96 })
    // Matte-black espresso & Il Cioccolato bar counter
    const barU = c.u1 - 0.64
    main.block(barU, 0.49, cv, 0.86, 0.94, ed - 0.12, 0x1a1918, pbr.darkCharcoalFrame)
    main.block(barU, 0.99, cv, 0.9, 0.055, ed - 0.08, 0x262422, pbr.darkCharcoalFrame)
    // Warm amber illuminated chocolate display vitrine
    detail.block(barU, 1.2, cv - 0.85, 0.56, 0.36, 1.85, 0xffd284, pbr.clearGlass)
    detail.block(barU, 1.07, cv - 0.85, 0.44, 0.08, 1.65, 0x482c1c, pbr.walnut)
    detail.block(barU, 1.36, cv - 0.85, 0.42, 0.02, 1.6, 0xffd890, glow)
    // Brass espresso machine & warm backlit alcove strip
    detail.block(barU, 1.22, cv + 1.35, 0.5, 0.42, 0.9, 0xffffff, pbr.brushedBronze)
    detail.block(wallU + 0.2, 1.18, cv, 0.025, 0.03, ed - 0.4, 0xffd996, glow)
  }
}

function buildCafePortals(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  y: HankyuMidLowFloorY,
) {
  const piers = hankyuMidLowPortalPiers.filter((p) => p.y === y)
  for (const p of piers) {
    // Strictly inset >= 0.06 m inside p.size collision box & stopping cleanly below overhead lintel beam!
    const eff = p.size - 0.12
    if (p.zone === 'bicerin') {
      // 4F Al Bicerin warm oak timber portal piers terminating cleanly at y = 2.255 beneath espresso lintel (2.265..2.405)
      const pierTop = 2.255
      main.block(p.u, 0.14, p.v, eff, 0.28, eff, 0xffffff, pbr.walnut)
      main.block(p.u, 0.284 + (pierTop - 0.404) / 2, p.v, eff - 0.04, pierTop - 0.404, eff - 0.04, 0xf6e6ce, pbr.warmOak)
      main.block(p.u, pierTop - 0.058, p.v, eff, 0.11, eff, 0x1c1816, pbr.darkCharcoalFrame)
    } else {
      // 5F BVLGARI OSAKA CAFE honed Roman travertine cylindrical columns stopping cleanly at y = 2.550 under black marble lintel!
      const pierTop = 2.55
      main.block(p.u, 0.08, p.v, eff, 0.16, eff, 0xffffff, pbr.brushedBronze, 0, 0, 0, cyl18)
      main.block(p.u, 0.164 + (pierTop - 0.304) / 2, p.v, eff - 0.02, pierTop - 0.304, eff - 0.02, 0xf0e6d6, pbr.travertine, 0, 0, 0, cyl18)
      main.block(p.u, pierTop - 0.068, p.v, eff, 0.13, eff, 0xffffff, pbr.brushedBronze, 0, 0, 0, cyl18)
    }
  }

  // Overhead portal header beams strictly ABOVE localY = 2.25!
  if (y === 15) {
    // 4F Al Bicerin dark espresso cornice + white-on-black AL BICERIN fascia strictly at localY = 2.265..2.405!
    const pu = -44.2
    const pv = (44.2 + 52.6) / 2
    const span = 52.6 - 44.2 + 0.6
    main.block(pu, 2.335, pv, 0.42, 0.14, span, 0x1c1816, pbr.darkCharcoalFrame)
    atlas.stamp('bicerin-portal-header', pu + 0.22, 2.335, pv, halfPi, { w: 2.1, h: 0.13 })
    detail.block(pu, 2.258, pv, 0.04, 0.012, span - 0.8, 0xffe6b8, glow)
  } else if (y === 18) {
    // 5F BVLGARI OSAKA CAFE monumental black-and-gold marble lintel beam (localY = 2.59..3.25)
    // + honed travertine side plaque with champagne-gold BVLGARI CAFE letters!
    const pu = -43.2
    const pv = (48.3 + 53.9) / 2
    const span = 53.9 - 48.3 + 0.72
    main.block(pu, 2.92, pv, 0.56, 0.65, span, 0x181716, pbr.darkCharcoalFrame)
    main.block(pu, 2.575, pv, 0.6, 0.032, span + 0.04, 0xffffff, pbr.brushedBronze)
    main.block(pu, 3.268, pv, 0.6, 0.032, span + 0.04, 0xffffff, pbr.brushedBronze)
    detail.block(pu, 2.55, pv, 0.04, 0.014, span - 0.9, 0xffe0a4, glow)
    atlas.stamp('cafe-5f-bvlgari-counter', pu + 0.292, 2.92, pv, halfPi, { w: 4.0, h: 0.38 })
    // Travertine brand wall plaque mounted cleanly on South face of 5f-bvlgari-boutique (strictly inset 0.062 m inside v1=46.5!)
    atlas.stamp('bvlgari-wall-plaque', -48.5, 1.72, 46.5 - 0.062, 0, { w: 2.2, h: 1.48 })
  }
}

function buildCafeTableAndChairs(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  t: HankyuCafeTableSpec,
) {
  // Layout collision box is 1.96 x 0.96 (along axis). Visual table (0.76x0.76) + chairs (outer face +-0.86)
  // stay strictly >= 0.10 m INSIDE the layout collision box!
  const isU = t.axis === 'u'
  const topCol =
    t.zone === 'marni' ? 0xf8f3ea : t.zone === 'bicerin' ? 0x1f4f38 : 0xf7f5f0
  const topMat =
    t.zone === 'bicerin' ? solid : pbr.champagneLimestone
  const baseMat =
    t.zone === 'marni' ? pbr.brushedBronze : pbr.darkCharcoalFrame

  // Table pedestal + tabletop
  main.block(t.u, 0.025, t.v, 0.44, 0.05, 0.44, 0xffffff, baseMat, 0, 0, 0, cyl12)
  main.block(t.u, 0.37, t.v, 0.07, 0.64, 0.07, 0xffffff, baseMat, 0, 0, 0, cyl12)
  main.block(t.u, 0.72, t.v, 0.76, 0.055, 0.76, topCol, topMat, 0, 0, 0, t.zone === 'marni' ? cyl18 : undefined)
  // Ceramic cup & warm mini tabletop accent
  detail.block(t.u - 0.16, 0.79, t.v + 0.08, 0.09, 0.08, 0.09, 0xfaf7f0, solid, 0, 0, 0, cyl12)
  detail.block(t.u + 0.16, 0.79, t.v - 0.08, 0.09, 0.08, 0.09, 0xfaf7f0, solid, 0, 0, 0, cyl12)
  detail.block(t.u, 0.84, t.v, 0.08, 0.18, 0.08, t.zone === 'marni' ? 0xd8523c : 0xffe4aa, t.zone === 'bvlgari' ? glow : solid, 0, 0, 0, cyl12)

  // Pair of opposing chairs at +-0.62 along table axis (backrest outer edge at +-0.86 -> 0.12 m inset!)
  const chairMat =
    t.zone === 'marni' ? pbr.warmOak : t.zone === 'bicerin' ? pbr.warmOak : pbr.darkCharcoalFrame
  const cushionCol =
    t.zone === 'marni' ? 0xd85c42 : t.zone === 'bicerin' ? 0x24563c : 0x1c1c1e
  for (const s of [-1, 1] as const) {
    const cu = isU ? t.u + s * 0.62 : t.u
    const cv = isU ? t.v : t.v + s * 0.62
    const bu = isU ? t.u + s * 0.82 : t.u
    const bv = isU ? t.v : t.v + s * 0.82
    // Seat frame + cushion (seated cleanly at y = 0.018 above floor inlay -> zero coplanar!)
    main.block(cu, 0.221, cv, 0.36, 0.406, 0.36, 0xffffff, pbr.darkCharcoalFrame)
    main.block(cu, 0.455, cv, 0.42, 0.056, 0.42, cushionCol, chairMat)
    // Backrest strictly within +-0.86 m
    main.block(bu, 0.68, bv, isU ? 0.06 : 0.42, 0.42, isU ? 0.42 : 0.06, cushionCol, chairMat)
  }
}

function buildLoungeBench(main: Batch, detail: Batch, pbr: OscRetailPbrPalette, b: HankyuLoungeBenchSpec) {
  // Collision box is b.w x b.d (2.20 x 0.96). Visual bench stays 2.04 x 0.82 (>= 0.07 m inset!)
  const ew = b.w - 0.16
  const ed = b.d - 0.14
  if (b.style === 'shoePouf') {
    // 4F Shoes Gallery plush taupe-velvet fitting pouf + brushed-bronze recessed plinth
    main.block(b.u, 0.08, b.v, ew - 0.08, 0.16, ed - 0.08, 0xffffff, pbr.brushedBronze)
    main.block(b.u, 0.31, b.v, ew, 0.3, ed, 0xd8cec2, pbr.champagneLimestone)
    detail.block(b.u, 0.475, b.v, ew - 0.08, 0.03, ed - 0.08, 0xcabfae, solid)
  } else {
    // 5F HANKYU LUXURY travertine & walnut sculptural gallery bench
    main.block(b.u - ew * 0.34, 0.18, b.v, 0.28, 0.36, ed - 0.06, 0xeee4d4, pbr.travertine)
    main.block(b.u + ew * 0.34, 0.18, b.v, 0.28, 0.36, ed - 0.06, 0xeee4d4, pbr.travertine)
    main.block(b.u, 0.41, b.v, ew, 0.1, ed, 0xffffff, pbr.walnut)
    detail.block(b.u, 0.475, b.v, ew - 0.14, 0.04, ed - 0.14, 0x26221e, pbr.darkCharcoalFrame)
  }
  contact(main, b.u, 0.012, b.v, ew + 0.3, ed + 0.3)
}

function buildGuideMonolith(
  main: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  gm: HankyuGuideMonolithSpec,
) {
  // Collision box is gm.w x gm.d (0.44 x 1.12 or 1.12 x 0.44). Visual body inset >= 0.06 m!
  const ew = gm.w - 0.12
  const ed = gm.d - 0.12
  const h = gm.height
  const isEW = gm.face === 'E' || gm.face === 'W'
  main.block(gm.u, 0.08, gm.v, ew, 0.16, ed, 0xffffff, pbr.brushedBronze)
  main.block(gm.u, 0.164 + (h - 0.244) / 2, gm.v, ew - 0.02, h - 0.244, ed - 0.02, 0x2a1f36, pbr.darkCharcoalFrame)
  main.block(gm.u, h - 0.04, gm.v, ew, 0.07, ed, 0xffffff, pbr.brushedBronze)

  const panelW = Math.min(0.88, (isEW ? ed : ew) - 0.08)
  const panelH = 1.24
  const panelY = 1.28
  const off = (isEW ? ew : ed) / 2 + 0.008
  const panelId = `guide-${gm.y}`
  if (isEW) {
    atlas.stamp(panelId, gm.u + off, panelY, gm.v, halfPi, { w: panelW, h: panelH })
    atlas.stamp(panelId, gm.u - off, panelY, gm.v, -halfPi, { w: panelW, h: panelH })
  } else {
    atlas.stamp(panelId, gm.u, panelY, gm.v + off, 0, { w: panelW, h: panelH })
    atlas.stamp(panelId, gm.u, panelY, gm.v - off, pi, { w: panelW, h: panelH })
  }
}

// ============================================================================
// 7. Public Entrypoint: 1 Shared OscSignAtlas + 3 Visibility-Guarded Floors
// ============================================================================

export function hankyuMidLowArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const updaters: ((p: Pos) => void)[] = []

  // ONE single shared OscSignAtlas for all of 3F, 4F & 5F (1 texture, 1 draw call per visible floor!)
  const atlas = new OscSignAtlas({
    name: 'Hankyu 3F-5F MidLow Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 118,
    maxPanelW: 540,
    maxPanelH: 220,
    minPanelSide: 44,
    gutter: 6,
    lit: true,
    theme: 'hankyuDept',
  })

  // Register all 65 shop fascias using exact shopFasciaDims(s) (0% aspect distortion!)
  for (const s of hankyuMidLowShops) {
    const fDim = shopFasciaDims(s)
    atlas.addPanel(
      `shop-${s.id}`,
      fDim.w,
      fDim.h,
      (c, cw, ch) =>
        drawOscFascia(c, cw, ch, {
          title: s.en,
          sub: s.jp,
          bg: s.bg,
          fg: s.fg,
          subColor: s.subColor,
          accent: s.accent,
        }),
      { texts: [s.en, s.jp, s.sub] },
    )
  }

  // Register 3 signature cafe fascias + 4F Al Bicerin slim portal header + 4 custom signature cafe artwork murals
  for (const cf of hankyuMidLowCafeCounters) {
    const isTall = cf.y === 18
    atlas.addPanel(
      `cafe-${cf.id}`,
      isTall ? 4.0 : 3.4,
      isTall ? 0.38 : 0.19,
      (c, cw, ch) =>
        drawOscFascia(c, cw, ch, {
          title: cf.title,
          sub: cf.jp,
          bg: cf.bg,
          fg: cf.fg,
          subColor: cf.accent,
          accent: cf.accent,
        }),
      { texts: [cf.title, cf.jp, cf.sub] },
    )
  }
  atlas
    .addPanel(
      'bicerin-portal-header',
      2.1,
      0.13,
      (c, cw, ch) =>
        drawOscFascia(c, cw, ch, {
          title: 'AL BICERIN   TORINO 1763',
          bg: '#1c1816',
          fg: '#f6eedc',
          accent: '#c8a468',
        }),
      { texts: ['AL BICERIN', 'TORINO 1763'] },
    )
    .addPanel('marni-floral-mural', 6.0, 1.32, drawMarniFloralMural, {
      texts: ['MARNI FLOWER CAFE', 'MILANO · HANKYU UMEDA 3F'],
    })
    .addPanel('bicerin-poster', 1.5, 1.48, drawBicerinPoster, {
      texts: ['CAFFE AL BICERIN', 'DAL 1763 · TORINO'],
    })
    .addPanel('bvlgari-wall-plaque', 2.2, 1.48, drawBvlgariWallPlaque, {
      texts: ['BVLGARI', 'CAFE', 'OSAKA · HANKYU UMEDA 5F'],
    })
    .addPanel('bvlgari-cinema', 4.6, 0.96, drawBvlgariCinemaFrames, {
      texts: ['BVLGARI OSAKA CAFE'],
    })

  // Register 3 floor directory guides + escalator directional bands
  for (const y of HANKYU_MIDLOW_FLOORS) {
    const fm = FLOOR_META[y]
    atlas.addPanel(
      `guide-${y}`,
      0.88,
      1.24,
      (c, cw, ch) => drawHankyuDirectory(c, cw, ch, fm.code, fm.jp, fm.en, fm.items),
      { texts: ['HANKYU UMEDA', fm.code, fm.jp] },
    )

    const lowCeil = HANKYU_MIDLOW_CEIL_BY_Y[y].localCeilY < 2.8
    const escW = lowCeil ? 1.68 : 2.5
    const escH = lowCeil ? 0.14 : 0.34
    for (const r of ALL_RELEVANT_RAMPS) {
      if (r.fromY === y) {
        const dst = DEST_LABELS[r.toY]
        if (dst) {
          atlas.addPanel(
            `esc-${r.id}-up`,
            escW,
            escH,
            (c, cw, ch) => drawHankyuEscBand(c, cw, ch, dst.code, dst.jp, dst.en, 'up', y === 18, lowCeil),
            { texts: [dst.code, dst.jp, dst.en] },
          )
        }
      }
      if (r.toY === y) {
        const dst = DEST_LABELS[r.fromY]
        if (dst) {
          atlas.addPanel(
            `esc-${r.id}-down`,
            escW,
            escH,
            (c, cw, ch) => drawHankyuEscBand(c, cw, ch, dst.code, dst.jp, dst.en, 'down', y === 18, lowCeil),
            { texts: [dst.code, dst.jp, dst.en] },
          )
        }
      }
    }
  }

  // Build 3 independent per-floor T.Group pairs in hankyuSite local frame
  for (const y of HANKYU_MIDLOW_FLOORS) {
    const tag = FLOOR_META[y].code
    const mainGroup = new T.Group()
    mainGroup.name = `Hankyu ${tag} Interior`
    mainGroup.position.set(hankyuSite.x, y, hankyuSite.z)
    mainGroup.rotation.y = hankyuSite.yaw

    const detailGroup = new T.Group()
    detailGroup.name = `Hankyu ${tag} Details`
    detailGroup.position.set(hankyuSite.x, y, hankyuSite.z)
    detailGroup.rotation.y = hankyuSite.yaw

    scene.add(mainGroup, detailGroup)

    const main = new Batch(mainGroup)
    const detail = new Batch(detailGroup)

    buildShellAndCeilings(mainGroup, main, detail, pbr, atlas, y)
    buildColumns(main, detail, pbr, y)

    for (const s of hankyuMidLowShops) {
      if (s.y === y) buildShop(main, detail, atlas, pbr, s)
    }
    for (const cf of hankyuMidLowCafeCounters) {
      if (cf.y === y) buildCafeCounter(main, detail, atlas, pbr, cf)
    }
    buildCafePortals(main, detail, atlas, pbr, y)
    for (const tbl of hankyuMidLowCafeTables) {
      if (tbl.y === y) buildCafeTableAndChairs(main, detail, pbr, tbl)
    }
    for (const bn of hankyuMidLowBenches) {
      if (bn.y === y) buildLoungeBench(main, detail, pbr, bn)
    }
    for (const gm of hankyuMidLowGuides) {
      if (gm.y === y) buildGuideMonolith(main, atlas, pbr, gm)
    }

    main.finish(125)
    detail.finish(76)
    // Emit this floor's stamped panels into mainGroup (reusing the SAME 1 shared OscSignAtlas texture!)
    atlas.flush(mainGroup, 125)

    updaters.push(
      oscFloorVisibility({
        floorY: y,
        x0: 184,
        x1: 294,
        z0: 32,
        z1: 180,
        pad: 68,
        dy: y === 12 ? 6.4 : 4.5,
        detailPad: 48,
        detailDy: 3.6,
      }).attach(mainGroup, detailGroup),
    )
  }

  void orb10
  void cone12

  return (p: Pos) => {
    for (const update of updaters) update(p)
  }
}
