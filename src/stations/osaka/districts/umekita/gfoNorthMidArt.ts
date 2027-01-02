import * as T from 'three'
import { Batch, glow, label, onResetArt, solid, steel } from '../../../../core/art.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { inRing, localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { umedaHangingSign, type Ink } from '../../signage/index.ts'
import {
  drawOscFascia,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
  type OscRetailPbrPalette,
} from '../oscSharedArt.ts'
import { GFO_SLAB_METRICS, atriumEdge, NORTH_UPPER_RING, northWing } from './gfoCoreLayout.ts'
import {
  boxToRingUV,
  GFO_NORTH_3F_ASICS_BOUNDS,
  GFO_NORTH_3F_MUJI_BOUNDS,
  GFO_NORTH_3F_THELAB_BOUNDS,
  GFO_NORTH_3F_Y,
  GFO_NORTH_4F_CAFEMUJI_BOUNDS,
  GFO_NORTH_4F_INFILL_BOUNDS,
  GFO_NORTH_4F_SHIMANO_BOUNDS,
  GFO_NORTH_4F_THEATER_FOYER_BOUNDS,
  GFO_NORTH_4F_Y,
  GFO_NORTH_5F_HDC_CTERRACE_BOUNDS,
  GFO_NORTH_5F_KOJITUSANSO_BOUNDS,
  GFO_NORTH_5F_SHIMAMURA_BOUNDS,
  GFO_NORTH_5F_Y,
  GFO_NORTH_MID_CEILINGS,
  GFO_NORTH_MID_COLUMNS_UV,
  GFO_NORTH_MID_ESCALATORS,
  GFO_NORTH_MID_FIXTURES,
  GFO_NORTH_MID_LIFT_SHAFTS,
  GFO_NORTH_MID_SHOPS,
  northToWorld,
  type GfoFaceDir,
  type GfoNorthMidFloorNum,
  type GfoNorthMidShopSpec,
} from './gfoNorthMidLayout.ts'
import { GFO_NORTH_TOP_ESCALATOR } from './gfoNorthTopLayout.ts'

// ============================================================================
// Phase 3B — Grand Front Osaka North 3F–5F 4K Twilight Architectural Art
//   (2026-12-15 18:18 JST)
//
// 4K Rendering, Shader, VRAM & Coplanar Guardrails:
//   - ZERO new custom WebGL shaders (`resident === 124`): strictly reuses
//     oscRetailPbr(), OscSignAtlas (1 packed FrontSide atlas per floor,
//     2048 x <= 1600), umedaHangingSign(), and core/art.ts (solid, steel, glow).
//   - Strictly FrontSide-only meshes & materials across all 3 floors.
//   - World-meter floor & ceiling UVs (0 UV stretch on ShapeGeometry!).
//   - Strictly disjoint vertical strata (0 coplanar overlaps!):
//       concourse stone = Y + 0.020, Knowledge Plaza parquet/oak = Y + 0.024,
//       hero zone floor = Y + 0.028, accent trim / rug / lane = Y + 0.032,
//       track striping = Y + 0.0345, vertical structures start at Y + 0.036.
//   - Knowledge Plaza atrium progression (spec_gfo_eventspace_guide_ja.pdf):
//       3F & 4F = warm medium-dark wood parquet + chiselled dark-grey granite rim
//       5F      = honey pale oak + continuous vermilion-red balustrade edge trim!
//   - 3F atrium balustrade is already drawn by grandFront.ts galleryEdge(12),
//     so 3F skips duplicating that balustrade while 4F & 5F render full atrium
//     balcony rims & glass balustrades inside lightweight atriumEdgeGroups
//     visible from 1F–6F Knowledge Plaza without keeping upper retail VRAM resident!
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const sides = [-1, 1] as const

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const fineCylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 32)
const sphereGeo = new T.SphereGeometry(0.5, 18, 14)

const ownedGeos: T.BufferGeometry[] = []

function trackGeo<G extends T.BufferGeometry>(g: G): G {
  ownedGeos.push(g)
  return g
}

onResetArt(() => {
  for (const g of ownedGeos) g.dispose()
  ownedGeos.length = 0
})

function makeUpShape(
  ring: readonly Point[],
  holes: readonly (readonly Point[])[] = [],
  tileMeters = 3.0,
): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([u, v]) => new T.Vector2(u, -v)))
  for (const h of holes) shape.holes.push(new T.Path(h.map(([u, v]) => new T.Vector2(u, -v))))
  const geo = trackGeo(new T.ShapeGeometry(shape))
  if (tileMeters > 0) {
    const uv = geo.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
    }
    uv.needsUpdate = true
  }
  return geo
}

function makeDownShape(
  ring: readonly Point[],
  holes: readonly (readonly Point[])[] = [],
  tileMeters = 3.0,
): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([u, v]) => new T.Vector2(u, v)))
  for (const h of holes) shape.holes.push(new T.Path(h.map(([u, v]) => new T.Vector2(u, v))))
  const geo = trackGeo(new T.ShapeGeometry(shape))
  if (tileMeters > 0) {
    const uv = geo.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
    }
    uv.needsUpdate = true
  }
  return geo
}

function makeNorthGroup(scene: T.Scene, name: string): T.Group {
  const g = new T.Group()
  g.name = name
  g.position.set(northWing.x, 0, northWing.z)
  g.rotation.y = northWing.yaw
  scene.add(g)
  return g
}

function northWorldBounds() {
  let x0 = Infinity
  let x1 = -Infinity
  let z0 = Infinity
  let z1 = -Infinity
  for (const [u, v] of NORTH_UPPER_RING) {
    const [x, z] = northToWorld(u, v)
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (z < z0) z0 = z
    if (z > z1) z1 = z
  }
  return { x0, x1, z0, z1 }
}

const NORTH_WORLD_AABB = northWorldBounds()

function faceParams(f: GfoFaceDir): { rot: number; nu: number; nv: number } {
  switch (f) {
    case '+v':
      return { rot: 0, nu: 0, nv: 1 }
    case '-v':
      return { rot: pi, nu: 0, nv: -1 }
    case '+u':
      return { rot: halfPi, nu: 1, nv: 0 }
    case '-u':
      return { rot: -halfPi, nu: -1, nv: 0 }
  }
}

/** Strictly FrontSide frameless clear-glass balustrade (0 coplanar). */
function addFramelessGlassRail(
  b: Batch,
  pbr: OscRetailPbrPalette,
  u0: number,
  y: number,
  v0: number,
  u1: number,
  v1: number,
  height = 1.14,
  railTint = 0x3b3d42,
) {
  const len = Math.hypot(u1 - u0, v1 - v0)
  if (len < 0.08) return
  const yaw = Math.atan2(v0 - v1, u1 - u0)
  const cu = (u0 + u1) * 0.5
  const cv = (v0 + v1) * 0.5
  // Base dark aluminum glazing shoe cleanly above floor/trim strata
  b.block(cu, y + 0.08, cv, len, 0.088, 0.09, railTint, pbr.darkCharcoalFrame, yaw)
  const glassH = height - 0.172
  b.block(cu, y + 0.128 + glassH * 0.5, cv, Math.max(0.04, len - 0.03), glassH, 0.036, 0xffffff, pbr.clearGlass, yaw)
  b.block(cu, y + height - 0.022, cv, len + 0.015, 0.042, 0.058, 0xc8ccd0, pbr.brushedAluminum, yaw)
  const count = Math.max(2, Math.ceil(len / 2.2))
  for (let i = 0; i <= count; i++) {
    const t = i / count
    b.block(
      u0 + (u1 - u0) * t,
      y + 0.128 + glassH * 0.5,
      v0 + (v1 - v0) * t,
      0.032,
      glassH - 0.012,
      0.052,
      0x585c62,
      steel,
      yaw,
    )
  }
}

/** Knowledge Plaza atrium balcony rim, recessed warm LED cove & glass balustrade (4F & 5F). */
function addKnowledgeAtriumRim(
  b: Batch,
  pbr: OscRetailPbrPalette,
  y: number,
  is5fVermilion: boolean,
) {
  for (let i = 0; i < atriumEdge.length; i++) {
    const a = atriumEdge[i]
    const c = atriumEdge[(i + 1) % atriumEdge.length]
    const len = Math.hypot(c[0] - a[0], c[1] - a[1])
    if (len < 0.1) continue
    const yaw = Math.atan2(a[1] - c[1], c[0] - a[0])
    const mx = (a[0] + c[0]) * 0.5
    const mz = (a[1] + c[1]) * 0.5
    const nx = Math.sin(yaw)
    const nz = Math.cos(yaw)
    const outSign = !inRing([...atriumEdge], mx + nx * 0.25, mz + nz * 0.25) ? 1 : -1

    // Knowledge Plaza architectural dark charcoal-grey horizontal-grooved spandrel fascia
    const su = mx + outSign * nx * 0.16
    const sv = mz + outSign * nz * 0.16
    b.block(su, y - 0.27, sv, len + 0.04, 0.52, 0.28, 0x3b3e42, pbr.darkCharcoalFrame, yaw)
    // Crisp horizontal stainless reveal band across mid spandrel (6f_north_knowledge_plaza_top_08.jpg!)
    b.block(su - outSign * nx * 0.15, y - 0.27, sv - outSign * nz * 0.15, len + 0.02, 0.036, 0.025, 0x9aa0a6, pbr.brushedAluminum, yaw)
    // Warm-white indirect recessed LED ribbon under balcony soffit lip
    b.block(su - outSign * nx * 0.05, y - 0.55, sv - outSign * nz * 0.05, len + 0.02, 0.042, 0.13, 0xffecc2, glow, yaw)

    // Frameless glass balustrade inset 0.14 m onto gallery side
    const gu0 = a[0] + outSign * nx * 0.14
    const gv0 = a[1] + outSign * nz * 0.14
    const gu1 = c[0] + outSign * nx * 0.14
    const gv1 = c[1] + outSign * nz * 0.14
    addFramelessGlassRail(b, pbr, gu0, y, gv0, gu1, gv1, 1.14)

    // Floor edge trim ribbon hugging the inside of the glass balustrade (y + 0.032 -> strictly disjoint!)
    // 4F: chiselled dark-grey granite rim; 5F: signature VERMILION RED edge trim band!
    const trimU = mx + outSign * nx * 0.44
    const trimV = mz + outSign * nz * 0.44
    b.block(
      trimU,
      y + 0.032,
      trimV,
      len + 0.42,
      0.004,
      0.56,
      is5fVermilion ? 0xc42c28 : 0x565552,
      is5fVermilion ? archPlasterMat() : pbr.travertine,
      yaw,
    )
  }
}

/** 3F chiselled dark-grey granite edge border ribbon cleanly outside grandFront.ts 3F balustrade. */
function addFloor3AtriumGraniteTrim(b: Batch, pbr: OscRetailPbrPalette) {
  for (let i = 0; i < atriumEdge.length; i++) {
    const a = atriumEdge[i]
    const c = atriumEdge[(i + 1) % atriumEdge.length]
    const len = Math.hypot(c[0] - a[0], c[1] - a[1])
    if (len < 0.1) continue
    const yaw = Math.atan2(a[1] - c[1], c[0] - a[0])
    const mx = (a[0] + c[0]) * 0.5
    const mz = (a[1] + c[1]) * 0.5
    const nx = Math.sin(yaw)
    const nz = Math.cos(yaw)
    const outSign = !inRing([...atriumEdge], mx + nx * 0.25, mz + nz * 0.25) ? 1 : -1
    const trimU = mx + outSign * nx * 0.46
    const trimV = mz + outSign * nz * 0.46
    b.block(trimU, GFO_NORTH_3F_Y + 0.032, trimV, len + 0.42, 0.004, 0.56, 0x565552, pbr.travertine, yaw)
  }
}

// ----------------------------------------------------------------------------
// 1. Custom 4K Signage & Architectural Graphic Painters (Packed Into OscSignAtlas)
// ----------------------------------------------------------------------------

function drawMujiCrimsonFascia(c: Ink, w: number, h: number, subtitle: string) {
  c.fillStyle = '#7f0019'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffffff'
  c.fillRect(0, h - Math.max(3, h * 0.05), w, Math.max(3, h * 0.05))
  label(c, '無印良品   MUJI', w * 0.5, h * 0.43, h * 0.44, '#ffffff', 800, 'center', w * 0.88)
  label(c, subtitle, w * 0.5, h * 0.8, h * 0.2, '#f5d8dc', 580, 'center', w * 0.9)
}

function drawAsicsFascia(c: Ink, w: number, h: number) {
  c.fillStyle = '#00205b'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffffff'
  c.fillRect(0, 0, w, Math.max(4, h * 0.06))
  // Stylized white ASICS spiral emblem on left
  const cx = w * 0.14
  const cy = h * 0.54
  const r = h * 0.28
  c.strokeStyle = '#ffffff'
  c.lineWidth = Math.max(4, h * 0.065)
  c.beginPath()
  c.arc(cx, cy, r, -0.4, pi * 1.45)
  c.stroke()
  c.beginPath()
  c.arc(cx + r * 0.18, cy, r * 0.48, 0.4, pi * 1.85)
  c.stroke()
  label(c, 'asics', w * 0.36, h * 0.52, h * 0.52, '#ffffff', 840, 'center', w * 0.3)
  label(c, 'GRAND FRONT OSAKA  ·  RUNNING LAB', w * 0.72, h * 0.54, h * 0.22, '#d8e4f5', 660, 'center', w * 0.44)
}

function drawTheLabSign(c: Ink, w: number, h: number) {
  // Curved light-grey plinth face with bold crisp white 3D "The Lab." lettering (2f_3f_north_thelab_activelab_01.jpg!)
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#c6c9c4')
  g.addColorStop(1, '#a4a8a2')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#a8cf38'
  c.fillRect(0, h - Math.max(5, h * 0.08), w, Math.max(5, h * 0.08))
  c.save()
  c.shadowColor = 'rgba(0, 0, 0, 0.38)'
  c.shadowBlur = Math.max(6, h * 0.08)
  c.shadowOffsetY = 3
  label(c, 'The Lab.', w * 0.5, h * 0.48, h * 0.58, '#ffffff', 860, 'center', w * 0.88)
  c.restore()
  label(c, 'ACTIVE LAB 3F  ·  KNOWLEDGE CAPITAL', w * 0.5, h * 0.82, h * 0.16, '#282c26', 680, 'center', w * 0.88)
}

function drawTheLabTotem(c: Ink, w: number, h: number) {
  c.fillStyle = '#142038'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#2588d8'
  c.fillRect(w * 0.08, h * 0.06, w * 0.84, h * 0.46)
  // Geometric digital exhibit infographic motif
  c.fillStyle = '#a8cf38'
  c.beginPath()
  c.moveTo(w * 0.5, h * 0.16)
  c.lineTo(w * 0.76, h * 0.32)
  c.lineTo(w * 0.5, h * 0.46)
  c.lineTo(w * 0.24, h * 0.32)
  c.closePath()
  c.fill()
  label(c, 'The Lab.', w * 0.5, h * 0.62, w * 0.2, '#ffffff', 820, 'center', w * 0.84)
  label(c, 'ACTIVE LAB 3F', w * 0.5, h * 0.73, w * 0.11, '#a8cf38', 700, 'center', w * 0.84)
  label(c, 'SCIENCE · DESIGN · FUTURE', w * 0.5, h * 0.84, w * 0.085, '#c8dff4', 580, 'center', w * 0.86)
}

function drawBornelundFascia(c: Ink, w: number, h: number) {
  c.fillStyle = '#faf6ee'
  c.fillRect(0, 0, w, h)
  // Playful 4-color rainbow top & bottom stripe matching Bornelund KID-O-KID branding
  const cols = ['#e84828', '#f5b81e', '#32a852', '#1e74c8']
  const sw = w / cols.length
  for (let i = 0; i < cols.length; i++) {
    c.fillStyle = cols[i]
    c.fillRect(i * sw, 0, sw + 1, Math.max(6, h * 0.12))
  }
  label(c, 'ボーネルンド  あそびのせかい', w * 0.5, h * 0.48, h * 0.36, '#1f4e8c', 820, 'center', w * 0.88)
  label(c, 'BORNELUND  ·  KID-O-KID INDOOR PLAYGROUND', w * 0.5, h * 0.82, h * 0.2, '#e84828', 700, 'center', w * 0.88)
}

function drawCafeMealMujiFascia(c: Ink, w: number, h: number) {
  // Deep plum-charcoal fascia + luminous crisp white "Café&Meal MUJI" (4f_north_cafemeal_muji_01.jpg!)
  c.fillStyle = '#2a2028'
  c.fillRect(0, 0, w, h)
  c.save()
  c.shadowColor = 'rgba(255, 250, 240, 0.55)'
  c.shadowBlur = Math.max(10, h * 0.18)
  label(c, 'Café&Meal MUJI', w * 0.5, h * 0.48, h * 0.52, '#ffffff', 840, 'center', w * 0.86)
  c.restore()
  label(c, '素の食はおいしい。 · SEASONAL DELI & BAKERY · 4F', w * 0.5, h * 0.84, h * 0.16, '#dcd0d6', 560, 'center', w * 0.88)
}

function drawCafeMujiChalkboard(c: Ink, w: number, h: number) {
  // Dark chalkboard with white outline of Kansai / Japan regional produce map (4f_north_cafemeal_muji_01.jpg!)
  c.fillStyle = '#1e1d20'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#d8d4cc'
  c.lineWidth = Math.max(3, w * 0.014)
  c.beginPath()
  c.moveTo(w * 0.25, h * 0.78)
  c.lineTo(w * 0.34, h * 0.58)
  c.lineTo(w * 0.28, h * 0.38)
  c.lineTo(w * 0.46, h * 0.28)
  c.lineTo(w * 0.68, h * 0.36)
  c.lineTo(w * 0.76, h * 0.56)
  c.lineTo(w * 0.6, h * 0.72)
  c.lineTo(w * 0.48, h * 0.84)
  c.closePath()
  c.stroke()
  label(c, '素の食を食べる', w * 0.5, h * 0.14, w * 0.12, '#f5efe2', 700, 'center', w * 0.86)
  label(c, 'KANSAI HARVEST', w * 0.5, h * 0.92, w * 0.09, '#d6c8b0', 620, 'center', w * 0.86)
}

function drawKnowledgeTheaterMarquee(c: Ink, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#181a1f')
  g.addColorStop(1, '#252220')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#d4a85c'
  c.fillRect(0, 0, w, Math.max(4, h * 0.06))
  c.fillRect(0, h - Math.max(4, h * 0.06), w, Math.max(4, h * 0.06))
  c.save()
  c.shadowColor = 'rgba(255, 226, 160, 0.5)'
  c.shadowBlur = Math.max(10, h * 0.18)
  label(c, 'KNOWLEDGE THEATER   ·   ナレッジシアター', w * 0.5, h * 0.46, h * 0.42, '#fff8ea', 820, 'center', w * 0.9)
  c.restore()
  label(c, 'GRAND FRONT OSAKA NORTH 4F  ·  381-SEAT PERFORMING ARTS HALL', w * 0.5, h * 0.8, h * 0.18, '#d4b882', 620, 'center', w * 0.9)
}

function drawTheaterShowbill(c: Ink, w: number, h: number, title: string, date: string, bg: string, accent: string) {
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  c.fillStyle = accent
  c.fillRect(0, h * 0.58, w, h * 0.42)
  c.strokeStyle = 'rgba(255,255,255,0.35)'
  c.lineWidth = 4
  c.strokeRect(10, 10, w - 20, h - 20)
  // Abstract stage spotlight graphic
  c.fillStyle = 'rgba(255, 240, 200, 0.22)'
  c.beginPath()
  c.moveTo(w * 0.5, h * 0.08)
  c.lineTo(w * 0.84, h * 0.58)
  c.lineTo(w * 0.16, h * 0.58)
  c.closePath()
  c.fill()
  label(c, 'KNOWLEDGE THEATER', w * 0.5, h * 0.14, w * 0.085, '#f2e6cf', 700, 'center', w * 0.86)
  label(c, title, w * 0.5, h * 0.42, w * 0.16, '#ffffff', 840, 'center', w * 0.86)
  label(c, date, w * 0.5, h * 0.74, w * 0.11, '#ffffff', 720, 'center', w * 0.86)
  label(c, 'WINTER 2026 SEASON', w * 0.5, h * 0.88, w * 0.08, '#f6eee0', 600, 'center', w * 0.86)
}

function drawShimanoSquareFascia(c: Ink, w: number, h: number) {
  // Matte dark charcoal fascia + glowing warm-cream hexagon S emblem + SHIMANO SQUARE (4f_north_shimano_square_01.jpg!)
  c.fillStyle = '#25282c'
  c.fillRect(0, 0, w, h)
  const cx = w * 0.19
  const cy = h * 0.52
  const r = h * 0.26
  c.save()
  c.shadowColor = 'rgba(255, 232, 194, 0.75)'
  c.shadowBlur = Math.max(10, h * 0.2)
  c.strokeStyle = '#fff5e2'
  c.lineWidth = Math.max(3, h * 0.05)
  c.beginPath()
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * pi * 2 - halfPi
    const px = cx + Math.cos(a) * r
    const py = cy + Math.sin(a) * r
    if (i === 0) c.moveTo(px, py)
    else c.lineTo(px, py)
  }
  c.closePath()
  c.stroke()
  label(c, 'SHIMANO SQUARE', w * 0.56, h * 0.54, h * 0.46, '#fff8ea', 780, 'center', w * 0.66)
  c.restore()
}

function drawHdcMosaicPanel(c: Ink, w: number, h: number, withHeader: boolean) {
  // Iconic horizontal teal-blue, cobalt, cream & silver glass-mosaic tile pattern (5f_north_hdc_osaka_01.jpg!)
  c.fillStyle = '#3c5a6e'
  c.fillRect(0, 0, w, h)
  const palette = ['#2a6c8e', '#4c94b0', '#7ec2cf', '#dce4e8', '#3c526e', '#6aa49c', '#9eb8c4', '#2c4866']
  const rows = 36
  const cols = 12
  const rh = h / rows
  const cw = w / cols
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const idx = (r * 7 + col * 5 + (r % 3)) % palette.length
      c.fillStyle = palette[idx]
      c.fillRect(col * cw + 1, r * rh + 1, cw - 2, rh - 2)
    }
  }
  if (withHeader) {
    // Glowing orange double-ring + crisp white "C terrace" logo near top (5f_north_hdc_osaka_01.jpg!)
    c.fillStyle = 'rgba(24, 38, 52, 0.45)'
    c.fillRect(w * 0.08, h * 0.07, w * 0.84, h * 0.16)
    c.strokeStyle = '#f26a2e'
    c.lineWidth = Math.max(4, w * 0.015)
    c.beginPath()
    c.arc(w * 0.24, h * 0.15, h * 0.042, 0, pi * 2)
    c.stroke()
    label(c, 'C terrace', w * 0.56, h * 0.155, h * 0.095, '#ffffff', 820, 'center', w * 0.56)
    // Mounted widescreen architectural showcase monitor below logo
    c.fillStyle = '#181c22'
    c.fillRect(w * 0.22, h * 0.27, w * 0.56, h * 0.24)
    c.fillStyle = '#4e7896'
    c.fillRect(w * 0.24, h * 0.29, w * 0.52, h * 0.2)
    label(c, 'HDC OSAKA 5F', w * 0.5, h * 0.39, h * 0.06, '#ffffff', 760, 'center', w * 0.48)
  }
}

function drawJustCurtainFascia(c: Ink, w: number, h: number) {
  c.fillStyle = '#f8f7f3'
  c.fillRect(0, 0, w, h)
  // Flanking teal-blue HDC mosaic end strips (5f_north_hdc_showroom_02.jpg!)
  const pal = ['#2a6c8e', '#589eb8', '#b8ccd4', '#38526e']
  const stripW = w * 0.13
  for (let side = 0; side < 2; side++) {
    const sx = side === 0 ? 0 : w - stripW
    for (let r = 0; r < 10; r++) {
      c.fillStyle = pal[(r + side * 2) % pal.length]
      c.fillRect(sx, (r * h) / 10, stripW, h / 10 - 1)
    }
  }
  label(c, 'JUST CURTAIN', w * 0.5, h * 0.52, h * 0.48, '#26292e', 800, 'center', w * 0.68)
}

function drawKojitusansoFascia(c: Ink, w: number, h: number) {
  // Matte-black fascia with bold white calligraphic "好日山荘 since 1924" (5f_north_kojitusanso_01.jpg!)
  c.fillStyle = '#141618'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#c8a670'
  c.fillRect(0, h - Math.max(3, h * 0.05), w, Math.max(3, h * 0.05))
  c.save()
  c.shadowColor = 'rgba(255, 255, 255, 0.32)'
  c.shadowBlur = Math.max(8, h * 0.14)
  label(c, '好日山荘', w * 0.32, h * 0.44, h * 0.54, '#ffffff', 860, 'center', w * 0.46)
  c.restore()
  label(c, 'since 1924', w * 0.32, h * 0.82, h * 0.2, '#e2dfd8', 680, 'center', w * 0.34)
  label(c, 'MOUNTAIN CLIMBING · TREKKING · CAMP · OUTDOOR', w * 0.72, h * 0.52, h * 0.2, '#d8d6ce', 660, 'center', w * 0.44)
}

function drawKojiPegboardGraphic(c: Ink, w: number, h: number) {
  // Perforated warm birch pegboard pattern + bold dark typography (5f_north_kojitusanso_01.jpg!)
  c.fillStyle = '#e4c9a2'
  c.fillRect(0, 0, w, h)
  c.fillStyle = 'rgba(110, 78, 42, 0.26)'
  for (let y = 12; y < h; y += 16) {
    for (let x = 12; x < w; x += 16) {
      c.fillRect(x, y, 3, 3)
    }
  }
  label(c, '関西の山を遊びつくそう。', w * 0.42, h * 0.18, h * 0.13, '#1a1b1d', 820, 'center', w * 0.74)
  label(c, 'EXPLORE THE MOUNTAINS OF KANSAI.', w * 0.42, h * 0.3, h * 0.065, '#3b3228', 700, 'center', w * 0.74)
  // Three alpine pack series callout plaques
  const cards = ['ALPINE 20', 'TREK 30', 'EXPEDITION 40']
  for (let i = 0; i < 3; i++) {
    const cx = w * (0.18 + i * 0.28)
    c.fillStyle = '#4e545c'
    c.fillRect(cx - w * 0.1, h * 0.38, w * 0.2, h * 0.08)
    label(c, cards[i], cx, h * 0.425, h * 0.05, '#ffffff', 720, 'center', w * 0.18)
  }
}

function drawShimamuraClassicalFascia(c: Ink, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#221c18')
  g.addColorStop(1, '#312720')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#cfa866'
  c.fillRect(0, 0, w, Math.max(4, h * 0.06))
  c.fillRect(0, h - Math.max(4, h * 0.06), w, Math.max(4, h * 0.06))
  label(c, '島村楽器   SHIMAMURA MUSIC', w * 0.5, h * 0.42, h * 0.4, '#faf4e6', 800, 'center', w * 0.88)
  label(c, 'GRAND FRONT OSAKA CLASSICAL SALON  ·  STEINWAY & SONS', w * 0.5, h * 0.78, h * 0.2, '#e2c286', 660, 'center', w * 0.9)
}

// ----------------------------------------------------------------------------
// 2. Shared Per-Floor Shell: Concourse Stone, Knowledge Plaza Parquet/Oak,
//    Ceiling Slab (Clear of Atrium, Escalators & ALL 3 Lift Shafts),
//    Perimeter Liner, Escalator Well Guardrails & Gallery Columns
// ----------------------------------------------------------------------------

function buildNorthFloorArchitecture(
  main: Batch,
  detail: Batch,
  atrium: Batch,
  pbr: OscRetailPbrPalette,
  floor: GfoNorthMidFloorNum,
) {
  const { y, ceilingY, shopH } = GFO_NORTH_MID_CEILINGS[floor]

  // 1. World-meter tiled pale honed stone floor overlay (y + 0.020 — 0 UV stretch!)
  const floorHoles: Point[][] = [[...atriumEdge]]
  for (const esc of GFO_NORTH_MID_ESCALATORS) {
    if (esc.toFloor === floor) floorHoles.push(boxToRingUV(esc.well, 0.02))
  }
  main.block(
    0,
    y + 0.02,
    0,
    1,
    1,
    1,
    0xeeebe2,
    pbr.champagneLimestone,
    0,
    -halfPi,
    0,
    makeUpShape(NORTH_UPPER_RING, floorHoles, 3.0),
  )

  // 2. Knowledge Plaza Gallery Pale Bleached Oak Ring Overlay (y + 0.024 -> strictly disjoint from stone!)
  //    Uses desaturated pbr.travertine base (never double-saturated warmOak orange):
  //    3F & 4F: refined pale-ash oak parquet (0xe2d9ca)
  //    5F: pale bleached honey oak (0xebe3d5)
  const plazaWoodTint = floor === 5 ? 0xebe3d5 : 0xe2d9ca
  const plazaOuter: Point[] = [
    [-46.5, -69.5],
    [27.5, -69.5],
    [27.5, -120.0],
    [-46.5, -120.0],
  ]
  const plazaHoles: Point[][] = [[...atriumEdge]]
  for (const esc of GFO_NORTH_MID_ESCALATORS) {
    if (esc.toFloor === floor) plazaHoles.push(boxToRingUV(esc.well, 0.04))
  }
  main.block(
    0,
    y + 0.024,
    0,
    1,
    1,
    1,
    plazaWoodTint,
    pbr.travertine,
    0,
    -halfPi,
    0,
    makeUpShape(plazaOuter, plazaHoles, 2.6),
  )

  // 3. Knowledge Plaza Atrium Rim & Glass Balustrades
  //    3F: grandFront.ts already renders galleryEdge(12), so only add chiselled granite edge trim!
  //    4F: dark charcoal rim + glass rail + chiselled granite edge trim (in atriumEdgeGroup!)
  //    5F: dark charcoal rim + glass rail + VERMILION RED edge trim band (in atriumEdgeGroup!)
  if (floor === 3) {
    addFloor3AtriumGraniteTrim(main, pbr)
  } else {
    addKnowledgeAtriumRim(atrium, pbr, y, floor === 5)
  }

  // 4. Ceiling Underside Slab (strictly at GFO_SLAB_METRICS ceilingY; open over atriumEdge,
  //    outgoing escalator wells unified at pad = 0.02 & ALL 3 lift shafts so ZERO slab clipping!)
  const ceilHoles: Point[][] = [[...atriumEdge]]
  for (const esc of GFO_NORTH_MID_ESCALATORS) {
    if (esc.fromFloor === floor) ceilHoles.push(boxToRingUV(esc.well, 0.02))
  }
  if (floor === 5) {
    ceilHoles.push(boxToRingUV(GFO_NORTH_TOP_ESCALATOR.well, 0.02))
  }
  for (const lf of GFO_NORTH_MID_LIFT_SHAFTS) {
    ceilHoles.push(boxToRingUV(lf.shaftBox, 0.05))
  }
  main.block(
    0,
    ceilingY,
    0,
    1,
    1,
    1,
    0xf5f2ea,
    pbr.matteWhiteCeiling,
    0,
    halfPi,
    0,
    makeDownShape(NORTH_UPPER_RING, ceilHoles, 3.5),
  )

  // 5. Bright Recessed Architectural Ceiling Light Grids Across Open Public Galleries
  //    (Strictly checks atriumEdge, ALL 3 lift shafts, escalator wells & closed shops so 0 clipping!)
  const closed = GFO_NORTH_MID_SHOPS.filter((s) => s.floor === floor)
  const bezelY = ceilingY - 0.048
  const diffY = ceilingY - 0.068
  const isBlockedLight = (lu: number, lv: number) => {
    // Keep out of Knowledge Plaza void
    if (lu > -24.5 && lu < 8.5 && lv > -113.5 && lv < -76.5) return true
    // Keep out of ALL 3 lift shafts with generous margin
    for (const lf of GFO_NORTH_MID_LIFT_SHAFTS) {
      if (lu > lf.shaftBox.u0 - 1.2 && lu < lf.shaftBox.u1 + 1.2 && lv + 2.4 > lf.shaftBox.v0 - 1.2 && lv - 2.4 < lf.shaftBox.v1 + 1.2)
        return true
    }
    // Keep out of escalator wells on this floor
    for (const esc of GFO_NORTH_MID_ESCALATORS) {
      if (esc.fromFloor !== floor && esc.toFloor !== floor) continue
      if (lu > esc.well.u0 - 1.0 && lu < esc.well.u1 + 1.0 && lv + 2.4 > esc.well.v0 - 1.0 && lv - 2.4 < esc.well.v1 + 1.0)
        return true
    }
    if (floor === 5) {
      const w56 = GFO_NORTH_TOP_ESCALATOR.well
      if (lu > w56.u0 - 1.0 && lu < w56.u1 + 1.0 && lv + 2.4 > w56.v0 - 1.0 && lv - 2.4 < w56.v1 + 1.0)
        return true
    }
    // Keep out of 3F The Lab dark charcoal ceiling & ASICS giant lightboxes
    if (floor === 3 && lu < -25.0 && lv < -113.5 && lv > -138.5) return true
    if (floor === 3 && lu > -25.0 && lu < -5.5 && lv > -70.0 && lv < -50.5) return true
    // Keep out of closed perimeter shops
    return closed.some((s) => lu > s.u0 - 0.6 && lu < s.u1 + 0.6 && lv + 2.4 > s.v0 - 0.4 && lv - 2.4 < s.v1 + 0.4)
  }

  for (const lv of [-16.0, -26.0, -36.0, -46.0, -58.0, -73.0, -86.0, -104.0, -116.5, -130.0, -142.0, -156.0, -170.0]) {
    for (const lu of [-40.0, -31.0, -20.0, -11.0, 0.5, 6.5, 16.5, 23.0]) {
      if (isBlockedLight(lu, lv)) continue
      detail.block(lu, bezelY, lv, 0.34, 0.016, 4.4, 0xe8e4dc, pbr.matteWhiteCeiling)
      detail.block(lu, diffY, lv, 0.22, 0.014, 4.2, 0xfff6e2, glow)
    }
  }

  // Warm recessed timber-slat soffit accents flanking Knowledge Plaza South & North Promenades
  const slatY = ceilingY - 0.08
  for (let i = 0; i < 14; i++) {
    const su = -22.0 + (i * 28.0) / 13
    detail.block(su, slatY, -73.5, 0.14, 0.1, 3.6, 0xc8a886, pbr.walnut)
    detail.block(su, slatY, -116.5, 0.14, 0.1, 3.6, 0xc8a886, pbr.walnut)
  }
  for (const sv of [-75.4, -71.6, -118.4, -114.6]) {
    detail.block(-8.0, ceilingY - 0.12, sv, 28.2, 0.032, 0.09, 0xfff0cc, glow)
  }

  // 6. Clean Interior Perimeter Liner Wall Inset at 0.88 m inside NORTH_UPPER_RING
  const PERIMETER_INSET = 0.88
  const wallH = ceilingY - (y + 0.036)
  wallRuns([...NORTH_UPPER_RING], (mx, mz, yaw, len) => {
    const nx = Math.sin(yaw)
    const nz = Math.cos(yaw)
    const sign = inRing([...NORTH_UPPER_RING], mx - nx * PERIMETER_INSET, mz - nz * PERIMETER_INSET) ? -1 : 1
    const wx = mx + sign * nx * PERIMETER_INSET
    const wz = mz + sign * nz * PERIMETER_INSET
    main.block(wx, y + 0.036 + wallH * 0.5, wz, len + 0.04, wallH, 0.22, 0xebe6dc, pbr.champagneLimestone, yaw)
    detail.block(wx, y + 0.1, wz, len, 0.12, 0.25, 0x5c5750, pbr.travertine, yaw)
  })

  // 7. Subtle Structural Gallery Columns (clear of the 4 grandFront.ts drum columns!)
  for (const [cu, cv] of GFO_NORTH_MID_COLUMNS_UV) {
    main.block(cu, y + 0.036 + (shopH - 0.04) * 0.5, cv, 0.8, shopH - 0.04, 0.8, 0xeee9df, pbr.champagneLimestone)
    detail.block(cu, y + 0.12, cv, 0.84, 0.16, 0.84, 0x54504a, pbr.travertine)
    detail.block(cu, y + shopH - 0.06, cv, 0.84, 0.08, 0.84, 0xb89c74, pbr.brushedBronze)
  }

  // 8. Escalator Well Frameless Glass Guardrails & Full 4-Sided Interlayer Well Collars
  const plaster = archPlasterMat()
  for (const esc of GFO_NORTH_MID_ESCALATORS) {
    if (esc.toFloor !== floor) continue
    const { u0, u1, v0, v1 } = esc.well
    addFramelessGlassRail(main, pbr, u0 - 0.06, y, v0, u0 - 0.06, v1, 1.12)
    addFramelessGlassRail(main, pbr, u1 + 0.06, y, v0, u1 + 0.06, v1, 1.12)
    const closeV = esc.from[1] > esc.to[1] ? v1 + 0.06 : v0 - 0.06
    addFramelessGlassRail(main, pbr, u0 - 0.06, y, closeV, u1 + 0.06, closeV, 1.12)
    // Full 4-sided plenum well collar sealing from lower floor ceilingY up to arriving floor slab
    // (esc2to3 collar lives in grandFront.ts knowledge() so it stays visible from both 2F & 3F!)
    if (esc.fromFloor >= 3) {
      const lowerKey = `${esc.fromFloor}F` as '3F' | '4F'
      const lowerCeilY = GFO_SLAB_METRICS[lowerKey].ceilingY!
      addWellCollar(main, {
        x0: u0 - 0.02,
        x1: u1 + 0.02,
        z0: v0 - 0.02,
        z1: v1 + 0.02,
        yLo: lowerCeilY - 0.01,
        yHi: y + 0.015,
        thickness: 0.12,
        outset: 0.02,
        wallColor: 0x3b3e42,
        trimColor: 0xb89c74,
        wallMaterial: plaster,
        trimMaterial: pbr.brushedBronze,
      })
    }
  }
}

// ----------------------------------------------------------------------------
// 3. Refined Boutique & Showroom Storefront Builder (Perimeter Tenants)
// ----------------------------------------------------------------------------

function registerNorthShopPanels(atlas: OscSignAtlas, floor: GfoNorthMidFloorNum) {
  for (const shop of GFO_NORTH_MID_SHOPS) {
    if (shop.floor !== floor) continue
    const dirs: GfoFaceDir[] = shop.secondaryFront ? [shop.front, shop.secondaryFront] : [shop.front]
    for (const dir of dirs) {
      const span = dir === '+u' || dir === '-u' ? shop.v1 - shop.v0 : shop.u1 - shop.u0
      const signW = Math.min(8.2, Math.max(3.6, span - 1.4))
      const signH = floor <= 4 ? 0.52 : 0.68
      const id = `${shop.id}-${dir}`
      if (atlas.hasPanel(id)) continue
      atlas.addPanel(
        id,
        signW,
        signH,
        (c, cw, ch) => {
          if (shop.style === 'bornelund') {
            drawBornelundFascia(c, cw, ch)
          } else if (shop.style === 'justCurtain') {
            drawJustCurtainFascia(c, cw, ch)
          } else {
            drawOscFascia(c, cw, ch, {
              title: shop.name,
              sub: shop.sub,
              bg: shop.fasciaBg,
              fg: shop.fasciaFg,
              accent: shop.accent,
            })
          }
        },
        { texts: [shop.name, shop.sub] },
      )
    }
  }
}

function buildNorthStorefront(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  shop: GfoNorthMidShopSpec,
) {
  const base = shop.y + 0.036
  const H = shop.height - 0.04
  const inset = 0.04
  const u0 = shop.u0 + inset
  const u1 = shop.u1 - inset
  const v0 = shop.v0 + inset
  const v1 = shop.v1 - inset
  const cu = (u0 + u1) * 0.5
  const cv = (v0 + v1) * 0.5
  const du = u1 - u0
  const dv = v1 - v0

  // Solid Tower C Back-of-House Core enclosing interContinentalLift (-6,-160) — clean architectural cladding, NO doors!
  if (shop.style === 'towerCCore') {
    main.block(cu, base + H * 0.5, cv, du, H, dv, 0x5c5852, pbr.travertine)
    detail.block(cu, base + 0.1, cv, du + 0.06, 0.16, dv + 0.06, 0x363432, pbr.darkCharcoalFrame)
    detail.block(cu, base + H - 0.08, cv, du + 0.06, 0.12, dv + 0.06, 0xa89274, pbr.brushedBronze)
    atlas.stamp(`${shop.id}-${shop.front}`, u0 - 0.04, base + H - 0.42, cv, -halfPi)
    return
  }

  const isDark =
    shop.style === 'ikedaya' ||
    shop.style === 'maruhon' ||
    shop.style === 'kashiwa' ||
    shop.style === 'hida' ||
    shop.style === 'takara' ||
    shop.style === 'woodone' ||
    shop.style === 'miratap' ||
    shop.style === 'hmv' ||
    shop.style === 'restroom'

  const isWood =
    shop.style === 'ikedaya' ||
    shop.style === 'maruhon' ||
    shop.style === 'kashiwa' ||
    shop.style === 'hida' ||
    shop.style === 'woodone'

  const fasciaH = shop.floor <= 4 ? 0.56 : 0.76
  const portalH = H - fasciaH - 0.02
  const fasciaY = base + H - fasciaH * 0.5
  const faces: GfoFaceDir[] = shop.secondaryFront ? [shop.front, shop.secondaryFront] : [shop.front]

  // Structural rear core inset 0.65 m behind glazed fronts (extra depth for Bornelund dome & JUST CURTAIN drape!)
  const recess = shop.style === 'bornelund' || shop.style === 'justCurtain' ? 1.85 : 0.52
  const cU0 = u0 + (faces.includes('-u') ? recess : 0.08)
  const cU1 = u1 - (faces.includes('+u') ? recess : 0.08)
  const cV0 = v0 + (faces.includes('-v') ? recess : 0.08)
  const cV1 = v1 - (faces.includes('+v') ? recess : 0.08)
  const shellMat = isWood ? pbr.warmOak : isDark ? pbr.travertine : pbr.champagneLimestone
  const shellTint = isWood ? 0xd8c2a4 : isDark ? 0x64605b : 0xf2ede4
  if (cU1 > cU0 + 0.2 && cV1 > cV0 + 0.2) {
    main.block(
      (cU0 + cU1) * 0.5,
      base + 0.012 + (H - 0.024) * 0.5,
      (cV0 + cV1) * 0.5,
      cU1 - cU0,
      H - 0.024,
      cV1 - cV0,
      shellTint,
      shellMat,
    )
  }

  const renderFace = (dir: GfoFaceDir) => {
    const { rot, nu, nv } = faceParams(dir)
    const isU = dir === '+u' || dir === '-u'
    const width = isU ? dv : du
    const fu = cu + nu * (du * 0.5)
    const fv = cv + nv * (dv * 0.5)
    const at = (t: number, d: number): Point => (isU ? [fu + nu * d, fv - nu * t] : [fu + nv * t, fv + nv * d])

    // Upper fascia & crisp proud OscSignAtlas panel
    const [hx, hz] = at(0, -0.06)
    const headerTint =
      shop.style === 'daikin'
        ? 0xe8f4fc
        : shop.style === 'hmv'
          ? 0x1d1e22
          : isWood
            ? 0xd6bfa2
            : isDark
              ? 0x36383c
              : 0xf4f0e8
    const headerMat = isWood ? pbr.warmOak : pbr.matteWhiteCeiling
    main.block(hx, fasciaY, hz, width - 0.04, fasciaH - 0.01, 0.2, headerTint, headerMat, rot)
    const [sx, sz] = at(0, 0.068)
    atlas.stamp(`${shop.id}-${dir}`, sx, fasciaY, sz, rot)

    const [lx, lz] = at(0, -0.05)
    detail.block(
      lx,
      base + portalH - 0.03,
      lz,
      width - 0.42,
      0.032,
      0.056,
      shop.style === 'daikin' ? 0x7ce0ff : shop.style === 'hmv' ? 0xff4ca8 : 0xffe4b0,
      glow,
      rot,
    )

    if (shop.style === 'restroom') {
      const [rx, rz] = at(0, -0.04)
      main.block(rx, base + 0.008 + (portalH - 0.024) * 0.5, rz, width - 0.28, portalH - 0.024, 0.14, 0x726b64, pbr.travertine, rot)
      const doorH = Math.min(2.16, portalH - 0.08)
      const [dx, dz] = at(0, 0.055)
      detail.block(dx, base + 0.02 + doorH * 0.5, dz, 2.4, doorH, 0.045, 0xd8c0a0, pbr.warmOak, rot)
      return
    }

    // Recessed showcase backdrop
    const [bx, bz] = at(0, -recess + 0.12)
    const backTint =
      shop.style === 'bornelund'
        ? 0xf7f2e4
        : shop.style === 'daikin'
          ? 0xe8f5fc
          : shop.style === 'justCurtain'
            ? 0xece8df
            : isDark
              ? 0x766e66
              : 0xebe3d5
    main.block(bx, base + 0.014 + (portalH - 0.04) * 0.5, bz, width - 0.6, portalH - 0.04, 0.06, backTint, pbr.matteWhiteCeiling, rot)

    // Clear architectural front glazing & slender mullions
    const [gx, gz] = at(0, 0.01)
    main.block(gx, base + 0.014 + (portalH - 0.06) * 0.5, gz, width - 0.4, portalH - 0.06, 0.032, 0xffffff, pbr.clearGlass, rot)
    const frameMat = shop.style === 'bornelund' ? pbr.warmOak : isWood ? pbr.brushedBronze : pbr.darkCharcoalFrame
    const bays = Math.max(3, Math.round(width / 2.8))
    for (let i = 0; i <= bays; i++) {
      const t = -width * 0.5 + (i * width) / bays
      const [mx, mz] = at(t, 0.02)
      detail.block(mx, base + 0.006 + (portalH - 0.02) * 0.5, mz, 0.075, portalH - 0.02, 0.1, 0xffffff, frameMat, rot)
    }

    // ---- Bespoke Storefront Interior Vistas ----
    if (shop.style === 'bornelund' && dir === '+u') {
      // Bright glazed 2026 dome ball-pit & colorful climbing blocks visible right through windows!
      const [dx, dz] = at(0, -0.98)
      // Translucent turquoise play dome + colorful ball-pit bed (7.8 m wide along glass x 1.4 m deep inside recess!)
      detail.block(dx, base + 0.24, dz, 7.8, 0.42, 1.4, 0xf2c844, solid, rot)
      detail.block(dx, base + 1.05, dz, 2.6, 1.42, 1.32, 0x6cd2e8, pbr.frostedGlass, rot, 0, 0, sphereGeo)
      const ballCols = [0xe84828, 0xf5c424, 0x32a852, 0x2a88e0, 0xf47ca4]
      for (let b = -5; b <= 5; b++) {
        const [bx2, bz2] = at(b * 0.68, -0.92)
        detail.block(bx2, base + 0.4, bz2, 0.36, 0.36, 0.36, ballCols[Math.abs(b) % ballCols.length], solid, 0, 0, 0, sphereGeo)
      }
      // Colorful soft-play climbing steps on north flank
      for (let step = 0; step < 3; step++) {
        const [sx2, sz2] = at(5.6 + step * 0.7, -0.95)
        detail.block(sx2, base + 0.22 + step * 0.18, sz2, 0.64, 0.4 + step * 0.36, 0.9, ballCols[step], solid, rot)
      }
      return
    }

    if (shop.style === 'justCurtain' && dir === '+v') {
      // Iconic central ivory sheer draped curtain column + indoor ficus tree (5f_north_hdc_showroom_02.jpg!)
      const [cx, cz] = at(0, -1.05)
      detail.block(cx, base + 1.32, cz, 1.36, 2.58, 1.36, 0xf7f4e8, pbr.matteWhiteCeiling, 0, 0, 0, fineCylGeo)
      // Soft illuminated floor ring & cushion display table
      detail.block(cx, base + 0.015, cz, 2.8, 0.02, 1.6, 0xebe5d8, pbr.champagneLimestone, rot)
      const [px, pz] = at(2.1, -0.95)
      detail.block(px, base + 0.3, pz, 0.44, 0.52, 0.44, 0x3c3a38, pbr.darkCharcoalFrame, 0, 0, 0, fineCylGeo)
      detail.block(px, base + 1.15, pz, 0.78, 0.92, 0.78, 0x426c38, solid, 0, 0, 0, sphereGeo)
      return
    }

    // Standard curated display plinths & brand-coded showcase silhouettes
    const dispCount = Math.max(2, Math.min(5, Math.floor(width / 3.6)))
    for (let i = 0; i < dispCount; i++) {
      const t = -width * 0.34 + (dispCount > 1 ? (i * width * 0.68) / (dispCount - 1) : 0)
      const [px, pz] = at(t, -0.24)
      detail.block(px, base + 0.004 + 0.35, pz, 1.3, 0.7, 0.22, 0xeee8dc, pbr.champagneLimestone, rot)
      const merchCol =
        shop.style === 'ikedaya'
          ? [0xb82428, 0x1c3252, 0x5c3622, 0x265c3a, 0xd47892][i % 5]
          : shop.style === 'daikin'
            ? [0xf8fafc, 0x009fe3, 0xd8eef8][i % 3]
            : shop.style === 'hmv'
              ? [0xe6007e, 0x1d1e22, 0xf2d438, 0x2e82d8][i % 4]
              : shop.style === 'maruhon' || shop.style === 'kashiwa' || shop.style === 'hida' || shop.style === 'woodone'
                ? [0xc89a68, 0x7e5a3c, 0xe4cca4][i % 3]
                : [0xd4c8b4, 0x486074, 0x34383e, 0x8a9aa6][i % 4]
      detail.block(px, base + 0.712 + 0.22, pz, 0.44, 0.44, 0.14, merchCol, solid, rot)
      const [px2, pz2] = at(t + 0.36, -0.24)
      detail.block(px2, base + 0.712 + 0.17, pz2, 0.28, 0.34, 0.12, 0xf5f0e4, solid, rot)
    }
  }

  renderFace(shop.front)
  if (shop.secondaryFront) renderFace(shop.secondaryFront)
}

// ----------------------------------------------------------------------------
// 4. Floor 3 Builder (y = 12): 無印良品 3F & MUJI Coffee, The Lab. Active Lab,
//    ASICS Renewal 2025, ボーネルンド KID-O-KID, 池田屋, マルホン, KASHIWA
// ----------------------------------------------------------------------------

function buildNorthFloor3(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = makeNorthGroup(scene, 'Grand Front North 3F Main')
  const detailG = makeNorthGroup(scene, 'Grand Front North 3F Detail')
  const atriumG = makeNorthGroup(scene, 'Grand Front North 3F Atrium')
  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atrium = new Batch(atriumG)
  const atlas = new OscSignAtlas({
    name: 'GFO North 3F Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    lit: true,
    theme: 'grandFront',
  })

  registerNorthShopPanels(atlas, 3)
  atlas
    .addPanel('muji3f_portal', 8.6, 0.54, (c, w, h) => drawMujiCrimsonFascia(c, w, h, 'LIVING · FOOD · MUJI COFFEE · NORTH 3F'), {
      texts: ['無印良品', 'MUJI'],
    })
    .addPanel(
      'muji3f_coffee_menu',
      5.2,
      0.52,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'MUJI Coffee  ·  自家焙煎コーヒー',
          sub: 'FRESH ROASTED BEANS · ESPRESSO · DRIP COFFEE',
          bg: '#382a20',
          fg: '#faf2e6',
          accent: '#c89a64',
        }),
      { texts: ['MUJI Coffee'] },
    )
    .addPanel('asics3f_portal', 7.4, 0.54, drawAsicsFascia, { texts: ['ASICS', 'GRAND FRONT OSAKA'] })
    .addPanel('thelab3f_plinth', 1.98, 0.98, drawTheLabSign, { texts: ['The Lab.', 'ACTIVE LAB 3F'] })
    .addPanel('thelab3f_totem', 0.9, 1.85, drawTheLabTotem, { texts: ['The Lab.', 'ACTIVE LAB 3F'] })

  buildNorthFloorArchitecture(main, detail, atrium, pbr, 3)
  for (const shop of GFO_NORTH_MID_SHOPS) {
    if (shop.floor === 3) buildNorthStorefront(main, detail, atlas, pbr, shop)
  }

  const Y3 = GFO_NORTH_3F_Y

  // ---- HERO 1: Walk-In 無印良品 3F (Living, Food & MUJI Coffee) ----
  const mb = GFO_NORTH_3F_MUJI_BOUNDS
  const mcu = (mb.u0 + mb.u1) * 0.5
  const mcv = (mb.v0 + mb.v1) * 0.5
  const mdu = mb.u1 - mb.u0
  const mdv = mb.v1 - mb.v0
  // Pale bleached oak wood plank floor (y + 0.028 — calibrated desaturated pale oak, NEVER saturated orange!)
  main.block(mcu, Y3 + 0.028, mcv, mdu - 0.1, 0.004, mdv - 0.1, 0xede7dc, pbr.travertine)
  // Indigo woven living-room showcase rug (y + 0.032 — matching 2f_4f_north_muji_renewal_02.webp!)
  detail.block(-14.5, Y3 + 0.032, -16.5, 5.2, 0.004, 6.2, 0x3b4e7c, solid)

  // East flagship portal header beam + crimson & white 無印良品 MUJI fascia (y = 14.31 -> unclipped!)
  main.block(mb.u1 - 0.18, Y3 + 2.31, -26.0, 0.34, 0.56, 17.6, 0x7f0019, pbr.matteWhiteCeiling)
  atlas.stamp('muji3f_portal', mb.u1 + 0.03, Y3 + 2.31, -26.0, halfPi)

  // White exposed-MEP ceiling look inside MUJI 3F (painted white ductwork pipes + matte black spot tracks!)
  for (let i = 0; i < 6; i++) {
    const pv = mb.v0 + 4.0 + i * 6.8
    detail.pipe(mb.u0 + 1.4, Y3 + 2.5, pv, mb.u1 - 1.2, Y3 + 2.5, pv, 0.085, 0xf2f0ea, pbr.matteWhiteCeiling)
    detail.block(mcu, Y3 + 2.46, pv + 2.2, mdu - 3.6, 0.045, 0.055, 0x26282c, pbr.darkCharcoalFrame)
  }

  const jarCols = [0xebe5d8, 0xc8a472, 0x5c4636, 0x8ea07c, 0xd85c38, 0x3c4e68]
  for (const fx of GFO_NORTH_MID_FIXTURES) {
    if (fx.floor !== 3) continue
    if (fx.kind === 'mujiWall') {
      main.block(fx.u, Y3 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xf3f0e8, pbr.matteWhiteCeiling)
    } else if (fx.kind === 'mujiShelf') {
      // Raw pale cedar MUJI shelving bay with 4 tidy tiers of storage baskets & food packs
      main.block(fx.u, Y3 + 0.94, fx.v, fx.w - 0.08, 1.8, 0.16, 0xe8d8be, pbr.warmOak)
      main.block(fx.u, Y3 + 0.09, fx.v, fx.w, 0.12, fx.d, 0xdcc8a8, pbr.warmOak)
      for (const su of sides) {
        main.block(fx.u + su * (fx.w * 0.5 - 0.04), Y3 + 0.94, fx.v, 0.08, 1.8, fx.d, 0xe4d2b4, pbr.warmOak)
      }
      for (let tier = 0; tier < 4; tier++) {
        const sy = Y3 + 0.28 + tier * 0.42
        detail.block(fx.u, sy, fx.v, fx.w - 0.16, 0.032, fx.d - 0.04, 0xebdcc2, pbr.warmOak)
        for (let k = 0; k < 6; k++) {
          const ku = fx.u - fx.w * 0.4 + (k * fx.w * 0.8) / 5
          const col = jarCols[(k + tier + (fx.variant ?? 0)) % jarCols.length]
          detail.block(ku, sy + 0.14, fx.v + 0.26, 0.68, 0.24, 0.28, col, solid)
          detail.block(ku, sy + 0.14, fx.v - 0.26, 0.68, 0.24, 0.28, col, solid)
        }
      }
    } else if (fx.kind === 'mujiLivingTable') {
      for (const su of sides) {
        for (const sv of sides) {
          detail.block(fx.u + su * 1.12, Y3 + 0.39, fx.v + sv * 0.46, 0.06, 0.72, 0.06, 0xe2cca8, pbr.warmOak)
        }
      }
      main.block(fx.u, Y3 + 0.76, fx.v, fx.w, 0.06, fx.d, 0xead6b4, pbr.warmOak)
    } else if (fx.kind === 'mujiLivingSofa') {
      main.block(fx.u, Y3 + 0.26, fx.v, fx.w, 0.36, fx.d, 0xc8ccd2, pbr.matteWhiteCeiling)
      // Signature cobalt-blue cylindrical bolster backrest lying horizontally along sofa (2f_4f_north_muji_renewal_02.webp!)
      main.block(fx.u, Y3 + 0.62, fx.v - 0.32, 0.32, fx.w - 0.12, 0.32, 0x2452a8, solid, 0, 0, halfPi, cylGeo)
    } else if (fx.kind === 'mujiCoffeeCounter') {
      main.block(fx.u, Y3 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xdcc4a0, pbr.warmOak)
      detail.block(fx.u, Y3 + fx.height + 0.02, fx.v, fx.w + 0.08, 0.045, fx.d + 0.08, 0xf2eee4, pbr.champagneLimestone)
      // Espresso machine & tall glass coffee bean roastery silos
      detail.block(fx.u + 1.5, Y3 + fx.height + 0.32, fx.v - 1.6, 0.52, 0.52, 1.1, 0x2c2e32, pbr.darkCharcoalFrame)
      for (let b = 0; b < 4; b++) {
        detail.block(fx.u + 1.6, Y3 + fx.height + 0.28, fx.v + 1.2 + b * 0.52, 0.24, 0.44, 0.24, 0x6c482e, pbr.walnut, 0, 0, 0, cylGeo)
      }
      // MUJI Coffee overhead warm timber menu beam
      main.block(fx.u + 1.8, Y3 + 2.26, fx.v, 0.24, 0.56, 5.4, 0x382a20, pbr.walnut)
      atlas.stamp('muji3f_coffee_menu', fx.u + 1.96, Y3 + 2.26, fx.v, halfPi)
    }
  }

  // ---- HERO 2: The Lab. Active Lab 3F (White Helical Pavilion + Lime Rug + Charcoal Ceiling!) ----
  const lb = GFO_NORTH_3F_THELAB_BOUNDS
  const lcu = (lb.u0 + lb.u1) * 0.5
  const lcv = (lb.v0 + lb.v1) * 0.5
  // Dark charcoal studio carpet floor (y + 0.028) & dark matte-charcoal ceiling bay (ceilingY - 0.024)
  main.block(lcu, Y3 + 0.028, lcv, lb.u1 - lb.u0 - 0.1, 0.004, lb.v1 - lb.v0 - 0.1, 0x3c3834, pbr.travertine)
  main.block(lcu, 14.596, lcv, lb.u1 - lb.u0 - 0.2, 0.014, lb.v1 - lb.v0 - 0.2, 0x1e2024, pbr.darkCharcoalFrame)
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      detail.dot(lb.u0 + 2.5 + i * 5.2, 14.565, lb.v0 + 3.0 + j * 5.8, 0.18, 0.03, 0.18, 0xfff4d6, glow, true)
    }
  }
  // Signature bright LIME-GREEN circular rug centered at (-35.5, -125.5) (y + 0.032!)
  main.block(-35.5, Y3 + 0.032, -125.5, 8.6, 0.004, 8.6, 0xa8cf38, solid, 0, 0, 0, fineCylGeo)

  // Sculptural White Helical Ribbed Pavilion (10 undulating pearlescent white architectural ribbons!)
  const pU = -35.5
  const pV = -125.5
  for (let tier = 0; tier < 10; tier++) {
    const t = tier / 9
    const baseY = Y3 + 0.34 + t * 2.12
    const rad = 2.65 + t * 0.72
    const pts: T.Vector3[] = []
    // Open architectural entry arch on the SE front face (angles 0.25 .. 1.35) for lower tiers
    const aStart = tier < 4 ? 1.38 : 0.0
    const aEnd = tier < 4 ? pi * 2 + 0.22 : pi * 2
    const segs = 28
    for (let k = 0; k <= segs; k++) {
      const a = aStart + ((aEnd - aStart) * k) / segs
      const wave = Math.sin(a * 3 + tier * 0.65) * 0.085
      pts.push(new T.Vector3(pU + Math.cos(a) * rad, baseY + wave, pV + Math.sin(a) * rad))
    }
    const curve = new T.CatmullRomCurve3(pts, tier >= 4)
    const ribbonGeo = trackGeo(new T.TubeGeometry(curve, 36, 0.055, 8, tier >= 4))
    main.block(0, 0, 0, 1, 1, 1, 0xf8f8f5, pbr.matteWhiteCeiling, 0, 0, 0, ribbonGeo)
  }
  // Vertical white structural spine ribs bracing the helical bands inside the core
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * pi * 2 + 1.5
    main.block(pU + Math.cos(a) * 2.55, Y3 + 1.28, pV + Math.sin(a) * 2.55, 0.14, 2.42, 0.14, 0xf4f4f0, pbr.matteWhiteCeiling)
  }
  // Iconic 3D "The Lab." front plinth wall facing SE toward Knowledge Plaza approach (-24.2, -117.2)!
  // Kept strictly inside gn3_thelab_core 4.8 × 4.8 collider footprint and raised on a grounded pedestal.
  const labRot = Math.atan2(-24.2 - pU, -117.2 - pV)
  const [plX, plZ] = localPoint(pU, pV, labRot, 0, 2.15)
  main.block(plX, Y3 + 0.14, plZ, 1.92, 0.22, 0.22, 0x9aa09a, pbr.matteWhiteCeiling, labRot)
  main.block(plX, Y3 + 0.76, plZ, 2.02, 1.02, 0.22, 0xb8bcb6, pbr.matteWhiteCeiling, labRot)
  const [lsX, lsZ] = localPoint(pU, pV, labRot, 0, 2.29)
  atlas.stamp('thelab3f_plinth', lsX, Y3 + 0.76, lsZ, labRot)

  for (const fx of GFO_NORTH_MID_FIXTURES) {
    if (fx.floor !== 3) continue
    if (fx.kind === 'theLabWall') {
      main.block(fx.u, Y3 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xf2f0e8, pbr.matteWhiteCeiling)
    } else if (fx.kind === 'theLabTotem') {
      main.block(fx.u, Y3 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xe8eae6, pbr.matteWhiteCeiling, fx.yaw)
      const [tx, tz] = localPoint(fx.u, fx.v, fx.yaw, 0, fx.d * 0.5 + 0.03)
      atlas.stamp('thelab3f_totem', tx, Y3 + 1.24, tz, fx.yaw)
    } else if (fx.kind === 'theLabDemoDesk') {
      main.block(fx.u, Y3 + 0.54, fx.v, fx.w, 0.98, fx.d, 0xe8d8be, pbr.warmOak)
      detail.block(fx.u, Y3 + 1.48, fx.v - 0.45, 2.2, 1.1, 0.08, 0x2688d8, glow)
    }
  }

  // ---- HERO 3: Walk-In ASICS GRAND FRONT OSAKA (2025-12 Renewal!) ----
  const ab = GFO_NORTH_3F_ASICS_BOUNDS
  const acu = (ab.u0 + ab.u1) * 0.5
  const acv = (ab.v0 + ab.v1) * 0.5
  // Crisp white speckled terrazzo floor (y + 0.028)
  main.block(acu, Y3 + 0.028, acv, ab.u1 - ab.u0 - 0.1, 0.004, ab.v1 - ab.v0 - 0.1, 0xf5f5f2, pbr.champagneLimestone)
  // Signature INDOOR DARK-GREY RUNNING LANE (u = -9.4, v in [-68.2, -52.2], y + 0.032!)
  main.block(-9.4, Y3 + 0.032, -60.2, 2.5, 0.004, 16.0, 0x5c6066, pbr.travertine)
  // Crisp white parallel track lines & start/finish cross lines (y + 0.0345 — strictly above lane!)
  for (const du of [-1.05, 1.05]) {
    detail.block(-9.4 + du, Y3 + 0.0345, -60.2, 0.06, 0.002, 15.4, 0xf8f8f5, solid)
  }
  for (const dv of [-53.2, -60.2, -67.2]) {
    detail.block(-9.4, Y3 + 0.0345, dv, 2.16, 0.002, 0.07, 0xf8f8f5, solid)
  }
  // Giant backlit rectangular white ceiling lightboxes (3f_north_asics_renewal_2025_01.webp!)
  for (const lu of [-11.5, -18.5]) {
    for (const lv of [-55.8, -60.5, -65.2]) {
      main.block(lu, Y3 + 2.48, lv, 3.4, 0.24, 2.2, 0xf4f4f0, pbr.matteWhiteCeiling)
      detail.block(lu, Y3 + 2.35, lv, 3.16, 0.03, 1.98, 0xffffff, glow)
    }
  }
  // Open portal fascia beams facing +u (east) & -v (north toward Knowledge Plaza)
  main.block(ab.u1 - 0.18, Y3 + 2.31, acv, 0.34, 0.56, ab.v1 - ab.v0, 0x00205b, pbr.matteWhiteCeiling)
  atlas.stamp('asics3f_portal', ab.u1 + 0.03, Y3 + 2.31, acv, halfPi)
  main.block(acu, Y3 + 2.31, ab.v0 + 0.18, ab.u1 - ab.u0, 0.56, 0.34, 0x00205b, pbr.matteWhiteCeiling)
  atlas.stamp('asics3f_portal', acu, Y3 + 2.31, ab.v0 - 0.03, pi)

  for (const fx of GFO_NORTH_MID_FIXTURES) {
    if (fx.floor !== 3) continue
    if (fx.kind === 'asicsWall') {
      main.block(fx.u, Y3 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xf4f4f0, pbr.matteWhiteCeiling)
    } else if (fx.kind === 'asicsPier') {
      // Mirrored chrome stainless-steel structural pier (3f_north_asics_renewal_2025_01.webp!)
      main.block(fx.u, Y3 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xe4eaf0, pbr.brushedAluminum)
    } else if (fx.kind === 'asicsBench') {
      detail.block(fx.u, Y3 + 0.16, fx.v, fx.w - 0.16, 0.24, fx.d - 0.12, 0x464a50, pbr.darkCharcoalFrame)
      main.block(fx.u, Y3 + 0.38, fx.v, fx.w, 0.18, fx.d, 0xe4cba4, pbr.warmOak)
    } else if (fx.kind === 'asicsOttoman') {
      detail.block(fx.u, Y3 + 0.09, fx.v, fx.w - 0.12, 0.1, fx.d - 0.1, 0xd8be94, pbr.warmOak, fx.yaw)
      main.block(fx.u, Y3 + 0.3, fx.v, fx.w, 0.32, fx.d, 0x327292, pbr.matteWhiteCeiling, fx.yaw)
    } else if (fx.kind === 'asicsCounter') {
      main.block(fx.u, Y3 + 0.54, fx.v, fx.w, 0.98, fx.d, 0xe8eae8, pbr.champagneLimestone)
    }
  }
  // Illuminated running-shoe wall shelving on west ASICS wall
  for (let i = 0; i < 4; i++) {
    const sv = -65.5 + i * 3.4
    for (let t = 0; t < 4; t++) {
      detail.block(-23.82, Y3 + 0.65 + t * 0.38, sv, 0.24, 0.04, 2.2, 0xf6f6f4, pbr.matteWhiteCeiling)
      detail.block(-23.78, Y3 + 0.74 + t * 0.38, sv, 0.16, 0.12, 1.8, [0x2674d8, 0xe85a2c, 0xa8cf38, 0xf2f2f0][(i + t) % 4], solid)
    }
  }

  umedaHangingSign(detail, {
    x: 0.5,
    y: 13.92,
    z: -73.0,
    w: 4.0,
    h: 0.54,
    rot: 0,
    ceilingY: 14.6,
    theme: 'grandFront',
    front: { jp: 'The Lab. · ボーネルンド · 東EV', en: 'The Lab. · Bornelund · East Lift', arrow: 'up' },
    back: { jp: '無印良品 3F · ASICS · KASHIWA', en: 'MUJI 3F · ASICS · KASHIWA', arrow: 'up' },
    name: 'GFO North 3F Central Wayfinding',
  })

  atlas.flush(mainG, 88)
  main.finish(105)
  detail.finish(65)
  atrium.finish(145)

  return oscFloorVisibility({
    floorY: GFO_NORTH_3F_Y,
    ...NORTH_WORLD_AABB,
    dy: 4.5,
    detailDy: 3.4,
  }).attach(mainG, detailG, atriumG)
}

// ----------------------------------------------------------------------------
// 5. Floor 4 Builder (y = 15): 無印良品 4F, Café&Meal MUJI, MUJI INFILL 0,
//    ナレッジシアター (Knowledge Theater), SHIMANO SQUARE, HIDA, Daikin
// ----------------------------------------------------------------------------

function buildNorthFloor4(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = makeNorthGroup(scene, 'Grand Front North 4F Main')
  const detailG = makeNorthGroup(scene, 'Grand Front North 4F Detail')
  const atriumG = makeNorthGroup(scene, 'Grand Front North 4F Atrium')
  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atrium = new Batch(atriumG)
  const atlas = new OscSignAtlas({
    name: 'GFO North 4F Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    lit: true,
    theme: 'grandFront',
  })

  registerNorthShopPanels(atlas, 4)
  atlas
    .addPanel('muji4f_infill_portal', 7.8, 0.54, (c, w, h) => drawMujiCrimsonFascia(c, w, h, 'MUJI INFILL 0 · HOUSING & INTERIOR · 4F'), {
      texts: ['無印良品', 'MUJI INFILL 0'],
    })
    .addPanel('cafemuji_fascia', 6.8, 0.58, drawCafeMealMujiFascia, { texts: ['Café&Meal MUJI'] })
    .addPanel(
      'cafemuji_menu_tv',
      1.7,
      1.02,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: '季節のデリ 3品・4品セット',
          sub: 'DELI PLATE · ORGANIC COFFEE · PUDDING',
          bg: '#f7f2e8',
          fg: '#3c2a22',
          accent: '#c87236',
        }),
      { texts: ['Café&Meal MUJI'] },
    )
    .addPanel('cafemuji_chalkboard', 1.15, 1.55, drawCafeMujiChalkboard, { texts: ['素の食を食べる'] })
    .addPanel('theater_marquee', 13.5, 0.64, drawKnowledgeTheaterMarquee, {
      texts: ['KNOWLEDGE THEATER', 'ナレッジシアター'],
    })
    .addPanel('theater_poster_1', 1.35, 1.9, (c, w, h) => drawTheaterShowbill(c, w, h, 'WINTER GALA', '2026.12.15–20', '#1c2842', '#b83c34'), {
      texts: ['KNOWLEDGE THEATER', 'WINTER GALA'],
    })
    .addPanel('theater_poster_2', 1.35, 1.9, (c, w, h) => drawTheaterShowbill(c, w, h, 'CHAMBER LIVE', '2026.12.22', '#26382c', '#c88c32'), {
      texts: ['KNOWLEDGE THEATER', 'CHAMBER LIVE'],
    })
    .addPanel('theater_poster_3', 1.35, 1.9, (c, w, h) => drawTheaterShowbill(c, w, h, 'KC SYMPOSIUM', '2026.12.26', '#2e2238', '#3c7ca8'), {
      texts: ['KNOWLEDGE THEATER', 'KC SYMPOSIUM'],
    })
    .addPanel('shimano_fascia', 10.6, 0.58, drawShimanoSquareFascia, { texts: ['SHIMANO SQUARE'] })
    .addPanel(
      'shimano_mural',
      6.4,
      1.75,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'CYCLING & FISHING LIFESTYLE',
          sub: 'SHIMANO SQUARE · CAFE · GEAR · WORKSHOP',
          bg: '#1c2c3c',
          fg: '#f2f7fa',
          accent: '#48a4d8',
        }),
      { texts: ['SHIMANO SQUARE'] },
    )

  buildNorthFloorArchitecture(main, detail, atrium, pbr, 4)
  for (const shop of GFO_NORTH_MID_SHOPS) {
    if (shop.floor === 4) buildNorthStorefront(main, detail, atlas, pbr, shop)
  }

  const Y4 = GFO_NORTH_4F_Y

  // ---- HERO 1: Walk-In MUJI 4F / MUJI INFILL 0 + Café&Meal MUJI ----
  const ib = GFO_NORTH_4F_INFILL_BOUNDS
  const cb = GFO_NORTH_4F_CAFEMUJI_BOUNDS
  // Bleached pale oak floor across MUJI INFILL 0 & pale ash-oak across Café&Meal MUJI (y + 0.028)
  main.block((ib.u0 + ib.u1) * 0.5, Y4 + 0.028, (ib.v0 + ib.v1) * 0.5, ib.u1 - ib.u0 - 0.1, 0.004, ib.v1 - ib.v0 - 0.1, 0xede7dc, pbr.travertine)
  main.block((cb.u0 + cb.u1) * 0.5, Y4 + 0.028, (cb.v0 + cb.v1) * 0.5, cb.u1 - cb.u0 - 0.1, 0.004, cb.v1 - cb.v0 - 0.1, 0xe5dccb, pbr.travertine)

  // East MUJI 4F / INFILL 0 portal beam
  main.block(ib.u1 - 0.18, Y4 + 2.31, -24.0, 0.34, 0.56, 17.6, 0x7f0019, pbr.matteWhiteCeiling)
  atlas.stamp('muji4f_infill_portal', ib.u1 + 0.03, Y4 + 2.31, -24.0, halfPi)

  // Iconic deep plum-charcoal Café&Meal MUJI full-width portal fascia along u = -25.0 (4f_north_cafemeal_muji_01.jpg!)
  main.block(cb.u1 - 0.18, Y4 + 2.3, -29.3, 0.36, 0.62, 26.0, 0x2a2028, pbr.matteWhiteCeiling)
  atlas.stamp('cafemuji_fascia', cb.u1 + 0.04, Y4 + 2.3, -29.3, halfPi)
  // Secondary Café&Meal MUJI sign facing north toward Knowledge Plaza promenade
  main.block(-35.4, Y4 + 2.3, cb.v0 + 0.18, 12.0, 0.58, 0.34, 0x2a2028, pbr.matteWhiteCeiling)
  atlas.stamp('cafemuji_fascia', -35.4, Y4 + 2.3, cb.v0 - 0.04, pi)

  // Raw pale cedar overhead tie-beams framing the MUJI INFILL 0 timber model pavilion (4f_north_muji_infill0_model_02.jpg!)
  for (const tv of [-17.5, -26.5]) {
    main.block(-15.5, Y4 + 2.36, tv, 8.34, 0.24, 0.28, 0xe8d5b6, pbr.warmOak)
  }
  for (const tu of [-11.5, -19.5]) {
    main.block(tu, Y4 + 2.36, -22.0, 0.28, 0.24, 9.34, 0xe8d5b6, pbr.warmOak)
  }

  // Painted white exposed-MEP pipes across MUJI 4F
  for (let i = 0; i < 4; i++) {
    const pv = -12.0 - i * 8.5
    detail.pipe(-24.2, Y4 + 2.5, pv, -7.2, Y4 + 2.5, pv, 0.08, 0xf2f0ea, pbr.matteWhiteCeiling)
  }

  for (const fx of GFO_NORTH_MID_FIXTURES) {
    if (fx.floor !== 4) continue
    if (fx.kind === 'mujiWall') {
      main.block(fx.u, Y4 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xf3f0e8, pbr.matteWhiteCeiling)
    } else if (fx.kind === 'infillTimberPost') {
      main.block(fx.u, Y4 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xe6d2b0, pbr.warmOak)
    } else if (fx.kind === 'infillModelPlinth') {
      // Birch plywood plinth + bright green lawn base + crisp white gabled architectural house model under clear glass!
      main.block(fx.u, Y4 + 0.52, fx.v, fx.w, 0.96, fx.d, 0xe6cfa8, pbr.warmOak)
      detail.block(fx.u, Y4 + 1.02, fx.v, fx.w - 0.14, 0.04, fx.d - 0.14, 0x9ec070, jrPbr().turfPbr)
      // Miniature crisp white MUJI house model + cutaway wing
      detail.block(fx.u + 0.9, Y4 + 1.38, fx.v, 1.45, 0.68, 1.15, 0xf8f8f5, pbr.matteWhiteCeiling)
      detail.block(fx.u + 0.9, Y4 + 1.76, fx.v, 1.52, 0.12, 0.9, 0xd8dce2, pbr.matteWhiteCeiling)
      detail.block(fx.u - 1.1, Y4 + 1.32, fx.v, 1.35, 0.56, 0.95, 0xe6e8ec, pbr.matteWhiteCeiling)
      // Clear glass display vitrine walls & white illuminated canopy top
      main.block(fx.u, Y4 + 1.48, fx.v, fx.w - 0.06, 0.9, fx.d - 0.06, 0xffffff, pbr.clearGlass)
      main.block(fx.u, Y4 + 1.96, fx.v, fx.w, 0.08, fx.d, 0xf8f6f0, pbr.matteWhiteCeiling)
    } else if (fx.kind === 'infillModelBay') {
      // Full-scale timber room mockup bay along south MUJI wall
      main.block(fx.u, Y4 + 1.24, fx.v, fx.w, 2.4, fx.d, 0xeee8dc, pbr.champagneLimestone)
      detail.block(fx.u, Y4 + 1.24, fx.v - fx.d * 0.5 - 0.04, fx.w - 0.6, 2.2, 0.05, 0xe6d2b0, pbr.warmOak)
    } else if (fx.kind === 'cafeMujiPlankWall') {
      // Rustic raw horizontal timber-plank entry feature wall (4f_north_cafemeal_muji_01.jpg!)
      main.block(fx.u, Y4 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xd4b68c, pbr.warmOak)
      for (let r = 0; r < 6; r++) {
        detail.block(fx.u + 0.29, Y4 + 0.36 + r * 0.34, fx.v, 0.025, 0.025, fx.d - 0.1, 0x785c3e, pbr.walnut)
      }
      if (fx.variant === 0) {
        // Illuminated deli menu display screen + leaning dark chalkboard Kansai map on south plank wall!
        atlas.stamp('cafemuji_menu_tv', fx.u + 0.32, Y4 + 1.56, fx.v - 1.4, halfPi)
        detail.block(fx.u + 0.44, Y4 + 0.82, fx.v + 1.3, 0.1, 1.58, 1.2, 0x222024, pbr.darkCharcoalFrame)
        atlas.stamp('cafemuji_chalkboard', fx.u + 0.51, Y4 + 0.82, fx.v + 1.3, halfPi)
      }
    } else if (fx.kind === 'cafeMujiDeliCounter') {
      // Warm timber service counter + illuminated glass deli showcase displaying colorful trays!
      main.block(fx.u, Y4 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xd4b284, pbr.warmOak)
      detail.block(fx.u, Y4 + fx.height + 0.02, fx.v, fx.w + 0.06, 0.045, fx.d + 0.06, 0xf2ece0, pbr.champagneLimestone)
      // Illuminated glass deli sneeze-guard showcase along east customer face
      main.block(fx.u + 1.85, Y4 + fx.height + 0.28, fx.v, 0.65, 0.46, 9.6, 0xffffff, pbr.clearGlass)
      detail.block(fx.u + 1.85, Y4 + fx.height + 0.52, fx.v, 0.68, 0.04, 9.6, 0xffe8b8, glow)
      const deliCols = [0xc85c38, 0x6c9c46, 0xe8b848, 0xd8d0be, 0x8c5234, 0xd88856]
      for (let t = -4; t <= 4; t++) {
        detail.block(fx.u + 1.85, Y4 + fx.height + 0.12, fx.v + t * 0.96, 0.42, 0.12, 0.62, deliCols[Math.abs(t) % deliCols.length], solid)
      }
    } else if (fx.kind === 'cafeMujiTable') {
      for (const su of sides) {
        for (const sv of sides) {
          detail.block(fx.u + su * 1.0, Y4 + 0.38, fx.v + sv * 0.44, 0.055, 0.7, 0.055, 0xd6b88e, pbr.warmOak)
        }
      }
      main.block(fx.u, Y4 + 0.74, fx.v, fx.w, 0.055, fx.d, 0xe4caa2, pbr.warmOak)
      for (const sv of sides) {
        for (const su of [-0.55, 0.55]) {
          const cu = fx.u + su
          const cv = fx.v + sv * 0.36
          // Grounded oak chair legs (Y4 + 0.03 .. 0.44), slim seat & low backrest strictly inside table collider
          for (const lu of [-0.15, 0.15]) {
            for (const lv of [-0.13, 0.13]) {
              detail.block(cu + lu, Y4 + 0.235, cv + lv, 0.038, 0.41, 0.038, 0xc8a97e, pbr.warmOak)
            }
          }
          detail.block(cu, Y4 + 0.46, cv, 0.36, 0.044, 0.32, 0xd8bc92, pbr.warmOak)
          detail.block(cu, Y4 + 0.62, cv + sv * 0.14, 0.36, 0.28, 0.038, 0xcfa97d, pbr.warmOak)
        }
      }
    }
  }

  // ---- HERO 2: ナレッジシアター (Knowledge Theater, NW Marquee & Acoustic Foyer) ----
  const tf = GFO_NORTH_4F_THEATER_FOYER_BOUNDS
  const tcu = (tf.u0 + tf.u1) * 0.5
  const tcv = (tf.v0 + tf.v1) * 0.5
  // Dark acoustic slate foyer carpet (y + 0.028)
  main.block(tcu, Y4 + 0.028, tcv, tf.u1 - tf.u0 - 0.1, 0.004, tf.v1 - tf.v0 - 0.1, 0x3b3d42, pbr.travertine)
  // Wide dramatic Theater Marquee Header spanning south foyer entrance (v = -146.5)!
  main.block(tcu, Y4 + 2.26, tf.v1 - 0.18, tf.u1 - tf.u0, 0.68, 0.36, 0x1b1c20, pbr.darkCharcoalFrame)
  detail.block(tcu, Y4 + 1.9, tf.v1 - 0.18, tf.u1 - tf.u0 - 0.6, 0.036, 0.38, 0xffdfb0, glow)
  atlas.stamp('theater_marquee', tcu, Y4 + 2.26, tf.v1 + 0.04, 0)

  for (const fx of GFO_NORTH_MID_FIXTURES) {
    if (fx.floor !== 4) continue
    if (fx.kind === 'theaterCoreWall') {
      main.block(fx.u, Y4 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0x2a2624, pbr.darkCharcoalFrame)
      // Ribbed warm acoustic timber auditorium foyer backdrop + double glass auditorium entry doors!
      const doorV = fx.v + fx.d * 0.5 + 0.04
      main.block(fx.u, Y4 + 1.28, doorV, fx.w - 0.4, 2.48, 0.08, 0xd4b68c, pbr.warmOak)
      for (let r = 0; r < 10; r++) {
        detail.block(fx.u, Y4 + 0.22 + r * 0.22, doorV + 0.055, fx.w - 1.2, 0.03, 0.03, 0x6c5238, pbr.walnut)
      }
      // Three sets of glazed acoustic double entry doors + glowing green exit signs (4f_north_knowledge_theater_01.jpg!)
      for (const du of [-37.0, -29.5, -22.0]) {
        main.block(du, Y4 + 1.12, doorV + 0.08, 2.8, 2.16, 0.06, 0x1e2024, pbr.darkCharcoalFrame)
        main.block(du, Y4 + 1.12, doorV + 0.12, 2.45, 1.98, 0.03, 0xffffff, pbr.clearGlass)
        detail.block(du, Y4 + 2.34, doorV + 0.1, 0.48, 0.22, 0.06, 0x2ec86e, glow)
      }
    } else if (fx.kind === 'theaterSideWall') {
      // Ribbed warm acoustic timber foyer flank walls + backlit showbill poster lightboxes!
      main.block(fx.u, Y4 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xd4b68c, pbr.warmOak)
      const faceSign = fx.variant === 0 ? 1 : -1
      const rot = fx.variant === 0 ? halfPi : -halfPi
      const posters = ['theater_poster_1', 'theater_poster_2', 'theater_poster_3'] as const
      for (let p = 0; p < 3; p++) {
        const pv = fx.v - 3.8 + p * 3.8
        detail.block(fx.u + faceSign * 0.4, Y4 + 1.32, pv, 0.08, 1.98, 1.44, 0x1e2024, pbr.darkCharcoalFrame)
        atlas.stamp(posters[(p + (fx.variant ?? 0)) % 3], fx.u + faceSign * 0.46, Y4 + 1.32, pv, rot)
      }
    } else if (fx.kind === 'theaterTicketDesk') {
      main.block(fx.u, Y4 + 0.54, fx.v, fx.w, 0.98, fx.d, 0x3b322c, pbr.walnut)
      detail.block(fx.u, Y4 + 1.05, fx.v, fx.w + 0.08, 0.045, fx.d + 0.08, 0xebe5da, pbr.champagneLimestone)
    }
  }

  // ---- HERO 3: Walk-In SHIMANO SQUARE (Cycling Lifestyle Café & Hanging Road Bikes!) ----
  const sb = GFO_NORTH_4F_SHIMANO_BOUNDS
  const scu = (sb.u0 + sb.u1) * 0.5
  const scv = (sb.v0 + sb.v1) * 0.5
  // Desaturated pale ash-oak café & showroom interior floor (y + 0.028) + dark SHIMANO welcome mat (y + 0.032)
  main.block(scu, Y4 + 0.028, scv, sb.u1 - sb.u0 - 0.1, 0.004, sb.v1 - sb.v0 - 0.1, 0xe5dccb, pbr.travertine)
  detail.block(-3.0, Y4 + 0.032, sb.v1 - 0.45, 6.2, 0.004, 1.1, 0x26282c, pbr.darkCharcoalFrame)
  // Full-width signature matte dark-charcoal glowing SHIMANO SQUARE fascia along v = -120.5 (4f_north_shimano_square_01.jpg!)
  // Wide open walk-in frontage framed by corner structural mullions strictly inside west/east side walls!
  main.block(scu, Y4 + 2.3, sb.v1 - 0.16, sb.u1 - sb.u0, 0.62, 0.32, 0x25282c, pbr.darkCharcoalFrame)
  atlas.stamp('shimano_fascia', scu, Y4 + 2.3, sb.v1 + 0.035, 0)
  for (const mu of [-17.7, 9.7]) {
    detail.block(mu, Y4 + 1.02, sb.v1 - 0.16, 0.14, 1.98, 0.14, 0x22252a, pbr.darkCharcoalFrame)
  }
  // Backlit cycling lifestyle mural on north back wall
  atlas.stamp('shimano_mural', scu + 2.0, Y4 + 1.38, sb.v0 + 0.34, 0)

  for (const fx of GFO_NORTH_MID_FIXTURES) {
    if (fx.floor !== 4) continue
    if (fx.kind === 'shimanoWall') {
      main.block(fx.u, Y4 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0x565450, pbr.travertine)
    } else if (fx.kind === 'shimanoCafeCounter') {
      main.block(fx.u, Y4 + 0.54, fx.v, fx.w, 0.98, fx.d, 0xc8a074, pbr.warmOak)
      detail.block(fx.u, Y4 + 1.05, fx.v, fx.w + 0.06, 0.045, fx.d + 0.06, 0x26282c, pbr.darkCharcoalFrame)
    } else if (fx.kind === 'shimanoTable') {
      main.block(fx.u, Y4 + 0.74, fx.v, fx.w, 0.055, fx.d, 0xdcb88e, pbr.warmOak)
      detail.block(fx.u, Y4 + 0.38, fx.v, 0.1, 0.7, 0.1, 0x26282c, steel)
      for (const su of sides) {
        const stu = fx.u + su * 0.54
        // Grounded dark-steel pedestal base & shaft (Y4 + 0.03 .. 0.44) + brushed aluminum stool seat
        detail.block(stu, Y4 + 0.042, fx.v, 0.3, 0.022, 0.3, 0x2a2d32, steel)
        detail.block(stu, Y4 + 0.245, fx.v, 0.075, 0.38, 0.075, 0x2a2d32, steel)
        detail.block(stu, Y4 + 0.46, fx.v, 0.36, 0.048, 0.36, 0xb8bec4, pbr.brushedAluminum)
      }
    } else if (fx.kind === 'shimanoBikePlinth') {
      // Warm walnut display plinth + stylized suspended road bicycle (dual slim wheels + diamond frame + drop bars!)
      main.block(fx.u, Y4 + 0.24, fx.v, fx.w, 0.42, fx.d, 0x9e7a56, pbr.walnut)
      const frameCol = fx.variant === 0 ? 0x1e6ec8 : 0xd83c2e
      const bikeY = Y4 + 1.05
      // Front & rear slim bicycle wheels
      for (const du of [-0.68, 0.68]) {
        detail.block(fx.u + du, bikeY, fx.v, 0.66, 0.66, 0.05, 0x1e2024, pbr.darkCharcoalFrame, 0, halfPi, 0, fineCylGeo)
        detail.block(fx.u + du, bikeY, fx.v, 0.52, 0.52, 0.06, 0xd8dce0, pbr.brushedAluminum, 0, halfPi, 0, fineCylGeo)
      }
      // Diamond road frame tubes + drop handlebar + suspension cables to ceiling
      detail.pipe(fx.u - 0.68, bikeY, fx.v, fx.u - 0.05, bikeY + 0.42, fx.v, 0.024, frameCol, steel)
      detail.pipe(fx.u - 0.05, bikeY + 0.42, fx.v, fx.u + 0.56, bikeY + 0.44, fx.v, 0.024, frameCol, steel)
      detail.pipe(fx.u + 0.56, bikeY + 0.44, fx.v, fx.u + 0.68, bikeY, fx.v, 0.024, frameCol, steel)
      detail.pipe(fx.u - 0.05, bikeY + 0.42, fx.v, fx.u + 0.02, bikeY - 0.02, fx.v, 0.024, frameCol, steel)
      detail.pipe(fx.u + 0.02, bikeY - 0.02, fx.v, fx.u + 0.56, bikeY + 0.44, fx.v, 0.024, frameCol, steel)
      detail.pipe(fx.u + 0.56, bikeY + 0.44, fx.v, fx.u + 0.56, bikeY + 0.52, fx.v + 0.24, 0.018, 0x222428, steel)
      detail.pipe(fx.u + 0.56, bikeY + 0.44, fx.v, fx.u + 0.56, bikeY + 0.52, fx.v - 0.24, 0.018, 0x222428, steel)
      // Suspension wires from ceiling
      for (const du of [-0.05, 0.56]) {
        detail.pipe(fx.u + du, bikeY + 0.44, fx.v, fx.u + du, 17.6, fx.v, 0.01, 0x9aa0a6, steel)
      }
    }
  }

  umedaHangingSign(detail, {
    x: 0.5,
    y: 16.92,
    z: -73.0,
    w: 4.0,
    h: 0.54,
    rot: 0,
    ceilingY: 17.6,
    theme: 'grandFront',
    front: { jp: 'SHIMANO SQUARE · ナレッジシアター', en: 'SHIMANO SQUARE · Knowledge Theater', arrow: 'up' },
    back: { jp: 'Café&Meal MUJI · INFILL 0 · フーハ大阪', en: 'Cafe&Meal MUJI · INFILL 0 · Daikin', arrow: 'up' },
    name: 'GFO North 4F Central Wayfinding',
  })

  atlas.flush(mainG, 88)
  main.finish(105)
  detail.finish(65)
  atrium.finish(145)

  return oscFloorVisibility({
    floorY: GFO_NORTH_4F_Y,
    ...NORTH_WORLD_AABB,
    dy: 4.5,
    detailDy: 3.4,
  }).attach(mainG, detailG, atriumG)
}

// ----------------------------------------------------------------------------
// 6. Floor 5 Builder (y = 18): Knowledge Plaza Honey Oak + Vermilion Red Trim,
//    HDC大阪 C terrace, 好日山荘 (Pegboard + Gravel Trail), 島村楽器 Steinway, HMV
// ----------------------------------------------------------------------------

function buildNorthFloor5(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = makeNorthGroup(scene, 'Grand Front North 5F Main')
  const detailG = makeNorthGroup(scene, 'Grand Front North 5F Detail')
  const atriumG = makeNorthGroup(scene, 'Grand Front North 5F Atrium')
  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atrium = new Batch(atriumG)
  const atlas = new OscSignAtlas({
    name: 'GFO North 5F Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    lit: true,
    theme: 'grandFront',
  })

  registerNorthShopPanels(atlas, 5)
  atlas
    .addPanel('hdc5f_mosaic_hero', 4.6, 3.4, (c, w, h) => drawHdcMosaicPanel(c, w, h, true), {
      texts: ['C terrace', 'HDC OSAKA 5F'],
    })
    .addPanel('hdc5f_mosaic_strip', 1.2, 3.4, (c, w, h) => drawHdcMosaicPanel(c, w, h, false), {
      texts: ['HDC'],
    })
    .addPanel(
      'hdc5f_board',
      2.6,
      1.6,
      (c, w, h) => {
        c.fillStyle = '#1b1d22'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#4a9ec0'
        c.fillRect(0, 0, w, Math.max(6, h * 0.045))
        c.fillRect(0, h - Math.max(4, h * 0.025), w, Math.max(4, h * 0.025))
        label(c, 'HDC大阪  5F SHOWROOM GUIDE', w * 0.06, h * 0.16, h * 0.115, '#ffffff', 800, 'left', w * 0.88)
        label(c, 'HOUSING DESIGN CENTER OSAKA · NORTH 5F', w * 0.06, h * 0.27, h * 0.062, '#8ed2ee', 650, 'left', w * 0.88)
        c.fillStyle = '#3a404a'
        c.fillRect(w * 0.06, h * 0.33, w * 0.88, Math.max(2, h * 0.008))
        const rows = [
          ['C terrace', 'ハウジング相談・イベントラウンジ'],
          ['JUST CURTAIN', 'オーダーカーテン専門ショールーム'],
          ['Miratap / Toclas', 'キッチン・バス・洗面デザイン'],
          ['Woodone', '無垢の木のキッチン・建具'],
          ['Takara Standard', '高品位ホーローシステムキッチン'],
        ] as const
        for (let i = 0; i < rows.length; i++) {
          const ry = h * (0.43 + i * 0.112)
          label(c, rows[i][0], w * 0.06, ry, h * 0.072, '#f5d892', 740, 'left', w * 0.34)
          label(c, rows[i][1], w * 0.42, ry, h * 0.064, '#e6eaf0', 580, 'left', w * 0.52)
        }
      },
      { texts: ['HDC大阪', '5F SHOWROOM GUIDE', 'C terrace'] },
    )
    .addPanel('koji5f_fascia', 10.6, 0.72, drawKojitusansoFascia, { texts: ['好日山荘', 'since 1924'] })
    .addPanel('koji5f_pegboard', 12.6, 2.74, drawKojiPegboardGraphic, {
      texts: ['関西の山を遊びつくそう', 'EXPLORE THE MOUNTAINS OF KANSAI'],
    })
    .addPanel('shima5f_fascia', 10.4, 0.74, drawShimamuraClassicalFascia, {
      texts: ['島村楽器', 'SHIMAMURA MUSIC', 'STEINWAY & SONS'],
    })
    .addPanel(
      'shima5f_steinway',
      4.4,
      0.56,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'STEINWAY & SONS  ·  CONCERT GRAND SALON',
          bg: '#181512',
          fg: '#ecd298',
          accent: '#cfa866',
        }),
      { texts: ['STEINWAY & SONS'] },
    )

  buildNorthFloorArchitecture(main, detail, atrium, pbr, 5)
  for (const shop of GFO_NORTH_MID_SHOPS) {
    if (shop.floor === 5) buildNorthStorefront(main, detail, atlas, pbr, shop)
  }

  const Y5 = GFO_NORTH_5F_Y

  // ---- HERO 1: Walk-In HDC大阪 C terrace (5f_north_hdc_osaka_01.jpg!) ----
  const hb = GFO_NORTH_5F_HDC_CTERRACE_BOUNDS
  const hcu = (hb.u0 + hb.u1) * 0.5
  const hcv = (hb.v0 + hb.v1) * 0.5
  // Desaturated pale bleached oak floor across C terrace (y + 0.028)
  main.block(hcu, Y5 + 0.028, hcv, hb.u1 - hb.u0 - 0.1, 0.004, hb.v1 - hb.v0 - 0.1, 0xeae1d2, pbr.travertine)
  // Warm oak soffit lintel framing the open C terrace pavilion
  main.block(hcu, Y5 + 3.16, hb.v0 + 0.18, hb.u1 - hb.u0, 0.64, 0.34, 0xd8b88c, pbr.warmOak)
  detail.block(hcu, Y5 + 2.82, hb.v0 + 0.18, hb.u1 - hb.u0 - 0.6, 0.036, 0.36, 0xfff0cc, glow)
  // Matte-black HDC大阪 floor directory board on west warm-oak wall
  atlas.stamp('hdc5f_board', hb.u0 + 0.6, Y5 + 1.75, -62.0, halfPi)
  // Flanking teal-blue glass mosaic strip wrapped cleanly on east end of south wall gn5_hdc_wall_s
  atlas.stamp('hdc5f_mosaic_strip', hb.u1 - 0.85, Y5 + 1.74, hb.v1 - 0.59, pi)

  for (const fx of GFO_NORTH_MID_FIXTURES) {
    if (fx.floor !== 5) continue
    if (fx.kind === 'hdcWall') {
      main.block(fx.u, Y5 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xdcb88e, pbr.warmOak)
    } else if (fx.kind === 'hdcMosaicPier') {
      // Iconic horizontal teal-blue glass-mosaic center feature pier with glowing "C terrace" header!
      main.block(fx.u, Y5 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0x3c6882, pbr.matteWhiteCeiling)
      atlas.stamp('hdc5f_mosaic_hero', fx.u, Y5 + 1.74, fx.v - fx.d * 0.5 - 0.03, pi)
      atlas.stamp('hdc5f_mosaic_hero', fx.u, Y5 + 1.74, fx.v + fx.d * 0.5 + 0.03, 0)
    } else if (fx.kind === 'hdcReceptionDesk') {
      main.block(fx.u, Y5 + 0.54, fx.v, fx.w, 0.98, fx.d, 0xc9a074, pbr.warmOak)
      detail.block(fx.u, Y5 + 1.05, fx.v, fx.w + 0.08, 0.045, fx.d + 0.08, 0xf2ece0, pbr.champagneLimestone)
    } else if (fx.kind === 'hdcLoungeTable') {
      // Crisp white round consultation table + 4 vivid LIME-GREEN modern café chairs (5f_north_hdc_osaka_01.jpg!)
      detail.block(fx.u, Y5 + 0.39, fx.v, 0.08, 0.72, 0.08, 0xc8ccd0, steel)
      main.block(fx.u, Y5 + 0.76, fx.v, 0.96, 0.045, 0.96, 0xf8f8f5, pbr.matteWhiteCeiling, 0, 0, 0, fineCylGeo)
      for (let c = 0; c < 4; c++) {
        const a = (c / 4) * pi * 2 + 0.45
        const cx = fx.u + Math.cos(a) * 0.78
        const cz = fx.v + Math.sin(a) * 0.78
        detail.block(cx, Y5 + 0.24, cz, 0.05, 0.42, 0.05, 0x363a3e, steel)
        detail.block(cx, Y5 + 0.46, cz, 0.44, 0.06, 0.44, 0x42a434, solid, -a)
        detail.block(cx + Math.cos(a) * 0.2, Y5 + 0.68, cz + Math.sin(a) * 0.2, 0.44, 0.38, 0.06, 0x42a434, solid, -a + halfPi)
      }
    }
  }

  // ---- HERO 2: Walk-In 好日山荘 グランフロント大阪店 (Pegboard + Gravel Boot-Testing Trail!) ----
  const kb = GFO_NORTH_5F_KOJITUSANSO_BOUNDS
  const kcu = (kb.u0 + kb.u1) * 0.5
  const kcv = (kb.v0 + kb.v1) * 0.5
  // Natural desaturated pale oak floor (y + 0.028)
  main.block(kcu, Y5 + 0.028, kcv, kb.u1 - kb.u0 - 0.1, 0.004, kb.v1 - kb.v0 - 0.1, 0xeae1d2, pbr.travertine)
  // Full-length matte-black flagship fascia with bold white calligraphy "好日山荘 since 1924"!
  main.block(kb.u0 + 0.2, Y5 + 3.1, kcv, 0.4, 0.74, kb.v1 - kb.v0, 0x141618, pbr.darkCharcoalFrame)
  atlas.stamp('koji5f_fascia', kb.u0 - 0.03, Y5 + 3.1, -36.0, -halfPi)
  atlas.stamp('koji5f_fascia', kb.u0 - 0.03, Y5 + 3.1, -55.0, -halfPi)

  for (const fx of GFO_NORTH_MID_FIXTURES) {
    if (fx.floor !== 5) continue
    if (fx.kind === 'kojiWall') {
      main.block(fx.u, Y5 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0x323438, pbr.darkCharcoalFrame)
    } else if (fx.kind === 'kojiPegboardWall') {
      // Iconic birch perforated pegboard gear wall + hanging alpine backpacks & trekking poles (5f_north_kojitusanso_01.jpg!)
      main.block(fx.u, Y5 + 1.44, fx.v, fx.w, 2.8, fx.d, 0xe4c9a2, pbr.warmOak)
      atlas.stamp('koji5f_pegboard', fx.u - fx.w * 0.5 - 0.03, Y5 + 1.44, fx.v, -halfPi)
      const packs = [0x1c1e22, 0xd83c2e, 0xe8c474, 0x2a4e3c, 0x2c5688, 0xd46a2c]
      for (let p = 0; p < 6; p++) {
        const pv = fx.v - 4.5 + p * 1.8
        detail.block(fx.u - fx.w * 0.5 - 0.18, Y5 + 1.18, pv, 0.24, 0.64, 0.44, packs[p], solid)
        detail.pipe(fx.u - fx.w * 0.5 - 0.14, Y5 + 0.84, pv + 0.48, fx.u - fx.w * 0.5 - 0.14, Y5 + 1.72, pv + 0.48, 0.016, 0xc2c8ce, steel)
      }
    } else if (fx.kind === 'kojiBootTrail') {
      // Signature INDOOR GREY GRAVEL & RIVER-STONE BOOT-TESTING TRAIL RAMP (5f_north_kojitusanso_02.jpg!)
      // Raised walnut timber-framed sloped platform + dual matte-black steel handrails!
      main.block(fx.u, Y5 + 0.26, fx.v, fx.w, 0.44, fx.d, 0x7c583c, pbr.walnut)
      // Sloped approach ramps on north & south ends
      main.block(fx.u, Y5 + 0.16, fx.v - 2.4, fx.w - 0.2, 0.24, 1.4, 0x8a6446, pbr.walnut, 0, 0.16, 0)
      main.block(fx.u, Y5 + 0.16, fx.v + 2.4, fx.w - 0.2, 0.24, 1.4, 0x8a6446, pbr.walnut, 0, -0.16, 0)
      // Two recessed grey crushed-gravel & pale cobble rock testing trays (y = 18.50)
      for (const dv of [-0.92, 0.92]) {
        main.block(fx.u, Y5 + 0.5, fx.v + dv, fx.w - 0.36, 0.06, 1.56, 0x9c9ea2, pbr.travertine)
        // Multi-tone tactile grey & chalk river-rock clusters inside each gravel tray!
        for (let r = 0; r < 14; r++) {
          const ru = fx.u - 0.78 + ((r * 0.41) % 1.56)
          const rv = fx.v + dv - 0.54 + (Math.floor(r / 4) * 0.34)
          const rockCol = [0xb6b8bc, 0x8c8f94, 0xd4d2cc, 0x72767c][r % 4]
          detail.block(ru, Y5 + 0.56, rv, 0.18 + (r % 3) * 0.05, 0.1, 0.16, rockCol, solid, r * 0.7, 0, 0, sphereGeo)
        }
      }
      // Twin matte-black tubular steel handrails flanking the boot-testing trail
      for (const su of sides) {
        const hu = fx.u + su * (fx.w * 0.5 - 0.1)
        detail.pipe(hu, Y5 + 1.18, fx.v - 2.6, hu, Y5 + 1.18, fx.v + 2.6, 0.024, 0x1c1e22, steel)
        for (const pv of [-2.5, 0, 2.5]) {
          detail.pipe(hu, Y5 + 0.46, fx.v + pv, hu, Y5 + 1.18, fx.v + pv, 0.024, 0x1c1e22, steel)
        }
      }
    } else if (fx.kind === 'kojiGearTable') {
      main.block(fx.u, Y5 + 0.48, fx.v, fx.w, 0.88, fx.d, 0xd6b88e, pbr.warmOak)
      const gearCols = [0xe86228, 0x2c6848, 0x284e7c, 0xd8a832]
      for (let g = -1; g <= 1; g++) {
        detail.block(fx.u + g * 0.95, Y5 + 1.04, fx.v, 0.62, 0.24, 0.56, gearCols[(g + 2 + (fx.variant ?? 0)) % 4], solid)
      }
    } else if (fx.kind === 'kojiCounter') {
      main.block(fx.u, Y5 + 0.54, fx.v, fx.w, 0.98, fx.d, 0x7c583c, pbr.walnut)
      detail.block(fx.u, Y5 + 1.05, fx.v, fx.w + 0.06, 0.045, fx.d + 0.06, 0xefe9dc, pbr.champagneLimestone)
    }
  }
  // Tall hiking-boot wall display along east 好日山荘 wall
  for (let i = 0; i < 6; i++) {
    const bv = -18.0 - i * 8.0
    for (let t = 0; t < 4; t++) {
      detail.block(26.95, Y5 + 0.65 + t * 0.46, bv, 0.36, 0.04, 3.6, 0xd8b88c, pbr.warmOak)
      detail.block(26.92, Y5 + 0.78 + t * 0.46, bv, 0.26, 0.2, 2.8, [0x6c4832, 0x2c3642, 0xc85828, 0x48583c][(i + t) % 4], solid)
    }
  }

  // ---- HERO 3: Walk-In 島村楽器 グランフロント大阪店（クラシック / Steinway Flagship!） ----
  const smb = GFO_NORTH_5F_SHIMAMURA_BOUNDS
  const smcu = (smb.u0 + smb.u1) * 0.5
  const smcv = (smb.v0 + smb.v1) * 0.5
  // Refined acoustic salon pale-ash oak floor (y + 0.028)
  main.block(smcu, Y5 + 0.028, smcv, smb.u1 - smb.u0 - 0.1, 0.004, smb.v1 - smb.v0 - 0.1, 0xe3d8c6, pbr.travertine)
  // Full-length refined espresso & gold classical salon header beam facing east (+u)
  main.block(smb.u1 - 0.22, Y5 + 3.1, smcv, 0.44, 0.76, smb.v1 - smb.v0, 0x261f1a, pbr.walnut)
  atlas.stamp('shima5f_fascia', smb.u1 + 0.036, Y5 + 3.1, smcv, halfPi)
  // Acoustic vertical wood-slat architectural portal louvers mounted cleanly inside north/south salon walls
  for (let i = 0; i < 6; i++) {
    detail.block(smb.u1 - 0.8 - i * 1.0, Y5 + 1.38, smb.v0 + 0.48, 0.12, 2.68, 0.16, 0x9c744c, pbr.walnut)
    detail.block(smb.u1 - 0.8 - i * 1.0, Y5 + 1.38, smb.v1 - 0.48, 0.12, 2.68, 0.16, 0x9c744c, pbr.walnut)
  }

  for (const fx of GFO_NORTH_MID_FIXTURES) {
    if (fx.floor !== 5) continue
    if (fx.kind === 'shimamuraWall') {
      main.block(fx.u, Y5 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0x9c7652, pbr.walnut)
    } else if (fx.kind === 'shimamuraPianoStage') {
      // Raised classical recital stage plinth + glass acoustic showcase + EBONY STEINWAY CONCERT GRAND PIANO!
      main.block(fx.u, Y5 + 0.16, fx.v, fx.w, 0.24, fx.d, 0x4a3424, pbr.walnut)
      detail.block(fx.u, Y5 + 0.29, fx.v, fx.w - 0.16, 0.025, fx.d - 0.16, 0xdcb88e, pbr.warmOak)
      detail.block(fx.u, Y5 + 0.05, fx.v, fx.w + 0.06, 0.03, fx.d + 0.06, 0xffe6b2, glow)
      // Overhead recital canopy & warm golden piano spotlights + Steinway crest
      main.block(fx.u, Y5 + 2.96, fx.v, fx.w, 0.14, fx.d, 0x261f1a, pbr.walnut)
      atlas.stamp('shima5f_steinway', fx.u + fx.w * 0.5 + 0.03, Y5 + 2.96, fx.v, halfPi)
      for (const du of [-1.4, 0, 1.4]) {
        detail.dot(fx.u + du, Y5 + 2.86, fx.v, 0.16, 0.04, 0.16, 0xfff0c8, glow, true)
      }
      // Corner slender brass showcase mullions & clear glass acoustic panels
      for (const su of sides) {
        for (const sv of sides) {
          detail.block(fx.u + su * (fx.w * 0.5 - 0.08), Y5 + 1.62, fx.v + sv * (fx.d * 0.5 - 0.08), 0.08, 2.62, 0.08, 0xb89660, pbr.brushedBronze)
        }
      }
      main.block(fx.u + fx.w * 0.5 - 0.06, Y5 + 1.62, fx.v, 0.032, 2.58, fx.d - 0.22, 0xffffff, pbr.clearGlass)

      // ---- Sculpted Glossy Ebony Concert Grand Piano Silhouette (on stage at Y5 + 0.30) ----
      const py = Y5 + 0.3
      const pu = fx.u - 0.2
      const pv = fx.v
      // 3 tapered ebony piano legs resting cleanly on stage
      for (const [lu, lv] of [
        [1.15, -0.62],
        [1.15, 0.62],
        [-1.35, -0.25],
      ] as const) {
        main.block(pu + lu, py + 0.38, pv + lv, 0.11, 0.76, 0.11, 0x16171a, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      }
      // Brass 3-pedal lyre beneath keyboard
      detail.block(pu + 0.95, py + 0.32, pv, 0.08, 0.56, 0.24, 0xd4ae62, pbr.brushedBronze)
      // Curved ebony grand piano soundboard rim (keybed + curved treble wing + rounded tail!)
      main.block(pu + 0.65, py + 0.88, pv, 1.35, 0.34, 1.56, 0x141518, pbr.darkCharcoalFrame)
      main.block(pu - 0.45, py + 0.88, pv - 0.24, 1.55, 0.34, 1.08, 0x141518, pbr.darkCharcoalFrame)
      main.block(pu - 1.25, py + 0.88, pv - 0.24, 1.06, 0.34, 1.06, 0x141518, pbr.darkCharcoalFrame, 0, 0, 0, fineCylGeo)
      // Crisp white & black 88-key ivory keyboard bed facing east (+u toward viewers!)
      detail.block(pu + 1.38, py + 0.78, pv, 0.28, 0.07, 1.38, 0xfaf8f2, solid)
      detail.block(pu + 1.32, py + 0.83, pv, 0.14, 0.04, 1.28, 0x181a1d, solid)
      // Propped-open ebony concert lid tilted dramatically upward with gleaming brass lid prop stick!
      main.block(pu - 0.25, py + 1.46, pv - 0.12, 2.35, 0.06, 1.42, 0x16181c, pbr.darkCharcoalFrame, 0, 0.42, 0)
      detail.pipe(pu + 0.65, py + 1.02, pv + 0.52, pu + 0.45, py + 1.72, pv + 0.44, 0.018, 0xdcb464, pbr.brushedBronze)
      // Ebony recital piano bench positioned squarely before keyboard
      main.block(pu + 2.02, py + 0.46, pv, 0.42, 0.12, 0.88, 0x181a1d, pbr.darkCharcoalFrame)
      for (const sv of [-0.36, 0.36]) {
        detail.block(pu + 2.02, py + 0.22, pv + sv, 0.06, 0.44, 0.06, 0x181a1d, pbr.darkCharcoalFrame)
      }
    } else if (fx.kind === 'shimamuraVitrine') {
      // Illuminated velvet-backed violin, cello & brass wind instrument display vitrines!
      main.block(fx.u, Y5 + 1.34, fx.v, fx.w, 2.6, fx.d, 0x4c3626, pbr.walnut)
      const faceSign = fx.variant === 0 ? 1 : -1
      const gv = fx.v + faceSign * (fx.d * 0.5 + 0.02)
      main.block(fx.u, Y5 + 1.34, gv, fx.w - 0.4, 2.25, 0.032, 0xffffff, pbr.clearGlass)
      detail.block(fx.u, Y5 + 2.46, fx.v + faceSign * 0.45, fx.w - 0.6, 0.036, 0.08, 0xffe4aa, glow)
      // Amber varnished violins/cellos (north vitrine) & gleaming brass wind instruments (south vitrine)
      const col = fx.variant === 0 ? 0xa85826 : 0xdcb45c
      for (let i = -4; i <= 4; i++) {
        const iu = fx.u + i * 1.42
        detail.block(iu, Y5 + 1.32, fx.v + faceSign * 0.35, 0.28, 0.72, 0.14, col, fx.variant === 0 ? pbr.warmOak : pbr.brushedBronze, 0, 0, 0, sphereGeo)
        detail.block(iu, Y5 + 1.85, fx.v + faceSign * 0.35, 0.055, 0.42, 0.055, col, steel)
      }
    } else if (fx.kind === 'shimamuraCounter') {
      main.block(fx.u, Y5 + 0.54, fx.v, fx.w, 0.98, fx.d, 0x5c422e, pbr.walnut)
      detail.block(fx.u, Y5 + 1.05, fx.v, fx.w + 0.08, 0.045, fx.d + 0.08, 0xf2ece0, pbr.champagneLimestone)
    }
  }

  umedaHangingSign(detail, {
    x: 0.5,
    y: 20.68,
    z: -73.5,
    w: 4.2,
    h: 0.58,
    rot: 0,
    ceilingY: 21.52,
    theme: 'grandFront',
    front: { jp: 'HDC大阪 · C terrace · JUST CURTAIN', en: 'HDC Osaka · C terrace · JUST CURTAIN', arrow: 'up' },
    back: { jp: '好日山荘 · 島村楽器 クラシック · HMV', en: 'Kojitusanso · Shimamura Music · HMV', arrow: 'up' },
    name: 'GFO North 5F Central Wayfinding',
  })

  atlas.flush(mainG, 88)
  main.finish(105)
  detail.finish(65)
  atrium.finish(145)

  return oscFloorVisibility({
    floorY: GFO_NORTH_5F_Y,
    ...NORTH_WORLD_AABB,
    dy: 4.5,
    detailDy: 3.4,
  }).attach(mainG, detailG, atriumG)
}

// ----------------------------------------------------------------------------
// 7. Public Entry Point
// ----------------------------------------------------------------------------

export function gfoNorthMidArt(scene: T.Scene) {
  const pbr = oscRetailPbr()
  const updates = [
    buildNorthFloor3(scene, pbr),
    buildNorthFloor4(scene, pbr),
    buildNorthFloor5(scene, pbr),
  ]
  return (p: Pos) => {
    for (const fn of updates) fn(p)
  }
}
