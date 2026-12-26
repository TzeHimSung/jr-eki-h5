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
import { GFO_LIFT_SHAFTS, GFO_SLAB_METRICS, northWing } from './gfoCoreLayout.ts'
import {
  BEER_MUSEUM_BOUNDS,
  EVENT_LAB_FOYER_BOUNDS,
  EVENT_LAB_HALL_BOUNDS,
  GFO_NORTH_B1_ESCALATOR,
  GFO_NORTH_B1_Y,
  NORTH_B1_RING,
  WINE_MUSEUM_BOUNDS,
  gfoNorthB1Fixtures,
  type GfoNorthB1FixtureSpec,
} from './gfoNorthB1Layout.ts'

// ============================================================================
// Phase 3A — Grand Front Osaka North Building B1F (2026-12-15 18:18 JST)
// 4K Architectural, Exhibition Hall & European Beer Hall Visual Builder
//
// Rendering, Shader, VRAM & Coplanar Guardrails:
//   - ZERO new custom onBeforeCompile shaders (resident === 124 invariant):
//     strictly reuses oscRetailPbr(), OscSignAtlas (strictly 2 packed FrontSide
//     sheets <= 2048 x 1536, auto-disposed on resetArt()), umedaHangingSign(),
//     and core/art.ts (solid, steel, glow). NEVER imports core/art.ts glass!
//   - ZERO DoubleSide meshes anywhere (paired FrontSide faces on blades/panels).
//   - ZERO coplanar overlaps:
//       * Base diagonal-joint pale limestone floor at y = -5.982 (world-meter UVs)
//       * Disjoint bleached oak concourse / foyer grey stone / Event Lab carpet /
//         World Beer Museum oak planks at y = -5.974 (+8 mm)
//       * Flush aluminum & bronze threshold strips at y = -5.970 (+4 mm)
//       * All walls, piers, columns, counters & furniture start at BASE_Y = -5.966
//       * Ceiling soffit at y = -1.82 (cleanly below slabBottomY = -0.48), cut out
//         over northB1To1f escalator well, BOTH North lift shafts & Event Lab hall!
//   - ZERO ceiling troffers clipping lift shafts or escalator well.
//   - Recessed staff floor pockets behind every counter (0 waist clipping).
//   - Strict oscFloorVisibility(floorY = -6, dy = 4.6) culling on 1F+.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

const Y0 = GFO_NORTH_B1_Y // -6.0
const STONE_Y = Y0 + 0.018 // -5.982 (base pale limestone concourse plane)
const INLAY_Y = Y0 + 0.026 // -5.974 (disjoint +8 mm above base stone)
const TRIM_Y = Y0 + 0.03 // -5.970 (disjoint metal threshold strips)
const BASE_Y = Y0 + 0.034 // -5.966 (all structures start strictly above floors)
const CEIL_Y = GFO_SLAB_METRICS.B1.ceilingY! // -1.82 (cleanly below slabBottomY = -0.48)

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const fineCylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 28)
const sphereGeo = new T.SphereGeometry(0.5, 14, 10)

function rectRing(u0: number, u1: number, v0: number, v1: number): Point[] {
  return [
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ]
}

/** World-meter tiled upward-facing ShapeGeometry (FrontSide +Y, 0 UV stretch). */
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
  GFO_NORTH_B1_ESCALATOR.u0 - GFO_NORTH_B1_ESCALATOR.halfWidth - 0.1,
  GFO_NORTH_B1_ESCALATOR.u0 + GFO_NORTH_B1_ESCALATOR.halfWidth + 0.1,
  GFO_NORTH_B1_ESCALATOR.v1 - 0.15,
  GFO_NORTH_B1_ESCALATOR.v0 + 0.15,
)

const NORTH_EAST_LIFT_HOLE = rectRing(
  GFO_LIFT_SHAFTS.grandFrontNorthLift.shaftBox.u0 - 0.04,
  GFO_LIFT_SHAFTS.grandFrontNorthLift.shaftBox.u1 + 0.04,
  GFO_LIFT_SHAFTS.grandFrontNorthLift.shaftBox.v0 - 0.04,
  GFO_LIFT_SHAFTS.grandFrontNorthLift.shaftBox.v1 + 0.04,
)

const NORTH_WEST_LIFT_HOLE = rectRing(
  GFO_LIFT_SHAFTS.gfoNorthWestLift.shaftBox.u0 - 0.04,
  GFO_LIFT_SHAFTS.gfoNorthWestLift.shaftBox.u1 + 0.04,
  GFO_LIFT_SHAFTS.gfoNorthWestLift.shaftBox.v0 - 0.04,
  GFO_LIFT_SHAFTS.gfoNorthWestLift.shaftBox.v1 + 0.04,
)

// Exact Event Lab black-ceiling cutout (0 overlap with white concourse soffit!)
const EVENT_LAB_CEIL_HOLE = rectRing(
  EVENT_LAB_HALL_BOUNDS.u0 + 1.15,
  EVENT_LAB_HALL_BOUNDS.u1 - 1.15,
  EVENT_LAB_HALL_BOUNDS.v0 + 0.05,
  EVENT_LAB_HALL_BOUNDS.v1 - 0.05,
)

// ----------------------------------------------------------------------------
// 1. Packed Signage Atlases (Strictly 2 Sheets <= 2048 x 1536, FrontSide)
// ----------------------------------------------------------------------------

function drawBeerCrest(
  c: Ink,
  w: number,
  h: number,
  bg: string,
  border: string,
  title: string,
  sub: string,
  emblem: string,
) {
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  c.strokeStyle = border
  c.lineWidth = Math.max(4, Math.min(w, h) * 0.04)
  c.strokeRect(w * 0.06, h * 0.06, w * 0.88, h * 0.88)
  c.strokeStyle = 'rgba(255, 240, 200, 0.35)'
  c.lineWidth = Math.max(2, Math.min(w, h) * 0.015)
  c.strokeRect(w * 0.11, h * 0.11, w * 0.78, h * 0.78)
  label(c, emblem, w * 0.5, h * 0.28, h * 0.22, border, 800, 'center', w * 0.76)
  label(c, title, w * 0.5, h * 0.56, h * 0.21, '#fff8e8', 820, 'center', w * 0.78)
  label(c, sub, w * 0.5, h * 0.78, h * 0.11, '#ebd4a2', 620, 'center', w * 0.78)
}

function drawExhibitionPanel(
  c: Ink,
  w: number,
  h: number,
  bgTop: string,
  bgBot: string,
  accent: string,
  tag: string,
  title: string,
  sub: string,
  diagramKind: 'grid' | 'rings' | 'waves' | 'nodes',
) {
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, bgTop)
  g.addColorStop(1, bgBot)
  c.fillStyle = g
  c.fillRect(0, 0, w, h)

  // Architectural geometric graphic motif
  c.save()
  c.strokeStyle = accent
  c.lineWidth = Math.max(2, h * 0.008)
  c.globalAlpha = 0.55
  if (diagramKind === 'grid') {
    for (let i = 1; i < 8; i++) {
      c.beginPath()
      c.moveTo((w * i) / 8, h * 0.2)
      c.lineTo((w * i) / 8, h * 0.78)
      c.stroke()
    }
    for (let j = 2; j <= 6; j++) {
      c.beginPath()
      c.moveTo(w * 0.1, (h * j) / 8)
      c.lineTo(w * 0.9, (h * j) / 8)
      c.stroke()
    }
  } else if (diagramKind === 'rings') {
    for (let r = 1; r <= 4; r++) {
      c.beginPath()
      c.arc(w * 0.72, h * 0.48, r * h * 0.09, 0, pi * 2)
      c.stroke()
    }
  } else if (diagramKind === 'waves') {
    for (let k = 0; k < 5; k++) {
      c.beginPath()
      const base = h * (0.34 + k * 0.08)
      c.moveTo(w * 0.08, base)
      c.bezierCurveTo(w * 0.35, base - h * 0.12, w * 0.65, base + h * 0.12, w * 0.92, base)
      c.stroke()
    }
  } else {
    const pts: [number, number][] = [
      [0.18, 0.42],
      [0.42, 0.3],
      [0.68, 0.38],
      [0.82, 0.56],
      [0.54, 0.64],
      [0.28, 0.62],
    ]
    c.beginPath()
    pts.forEach(([px, py], i) => {
      if (i === 0) c.moveTo(w * px, h * py)
      else c.lineTo(w * px, h * py)
    })
    c.closePath()
    c.stroke()
    c.fillStyle = accent
    for (const [px, py] of pts) {
      c.beginPath()
      c.arc(w * px, h * py, h * 0.022, 0, pi * 2)
      c.fill()
    }
  }
  c.restore()

  c.fillStyle = accent
  c.fillRect(w * 0.06, h * 0.09, w * 0.24, Math.max(4, h * 0.018))
  label(c, tag, w * 0.06, h * 0.16, h * 0.075, accent, 720, 'left', w * 0.86)
  label(c, title, w * 0.06, h * 0.52, h * 0.14, '#ffffff', 800, 'left', w * 0.88)
  label(c, sub, w * 0.06, h * 0.84, h * 0.075, '#d4dde8', 540, 'left', w * 0.88)
}

function drawNeighborFascia(c: Ink, w: number, h: number, f: GfoNorthB1FixtureSpec) {
  const t = f.tenant!
  c.fillStyle = t.bg
  c.fillRect(0, 0, w, h)

  if (t.style === 'sevenEleven') {
    // Authentic iconic 7-Eleven horizontal orange / green / red stripe band!
    const sh = Math.max(4, Math.round(h * 0.11))
    c.fillStyle = '#f47b20'
    c.fillRect(0, h - sh * 3, w, sh)
    c.fillStyle = '#008161'
    c.fillRect(0, h - sh * 2, w, sh)
    c.fillStyle = '#ee2526'
    c.fillRect(0, h - sh, w, sh)
    // Iconic left 7-ELEVEN emblem square
    c.fillStyle = '#008161'
    c.fillRect(w * 0.04, h * 0.1, h * 0.56, h * 0.52)
    label(c, '7', w * 0.04 + h * 0.28, h * 0.36, h * 0.42, '#f47b20', 900, 'center', h * 0.44)
    label(c, 'SEVEN-ELEVEN  ·  セブン-イレブン', w * 0.55, h * 0.36, h * 0.34, '#1a2024', 820, 'center', w * 0.78)
    return
  }

  const barH = Math.max(3, Math.round(h * 0.08))
  c.fillStyle = t.accent
  c.fillRect(0, 0, w, barH)
  c.fillRect(0, h - barH, w, barH)

  if (t.style === 'wineMuseum') {
    c.strokeStyle = t.accent
    c.lineWidth = Math.max(2, h * 0.024)
    c.strokeRect(w * 0.025, h * 0.15, w * 0.95, h * 0.7)
  }

  label(c, t.jp, w * 0.5, h * 0.41, h * 0.38, t.fg, 780, 'center', w * 0.86)
  label(c, t.sub, w * 0.5, h * 0.77, h * 0.175, t.fg, 560, 'center', w * 0.88)
}

function createGfoNorthB1Atlases() {
  // Atlas 1: Hero Anchors — Knowledge Capital Event Lab + World Beer Museum
  const atlasAnchors = new OscSignAtlas({
    name: 'GFO North B1 Anchors Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1536,
    pxPerMeter: 118,
    maxPanelW: 1152,
    maxPanelH: 384,
    lit: true,
    theme: 'grandFront',
  })

  // Iconic glowing white "EVENT Lab." entrance foyer fascia (b1f_north_eventlab_03.jpg!)
  atlasAnchors.addPanel(
    'eventLabSign',
    5.6,
    0.86,
    (c, w, h) => {
      c.fillStyle = '#f3f1ec'
      c.fillRect(0, 0, w, h)
      // Subtle cool-white architectural top-cove glow wash
      const glowG = c.createLinearGradient(0, 0, 0, h * 0.32)
      glowG.addColorStop(0, '#ffffff')
      glowG.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = glowG
      c.fillRect(0, 0, w, h * 0.32)
      // Crisp dimensional shadow + bright raised white illuminated letters "EVENT Lab."
      label(c, 'EVENT Lab.', w * 0.504, h * 0.54, h * 0.68, '#5a6068', 860, 'center', w * 0.88)
      label(c, 'EVENT Lab.', w * 0.5, h * 0.5, h * 0.68, '#ffffff', 860, 'center', w * 0.88)
      // Subtle dark outline stroke for razor-sharp 4K legibility
      c.lineWidth = Math.max(1.5, h * 0.012)
      c.strokeStyle = 'rgba(42, 46, 52, 0.38)'
      c.strokeRect(2, 2, w - 4, h - 4)
    },
    { pxPerMeter: 165, texts: ['EVENT Lab.'] },
  )

  atlasAnchors.addPanel(
    'eventLabReceptionSign',
    3.6,
    0.66,
    (c, w, h) => {
      c.fillStyle = '#1f2329'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#7ec8f2'
      c.fillRect(0, 0, w, Math.max(3, h * 0.07))
      label(c, 'EVENT Lab. RECEPTION', w * 0.5, h * 0.4, h * 0.34, '#ffffff', 780, 'center', w * 0.9)
      label(c, 'ナレッジキャピタル イベントラボ 受付・ご案内', w * 0.5, h * 0.77, h * 0.2, '#cfe4f5', 600, 'center', w * 0.92)
    },
    { pxPerMeter: 160, texts: ['EVENT Lab. RECEPTION', 'イベントラボ'] },
  )

  // Large backlit north title wall mural inside Event Lab hall
  atlasAnchors.addPanel(
    'eventLabTitleWall',
    8.6,
    2.1,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h)
      g.addColorStop(0, '#141b26')
      g.addColorStop(0.55, '#1b283b')
      g.addColorStop(1, '#121922')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#5bb8f5'
      c.fillRect(0, 0, w, Math.max(4, h * 0.03))
      c.fillRect(0, h - Math.max(4, h * 0.03), w, Math.max(4, h * 0.03))
      label(c, 'KNOWLEDGE CAPITAL  ·  GRAND FRONT OSAKA NORTH B1', w * 0.5, h * 0.2, h * 0.11, '#84ccf8', 700, 'center', w * 0.9)
      label(c, 'EVENT Lab.  WINTER DESIGN & ROBOTICS EXPO', w * 0.5, h * 0.52, h * 0.22, '#ffffff', 840, 'center', w * 0.92)
      label(c, 'ナレッジキャピタル イベントラボ  ·  未来都市デザイン・ロボティクス特別展 2026', w * 0.5, h * 0.8, h * 0.115, '#dce8f6', 620, 'center', w * 0.92)
    },
    { pxPerMeter: 115, texts: ['KNOWLEDGE CAPITAL', 'EVENT Lab.', 'WINTER DESIGN & ROBOTICS EXPO'] },
  )

  // Four illuminated exhibition display panels on the central Event Lab monoliths
  atlasAnchors.addPanel(
    'eventLabPanel1',
    3.6,
    1.65,
    (c, w, h) =>
      drawExhibitionPanel(
        c,
        w,
        h,
        '#142234',
        '#0e1722',
        '#62c2ff',
        'ZONE 01  ·  URBAN MOBILITY',
        'UMEKITA SMART CITY 2026',
        '梅北未来都市・次世代モビリティ展示',
        'grid',
      ),
    { pxPerMeter: 140, texts: ['UMEKITA SMART CITY', 'URBAN MOBILITY'] },
  )
  atlasAnchors.addPanel(
    'eventLabPanel2',
    3.6,
    1.65,
    (c, w, h) =>
      drawExhibitionPanel(
        c,
        w,
        h,
        '#24182f',
        '#15101c',
        '#e89cf5',
        'ZONE 02  ·  LIGHT ARCHITECTURE',
        'PHOTONIC PAVILION LAB',
        '建築照明・インタラクティブ空間造形',
        'rings',
      ),
    { pxPerMeter: 140, texts: ['PHOTONIC PAVILION LAB'] },
  )
  atlasAnchors.addPanel(
    'eventLabPanel3',
    3.6,
    1.65,
    (c, w, h) =>
      drawExhibitionPanel(
        c,
        w,
        h,
        '#102826',
        '#0c1a19',
        '#5ee3c2',
        'ZONE 03  ·  HUMAN-ROBOTICS',
        'CO-CREATION ROBOTICS',
        '人と共生する次世代ロボティクス体験',
        'nodes',
      ),
    { pxPerMeter: 140, texts: ['CO-CREATION ROBOTICS'] },
  )
  atlasAnchors.addPanel(
    'eventLabPanel4',
    3.6,
    1.65,
    (c, w, h) =>
      drawExhibitionPanel(
        c,
        w,
        h,
        '#281d14',
        '#18120d',
        '#f4be68',
        'ZONE 04  ·  ACOUSTIC DESIGN',
        'OSAKA SOUND GALLERY',
        '空間音響・デジタルアートインスタレーション',
        'waves',
      ),
    { pxPerMeter: 140, texts: ['OSAKA SOUND GALLERY'] },
  )

  // World Beer Museum Hero Fascia & European Beer Hall Graphic Plaques
  atlasAnchors.addPanel(
    'beerMuseumFascia',
    12.4,
    0.84,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#3a1b16')
      g.addColorStop(1, '#26110e')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#d4a652'
      c.fillRect(0, 0, w, Math.max(3, h * 0.075))
      c.fillRect(0, h - Math.max(3, h * 0.075), w, Math.max(3, h * 0.075))
      label(c, '世界のビール博物館', w * 0.34, h * 0.48, h * 0.48, '#fff7e4', 820, 'center', w * 0.52)
      label(c, 'WORLD BEER MUSEUM  ·  CRAFT DRAFT & EUROPEAN PUB', w * 0.74, h * 0.5, h * 0.25, '#f0cc7c', 720, 'center', w * 0.44)
    },
    { pxPerMeter: 96, texts: ['世界のビール博物館', 'WORLD BEER MUSEUM'] },
  )

  atlasAnchors.addPanel(
    'beerCrestA',
    0.84,
    1.08,
    (c, w, h) => drawBeerCrest(c, w, h, '#7b1922', '#e5be6c', 'BELGIAN', 'ABBEY GOLDEN ALE', '★ ★ ★'),
    { pxPerMeter: 210, texts: ['BELGIAN ABBEY ALE'] },
  )
  atlasAnchors.addPanel(
    'beerCrestB',
    0.84,
    1.08,
    (c, w, h) => drawBeerCrest(c, w, h, '#1b4a33', '#e5be6c', 'BAVARIAN', 'MUNICH WEISSBIER', '❖'),
    { pxPerMeter: 210, texts: ['BAVARIAN WEISSBIER'] },
  )
  atlasAnchors.addPanel(
    'beerCrestC',
    0.84,
    1.08,
    (c, w, h) => drawBeerCrest(c, w, h, '#243456', '#e5be6c', 'BOHEMIAN', 'PILSEN DRAFT', '✦'),
    { pxPerMeter: 210, texts: ['BOHEMIAN PILSEN'] },
  )

  atlasAnchors.addPanel(
    'beerTapBoard',
    4.2,
    0.92,
    (c, w, h) => {
      c.fillStyle = '#241411'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#d4a652'
      c.lineWidth = Math.max(3, h * 0.04)
      c.strokeRect(4, 4, w - 8, h - 8)
      label(c, 'TODAY’S EUROPEAN DRAFT TAPS  ·  世界各国 樽生ビール', w * 0.5, h * 0.28, h * 0.22, '#f5d482', 780, 'center', w * 0.92)
      label(c, 'WEIHENSTEPHAN WEISS  ·  PILSNER URQUELL  ·  BELGIAN BLONDE  ·  CRAFT IPA', w * 0.5, h * 0.68, h * 0.18, '#fff7e6', 660, 'center', w * 0.92)
    },
    { pxPerMeter: 150, texts: ['EUROPEAN DRAFT TAPS', '樽生ビール'] },
  )

  // Atlas 2: 5 Verified North B1 Neighbors + Blade Signs + South Directory + ATM
  const atlasShops = new OscSignAtlas({
    name: 'GFO North B1 Shops & Directory Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1536,
    pxPerMeter: 118,
    maxPanelW: 896,
    maxPanelH: 384,
    lit: true,
    theme: 'grandFront',
  })

  for (const f of gfoNorthB1Fixtures) {
    if (!f.tenant) continue
    const span = Math.max(4.8, Math.min(12.2, f.v1 - f.v0 - 1.2))
    atlasShops.addPanel(
      `fascia_${f.id}`,
      span,
      0.78,
      (c, w, h) => drawNeighborFascia(c, w, h, f),
      { texts: [f.tenant.jp, f.tenant.en] },
    )
    if (f.tenant.bladeText) {
      const t = f.tenant
      const bladeText = f.tenant.bladeText
      atlasShops.addPanel(
        `blade_${f.id}`,
        0.74,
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

  // Illuminated North B1 South Directory Board (strictly isolated from South B1!)
  atlasShops.addPanel(
    'northB1SouthDirectory',
    5.6,
    1.72,
    (c, w, h) => {
      c.fillStyle = '#222428'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#c8a66e'
      c.fillRect(0, 0, w, Math.max(4, h * 0.042))
      c.fillRect(0, h - Math.max(4, h * 0.036), w, Math.max(4, h * 0.036))
      label(c, 'GRAND FRONT OSAKA  北館 B1F  FLOOR GUIDE', w * 0.05, h * 0.17, h * 0.145, '#fff8eb', 800, 'left', w * 0.9)
      c.fillStyle = '#3c4048'
      c.fillRect(w * 0.05, h * 0.28, w * 0.9, Math.max(2, h * 0.012))
      label(
        c,
        'ナレッジキャピタル イベントラボ (Event Lab)  ·  世界のビール博物館  ·  世界のワイン博物館',
        w * 0.05,
        h * 0.42,
        h * 0.098,
        '#f4e4c4',
        680,
        'left',
        w * 0.9,
      )
      label(
        c,
        'グリルケラー  ·  セブン-イレブン  ·  ココカラファイン  ·  アイシティ',
        w * 0.05,
        h * 0.56,
        h * 0.098,
        '#dfe5ec',
        600,
        'left',
        w * 0.9,
      )
      c.fillStyle = '#383d46'
      c.fillRect(w * 0.05, h * 0.66, w * 0.9, Math.max(2, h * 0.012))
      label(
        c,
        '↑ 南館 B1F へは 1F・2F 連絡デッキをご利用ください（B1 非直通）',
        w * 0.05,
        h * 0.77,
        h * 0.096,
        '#ffd98c',
        720,
        'left',
        w * 0.9,
      )
      label(
        c,
        'For South Bldg B1, take 1F / 2F skybridge via Lift or Escalator (No underground link)',
        w * 0.05,
        h * 0.9,
        h * 0.08,
        '#d6dce4',
        560,
        'left',
        w * 0.9,
      )
    },
    {
      pxPerMeter: 145,
      texts: [
        'GRAND FRONT OSAKA 北館 B1F',
        'イベントラボ',
        '世界のビール博物館',
        'For South Bldg B1, take 1F / 2F skybridge',
      ],
    },
  )

  // Clean bank ATM screen recessed on the NE service core
  atlasShops.addPanel(
    'northB1AtmScreen',
    0.54,
    0.42,
    (c, w, h) => {
      c.fillStyle = '#1b5a8a'
      c.fillRect(0, 0, w, h * 0.28)
      c.fillStyle = '#f3f8fc'
      c.fillRect(0, h * 0.28, w, h * 0.72)
      label(c, 'BANK ATM', w * 0.5, h * 0.15, h * 0.18, '#ffffff', 780, 'center', w * 0.88)
      label(c, 'いらっしゃいませ', w * 0.5, h * 0.55, h * 0.16, '#143c5e', 700, 'center', w * 0.88)
      label(c, 'CASH / CARD · B1F', w * 0.5, h * 0.8, h * 0.12, '#3a5c78', 600, 'center', w * 0.88)
    },
    { pxPerMeter: 220, texts: ['BANK ATM', 'CASH / CARD'] },
  )

  return { atlasAnchors, atlasShops }
}

// ----------------------------------------------------------------------------
// 2. Floor System (World-Meter Tiled, Pale Bleached Stone/Oak — ZERO orange,
//    ZERO Coplanar Overlaps!)
// ----------------------------------------------------------------------------

function buildFloorSystem(main: Batch, pbr: OscRetailPbrPalette) {
  // A. Base diagonal-joint pale limestone floor spanning full NORTH_B1_RING (y = -5.982)
  const baseGeo = makeUpShape(NORTH_B1_RING, [], 2.4, pi / 4)
  main.block(0, STONE_Y, 0, 1, 1, 1, 0xf1ece2, pbr.champagneLimestone, 0, -halfPi, 0, baseGeo)

  // B. Central Concourse Pale Bleached Oak / Travertine Promenade (y = -5.974)
  //    Cleanly punched around northB1To1f escalator well!
  const concourseRing = rectRing(-23.4, 6.2, -92.6, -1.2)
  const concourseGeo = makeUpShape(concourseRing, [ESC_WELL_HOLE], 2.6, 0)
  main.block(0, INLAY_Y, 0, 1, 1, 1, 0xebe3d5, pbr.travertine, 0, -halfPi, 0, concourseGeo)

  // C. Event Lab Illuminated Entrance Foyer — Large-Format Matte Grey Stone Tiles
  //    (Matching b1f_north_eventlab_03.jpg!) — strictly disjoint at v = -93.0!
  const foyerGeo = makeUpShape(
    rectRing(EVENT_LAB_FOYER_BOUNDS.u0 + 1.25, EVENT_LAB_FOYER_BOUNDS.u1 - 0.1, EVENT_LAB_FOYER_BOUNDS.v0 + 0.1, EVENT_LAB_FOYER_BOUNDS.v1 - 0.1),
    [],
    1.8,
    0,
  )
  main.block(0, INLAY_Y, 0, 1, 1, 1, 0xcac6be, pbr.champagneLimestone, 0, -halfPi, 0, foyerGeo)

  // D. Event Lab Exhibition Hall — Pale-Grey Exhibition Carpet Tiles
  //    (Matching b1f_north_eventlab_01/02.jpg!) — strictly disjoint at v = -107.85!
  const labCarpetGeo = makeUpShape(
    rectRing(EVENT_LAB_HALL_BOUNDS.u0 + 1.25, EVENT_LAB_HALL_BOUNDS.u1 - 1.25, EVENT_LAB_HALL_BOUNDS.v0 + 0.15, EVENT_LAB_HALL_BOUNDS.v1 - 0.85),
    [],
    1.5,
    0,
  )
  main.block(0, INLAY_Y, 0, 1, 1, 1, 0xdfddd7, pbr.matteWhiteCeiling, 0, -halfPi, 0, labCarpetGeo)

  // E. World Beer Museum — Matte Aged Bleached-Oak European Pub Plank Floor
  const beerFloorGeo = makeUpShape(
    rectRing(BEER_MUSEUM_BOUNDS.u0 + 0.15, BEER_MUSEUM_BOUNDS.u1 - 0.1, BEER_MUSEUM_BOUNDS.v0 + 1.05, BEER_MUSEUM_BOUNDS.v1 - 1.05),
    [],
    2.6,
    0,
  )
  main.block(0, INLAY_Y, 0, 1, 1, 1, 0xd8c6ae, pbr.travertine, 0, -halfPi, 0, beerFloorGeo)

  // F. World Wine Museum — Warm Travertine Cellar Floor (strictly disjoint!)
  const wineFloorGeo = makeUpShape(
    rectRing(WINE_MUSEUM_BOUNDS.u0 + 0.1, WINE_MUSEUM_BOUNDS.u1 - 0.1, WINE_MUSEUM_BOUNDS.v0 + 0.1, WINE_MUSEUM_BOUNDS.v1 - 0.1),
    [],
    2.4,
    0,
  )
  main.block(0, INLAY_Y, 0, 1, 1, 1, 0xdad2c4, pbr.champagneLimestone, 0, -halfPi, 0, wineFloorGeo)

  // G. Flush Brushed-Aluminum & Brushed-Bronze Threshold Strips (y = -5.970)
  main.block(-33.75, TRIM_Y, -107.4, 7.5, 0.006, 0.14, 0xd4dae0, pbr.brushedAluminum)
  main.block(-20.0, TRIM_Y, -107.4, 7.0, 0.006, 0.14, 0xd4dae0, pbr.brushedAluminum)
  main.block(6.72, TRIM_Y, -32.5, 0.1, 0.006, 34.4, 0xd8c3a0, pbr.brushedBronze)
}

// ----------------------------------------------------------------------------
// 3. Ceiling (y = -1.82), Escalator Collar, Bright Architectural Light Grid
//    (ZERO Ceiling Troffers Clipping Lift Shafts or Escalator Well!)
// ----------------------------------------------------------------------------

function overlapsBox(
  u: number,
  v: number,
  padU: number,
  padV: number,
  box: { readonly u0: number; readonly u1: number; readonly v0: number; readonly v1: number },
): boolean {
  return u + padU > box.u0 && u - padU < box.u1 && v + padV > box.v0 && v - padV < box.v1
}

function buildCeilingAndPerimeter(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  atlasShops: OscSignAtlas,
) {
  // A. Main bright matte-white suspended ceiling at y = -1.82 (FrontSide -Y)
  //    Cleanly punched over northB1To1f well, BOTH North lift shafts & Event Lab hall!
  const ceilGeo = makeDownShape(NORTH_B1_RING, [
    ESC_WELL_HOLE,
    NORTH_EAST_LIFT_HOLE,
    NORTH_WEST_LIFT_HOLE,
    EVENT_LAB_CEIL_HOLE,
  ])
  main.block(0, CEIL_Y, 0, 1, 1, 1, 0xfaf8f2, pbr.matteWhiteCeiling, 0, halfPi, 0, ceilGeo)

  // B. Escalator Well Architectural Soffit Collar (y in [-1.81, -0.11], cleanly < 1F y = 0!)
  const ewU0 = GFO_NORTH_B1_ESCALATOR.u0 - GFO_NORTH_B1_ESCALATOR.halfWidth - 0.1 // -16.57
  const ewU1 = GFO_NORTH_B1_ESCALATOR.u0 + GFO_NORTH_B1_ESCALATOR.halfWidth + 0.1 // -12.93
  const ewV0 = GFO_NORTH_B1_ESCALATOR.v1 - 0.15 // -73.65
  const ewV1 = GFO_NORTH_B1_ESCALATOR.v0 + 0.15 // -61.35
  const collarH = 1.7
  const collarY = CEIL_Y + collarH * 0.5 + 0.01 // [-1.81, -0.11]
  main.block(ewU0 - 0.08, collarY, (ewV0 + ewV1) * 0.5, 0.14, collarH, ewV1 - ewV0 + 0.3, 0xf4f0e8, pbr.matteWhiteCeiling)
  main.block(ewU1 + 0.08, collarY, (ewV0 + ewV1) * 0.5, 0.14, collarH, ewV1 - ewV0 + 0.3, 0xf4f0e8, pbr.matteWhiteCeiling)
  main.block((ewU0 + ewU1) * 0.5, collarY, ewV0 - 0.08, ewU1 - ewU0, collarH, 0.14, 0xf4f0e8, pbr.matteWhiteCeiling)
  main.block((ewU0 + ewU1) * 0.5, collarY, ewV1 + 0.08, ewU1 - ewU0, collarH, 0.14, 0xf4f0e8, pbr.matteWhiteCeiling)
  // Warm 3000K recessed cove trim framing the escalator well mouth
  detail.block(ewU0 - 0.14, CEIL_Y - 0.035, (ewV0 + ewV1) * 0.5, 0.06, 0.03, ewV1 - ewV0 + 0.34, 0xffebc2, glow)
  detail.block(ewU1 + 0.14, CEIL_Y - 0.035, (ewV0 + ewV1) * 0.5, 0.06, 0.03, ewV1 - ewV0 + 0.34, 0xffebc2, glow)
  detail.block((ewU0 + ewU1) * 0.5, CEIL_Y - 0.035, ewV0 - 0.14, ewU1 - ewU0 + 0.24, 0.03, 0.06, 0xffebc2, glow)
  detail.block((ewU0 + ewU1) * 0.5, CEIL_Y - 0.035, ewV1 + 0.14, ewU1 - ewU0 + 0.24, 0.03, 0.06, 0xffebc2, glow)

  // C. Complete Perimeter Enclosure Walls along ALL 8 edges of NORTH_B1_RING
  //    (Strictly isolated underground from South Building B1!)
  const wallH = CEIL_Y - BASE_Y - 0.02 // 4.126 m -> [-5.966, -1.840]
  const wallMidY = BASE_Y + wallH * 0.5
  wallRuns([...NORTH_B1_RING], (mx, mz, yaw, len) => {
    main.block(mx, wallMidY, mz, len + 0.08, wallH, 0.2, 0xeae4da, pbr.champagneLimestone, yaw)
    const inX = -Math.sin(yaw) * 0.11
    const inZ = -Math.cos(yaw) * 0.11
    detail.block(mx + inX, BASE_Y + 0.075, mz + inZ, len - 0.08, 0.14, 0.024, 0xffffff, pbr.darkCharcoalFrame, yaw)
    detail.block(mx + inX, CEIL_Y - 0.065, mz + inZ, len - 0.08, 0.04, 0.024, 0xffffff, pbr.darkCharcoalFrame, yaw)
  })

  // D. Bright Architectural Ceiling Light Grids & Linear Recessed Coves
  //    Strictly checked against escalator well AND both North lift shafts!
  const neLiftGuard = { u0: 9.6, u1: 14.4, v0: -94.4, v1: -89.6 }
  const nwLiftGuard = { u0: -44.4, u1: -39.6, v0: -80.4, v1: -75.6 }
  const escGuard = { u0: -18.2, u1: -11.3, v0: -75.0, v1: -60.0 }

  // Dual continuous linear 3000K recessed ceiling coves running down the central promenade
  for (const covU of [-7.8, 2.2]) {
    for (const [vStart, vEnd] of [
      [-92.0, -56.0],
      [-52.0, -4.0],
    ] as const) {
      const len = vEnd - vStart
      const cv = (vStart + vEnd) * 0.5
      main.block(covU, CEIL_Y - 0.045, cv, 0.34, 0.07, len, 0xede8df, pbr.matteWhiteCeiling)
      detail.block(covU, CEIL_Y - 0.088, cv, 0.15, 0.022, len - 0.2, 0xfff1d2, glow)
    }
  }

  // Bright rectangular architectural LED ceiling troffer grid across concourse,
  // west retail arcade & Event Lab foyer (0 troffers clipping lift shafts/well!)
  for (let v = -102.0; v <= -6.0; v += 6.0) {
    for (const u of [-34.0, -20.5, -14.8, -2.8, 4.8]) {
      if (v < -93.5 && u > -10.5) continue
      if (v > -58.5 && u < -23.0) continue
      if (overlapsBox(u, v, 1.4, 1.2, escGuard)) continue
      if (overlapsBox(u, v, 1.4, 1.2, neLiftGuard)) continue
      if (overlapsBox(u, v, 1.4, 1.2, nwLiftGuard)) continue
      if (overlapsBox(u, v, 1.4, 1.2, BEER_MUSEUM_BOUNDS)) continue
      if (overlapsBox(u, v, 1.4, 1.2, WINE_MUSEUM_BOUNDS)) continue
      main.block(u, CEIL_Y - 0.032, v, 1.28, 0.042, 0.64, 0xeae6de, pbr.matteWhiteCeiling)
      detail.block(u, CEIL_Y - 0.058, v, 1.12, 0.018, 0.48, 0xfff5e0, glow)
    }
  }

  // Warm lift-lobby ceiling light halos cleanly in front of (NEVER inside!) both North lifts
  for (const [lu, lv] of [
    [8.8, -92.0],
    [5.8, -92.0],
    [-38.8, -78.0],
    [-35.6, -78.0],
  ]) {
    detail.block(lu, CEIL_Y - 0.034, lv, 0.46, 0.028, 0.46, 0xfff1d4, glow, 0, 0, 0, cylGeo)
  }

  // E. Bilingual Grand Front Osaka North B1 Hanging Wayfinding Signs (paired FrontSide!)
  umedaHangingSign(main, {
    x: -2.8,
    y: -2.68,
    z: -48.0,
    w: 5.2,
    h: 0.84,
    rot: 0,
    ceilingY: CEIL_Y - 0.02,
    theme: 'grandFront',
    front: {
      jp: '世界のビール博物館・グリルケラー・南館連絡 1F/2F',
      en: 'World Beer Museum / Grill Keller / 1F-2F to South Bldg',
      arrow: 'up',
    },
    back: {
      jp: 'イベントラボ・世界のワイン博物館・1F ナレッジプラザ',
      en: 'Event Lab / World Wine Museum / 1F Knowledge Plaza',
      arrow: 'up',
    },
    name: 'GFO North B1 central wayfinding',
  })

  umedaHangingSign(main, {
    x: -2.8,
    y: -2.68,
    z: -86.0,
    w: 5.2,
    h: 0.84,
    rot: 0,
    ceilingY: CEIL_Y - 0.02,
    theme: 'grandFront',
    front: {
      jp: '世界のビール博物館・セブン-イレブン・1F エスカレーター',
      en: 'World Beer Museum / 7-Eleven / 1F Escalator',
      arrow: 'up',
    },
    back: {
      jp: 'ナレッジキャピタル イベントラボ・北館エレベーター',
      en: 'Knowledge Capital Event Lab / North Lifts',
      arrow: 'up',
    },
    name: 'GFO North B1 north wayfinding',
  })

  // F. Illuminated North B1 South Directory Wall & NE Service Core
  for (const f of gfoNorthB1Fixtures) {
    if (f.kind === 'southDirectoryWall') {
      const cu = (f.u0 + f.u1) * 0.5
      const cv = (f.v0 + f.v1) * 0.5
      const w = f.u1 - f.u0
      const d = f.v1 - f.v0
      main.block(cu, BASE_Y + 2.02, cv, w - 0.06, 4.04, d - 0.06, 0xeae4da, pbr.champagneLimestone)
      // Vertical pale-oak architectural slats flanking the central illuminated guide
      for (let u = f.u0 + 0.8; u <= f.u1 - 0.8; u += 0.54) {
        if (u > cu - 3.2 && u < cu + 3.2) continue
        detail.block(u, BASE_Y + 2.02, f.v0 - 0.018, 0.09, 3.74, 0.04, 0xe4c8a0, pbr.warmOak)
      }
      // Illuminated directory frame facing north (-v -> rotY = pi!)
      main.block(cu, -4.02, f.v0 - 0.03, 5.76, 1.84, 0.07, 0xffffff, pbr.darkCharcoalFrame)
      atlasShops.stamp('northB1SouthDirectory', cu, -4.02, f.v0 - 0.088, pi)
      detail.block(cu, CEIL_Y - 0.08, f.v0 - 0.06, w - 0.4, 0.036, 0.04, 0xffebc2, glow)
    } else if (f.kind === 'serviceCoreWall') {
      const cu = (f.u0 + f.u1) * 0.5
      const cv = (f.v0 + f.v1) * 0.5
      const w = f.u1 - f.u0
      const d = f.v1 - f.v0
      main.block(cu, BASE_Y + 2.02, cv, w - 0.06, 4.04, d - 0.06, 0xe8e2d8, pbr.champagneLimestone)
      // Architectural oak slat rhythm along the NE concourse elevation (u = f.u0)
      for (let v = f.v0 + 2.5; v <= f.v1 - 2.5; v += 3.2) {
        if (v > -110.0 && v < -102.0) continue
        detail.block(f.u0 - 0.02, BASE_Y + 2.02, v, 0.05, 3.84, 0.24, 0xdcc098, pbr.warmOak)
      }
      // Clean twin Bank ATM alcove near lift plaza (v = -105.0 & -107.2)
      for (const av of [-105.0, -107.2]) {
        main.block(f.u0 + 0.12, BASE_Y + 0.94, av, 0.36, 1.88, 1.1, 0xf2f4f6, solid)
        main.block(f.u0 + 0.12, BASE_Y + 1.94, av, 0.38, 0.14, 1.14, 0x1b5a8a, solid)
        atlasShops.stamp('northB1AtmScreen', f.u0 - 0.085, BASE_Y + 1.3, av, -halfPi)
      }
    }
  }
}

// ----------------------------------------------------------------------------
// 4. HERO ANCHOR #1: ナレッジキャピタル イベントラボ (Knowledge Capital Event Lab)
//    - Wide bright white architectural entrance foyer w/ floor-level LED cove,
//      luminous "EVENT Lab." overhead sign, reception counter + staff, and
//      twin wide-open matte-grey double doors (b1f_north_eventlab_03.jpg!)
//    - Dramatic 1,074 m² exhibition hall w/ matte-charcoal exposed steel truss
//      & track-lighting ceiling, crisp white square structural piers, pale-grey
//      exhibition carpet, and glowing Winter 2026 display monoliths!
// ----------------------------------------------------------------------------

function buildEventLab(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  atlasAnchors: OscSignAtlas,
) {
  const kH = 4.04
  const { u0: hU0, u1: hU1, v0: hV0, v1: hV1 } = EVENT_LAB_HALL_BOUNDS

  // A. Event Lab Black Exposed-Truss Ceiling Deck (cleanly fills EVENT_LAB_CEIL_HOLE!)
  const darkDeck = makeDownShape(EVENT_LAB_CEIL_HOLE)
  main.block(0, CEIL_Y, 0, 1, 1, 1, 0x26292e, solid, 0, halfPi, 0, darkDeck)

  // Exposed matte-charcoal structural steel space-truss beams & overhead HVAC ducts
  // (b1f_north_eventlab_01.jpg & 02.jpg!)
  const hallW = hU1 - hU0 - 2.4 // ~33.8 m
  const hallMidU = (hU0 + hU1) * 0.5 // -28.3
  const hallD = hV1 - hV0 - 1.0 // ~50.0 m
  const hallMidV = (hV0 + hV1) * 0.5 // -132.5

  // Longitudinal black steel truss chords & overhead ductwork (running N-S)
  for (const tu of [-40.5, -34.5, -28.5, -22.5, -16.5]) {
    main.block(tu, CEIL_Y - 0.16, hallMidV, 0.22, 0.24, hallD - 0.4, 0x2c3036, steel)
    // Parallel round overhead ventilation duct beside alternating truss lines
    if (tu === -40.5 || tu === -28.5 || tu === -16.5) {
      detail.block(tu + 1.4, CEIL_Y - 0.14, hallMidV, 0.36, hallD - 1.2, 0.36, 0x353940, steel, 0, halfPi, 0, cylGeo)
    }
  }
  // Transverse black steel truss beams & sleek lighting track rails (running E-W)
  for (let tv = -155.0; tv <= -110.0; tv += 4.5) {
    main.block(hallMidU, CEIL_Y - 0.22, tv, hallW - 0.4, 0.16, 0.16, 0x2a2e34, steel)
    // Slim suspended lighting track grid & crisp 4000K architectural gallery spotlights
    detail.block(hallMidU, CEIL_Y - 0.34, tv, hallW - 2.0, 0.05, 0.06, 0x202328, steel)
    for (const lu of [-40.5, -31.5, -25.5, -16.5]) {
      detail.block(lu, CEIL_Y - 0.42, tv, 0.14, 0.16, 0.14, 0x22262b, steel, 0, 0, 0, cylGeo)
      detail.block(lu, CEIL_Y - 0.505, tv, 0.12, 0.022, 0.12, 0xf6f8ff, glow, 0, 0, 0, cylGeo)
    }
  }

  // B. Crisp Matte-White Gallery Enclosure Walls & Entrance Foyer Architecture
  for (const f of gfoNorthB1Fixtures) {
    const cu = (f.u0 + f.u1) * 0.5
    const cv = (f.v0 + f.v1) * 0.5
    const du = f.u1 - f.u0
    const dv = f.v1 - f.v0

    if (f.kind === 'eventLabWall' || f.kind === 'eventLabEntryWall') {
      main.block(cu, BASE_Y + kH * 0.5, cv, du - 0.04, kH, dv - 0.04, 0xf5f4f0, pbr.matteWhiteCeiling)

      if (f.id === 'eventLabWestWall') {
        // Architectural service double doors & horizontal acoustic wall seams (b1f_north_eventlab_02.jpg!)
        for (const dvPos of [-122.0, -142.0]) {
          main.block(f.u1 + 0.03, BASE_Y + 1.32, dvPos, 0.04, 2.46, 2.4, 0xe0ded8, solid)
          detail.block(f.u1 + 0.065, BASE_Y + 1.15, dvPos - 0.18, 0.028, 0.52, 0.028, 0xc8ced4, steel)
          detail.block(f.u1 + 0.065, BASE_Y + 1.15, dvPos + 0.18, 0.028, 0.52, 0.028, 0xc8ced4, steel)
        }
        detail.block(f.u1 + 0.02, BASE_Y + 0.04, cv, 0.04, 0.075, dv - 0.4, 0xe4e2dc, solid)
      } else if (f.id === 'eventLabNorthCore') {
        // Backlit Exhibition Title Mural centered directly above presentation stage
        main.block(-28.5, -3.52, f.v1 + 0.03, 8.84, 2.26, 0.07, 0xffffff, pbr.darkCharcoalFrame)
        atlasAnchors.stamp('eventLabTitleWall', -28.5, -3.52, f.v1 + 0.09, 0)
        // Crisp floor-level white LED wall wash across the north exhibition gallery wall
        detail.block(-28.3, BASE_Y + 0.04, f.v1 + 0.04, 33.0, 0.04, 0.04, 0xf2f6ff, glow)
      } else if (f.id === 'eventLabFoyerWestWall') {
        // Iconic continuous bright floor-level LED grazing cove along white foyer wall (b1f_north_eventlab_03.jpg!)
        detail.block(f.u1 + 0.03, BASE_Y + 0.05, cv, 0.04, 0.07, dv - 0.4, 0xfffaf0, glow)
        for (const seamY of [BASE_Y + 1.1, BASE_Y + 2.2, BASE_Y + 3.2]) {
          detail.block(f.u1 + 0.015, seamY, cv, 0.025, 0.018, dv - 0.2, 0xd4d2cc, solid)
        }
      } else if (f.kind === 'eventLabEntryWall') {
        // Foyer-facing crisp horizontal reveal lines & glowing base cove (b1f_north_eventlab_03.jpg!)
        detail.block(cu, BASE_Y + 0.05, f.v1 + 0.03, du - 0.1, 0.06, 0.04, 0xfffaf0, glow)
        for (const seamY of [BASE_Y + 1.1, BASE_Y + 2.2]) {
          detail.block(cu, seamY, f.v1 + 0.015, du - 0.08, 0.018, 0.025, 0xd2d0ca, solid)
        }
      }
    } else if (f.kind === 'eventLabCol') {
      // Iconic massive crisp white square structural piers (1.8 m x 1.8 m)
      // with clean baseboard reveal & black steel upper capital collar (b1f_north_eventlab_01/02.jpg!)
      detail.block(cu, BASE_Y + 0.04, cv, du, 0.075, dv, 0xe8e6e0, solid)
      main.block(cu, BASE_Y + 0.08 + 1.83, cv, du - 0.04, 3.66, dv - 0.04, 0xf7f6f2, pbr.matteWhiteCeiling)
      // Upper black steel collar meeting the exposed black truss ceiling
      main.block(cu, CEIL_Y - 0.2, cv, du - 0.06, 0.38, dv - 0.06, 0x26292e, steel)
      detail.block(cu, BASE_Y + 0.42, f.v1 + 0.005, 0.14, 0.2, 0.02, 0xd8dce0, pbr.brushedAluminum)
    } else if (f.kind === 'eventLabReception') {
      // Clean minimalist white & pale-oak Event Lab reception desk in u in [-10.0, -8.8]
      // Leaves u in [-8.75, -6.25] 100% clear open floor for 2 reception staff at u = -7.55!
      main.block(-9.4, BASE_Y + 0.5, cv, 1.12, 0.96, dv - 0.2, 0xf6f5f0, pbr.matteWhiteCeiling)
      main.block(-9.4, BASE_Y + 1.01, cv, 1.22, 0.06, dv - 0.1, 0xe8d0aa, pbr.warmOak)
      detail.block(-10.0, BASE_Y + 0.05, cv, 0.036, 0.05, dv - 0.4, 0xfff8e6, glow)
      // Twin reception kiosks & overhead hanging reception sign
      for (const kv of [-100.4, -103.2]) {
        detail.block(-9.35, BASE_Y + 1.18, kv, 0.34, 0.26, 0.42, 0x262a30, solid)
      }
      main.block(-9.5, -2.84, cv, 0.08, 0.72, 3.72, 0xffffff, pbr.darkCharcoalFrame)
      for (const offV of [-1.4, 1.4]) {
        detail.block(-9.5, -2.18, cv + offV, 0.028, 0.72, 0.028, 0xffffff, pbr.darkCharcoalFrame)
      }
      atlasAnchors.stamp('eventLabReceptionSign', -9.56, -2.84, cv, -halfPi)
    } else if (f.kind === 'eventLabExhibit') {
      // Sleek free-standing double-sided illuminated exhibition display monolith!
      main.block(cu, BASE_Y + 0.18, cv, du - 0.08, 0.36, dv - 0.08, 0x242830, steel)
      main.block(cu, BASE_Y + 1.38, cv, du - 0.2, 2.08, 0.28, 0x22262e, steel)
      detail.block(cu, BASE_Y + 2.45, cv, du - 0.18, 0.04, 0.32, 0x9cd6ff, glow)
      const southPanel = f.id === 'eventLabExhibitA' ? 'eventLabPanel1' : 'eventLabPanel3'
      const northPanel = f.id === 'eventLabExhibitA' ? 'eventLabPanel2' : 'eventLabPanel4'
      atlasAnchors.stamp(southPanel, cu, BASE_Y + 1.38, cv + 0.165, 0)
      atlasAnchors.stamp(northPanel, cu, BASE_Y + 1.38, cv - 0.165, pi)
    } else if (f.kind === 'eventLabPedestal') {
      // Illuminated architectural & robotics glass-vitrine showcase table
      main.block(cu, BASE_Y + 0.44, cv, du - 0.2, 0.88, dv - 0.2, 0xf2f1ec, pbr.matteWhiteCeiling)
      detail.block(cu, BASE_Y + 0.9, cv, du - 0.18, 0.036, dv - 0.18, 0xdcf0ff, glow)
      // Clear glass display hood & sculptural glowing prototype models inside
      main.block(cu, BASE_Y + 1.15, cv, du - 0.34, 0.46, dv - 0.34, 0xffffff, pbr.clearGlass)
      for (const mv of [-1.2, 0, 1.2]) {
        detail.block(cu, BASE_Y + 1.06, cv + mv, 0.56, 0.26, 0.56, mv === 0 ? 0x5ab8f5 : 0xe4e8ee, steel, mv * 0.4)
      }
    } else if (f.kind === 'eventLabStage') {
      // Sleek matte-charcoal presentation stage dais with cool white perimeter strip
      main.block(cu, BASE_Y + 0.28, cv, du - 0.08, 0.56, dv - 0.08, 0x2a2e34, steel)
      detail.block(cu, BASE_Y + 0.57, f.v1 - 0.06, du - 0.12, 0.03, 0.06, 0xa8dcff, glow)
      // Minimalist glass & aluminum presenter lectern
      detail.block(cu - 3.6, BASE_Y + 1.04, cv + 0.6, 0.68, 0.96, 0.48, 0xd8dee4, pbr.brushedAluminum)
    }
  }

  // C. Iconic Wide Entrance Portals: Luminous "EVENT Lab." Sign + Open Grey Double Doors
  //    (Matching b1f_north_eventlab_03.jpg — portals at u in [-37.5, -30.0] & [-23.5, -16.5]!)
  for (const [pU0, pU1] of [
    [-37.5, -30.0],
    [-23.5, -16.5],
  ] as const) {
    const midU = (pU0 + pU1) * 0.5
    const span = pU1 - pU0
    // Clean high white lintel header above the 2.86 m tall open portal
    main.block(midU, -2.42, -107.4, span + 0.08, 1.16, 0.72, 0xf5f4f0, pbr.matteWhiteCeiling)
    // Brushed-aluminum top door frame bar
    detail.block(midU, -3.02, -107.4, span, 0.06, 0.76, 0xc8ced4, pbr.brushedAluminum)
    // Twin tall matte-grey acoustic doors folded flat 180° against the inner entry wall (0 portal protrusion!)
    for (const side of [-1, 1] as const) {
      const leafU = side < 0 ? pU0 - 0.72 : pU1 + 0.72
      main.block(leafU, BASE_Y + 1.44, -107.84, 1.36, 2.86, 0.06, 0xa8a6a0, solid)
      detail.block(leafU - side * 0.44, BASE_Y + 1.15, -107.89, 0.035, 0.86, 0.035, 0xdce0e4, steel)
    }
  }

  // Suspended Illuminated "EVENT Lab." Entrance Foyer Sign aligned cleanly over the east portal (u = -20.0)
  // so it never overlaps the flush west portal sign (u = -33.75)!
  main.block(-20.0, -2.52, -105.6, 5.76, 0.92, 0.14, 0xf5f4f0, pbr.matteWhiteCeiling)
  detail.block(-20.0, -1.96, -105.6, 5.9, 0.04, 0.18, 0xffffff, glow)
  atlasAnchors.stamp('eventLabSign', -20.0, -2.52, -105.51, 0)
  // Secondary "EVENT Lab." sign over the west portal facing the foyer
  main.block(-33.75, -2.52, -107.0, 5.68, 0.88, 0.08, 0xf5f4f0, pbr.matteWhiteCeiling)
  atlasAnchors.stamp('eventLabSign', -33.75, -2.52, -106.94, 0)
}

// ----------------------------------------------------------------------------
// 5. HERO ANCHOR #2: 世界のビール博物館 (World Beer Museum — European Beer Hall)
//    Matching b1f_north_world_beer_museum_01.jpg:
//    - Dark-oak & honey-oak slatted rectangular ceiling coffers w/ 2700K coves
//    - Wrought-iron wagon-wheel chandeliers w/ 10 warm glowing Edison lanterns
//    - Grey stone-brick piers w/ backlit glass niches, brewery crests & TVs
//    - Crimson wainscoting bar back-wall, arched mirror moldings, brass draft-
//      beer tap towers, scrollwork bar counters, stools & recessed bartenders!
//    - Walk-around pale-oak European pub tables w/ dark slatted wood chairs,
//      crimson placemats, white plates & tall pilsner glasses!
// ----------------------------------------------------------------------------

function buildWagonWheelChandelier(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  cu: number,
  cv: number,
) {
  const wheelY = -2.88 // 3.12 m clear headroom!
  const radius = 0.92
  const segs = 12

  // Vertical wrought-iron suspension rod & central spoked hub
  detail.block(cu, -2.38, cv, 0.045, 0.96, 0.045, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
  detail.block(cu, wheelY, cv, 0.22, 0.14, 0.22, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)

  // Heavy wrought-iron outer circular hoop + 10 radial spokes + upright glowing Edison glass lanterns
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * pi * 2
    const a1 = ((i + 1) / segs) * pi * 2
    main.pipe(
      cu + Math.cos(a0) * radius,
      wheelY,
      cv + Math.sin(a0) * radius,
      cu + Math.cos(a1) * radius,
      wheelY,
      cv + Math.sin(a1) * radius,
      0.048,
      0x3a322c,
      pbr.darkCharcoalFrame,
    )
    if (i % 1 === 0) {
      detail.pipe(
        cu,
        wheelY,
        cv,
        cu + Math.cos(a0) * (radius - 0.03),
        wheelY,
        cv + Math.sin(a0) * (radius - 0.03),
        0.022,
        0x423830,
        pbr.darkCharcoalFrame,
      )
      // Upright brass candle cup + glowing warm Edison filament lantern glass!
      const lx = cu + Math.cos(a0) * radius
      const lz = cv + Math.sin(a0) * radius
      detail.block(lx, wheelY + 0.07, lz, 0.09, 0.06, 0.09, 0xc99c58, pbr.brushedBronze, 0, 0, 0, cylGeo)
      detail.block(lx, wheelY + 0.2, lz, 0.11, 0.22, 0.11, 0xffe4a0, glow, 0, 0, 0, cylGeo)
    }
  }
}

function buildWorldBeerMuseum(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  atlasAnchors: OscSignAtlas,
) {
  const kH = 4.04

  // A. Full-Length European Pub Timber & Dark-Iron Entrance Beam + World Beer Museum Fascia
  //    (u = 7.4, v in [-50.6, -14.4], generous 3.24 m walk-in archway headroom!)
  main.block(7.4, -2.34, -32.5, 0.42, 0.88, 36.2, 0x6b4832, pbr.walnut)
  main.block(7.4, -2.79, -32.5, 0.46, 0.05, 36.1, 0xffffff, pbr.darkCharcoalFrame)
  detail.block(7.16, -1.89, -32.5, 0.06, 0.04, 35.8, 0xffe4a8, glow)
  // Twin proud hero fascias spanning the south & north walk-in archways (facing west -u!)
  atlasAnchors.stamp('beerMuseumFascia', 7.15, -2.34, -24.0, -halfPi)
  atlasAnchors.stamp('beerMuseumFascia', 7.15, -2.34, -41.0, -halfPi)

  // B. Recessed Oak-Slatted Ceiling Coffers + Glowing 2700K Perimeter Coves + 4 Wagon-Wheel Chandeliers
  //    (Matching b1f_north_world_beer_museum_01.jpg!)
  for (const [cu, cv] of [
    [13.6, -21.0],
    [13.6, -32.5],
    [13.6, -44.0],
    [22.4, -32.5],
  ] as const) {
    const cw = cu > 18 ? 4.0 : 6.6
    const cd = 8.4
    // Recessed oak-slatted coffer drop frame & warm backlit cove border
    main.block(cu, CEIL_Y - 0.1, cv, cw, 0.08, cd, 0x8a613c, pbr.walnut)
    for (let s = -cd * 0.44; s <= cd * 0.44; s += 0.52) {
      detail.block(cu, CEIL_Y - 0.155, cv + s, cw - 0.3, 0.036, 0.18, 0xc89e6c, pbr.warmOak)
    }
    // Warm 2700K indirect cove bars framing all 4 sides cleanly outside & below coffer rim
    detail.block(cu - cw * 0.5 - 0.06, CEIL_Y - 0.16, cv, 0.06, 0.036, cd + 0.16, 0xffe4a4, glow)
    detail.block(cu + cw * 0.5 + 0.06, CEIL_Y - 0.16, cv, 0.06, 0.036, cd + 0.16, 0xffe4a4, glow)
    detail.block(cu, CEIL_Y - 0.16, cv - cd * 0.5 - 0.06, cw + 0.02, 0.036, 0.06, 0xffe4a4, glow)
    detail.block(cu, CEIL_Y - 0.16, cv + cd * 0.5 + 0.06, cw + 0.02, 0.036, 0.06, 0xffe4a4, glow)
    if (cu < 18) buildWagonWheelChandelier(main, detail, pbr, cu, cv)
  }

  // C. Grey Stone-Brick Piers, Tavern Enclosure Walls, Crimson Bar Back-Wall & Brass Draft Counters
  const crests = ['beerCrestA', 'beerCrestB', 'beerCrestC'] as const
  let brickIdx = 0

  for (const f of gfoNorthB1Fixtures) {
    const cu = (f.u0 + f.u1) * 0.5
    const cv = (f.v0 + f.v1) * 0.5
    const du = f.u1 - f.u0
    const dv = f.v1 - f.v0

    if (f.kind === 'beerEntryPier') {
      // Grey stone-brick entrance piers with oak wainscoting base & bronze sconce
      main.block(cu, BASE_Y + kH * 0.5, cv, du - 0.04, kH, dv - 0.04, 0x9b968e, pbr.travertine)
      main.block(cu, BASE_Y + 0.55, cv, du + 0.02, 1.08, dv + 0.02, 0x724e36, pbr.walnut)
      // Warm European lantern sconce on concourse face (-u)
      detail.block(f.u0 - 0.12, BASE_Y + 2.15, cv, 0.18, 0.34, 0.18, 0xffdf9a, glow, 0, 0, 0, cylGeo)
      detail.block(f.u0 - 0.05, BASE_Y + 2.15, cv, 0.1, 0.42, 0.24, 0xffffff, pbr.darkCharcoalFrame)
    } else if (f.kind === 'beerWall') {
      // Dark-oak wainscoting lower half + warm plaster upper wall + framed brewery crests
      main.block(cu, BASE_Y + kH * 0.5, cv, du - 0.04, kH, dv - 0.04, 0xe2d5c0, pbr.champagneLimestone)
      const inSign = f.front === '-v' ? -1 : 1
      const faceV = inSign < 0 ? f.v0 - 0.02 : f.v1 + 0.02
      main.block(cu, BASE_Y + 0.62, faceV, du - 0.1, 1.24, 0.08, 0x744e34, pbr.walnut)
      for (let pu = 10.5; pu <= 22.5; pu += 4.0) {
        atlasAnchors.stamp(
          crests[Math.abs(Math.round(pu)) % 3],
          pu,
          BASE_Y + 2.22,
          faceV + inSign * 0.055,
          inSign < 0 ? pi : 0,
        )
      }
    } else if (f.kind === 'beerBrickPier') {
      // Signature grey stone-brick masonry piers right beside the crimson bar
      // (matching b1f_north_world_beer_museum_01.jpg: grey bricks, recessed backlit
      // glassware shelf niche, mounted vintage beer plaques & dark pub flatscreen!)
      main.block(cu, BASE_Y + kH * 0.5, cv, du - 0.04, kH, dv - 0.04, 0x9c9890, pbr.travertine)
      // Subtle horizontal stone course bands
      for (let by = BASE_Y + 0.4; by < CEIL_Y - 0.2; by += 0.46) {
        detail.block(cu, by, cv, du, 0.03, dv, 0x7e7a72, solid)
      }
      // Illuminated recessed glassware display niche on the west dining face (-u)
      main.block(f.u0 - 0.025, BASE_Y + 1.55, cv, 0.06, 1.32, 0.92, 0x3b3530, pbr.darkCharcoalFrame)
      detail.block(f.u0 - 0.08, BASE_Y + 2.12, cv, 0.036, 0.036, 0.84, 0xffe4a2, glow)
      for (const sy of [BASE_Y + 1.22, BASE_Y + 1.66]) {
        detail.block(f.u0 - 0.115, sy, cv, 0.1, 0.03, 0.82, 0xd8b88a, pbr.warmOak)
        for (const gv of [-0.24, 0, 0.24]) {
          detail.block(f.u0 - 0.12, sy + 0.13, cv + gv, 0.08, 0.2, 0.08, 0xefe9dc, pbr.clearGlass, 0, 0, 0, cylGeo)
        }
      }
      // Mounted pub flatscreen above the glass niche + vintage beer crest plaque on south/north side
      detail.block(f.u0 - 0.08, BASE_Y + 2.75, cv, 0.07, 0.72, 1.18, 0x1d2024, steel)
      const crestId = crests[brickIdx++ % 3]
      atlasAnchors.stamp(crestId, cu, BASE_Y + 2.05, f.v1 + 0.035, 0)
      atlasAnchors.stamp(crestId, cu, BASE_Y + 2.05, f.v0 - 0.035, pi)
    } else if (f.kind === 'beerBackBar') {
      // Iconic deep crimson/burgundy bar back-wall with arched walnut mirror moldings,
      // backlit bottle gallery shelves, and draft tap menu board!
      main.block(cu, BASE_Y + kH * 0.5, cv, du - 0.06, kH, dv - 0.06, 0x7e1e26, solid)
      // Dark-walnut lower wainscoting & upper cornice soffit
      main.block(f.u0 - 0.02, BASE_Y + 0.56, cv, 0.14, 1.12, dv - 0.2, 0x603c26, pbr.walnut)
      main.block(f.u0 - 0.08, CEIL_Y - 0.26, cv, 0.28, 0.44, dv - 0.1, 0x563622, pbr.walnut)
      detail.block(f.u0 - 0.22, CEIL_Y - 0.49, cv, 0.06, 0.036, dv - 0.4, 0xffe098, glow)
      // Backlit craft-beer bottle & glassware shelving bays along the crimson back-bar
      for (const bayV of [-25.4, -39.6]) {
        // Warm glowing amber bottle backdrop
        main.block(f.u0 - 0.03, BASE_Y + 1.92, bayV, 0.06, 1.48, 8.8, 0xffd27a, glow)
        // Dark walnut mirror-arch frame mullions
        for (let mv = bayV - 4.4; mv <= bayV + 4.41; mv += 2.2) {
          main.block(f.u0 - 0.08, BASE_Y + 2.15, mv, 0.16, 2.1, 0.16, 0x623e28, pbr.walnut)
        }
        // Three backlit tiers of craft beer bottles & tall German glassware
        for (let row = 0; row < 3; row++) {
          const sy = BASE_Y + 1.32 + row * 0.46
          main.block(f.u0 - 0.14, sy, bayV, 0.24, 0.036, 8.6, 0x784e32, pbr.walnut)
          for (let k = -8; k <= 8; k++) {
            const tint = [0x265c36, 0x8c4e1c, 0xc88c2c, 0x4a2414, 0xead8a4][Math.abs(k + row) % 5]
            detail.block(f.u0 - 0.14, sy + 0.14, bayV + k * 0.48, 0.09, 0.24, 0.09, tint, solid, 0, 0, 0, cylGeo)
          }
        }
        // Draft tap menu board above each back-bar bay
        atlasAnchors.stamp('beerTapBoard', f.u0 - 0.09, BASE_Y + 3.16, bayV, -halfPi)
      }
    } else if (f.kind === 'beerBarCounter') {
      // Crimson-wainscoted & wrought-iron scrollwork bar counter in u in [21.3, 22.4]
      // Bar stools tucked cleanly at u = 20.88; open floor u in [22.5, 24.45] for
      // bartenders standing at u = 23.45 -> ZERO waist clipping!
      const barU = 21.85
      main.block(barU, BASE_Y + 0.52, cv, 1.06, 1.02, dv - 0.2, 0x7c1f27, solid)
      // Cream & dark-iron scrollwork decorative apron panel on west customer face
      main.block(barU - 0.54, BASE_Y + 0.52, cv, 0.04, 0.84, dv - 0.5, 0xf2e8d4, pbr.champagneLimestone)
      for (let sv = f.v0 + 0.8; sv <= f.v1 - 0.8; sv += 1.05) {
        detail.block(barU - 0.57, BASE_Y + 0.52, sv, 0.036, 0.82, 0.05, 0xffffff, pbr.darkCharcoalFrame)
      }
      // Dark-walnut overhanging bar top + brass footrail
      main.block(barU - 0.05, BASE_Y + 1.06, cv, 1.24, 0.072, dv - 0.1, 0x5c3a24, pbr.walnut)
      detail.block(barU - 0.72, BASE_Y + 0.18, cv, 0.045, 0.045, dv - 0.6, 0xd8ae62, pbr.brushedBronze)

      // Gleaming Brass Draft-Beer Tap Towers + Tiffany Amber Bar Lamps!
      for (const tv of [-2.8, 0, 2.8]) {
        const towerV = cv + tv
        // Twin vertical brass tap columns + horizontal brass draft bridge
        detail.block(barU + 0.18, BASE_Y + 1.38, towerV - 0.52, 0.12, 0.58, 0.12, 0xe4b85e, pbr.brushedBronze, 0, 0, 0, cylGeo)
        detail.block(barU + 0.18, BASE_Y + 1.38, towerV + 0.52, 0.12, 0.58, 0.12, 0xe4b85e, pbr.brushedBronze, 0, 0, 0, cylGeo)
        detail.block(barU + 0.18, BASE_Y + 1.62, towerV, 0.14, 0.14, 1.36, 0xe8be68, pbr.brushedBronze)
        for (const tapOff of [-0.36, -0.12, 0.12, 0.36]) {
          detail.block(barU + 0.06, BASE_Y + 1.56, towerV + tapOff, 0.12, 0.04, 0.04, 0xf2cc78, pbr.brushedBronze)
          detail.block(barU + 0.02, BASE_Y + 1.72, towerV + tapOff, 0.036, 0.18, 0.036, 0x262220, solid)
        }
      }
      // Warm Tiffany-style amber glass bar lamps flanking the draft towers
      for (const lv of [-4.6, 4.6]) {
        detail.block(barU - 0.18, BASE_Y + 1.24, cv + lv, 0.06, 0.32, 0.06, 0xd8ae62, pbr.brushedBronze, 0, 0, 0, cylGeo)
        detail.block(barU - 0.18, BASE_Y + 1.44, cv + lv, 0.28, 0.18, 0.28, 0xffcc68, glow, 0, 0, 0, sphereGeo)
      }
      // Classic dark-walnut bentwood bar stools tucked cleanly along west edge (u = 20.92)
      for (let sv = f.v0 + 1.0; sv <= f.v1 - 1.0; sv += 1.25) {
        detail.block(20.92, BASE_Y + 0.74, sv, 0.38, 0.05, 0.38, 0x623e26, pbr.walnut, 0, 0, 0, cylGeo)
        detail.block(20.92, BASE_Y + 0.37, sv, 0.06, 0.72, 0.06, 0x422a1c, pbr.walnut, 0, 0, 0, cylGeo)
        detail.block(20.75, BASE_Y + 0.96, sv, 0.05, 0.42, 0.34, 0x563622, pbr.walnut)
      }
    } else if (f.kind === 'beerTable') {
      // Walk-around pale-oak European pub dining table + 4 dark slatted wood chairs
      // + crimson paper placemats, white ceramic plates & tall amber pilsner glasses!
      main.block(cu, BASE_Y + 0.73, cv, 1.18, 0.052, 1.72, 0xe8cca0, pbr.warmOak)
      for (const dv of [-0.56, 0.56]) {
        detail.block(cu, BASE_Y + 0.36, cv + dv, 0.12, 0.7, 0.12, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      }
      // Four dark slatted pub chairs tucked cleanly inside collider
      for (const side of [-1, 1] as const) {
        for (const dv of [-0.46, 0.46]) {
          const xu = cu + side * 0.88
          detail.block(xu, BASE_Y + 0.44, cv + dv, 0.42, 0.048, 0.42, 0xb68a5c, pbr.warmOak)
          detail.block(xu + side * 0.19, BASE_Y + 0.7, cv + dv, 0.048, 0.48, 0.4, 0x6c4228, pbr.walnut)
          detail.block(xu, BASE_Y + 0.21, cv + dv, 0.06, 0.42, 0.06, 0x5a3620, pbr.walnut)
          // Crimson placemat, crisp white plate & tall amber European pilsner glass!
          detail.block(cu + side * 0.32, BASE_Y + 0.762, cv + dv, 0.34, 0.008, 0.44, 0x8e242c, solid)
          detail.block(cu + side * 0.32, BASE_Y + 0.778, cv + dv, 0.22, 0.022, 0.22, 0xf8f6f0, solid, 0, 0, 0, cylGeo)
          detail.block(cu + side * 0.14, BASE_Y + 0.86, cv + dv + 0.12, 0.075, 0.2, 0.075, 0xe8b242, solid, 0, 0, 0, cylGeo)
        }
      }
    }
  }
}

// ----------------------------------------------------------------------------
// 6. Verified North B1 Neighbors (世界のワイン博物館, グリルケラー,
//    stocked bright セブン-イレブン, ココカラファイン, アイシティ)
// ----------------------------------------------------------------------------

function buildNorthB1Neighbors(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  atlasShops: OscSignAtlas,
) {
  const kH = 4.04
  const rng = random(20261215)

  for (const f of gfoNorthB1Fixtures) {
    if (f.kind !== 'boutiqueShop' && f.kind !== 'sevenEleven') continue
    const t = f.tenant!
    const dir = f.front === '+u' ? 1 : -1 // +1 faces +u east, -1 faces -u west
    const rotY = dir > 0 ? halfPi : -halfPi
    const v0 = f.v0 + 0.04
    const v1 = f.v1 - 0.04
    const span = v1 - v0
    const cv = (v0 + v1) * 0.5
    const frontU = dir > 0 ? f.u1 - 0.04 : f.u0 + 0.04
    const backU = dir > 0 ? f.u0 + 0.04 : f.u1 - 0.04
    const fullDepth = Math.abs(frontU - backU)
    const recessDepth = f.kind === 'sevenEleven' ? 5.2 : Math.min(3.0, fullDepth * 0.34)
    const coreDepth = Math.max(1.2, fullDepth - recessDepth - 0.08)
    const coreCenterU = backU + dir * (coreDepth * 0.5)
    const recessWallU = backU + dir * coreDepth

    const isBrightShop = t.style === 'sevenEleven' || t.style === 'cocokaraFine' || t.style === 'eyecity'
    const frameMat = isBrightShop
      ? pbr.champagneLimestone
      : t.style === 'wineMuseum' || t.style === 'grillKeller'
        ? pbr.walnut
        : pbr.darkCharcoalFrame
    const frameTint = isBrightShop ? 0xf7f6f2 : 0x9c785c

    // 1. Rear solid back-of-house core (leaves deep open shop interior & behind-counter floor!)
    main.block(coreCenterU, BASE_Y + kH * 0.5, cv, coreDepth, kH, span, isBrightShop ? 0xf6f5f2 : 0xebe5da, pbr.champagneLimestone)

    // 2. Side demising pilasters framing storefront mouth
    const pilasterW = 0.36
    const pilCenterU = frontU - dir * (recessDepth * 0.5 + 0.03)
    for (const s of [-1, 1] as const) {
      const pv = cv + s * (span * 0.5 - pilasterW * 0.5)
      main.block(pilCenterU, BASE_Y + 1.5, pv, recessDepth, 3.0, pilasterW, frameTint, frameMat)
    }

    // 3. Upper Fascia Beam + Proud OscSignAtlas Fascia + Recessed Cove (strictly disjoint Y tiers!)
    const fasciaY = -2.56
    main.block(frontU - dir * 0.16, fasciaY, cv, 0.24, 0.82, span, frameTint, frameMat)
    atlasShops.stamp(`fascia_${f.id}`, frontU - dir * 0.008, fasciaY, cv, rotY)
    detail.block(frontU - dir * 0.06, -2.125, cv, 0.036, 0.028, span - 0.4, isBrightShop ? 0xf8fbff : 0xffe8ba, glow)
    main.block(frontU - dir * 0.18, -1.96, cv, 0.28, 0.26, span, 0xf4f2ec, pbr.matteWhiteCeiling)

    // 4. Projecting Blade Sign mounted at y = -2.92 (3.08 m clear headroom, paired FrontSide!)
    if (t.bladeText) {
      const bv = v1 - 0.55
      const bu = frontU + dir * 0.52
      detail.block(frontU + dir * 0.14, -2.92, bv, 0.32, 0.04, 0.04, 0xffffff, pbr.darkCharcoalFrame)
      detail.block(bu, -2.92, bv, 0.78, 0.58, 0.064, 0xffffff, pbr.darkCharcoalFrame)
      atlasShops.stamp(`blade_${f.id}`, bu, -2.92, bv + 0.048, 0)
      atlasShops.stamp(`blade_${f.id}`, bu, -2.92, bv - 0.048, pi)
    }

    const innerSpan = span - pilasterW * 2 - 0.1

    // 5A. Stocked Bright 7-Eleven Convenience Store (full glazed frontage, bright 5000K interior,
    //     refrigerated drink coolers, colorful multi-tier snack/bento shelving & checkout counter!)
    if (f.kind === 'sevenEleven') {
      // Bright daylight-white ceiling wash grids inside 7-Eleven
      for (const gu of [recessWallU + dir * 1.4, recessWallU + dir * 3.4]) {
        detail.block(gu, -2.98, cv, 0.72, 0.032, innerSpan - 0.8, 0xf8fbff, glow)
      }
      // Glazed storefront panes flanking wide central automatic entrance mouth
      for (const side of [-1, 1] as const) {
        const winV = cv + side * (innerSpan * 0.34)
        const winSpan = innerSpan * 0.3
        main.block(frontU - dir * 0.08, BASE_Y + 1.48, winV, 0.04, 2.94, winSpan, 0xffffff, pbr.clearGlass)
        main.block(frontU - dir * 0.08, BASE_Y + 0.16, winV, 0.12, 0.32, winSpan, 0xf2f4f6, solid)
      }
      // Rear wall: illuminated refrigerated beverage & bento coolers!
      const coolerU = recessWallU + dir * 0.38
      main.block(coolerU, BASE_Y + 1.12, cv, 0.64, 2.24, innerSpan - 0.4, 0xf4f8fc, solid)
      detail.block(coolerU + dir * 0.34, BASE_Y + 2.18, cv, 0.04, 0.04, innerSpan - 0.8, 0xf2f9ff, glow)
      for (let row = 0; row < 4; row++) {
        const sy = BASE_Y + 0.48 + row * 0.42
        detail.block(coolerU + dir * 0.26, sy, cv, 0.22, 0.03, innerSpan - 0.6, 0xe8eef4, solid)
        for (let k = 0; k < 22; k++) {
          const bv = cv - (innerSpan - 1.2) * 0.5 + ((k + 0.5) * (innerSpan - 1.2)) / 22
          const col = [0x2ea660, 0x3b88d8, 0xf2a830, 0xe24238, 0xf4f0e4, 0x705038][(k + row) % 6]
          detail.block(coolerU + dir * 0.28, sy + 0.14, bv, 0.12, 0.22, 0.24, col, solid)
        }
      }
      // Two bright stocked mid-store merchandise shelving gondolas (leaving checkout zone clear!)
      for (const gv of [cv - 5.4, cv + 5.4]) {
        const gondolaU = recessWallU + dir * 2.55
        main.block(gondolaU, BASE_Y + 0.78, gv, 1.05, 1.56, 5.2, 0xf6f6f2, solid)
        for (let row = 0; row < 3; row++) {
          const sy = BASE_Y + 0.38 + row * 0.42
          for (let k = 0; k < 10; k++) {
            const iv = gv - 2.2 + (k / 9) * 4.4
            const col = [0xf47b20, 0x269c5a, 0xe8483c, 0xf5d648, 0x4288cc, 0xf7f2e8][Math.floor(rng() * 6)]
            detail.block(gondolaU + dir * 0.56, sy + 0.12, iv, 0.16, 0.2, 0.32, col, solid)
          }
        }
      }
      // Clean white checkout counter in central bay (u = frontU - 0.68 -> clerk stands cleanly at -25.65!)
      const checkU = frontU - dir * 0.62
      main.block(checkU, BASE_Y + 0.49, cv, 0.62, 0.94, 4.4, 0xf6f6f2, solid)
      main.block(checkU, BASE_Y + 0.99, cv, 0.7, 0.06, 4.48, 0xe8d4b0, pbr.warmOak)
      detail.block(checkU, BASE_Y + 1.18, cv - 0.8, 0.34, 0.26, 0.42, 0x2c3036, solid)
      detail.block(checkU, BASE_Y + 1.24, cv + 1.1, 0.42, 0.4, 0.52, 0xd8dce0, pbr.brushedAluminum) // 7-Cafe brewer
      continue
    }

    // 5B. Standard Verified North B1 Boutiques (世界のワイン博物館, グリルケラー, ココカラファイン, アイシティ)
    detail.block(
      (recessWallU + frontU) * 0.5,
      -3.0,
      cv,
      Math.max(0.5, recessDepth - 0.6),
      0.032,
      innerSpan - 0.4,
      isBrightShop ? 0xf6faff : 0xffe4aa,
      glow,
    )

    // Front counter sits strictly near frontU (depth 0.56 m), leaving >= 1.5 m clear pocket behind for staff!
    const counterU = frontU - dir * 0.42
    main.block(counterU, BASE_Y + 0.49, cv, 0.58, 0.94, innerSpan - 0.4, frameTint, frameMat)
    main.block(
      counterU,
      BASE_Y + 0.99,
      cv,
      0.66,
      0.06,
      innerSpan - 0.32,
      isBrightShop ? 0xf8f8f5 : 0xebd0a6,
      isBrightShop ? pbr.champagneLimestone : pbr.warmOak,
    )
    detail.block(counterU + dir * 0.31, BASE_Y + 0.045, cv, 0.036, 0.04, innerSpan - 0.6, isBrightShop ? 0xf0f8ff : 0xffe2a2, glow)

    // Back-wall display shelving strictly against recessWallU (clear of recessed staff mid-bay!)
    const shelfU = recessWallU + dir * 0.18
    const shelfRows = t.style === 'wineMuseum' || t.style === 'cocokaraFine' ? 4 : 3
    for (let row = 0; row < shelfRows; row++) {
      const sy = BASE_Y + 0.92 + row * 0.46
      main.block(shelfU, sy, cv, 0.28, 0.036, innerSpan - 0.8, isBrightShop ? 0xf4f6f8 : 0x7a5032, isBrightShop ? solid : pbr.walnut)
      detail.block(shelfU + dir * 0.1, sy - 0.026, cv, 0.02, 0.018, innerSpan - 1.0, isBrightShop ? 0xf2faff : 0xffdf9a, glow)
      const count = Math.min(18, Math.max(8, Math.round(innerSpan * 0.9)))
      for (let k = 0; k < count; k++) {
        const iv = cv - (innerSpan - 1.4) * 0.5 + ((k + 0.5) * (innerSpan - 1.4)) / count
        const col =
          t.style === 'wineMuseum'
            ? [0x581624, 0x264c32, 0xc8a454, 0x3c121a][k % 4]
            : t.style === 'cocokaraFine'
              ? [0x38b478, 0xf498b2, 0x52a8e4, 0xf6f4ec, 0xf2c848][k % 5]
              : t.style === 'eyecity'
                ? [0x3b9ce0, 0xf4f8fc, 0x72c2f0, 0xd8eaf6][k % 4]
                : [0xc88444, 0xe8c488, 0x623e28, 0xf4ece0][k % 4]
        detail.block(shelfU + dir * 0.04, sy + 0.14, iv, 0.12, 0.22, 0.2, col, solid, 0, 0, 0, cylGeo)
      }
    }

    if (t.style === 'wineMuseum') {
      // Signature European oak wine barrels flanking the recessed cellar facade!
      for (const bv of [v0 + 0.95, v1 - 0.95]) {
        detail.block(frontU - dir * 0.48, BASE_Y + 0.46, bv, 0.66, 0.92, 0.66, 0x7c5234, pbr.walnut, 0, 0, 0, cylGeo)
        detail.block(frontU - dir * 0.48, BASE_Y + 0.24, bv, 0.68, 0.05, 0.68, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
        detail.block(frontU - dir * 0.48, BASE_Y + 0.68, bv, 0.68, 0.05, 0.68, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      }
    } else if (t.style === 'eyecity' || t.style === 'cocokaraFine') {
      // Bright glass display showcases on countertop
      main.block(counterU, BASE_Y + 1.28, cv, 0.48, 0.5, innerSpan - 2.0, 0xffffff, pbr.clearGlass)
      main.block(counterU, BASE_Y + 1.54, cv, 0.52, 0.036, innerSpan - 1.94, 0xd4dae0, pbr.brushedAluminum)
    } else if (t.style === 'grillKeller') {
      // Warm copper exhaust canopy glow inside Grill Keller open grill window
      main.block(recessWallU + dir * 0.72, BASE_Y + 2.38, cv, 1.0, 0.56, innerSpan - 2.4, 0xb87a48, pbr.brushedBronze)
      detail.block(recessWallU + dir * 0.72, BASE_Y + 2.08, cv, 0.72, 0.04, innerSpan - 2.8, 0xffd07a, glow)
    }
  }
}

// ----------------------------------------------------------------------------
// 7. Public Scene Builder Entry Point: gfoNorthB1Art(scene)
// ----------------------------------------------------------------------------

export function gfoNorthB1Art(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const { atlasAnchors, atlasShops } = createGfoNorthB1Atlases()

  const mainGroup = new T.Group()
  mainGroup.name = 'Grand Front Osaka North B1 Main'
  mainGroup.position.set(northWing.x, 0, northWing.z)
  mainGroup.rotation.y = northWing.yaw

  const detailGroup = new T.Group()
  detailGroup.name = 'Grand Front Osaka North B1 Details'
  detailGroup.position.set(northWing.x, 0, northWing.z)
  detailGroup.rotation.y = northWing.yaw

  scene.add(mainGroup, detailGroup)

  const mainBatch = new Batch(mainGroup)
  const detailBatch = new Batch(detailGroup)

  buildFloorSystem(mainBatch, pbr)
  buildCeilingAndPerimeter(mainBatch, detailBatch, pbr, atlasShops)
  buildEventLab(mainBatch, detailBatch, pbr, atlasAnchors)
  buildWorldBeerMuseum(mainBatch, detailBatch, pbr, atlasAnchors)
  buildNorthB1Neighbors(mainBatch, detailBatch, pbr, atlasShops)

  mainBatch.finish(115)
  detailBatch.finish(74)
  atlasAnchors.flush(mainGroup, 110)
  atlasShops.flush(mainGroup, 110)

  // Strict per-floor visibility guard (y = -6, dy = 4.6 -> culls cleanly on 1F+)
  // NORTH_B1_RING world AABB: x in [15.42, 153.24], z in [-499.69, -296.45]
  return oscFloorVisibility({
    floorY: GFO_NORTH_B1_Y,
    x0: 14,
    x1: 155,
    z0: -501,
    z1: -295,
    pad: 72,
    dy: 4.6,
    detailPad: 48,
    detailDy: 3.8,
  }).attach(mainGroup, detailGroup)
}
