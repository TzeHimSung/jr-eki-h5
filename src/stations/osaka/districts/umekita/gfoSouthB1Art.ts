import * as T from 'three'
import { Batch, glow, label, random, solid, steel } from '../../../../core/art.ts'
import type { Point, Pos } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { umedaHangingSign, type Ink } from '../../signage/index.ts'
import {
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
  type OscRetailPbrPalette,
} from '../oscSharedArt.ts'
import { GFO_LIFT_SHAFTS, GFO_SLAB_METRICS, southWing } from './gfoCoreLayout.ts'
import {
  GFO_SOUTH_B1_ESCALATOR,
  GFO_SOUTH_B1_Y,
  KEYUCA_VESTIBULE_CENTER,
  KEYUCA_ZONE_BOUNDS,
  RIKURO_TREE_COLUMN_CENTER,
  RIKURO_ZONE_BOUNDS,
  SOUTH_B1_INTERIOR_RING,
  SOUTH_B1_OPEN_PORTAL_EDGES,
  gfoSouthB1Fixtures,
  type GfoSouthB1FixtureSpec,
} from './gfoSouthB1Layout.ts'

// ============================================================================
// Phase 1A — Grand Front Osaka South Building B1F (2026-12-15 18:18 JST)
// 4K Architectural, Retail & Walk-In Flagship Visual Builder
//
// Rendering, Shader, VRAM & Coplanar Guardrails:
//   - ZERO new custom onBeforeCompile shaders (resident === 124 invariant):
//     strictly reuses oscRetailPbr(), OscSignAtlas (strictly 2 packed FrontSide
//     sheets <= 2048 x 1536, auto-disposed on resetArt()), umedaHangingSign(),
//     and core/art.ts (solid, steel, glow). NEVER imports core/art.ts glass!
//   - ZERO DoubleSide meshes anywhere (paired FrontSide faces on blades/plaque).
//   - ZERO coplanar overlaps:
//       * Base diagonal-joint stone floor plane at y = -5.982 (world-meter UVs)
//       * Disjoint oak runner / terrazzo / cafe carpet / KEYUCA oak at y = -5.974
//       * Flush bronze threshold strips at y = -5.970
//       * All walls, piers, columns, counters & furniture start at BASE_Y = -5.966
//       * Ceiling plane at y = -1.82 (cleanly below slabBottomY = -0.48), cut out
//         over southB1To1f escalator well & both South lift shafts!
//   - Matte non-black dark finishes (never double-darkens pbr.darkCharcoalFrame
//     or pbr.walnut), recessed staff zones behind counters (0 waist clipping),
//     and strict oscFloorVisibility(floorY = -6, dy = 4.6) culling.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

const Y0 = GFO_SOUTH_B1_Y // -6.0
const STONE_Y = Y0 + 0.018 // -5.982 (base diagonal beige tile plane)
const INLAY_Y = Y0 + 0.026 // -5.974 (disjoint +8 mm above base stone)
const TRIM_Y = Y0 + 0.03 // -5.970 (disjoint bronze threshold strips)
const BASE_Y = Y0 + 0.034 // -5.966 (all structures start strictly above floors)
const CEIL_Y = GFO_SLAB_METRICS.B1.ceilingY! // -1.82 (cleanly below slabBottomY = -0.48)

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const fineCylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 32)
const sphereGeo = new T.SphereGeometry(0.5, 14, 10)

function rectRing(u0: number, u1: number, v0: number, v1: number): Point[] {
  return [
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ]
}

/**
 * World-meter tiled upward-facing ShapeGeometry (FrontSide +Y, 0 UV stretch).
 * Optional uvAngle rotates tile joints cleanly (e.g., Math.PI / 4 for authentic
 * diagonal beige concourse tiles matching b1f_south_horiuchi_cellar_02.jpg!).
 */
function makeUpShape(
  ring: readonly Point[],
  holes: readonly (readonly Point[])[] = [],
  tileMeters = 2.4,
  uvAngle = 0,
): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([u, v]) => new T.Vector2(u, -v)))
  for (const h of holes) shape.holes.push(new T.Path(h.map(([u, v]) => new T.Vector2(u, -v))))
  const geo = new T.ShapeGeometry(shape)
  if (tileMeters > 0) {
    const cosA = Math.cos(uvAngle)
    const sinA = Math.sin(uvAngle)
    const uv = geo.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < uv.count; i++) {
      const x = uv.getX(i)
      const y = uv.getY(i)
      const rx = x * cosA - y * sinA
      const ry = x * sinA + y * cosA
      uv.setXY(i, rx / tileMeters, ry / tileMeters)
    }
    uv.needsUpdate = true
  }
  return geo
}

/** Downward-facing ceiling ShapeGeometry (FrontSide -Y, 0 DoubleSide). */
function makeDownShape(ring: readonly Point[], holes: readonly (readonly Point[])[] = []): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([u, v]) => new T.Vector2(u, v)))
  for (const h of holes) shape.holes.push(new T.Path(h.map(([u, v]) => new T.Vector2(u, v))))
  return new T.ShapeGeometry(shape)
}

const ESC_WELL_HOLE = rectRing(
  GFO_SOUTH_B1_ESCALATOR.u0 - GFO_SOUTH_B1_ESCALATOR.halfWidth - 0.1,
  GFO_SOUTH_B1_ESCALATOR.u0 + GFO_SOUTH_B1_ESCALATOR.halfWidth + 0.1,
  GFO_SOUTH_B1_ESCALATOR.v0 - 0.15,
  GFO_SOUTH_B1_ESCALATOR.v1 + 0.15,
)

const SOUTH_LIFT_HOLE = rectRing(
  GFO_LIFT_SHAFTS.grandFrontSouthLift.shaftBox.u0 - 0.04,
  GFO_LIFT_SHAFTS.grandFrontSouthLift.shaftBox.u1 + 0.04,
  GFO_LIFT_SHAFTS.grandFrontSouthLift.shaftBox.v0 - 0.04,
  GFO_LIFT_SHAFTS.grandFrontSouthLift.shaftBox.v1 + 0.04,
)

const EAST_LIFT_HOLE = rectRing(
  GFO_LIFT_SHAFTS.gfoSouthEastLift.shaftBox.u0 - 0.04,
  GFO_LIFT_SHAFTS.gfoSouthEastLift.shaftBox.u1 + 0.04,
  GFO_LIFT_SHAFTS.gfoSouthEastLift.shaftBox.v0 - 0.04,
  GFO_LIFT_SHAFTS.gfoSouthEastLift.shaftBox.v1 + 0.04,
)

// ----------------------------------------------------------------------------
// 1. Packed Signage Atlases (Strictly 2 Sheets <= 2048 x 1536, FrontSide,
//    0 forbidden bare numbers 36-46 / 56-58 in texts!)
// ----------------------------------------------------------------------------

function drawRikuroChefEmblem(c: Ink, cx: number, cy: number, r: number, stroke = '#1c1917') {
  c.save()
  c.strokeStyle = stroke
  c.fillStyle = stroke
  c.lineWidth = Math.max(2.5, r * 0.095)
  c.lineCap = 'round'
  c.lineJoin = 'round'

  // Puffy chef toque hat (iconic silhouette from b1f_south_rikuro_corridor_02.jpg)
  c.beginPath()
  c.moveTo(cx - r * 0.44, cy - r * 0.16)
  c.lineTo(cx - r * 0.42, cy - r * 0.62)
  c.quadraticCurveTo(cx - r * 0.56, cy - r * 0.92, cx - r * 0.14, cy - r * 0.88)
  c.quadraticCurveTo(cx + r * 0.05, cy - r * 1.02, cx + r * 0.28, cy - r * 0.84)
  c.quadraticCurveTo(cx + r * 0.62, cy - r * 0.82, cx + r * 0.44, cy - r * 0.52)
  c.lineTo(cx + r * 0.42, cy - r * 0.16)
  c.closePath()
  c.stroke()
  // Hat band line
  c.beginPath()
  c.moveTo(cx - r * 0.26, cy - r * 0.44)
  c.lineTo(cx + r * 0.26, cy - r * 0.44)
  c.stroke()

  // Warm smiling face outline & curly fringe
  c.beginPath()
  c.moveTo(cx - r * 0.4, cy - r * 0.16)
  c.quadraticCurveTo(cx - r * 0.44, cy + r * 0.32, cx - r * 0.18, cy + r * 0.56)
  c.quadraticCurveTo(cx + r * 0.05, cy + r * 0.68, cx + r * 0.32, cy + r * 0.48)
  c.quadraticCurveTo(cx + r * 0.5, cy + r * 0.24, cx + r * 0.42, cy - r * 0.14)
  c.stroke()

  // Happy squinting eyes (^ ^) & handlebar moustache
  for (const sx of [-0.18, 0.16]) {
    c.beginPath()
    c.moveTo(cx + (sx - 0.09) * r, cy + r * 0.08)
    c.lineTo(cx + sx * r, cy - r * 0.02)
    c.lineTo(cx + (sx + 0.09) * r, cy + r * 0.08)
    c.stroke()
  }
  c.beginPath()
  c.moveTo(cx - r * 0.28, cy + r * 0.34)
  c.quadraticCurveTo(cx - r * 0.1, cy + r * 0.18, cx, cy + r * 0.32)
  c.quadraticCurveTo(cx + r * 0.12, cy + r * 0.18, cx + r * 0.28, cy + r * 0.34)
  c.quadraticCurveTo(cx + r * 0.12, cy + r * 0.48, cx, cy + r * 0.42)
  c.quadraticCurveTo(cx - r * 0.14, cy + r * 0.48, cx - r * 0.28, cy + r * 0.34)
  c.stroke()

  // Dark chef neckerchief collar
  c.beginPath()
  c.moveTo(cx - r * 0.34, cy + r * 0.58)
  c.lineTo(cx + r * 0.36, cy + r * 0.56)
  c.lineTo(cx + r * 0.12, cy + r * 0.84)
  c.lineTo(cx - r * 0.18, cy + r * 0.82)
  c.closePath()
  c.fill()
  c.restore()
}

function drawArchitecturalConcreteBg(c: Ink, w: number, h: number) {
  // Architectural fair-faced concrete fascia (b1f_south_rikuro_storefront_04.jpg)
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#ebe6dc')
  g.addColorStop(0.28, '#dcd8cf')
  g.addColorStop(1, '#cfc9bf')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)

  // Warm recessed top-cove bounce wash along top edge
  const cove = c.createLinearGradient(0, 0, 0, h * 0.32)
  cove.addColorStop(0, 'rgba(255, 244, 214, 0.72)')
  cove.addColorStop(1, 'rgba(255, 244, 214, 0.0)')
  c.fillStyle = cove
  c.fillRect(0, 0, w, h * 0.32)

  // Crisp vertical formwork panel seams & recessed circular tie-cone dots
  const bays = Math.max(4, Math.round(w / (h * 1.45)))
  const bayW = w / bays
  c.strokeStyle = 'rgba(110, 104, 96, 0.28)'
  c.lineWidth = Math.max(1.5, h * 0.012)
  for (let i = 1; i < bays; i++) {
    const x = i * bayW
    c.beginPath()
    c.moveTo(x, 0)
    c.lineTo(x, h)
    c.stroke()
  }
  c.fillStyle = 'rgba(128, 122, 112, 0.38)'
  for (let i = 0; i < bays; i++) {
    for (const tx of [0.22, 0.78]) {
      for (const ty of [0.24, 0.78]) {
        c.beginPath()
        c.arc(i * bayW + tx * bayW, ty * h, Math.max(2, h * 0.032), 0, pi * 2)
        c.fill()
      }
    }
  }
}

function drawRikuroRoundPlaque(c: Ink, w: number, h: number) {
  // Solid live-edge pale cedar wood disc inside matte-iron rim (b1f_south_rikuro_corridor_02.jpg)
  c.fillStyle = '#242220'
  c.fillRect(0, 0, w, h)
  const cx = w * 0.5
  const cy = h * 0.5
  const r = Math.min(w, h) * 0.45

  // Outer dark-bronze bezel
  c.fillStyle = '#332f2b'
  c.beginPath()
  c.arc(cx, cy, r * 1.04, 0, pi * 2)
  c.fill()

  // Warm pale cedar timber face with organic elliptical wood-grain rings
  c.save()
  c.beginPath()
  c.arc(cx, cy, r * 0.94, 0, pi * 2)
  c.clip()
  const wood = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r)
  wood.addColorStop(0, '#edd6b0')
  wood.addColorStop(0.5, '#e2c191')
  wood.addColorStop(1, '#d4ac76')
  c.fillStyle = wood
  c.fillRect(0, 0, w, h)

  c.strokeStyle = 'rgba(136, 92, 48, 0.24)'
  c.lineWidth = Math.max(1.5, r * 0.022)
  for (let k = 1; k <= 9; k++) {
    c.beginPath()
    c.ellipse(cx + r * 0.16, cy - r * 0.08, r * (0.14 * k), r * (0.1 * k), -0.35, 0, pi * 2)
    c.stroke()
  }
  // Bark edge accent on top-right
  c.fillStyle = '#8b5c34'
  c.beginPath()
  c.moveTo(cx + r * 0.25, cy - r)
  c.quadraticCurveTo(cx + r * 0.62, cy - r * 0.58, cx + r, cy - r * 0.12)
  c.lineTo(cx + r, cy - r)
  c.closePath()
  c.fill()
  c.restore()

  drawRikuroChefEmblem(c, cx - r * 0.04, cy - r * 0.04, r * 0.64, '#1b1815')
  label(c, 'Rikuro', cx + r * 0.34, cy + r * 0.52, r * 0.22, '#241e19', 700, 'center', r * 0.56)
}

function drawRikuroMenuBoard(
  c: Ink,
  w: number,
  h: number,
  heading: string,
  items: readonly [title: string, price: string, swatch: string][],
) {
  c.fillStyle = '#201e1c'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#d4a65a'
  c.fillRect(0, 0, w, Math.max(3, h * 0.055))
  label(c, heading, w * 0.5, h * 0.22, h * 0.22, '#fff7e6', 780, 'center', w * 0.92)
  const colW = w / items.length
  items.forEach(([title, price, swatch], i) => {
    const cx = (i + 0.5) * colW
    // Golden pastry icon disc
    c.fillStyle = swatch
    c.beginPath()
    c.arc(cx - colW * 0.28, h * 0.66, h * 0.18, 0, pi * 2)
    c.fill()
    label(c, title, cx + colW * 0.09, h * 0.56, h * 0.19, '#f6efe0', 700, 'center', colW * 0.58)
    label(c, price, cx + colW * 0.09, h * 0.81, h * 0.21, '#f4cf7a', 800, 'center', colW * 0.58)
  })
}

function drawKeyucaGridBanner(c: Ink, w: number, h: number) {
  // Backlit white architectural grid fascia & clean geometric KEYUCA letters
  // (b1f_south_keyuca_flagship_01.jpg)
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#3a3734')
  g.addColorStop(0.5, '#46413b')
  g.addColorStop(1, '#34312e')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)

  // Subtle architectural white mounting grid lines behind the luminous letters
  c.strokeStyle = 'rgba(255, 255, 255, 0.34)'
  c.lineWidth = Math.max(2, h * 0.02)
  for (let i = 1; i < 6; i++) {
    const x = (i / 6) * w
    c.beginPath()
    c.moveTo(x, h * 0.08)
    c.lineTo(x, h * 0.92)
    c.stroke()
  }
  c.beginPath()
  c.moveTo(w * 0.06, h * 0.5)
  c.lineTo(w * 0.94, h * 0.5)
  c.stroke()

  // Crisp glowing white geometric KEYUCA wordmark
  label(c, 'K E Y U C A', w * 0.5, h * 0.52, h * 0.64, '#ffffff', 620, 'center', w * 0.86)
}

function drawBoutiqueFascia(c: Ink, w: number, h: number, f: GfoSouthB1FixtureSpec) {
  const t = f.tenant!
  c.fillStyle = t.bg
  c.fillRect(0, 0, w, h)

  if (t.style === 'postOffice') {
    // Official Japan Post red header with crisp white 〒 emblem
    c.fillStyle = '#ffffff'
    c.fillRect(0, h - Math.max(4, h * 0.09), w, Math.max(4, h * 0.09))
    label(c, '〒', w * 0.11, h * 0.5, h * 0.62, '#ffffff', 820, 'center', w * 0.14)
    label(c, 'グランフロント大阪郵便局・ATM', w * 0.56, h * 0.39, h * 0.34, '#ffffff', 800, 'center', w * 0.78)
    label(c, 'JAPAN POST OFFICE & BANK ATM', w * 0.56, h * 0.74, h * 0.19, '#ffecec', 620, 'center', w * 0.78)
    return
  }

  if (t.style === 'horiuchi') {
    // Bright gallery-white plaster & soft Nara citrus-gold pattern (b1f_south_horiuchi_cellar_02.jpg)
    c.fillStyle = '#f2e4bd'
    for (let x = w * 0.04; x < w * 0.96; x += w * 0.08) {
      c.fillRect(x, h * 0.12, w * 0.045, h * 0.16)
    }
    c.fillStyle = t.accent
    c.fillRect(0, h - Math.max(3, h * 0.06), w, Math.max(3, h * 0.06))
    label(c, t.jp, w * 0.5, h * 0.48, h * 0.4, t.fg, 760, 'center', w * 0.84)
    label(c, t.sub, w * 0.5, h * 0.81, h * 0.18, '#665b4a', 580, 'center', w * 0.86)
    return
  }

  const barH = Math.max(3, Math.round(h * 0.075))
  c.fillStyle = t.accent
  c.fillRect(0, 0, w, barH)
  c.fillRect(0, h - barH, w, barH)

  if (t.style === 'ginNoMori') {
    c.strokeStyle = t.accent
    c.lineWidth = Math.max(2, h * 0.025)
    c.strokeRect(w * 0.03, h * 0.14, w * 0.94, h * 0.72)
  }

  label(c, t.jp, w * 0.5, h * 0.42, h * 0.38, t.fg, 760, 'center', w * 0.86)
  label(c, t.sub, w * 0.5, h * 0.77, h * 0.175, t.fg, 540, 'center', w * 0.86)
}

function createGfoSouthB1Atlases() {
  // Atlas 1: Hero Flagships (Rikuro Cheesecake / Cafe fika + KEYUCA Flagship)
  const atlasFlagships = new OscSignAtlas({
    name: 'GFO South B1 Flagships Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1536,
    pxPerMeter: 118,
    maxPanelW: 1152,
    maxPanelH: 384,
    lit: true,
    theme: 'grandFront',
  })

  // Exposed-concrete Rikuro bakery fascia with recessed warm cove & dark 3D-style lettering
  atlasFlagships.addPanel(
    'rikuroConcreteFascia',
    15.6,
    0.78,
    (c, w, h) => {
      drawArchitecturalConcreteBg(c, w, h)
      drawRikuroChefEmblem(c, w * 0.25, h * 0.54, h * 0.37, '#191715')
      // Crisp dark lettering with subtle cast shadow for 3D dimensional depth
      label(c, 'りくろーおじさんの店。', w * 0.56, h * 0.55, h * 0.48, 'rgba(20,18,16,0.22)', 820, 'center', w * 0.58)
      label(c, 'りくろーおじさんの店。', w * 0.558, h * 0.535, h * 0.48, '#171513', 820, 'center', w * 0.58)
    },
    { pxPerMeter: 96, texts: ['りくろーおじさんの店。'] },
  )

  // Matching exposed-concrete Cafe fika fascia over the north cafe lounge
  atlasFlagships.addPanel(
    'rikuroFikaFascia',
    14.0,
    0.78,
    (c, w, h) => {
      drawArchitecturalConcreteBg(c, w, h)
      label(c, '陸カフェ fika', w * 0.5, h * 0.44, h * 0.42, '#1d1916', 740, 'center', w * 0.72)
      label(c, 'RIKU CAFE FIKA  ·  BAKERY & COFFEE LOUNGE', w * 0.5, h * 0.79, h * 0.16, '#4f463d', 600, 'center', w * 0.78)
    },
    { pxPerMeter: 96, texts: ['陸カフェ fika', 'RIKU CAFE FIKA'] },
  )

  // Round solid-wood projecting Rikuro blade plaque (b1f_south_rikuro_corridor_02.jpg)
  atlasFlagships.addPanel('rikuroRoundPlaque', 0.72, 0.72, drawRikuroRoundPlaque, {
    pxPerMeter: 280,
    texts: ['Rikuro'],
  })

  // Hanging dark menu boards inside Rikuro bakery & espresso bar
  atlasFlagships.addPanel(
    'rikuroMenuCheesecake',
    2.2,
    0.72,
    (c, w, h) =>
      drawRikuroMenuBoard(c, w, h, '焼きたてチーズケーキ  FRESHLY BAKED', [
        ['焼きたてチーズケーキ', '¥1,065', '#e8b454'],
        ['アップルパイ', '¥1,580', '#d69042'],
      ]),
    { pxPerMeter: 180, texts: ['焼きたてチーズケーキ', 'アップルパイ'] },
  )

  atlasFlagships.addPanel(
    'rikuroMenuSavory',
    2.2,
    0.72,
    (c, w, h) =>
      drawRikuroMenuBoard(c, w, h, 'りくろーのパン・サンド  BAKERY', [
        ['玉子焼きサンド', '¥370', '#f4d268'],
        ['ビーフカレーパン', '¥255', '#c87236'],
      ]),
    { pxPerMeter: 180, texts: ['玉子焼きサンド', 'ビーフカレーパン'] },
  )

  atlasFlagships.addPanel(
    'rikuroMenuCafe',
    2.2,
    0.72,
    (c, w, h) =>
      drawRikuroMenuBoard(c, w, h, '陸カフェ fika  DRINK & FIKA', [
        ['ブレンドコーヒー', '¥480', '#704426'],
        ['ガーデンソフト', '¥380', '#f6efe0'],
      ]),
    { pxPerMeter: 180, texts: ['陸カフェ fika', 'ブレンドコーヒー', 'ガーデンソフト'] },
  )

  atlasFlagships.addPanel(
    'rikuroKitchenHeader',
    3.6,
    0.42,
    (c, w, h) => {
      c.fillStyle = '#f3ece0'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#c83e2b'
      c.fillRect(0, h - Math.max(3, h * 0.08), w, Math.max(3, h * 0.08))
      label(c, '焼きたて工房  ·  りくろーおじさんの店', w * 0.5, h * 0.5, h * 0.5, '#2b2019', 780, 'center', w * 0.9)
    },
    { pxPerMeter: 160, texts: ['焼きたて工房', 'りくろーおじさんの店'] },
  )

  // KEYUCA backlit white grid sign & interior flagship department plaques
  atlasFlagships.addPanel('keyucaGridSign', 5.2, 0.96, drawKeyucaGridBanner, {
    pxPerMeter: 165,
    texts: ['KEYUCA'],
  })

  atlasFlagships.addPanel(
    'keyucaVestibuleSign',
    3.2,
    0.64,
    (c, w, h) => {
      c.fillStyle = '#f5f2eb'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#c4a678'
      c.fillRect(0, 0, w, Math.max(3, h * 0.07))
      label(c, 'KEYUCA', w * 0.5, h * 0.42, h * 0.44, '#242220', 700, 'center', w * 0.8)
      label(c, 'GRAND FRONT OSAKA  ·  FURNITURE · HOMEWARE · APPAREL', w * 0.5, h * 0.78, h * 0.165, '#645c52', 560, 'center', w * 0.92)
    },
    { pxPerMeter: 160, texts: ['KEYUCA', 'GRAND FRONT OSAKA'] },
  )

  // Atlas 2: 6 Verified South B1 Boutiques + Blade Signs + ATM Screen + Directory & Portal Sign
  const atlasShops = new OscSignAtlas({
    name: 'GFO South B1 Shops & Directory Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1536,
    pxPerMeter: 120,
    maxPanelW: 896,
    maxPanelH: 384,
    lit: true,
    theme: 'grandFront',
  })

  for (const f of gfoSouthB1Fixtures) {
    if (!f.tenant) continue
    const span = Math.max(4.4, Math.min(11.6, f.v1 - f.v0 - 0.8))
    atlasShops.addPanel(
      `fascia_${f.id}`,
      span,
      0.76,
      (c, w, h) => drawBoutiqueFascia(c, w, h, f),
      { texts: [f.tenant.jp, f.tenant.en] },
    )
    if (f.tenant.bladeText) {
      const t = f.tenant
      const bladeText = f.tenant.bladeText
      atlasShops.addPanel(
        `blade_${f.id}`,
        0.72,
        0.54,
        (c, w, h) => {
          c.fillStyle = t.bladeBg ?? '#ffffff'
          c.fillRect(0, 0, w, h)
          c.strokeStyle = t.accent
          c.lineWidth = Math.max(3, h * 0.06)
          c.strokeRect(4, 4, w - 8, h - 8)
          label(c, bladeText, w * 0.5, h * 0.52, h * 0.34, t.bladeFg ?? '#22201d', 780, 'center', w * 0.86)
        },
        { pxPerMeter: 210, texts: [bladeText] },
      )
    }
  }

  // Japan Post Bank ATM screen
  atlasShops.addPanel(
    'atmScreen',
    0.54,
    0.42,
    (c, w, h) => {
      c.fillStyle = '#0e7c44'
      c.fillRect(0, 0, w, h * 0.28)
      c.fillStyle = '#f4faf6'
      c.fillRect(0, h * 0.28, w, h * 0.72)
      label(c, 'ゆうちょ銀行 ATM', w * 0.5, h * 0.15, h * 0.18, '#ffffff', 760, 'center', w * 0.9)
      label(c, 'いらっしゃいませ', w * 0.5, h * 0.54, h * 0.16, '#145232', 700, 'center', w * 0.88)
      label(c, 'JAPAN POST BANK · CARD / CASH', w * 0.5, h * 0.79, h * 0.11, '#36604a', 600, 'center', w * 0.88)
    },
    { pxPerMeter: 240, texts: ['ゆうちょ銀行 ATM', 'JAPAN POST BANK'] },
  )

  // North promenade architectural directory & North Building vertical-transfer guide
  atlasShops.addPanel(
    'southB1NorthDirectory',
    5.4,
    1.65,
    (c, w, h) => {
      c.fillStyle = '#242220'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#c8a66e'
      c.fillRect(0, 0, w, Math.max(4, h * 0.045))
      c.fillRect(0, h - Math.max(4, h * 0.035), w, Math.max(4, h * 0.035))
      label(c, 'GRAND FRONT OSAKA  南館 B1F  FLOOR GUIDE', w * 0.05, h * 0.18, h * 0.145, '#fff8eb', 780, 'left', w * 0.9)
      c.fillStyle = '#403b35'
      c.fillRect(w * 0.05, h * 0.29, w * 0.9, Math.max(2, h * 0.012))
      label(
        c,
        'りくろーおじさんの店 / 陸カフェfika  ·  KEYUCA  ·  堀内果実園  ·  GIN NO MORI  ·  治一郎',
        w * 0.05,
        h * 0.43,
        h * 0.1,
        '#f2e3c4',
        660,
        'left',
        w * 0.9,
      )
      label(
        c,
        'fiveran osaka coffee BASE  ·  マルモキッチン  ·  グランフロント大阪郵便局・ATM',
        w * 0.05,
        h * 0.57,
        h * 0.1,
        '#dfd5c2',
        600,
        'left',
        w * 0.9,
      )
      c.fillStyle = '#38342f'
      c.fillRect(w * 0.05, h * 0.67, w * 0.9, Math.max(2, h * 0.01))
      label(
        c,
        '↑ 北館へは 1F・2F 連絡デッキをご利用ください（B1 非直通）',
        w * 0.05,
        h * 0.78,
        h * 0.095,
        '#ffd98c',
        700,
        'left',
        w * 0.9,
      )
      label(
        c,
        'For North Building, please use 1F / 2F Skybridge via Lift or Escalator  ·  ↓ Umekita Cellar / JR Osaka Station',
        w * 0.05,
        h * 0.9,
        h * 0.078,
        '#d2cdc4',
        540,
        'left',
        w * 0.9,
      )
    },
    {
      pxPerMeter: 145,
      texts: [
        'GRAND FRONT OSAKA 南館 B1F',
        'りくろーおじさんの店',
        'KEYUCA',
        'For North Building, please use 1F / 2F Skybridge',
      ],
    },
  )

  // Overhead lintel header at the Umekita Cellar <-> South B1 seamless link
  atlasShops.addPanel(
    'cellarPortalHeader',
    4.8,
    0.66,
    (c, w, h) => {
      c.fillStyle = '#252320'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#d4b47c'
      c.fillRect(0, 0, w, Math.max(3, h * 0.07))
      label(c, 'GRAND FRONT OSAKA  南館 B1F  SOUTH BUILDING', w * 0.5, h * 0.4, h * 0.34, '#fff8eb', 780, 'center', w * 0.92)
      label(
        c,
        'りくろーおじさんの店 / 陸カフェfika  ·  KEYUCA  ·  うめきたセラー直結',
        w * 0.5,
        h * 0.77,
        h * 0.2,
        '#e5d2ad',
        580,
        'center',
        w * 0.92,
      )
    },
    { pxPerMeter: 140, texts: ['GRAND FRONT OSAKA 南館 B1F', 'うめきたセラー直結'] },
  )

  return { atlasFlagships, atlasShops }
}

// ----------------------------------------------------------------------------
// 2. Floor Architecture (World-Meter Tiled, Strictly Non-Overlapping Strata!)
//    - Base diagonal-joint beige stone at y = -5.982 (b1f_south_horiuchi_cellar_02.jpg)
//    - Disjoint pale ash-oak plank runner, Rikuro terrazzo/carpet & KEYUCA blonde
//      oak at y = -5.974 (+8 mm -> 0 coplanar!)
//    - Flush bronze threshold strips at y = -5.970
// ----------------------------------------------------------------------------

function buildFloorSystem(main: Batch, pbr: OscRetailPbrPalette) {
  // A. Base diagonal-joint warm beige porcelain stone spanning full interior ring
  const baseGeo = makeUpShape(SOUTH_B1_INTERIOR_RING, [], 2.4, pi / 4)
  main.block(0, STONE_Y, 0, 1, 1, 1, 0xf3ece0, pbr.champagneLimestone, 0, -halfPi, 0, baseGeo)

  // B. Central & SW Gallery Pale Nordic Ash-Oak Plank Floor Transition (y = -5.974)
  //    Cleanly parted around southB1To1f escalator well & both lift shafts!
  const oakSpineRing: Point[] = [
    [-11.8, -12.0],
    [3.8, -12.0],
    [3.8, -104.5],
    [-14.5, -104.5],
    [-14.5, -62.5],
    [-25.5, -62.5],
    [-25.5, -36.5],
    [-19.5, -24.0],
  ]
  const oakGeo = makeUpShape(oakSpineRing, [ESC_WELL_HOLE], 2.6, 0)
  main.block(0, INLAY_Y, 0, 1, 1, 1, 0xebe2d0, pbr.travertine, 0, -halfPi, 0, oakGeo)

  // C. Rikuro Bakery Terrazzo (south) + Cafe fika Warm Matte Oatmeal Carpet (north) — disjoint at v = -25.5!
  const rikuroTerrazzo = makeUpShape(
    rectRing(RIKURO_ZONE_BOUNDS.u0 + 0.15, RIKURO_ZONE_BOUNDS.u1 - 0.1, -25.4, RIKURO_ZONE_BOUNDS.v1 - 0.1),
    [],
    2.2,
    0,
  )
  main.block(0, INLAY_Y, 0, 1, 1, 1, 0xf2eadc, pbr.travertine, 0, -halfPi, 0, rikuroTerrazzo)

  const rikuroCarpet = makeUpShape(
    rectRing(RIKURO_ZONE_BOUNDS.u0 + 0.15, RIKURO_ZONE_BOUNDS.u1 - 0.1, RIKURO_ZONE_BOUNDS.v0 + 0.1, -25.6),
    [],
    3.2,
    0,
  )
  main.block(0, INLAY_Y, 0, 1, 1, 1, 0xcfc0aa, pbr.matteWhiteCeiling, 0, -halfPi, 0, rikuroCarpet)

  // D. KEYUCA 312-Tsubo Natural Pale Bleached-Oak Wide-Plank Showroom Floor (b1f_south_keyuca_flagship_02/03.jpg)
  const keyucaFloor = makeUpShape(
    rectRing(KEYUCA_ZONE_BOUNDS.u0 + 0.1, KEYUCA_ZONE_BOUNDS.u1 - 0.1, KEYUCA_ZONE_BOUNDS.v0 + 0.1, KEYUCA_ZONE_BOUNDS.v1 - 0.1),
    [],
    2.8,
    0,
  )
  main.block(0, INLAY_Y, 0, 1, 1, 1, 0xe7dbc4, pbr.travertine, 0, -halfPi, 0, keyucaFloor)

  // E. Flush brushed-bronze floor threshold strips along Umekita Cellar portal seam (edges 21 & 22)
  wallRuns([...SOUTH_B1_INTERIOR_RING], (mx, mz, yaw, len, edgeIdx) => {
    if (!SOUTH_B1_OPEN_PORTAL_EDGES.includes(edgeIdx)) return
    main.block(mx, TRIM_Y, mz, len, 0.006, 0.14, 0xd8c3a0, pbr.brushedBronze, yaw)
  })
  // Crisp bronze transition strips marking the Rikuro threshold & KEYUCA east/south entrances
  main.block(5.26, TRIM_Y, -21.0, 0.09, 0.006, 45.6, 0xd8c3a0, pbr.brushedBronze)
  main.block(-17.42, TRIM_Y, -92.0, 0.09, 0.006, 5.2, 0xd8c3a0, pbr.brushedBronze)
}

// ----------------------------------------------------------------------------
// 3. Ceiling (y = -1.82 cleanly below slabBottomY = -0.48), Escalator Well
//    Collar, 3000K Recessed Coves, Perimeter Walls & Wayfinding Signs
// ----------------------------------------------------------------------------

function buildCeilingAndPerimeter(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  atlasShops: OscSignAtlas,
) {
  // A. Main matte-white suspended ceiling at y = -1.82 (FrontSide -Y)
  //    Cleanly cuts out southB1To1f escalator well AND both South lift shafts!
  const ceilGeo = makeDownShape(SOUTH_B1_INTERIOR_RING, [ESC_WELL_HOLE, SOUTH_LIFT_HOLE, EAST_LIFT_HOLE])
  main.block(0, CEIL_Y, 0, 1, 1, 1, 0xfaf8f2, pbr.matteWhiteCeiling, 0, halfPi, 0, ceilGeo)

  // B. Escalator Well Architectural Soffit Collar (y in [-1.82, -0.10], cleanly < 1F y = 0!)
  const ewU0 = GFO_SOUTH_B1_ESCALATOR.u0 - GFO_SOUTH_B1_ESCALATOR.halfWidth - 0.1 // -12.02
  const ewU1 = GFO_SOUTH_B1_ESCALATOR.u0 + GFO_SOUTH_B1_ESCALATOR.halfWidth + 0.1 // -8.38
  const ewV0 = GFO_SOUTH_B1_ESCALATOR.v0 - 0.15 // -57.65
  const ewV1 = GFO_SOUTH_B1_ESCALATOR.v1 + 0.15 // -45.35
  const collarH = 1.7
  const collarY = CEIL_Y + collarH * 0.5 + 0.01 // [-1.81, -0.11]
  // West & east side drop-walls
  main.block(ewU0 - 0.08, collarY, (ewV0 + ewV1) * 0.5, 0.14, collarH, ewV1 - ewV0 + 0.3, 0xf4f0e8, pbr.matteWhiteCeiling)
  main.block(ewU1 + 0.08, collarY, (ewV0 + ewV1) * 0.5, 0.14, collarH, ewV1 - ewV0 + 0.3, 0xf4f0e8, pbr.matteWhiteCeiling)
  // North & south end fascias
  main.block((ewU0 + ewU1) * 0.5, collarY, ewV0 - 0.08, ewU1 - ewU0, collarH, 0.14, 0xf4f0e8, pbr.matteWhiteCeiling)
  main.block((ewU0 + ewU1) * 0.5, collarY, ewV1 + 0.08, ewU1 - ewU0, collarH, 0.14, 0xf4f0e8, pbr.matteWhiteCeiling)
  // Warm 3000K recessed cove trim framing the escalator well mouth at y = -1.855
  detail.block(ewU0 - 0.14, CEIL_Y - 0.035, (ewV0 + ewV1) * 0.5, 0.06, 0.03, ewV1 - ewV0 + 0.34, 0xffebc2, glow)
  detail.block(ewU1 + 0.14, CEIL_Y - 0.035, (ewV0 + ewV1) * 0.5, 0.06, 0.03, ewV1 - ewV0 + 0.34, 0xffebc2, glow)
  detail.block((ewU0 + ewU1) * 0.5, CEIL_Y - 0.035, ewV0 - 0.14, ewU1 - ewU0 + 0.24, 0.03, 0.06, 0xffebc2, glow)
  detail.block((ewU0 + ewU1) * 0.5, CEIL_Y - 0.035, ewV1 + 0.14, ewU1 - ewU0 + 0.24, 0.03, 0.06, 0xffebc2, glow)

  // C. Perimeter Enclosure Walls (non-portal edges ONLY) + Cellar Ceiling Step Bulkhead
  const wallH = CEIL_Y - BASE_Y - 0.02 // 4.126 m -> [-5.966, -1.840]
  const wallMidY = BASE_Y + wallH * 0.5
  wallRuns([...SOUTH_B1_INTERIOR_RING], (mx, mz, yaw, len, edgeIdx) => {
    if (SOUTH_B1_OPEN_PORTAL_EDGES.includes(edgeIdx)) {
      // Seal the 12 cm step cleanly between South B1 (-1.82) and Umekita Cellar (-1.70)
      main.block(mx, CEIL_Y + 0.08, mz, len + 0.06, 0.18, 0.14, 0xf4f0e8, pbr.matteWhiteCeiling, yaw)
      detail.block(mx, CEIL_Y - 0.03, mz, len - 0.1, 0.028, 0.06, 0xffebc2, glow, yaw)
      return
    }
    main.block(mx, wallMidY, mz, len + 0.08, wallH, 0.2, 0xeae4da, pbr.champagneLimestone, yaw)
    // Dark bronze baseboard & subtle upper shadow-reveal cornice (strictly inward by 0.11 m -> 0 coplanar!)
    const inX = -Math.sin(yaw) * 0.11
    const inZ = -Math.cos(yaw) * 0.11
    detail.block(mx + inX, BASE_Y + 0.075, mz + inZ, len - 0.08, 0.14, 0.024, 0xffffff, pbr.darkCharcoalFrame, yaw)
    detail.block(mx + inX, CEIL_Y - 0.065, mz + inZ, len - 0.08, 0.04, 0.024, 0xffffff, pbr.darkCharcoalFrame, yaw)
  })

  // D. Umekita Cellar <-> South B1 Threshold Overhead Lintel Sign (v = -0.2, facing SW into Cellar!)
  const pYaw = Math.atan2(-13.44, 19.45) // parallel to main Cellar portal edge 21
  main.block(-5.5, -2.2, -0.3, 4.92, 0.72, 0.14, 0xffffff, pbr.darkCharcoalFrame, pYaw)
  detail.block(-5.5, -1.96, -0.3, 4.6, 0.24, 0.05, 0xffffff, pbr.darkCharcoalFrame, pYaw)
  const nx = Math.sin(pYaw) * 0.095
  const nz = Math.cos(pYaw) * 0.095
  atlasShops.stamp('cellarPortalHeader', -5.5 + nx, -2.2, -0.3 + nz, pYaw)

  // E. 3000K Recessed Linear Ceiling Coves & Paired Warm Downlights along Main Promenade
  //    (Matching b1f_south_horiuchi_cellar_02.jpg bright warm architectural ceiling!)
  for (const covU of [-4.6, 1.8]) {
    // Disjoint linear ceiling cove runs stopping cleanly clear of the north directory & Cellar seam
    for (const [vStart, vEnd] of [
      [-103.5, -73.0],
      [-65.0, -45.5],
      [-43.5, -4.0],
    ] as const) {
      const len = vEnd - vStart
      const cv = (vStart + vEnd) * 0.5
      main.block(covU, CEIL_Y - 0.045, cv, 0.34, 0.07, len, 0xede8df, pbr.matteWhiteCeiling)
      detail.block(covU, CEIL_Y - 0.088, cv, 0.14, 0.02, len - 0.2, 0xffefcf, glow)
    }
  }
  // Paired circular 3000K recessed downlights across concourse & lift plazas
  for (let v = -102; v <= -4; v += 5.4) {
    for (const u of [-1.4, -15.6]) {
      if (u < -13 && v > -26) continue
      if (u > -13 && u < -7 && v > -59 && v < -44) continue
      detail.block(u, CEIL_Y - 0.022, v, 0.18, 0.022, 0.18, 0xfff0cf, glow, 0, 0, 0, cylGeo)
    }
  }
  // Warm lift-lobby ceiling light halos around grandFrontSouthLift (-30, -68) & gfoSouthEastLift (5.2, -70)
  for (const [lu, lv] of [
    [-29.8, -68.0],
    [-25.5, -68.0],
    [4.6, -70.0],
    [1.8, -70.0],
  ]) {
    detail.block(lu, CEIL_Y - 0.032, lv, 0.42, 0.028, 0.42, 0xfff0d0, glow, 0, 0, 0, cylGeo)
  }

  // F. Bilingual Grand Front Osaka B1 Hanging Wayfinding Signs (strictly FrontSide paired!)
  umedaHangingSign(main, {
    x: -1.6,
    y: -2.68,
    z: -16.0,
    w: 5.2,
    h: 0.84,
    rot: 0,
    ceilingY: CEIL_Y - 0.02,
    theme: 'grandFront',
    front: {
      jp: 'うめきたセラー・JR大阪駅 うめきた地下口',
      en: 'Umekita Cellar / JR Osaka Station',
      badges: ['JR'],
      arrow: 'up',
    },
    back: {
      jp: 'KEYUCA・郵便局・1F エスカレーター',
      en: 'KEYUCA / Post Office / 1F Escalator',
      arrow: 'up',
    },
    name: 'GFO South B1 south wayfinding',
  })

  umedaHangingSign(main, {
    x: -1.6,
    y: -2.68,
    z: -62.5,
    w: 5.2,
    h: 0.84,
    rot: 0,
    ceilingY: CEIL_Y - 0.02,
    theme: 'grandFront',
    front: {
      jp: 'りくろーおじさんの店・うめきたセラー',
      en: "Rikuro's Cheesecake / Umekita Cellar",
      arrow: 'up',
    },
    back: {
      jp: 'KEYUCA・マルモキッチン・郵便局・エレベーター',
      en: 'KEYUCA / Marumo Kitchen / Post Office / Lifts',
      arrow: 'up',
    },
    name: 'GFO South B1 central wayfinding',
  })
}

// ----------------------------------------------------------------------------
// 4. HERO FLAGSHIP #1: りくろーおじさんの店 / 陸カフェfika (2026-09-24)
//    - Exposed architectural concrete fascia + warm 3000K recessed cove
//    - Projecting round solid-timber Rikuro blade sign plaque
//    - Glass-fronted 4-oven glowing cheesecake kitchen + golden cheesecakes
//    - Sculptural rough-hewn stone & weathered-wood pastry counter
//    - Iconic 24-rib branching solid-wood tree column & curved espresso bar
//    - Walk-in Nordic pale-oak Cafe fika seating lounge (0 waist clipping!)
// ----------------------------------------------------------------------------

function buildRikuroFlagship(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  atlasFlagships: OscSignAtlas,
) {
  const rng = random(20260924)

  // A. Full-Width Board-Formed Exposed Concrete Fascia Beam (u = 5.42, v in [-44.2, +2.2])
  //    Bottom at y = -2.74 -> generous 3.26 m walk-in headroom!
  const fasciaU = 5.42
  main.block(fasciaU, -2.35, -21.0, 0.36, 0.78, 46.4, 0xdad5cc, pbr.champagneLimestone)
  // Dark soffit shadow trim under concrete fascia
  main.block(fasciaU, -2.76, -21.0, 0.38, 0.04, 46.3, 0xffffff, pbr.darkCharcoalFrame)
  // Continuous warm 3000K recessed top LED cove directly above fascia (b1f_south_rikuro_storefront_04.jpg!)
  detail.block(fasciaU - 0.16, -1.91, -21.0, 0.08, 0.045, 46.2, 0xfff0c8, glow)
  // Proud concrete fascia graphic panels (facing -u west into the main concourse!)
  atlasFlagships.stamp('rikuroConcreteFascia', fasciaU - 0.21, -2.35, -9.5, -halfPi)
  atlasFlagships.stamp('rikuroFikaFascia', fasciaU - 0.21, -2.35, -33.2, -halfPi)

  // Twin exposed-concrete end entry piers (south v = +1.5 & north v = -43.5)
  for (const pv of [1.5, -43.5]) {
    main.block(5.8, BASE_Y + 2.02, pv, 1.14, 4.04, 1.32, 0xdad5cc, pbr.champagneLimestone)
    detail.block(5.8, BASE_Y + 0.08, pv, 1.18, 0.14, 1.36, 0xffffff, pbr.darkCharcoalFrame)
  }

  // B. Iconic Projecting Round Solid-Wood Blade Sign Plaque (b1f_south_rikuro_corridor_02.jpg)
  //    Mounted on south concrete entry pier (u = 5.2, v = +1.5), projecting west to u = 4.65
  const plU = 4.64
  const plY = -2.92
  const plV = 1.5
  // Twin slim dark-iron horizontal wall bracket arms
  detail.block(4.98, plY + 0.28, plV, 0.56, 0.036, 0.036, 0xffffff, pbr.darkCharcoalFrame)
  detail.block(4.98, plY - 0.28, plV, 0.56, 0.036, 0.036, 0xffffff, pbr.darkCharcoalFrame)
  // Circular dark metal drum rim (axis along V so faces look south +v and north -v along promenade!)
  detail.block(plU, plY, plV, 0.76, 0.08, 0.76, 0xffffff, pbr.darkCharcoalFrame, 0, halfPi, 0, fineCylGeo)
  // Paired FrontSide round wooden plaque faces (0 DoubleSide!)
  atlasFlagships.stamp('rikuroRoundPlaque', plU, plY, plV + 0.056, 0)
  atlasFlagships.stamp('rikuroRoundPlaque', plU, plY, plV - 0.056, pi)

  // C. Glass-Fronted 4-Oven Glowing Cheesecake Kitchen (u in [16.5, 28.5], v in [-18.5, +2.0])
  //    Rear solid baking core u in [20.6, 28.4] leaves a 4.0 m deep glowing oven chamber [16.6, 20.6]!
  const kH = 4.04
  main.block(24.5, BASE_Y + kH * 0.5, -8.25, 7.8, kH, 20.4, 0xd8d3ca, pbr.champagneLimestone)
  // Warm cream tiled interior backdrop inside the oven kitchen (u = 20.5)
  main.block(20.52, -3.95, -10.2, 0.14, 3.9, 14.4, 0xf3ece0, pbr.travertine)
  // Side enclosure walls of kitchen viewing bay (v = -18.4 & v = -2.8)
  main.block(18.5, BASE_Y + kH * 0.5, -18.35, 3.9, kH, 0.22, 0xd6d1c8, pbr.champagneLimestone)
  main.block(18.5, BASE_Y + kH * 0.5, -2.7, 3.9, kH, 0.22, 0xd6d1c8, pbr.champagneLimestone)
  // South solid concrete & weathered-wood bakery service wall (v in [-2.6, +1.9]) with twin porthole doors!
  main.block(16.75, BASE_Y + kH * 0.5, -0.35, 0.44, kH, 4.5, 0xd8d3ca, pbr.champagneLimestone)
  for (const dv of [-1.45, 0.75]) {
    // Weathered vertical oak service door & circular dark-framed porthole (b1f_south_rikuro_open_06.jpg)
    main.block(16.49, BASE_Y + 1.18, dv, 0.06, 2.34, 1.36, 0xb89c7c, pbr.walnut)
    detail.block(16.44, BASE_Y + 1.52, dv, 0.05, 0.34, 0.34, 0xffffff, pbr.darkCharcoalFrame, 0, 0, halfPi, cylGeo)
    detail.block(16.42, BASE_Y + 1.52, dv, 0.04, 0.24, 0.24, 0xffe4ad, glow, 0, 0, halfPi, cylGeo)
  }

  // Kitchen viewing window facade at u = 16.56 (lower concrete dwarf wall + tall black-mullioned glazing + header)
  main.block(16.6, BASE_Y + 0.52, -10.5, 0.26, 1.04, 15.2, 0xd8d3ca, pbr.champagneLimestone)
  main.block(16.6, -2.4, -10.5, 0.28, 1.12, 15.2, 0xdad5cc, pbr.champagneLimestone)
  atlasFlagships.stamp('rikuroKitchenHeader', 16.42, -2.62, -10.5, -halfPi)
  // Clear glass viewing window panes (FrontSide facing west -u!)
  main.block(16.58, -3.94, -10.5, 0.04, 1.92, 14.8, 0xffffff, pbr.clearGlass)
  for (let v = -17.6; v <= -3.4; v += 2.36) {
    detail.block(16.54, -3.94, v, 0.06, 1.94, 0.06, 0xffffff, pbr.darkCharcoalFrame)
  }
  detail.block(16.54, -3.94, -10.5, 0.06, 0.05, 14.8, 0xffffff, pbr.darkCharcoalFrame)

  // Warm interior kitchen ceiling light washes illuminating the 4 baking ovens
  detail.block(18.6, -2.35, -10.5, 1.8, 0.04, 13.6, 0xffebc2, glow)

  // FOUR Iconic Stacked Stainless-Steel Cheesecake Baking Ovens (2 twin banks x 2 decks = 4 glowing ovens!)
  for (const bankV of [-13.4, -7.6]) {
    // Stainless steel oven housing cabinet (u in [18.0, 20.3])
    main.block(19.15, BASE_Y + 1.48, bankV, 2.2, 2.92, 4.4, 0xd4dae0, pbr.brushedAluminum)
    // Dark stainless steel hood canopy & exhaust duct above each oven bank
    main.block(19.05, -2.42, bankV, 2.4, 0.68, 4.6, 0xbec5cc, pbr.brushedAluminum)
    for (const deckIdx of [0, 1]) {
      const oy = BASE_Y + 1.15 + deckIdx * 0.84
      for (const subV of [-1.05, 1.05]) {
        const cv = bankV + subV
        // Oven bezel frame
        detail.block(18.02, oy, cv, 0.08, 0.64, 1.78, 0xffffff, pbr.darkCharcoalFrame)
        // Warm amber glowing baking chamber glass window!
        detail.block(17.98, oy, cv, 0.04, 0.48, 1.56, 0xffc66e, glow)
        // Stainless horizontal oven door handle
        detail.block(17.91, oy - 0.22, cv, 0.04, 0.036, 1.32, 0xe4e8ec, steel)
        // Fresh golden cheesecakes visible right inside each glowing oven deck!
        for (const dv of [-0.46, 0, 0.46]) {
          detail.block(17.93, oy - 0.1, cv + dv, 0.16, 0.12, 0.24, 0xf2b54c, solid, 0, 0, 0, cylGeo)
        }
      }
    }
  }
  // Stainless baking prep cooling table & golden cheesecake trays directly behind glass (u = 17.2)
  main.block(17.22, BASE_Y + 0.46, -10.5, 0.72, 0.88, 11.8, 0xd8dee4, pbr.brushedAluminum)
  for (let v = -15.4; v <= -5.6; v += 1.4) {
    detail.block(17.22, BASE_Y + 0.96, v, 0.36, 0.14, 0.36, 0xf0b850, solid, 0, 0, 0, cylGeo)
    detail.block(17.22, BASE_Y + 1.035, v, 0.32, 0.025, 0.32, 0xd48a2c, solid, 0, 0, 0, cylGeo)
  }

  // D. Sculptural Rough-Hewn Stone & Weathered-Wood Pastry Counter
  //    Counter body strictly u in [11.45, 12.95], v in [-16.4, -1.6]; leaves u in [13.0, 15.8]
  //    100% open floor for the 2 bakery clerks at u = 14.35 -> ZERO waist clipping!
  const cntU = 12.2
  // Continuous warm under-counter LED toe-kick glow along west customer frontage
  detail.block(11.44, BASE_Y + 0.045, -9.0, 0.04, 0.045, 14.4, 0xffe4a8, glow)
  // North half (v in [-16.4, -8.8]): weathered architectural concrete & oak base
  main.block(cntU, BASE_Y + 0.5, -12.6, 1.44, 0.92, 7.56, 0xd4cec4, pbr.champagneLimestone)
  // South half (v in [-8.75, -1.6]): iconic sculptural split-stone rock boulder counter (b1f_south_rikuro_open_06.jpg!)
  main.block(cntU, BASE_Y + 0.5, -5.18, 1.48, 0.92, 7.12, 0xc2b098, pbr.travertine)
  // Faceted natural split-rock relief strata protruding slightly along the west customer face
  for (let k = 0; k < 11; k++) {
    const rv = -8.4 + k * 0.64
    const rw = 0.12 + rng() * 0.08
    const rh = 0.54 + rng() * 0.24
    detail.block(11.44 - rw * 0.35, BASE_Y + 0.48, rv, rw, rh, 0.56, k % 2 ? 0xbaa58a : 0xcbb99f, pbr.travertine)
  }
  // Matte dark-slate countertop slab (strictly above base -> 0 coplanar!)
  main.block(cntU, BASE_Y + 1.0, -9.0, 1.54, 0.064, 14.84, 0xffffff, pbr.darkCharcoalFrame)

  // Chilled glass pastry showcase vitrines + trays of fresh golden cheesecakes & apple pies
  main.block(11.9, BASE_Y + 1.32, -10.5, 0.68, 0.54, 4.4, 0xffffff, pbr.clearGlass)
  main.block(11.9, BASE_Y + 1.61, -10.5, 0.72, 0.036, 4.44, 0xffffff, pbr.darkCharcoalFrame)
  for (let v = -12.2; v <= -2.4; v += 0.88) {
    // Golden freshly-baked Rikuro cheesecakes & warm pastries on oak display risers
    detail.block(11.92, BASE_Y + 1.06, v, 0.42, 0.04, 0.52, 0xe8cfa8, pbr.warmOak)
    detail.block(11.92, BASE_Y + 1.15, v, 0.28, 0.13, 0.28, v > -7.0 ? 0xf2b952 : 0xde9240, solid, 0, 0, 0, cylGeo)
    detail.block(11.92, BASE_Y + 1.22, v, 0.24, 0.022, 0.24, 0xc47a28, solid, 0, 0, 0, cylGeo)
  }
  // Twin clean white POS checkout terminals
  for (const pv of [-14.2, -15.4]) {
    detail.block(12.25, BASE_Y + 1.18, pv, 0.34, 0.26, 0.42, 0xf2f0eb, solid)
  }

  // Suspended matte-black bakery menu boards hanging cleanly at y = -3.12 (2.88 m clear headroom!)
  for (const [panelId, mv] of [
    ['rikuroMenuCheesecake', -5.4],
    ['rikuroMenuSavory', -13.2],
  ] as const) {
    main.block(11.6, -3.12, mv, 0.06, 0.74, 2.26, 0xffffff, pbr.darkCharcoalFrame)
    for (const dv of [-0.78, 0.78]) {
      detail.block(11.6, -2.28, mv + dv, 0.026, 0.92, 0.026, 0xffffff, pbr.darkCharcoalFrame)
    }
    atlasFlagships.stamp(panelId, 11.55, -3.12, mv, -halfPi)
  }

  // E. ICONIC BRANCHING SOLID-WOOD TREE COLUMN & CURVED ESPRESSO BAR
  //    (b1f_south_rikuro_fika_interior_01.png & b1f_south_rikuro_open_06.jpg!)
  const { u: tu, v: tv } = RIKURO_TREE_COLUMN_CENTER // (9.4, -20.2)
  // Circular weathered-oak base drum & continuous warm LED floor halo
  detail.block(tu, BASE_Y + 0.04, tv, 2.68, 0.048, 2.68, 0xffe4a8, glow, 0, 0, 0, fineCylGeo)
  main.block(tu, BASE_Y + 0.5, tv, 2.52, 0.88, 2.52, 0xbe9e7c, pbr.walnut, 0, 0, 0, fineCylGeo)
  // Cantilevered circular matte-charcoal café standing bar rim wrapping the tree base
  main.block(tu, BASE_Y + 0.99, tv, 2.86, 0.072, 2.86, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, fineCylGeo)
  // Inner solid-wood structural trunk core rising cleanly into ceiling soffit (y = -1.82)
  main.block(tu, -3.43, tv, 1.18, 3.22, 1.18, 0xcba87d, pbr.warmOak, 0, 0, 0, fineCylGeo)

  // 24 Sculptural Sweeping Solid-Wood Branching Timber Ribs flaring parabolically into ceiling soffit (-1.82)!
  const branchCount = 24
  const segs = 5
  for (let i = 0; i < branchCount; i++) {
    const a = (i / branchCount) * pi * 2
    const tint = i % 3 === 0 ? 0xe5c496 : i % 3 === 1 ? 0xd2ae7e : 0xc49c6e
    for (let sIdx = 0; sIdx < segs; sIdx++) {
      const t0 = sIdx / segs
      const t1 = (sIdx + 1) / segs
      const y0 = BASE_Y + 1.02 + t0 * 3.18
      const y1 = BASE_Y + 1.02 + t1 * 3.18
      // Smooth exponential/parabolic flare: tight trunk r=0.62 -> sweeping canopy crown r=2.52!
      const r0 = 0.62 + 1.9 * Math.pow(t0, 2.15)
      const r1 = 0.62 + 1.9 * Math.pow(t1, 2.15)
      const twist0 = a + t0 * 0.14 * (i % 2 === 0 ? 1 : -1)
      const twist1 = a + t1 * 0.14 * (i % 2 === 0 ? 1 : -1)
      const x0 = tu + Math.cos(twist0) * r0
      const z0 = tv + Math.sin(twist0) * r0
      const x1 = tu + Math.cos(twist1) * r1
      const z1 = tv + Math.sin(twist1) * r1
      const thick = 0.135 - t0 * 0.032
      main.pipe(x0, y0, z0, x1, y1, z1, thick, tint, pbr.warmOak)
    }
  }
  // Warm upward light halo bathing the wooden tree canopy branches
  detail.block(tu, BASE_Y + 1.06, tv, 1.95, 0.024, 1.95, 0xffe8b4, glow, 0, 0, 0, cylGeo)

  // Curved / Angled Espresso Bar extending north-east from tree trunk (u in [10.9, 12.15], v in [-25.1, -19.2])
  // Leaves u in [12.15, 14.6] 100% open floor for the barista at u = 13.25 -> ZERO waist clipping!
  main.block(11.52, BASE_Y + 0.5, -22.15, 1.2, 0.92, 5.8, 0xb89c7c, pbr.walnut)
  detail.block(10.9, BASE_Y + 0.045, -22.15, 0.04, 0.045, 5.6, 0xffe4a8, glow)
  main.block(11.52, BASE_Y + 1.0, -22.15, 1.32, 0.064, 5.92, 0xffffff, pbr.darkCharcoalFrame)
  // Gleaming brushed-stainless commercial double-group espresso machine (b1f_south_rikuro_fika_interior_01.png!)
  detail.block(11.52, BASE_Y + 1.32, -21.2, 0.62, 0.54, 0.92, 0xdce2e8, pbr.brushedAluminum)
  detail.block(11.2, BASE_Y + 1.24, -21.2, 0.06, 0.24, 0.72, 0xffffff, pbr.darkCharcoalFrame)
  detail.block(11.52, BASE_Y + 1.18, -23.4, 0.36, 0.26, 0.44, 0xf2f0eb, solid) // POS terminal
  // Warm timber-clad soffit ceiling coffer directly above the espresso bar
  main.block(11.6, CEIL_Y - 0.08, -22.2, 4.6, 0.08, 6.8, 0xc8a47c, pbr.walnut)
  // Suspended cafe menu board above espresso bar
  main.block(10.85, -3.12, -23.0, 0.06, 0.74, 2.26, 0xffffff, pbr.darkCharcoalFrame)
  for (const dv of [-0.78, 0.78]) {
    detail.block(10.85, -2.28, -23.0 + dv, 0.026, 0.92, 0.026, 0xffffff, pbr.darkCharcoalFrame)
  }
  atlasFlagships.stamp('rikuroMenuCafe', 10.8, -3.12, -23.0, -halfPi)

  // F. Walk-In 陸カフェfika Nordic Wood Cafe Lounge (v in [-44.2, -26.5])
  //    East exposed concrete & backlit pale-oak shelving wall (u in [24.55, 28.45])
  main.block(26.5, BASE_Y + kH * 0.5, -29.85, 3.85, kH, 22.5, 0xd8d3ca, pbr.champagneLimestone)
  // Backlit pale-oak Nordic display shelving niches along east wall (u = 24.55)
  for (let nicheV = -38.8; nicheV <= -28.0; nicheV += 3.6) {
    main.block(24.5, -3.85, nicheV, 0.14, 2.55, 2.8, 0xf0e0c4, pbr.warmOak)
    detail.block(24.42, -2.65, nicheV, 0.04, 0.036, 2.6, 0xffe9ba, glow)
    for (let row = 0; row < 3; row++) {
      const sy = -4.65 + row * 0.58
      detail.block(24.36, sy, nicheV, 0.24, 0.036, 2.6, 0xe8cfa8, pbr.warmOak)
      for (let k = -2; k <= 2; k++) {
        const tint = [0xf2ede2, 0xd69a5c, 0x5c7468, 0xe2c492, 0x7c5840][(Math.abs(k) + row) % 5]
        detail.block(24.34, sy + 0.13, nicheV + k * 0.44, 0.14, 0.2, 0.14, tint, solid, 0, 0, 0, cylGeo)
      }
    }
  }

  // East & North upholstered charcoal banquettes + oak tables (strictly inside their colliders!)
  // East banquette u in [22.05, 24.4], v in [-40.1, -26.9]
  main.block(23.85, BASE_Y + 0.24, -33.5, 0.85, 0.48, 13.0, 0x56524e, solid)
  main.block(24.22, BASE_Y + 0.72, -33.5, 0.22, 0.52, 13.0, 0x484542, solid)
  for (let tv2 = -38.6; tv2 <= -28.2; tv2 += 2.6) {
    main.block(22.65, BASE_Y + 0.72, tv2, 0.78, 0.048, 1.32, 0xf0dac0, pbr.warmOak)
    detail.block(22.65, BASE_Y + 0.35, tv2, 0.1, 0.68, 0.1, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
    detail.block(22.65, BASE_Y + 0.77, tv2, 0.24, 0.04, 0.24, 0xf6f3ec, solid, 0, 0, 0, cylGeo)
  }

  // North enclosure wall (v in [-44.15, -43.3]) + upholstered charcoal banquette (v in [-43.2, -41.3])
  main.block(17.85, BASE_Y + kH * 0.5, -43.75, 21.2, kH, 0.8, 0xd8d3ca, pbr.champagneLimestone)
  main.block(17.4, BASE_Y + 0.24, -42.85, 19.6, 0.48, 0.86, 0x56524e, solid)
  main.block(17.4, BASE_Y + 0.72, -43.22, 19.6, 0.52, 0.22, 0x484542, solid)
  for (let tu2 = 9.0; tu2 <= 25.0; tu2 += 2.65) {
    main.block(tu2, BASE_Y + 0.72, -41.78, 1.32, 0.048, 0.78, 0xf0dac0, pbr.warmOak)
    detail.block(tu2, BASE_Y + 0.35, -41.78, 0.1, 0.68, 0.1, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
    detail.block(tu2, BASE_Y + 0.77, -41.78, 0.22, 0.036, 0.22, 0xf6f3ec, solid, 0, 0, 0, cylGeo)
  }

  // Four Walk-Around Nordic Pale-Oak Cafe Table Islands (rikuroTableA..D)
  for (const f of gfoSouthB1Fixtures) {
    if (f.kind !== 'rikuroTable') continue
    const cu = (f.u0 + f.u1) * 0.5
    const cv = (f.v0 + f.v1) * 0.5
    // Pale-oak rectangular dining table
    main.block(cu, BASE_Y + 0.72, cv, 1.32, 0.052, 1.56, 0xf2dfc2, pbr.warmOak)
    for (const du of [-0.52, 0.52]) {
      for (const dv of [-0.62, 0.62]) {
        detail.block(cu + du, BASE_Y + 0.35, cv + dv, 0.06, 0.68, 0.06, 0xd8b88c, pbr.warmOak)
      }
    }
    // Four Nordic oak cafe chairs neatly tucked inside the island collider
    for (const side of [-1, 1] as const) {
      for (const dv of [-0.42, 0.42]) {
        const xu = cu + side * 0.96
        detail.block(xu, BASE_Y + 0.44, cv + dv, 0.42, 0.046, 0.42, 0xe8cca2, pbr.warmOak)
        detail.block(xu + side * 0.19, BASE_Y + 0.68, cv + dv, 0.046, 0.44, 0.4, 0xe8cca2, pbr.warmOak)
        detail.block(xu, BASE_Y + 0.21, cv + dv, 0.06, 0.42, 0.06, 0xc8a476, pbr.warmOak)
      }
    }
    // Ceramic plates with golden Rikuro cheesecake slice & coffee mug
    detail.block(cu - 0.22, BASE_Y + 0.765, cv - 0.24, 0.22, 0.03, 0.22, 0xf8f6f0, solid, 0, 0, 0, cylGeo)
    detail.block(cu - 0.22, BASE_Y + 0.815, cv - 0.24, 0.13, 0.07, 0.13, 0xf0be58, solid)
    detail.block(cu + 0.24, BASE_Y + 0.79, cv + 0.26, 0.09, 0.1, 0.09, 0xeae5dc, solid, 0, 0, 0, cylGeo)
    // Warm hanging Nordic glass globe pendant above each table (bottom at y = -3.12)
    detail.block(cu, -2.4, cv, 0.022, 1.12, 0.022, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
    detail.block(cu, -3.02, cv, 0.24, 0.22, 0.24, 0xffebc0, glow, 0, 0, 0, sphereGeo)
  }
}

// ----------------------------------------------------------------------------
// 5. HERO FLAGSHIP #2: KEYUCA グランフロント大阪店 (312-Tsubo West Flagship)
//    - Curved glazed entrance vestibule + white cylindrical entrance column
//    - Tall dark-mullioned glazing + backlit white grid KEYUCA fascia
//    - 4 large cylindrical oak-clad columns + circular ring chandeliers
//    - Grey Venetian-plaster back walls + recessed natural-oak cabinetry
//    - Living, dining, two-tier apparel & homeware vignettes + checkout clerk!
// ----------------------------------------------------------------------------

function buildKeyucaFlagship(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  atlasFlagships: OscSignAtlas,
) {
  const kH = 4.04

  // A. Grey Venetian-Plaster Back Walls + Built-In Modular Natural-Oak Cabinetry
  //    (Matching b1f_south_keyuca_flagship_02.jpg!)
  for (const f of gfoSouthB1Fixtures) {
    if (f.kind !== 'keyucaBackWall') continue
    const cu = (f.u0 + f.u1) * 0.5
    const cv = (f.v0 + f.v1) * 0.5
    const du = f.u1 - f.u0
    const dv = f.v1 - f.v0
    // Cool matte grey plaster architectural wall
    main.block(cu, BASE_Y + kH * 0.5, cv, du - 0.06, kH, dv - 0.06, 0xc2beb6, pbr.champagneLimestone)
    if (f.id === 'keyucaWestWall') {
      // Built-in modular natural-oak living-room cabinetry & warm illuminated TV/decor niche
      main.block(f.u1 + 0.22, BASE_Y + 1.52, -84.0, 0.42, 2.95, 11.4, 0xe8cca2, pbr.warmOak)
      detail.block(f.u1 + 0.44, BASE_Y + 1.56, -84.0, 0.04, 1.05, 5.4, 0xffe4ae, glow)
      detail.block(f.u1 + 0.47, BASE_Y + 1.56, -84.0, 0.04, 0.62, 1.65, 0xffffff, pbr.darkCharcoalFrame)
      // Built-in shelving wall on NW side
      main.block(f.u1 + 0.22, BASE_Y + 1.52, -97.5, 0.42, 2.95, 9.6, 0xf0dec0, pbr.warmOak)
    } else {
      // North grey plaster feature wall with framed minimalist mirrors & oak sideboards
      for (const mu of [-42.0, -32.0, -23.0]) {
        main.block(mu, BASE_Y + 0.52, f.v1 + 0.24, 5.2, 0.96, 0.44, 0xe6c89e, pbr.warmOak)
        detail.block(mu, BASE_Y + 1.85, f.v1 + 0.05, 1.4, 1.1, 0.04, 0xf2eee6, pbr.champagneLimestone)
        detail.block(mu, BASE_Y + 1.85, f.v1 + 0.02, 1.48, 1.18, 0.03, 0xd8b482, pbr.warmOak)
      }
      // Interior department sign above north checkout backdrop
      atlasFlagships.stamp('keyucaVestibuleSign', -32.0, -2.55, f.v1 + 0.06, 0)
    }
  }

  // B. Tall Full-Height Dark-Mullioned Glazed Curtain Walls + Backlit White Grid KEYUCA Signs
  //    (Matching b1f_south_keyuca_flagship_01.jpg!)
  for (const f of gfoSouthB1Fixtures) {
    if (f.kind !== 'keyucaGlassWall') continue
    const cu = (f.u0 + f.u1) * 0.5
    const cv = (f.v0 + f.v1) * 0.5
    const alongU = f.front === '+v'
    const span = alongU ? f.u1 - f.u0 : f.v1 - f.v0
    // Floor base channel + high transom rail + upper clear transom + main showcase clear glass
    main.block(cu, BASE_Y + 0.06, cv, alongU ? span : 0.16, 0.12, alongU ? 0.16 : span, 0xffffff, pbr.darkCharcoalFrame)
    main.block(cu, BASE_Y + 3.05, cv, alongU ? span : 0.16, 0.12, alongU ? 0.16 : span, 0xffffff, pbr.darkCharcoalFrame)
    main.block(cu, CEIL_Y - 0.06, cv, alongU ? span : 0.16, 0.12, alongU ? 0.16 : span, 0xffffff, pbr.darkCharcoalFrame)
    main.block(
      cu,
      BASE_Y + 1.56,
      cv,
      alongU ? span - 0.08 : 0.044,
      2.88,
      alongU ? 0.044 : span - 0.08,
      0xffffff,
      pbr.clearGlass,
    )
    main.block(
      cu,
      BASE_Y + 3.58,
      cv,
      alongU ? span - 0.08 : 0.044,
      0.92,
      alongU ? 0.044 : span - 0.08,
      0xffffff,
      pbr.clearGlass,
    )
    // Rhythmic vertical matte-charcoal mullions every 2.4 m
    const bays = Math.max(2, Math.round(span / 2.4))
    for (let i = 0; i <= bays; i++) {
      const off = (i / bays - 0.5) * (span - 0.12)
      const mu = alongU ? cu + off : cu
      const mv = alongU ? cv : cv + off
      main.block(mu, BASE_Y + kH * 0.5, mv, 0.09, kH - 0.04, 0.14, 0xffffff, pbr.darkCharcoalFrame)
    }
    // Sheer white linen curtain bay flanking the glass showcase (b1f_south_keyuca_flagship_01.jpg left!)
    if (f.id === 'keyucaSouthGlassWest') {
      main.block(-46.5, BASE_Y + 1.52, cv - 0.32, 3.2, 2.86, 0.04, 0xfaf7f0, pbr.frostedGlass)
      // Signature backlit white grid KEYUCA fascia suspended inside the glazing facing south (+v)!
      main.block(-35.2, -3.28, cv - 0.34, 5.32, 1.02, 0.08, 0xf4f2ec, pbr.matteWhiteCeiling)
      for (const du of [-2.1, 2.1]) {
        detail.block(-35.2 + du, -2.3, cv - 0.34, 0.032, 0.96, 0.032, 0xf4f2ec, solid)
      }
      atlasFlagships.stamp('keyucaGridSign', -35.2, -3.28, cv - 0.275, 0)
    }
    if (f.id === 'keyucaEastGlassSouth') {
      // Secondary backlit white grid KEYUCA fascia facing east (+u) onto main promenade!
      main.block(cu - 0.34, -3.28, cv, 0.08, 1.02, 5.32, 0xf4f2ec, pbr.matteWhiteCeiling)
      for (const dv of [-2.1, 2.1]) {
        detail.block(cu - 0.34, -2.3, cv + dv, 0.032, 0.96, 0.032, 0xf4f2ec, solid)
      }
      atlasFlagships.stamp('keyucaGridSign', cu - 0.275, -3.28, cv, halfPi)
    }
  }

  // C. Iconic Curved Glazed Entrance Vestibule Drum (SE Corner at u = -19.8, v = -75.8)
  //    (b1f_south_keyuca_flagship_01.jpg right side: sweeping curved glass fascia + white column!)
  const { u: vu, v: vv, radius: vr } = KEYUCA_VESTIBULE_CENTER
  const arcSegs = 8
  for (let i = 0; i < arcSegs; i++) {
    const a = -0.15 + ((i + 0.5) / arcSegs) * (halfPi + 0.3)
    const segW = ((halfPi + 0.3) * vr) / arcSegs + 0.02
    const pu = vu + Math.cos(a) * vr
    const pv = vv + Math.sin(a) * vr
    const rot = -a + halfPi
    // Curved dark-steel slim top/bottom rims framing a visible clear-glass curved transom
    // (bottom glow at y = -2.62 -> 3.38 m clear walk-through, 0 coplanar overlap!)
    main.block(pu, -1.89, pv, segW, 0.1, 0.16, 0xffffff, pbr.darkCharcoalFrame, rot)
    main.block(pu, -2.55, pv, segW, 0.1, 0.16, 0xffffff, pbr.darkCharcoalFrame, rot)
    detail.block(pu, -2.62, pv, segW - 0.02, 0.028, 0.12, 0xfff0d0, glow, rot)
    main.block(pu, -2.22, pv, segW - 0.04, 0.52, 0.04, 0xffffff, pbr.clearGlass, rot)
    // Slim dark vertical mullion at each curved transom bay joint
    const aEdge = -0.15 + (i / arcSegs) * (halfPi + 0.3)
    const mu = vu + Math.cos(aEdge) * vr
    const mv = vv + Math.sin(aEdge) * vr
    main.block(mu, -2.22, mv, 0.05, 0.54, 0.12, 0xffffff, pbr.darkCharcoalFrame, -aEdge + halfPi)
  }
  // Slender matte-white cylindrical entrance column inside curved vestibule (b1f_south_keyuca_flagship_01.jpg)
  main.block(-22.1, BASE_Y + kH * 0.5, -74.6, 0.36, kH, 0.36, 0xf6f4ee, pbr.matteWhiteCeiling, 0, 0, 0, fineCylGeo)

  // D. Four Signature Large Cylindrical Wood-Clad Columns (b1f_south_keyuca_flagship_02.jpg!)
  for (const f of gfoSouthB1Fixtures) {
    if (f.kind !== 'keyucaWoodCol') continue
    const cu = (f.u0 + f.u1) * 0.5
    const cv = (f.v0 + f.v1) * 0.5
    // Sleek dark-bronze shadow-gap floor reveal ring
    detail.block(cu, BASE_Y + 0.04, cv, 1.48, 0.08, 1.48, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, fineCylGeo)
    // Smooth warm honey-oak clad cylindrical column rising cleanly to ceiling
    main.block(cu, BASE_Y + 0.08 + (kH - 0.08) * 0.5, cv, 1.44, kH - 0.08, 1.44, 0xebd0a8, pbr.warmOak, 0, 0, 0, fineCylGeo)
  }

  // E. Signature Circular Ring Chandeliers & White Retail Spotlight Track Rails
  //    (b1f_south_keyuca_flagship_02/03.jpg!)
  for (const [ru, rv, scale] of [
    [-22.2, -80.2, 1.0],
    [-29.2, -81.8, 1.15],
    [-22.4, -85.0, 0.92],
    [-32.5, -93.2, 1.0],
  ] as const) {
    const cy = -2.92 // 3.08 m clear headroom!
    // Dual thin suspension cords
    detail.block(ru, -2.32, rv, 0.02, 0.96, 0.02, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
    // Outer brushed-brass & oak ring (12 faceted segments forming a crisp glowing hoop!)
    const ringR = 0.44 * scale
    for (let i = 0; i < 12; i++) {
      const a0 = (i / 12) * pi * 2
      const a1 = ((i + 1) / 12) * pi * 2
      detail.pipe(
        ru + Math.cos(a0) * ringR,
        cy,
        rv + Math.sin(a0) * ringR,
        ru + Math.cos(a1) * ringR,
        cy,
        rv + Math.sin(a1) * ringR,
        0.032,
        0xe5bc7a,
        pbr.brushedBronze,
      )
      // Vertical interlocking inner ring perpendicular to horizontal ring (b1f_south_keyuca_flagship_02.jpg!)
      detail.pipe(
        ru + Math.cos(a0) * ringR * 0.72,
        cy + Math.sin(a0) * ringR * 0.72,
        rv,
        ru + Math.cos(a1) * ringR * 0.72,
        cy + Math.sin(a1) * ringR * 0.72,
        rv,
        0.026,
        0xd8a866,
        pbr.warmOak,
      )
    }
    // Warm glowing interior filament orb
    detail.block(ru, cy, rv, 0.14 * scale, 0.14 * scale, 0.14 * scale, 0xfff0c4, glow, 0, 0, 0, sphereGeo)
  }

  // White ceiling spotlight track rails & track heads across the 312-tsubo showroom
  for (const tu of [-22.5, -31.5, -40.5, -46.0]) {
    main.block(tu, CEIL_Y - 0.12, -89.0, 0.055, 0.05, 27.0, 0xf2f0eb, solid)
    for (let tv = -101.0; tv <= -77.0; tv += 3.4) {
      detail.block(tu + 0.06, CEIL_Y - 0.22, tv, 0.09, 0.12, 0.09, 0xf6f4ee, solid, 0, 0, 0.35, cylGeo)
      detail.block(tu + 0.08, CEIL_Y - 0.27, tv, 0.06, 0.02, 0.06, 0xfff2cc, glow, 0, 0, 0, cylGeo)
    }
  }

  // F. Curated Living, Dining, Two-Tier Apparel & Homeware Vignettes + Oak Checkout Counter
  for (const f of gfoSouthB1Fixtures) {
    const cu = (f.u0 + f.u1) * 0.5
    const cv = (f.v0 + f.v1) * 0.5

    if (f.kind === 'keyucaLivingVignette') {
      // Warm ochre-mustard woven shag area rug (y = INLAY_Y + 0.012 -> disjoint!)
      main.block(cu, BASE_Y + 0.014, cv, 5.2, 0.02, 4.4, 0xc9aa52, solid)
      // Oatmeal-linen 3-seat oak-frame sofa (b1f_south_keyuca_flagship_02.jpg!)
      main.block(cu, BASE_Y + 0.34, cv - 0.95, 2.75, 0.34, 0.96, 0xe6dfd0, solid)
      main.block(cu, BASE_Y + 0.68, cv - 1.32, 2.75, 0.52, 0.28, 0xeae4d6, solid)
      for (const sx of [-1.42, 1.42]) {
        main.block(cu + sx, BASE_Y + 0.42, cv - 0.95, 0.12, 0.54, 0.98, 0xd9b07e, pbr.warmOak)
      }
      // Accent mustard & linen throw pillows
      detail.block(cu - 0.95, BASE_Y + 0.62, cv - 0.98, 0.38, 0.34, 0.18, 0xd8b448, solid, 0.15)
      detail.block(cu + 0.95, BASE_Y + 0.62, cv - 0.98, 0.38, 0.34, 0.18, 0xf2ece0, solid, -0.15)
      // Slim oak & matte-black steel coffee table
      main.block(cu, BASE_Y + 0.44, cv + 0.65, 1.56, 0.052, 0.82, 0xebd0a6, pbr.warmOak)
      for (const sx of [-0.66, 0.66]) {
        detail.block(cu + sx, BASE_Y + 0.22, cv + 0.65, 0.048, 0.42, 0.72, 0xffffff, pbr.darkCharcoalFrame)
      }
    } else if (f.kind === 'keyucaDiningVignette') {
      // Sculptural solid-oak dining table & 4 spindle-back oak chairs beside the glazing
      main.block(cu, BASE_Y + 0.74, cv, 1.24, 0.056, 2.65, 0xe8c99c, pbr.warmOak)
      for (const du of [-0.48, 0.48]) {
        for (const dv of [-1.12, 1.12]) {
          detail.block(cu + du, BASE_Y + 0.36, cv + dv, 0.065, 0.7, 0.065, 0xd6b17c, pbr.warmOak)
        }
      }
      for (const side of [-1, 1] as const) {
        for (const dv of [-0.65, 0.65]) {
          detail.block(cu + side * 0.92, BASE_Y + 0.45, cv + dv, 0.44, 0.048, 0.44, 0xe6c89c, pbr.warmOak)
          detail.block(cu + side * 1.12, BASE_Y + 0.72, cv + dv, 0.048, 0.5, 0.42, 0xd9b584, pbr.warmOak)
          detail.block(cu + side * 0.92, BASE_Y + 0.22, cv + dv, 0.06, 0.42, 0.06, 0xc8a472, pbr.warmOak)
        }
      }
      // Ceramic table centerpiece vase
      detail.block(cu, BASE_Y + 0.92, cv, 0.18, 0.28, 0.18, 0xf2efe8, solid, 0, 0, 0, cylGeo)
    } else if (f.kind === 'keyucaApparelTable') {
      // Two-tier pale-birch & black steel display tables (b1f_south_keyuca_flagship_03.jpg!)
      const w = f.u1 - f.u0 - 0.6
      const d = f.v1 - f.v0 - 0.6
      // Upper main table + lower nested display step
      main.block(cu, BASE_Y + 0.8, cv - d * 0.14, w, 0.048, d * 0.56, 0xf2dfc0, pbr.warmOak)
      main.block(cu, BASE_Y + 0.56, cv + d * 0.24, w * 0.9, 0.044, d * 0.42, 0xf4e4c8, pbr.warmOak)
      for (const sx of [-1, 1]) {
        detail.block(cu + sx * (w * 0.46), BASE_Y + 0.4, cv - d * 0.14, 0.044, 0.78, d * 0.52, 0xffffff, pbr.darkCharcoalFrame)
        detail.block(cu + sx * (w * 0.41), BASE_Y + 0.28, cv + d * 0.24, 0.04, 0.54, d * 0.38, 0xffffff, pbr.darkCharcoalFrame)
      }
      // Neatly folded pastel pink, ivory, cobalt blue & charcoal apparel stacks!
      const stackColors = [0xd888a8, 0xf7f5f0, 0x3b58b4, 0x3c4048, 0x62a8cc]
      for (let k = 0; k < 5; k++) {
        const px = cu - w * 0.38 + (k / 4) * w * 0.76
        detail.block(px, BASE_Y + 0.87, cv - d * 0.14, 0.48, 0.08, 0.56, stackColors[k], solid)
        detail.block(px, BASE_Y + 0.62, cv + d * 0.24, 0.44, 0.07, 0.48, stackColors[(k + 2) % 5], solid)
      }
    } else if (f.kind === 'keyucaHomewareRack') {
      // Slatted oak & white steel open kitchenware/tableware display gondola
      const w = f.u1 - f.u0 - 0.5
      const d = f.v1 - f.v0 - 0.5
      main.block(cu, BASE_Y + 0.82, cv, 0.16, 1.56, d - 0.1, 0xe8cca2, pbr.warmOak)
      for (const row of [0, 1, 2]) {
        const sy = BASE_Y + 0.36 + row * 0.46
        main.block(cu, sy, cv, w, 0.04, d, 0xf4f2ec, solid)
        for (let k = 0; k < 6; k++) {
          const vz = cv - d * 0.4 + (k / 5) * d * 0.8
          const tint = [0xf5f2eb, 0xd8c8a8, 0x8fa89e, 0x5c6670, 0xe8d8b0, 0xf0e8da][k]
          detail.block(cu + 0.52, sy + 0.12, vz, 0.22, 0.18, 0.22, tint, solid, 0, 0, 0, cylGeo)
          detail.block(cu - 0.52, sy + 0.12, vz, 0.22, 0.18, 0.22, tint, solid, 0, 0, 0, cylGeo)
        }
      }
    } else if (f.kind === 'keyucaCheckout') {
      // Warm vertical-slat oak checkout counter along v in [-101.2, -100.3]
      // Leaves v in [-103.5, -101.25] 100% open floor for checkout clerk at v = -102.35 (0 waist clip!)
      main.block(cu, BASE_Y + 0.5, -100.72, 5.2, 0.94, 0.82, 0xe8c99c, pbr.warmOak)
      main.block(cu, BASE_Y + 1.0, -100.72, 5.32, 0.06, 0.92, 0xf4f0e8, pbr.champagneLimestone)
      detail.block(cu, BASE_Y + 0.045, -100.28, 5.0, 0.04, 0.036, 0xffe4a8, glow)
      for (const du of [-1.2, 1.2]) {
        detail.block(cu + du, BASE_Y + 1.18, -100.72, 0.44, 0.28, 0.34, 0xf2f0eb, solid)
      }
    }
  }
}

// ----------------------------------------------------------------------------
// 6. Verified South B1 Specialty Boutiques, Post Office & North Directory Wall
//    (堀内果実園, パティスリー GIN NO MORI, 治一郎, fiveran, マルモキッチン, 郵便局・ATM)
// ----------------------------------------------------------------------------

function buildBoutiquesAndDirectory(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  atlasShops: OscSignAtlas,
) {
  const kH = 4.04

  for (const f of gfoSouthB1Fixtures) {
    if (f.kind === 'northDirectoryWall') {
      const cu = (f.u0 + f.u1) * 0.5
      const cv = (f.v0 + f.v1) * 0.5
      const w = f.u1 - f.u0
      const d = f.v1 - f.v0
      // Architectural limestone & warm oak slat feature wall terminating the South B1 north end
      main.block(cu, BASE_Y + kH * 0.5, cv, w - 0.06, kH, d - 0.06, 0xeae4da, pbr.champagneLimestone)
      for (let u = f.u0 + 0.9; u <= f.u1 - 0.9; u += 0.55) {
        if (u > cu - 3.2 && u < cu + 3.2) continue
        detail.block(u, BASE_Y + kH * 0.5, f.v1 + 0.018, 0.09, kH - 0.3, 0.04, 0xe3c296, pbr.warmOak)
      }
      // Centered illuminated bilingual floor guide & North Building skybridge transfer board
      main.block(cu, -4.05, f.v1 + 0.03, 5.56, 1.78, 0.07, 0xffffff, pbr.darkCharcoalFrame)
      atlasShops.stamp('southB1NorthDirectory', cu, -4.05, f.v1 + 0.088, 0)
      detail.block(cu, CEIL_Y - 0.08, f.v1 + 0.06, w - 0.4, 0.036, 0.04, 0xffebc2, glow)
      continue
    }

    if (f.kind !== 'boutiqueShop' && f.kind !== 'postOffice') continue
    const t = f.tenant!
    const dir = f.front === '+u' ? 1 : -1 // +1 faces +u (SW arc), -1 faces -u (East-North)
    const rotY = dir > 0 ? halfPi : -halfPi
    const v0 = f.v0 + 0.04
    const v1 = f.v1 - 0.04
    const span = v1 - v0
    const cv = (v0 + v1) * 0.5
    const frontU = dir > 0 ? f.u1 - 0.04 : f.u0 + 0.04
    const backU = dir > 0 ? f.u0 + 0.04 : f.u1 - 0.04
    const fullDepth = Math.abs(frontU - backU)
    const recessDepth = Math.min(2.6, fullDepth * 0.36)
    const coreDepth = Math.max(0.8, fullDepth - recessDepth - 0.08)
    const coreCenterU = backU + dir * (coreDepth * 0.5)
    const recessWallU = backU + dir * coreDepth

    const frameMat =
      t.style === 'horiuchi' || t.style === 'postOffice'
        ? pbr.champagneLimestone
        : t.style === 'jiichiro' || t.style === 'marumo'
          ? pbr.walnut
          : pbr.darkCharcoalFrame
    const frameTint =
      t.style === 'horiuchi' || t.style === 'postOffice'
        ? 0xf5f2eb
        : t.style === 'jiichiro' || t.style === 'marumo'
          ? 0xb89c80
          : 0xffffff

    // 1. Solid rear back-of-house core (leaves open behind-counter floor [recessWallU .. counter] for clerk!)
    main.block(coreCenterU, BASE_Y + kH * 0.5, cv, coreDepth, kH, span, 0xeee9e0, pbr.champagneLimestone)

    // 2. Side demising pilasters framing the boutique mouth
    const pilasterW = 0.34
    const pilCenterU = frontU - dir * (recessDepth * 0.5 + 0.03)
    for (const s of [-1, 1] as const) {
      const pv = cv + s * (span * 0.5 - pilasterW * 0.5)
      main.block(pilCenterU, BASE_Y + 1.48, pv, recessDepth, 2.96, pilasterW, frameTint, frameMat)
    }

    // 3. Upper Fascia Beam + Proud OscSignAtlas Fascia + Warm Recessed Cove (strictly disjoint Y tiers!)
    const fasciaY = -2.56
    main.block(frontU - dir * 0.16, fasciaY, cv, 0.24, 0.8, span, frameTint, frameMat)
    atlasShops.stamp(`fascia_${f.id}`, frontU - dir * 0.008, fasciaY, cv, rotY)
    detail.block(frontU - dir * 0.06, -2.135, cv, 0.036, 0.028, span - 0.4, 0xffecc2, glow)
    main.block(frontU - dir * 0.18, -1.97, cv, 0.28, 0.28, span, 0xf2eee6, pbr.matteWhiteCeiling)

    // 4. Projecting Blade Sign mounted cleanly at y = -2.92 (3.08 m clear headroom, paired FrontSide!)
    if (t.bladeText) {
      const bv = v1 - 0.5
      const bu = frontU + dir * 0.52
      detail.block(frontU + dir * 0.14, -2.92, bv, 0.32, 0.04, 0.04, 0xffffff, pbr.darkCharcoalFrame)
      detail.block(bu, -2.92, bv, 0.76, 0.58, 0.064, 0xffffff, pbr.darkCharcoalFrame)
      atlasShops.stamp(`blade_${f.id}`, bu, -2.92, bv + 0.048, 0)
      atlasShops.stamp(`blade_${f.id}`, bu, -2.92, bv - 0.048, pi)
    }

    // 5. Interior Warm Soffit Glow & Counter Architecture (0 waist clipping for recessed staff!)
    const innerSpan = span - pilasterW * 2 - 0.08
    detail.block((recessWallU + frontU) * 0.5, -3.02, cv, Math.max(0.4, recessDepth - 0.5), 0.03, innerSpan - 0.3, 0xffebc0, glow)

    // Front counter sits strictly near frontU (depth 0.56 m), leaving >= 1.4 m clear floor behind for clerk!
    const counterU = frontU - dir * 0.38
    if (f.kind === 'postOffice') {
      // Split facade: south 5.8 m = glowing Japan Post Bank ATM alcove (3 kiosks); north 9.2 m = postal counter!
      const atmStartV = cv + innerSpan * 0.5 - 5.4
      const postCenterV = cv - 2.6
      const postSpan = innerSpan - 6.0
      // Postal counter & clear teller glass partition
      main.block(counterU, BASE_Y + 0.49, postCenterV, 0.56, 0.94, postSpan, 0xf6f4ee, pbr.champagneLimestone)
      main.block(counterU, BASE_Y + 0.99, postCenterV, 0.64, 0.06, postSpan + 0.06, 0xe8d0a8, pbr.warmOak)
      main.block(counterU, BASE_Y + 1.38, postCenterV, 0.04, 0.68, postSpan - 0.4, 0xffffff, pbr.clearGlass)
      // Three illuminated Japan Post Bank ATM kiosks tucked cleanly into the south alcove
      for (let k = 0; k < 3; k++) {
        const av = atmStartV + 0.95 + k * 1.65
        main.block(recessWallU + dir * 0.46, BASE_Y + 0.92, av, 0.78, 1.84, 1.12, 0xf2f4f2, solid)
        main.block(recessWallU + dir * 0.46, BASE_Y + 1.9, av, 0.82, 0.14, 1.16, 0x0e7c44, solid)
        atlasShops.stamp('atmScreen', recessWallU + dir * 0.88, BASE_Y + 1.28, av, rotY)
      }
      continue
    }

    // Standard boutique counter + tailored 2026 signature visual merchandising
    main.block(counterU, BASE_Y + 0.49, cv, 0.56, 0.94, innerSpan, frameTint, frameMat)
    main.block(
      counterU,
      BASE_Y + 0.99,
      cv,
      0.64,
      0.06,
      innerSpan + 0.06,
      t.style === 'horiuchi' ? 0xf8f6f0 : 0xebd2aa,
      t.style === 'horiuchi' ? pbr.champagneLimestone : pbr.warmOak,
    )
    detail.block(counterU + dir * 0.3, BASE_Y + 0.045, cv, 0.036, 0.04, innerSpan - 0.2, 0xffe4aa, glow)

    // Back-wall display shelving (strictly against recessWallU, clear of clerk standing mid-bay!)
    const shelfU = recessWallU + dir * 0.16
    for (let row = 0; row < 3; row++) {
      const sy = BASE_Y + 1.15 + row * 0.48
      main.block(shelfU, sy, cv, 0.26, 0.036, innerSpan - 0.6, 0xebd0a6, pbr.warmOak)
      detail.block(shelfU + dir * 0.1, sy - 0.028, cv, 0.02, 0.018, innerSpan - 0.8, 0xffe8b4, glow)
      const items = 7
      for (let k = 0; k < items; k++) {
        const iv = cv - (innerSpan - 1.2) * 0.5 + ((k + 0.5) * (innerSpan - 1.2)) / items
        const col =
          t.style === 'horiuchi'
            ? [0xf4c842, 0xe86c3a, 0x82b858, 0xf2e4c4, 0xd8464c][k % 5]
            : t.style === 'ginNoMori'
              ? [0x2a5678, 0x3b6e58, 0xd8b26a, 0xf2ead6][k % 4]
              : [0xeec064, 0xc88a42, 0xf4ede0, 0x5c3e2a][k % 4]
        detail.block(shelfU + dir * 0.02, sy + 0.12, iv, 0.14, 0.2, 0.22, col, solid)
      }
    }

    if (t.style === 'horiuchi') {
      // Signature twin raw-timber log plinths & slim white steel fruit display rack (b1f_south_horiuchi_cellar_02.jpg!)
      detail.block(frontU - dir * 0.26, BASE_Y + 0.44, v1 - 0.82, 0.34, 0.88, 0.34, 0xc8a472, pbr.warmOak, 0, 0, 0, cylGeo)
      detail.block(frontU - dir * 0.26, BASE_Y + 0.38, v1 - 1.24, 0.32, 0.76, 0.32, 0xd6b482, pbr.warmOak, 0, 0, 0, cylGeo)
      // Slim white steel open display frame over fruit-sandwich vitrine
      main.block(counterU, BASE_Y + 1.32, cv - 0.6, 0.48, 0.56, innerSpan * 0.62, 0xffffff, pbr.clearGlass)
      main.block(counterU, BASE_Y + 1.62, cv - 0.6, 0.52, 0.036, innerSpan * 0.64, 0xf6f4ee, solid)
    } else if (t.style === 'fiveran') {
      // Kyoto artisan bakery pastry glass display & black espresso machine
      main.block(counterU, BASE_Y + 1.3, cv + 1.4, 0.48, 0.52, 3.8, 0xffffff, pbr.clearGlass)
      detail.block(counterU, BASE_Y + 1.28, cv - 2.4, 0.48, 0.48, 0.86, 0xffffff, pbr.darkCharcoalFrame)
      for (let k = -2; k <= 2; k++) {
        detail.block(counterU, BASE_Y + 1.12, cv + 1.4 + k * 0.68, 0.26, 0.14, 0.26, 0xd89c4c, solid, 0, 0, 0, sphereGeo)
      }
    } else {
      // Illuminated patisserie / baumkuchen / donburi glass showcase on countertop
      main.block(counterU, BASE_Y + 1.3, cv, 0.48, 0.52, innerSpan - 1.2, 0xffffff, pbr.clearGlass)
      main.block(counterU, BASE_Y + 1.58, cv, 0.52, 0.036, innerSpan - 1.14, 0xd4b274, pbr.brushedBronze)
      for (let k = 0; k < 5; k++) {
        const iv = cv - (innerSpan - 2.2) * 0.5 + ((k + 0.5) * (innerSpan - 2.2)) / 5
        detail.block(
          counterU,
          BASE_Y + 1.14,
          iv,
          0.26,
          0.16,
          0.26,
          t.style === 'jiichiro' ? 0xf2c25c : 0xe6c888,
          solid,
          0,
          0,
          0,
          cylGeo,
        )
      }
    }
  }
}

// ----------------------------------------------------------------------------
// 7. Public Scene Builder Entry Point: gfoSouthB1Art(scene)
// ----------------------------------------------------------------------------

export function gfoSouthB1Art(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const { atlasFlagships, atlasShops } = createGfoSouthB1Atlases()

  const mainGroup = new T.Group()
  mainGroup.name = 'Grand Front Osaka South B1 Main'
  mainGroup.position.set(southWing.x, 0, southWing.z)
  mainGroup.rotation.y = southWing.yaw

  const detailGroup = new T.Group()
  detailGroup.name = 'Grand Front Osaka South B1 Details'
  detailGroup.position.set(southWing.x, 0, southWing.z)
  detailGroup.rotation.y = southWing.yaw

  scene.add(mainGroup, detailGroup)

  const mainBatch = new Batch(mainGroup)
  const detailBatch = new Batch(detailGroup)

  buildFloorSystem(mainBatch, pbr)
  buildCeilingAndPerimeter(mainBatch, detailBatch, pbr, atlasShops)
  buildRikuroFlagship(mainBatch, detailBatch, pbr, atlasFlagships)
  buildKeyucaFlagship(mainBatch, detailBatch, pbr, atlasFlagships)
  buildBoutiquesAndDirectory(mainBatch, detailBatch, pbr, atlasShops)

  mainBatch.finish(115)
  detailBatch.finish(74)
  atlasFlagships.flush(mainGroup, 110)
  atlasShops.flush(mainGroup, 110)

  // Strict per-floor visibility guard (y = -6, dy = 4.6 -> culls cleanly on 1F+)
  return oscFloorVisibility({
    floorY: GFO_SOUTH_B1_Y,
    x0: -22,
    x1: 65,
    z0: -284,
    z1: -141,
    pad: 72,
    dy: 4.6,
    detailPad: 48,
    detailDy: 3.8,
  }).attach(mainGroup, detailGroup)
}
