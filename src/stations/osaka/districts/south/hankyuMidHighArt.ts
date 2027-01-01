import * as T from 'three'
import { Batch, glow, label, onResetArt, random, solid, steel } from '../../../../core/art.ts'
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
  hankyuDepartingWells,
  hankyuSite,
  hankyuUpperOutline,
  hankyuUpperOutlineUV,
  hankyuWellsOnFloor,
  inAnyLocalBox,
  inHankyuUpperOutlineUV,
  type LocalBox,
} from './hankyuMidCore.ts'
import {
  HANKYU_6F_Y,
  HANKYU_7F_Y,
  HANKYU_8F_Y,
  HANKYU_MIDHIGH_CEIL_BY_Y,
  HANKYU_MIDHIGH_COL_SIZE,
  HANKYU_MIDHIGH_DIR_UV,
  HANKYU_MIDHIGH_FLOORS,
  hankyuMidHighBenches,
  hankyuMidHighPortals,
  hankyuMidHighShops,
  hankyuMidHighTables,
  type HankyuMidHighBenchSpec,
  type HankyuMidHighFloorY,
  type HankyuMidHighPortalSpec,
  type HankyuMidHighShopSpec,
  type HankyuMidHighTableSpec,
} from './hankyuMidHighLayout.ts'

// ============================================================================
// Hankyu Department Store Umeda Main Store 6F–8F 4K Architectural Interior Art
//   6F (y = 22.0, ceil 25.40): HANKYU LUXURY (2026-03 Teruhiro Yanagihara
//       honed limestone stone portals, 6F Concierge, Fashion & Watch Lounge,
//       SE Hermès flagship & Rolex / Watch Gallery, Jewelry Gallery, Chanel /
//       LV / Dior / Bottega Veneta / Goyard, and walk-in NW Alain Ducasse Salon
//       with matte-black chocolate shelving & mirrored French-typography column).
//   7F (y = 26.0, ceil 28.92): Premium Ladies & Maison de Lingerie, Fine
//       Tableware (Baccarat crystal vitrines, Royal Copenhagen, Wedgwood,
//       Le Creuset), walk-in Meissen Café (cream-and-gold molded portal,
//       porcelain showcase walls, sage-green draped tables), curated comfortQ
//       designer furniture gallery (charcoal monolith, pale oak platforms,
//       sculptural sofas & track lights), Leica, Bang & Olufsen, Fine Art.
//   8F (y = 29.5, ceil 32.42): Central 2,300 m² GREEN AGE (Osaka thinned-cedar
//       pegless timber 櫓 ceiling lattice strictly at localY = 2.55..2.88,
//       unfired plaster columns, reclaimed Hankyu pine-plank rest lounge with
//       circular recycled-fabric benches, LOEWE ReCraft emerald-tile workshop,
//       ADA LAB UMEDA illuminated aquascapes, Prada, Miu Miu, North Face,
//       SORA Patagonia, Cosme Kitchen, Community Park, GREEN AGE EDIT), North
//       Menswear / Travel / Golf, South Living & Bedding, walk-in East Kanmi
//       Koyori Japanese tea house, and SE 2026-04 walk-in Contemporary Art
//       Gallery (crisp white-cube space, ash wood floor, curated gold-leaf
//       canvases & viewing bench).
//
// Performance, Shader & Clearance Guardrails:
//   - ZERO extra resident shaders: exclusively reuses oscRetailPbr(), solid,
//     steel, glass, glow, plus ONE single shared OscSignAtlas (<= 2048x2048)
//     flushed per floor into 3 independent oscFloorVisibility-culled T.Groups.
//   - Every floor-level visual mesh (localY < 2.25) strictly inset >= 0.05 m
//     inside its registered layout collision block -> ZERO grid obstructions.
//   - Every overhead beam, portal lintel, sign & cedar 櫓 strictly >= 2.38 m.
//   - Perimeter walls strictly OUTSIDE hankyuUpperOutlineUV (inward = +0.20,
//     depth = 0.24). Ceiling ShapeGeometry cleanly cuts hankyuDepartingWells(y)
//     with slim non-overlapping well plenum liners (ceilY+0.004..nextFloorY-0.01).
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 16)
const orbGeo = new T.SphereGeometry(0.5, 12, 10)
const coneGeo = new T.ConeGeometry(0.5, 1, 12)

const ownedGeos: T.BufferGeometry[] = []
function trackGeo<G extends T.BufferGeometry>(geo: G): G {
  ownedGeos.push(geo)
  return geo
}

onResetArt(() => {
  for (const geo of ownedGeos) geo.dispose()
  ownedGeos.length = 0
})

// World-space footprint bounds for oscFloorVisibility
const HANKYU_X0 = Math.min(...hankyuUpperOutline.map((p) => p[0]))
const HANKYU_X1 = Math.max(...hankyuUpperOutline.map((p) => p[0]))
const HANKYU_Z0 = Math.min(...hankyuUpperOutline.map((p) => p[1]))
const HANKYU_Z1 = Math.max(...hankyuUpperOutline.map((p) => p[1]))

// ============================================================================
// 1. Ceiling ShapeGeometry Helper (Exact Winding-Safe Departing Well Cutouts)
// ============================================================================

function signedArea2D(pts: readonly [number, number][]): number {
  let a = 0
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i]
    const [x1, y1] = pts[(i + 1) % pts.length]
    a += x0 * y1 - x1 * y0
  }
  return a * 0.5
}

function makeCeilingGeoUV(outerUV: readonly Point[], holeBoxes: readonly LocalBox[]): T.ShapeGeometry {
  const outer2d: [number, number][] = outerUV.map(([u, v]) => [u, v])
  const outerSign = Math.sign(signedArea2D(outer2d)) || 1
  const shape = new T.Shape(outer2d.map(([u, v]) => new T.Vector2(u, v)))
  for (const b of holeBoxes) {
    const ring: [number, number][] = [
      [b.u0, b.v0],
      [b.u1, b.v0],
      [b.u1, b.v1],
      [b.u0, b.v1],
    ]
    if (Math.sign(signedArea2D(ring)) === outerSign) ring.reverse()
    shape.holes.push(new T.Path(ring.map(([u, v]) => new T.Vector2(u, v))))
  }
  return trackGeo(new T.ShapeGeometry(shape))
}

// ============================================================================
// 2. Bespoke 2D Signage & Curated Artwork Painters (Shared 1-Atlas Sheet)
// ============================================================================

function drawDucasseHeroSign(c: Ink, w: number, h: number) {
  // Matte dark charcoal plaster + luminous ice-blue stencil ALAIN DUCASSE logo + 3 menu panels (6f_hankyu_ducasse_salon_01.jpg)
  c.fillStyle = '#242528'
  c.fillRect(0, 0, w, h)
  const rng = random(60425)
  for (let i = 0; i < 160; i++) {
    c.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)'
    c.fillRect(rng() * w, rng() * h, 14 + rng() * 44, 10 + rng() * 26)
  }
  label(c, 'ALAIN', w * 0.5, h * 0.17, h * 0.15, '#9edef8', 700, 'center', w * 0.72)
  label(c, 'DUCASSE', w * 0.5, h * 0.33, h * 0.17, '#a8e4fc', 760, 'center', w * 0.78)
  label(c, 'SALON DES MANUFACTURES', w * 0.5, h * 0.5, h * 0.125, '#9bd8f2', 640, 'center', w * 0.88)
  label(c, 'PARIS', w * 0.5, h * 0.61, h * 0.08, '#95d2ec', 560, 'center', w * 0.4)
  // Recessed illuminated 3-card menu display niche along lower band
  c.fillStyle = '#141517'
  c.fillRect(w * 0.06, h * 0.7, w * 0.88, h * 0.25)
  const cardW = (w * 0.8) / 3
  for (let i = 0; i < 3; i++) {
    const cx = w * 0.09 + i * (cardW + w * 0.02)
    c.fillStyle = '#ede6d8'
    c.fillRect(cx, h * 0.73, cardW - 6, h * 0.19)
    c.fillStyle = '#6c6258'
    for (let r = 0; r < 5; r++) {
      c.fillRect(cx + 8, h * 0.76 + r * h * 0.028, (cardW - 24) * (0.65 + (r % 2) * 0.25), 2)
    }
  }
}

function drawDucasseMirrorColumn(c: Ink, w: number, h: number) {
  // Brushed dark-bronze mirrored French manifesto pillar (6f_hankyu_ducasse_boutique_04.jpg)
  const grad = c.createLinearGradient(0, 0, w, h)
  grad.addColorStop(0, '#c8c0b2')
  grad.addColorStop(0.45, '#a89f90')
  grad.addColorStop(0.75, '#7e7366')
  grad.addColorStop(1, '#584f44')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  // Antiqued bronze frame border
  c.strokeStyle = '#3b3024'
  c.lineWidth = Math.max(6, w * 0.045)
  c.strokeRect(4, 4, w - 8, h - 8)
  c.strokeStyle = '#b49664'
  c.lineWidth = 2
  c.strokeRect(10, 10, w - 20, h - 20)
  // Bold white Parisian manifesto lines
  const lines = [
    'NOUS',
    'TORRÉFIONS ET',
    'FABRIQUONS',
    'NOTRE',
    'CHOCOLAT,',
    'NOUS',
    "NE L'ACHETONS PAS.",
  ]
  lines.forEach((txt, idx) => {
    const sz = idx === 0 || idx === 5 ? h * 0.088 : idx === 6 ? h * 0.056 : h * 0.072
    label(c, txt, w * 0.5, h * (0.11 + idx * 0.082), sz, '#ffffff', 850, 'center', w * 0.84)
  })
  c.fillStyle = 'rgba(255,255,255,0.5)'
  c.fillRect(w * 0.14, h * 0.69, w * 0.72, 2)
  label(c, 'ALAIN DUCASSE', w * 0.5, h * 0.77, h * 0.054, '#fff8ec', 760, 'center', w * 0.8)
  label(c, 'CHOCOLAT · PARIS', w * 0.5, h * 0.84, h * 0.042, '#f0e2c8', 620, 'center', w * 0.8)
  label(c, "L'INGRÉDIENT, LE GESTE, LE GOÛT.", w * 0.5, h * 0.91, h * 0.032, '#e8dcc6', 540, 'center', w * 0.84)
}

function drawDucassePortalHeader(c: Ink, w: number, h: number) {
  // Mosaic-framed dark slate salon portal header (6f_hankyu_luxury_ducasse_facade_02.jpg)
  c.fillStyle = '#d4c8b4'
  c.fillRect(0, 0, w, h)
  // Fine mosaic grid edge
  c.strokeStyle = '#5c4e3e'
  c.lineWidth = 1.5
  for (let x = 0; x < w; x += 12) {
    c.beginPath()
    c.moveTo(x, 0)
    c.lineTo(x, h)
    c.stroke()
  }
  c.fillStyle = '#1e1f22'
  c.fillRect(w * 0.14, h * 0.08, w * 0.72, h * 0.84)
  label(c, 'ALAIN DUCASSE', w * 0.5, h * 0.3, h * 0.2, '#ffffff', 760, 'center', w * 0.64)
  label(c, 'SALON DES MANUFACTURES', w * 0.5, h * 0.58, h * 0.2, '#f4efe6', 700, 'center', w * 0.66)
  label(c, 'PARIS', w * 0.5, h * 0.8, h * 0.13, '#d6c6ac', 580, 'center', w * 0.36)
}

function drawMeissenSign(c: Ink, w: number, h: number) {
  // Classical cream & gold molded porcelain plaque (7f_hankyu_meissen_facade_02.jpg)
  c.fillStyle = '#ece3d2'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#c4a668'
  c.lineWidth = Math.max(3, h * 0.04)
  c.strokeRect(8, 8, w - 16, h - 16)
  c.strokeStyle = '#ffffff'
  c.lineWidth = 2
  c.strokeRect(14, 14, w - 28, h - 28)
  // Iconic crossed swords crest
  const cx = w * 0.16
  const cy = h * 0.5
  c.strokeStyle = '#254a84'
  c.lineWidth = Math.max(3, h * 0.045)
  c.beginPath()
  c.moveTo(cx - h * 0.18, cy + h * 0.22)
  c.lineTo(cx + h * 0.18, cy - h * 0.22)
  c.moveTo(cx + h * 0.18, cy + h * 0.22)
  c.lineTo(cx - h * 0.18, cy - h * 0.22)
  c.stroke()
  label(c, 'MEISSEN CAFÉ', w * 0.56, h * 0.42, h * 0.36, '#5c4b32', 740, 'center', w * 0.68)
  label(c, 'マイセン カフェ · MANUFAKTUR SEIT 1710', w * 0.56, h * 0.76, h * 0.18, '#8a7658', 580, 'center', w * 0.68)
}

function drawComfortQVertical(c: Ink, w: number, h: number) {
  // Matte dark charcoal monolith with vertical white 'comfortQ' logo & digital lookbook (7f_hankyu_comfortq_02.jpg)
  c.fillStyle = '#2f343a'
  c.fillRect(0, 0, w, h)
  // Vertical rotated crisp white 'comfortQ' along left half
  c.save()
  c.translate(w * 0.32, h * 0.34)
  c.rotate(halfPi)
  label(c, 'comfortQ', 0, 0, w * 0.32, '#ffffff', 420, 'center', h * 0.58)
  c.restore()
  // Illuminated recessed furniture lookbook display screen on right side
  const sx = w * 0.52
  const sy = h * 0.36
  const sw = w * 0.38
  const sh = h * 0.48
  c.fillStyle = '#181b1e'
  c.fillRect(sx - 4, sy - 4, sw + 8, sh + 8)
  c.fillStyle = '#c8dff4'
  c.fillRect(sx, sy, sw, sh * 0.52)
  c.fillStyle = '#ddebf8'
  c.fillRect(sx, sy + sh * 0.54, sw, sh * 0.46)
  // Minimal Scandinavian sofa line-art inside display screen
  c.strokeStyle = '#364656'
  c.lineWidth = 2.5
  c.strokeRect(sx + sw * 0.16, sy + sh * 0.18, sw * 0.68, sh * 0.18)
  label(c, '&Tradition', sx + sw * 0.5, sy + sh * 0.72, w * 0.085, '#2b3440', 640, 'center', sw * 0.86)
  label(c, 'コンフォートQ', w * 0.5, h * 0.92, w * 0.12, '#d8dee6', 600, 'center', w * 0.84)
}

function drawLoeweEmeraldTileSign(c: Ink, w: number, h: number) {
  // Glossy handmade dark-emerald vertical ceramic tiles + luminous white LOEWE wordmark (8f_green_age_loewe_06.jpg)
  const rng = random(80601)
  const cols = 34
  const rows = 4
  const cw = w / cols
  const ch = h / rows
  const greens = ['#1d5e3b', '#246c44', '#174f31', '#2a754c', '#1a5736']
  c.fillStyle = '#102e1d'
  c.fillRect(0, 0, w, h)
  for (let gx = 0; gx < cols; gx++) {
    for (let gy = 0; gy < rows; gy++) {
      c.fillStyle = greens[Math.floor(rng() * greens.length)]
      c.fillRect(gx * cw + 1, gy * ch + 1, cw - 2, ch - 2)
      c.fillStyle = 'rgba(255,255,255,0.12)'
      c.fillRect(gx * cw + 2, gy * ch + 2, cw * 0.28, ch - 4)
    }
  }
  c.save()
  c.shadowColor = 'rgba(220, 255, 236, 0.85)'
  c.shadowBlur = 14
  label(c, 'L O E W E', w * 0.5, h * 0.44, h * 0.46, '#ffffff', 760, 'center', w * 0.72)
  c.restore()
  label(c, 'R e C r a f t  ·  C R A F T  W O R K S H O P', w * 0.5, h * 0.82, h * 0.16, '#dff5e8', 620, 'center', w * 0.78)
}

function drawGreenAgeScreen(c: Ink, w: number, h: number) {
  // Soft sunlit botanical sky & pampas grass screen with hexagonal GREEN AGE mark (8f_green_age_space_04.jpg)
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#58b8e2')
  g.addColorStop(0.55, '#9ed4d8')
  g.addColorStop(1, '#7ea074')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  // Soft waving botanical reeds
  const rng = random(8804)
  c.strokeStyle = 'rgba(74, 98, 66, 0.42)'
  for (let i = 0; i < 42; i++) {
    const bx = rng() * w
    c.lineWidth = 1.5 + rng() * 2.5
    c.beginPath()
    c.moveTo(bx, h)
    c.quadraticCurveTo(bx + (rng() - 0.5) * 80, h * 0.45, bx + (rng() - 0.3) * 110, h * (0.1 + rng() * 0.35))
    c.stroke()
  }
  // Hexagonal GREEN AGE geometric emblem
  const cx = w * 0.5
  const cy = h * 0.34
  const r = h * 0.16
  c.strokeStyle = '#ffffff'
  c.lineWidth = Math.max(4, h * 0.025)
  c.beginPath()
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * pi * 2 - halfPi
    const px = cx + Math.cos(a) * r
    const py = cy + Math.sin(a) * r
    if (k === 0) c.moveTo(px, py)
    else c.lineTo(px, py)
  }
  c.closePath()
  c.stroke()
  c.beginPath()
  c.moveTo(cx - r * 0.42, cy + r * 0.25)
  c.lineTo(cx, cy - r * 0.45)
  c.lineTo(cx + r * 0.42, cy + r * 0.25)
  c.stroke()
  label(c, 'GREEN AGE', w * 0.5, h * 0.66, h * 0.2, '#ffffff', 820, 'center', w * 0.72)
  label(c, 'GOOD FOR US, GOOD FOR THE EARTH', w * 0.5, h * 0.84, h * 0.085, '#effbf6', 640, 'center', w * 0.78)
}

function drawKanmiKoyoriLogo(c: Ink, w: number, h: number) {
  // Warm cream canvas screen with geometric black K-lattice emblem & かんみこより (8f_hankyu_kanmikoyori_facade_06.jpg)
  c.fillStyle = '#f6eedc'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#d4c6ac'
  c.lineWidth = 4
  c.strokeRect(8, 8, w - 16, h - 16)
  // Signature square rounded-corner geometric 'K' shoji emblem
  const s = Math.min(w, h) * 0.34
  const x0 = (w - s) * 0.5
  const y0 = h * 0.2
  c.strokeStyle = '#1e1b18'
  c.lineWidth = Math.max(4, s * 0.045)
  c.strokeRect(x0, y0, s, s)
  c.beginPath()
  c.moveTo(x0 + s * 0.34, y0)
  c.lineTo(x0 + s * 0.34, y0 + s)
  c.moveTo(x0 + s * 0.34, y0 + s * 0.52)
  c.lineTo(x0 + s * 0.88, y0 + s * 0.14)
  c.moveTo(x0 + s * 0.34, y0 + s * 0.52)
  c.lineTo(x0 + s * 0.9, y0 + s * 0.86)
  c.moveTo(x0 + s * 0.34, y0 + s * 0.52)
  c.lineTo(x0 + s, y0 + s * 0.52)
  c.stroke()
  label(c, 'かんみこより', w * 0.5, h * 0.71, h * 0.105, '#241e18', 700, 'center', w * 0.78)
  label(c, 'KANMI KOYORI · WAGASHI TEA HOUSE', w * 0.5, h * 0.84, h * 0.048, '#7a6854', 560, 'center', w * 0.82)
}

function drawArtCanvasEast(c: Ink, w: number, h: number) {
  // Luminous gold-leaf Nihonga sakura painting inspired by 8f_hankyu_art_gallery_07.jpg
  const grad = c.createLinearGradient(0, 0, w, h)
  grad.addColorStop(0, '#d8b75c')
  grad.addColorStop(0.5, '#cfa94c')
  grad.addColorStop(1, '#c49d44')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  // Subtle gold-leaf foil seam grid
  c.strokeStyle = 'rgba(136, 102, 34, 0.22)'
  c.lineWidth = 1.5
  for (let i = 1; i < 4; i++) {
    c.beginPath()
    c.moveTo((w * i) / 4, 0)
    c.lineTo((w * i) / 4, h)
    c.stroke()
  }
  // Sculptural dark-ink sakura tree trunks & branches
  c.strokeStyle = '#383020'
  c.lineCap = 'round'
  c.lineWidth = h * 0.085
  c.beginPath()
  c.moveTo(w * 0.08, h * 0.78)
  c.quadraticCurveTo(w * 0.14, h * 0.52, w * 0.24, h * 0.62)
  c.moveTo(w * 0.86, h * 0.42)
  c.quadraticCurveTo(w * 0.82, h * 0.2, w * 0.94, h * 0.1)
  c.stroke()
  c.lineWidth = h * 0.024
  c.beginPath()
  c.moveTo(w * 0.16, h * 0.58)
  c.quadraticCurveTo(w * 0.45, h * 0.36, w * 0.78, h * 0.08)
  c.moveTo(w * 0.44, h * 0.44)
  c.quadraticCurveTo(w * 0.62, h * 0.56, w * 0.92, h * 0.68)
  c.stroke()
  // Soft mint-celadon cloud washes & white cherry-blossom clusters
  const rng = random(20260408)
  for (let i = 0; i < 240; i++) {
    const t = rng()
    const bx = w * (0.06 + t * 0.88) + (rng() - 0.5) * w * 0.16
    const by = h * (0.68 - t * 0.48) + (rng() - 0.5) * h * 0.38
    const r = 4 + rng() * 11
    c.fillStyle = i % 3 === 0 ? 'rgba(182, 232, 214, 0.76)' : 'rgba(255, 254, 248, 0.9)'
    c.beginPath()
    c.arc(bx, by, r, 0, pi * 2)
    c.fill()
  }
}

function drawArtCanvasNorth(c: Ink, w: number, h: number) {
  // Companion gold-leaf botanical reeds & moon canvas (left wall of 8f_hankyu_art_gallery_07.jpg)
  c.fillStyle = '#d4b456'
  c.fillRect(0, 0, w, h)
  // Pale silver-white full moon disc
  c.fillStyle = '#fbfaf4'
  c.beginPath()
  c.arc(w * 0.28, h * 0.3, h * 0.16, 0, pi * 2)
  c.fill()
  // Graceful dark-olive & ink marsh grasses along lower canvas
  const rng = random(20260409)
  for (let i = 0; i < 54; i++) {
    const gx = w * (0.08 + rng() * 0.84)
    c.strokeStyle = i % 2 === 0 ? '#3e4228' : '#5e6238'
    c.lineWidth = 2 + rng() * 2.5
    c.beginPath()
    c.moveTo(gx, h)
    c.quadraticCurveTo(gx + (rng() - 0.5) * 60, h * 0.65, gx + (rng() - 0.5) * 110, h * (0.38 + rng() * 0.36))
    c.stroke()
  }
  for (let i = 0; i < 28; i++) {
    c.fillStyle = '#fffef8'
    c.beginPath()
    c.arc(w * (0.14 + rng() * 0.72), h * (0.62 + rng() * 0.24), 4 + rng() * 5, 0, pi * 2)
    c.fill()
  }
}

function drawArtCanvasSouth(c: Ink, w: number, h: number) {
  // Contemporary architectural indigo, raw-linen & ochre geometric composition
  c.fillStyle = '#f2ede4'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#243c5c'
  c.fillRect(w * 0.1, h * 0.14, w * 0.36, h * 0.72)
  c.fillStyle = '#c88c42'
  c.beginPath()
  c.arc(w * 0.64, h * 0.5, h * 0.34, 0, pi * 2)
  c.fill()
  c.strokeStyle = '#1e2024'
  c.lineWidth = Math.max(4, h * 0.025)
  c.beginPath()
  c.moveTo(w * 0.22, h * 0.76)
  c.lineTo(w * 0.82, h * 0.24)
  c.stroke()
}

function drawHankyuEscBlade(c: Ink, w: number, h: number, floorCode: string, jp: string, en: string, dir: 'up' | 'down') {
  c.fillStyle = '#2b242c'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#c8ae78'
  c.fillRect(0, 0, w, Math.max(3, Math.round(h * 0.08)))
  const bw = Math.round(h * 0.96)
  c.fillStyle = '#4a325c'
  c.fillRect(Math.round(h * 0.1), Math.round(h * 0.16), bw, Math.round(h * 0.68))
  label(c, floorCode, h * 0.1 + bw * 0.5, h * 0.52, h * 0.42, '#f6e8c8', 820, 'center', bw * 0.84)
  const tx = h * 0.24 + bw
  const maxW = w - tx - h * 0.92
  label(c, jp, tx, h * 0.38, h * 0.27, '#ffffff', 720, 'left', maxW)
  label(c, en, tx, h * 0.74, h * 0.18, '#e2d5c0', 540, 'left', maxW)
  drawArrow(c, w - h * 0.46, h * 0.52, h * 0.44, dir === 'up' ? 'upRight' : 'downRight', '#f2d694')
}

function drawHankyuDirectory(
  c: Ink,
  w: number,
  h: number,
  floorCode: string,
  jpTitle: string,
  enTitle: string,
  items: readonly string[],
) {
  c.fillStyle = '#f5f0e6'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#4a325c'
  c.fillRect(0, 0, w, h * 0.22)
  c.fillStyle = '#cfa866'
  c.fillRect(0, h * 0.22, w, Math.max(4, Math.round(h * 0.02)))
  label(c, 'HANKYU UMEDA MAIN STORE', w * 0.5, h * 0.068, h * 0.04, '#edd8a8', 740, 'center', w * 0.88)
  label(c, `${floorCode}  ${jpTitle}`, w * 0.5, h * 0.138, h * 0.052, '#ffffff', 800, 'center', w * 0.9)
  label(c, enTitle, w * 0.5, h * 0.19, h * 0.026, '#e0d6ec', 540, 'center', w * 0.9)
  const startY = h * 0.3
  const stepY = (h * 0.64) / Math.max(1, items.length)
  items.forEach((line, idx) => {
    const ly = startY + idx * stepY
    c.fillStyle = '#4a325c'
    c.fillRect(w * 0.06, ly - h * 0.011, w * 0.022, h * 0.022)
    label(c, line, w * 0.11, ly, h * 0.036, '#231e24', 640, 'left', w * 0.84)
    if (idx < items.length - 1) {
      c.fillStyle = '#ddd4c4'
      c.fillRect(w * 0.06, ly + stepY * 0.5, w * 0.88, 1.5)
    }
  })
}

const FLOOR_DIR_CONTENT: Readonly<
  Record<HankyuMidHighFloorY, { readonly code: string; readonly jp: string; readonly en: string; readonly items: readonly string[] }>
> = {
  22: {
    code: '6F',
    jp: 'HANKYU LUXURY',
    en: 'INTERNATIONAL BOUTIQUES · JEWELRY · WATCH GALLERY',
    items: [
      'エルメス・ロレックス（南東ウィング）',
      'ウォッチギャラリー（オメガ・IWC・ブレゲ・グランドセイコー）',
      'シャネル・ルイ・ヴィトン・ディオール・ボッテガ・ゴヤール',
      'ジュエリーギャラリー（ミキモト・ブシュロン・ショーメ・カルティエ）',
      '6F コンシェルジュカウンター・ファッション＆ウォッチラウンジ',
      'アラン・デュカス・サロン・デ・マニュファクチュール・パリ（北西）',
    ],
  },
  26: {
    code: '7F',
    jp: '婦人服プレミアム・リビング',
    en: 'PREMIUM LADIES · TABLEWARE · comfortQ · MEISSEN CAFÉ',
    items: [
      'コンフォートQ（厳選デザイン家具・インテリア・バング＆オルフセン）',
      '特選食器（バカラ・マイセン・ロイヤルコペンハーゲン・ウェッジウッド）',
      'マイセン カフェ・美術画廊・メガネサロン（東・南東）',
      'キッチン＆ダイニング（ル・クルーゼ・バルミューダ・有田焼）',
      '婦人服プレミアム・メゾン・ド・ランジェリー（北・北西）',
      'ライカ 阪急うめだ店・古美術ギャラリー（御堂筋側）',
    ],
  },
  29.5: {
    code: '8F',
    jp: 'GREEN AGE・アート・紳士',
    en: 'GREEN AGE · CONTEMPORARY ART GALLERY · KANMI KOYORI',
    items: [
      'GREEN AGE（木構櫓・コミュニティパーク・GREEN AGE EDIT）',
      'ロエベ リクラフト・プラダ・ミュウミュウ・ADA LAB UMEDA',
      'ザ・ノース・フェイス・ソラ・パタゴニア・コスメキッチン',
      'コンテンポラリーアートギャラリー（南東常設展）',
      'かんみこより 和風茶寮（東側）・特選寝具＆タオル（南）',
      '紳士服洋品・トラベル・ゴルフウェア（北側）',
    ],
  },
}

const ESC_BLADE_SPECS: readonly {
  readonly id: string
  readonly floorCode: string
  readonly jp: string
  readonly en: string
  readonly dir: 'up' | 'down'
}[] = [
  { id: 'esc-down-5f', floorCode: '5F', jp: 'HANKYU LUXURY・ブルガリ カフェ', en: 'HANKYU LUXURY · Jewelry & Bvlgari Cafe', dir: 'down' },
  { id: 'esc-up-7f', floorCode: '7F', jp: 'コンフォートQ・特選食器・マイセン', en: 'comfortQ · Tableware · Meissen Cafe', dir: 'up' },
  { id: 'esc-down-6f', floorCode: '6F', jp: 'HANKYU LUXURY・エルメス・時計', en: 'HANKYU LUXURY · Hermes · Watch Gallery', dir: 'down' },
  { id: 'esc-up-8f', floorCode: '8F', jp: 'GREEN AGE・アートギャラリー・紳士', en: 'GREEN AGE · Art Gallery · Kanmi Koyori', dir: 'up' },
  { id: 'esc-down-7f', floorCode: '7F', jp: 'コンフォートQ・リビング・婦人服', en: 'comfortQ · Living · Premium Ladies', dir: 'down' },
  { id: 'esc-up-9f', floorCode: '9F', jp: '祝祭広場・催場・丸福珈琲店', en: 'Festival Plaza · Event Hall · Cafes', dir: 'up' },
]

// ============================================================================
// 3. Floor Shell: Perimeter Walls (OUTSIDE outline), Cut Ceiling, Plenum Liners,
//    Floor Inlays, Structural Columns & Floor-Specific Ceiling Architecture
// ============================================================================

function buildFloorShell(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  y: HankyuMidHighFloorY,
) {
  const { localCeilY, topY } = HANKYU_MIDHIGH_CEIL_BY_Y[y]
  const departing = hankyuDepartingWells(y)
  const allWells = hankyuWellsOnFloor(y)

  // 1) Perimeter walls strictly OUTSIDE hankyuUpperOutlineUV (inward = +0.20, depth = 0.24)
  wallRuns(hankyuUpperOutlineUV as Point[], (cx, cz, yaw, len, edgeIdx) => {
    const place = (
      along: number,
      yMid: number,
      inward: number,
      W: number,
      H: number,
      D: number,
      ink: number,
      mat: T.Material,
      target = main,
    ) => {
      const [u, v] = localPoint(cx, cz, yaw, along, inward)
      target.block(u, yMid, v, W, H, D, ink, mat, yaw)
    }

    // Trim reflex corner V12 (edge 12 south end) by 0.08 m so it stays strictly outside polygon
    const trimAlong = edgeIdx === 12 ? 0.04 : 0
    const effLen = edgeIdx === 12 ? len - 0.08 : len
    const wallMat =
      y === HANKYU_6F_Y ? pbr.champagneLimestone : y === HANKYU_7F_Y ? pbr.travertine : pbr.matteWhiteCeiling
    const wallInk = y === HANKYU_6F_Y ? 0xf6f0e4 : y === HANKYU_7F_Y ? 0xf5f0e6 : 0xf0ece2
    const baseMat = y === HANKYU_8F_Y ? pbr.warmOak : pbr.darkCharcoalFrame
    const baseInk = y === HANKYU_8F_Y ? 0x9c7c56 : 0x2e2a26

    // Disjoint vertical tiers (0 coplanar faces!)
    place(trimAlong, 0.075, 0.20, effLen, 0.14, 0.24, baseInk, baseMat)
    const midH = Math.max(0.4, localCeilY - 0.3)
    place(trimAlong, 0.152 + midH * 0.5, 0.21, effLen, midH, 0.24, wallInk, wallMat)
    place(trimAlong, localCeilY - 0.07, 0.20, effLen, 0.13, 0.24, 0xf2ede4, pbr.matteWhiteCeiling)
    // Indirect warm cove light strictly overhead
    if (effLen > 1.2) {
      place(trimAlong, localCeilY - 0.165, 0.06, effLen - 0.4, 0.028, 0.032, 0xffe8be, glow, detail)
    }
  })

  // 2) Seamless Ceiling ShapeGeometry cleanly cut around departing escalator wells + inner lift shaft
  const cutBoxes: LocalBox[] = [
    ...departing.map((w) => ({
      u0: w.u0 - 0.08,
      u1: w.u1 + 0.08,
      v0: w.v0 - 0.08,
      v1: w.v1 + 0.08,
    })),
    {
      u0: HANKYU_LIFT_SHAFT_UV.u0 + 0.2,
      u1: HANKYU_LIFT_SHAFT_UV.u1 - 0.2,
      v0: HANKYU_LIFT_SHAFT_UV.v0 + 0.2,
      v1: HANKYU_LIFT_SHAFT_UV.v1 - 0.2,
    },
  ]
  const ceilGeo = makeCeilingGeoUV(hankyuUpperOutlineUV, cutBoxes)
  const ceilTint = y === HANKYU_6F_Y ? 0xf6f1e8 : y === HANKYU_7F_Y ? 0xf8f5ee : 0xf4f1ea
  main.block(0, localCeilY, 0, 1, 1, 1, ceilTint, pbr.matteWhiteCeiling, 0, halfPi, 0, ceilGeo)

  // 3) Slim Non-Overlapping Well Plenum Liners (localCeilY + 0.004 .. nextFloorY - y - 0.01)
  const linerLo = localCeilY + 0.004
  const linerHi = topY - y - 0.01
  const linerH = Math.max(0.1, linerHi - linerLo)
  const linerMidY = (linerLo + linerHi) * 0.5
  const linerT = 0.08

  for (const w of departing) {
    const cu0 = w.u0 - 0.08
    const cu1 = w.u1 + 0.08
    const cv0 = w.v0 - 0.08
    const cv1 = w.v1 + 0.08
    const uMid = (cu0 + cu1) * 0.5
    const vMid = (cv0 + cv1) * 0.5
    const uSpan = cu1 - cu0
    const vSpan = cv1 - cv0
    const linerMat = y === HANKYU_8F_Y ? pbr.warmOak : pbr.champagneLimestone
    const linerInk = y === HANKYU_8F_Y ? 0xead6b6 : 0xf2ebe0

    // West & East full-length sides strictly OUTSIDE [cu0, cu1]
    main.block(cu0 - linerT * 0.5, linerMidY, vMid, linerT, linerH, vSpan + linerT * 2, linerInk, linerMat)
    main.block(cu1 + linerT * 0.5, linerMidY, vMid, linerT, linerH, vSpan + linerT * 2, linerInk, linerMat)
    // North & South inner spans strictly BETWEEN west & east liners (zero corner overlap!)
    main.block(uMid, linerMidY, cv0 - linerT * 0.5, uSpan - 0.004, linerH, linerT, linerInk, linerMat)
    main.block(uMid, linerMidY, cv1 + linerT * 0.5, uSpan - 0.004, linerH, linerT, linerInk, linerMat)

    // Slim brushed-bronze ceiling reveal collar strictly outside well cutout at localCeilY - 0.025
    const trimY = localCeilY - 0.025
    const trimT = 0.07
    detail.block(cu0 - trimT * 0.5, trimY, vMid, trimT, 0.04, vSpan + trimT * 2, 0xffffff, pbr.brushedBronze)
    detail.block(cu1 + trimT * 0.5, trimY, vMid, trimT, 0.04, vSpan + trimT * 2, 0xffffff, pbr.brushedBronze)
    detail.block(uMid, trimY, cv0 - trimT * 0.5, uSpan - 0.004, 0.04, trimT, 0xffffff, pbr.brushedBronze)
    detail.block(uMid, trimY, cv1 + trimT * 0.5, uSpan - 0.004, 0.04, trimT, 0xffffff, pbr.brushedBronze)
  }

  // 4) Zone Floor Inlays (strictly at localY = 0.010, thickness 0.006 -> zero z-fighting with slab!)
  if (y === HANKYU_6F_Y) {
    // Alain Ducasse herringbone warm walnut salon floor
    main.block(-53.5, 0.01, 48.3, 12.0, 0.006, 9.2, 0xd8b88e, pbr.walnut)
    // Hermès & Rolex SE grand honed limestone court inlay
    main.block(15.6, 0.01, 118.0, 10.6, 0.006, 26.0, 0xf2e9dc, pbr.champagneLimestone)
    // Fashion Lounge & Watch Lounge warm travertine carpet bands
    main.block(-12.2, 0.01, 88.2, 7.6, 0.006, 4.4, 0xe8dfd0, pbr.travertine)
    main.block(-9.5, 0.01, 103.6, 6.2, 0.006, 3.0, 0xe8dfd0, pbr.travertine)
  } else if (y === HANKYU_7F_Y) {
    // Meissen Café refined European taupe carpet inlay
    main.block(22.0, 0.01, 100.0, 18.4, 0.006, 6.0, 0xcabfb2, solid)
    // comfortQ charcoal designer showcase rug framed by pale oak display border (7f_hankyu_comfortq_02.jpg)
    main.block(-2.6, 0.008, 111.2, 23.6, 0.005, 13.0, 0xf0e0c4, pbr.warmOak)
    main.block(-2.6, 0.014, 111.2, 21.6, 0.005, 11.2, 0x4c4844, solid)
  } else {
    // 8F GREEN AGE unfired shikkui stone-plaster floor bands (split around Concourse escalators)
    main.block(-22.2, 0.01, 64.0, 23.2, 0.006, 56.0, 0xece7dc, pbr.travertine)
    main.block(-1.2, 0.01, 60.0, 3.6, 0.006, 64.0, 0xece7dc, pbr.travertine)
    // Kanmi Koyori dark slate-tatami Japanese tea-house floor
    main.block(23.0, 0.01, 99.8, 17.0, 0.006, 5.8, 0x363434, solid)
    // 2026-04 Contemporary Art Gallery pale ash wood-plank gallery floor (8f_hankyu_art_gallery_07.jpg)
    main.block(28.6, 0.01, 122.2, 13.0, 0.006, 20.4, 0xf0dec4, pbr.warmOak)
  }

  // 5) Floor-Specific Ceiling Articulation, Lighting & 8F GREEN AGE Cedar 櫓 Lattice
  if (y === HANKYU_6F_Y) {
    // Teruhiro Yanagihara architectural ceiling coffers & thin warm linear LED coves (localY = 3.30..3.38)
    for (const [u0, u1, vc] of [
      [-38.0, -14.0, 60.8],
      [-36.0, 4.0, 94.2],
      [9.5, 33.0, 104.0],
    ] as const) {
      const len = u1 - u0
      const um = (u0 + u1) * 0.5
      main.block(um, localCeilY - 0.06, vc, len, 0.08, 0.9, 0xf4eee4, pbr.champagneLimestone)
      detail.block(um, localCeilY - 0.112, vc, len - 0.4, 0.022, 0.06, 0xffeacc, glow)
    }
    // Crisp brushed-bronze micro-downlights across 6F
    for (let u = -60; u <= 38; u += 6.0) {
      for (let v = 4; v <= 142; v += 6.0) {
        if (!inHankyuUpperOutlineUV(u, v) || inAnyLocalBox(allWells, u, v, 1.4)) continue
        detail.block(u, localCeilY - 0.03, v, 0.2, 0.025, 0.2, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
        detail.block(u, localCeilY - 0.052, v, 0.13, 0.016, 0.13, 0xfff0d4, glow, 0, 0, 0, cylGeo)
      }
    }
  } else if (y === HANKYU_7F_Y) {
    // Warm recessed LED downlights across 7F
    for (let u = -60; u <= 38; u += 6.4) {
      for (let v = 4; v <= 142; v += 6.4) {
        if (!inHankyuUpperOutlineUV(u, v) || inAnyLocalBox(allWells, u, v, 1.4)) continue
        detail.block(u, localCeilY - 0.026, v, 0.2, 0.022, 0.2, 0xffffff, pbr.brushedAluminum, 0, 0, 0, cylGeo)
        detail.block(u, localCeilY - 0.046, v, 0.13, 0.014, 0.13, 0xfff2d8, glow, 0, 0, 0, cylGeo)
      }
    }
    // Meissen Café classical recessed golden ceiling light trough (7f_hankyu_meissen_interior_03.jpg)
    main.block(22.0, localCeilY - 0.04, 99.6, 15.6, 0.06, 2.2, 0xf2e8d6, pbr.matteWhiteCeiling)
    detail.block(22.0, localCeilY - 0.08, 99.6, 14.8, 0.02, 0.06, 0xffe6b4, glow)
    // comfortQ white suspended architectural track-light grid & conical dining pendants (strictly >= 2.38 m!)
    for (const tv of [106.8, 111.8, 116.2]) {
      main.block(-2.6, 2.68, tv, 21.0, 0.055, 0.07, 0xf6f4ee, pbr.matteWhiteCeiling)
      for (let tu = -12; tu <= 6; tu += 3.0) {
        detail.block(tu, 2.61, tv, 0.08, 0.1, 0.08, 0xf6f4ee, pbr.brushedAluminum, 0, 0, 0, cylGeo)
      }
    }
    // 3 matte-black sculptural conical pendants above comfortQ dining table (bottom at 2.40 m >= 2.38 m!)
    for (const du of [-2.0, -1.4, -0.8]) {
      detail.block(du, 2.74, 111.8, 0.018, 0.32, 0.018, 0x1e2024, pbr.darkCharcoalFrame)
      detail.block(du, 2.50, 111.8, 0.28, 0.18, 0.28, 0x222428, pbr.darkCharcoalFrame, 0, 0, 0, coneGeo)
      detail.block(du, 2.40, 111.8, 0.12, 0.02, 0.12, 0xffe6b4, glow, 0, 0, 0, cylGeo)
    }
  } else {
    // 8F HERO: Osaka Thinned-Cedar Pegless Timber 櫓 (Yagura) Ceiling Lattice strictly at localY = 2.55..2.88!
    // Spans central 2,300 m² GREEN AGE (u in [-44, 0], v in [36, 92]), strictly testing endpoints & midpoints
    // so NO beam ever overhangs an escalator well or perimeter wall!
    const cedarTint = 0xecd8b6
    const cedarDropTint = 0xe4cca4
    const clearYaguraPt = (pu: number, pv: number) =>
      inHankyuUpperOutlineUV(pu, pv) && !inAnyLocalBox(allWells, pu, pv, 0.75)

    // Longitudinal cedar beams along V (4.0 m bays, localY = 2.74..2.86)
    for (let u = -42; u <= -2; u += 4.0) {
      for (let v = 36; v <= 88; v += 4.0) {
        const vm = v + 2.0
        if (!clearYaguraPt(u, v) || !clearYaguraPt(u, vm) || !clearYaguraPt(u, v + 4.0)) continue
        main.block(u, 2.8, vm, 0.11, 0.12, 3.94, cedarTint, pbr.warmOak)
      }
    }
    // Transverse notched cedar cross-beams along U (4.0 m bays, localY = 2.63..2.75)
    for (let v = 36; v <= 92; v += 4.0) {
      for (let u = -42; u <= -6; u += 4.0) {
        const um = u + 2.0
        if (!clearYaguraPt(u, v) || !clearYaguraPt(um, v) || !clearYaguraPt(u + 4.0, v)) continue
        main.block(um, 2.69, v, 3.94, 0.12, 0.11, cedarTint, pbr.warmOak)
      }
    }
    // Traditional pegless mortise-and-tenon cedar drop-joints at grid nodes (localY = 2.55..2.75 -> strictly >= 2.55!)
    for (let u = -42; u <= -2; u += 4.0) {
      for (let v = 36; v <= 92; v += 4.0) {
        if (!clearYaguraPt(u, v)) continue
        detail.block(u, 2.65, v, 0.15, 0.2, 0.15, cedarDropTint, pbr.warmOak)
      }
    }

    // Recessed twin-spot matte-black downlights across 8F (8f_green_age_official_01.webp & 02.webp)
    for (let u = -58; u <= 34; u += 6.4) {
      for (let v = 6; v <= 140; v += 6.4) {
        if (!inHankyuUpperOutlineUV(u, v) || inAnyLocalBox(allWells, u, v, 1.4)) continue
        // Skip Art Gallery interior (gets dedicated museum perimeter cove + white track lights below)
        if (u >= 21.5 && u <= 36.5 && v >= 110.5 && v <= 134.0) continue
        detail.block(u, localCeilY - 0.025, v, 0.34, 0.026, 0.16, 0x1e2022, pbr.darkCharcoalFrame)
        detail.block(u - 0.08, localCeilY - 0.044, v, 0.09, 0.014, 0.09, 0xfff2d8, glow, 0, 0, 0, cylGeo)
        detail.block(u + 0.08, localCeilY - 0.044, v, 0.09, 0.014, 0.09, 0xfff2d8, glow, 0, 0, 0, cylGeo)
      }
    }

    // Kanmi Koyori warm shoji box hanging lanterns (strictly localY = 2.48..2.72 >= 2.38 m!)
    for (const lu of [17.4, 21.0, 24.6, 28.2]) {
      detail.block(lu, 2.81, 99.6, 0.02, 0.2, 0.02, 0x3b2c20, pbr.walnut)
      detail.block(lu, 2.6, 99.6, 0.36, 0.24, 0.36, 0xffe4b4, glow)
      detail.block(lu, 2.72, 99.6, 0.39, 0.025, 0.39, 0x5c3e2b, pbr.walnut)
      detail.block(lu, 2.48, 99.6, 0.39, 0.025, 0.39, 0x5c3e2b, pbr.walnut)
    }

    // Contemporary Art Gallery crisp white-cube perimeter LED light frame & white track spots (8f_hankyu_art_gallery_07.jpg)
    const agY = localCeilY - 0.04
    const agU0 = 23.2
    const agU1 = 34.4
    const agV0 = 113.0
    const agV1 = 131.4
    detail.block((agU0 + agU1) * 0.5, agY, agV0, agU1 - agU0, 0.03, 0.08, 0xffffff, glow)
    detail.block((agU0 + agU1) * 0.5, agY, agV1, agU1 - agU0, 0.03, 0.08, 0xffffff, glow)
    detail.block(agU0, agY, (agV0 + agV1) * 0.5, 0.08, 0.03, agV1 - agV0 - 0.16, 0xffffff, glow)
    detail.block(agU1, agY, (agV0 + agV1) * 0.5, 0.08, 0.03, agV1 - agV0 - 0.16, 0xffffff, glow)
    // White museum wall-wash track spotlights along East, North & South walls
    for (let v = 115.0; v <= 129.0; v += 2.8) {
      detail.block(34.2, 2.78, v, 0.08, 0.12, 0.08, 0xf8f8f6, pbr.matteWhiteCeiling, 0, 0, 0, cylGeo)
    }
    for (let u = 24.5; u <= 33.5; u += 3.0) {
      detail.block(u, 2.78, 113.2, 0.08, 0.12, 0.08, 0xf8f8f6, pbr.matteWhiteCeiling, 0, 0, 0, cylGeo)
      detail.block(u, 2.78, 131.2, 0.08, 0.12, 0.08, 0xf8f8f6, pbr.matteWhiteCeiling, 0, 0, 0, cylGeo)
    }
  }
}

// ============================================================================
// 4. Structural Columns (Inset >= 0.05 m), Directory Monolith & Escalator Blades
// ============================================================================

function buildColumnsAndWayfinding(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  y: HankyuMidHighFloorY,
) {
  const { localCeilY } = HANKYU_MIDHIGH_CEIL_BY_Y[y]
  const plinthW = HANKYU_MIDHIGH_COL_SIZE - 0.1 // 0.78 m -> inset 0.05 m per side!
  const shaftW = HANKYU_MIDHIGH_COL_SIZE - 0.14 // 0.74 m -> inset 0.07 m per side!
  const shaftH = localCeilY - 0.24

  const colMat =
    y === HANKYU_6F_Y ? pbr.champagneLimestone : y === HANKYU_7F_Y ? pbr.travertine : pbr.matteWhiteCeiling
  const colTint = y === HANKYU_6F_Y ? 0xf6efe2 : y === HANKYU_7F_Y ? 0xf5f0e6 : 0xf0ece2

  for (const [cu, cv] of HANKYU_MID_COLUMNS_UV) {
    // Disjoint plinth [0.005..0.145], main shaft [0.15..localCeilY-0.09], capital [localCeilY-0.085..localCeilY-0.02]
    main.block(cu, 0.075, cv, plinthW, 0.14, plinthW, y === HANKYU_8F_Y ? 0x625a50 : 0x2a2724, pbr.darkCharcoalFrame)
    main.block(cu, 0.15 + shaftH * 0.5, cv, shaftW, shaftH, shaftW, colTint, colMat)
    detail.block(
      cu,
      localCeilY - 0.052,
      cv,
      plinthW,
      0.06,
      plinthW,
      y === HANKYU_8F_Y ? 0xe6cda6 : 0xffffff,
      y === HANKYU_8F_Y ? pbr.warmOak : pbr.brushedBronze,
    )
  }

  // Floor Directory Monolith beside JR Lift Lobby (collider 0.44 x 1.24 -> inset >= 0.05 m!)
  const { u: du, v: dv } = HANKYU_MIDHIGH_DIR_UV
  main.block(du, 0.09, dv, 0.34, 0.16, 1.14, 0x2a242c, pbr.darkCharcoalFrame)
  main.block(du, 1.06, dv, 0.24, 1.76, 1.04, 0x4a325c, solid)
  detail.block(du, 1.97, dv, 0.3, 0.05, 1.08, 0xffffff, pbr.brushedBronze)
  // Stamped faces strictly inside 0.44 collider (0.145*2 = 0.29 <= 0.34 -> inset 0.075 m!)
  atlas.stamp(`guide-${y}`, du + 0.145, 1.08, dv, halfPi)
  atlas.stamp(`guide-${y}`, du - 0.145, 1.08, dv, -halfPi)

  // Overhead Double-Sided Escalator Wayfinding Blades (strictly localY >= 2.40 m clear!)
  const bladeH = 0.36
  const bladeY = Math.max(2.60, localCeilY - 0.36)
  const stemH = Math.max(0.08, localCeilY - (bladeY + bladeH * 0.5) - 0.02)
  const bladeW = 2.26

  const bladeIdFor = (fromY: number, toY: number, departing: boolean): string | null => {
    if (departing) {
      if (toY === 26) return 'esc-up-7f'
      if (toY === 29.5) return 'esc-up-8f'
      if (toY === 33) return 'esc-up-9f'
    } else {
      if (fromY === 18) return 'esc-down-5f'
      if (fromY === 22) return 'esc-down-6f'
      if (fromY === 26) return 'esc-down-7f'
    }
    return null
  }

  for (const r of HANKYU_MIDHIGH_RAMPS) {
    const duR = r.toUV[0] - r.fromUV[0]
    const dvR = r.toUV[1] - r.fromUV[1]
    const len = Math.hypot(duR, dvR)
    const ux = duR / len
    const uz = dvR / len
    const yaw = Math.atan2(ux, uz)

    if (r.fromY === y) {
      const pid = bladeIdFor(r.fromY, r.toY, true)
      if (pid) {
        const bx = r.fromUV[0] - ux * 1.15
        const bz = r.fromUV[1] - uz * 1.15
        main.block(bx, bladeY, bz, bladeW + 0.08, bladeH + 0.05, 0.07, 0x2b242c, pbr.darkCharcoalFrame, yaw)
        for (const s of [-0.72, 0.72]) {
          const [rx, rz] = localPoint(bx, bz, yaw, s, 0)
          detail.block(rx, bladeY + bladeH * 0.5 + stemH * 0.5 + 0.02, rz, 0.026, stemH, 0.026, 0xffffff, pbr.brushedBronze)
        }
        const [fx, fz] = localPoint(bx, bz, yaw, 0, -0.052)
        const [kx, kz] = localPoint(bx, bz, yaw, 0, 0.052)
        atlas.stamp(pid, fx, bladeY, fz, yaw + pi)
        atlas.stamp(pid, kx, bladeY, kz, yaw)
      }
    }
    if (r.toY === y) {
      const pid = bladeIdFor(r.fromY, r.toY, false)
      if (pid) {
        const bx = r.toUV[0] + ux * 1.15
        const bz = r.toUV[1] + uz * 1.15
        main.block(bx, bladeY, bz, bladeW + 0.08, bladeH + 0.05, 0.07, 0x2b242c, pbr.darkCharcoalFrame, yaw)
        for (const s of [-0.72, 0.72]) {
          const [rx, rz] = localPoint(bx, bz, yaw, s, 0)
          detail.block(rx, bladeY + bladeH * 0.5 + stemH * 0.5 + 0.02, rz, 0.026, stemH, 0.026, 0xffffff, pbr.brushedBronze)
        }
        const [fx, fz] = localPoint(bx, bz, yaw, 0, 0.052)
        const [kx, kz] = localPoint(bx, bz, yaw, 0, -0.052)
        atlas.stamp(pid, fx, bladeY, fz, yaw)
        atlas.stamp(pid, kx, bladeY, kz, yaw + pi)
      }
    }
  }
}

// ============================================================================
// 5. Hero Architectural Portals (Yanagihara Stone Gate, Ducasse, Meissen, Art)
// ============================================================================

function buildPortal(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  pt: HankyuMidHighPortalSpec,
) {
  const { localCeilY } = HANKYU_MIDHIGH_CEIL_BY_Y[pt.y]
  const at = (lu: number, lv: number) => localPoint(pt.u, pt.v, pt.yaw, lu, lv)
  const [bx, bz] = at(0, 0)

  if (pt.style === 'yanagiharaStone') {
    // 2026-03 Teruhiro Yanagihara Honed Limestone Stone Gate (石のゲート, spec_hankyu_luxury_5f_6f_2026.pdf p.2)
    // Flanking piers strictly inset >= 0.05 m inside registered pier colliders (pierW - 0.10, pierD - 0.10)!
    const pw = (pt.pierW ?? 0.56) - 0.1
    const pd = (pt.pierD ?? 0.52) - 0.1
    const lintelLo = 2.66 // >= 2.38 m clear headroom!
    const lintelHi = localCeilY - 0.06
    const lintelH = lintelHi - lintelLo
    const lintelY = (lintelLo + lintelHi) * 0.5

    if (pt.piers) {
      for (const side of [-1, 1] as const) {
        const [pu, pv] = at(side * (pt.span * 0.5 - (pt.pierW ?? 0.56) * 0.5), 0)
        main.block(pu, 0.075, pv, pw, 0.14, pd, 0x2e2a26, pbr.darkCharcoalFrame, pt.yaw)
        main.block(pu, 0.15 + (lintelLo - 0.16) * 0.5, pv, pw, lintelLo - 0.16, pd, 0xf2e9dc, pbr.champagneLimestone, pt.yaw)
        detail.block(pu, 0.15 + (lintelLo - 0.16) * 0.5, pv, 0.04, lintelLo - 0.22, pd + 0.012, 0xffffff, pbr.brushedBronze, pt.yaw)
      }
    }
    // Monumental honed limestone lintel beam overhead
    main.block(bx, lintelY, bz, pt.span - 0.06, lintelH, pd, 0xf2e9dc, pbr.champagneLimestone, pt.yaw)
    detail.block(bx, lintelLo - 0.02, bz, pt.span - 0.9, 0.025, 0.04, 0xffe8c0, glow, pt.yaw)
    const [fx, fz] = at(0, pd * 0.5 + 0.024)
    const [kx, kz] = at(0, -(pd * 0.5 + 0.024))
    atlas.stamp(`portal-${pt.id}`, fx, lintelY, fz, pt.yaw)
    atlas.stamp(`portal-${pt.id}`, kx, lintelY, kz, pt.yaw + pi)
    return
  }

  if (pt.style === 'ducassePortal') {
    // Overhead Alain Ducasse mosaic-framed portal header (bottom at 2.58 m >= 2.38 m!)
    const headerY = 2.94
    main.block(bx, headerY, bz, pt.span, 0.72, 0.22, 0x222326, pbr.darkCharcoalFrame, pt.yaw)
    detail.block(bx, headerY - 0.375, bz, pt.span - 0.2, 0.025, 0.04, 0xffe4b6, glow, pt.yaw)
    const [fx, fz] = at(0, 0.132)
    const [kx, kz] = at(0, -0.132)
    atlas.stamp('hk6f-ducasse-portal', fx, headerY, fz, pt.yaw)
    atlas.stamp('hk6f-ducasse-portal', kx, headerY, kz, pt.yaw + pi)
    return
  }

  if (pt.style === 'meissenPortal') {
    // Classical cream-and-gold molded Meissen Café entrance portal (7f_hankyu_meissen_facade_02.jpg)
    const pw = (pt.pierW ?? 0.52) - 0.1
    const pd = (pt.pierD ?? 0.44) - 0.1
    const lintelLo = 2.42 // >= 2.38 m clear!
    const lintelH = localCeilY - lintelLo - 0.04
    const lintelY = lintelLo + lintelH * 0.5
    if (pt.piers) {
      for (const side of [-1, 1] as const) {
        const [pu, pv] = at(side * (pt.span * 0.5 - (pt.pierW ?? 0.52) * 0.5), 0)
        main.block(pu, 0.07, pv, pw, 0.13, pd, 0x625444, pbr.walnut, pt.yaw)
        main.block(pu, 0.14 + (lintelLo - 0.15) * 0.5, pv, pw, lintelLo - 0.15, pd, 0xf2eadb, pbr.champagneLimestone, pt.yaw)
        detail.block(pu, lintelLo * 0.5, pv, pw + 0.02, 0.04, pd + 0.02, 0xffffff, pbr.brushedBronze, pt.yaw)
      }
    }
    main.block(bx, lintelY, bz, pt.span - 0.06, lintelH, pd, 0xf2eadb, pbr.champagneLimestone, pt.yaw)
    detail.block(bx, lintelLo - 0.018, bz, pt.span - 0.8, 0.02, 0.04, 0xffe8b8, glow, pt.yaw)
    const [fx, fz] = at(0, pd * 0.5 + 0.022)
    const [kx, kz] = at(0, -(pd * 0.5 + 0.022))
    atlas.stamp('hk7f-meissen-sign', fx, lintelY, fz, pt.yaw, { w: 2.3, h: 0.4 })
    atlas.stamp('hk7f-meissen-sign', kx, lintelY, kz, pt.yaw + pi, { w: 2.3, h: 0.4 })
    return
  }

  // artGalleryPortal: Crisp museum white-cube overhead title beam (bottom at 2.46 m >= 2.38 m!)
  const headerY = 2.66
  main.block(bx, headerY, bz, pt.span, 0.4, 0.16, 0xf8f8f5, pbr.matteWhiteCeiling, pt.yaw)
  detail.block(bx, headerY - 0.215, bz, pt.span - 0.3, 0.022, 0.036, 0xffffff, glow, pt.yaw)
  const [fx, fz] = at(0, 0.102)
  const [kx, kz] = at(0, -0.102)
  atlas.stamp(`portal-${pt.id}`, fx, headerY, fz, pt.yaw)
  atlas.stamp(`portal-${pt.id}`, kx, headerY, kz, pt.yaw + pi)
}

// ============================================================================
// 6. Bespoke 3D Shop, Gallery, Workshop & Café Fixture Builders
//    STRICT HYGIENE: Every visual mesh with localY < 2.25 stays strictly inset
//    >= 0.05 m inside layout collision box (inW = w - 0.12, inD = d - 0.12)!
// ============================================================================

function buildShop(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  s: HankyuMidHighShopSpec,
) {
  const inW = Math.max(0.32, s.w - 0.12) // >= 0.06 m inset per side!
  const inD = Math.max(0.32, s.d - 0.12) // >= 0.06 m inset per side!
  const H = s.h
  const halfD = inD * 0.5
  const rng = random(s.id.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17))

  const put = (
    lu: number,
    yMid: number,
    lv: number,
    W: number,
    HH: number,
    D: number,
    ink: number,
    mat: T.Material = solid,
    target = main,
    geo?: T.BufferGeometry,
    extraYaw = 0,
    rx = 0,
    rz = 0,
  ) => {
    const [u, v] = localPoint(s.u, s.v, s.yaw, lu, lv)
    target.block(u, yMid, v, W, HH, D, ink, mat, s.yaw + extraYaw, rx, rz, geo)
  }

  const stampFront = (panelId: string, lu: number, yMid: number, lv: number, opts?: { w?: number; h?: number }) => {
    const [u, v] = localPoint(s.u, s.v, s.yaw, lu, lv)
    atlas.stamp(panelId, u, yMid, v, s.yaw, opts)
  }

  // --- A. 6F Alain Ducasse Bar & Hero Wall Sign ---
  if (s.style === 'ducasseBar') {
    const backD = inD * 0.48
    const backZ = -halfD + backD * 0.5
    const backFront = backZ + backD * 0.5
    put(0, 0.075, backZ, inW, 0.14, backD, 0x1c1d20, pbr.darkCharcoalFrame)
    put(0, 0.15 + (H - 0.16) * 0.5, backZ, inW, H - 0.16, backD, 0x26272a, pbr.darkCharcoalFrame)
    // Iconic glowing ALAIN DUCASSE SALON DES MANUFACTURES PARIS matte wall + menu niche (6f_hankyu_ducasse_salon_01.jpg)
    stampFront('hk6f-ducasse-hero-sign', -inW * 0.16, 1.92, backFront + 0.028, { w: Math.min(4.6, inW * 0.52), h: 1.5 })
    // Warm arched backlit walnut pâtisserie shelves on right half (6f_hankyu_luxury_ducasse_interior_03.jpg)
    const archX = inW * 0.24
    const archW = Math.min(3.4, inW * 0.38)
    put(archX, 1.72, backFront + 0.04, archW, 1.48, 0.06, 0x5c3e2b, pbr.walnut, detail)
    put(archX, 2.38, backFront + 0.08, archW - 0.2, 0.03, 0.04, 0xffdba0, glow, detail)
    for (const sy of [1.45, 1.92]) {
      put(archX, sy, backFront + 0.1, archW - 0.16, 0.04, 0.14, 0xc89a66, pbr.warmOak, detail)
    }
    // Espresso & Dessert Bar Counter in front half (strictly inside inD!)
    const barZ = halfD - 0.44
    put(0, 0.48, barZ, inW - 0.16, 0.94, 0.78, 0x3b2a1e, pbr.walnut)
    put(0, 0.98, barZ, inW - 0.12, 0.06, 0.84, 0xe8e0d4, pbr.champagneLimestone)
    put(0, 0.91, barZ + 0.41, inW - 0.3, 0.026, 0.026, 0xffdba0, glow, detail)
    put(-inW * 0.2, 1.24, barZ - 0.04, 0.92, 0.44, 0.46, 0xd4d8dc, steel, detail)
    put(inW * 0.15, 1.22, barZ + 0.04, 1.4, 0.38, 0.44, 0xd8ebe8, pbr.clearGlass, detail)
    return
  }

  // --- B. 6F Alain Ducasse Matte-Black Chocolate Boutique Shelves (6f_hankyu_ducasse_boutique_04.jpg) ---
  if (s.style === 'ducasseShelf') {
    const coreD = inD * 0.6
    const coreZ = -halfD + coreD * 0.5
    const frontFace = coreZ + coreD * 0.5
    put(0, 0.45, coreZ, inW, 0.88, inD * 0.94, 0x222326, pbr.darkCharcoalFrame)
    put(0, H * 0.5, coreZ, inW, H - 0.04, coreD, 0x232428, pbr.darkCharcoalFrame)
    // 4 tiers of warm backlit black shelves filled with signature kraft-gold chocolate gift boxes & glass cacao domes
    const bays = Math.max(2, Math.round(inW / 1.8))
    const bayW = (inW - 0.2) / bays
    for (let k = 0; k <= bays; k++) {
      const px = -inW * 0.5 + 0.1 + k * bayW
      put(px, 1.82, frontFace + 0.16, 0.055, 1.82, 0.32, 0x1a1b1e, pbr.darkCharcoalFrame, detail)
    }
    for (const sy of [1.14, 1.56, 1.98, 2.4]) {
      put(0, sy, frontFace + 0.16, inW - 0.16, 0.036, 0.3, 0x1d1e22, pbr.darkCharcoalFrame, detail)
      put(0, sy - 0.03, frontFace + 0.06, inW - 0.26, 0.02, 0.024, 0xffe2b0, glow, detail)
      for (let i = 0; i < bays * 3; i++) {
        const bx = -inW * 0.44 + (inW * 0.88 * i) / Math.max(1, bays * 3 - 1)
        const boxTone = i % 3 === 0 ? 0xd2b07e : i % 3 === 1 ? 0xc29864 : 0x563928
        put(bx, sy + 0.13, frontFace + 0.16, 0.32, 0.2, 0.18, boxTone, pbr.warmOak, detail)
      }
    }
    // Crisp overhead fascia
    stampFront(s.id, 0, H - 0.32, frontFace + 0.032)
    return
  }

  // --- C. 6F Alain Ducasse Signature Mirrored French-Typography Pillar ---
  if (s.style === 'ducassePillar') {
    const pw = Math.min(inW, inD)
    put(0, 0.08, 0, pw, 0.15, pw, 0x22201e, pbr.darkCharcoalFrame)
    put(0, 0.16 + (H - 0.18) * 0.5, 0, pw - 0.04, H - 0.18, pw - 0.04, 0x3b3024, pbr.darkCharcoalFrame)
    // Stamp mirrored French manifesto on all 4 vertical faces (strictly inside pw!)
    const fOff = (pw - 0.04) * 0.5 + 0.016
    for (const r of [0, halfPi, pi, -halfPi]) {
      const [fu, fv] = localPoint(s.u, s.v, s.yaw + r, 0, fOff)
      atlas.stamp('hk6f-ducasse-mirror-col', fu, 1.56, fv, s.yaw + r, { w: pw - 0.1, h: 2.52 })
    }
    return
  }

  // --- D. 7F comfortQ Charcoal Monolith Pillar + Acoustic Partition Wings (7f_hankyu_comfortq_02.jpg) ---
  if (s.style === 'comfortQMonolith') {
    // Central matte charcoal monolith tower
    const coreW = Math.min(inW, 1.5)
    const coreD = Math.min(inD, 1.5)
    put(0, H * 0.5, 0, coreW, H - 0.04, coreD, 0x2e3339, pbr.darkCharcoalFrame)
    // Angled matte charcoal acoustic partition wing extending along storefront length
    if (inW > coreW + 0.6) {
      put(0, 1.18, -coreD * 0.36, inW, 2.32, 0.12, 0x2b3036, pbr.darkCharcoalFrame)
    }
    // Iconic vertical 'comfortQ' logo + backlit lookbook screen stamped on both front & back of monolith
    const fOff = coreD * 0.5 + 0.02
    const [fu, fv] = localPoint(s.u, s.v, s.yaw, 0, fOff)
    atlas.stamp('hk7f-comfortq-vertical', fu, 1.38, fv, s.yaw, { w: coreW - 0.16, h: 2.46 })
    const [bu, bv] = localPoint(s.u, s.v, s.yaw + pi, 0, fOff)
    atlas.stamp('hk7f-comfortq-vertical', bu, 1.38, bv, s.yaw + pi, { w: coreW - 0.16, h: 2.46 })
    return
  }

  // --- E. 7F comfortQ Designer Furniture Platform Island ---
  if (s.style === 'comfortQDisplay') {
    // Low pale-oak architectural platform plinth + curated sculptural designer pieces (yellow egg chair, bouclé lounge, lamps, olive tree)
    put(0, 0.08, 0, inW, 0.14, inD, 0xe8d4b2, pbr.warmOak)
    // Mustard-yellow sculptural Scandinavian armchair (7f_hankyu_comfortq_02.jpg)
    put(-inW * 0.24, 0.36, 0, 0.78, 0.34, 0.74, 0xe8bd24, solid, detail)
    put(-inW * 0.24, 0.72, -0.24, 0.74, 0.48, 0.18, 0xe8bd24, solid, detail)
    // Cream bouclé curved armchair
    put(inW * 0.22, 0.38, 0.1, 0.82, 0.38, 0.78, 0xf2ede4, solid, detail)
    put(inW * 0.22, 0.68, -0.18, 0.78, 0.36, 0.2, 0xf2ede4, solid, detail)
    // Low oak coffee table + designer table lamp
    put(0, 0.34, 0.15, 0.78, 0.05, 0.56, 0xd8ba8c, pbr.warmOak, detail)
    put(0, 0.54, 0.15, 0.24, 0.34, 0.24, 0xfff0d0, glow, detail, orbGeo)
    // Potted olive tree in matte white planter
    put(-inW * 0.38, 0.4, halfD - 0.36, 0.44, 0.52, 0.44, 0xf4f2ee, solid, detail, cylGeo)
    put(-inW * 0.38, 1.05, halfD - 0.36, 0.07, 0.85, 0.07, 0x624e38, pbr.walnut, detail, cylGeo)
    put(-inW * 0.38, 1.54, halfD - 0.36, 0.78, 0.68, 0.78, 0x5c764c, solid, detail, orbGeo)
    if (!s.noFascia) {
      put(0, 0.92, -halfD + 0.18, Math.min(inW - 0.2, 3.6), 0.38, 0.12, 0x2e3238, pbr.darkCharcoalFrame)
      stampFront(s.id, 0, 0.92, -halfD + 0.258, { w: Math.min(inW - 0.32, 3.4), h: 0.32 })
    }
    return
  }

  // --- F. 7F Meissen Café Back Porcelain Showcase Wall & Tufted Forest-Green Banquette ---
  if (s.style === 'meissenWall') {
    const wallD = inD * 0.48
    const wallZ = -halfD + wallD * 0.5
    const frontFace = wallZ + wallD * 0.5
    put(0, H * 0.5, wallZ, inW, H - 0.04, wallD, 0xf0e8da, pbr.champagneLimestone)
    // 3 illuminated gold-framed Meissen porcelain vitrine windows (7f_hankyu_meissen_interior_03.jpg)
    const nVit = Math.max(2, Math.min(4, Math.floor(inW / 4.2)))
    for (let i = 0; i < nVit; i++) {
      const vx = -inW * 0.36 + (inW * 0.72 * i) / Math.max(1, nVit - 1)
      put(vx, 1.68, frontFace + 0.04, 1.85, 1.18, 0.06, 0xffffff, pbr.brushedBronze, detail)
      put(vx, 1.68, frontFace + 0.075, 1.7, 1.04, 0.025, 0xf8f3e8, pbr.matteWhiteCeiling, detail)
      put(vx, 2.16, frontFace + 0.09, 1.56, 0.03, 0.03, 0xfff0cc, glow, detail)
      // Miniature porcelain plates & figurines
      for (const px of [-0.46, 0, 0.46]) {
        put(vx + px, 1.48, frontFace + 0.11, 0.24, 0.24, 0.05, 0xf8f8fc, solid, detail, cylGeo, 0, halfPi)
        put(vx + px, 1.82, frontFace + 0.11, 0.14, 0.24, 0.14, 0xe8f0fa, solid, detail, cylGeo)
      }
      put(vx, 1.68, frontFace + 0.16, 1.76, 1.08, 0.02, 0xd4e6ee, pbr.clearGlass, detail)
    }
    // Tufted deep forest-green banquette along lower front edge (inside inD!)
    const banqZ = halfD - 0.26
    put(0, 0.42, banqZ, inW - 0.2, 0.82, 0.44, 0x1e4a3d, solid)
    put(0, 0.92, banqZ - 0.14, inW - 0.2, 0.26, 0.16, 0x183d32, solid)
    return
  }

  // --- G. 8F LOEWE ReCraft Signature Dark-Emerald Glazed Tile Craft Workshop (8f_green_age_loewe_06.jpg) ---
  if (s.style === 'loeweRecraft') {
    // Lower honey-oak wainscot plinth (0..0.88 m)
    put(0, 0.44, 0, inW, 0.86, inD, 0xd8a86c, pbr.warmOak)
    // Back illuminated oak leathercraft workshop interior wall with leather tools & woven baskets
    const backZ = -halfD + 0.42
    put(0, 1.82, backZ, inW - 0.16, 1.88, 0.72, 0xd2a46c, pbr.warmOak)
    put(0, 2.52, backZ + 0.42, inW - 0.5, 0.035, 0.04, 0xffe8bc, glow, detail)
    // Tool shelves & woven leather craft baskets inside glazed workshop bay
    for (const sy of [1.34, 1.78, 2.18]) {
      put(0, sy, backZ + 0.44, inW - 0.6, 0.04, 0.22, 0xba8b54, pbr.warmOak, detail)
    }
    for (let i = 0; i < 6; i++) {
      const bx = -inW * 0.36 + (inW * 0.72 * i) / 5
      put(bx, 1.52, backZ + 0.46, 0.32, 0.28, 0.22, i % 2 === 0 ? 0xc8985e : 0x8f5634, pbr.warmOak, detail)
    }
    // Signature GLOSSY DARK-EMERALD GLAZED CERAMIC TILE framing (strictly inset >= 0.08 m inside layout box!)
    const tileFrontZ = halfD - 0.18
    const tileMat = steel // High specular sheen matches glazed emerald ceramic tiles with ZERO extra shaders!
    put(-inW * 0.42, 1.62, tileFrontZ, inW * 0.16, 1.52, 0.26, 0x1e603d, tileMat)
    put(inW * 0.42, 1.62, tileFrontZ, inW * 0.16, 1.52, 0.26, 0x1e603d, tileMat)
    put(0, 0.96, tileFrontZ, inW, 0.18, 0.26, 0x226a44, tileMat)
    put(0, H - 0.32, tileFrontZ, inW, 0.64, 0.26, 0x1b5838, tileMat)
    // Subtle vertical emerald tile ribs across sill ledge
    const nRibs = Math.max(8, Math.floor(inW * 3))
    for (let i = 0; i <= nRibs; i++) {
      const rx = -inW * 0.48 + (inW * 0.96 * i) / nRibs
      put(rx, 0.96, tileFrontZ + 0.138, 0.014, 0.17, 0.012, 0x143c26, solid, detail)
    }
    // Clear workshop viewing window glass
    put(0, 1.66, tileFrontZ - 0.04, inW * 0.66, 1.24, 0.025, 0xd4ece4, pbr.clearGlass, detail)
    // Glowing white LOEWE wordmark over emerald ceramic tile fascia (inset >= 0.08 m!)
    stampFront('hk8f-loewe-sign', 0, H - 0.32, tileFrontZ + 0.148, { w: Math.min(inW - 0.4, 4.2), h: 0.56 })
    return
  }

  // --- H. 8F ADA LAB UMEDA Illuminated Glass Aquascapes / Paludariums ---
  if (s.style === 'adaLab') {
    const backD = inD * 0.46
    const backZ = -halfD + backD * 0.5
    put(0, H * 0.5, backZ, inW, H - 0.04, backD, 0x1c2220, pbr.darkCharcoalFrame)
    // 3 dramatic illuminated glass aquascape / paludarium tanks along the storefront
    const nTanks = Math.max(2, Math.floor(inW / 3.4))
    const span = (inW - 0.6) / nTanks
    for (let i = 0; i < nTanks; i++) {
      const tx = -inW * 0.5 + 0.3 + (i + 0.5) * span
      const tw = span - 0.36
      const tz = halfD - 0.44
      // Matte-black minimalist steel aquarium stand
      put(tx, 0.44, tz, tw, 0.86, 0.72, 0x1a1e1d, pbr.darkCharcoalFrame)
      // Glowing aquatic moss, driftwood & cool-white LED water glow inside glass tank
      put(tx, 1.18, tz, tw - 0.14, 0.54, 0.56, 0x3b7a52, solid, detail)
      put(tx, 1.38, tz, tw - 0.24, 0.28, 0.34, 0x62a866, solid, detail)
      put(tx, 1.24, tz, tw - 0.06, 0.72, 0.66, 0xbef4e4, pbr.clearGlass, detail)
      // Suspended crisp daylight LED light bar strictly over tank
      put(tx, 1.84, tz, tw - 0.12, 0.04, 0.16, 0xc8d0d4, pbr.brushedAluminum, detail)
      put(tx, 1.805, tz, tw - 0.2, 0.025, 0.1, 0xd8fff4, glow, detail)
    }
    // Crisp ADA LAB fascia
    put(0, H - 0.28, halfD - 0.16, inW - 0.1, 0.46, 0.14, 0x182b24, pbr.darkCharcoalFrame)
    stampFront(s.id, 0, H - 0.28, halfD - 0.072)
    return
  }

  // --- I. 8F GREEN AGE Community Park Illuminated Projection Screen ---
  if (s.style === 'communityScreen') {
    const coreD = inD * 0.6
    // Pegless cedar timber frame structure surrounding the projection screen (8f_green_age_space_04.jpg)
    put(0, H * 0.5, 0, inW, H - 0.04, coreD, 0xebd8b8, pbr.warmOak)
    for (const px of [-inW * 0.48, inW * 0.48]) {
      put(px, H * 0.5, 0, 0.14, H - 0.04, inD * 0.85, 0xe4cca4, pbr.warmOak)
    }
    put(0, 2.54, 0, inW + 0.04, 0.14, inD * 0.85, 0xe4cca4, pbr.warmOak)
    stampFront('hk8f-greenage-screen', 0, 1.44, coreD * 0.5 + 0.024, { w: Math.min(inW - 0.8, 5.2), h: 1.98 })
    return
  }

  // --- J. 8F Reclaimed Old-Hankyu Pine Plank Feature Wall (8f_green_age_official_02.webp) ---
  if (s.style === 'reclaimedPineWall') {
    // Slim dark charcoal glazing backing + row of vertical raw-edge honey-pine planks hung on brushed aluminum rods!
    put(0, H * 0.5, -halfD + 0.12, inW, H - 0.04, 0.12, 0x3b3834, pbr.darkCharcoalFrame)
    const planks = Math.max(5, Math.floor(inW / 0.72))
    for (let i = 0; i < planks; i++) {
      const px = -inW * 0.45 + (inW * 0.9 * i) / Math.max(1, planks - 1)
      const ph = 1.48 + (i % 3) * 0.28
      const py = 1.42 + (i % 2) * 0.14
      const pTone = i % 3 === 0 ? 0xe0b67a : i % 3 === 1 ? 0xc89254 : 0x9c6638
      put(px, H * 0.5, 0.06, 0.036, H - 0.08, 0.036, 0xffffff, pbr.brushedAluminum, detail)
      put(px, py, 0.12, 0.36, ph, 0.06, pTone, pbr.warmOak)
    }
    // Tall charcoal botanical planters flanking both ends
    for (const side of [-1, 1] as const) {
      const fx = side * (inW * 0.44)
      put(fx, 0.34, halfD - 0.24, 0.34, 0.64, 0.34, 0x424448, pbr.darkCharcoalFrame, detail, cylGeo)
      put(fx, 1.05, halfD - 0.24, 0.62, 0.88, 0.62, 0x3e6a3c, solid, detail, orbGeo)
    }
    return
  }

  // --- K. 8F GREEN AGE EDIT Tiny-House Timber Pavilion (spec_hankyu_green_age_8f_2023.pdf p.2) ---
  if (s.style === 'greenAgeEdit') {
    const backD = inD * 0.45
    const backZ = -halfD + backD * 0.5
    put(0, H * 0.5, backZ, inW, H - 0.04, backD, 0xeae2d2, pbr.travertine)
    // Open cedar tiny-house timber post-and-beam frame along front half
    const bays = Math.max(3, Math.round(inW / 3.4))
    for (let k = 0; k <= bays; k++) {
      const px = -inW * 0.48 + (inW * 0.96 * k) / bays
      put(px, H * 0.5, halfD - 0.14, 0.12, H - 0.06, 0.12, 0xe6cea8, pbr.warmOak)
    }
    put(0, H - 0.16, halfD - 0.14, inW, 0.16, 0.16, 0xe6cea8, pbr.warmOak)
    // Modular open outdoor gear display racks & greenery inside
    for (let k = 0; k < bays; k++) {
      const rx = -inW * 0.48 + (inW * 0.96 * (k + 0.5)) / bays
      put(rx, 0.52, 0.1, inW / bays - 0.55, 0.98, 0.7, 0xd8c6a8, pbr.warmOak)
      put(rx, 1.16, 0.1, inW / bays - 0.8, 0.24, 0.42, k % 2 === 0 ? 0x386648 : 0xc8642c, solid, detail)
    }
    put(0, H - 0.24, halfD - 0.14, Math.min(inW - 0.6, 5.2), 0.42, 0.1, 0x3b4a3c, pbr.darkCharcoalFrame)
    stampFront(s.id, 0, H - 0.24, halfD - 0.072)
    return
  }

  // --- L. 8F Kanmi Koyori Warm-Ivory Logo Screen & Dark-Walnut Slat Wall (8f_hankyu_kanmikoyori_facade_06.jpg) ---
  if (s.style === 'kanmiWall') {
    put(0, H * 0.5, 0, inW, H - 0.04, inD - 0.04, 0x4b382a, pbr.walnut)
    if (s.noFascia) {
      // Iconic warm-ivory square K-emblem feature screen facing West (inset >= 0.08 m!)
      put(0, H * 0.5, halfD - 0.1, inW - 0.16, H - 0.12, 0.1, 0xf6eedc, pbr.matteWhiteCeiling)
      stampFront('hk8f-kanmi-logo', 0, 1.38, halfD - 0.03, { w: Math.min(inW - 0.36, 2.3), h: 2.3 })
    } else {
      // Horizontal cedar/walnut slats + warm logo screen
      for (let sy = 0.4; sy < H - 0.2; sy += 0.36) {
        put(0, sy, halfD - 0.07, inW - 0.2, 0.03, 0.035, 0x70543c, pbr.walnut, detail)
      }
      stampFront('hk8f-kanmi-logo', 0, 1.46, halfD - 0.03, { w: 2.2, h: 2.2 })
    }
    return
  }

  // --- M. 8F Contemporary Art Gallery Crisp White-Cube Exhibition Walls & Curated Canvases ---
  if (s.style === 'artGalleryWall') {
    // Pure museum matte-white wall (0xFAF9F6) with subtle shadow-gap baseboard & large gold-leaf/modern canvas!
    put(0, 0.04, 0, inW, 0.07, inD - 0.02, 0xd8d5ce, pbr.matteWhiteCeiling)
    put(0, 0.08 + (H - 0.1) * 0.5, 0, inW, H - 0.1, inD, 0xfaf9f5, pbr.matteWhiteCeiling)
    if (s.heroPanelId) {
      const cw = s.heroPanelId === 'hk8f-art-canvas-east' ? 4.4 : 3.1
      const ch = s.heroPanelId === 'hk8f-art-canvas-east' ? 2.05 : 1.65
      // Subtle floating canvas stretcher depth (strictly inside inD!)
      const canvasZ = halfD - 0.06
      put(0, 1.46, canvasZ, cw + 0.06, ch + 0.06, 0.06, 0xe8dec2, pbr.warmOak, detail)
      stampFront(s.heroPanelId, 0, 1.46, canvasZ + 0.045, { w: cw, h: ch })
    }
    return
  }

  // --- N. 6F Concierge Counter (Teruhiro Yanagihara Monolithic Oak & Stone Desk) ---
  if (s.style === 'concierge') {
    const backD = inD * 0.36
    const backZ = -halfD + backD * 0.5
    put(0, H * 0.5, backZ, inW, H - 0.04, backD, 0xede5d6, pbr.champagneLimestone)
    // Fluted warm-oak monolithic concierge desk in front half
    const deskZ = halfD - 0.55
    put(0, 0.52, deskZ, inW - 0.4, 1.0, 0.96, 0xcfa472, pbr.warmOak)
    put(0, 1.04, deskZ, inW - 0.34, 0.06, 1.02, 0xf5efe6, pbr.champagneLimestone)
    put(0, 0.96, deskZ + 0.49, inW - 0.56, 0.025, 0.025, 0xffe4b4, glow, detail)
    // Overhead architectural stone soffit sign
    put(0, H - 0.28, backZ + backD * 0.5 + 0.08, Math.min(inW - 0.4, 5.2), 0.48, 0.12, 0xe4dac9, pbr.champagneLimestone)
    stampFront(s.id, 0, H - 0.28, backZ + backD * 0.5 + 0.158)
    return
  }

  // --- O. Standard High-Craft Boutique / Flagship / Gallery / Restroom Shell ---
  const isHermes = s.style === 'hermes'
  const isRolex = s.style === 'rolex'
  const isBaccarat = s.style === 'baccarat'
  const isLeica = s.style === 'leica'
  const isBO = s.style === 'bangOlufsen'
  const isDark =
    s.style === 'luxuryDark' || s.style === 'watch' || isBaccarat || isLeica || isBO || s.style === 'mensNavy'
  const isGreen = s.style === 'greenAgeBotanical' || s.style === 'outdoorCedar' || s.style === 'golfSage'
  const isBlush = s.style === 'lingerieBlush'
  const isPrada = s.style === 'pradaGreen'

  const wallMat = isHermes || s.style === 'luxuryStone' || s.style === 'jewelry'
    ? pbr.champagneLimestone
    : isDark
      ? pbr.darkCharcoalFrame
      : isGreen
        ? pbr.warmOak
        : s.style === 'tableware' || s.style === 'ladiesIvory' || s.style === 'fineArt'
          ? pbr.travertine
          : pbr.matteWhiteCeiling

  const wallTint = isRolex
    ? 0x105436
    : isHermes
      ? 0xf4eadc
      : isPrada
        ? 0xdce8e0
        : isBlush
          ? 0xf4e8e4
          : isDark
            ? 0x26282c
            : isGreen
              ? 0xe4cca8
              : 0xf4efe6

  const trimMat = isHermes || isRolex || s.style === 'luxuryStone' || s.style === 'jewelry' || s.style === 'watch'
    ? pbr.brushedBronze
    : isLeica || isBO
      ? pbr.brushedAluminum
      : isGreen
        ? pbr.warmOak
        : pbr.darkCharcoalFrame

  // Main body inset cleanly inside inW x inD (with subtle front display recess!)
  const bodyD = Math.max(0.28, inD - 0.14)
  const bodyZ = -halfD + bodyD * 0.5
  const frontZ = bodyZ + bodyD * 0.5

  // Disjoint baseboard [0.005..0.145], body [0.15..H-0.52], upper fascia cornice [H-0.50..H-0.02]
  put(0, 0.075, bodyZ, inW, 0.14, bodyD, isRolex ? 0xc8a458 : 0x282624, isRolex ? pbr.brushedBronze : pbr.darkCharcoalFrame)
  const midH = Math.max(0.4, H - 0.68)
  put(0, 0.15 + midH * 0.5, bodyZ, inW, midH, bodyD, wallTint, wallMat)
  put(0, H - 0.26, bodyZ, inW, 0.48, bodyD, isDark ? 0x1d1f24 : 0xe8dfd0, isDark ? pbr.darkCharcoalFrame : trimMat)

  // Signature architectural storefront vitrines strictly inside inD (frontZ .. frontZ + 0.12 <= halfD!)
  if (s.style !== 'restroom' && inW >= 3.0) {
    const nBays = Math.max(1, Math.min(4, Math.floor(inW / 3.4)))
    const bayW = (inW - 0.6) / nBays
    for (let i = 0; i < nBays; i++) {
      const bx = -inW * 0.5 + 0.3 + (i + 0.5) * bayW
      const vw = bayW - 0.36
      const vh = Math.min(1.62, midH - 0.36)
      const vy = 0.24 + vh * 0.5
      // Glowing showcase backdrop + vitrine frame + clear glass pane
      const vitBg = isHermes
        ? 0xd86e2e
        : isRolex
          ? 0x145e3d
          : isBaccarat
            ? 0x241e22
            : isLeica
              ? 0x1e2024
              : isDark
                ? 0x32302d
                : 0xf4eee2
      put(bx, vy, frontZ + 0.025, vw + 0.08, vh + 0.08, 0.04, 0xffffff, trimMat, detail)
      put(bx, vy, frontZ + 0.05, vw, vh, 0.02, vitBg, solid, detail)
      // Warm vitrine top downlight strip
      put(bx, vy + vh * 0.44, frontZ + 0.07, vw - 0.12, 0.026, 0.026, isBaccarat ? 0xfff8f0 : 0xffe6b8, glow, detail)
      // Bespoke merchandise accents inside vitrine
      if (isHermes) {
        put(bx, vy - 0.14, frontZ + 0.075, vw * 0.44, 0.32, 0.04, 0xe2722a, solid, detail)
        put(bx - vw * 0.26, vy - 0.2, frontZ + 0.075, 0.26, 0.22, 0.04, 0x8e5630, pbr.walnut, detail)
      } else if (isRolex || s.style === 'watch' || s.style === 'jewelry') {
        for (const ox of [-vw * 0.25, 0, vw * 0.25]) {
          put(bx + ox, vy - 0.12, frontZ + 0.075, 0.16, 0.24, 0.04, 0xe8d094, pbr.brushedBronze, detail, cylGeo)
        }
      } else if (isBaccarat) {
        // Sparkling crystal decanter & chandelier glimmer
        put(bx, vy + 0.16, frontZ + 0.075, 0.44, 0.24, 0.05, 0xfffaf4, glow, detail, orbGeo)
        put(bx, vy - 0.22, frontZ + 0.075, 0.24, 0.32, 0.05, 0xd8eef8, pbr.clearGlass, detail, cylGeo)
      } else if (isLeica) {
        // Iconic Leica red dot emblem + sleek black camera body
        put(bx, vy + 0.16, frontZ + 0.075, 0.26, 0.26, 0.03, 0xd62027, solid, detail, cylGeo, 0, halfPi)
        put(bx, vy - 0.18, frontZ + 0.075, 0.44, 0.22, 0.05, 0x2a2c30, steel, detail)
      } else if (isBO) {
        // Warm oak acoustic lamella vertical ribs (Bang & Olufsen signature)
        for (let r = -vw * 0.38; r <= vw * 0.38; r += 0.16) {
          put(bx + r, vy, frontZ + 0.07, 0.04, vh - 0.16, 0.03, 0xd4a872, pbr.warmOak, detail)
        }
      } else if (s.style === 'tableware') {
        const potColors = [0xc84624, 0x2a5488, 0xe8b434, 0x4c7a56]
        for (let p = 0; p < 3; p++) {
          put(
            bx + (p - 1) * (vw * 0.28),
            vy - 0.16,
            frontZ + 0.075,
            0.26,
            0.22,
            0.05,
            potColors[(p + i) % potColors.length],
            solid,
            detail,
            cylGeo,
          )
        }
      } else if (s.style === 'beddingLinen') {
        // Soft folded organic cotton & towel stacks
        for (let p = 0; p < 3; p++) {
          put(bx, vy - 0.28 + p * 0.18, frontZ + 0.075, vw * 0.65, 0.12, 0.05, p % 2 === 0 ? 0xf6f3ec : 0xc8d4e0, solid, detail)
        }
      } else {
        // Curated apparel / boutique display bust silhouette
        put(bx, vy - 0.04, frontZ + 0.075, 0.26, 0.56, 0.04, rng() > 0.5 ? 0xe6dfd2 : 0x3a3632, solid, detail, cylGeo)
      }
      // Subtle front glass reflection pane
      put(bx, vy, frontZ + 0.105, vw, vh, 0.016, 0xcce0e8, pbr.clearGlass, detail)
    }
  }

  // Crisp storefront fascia sign (strictly inset inside inD!)
  if (!s.noFascia) {
    const signY = s.lowIsland ? H - 0.24 : H - 0.28
    stampFront(s.heroPanelId ?? s.id, 0, signY, frontZ + 0.022)
  }
}

// ============================================================================
// 7. Walk-In Café Tables & Curated Seating Benches (Inset >= 0.05 m!)
// ============================================================================

function buildTable(main: Batch, detail: Batch, pbr: OscRetailPbrPalette, t: HankyuMidHighTableSpec) {
  const put = (
    lu: number,
    yMid: number,
    lv: number,
    W: number,
    H: number,
    D: number,
    ink: number,
    mat: T.Material = solid,
    target = main,
    geo?: T.BufferGeometry,
  ) => {
    const [u, v] = localPoint(t.u, t.v, t.yaw, lu, lv)
    target.block(u, yMid, v, W, H, D, ink, mat, t.yaw, 0, 0, geo)
  }

  const tw = Math.max(0.5, t.w - 0.06)
  const td = Math.max(0.5, t.d - 0.06)

  if (t.style === 'ducasseRound') {
    // Round dark-slate Parisian bistro table + warm cognac leather chairs (6f_hankyu_luxury_ducasse_interior_03.jpg)
    put(0, 0.04, 0, 0.44, 0.06, 0.44, 0x1d1e20, pbr.darkCharcoalFrame, main, cylGeo)
    put(0, 0.38, 0, 0.08, 0.66, 0.08, 0x1d1e20, pbr.darkCharcoalFrame, main, cylGeo)
    put(0, 0.73, 0, tw, 0.045, td, 0x262628, pbr.darkCharcoalFrame, main, cylGeo)
  } else if (t.style === 'meissenTea') {
    // Sage-green draped European porcelain café table (7f_hankyu_meissen_interior_03.jpg)
    put(0, 0.36, 0, 0.14, 0.68, 0.14, 0x242220, pbr.darkCharcoalFrame, main, cylGeo)
    put(0, 0.65, 0, tw - 0.02, 0.22, td - 0.02, 0x62805a, solid)
    put(0, 0.76, 0, tw, 0.04, td, 0x76946c, solid)
    // Tiny porcelain teacup accent
    put(0, 0.81, 0, 0.14, 0.07, 0.14, 0xffffff, solid, detail, cylGeo)
  } else if (t.style === 'kanmiTea') {
    // Natural Japanese oak wagashi tea table (8f_hankyu_kanmikoyori_facade_06.jpg)
    put(0, 0.36, 0, tw - 0.16, 0.68, 0.08, 0x8e6a46, pbr.warmOak)
    put(0, 0.73, 0, tw, 0.05, td, 0xd8b484, pbr.warmOak)
  } else {
    // comfortQ sculptural matte-black architectural dining table (7f_hankyu_comfortq_02.jpg)
    for (const sx of [-tw * 0.38, tw * 0.38]) {
      put(sx, 0.36, 0, 0.07, 0.7, td - 0.14, 0x222428, pbr.darkCharcoalFrame)
    }
    put(0, 0.74, 0, tw, 0.055, td, 0x26282c, pbr.darkCharcoalFrame)
  }

  // Tucked-under chairs strictly inside layout table collider (seatV = d/2 + 0.24, outer edge d/2 + 0.41 <= d/2 + 0.54!)
  const sides: readonly (1 | -1)[] = t.seatSide === 'both' ? [1, -1] : t.seatSide === 'front' ? [1] : [-1]
  const perSide = Math.max(1, Math.floor(t.seats / sides.length))
  const usable = Math.max(0.36, t.w - 0.6)
  const pitch = perSide > 1 ? usable / (perSide - 1) : 0
  const chairTint =
    t.style === 'ducasseRound'
      ? 0xb47438
      : t.style === 'meissenTea'
        ? 0x8ca492
        : t.style === 'kanmiTea'
          ? 0xc89a64
          : 0x34383e
  const chairMat = t.style === 'kanmiTea' ? pbr.warmOak : solid

  for (const side of sides) {
    for (let i = 0; i < perSide; i++) {
      const lu = perSide > 1 ? -usable * 0.5 + i * pitch : 0
      const cv = side * (t.d * 0.5 + 0.24)
      // Seat cushion + legs + backrest strictly inside collider
      put(lu, 0.22, cv, 0.34, 0.42, 0.34, 0x282422, pbr.darkCharcoalFrame, detail)
      put(lu, 0.45, cv, 0.38, 0.06, 0.36, chairTint, chairMat, detail)
      put(lu, 0.68, cv + side * 0.14, 0.38, 0.4, 0.07, chairTint, chairMat, detail)
    }
  }
}

function buildBench(main: Batch, detail: Batch, pbr: OscRetailPbrPalette, b: HankyuMidHighBenchSpec) {
  const len = Math.max(0.4, b.length - 0.12) // inset 0.06 m per side!
  const dep = Math.max(0.4, b.depth - 0.12) // inset 0.06 m per side!
  const put = (
    lu: number,
    yMid: number,
    lv: number,
    W: number,
    H: number,
    D: number,
    ink: number,
    mat: T.Material = solid,
    target = main,
    geo?: T.BufferGeometry,
  ) => {
    const [u, v] = localPoint(b.u, b.v, b.yaw, lu, lv)
    target.block(u, yMid, v, W, H, D, ink, mat, b.yaw, 0, 0, geo)
  }

  if (b.style === 'luxuryStone') {
    // Teruhiro Yanagihara honed limestone plinth + warm taupe leather cushion
    put(0, 0.15, 0, len, 0.28, dep, 0xe8dfd0, pbr.champagneLimestone)
    put(0, 0.38, 0, len - 0.08, 0.16, dep - 0.08, 0x8e7c6c, solid)
  } else if (b.style === 'comfortQSofa') {
    // Pale-oak slatted spindle-back designer sofa (7f_hankyu_comfortq_02.jpg)
    put(0, 0.18, 0, len - 0.08, 0.14, dep - 0.08, 0xe2cca4, pbr.warmOak)
    put(0, 0.38, 0.04, len - 0.16, 0.22, dep - 0.22, 0xc2c6b8, solid)
    put(0, 0.64, -dep * 0.34, len - 0.16, 0.34, 0.16, 0xc8ccb8, solid)
    // Pale oak back spindles
    const sp = Math.max(6, Math.floor(len * 4))
    for (let i = 0; i <= sp; i++) {
      const sx = -len * 0.46 + (len * 0.92 * i) / sp
      put(sx, 0.56, -dep * 0.44, 0.032, 0.62, 0.032, 0xe2cca4, pbr.warmOak, detail)
    }
    put(0, 0.86, -dep * 0.44, len, 0.045, 0.045, 0xe2cca4, pbr.warmOak, detail)
  } else if (b.style === 'greenAgeRound') {
    // Circular upcycled-fabric ribbed rest bench (8f_green_age_official_02.webp)
    const diam = Math.min(len, dep)
    put(0, 0.19, 0, diam - 0.04, 0.34, diam - 0.04, 0x52504c, solid, main, cylGeo)
    put(0, 0.42, 0, diam, 0.1, diam, 0xc8c4bc, solid, main, cylGeo)
  } else if (b.style === 'greenAgeCube') {
    // Natural Japanese thinned-cedar timber cube stools (Community Park, spec PDF p.2)
    const nCubes = Math.max(2, Math.round(len / 0.9))
    const cw = (len - 0.18) / nCubes
    for (let i = 0; i < nCubes; i++) {
      const cx = -len * 0.5 + 0.09 + (i + 0.5) * cw
      put(cx, 0.24, 0, Math.min(0.62, cw - 0.1), 0.46, dep - 0.08, 0xe4cca4, pbr.warmOak)
    }
  } else {
    // Minimalist museum gallery viewing bench (Contemporary Art Gallery, 8f_hankyu_art_gallery_07.jpg)
    for (const sx of [-len * 0.4, len * 0.4]) {
      put(sx, 0.16, 0, 0.08, 0.3, dep - 0.12, 0x262628, pbr.darkCharcoalFrame)
    }
    put(0, 0.38, 0, len, 0.16, dep, 0x5c6056, solid)
  }
}

// ============================================================================
// 8. Public Entrypoint — hankyuMidHighArt(scene) -> (p: Pos) => void
//    ONE shared OscSignAtlas + 3 per-floor oscFloorVisibility groups
// ============================================================================

export function hankyuMidHighArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const updaters: ((p: Pos) => void)[] = []

  // ONE single shared OscSignAtlas across 6F, 7F & 8F (ZERO extra resident shaders!)
  const atlas = new OscSignAtlas({
    name: 'Hankyu 6F-8F Shared Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 108,
    lit: true,
    theme: 'hankyuDept',
  })

  // 1) Register bespoke hero artwork & iconic storefront panels
  atlas
    .addPanel('hk6f-ducasse-hero-sign', 4.6, 1.5, drawDucasseHeroSign, {
      texts: ['ALAIN DUCASSE', 'SALON DES MANUFACTURES', 'PARIS'],
    })
    .addPanel('hk6f-ducasse-mirror-col', 1.4, 2.52, drawDucasseMirrorColumn, {
      texts: ['NOUS TORRÉFIONS ET FABRIQUONS NOTRE CHOCOLAT', 'ALAIN DUCASSE CHOCOLAT PARIS'],
    })
    .addPanel('hk6f-ducasse-portal', 3.1, 0.64, drawDucassePortalHeader, {
      texts: ['ALAIN DUCASSE', 'SALON DES MANUFACTURES PARIS'],
    })
    .addPanel('hk7f-meissen-sign', 3.4, 0.68, drawMeissenSign, {
      texts: ['MEISSEN CAFÉ', 'マイセン カフェ'],
    })
    .addPanel('hk7f-comfortq-vertical', 1.18, 2.46, drawComfortQVertical, {
      texts: ['comfortQ', 'コンフォートQ'],
    })
    .addPanel('hk8f-loewe-sign', 4.2, 0.62, drawLoeweEmeraldTileSign, {
      texts: ['LOEWE', 'ReCraft'],
    })
    .addPanel('hk8f-greenage-screen', 5.2, 1.98, drawGreenAgeScreen, {
      texts: ['GREEN AGE', 'GOOD FOR US, GOOD FOR THE EARTH'],
    })
    .addPanel('hk8f-kanmi-logo', 2.2, 2.2, drawKanmiKoyoriLogo, {
      texts: ['かんみこより', 'KANMI KOYORI'],
    })
    .addPanel('hk8f-art-canvas-east', 4.4, 2.05, drawArtCanvasEast, {
      texts: ['CONTEMPORARY ART GALLERY'],
    })
    .addPanel('hk8f-art-canvas-north', 3.1, 1.65, drawArtCanvasNorth, {
      texts: ['CONTEMPORARY ART GALLERY'],
    })
    .addPanel('hk8f-art-canvas-south', 3.1, 1.65, drawArtCanvasSouth, {
      texts: ['CONTEMPORARY ART GALLERY'],
    })

  // 2) Register portal header panels
  for (const pt of hankyuMidHighPortals) {
    if (pt.style === 'ducassePortal' || pt.style === 'meissenPortal') continue
    const pw = Math.min(pt.span - 0.8, 5.2)
    const ph = pt.style === 'artGalleryPortal' ? 0.34 : 0.48
    const isArt = pt.style === 'artGalleryPortal'
    atlas.addPanel(
      `portal-${pt.id}`,
      pw,
      ph,
      (c, cw, ch) =>
        drawOscFascia(c, cw, ch, {
          title: pt.title,
          sub: pt.sub,
          bg: isArt ? '#f8f7f4' : '#e6ddd0',
          fg: '#221f1c',
          subColor: '#6f665a',
          accent: isArt ? '#262628' : '#b89a66',
        }),
      { texts: [pt.title, pt.sub] },
    )
  }

  // 3) Register all standard shop fascia panels
  for (const s of hankyuMidHighShops) {
    if (s.noFascia || s.heroPanelId) continue
    const signW = Math.min(5.6, Math.max(2.2, s.w - 0.8))
    const signH = s.lowIsland ? 0.32 : 0.38
    atlas.addPanel(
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

  // 4) Register 3 Floor Directory panels + 6 shared Escalator Wayfinding blades
  for (const y of HANKYU_MIDHIGH_FLOORS) {
    const dir = FLOOR_DIR_CONTENT[y]
    atlas.addPanel(
      `guide-${y}`,
      0.96,
      1.56,
      (c, cw, ch) => drawHankyuDirectory(c, cw, ch, dir.code, dir.jp, dir.en, dir.items),
      { texts: ['HANKYU UMEDA MAIN STORE', dir.code, dir.jp, dir.en] },
    )
  }
  for (const b of ESC_BLADE_SPECS) {
    atlas.addPanel(
      b.id,
      2.22,
      0.34,
      (c, cw, ch) => drawHankyuEscBlade(c, cw, ch, b.floorCode, b.jp, b.en, b.dir),
      { texts: [b.floorCode, b.jp, b.en] },
    )
  }

  // 5) Build 3 Independent Per-Floor Groups in Hankyu Local Frame + oscFloorVisibility
  for (const y of HANKYU_MIDHIGH_FLOORS) {
    const code = FLOOR_DIR_CONTENT[y].code
    const mainGroup = new T.Group()
    mainGroup.name = `Hankyu ${code} Interior`
    mainGroup.position.set(hankyuSite.x, y, hankyuSite.z)
    mainGroup.rotation.y = hankyuSite.yaw

    const detailGroup = new T.Group()
    detailGroup.name = `Hankyu ${code} Details`
    detailGroup.position.set(hankyuSite.x, y, hankyuSite.z)
    detailGroup.rotation.y = hankyuSite.yaw

    scene.add(mainGroup, detailGroup)

    const main = new Batch(mainGroup)
    const detail = new Batch(detailGroup)

    buildFloorShell(main, detail, pbr, y)
    buildColumnsAndWayfinding(main, detail, atlas, pbr, y)

    for (const pt of hankyuMidHighPortals) {
      if (pt.y === y) buildPortal(main, detail, atlas, pbr, pt)
    }
    for (const s of hankyuMidHighShops) {
      if (s.y === y) buildShop(main, detail, atlas, pbr, s)
    }
    for (const t of hankyuMidHighTables) {
      if (t.y === y) buildTable(main, detail, pbr, t)
    }
    for (const b of hankyuMidHighBenches) {
      if (b.y === y) buildBench(main, detail, pbr, b)
    }

    main.finish(125)
    detail.finish(78)
    atlas.flush(mainGroup, 125)

    updaters.push(
      oscFloorVisibility({
        floorY: y,
        x0: HANKYU_X0,
        x1: HANKYU_X1,
        z0: HANKYU_Z0,
        z1: HANKYU_Z1,
        pad: 70,
        dy: 4.6,
        detailPad: 48,
        detailDy: 3.6,
      }).attach(mainGroup, detailGroup),
    )
  }

  return (p: Pos) => {
    for (const update of updaters) update(p)
  }
}
