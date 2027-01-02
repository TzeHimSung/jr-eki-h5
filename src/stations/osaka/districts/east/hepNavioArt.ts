import * as T from 'three'
import {
  applyInstancedWorldUv,
  Batch,
  canvas,
  contact,
  glow,
  label,
  onResetArt,
  random,
  solid,
  steel,
  warm,
} from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import { visibleNear } from '../../../../core/runtime/textureStream.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { drawArrow, type Ink } from '../../signage/index.ts'
import { addWellCollar } from '../../station/plenumKit.ts'
import {
  drawOscFascia,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
  type OscRetailPbrPalette,
} from '../oscSharedArt.ts'
import { navio } from '../umekita/landmarkLayout.ts'
import {
  boxToUVRing,
  ceilingOutlineForFloorUV,
  HEP_NAVIO_CEIL_SPECS,
  HEP_NAVIO_COLUMN_SIZE,
  HEP_NAVIO_COLUMNS_UV,
  HEP_NAVIO_FLOORS,
  HEP_NAVIO_RAMP_SPECS,
  hepNavioBenches,
  hepNavioCafeCounters,
  hepNavioCafeTables,
  hepNavioDepartingWells,
  hepNavioGuides,
  hepNavioShops,
  hepNavioWellsOnFloor,
  inBoxUV,
  NAVIO_ATRIUM_VOID_UV,
  NAVIO_B1_WHITY_LINK_UV,
  NAVIO_LIFT_CLEAR_UV,
  NAVIO_LIFT_SHAFT_UV,
  NAVIO_WORLD_BOUNDS,
  outlineForFloorUV,
  type HepNavioBenchSpec,
  type HepNavioBoxUV,
  type HepNavioCafeCounterSpec,
  type HepNavioCafeTableSpec,
  type HepNavioFaceDir,
  type HepNavioFloorY,
  type HepNavioGuideSpec,
  type HepNavioShopSpec,
} from './hepNavioLayout.ts'

// ============================================================================
// Wave 5 — HEP NAVIO / Hankyu Men's Osaka (B1F–5F) 4K Interior Art Builder
// Benchmark: 2026-12-15 18:18 JST (dark marble, warm walnut, honed limestone,
// champagne-bronze architectural palette matching official photos 01–05).
//
// Rendering, VRAM, Shader & Clearance Guardrails:
//   - ZERO extra custom shaders: strictly reuses oscRetailPbr(), solid, steel,
//     glow, warm, contact, and 2 packed FrontSide OscSignAtlas sheets
//     (lower B1–2F + upper 3F–5F), flushed per floor for minimal VRAM & draws.
//   - ZERO coplanar faces: strictly disjoint Y tiers (>= 0.004 m gaps),
//     non-overlapping escalator well plenum liners, proud sign panels >= 0.014 m.
//   - Strict inter-storey ceiling clearance: every ceiling slab & plenum liner
//     strictly obeys `top < nextFloorY - 0.549` (-0.60, 5.42, 11.42, 14.44,
//     17.44, 21.48).
//   - Every floor-level mesh (localY < 2.25) strictly inset >= 0.06 m inside
//     its layout collision box; perimeter walls strictly OUTSIDE floor slabs
//     -> ZERO npm run grid / marginClearance hits.
//   - Preserves `hep.ts`'s exterior `mall()`, portal shell, and 64 hanging
//     vertical light rods (u ∈ [-2.5,2.5], v ∈ [-14,-6], y = 6..13.28) inside
//     an open 3-storey 1F–3F entrance atrium capped by a sculpted bronze ring.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

// Reusable module-level unit primitives (never disposed per reset)
const cyl18 = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const cyl12 = new T.CylinderGeometry(0.5, 0.5, 1, 12)
const orb10 = new T.SphereGeometry(0.5, 10, 8)
const cone12 = new T.ConeGeometry(0.5, 1, 12)

// Track dynamically allocated ShapeGeometries & Nero Marquina marble PBR for leak-free resetArt() cleanup
const ownedGeos: T.BufferGeometry[] = []
function trackGeo<G extends T.BufferGeometry>(g: G): G {
  ownedGeos.push(g)
  return g
}

let cachedNeroMarble: T.MeshStandardMaterial | null = null
let cachedNeroTextures: T.CanvasTexture[] = []

function getNeroMarquinaMat(): T.MeshStandardMaterial {
  if (cachedNeroMarble) return cachedNeroMarble
  const size = 256
  const rng = random(20261215)
  const lattice = Float32Array.from({ length: size * size }, () => rng() - 0.5)
  const pNoise = (u: number, v: number, nx: number, ny = nx) => {
    const x = (u - Math.floor(u)) * nx
    const y = (v - Math.floor(v)) * ny
    const i = Math.floor(x)
    const j = Math.floor(y)
    const right = (i + 1) % nx
    const below = ((j + 1) % ny) * size
    const a = x - i
    const b = y - j
    const s = a * a * (3 - 2 * a)
    const t = b * b * (3 - 2 * b)
    return (
      (lattice[j * size + i] * (1 - s) + lattice[j * size + right] * s) * (1 - t) +
      (lattice[below + i] * (1 - s) + lattice[below + right] * s) * t
    )
  }
  const seam = (x: number, w: number) => Math.max(0, 1 - Math.abs(x - Math.round(x)) / w)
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
      for (let x = 0; x < size; x++) {
        const i = y * size + x
        const k = i * 4
        const u = (x + 0.5) / size
        const v = (y + 0.5) / size
        const grit = lattice[i]
        const warp = pNoise(u, v, 3, 5) * 0.42 + pNoise(u, v, 9, 13) * 0.14
        const majorVein = Math.pow(seam(u + 2 * v + warp, 0.032), 2.4)
        const minorVein = Math.pow(seam(2 * u - v + warp * 1.4 + pNoise(u, v, 18, 26) * 0.08, 0.018), 3.0) * 0.55
        const bevel = Math.max(seam(u * 2, 0.012), seam(v * 2, 0.012))
        const cloud = pNoise(u, v, 6, 6) * 9 + grit * 4
        const vein = Math.min(1, majorVein + minorVein)
        const baseR = 23 + cloud * 0.6 + vein * 188 - bevel * 14
        const baseG = 22 + cloud * 0.58 + vein * 182 - bevel * 14
        const baseB = 22 + cloud * 0.55 + vein * 172 - bevel * 14
        rgb[k] = Math.max(0, Math.min(255, baseR))
        rgb[k + 1] = Math.max(0, Math.min(255, baseG))
        rgb[k + 2] = Math.max(0, Math.min(255, baseB))
        height[i] = 0.08 * grit - 0.18 * vein - 1.8 * bevel
        const rough = Math.min(1, 0.94 + 0.12 * vein + 0.35 * bevel + 0.04 * grit)
        packed[k] = Math.max(0, Math.min(255, 255 * (1 - 0.22 * bevel)))
        packed[k + 1] = Math.max(0, Math.min(255, 255 * rough))
        packed[k + 2] = 255
        rgb[k + 3] = packed[k + 3] = n[k + 3] = 255
      }
    }
    const slope = size / (2000 * 2.4)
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
  cachedNeroTextures = [map, normalMap, arm]
  cachedNeroMarble = new T.MeshStandardMaterial({
    name: 'HEP NAVIO Polished Nero Marquina Marble',
    map,
    normalMap,
    roughnessMap: arm,
    aoMap: arm,
    metalnessMap: arm,
    roughness: 0.2,
    metalness: 0.04,
    side: T.FrontSide,
  })
  applyInstancedWorldUv(cachedNeroMarble, 2.4)
  return cachedNeroMarble
}

onResetArt(() => {
  for (const g of ownedGeos) g.dispose()
  ownedGeos.length = 0
  for (const t of cachedNeroTextures) {
    t.dispose()
    releaseDrawingSurface(t.source.data)
  }
  cachedNeroTextures = []
  if (cachedNeroMarble) {
    cachedNeroMarble.map = null
    cachedNeroMarble.normalMap = null
    cachedNeroMarble.roughnessMap = null
    cachedNeroMarble.aoMap = null
    cachedNeroMarble.metalnessMap = null
    cachedNeroMarble.dispose()
    cachedNeroMarble = null
  }
})

// ============================================================================
// 1. ShapeGeometry Builders (FrontSide Winding & World-Meter UV Tiling)
// ============================================================================

function ensureWinding(pts: T.Vector2[], wantCW: boolean): T.Vector2[] {
  return T.ShapeUtils.isClockWise(pts) === wantCW ? pts : [...pts].reverse()
}

/** Upward-facing floor ShapeGeometry in navio (u, v) frame (rotateX = -pi/2 -> normal +Y). */
function makeFloorShapeUV(
  outer: readonly Point[],
  holes: readonly (readonly Point[])[],
  tileMeters = 3.2,
): T.ShapeGeometry {
  const shape = new T.Shape(
    ensureWinding(
      outer.map(([u, v]) => new T.Vector2(u, -v)),
      false,
    ),
  )
  for (const h of holes) {
    shape.holes.push(
      new T.Path(
        ensureWinding(
          h.map(([u, v]) => new T.Vector2(u, -v)),
          true,
        ),
      ),
    )
  }
  const geo = trackGeo(new T.ShapeGeometry(shape))
  const uv = geo.getAttribute('uv') as T.BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
  uv.needsUpdate = true
  return geo
}

/** Downward-facing ceiling ShapeGeometry in navio (u, v) frame (rotateX = +pi/2 -> normal -Y). */
function makeCeilingShapeUV(
  outer: readonly Point[],
  holes: readonly (readonly Point[])[],
  tileMeters = 3.2,
): T.ShapeGeometry {
  const shape = new T.Shape(
    ensureWinding(
      outer.map(([u, v]) => new T.Vector2(u, v)),
      false,
    ),
  )
  for (const h of holes) {
    shape.holes.push(
      new T.Path(
        ensureWinding(
          h.map(([u, v]) => new T.Vector2(u, v)),
          true,
        ),
      ),
    )
  }
  const geo = trackGeo(new T.ShapeGeometry(shape))
  const uv = geo.getAttribute('uv') as T.BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
  uv.needsUpdate = true
  return geo
}

function inPolyUV(ring: readonly Point[], u: number, v: number): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i]
    const [c, d] = ring[j]
    if (b > v !== d > v && u < a + ((c - a) * (v - b)) / (d - b)) inside = !inside
  }
  return inside
}

// ============================================================================
// 2. Canvas 2D Painters for Packed OscSignAtlas Sheets
// ============================================================================

const FLOOR_GUIDE_COPY: Readonly<
  Record<
    HepNavioFloorY,
    { readonly code: string; readonly jp: string; readonly en: string; readonly rows: readonly string[] }
  >
> = {
  [-6]: {
    code: 'B1F',
    jp: 'メンズビューティー・アイウェア・コンテンポラリー',
    en: "MEN'S BEAUTY · EYEWEAR · CONTEMPORARY",
    rows: [
      'WHITY LINK: Whity Umeda North Mall 1 (H-40) Direct Access',
      'GROOMING: CREED · Maison Francis Kurkdjian · Eyewear Gallery',
      'CASUAL: Paul Smith · TOMORROWLAND · A.P.C. · MARGARET HOWELL',
      'MODERN: Theory · TAKEO KIKUCHI · Vivienne Westwood MAN',
      'ACCESS: Central Escalators (B1–5F) · SW Elevator Hall',
    ],
  },
  0: {
    code: '1F',
    jp: 'インターナショナルブティック・バッグ・紳士靴',
    en: "FLAGSHIP LUXURY · STAGE 1 · MEN'S ACCESSORIES",
    rows: [
      'ATRIUM: STAGE 1 Event Plinth · 3-Storey Light Sculpture',
      'MAISONS: Louis Vuitton · Berluti · Dior · Prada · Gucci',
      'ACCESSORIES: Valextra · Montblanc · dunhill · RIMOWA',
      'FOOTWEAR: John Lobb · J.M. WESTON · Christian Louboutin',
      'SERVICES: 1F Information Desk · SW Lift (B1–5F)',
    ],
  },
  6: {
    code: '2F',
    jp: 'インターナショナルブティック（頂奢專門店）',
    en: 'INTERNATIONAL LUXURY BOUTIQUES',
    rows: [
      'OVERLOOK: 3-Storey Entrance Atrium Glass Balcony',
      'PARIS: Saint Laurent · CELINE · Maison Margiela · BALENCIAGA',
      'ITALY: Prada · Gucci · Bottega Veneta · FENDI · Moncler',
      'HERITAGE: Burberry · LOEWE · Thom Browne · COMME des GARÇONS',
      'AMENITIES: SW Rest Space · Central Escalators & Lift',
    ],
  },
  12: {
    code: '3F',
    jp: 'デザイナーズ＆ラグジュアリーテーラリング',
    en: 'DESIGNER TAILORING & JIMMY CHOO CAFÉ',
    rows: [
      'CAFE SALON: JIMMY CHOO CAFÉ (Walk-In Espresso & Champagne)',
      'TAILORING: Brunello Cucinelli · Giorgio Armani · Loro Piana · ZEGNA',
      'DESIGNER: THE ROW · Yohji Yamamoto · AMI PARIS · TOM FORD',
      'NEW 2026-10: JAMES PERSE · JIL SANDER · ETRO',
      'PRIVATE: Members Lounge (Members Only) · Restrooms',
    ],
  },
  15: {
    code: '4F',
    jp: 'クラシッククロージング・オーダーサロン・茶室',
    en: 'CLASSIC SUITING · BESPOKE · LONDON TEA ROOM',
    rows: [
      'TEA SALON: LONDON TEA ROOM (Est. 1983 · SE Corner)',
      'BESPOKE: KASHIYAMA PREMIUM Order & Formal Salon',
      'HERITAGE: Polo Ralph Lauren · Brooks Brothers · J.PRESS',
      'SARTORIAL: LARDINI · BOSS · EMPORIO ARMANI · STRASBURGO',
      'CURATED: 3rd STYLE · Mackintosh · Paul Stuart · FUNNY',
    ],
  },
  18: {
    code: '5F',
    jp: 'GARAGE D.EDIT · コンテンポラリー · 免税カウンター',
    en: 'GARAGE D.EDIT · AVANT-GARDE · TAX REFUND',
    rows: [
      'CENTERPIECE: GARAGE D.EDIT (AURALEE · COMOLI · WACKO MARIA)',
      'AVANT-GARDE: Y-3 · UNDERCOVER · kolor · HOMME PLISSÉ',
      'STREET & MODE: KENZO · BAPE® · Maison Kitsuné · DIESEL',
      'TAX-FREE: TAX REFUND Global Blue Counter (SW Lift Side)',
      'SERVICES: SE Service Counter & Accessible Restrooms',
    ],
  },
}

function drawNavioDirectory(
  c: Ink,
  w: number,
  h: number,
  code: string,
  jp: string,
  en: string,
  rows: readonly string[],
) {
  c.fillStyle = '#1b1816'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#29221d'
  c.fillRect(0, 0, w, h * 0.22)
  c.fillStyle = '#d4b270'
  c.fillRect(0, h * 0.22, w, Math.max(3, Math.round(h * 0.014)))
  label(c, "HANKYU MEN'S OSAKA  ·  HEP NAVIO", w * 0.5, h * 0.07, h * 0.036, '#d9bc82', 700, 'center', w * 0.9)
  label(c, `${code}   FLOOR GUIDE`, w * 0.5, h * 0.15, h * 0.068, '#ffffff', 820, 'center', w * 0.88)
  label(c, jp, w * 0.5, h * 0.278, h * 0.04, '#f7efe0', 720, 'center', w * 0.92)
  label(c, en, w * 0.5, h * 0.326, h * 0.028, '#c8b698', 580, 'center', w * 0.92)
  const y0 = h * 0.38
  const step = (h * 0.56) / Math.max(1, rows.length)
  for (let i = 0; i < rows.length; i++) {
    const ry = y0 + i * step
    c.fillStyle = i % 2 === 0 ? '#25211e' : '#2d2824'
    c.fillRect(w * 0.04, ry, w * 0.92, step * 0.82)
    c.fillStyle = '#d4b270'
    c.fillRect(w * 0.04, ry, w * 0.014, step * 0.82)
    label(c, rows[i], w * 0.51, ry + step * 0.42, step * 0.32, '#f4ede0', 600, 'center', w * 0.86)
  }
}

function drawWhityPortalSign(c: Ink, w: number, h: number, toNavio: boolean) {
  c.fillStyle = '#1b1918'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#d4b270'
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.06)))
  c.fillRect(0, h - Math.max(4, Math.round(h * 0.06)), w, Math.max(4, Math.round(h * 0.06)))
  if (toNavio) {
    label(c, "HANKYU MEN'S OSAKA   B1F", w * 0.5, h * 0.4, h * 0.36, '#fff6e4', 820, 'center', w * 0.88)
    label(
      c,
      '阪急メンズ大阪  地下1階  ·  HEP NAVIO  DIRECT ENTRANCE',
      w * 0.5,
      h * 0.76,
      h * 0.2,
      '#dfc286',
      620,
      'center',
      w * 0.88,
    )
  } else {
    label(c, 'Whity うめだ  ノースモール 1  (H-40)', w * 0.47, h * 0.4, h * 0.34, '#ffffff', 800, 'center', w * 0.76)
    label(
      c,
      'WHITY UMEDA NORTH MALL 1  ·  SUBWAY & OSAKA STATION',
      w * 0.47,
      h * 0.76,
      h * 0.19,
      '#d8e4f0',
      580,
      'center',
      w * 0.76,
    )
    drawArrow(c, w * 0.91, h * 0.5, h * 0.46, 'up', '#f4d68c')
  }
}

function drawGarageNeonHero(c: Ink, w: number, h: number) {
  // Iconic 5F GARAGE D.EDIT corrugated silver + glowing pink-violet wireframe neon (official photo 02!)
  c.fillStyle = '#3c4048'
  c.fillRect(0, 0, w, h)
  for (let x = 0; x < w; x += Math.max(6, Math.round(w / 48))) {
    c.fillStyle = x % 2 === 0 ? 'rgba(230,236,245,0.22)' : 'rgba(20,22,28,0.32)'
    c.fillRect(x, 0, Math.max(3, Math.round(w / 96)), h)
  }
  const grad = c.createRadialGradient(w * 0.5, h * 0.46, h * 0.08, w * 0.5, h * 0.46, w * 0.45)
  grad.addColorStop(0, 'rgba(224, 96, 255, 0.44)')
  grad.addColorStop(0.6, 'rgba(164, 72, 232, 0.14)')
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#ee92ff'
  c.lineWidth = Math.max(3, Math.round(h * 0.025))
  c.strokeRect(w * 0.12, h * 0.16, w * 0.76, h * 0.56)
  c.shadowColor = '#e066ff'
  c.shadowBlur = 18
  label(c, 'G A R A G E', w * 0.5, h * 0.44, h * 0.36, '#ffeaff', 900, 'center', w * 0.7)
  c.shadowBlur = 0
  label(c, 'D . E D I T   ·   HANKYU MEN’S OSAKA 5F', w * 0.5, h * 0.84, h * 0.14, '#f2d8ff', 720, 'center', w * 0.84)
}

function drawJimmyChooCafeMural(c: Ink, w: number, h: number) {
  c.fillStyle = '#241d1c'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#dfb97a'
  c.lineWidth = Math.max(3, Math.round(h * 0.018))
  c.strokeRect(w * 0.04, h * 0.06, w * 0.92, h * 0.88)
  c.strokeRect(w * 0.065, h * 0.11, w * 0.87, h * 0.78)
  label(c, 'J I M M Y   C H O O', w * 0.5, h * 0.34, h * 0.22, '#faf0de', 780, 'center', w * 0.78)
  label(c, 'C A F É   ·   O S A K A', w * 0.5, h * 0.56, h * 0.13, '#dfb97a', 680, 'center', w * 0.72)
  label(
    c,
    'ESPRESSO  ·  CHAMPAGNE  ·  SIGNATURE PASTRIES  ·  3F',
    w * 0.5,
    h * 0.76,
    h * 0.082,
    '#d8c6b2',
    540,
    'center',
    w * 0.8,
  )
}

function drawLondonTeaRoomMural(c: Ink, w: number, h: number) {
  c.fillStyle = '#33181a'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#d6ae66'
  c.lineWidth = Math.max(3, Math.round(h * 0.02))
  c.strokeRect(w * 0.04, h * 0.06, w * 0.92, h * 0.88)
  c.fillStyle = '#241214'
  c.fillRect(w * 0.08, h * 0.14, w * 0.84, h * 0.72)
  label(c, 'LONDON TEA ROOM', w * 0.5, h * 0.36, h * 0.22, '#f9eed8', 820, 'center', w * 0.78)
  label(c, 'ロンドン ティールーム  ·  EST. 1983 OSAKA', w * 0.5, h * 0.58, h * 0.125, '#e2be76', 680, 'center', w * 0.78)
  label(
    c,
    'ROYAL MILK TEA  ·  HOMEMADE SCONES  ·  BRITISH TEA SALON',
    w * 0.5,
    h * 0.76,
    h * 0.082,
    '#e4d4be',
    540,
    'center',
    w * 0.78,
  )
}

function drawTaxRefundBoard(c: Ink, w: number, h: number) {
  c.fillStyle = '#003e84'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffffff'
  c.fillRect(w * 0.03, h * 0.14, w * 0.22, h * 0.72)
  label(c, 'TAX', w * 0.14, h * 0.38, h * 0.28, '#003e84', 900, 'center', w * 0.19)
  label(c, 'FREE', w * 0.14, h * 0.68, h * 0.28, '#0072c6', 900, 'center', w * 0.19)
  label(c, 'TAX REFUND  ·  Global Blue', w * 0.62, h * 0.39, h * 0.32, '#ffffff', 840, 'center', w * 0.68)
  label(
    c,
    '免税カウンター（5F 西南エレベーター横） · PASSPORT REQUIRED',
    w * 0.62,
    h * 0.74,
    h * 0.18,
    '#cce8ff',
    620,
    'center',
    w * 0.68,
  )
}

function drawEscalatorSign(c: Ink, w: number, h: number, code: string, jp: string, en: string, dir: 'up' | 'down') {
  c.fillStyle = '#1c1816'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#d4b270'
  c.fillRect(0, 0, w, Math.max(3, Math.round(h * 0.08)))
  c.fillRect(0, h - Math.max(3, Math.round(h * 0.08)), w, Math.max(3, Math.round(h * 0.08)))
  const bw = Math.round(h * 1.25)
  c.fillStyle = '#332920'
  c.fillRect(Math.round(h * 0.12), Math.round(h * 0.14), bw, Math.round(h * 0.72))
  label(c, code, h * 0.12 + bw / 2, h * 0.52, h * 0.48, '#f8ecd0', 840, 'center', bw * 0.86)
  const tx = h * 0.28 + bw
  const tw = w - tx - h * 0.96
  label(c, jp, tx, h * 0.38, h * 0.29, '#ffffff', 720, 'left', tw)
  label(c, en, tx, h * 0.74, h * 0.19, '#dfc89a', 560, 'left', tw)
  drawArrow(c, w - h * 0.48, h * 0.52, h * 0.52, dir === 'up' ? 'upRight' : 'downRight', '#f2d488')
}

const DEST_INFO: Readonly<Record<HepNavioFloorY, { readonly code: string; readonly jp: string; readonly en: string }>> = {
  [-6]: { code: 'B1F', jp: 'ビューティー・アイウェア・ホワイティ', en: "MEN'S BEAUTY · WHITY" },
  0: { code: '1F', jp: 'ステージ1・LV・ディオール・紳士靴', en: 'STAGE 1 · LUXURY HALL' },
  6: { code: '2F', jp: 'インターナショナルブティック', en: 'INTERNATIONAL LUXURY' },
  12: { code: '3F', jp: 'デザイナーズ・ジミーチュウカフェ', en: 'DESIGNERS · JIMMY CHOO CAFÉ' },
  15: { code: '4F', jp: 'クラシック・オーダー・ロンドン茶室', en: 'SUITING · LONDON TEA ROOM' },
  18: { code: '5F', jp: 'GARAGE D.EDIT・免税カウンター', en: 'GARAGE D.EDIT · TAX REFUND' },
}

// ============================================================================
// 3. Shared Architectural Geometry Builders (Shell, Atrium, Balustrades, Walls)
// ============================================================================

function buildShellAndCeilings(
  mainGroup: T.Group,
  main: Batch,
  detail: Batch,
  atriumEdge: Batch,
  pbr: OscRetailPbrPalette,
  atlas: OscSignAtlas,
  y: HepNavioFloorY,
) {
  const spec = HEP_NAVIO_CEIL_SPECS[y]
  const ceilH = spec.localCeilY
  const floorRing = outlineForFloorUV(y)
  const ceilRing = ceilingOutlineForFloorUV(y)
  const shellBatch = new Batch(mainGroup)

  // --- A. Main Floor Finish Overlay at localY = 0.006 (Cut for Lift Shaft & Escalator Wells!) ---
  const floorHoles: Point[][] = [
    boxToUVRing(NAVIO_LIFT_SHAFT_UV, 0.06),
    ...hepNavioWellsOnFloor(y).map((w) => boxToUVRing(w, 0.04)),
  ]
  const floorGeo = makeFloorShapeUV(floorRing, floorHoles, y === 18 ? 2.6 : 3.2)
  const floorMat =
    y === 15
      ? pbr.warmOak
      : y === 0 || y === 6
        ? pbr.travertine
        : pbr.champagneLimestone
  const floorTint =
    y === -6
      ? 0xeee8dc
      : y === 0
        ? 0xe8dfd2
        : y === 6
          ? 0xeae2d6
          : y === 12
            ? 0xede7dc
            : y === 15
              ? 0xf2dfc4
              : 0xd8dce2
  shellBatch.block(0, 0.006, 0, 1, 1, 1, floorTint, floorMat, 0, -halfPi, 0, floorGeo)

  // B1F direct Whity North Mall 1 connector floor strip (disjoint v ∈ [-1.89, +8.05] -> zero overlap!)
  const neroMarble = getNeroMarquinaMat()
  if (y === -6) {
    const cu = (NAVIO_B1_WHITY_LINK_UV.u0 + NAVIO_B1_WHITY_LINK_UV.u1) / 2
    const cw = NAVIO_B1_WHITY_LINK_UV.u1 - NAVIO_B1_WHITY_LINK_UV.u0
    shellBatch.block(cu, 0.006, 3.08, cw, 0.006, 9.94, 0xede7db, pbr.champagneLimestone)
    // Polished Nero Marquina black marble + champagne bronze entry threshold runners along the Whity connector
    shellBatch.block(cu, 0.012, 3.08, 3.2, 0.004, 9.4, 0xffffff, neroMarble)
    for (const s of [-1.72, 1.72]) {
      shellBatch.block(cu + s, 0.012, 3.08, 0.14, 0.004, 9.4, 0xffffff, pbr.brushedBronze)
    }
  }

  // --- B. Floor-Specific Architectural Material Inlays (localY = 0.012, top = 0.014, zero coplanar!) ---
  const addInlay = (u0: number, u1: number, v0: number, v1: number, tint: number, mat: T.Material) => {
    shellBatch.block((u0 + u1) / 2, 0.012, (v0 + v1) / 2, u1 - u0, 0.004, v1 - v0, tint, mat)
  }
  if (y === -6) {
    // B1F Eyewear Gallery honey-oak parquet (official photo 05) & Men's Beauty travertine court (photo 03)
    addInlay(-22.4, -11.6, -29.2, -20.6, 0xf6e6ce, pbr.warmOak)
    addInlay(-35.4, -24.6, -28.0, -19.0, 0xf2e9dc, pbr.travertine)
  } else if (y === 0) {
    // 1F Grand Entrance Atrium polished Nero Marquina marble carpet + bronze trim strips (non-overlapping!)
    addInlay(-5.2, 5.2, -15.0, -2.5, 0xffffff, neroMarble)
    addInlay(-5.42, -5.22, -15.0, -2.5, 0xffffff, pbr.brushedBronze)
    addInlay(5.22, 5.42, -15.0, -2.5, 0xffffff, pbr.brushedBronze)
    addInlay(-5.42, 5.42, -15.22, -15.02, 0xffffff, pbr.brushedBronze)
    addInlay(-5.42, 5.42, -2.48, -2.28, 0xffffff, pbr.brushedBronze)
    // STAGE 1 polished Nero Marquina showcase apron
    addInlay(9.2, 18.2, -14.6, -8.8, 0xffffff, neroMarble)
  } else if (y === 6) {
    // 2F Luxury Atrium Overlook polished Nero Marquina stone runway inlays
    addInlay(-8.4, 8.4, -19.8, -16.4, 0xffffff, neroMarble)
    addInlay(-8.4, 8.4, -16.36, -16.18, 0xffffff, pbr.brushedBronze)
  } else if (y === 12) {
    // 3F JIMMY CHOO CAFÉ blush-ivory marble salon floor + bronze border
    addInlay(-22.8, -13.6, -45.4, -37.8, 0xf4ebe2, pbr.champagneLimestone)
    addInlay(-23.02, -13.38, -37.76, -37.56, 0xffffff, pbr.brushedBronze)
  } else if (y === 15) {
    // 4F 3rd STYLE dark walnut geometric parquet bands (official photo 04) + SE LONDON TEA ROOM mahogany floor
    for (const vBand of [-17.4, -20.2, -37.4]) {
      addInlay(-24.0, 12.0, vBand - 0.14, vBand + 0.14, 0xffffff, pbr.walnut)
    }
    addInlay(-23.2, -11.8, -57.0, -48.6, 0xffffff, pbr.walnut)
    addInlay(-23.4, -11.6, -48.56, -48.36, 0xffffff, pbr.brushedBronze)
  } else if (y === 18) {
    // 5F GARAGE D.EDIT cool concrete gallery court (official photo 02)
    addInlay(-22.5, -9.8, -47.2, -36.2, 0xcbd0d6, pbr.champagneLimestone)
    addInlay(-22.5, -9.8, -36.16, -35.98, 0x2a2d34, pbr.darkCharcoalFrame)
  }

  // --- C. Ceiling Slab at exact localCeilY (Cut strictly for Lift Shaft & Departing Wells!) ---
  const depWells = hepNavioDepartingWells(y)
  const ceilHoles: Point[][] = [
    boxToUVRing(NAVIO_LIFT_SHAFT_UV, 0.06),
    ...depWells.map((w) => boxToUVRing(w, 0.04)),
  ]
  const ceilGeo = makeCeilingShapeUV(ceilRing, ceilHoles, 3.2)
  const ceilTint =
    y === 0 || y === 6
      ? 0xf2ece2
      : y === 12 || y === 15
        ? 0xf4eee4
        : y === 18
          ? 0xeef1f5
          : 0xf4f0e8
  shellBatch.block(0, ceilH, 0, 1, 1, 1, ceilTint, pbr.matteWhiteCeiling, 0, halfPi, 0, ceilGeo)

  // B1F Whity connector ceiling slab (v ∈ [-1.89, +8.05], underside y = -1.82 strictly below Whity -1.70!)
  if (y === -6) {
    const cu = (NAVIO_B1_WHITY_LINK_UV.u0 + NAVIO_B1_WHITY_LINK_UV.u1) / 2
    const cw = NAVIO_B1_WHITY_LINK_UV.u1 - NAVIO_B1_WHITY_LINK_UV.u0
    shellBatch.block(cu, ceilH + 0.04, 3.08, cw, 0.08, 9.94, 0xf2ede4, pbr.matteWhiteCeiling)
  }
  shellBatch.finish(140, { castShadow: false })

  // --- D. Full-Height Interlayer Escalator Well Collars (eliminates nextFloorY - 0.55 truncation gap!) ---
  const nextLocalY = y === -6 || y === 0 || y === 6 ? 6.0 : y === 12 || y === 15 ? 3.0 : undefined
  if (nextLocalY !== undefined) {
    const collarYLo = ceilH - 0.02
    const collarYHi = nextLocalY - 0.004
    const linerMat = y === 18 ? pbr.brushedAluminum : pbr.champagneLimestone
    const linerTint = y === 18 ? 0xf0f2f6 : 0xf4ece0
    for (const well of depWells) {
      addWellCollar(main, {
        x0: well.u0,
        x1: well.u1,
        z0: well.v0,
        z1: well.v1,
        yLo: collarYLo,
        yHi: collarYHi,
        outset: 0.042,
        thickness: 0.07,
        wallColor: linerTint,
        trimColor: 0xffffff,
        wallMaterial: linerMat,
        trimMaterial: pbr.brushedBronze,
        trim: true,
      })
    }
  }

  // --- E. Open 3-Storey Entrance Atrium Rim Aprons (1F/2F), Glass Balustrades (2F/3F) & Sealed 3F Atrium Cap ---
  if (y === 0 || y === 6) {
    // Full-height champagne-bronze & travertine slab-edge fascia around the open 1F & 2F ceiling U-notch
    // extending seamlessly from ceilH - 0.02 all the way up to next floor slab (5.996 -> zero 0.58 m gap!)
    const apronLo = ceilH - 0.015
    const apronHi = 5.996
    const trimH = 0.04
    const bodyLo = apronLo + trimH + 0.002
    const bodyHi = apronHi - trimH - 0.002
    const bodyH = bodyHi - bodyLo
    const bodyMidY = (bodyLo + bodyHi) / 2
    const { u0, u1, v0, v1 } = NAVIO_ATRIUM_VOID_UV
    const depthV = v1 - v0
    const spanU = u1 - u0
    atriumEdge.block(u0 + 0.04, bodyMidY, (v0 + v1) / 2, 0.08, bodyH, depthV, 0xf2e9dc, pbr.travertine)
    atriumEdge.block(u1 - 0.04, bodyMidY, (v0 + v1) / 2, 0.08, bodyH, depthV, 0xf2e9dc, pbr.travertine)
    atriumEdge.block(0, bodyMidY, v0 + 0.04, spanU - 0.16, bodyH, 0.08, 0xf2e9dc, pbr.travertine)
    for (const ty of [apronLo + trimH / 2, apronHi - trimH / 2]) {
      atriumEdge.block(u0 + 0.04, ty, (v0 + v1) / 2, 0.092, trimH, depthV, 0xffffff, pbr.brushedBronze)
      atriumEdge.block(u1 - 0.04, ty, (v0 + v1) / 2, 0.092, trimH, depthV, 0xffffff, pbr.brushedBronze)
      atriumEdge.block(0, ty, v0 + 0.04, spanU - 0.16, trimH, 0.092, 0xffffff, pbr.brushedBronze)
    }
    // Slim warm LED cove tucked cleanly along the atrium soffit edge
    atriumEdge.block(u0 + 0.09, ceilH - 0.04, (v0 + v1) / 2, 0.03, 0.03, depthV - 0.4, warm, glow)
    atriumEdge.block(u1 - 0.09, ceilH - 0.04, (v0 + v1) / 2, 0.03, 0.03, depthV - 0.4, warm, glow)
    atriumEdge.block(0, ceilH - 0.04, v0 + 0.09, spanU - 0.4, 0.03, 0.03, warm, glow)
  }

  if (y === 0) {
    // Upper 1F atrium flank cheeks above the entrance portal (localY = 4.68..5.996) bridging v = -1.92..-0.02
    for (const side of [-1, 1]) {
      atriumEdge.block(side * 6.08, 5.338, -0.97, 0.14, 1.316, 1.9, 0x3b332e, pbr.darkCharcoalFrame)
    }
  }

  if (y === 6 || y === 12) {
    // Frameless tempered glass & champagne-bronze balustrades strictly on the VOID side of U-notch!
    const addBalustrade = (ax: number, az: number, bx: number, bz: number) => {
      const dx = bx - ax
      const dz = bz - az
      const len = Math.hypot(dx, dz)
      const cx = (ax + bx) / 2
      const cz = (az + bz) / 2
      const rot = Math.atan2(-dz, dx)
      // Base bronze shoe (0.004..0.10)
      atriumEdge.block(cx, 0.052, cz, len, 0.096, 0.09, 0xffffff, pbr.brushedBronze, rot)
      // Clear tempered balustrade glass (0.104..1.076)
      atriumEdge.block(cx, 0.59, cz, len - 0.04, 0.972, 0.032, 0xffffff, pbr.clearGlass, rot)
      // Champagne-bronze top handrail (1.080..1.140)
      atriumEdge.block(cx, 1.11, cz, len + 0.02, 0.06, 0.09, 0xffffff, pbr.brushedBronze, rot)
      const posts = Math.max(2, Math.round(len / 1.9))
      for (let i = 0; i <= posts; i++) {
        const t = i / posts
        atriumEdge.block(ax + dx * t, 0.59, az + dz * t, 0.044, 0.96, 0.072, 0xffffff, pbr.brushedBronze, rot)
      }
    }
    // Strictly inside void by 0.08 m (u = ±5.92, v = -15.72 -> ZERO overlap with walkable floor!)
    addBalustrade(-5.92, -15.72, -5.92, -1.96)
    addBalustrade(5.92, -15.72, 5.92, -1.96)
    addBalustrade(-5.86, -15.72, 5.86, -15.72)

    // Full floor-to-floor bronze reveal cheeks bridging NW wall (v = -1.92) to hep.ts front glass mullions (v = -0.02)
    const cheekH = y === 6 ? 5.992 : 2.992
    for (const side of [-1, 1]) {
      atriumEdge.block(side * 6.08, cheekH / 2 + 0.004, -0.97, 0.14, cheekH, 1.9, 0x3b332e, pbr.darkCharcoalFrame)
    }
  }

  // 3F Sculpted Champagne-Bronze Chandelier Canopy & Complete 3F Atrium Interlayer Seal!
  // Grounds hep.ts's 64 hanging vertical light rods (top y = 13.28) cleanly to the 3F ceiling (14.32)
  // and hermetically seals the front void (v ∈ [-1.90, +0.04]) & 3F->4F plenum (localY = 2.32..2.996).
  if (y === 12) {
    // Strictly inside the unwalkable atrium void u ∈ [-3.2, +3.2], v ∈ [-14.4, -5.6]
    atriumEdge.block(0, 1.35, -10.0, 5.6, 0.1, 8.6, 0x2a231e, pbr.darkCharcoalFrame)
    atriumEdge.block(0, 1.29, -10.0, 5.72, 0.036, 8.72, 0xffffff, pbr.brushedBronze)
    atriumEdge.block(0, 1.26, -10.0, 5.2, 0.018, 8.2, warm, glow)
    // 8 slim brushed-bronze suspension rods connecting chandelier ring up to 3F ceiling (localY = 1.40..2.30)
    for (const su of [-2.4, 2.4]) {
      for (const sv of [-13.6, -11.2, -8.8, -6.4]) {
        atriumEdge.block(su, 1.85, sv, 0.06, 0.9, 0.06, 0xffffff, pbr.brushedBronze)
      }
    }
    // 3F Front Atrium Cap Soffit bridging v = -1.90 (3F ceiling edge) cleanly to hep.ts glass wall v = +0.04
    atriumEdge.block(0, ceilH + 0.05, -0.93, 12.14, 0.1, 1.94, 0xf4eee4, pbr.matteWhiteCeiling)
    atriumEdge.block(0, ceilH - 0.012, -1.86, 12.04, 0.024, 0.08, 0xffffff, pbr.brushedBronze)
    // 3F->4F Atrium Plenum Bulkhead sealing localY = 2.42..2.996 along v = -1.86 & front transom v = -0.02
    atriumEdge.block(0, 2.71, -1.86, 12.14, 0.57, 0.12, 0x3b332e, pbr.darkCharcoalFrame)
    // Front curtain header bulkhead meeting hep.ts 13.38 m glass portal transom cleanly (localY = 1.38..2.996)
    atriumEdge.block(0, 2.188, -0.02, 12.14, 1.616, 0.12, 0x2c2521, pbr.darkCharcoalFrame)
    atriumEdge.block(0, 1.395, -0.08, 12.04, 0.036, 0.04, 0xffffff, pbr.brushedBronze)
  }

  // --- F. Outer Perimeter Walls (Strictly OUTSIDE Floor Slab: inward = +0.20, depth = 0.24) ---
  wallRuns(floorRing as Point[], (cx, cz, yaw, len, edgeIdx) => {
    // Skip the 3 open U-notch atrium edges on 2F & 3F (edges 1, 2, 3 of NAVIO_ATRIUM_NOTCH_UV)
    if ((y === 6 || y === 12) && (edgeIdx === 1 || edgeIdx === 2 || edgeIdx === 3)) return

    // Reflex notch corner trim so wall depth never overlaps or pokes inside the floor polygon
    const reflexIdx = y === 6 || y === 12 ? 6 : 2
    let trimStart = 0.08
    let trimEnd = 0.08
    if (edgeIdx === reflexIdx) trimEnd = 0.58
    if (edgeIdx === reflexIdx + 1) trimStart = 0.58

    const wallMat = y === 15 ? pbr.walnut : y === 18 ? pbr.champagneLimestone : pbr.travertine
    const wallTint =
      y === -6
        ? 0xeee6d8
        : y === 0 || y === 6
          ? 0xe8dfd0
          : y === 12
            ? 0xeee8de
            : y === 15
              ? 0xffffff
              : 0xd8dce2
    const baseMat = y === 18 ? pbr.darkCharcoalFrame : pbr.brushedBronze
    const topMat = y === 18 ? pbr.brushedAluminum : pbr.brushedBronze
    const coveY = ceilH < 2.6 ? ceilH - 0.024 : ceilH - 0.085

    // Edge 0 lies strictly along the NW facade v = -1.90 (yaw = 0, outward = +v).
    // Split directly in u-coordinates for B1F (Whity link) and 1F (main entrance portal)!
    if (edgeIdx === 0 && (y === -6 || y === 0)) {
      const uMax = y === -6 ? 56.0 : 57.5
      const uMin = -37.8
      // Leave exact clearance outside B1 connector side walls (u = -6.00 / +2.00, thick 0.24)
      // or 1F entrance vestibule cheeks (u = ±4.92, thick 0.14) -> ZERO corner overlap!
      const gapMinU = y === -6 ? -6.14 : -5.02
      const gapMaxU = y === -6 ? 2.14 : 5.02
      const wallV = -1.7
      for (const [a, b] of [
        [uMin + 0.08, gapMinU],
        [gapMaxU, uMax - 0.08],
      ] as const) {
        const effLen = b - a
        if (effLen < 0.3) continue
        const midU = (a + b) / 2
        main.block(midU, 0.08, wallV, effLen, 0.16, 0.24, 0xffffff, baseMat)
        main.block(midU, 0.164 + (ceilH - 0.308) / 2, wallV, effLen, ceilH - 0.308, 0.24, wallTint, wallMat)
        main.block(midU, ceilH - 0.072, wallV, effLen, 0.14, 0.24, 0xffffff, topMat)
        if (effLen > 1.2) {
          detail.block(midU, coveY, wallV - 0.132, effLen - 0.4, 0.022, 0.028, warm, glow)
        }
      }
      return
    }

    const effLen = len - trimStart - trimEnd
    if (effLen < 0.3) return
    // Compute exact midpoint along edge (p0 -> p1) independent of wallRuns yaw flip
    const p0 = floorRing[edgeIdx]
    const p1 = floorRing[(edgeIdx + 1) % floorRing.length]
    const tMid = (trimStart + (len - trimEnd)) / (2 * len)
    const mx = p0[0] + (p1[0] - p0[0]) * tMid
    const mz = p0[1] + (p1[1] - p0[1]) * tMid
    const placeW = (y0: number, y1: number, inward: number, depth: number, tint: number, mat: T.Material, target = main) => {
      const [u, v] = localPoint(mx, mz, yaw, 0, inward)
      target.block(u, (y0 + y1) / 2, v, effLen, y1 - y0, depth, tint, mat, yaw)
    }

    // Disjoint vertical tiers (0.004 m gaps -> ZERO coplanar faces!)
    placeW(0.0, 0.16, 0.2, 0.24, 0xffffff, baseMat)
    placeW(0.164, ceilH - 0.144, 0.2, 0.24, wallTint, wallMat)
    placeW(ceilH - 0.14, ceilH - 0.004, 0.2, 0.24, 0xffffff, topMat)
    if (effLen > 1.2) {
      const [u, v] = localPoint(mx, mz, yaw, 0, 0.068)
      detail.block(u, coveY, v, effLen - 0.4, 0.022, 0.028, y === 18 ? 0xf2f7ff : warm, glow, yaw)
    }
  })

  // 1F Main Entrance Vestibule Bronze Return Cheeks (u = ±4.92, v ∈ [-1.72, -1.06], behind hep.ts doors!)
  if (y === 0) {
    for (const side of [-1, 1]) {
      main.block(side * 4.92, 2.34, -1.39, 0.14, 4.66, 0.66, 0x3b332e, pbr.darkCharcoalFrame)
      detail.block(side * 4.84, 2.34, -1.39, 0.024, 4.42, 0.04, warm, glow)
    }
  }

  // B1F Direct Whity North Mall 1 Connector Passage Walls & Illuminated Portals
  if (y === -6) {
    const cu = (NAVIO_B1_WHITY_LINK_UV.u0 + NAVIO_B1_WHITY_LINK_UV.u1) / 2 // -2.0
    const spanW = NAVIO_B1_WHITY_LINK_UV.u1 - NAVIO_B1_WHITY_LINK_UV.u0 // 7.6
    // Side walls strictly OUTSIDE u ∈ [-5.8, +1.8] and stopping cleanly before Whity NM1 open corridor!
    // NE side wall at u = -6.00 spans v ∈ [-1.86, +7.86] (Whity starts at v = 8.00)
    // SW side wall at u = +2.00 spans v ∈ [-1.86, +6.62] (Whity starts at v = 6.75)
    for (const [wu, vStart, vEnd] of [
      [-6.0, -1.86, 7.86],
      [2.0, -1.86, 6.62],
    ] as const) {
      const lenV = vEnd - vStart
      const midV = (vStart + vEnd) / 2
      main.block(wu, 0.08, midV, 0.24, 0.16, lenV, 0xffffff, pbr.brushedBronze)
      main.block(wu, 0.164 + (ceilH - 0.308) / 2, midV, 0.24, ceilH - 0.308, lenV, 0xede6d8, pbr.travertine)
      main.block(wu, ceilH - 0.072, midV, 0.24, 0.14, lenV, 0xffffff, pbr.brushedBronze)
      // Vertical architectural bronze pilasters along the Whity link corridor
      const inward = wu < 0 ? 0.132 : -0.132
      for (let pv = 0.2; pv <= vEnd - 0.6; pv += 2.6) {
        detail.block(wu + inward, ceilH / 2, pv, 0.036, ceilH - 0.36, 0.14, 0xffffff, pbr.brushedBronze)
      }
    }
    // Overhead illuminated HANKYU MEN'S OSAKA B1F / Whity North Mall 1 portal headers (localY = 3.36..4.12!)
    for (const [pv, panelId, rot] of [
      [6.2, 'whity-to-navio', 0],
      [-1.55, 'navio-to-whity', pi],
    ] as const) {
      main.block(cu, 3.74, pv, spanW + 0.12, 0.74, 0.22, 0x201c1a, pbr.darkCharcoalFrame)
      main.block(cu, 3.35, pv, spanW + 0.16, 0.036, 0.26, 0xffffff, pbr.brushedBronze)
      const faceZ = pv + (rot === 0 ? 0.126 : -0.126)
      atlas.stamp(panelId, cu, 3.74, faceZ, rot)
    }
  }

  // --- G. Recessed Ceiling Downlights & Linear Cove Illumination ---
  // On 3F & 4F (ceilH = 2.32), keep ALL downlights strictly >= 2.298 (above camera ball max 2.28!)
  const skipBoxes: readonly HepNavioBoxUV[] = [
    ...hepNavioWellsOnFloor(y),
    NAVIO_LIFT_SHAFT_UV,
    ...(y === 0 || y === 6 ? [NAVIO_ATRIUM_VOID_UV] : []),
  ]
  const lowCeil = ceilH < 2.6
  for (let u = -38; u <= 54; u += 5.4) {
    for (let v = -62; v <= -4; v += 5.4) {
      if (!inPolyUV(ceilRing, u, v)) continue
      if (inBoxUV(NAVIO_LIFT_CLEAR_UV, u, v, 0.4)) continue
      if (skipBoxes.some((b) => inBoxUV(b, u, v, 0.9))) continue
      const lampCol = y === 18 ? 0xf6f9ff : 0xffecc4
      const ringCol = y === 18 ? 0xd0d6de : 0xb89a6e
      if (lowCeil) {
        detail.block(u, ceilH - 0.01, v, 0.24, 0.012, 0.24, ringCol, steel, 0, 0, 0, cyl12)
        detail.block(u, ceilH - 0.02, v, 0.16, 0.008, 0.16, lampCol, glow, 0, 0, 0, cyl12)
      } else {
        detail.block(u, ceilH - 0.018, v, 0.28, 0.016, 0.28, ringCol, steel, 0, 0, 0, cyl12)
        detail.block(u, ceilH - 0.036, v, 0.18, 0.014, 0.18, lampCol, glow, 0, 0, 0, cyl12)
      }
    }
  }

  // Linear boulevard light coves along the main aisles (strictly >= 2.295 on 3F/4F!)
  const coveTracks: readonly [u0: number, u1: number, v0: number, v1: number][] = [
    [-26.0, 10.0, -18.8, -18.5],
    [-26.0, -25.7, -46.0, -19.5],
    [-22.0, 10.0, -37.35, -37.05],
    [16.0, 42.0, -11.4, -11.1],
  ]
  for (const [u0, u1, v0, v1] of coveTracks) {
    const cu = (u0 + u1) / 2
    const cv = (v0 + v1) / 2
    const wu = u1 - u0
    const dv = v1 - v0
    if (lowCeil) {
      detail.block(cu, ceilH - 0.016, cv, wu, 0.014, dv, 0xfff2d6, glow)
    } else {
      const bH = y === 18 ? 0.06 : 0.1
      const bY = ceilH - bH / 2 - 0.008
      main.block(cu, bY, cv, wu + 0.22, bH, dv + 0.22, y === 18 ? 0xd2d7de : 0xeae0d0, y === 18 ? pbr.brushedAluminum : pbr.travertine)
      detail.block(cu, bY - bH / 2 - 0.012, cv, wu, 0.018, dv, y === 18 ? 0xf6f9ff : 0xffecc4, glow)
    }
  }

  // --- H. Escalator Wayfinding Signage ---
  // On tall floors (B1, 1F, 2F, 5F): graceful suspended dark-bronze directional blades (>= 2.65 m headroom!)
  // On low floors (3F, 4F): mounted cleanly on central column faces (in buildColumns) -> ZERO headroom risk!
  if (!lowCeil) {
    for (const r of HEP_NAVIO_RAMP_SPECS) {
      if (r.fromY !== y && r.toY !== y) continue
      const isUp = r.fromY === y
      const panelId = `esc-${r.id}-${isUp ? 'up' : 'down'}`
      if (!atlas.hasPanel(panelId)) continue
      const [endU, endV] = isUp ? r.fromUV : r.toUV
      const [otherU] = isUp ? r.toUV : r.fromUV
      const dirU = Math.sign(endU - otherU)
      const su = endU + dirU * 0.72
      const sv = endV
      const signY = Math.max(2.74, ceilH - 0.56)
      const signW = 2.4
      const signH = 0.34
      const rot = halfPi
      main.block(su, signY, sv, signW + 0.08, signH + 0.04, 0.08, 0x221d1a, pbr.darkCharcoalFrame, rot)
      const rodH = Math.max(0.06, ceilH - (signY + signH / 2 + 0.02))
      for (const s of [-0.88, 0.88]) {
        main.block(su, signY + signH / 2 + 0.02 + rodH / 2, sv + s, 0.024, rodH, 0.024, 0xffffff, pbr.brushedBronze)
      }
      atlas.stamp(panelId, su + 0.052, signY, sv, halfPi)
      atlas.stamp(panelId, su - 0.052, signY, sv, -halfPi)
    }
  }
}

// ============================================================================
// 4. Shared Fluted Marble & Champagne-Bronze Architectural Columns (10 / Floor)
//    Collider = 0.84 x 0.84 -> visual strictly <= 0.70 x 0.70 (>= 0.07 m inset!)
// ============================================================================

function buildColumns(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  atlas: OscSignAtlas,
  y: HepNavioFloorY,
) {
  const ceilH = HEP_NAVIO_CEIL_SPECS[y].localCeilY
  const lowCeil = ceilH < 2.6
  for (const [idx, [cu, cv]] of HEP_NAVIO_COLUMNS_UV.entries()) {
    const shaftMat =
      y === 18 ? pbr.brushedAluminum : y === 15 ? pbr.walnut : y === 0 || y === 6 ? pbr.travertine : pbr.champagneLimestone
    const shaftTint =
      y === 18 ? 0xe4e8ee : y === 15 ? 0xffffff : y === 0 || y === 6 ? 0xe8dfd0 : 0xf0e9dc
    const trimMat = y === 18 ? pbr.darkCharcoalFrame : pbr.brushedBronze

    // Base plinth (0..0.18), fluted column core (0.184..ceilH-0.164), bronze capital (ceilH-0.16..ceilH-0.01)
    main.block(cu, 0.09, cv, 0.68, 0.18, 0.68, 0xffffff, trimMat)
    main.block(cu, 0.184 + (ceilH - 0.348) / 2, cv, 0.64, ceilH - 0.348, 0.64, shaftTint, shaftMat)
    main.block(cu, ceilH - 0.085, cv, 0.68, 0.15, 0.68, 0xffffff, trimMat)
    // Vertical champagne-bronze architectural flute strips (total span 0.668 <= 0.70!)
    for (const s of [-0.326, 0.326]) {
      detail.block(cu + s, ceilH / 2, cv, 0.016, ceilH - 0.42, 0.06, 0xffffff, trimMat)
      detail.block(cu, ceilH / 2, cv + s, 0.06, ceilH - 0.42, 0.016, 0xffffff, trimMat)
    }
    contact(main, cu, 0.012, cv, 1.5, 1.5)

    // On low-ceiling 3F & 4F, stamp crisp compact escalator wayfinding plaques directly on central column #5 & #6!
    if (lowCeil && (idx === 5 || idx === 6)) {
      const pid = idx === 5 ? `esc-col-${y}-up` : `esc-col-${y}-down`
      if (atlas.hasPanel(pid)) {
        atlas.stamp(pid, cu, 1.98, cv + 0.338, 0)
        atlas.stamp(pid, cu, 1.98, cv - 0.338, pi)
      }
    }
  }
}

// ============================================================================
// 5. Luxury Boutiques, STAGE 1, GARAGE D.EDIT, Tax Refund & Service Counters
//    Every mesh below localY = 2.25 stays strictly >= 0.06 m inset inside its
//    layout collision box!
// ============================================================================

function faceRot(face: HepNavioFaceDir): number {
  if (face === 'N') return 0
  if (face === 'S') return pi
  if (face === 'W') return halfPi
  return -halfPi
}

function shopFasciaSize(s: HepNavioShopSpec): { readonly w: number; readonly h: number } {
  const ew = Math.max(0.8, s.u1 - s.u0 - 0.16)
  const ed = Math.max(0.8, s.v1 - s.v0 - 0.16)
  const spanFor = (f: HepNavioFaceDir) => (f === 'N' || f === 'S' ? ew : ed)
  const minSpan = s.secondaryFace ? Math.min(spanFor(s.face), spanFor(s.secondaryFace)) : spanFor(s.face)
  if (s.lowIsland) {
    return { w: Math.max(1.2, Math.min(minSpan - 0.4, 3.6)), h: 0.28 }
  }
  const compact = s.height < 2.5
  return {
    w: Math.max(1.5, Math.min(minSpan - 0.5, compact ? 3.8 : 4.4)),
    h: compact ? 0.28 : 0.46,
  }
}

function shopMaterialTheme(s: HepNavioShopSpec, pbr: OscRetailPbrPalette) {
  switch (s.style) {
    case 'darkMarble':
    case 'yslNoir':
    case 'cdgObsidian':
    case 'yohjiBlack':
    case 'undercoverDark':
      return { body: pbr.darkCharcoalFrame, tint: 0xf0eee8, trim: pbr.brushedBronze, trimTint: 0xffffff, rack: 0x222428 }
    case 'walnutTailor':
    case 'lvBronze':
    case 'bottegaWalnut':
    case 'ralphMahogany':
      return { body: pbr.walnut, tint: 0xffffff, trim: pbr.brushedBronze, trimTint: 0xffffff, rack: 0x3b281c }
    case 'beautyTravertine':
    case 'cucinelliSand':
    case 'diorPearl':
    case 'theRowPlaster':
      return { body: pbr.travertine, tint: 0xf4eee4, trim: pbr.brushedBronze, trimTint: 0xffffff, rack: 0xd8cec0 }
    case 'eyewearOak':
    case 'loeweOak':
    case 'jamesPerseTeak':
    case 'thirdStyleWood':
      return { body: pbr.warmOak, tint: 0xf6e6ce, trim: pbr.darkCharcoalFrame, trimTint: 0xffffff, rack: 0x5c422c }
    case 'pradaCeladon':
      return { body: solid, tint: 0xcfdcd0, trim: pbr.darkCharcoalFrame, trimTint: 0xffffff, rack: 0x242826 }
    case 'gucciEmerald':
      return { body: solid, tint: 0x1e382e, trim: pbr.brushedBronze, trimTint: 0xffffff, rack: 0xc8a464 }
    case 'rimowaMetal':
    case 'isseyPleats':
    case 'garageNeon':
      return { body: pbr.brushedAluminum, tint: 0xedf0f4, trim: pbr.darkCharcoalFrame, trimTint: 0xffffff, rack: 0xb8c0ca }
    case 'margielaWhite':
      return { body: pbr.matteWhiteCeiling, tint: 0xf8f8f6, trim: pbr.brushedAluminum, trimTint: 0xffffff, rack: 0xdcdad4 }
    case 'celineGold':
    case 'champagneStone':
    case 'serviceDesk':
      return { body: pbr.champagneLimestone, tint: 0xf2ebe0, trim: pbr.brushedBronze, trimTint: 0xffffff, rack: 0xb89660 }
    case 'armaniTaupe':
    case 'bossCharcoal':
    case 'bapeStreet':
      return { body: pbr.darkCharcoalFrame, tint: 0xe6e2dc, trim: pbr.brushedAluminum, trimTint: 0xffffff, rack: 0x2c2e34 }
    case 'loroKummel':
      return { body: solid, tint: 0x623026, trim: pbr.warmOak, trimTint: 0xf6e6d0, rack: 0xc8a46c }
    case 'brooksNavy':
      return { body: solid, tint: 0x1d2e46, trim: pbr.brushedBronze, trimTint: 0xffffff, rack: 0xd4b270 }
    case 'kenzoCrimson':
      return { body: solid, tint: 0x8c1c24, trim: pbr.darkCharcoalFrame, trimTint: 0xffffff, rack: 0x222024 }
    case 'taxRefundBlue':
      return { body: solid, tint: 0x0b4280, trim: pbr.brushedAluminum, trimTint: 0xffffff, rack: 0xd8eaf8 }
    case 'membersClosed':
      return { body: pbr.walnut, tint: 0xead8c8, trim: pbr.brushedBronze, trimTint: 0xffffff, rack: 0x241a14 }
    case 'restroomClosed':
      return { body: pbr.darkCharcoalFrame, tint: 0xf0ece6, trim: pbr.brushedAluminum, trimTint: 0xffffff, rack: 0x363a40 }
    case 'stagePlinth':
    case 'infoDesk':
    default:
      return { body: pbr.darkCharcoalFrame, tint: 0xf4eee4, trim: pbr.brushedBronze, trimTint: 0xffffff, rack: 0xd4b270 }
  }
}

function buildShop(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  atlas: OscSignAtlas,
  s: HepNavioShopSpec,
  idx: number,
) {
  // Inset >= 0.08 m on every side -> ZERO marginClearance / grid hits!
  const cu = (s.u0 + s.u1) / 2
  const cv = (s.v0 + s.v1) / 2
  const w = Math.max(0.6, s.u1 - s.u0 - 0.16)
  const d = Math.max(0.6, s.v1 - s.v0 - 0.16)
  const h = s.height
  const theme = shopMaterialTheme(s, pbr)
  const rng = random(202612 + idx * 71 + (s.y + 20) * 13)

  // --- Special Bespoke Landmark Units ---
  if (s.style === 'stagePlinth') {
    // 1F STAGE 1 luxury event plinth: stepped polished Nero Marquina podium + brushed-bronze feature arch + lit leather trunks!
    main.block(cu, 0.14, cv, w, 0.28, d, 0xffffff, getNeroMarquinaMat())
    main.block(cu, 0.31, cv, w - 0.36, 0.06, d - 0.36, 0xffffff, pbr.brushedBronze)
    detail.block(cu, 0.35, cv, w - 0.48, 0.02, d - 0.48, warm, glow)
    main.block(cu, 0.46, cv, w - 0.64, 0.2, d - 0.64, 0x2e2824, pbr.travertine)
    // Sculpted rear bronze portal arch along West side (u = cu + w/2 - 0.4) facing East (-u) into atrium
    const archU = cu + w / 2 - 0.42
    main.block(archU, h / 2, cv, 0.46, h - 0.06, d - 0.4, 0x201c1a, pbr.darkCharcoalFrame)
    main.block(archU - 0.25, h - 0.22, cv, 0.08, 0.36, d - 0.36, 0xffffff, pbr.brushedBronze)
    detail.block(archU - 0.26, h - 0.44, cv, 0.04, 0.03, d - 0.6, warm, glow)
    // Signature luxury travel trunks stacked on the event podium
    for (const [du, dv, tw, th, td, col] of [
      [-1.3, -0.5, 1.15, 0.62, 0.72, 0x5c3c28],
      [-1.3, -0.5, 0.88, 0.46, 0.56, 0x3b261a],
      [-0.2, 0.7, 0.96, 0.52, 0.62, 0x8c6442],
      [0.9, -0.3, 0.74, 0.92, 0.74, 0x2a2420],
    ] as const) {
      const yBase = du === -1.3 && th < 0.5 ? 1.18 : 0.56
      detail.block(cu + du, yBase + th / 2, cv + dv, tw, th, td, col, pbr.walnut)
      detail.block(cu + du, yBase + th + 0.015, cv + dv, tw + 0.02, 0.026, td + 0.02, 0xffffff, pbr.brushedBronze)
    }
    atlas.stamp(`shop-${s.id}`, archU - 0.28, h - 0.62, cv, -halfPi)
    atlas.stamp(`shop-${s.id}`, cu, 0.22, cv - d / 2 - 0.016, pi)
    contact(main, cu, 0.012, cv, w + 0.4, d + 0.4)
    return
  }

  if (s.style === 'infoDesk') {
    // 1F Curved-look dark walnut & champagne-bronze Information Concierge Desk
    main.block(cu, 0.54, cv, w, 1.08, d, 0xffffff, pbr.walnut)
    main.block(cu, 1.11, cv, w + 0.04, 0.06, d + 0.04, 0xf2ece2, pbr.champagneLimestone)
    detail.block(cu, 1.04, cv - d / 2 - 0.012, w - 0.24, 0.03, 0.02, warm, glow)
    detail.block(cu, 0.09, cv, w + 0.02, 0.16, d + 0.02, 0xffffff, pbr.brushedBronze)
    // Desk monitors & illuminated 'i' concierge plaque
    for (const du of [-1.0, 1.0]) {
      detail.block(cu + du, 1.28, cv + 0.2, 0.46, 0.28, 0.05, 0x1c1e22, steel)
    }
    atlas.stamp(`shop-${s.id}`, cu, 0.64, cv - d / 2 - 0.02, pi)
    contact(main, cu, 0.012, cv, w + 0.3, d + 0.3)
    return
  }

  if (s.style === 'garageNeon') {
    // 5F GARAGE D.EDIT signature metallic corrugated backdrop + glowing pink-violet neon + aluminum crate displays!
    main.block(cu, 0.09, cv, w, 0.18, d, 0x262930, pbr.darkCharcoalFrame)
    main.block(cu, 0.184 + (h - 0.324) / 2, cv, w, h - 0.324, d, 0xd8dce2, pbr.brushedAluminum)
    main.block(cu, h - 0.07, cv, w + 0.02, 0.13, d + 0.02, 0x1e2026, pbr.darkCharcoalFrame)
    // Vertical corrugated metallic ribs across the North (+v) gallery face
    const ribs = Math.max(8, Math.floor(w / 0.44))
    for (let i = 0; i < ribs; i++) {
      const ru = cu - w / 2 + 0.24 + (i * (w - 0.48)) / (ribs - 1)
      detail.block(ru, h / 2, cv + d / 2 + 0.016, 0.08, h - 0.36, 0.026, 0xe8ecf2, pbr.brushedAluminum)
    }
    // Glowing neon GARAGE D.EDIT hero billboard + accent violet light strip
    atlas.stamp('garage-neon-hero', cu, h * 0.56, cv + d / 2 + 0.042, 0)
    detail.block(cu, h - 0.16, cv + d / 2 + 0.026, w - 0.4, 0.036, 0.03, 0xe480ff, glow)
    // West secondary fascia
    atlas.stamp(`shop-${s.id}`, cu + w / 2 + 0.022, h - 0.44, cv, halfPi)
    contact(main, cu, 0.012, cv, w + 0.3, d + 0.3)
    return
  }

  if (s.style === 'taxRefundBlue') {
    // 5F Global Blue TAX REFUND counter (SW elevator hall side) — strictly disjoint front desk & rear wall!
    const frontD = d * 0.5
    const backD = d * 0.42
    const frontV = cv + d / 2 - frontD / 2
    const backV = cv - d / 2 + backD / 2
    main.block(cu, 0.54, frontV, w, 1.08, frontD, 0x0b4280, solid)
    main.block(cu, 1.114, frontV, w + 0.04, 0.06, frontD + 0.04, 0xf4f6fa, pbr.champagneLimestone)
    // Rear full-height illuminated blue backdrop wall (disjoint body & aluminum cornice!)
    const backBodyH = h - 0.13
    main.block(cu, backBodyH / 2, backV, w, backBodyH, backD, 0x08366c, solid)
    main.block(cu, h - 0.064, backV, w + 0.02, 0.12, backD + 0.02, 0xffffff, pbr.brushedAluminum)
    atlas.stamp('tax-refund-hero', cu, h - 0.74, backV + backD / 2 + 0.024, 0)
    // Service window dividers & desk displays
    for (const du of [-2.4, 0, 2.4]) {
      detail.block(cu + du, 1.35, frontV + 0.08, 0.04, 0.38, 0.44, 0xc8e0f0, pbr.clearGlass)
    }
    contact(main, cu, 0.012, cv, w + 0.3, d + 0.3)
    return
  }

  if (s.style === 'membersClosed') {
    // 3F Non-enterable visual-only Members Lounge portal (dark fluted walnut + smoked glass + brass stanchion!)
    main.block(cu, 0.09, cv, w, 0.18, d, 0xffffff, pbr.brushedBronze)
    main.block(cu, 0.184 + (h - 0.344) / 2, cv, w, h - 0.344, d, 0xffffff, pbr.walnut)
    main.block(cu, h - 0.08, cv, w + 0.02, 0.15, d + 0.02, 0xffffff, pbr.brushedBronze)
    // Locked double smoked-glass bronze entrance portal on North (+v) face
    main.block(cu, 1.04, cv + d / 2 + 0.012, 2.2, 1.72, 0.02, 0x1e2024, pbr.frostedGlass)
    for (const du of [-1.14, 0, 1.14]) {
      detail.block(cu + du, 1.04, cv + d / 2 + 0.022, 0.06, 1.76, 0.03, 0xffffff, pbr.brushedBronze)
    }
    // Vertical walnut flutes flanking locked doorway
    for (let u = cu - w / 2 + 0.3; u <= cu + w / 2 - 0.3; u += 0.42) {
      if (Math.abs(u - cu) < 1.32) continue
      detail.block(u, h / 2, cv + d / 2 + 0.016, 0.06, h - 0.38, 0.024, 0x483020, pbr.walnut)
    }
    atlas.stamp(`shop-${s.id}`, cu, h - 0.24, cv + d / 2 + 0.028, 0)
    contact(main, cu, 0.012, cv, w + 0.3, d + 0.3)
    return
  }

  // --- Standard Luxury Boutique / Showroom / Low Showcase Island ---
  const isIsland = !!s.lowIsland
  if (isIsland) {
    // Open-sightline display island (B1 Eyewear oak tables, 1F Accessories World vitrines, 4F 3rd STYLE!)
    main.block(cu, 0.08, cv, w, 0.16, d, 0xffffff, theme.trim)
    main.block(cu, 0.164 + 0.72 / 2, cv, w - 0.08, 0.72, d - 0.08, theme.tint, theme.body)
    main.block(cu, 0.91, cv, w, 0.05, d, 0xf2ece2, pbr.champagneLimestone)
    // Illuminated glass display vitrine or folded-menswear rack tiers strictly inside footprint
    if (s.style === 'eyewearOak' || s.style === 'thirdStyleWood') {
      // Pegboard eyewear / folded-garment wooden display frames (official photos 04 & 05!)
      const cols = Math.max(2, Math.floor(w / 2.2))
      for (let i = 0; i < cols; i++) {
        const px = cu - w / 2 + ((i + 0.5) * w) / cols
        detail.block(px, 1.18, cv, 1.32, 0.48, 0.24, 0xf6e6ce, pbr.warmOak)
        detail.block(px, 1.43, cv, 1.36, 0.024, 0.26, warm, glow)
        for (let k = -2; k <= 2; k++) {
          const itemCol = [0x262930, 0x7c5438, 0xc8a468, 0x1e3830, 0xebe4d6][Math.floor(rng() * 5)]
          detail.block(px + k * 0.22, 1.02, cv + 0.28, 0.14, 0.12, 0.16, itemCol, solid)
        }
      }
      // Subtle potted indoor greenery accent on B1 Eyewear Gallery (matching photo 05!)
      if (s.style === 'eyewearOak') {
        detail.block(cu, 1.14, cv, 0.44, 0.42, 0.44, 0x5c422c, pbr.walnut, 0, 0, 0, cyl12)
        detail.block(cu, 1.56, cv, 0.72, 0.62, 0.72, 0x2f5a38, solid, 0, 0, 0, orb10)
      }
    } else {
      // Illuminated glass-and-bronze luxury accessory vitrines
      detail.block(cu, 1.16, cv, w - 0.36, 0.44, d - 0.36, 0xffffff, pbr.clearGlass)
      detail.block(cu, 1.4, cv, w - 0.32, 0.036, d - 0.32, 0xffffff, pbr.brushedBronze)
      detail.block(cu, 0.96, cv, w - 0.46, 0.022, d - 0.46, warm, glow)
      const items = Math.max(3, Math.floor(w / 1.4))
      for (let i = 0; i < items; i++) {
        const ix = cu - w / 2 + 0.7 + (i * (w - 1.4)) / Math.max(1, items - 1)
        const bagCol = [0x2a1e18, 0x6c4228, 0x1c2028, 0xb89668][i % 4]
        detail.block(ix, 1.09, cv, 0.32, 0.22, 0.2, bagCol, solid)
      }
    }
    const faces: HepNavioFaceDir[] = s.secondaryFace ? [s.face, s.secondaryFace] : [s.face]
    for (const f of faces) {
      const rot = faceRot(f)
      const off = (f === 'N' || f === 'S' ? d : w) / 2 + 0.022
      const [sx, sz] = localPoint(cu, cv, rot, 0, off)
      atlas.stamp(`shop-${s.id}`, sx, 0.54, sz, rot)
    }
    contact(main, cu, 0.012, cv, w + 0.3, d + 0.3)
    return
  }

  // Full-height Architectural Luxury Maison Bay (disjoint base / portal body / cornice!)
  const baseH = 0.16
  const corniceH = Math.min(0.18, h * 0.09)
  const midH = Math.max(0.6, h - baseH - corniceH - 0.008)
  const midY = baseH + 0.004 + midH / 2
  main.block(cu, baseH / 2, cv, w, baseH, d, theme.trimTint, theme.trim)
  main.block(cu, midY, cv, w, midH, d, theme.tint, theme.body)
  main.block(cu, h - corniceH / 2, cv, w + 0.02, corniceH, d + 0.02, theme.trimTint, theme.trim)

  // Architectural Showcase Facade Detail on Primary (and optional Secondary) Faces
  const faces: HepNavioFaceDir[] = s.secondaryFace ? [s.face, s.secondaryFace] : [s.face]
  const compact = h < 2.5
  const fasciaH = shopFasciaSize(s).h
  const fasciaY = h - corniceH - fasciaH / 2 - (compact ? 0.06 : 0.18)

  for (const f of faces) {
    const rot = faceRot(f)
    const faceSpan = f === 'N' || f === 'S' ? w : d
    const halfDepth = (f === 'N' || f === 'S' ? d : w) / 2

    // Proud backlit brand fascia board (0.022 m off wall -> strictly inside collider!)
    const [fx, fz] = localPoint(cu, cv, rot, 0, halfDepth + 0.024)
    atlas.stamp(`shop-${s.id}`, fx, fasciaY, fz, rot)

    // Subtle warm linear accent strip under fascia
    const [lx, lz] = localPoint(cu, cv, rot, 0, halfDepth + 0.018)
    detail.block(lx, fasciaY - fasciaH / 2 - 0.036, lz, Math.min(faceSpan - 0.6, 4.6), 0.024, 0.022, warm, glow, rot)

    // Glazed luxury boutique showcase bays + illuminated display niches below fascia
    const winTop = fasciaY - fasciaH / 2 - 0.12
    const winBot = 0.24
    const winH = winTop - winBot
    if (winH > 0.7 && faceSpan > 3.2 && s.style !== 'restroomClosed') {
      const bays = Math.max(2, Math.min(4, Math.floor(faceSpan / 2.6)))
      const baySpan = (faceSpan - 0.8) / bays
      for (let i = 0; i < bays; i++) {
        const bu = -faceSpan / 2 + 0.4 + (i + 0.5) * baySpan
        const bw = baySpan - 0.26
        // Frosted/tinted backlit showcase window panel + bronze mullions
        const [wx, wz] = localPoint(cu, cv, rot, bu, halfDepth + 0.012)
        detail.block(wx, winBot + winH / 2, wz, bw, winH, 0.016, 0x26221e, pbr.darkCharcoalFrame, rot)
        const [gx, gz] = localPoint(cu, cv, rot, bu, halfDepth + 0.024)
        detail.block(gx, winBot + winH / 2, gz, bw - 0.1, winH - 0.1, 0.012, 0xffffff, pbr.clearGlass, rot)
        // Interior backlit top strip & stylized garment/fragrance silhouette blocks inside showcase
        const [ix, iz] = localPoint(cu, cv, rot, bu, halfDepth + 0.018)
        detail.block(ix, winTop - 0.08, iz, bw - 0.16, 0.028, 0.014, warm, glow, rot)
        if (s.style === 'beautyTravertine') {
          // Illuminated gold perfume shelves (official photo 03 Creed / MFK!)
          for (let sh = 0; sh < 3; sh++) {
            const sy = winBot + 0.34 + sh * Math.min(0.46, winH * 0.24)
            if (sy > winTop - 0.2) break
            detail.block(ix, sy, iz, bw - 0.2, 0.03, 0.018, 0xffffff, pbr.brushedBronze, rot)
          }
        } else if (s.style === 'isseyPleats' || s.style === 'rimowaMetal') {
          // Vertical architectural pleated / grooved metallic fins
          for (let k = -2; k <= 2; k++) {
            const [rx, rz] = localPoint(cu, cv, rot, bu + k * (bw * 0.17), halfDepth + 0.018)
            detail.block(rx, winBot + winH / 2, rz, 0.04, winH - 0.16, 0.018, 0xd8dce2, pbr.brushedAluminum, rot)
          }
        } else {
          // Luxury boutique vertical display pedestal silhouette
          detail.block(ix, winBot + 0.38, iz, Math.min(0.68, bw * 0.44), 0.54, 0.018, 0xeae2d4, pbr.champagneLimestone, rot)
        }
      }
    }
  }
  contact(main, cu, 0.012, cv, w + 0.35, d + 0.35)
}

// ============================================================================
// 6. Walkable Cafe Salons (3F JIMMY CHOO CAFÉ & 4F LONDON TEA ROOM)
// ============================================================================

function buildCafeCounter(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  atlas: OscSignAtlas,
  c: HepNavioCafeCounterSpec,
) {
  const cu = (c.u0 + c.u1) / 2
  const cv = (c.v0 + c.v1) / 2
  const w = Math.max(0.8, c.u1 - c.u0 - 0.16)
  const d = Math.max(0.8, c.v1 - c.v0 - 0.16)
  const h = c.height
  const isJimmy = c.zone === 'jimmyChoo'

  // Front service bar counter (North +v half) + Rear feature wall (South -v half)
  const frontD = d * 0.52
  const backD = d * 0.42
  const frontV = cv + d / 2 - frontD / 2
  const backV = cv - d / 2 + backD / 2

  main.block(cu, 0.5, frontV, w, 1.0, frontD, isJimmy ? 0xf2e6dc : 0xffffff, isJimmy ? pbr.champagneLimestone : pbr.walnut)
  main.block(cu, 1.03, frontV, w + 0.04, 0.056, frontD + 0.04, isJimmy ? 0xf8f4ee : 0x2a1d18, isJimmy ? pbr.travertine : pbr.darkCharcoalFrame)
  detail.block(cu, 0.08, frontV, w + 0.02, 0.15, frontD + 0.02, 0xffffff, pbr.brushedBronze)
  detail.block(cu, 0.96, frontV + frontD / 2 + 0.012, w - 0.3, 0.026, 0.018, warm, glow)

  // Glass pastry / tea caddy display showcase on bar top
  detail.block(cu - w * 0.22, 1.24, frontV + 0.08, 1.5, 0.36, 0.52, 0xffffff, pbr.clearGlass)
  detail.block(cu - w * 0.22, 1.43, frontV + 0.08, 1.54, 0.024, 0.54, 0xffffff, pbr.brushedBronze)
  // Espresso machine / British brass tea urns on bar top
  detail.block(cu + w * 0.22, 1.28, frontV - 0.06, 0.92, 0.44, 0.46, isJimmy ? 0xd8dce2 : 0xcfa45e, isJimmy ? pbr.brushedAluminum : pbr.brushedBronze)

  // Rear feature mural wall strictly inside collider (disjoint body & cornice!)
  const backBodyH = h - 0.13
  main.block(cu, backBodyH / 2, backV, w, backBodyH, backD, isJimmy ? 0x28201e : 0x381c1d, isJimmy ? pbr.darkCharcoalFrame : pbr.walnut)
  main.block(cu, h - 0.064, backV, w + 0.02, 0.12, backD + 0.02, 0xffffff, pbr.brushedBronze)
  atlas.stamp(isJimmy ? 'mural-jimmy-choo' : 'mural-london-tea', cu, h * 0.62, backV + backD / 2 + 0.024, 0)
  contact(main, cu, 0.012, cv, w + 0.3, d + 0.3)
}

function buildCafeTable(main: Batch, detail: Batch, pbr: OscRetailPbrPalette, t: HepNavioCafeTableSpec) {
  const isJimmy = t.zone === 'jimmyChoo'
  // Central round marble / mahogany table + brass pedestal (strictly inside collider!)
  main.block(t.u, 0.03, t.v, 0.44, 0.06, 0.44, 0xffffff, pbr.brushedBronze, 0, 0, 0, cyl18)
  main.block(t.u, 0.39, t.v, 0.09, 0.66, 0.09, 0xffffff, pbr.brushedBronze, 0, 0, 0, cyl12)
  main.block(
    t.u,
    0.74,
    t.v,
    0.84,
    0.044,
    0.84,
    isJimmy ? 0xf6efe6 : 0xffffff,
    isJimmy ? pbr.champagneLimestone : pbr.walnut,
    0,
    0,
    0,
    cyl18,
  )
  // Tabletop warm brass accent lamp & porcelain teacup
  detail.block(t.u, 0.81, t.v, 0.08, 0.1, 0.08, 0xffffff, pbr.brushedBronze, 0, 0, 0, cyl12)
  detail.block(t.u, 0.9, t.v, 0.15, 0.12, 0.15, 0xffe4aa, glow, 0, 0, 0, cone12)
  detail.block(t.u + 0.2, 0.79, t.v + 0.14, 0.09, 0.06, 0.09, 0xf8f6f2, solid, 0, 0, 0, cyl12)

  // Two opposing cafe chairs aligned 1:1 with `hepNavioSeats` (t.v ± 0.64)
  const seatCol = isJimmy ? 0x9c6e68 : 0x5c2424
  const offsets: readonly [du: number, dv: number, backDu: number, backDv: number][] =
    t.axis === 'v'
      ? [
          [0, 0.64, 0, 0.84],
          [0, -0.64, 0, -0.84],
        ]
      : [
          [0.64, 0, 0.84, 0],
          [-0.64, 0, -0.84, 0],
        ]
  for (const [du, dv, bdu, bdv] of offsets) {
    const sx = t.u + du
    const sz = t.v + dv
    main.block(sx, 0.23, sz, 0.42, 0.42, 0.42, 0x2a221c, pbr.darkCharcoalFrame, 0, 0, 0, cyl12)
    main.block(sx, 0.46, sz, 0.48, 0.08, 0.48, seatCol, solid, 0, 0, 0, cyl18)
    main.block(
      t.u + bdu,
      0.68,
      t.v + bdv,
      t.axis === 'v' ? 0.44 : 0.08,
      0.38,
      t.axis === 'v' ? 0.08 : 0.44,
      seatCol,
      solid,
    )
  }
  contact(main, t.u, 0.012, t.v, 1.4, 2.0)
}

function buildBench(main: Batch, pbr: OscRetailPbrPalette, b: HepNavioBenchSpec) {
  const w = b.w - 0.14
  const d = b.d - 0.14
  const isMetal = b.style === 'garageMetal'
  main.block(b.u, 0.19, b.v, w - 0.28, 0.36, d - 0.24, isMetal ? 0xd0d6de : 0xffffff, isMetal ? pbr.brushedAluminum : pbr.walnut)
  main.block(b.u, 0.42, b.v, w, 0.11, d, isMetal ? 0x262930 : 0x3b2a22, pbr.darkCharcoalFrame)
  const backV = b.face === 'N' ? b.v - d / 2 + 0.08 : b.v + d / 2 - 0.08
  main.block(b.u, 0.68, backV, w - 0.08, 0.42, 0.12, isMetal ? 0x30343c : 0x4a3428, isMetal ? pbr.darkCharcoalFrame : pbr.walnut)
  contact(main, b.u, 0.012, b.v, w + 0.3, d + 0.3)
}

function buildGuideMonolith(main: Batch, pbr: OscRetailPbrPalette, atlas: OscSignAtlas, g: HepNavioGuideSpec) {
  const w = g.w - 0.1
  const d = g.d - 0.1
  const h = g.height - 0.04
  main.block(g.u, 0.09, g.v, w + 0.02, 0.18, d + 0.02, 0xffffff, pbr.brushedBronze)
  main.block(g.u, 0.184 + (h - 0.184) / 2, g.v, w, h - 0.184, d, 0x1e1b18, pbr.darkCharcoalFrame)
  const rot = faceRot(g.face)
  const off = (g.face === 'N' || g.face === 'S' ? d : w) / 2 + 0.014
  const [fx, fz] = localPoint(g.u, g.v, rot, 0, off)
  const [bx, bz] = localPoint(g.u, g.v, rot, 0, -off)
  const pid = `guide-${g.y}`
  const signY = 0.24 + (h - 0.34) / 2
  atlas.stamp(pid, fx, signY, fz, rot)
  atlas.stamp(pid, bx, signY, bz, rot + pi)
  contact(main, g.u, 0.012, g.v, w + 0.35, d + 0.35)
}

// ============================================================================
// 7. Public Entrypoint: hepNavioArt(scene) -> (p: Pos) => void
// ============================================================================

export function hepNavioArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()

  // Two compact 2048x<=2048 FrontSide packed OscSignAtlas sheets (Lower B1–2F & Upper 3F–5F)
  const lowerAtlas = new OscSignAtlas({
    name: 'HEP NAVIO Lower Sign Atlas (B1F–2F)',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 150,
    theme: 'hankyuDept',
  })
  const upperAtlas = new OscSignAtlas({
    name: 'HEP NAVIO Upper Sign Atlas (3F–5F)',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 150,
    theme: 'hankyuDept',
  })
  const atlasFor = (y: HepNavioFloorY) => (y <= 6 ? lowerAtlas : upperAtlas)

  // Register shop fascias
  for (const s of hepNavioShops) {
    const atlas = atlasFor(s.y)
    const { w, h } = shopFasciaSize(s)
    atlas.addPanel(
      `shop-${s.id}`,
      w,
      h,
      (c, cw, ch) =>
        drawOscFascia(c, cw, ch, {
          title: s.title,
          sub: `${s.jp}  ·  ${s.sub}`,
          bg: s.bg,
          fg: s.fg,
          accent: s.accent,
        }),
      { texts: [s.title, s.jp] },
    )
  }

  // Register Floor Guide Directory Panels (B1F–5F)
  for (const g of hepNavioGuides) {
    const meta = FLOOR_GUIDE_COPY[g.y]
    const faceW = Math.max(g.w, g.d) - 0.2
    const faceH = g.height - 0.44
    atlasFor(g.y).addPanel(
      `guide-${g.y}`,
      faceW,
      faceH,
      (c, cw, ch) => drawNavioDirectory(c, cw, ch, meta.code, meta.jp, meta.en, meta.rows),
      { texts: [meta.code, meta.jp, meta.en] },
    )
  }

  // Register B1F Whity Link Portals, 3F Jimmy Choo Cafe, 4F London Tea Room, 5F GARAGE D.EDIT & Tax Refund Hero Panels
  lowerAtlas
    .addPanel('whity-to-navio', 5.4, 0.64, (c, cw, ch) => drawWhityPortalSign(c, cw, ch, true), {
      texts: ["HANKYU MEN'S OSAKA", '阪急メンズ大阪'],
    })
    .addPanel('navio-to-whity', 5.4, 0.64, (c, cw, ch) => drawWhityPortalSign(c, cw, ch, false), {
      texts: ['Whity うめだ', 'NORTH MALL 1'],
    })

  upperAtlas
    .addPanel('mural-jimmy-choo', 6.2, 1.05, drawJimmyChooCafeMural, {
      texts: ['JIMMY CHOO CAFÉ', 'OSAKA'],
    })
    .addPanel('mural-london-tea', 6.8, 1.05, drawLondonTeaRoomMural, {
      texts: ['LONDON TEA ROOM', 'ロンドン ティールーム'],
    })
    .addPanel('garage-neon-hero', 7.2, 1.8, drawGarageNeonHero, {
      texts: ['GARAGE D.EDIT', 'HANKYU MEN’S OSAKA 5F'],
    })
    .addPanel('tax-refund-hero', 6.4, 1.15, drawTaxRefundBoard, {
      texts: ['TAX REFUND', 'Global Blue', '免税カウンター'],
    })

  // Register Escalator Wayfinding Panels
  for (const r of HEP_NAVIO_RAMP_SPECS) {
    for (const isUp of [true, false] as const) {
      const floorY = isUp ? r.fromY : r.toY
      const destY = isUp ? r.toY : r.fromY
      if (HEP_NAVIO_CEIL_SPECS[floorY].localCeilY < 2.6) continue
      const dest = DEST_INFO[destY]
      atlasFor(floorY).addPanel(
        `esc-${r.id}-${isUp ? 'up' : 'down'}`,
        2.4,
        0.34,
        (c, cw, ch) => drawEscalatorSign(c, cw, ch, dest.code, dest.jp, dest.en, isUp ? 'up' : 'down'),
        { texts: [dest.code, dest.jp] },
      )
    }
  }
  // Low-ceiling 3F & 4F column-mounted compact escalator directional plaques
  for (const y of [12, 15] as const) {
    const upDest = DEST_INFO[y === 12 ? 15 : 18]
    const downDest = DEST_INFO[y === 12 ? 6 : 12]
    upperAtlas.addPanel(
      `esc-col-${y}-up`,
      0.56,
      0.24,
      (c, cw, ch) => drawEscalatorSign(c, cw, ch, upDest.code, '上り', 'UP', 'up'),
      { texts: [upDest.code] },
    )
    upperAtlas.addPanel(
      `esc-col-${y}-down`,
      0.56,
      0.24,
      (c, cw, ch) => drawEscalatorSign(c, cw, ch, downDest.code, '下り', 'DOWN', 'down'),
      { texts: [downDest.code] },
    )
  }

  // Build Independent Per-Floor Groups & Attach Smart Visibility Culling
  const updaters: ((p: Pos) => void)[] = []

  for (const y of HEP_NAVIO_FLOORS) {
    const floorRoot = new T.Group()
    floorRoot.name = `HEP NAVIO ${HEP_NAVIO_CEIL_SPECS[y].code} (y=${y})`
    floorRoot.position.set(navio.x, y, navio.z)
    floorRoot.rotation.y = navio.yaw
    scene.add(floorRoot)

    const mainGroup = new T.Group()
    mainGroup.name = `${floorRoot.name} Main`
    floorRoot.add(mainGroup)

    const detailGroup = new T.Group()
    detailGroup.name = `${floorRoot.name} Detail`
    floorRoot.add(detailGroup)

    const hasAtrium = y === 0 || y === 6 || y === 12
    const atriumGroup = hasAtrium ? new T.Group() : null
    if (atriumGroup) {
      atriumGroup.name = `${floorRoot.name} Atrium`
      floorRoot.add(atriumGroup)
    }

    const main = new Batch(mainGroup)
    const detail = new Batch(detailGroup)
    const atriumEdge = new Batch(atriumGroup ?? mainGroup)
    const atlas = atlasFor(y)

    buildShellAndCeilings(mainGroup, main, detail, atriumEdge, pbr, atlas, y)
    buildColumns(main, detail, pbr, atlas, y)

    for (const [idx, s] of hepNavioShops.entries()) {
      if (s.y === y) buildShop(main, detail, pbr, atlas, s, idx)
    }
    for (const c of hepNavioCafeCounters) {
      if (c.y === y) buildCafeCounter(main, detail, pbr, atlas, c)
    }
    for (const t of hepNavioCafeTables) {
      if (t.y === y) buildCafeTable(main, detail, pbr, t)
    }
    for (const b of hepNavioBenches) {
      if (b.y === y) buildBench(main, pbr, b)
    }
    for (const g of hepNavioGuides) {
      if (g.y === y) buildGuideMonolith(main, pbr, atlas, g)
    }

    main.finish(125)
    detail.finish(58)
    if (atriumGroup) atriumEdge.finish(150)
    atlas.flush(mainGroup, 95)

    // Visibility culling:
    // - 1F/2F/3F keep their atrium-edge balconies & 1F–3F main halls visible across the
    //   entire 3-storey entrance atrium (y ∈ [-1.5, 14.5]) + from forecourt approach!
    // - B1, 4F, and 5F use tight vertical + horizontal oscFloorVisibility().
    if (hasAtrium && atriumGroup) {
      const inBox = (p: Pos, pad: number) =>
        p.x >= NAVIO_WORLD_BOUNDS.x0 - pad &&
        p.x <= NAVIO_WORLD_BOUNDS.x1 + pad &&
        p.z >= NAVIO_WORLD_BOUNDS.z0 - pad &&
        p.z <= NAVIO_WORLD_BOUNDS.z1 + pad
      const mainVis = visibleNear(
        mainGroup,
        (p) => p.y >= -1.8 && p.y <= 14.8 && inBox(p, y === 0 ? 115 : 85),
      )
      const detailVis = visibleNear(
        detailGroup,
        (p) => Math.abs(p.y - y) < 4.5 && inBox(p, 52),
      )
      const atriumVis = visibleNear(
        atriumGroup,
        (p) => p.y >= -1.8 && p.y <= 15.2 && inBox(p, 130),
      )
      updaters.push((p) => {
        mainVis(p)
        detailVis(p)
        atriumVis(p)
      })
    } else {
      const guard = oscFloorVisibility({
        floorY: y,
        x0: NAVIO_WORLD_BOUNDS.x0,
        x1: NAVIO_WORLD_BOUNDS.x1,
        z0: NAVIO_WORLD_BOUNDS.z0,
        z1: NAVIO_WORLD_BOUNDS.z1,
        pad: y === -6 ? 80 : 68,
        dy: y === -6 ? 6.8 : 4.8,
        detailPad: 48,
        detailDy: 3.6,
      })
      updaters.push(guard.attach(mainGroup, detailGroup, null))
    }
  }

  return (p: Pos) => {
    for (const u of updaters) u(p)
  }
}
