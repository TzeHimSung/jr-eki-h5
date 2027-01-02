import * as T from 'three'
import { Batch, glow, label, onResetArt, solid, steel, warm } from '../../../../core/art.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { visibleNear } from '../../../../core/runtime/textureStream.ts'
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
import { GFO_SLAB_METRICS, SOUTH_UPPER_RING, southWing } from './gfoCoreLayout.ts'
import {
  boxToRingUV,
  GFO_SOUTH_3F_Y,
  GFO_SOUTH_4F_JINS_BOUNDS,
  GFO_SOUTH_4F_NOSE_BOUNDS,
  GFO_SOUTH_4F_Y,
  GFO_SOUTH_5F_BRIDGE_UV,
  GFO_SOUTH_5F_TNF_BOUNDS,
  GFO_SOUTH_5F_VOID_NORTH_UV,
  GFO_SOUTH_5F_VOID_SOUTH_UV,
  GFO_SOUTH_5F_Y,
  GFO_SOUTH_6F_KINO_BOUNDS,
  GFO_SOUTH_6F_OVERLOOK_BOUNDS,
  GFO_SOUTH_6F_Y,
  GFO_SOUTH_MID_CEILINGS,
  GFO_SOUTH_MID_COLUMNS_UV,
  GFO_SOUTH_MID_ESCALATORS,
  GFO_SOUTH_MID_FIXTURES,
  GFO_SOUTH_MID_FLOORS,
  GFO_SOUTH_MID_LIFT_SHAFTS,
  GFO_SOUTH_MID_SHOPS,
  GFO_SOUTH_WISHBONE_CENTER,
  GFO_SOUTH_WISHBONE_VOID_UV,
  gfoSouth6fOverlookFacadeEdges,
  southToWorld,
  type GfoFaceDir,
  type GfoSouthMidFloorNum,
  type GfoSouthMidFloorY,
  type GfoSouthMidShopSpec,
} from './gfoSouthMidLayout.ts'
import { GFO_SOUTH_TOP_ESCALATORS } from './gfoSouthTopLayout.ts'

// ============================================================================
// Phase 1B — Grand Front Osaka South 3F–6F 4K Twilight Architectural Art
//   (2026-12-15 18:18 JST)
//
// 4K Rendering, Shader, VRAM & Coplanar Guardrails:
//   - ZERO new WebGL shaders (`resident === 124`): strictly reuses
//     oscRetailPbr(), OscSignAtlas (1 packed FrontSide atlas per floor,
//     2048 x <=1600), umedaHangingSign(), and core/art.ts
//     (solid, steel, glow). Uses FrontSide pbr.clearGlass & pbr.frostedGlass.
//   - Strictly FrontSide-only meshes & materials across all 4 floors.
//   - World-meter floor & ceiling UVs (0 UV stretch on ShapeGeometry!).
//   - Strictly disjoint vertical strata (0 coplanar overlaps!):
//       terrazzo overlay = Y + 0.020, zone carpet/oak = Y + 0.026,
//       turf ribbon = Y + 0.032, vertical structures start at Y + 0.034.
//   - Ceilings strictly adhere to GFO_SLAB_METRICS (3F=14.62, 4F=17.62,
//     5F=21.56, 6F=25.56) with >= 0.06 m separation from upper floors.
//   - Never double-darkens PBR (matteWhiteCeiling x targetHex for painted
//     walls/fascias; walnut x >= 0xb89e84; warmOak x >= 0xd4be9e).
//   - Wishbone Atrium Core visible across all of 3F–6F (p.y in [10, 27]);
//     per-floor retail & details strictly culled via oscFloorVisibility().
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const sides = [-1, 1] as const

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const fineCylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 32)
const sphereGeo = new T.SphereGeometry(0.5, 18, 14)

// Locally allocated custom geometries (Wishbone tubes & floor/ceiling ShapeGeometries)
// tracked and cleanly disposed on resetArt() for leak-free station re-entry.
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

function makeSouthGroup(scene: T.Scene, name: string): T.Group {
  const g = new T.Group()
  g.name = name
  g.position.set(southWing.x, 0, southWing.z)
  g.rotation.y = southWing.yaw
  scene.add(g)
  return g
}

function southWorldBounds() {
  let x0 = Infinity
  let x1 = -Infinity
  let z0 = Infinity
  let z1 = -Infinity
  for (const [u, v] of SOUTH_UPPER_RING) {
    const [x, z] = southToWorld(u, v)
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (z < z0) z0 = z
    if (z > z1) z1 = z
  }
  return { x0, x1, z0, z1 }
}

const SOUTH_WORLD_AABB = southWorldBounds()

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
  height = 1.15,
  shoeTint = 0xddd8ce,
) {
  const len = Math.hypot(u1 - u0, v1 - v0)
  if (len < 0.08) return
  const yaw = Math.atan2(v0 - v1, u1 - u0)
  const cu = (u0 + u1) * 0.5
  const cv = (v0 + v1) * 0.5
  // Base aluminum/stone glazing shoe starting cleanly above terrazzo overlay
  b.block(cu, y + 0.078, cv, len, 0.088, 0.09, shoeTint, pbr.brushedAluminum, yaw)
  const glassH = height - 0.172
  b.block(cu, y + 0.126 + glassH * 0.5, cv, Math.max(0.04, len - 0.03), glassH, 0.036, 0xffffff, pbr.clearGlass, yaw)
  b.block(cu, y + height - 0.022, cv, len + 0.015, 0.042, 0.058, 0xd8dce0, pbr.brushedAluminum, yaw)
  const count = Math.max(2, Math.ceil(len / 2.2))
  for (let i = 0; i <= count; i++) {
    const t = i / count
    b.block(
      u0 + (u1 - u0) * t,
      y + 0.126 + glassH * 0.5,
      v0 + (v1 - v0) * t,
      0.032,
      glassH - 0.012,
      0.052,
      0xc2c7cc,
      steel,
      yaw,
    )
  }
}

/** Cream limestone curved balcony spandrel rim + recessed bottom LED cove + glass balustrade. */
function addAtriumBalconyRim(
  b: Batch,
  pbr: OscRetailPbrPalette,
  ring: readonly Point[],
  y: number,
  skipSegment?: (a: Point, c: Point) => boolean,
) {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]
    const c = ring[(i + 1) % ring.length]
    if (skipSegment && skipSegment(a, c)) continue
    const len = Math.hypot(c[0] - a[0], c[1] - a[1])
    if (len < 0.1) continue
    const yaw = Math.atan2(a[1] - c[1], c[0] - a[0])
    const mx = (a[0] + c[0]) * 0.5
    const mz = (a[1] + c[1]) * 0.5
    // Outward normal pointing into the walkable gallery (away from void interior)
    const nx = Math.sin(yaw)
    const nz = Math.cos(yaw)
    const outSign = !inRing([...ring], mx + nx * 0.25, mz + nz * 0.25) ? 1 : -1

    // Cream limestone spandrel fascia (y - 0.52 .. y - 0.01 -> cleanly clear of floor & lower ceiling)
    const su = mx + outSign * nx * 0.16
    const sv = mz + outSign * nz * 0.16
    b.block(su, y - 0.265, sv, len + 0.04, 0.5, 0.28, 0xf2ece0, pbr.champagneLimestone, yaw)
    // Continuous warm-white indirect recessed LED ribbon along bottom lip (3f_6f_south_curved_gallery_03.jpg)
    b.block(su - outSign * nx * 0.06, y - 0.54, sv - outSign * nz * 0.06, len + 0.02, 0.044, 0.14, 0xfff0cc, glow, yaw)
    // Top subtle brushed aluminum nosing lip
    b.block(su, y - 0.008, sv, len + 0.02, 0.024, 0.3, 0xd4d0c8, pbr.brushedAluminum, yaw)
    // Frameless glass balustrade inset slightly onto gallery side (0.14 m from void lip)
    const gu0 = a[0] + outSign * nx * 0.14
    const gv0 = a[1] + outSign * nz * 0.14
    const gu1 = c[0] + outSign * nx * 0.14
    const gv1 = c[1] + outSign * nz * 0.14
    addFramelessGlassRail(b, pbr, gu0, y, gv0, gu1, gv1, 1.15)
  }
}

// ----------------------------------------------------------------------------
// 1. Custom Signage & Brand Painters (Packed Into Per-Floor OscSignAtlas)
// ----------------------------------------------------------------------------

function drawKinokuniyaPortalFascia(c: Ink, w: number, h: number) {
  // Warm engineered honey-oak portal beam with cream literary timeline & bright electric-blue backlit logo
  // (exact match to 6f_south_kinokuniya_interior_02.jpg!)
  const oak = c.createLinearGradient(0, 0, 0, h)
  oak.addColorStop(0, '#c8a172')
  oak.addColorStop(0.5, '#d5b284')
  oak.addColorStop(1, '#ba9364')
  c.fillStyle = oak
  c.fillRect(0, 0, w, h)

  // Subtle horizontal oak trim rail top & bottom
  c.fillStyle = '#5e432b'
  c.fillRect(0, 0, w, Math.max(4, h * 0.08))
  c.fillRect(0, h - Math.max(6, h * 0.12), w, Math.max(6, h * 0.12))

  // Cream illuminated literary history & quote timeline strip flanking the central blue logo
  const bandY = h * 0.15
  const bandH = h * 0.68
  c.fillStyle = '#f5e8cc'
  c.fillRect(w * 0.015, bandY, w * 0.97, bandH)

  // Fine typographic literary timeline columns on left and right flanks
  c.fillStyle = 'rgba(130, 96, 58, 0.55)'
  const colPositions = [0.03, 0.12, 0.21, 0.30, 0.68, 0.77, 0.86]
  for (const cx of colPositions) {
    for (let row = 0; row < 5; row++) {
      const ly = bandY + bandH * (0.18 + row * 0.16)
      c.fillRect(w * cx, ly, w * 0.068, Math.max(2, h * 0.018))
      c.fillRect(w * cx, ly + h * 0.038, w * 0.052, Math.max(1.5, h * 0.012))
    }
  }
  label(c, 'BOOKS KINOKUNIYA  ·  SINCE 1927', w * 0.17, bandY + bandH * 0.22, h * 0.1, '#7a5836', 680, 'center', w * 0.28)
  label(c, 'GRAND FRONT OSAKA  ·  SOUTH 6F', w * 0.82, bandY + bandH * 0.22, h * 0.1, '#7a5836', 680, 'center', w * 0.28)

  // Signature glowing electric-blue backlit Kinokuniya central emblem plaque!
  const bx = w * 0.38
  const bw = w * 0.24
  const by = bandY + bandH * 0.06
  const bh = bandH * 0.88
  c.save()
  c.shadowColor = '#46a8ff'
  c.shadowBlur = Math.max(14, h * 0.2)
  c.fillStyle = '#1870f0'
  c.fillRect(bx, by, bw, bh)
  c.restore()

  c.strokeStyle = '#9ad4ff'
  c.lineWidth = Math.max(2, h * 0.025)
  c.strokeRect(bx + 4, by + 4, bw - 8, bh - 8)
  label(c, '紀伊國屋書店', bx + bw * 0.5, by + bh * 0.44, bh * 0.46, '#ffffff', 840, 'center', bw * 0.9)
  label(c, 'BOOKS KINOKUNIYA', bx + bw * 0.5, by + bh * 0.8, bh * 0.2, '#e4f4ff', 720, 'center', bw * 0.88)
}

function drawKinokuniyaAisleMarker(c: Ink, w: number, h: number, code: string, genre: string) {
  // Crisp matte-black hanging section sign matching 6f_south_kinokuniya_itoya_01.jpg ("F13 コミック")!
  c.fillStyle = '#1b1d20'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#4c5056'
  c.lineWidth = Math.max(2, h * 0.03)
  c.strokeRect(3, 3, w - 6, h - 6)
  label(c, code, w * 0.5, h * 0.4, h * 0.44, '#ffffff', 820, 'center', w * 0.86)
  label(c, genre, w * 0.5, h * 0.78, h * 0.22, '#e8e4da', 680, 'center', w * 0.9)
}

function drawItoyaFascia(c: Ink, w: number, h: number) {
  c.fillStyle = '#f6f2ea'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#c82828'
  c.fillRect(0, 0, w, Math.max(4, h * 0.08))
  // Iconic Ginza Itoya red paperclip emblem on left flank
  const px = w * 0.14
  const py = h * 0.54
  const r = h * 0.26
  c.strokeStyle = '#c82828'
  c.lineWidth = Math.max(5, h * 0.065)
  c.beginPath()
  c.arc(px, py - r * 0.35, r * 0.52, pi, 0)
  c.lineTo(px + r * 0.52, py + r * 0.45)
  c.arc(px, py + r * 0.45, r * 0.36, 0, pi)
  c.lineTo(px - r * 0.36, py - r * 0.15)
  c.stroke()
  label(c, '伊東屋  topdrawer', w * 0.56, h * 0.44, h * 0.38, '#231f1d', 780, 'center', w * 0.72)
  label(c, 'GINZA ITOYA  ·  STATIONERY & FINE WRITING', w * 0.56, h * 0.78, h * 0.18, '#7a5c52', 580, 'center', w * 0.74)
}

function drawNoseShopSign(c: Ink, w: number, h: number) {
  // Matte-black bar + glowing mint-green NOSE SHOP (exact match to 4f_south_nose_shop_2026_01.webp!)
  c.fillStyle = '#151817'
  c.fillRect(0, 0, w, h)
  c.save()
  c.shadowColor = '#66f59e'
  c.shadowBlur = Math.max(14, h * 0.28)
  label(c, 'N O S E   S H O P', w * 0.5, h * 0.54, h * 0.56, '#84f7ae', 800, 'center', w * 0.88)
  c.restore()
}

function drawJinsRedLogo(c: Ink, w: number, h: number) {
  // Clean warm beige backing + vivid coral-red JINS wordmark (4f_south_jins_flagship_01.jpg!)
  c.fillStyle = '#e5dfd1'
  c.fillRect(0, 0, w, h)
  c.save()
  c.shadowColor = 'rgba(255, 70, 82, 0.45)'
  c.shadowBlur = Math.max(8, h * 0.16)
  label(c, 'JINS', w * 0.5, h * 0.54, h * 0.72, '#f53d4c', 860, 'center', w * 0.86)
  c.restore()
}

function drawTnfFlagshipFascia(c: Ink, w: number, h: number) {
  c.fillStyle = '#1a1c1e'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#e6e4de'
  c.fillRect(0, h - Math.max(4, h * 0.06), w, Math.max(4, h * 0.06))
  // Stylized Half-Dome triple-arc emblem on left
  const cx = w * 0.14
  const cy = h * 0.72
  c.strokeStyle = '#ffffff'
  c.lineWidth = Math.max(4, h * 0.065)
  for (const rad of [h * 0.46, h * 0.31, h * 0.16]) {
    c.beginPath()
    c.arc(cx, cy, rad, pi, pi * 1.52)
    c.stroke()
  }
  label(c, 'THE NORTH FACE+', w * 0.54, h * 0.44, h * 0.42, '#ffffff', 840, 'center', w * 0.74)
  label(c, '141 CUSTOMS  ·  PLAY EARTH ADVENTURE DESK  ·  GRAND FRONT OSAKA', w * 0.54, h * 0.78, h * 0.17, '#d4d8dc', 580, 'center', w * 0.76)
}

function drawMontbellCedarFascia(c: Ink, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#5a3a24')
  g.addColorStop(0.5, '#6c472d')
  g.addColorStop(1, '#523420')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  c.fillStyle = 'rgba(26, 14, 6, 0.25)'
  c.fillRect(0, Math.round(h * 0.34), w, 2)
  c.fillRect(0, Math.round(h * 0.68), w, 2)
  c.save()
  c.shadowColor = '#9eeeff'
  c.shadowBlur = Math.max(10, h * 0.22)
  label(c, 'mont-bell', w * 0.5, h * 0.52, h * 0.54, '#f8ffff', 820, 'center', w * 0.84)
  c.restore()
}

function drawTopoGraphic(c: Ink, w: number, h: number) {
  // Subtle alpine topographic contour artwork for PLAY EARTH ADVENTURE DESK
  c.fillStyle = '#25332b'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = 'rgba(220, 210, 184, 0.34)'
  c.lineWidth = 2.5
  for (let i = 1; i <= 9; i++) {
    c.beginPath()
    c.ellipse(w * 0.54, h * 0.52, w * (0.06 * i), h * (0.055 * i), -0.22, 0, pi * 2)
    c.stroke()
  }
  label(c, 'PLAY EARTH', w * 0.5, h * 0.38, h * 0.22, '#f7f2e4', 800, 'center', w * 0.86)
  label(c, 'ADVENTURE DESK', w * 0.5, h * 0.64, h * 0.15, '#cde2c2', 680, 'center', w * 0.86)
}

function drawOverlookPlaque(c: Ink, w: number, h: number) {
  c.fillStyle = '#f5f1e8'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#9c8668'
  c.lineWidth = Math.max(4, w * 0.02)
  c.strokeRect(8, 8, w - 16, h - 16)
  label(c, '6F 北西無料展望ラウンジ', w * 0.5, h * 0.24, h * 0.14, '#2b2620', 760, 'center', w * 0.88)
  label(c, 'NW PANORAMA OBSERVATION LOUNGE', w * 0.5, h * 0.42, h * 0.095, '#6e5e4a', 640, 'center', w * 0.88)
  label(c, 'GRAND GREEN OSAKA · UMEKITA PARK', w * 0.5, h * 0.64, h * 0.095, '#3b5e36', 700, 'center', w * 0.88)
  label(c, 'UMEDA SKY BUILDING  ·  FREE SEATING', w * 0.5, h * 0.8, h * 0.088, '#4a453e', 560, 'center', w * 0.88)
}

// ----------------------------------------------------------------------------
// 2. Signature Wishbone Atrium Core (Visible Across ALL 3F–6F: p.y in [10, 27])
// ----------------------------------------------------------------------------

function buildWishboneAtrium(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const g = makeSouthGroup(scene, 'Grand Front South 3F-6F Wishbone Atrium')
  const b = new Batch(g)
  const { u: wu, v: wv } = GFO_SOUTH_WISHBONE_CENTER

  // ---- A. 43 m-Style Iconic Pearl-White Y-Shaped Wishbone Column (y = 12.03 .. 25.55) ----
  // Base stone plinth on 3F + perimeter warm LED uplight halo
  b.block(wu, 12.22, wv, 2.64, 0.38, 2.64, 0xeae4d8, pbr.champagneLimestone, 0, 0, 0, fineCylGeo)
  b.block(wu, 12.42, wv, 2.48, 0.036, 2.48, 0xfff0cc, glow, 0, 0, 0, fineCylGeo)

  // Lower unified tapered white stem (y = 12.42 .. 14.72)
  const lowerStem = trackGeo(new T.CylinderGeometry(0.92, 1.06, 2.34, 28))
  b.block(wu, 13.59, wv, 1, 1, 1, 0xfaf8f2, pbr.matteWhiteCeiling, 0, 0, 0, lowerStem)

  // Twin smooth white sculpted Wishbone arms bowing symmetrically North & South around the 5F Bridge!
  // At y = 18.0 (5F Aerial Bridge), arms peak at v = wv +/- 2.95 m (radius 0.54 m -> inner clearance +/- 2.41 m,
  // hugging cleanly outside the 5F bridge glass rails at wv +/- 2.00 m with ZERO walkway collision!).
  for (const dir of sides) {
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(wu, 14.35, wv + dir * 0.22),
      new T.Vector3(wu, 15.65, wv + dir * 1.62),
      new T.Vector3(wu, 17.55, wv + dir * 2.86),
      new T.Vector3(wu, 19.25, wv + dir * 2.94),
      new T.Vector3(wu, 21.15, wv + dir * 1.92),
      new T.Vector3(wu, 22.85, wv + dir * 0.24),
    ])
    const armGeo = trackGeo(new T.TubeGeometry(curve, 36, 0.54, 18, false))
    b.block(0, 0, 0, 1, 1, 1, 0xfaf8f2, pbr.matteWhiteCeiling, 0, 0, 0, armGeo)
  }

  // Smooth lower fork saddle & upper reunion collar blending arms into trunk cleanly
  b.block(wu, 14.55, wv, 1.82, 1.12, 1.82, 0xfaf8f2, pbr.matteWhiteCeiling, 0, 0, 0, sphereGeo)
  b.block(wu, 22.82, wv, 1.78, 1.15, 1.78, 0xfaf8f2, pbr.matteWhiteCeiling, 0, 0, 0, sphereGeo)

  // Upper unified tapered capital soaring cleanly into 6F atrium ceiling (y = 22.85 .. 25.54)
  const upperCapital = trackGeo(new T.CylinderGeometry(1.12, 0.88, 2.72, 28))
  b.block(wu, 24.19, wv, 1, 1, 1, 0xfaf8f2, pbr.matteWhiteCeiling, 0, 0, 0, upperCapital)

  // Pinpoint ceiling-collar uplight ring matching 3f_7f_south_atrium_wishbone_02.jpg
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * pi * 2
    b.dot(wu + Math.cos(a) * 1.18, 25.44, wv + Math.sin(a) * 1.18, 0.09, 0.04, 0.09, 0xfff4d4, glow, true)
    // Lower bridge-junction collar glow dots around both forks
    b.dot(wu + Math.cos(a) * 0.66, 17.34, wv - 2.86 + Math.sin(a) * 0.66, 0.07, 0.035, 0.07, 0xfff2cf, glow, true)
    b.dot(wu + Math.cos(a) * 0.66, 17.34, wv + 2.86 + Math.sin(a) * 0.66, 0.07, 0.035, 0.07, 0xfff2cf, glow, true)
  }

  // ---- B. Walkable 5F Aerial Bridge (y = 18.0, slicing straight through Wishbone Y-fork!) ----
  const brU = (GFO_SOUTH_5F_BRIDGE_UV.u0 + GFO_SOUTH_5F_BRIDGE_UV.u1) * 0.5
  const brV = (GFO_SOUTH_5F_BRIDGE_UV.v0 + GFO_SOUTH_5F_BRIDGE_UV.v1) * 0.5
  const brLen = GFO_SOUTH_5F_BRIDGE_UV.u1 - GFO_SOUTH_5F_BRIDGE_UV.u0
  const brW = GFO_SOUTH_5F_BRIDGE_UV.v1 - GFO_SOUTH_5F_BRIDGE_UV.v0
  // Sleek white architectural box-girder bridge soffit & side fascias (y = 17.32 .. 17.98)
  b.block(brU, 17.65, brV, brLen, 0.64, brW, 0xf2efe8, pbr.matteWhiteCeiling)
  // Upper bridge warm cream terrazzo walking deck overlay (y = 18.020)
  b.block(brU, 18.02, brV, brLen - 0.1, 0.012, brW - 0.14, 0xf2ece0, pbr.champagneLimestone)
  // Iconic TWIN parallel linear LED soffit light strips under the 5F bridge (wishbone_02.jpg!)
  for (const s of sides) {
    b.block(brU, 17.31, brV + s * 1.12, brLen - 0.8, 0.036, 0.13, 0xfff3d1, glow)
    // Side fascia subtle bronze shadow-reveal trim
    b.block(brU, 17.92, brV + s * (brW * 0.5 + 0.02), brLen, 0.06, 0.04, 0x8e7c66, pbr.brushedBronze)
    // Frameless glass balustrades along BOTH edges of the 5F Aerial Bridge
    addFramelessGlassRail(
      b,
      pbr,
      GFO_SOUTH_5F_BRIDGE_UV.u0 + 0.06,
      18,
      brV + s * (brW * 0.5 - 0.07),
      GFO_SOUTH_5F_BRIDGE_UV.u1 - 0.06,
      brV + s * (brW * 0.5 - 0.07),
      1.15,
    )
  }

  // ---- C. Curved Cream-Limestone Balcony Rims & Balustrades on 4F (15), 5F (18) & 6F (22) ----
  addAtriumBalconyRim(b, pbr, GFO_SOUTH_WISHBONE_VOID_UV, GFO_SOUTH_4F_Y)
  addAtriumBalconyRim(b, pbr, GFO_SOUTH_WISHBONE_VOID_UV, GFO_SOUTH_6F_Y)
  // On 5F, skip the inner bridge edges (already built above with clean bridge fascias)
  addAtriumBalconyRim(b, pbr, GFO_SOUTH_5F_VOID_NORTH_UV, GFO_SOUTH_5F_Y, (a, c) => a[1] === -39.0 && c[1] === -39.0)
  addAtriumBalconyRim(b, pbr, GFO_SOUTH_5F_VOID_SOUTH_UV, GFO_SOUTH_5F_Y, (a, c) => a[1] === -35.0 && c[1] === -35.0)

  // ---- D. Iconic Vertical White Architectural Louvers Flanking Wishbone Atrium (wishbone_01/02.jpg!) ----
  // Tall rhythmic white vertical louver fins along north & south atrium backdrop edges (y = 12.6 .. 25.4)
  for (const lvV of [-47.82, -26.18]) {
    const finCount = 15
    for (let i = 0; i < finCount; i++) {
      const fu = -7.8 + (i * 7.6) / (finCount - 1)
      // Stagger lower edge gently for dramatic floating louver rhythm matching wishbone_02.jpg;
      // both tips stay above head height over the walkable 3F atrium base (floor y = 12).
      const botY = 14.15 + (i % 2) * 0.4
      const topY = 25.44
      const fh = topY - botY
      b.block(fu, botY + fh * 0.5, lvV, 0.12, fh, 0.26, 0xf6f4ee, pbr.matteWhiteCeiling)
    }
    // Horizontal brushed-aluminum louver tie rails at each floor elevation
    for (const ty of [14.75, 17.75, 21.75, 25.25]) {
      b.block(-4.0, ty, lvV, 8.2, 0.08, 0.12, 0xcad0d6, pbr.brushedAluminum)
    }
  }

  // ---- E. Luminous 6F Coffered Atrium Skylight Ceiling Over Wishbone Void (y = 25.56) ----
  b.block(0, 25.56, 0, 1, 1, 1, 0xf7f5ef, pbr.matteWhiteCeiling, 0, halfPi, 0, makeDownShape(GFO_SOUTH_WISHBONE_VOID_UV))
  // Recessed glowing architectural skylight coffer panels + slim white structural ribs
  for (let i = -2; i <= 2; i++) {
    const rv = wv + i * 3.8
    b.block(wu, 25.46, rv, 14.4, 0.14, 0.22, 0xeae6dc, pbr.matteWhiteCeiling)
    if (i !== 2) {
      b.block(wu, 25.51, rv + 1.9, 10.8, 0.036, 1.35, 0xfff4da, glow)
    }
  }
  for (const su of [-9.4, 1.4]) {
    b.block(su, 25.46, wv, 0.22, 0.14, 20.4, 0xeae6dc, pbr.matteWhiteCeiling)
  }

  b.finish(145)

  const [cx, cz] = southToWorld(wu, wv)
  return visibleNear(g, (p) => p.y >= 10 && p.y <= 27 && Math.hypot(p.x - cx, p.z - cz) < 145)
}

// ----------------------------------------------------------------------------
// 3. Shared Per-Floor Shell: Terrazzo Floor, Coffered Racetrack Ceiling,
//    Perimeter Liner, Escalator Well Guardrails & Gallery Columns
// ----------------------------------------------------------------------------

function buildFloorArchitecture(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  floor: GfoSouthMidFloorNum,
) {
  const { y, ceilingY, shopH } = GFO_SOUTH_MID_CEILINGS[floor]

  // 1. World-meter tiled beige-cream terrazzo floor overlay (y + 0.020 — 0 UV stretch!)
  const floorHoles: Point[][] = []
  if (floor === 4 || floor === 6) floorHoles.push([...GFO_SOUTH_WISHBONE_VOID_UV])
  if (floor === 5) {
    floorHoles.push([...GFO_SOUTH_5F_VOID_NORTH_UV], [...GFO_SOUTH_5F_VOID_SOUTH_UV])
  }
  for (const esc of GFO_SOUTH_MID_ESCALATORS) {
    if (esc.toFloor === floor) floorHoles.push(boxToRingUV(esc.well, 0.02))
  }
  main.block(
    0,
    y + 0.02,
    0,
    1,
    1,
    1,
    0xf2ebe0,
    pbr.champagneLimestone,
    0,
    -halfPi,
    0,
    makeUpShape(SOUTH_UPPER_RING, floorHoles, 3.0),
  )

  // Subtle bronze architectural inlay bands along the main N-S & E-W gallery promenades (y + 0.022..0.025)
  if (floor !== 6) {
    main.block(2.0, y + 0.0235, -76.0, 0.12, 0.003, 48.0, 0xb89c74, pbr.brushedBronze)
  }
  main.block(-14.0, y + 0.0235, -68.0, 32.0, 0.003, 0.12, 0xb89c74, pbr.brushedBronze)

  // 2. Ceiling Underside Slab (strictly at GFO_SLAB_METRICS ceilingY; open over Wishbone Void on ALL
  //    of 3F–6F so 6F ceiling never overlaps buildWishboneAtrium's 6F skylight ceiling at y=25.56!
  //    Escalator cutouts unified with upper floorHoles at pad = 0.02 so collars align flush!)
  const ceilHoles: Point[][] = [[...GFO_SOUTH_WISHBONE_VOID_UV]]
  for (const esc of GFO_SOUTH_MID_ESCALATORS) {
    if (esc.fromFloor === floor) ceilHoles.push(boxToRingUV(esc.well, 0.02))
  }
  if (floor === 6) {
    // Punch exact 6F ceiling cutout above the Phase 2 6F->7F South Bank escalator (unified pad = 0.02)
    ceilHoles.push(boxToRingUV(GFO_SOUTH_TOP_ESCALATORS[0].well, 0.02))
  }
  for (const lf of GFO_SOUTH_MID_LIFT_SHAFTS) {
    ceilHoles.push(boxToRingUV(lf.shaftBox, 0.04))
  }
  main.block(
    0,
    ceilingY,
    0,
    1,
    1,
    1,
    0xf5f1e8,
    pbr.matteWhiteCeiling,
    0,
    halfPi,
    0,
    makeDownShape(SOUTH_UPPER_RING, ceilHoles, 3.5),
  )

  // 3. Signature Dark Timber-Slat Coffered Racetrack LED Ceilings (3f_6f_south_curved_gallery_03.jpg!)
  const cofferY = ceilingY - 0.09
  const coveY = ceilingY - 0.13
  // Main E-W Central Lift Boulevard coffered racetrack bay (v = -68, u in [-24, +2])
  const ewSlatCount = 16
  for (let i = 0; i < ewSlatCount; i++) {
    const su = -23.0 + (i * 24.0) / (ewSlatCount - 1)
    detail.block(su, cofferY, -68.0, 0.14, 0.12, 4.4, 0xc2a282, pbr.walnut)
  }
  for (const sv of [-70.25, -65.75]) {
    detail.block(-11.0, coveY, sv, 24.4, 0.036, 0.1, 0xfff0cc, glow)
  }

  // East Atrium Promenade timber-slat coffered ceiling (u = 10.2, v in [-46, -28])
  for (let i = 0; i < 12; i++) {
    const sv = -46.0 + (i * 18.0) / 11
    detail.block(10.2, cofferY, sv, 3.6, 0.12, 0.14, 0xc2a282, pbr.walnut)
  }
  for (const su of [8.3, 12.1]) {
    detail.block(su, coveY, -37.0, 0.1, 0.036, 18.2, 0xfff0cc, glow)
  }

  // West Atrium Promenade coffered cove (u = -15.4, v in [-46, -28])
  for (let i = 0; i < 12; i++) {
    const sv = -46.0 + (i * 18.0) / 11
    detail.block(-15.4, cofferY, sv, 3.2, 0.12, 0.14, 0xc2a282, pbr.walnut)
  }
  for (const su of [-17.1, -13.7]) {
    detail.block(su, coveY, -37.0, 0.1, 0.036, 18.2, 0xfff0cc, glow)
  }

  // Soft circular recessed downlight grid along primary corridors
  for (let v = -96; v <= -18; v += 7.5) {
    if (v > -49 && v < -25) continue
    detail.dot(2.0, ceilingY - 0.025, v, 0.22, 0.025, 0.22, 0xfff2d2, glow, true)
    if (v < -72 || v > -62) {
      detail.dot(-23.0, ceilingY - 0.025, v, 0.22, 0.025, 0.22, 0xfff2d2, glow, true)
    }
  }

  // 4. Clean Interior Perimeter Liner Wall Inset at 0.88 m inside SOUTH_UPPER_RING
  //    (Strictly clear of grandFront.ts panes at -0.71 m; SKIPS opaque wall on 6F NW Overlook
  //    edges 12, 13, 14 so panoramic glazing overlooks Grand Green Osaka!)
  const PERIMETER_INSET = 0.88
  const wallH = ceilingY - (y + 0.036)
  wallRuns([...SOUTH_UPPER_RING], (mx, mz, yaw, len, edgeIdx) => {
    const nx = Math.sin(yaw)
    const nz = Math.cos(yaw)
    const sign = inRing([...SOUTH_UPPER_RING], mx - nx * PERIMETER_INSET, mz - nz * PERIMETER_INSET) ? -1 : 1
    const wx = mx + sign * nx * PERIMETER_INSET
    const wz = mz + sign * nz * PERIMETER_INSET
    const is6fOverlook =
      floor === 6 &&
      (gfoSouth6fOverlookFacadeEdges.edgeIndices as readonly number[]).includes(edgeIdx)

    if (is6fOverlook) {
      // Unobstructed panoramic curved glazing (6f_south_nw_overlook_2026_01..02.jpg!):
      // Low dark-steel floor sill + slim vertical black mullions + clear FrontSide glass!
      main.block(wx, y + 0.095, wz, len + 0.04, 0.12, 0.16, 0x26292e, pbr.darkCharcoalFrame, yaw)
      main.block(wx, ceilingY - 0.06, wz, len + 0.04, 0.12, 0.16, 0x26292e, pbr.darkCharcoalFrame, yaw)
      main.block(wx, y + 0.16 + (wallH - 0.24) * 0.5, wz, len, wallH - 0.24, 0.036, 0xffffff, pbr.clearGlass, yaw)
      const bays = Math.max(2, Math.round(len / 2.25))
      for (let i = 0; i <= bays; i++) {
        const t = len * (i / bays - 0.5)
        const [mu, mv] = localPoint(wx, wz, yaw, t, 0)
        main.block(mu, y + 0.036 + wallH * 0.5, mv, 0.12, wallH, 0.15, 0x24272b, pbr.darkCharcoalFrame, yaw)
      }
      return
    }
    main.block(wx, y + 0.036 + wallH * 0.5, wz, len + 0.04, wallH, 0.22, 0xeae4d8, pbr.champagneLimestone, yaw)
    detail.block(wx, y + 0.1, wz, len, 0.12, 0.25, 0x625a52, pbr.travertine, yaw)
  })

  // 5. Structural Gallery Columns (champagne limestone clad w/ subtle bronze vertical corner reveals)
  for (const [cu, cv] of GFO_SOUTH_MID_COLUMNS_UV) {
    if (floor === 6 && cu === -33.0 && cv === -90.5) continue
    main.block(cu, y + 0.036 + (shopH - 0.04) * 0.5, cv, 0.84, shopH - 0.04, 0.84, 0xefe9dd, pbr.champagneLimestone)
    detail.block(cu, y + 0.12, cv, 0.88, 0.16, 0.88, 0x5c554d, pbr.travertine)
    detail.block(cu, y + shopH - 0.06, cv, 0.88, 0.08, 0.88, 0xb89c74, pbr.brushedBronze)
  }

  // 6. Escalator Well Frameless Glass Guardrails & Full 4-Sided Interlayer Well Collars
  const plaster = archPlasterMat()
  for (const esc of GFO_SOUTH_MID_ESCALATORS) {
    if (esc.toFloor !== floor) continue
    const { u0, u1, v0, v1 } = esc.well
    // West & east long-side well balustrades
    addFramelessGlassRail(main, pbr, u0 - 0.06, y, v0, u0 - 0.06, v1, 1.12)
    addFramelessGlassRail(main, pbr, u1 + 0.06, y, v0, u1 + 0.06, v1, 1.12)
    // Close ONLY the non-exiting far end (the end above esc.from[1])
    const closeV = esc.from[1] > esc.to[1] ? v1 + 0.06 : v0 - 0.06
    addFramelessGlassRail(main, pbr, u0 - 0.06, y, closeV, u1 + 0.06, closeV, 1.12)
    // Full 4-sided plenum well collar sealing from lower floor ceilingY up to arriving floor slab
    // (esc2to3 collar lives in grandFront.ts promenade() so it stays visible from both 2F & 3F!)
    if (esc.fromFloor >= 3) {
      const lowerKey = `${esc.fromFloor}F` as '3F' | '4F' | '5F'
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
        wallColor: 0xf2ece0,
        trimColor: 0x8e724a,
        wallMaterial: plaster,
        trimMaterial: pbr.brushedBronze,
      })
    }
  }
}

// ----------------------------------------------------------------------------
// 4. Refined Boutique Storefront Builder (3F–6F Perimeter & Island Tenants)
// ----------------------------------------------------------------------------

function registerFloorShopPanels(atlas: OscSignAtlas, floor: GfoSouthMidFloorNum) {
  for (const shop of GFO_SOUTH_MID_SHOPS) {
    if (shop.floor !== floor) continue
    const dirs: GfoFaceDir[] = shop.secondaryFront ? [shop.front, shop.secondaryFront] : [shop.front]
    for (const dir of dirs) {
      const span = dir === '+u' || dir === '-u' ? shop.v1 - shop.v0 : shop.u1 - shop.u0
      const signW = Math.min(7.2, Math.max(3.2, span - 1.2))
      const signH = floor <= 4 ? 0.52 : 0.66
      const id = `${shop.id}-${dir}`
      if (atlas.hasPanel(id)) continue
      atlas.addPanel(
        id,
        signW,
        signH,
        (c, cw, ch) => {
          if (shop.style === 'montbell') {
            drawMontbellCedarFascia(c, cw, ch)
          } else if (shop.style === 'itoya') {
            drawItoyaFascia(c, cw, ch)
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

function buildBoutiqueStorefront(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  shop: GfoSouthMidShopSpec,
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

  const isDark =
    shop.style === 'ships' ||
    shop.style === 'stevenAlan' ||
    shop.style === 'briefing' ||
    shop.style === 'kaneko' ||
    shop.style === 'arcteryx' ||
    shop.style === 'mammut' ||
    shop.style === 'yanuk' ||
    shop.style === 'columbia' ||
    shop.style === 'descente' ||
    shop.style === 'jsFurniture' ||
    shop.style === 'starbucks' ||
    shop.style === 'parisMiki' ||
    shop.style === 'restroom'

  const isWood =
    shop.style === 'kagure' ||
    shop.style === 'urDoors' ||
    shop.style === 'montbell' ||
    shop.style === 'gregory' ||
    shop.style === 'tsuchiya' ||
    shop.style === 'p2Pet'

  const fasciaH = shop.floor <= 4 ? 0.58 : 0.76
  const portalH = H - fasciaH - 0.02
  const fasciaY = base + H - fasciaH * 0.5

  // Structural rear/side core inset 0.48 m behind EVERY glazed front face so recessed showcase
  // bays & display plinths sit cleanly in front of the core with 0 coplanar overlap!
  const faces: GfoFaceDir[] = shop.secondaryFront ? [shop.front, shop.secondaryFront] : [shop.front]
  const cU0 = u0 + (faces.includes('-u') ? 0.48 : 0.08)
  const cU1 = u1 - (faces.includes('+u') ? 0.48 : 0.08)
  const cV0 = v0 + (faces.includes('-v') ? 0.48 : 0.08)
  const cV1 = v1 - (faces.includes('+v') ? 0.48 : 0.08)
  const shellMat = isWood ? pbr.warmOak : isDark ? pbr.travertine : pbr.champagneLimestone
  const shellTint = isWood ? 0xd8c2a4 : isDark ? 0x625d58 : 0xf2ede4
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

    // Upper architectural fascia band + crisp proud OscSignAtlas fascia
    const [hx, hz] = at(0, -0.06)
    const headerTint =
      shop.style === 'montbell'
        ? 0xba9678
        : shop.style === 'chums'
          ? 0xc83a32
          : isDark
            ? 0x3b3835
            : isWood
              ? 0xd6bfa2
              : 0xefe9dd
    const headerMat = shop.style === 'montbell' ? pbr.walnut : isWood ? pbr.warmOak : pbr.matteWhiteCeiling
    main.block(hx, fasciaY, hz, width - 0.04, fasciaH - 0.01, 0.2, headerTint, headerMat, rot)
    const [sx, sz] = at(0, 0.068)
    atlas.stamp(`${shop.id}-${dir}`, sx, fasciaY, sz, rot)

    // Warm subtle under-fascia LED wash strip
    const [lx, lz] = at(0, -0.05)
    detail.block(lx, base + portalH - 0.03, lz, width - 0.42, 0.032, 0.056, 0xffe4b0, glow, rot)

    if (shop.style === 'restroom') {
      // Refined stone portal + warm timber recessed door surround (disjoint Y bottoms -> 0 coplanar!)
      const [rx, rz] = at(0, -0.04)
      main.block(rx, base + 0.008 + (portalH - 0.024) * 0.5, rz, width - 0.28, portalH - 0.024, 0.14, 0x766e66, pbr.travertine, rot)
      const doorH = Math.min(2.16, portalH - 0.08)
      const [dx, dz] = at(0, 0.055)
      detail.block(dx, base + 0.02 + doorH * 0.5, dz, 2.4, doorH, 0.045, 0xd8c0a0, pbr.warmOak, rot)
      return
    }

    // Recessed warm PBR showcase back wall (strictly at -0.36, 0.10 m ahead of structural core!)
    const [bx, bz] = at(0, -0.36)
    const backTint =
      shop.style === 'chums' || shop.style === 'cotopaxi'
        ? 0xebd9be
        : isDark
          ? 0x787068
          : 0xeae1d2
    main.block(bx, base + 0.014 + (portalH - 0.04) * 0.5, bz, width - 0.56, portalH - 0.04, 0.06, backTint, pbr.warmOak, rot)

    // Clear architectural front glazing & slender bronze/charcoal mullions
    const [gx, gz] = at(0, 0.01)
    main.block(gx, base + 0.014 + (portalH - 0.06) * 0.5, gz, width - 0.4, portalH - 0.06, 0.032, 0xffffff, pbr.clearGlass, rot)
    const frameMat = isWood || shop.style === 'kaneko' || shop.style === 'parisMiki' ? pbr.brushedBronze : pbr.darkCharcoalFrame
    const bays = Math.max(3, Math.round(width / 2.6))
    for (let i = 0; i <= bays; i++) {
      const t = -width * 0.5 + (i * width) / bays
      const [mx, mz] = at(t, 0.02)
      detail.block(mx, base + 0.006 + (portalH - 0.02) * 0.5, mz, 0.072, portalH - 0.02, 0.1, 0xffffff, frameMat, rot)
    }

    // Styled interior showcase plinths & merchandise silhouettes centered cleanly at -0.19 ([-0.29, -0.09])
    const dispCount = Math.max(2, Math.min(5, Math.floor(width / 3.2)))
    for (let i = 0; i < dispCount; i++) {
      const t = -width * 0.34 + (dispCount > 1 ? (i * width * 0.68) / (dispCount - 1) : 0)
      const [px, pz] = at(t, -0.19)
      detail.block(px, base + 0.004 + 0.35, pz, 1.22, 0.7, 0.2, 0xeee8dc, pbr.champagneLimestone, rot)
      const merchCol =
        shop.style === 'marimekko'
          ? [0xd64538, 0x1d1e22, 0xf2c844, 0x3b6cb5][i % 4]
          : shop.style === 'cotopaxi'
            ? [0xf2a429, 0x2692a8, 0xd84654, 0x5c9e46][i % 4]
            : shop.style === 'chums'
              ? [0xc9332b, 0xf2e8d4, 0x2a5476][i % 3]
              : shop.style === 'newBalance'
                ? [0xd8dce0, 0xcf1f2e, 0x363b42][i % 3]
                : shop.style === 'starbucks' || shop.style === 'afternoonTea'
                  ? [0xc9a06c, 0x7c5a3c, 0xe8dfd0][i % 3]
                  : shop.style === 'itoya'
                    ? [0xc82828, 0x2a4b7c, 0xe6c86e, 0x36664a][i % 4]
                    : [0xd4c8b4, 0x46525e, 0x8e6b4c, 0x2c3238][i % 4]
      detail.block(px, base + 0.712 + 0.21, pz, 0.4, 0.42, 0.12, merchCol, solid, rot)
      const [px2, pz2] = at(t + 0.34, -0.19)
      detail.block(px2, base + 0.712 + 0.17, pz2, 0.26, 0.34, 0.11, 0xf5f0e4, solid, rot)
    }
  }

  renderFace(shop.front)
  if (shop.secondaryFront) renderFace(shop.secondaryFront)
}

// ----------------------------------------------------------------------------
// 5. Floor 3 Builder (y = 12): Fashion & Select Gallery + Wishbone Base
// ----------------------------------------------------------------------------

function buildFloor3(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = makeSouthGroup(scene, 'Grand Front South 3F Main')
  const detailG = makeSouthGroup(scene, 'Grand Front South 3F Detail')
  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atlas = new OscSignAtlas({
    name: 'GFO South 3F Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    lit: true,
    theme: 'grandFront',
  })

  registerFloorShopPanels(atlas, 3)
  buildFloorArchitecture(main, detail, pbr, 3)

  for (const shop of GFO_SOUTH_MID_SHOPS) {
    if (shop.floor === 3) buildBoutiqueStorefront(main, detail, atlas, pbr, shop)
  }

  // Hanging Grand Front wayfinding blades on 3F
  umedaHangingSign(detail, {
    x: -14.0,
    y: 13.92,
    z: -68.0,
    w: 3.6,
    h: 0.54,
    rot: halfPi,
    ceilingY: 14.6,
    theme: 'grandFront',
    front: { jp: '東エレベーター · SHIPS · Bshop', en: 'East Lift · SHIPS · Bshop', arrow: 'up' },
    back: { jp: '西エレベーター · エスカレーター', en: 'West Lift · Escalators 2F–6F', arrow: 'up' },
    name: 'GFO South 3F Central Wayfinding',
  })

  atlas.flush(mainG, 88)
  main.finish(105)
  detail.finish(65)

  return oscFloorVisibility({
    floorY: GFO_SOUTH_3F_Y,
    ...SOUTH_WORLD_AABB,
    dy: 4.5,
    detailDy: 3.4,
  }).attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// 6. Floor 4 Builder (y = 15): Walk-In JINS, Open-Front NOSE SHOP & Lifestyle
// ----------------------------------------------------------------------------

function buildFloor4(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = makeSouthGroup(scene, 'Grand Front South 4F Main')
  const detailG = makeSouthGroup(scene, 'Grand Front South 4F Detail')
  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atlas = new OscSignAtlas({
    name: 'GFO South 4F Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    lit: true,
    theme: 'grandFront',
  })

  registerFloorShopPanels(atlas, 4)
  atlas
    .addPanel('jins_red_logo', 2.0, 0.52, drawJinsRedLogo, { texts: ['JINS'] })
    .addPanel(
      'jins_pickup',
      2.8,
      0.46,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'お渡し・視力測定  PICKUP & EYE EXAM',
          bg: '#ebe5c8',
          fg: '#3c362e',
          accent: '#f53d4c',
        }),
      { texts: ['JINS', 'PICKUP'] },
    )
    .addPanel('nose_shop_mint', 4.2, 0.64, drawNoseShopSign, { texts: ['NOSE SHOP'] })
    .addPanel(
      'nose_shop_menu',
      2.6,
      0.56,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'NICHE FRAGRANCE GALLERY',
          sub: 'NOSE SHOP OSAKA · 2026 NEW OPEN',
          bg: '#163d2d',
          fg: '#96f7b8',
          subColor: '#dcf7e6',
          accent: '#7ef2a4',
        }),
      { texts: ['NOSE SHOP', 'NICHE FRAGRANCE'] },
    )

  buildFloorArchitecture(main, detail, pbr, 4)
  for (const shop of GFO_SOUTH_MID_SHOPS) {
    if (shop.floor === 4) buildBoutiqueStorefront(main, detail, atlas, pbr, shop)
  }

  // ---- HERO 1: Walk-In JINS Flagship (4f_south_jins_flagship_01.jpg!) ----
  const jb = GFO_SOUTH_4F_JINS_BOUNDS
  const jcu = (jb.u0 + jb.u1) * 0.5
  const jcv = (jb.v0 + jb.v1) * 0.5
  const jdu = jb.u1 - jb.u0
  const jdv = jb.v1 - jb.v0
  const Y4 = GFO_SOUTH_4F_Y

  // Pale matte concrete floor inlay inside JINS (y + 0.027..0.031 -> strictly disjoint!)
  main.block(jcu, Y4 + 0.029, jcv, jdu - 0.1, 0.004, jdv - 0.1, 0xdddcd6, pbr.champagneLimestone)
  // Pale warm-beige open portal header beam spanning south (v = -71.8) & west (u = -19.5) entrances!
  main.block(jcu, Y4 + 2.34, jb.v1 - 0.14, jdu, 0.5, 0.28, 0xd8d3c4, pbr.matteWhiteCeiling)
  main.block(jb.u0 + 0.14, Y4 + 2.34, jcv, 0.28, 0.5, jdv, 0xd8d3c4, pbr.matteWhiteCeiling)
  // Iconic floating vivid coral-red 3D JINS sign suspended from twin white rods on right of south portal!
  // Iconic vivid coral-red 3D JINS sign mounted cleanly along right side of south portal fascia
  // (y in [17.07, 17.61] -> 2.07 m clear walk headroom, 100% unclipped in 4f-jins hero shot!)
  for (const du of [-0.62, 0.62]) {
    detail.block(-8.8 + du, Y4 + 2.34, jb.v1 - 0.01, 0.028, 0.028, 0.06, 0xf6f4ee, steel)
  }
  main.block(-8.8, Y4 + 2.34, jb.v1 + 0.05, 2.04, 0.54, 0.06, 0xe5dfd1, pbr.matteWhiteCeiling)
  atlas.stamp('jins_red_logo', -8.8, Y4 + 2.34, jb.v1 + 0.095, 0)
  atlas.stamp('jins_red_logo', jb.u0 - 0.04, Y4 + 2.34, -75.0, -halfPi)

  // Recessed linear LED architectural ceiling troffers across 4F walk-in JINS & open public galleries
  // (y = 17.576 bezel / 17.556 diffuser -> strictly >= 0.036 m below 17.62 ceiling & above 17.52 JINS cables!)
  const closed4 = GFO_SOUTH_MID_SHOPS.filter((s) => s.floor === 4)
  for (const lv of [-76.0, -83.0, -90.0, -97.0]) {
    for (const lu of [-33.5, -22.5, -16.8, -11.8, -6.8, -0.5, 5.5, 11.5]) {
      if (closed4.some((s) => lu > s.u0 - 0.6 && lu < s.u1 + 0.6 && lv + 2.4 > s.v0 - 0.4 && lv - 2.4 < s.v1 + 0.4))
        continue
      detail.block(lu, 17.576, lv, 0.34, 0.016, 4.8, 0xe8e4dc, pbr.matteWhiteCeiling)
      detail.block(lu, 17.556, lv, 0.22, 0.014, 4.6, 0xfff5de, glow)
    }
  }

  // Pale butter-yellow perimeter walls (north & east) + pine plywood wall shelving!
  for (const fx of GFO_SOUTH_MID_FIXTURES) {
    if (fx.floor !== 4) continue
    if (fx.kind === 'jinsWall') {
      main.block(fx.u, Y4 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xeee8a8, pbr.matteWhiteCeiling)
    } else if (fx.kind === 'jinsBlock') {
      // Modular knotty pine-plywood display blocks (pbr.warmOak x 0xf0dfb8) + eyewear trays & mirror boxes!
      main.block(fx.u, Y4 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xf0dfb8, pbr.warmOak)
      // Countertop wooden mirror frame & vertical display accent block
      detail.block(fx.u + (fx.variant === 1 ? -0.95 : 0.95), Y4 + fx.height + 0.22, fx.v, 0.42, 0.44, 0.28, 0xf0dfb8, pbr.warmOak)
      detail.block(fx.u, Y4 + fx.height + 0.04, fx.v, fx.w - 0.32, 0.04, fx.d - 0.24, 0xf8f6f0, pbr.matteWhiteCeiling)
      // Neat rows of colorful eyewear frames on display tray
      for (let e = -3; e <= 3; e++) {
        const col = [0x2a2826, 0x8c5c34, 0x4a5e78, 0xc8a468, 0x3b3d42][Math.abs(e) % 5]
        detail.block(fx.u + e * 0.3, Y4 + fx.height + 0.08, fx.v + 0.16, 0.16, 0.04, 0.08, col, solid)
        detail.block(fx.u + e * 0.3, Y4 + fx.height + 0.08, fx.v - 0.16, 0.16, 0.04, 0.08, col, solid)
      }
    } else if (fx.kind === 'jinsCounter') {
      main.block(fx.u, Y4 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xf0dfb8, pbr.warmOak)
      detail.block(fx.u, Y4 + fx.height + 0.02, fx.v, fx.w + 0.04, 0.04, fx.d + 0.04, 0xf5f2ea, pbr.matteWhiteCeiling)
      atlas.stamp('jins_pickup', fx.u, Y4 + 2.18, jb.v0 + 0.52, 0)
    }
  }
  // Tall vertical pine-plywood eyewear shelves lining JINS east yellow wall (u = -5.2)
  for (let i = 0; i < 4; i++) {
    const sv = -83.5 + i * 3.1
    detail.block(-5.25, Y4 + 1.15, sv, 0.42, 2.22, 2.1, 0xf0dfb8, pbr.warmOak)
    for (let t = 0; t < 4; t++) {
      detail.block(-5.42, Y4 + 0.55 + t * 0.42, sv, 0.06, 0.04, 1.9, [0x6ca89a, 0x7cb0c8, 0xe8c878, 0xd8a888][t], solid)
    }
  }
  // Draped matte-black catenary string lights with warm glowing bare bulbs overhead!
  for (const sv of [-74.8, -79.2, -83.4]) {
    const pts = 12
    for (let i = 0; i < pts; i++) {
      const t0 = i / pts
      const t1 = (i + 1) / pts
      const uA = jb.u0 + 0.6 + t0 * (jdu - 1.2)
      const uB = jb.u0 + 0.6 + t1 * (jdu - 1.2)
      const sagA = Math.abs(Math.sin(t0 * pi * 3)) * 0.28
      const sagB = Math.abs(Math.sin(t1 * pi * 3)) * 0.28
      detail.pipe(uA, Y4 + 2.52 - sagA, sv, uB, Y4 + 2.52 - sagB, sv, 0.012, 0x1e2022, steel)
      if (i % 2 === 1) {
        detail.block(uA, Y4 + 2.47 - sagA, sv, 0.075, 0.075, 0.075, 0xfff2c6, glow, 0, 0, 0, sphereGeo)
      }
    }
  }

  // ---- HERO 2: Open-Front NOSE SHOP 2026-03 (4f_south_nose_shop_2026_01.webp!) ----
  const nb = GFO_SOUTH_4F_NOSE_BOUNDS
  const ncu = (nb.u0 + nb.u1) * 0.5
  const ncv = (nb.v0 + nb.v1) * 0.5
  // Pale terrazzo/stone bright apron floor inside NOSE SHOP (y + 0.027..0.031)
  main.block(ncu, Y4 + 0.029, ncv, nb.u1 - nb.u0 - 0.1, 0.004, nb.v1 - nb.v0 - 0.1, 0xe8e6e0, pbr.champagneLimestone)
  // Matte-black outer portal frame & twin vertical steel posts framing glowing mint NOSE SHOP bar!
  main.block(nb.u0 + 0.18, Y4 + 2.44, ncv, 0.32, 0.3, nb.v1 - nb.v0, 0x1c1e20, pbr.darkCharcoalFrame)
  for (const pv of [-59.1, -54.9]) {
    main.block(nb.u0 + 0.18, Y4 + 1.28, pv, 0.14, 2.5, 0.14, 0x1a1c1e, pbr.darkCharcoalFrame)
  }
  main.block(nb.u0 + 0.18, Y4 + 2.08, ncv, 0.16, 0.68, 4.3, 0x161818, pbr.darkCharcoalFrame)
  atlas.stamp('nose_shop_mint', nb.u0 + 0.07, Y4 + 2.08, ncv, -halfPi)

  // Deep emerald-green curved drum interior & back fragrance walls
  for (const fx of GFO_SOUTH_MID_FIXTURES) {
    if (fx.floor !== 4) continue
    if (fx.kind === 'noseDrumWall') {
      const col = fx.variant === 0 ? 0x1e2022 : 0x1b5e43
      main.block(fx.u, Y4 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, col, pbr.matteWhiteCeiling, fx.yaw)
    } else if (fx.kind === 'noseCounter') {
      main.block(fx.u, Y4 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0x184e38, pbr.matteWhiteCeiling)
      detail.block(fx.u, Y4 + fx.height + 0.02, fx.v, fx.w + 0.06, 0.04, fx.d + 0.06, 0xe8ece8, pbr.champagneLimestone)
      // Mint-glow illuminated tiered fragrance shelves along east emerald wall
      for (const sy of [1.28, 1.72]) {
        detail.block(nb.u1 - 0.68, Y4 + sy, ncv, 0.28, 0.045, 7.6, 0x22684b, pbr.matteWhiteCeiling)
        detail.block(nb.u1 - 0.66, Y4 + sy - 0.035, ncv, 0.08, 0.025, 7.4, 0x7ef2a4, glow)
        for (let b = -6; b <= 6; b++) {
          const bCol = [0xf2e4c8, 0xd85c68, 0x72bce8, 0xe8b44c, 0xf8f6f2, 0x9c78c8][Math.abs(b) % 6]
          detail.block(nb.u1 - 0.68, Y4 + sy + 0.12, ncv + b * 0.54, 0.08, 0.18, 0.08, bCol, solid, 0, 0, 0, cylGeo)
        }
      }
      atlas.stamp('nose_shop_menu', nb.u1 - 0.52, Y4 + 2.2, ncv, -halfPi)
    } else if (fx.kind === 'noseBustTable') {
      // Classical white sculpted bust + thin white circular fragrance sampling tabletop (nose_shop_2026_01.webp!)
      detail.block(fx.u, Y4 + 0.36, fx.v, 0.38, 0.64, 0.32, 0xd8d6d0, pbr.champagneLimestone) // Bust shoulders
      detail.block(fx.u, Y4 + 0.78, fx.v, 0.24, 0.28, 0.24, 0xe0ded8, pbr.champagneLimestone, 0, 0, 0, sphereGeo) // Head
      detail.block(fx.u, Y4 + 0.94, fx.v, 0.86, 0.036, 0.86, 0xf8f8f5, pbr.matteWhiteCeiling, 0, 0, 0, fineCylGeo) // Thin round tabletop
    }
  }
  // Iconic sculptural white 3D giant nose relief mounted on south curved emerald drum wall facing west!
  const nu = 12.55
  const nv = -53.25
  detail.block(nu, Y4 + 1.38, nv, 0.36, 0.74, 0.28, 0xf2f0ea, pbr.matteWhiteCeiling, 0.28, 0, -0.18, cylGeo) // Nose bridge
  detail.block(nu - 0.12, Y4 + 1.04, nv, 0.38, 0.34, 0.34, 0xf4f2ec, pbr.matteWhiteCeiling, 0, 0, 0, sphereGeo) // Nose tip
  for (const s of sides) {
    detail.block(nu - 0.06, Y4 + 1.02, nv + s * 0.16, 0.26, 0.22, 0.22, 0xeeece6, pbr.matteWhiteCeiling, 0, 0, 0, sphereGeo) // Nostrils
  }

  umedaHangingSign(detail, {
    x: -2.0,
    y: 16.92,
    z: -68.0,
    w: 3.8,
    h: 0.54,
    rot: halfPi,
    ceilingY: 17.6,
    theme: 'grandFront',
    front: { jp: 'NOSE SHOP · ARC’TERYX · 東EV', en: "NOSE SHOP · ARC'TERYX · East Lift", arrow: 'up' },
    back: { jp: 'JINS · 西EV · エスカレーター', en: 'JINS · West Lift · Escalators', arrow: 'up' },
    name: 'GFO South 4F Central Wayfinding',
  })

  atlas.flush(mainG, 88)
  main.finish(105)
  detail.finish(65)

  return oscFloorVisibility({
    floorY: GFO_SOUTH_4F_Y,
    ...SOUTH_WORLD_AABB,
    dy: 4.5,
    detailDy: 3.4,
  }).attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// 7. Floor 5 Builder (y = 18): 220-Tsubo Walk-In THE NORTH FACE+ & Outdoor Floor
// ----------------------------------------------------------------------------

function buildFloor5(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = makeSouthGroup(scene, 'Grand Front South 5F Main')
  const detailG = makeSouthGroup(scene, 'Grand Front South 5F Detail')
  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atlas = new OscSignAtlas({
    name: 'GFO South 5F Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    lit: true,
    theme: 'grandFront',
  })

  registerFloorShopPanels(atlas, 5)
  atlas
    .addPanel('tnf_hero_fascia', 9.6, 0.88, drawTnfFlagshipFascia, {
      texts: ['THE NORTH FACE+', '141 CUSTOMS', 'PLAY EARTH ADVENTURE DESK'],
    })
    .addPanel(
      'tnf_141_sign',
      4.2,
      0.62,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: '141 CUSTOMS',
          sub: 'BESPOKE OUTERWEAR & PACK STUDIO',
          bg: '#23262a',
          fg: '#ffffff',
          subColor: '#d8ccb4',
          accent: '#e24c38',
        }),
      { texts: ['141 CUSTOMS'] },
    )
    .addPanel('tnf_adventure_topo', 4.4, 1.85, drawTopoGraphic, {
      texts: ['PLAY EARTH', 'ADVENTURE DESK'],
    })

  buildFloorArchitecture(main, detail, pbr, 5)
  for (const shop of GFO_SOUTH_MID_SHOPS) {
    if (shop.floor === 5) buildBoutiqueStorefront(main, detail, atlas, pbr, shop)
  }

  // ---- HERO: 220-Tsubo Walk-In THE NORTH FACE+ (u in [-51.5, -35.5], v in [-96.0, -73.0]) ----
  const tb = GFO_SOUTH_5F_TNF_BOUNDS
  const tcu = (tb.u0 + tb.u1) * 0.5
  const tcv = (tb.v0 + tb.v1) * 0.5
  const tdu = tb.u1 - tb.u0
  const tdv = tb.v1 - tb.v0
  const Y5 = GFO_SOUTH_5F_Y

  // Brushed architectural concrete + warm cedar perimeter floor inlay (y + 0.027..0.031)
  main.block(tcu, Y5 + 0.029, tcv, tdu - 0.1, 0.004, tdv - 0.1, 0xd4d2cc, pbr.champagneLimestone)
  // Full-length matte-charcoal & cedar flagship header beam spanning east open mouth (u = -35.6)
  main.block(tb.u1 - 0.22, Y5 + 3.06, tcv, 0.44, 0.88, tdv, 0x24262a, pbr.darkCharcoalFrame)
  main.block(tb.u1 - 0.22, Y5 + 2.58, tcv, 0.48, 0.08, tdv - 0.2, 0xd6bfa2, pbr.warmOak)
  atlas.stamp('tnf_hero_fascia', tb.u1 + 0.036, Y5 + 3.06, tcv, halfPi)

  // Industrial suspended black ceiling track rails + warm spotlight linear accents inside TNF+
  for (let i = 0; i < 7; i++) {
    const sv = tb.v0 + 2.0 + i * 3.15
    detail.block(tcu, Y5 + 3.38, sv, tdu - 1.2, 0.08, 0.08, 0x26282c, pbr.darkCharcoalFrame)
    if (i % 2 === 1) detail.block(tcu, Y5 + 3.32, sv, tdu - 2.4, 0.035, 0.05, 0xffe8be, glow)
  }

  // Recessed linear LED ceiling troffer grid across 5F open central & west galleries
  // (y = 21.508 bezel / 21.484 diffuser -> >= 0.042 m below 21.56 ceiling, clear of coffer, shafts & closed shops!)
  const closed5 = GFO_SOUTH_MID_SHOPS.filter((s) => s.floor === 5)
  for (const lv of [-76.0, -83.0, -90.0, -97.0]) {
    for (const lu of [-33.5, -22.5, -3.5, 2.5, 8.5]) {
      if (closed5.some((s) => lu > s.u0 - 0.6 && lu < s.u1 + 0.6 && lv + 2.4 > s.v0 - 0.4 && lv - 2.4 < s.v1 + 0.4))
        continue
      detail.block(lu, 21.508, lv, 0.34, 0.02, 4.8, 0xe8e4dc, pbr.matteWhiteCeiling)
      detail.block(lu, 21.484, lv, 0.22, 0.016, 4.6, 0xfff5de, glow)
    }
  }

  for (const fx of GFO_SOUTH_MID_FIXTURES) {
    if (fx.floor !== 5) continue
    if (fx.kind === 'tnfWall') {
      main.block(fx.u, Y5 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xded8cc, pbr.travertine)
    } else if (fx.kind === 'tnfCustomsDesk') {
      // 141 CUSTOMS studio counter + technical color-swatch wall behind it!
      main.block(fx.u, Y5 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xd8c2a4, pbr.warmOak)
      detail.block(fx.u, Y5 + fx.height + 0.02, fx.v, fx.w + 0.06, 0.04, fx.d + 0.06, 0x26282c, pbr.darkCharcoalFrame)
      atlas.stamp('tnf_141_sign', tb.u0 + 0.42, Y5 + 2.62, fx.v, halfPi)
      // Colorful GORE-TEX fabric swatch grid on north wall behind 141 CUSTOMS
      const swatches = [0xd83c2e, 0xe8a82e, 0x2c6496, 0x3a6e4c, 0x24262a, 0xe8e4dc]
      for (let s = 0; s < 6; s++) {
        detail.block(fx.u - 1.8 + s * 0.72, Y5 + 1.88, tb.v0 + 0.42, 0.56, 0.68, 0.06, swatches[s], solid)
      }
    } else if (fx.kind === 'tnfAdventureDesk') {
      // PLAY EARTH ADVENTURE DESK natural cedar bar + backlit topographic wall art!
      main.block(fx.u, Y5 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xc9a882, pbr.warmOak)
      detail.block(fx.u, Y5 + fx.height + 0.02, fx.v, fx.w + 0.06, 0.04, fx.d + 0.06, 0xefe9dc, pbr.champagneLimestone)
      atlas.stamp('tnf_adventure_topo', tb.u0 + 0.42, Y5 + 2.18, fx.v, halfPi)
    } else if (fx.kind === 'tnfTable') {
      // Sleek matte-black steel legs resting cleanly on concrete floor + warm oak gear display top
      for (const su of sides) {
        for (const sv of sides) {
          detail.block(fx.u + su * (fx.w * 0.44), Y5 + 0.44, fx.v + sv * (fx.d * 0.42), 0.06, 0.84, 0.06, 0x24262a, pbr.darkCharcoalFrame)
        }
      }
      main.block(fx.u, Y5 + 0.88, fx.v, fx.w, 0.08, fx.d, 0xd8c2a4, pbr.warmOak)
      const gearCols = [0xd83c2e, 0xe8a82e, 0x2e4a3c, 0x283648]
      for (let k = -1; k <= 1; k++) {
        detail.block(fx.u + k * 0.92, Y5 + 1.04, fx.v, 0.62, 0.24, 0.58, gearCols[(k + 2 + (fx.variant ?? 0)) % 4], solid)
      }
    } else if (fx.kind === 'tnfRack') {
      // Double-sided black steel hanging shell-jacket apparel rack
      main.block(fx.u, Y5 + 0.06, fx.v, fx.w, 0.08, fx.d, 0x3a3d42, pbr.darkCharcoalFrame)
      for (const sv of sides) {
        detail.block(fx.u, Y5 + 0.86, fx.v + sv * (fx.d * 0.46), 0.06, 1.56, 0.06, 0x24262a, steel)
      }
      detail.block(fx.u, Y5 + 1.62, fx.v, 0.06, 0.06, fx.d - 0.12, 0x24262a, steel)
      const jackets = [0xd83c2e, 0xe8b236, 0x285c88, 0x3c6848, 0x26282c, 0xc86438]
      for (let j = 0; j < 6; j++) {
        const jv = fx.v - 1.5 + j * 0.6
        detail.block(fx.u, Y5 + 1.18, jv, 0.64, 0.72, 0.16, jackets[j], solid)
      }
    }
  }

  umedaHangingSign(detail, {
    x: -14.0,
    y: 20.68,
    z: -37.0,
    w: 3.8,
    h: 0.58,
    rot: halfPi,
    ceilingY: 21.52,
    theme: 'grandFront',
    front: { jp: '5F ウィッシュボーン連橋 · GREGORY', en: '5F Wishbone Bridge · GREGORY · NB', arrow: 'up' },
    back: { jp: 'THE NORTH FACE+ · mont-bell · 西EV', en: 'THE NORTH FACE+ · mont-bell · Lift', arrow: 'up' },
    name: 'GFO South 5F Wishbone Bridge Sign',
  })

  atlas.flush(mainG, 88)
  main.finish(105)
  detail.finish(65)

  return oscFloorVisibility({
    floorY: GFO_SOUTH_5F_Y,
    ...SOUTH_WORLD_AABB,
    dy: 4.5,
    detailDy: 3.4,
  }).attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// 8. Floor 6 Builder (y = 22): Open Walk-In 紀伊國屋書店, 伊東屋 & NW Overlook
// ----------------------------------------------------------------------------

function buildFloor6(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = makeSouthGroup(scene, 'Grand Front South 6F Main')
  const detailG = makeSouthGroup(scene, 'Grand Front South 6F Detail')
  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atlas = new OscSignAtlas({
    name: 'GFO South 6F Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    lit: true,
    theme: 'grandFront',
  })

  registerFloorShopPanels(atlas, 6)
  atlas
    .addPanel('kino_portal_hero', 14.0, 1.02, drawKinokuniyaPortalFascia, {
      texts: ['紀伊國屋書店', 'BOOKS KINOKUNIYA'],
    })
    .addPanel('kino_portal_west', 8.4, 0.88, drawKinokuniyaPortalFascia, {
      texts: ['紀伊國屋書店', 'BOOKS KINOKUNIYA'],
    })
    .addPanel(
      'kino_cashier_sign',
      5.4,
      0.66,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'お会計  ·  CASHIER',
          sub: '紀伊國屋書店 グランフロント大阪店  ·  免税 TAX-FREE',
          bg: '#1c2026',
          fg: '#ffffff',
          subColor: '#b8dcff',
          accent: '#1e78ff',
        }),
      { texts: ['お会計', 'CASHIER', '紀伊國屋書店'] },
    )
    .addPanel('overlook_plaque', 0.82, 0.56, drawOverlookPlaque, {
      texts: ['6F 北西無料展望ラウンジ', 'NW PANORAMA OBSERVATION LOUNGE'],
    })

  // Register crisp black Kinokuniya aisle section signs (F13/F14/B08/C12/D04/D05/E02/E03)
  for (const fx of GFO_SOUTH_MID_FIXTURES) {
    if (fx.floor === 6 && fx.kind === 'kinoBookcase' && fx.label && fx.sub) {
      atlas.addPanel(
        `${fx.id}_sign`,
        1.15,
        0.54,
        (c, w, h) => drawKinokuniyaAisleMarker(c, w, h, fx.label!, fx.sub!),
        { texts: [fx.label, fx.sub] },
      )
    }
  }

  buildFloorArchitecture(main, detail, pbr, 6)
  for (const shop of GFO_SOUTH_MID_SHOPS) {
    if (shop.floor === 6) buildBoutiqueStorefront(main, detail, atlas, pbr, shop)
  }

  const Y6 = GFO_SOUTH_6F_Y

  // ---- HERO 1: Open Walk-In 紀伊國屋書店 グランフロント大阪店 (6f_south_kinokuniya_*.jpg!) ----
  const kb = GFO_SOUTH_6F_KINO_BOUNDS
  // Pale blonde engineered oak floor across West & East bookcase aisles (y + 0.027..0.031, disjoint from entrance!)
  main.block(-13.5, Y6 + 0.029, -84.0, 14.2, 0.004, 36.0, 0xe8d5b4, pbr.warmOak)
  main.block(16.5, Y6 + 0.029, -86.5, 11.4, 0.004, 31.0, 0xe8d5b4, pbr.warmOak)
  // Warm cream polished limestone entrance plaza (strictly south of oak aisles, v in [-65.5, -53.5])
  main.block(-6.0, Y6 + 0.029, -59.5, 22.0, 0.004, 12.0, 0xf4ede0, pbr.champagneLimestone)

  // Grand Engineered Oak Portal Beam across south main entrance (v = -53.8, u in [-19.8, +3.6])
  main.block(-8.1, Y6 + 2.98, -53.8, 23.4, 1.06, 0.68, 0xd8b88c, pbr.warmOak)
  main.block(-8.1, Y6 + 2.42, -53.8, 23.4, 0.05, 0.72, 0xfff0cc, glow)
  atlas.stamp('kino_portal_hero', -7.8, Y6 + 2.98, -53.42, 0)
  atlas.stamp('kino_portal_hero', -7.8, Y6 + 2.98, -54.18, pi)

  // Secondary West Portal Header facing grandFrontSouthLift & 5F->6F escalators (u = -22.2)
  main.block(-22.2, Y6 + 3.0, -76.0, 0.44, 0.92, 16.0, 0xd8b88c, pbr.warmOak)
  atlas.stamp('kino_portal_west', -22.45, Y6 + 3.0, -76.0, -halfPi)

  // Bright recessed linear LED troffer grid & transverse architectural ceiling rails across 6F Kinokuniya
  // (y = 25.506 bezel / 25.480 diffuser -> >= 0.042 m below 25.56 ceiling, strictly disjoint from E-W coffer, Itoya & lift shafts!)
  for (const lv of [-59.5, -75.5, -83.0, -90.5, -98.0]) {
    for (const lu of [-18.5, -13.5, -8.5, -3.5, 1.5, 7.5, 13.5, 19.5]) {
      if (lv === -59.5 && lu > 13.0) continue
      detail.block(lu, 25.506, lv, 0.36, 0.024, 5.4, 0xe8e4dc, pbr.matteWhiteCeiling)
      detail.block(lu, 25.48, lv, 0.24, 0.016, 5.2, 0xfff7e4, glow)
    }
  }
  for (const rv of [-79.25, -86.75, -94.25]) {
    detail.block(0.5, 25.508, rv, 41.0, 0.022, 0.12, 0xe2ddd4, pbr.matteWhiteCeiling)
  }

  // Book palette for rich multi-colored spine rows inside oak bookcases
  const spinePalette = [0xf2efe8, 0xd44638, 0x265c96, 0xe8b838, 0x3b7652, 0x2b2d32, 0xd88894, 0x7c5ca8, 0xe49448]

  for (const fx of GFO_SOUTH_MID_FIXTURES) {
    if (fx.floor !== 6) continue
    if (fx.kind === 'kinoPortalPier') {
      main.block(fx.u, Y6 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xd6b88e, pbr.warmOak)
      detail.block(fx.u, Y6 + 0.1, fx.v, fx.w + 0.06, 0.14, fx.d + 0.06, 0x4e3c2c, pbr.walnut)
    } else if (fx.kind === 'kinoFlatTable') {
      // Warm honey-oak new-release display table with recessed base plinth & colorful book stacks!
      main.block(fx.u, Y6 + 0.44, fx.v, fx.w - 0.12, 0.8, fx.d - 0.12, 0xdcb98a, pbr.warmOak)
      main.block(fx.u, Y6 + 0.86, fx.v, fx.w, 0.05, fx.d, 0xe6caa0, pbr.warmOak)
      // Organized stacks of flat-laid new releases + yellow/crimson fair POP standee!
      for (let s = -2; s <= 2; s++) {
        for (const dv of [-0.36, 0.36]) {
          const stackH = 0.14 + ((Math.abs(s) + (fx.variant ?? 0)) % 3) * 0.05
          detail.block(fx.u + s * 0.56, Y6 + 0.885 + stackH * 0.5, fx.v + dv, 0.36, stackH, 0.42, spinePalette[(Math.abs(s) * 2 + (fx.variant ?? 0)) % spinePalette.length], solid)
        }
      }
      // Colorful fair promotional standee card rising from center of front table (kinokuniya_interior_02.jpg!)
      detail.block(fx.u, Y6 + 1.24, fx.v, 0.68, 0.68, 0.04, fx.variant === 1 ? 0xf2d038 : fx.variant === 0 ? 0xd84638 : 0x2674d8, solid)
    } else if (fx.kind === 'kinoBookcase') {
      // Pale blonde oak double-sided bookcase bank (h = 1.92 m) with 4 shelves of books on BOTH sides!
      main.block(fx.u, Y6 + 0.98, fx.v, fx.w - 0.06, 1.88, 0.24, 0xd8b88c, pbr.warmOak) // Central spine partition
      main.block(fx.u, Y6 + 0.09, fx.v, fx.w, 0.12, fx.d, 0xceb084, pbr.warmOak) // Base plinth
      main.block(fx.u, Y6 + 1.92, fx.v, fx.w, 0.06, fx.d, 0xdcb98a, pbr.warmOak) // Top crown shelf
      // End panels closing east & west ends cleanly
      for (const su of sides) {
        main.block(fx.u + su * (fx.w * 0.5 - 0.04), Y6 + 0.98, fx.v, 0.08, 1.88, fx.d, 0xdcb98a, pbr.warmOak)
      }
      // 4 shelf tiers + colorful book blocks on BOTH north & south faces
      for (let tier = 0; tier < 4; tier++) {
        const sy = Y6 + 0.28 + tier * 0.4
        detail.block(fx.u, sy, fx.v, fx.w - 0.16, 0.032, fx.d - 0.04, 0xe4c89e, pbr.warmOak)
        const clusters = 8
        for (let k = 0; k < clusters; k++) {
          const ku = fx.u - fx.w * 0.44 + (k * fx.w * 0.88) / (clusters - 1)
          const cN = spinePalette[(k * 3 + tier * 2 + (fx.variant ?? 0)) % spinePalette.length]
          const cS = spinePalette[(k * 5 + tier + 1 + (fx.variant ?? 0)) % spinePalette.length]
          detail.block(ku, sy + 0.14, fx.v - 0.26, 0.88, 0.24, 0.24, cN, solid)
          detail.block(ku, sy + 0.14, fx.v + 0.26, 0.88, 0.24, 0.24, cS, solid)
        }
      }
      // Iconic matte-black aisle/section sign perched prominently above the central-aisle endcap (F13/F14!)
      if (fx.label && fx.sub) {
        const endSign = fx.u < 0 ? 1 : -1
        const signU = fx.u + endSign * (fx.w * 0.5 - 0.65)
        main.block(signU, Y6 + 2.24, fx.v, 1.2, 0.58, 0.08, 0x1b1d20, pbr.darkCharcoalFrame)
        atlas.stamp(`${fx.id}_sign`, signU, Y6 + 2.24, fx.v + 0.056, 0)
        atlas.stamp(`${fx.id}_sign`, signU, Y6 + 2.24, fx.v - 0.056, pi)
      }
    } else if (fx.kind === 'kinoWallShelf') {
      // Recessed oak back panel + side cheeks + 5 proud shelf tiers filled with colorful book blocks!
      const shelfH = fx.height - 0.04
      main.block(fx.u, Y6 + 0.036 + shelfH * 0.5, fx.v - 0.36, fx.w, shelfH, 0.22, 0xd8b88c, pbr.warmOak)
      main.block(fx.u, Y6 + 0.09, fx.v + 0.08, fx.w - 0.04, 0.12, 0.64, 0xceb084, pbr.warmOak)
      main.block(fx.u, Y6 + 0.036 + shelfH - 0.03, fx.v + 0.08, fx.w - 0.04, 0.06, 0.64, 0xdcb98a, pbr.warmOak)
      for (const su of sides) {
        main.block(fx.u + su * (fx.w * 0.5 - 0.05), Y6 + 0.036 + shelfH * 0.5, fx.v + 0.08, 0.1, shelfH - 0.14, 0.64, 0xdcb98a, pbr.warmOak)
      }
      for (let tier = 0; tier < 5; tier++) {
        const sy = Y6 + 0.36 + tier * 0.46
        detail.block(fx.u, sy, fx.v + 0.06, fx.w - 0.24, 0.034, 0.54, 0xe4c89e, pbr.warmOak)
        for (let k = 0; k < 10; k++) {
          const ku = fx.u - fx.w * 0.44 + (k * fx.w * 0.88) / 9
          detail.block(ku, sy + 0.16, fx.v + 0.08, 1.14, 0.26, 0.28, spinePalette[(k + tier * 3) % spinePalette.length], solid)
        }
      }
    } else if (fx.kind === 'kinoCashier') {
      // Central Kinokuniya cashier island + POS terminals + suspended お会計 · CASHIER header!
      main.block(fx.u, Y6 + 0.036 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xd8b88c, pbr.warmOak)
      detail.block(fx.u, Y6 + fx.height + 0.02, fx.v, fx.w + 0.08, 0.05, fx.d + 0.08, 0xf2ece0, pbr.champagneLimestone)
      for (const pu of [-2.4, 0, 2.4]) {
        detail.block(fx.u + pu, Y6 + fx.height + 0.22, fx.v + 0.8, 0.36, 0.32, 0.14, 0x222428, pbr.darkCharcoalFrame)
      }
      // Overhead cashier sign suspended cleanly from 6F ceiling
      main.block(fx.u, Y6 + 2.88, fx.v + 1.4, 5.5, 0.72, 0.12, 0x1c2026, pbr.darkCharcoalFrame)
      for (const su of [-2.1, 2.1]) {
        detail.block(fx.u + su, Y6 + 3.38, fx.v + 1.4, 0.032, 0.32, 0.032, 0x9aa0a6, steel)
      }
      atlas.stamp('kino_cashier_sign', fx.u, Y6 + 2.88, fx.v + 1.48, 0)
      atlas.stamp('kino_cashier_sign', fx.u, Y6 + 2.88, fx.v + 1.32, pi)
    }
  }

  // ---- HERO 2: 6F NW Curved Free Twilight Observation Lounge (6f_south_nw_overlook_2026_01..02.jpg!) ----
  const ov = GFO_SOUTH_6F_OVERLOOK_BOUNDS
  // 1. Warm pale-wood indoor gallery promenade strip along east edge of lounge (y + 0.023..0.026)
  main.block(-39.5, Y6 + 0.0245, -89.5, 8.6, 0.003, 33.0, 0xe4d2b4, pbr.warmOak)
  // 2. Woven oatmeal-beige curved lounge carpet polygon (y + 0.028)
  const carpetRing: Point[] = [
    [-44.0, -73.2],
    [-52.2, -73.2],
    [-54.4, -88.0],
    [-54.4, -100.0],
    [-52.6, -106.5],
    [-44.0, -106.5],
  ]
  main.block(0, Y6 + 0.028, 0, 1, 1, 1, 0xd8c8ac, pbr.travertine, 0, -halfPi, 0, makeUpShape(carpetRing, [], 2.5))
  // 3. Vibrant artificial green-turf carpet ribbon hugging the curved panoramic glass edge (y + 0.032!)
  const turfRing: Point[] = [
    [-50.4, -73.2],
    [-52.9, -73.2],
    [-54.9, -88.0],
    [-54.9, -100.0],
    [-53.1, -106.5],
    [-50.6, -106.5],
    [-52.2, -100.0],
    [-52.2, -88.0],
  ]
  main.block(0, Y6 + 0.032, 0, 1, 1, 1, 0x9ec070, jrPbr().turfPbr, 0, -halfPi, 0, makeUpShape(turfRing, [], 2.0))

  // Draped warm taupe floor-to-ceiling curtains framing the south & north ends of the curved glass bay
  for (const [cu, cv, cyaw] of [
    [-51.8, -73.6, 0.18],
    [-51.4, -106.4, -0.32],
  ] as const) {
    for (let fold = -2; fold <= 2; fold++) {
      detail.block(cu + fold * 0.24, Y6 + 1.76, cv, 0.16, 3.44, 0.22, fold % 2 ? 0x9c8b78 : 0x8b7b69, pbr.matteWhiteCeiling, cyaw)
    }
  }

  // Circular white recessed ceiling HVAC diffusers & twilight downlights across curved lounge soffit
  for (let i = 0; i < 6; i++) {
    const dv = -76.5 - i * 5.2
    const du = -51.4 - Math.sin((i / 5) * pi) * 1.4
    detail.block(du, 25.52, dv, 0.72, 0.05, 0.72, 0xeae7df, pbr.matteWhiteCeiling, 0, 0, 0, fineCylGeo)
    detail.block(du, 25.49, dv, 0.44, 0.04, 0.44, 0xd8d5cd, pbr.matteWhiteCeiling, 0, 0, 0, fineCylGeo)
    detail.dot(du + 2.8, 25.52, dv, 0.18, 0.025, 0.18, 0xffecc2, glow, true)
  }

  // Render all NW Overlook furniture (espresso rolled-arm sofas, slatted oak side tables, bench, planters, plaque)
  for (const fx of GFO_SOUTH_MID_FIXTURES) {
    if (fx.floor !== 6) continue
    if (fx.kind === 'overlookSofa') {
      // Dark espresso-brown rolled-arm lounge sofa facing WNW out the panoramic glass (0 floating legs!)
      const atS = (lu: number, lv: number) => localPoint(fx.u, fx.v, fx.yaw, lu, lv)
      // 4 tapered warm-oak legs resting squarely on carpet at Y6 + 0.032 (height 0.16 -> center Y6 + 0.112)
      for (const sx of [-0.96, 0.96]) {
        for (const sz of [-0.38, 0.38]) {
          const [lx, lz] = atS(sx, sz)
          detail.block(lx, Y6 + 0.112, lz, 0.075, 0.16, 0.075, 0xd4b68c, pbr.warmOak, fx.yaw)
        }
      }
      // Plush espresso leather seat deck & twin seat cushions
      main.block(fx.u, Y6 + 0.31, fx.v, fx.w - 0.16, 0.24, fx.d - 0.08, 0x5c3e30, pbr.matteWhiteCeiling, fx.yaw)
      // Rolled armrests at both ends
      for (const sx of [-1.02, 1.02]) {
        const [ax, az] = atS(sx, 0)
        main.block(ax, Y6 + 0.48, az, 0.22, 0.42, fx.d - 0.06, 0x54382b, pbr.matteWhiteCeiling, fx.yaw)
      }
      // Supportive curved backrest (local -z side so local +z faces WNW out the window!)
      const [bx, bz] = atS(0, -0.36)
      main.block(bx, Y6 + 0.62, bz, fx.w - 0.12, 0.56, 0.22, 0x54382b, pbr.matteWhiteCeiling, fx.yaw)
    } else if (fx.kind === 'overlookTable') {
      // Round slatted-oak tabletop + 4 matte-black steel legs resting cleanly on carpet (0 floating legs!)
      for (const sx of [-0.18, 0.18]) {
        for (const sz of [-0.18, 0.18]) {
          detail.block(fx.u + sx, Y6 + 0.285, fx.v + sz, 0.028, 0.51, 0.028, 0x222428, steel)
        }
      }
      detail.block(fx.u, Y6 + 0.14, fx.v, 0.36, 0.024, 0.024, 0x222428, steel)
      detail.block(fx.u, Y6 + 0.14, fx.v, 0.024, 0.024, 0.36, 0x222428, steel)
      detail.block(fx.u, Y6 + 0.555, fx.v, 0.52, 0.036, 0.52, 0xd8ba90, pbr.warmOak, 0, 0, 0, fineCylGeo)
    } else if (fx.kind === 'overlookBench') {
      const atB = (lu: number, lv: number) => localPoint(fx.u, fx.v, fx.yaw, lu, lv)
      for (const sx of [-1.1, 1.1]) {
        const [lx, lz] = atB(sx, 0)
        detail.block(lx, Y6 + 0.22, lz, 0.1, 0.38, fx.d - 0.12, 0x26282c, pbr.darkCharcoalFrame, fx.yaw)
      }
      main.block(fx.u, Y6 + 0.44, fx.v, fx.w, 0.08, fx.d, 0xd8ba90, pbr.warmOak, fx.yaw)
    } else if (fx.kind === 'overlookPlanter') {
      // Speckled cream stone planter pot + FrontSide sculptural indoor ficus tree (6f_south_nw_overlook_2026_02.jpg!)
      main.block(fx.u, Y6 + 0.35, fx.v, 0.72, 0.64, 0.72, 0xe8e2d4, pbr.champagneLimestone, 0, 0, 0, fineCylGeo)
      detail.block(fx.u, Y6 + 0.68, fx.v, 0.62, 0.036, 0.62, 0x3b3126, solid, 0, 0, 0, fineCylGeo)
      detail.block(fx.u, Y6 + 1.05, fx.v, 0.08, 0.74, 0.08, 0x7c5a3c, pbr.walnut, 0, 0, 0, cylGeo)
      for (const [du, dy, dv, r, col] of [
        [0, 1.52, 0, 0.56, 0x3e5c34],
        [0.24, 1.38, 0.16, 0.42, 0x4b6e3e],
        [-0.22, 1.44, -0.18, 0.44, 0x35522c],
        [0.14, 1.72, -0.14, 0.38, 0x567a46],
        [-0.18, 1.24, 0.2, 0.36, 0x436438],
      ] as const) {
        detail.block(fx.u + du, Y6 + dy, fx.v + dv, r, r * 0.86, r, col, solid, 0, 0, 0, sphereGeo)
      }
    } else if (fx.kind === 'overlookPlaque') {
      // Sleek standing panoramic notice & view plaque
      detail.block(fx.u, Y6 + 0.05, fx.v, 0.48, 0.04, 0.34, 0x26282c, pbr.darkCharcoalFrame, fx.yaw)
      detail.block(fx.u, Y6 + 0.62, fx.v, 0.045, 1.12, 0.045, 0x26282c, steel, fx.yaw)
      main.block(fx.u, Y6 + 1.12, fx.v, 0.88, 0.62, 0.05, 0x26282c, pbr.darkCharcoalFrame, fx.yaw)
      atlas.stamp('overlook_plaque', fx.u + 0.045, Y6 + 1.12, fx.v, halfPi)
    }
  }

  umedaHangingSign(detail, {
    x: -32.0,
    y: 24.68,
    z: -86.0,
    w: 3.8,
    h: 0.58,
    rot: halfPi,
    ceilingY: 25.52,
    theme: 'grandFront',
    front: { jp: '紀伊國屋書店 · 伊東屋 · STARBUCKS', en: 'Kinokuniya · Itoya · STARBUCKS', arrow: 'up' },
    back: { jp: '6F 北西無料展望ラウンジ', en: '6F NW Twilight Overlook Lounge', arrow: 'up' },
    name: 'GFO South 6F Bookstore & Overlook Sign',
  })

  // Keep references used explicitly
  void kb
  void ov

  atlas.flush(mainG, 88)
  main.finish(105)
  detail.finish(65)

  return oscFloorVisibility({
    floorY: GFO_SOUTH_6F_Y,
    ...SOUTH_WORLD_AABB,
    dy: 4.5,
    detailDy: 3.4,
  }).attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// 9. Public Entry Point
// ----------------------------------------------------------------------------

export function gfoSouthMidArt(scene: T.Scene) {
  const pbr = oscRetailPbr()
  const updates = [
    buildWishboneAtrium(scene, pbr),
    buildFloor3(scene, pbr),
    buildFloor4(scene, pbr),
    buildFloor5(scene, pbr),
    buildFloor6(scene, pbr),
  ]
  return (p: Pos) => {
    for (const fn of updates) fn(p)
  }
}
