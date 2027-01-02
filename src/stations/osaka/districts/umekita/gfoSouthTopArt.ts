import * as T from 'three'
import { Batch, glow, label, onResetArt, random, solid, steel } from '../../../../core/art.ts'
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
import {
  GFO_SLAB_METRICS,
  SOUTH_9F_TERRACE_RING,
  SOUTH_TOWER_A_RING,
  SOUTH_UPPER_RING,
  southWing,
} from './gfoCoreLayout.ts'
import {
  boxToRingUV,
  GFO_SOUTH_7F_BODEGA_BOUNDS,
  GFO_SOUTH_7F_HAKUUNDAI_BOUNDS,
  GFO_SOUTH_7F_RUBIN_BOUNDS,
  GFO_SOUTH_7F_Y,
  GFO_SOUTH_8F_GIMPEI_BOUNDS,
  GFO_SOUTH_8F_Y,
  GFO_SOUTH_9F_COSMOPOLITAN_BOUNDS,
  GFO_SOUTH_9F_INDOOR_CEILING_Y,
  GFO_SOUTH_9F_OFFICE_GATES_V,
  GFO_SOUTH_9F_PAVILION,
  GFO_SOUTH_9F_SKYLOBBY_BOUNDS,
  GFO_SOUTH_9F_TERRACE_OUTER_EDGES,
  GFO_SOUTH_9F_TERRACE_PORTALS,
  GFO_SOUTH_9F_Y,
  GFO_SOUTH_TOP_CEILINGS,
  GFO_SOUTH_TOP_COLUMNS_UV,
  GFO_SOUTH_TOP_ESCALATORS,
  GFO_SOUTH_TOP_FIXTURES,
  GFO_SOUTH_TOP_LIFT_SHAFTS,
  GFO_SOUTH_TOP_SHOPS,
  southToWorld,
  type GfoDoorPortalSpec,
  type GfoFaceDir,
  type GfoSouthTopShopSpec,
} from './gfoSouthTopLayout.ts'
import { greeneryKit } from './parkFlora.ts'

// ============================================================================
// Phase 2A — Grand Front Osaka South 7F–9F 4K Twilight Architectural Art
//   (2026-12-15 18:18 JST)
//
// 4K Rendering, Shader, VRAM & Coplanar Guardrails:
//   - ZERO new custom onBeforeCompile WebGL shaders (`resident === 124`):
//     strictly reuses oscRetailPbr(), OscSignAtlas (3 packed FrontSide atlases,
//     <= 2048 x 1600 each), greeneryKit(scene), umedaHangingSign(), and
//     core/art.ts (solid, steel, glow). NEVER imports core/art.ts glass!
//   - Strictly FrontSide-only meshes & materials across 7F, 8F, 9F Indoor & 9F
//     Open-Sky Terrace Garden.
//   - World-meter tiled floor & ceiling UVs (0 UV stretch on ShapeGeometry!).
//   - Strictly disjoint vertical strata (ZERO coplanar overlaps!):
//       floor overlay = Y + 0.020, zone wood/slate/stone path = Y + 0.026,
//       secondary deck accent = Y + 0.030, structures start at Y + 0.034.
//   - 7F ceiling = 29.08, 8F ceiling = 32.58, 9F Indoor Tower A ceiling = 37.80;
//     9F Outdoor 南館テラスガーデン has ZERO OVERHEAD ROOF/SLAB (100% open sky!).
//   - Never double-darkens PBR (matteWhiteCeiling x targetHex; walnut >= 0xb89e84;
//     warmOak >= 0xd4be9e).
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const sides = [-1, 1] as const

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const fineCylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 32)
const sphereGeo = new T.SphereGeometry(0.5, 16, 12)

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

/** Strictly FrontSide frameless clear-glass balustrade (0 DoubleSide, 0 coplanar). */
function addFramelessGlassRail(
  b: Batch,
  pbr: OscRetailPbrPalette,
  u0: number,
  y: number,
  v0: number,
  u1: number,
  v1: number,
  height = 1.12,
  shoeTint = 0xd8d2c6,
) {
  const len = Math.hypot(u1 - u0, v1 - v0)
  if (len < 0.08) return
  const yaw = Math.atan2(v0 - v1, u1 - u0)
  const cu = (u0 + u1) * 0.5
  const cv = (v0 + v1) * 0.5
  b.block(cu, y + 0.078, cv, len, 0.086, 0.088, shoeTint, pbr.brushedAluminum, yaw)
  const glassH = height - 0.172
  b.block(cu, y + 0.126 + glassH * 0.5, cv, Math.max(0.04, len - 0.03), glassH, 0.036, 0xffffff, pbr.clearGlass, yaw)
  b.block(cu, y + height - 0.022, cv, len + 0.015, 0.042, 0.056, 0xd8dce0, pbr.brushedAluminum, yaw)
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

// ----------------------------------------------------------------------------
// 1. Custom 4K Signage & Artwork Painters (Packed Into 3 Per-Floor OscSignAtlas)
// ----------------------------------------------------------------------------

function drawUmekitaDiningGuideBoard(c: Ink, w: number, h: number, floorLabel: string) {
  // Exact visual homage to 7f_8f_south_umekita_dining_corridor_01.jpg!
  c.fillStyle = '#f5f2ea'
  c.fillRect(0, 0, w, h)
  // Dark outer frame
  c.strokeStyle = '#1f1d1b'
  c.lineWidth = Math.max(6, h * 0.04)
  c.strokeRect(3, 3, w - 6, h - 6)

  // Left cream panel with dark pill header + chef silhouette emblem + 11:00~23:00
  c.fillStyle = '#23201d'
  c.fillRect(w * 0.04, h * 0.1, w * 0.28, h * 0.13)
  label(c, '南館7階・8階・9階', w * 0.18, h * 0.165, h * 0.078, '#ffffff', 740, 'center', w * 0.25)

  // Circular UMEKITA DINING chef emblem
  const cx = w * 0.18
  const cy = h * 0.43
  const cr = h * 0.17
  c.strokeStyle = '#23201d'
  c.lineWidth = Math.max(3, h * 0.015)
  c.beginPath()
  c.arc(cx, cy, cr, 0, pi * 2)
  c.stroke()
  // Chef toque silhouette inside emblem
  c.fillStyle = '#23201d'
  c.beginPath()
  c.arc(cx + cr * 0.08, cy - cr * 0.18, cr * 0.34, 0, pi * 2)
  c.fill()
  c.fillRect(cx - cr * 0.18, cy - cr * 0.1, cr * 0.5, cr * 0.62)

  label(c, 'UMEKITA DINING', cx, h * 0.68, h * 0.082, '#23201d', 780, 'center', w * 0.28)
  label(c, '11:00 ~ 23:00', cx, h * 0.82, h * 0.105, '#23201d', 820, 'center', w * 0.28)

  // Center appetizing culinary collage grid (4 warm color-blocked culinary photos)
  const tiles: readonly [number, number, number, number, string, string][] = [
    [0.35, 0.11, 0.28, 0.36, '#7a3420', 'TAPAS & BRASSERIE'],
    [0.65, 0.11, 0.31, 0.36, '#963b22', 'WOOD-FIRED PIZZA'],
    [0.35, 0.51, 0.28, 0.38, '#5a2e1c', 'YAKINIKU & GRILL'],
    [0.65, 0.51, 0.31, 0.38, '#3f2e24', 'STEAK & TERRACE'],
  ]
  for (const [tx, ty, tw, th, bg, cap] of tiles) {
    c.fillStyle = bg
    c.fillRect(w * tx, h * ty, w * tw, h * th)
    // Stylized plated dish highlight
    c.fillStyle = '#e8c488'
    c.beginPath()
    c.arc(w * (tx + tw * 0.5), h * (ty + th * 0.45), h * 0.1, 0, pi * 2)
    c.fill()
    c.fillStyle = '#c85028'
    c.beginPath()
    c.arc(w * (tx + tw * 0.5), h * (ty + th * 0.45), h * 0.065, 0, pi * 2)
    c.fill()
    label(c, cap, w * (tx + tw * 0.5), h * (ty + th * 0.84), h * 0.055, '#fff6e4', 700, 'center', w * tw * 0.9)
  }
  label(c, floorLabel, w * 0.8, h * 0.94, h * 0.055, '#4c4238', 680, 'center', w * 0.34)
}

function drawLaBodegaFrieze(c: Ink, w: number, h: number) {
  // Exact match to 7f_south_umekita_dining_labodega_03.jpg:
  // Warm cream illuminated band with dark "LABODEGA" and signature cerulean-blue "A"!
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#f2e8cc')
  grad.addColorStop(0.5, '#fff8e2')
  grad.addColorStop(1, '#e8dcbe')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#2d241b'
  c.fillRect(0, 0, w, Math.max(4, h * 0.1))
  c.fillRect(0, h - Math.max(4, h * 0.1), w, Math.max(4, h * 0.1))

  // Single crisp "LABODEG" + cobalt-blue "A" per curved chord segment (exact aspect match, 0 overlap)
  const cx = w * 0.5
  const span = w * 0.84
  label(c, 'LABODEG', cx - span * 0.06, h * 0.54, h * 0.62, '#1d1c1a', 760, 'center', span * 0.82)
  label(c, 'A', cx + span * 0.4, h * 0.54, h * 0.62, '#2268a8', 820, 'center', span * 0.16)
}

function drawHakuundaiNoren(c: Ink, w: number, h: number) {
  // Exact match to 7f_south_umekita_dining_hakuundai_04.jpg:
  // Rich crimson-vermilion fabric noren with subtle vertical slit lines & bold white-outlined brush kanji!
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#b51814')
  grad.addColorStop(0.5, '#cc1f19')
  grad.addColorStop(1, '#a81410')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  // Subtle vertical cloth panel seam slits
  c.fillStyle = 'rgba(42, 6, 4, 0.55)'
  for (let i = 1; i < 6; i++) {
    c.fillRect((w * i) / 6 - 2, h * 0.18, 4, h * 0.82)
  }
  c.fillStyle = '#7c100c'
  c.fillRect(0, 0, w, Math.max(4, h * 0.08))

  // Bold calligraphic 鶴橋 白雲台 (white outer glow + dark brush ink interior!)
  const drawBrush = (txt: string, tx: number, ty: number, fs: number) => {
    c.save()
    c.font = `900 ${Math.round(fs)}px "Yu Mincho", "Hiragino Mincho ProN", serif`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineWidth = Math.max(5, fs * 0.11)
    c.strokeStyle = '#f8f2e8'
    c.strokeText(txt, tx, ty)
    c.fillStyle = '#181412'
    c.fillText(txt, tx, ty)
    c.restore()
  }
  drawBrush('鶴 橋', w * 0.2, h * 0.54, h * 0.44)
  drawBrush('白 雲 台', w * 0.64, h * 0.56, h * 0.66)
}

function drawHakuundaiEasel(c: Ink, w: number, h: number) {
  c.fillStyle = '#181412'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#d4d0c8'
  c.lineWidth = Math.max(6, w * 0.03)
  c.strokeRect(4, 4, w - 8, h - 8)
  // Appetizing yakiniku bowl graphic
  c.fillStyle = '#5c2614'
  c.beginPath()
  c.arc(w * 0.58, h * 0.36, w * 0.3, 0, pi * 2)
  c.fill()
  c.fillStyle = '#9c3e20'
  c.beginPath()
  c.arc(w * 0.58, h * 0.36, w * 0.24, 0, pi * 2)
  c.fill()
  c.fillStyle = '#f6b828'
  c.beginPath()
  c.arc(w * 0.6, h * 0.35, w * 0.085, 0, pi * 2)
  c.fill()
  label(c, '鶴橋焼肉 白雲台', w * 0.5, h * 0.12, h * 0.072, '#ffd878', 800, 'center', w * 0.86)
  label(c, '月見焼肉丼・特選焼肉', w * 0.5, h * 0.72, h * 0.088, '#ffffff', 820, 'center', w * 0.86)
  label(c, 'TSURUHASHI YAKINIKU · 7F', w * 0.5, h * 0.86, h * 0.055, '#f2d49c', 640, 'center', w * 0.86)
}

function drawRubinFascia(c: Ink, w: number, h: number) {
  c.fillStyle = '#1e1d1c'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#d8b272'
  c.fillRect(0, h - Math.max(4, h * 0.07), w, Math.max(4, h * 0.07))
  label(c, 'THE CITY BAKERY', w * 0.5, h * 0.36, h * 0.38, '#ffffff', 820, 'center', w * 0.88)
  label(c, 'BRASSERIE RUBIN  ·  BAKERY & WINE BAR', w * 0.5, h * 0.74, h * 0.22, '#e6d4b2', 640, 'center', w * 0.88)
}

function drawGimpeiNoren(c: Ink, w: number, h: number) {
  c.fillStyle = '#1e2c40'
  c.fillRect(0, 0, w, h)
  c.fillStyle = 'rgba(12, 18, 28, 0.55)'
  for (let i = 1; i < 5; i++) {
    c.fillRect((w * i) / 5 - 2, h * 0.16, 4, h * 0.84)
  }
  c.strokeStyle = '#d6c6a2'
  c.lineWidth = Math.max(3, h * 0.025)
  c.strokeRect(w * 0.04, h * 0.08, w * 0.92, h * 0.84)
  label(c, '魚匠  銀平', w * 0.5, h * 0.46, h * 0.46, '#f8f3e6', 800, 'center', w * 0.84)
  label(c, 'WAKAYAMA SEAFOOD & TAI-MESHI · 8F', w * 0.5, h * 0.8, h * 0.16, '#d6c6a2', 600, 'center', w * 0.84)
}

function drawCosmopolitanFascia(c: Ink, w: number, h: number) {
  c.fillStyle = '#1c1b1a'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#c8a66e'
  c.lineWidth = Math.max(2, h * 0.025)
  c.strokeRect(w * 0.02, h * 0.08, w * 0.96, h * 0.84)
  label(c, 'THE COSMOPOLITAN', w * 0.5, h * 0.42, h * 0.36, '#faf6ee', 640, 'center', w * 0.88)
  label(c, 'GRILL   |   BAR   |   TERRACE', w * 0.5, h * 0.76, h * 0.18, '#d4b480', 560, 'center', w * 0.82)
}

function drawCosmopolitanArtwork(c: Ink, w: number, h: number) {
  // Warm modernist impasto canvas inspired by 9f_south_cosmopolitan_bar_02.jpg!
  const bg = c.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, '#c84a38')
  bg.addColorStop(0.45, '#8c3222')
  bg.addColorStop(1, '#241a16')
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  // Abstract sweeping ochre & ivory brushstrokes
  c.fillStyle = '#e8b678'
  c.beginPath()
  c.ellipse(w * 0.44, h * 0.44, w * 0.34, h * 0.22, -0.35, 0, pi * 2)
  c.fill()
  c.fillStyle = '#261b16'
  c.beginPath()
  c.ellipse(w * 0.54, h * 0.58, w * 0.28, h * 0.16, 0.2, 0, pi * 2)
  c.fill()
  c.fillStyle = '#f2d4a6'
  c.beginPath()
  c.ellipse(w * 0.32, h * 0.36, w * 0.14, h * 0.1, -0.5, 0, pi * 2)
  c.fill()
  c.strokeStyle = '#181412'
  c.lineWidth = Math.max(8, w * 0.025)
  c.strokeRect(4, 4, w - 8, h - 8)
}

function drawFamimaFascia(c: Ink, w: number, h: number) {
  c.fillStyle = '#241f1b'
  c.fillRect(0, 0, w, h)
  const stripeH = Math.max(4, h * 0.1)
  c.fillStyle = '#00a040'
  c.fillRect(0, 0, w, stripeH)
  c.fillStyle = '#009fe8'
  c.fillRect(0, h - stripeH, w, stripeH)
  label(c, 'ファミマ!!', w * 0.36, h * 0.48, h * 0.44, '#f8f6f0', 820, 'center', w * 0.52)
  label(c, 'Famima!!  ·  TOWER A 9F', w * 0.76, h * 0.5, h * 0.24, '#d8ecd8', 640, 'center', w * 0.4)
}

function drawTelecubeStrip(c: Ink, w: number, h: number, unitCode: string) {
  // Iconic blue vertical TELECUBE branding strip from 9f_south_tower_a_skylobby_01.webp!
  c.fillStyle = '#1b72b8'
  c.fillRect(0, 0, w, h)
  label(c, unitCode, w * 0.5, h * 0.08, w * 0.36, '#ffffff', 760, 'center', w * 0.88)
  c.save()
  c.translate(w * 0.5, h * 0.34)
  c.rotate(-halfPi)
  label(c, 'TELECUBE', 0, 0, w * 0.46, '#ffffff', 800, 'center', h * 0.4)
  c.restore()
}

function drawTowerAOfficeGates(c: Ink, w: number, h: number, bankTitle: string) {
  c.fillStyle = '#202226'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#b89b70'
  c.fillRect(0, 0, w, Math.max(4, h * 0.08))
  label(c, `オフィス専用 · ${bankTitle}`, w * 0.5, h * 0.4, h * 0.36, '#f6f2ea', 760, 'center', w * 0.88)
  label(c, 'TOWER A OFFICE TENANTS ONLY · SECURITY GATE', w * 0.5, h * 0.76, h * 0.2, '#d0be9e', 560, 'center', w * 0.88)
}

// ----------------------------------------------------------------------------
// 2. Shared 7F & 8F Dining Gallery Architecture & Storefront Builder
// ----------------------------------------------------------------------------

function registerDiningShopPanels(atlas: OscSignAtlas, floor: 7 | 8) {
  for (const shop of GFO_SOUTH_TOP_SHOPS) {
    if (shop.floor !== floor) continue
    const dirs: GfoFaceDir[] = shop.secondaryFront ? [shop.front, shop.secondaryFront] : [shop.front]
    for (const dir of dirs) {
      const span = dir === '+u' || dir === '-u' ? shop.v1 - shop.v0 : shop.u1 - shop.u0
      const signW = Math.min(7.2, Math.max(3.2, span - 1.2))
      const signH = 0.62
      const id = `${shop.id}-${dir}`
      if (atlas.hasPanel(id)) continue
      atlas.addPanel(
        id,
        signW,
        signH,
        (c, cw, ch) =>
          drawOscFascia(c, cw, ch, {
            title: shop.name,
            sub: shop.sub,
            bg: shop.fasciaBg,
            fg: shop.fasciaFg,
            accent: shop.accent,
          }),
        { texts: [shop.name, shop.sub] },
      )
    }
  }
}

function buildDiningFloorShell(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  floor: 7 | 8,
) {
  const { y, ceilingY, shopH } = GFO_SOUTH_TOP_CEILINGS[floor]

  // 1. World-meter tiled floor overlay (y + 0.020 -> 0 UV stretch, 0 coplanar!)
  //    7F: warm limestone dining floor; 8F: refined evening travertine-limestone!
  const floorHoles: Point[][] = []
  for (const esc of GFO_SOUTH_TOP_ESCALATORS) {
    if (esc.toFloor === floor) floorHoles.push(boxToRingUV(esc.well, 0.02))
  }
  main.block(
    0,
    y + 0.02,
    0,
    1,
    1,
    1,
    floor === 7 ? 0xeae0d0 : 0xe4dacc,
    floor === 7 ? pbr.champagneLimestone : pbr.travertine,
    0,
    -halfPi,
    0,
    makeUpShape(SOUTH_UPPER_RING, floorHoles, 3.0),
  )

  // Warm timber Wishbone-cap centerpiece medallion on 7F & 8F (u in [-12, +4], v in [-48, -26], y + 0.026)
  main.block(-4.0, y + 0.026, -37.0, 15.6, 0.004, 21.6, 0xd8be9c, pbr.warmOak)
  // Subtle bronze promenade accent strips (strictly disjoint -> 0 crossing coplanar overlap!)
  main.block(-13.6, y + 0.024, -68.0, 30.8, 0.003, 0.14, 0xb89c74, pbr.brushedBronze)
  main.block(2.0, y + 0.024, -76.0, 0.14, 0.003, 46.0, 0xb89c74, pbr.brushedBronze)

  // 2. Ceiling Underside Slab (7F = 29.08, 8F = 32.58; unified pad = 0.02 matching upper floorHoles!)
  const ceilHoles: Point[][] = []
  for (const esc of GFO_SOUTH_TOP_ESCALATORS) {
    if (esc.fromFloor === floor) ceilHoles.push(boxToRingUV(esc.well, 0.02))
  }
  for (const lf of GFO_SOUTH_TOP_LIFT_SHAFTS) {
    ceilHoles.push(boxToRingUV(lf.shaftBox, 0.04))
  }
  main.block(
    0,
    ceilingY,
    0,
    1,
    1,
    1,
    0xf4eee4,
    pbr.matteWhiteCeiling,
    0,
    halfPi,
    0,
    makeDownShape(SOUTH_UPPER_RING, ceilHoles, 3.5),
  )

  // 3. Signature Warm Dark-Timber Slatted Coffer Bays & Bright Architectural Ceiling Light Grids!
  const cofferY = ceilingY - 0.09
  const coveY = ceilingY - 0.13
  // Wishbone-cap central dining gallery slatted walnut canopy (u in [-11.5, +3.5], v in [-46, -28])
  for (let i = 0; i < 14; i++) {
    const sv = -46.0 + (i * 18.0) / 13
    detail.block(-4.0, cofferY, sv, 13.6, 0.11, 0.14, 0xc2a282, pbr.walnut)
  }
  for (const su of [-11.0, 3.0]) {
    detail.block(su, coveY, -37.0, 0.1, 0.036, 18.4, 0xfff0cc, glow)
  }
  // E-W Central Lift Boulevard walnut slat coffer (v = -68, u in [-24, +2])
  for (let i = 0; i < 16; i++) {
    const su = -23.0 + (i * 24.0) / 15
    detail.block(su, cofferY, -68.0, 0.14, 0.11, 4.4, 0xc2a282, pbr.walnut)
  }
  for (const sv of [-70.25, -65.75]) {
    detail.block(-11.0, coveY, sv, 24.4, 0.036, 0.1, 0xfff0cc, glow)
  }

  // Bright recessed linear LED ceiling troffer grid across all public corridors & open dining bays
  // (ceilingY - 0.052 bezel / ceilingY - 0.072 diffuser -> zero coplanar, zero dark ceiling!)
  const closedShops = GFO_SOUTH_TOP_SHOPS.filter((s) => s.floor === floor)
  for (const lv of [-96.0, -86.0, -76.0, -56.0, -37.0, -20.0, -8.0]) {
    for (const lu of [-33.0, -22.5, -14.0, -4.0, 4.5, 10.5]) {
      if (closedShops.some((s) => lu > s.u0 - 0.5 && lu < s.u1 + 0.5 && lv + 2.2 > s.v0 - 0.4 && lv - 2.2 < s.v1 + 0.4)) {
        continue
      }
      // Keep clear of central walnut slat bay & lift/escalator shafts
      if (lv === -37.0 && lu > -12.0 && lu < 4.5) continue
      if (lu < -25.0 && lu > -31.0 && lv > -82.0 && lv < -51.0) continue
      detail.block(lu, ceilingY - 0.052, lv, 0.34, 0.018, 4.6, 0xeae4da, pbr.matteWhiteCeiling)
      detail.block(lu, ceilingY - 0.072, lv, 0.22, 0.014, 4.4, 0xfff4dc, glow)
    }
  }
  // Warm recessed circular downlights along dining promenades
  for (let v = -94; v <= -16; v += 6.5) {
    detail.dot(9.2, ceilingY - 0.026, v, 0.22, 0.024, 0.22, 0xffecc4, glow, true)
    detail.dot(-15.4, ceilingY - 0.026, v, 0.22, 0.024, 0.22, 0xffecc4, glow, true)
  }

  // 4. Clean Interior Perimeter Liner Wall Inset at 0.88 m inside SOUTH_UPPER_RING
  const PERIMETER_INSET = 0.88
  const wallH = ceilingY - (y + 0.036)
  wallRuns([...SOUTH_UPPER_RING], (mx, mz, yaw, len) => {
    const nx = Math.sin(yaw)
    const nz = Math.cos(yaw)
    const sign = inRing([...SOUTH_UPPER_RING], mx - nx * PERIMETER_INSET, mz - nz * PERIMETER_INSET) ? -1 : 1
    const wx = mx + sign * nx * PERIMETER_INSET
    const wz = mz + sign * nz * PERIMETER_INSET
    main.block(wx, y + 0.036 + wallH * 0.5, wz, len + 0.04, wallH, 0.22, 0xe6ded0, pbr.champagneLimestone, yaw)
    detail.block(wx, y + 0.11, wz, len, 0.14, 0.25, 0xc2a282, pbr.walnut, yaw)
  })

  // 5. Structural Dining Gallery Columns (warm walnut lower wainscot + champagne limestone shaft + bronze collar)
  for (const [cu, cv] of GFO_SOUTH_TOP_COLUMNS_UV) {
    main.block(cu, y + 0.036 + (shopH - 0.04) * 0.5, cv, 0.84, shopH - 0.04, 0.84, 0xeee8dc, pbr.champagneLimestone)
    detail.block(cu, y + 0.48, cv, 0.88, 0.88, 0.88, 0xc2a282, pbr.walnut)
    detail.block(cu, y + shopH - 0.08, cv, 0.88, 0.08, 0.88, 0xb89c74, pbr.brushedBronze)
  }

  // 6. Arriving Escalator Well Frameless Glass Guardrails & Full 4-Sided Interlayer Well Collars
  const plaster = archPlasterMat()
  for (const esc of GFO_SOUTH_TOP_ESCALATORS) {
    if (esc.toFloor !== floor) continue
    const { u0, u1, v0, v1 } = esc.well
    addFramelessGlassRail(main, pbr, u0 - 0.06, y, v0, u0 - 0.06, v1, 1.12)
    addFramelessGlassRail(main, pbr, u1 + 0.06, y, v0, u1 + 0.06, v1, 1.12)
    const closeV = esc.from[1] > esc.to[1] ? v1 + 0.06 : v0 - 0.06
    addFramelessGlassRail(main, pbr, u0 - 0.06, y, closeV, u1 + 0.06, closeV, 1.12)
    const lowerKey = `${esc.fromFloor}F` as '6F' | '7F'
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
      wallColor: 0xefe8dc,
      trimColor: 0x8e724a,
      wallMaterial: plaster,
      trimMaterial: pbr.brushedBronze,
    })
  }
}

function buildRestaurantStorefront(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  shop: GfoSouthTopShopSpec,
  kit?: ReturnType<typeof greeneryKit>,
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

  const isJapanese =
    shop.style === 'kisuke' ||
    shop.style === 'ishizuki' ||
    shop.style === 'nishiya' ||
    shop.style === 'nurukanSato' ||
    shop.style === 'umaya' ||
    shop.style === 'bincho' ||
    shop.style === 'ayase'

  const isDark =
    shop.style === 'kisuke' ||
    shop.style === 'grillOmiya' ||
    shop.style === 'nishiya' ||
    shop.style === 'nurukanSato' ||
    shop.style === 'umaya' ||
    shop.style === 'bincho' ||
    shop.style === 'joesShanghai' ||
    shop.style === 'murakami' ||
    shop.style === 'balilax' ||
    shop.style === 'famima' ||
    shop.style === 'restroom'

  const fasciaH = shop.floor === 9 ? 0.84 : 0.68
  const portalH = H - fasciaH - 0.02
  const fasciaY = base + H - fasciaH * 0.5

  const faces: GfoFaceDir[] = shop.secondaryFront ? [shop.front, shop.secondaryFront] : [shop.front]
  const cU0 = u0 + (faces.includes('-u') ? 0.52 : 0.08)
  const cU1 = u1 - (faces.includes('+u') ? 0.52 : 0.08)
  const cV0 = v0 + (faces.includes('-v') ? 0.52 : 0.08)
  const cV1 = v1 - (faces.includes('+v') ? 0.52 : 0.08)
  const shellMat = isJapanese ? pbr.warmOak : isDark ? pbr.travertine : pbr.champagneLimestone
  const shellTint = isJapanese ? 0xd8c0a0 : isDark ? 0x625a52 : 0xefe8dc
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

    // Header fascia backing + crisp proud OscSignAtlas panel
    const [hx, hz] = at(0, -0.06)
    const headerTint =
      shop.style === 'daBocciano' || shop.style === 'omoni'
        ? 0x7c3424
        : shop.style === 'pieno' || shop.style === 'grillOmiya'
          ? 0x5c2620
          : isDark
            ? 0x38322e
            : 0xede5d6
    const headerMat = isJapanese && !isDark ? pbr.warmOak : pbr.matteWhiteCeiling
    main.block(hx, fasciaY, hz, width - 0.04, fasciaH - 0.01, 0.2, headerTint, headerMat, rot)
    const [sx, sz] = at(0, 0.068)
    atlas.stamp(`${shop.id}-${dir}`, sx, fasciaY, sz, rot)

    // Warm under-fascia LED wash strip
    const [lx, lz] = at(0, -0.05)
    detail.block(lx, base + portalH - 0.03, lz, width - 0.42, 0.034, 0.058, 0xffe2a8, glow, rot)

    if (shop.style === 'restroom') {
      const [rx, rz] = at(0, -0.04)
      main.block(rx, base + 0.008 + (portalH - 0.024) * 0.5, rz, width - 0.28, portalH - 0.024, 0.14, 0x746b62, pbr.travertine, rot)
      const doorH = Math.min(2.2, portalH - 0.08)
      const [dx, dz] = at(0, 0.055)
      detail.block(dx, base + 0.02 + doorH * 0.5, dz, 2.4, doorH, 0.045, 0xd8c0a0, pbr.warmOak, rot)
      return
    }

    // Recessed warm illuminated restaurant interior backdrop (-0.38, clear ahead of structural core!)
    const [bx, bz] = at(0, -0.38)
    const backTint =
      shop.style === 'daBocciano'
        ? 0xba6844
        : shop.style === 'joesShanghai' || shop.style === 'murakami'
          ? 0x6c5848
          : shop.style === 'famima'
            ? 0xe8e4dc
            : 0xe6d6bc
    main.block(bx, base + 0.014 + (portalH - 0.04) * 0.5, bz, width - 0.56, portalH - 0.04, 0.06, backTint, pbr.warmOak, rot)

    // Clear architectural front glazing & restaurant mullions
    const [gx, gz] = at(0, 0.01)
    main.block(gx, base + 0.014 + (portalH - 0.06) * 0.5, gz, width - 0.4, portalH - 0.06, 0.032, 0xffffff, pbr.clearGlass, rot)

    // Characterful culinary facade accents (Japanese kumiko slats, warm lanterns, crystal sconces, tropical palms!)
    if (isJapanese) {
      // Rhythmic vertical cedar/hinoki koshi timber slats flanking a welcoming central portal
      const slatCount = Math.max(8, Math.floor(width / 0.52))
      for (let i = 0; i <= slatCount; i++) {
        const t = -width * 0.48 + (i * width * 0.96) / slatCount
        if (Math.abs(t) < 1.3) continue // clear central doorway glimpse
        const [mx, mz] = at(t, 0.035)
        detail.block(mx, base + 0.01 + (portalH - 0.04) * 0.5, mz, 0.055, portalH - 0.04, 0.08, 0xd8b88c, pbr.warmOak, rot)
      }
      // Subtle warm Japanese hanging paper lantern sconces flanking doorway
      for (const sgn of sides) {
        const [tx, tz] = at(sgn * 1.48, 0.14)
        detail.block(tx, base + 1.88, tz, 0.24, 0.36, 0.24, 0xffe4aa, glow, 0, 0, 0, cylGeo)
        detail.block(tx, base + 2.08, tz, 0.26, 0.04, 0.26, 0x2c241e, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      }
      // Backlit sake bottle shelf glow inside Nurukan Sato!
      if (shop.style === 'nurukanSato') {
        for (const sy of [0.95, 1.45, 1.95]) {
          const [px, pz] = at(0, -0.22)
          detail.block(px, base + sy, pz, width * 0.64, 0.04, 0.16, 0xffe0a4, glow, rot)
        }
      }
    } else {
      const frameMat =
        shop.style === 'joesShanghai' || shop.style === 'murakami' || shop.style === 'balilax'
          ? pbr.brushedBronze
          : pbr.darkCharcoalFrame
      const bays = Math.max(3, Math.round(width / 2.6))
      for (let i = 0; i <= bays; i++) {
        const t = -width * 0.5 + (i * width) / bays
        const [mx, mz] = at(t, 0.02)
        detail.block(mx, base + 0.006 + (portalH - 0.02) * 0.5, mz, 0.075, portalH - 0.02, 0.1, 0xffffff, frameMat, rot)
      }
      // Signature themed display accents inside showcase recess (-0.20)
      if (shop.style === 'daBocciano') {
        // Glowing warm Neapolitan wood-fired tiled pizza-oven dome silhouette!
        const [ox, oz] = at(0, -0.22)
        detail.block(ox, base + 0.96, oz, 1.8, 1.3, 0.22, 0xc86438, pbr.travertine, rot)
        detail.block(ox, base + 0.98, oz, 0.9, 0.52, 0.24, 0xffaa44, glow, rot)
      } else if (shop.style === 'joesShanghai') {
        // Glamorous Art-Deco recessed double doorway + bronze mullions + twin tiered crystal chandeliers
        const [dx, dz] = at(0, -0.18)
        detail.block(dx, base + 1.12, dz, 2.35, 2.18, 0.08, 0x362a22, pbr.walnut, rot)
        for (const sgn of sides) {
          const [px, pz] = at(sgn * 0.58, -0.12)
          detail.block(px, base + 1.18, pz, 0.82, 1.72, 0.05, 0xffe4b6, glow, rot)
          // Subtle bronze Art-Deco horizontal bars across the warm doorway glazing
          for (const barY of [0.85, 1.32, 1.78]) {
            detail.block(px, base + barY, pz, 0.84, 0.04, 0.07, 0xb89660, pbr.brushedBronze, rot)
          }
          // Twin tiered golden crystal chandeliers flanking the entrance showcase
          const [cx, cz] = at(sgn * (width * 0.28), -0.22)
          detail.block(cx, base + portalH - 0.14, cz, 0.05, 0.24, 0.05, 0xb89660, pbr.brushedBronze, rot)
          detail.block(cx, base + portalH - 0.34, cz, 0.72, 0.08, 0.18, 0xc8a466, pbr.brushedBronze, rot)
          detail.block(cx, base + portalH - 0.44, cz, 0.62, 0.12, 0.14, 0xfff2cf, glow, rot)
          detail.block(cx, base + portalH - 0.56, cz, 0.44, 0.07, 0.16, 0xc8a466, pbr.brushedBronze, rot)
          detail.block(cx, base + portalH - 0.66, cz, 0.34, 0.12, 0.12, 0xffebb8, glow, rot)
        }
      } else if (shop.style === 'famima') {
        // Detailed Japanese convenience-store chilled beverage & bento shelving bays (not blank slabs!)
        const shelfColors = [0x2d8a4e, 0xd85432, 0x2a74b8, 0xe2a832]
        for (let k = -2; k <= 2; k++) {
          const [px, pz] = at(k * 2.2, -0.22)
          // Dark charcoal chiller case housing & recessed back panel
          detail.block(px, base + 1.08, pz, 1.88, 2.04, 0.22, 0x2e3136, pbr.darkCharcoalFrame, rot)
          detail.block(px, base + 1.08, pz, 1.72, 1.86, 0.24, 0xdedad2, pbr.matteWhiteCeiling, rot)
          // 4 horizontal product shelves with colorful drink/bento rows & aluminum shelf lips
          for (let row = 0; row < 4; row++) {
            const sy = base + 0.44 + row * 0.42
            detail.block(px, sy, pz, 1.66, 0.036, 0.27, 0x9aa0a6, pbr.brushedAluminum, rot)
            detail.block(
              px,
              sy + 0.14,
              pz,
              1.56,
              0.2,
              0.26,
              shelfColors[(row + k + 4) % shelfColors.length],
              solid,
              rot,
            )
          }
          // Bright top chiller LED canopy bar
          detail.block(px, base + 2.02, pz, 1.68, 0.045, 0.25, 0xfff6e0, glow, rot)
        }
      } else {
        // Warm illuminated bistro menu/wine vitrines
        const count = Math.max(2, Math.min(4, Math.floor(width / 3.4)))
        for (let i = 0; i < count; i++) {
          const t = -width * 0.32 + (count > 1 ? (i * width * 0.64) / (count - 1) : 0)
          const [px, pz] = at(t, -0.2)
          detail.block(px, base + 0.48, pz, 1.2, 0.88, 0.2, 0x463a30, pbr.walnut, rot)
          detail.block(px, base + 1.12, pz, 0.9, 0.34, 0.14, 0xffe4b0, glow, rot)
        }
      }
      // Lush flanking tropical palms recessed inside BALILax THE GARDEN Umeda alcove
      if (shop.style === 'balilax' && kit) {
        for (const sgn of sides) {
          const [px, pz] = at(sgn * (width * 0.42), -0.22)
          detail.block(px, base + 0.32, pz, 0.44, 0.64, 0.44, 0xc8b89c, pbr.travertine, 0, 0, 0, fineCylGeo)
          detail.block(px, base + 0.66, pz, 0.36, 0.54, 0.36, 0xb8d48c, kit.mat, sgn * 1.4, 0, 0, kit.shrubbery)
        }
      }
    }
  }

  renderFace(shop.front)
  if (shop.secondaryFront) renderFace(shop.secondaryFront)
}

function buildDiningGuideKiosk(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  panelId: string,
  u: number,
  v: number,
  y: number,
) {
  // Backlit standing Umekita Dining 7F–9F map & directory kiosk (7f_8f_south_umekita_dining_corridor_01.jpg!)
  main.block(u, y + 0.42, v, 2.7, 0.78, 0.94, 0x262422, pbr.darkCharcoalFrame)
  main.block(u, y + 1.38, v - 0.18, 2.74, 1.12, 0.16, 0x1e1d1c, pbr.darkCharcoalFrame)
  atlas.stamp(panelId, u, y + 1.38, v - 0.08, 0)
  atlas.stamp(panelId, u, y + 1.38, v - 0.28, pi)
  // Illuminated slanted map table surface in front of vertical board
  detail.block(u, y + 0.84, v + 0.18, 2.52, 0.04, 0.52, 0xfff4da, glow, 0, 0.24, 0)
}

// ----------------------------------------------------------------------------
// 3. Floor 7 Builder (y = 26): Umekita Dining — RUBIN, LA BODEGA & 白雲台
// ----------------------------------------------------------------------------

function buildFloor7(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = makeSouthGroup(scene, 'Grand Front South 7F Main')
  const detailG = makeSouthGroup(scene, 'Grand Front South 7F Detail')
  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atlas = new OscSignAtlas({
    name: 'GFO South 7F Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    lit: true,
    theme: 'grandFront',
  })

  registerDiningShopPanels(atlas, 7)
  atlas
    .addPanel('g7_guide_board', 2.6, 1.02, (c, w, h) => drawUmekitaDiningGuideBoard(c, w, h, '7F FLOOR MAP · UMEKITA DINING'), {
      texts: ['UMEKITA DINING', '11:00 ~ 23:00'],
    })
    .addPanel('g7_rubin_fascia', 8.6, 0.82, drawRubinFascia, {
      texts: ['THE CITY BAKERY', 'BRASSERIE RUBIN'],
    })
    .addPanel('g7_bodega_frieze', 1.92, 0.42, drawLaBodegaFrieze, {
      texts: ['LABODEGA', 'Bar Espanol LA BODEGA'],
    })
    .addPanel(
      'g7_bodega_chalkboard',
      2.2,
      1.35,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'TAPAS · PAELLA · SANGRIA',
          sub: 'Bar Español LA BODEGA · OSAKA',
          bg: '#1c2420',
          fg: '#f6edd4',
          subColor: '#8cd8a8',
          accent: '#d87644',
        }),
      { texts: ['TAPAS', 'PAELLA', 'LA BODEGA'] },
    )
    .addPanel('g7_hakuundai_noren', 6.8, 1.02, drawHakuundaiNoren, {
      texts: ['鶴橋', '白雲台'],
    })
    .addPanel('g7_hakuundai_easel', 0.62, 0.88, drawHakuundaiEasel, {
      texts: ['鶴橋焼肉 白雲台', '月見焼肉丼'],
    })

  buildDiningFloorShell(main, detail, pbr, 7)
  for (const shop of GFO_SOUTH_TOP_SHOPS) {
    if (shop.floor === 7) buildRestaurantStorefront(main, detail, atlas, pbr, shop)
  }

  const Y7 = GFO_SOUTH_7F_Y
  const base7 = Y7 + 0.036

  // Centerpiece Umekita Dining Directory Kiosk + waiting benches over Wishbone Cap
  buildDiningGuideKiosk(main, detail, atlas, pbr, 'g7_guide_board', -4.0, -37.0, Y7)
  for (const fx of GFO_SOUTH_TOP_FIXTURES) {
    if (fx.floor === 7 && fx.kind === 'diningBench') {
      main.block(fx.u, Y7 + 0.24, fx.v, fx.w, 0.42, fx.d, 0xc8a882, pbr.walnut)
      detail.block(fx.u, Y7 + 0.46, fx.v, fx.w + 0.04, 0.06, fx.d + 0.04, 0xeee6d8, pbr.champagneLimestone)
    }
  }

  // ---- HERO 1: Walk-In THE CITY BAKERY BRASSERIE RUBIN (u in [-1, 13.5], v in [-14, 6]) ----
  const rb = GFO_SOUTH_7F_RUBIN_BOUNDS
  const rcu = (rb.u0 + rb.u1) * 0.5
  const rcv = (rb.v0 + rb.v1) * 0.5
  // Warm herringbone-oak floor inlay strictly inside RUBIN (y + 0.026)
  main.block(rcu, Y7 + 0.026, rcv, rb.u1 - rb.u0 - 0.1, 0.004, rb.v1 - rb.v0 - 0.1, 0xd8bc96, pbr.warmOak)
  // Matte-black steel open-portal fascia beams along north (-v) & west (-u) entrances
  main.block(rcu, Y7 + 2.66, rb.v0 + 0.16, rb.u1 - rb.u0, 0.78, 0.3, 0x22201e, pbr.darkCharcoalFrame)
  main.block(rb.u0 + 0.16, Y7 + 2.66, rcv, 0.3, 0.78, rb.v1 - rb.v0, 0x22201e, pbr.darkCharcoalFrame)
  atlas.stamp('g7_rubin_fascia', rcu, Y7 + 2.66, rb.v0 - 0.03, pi)
  atlas.stamp('g7_rubin_fascia', rb.u0 - 0.03, Y7 + 2.66, rcv, -halfPi)

  for (const fx of GFO_SOUTH_TOP_FIXTURES) {
    if (fx.floor !== 7) continue
    if (fx.kind === 'rubinWall') {
      main.block(fx.u, base7 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xdfd5c4, pbr.travertine)
    } else if (fx.kind === 'rubinCounter') {
      // Marble-topped walnut bakery & wine bar counter + glass pastry vitrine!
      main.block(fx.u, base7 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xc2a282, pbr.walnut)
      detail.block(fx.u, Y7 + fx.height + 0.02, fx.v, fx.w + 0.08, 0.05, fx.d + 0.08, 0xf2ece0, pbr.champagneLimestone)
      // Pastry display vitrine on west half of counter
      detail.block(fx.u - 1.4, Y7 + fx.height + 0.28, fx.v - 1.0, 2.6, 0.44, 0.72, 0xffffff, pbr.clearGlass)
      for (let p = -2; p <= 2; p++) {
        detail.block(fx.u - 1.4 + p * 0.46, Y7 + fx.height + 0.14, fx.v - 1.0, 0.28, 0.12, 0.24, 0xc8843c, solid)
      }
      detail.block(fx.u - 1.4, Y7 + fx.height + 0.48, fx.v - 1.0, 2.4, 0.03, 0.08, 0xffecc2, glow)
    } else if (fx.kind === 'rubinTable') {
      // Warm bistro table + 4 chairs + suspended matte-black dome pendant overhead!
      detail.block(fx.u, Y7 + 0.38, fx.v, 0.14, 0.7, 0.14, 0x26282c, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      main.block(fx.u, Y7 + 0.75, fx.v, fx.w, 0.06, fx.d, 0xd8ba92, pbr.warmOak)
      for (const sx of [-0.56, 0.56]) {
        for (const sz of [-0.72, 0.72]) {
          detail.block(fx.u + sx, Y7 + 0.44, fx.v + sz, 0.42, 0.05, 0.4, 0xc2a282, pbr.walnut)
          detail.block(fx.u + sx, Y7 + 0.22, fx.v + sz, 0.36, 0.38, 0.34, 0x26282c, pbr.darkCharcoalFrame)
        }
      }
      // Industrial black pendant suspended cleanly from 7F ceiling (29.08 -> 28.05)
      detail.block(fx.u, Y7 + 2.55, fx.v, 0.024, 0.98, 0.024, 0x222428, steel)
      detail.block(fx.u, Y7 + 2.04, fx.v, 0.38, 0.2, 0.38, 0x26282c, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      detail.dot(fx.u, Y7 + 1.94, fx.v, 0.16, 0.04, 0.16, 0xffe4aa, glow, true)
    }
  }

  // ---- HERO 2: Open-Front Bar Español LA BODEGA (7f_south_umekita_dining_labodega_03.jpg!) ----
  const bb = GFO_SOUTH_7F_BODEGA_BOUNDS
  const bcu = (bb.u0 + bb.u1) * 0.5
  const bcv = (bb.v0 + bb.v1) * 0.5
  // Warm rustic stone/terracotta tile floor inside LA BODEGA (y + 0.026)
  main.block(bcu, Y7 + 0.026, bcv, bb.u1 - bb.u0 - 0.1, 0.004, bb.v1 - bb.v0 - 0.1, 0xd8c6aa, pbr.travertine)

  // Signature Curved Overhead Wood Valance + Glowing Red Upper Cove + Repeating Backlit "LABODEGA"
  // + Sage-Green Spotlight Soffit! (Centered around the U-bar at u = 19.2, v = -36.5)
  const valU = 19.2
  const valV = -36.5
  const valRx = 4.4
  const valRz = 5.4
  // Upper warm-crimson indirect ceiling cove halo (exact match to labodega_03.jpg!)
  detail.block(valU, Y7 + 2.94, valV, valRx * 2.15, 0.05, valRz * 2.1, 0xe85a3c, glow, 0, 0, 0, fineCylGeo)
  // Curved warm-timber upper valance drum (y = 28.48..28.94)
  main.block(valU, Y7 + 2.72, valV, valRx * 2.0, 0.44, valRz * 2.0, 0xd8b482, pbr.warmOak, 0, 0, 0, fineCylGeo)
  // Sage-green curved soffit underside (y = 28.18..28.34) studded with 12 warm spotlight dots!
  main.block(valU, Y7 + 2.26, valV, valRx * 1.98, 0.14, valRz * 1.98, 0x72927d, pbr.matteWhiteCeiling, 0, 0, 0, fineCylGeo)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * pi * 2
    detail.dot(
      valU + Math.cos(a) * (valRx * 0.84),
      Y7 + 2.18,
      valV + Math.sin(a) * (valRz * 0.84),
      0.13,
      0.03,
      0.13,
      0xffe6b2,
      glow,
      true,
    )
  }
  // Dark backing band seamlessly closing the frieze tier between timber valance & sage soffit
  main.block(valU, Y7 + 2.45, valV, (valRx + 0.02) * 2.0, 0.34, (valRz + 0.02) * 2.0, 0x2b241d, pbr.darkCharcoalFrame, 0, 0, 0, fineCylGeo)
  // 7 exact non-overlapping chord-fitted backlit "LABODEGA" frieze panels wrapping the front ellipse!
  const friezeRx = valRx + 0.16
  const friezeRz = valRz + 0.16
  const friezeN = 7
  const thetaStart = 0.55 * pi
  const thetaSpan = 0.9 * pi
  for (let i = 0; i < friezeN; i++) {
    const a0 = thetaStart + (i / friezeN) * thetaSpan
    const a1 = thetaStart + ((i + 1) / friezeN) * thetaSpan
    const u0 = valU + friezeRx * Math.cos(a0)
    const v0 = valV + friezeRz * Math.sin(a0)
    const u1 = valU + friezeRx * Math.cos(a1)
    const v1 = valV + friezeRz * Math.sin(a1)
    const du = u1 - u0
    const dv = v1 - v0
    const chord = Math.hypot(du, dv)
    // Outward unit normal pointing away from ellipse center (valU, valV)
    const nu = dv / chord
    const nv = -du / chord
    const rot = Math.atan2(nu, nv)
    atlas.stamp('g7_bodega_frieze', (u0 + u1) * 0.5, Y7 + 2.48, (v0 + v1) * 0.5, rot, {
      w: chord - 0.05,
      h: 0.42,
    })
  }
  // Chalkboard tapas menu mounted on east brick/stone rear wall
  atlas.stamp('g7_bodega_chalkboard', bb.u1 - 0.72, Y7 + 1.85, valV - 2.6, -halfPi)

  for (const fx of GFO_SOUTH_TOP_FIXTURES) {
    if (fx.floor !== 7) continue
    if (fx.kind === 'bodegaWall') {
      main.block(fx.u, base7 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xe2d4bc, pbr.travertine)
    } else if (fx.kind === 'bodegaBar') {
      // U-shaped curved wooden tapas bar counter + cream tiled tabletop + hanging glass rack + 7 barstools
      // Counter core shifted slightly east so barstools tuck cleanly inside g7_bodega_bar collider!
      const barW = fx.w - 0.88
      const barU = fx.u + 0.38
      main.block(barU, base7 + (fx.height - 0.04) * 0.5, fx.v, barW, fx.height - 0.04, fx.d - 0.2, 0xc29e78, pbr.walnut)
      detail.block(barU, Y7 + fx.height + 0.02, fx.v, barW + 0.12, 0.06, fx.d + 0.04, 0xf2ece0, pbr.champagneLimestone)
      // Suspended central wooden wineglass rack & warm glow over bar center
      detail.block(barU, Y7 + 2.02, fx.v, 2.2, 0.34, 4.2, 0xd4b082, pbr.warmOak)
      detail.block(barU, Y7 + 1.82, fx.v, 2.0, 0.035, 3.8, 0xffe4a8, glow)
      // 7 wooden tapas barstools tucked neatly along the west counter front (strictly inside collider u0)
      const stoolU = fx.u - fx.w * 0.5 + 0.34
      for (let i = -3; i <= 3; i++) {
        const sv = fx.v + i * 1.08
        detail.block(stoolU, Y7 + 0.38, sv, 0.36, 0.68, 0.36, 0x5c5a56, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
        detail.block(stoolU, Y7 + 0.74, sv, 0.4, 0.06, 0.4, 0xd4b48c, pbr.warmOak, 0, 0, 0, cylGeo)
        detail.block(stoolU - 0.16, Y7 + 0.96, sv, 0.06, 0.42, 0.36, 0x9e9c96, pbr.matteWhiteCeiling)
      }
    } else if (fx.kind === 'bodegaRailPier') {
      // Iconic matte-black wrought-iron balustrade capped with shimmering gold-mosaic rail (labodega_03.jpg!)
      main.block(fx.u, Y7 + 1.0, fx.v, 0.26, 0.1, fx.d, 0xd4b068, pbr.brushedBronze) // Gold mosaic cap rail
      main.block(fx.u, Y7 + 0.14, fx.v, 0.22, 0.16, fx.d, 0x242220, pbr.darkCharcoalFrame) // Base rail
      const pickets = Math.max(8, Math.floor(fx.d / 0.38))
      for (let i = 0; i <= pickets; i++) {
        const pv = fx.v - fx.d * 0.48 + (i * fx.d * 0.96) / pickets
        detail.block(fx.u, Y7 + 0.56, pv, 0.045, 0.78, 0.045, 0x1e2022, steel)
        if (i < pickets) {
          detail.block(fx.u, Y7 + 0.56, pv + 0.19, 0.035, 0.34, 0.26, 0x26282a, steel, 0, 0, pi / 4)
        }
      }
    }
  }

  // ---- HERO 3: Open-Front 鶴橋焼肉 白雲台 (7f_south_umekita_dining_hakuundai_04.jpg!) ----
  const hb = GFO_SOUTH_7F_HAKUUNDAI_BOUNDS
  const hcu = (hb.u0 + hb.u1) * 0.5
  const hcv = (hb.v0 + hb.v1) * 0.5
  // Warm blonde honey-oak wood plank interior floor matching hakuundai_04.jpg!
  main.block(hcu, Y7 + 0.026, hcv, hb.u1 - hb.u0 - 0.1, 0.004, hb.v1 - hb.v0 - 0.1, 0xe6ca9c, pbr.warmOak)
  // Signature Vermilion Noren Curtain spanning the open east entrance (u = -36.1, y = 27.95..28.98)
  // Leaves 1.95 m clear overhead walk height beneath the fluttering red noren!
  main.block(hb.u1 - 0.14, Y7 + 2.48, hcv, 0.14, 1.04, 7.2, 0xc81e1a, pbr.matteWhiteCeiling)
  atlas.stamp('g7_hakuundai_noren', hb.u1 - 0.04, Y7 + 2.48, hcv, halfPi)
  atlas.stamp('g7_hakuundai_noren', hb.u1 - 0.24, Y7 + 2.48, hcv, -halfPi)
  // Dark timber entrance portal posts anchored cleanly at the ends of north/south hakuundai walls
  for (const pv of [-88.2, -73.3]) {
    main.block(hb.u1 - 0.38, base7 + 1.48, pv, 0.34, 2.94, 0.38, 0x362a22, pbr.darkCharcoalFrame)
  }

  for (const fx of GFO_SOUTH_TOP_FIXTURES) {
    if (fx.floor !== 7) continue
    if (fx.kind === 'hakuundaiWall') {
      main.block(fx.u, base7 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0x5c3628, pbr.walnut)
    } else if (fx.kind === 'hakuundaiCounter') {
      // Iconic vivid vermilion accent back-partition + warm wood counter + colorful note cards (hakuundai_04.jpg!)
      main.block(fx.u, base7 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xc22620, pbr.matteWhiteCeiling)
      detail.block(fx.u, Y7 + fx.height + 0.02, fx.v, fx.w + 0.08, 0.05, fx.d + 0.08, 0xd8b88c, pbr.warmOak)
      const noteCols = [0xf6dc64, 0x72c8e8, 0xf498a6, 0x9ae084, 0xf8f4e8]
      for (let n = 0; n < 10; n++) {
        detail.block(
          fx.u + fx.w * 0.5 + 0.03,
          Y7 + 0.42 + (n % 3) * 0.2,
          fx.v - 2.6 + n * 0.58,
          0.02,
          0.14,
          0.22,
          noteCols[n % noteCols.length],
          solid,
        )
      }
    } else if (fx.kind === 'hakuundaiBooth') {
      // Dark timber yakiniku grill table + copper-black suspended smokeless exhaust duct!
      main.block(fx.u, Y7 + 0.42, fx.v, fx.w, 0.76, fx.d, 0xc29e78, pbr.walnut)
      detail.block(fx.u, Y7 + 0.81, fx.v, 0.85, 0.04, 0.55, 0x383a3e, steel) // Built-in roaster grate
      detail.block(fx.u, Y7 + 2.15, fx.v, 0.28, 1.65, 0.28, 0x26282c, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo) // Smokeless duct
      detail.block(fx.u, Y7 + 1.32, fx.v, 0.46, 0.14, 0.46, 0xb88652, pbr.brushedBronze, 0, 0, 0, cylGeo) // Exhaust hood bell
    } else if (fx.kind === 'hakuundaiEasel') {
      // Backlit menu stand easel (`月見焼肉丼`) beside entrance
      detail.block(fx.u, Y7 + 0.62, fx.v, 0.1, 1.2, 0.66, 0xd8dce0, pbr.brushedAluminum)
      atlas.stamp('g7_hakuundai_easel', fx.u + 0.07, Y7 + 0.84, fx.v, halfPi)
    }
  }

  umedaHangingSign(detail, {
    x: -14.0,
    y: 28.34,
    z: -68.0,
    w: 3.8,
    h: 0.56,
    rot: halfPi,
    ceilingY: 29.04,
    theme: 'grandFront',
    front: { jp: '7F LA BODEGA · 石月 · 喜助 · 東EV', en: '7F LA BODEGA · Ishizuki · East Lift', arrow: 'up' },
    back: { jp: '鶴橋焼肉 白雲台 · 8F/9F エスカレーター', en: 'Hakuundai · 8F/9F Escalators & Lift', arrow: 'up' },
    name: 'GFO South 7F Central Wayfinding',
  })

  atlas.flush(mainG, 88)
  main.finish(105)
  detail.finish(65)

  return oscFloorVisibility({
    floorY: GFO_SOUTH_7F_Y,
    ...SOUTH_WORLD_AABB,
    dy: 4.5,
    detailDy: 3.4,
  }).attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// 4. Floor 8 Builder (y = 29.5): Upscale Evening Dining Gallery — 魚匠 銀平 etc.
// ----------------------------------------------------------------------------

function buildFloor8(scene: T.Scene, pbr: OscRetailPbrPalette, kit: ReturnType<typeof greeneryKit>) {
  const mainG = makeSouthGroup(scene, 'Grand Front South 8F Main')
  const detailG = makeSouthGroup(scene, 'Grand Front South 8F Detail')
  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atlas = new OscSignAtlas({
    name: 'GFO South 8F Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    lit: true,
    theme: 'grandFront',
  })

  registerDiningShopPanels(atlas, 8)
  atlas
    .addPanel('g8_guide_board', 2.6, 1.02, (c, w, h) => drawUmekitaDiningGuideBoard(c, w, h, '8F FINE DINING · 9F TERRACE GARDEN'), {
      texts: ['UMEKITA DINING', '8F', '9F'],
    })
    .addPanel('g8_gimpei_noren', 6.4, 0.96, drawGimpeiNoren, {
      texts: ['魚匠 銀平', 'WAKAYAMA SEAFOOD'],
    })

  buildDiningFloorShell(main, detail, pbr, 8)
  for (const shop of GFO_SOUTH_TOP_SHOPS) {
    if (shop.floor === 8) buildRestaurantStorefront(main, detail, atlas, pbr, shop, kit)
  }

  const Y8 = GFO_SOUTH_8F_Y
  const base8 = Y8 + 0.036

  // Centerpiece 8F Evening Lounge & Directory
  buildDiningGuideKiosk(main, detail, atlas, pbr, 'g8_guide_board', -4.0, -37.0, Y8)

  // ---- HERO: Open-Front 魚匠 銀平 (u in [-18.5, -5.0], v in [-88.5, -72.0]) ----
  const gb = GFO_SOUTH_8F_GIMPEI_BOUNDS
  const gcu = (gb.u0 + gb.u1) * 0.5
  const gcv = (gb.v0 + gb.v1) * 0.5
  // Refined hinoki timber floor inlay strictly inside Gimpei (y + 0.026)
  main.block(gcu, Y8 + 0.026, gcv, gb.u1 - gb.u0 - 0.1, 0.004, gb.v1 - gb.v0 - 0.1, 0xe4cda4, pbr.warmOak)
  // Hinoki open-portal top & bottom transom beams anchored cleanly into 8F ceiling (y = 32.58)
  // East entrance full-span top rail (y = 32.46..32.58) & bottom transom rail (y = 31.49..31.59)
  main.block(gb.u1 - 0.16, Y8 + 3.02, gcv, 0.24, 0.12, 16.2, 0xd8b88c, pbr.warmOak)
  main.block(gb.u1 - 0.16, Y8 + 2.04, gcv, 0.24, 0.1, 16.2, 0xd8b88c, pbr.warmOak)
  // East indigo noren header framed tightly between top & bottom hinoki rails
  main.block(gb.u1 - 0.16, Y8 + 2.525, gcv, 0.2, 0.87, 8.6, 0x1e2c40, pbr.matteWhiteCeiling)
  atlas.stamp('g8_gimpei_noren', gb.u1 - 0.04, Y8 + 2.525, gcv, halfPi, { w: 6.4, h: 0.84 })
  // Flanking vertical hinoki koshi transom slats locked cleanly between the top & bottom hinoki rails
  for (const pv of [-87.5, -86.8, -86.1, -85.4, -75.1, -74.4, -73.7, -73.0]) {
    detail.block(gb.u1 - 0.16, Y8 + 2.525, pv, 0.1, 0.87, 0.1, 0xdcb888, pbr.warmOak)
  }
  // South threshold matching hinoki top/bottom rails + solid indigo backing beam for south noren
  main.block(gcu, Y8 + 3.02, gb.v1 - 0.16, 13.0, 0.12, 0.24, 0xd8b88c, pbr.warmOak)
  main.block(gcu, Y8 + 2.04, gb.v1 - 0.16, 13.0, 0.1, 0.24, 0xd8b88c, pbr.warmOak)
  main.block(gcu, Y8 + 2.525, gb.v1 - 0.16, 6.6, 0.87, 0.2, 0x1e2c40, pbr.matteWhiteCeiling)
  atlas.stamp('g8_gimpei_noren', gcu, Y8 + 2.525, gb.v1 - 0.04, 0, { w: 6.4, h: 0.84 })
  // Stone lantern (ishi-doro) welcoming accent tucked cleanly at north-east wall end inside g8_gimpei_wall_n
  detail.block(-5.6, Y8 + 0.55, -88.2, 0.42, 1.02, 0.42, 0xb8b2a6, pbr.travertine)
  detail.block(-5.6, Y8 + 1.18, -88.2, 0.34, 0.28, 0.34, 0xffe4a8, glow)
  detail.block(-5.6, Y8 + 1.42, -88.2, 0.5, 0.18, 0.5, 0x9c968a, pbr.travertine)

  for (const fx of GFO_SOUTH_TOP_FIXTURES) {
    if (fx.floor !== 8) continue
    if (fx.kind === 'gimpeiWall') {
      main.block(fx.u, base8 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xdfd3be, pbr.travertine)
    } else if (fx.kind === 'gimpeiCounter') {
      // Single-slab hinoki kappo sushi/seafood counter + warm shoji backlit niche behind
      main.block(fx.u, base8 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xd8ba8c, pbr.warmOak)
      detail.block(fx.u, Y8 + fx.height + 0.02, fx.v, fx.w + 0.1, 0.06, fx.d + 0.1, 0xecd4ac, pbr.warmOak)
      detail.block(gb.u0 + 0.52, Y8 + 1.85, fx.v, 0.08, 1.35, 6.2, 0xffecc4, glow)
    } else if (fx.kind === 'gimpeiTable') {
      main.block(fx.u, Y8 + 0.42, fx.v, fx.w, 0.72, fx.d, 0xd8ba8e, pbr.warmOak)
      detail.dot(fx.u, Y8 + 0.84, fx.v, 0.24, 0.12, 0.24, 0xffe6b0, glow, true)
    } else if (fx.kind === 'lounge8fSofa') {
      // Plush taupe-espresso evening waiting sofa in 8F central gallery
      main.block(fx.u, Y8 + 0.26, fx.v, fx.w - 0.08, 0.42, fx.d - 0.08, 0x5c4436, pbr.matteWhiteCeiling)
      main.block(fx.u + (fx.u < -4 ? -0.36 : 0.36), Y8 + 0.58, fx.v, 0.24, 0.54, fx.d - 0.08, 0x523c30, pbr.matteWhiteCeiling)
    } else if (fx.kind === 'lounge8fPlanter') {
      main.block(fx.u, Y8 + 0.36, fx.v, 1.24, 0.64, 1.24, 0xe8e2d4, pbr.champagneLimestone, 0, 0, 0, fineCylGeo)
      detail.block(fx.u, Y8 + 0.72, fx.v, 0.52, 0.62, 0.52, 0xd4e8bc, kit.mat, fx.v * 0.3, 0, 0, kit.trees[0])
    }
  }

  umedaHangingSign(detail, {
    x: -14.0,
    y: 31.84,
    z: -68.0,
    w: 3.8,
    h: 0.56,
    rot: halfPi,
    ceilingY: 32.54,
    theme: 'grandFront',
    front: { jp: "8F 魚匠 銀平 · JOE'S SHANGHAI · 村かみ", en: "8F Gimpei · Joe's Shanghai · Murakami", arrow: 'up' },
    back: { jp: '9F 露天テラスガーデン · THE COSMOPOLITAN', en: '9F Terrace Garden · THE COSMOPOLITAN', arrow: 'up' },
    name: 'GFO South 8F Central Wayfinding',
  })

  atlas.flush(mainG, 88)
  main.finish(105)
  detail.finish(65)

  return oscFloorVisibility({
    floorY: GFO_SOUTH_8F_Y,
    ...SOUTH_WORLD_AABB,
    dy: 4.5,
    detailDy: 3.4,
  }).attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// 5. Floor 9 Indoor Builder (y = 33, Ceiling = 37.80 STRICTLY Inside Tower A):
//    THE COSMOPOLITAN GRILL | BAR | TERRACE + Tower A Office Sky Lobby
// ----------------------------------------------------------------------------

function buildTowerA9fCurtainWall(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  portals: readonly GfoDoorPortalSpec[],
) {
  const Y9 = GFO_SOUTH_9F_Y
  const base = Y9 + 0.036
  const H = GFO_SOUTH_9F_INDOOR_CEILING_Y - base - 0.02

  for (let i = 0; i < SOUTH_TOWER_A_RING.length; i++) {
    const a = SOUTH_TOWER_A_RING[i]
    const b = SOUTH_TOWER_A_RING[(i + 1) % SOUTH_TOWER_A_RING.length]
    const dx = b[0] - a[0]
    const dz = b[1] - a[1]
    const len = Math.hypot(dx, dz)
    if (len < 0.12) continue
    const yaw = Math.atan2(-dz, dx)

    // Cut out exact open doorway portal spans so terrace doors are 100% open & glazed!
    const cuts: [number, number][] = []
    for (const portal of portals) {
      const [pu, pv] = portal.center
      const tProj = Math.max(0, Math.min(1, ((pu - a[0]) * dx + (pv - a[1]) * dz) / (len * len)))
      const cu = a[0] + dx * tProj
      const cv = a[1] + dz * tProj
      if (Math.hypot(cu - pu, cv - pv) < 1.35) {
        const halfT = (portal.width * 0.5) / len
        cuts.push([Math.max(0, tProj - halfT), Math.min(1, tProj + halfT)])
      }
    }
    cuts.sort((x, y2) => x[0] - y2[0])

    // Render doorway transom & side jambs for every open portal crossing this edge
    for (const [c0, c1] of cuts) {
      const pLen = (c1 - c0) * len
      const pMid = (c0 + c1) * 0.5
      const pmx = a[0] + dx * pMid
      const pmz = a[1] + dz * pMid
      // Clean high glazed transom above 2.85 m open walk-through doorway!
      const transomBot = Y9 + 2.88
      const transomH = GFO_SOUTH_9F_INDOOR_CEILING_Y - transomBot - 0.04
      main.block(pmx, transomBot, pmz, pLen + 0.12, 0.14, 0.24, 0x26292e, pbr.darkCharcoalFrame, yaw)
      main.block(pmx, transomBot + 0.08 + transomH * 0.5, pmz, pLen, transomH, 0.036, 0xffffff, pbr.clearGlass, yaw)
      // Portal side jamb posts
      for (const tEnd of [c0, c1]) {
        main.block(a[0] + dx * tEnd, base + H * 0.5, a[1] + dz * tEnd, 0.16, H, 0.22, 0x26292e, pbr.darkCharcoalFrame, yaw)
      }
    }

    let cursor = 0
    const spans: [number, number][] = []
    for (const [c0, c1] of cuts) {
      if (c0 > cursor + 0.01) spans.push([cursor, c0])
      cursor = Math.max(cursor, c1)
    }
    if (cursor < 1 - 0.01) spans.push([cursor, 1])

    // Determine whether this edge faces the lush South/West Terrace Garden (clear twilight glass!)
    // or the north Tower A rear elevator core (taupe architectural stone wall!)
    const midV = (a[1] + b[1]) * 0.5
    const isNorthCoreWall = midV < -100.5

    for (const [t0, t1] of spans) {
      const segLen = (t1 - t0) * len
      if (segLen < 0.12) continue
      const tMid = (t0 + t1) * 0.5
      const mx = a[0] + dx * tMid
      const mz = a[1] + dz * tMid

      if (isNorthCoreWall) {
        main.block(mx, base + H * 0.5, mz, segLen + 0.04, H, 0.26, 0x9c8f80, pbr.travertine, yaw)
        detail.block(mx, Y9 + 0.14, mz, segLen, 0.18, 0.3, 0x48382c, pbr.walnut, yaw)
      } else {
        // Full-height black-mullion panoramic twilight glass wall (cosmopolitan_interior_01 & skylobby_01!)
        main.block(mx, Y9 + 0.095, mz, segLen + 0.04, 0.12, 0.18, 0x26292e, pbr.darkCharcoalFrame, yaw)
        main.block(mx, GFO_SOUTH_9F_INDOOR_CEILING_Y - 0.07, mz, segLen + 0.04, 0.14, 0.18, 0x26292e, pbr.darkCharcoalFrame, yaw)
        // Mid horizontal black transom bar matching cosmopolitan_interior_01.jpg
        detail.block(mx, Y9 + 2.86, mz, segLen, 0.07, 0.14, 0x24272b, pbr.darkCharcoalFrame, yaw)
        main.block(mx, base + 0.12 + (H - 0.24) * 0.5, mz, segLen, H - 0.24, 0.036, 0xffffff, pbr.clearGlass, yaw)
        const bays = Math.max(1, Math.round(segLen / 2.2))
        for (let k = 0; k <= bays; k++) {
          const tk = t0 + ((t1 - t0) * k) / bays
          detail.block(a[0] + dx * tk, base + H * 0.5, a[1] + dz * tk, 0.11, H, 0.16, 0x24272b, pbr.darkCharcoalFrame, yaw)
        }
      }
    }
  }
}

function buildFloor9Indoor(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = makeSouthGroup(scene, 'Grand Front South 9F Indoor Main')
  const detailG = makeSouthGroup(scene, 'Grand Front South 9F Indoor Detail')
  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atlas = new OscSignAtlas({
    name: 'GFO South 9F Indoor Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    lit: true,
    theme: 'grandFront',
  })

  atlas
    .addPanel('g9_cosmo_fascia', 6.4, 0.88, drawCosmopolitanFascia, {
      texts: ['THE COSMOPOLITAN', 'GRILL | BAR | TERRACE'],
    })
    .addPanel('g9_cosmo_art', 3.4, 2.2, drawCosmopolitanArtwork, {
      texts: ['THE COSMOPOLITAN'],
    })
    .addPanel('g9_famima--u', 7.2, 0.84, drawFamimaFascia, {
      texts: ['ファミマ!!', 'Famima!!'],
    })
    .addPanel(
      'g9_tower_a_reception',
      4.6,
      0.72,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'TOWER A  OFFICE SKY LOBBY',
          sub: 'グランフロント大阪 タワーA 9F 総合受付',
          bg: '#262422',
          fg: '#f6f1e8',
          subColor: '#d4c09e',
          accent: '#b89a6e',
        }),
      { texts: ['TOWER A', 'OFFICE SKY LOBBY'] },
    )
    .addPanel('g9_office_bank_a', 6.4, 0.78, (c, w, h) => drawTowerAOfficeGates(c, w, h, 'BANK A · 10F–24F'), {
      texts: ['オフィス専用', 'BANK A', '10F–24F'],
    })
    .addPanel('g9_office_bank_b', 6.4, 0.78, (c, w, h) => drawTowerAOfficeGates(c, w, h, 'BANK B · 25F–38F'), {
      texts: ['オフィス専用', 'BANK B', '25F–38F'],
    })

  for (const code of ['145-01', '145-02', '145-03', '145-04']) {
    atlas.addPanel(`g9_telecube_${code}`, 0.36, 2.24, (c, w, h) => drawTelecubeStrip(c, w, h, code), {
      texts: ['TELECUBE', code],
    })
  }

  const Y9 = GFO_SOUTH_9F_Y
  const base9 = Y9 + 0.036
  const ceilY = GFO_SOUTH_9F_INDOOR_CEILING_Y // 37.80

  // 1. 9F Indoor Base Floor (SOUTH_TOWER_A_RING ONLY, punched ONLY over arriving esc8to9 well!)
  const esc8to9 = GFO_SOUTH_TOP_ESCALATORS[2]
  main.block(
    0,
    Y9 + 0.02,
    0,
    1,
    1,
    1,
    0xdad6ce,
    pbr.champagneLimestone,
    0,
    -halfPi,
    0,
    makeUpShape(SOUTH_TOWER_A_RING, [boxToRingUV(esc8to9.well, 0.02)], 3.0),
  )

  // Seamless threshold stone mats crossing the 3 terrace doorway bridge boxes (y = 33.022 -> disjoint!)
  for (const portal of GFO_SOUTH_9F_TERRACE_PORTALS) {
    const b = portal.bridgeBox
    main.block((b.u0 + b.u1) * 0.5, Y9 + 0.022, (b.v0 + b.v1) * 0.5, b.u1 - b.u0, 0.004, b.v1 - b.v0, 0xcac5bc, pbr.travertine)
  }

  // 2. 9F Indoor Ceiling Slab STRICTLY bounded by SOUTH_TOWER_A_RING (y = 37.80)
  //    SOLID over both lifts (lifts terminate at 9F -> 0 sky hole!), ZERO roof over Terrace Garden!
  main.block(
    0,
    ceilY,
    0,
    1,
    1,
    1,
    0xf7f5f0,
    pbr.matteWhiteCeiling,
    0,
    halfPi,
    0,
    makeDownShape(SOUTH_TOWER_A_RING, [], 3.5),
  )
  // Exterior dark architectural slab top cap above 9F ceiling (y = 37.86) matching Tower A floor plate
  main.block(
    0,
    37.86,
    0,
    1,
    1,
    1,
    0xb4b8be,
    jrPbr().flamedGranite,
    0,
    -halfPi,
    0,
    makeUpShape(SOUTH_TOWER_A_RING, [], 4.0),
  )

  // 3. Full-Height Tower A Glazed Curtain Wall with Exact Open Terrace Doorway Portals!
  buildTowerA9fCurtainWall(main, detail, pbr, GFO_SOUTH_9F_TERRACE_PORTALS)

  // 4. Arriving 8F->9F Escalator Well Glass Guardrails & Full 4-Sided Interlayer Well Collar
  {
    const { u0, u1, v0, v1 } = esc8to9.well
    addFramelessGlassRail(main, pbr, u0 - 0.06, Y9, v0, u0 - 0.06, v1, 1.12)
    addFramelessGlassRail(main, pbr, u1 + 0.06, Y9, v0, u1 + 0.06, v1, 1.12)
    // Close north end (v0 = -61.0) since esc8to9 arrives south at v1 = -52.5!
    addFramelessGlassRail(main, pbr, u0 - 0.06, Y9, v0 - 0.06, u1 + 0.06, v0 - 0.06, 1.12)
    addWellCollar(main, {
      x0: u0 - 0.02,
      x1: u1 + 0.02,
      z0: v0 - 0.02,
      z1: v1 + 0.02,
      yLo: GFO_SLAB_METRICS['8F'].ceilingY! - 0.01,
      yHi: Y9 + 0.015,
      thickness: 0.12,
      outset: 0.02,
      wallColor: 0xefe8dc,
      trimColor: 0x8e724a,
      wallMaterial: archPlasterMat(),
      trimMaterial: pbr.brushedBronze,
    })
  }

  // ---- HERO 1: THE COSMOPOLITAN GRILL | BAR | TERRACE (9f_south_cosmopolitan_interior_01 & bar_02.jpg!) ----
  const cb = GFO_SOUTH_9F_COSMOPOLITAN_BOUNDS
  // Two-tone luxury floor (strictly disjoint at y = 33.026!):
  // West/Center dark charcoal slate tiles under the bar + East rich walnut planks under dining tables!
  main.block(-7.2, Y9 + 0.026, -54.0, 22.0, 0.004, 16.6, 0x5c5e62, pbr.travertine)
  main.block(11.0, Y9 + 0.026, -54.0, 14.0, 0.004, 16.6, 0xba9c7c, pbr.walnut)

  // Iconic Cosmopolitan West Entrance Sign & Warm Portal Header (u = -18.5)
  main.block(cb.u0, Y9 + 4.18, -53.8, 0.34, 1.05, 16.4, 0x24201e, pbr.darkCharcoalFrame)
  atlas.stamp('g9_cosmo_fascia', cb.u0 - 0.2, Y9 + 4.18, -53.8, -halfPi)
  atlas.stamp('g9_cosmo_fascia', cb.u0 + 0.2, Y9 + 4.18, -53.8, halfPi)

  // SIGNATURE FOREST OF 48 SLENDER MATTE-BLACK VERTICAL TUBULAR PENDANT LIGHTS (cosmopolitan_interior_01.jpg!)
  // Dropping gracefully from the lofty crisp white 37.80 ceiling over the L-shaped bar & dining zone!
  const rngPend = random(9092026)
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 8; col++) {
      const pu = -11.8 + col * 2.15 + (rngPend() - 0.5) * 0.45
      const pv = -58.5 + row * 1.95 + (rngPend() - 0.5) * 0.38
      const dropLen = 1.65 + ((row * 3 + col * 5) % 5) * 0.26
      const topY = ceilY - 0.04
      const botY = topY - dropLen
      detail.block(pu, (topY + botY) * 0.5, pv, 0.058, dropLen, 0.058, 0x2a2c30, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      // Tiny luminous warm downward pinpoint bulb at each tube tip!
      detail.dot(pu, botY - 0.015, pv, 0.068, 0.032, 0.068, 0xfff0c4, glow, true)
    }
  }
  // Recessed circular warm ceiling downlights across Cosmopolitan white soffit
  for (let u = -16; u <= 16; u += 4.5) {
    for (let v = -60; v <= -47; v += 4.5) {
      detail.dot(u, ceilY - 0.028, v, 0.18, 0.024, 0.18, 0xffecc0, glow, true)
    }
  }

  // Cosmopolitan Back North Feature Wall Details: Glowing Open-Kitchen Pass, Backlit Stemware Shelf & Framed Art!
  // Open-kitchen warm stainless pass window on g9_cosmo_wall_n1 (v = -62.2, facing +v south!)
  detail.block(-10.2, Y9 + 1.68, -62.18, 5.4, 1.55, 0.12, 0xfff0cc, glow)
  detail.block(-10.2, Y9 + 2.48, -62.12, 5.6, 0.1, 0.18, 0x262422, pbr.darkCharcoalFrame)
  detail.block(-10.2, Y9 + 0.92, -62.12, 5.6, 0.1, 0.18, 0x262422, pbr.darkCharcoalFrame)
  // Modernist framed artwork above the kitchen pass (cosmopolitan_bar_02.jpg!)
  atlas.stamp('g9_cosmo_art', -10.2, Y9 + 3.55, -62.14, 0)
  // Glowing amber backlit stemware vitrine on east end of north feature wall
  for (let tier = 0; tier < 3; tier++) {
    detail.block(3.2, Y9 + 1.15 + tier * 0.62, -62.18, 4.4, 0.06, 0.24, 0xffe2a4, glow)
  }

  for (const fx of GFO_SOUTH_TOP_FIXTURES) {
    if (fx.floor !== 9) continue
    if (fx.kind === 'cosmoWall') {
      main.block(fx.u, base9 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0x9c8672, pbr.walnut)
    } else if (fx.kind === 'cosmoBarMain') {
      // Iconic Matte-Black Slate L-Bar Main Run + Glowing 3-Tier Backlit Amber Bottle Tower + 7 Barstools
      // Counter shifted north so stools stay strictly inside g9_cosmo_bar_main collider!
      const barD = fx.d - 0.72
      const barV = fx.v - 0.35
      main.block(fx.u, base9 + (fx.height - 0.04) * 0.5, barV, fx.w - 0.08, fx.height - 0.04, barD, 0x34363a, pbr.darkCharcoalFrame)
      detail.block(fx.u, Y9 + fx.height + 0.02, barV, fx.w + 0.04, 0.06, barD + 0.12, 0x42444a, pbr.travertine)
      // Central glowing amber backlit bottle & stemware display rack rising above bar center!
      main.block(fx.u + 0.4, Y9 + 1.56, barV, 4.6, 0.92, 0.58, 0x2a2c30, pbr.darkCharcoalFrame)
      detail.block(fx.u + 0.4, Y9 + 1.56, barV + 0.22, 4.2, 0.76, 0.08, 0xffe0a0, glow)
      detail.block(fx.u + 0.4, Y9 + 1.56, barV - 0.22, 4.2, 0.76, 0.08, 0xffe0a0, glow)
      // Rows of colorful amber, emerald & ruby spirit bottles crowning the backlit bar rack
      const bottleCols = [0xd48a28, 0x2e7844, 0xa82c24, 0xe8c468, 0x285a88, 0xded8cc]
      for (let b = -6; b <= 6; b++) {
        detail.block(
          fx.u + 0.4 + b * 0.32,
          Y9 + 2.15,
          barV,
          0.085,
          0.26 + (Math.abs(b) % 2) * 0.06,
          0.085,
          bottleCols[Math.abs(b) % bottleCols.length],
          solid,
          0,
          0,
          0,
          cylGeo,
        )
      }
      // 7 sleek dark barstools with subtle crimson-bronze footrest rings strictly inside collider v1!
      const stoolV = fx.v + fx.d * 0.5 - 0.24
      for (let i = -3; i <= 3; i++) {
        const su = fx.u + 0.8 + i * 1.15
        detail.block(su, Y9 + 0.38, stoolV, 0.34, 0.68, 0.34, 0x2c2a28, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
        detail.block(su, Y9 + 0.22, stoolV, 0.38, 0.03, 0.38, 0xb87654, pbr.brushedBronze, 0, 0, 0, cylGeo)
        detail.block(su, Y9 + 0.74, stoolV, 0.38, 0.06, 0.38, 0x463a32, pbr.walnut, 0, 0, 0, cylGeo)
      }
    } else if (fx.kind === 'cosmoBarWing') {
      const wingW = fx.w - 0.68
      const wingU = fx.u + 0.32
      main.block(wingU, base9 + (fx.height - 0.04) * 0.5, fx.v, wingW, fx.height - 0.04, fx.d - 0.08, 0x34363a, pbr.darkCharcoalFrame)
      detail.block(wingU, Y9 + fx.height + 0.02, fx.v, wingW + 0.1, 0.06, fx.d + 0.04, 0x42444a, pbr.travertine)
      const stoolU = fx.u - fx.w * 0.5 + 0.24
      for (let i = -1; i <= 1; i++) {
        const sv = fx.v + i * 1.15
        detail.block(stoolU, Y9 + 0.38, sv, 0.34, 0.68, 0.34, 0x2c2a28, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
        detail.block(stoolU, Y9 + 0.74, sv, 0.38, 0.06, 0.38, 0x463a32, pbr.walnut, 0, 0, 0, cylGeo)
      }
    } else if (fx.kind === 'cosmoHostDesk') {
      main.block(fx.u, base9 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0x343230, pbr.darkCharcoalFrame)
      detail.block(fx.u, Y9 + fx.height + 0.08, fx.v, 0.24, 0.12, 0.24, 0xffe4a8, glow)
    } else if (fx.kind === 'cosmoTable') {
      // Crisp white-tablecloth fine-dining table + 4 dark-wood chairs tucked strictly inside cosmoTable collider!
      main.block(fx.u, Y9 + 0.46, fx.v, fx.w - 0.76, 0.64, fx.d - 0.56, 0xf2eee6, pbr.matteWhiteCeiling)
      detail.block(fx.u, Y9 + 0.82, fx.v, 0.12, 0.08, 0.12, 0xffe6a6, glow, 0, 0, 0, cylGeo)
      for (const sx of [-0.46, 0.46]) {
        for (const sz of [-0.48, 0.48]) {
          detail.block(fx.u + sx, Y9 + 0.42, fx.v + sz, 0.36, 0.72, 0.34, 0x3c342e, pbr.darkCharcoalFrame)
        }
      }
    }
  }

  // ---- HERO 2: Tower A Office Sky Lobby (9f_south_tower_a_skylobby_01.webp!) ----
  const sb = GFO_SOUTH_9F_SKYLOBBY_BOUNDS
  // Warm honey-oak timber plank floor across Sky Lobby lounge & Telecube hall (y = 33.026, strictly disjoint!)
  main.block(-14.0, Y9 + 0.026, -80.5, 44.0, 0.004, 24.0, 0xe0be90, pbr.warmOak)
  // Taupe stone backing wall tucked cleanly behind the 4 Telecube pods (inside their colliders!)
  main.block(-33.3, base9 + 2.34, -86.78, 6.56, 4.68, 0.14, 0xa89b8a, pbr.travertine)
  detail.block(-33.3, Y9 + 0.14, -86.68, 6.56, 0.18, 0.06, 0x48382c, pbr.walnut)

  // Bright recessed architectural ceiling light troffers across Tower A Office Sky Lobby & Lift Halls
  // Strictly clears both South lift shafts (grandFrontSouthLift @ (-33,-68) & gfoSouthEastLift @ (8.2,-70))!
  const overlapsLiftShaft = (lu: number, lv: number) =>
    GFO_SOUTH_TOP_LIFT_SHAFTS.some((lf) => {
      const b = lf.shaftBox
      return lu + 0.45 >= b.u0 - 0.5 && lu - 0.45 <= b.u1 + 0.5 && lv + 2.65 >= b.v0 - 0.5 && lv - 2.65 <= b.v1 + 0.5
    })
  for (const lv of [-68.0, -76.0, -84.0, -92.0]) {
    for (const lu of [-33.0, -24.0, -14.0, -4.0, 5.0]) {
      if (overlapsLiftShaft(lu, lv)) continue
      detail.block(lu, ceilY - 0.056, lv, 0.38, 0.022, 5.2, 0xe8e4dc, pbr.matteWhiteCeiling)
      detail.block(lu, ceilY - 0.078, lv, 0.24, 0.016, 5.0, 0xfff5de, glow)
    }
  }
  // Dedicated illuminated ceiling troffer cleanly illuminating the West 9F Lift Lobby apron (east of shaft)
  detail.block(-28.4, ceilY - 0.056, -68.0, 0.38, 0.022, 5.2, 0xe8e4dc, pbr.matteWhiteCeiling)
  detail.block(-28.4, ceilY - 0.078, -68.0, 0.24, 0.016, 5.0, 0xfff5de, glow)

  // ファミマ!! Tower A 9F Convenience Store
  for (const shop of GFO_SOUTH_TOP_SHOPS) {
    if (shop.floor === 9) buildRestaurantStorefront(main, detail, atlas, pbr, shop)
  }

  for (const fx of GFO_SOUTH_TOP_FIXTURES) {
    if (fx.floor !== 9) continue
    if (fx.kind === 'towerATelecube') {
      // Iconic blue-and-white TELECUBE glass work booth (9f_south_tower_a_skylobby_01.webp!)
      // Matte warm-white side/top shell + clear glass front door + bright blue left branding strip + interior desk!
      main.block(fx.u, base9 + (fx.height - 0.04) * 0.5, fx.v - 0.08, fx.w, fx.height - 0.04, fx.d - 0.16, 0xf2eee6, pbr.matteWhiteCeiling)
      main.block(fx.u + 0.18, base9 + (fx.height - 0.16) * 0.5, fx.v + fx.d * 0.5 - 0.04, fx.w * 0.62, fx.height - 0.16, 0.04, 0xffffff, pbr.clearGlass)
      detail.block(fx.u + 0.18, Y9 + 0.78, fx.v - 0.12, 0.72, 0.05, 0.44, 0xd8ba90, pbr.warmOak) // Interior desk
      detail.block(fx.u + 0.18, Y9 + fx.height - 0.12, fx.v, 0.54, 0.03, 0.54, 0xfff4da, glow) // Interior ceiling LED
      if (fx.label) {
        atlas.stamp(`g9_telecube_${fx.label}`, fx.u - fx.w * 0.33, base9 + (fx.height - 0.08) * 0.5, fx.v + fx.d * 0.5 + 0.03, 0)
      }
    } else if (fx.kind === 'towerAReception') {
      // Sleek champagne-stone & walnut Tower A Sky Lobby Concierge / Reception Desk
      main.block(fx.u, base9 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xebe4d6, pbr.champagneLimestone)
      detail.block(fx.u, Y9 + fx.height + 0.02, fx.v, fx.w + 0.08, 0.06, fx.d + 0.08, 0xc2a282, pbr.walnut)
      // Suspended illuminated Tower A Sky Lobby header above desk
      main.block(fx.u, Y9 + 3.45, fx.v, 4.8, 0.78, 0.14, 0x262422, pbr.darkCharcoalFrame)
      for (const du of [-1.8, 1.8]) {
        detail.block(fx.u + du, Y9 + 4.22, fx.v, 0.032, 0.96, 0.032, 0x9aa0a6, steel)
      }
      atlas.stamp('g9_tower_a_reception', fx.u, Y9 + 3.45, fx.v + 0.09, 0)
      atlas.stamp('g9_tower_a_reception', fx.u, Y9 + 3.45, fx.v - 0.09, pi)
    } else if (fx.kind === 'towerAGateBank') {
      // Sleek brushed-stainless security flap-turnstile pedestals + clear glass wings + backlit 10F–38F header!
      const lanes = 7
      for (let i = 0; i <= lanes; i++) {
        const gu = fx.u - fx.w * 0.46 + (i * fx.w * 0.92) / lanes
        main.block(gu, Y9 + 0.52, fx.v, 0.22, 0.96, 1.14, 0xd4d8dc, pbr.brushedAluminum)
        detail.block(gu, Y9 + 1.02, fx.v + 0.36, 0.14, 0.028, 0.18, 0x52c8ff, glow) // IC card reader pad!
        if (i < lanes) {
          detail.block(gu + (fx.w * 0.92) / (lanes * 2), Y9 + 0.56, fx.v, (fx.w * 0.84) / lanes, 0.62, 0.03, 0xffffff, pbr.clearGlass)
        }
      }
      // Backlit dark overhead Office Tenants Only portal beam
      main.block(fx.u, Y9 + 3.48, fx.v, 6.6, 0.84, 0.18, 0x202226, pbr.darkCharcoalFrame)
      for (const du of [-2.4, 2.4]) {
        detail.block(fx.u + du, Y9 + 4.24, fx.v, 0.036, 0.94, 0.036, 0x9aa0a6, steel)
      }
      atlas.stamp(fx.u < -8 ? 'g9_office_bank_a' : 'g9_office_bank_b', fx.u, Y9 + 3.48, fx.v + 0.12, 0)
    } else if (fx.kind === 'towerALoungeBench') {
      main.block(fx.u, Y9 + 0.24, fx.v, fx.w, 0.4, fx.d, 0x484440, pbr.darkCharcoalFrame)
      detail.block(fx.u, Y9 + 0.46, fx.v, fx.w + 0.06, 0.06, fx.d + 0.06, 0xd8bc92, pbr.warmOak)
    }
  }

  // Warm illuminated background silhouette of non-public 10F–38F office elevator portals
  // mounted flush along the Tower A north wall line (-34.93, -107.12) -> (17.41, -105.08) so 0 free-walk clipping!
  const northWallYaw = Math.atan2(-(-105.08 - -107.12), 17.41 - -34.93)
  for (let i = 0; i < 6; i++) {
    const lu = -26.0 + i * 7.8
    const frac = (lu - -34.93) / (17.41 - -34.93)
    const lv = -107.12 + frac * (-105.08 - -107.12) + 0.14
    main.block(lu, Y9 + 1.4, lv, 1.85, 2.65, 0.08, 0xc8ccd0, pbr.brushedAluminum, northWallYaw)
    detail.block(lu, Y9 + 2.86, lv + 0.04, 1.95, 0.06, 0.08, 0xffe4b0, glow, northWallYaw)
  }

  // Hanging 9F Sky Lobby & Terrace Garden Wayfinding Signs
  umedaHangingSign(detail, {
    x: -26.0,
    y: 36.2,
    z: -50.2,
    w: 4.4,
    h: 0.64,
    rot: 0,
    ceilingY: ceilY - 0.04,
    theme: 'grandFront',
    front: { jp: '南館テラスガーデン（屋外） · THE COSMOPOLITAN', en: 'Open-Sky Terrace Garden · THE COSMOPOLITAN', arrow: 'up' },
    back: { jp: 'タワーA スカイロビー · ファミマ!! · エレベーター', en: 'Tower A Sky Lobby · Famima!! · Lifts', arrow: 'up' },
    name: 'GFO South 9F Terrace Portal Wayfinding',
  })
  umedaHangingSign(detail, {
    x: -20.0,
    y: 36.2,
    z: -68.0,
    w: 4.2,
    h: 0.62,
    rot: halfPi,
    ceilingY: ceilY - 0.04,
    theme: 'grandFront',
    front: { jp: 'ファミマ!! · 東EV · THE COSMOPOLITAN', en: 'Famima!! · East Lift · THE COSMOPOLITAN', arrow: 'up' },
    back: { jp: '西テラス展望デッキ · 西EV · TELECUBE', en: 'West Terrace Overlook · West Lift · TELECUBE', arrow: 'up' },
    name: 'GFO South 9F Lift Boulevard Wayfinding',
  })

  void sb

  atlas.flush(mainG, 92)
  main.finish(110)
  detail.finish(70)

  return oscFloorVisibility({
    floorY: GFO_SOUTH_9F_Y,
    ...SOUTH_WORLD_AABB,
    dy: 6.5,
    detailDy: 5.5,
  }).attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// 6. Floor 9 Open-Sky Rooftop Garden Builder (y = 33, ZERO OVERHEAD ROOF!):
//    南館テラスガーデン — Curved Solar-Panel Outer Balustrade, Pale Stone
//    Promenade, Warm Uplights & Bollards, Evergreen Trees & Lawn Berms,
//    Central Matte-Brown Cylindrical Pavilion & Twilight Viewing Benches!
// ----------------------------------------------------------------------------

function buildFloor9TerraceGarden(scene: T.Scene, pbr: OscRetailPbrPalette, kit: ReturnType<typeof greeneryKit>) {
  const mainG = makeSouthGroup(scene, 'Grand Front South 9F Terrace Garden Main')
  const detailG = makeSouthGroup(scene, 'Grand Front South 9F Terrace Garden Detail')
  const main = new Batch(mainG)
  const detail = new Batch(detailG)

  const Y9 = GFO_SOUTH_9F_Y
  const base9 = Y9 + 0.036

  // 1. Dark Warm-Charcoal Outdoor Stone Deck Base across SOUTH_9F_TERRACE_RING (y = 33.020)
  main.block(
    0,
    Y9 + 0.02,
    0,
    1,
    1,
    1,
    0x666460,
    pbr.travertine,
    0,
    -halfPi,
    0,
    makeUpShape(SOUTH_9F_TERRACE_RING, [], 3.0),
  )

  // 2. Winding Pale Champagne-Stone Garden Promenade Walkways (y = 33.026 -> strictly disjoint!)
  //    Matching 9f_south_terrace_garden_day_04.jpg's graceful pale stone loops around the central pavilion!
  const southWalkLoop: Point[] = [
    [-29.5, -44.2],
    [12.0, -43.2],
    [12.0, -34.0],
    [10.0, -15.5],
    [25.5, -15.5],
    [25.5, 6.2],
    [-4.0, 6.2],
    [-19.5, -10.5],
    [-33.5, -27.5],
  ]
  const pavHaloHole: Point[] = []
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * pi * 2
    pavHaloHole.push([
      GFO_SOUTH_9F_PAVILION.u + Math.cos(a) * (GFO_SOUTH_9F_PAVILION.radius + 0.35),
      GFO_SOUTH_9F_PAVILION.v + Math.sin(a) * (GFO_SOUTH_9F_PAVILION.radius + 0.35),
    ])
  }
  main.block(
    0,
    Y9 + 0.026,
    0,
    1,
    1,
    1,
    0xeae2d2,
    pbr.champagneLimestone,
    0,
    -halfPi,
    0,
    makeUpShape(southWalkLoop, [pavHaloHole], 2.5),
  )
  // West Terrace Overlook pale stone boardwalk strip overlooking Grand Green Osaka & Umeda Sky Building!
  main.block(-48.6, Y9 + 0.026, -77.0, 4.6, 0.004, 46.0, 0xe8e0d0, pbr.champagneLimestone)

  // 3. Curved Solar-Panel Outer Parapet + Open-View Dark-Steel Twilight Viewing Rail!
  //    (Exact visual match to 9f_south_terrace_garden_day_04.jpg & night_01..03.jpg!)
  for (const [a, b] of GFO_SOUTH_9F_TERRACE_OUTER_EDGES) {
    const dx = b[0] - a[0]
    const dz = b[1] - a[1]
    const len = Math.hypot(dx, dz)
    if (len < 0.12) continue
    const yaw = Math.atan2(-dz, dx)
    const mx = (a[0] + b[0]) * 0.5
    const mz = (a[1] + b[1]) * 0.5
    const nx = Math.sin(yaw)
    const nz = Math.cos(yaw)
    const inSign = inRing([...SOUTH_9F_TERRACE_RING], mx - nx * 0.5, mz - nz * 0.5) ? -1 : 1
    const outSign = -inSign

    // Silver-grey outer coping curb right at edge
    main.block(mx, Y9 + 0.18, mz, len + 0.06, 0.32, 0.42, 0xcac8c0, pbr.brushedAluminum, yaw)

    // Slanted dark-navy photovoltaic SOLAR PANEL ARRAYS perched along the outer parapet lip!
    const solarU = mx + outSign * nx * 0.24
    const solarV = mz + outSign * nz * 0.24
    const panelPitch = outSign * 0.32
    main.block(solarU, Y9 + 0.46, solarV, Math.max(0.1, len - 0.18), 0.055, 0.92, 0x26354a, pbr.darkCharcoalFrame, yaw, panelPitch, 0)
    // Silver aluminum solar-cell frame strips dividing the photovoltaic modules
    const modules = Math.max(1, Math.round(len / 1.85))
    for (let m = 0; m <= modules; m++) {
      const t = len * (m / modules - 0.5)
      const [su, sv] = localPoint(solarU, solarV, yaw, t, 0)
      detail.block(su, Y9 + 0.49, sv, 0.045, 0.03, 0.94, 0xc8ced4, pbr.brushedAluminum, yaw, panelPitch, 0)
    }

    // Inner open-view dark-steel horizontal-wire twilight railing (inset 0.45 m inside rim, h = 1.22 m!)
    // Preserves 100% unobstructed night skyline vistas matching night_01..03.jpg!
    const railU = mx + inSign * nx * 0.45
    const railV = mz + inSign * nz * 0.45
    // Top flat handrail + 3 slender horizontal steel wire/bar rails
    main.block(railU, Y9 + 1.22, railV, len + 0.04, 0.052, 0.064, 0x2a2d32, pbr.darkCharcoalFrame, yaw)
    for (const ry of [0.34, 0.62, 0.92]) {
      detail.block(railU, Y9 + ry, railV, len, 0.022, 0.024, 0x363a40, steel, yaw)
    }
    const posts = Math.max(2, Math.round(len / 2.4))
    for (let p = 0; p <= posts; p++) {
      const t = len * (p / posts - 0.5)
      const [pu, pv] = localPoint(railU, railV, yaw, t, 0)
      detail.block(pu, Y9 + 0.62, pv, 0.05, 1.18, 0.05, 0x2a2d32, steel, yaw)
    }
  }

  // Neat planted hedge gate closing the narrow east service strip (u in [21.6, 26.6], v = -53.0)
  main.block(24.4, Y9 + 0.34, -53.0, 5.6, 0.62, 0.8, 0xd8d2c6, pbr.travertine)
  for (let i = -2; i <= 2; i++) {
    detail.block(24.4 + i * 1.05, Y9 + 0.68, -53.0, 0.56, 0.54, 0.56, 0x8db664, kit.mat, i * 1.3, 0, 0, kit.shrubbery)
  }

  // 4. Iconic Central Matte-Brown Cylindrical Pavilion, Lush Lawn Berms, Evergreen Trees,
  //    Warm Uplights, Bollard Lamps & Twilight Viewing Benches!
  const rng = random(909909)
  for (const fx of GFO_SOUTH_TOP_FIXTURES) {
    if (fx.floor !== 9) continue
    if (fx.kind === 'terracePavilion') {
      // Exact match to 9f_south_terrace_garden_day_04.jpg dead-center cylindrical pavilion!
      const diam = fx.w
      const h = fx.height
      // Circular pale stone plinth + warm recessed grazing uplight halo around base
      main.block(fx.u, Y9 + 0.14, fx.v, diam + 0.55, 0.22, diam + 0.55, 0xe2dbd0, pbr.champagneLimestone, 0, 0, 0, fineCylGeo)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * pi * 2
        detail.dot(
          fx.u + Math.cos(a) * (diam * 0.5 + 0.14),
          Y9 + 0.27,
          fx.v + Math.sin(a) * (diam * 0.5 + 0.14),
          0.16,
          0.04,
          0.16,
          0xffe2a4,
          glow,
          true,
        )
      }
      // Fluted warm matte-grey concrete drum wall
      main.block(fx.u, Y9 + 0.25 + (h - 0.42) * 0.5, fx.v, diam, h - 0.42, diam, 0xa8a39a, pbr.travertine, 0, 0, 0, fineCylGeo)
      // Subtle vertical architectural bronze seam flutes around drum circumference
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * pi * 2
        detail.block(
          fx.u + Math.cos(a) * (diam * 0.5 + 0.015),
          Y9 + 0.25 + (h - 0.42) * 0.5,
          fx.v + Math.sin(a) * (diam * 0.5 + 0.015),
          0.05,
          h - 0.46,
          0.05,
          0x78726a,
          pbr.darkCharcoalFrame,
          -a,
        )
      }
      // Signature flat matte-brown circular roof cap disc (day_04.jpg!)
      main.block(fx.u, Y9 + h - 0.08, fx.v, diam + 0.18, 0.18, diam + 0.18, 0x5c4a3e, pbr.walnut, 0, 0, 0, fineCylGeo)
    } else if (fx.kind === 'terraceBerm') {
      // Sculpted pale-stone curbed raised garden berm + lush lawn top + multi-species greeneryKit trees & shrubs!
      main.block(fx.u, base9 + 0.2, fx.v, fx.w, 0.4, fx.d, 0xded7ca, pbr.champagneLimestone, fx.yaw)
      main.block(fx.u, base9 + 0.43, fx.v, fx.w - 0.36, 0.08, fx.d - 0.36, 0x96b868, jrPbr().turfPbr, fx.yaw)

      // Populate multi-trunked evergreen & deciduous rooftop trees (greeneryKit!) with warm base uplights!
      const treeCount = Math.max(2, Math.min(5, Math.floor((fx.w * fx.d) / 18)))
      for (let t = 0; t < treeCount; t++) {
        const frac = treeCount > 1 ? t / (treeCount - 1) - 0.5 : 0
        const spanU = fx.w > fx.d ? fx.w * 0.62 * frac : (rng() - 0.5) * fx.w * 0.35
        const spanV = fx.d >= fx.w ? fx.d * 0.62 * frac : (rng() - 0.5) * fx.d * 0.35
        const [tu, tv] = localPoint(fx.u, fx.v, fx.yaw, spanU, spanV)
        const sc = 0.62 + rng() * 0.24
        const kind = (t + (fx.variant ?? 0)) % 4
        const tYaw = rng() * pi * 2
        main.block(tu, base9 + 0.46, tv, sc * 0.9, sc, sc * 0.9, 0xe8f4ce, kit.mat, tYaw, 0, 0, kit.trees[kind])
        // Subtle warm champagne-gold winter twilight illumination on rooftop garden trees!
        detail.block(tu, base9 + 0.46, tv, sc * 0.9, sc, sc * 0.9, 0xfff2cc, kit.lightMat, tYaw, 0, 0, kit.lights[kind])
        // Warm recessed stone ground uplight dot at tree base
        detail.dot(tu + 0.32, base9 + 0.49, tv + 0.32, 0.2, 0.04, 0.2, 0xffe4a4, glow, true)
      }
      // Lush underplanting shrubs & ornamental grasses along berm perimeter
      const shrubCount = Math.max(6, Math.min(14, Math.floor((fx.w + fx.d) * 0.7)))
      for (let s = 0; s < shrubCount; s++) {
        const lu = (rng() - 0.5) * (fx.w - 1.0)
        const lv = (rng() - 0.5) * (fx.d - 1.0)
        const [su, sv] = localPoint(fx.u, fx.v, fx.yaw, lu, lv)
        const sc = 0.52 + rng() * 0.36
        detail.block(
          su,
          base9 + 0.46,
          sv,
          sc,
          sc * 0.85,
          sc,
          s % 3 === 0 ? 0xd0be7e : 0x8fb868,
          kit.mat,
          rng() * pi * 2,
          0,
          0,
          s % 3 === 0 ? kit.grass : kit.shrubbery,
        )
      }
    } else if (fx.kind === 'terraceBench') {
      // Sculpted pale-stone & warm-timber twilight viewing bench (day_04.jpg!)
      const longAlongU = fx.w >= fx.d
      const legOffset = (longAlongU ? fx.w : fx.d) * 0.34
      for (const sgn of sides) {
        const [lu, lv] = localPoint(fx.u, fx.v, fx.yaw, longAlongU ? sgn * legOffset : 0, longAlongU ? 0 : sgn * legOffset)
        main.block(lu, Y9 + 0.22, lv, longAlongU ? 0.24 : fx.w - 0.1, 0.38, longAlongU ? fx.d - 0.1 : 0.24, 0xdcd6ca, pbr.champagneLimestone, fx.yaw)
      }
      main.block(fx.u, Y9 + 0.44, fx.v, fx.w, 0.08, fx.d, 0xdab88c, pbr.warmOak, fx.yaw)
      // Soft under-bench warm night grazing strip
      detail.block(fx.u, Y9 + 0.38, fx.v, fx.w * 0.72, 0.028, fx.d * 0.52, 0xffe2a4, glow, fx.yaw)
    } else if (fx.kind === 'terracePlanter') {
      main.block(fx.u, base9 + 0.3, fx.v, fx.w, 0.6, fx.d, 0xe2dbd0, pbr.champagneLimestone)
      detail.block(fx.u, base9 + 0.62, fx.v, 0.56, 0.64, 0.56, 0xe4f2c8, kit.mat, fx.u * 0.4, 0, 0, kit.trees[0])
      detail.block(fx.u, base9 + 0.62, fx.v, 0.56, 0.64, 0.56, 0xfff2cc, kit.lightMat, fx.u * 0.4, 0, 0, kit.lights[0])
    }
  }

  // 5. Rhythmic Warm Dark-Bronze Garden Bollard Lamps perched cleanly inside the raised
  //    planter berm stone curbs (visible along all South & West paths, 0 walkable obstruction!)
  for (const fx of GFO_SOUTH_TOP_FIXTURES) {
    if (fx.floor !== 9 || fx.kind !== 'terraceBerm') continue
    const hw = fx.w * 0.5 - 0.14
    const hd = fx.d * 0.5 - 0.14
    for (const [lu, lv] of [
      [-hw, -hd],
      [hw, -hd],
      [-hw, hd],
      [hw, hd],
    ]) {
      const [bu, bv] = localPoint(fx.u, fx.v, fx.yaw, lu, lv)
      detail.block(bu, base9 + 0.62, bv, 0.14, 0.44, 0.14, 0x36322e, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      detail.block(bu, base9 + 0.82, bv, 0.15, 0.12, 0.15, 0xffe4a8, glow, 0, 0, 0, cylGeo)
      detail.block(bu, base9 + 0.9, bv, 0.18, 0.04, 0.18, 0x2c2824, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
    }
  }

  main.finish(220)
  detail.finish(120)

  // Visible across 9F AND from skyline vantage points (Granvia 19F, North Gate, Grand Green Osaka!)
  const [cx, cz] = southToWorld(-8.0, -35.0)
  const updateMain = visibleNear(mainG, (p) => p.y >= 16 && Math.hypot(p.x - cx, p.z - cz) < 260)
  const updateDetail = visibleNear(detailG, (p) => p.y >= 26 && Math.hypot(p.x - cx, p.z - cz) < 130)
  return (p: Pos) => {
    updateMain(p)
    updateDetail(p)
  }
}

// ----------------------------------------------------------------------------
// 7. Public Entry Point
// ----------------------------------------------------------------------------

export function gfoSouthTopArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const kit = greeneryKit(scene)
  const updates = [
    buildFloor7(scene, pbr),
    buildFloor8(scene, pbr, kit),
    buildFloor9Indoor(scene, pbr),
    buildFloor9TerraceGarden(scene, pbr, kit),
  ]
  return (p: Pos) => {
    for (const fn of updates) fn(p)
  }
}
