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
  atriumEdge,
  NORTH_9F_TERRACE_RING,
  NORTH_TOWER_B_RING,
  NORTH_UPPER_RING,
  northWing,
} from './gfoCoreLayout.ts'
import {
  boxToRingUV,
  GFO_NORTH_6F_CEILING,
  GFO_NORTH_6F_COLUMNS_UV,
  GFO_NORTH_6F_KINDAI_BOUNDS,
  GFO_NORTH_6F_LIFT_SHAFTS,
  GFO_NORTH_6F_MAIN_LOUNGE_BOUNDS,
  GFO_NORTH_6F_ROJIURA_BOUNDS,
  GFO_NORTH_6F_ROUND_BAR,
  GFO_NORTH_6F_SEIJURO_BOUNDS,
  GFO_NORTH_6F_WINDOW_AREA_BOUNDS,
  GFO_NORTH_6F_Y,
  GFO_NORTH_9F_INDOOR_CEILING_Y,
  GFO_NORTH_9F_LIFT_SHAFTS,
  GFO_NORTH_9F_TERRACE_OUTER_EDGES,
  GFO_NORTH_9F_TOWER_B_PORTALS,
  GFO_NORTH_9F_TOWER_C_WALL_EDGES,
  GFO_NORTH_9F_VESTIBULE_BOX,
  GFO_NORTH_9F_VESTIBULE_PORTALS,
  GFO_NORTH_9F_VESTIBULE_RING_UV,
  GFO_NORTH_9F_Y,
  GFO_NORTH_TOP_ESCALATOR,
  GFO_NORTH_TOP_FIXTURES,
  GFO_NORTH_TOP_SHOPS,
  gfoNorth6fWindowEdges,
  northToWorld,
  type GfoFaceDir,
  type GfoNorthDoorPortalSpec,
  type GfoNorthTopShopSpec,
} from './gfoNorthTopLayout.ts'
import { greeneryKit } from './parkFlora.ts'

// ============================================================================
// Phase 4A — Grand Front Osaka North 6F, 7F–8F Atrium Facades & 9F 4K Art
//   (2026-12-15 18:18 JST twilight)
//
// 4K Rendering, Shader, VRAM & Coplanar Guardrails:
//   - ZERO new custom onBeforeCompile WebGL shaders (`resident === 124`):
//     strictly reuses oscRetailPbr(), OscSignAtlas (2 packed FrontSide atlases,
//     <= 2048 x 1600), greeneryKit(scene), umedaHangingSign(), solid/steel/glow.
//   - Strictly FrontSide-only meshes & materials across 6F, 7F–8F & 9F.
//   - World-meter tiled floor & ceiling UVs (0 UV stretch on ShapeGeometry!).
//   - Strictly disjoint vertical strata (ZERO coplanar overlaps!):
//       base floor = Y + 0.020, disjoint zone overlay = Y + 0.026,
//       secondary rug / brick / tile inlay = Y + 0.030, checker accent = Y + 0.033,
//       legs/furniture grounded cleanly at Y + 0.030..0.036.
//   - ZERO double-saturated orange wood floors (desaturated travertine/stone
//     albedos everywhere!).
//   - Every chair, stool & table leg grounded cleanly to Y + 0.03!
//   - Multi-line canvas painters for square directories (0 squished text!).
//   - Every ceiling troffer strictly clear of ALL North lift shafts!
//   - 100% OPEN SKY over 9F 北館テラスガーデン (ZERO roof/slab overhead!).
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const sides = [-1, 1] as const

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const fineCylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 32)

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

/** Strictly FrontSide frameless clear-glass balustrade (0 DoubleSide, 0 coplanar). */
function addFramelessGlassRail(
  b: Batch,
  pbr: OscRetailPbrPalette,
  u0: number,
  y: number,
  v0: number,
  u1: number,
  v1: number,
  height = 1.14,
  shoeTint = 0x3b3d42,
) {
  const len = Math.hypot(u1 - u0, v1 - v0)
  if (len < 0.08) return
  const yaw = Math.atan2(v0 - v1, u1 - u0)
  const cu = (u0 + u1) * 0.5
  const cv = (v0 + v1) * 0.5
  b.block(cu, y + 0.08, cv, len, 0.088, 0.09, shoeTint, pbr.darkCharcoalFrame, yaw)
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

/** Grounded bar stool: vertical legs/base cleanly down to y + 0.03 (ZERO floating stools!). */
function addGroundedStool(
  detail: Batch,
  pbr: OscRetailPbrPalette,
  u: number,
  y: number,
  v: number,
  seatH = 0.72,
  seatTint = 0x625042,
  withBack = false,
  backDirU = 0,
  backDirV = 0,
) {
  const legH = seatH - 0.055
  const legCy = y + 0.03 + legH * 0.5
  // Base plate resting flush on floor at y + 0.036
  detail.block(u, y + 0.042, v, 0.34, 0.024, 0.34, 0x26282c, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
  // Vertical central steel stem grounded cleanly from y + 0.03 up to seat underside
  detail.block(u, legCy, v, 0.065, legH, 0.065, 0x2a2c30, steel, 0, 0, 0, cylGeo)
  // Subtle bronze footrest ring
  detail.block(u, y + 0.24, v, 0.32, 0.024, 0.32, 0xb89662, pbr.brushedBronze, 0, 0, 0, cylGeo)
  // Circular seat cushion/wood disc (vertical cylinder!)
  detail.block(u, y + seatH, v, 0.38, 0.055, 0.38, seatTint, pbr.travertine, 0, 0, 0, cylGeo)
  if (withBack) {
    detail.block(
      u + backDirU * 0.17,
      y + seatH + 0.16,
      v + backDirV * 0.17,
      backDirU !== 0 ? 0.055 : 0.34,
      0.28,
      backDirV !== 0 ? 0.055 : 0.34,
      seatTint,
      pbr.travertine,
    )
  }
}

/** Grounded dining chair: 4 legs strictly down to y + 0.03 (ZERO floating chairs!). */
function addGroundedChair(
  detail: Batch,
  pbr: OscRetailPbrPalette,
  u: number,
  y: number,
  v: number,
  backDirU: number,
  backDirV: number,
  seatTint = 0x685a4c,
) {
  const seatY = y + 0.45
  const legH = 0.41
  const legCy = y + 0.03 + legH * 0.5
  for (const sx of [-0.16, 0.16]) {
    for (const sz of [-0.16, 0.16]) {
      detail.block(u + sx, legCy, v + sz, 0.04, legH, 0.04, 0x282a2e, steel)
    }
  }
  detail.block(u, seatY, v, 0.42, 0.05, 0.42, seatTint, pbr.travertine)
  detail.block(
    u + backDirU * 0.18,
    seatY + 0.22,
    v + backDirV * 0.18,
    backDirU !== 0 ? 0.05 : 0.4,
    0.38,
    backDirV !== 0 ? 0.05 : 0.4,
    seatTint,
    pbr.travertine,
  )
}

/** Grounded dining table: sturdy base/legs down to y + 0.03 + tabletop at y + h. */
function addGroundedTable(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  u: number,
  y: number,
  v: number,
  w: number,
  d: number,
  h = 0.76,
  topTint = 0xc8b8a2,
  topMat?: T.Material,
) {
  const legH = h - 0.06
  const legCy = y + 0.03 + legH * 0.5
  if (w > 1.8) {
    for (const su of [-w * 0.36, w * 0.36]) {
      detail.block(u + su, y + 0.042, v, 0.36, 0.024, Math.min(0.46, d * 0.7), 0x24262a, pbr.darkCharcoalFrame)
      detail.block(u + su, legCy, v, 0.1, legH, 0.1, 0x26282c, steel)
    }
  } else {
    detail.block(u, y + 0.042, v, 0.46, 0.024, 0.46, 0x24262a, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
    detail.block(u, legCy, v, 0.11, legH, 0.11, 0x26282c, steel, 0, 0, 0, cylGeo)
  }
  main.block(u, y + h - 0.025, v, w, 0.055, d, topTint, topMat ?? pbr.travertine)
}

// ----------------------------------------------------------------------------
// 1. Custom 4K Canvas Signage & Multi-Line Directory Painters
// ----------------------------------------------------------------------------

function drawUmekitaFloorPortalSign(c: Ink, w: number, h: number) {
  // Exact match to 6f_north_umekita_floor_corridor_05.jpg:
  // Matte-black board with crisp champagne-gold deco frame, glowing white infinity-loop mark & "UMEKITA FLOOR"!
  c.fillStyle = '#18191c'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#c8aa68'
  c.lineWidth = Math.max(4, h * 0.028)
  const padX = w * 0.08
  const padY = h * 0.14
  c.strokeRect(padX, padY, w - padX * 2, h - padY * 2)

  // Glowing white stylized infinity-loop UMEKITA FLOOR emblem on left
  c.save()
  c.strokeStyle = '#ffffff'
  c.lineWidth = Math.max(6, h * 0.065)
  c.beginPath()
  c.arc(w * 0.24, h * 0.54, h * 0.16, 0, pi * 2)
  c.stroke()
  c.beginPath()
  c.arc(w * 0.31, h * 0.42, h * 0.14, 0, pi * 2)
  c.stroke()
  c.restore()

  label(c, 'UMEKITA', w * 0.62, h * 0.33, h * 0.18, '#f0e6cc', 760, 'center', w * 0.42)
  label(c, 'FLOOR', w * 0.62, h * 0.62, h * 0.42, '#ffffff', 880, 'center', w * 0.46)
}

function drawKindaiWavePlaque(c: Ink, w: number, h: number) {
  // Exact match to 6f_north_kindai_fisheries_storefront_01.jpg:
  // Sculpted white ocean-wave plaster texture + graceful ink brush "近大卒の魚と紀州の恵み 近畿大学水産研究所" + red hanko seal!
  const gr = c.createLinearGradient(0, 0, 0, h)
  gr.addColorStop(0, '#f7f5f0')
  gr.addColorStop(0.5, '#ffffff')
  gr.addColorStop(1, '#ebe7de')
  c.fillStyle = gr
  c.fillRect(0, 0, w, h)
  // Subtle sculpted horizontal wave relief shading bands
  c.fillStyle = 'rgba(150, 145, 136, 0.16)'
  for (let row = 0; row < 6; row++) {
    const ry = h * (0.12 + row * 0.16)
    c.beginPath()
    c.moveTo(0, ry)
    for (let x = 0; x <= w; x += w / 16) {
      c.lineTo(x, ry + Math.sin((x / w) * pi * 6 + row * 0.9) * (h * 0.045))
    }
    c.lineTo(w, ry + h * 0.05)
    c.lineTo(0, ry + h * 0.05)
    c.closePath()
    c.fill()
  }
  // Small ink fish illustration on left + brush subtitle
  c.strokeStyle = '#2c2926'
  c.lineWidth = Math.max(2, h * 0.014)
  c.beginPath()
  c.ellipse(w * 0.11, h * 0.52, h * 0.08, h * 0.24, 0, 0, pi * 2)
  c.stroke()
  label(c, '近大卒の魚 と 紀州の恵み', w * 0.26, h * 0.54, h * 0.2, '#3a3632', 640, 'center', w * 0.24)

  // Signature bold Mincho/brush calligraphy title
  c.save()
  c.font = `700 ${Math.round(h * 0.44)}px "Yu Mincho", "Hiragino Mincho ProN", serif`
  c.fillStyle = '#1b1917'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('近畿大学水産研究所', w * 0.62, h * 0.52, w * 0.46)
  c.restore()

  // Vermilion square hanko artist seal on right
  const sealS = h * 0.28
  c.fillStyle = '#c82a24'
  c.fillRect(w * 0.875, h * 0.5 - sealS * 0.5, sealS, sealS)
  label(c, '近大', w * 0.875 + sealS * 0.5, h * 0.51, sealS * 0.42, '#fff5ec', 780, 'center', sealS * 0.85)
}

function drawSeijuroHeader(c: Ink, w: number, h: number) {
  // Exact match to 6f_north_umekita_floor_seijuro_07.jpg:
  // Warm blonde timber fascia divided by matte-black frame ribs, bold dark-brass calligraphy "お好み焼 清十郎 SEIJURO"
  // flanked by TWO iconic fanned-spatula (ヘラ) black iron crests!
  const gr = c.createLinearGradient(0, 0, 0, h)
  gr.addColorStop(0, '#dfc092')
  gr.addColorStop(0.5, '#e8cda2')
  gr.addColorStop(1, '#cfa978')
  c.fillStyle = gr
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#18191c'
  c.lineWidth = Math.max(8, h * 0.08)
  c.strokeRect(4, 4, w - 8, h - 8)
  // Two matte-black vertical frame dividers separating center name from spatula crests
  c.fillStyle = '#18191c'
  c.fillRect(w * 0.23, 0, w * 0.02, h)
  c.fillRect(w * 0.75, 0, w * 0.02, h)

  // Draw fanned 5-spatula iron crests on left & right wings!
  const drawSpatulaFan = (cx: number) => {
    c.save()
    c.translate(cx, h * 0.72)
    for (let k = -2; k <= 2; k++) {
      c.save()
      c.rotate(k * 0.36)
      c.fillStyle = k % 2 === 0 ? '#2b2d30' : '#4a4e54'
      c.fillRect(-h * 0.055, -h * 0.52, h * 0.11, h * 0.48)
      c.fillRect(-h * 0.12, -h * 0.56, h * 0.24, h * 0.22)
      c.restore()
    }
    c.restore()
  }
  drawSpatulaFan(w * 0.115)
  drawSpatulaFan(w * 0.885)

  // Warm backlit halo behind brass-black brush title
  const rad = c.createRadialGradient(w * 0.5, h * 0.48, h * 0.05, w * 0.5, h * 0.48, w * 0.22)
  rad.addColorStop(0, 'rgba(255, 245, 210, 0.85)')
  rad.addColorStop(1, 'rgba(255, 245, 210, 0)')
  c.fillStyle = rad
  c.fillRect(w * 0.25, 0, w * 0.5, h)

  c.save()
  c.font = `900 ${Math.round(h * 0.42)}px "Yu Mincho", "Hiragino Mincho ProN", serif`
  c.fillStyle = '#201812'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('お好み焼 清十郎', w * 0.5, h * 0.46, w * 0.44)
  c.restore()
  label(c, 'S E I J U R O   ·   O S A K A   T E P P A N', w * 0.5, h * 0.8, h * 0.14, '#3d2c1c', 740, 'center', w * 0.44)
}

function drawSeijuroOrderBox(c: Ink, w: number, h: number) {
  c.fillStyle = '#f8e68c'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#242220'
  c.lineWidth = Math.max(4, h * 0.08)
  c.strokeRect(2, 2, w - 4, h - 4)
  label(c, 'ORDER HERE', w * 0.5, h * 0.52, h * 0.42, '#1d1c1a', 820, 'center', w * 0.84)
}

function drawSeijuroMenuPoster(c: Ink, w: number, h: number) {
  c.fillStyle = '#f8f5ef'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#7e221b'
  c.fillRect(0, 0, w, h * 0.14)
  label(c, '清十郎 名物メニュー', w * 0.5, h * 0.075, h * 0.058, '#fff7e6', 800, 'center', w * 0.88)
  const dishes: readonly [number, number, string, string][] = [
    [0.27, 0.33, '#6e341c', '豚玉お好み焼'],
    [0.73, 0.33, '#884220', 'ねぎ焼・鉄板焼'],
    [0.27, 0.67, '#5a3a22', '海鮮塩焼そば'],
    [0.73, 0.67, '#762e1e', '牛すじこんにゃく'],
  ]
  for (const [dx, dy, bg, cap] of dishes) {
    c.fillStyle = bg
    c.fillRect(w * (dx - 0.2), h * (dy - 0.12), w * 0.4, h * 0.22)
    c.fillStyle = '#dca258'
    c.beginPath()
    c.arc(w * dx, h * (dy - 0.01), w * 0.11, 0, pi * 2)
    c.fill()
    label(c, cap, w * dx, h * (dy + 0.13), h * 0.042, '#241e1a', 760, 'center', w * 0.42)
  }
  label(c, 'UMEKITA FLOOR 6F · 11:00–23:00', w * 0.5, h * 0.92, h * 0.04, '#5a4e42', 700, 'center', w * 0.88)
}

/** Dedicated crisp multi-line square directory painter for UMEKITA FLOOR (ZERO squished text!). */
function drawUmekitaFloorDirectory(c: Ink, w: number, h: number) {
  c.fillStyle = '#1b1c20'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#c8a668'
  c.lineWidth = Math.max(6, w * 0.016)
  c.strokeRect(8, 8, w - 16, h - 16)

  c.fillStyle = '#282520'
  c.fillRect(14, 14, w - 28, h * 0.16)
  label(c, 'UMEKITA FLOOR  ·  北館 6F', w * 0.5, h * 0.075, h * 0.056, '#ffffff', 820, 'center', w * 0.88)
  label(c, '14 NIGHT DINING STALLS & SHARED LOUNGE', w * 0.5, h * 0.135, h * 0.032, '#e2c484', 660, 'center', w * 0.88)

  const leftRows = [
    '01  近畿大学水産研究所',
    '02  お好み焼 清十郎',
    '03  NORTH tRunk',
    '04  中華サワキチ',
    '05  地酒蔵大阪',
    '06  MAMMA PARMA',
    '07  muse umekita winebar',
  ]
  const rightRows = [
    '08  MEAT LAB.8129',
    '09  産直市場 西国いちばんや',
    '10  日本酒バル さわら',
    '11  La Cazuela -roja-',
    '12  楽韓堂',
    '13  SUSHIBAR 華美',
    '14  一献三菜',
  ]
  for (let i = 0; i < 7; i++) {
    const ry = h * (0.25 + i * 0.095)
    c.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.02)'
    c.fillRect(w * 0.04, ry - h * 0.036, w * 0.92, h * 0.074)
    label(c, leftRows[i], w * 0.06, ry, h * 0.038, '#f4efe4', 680, 'left', w * 0.42)
    label(c, rightRows[i], w * 0.52, ry, h * 0.038, '#f4efe4', 680, 'left', w * 0.42)
  }
  label(c, 'MAIN ENTRANCE · WINDOW AREA · ROJIURA · OPEN UNTIL 23:00', w * 0.5, h * 0.94, h * 0.028, '#d4b882', 640, 'center', w * 0.9)
}

/** Dedicated crisp multi-line square directory painter for Tower B 9F Sky Lobby (ZERO squished text!). */
function drawTowerB9fDirectory(c: Ink, w: number, h: number) {
  c.fillStyle = '#222428'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#c4a878'
  c.lineWidth = Math.max(5, w * 0.015)
  c.strokeRect(8, 8, w - 16, h - 16)

  c.fillStyle = '#2f2c28'
  c.fillRect(14, 14, w - 28, h * 0.18)
  label(c, 'TOWER B  9F  SKY LOBBY', w * 0.5, h * 0.08, h * 0.064, '#ffffff', 820, 'center', w * 0.88)
  label(c, 'グランフロント大阪 北館 タワーB 9F 案内', w * 0.5, h * 0.145, h * 0.038, '#dfd0b4', 660, 'center', w * 0.88)

  const rows: readonly [string, string][] = [
    ['北館テラスガーデン（屋外）', 'NORTH TERRACE GARDEN (OPEN-SKY)'],
    ['総合受付 · スカイロビー', 'TOWER B RECEPTION & LOUNGE'],
    ['タワーB クリニックフロア', 'MEDICAL & DENTAL CLINIC SUITE'],
    ['タリーズコーヒー · セブン-イレブン', 'CAFE & CONVENIENCE STORE'],
    ['10F–23F オフィス専用（BANK A）', 'SECURITY GATE · TENANTS ONLY'],
    ['24F–38F オフィス専用（BANK B）', 'SECURITY GATE · TENANTS ONLY'],
  ]
  for (let i = 0; i < rows.length; i++) {
    const ry = h * (0.26 + i * 0.115)
    c.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.02)'
    c.fillRect(w * 0.05, ry - h * 0.044, w * 0.9, h * 0.095)
    label(c, rows[i][0], w * 0.08, ry - h * 0.014, h * 0.042, '#f8f4ec', 740, 'left', w * 0.84)
    label(c, rows[i][1], w * 0.08, ry + h * 0.028, h * 0.028, '#c8b896', 580, 'left', w * 0.84)
  }
}

function drawTowerBOfficeGates(c: Ink, w: number, h: number, bankTitle: string) {
  c.fillStyle = '#1e2126'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#c2a270'
  c.fillRect(0, 0, w, Math.max(4, h * 0.08))
  label(c, `タワーB オフィス専用 · ${bankTitle}`, w * 0.5, h * 0.4, h * 0.36, '#f6f2ea', 780, 'center', w * 0.88)
  label(c, 'TOWER B OFFICE TENANTS ONLY · SECURITY GATE', w * 0.5, h * 0.76, h * 0.2, '#d2c0a0', 580, 'center', w * 0.88)
}

// ----------------------------------------------------------------------------
// 2. Knowledge Plaza 6F Rim + 7F–8F Non-Public Illuminated Atrium Facades
//    (Strictly OUTSIDE atriumEdge, ZERO walkable floors on 7F/8F, ZERO skylight hit!)
// ----------------------------------------------------------------------------

function buildUpperAtriumFacades(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const atriumG = makeNorthGroup(scene, 'Grand Front North 6F-8F Atrium Facades')
  const atrium = new Batch(atriumG)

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
    const atOut = (t: number, d: number): Point => {
      const [pu, pv] = localPoint(mx, mz, yaw, t, 0)
      return [pu + outSign * nx * d, pv + outSign * nz * d]
    }

    // ---- 6F Knowledge Plaza Top Balcony Rim (y = 22.0, matching 6f_north_knowledge_plaza_top_08.jpg!) ----
    const [s6u, s6v] = atOut(0, 0.16)
    atrium.block(s6u, GFO_NORTH_6F_Y - 0.27, s6v, len + 0.04, 0.52, 0.28, 0x3b3e42, pbr.darkCharcoalFrame, yaw)
    const [r6u, r6v] = atOut(0, 0.02)
    atrium.block(r6u, GFO_NORTH_6F_Y - 0.27, r6v, len + 0.02, 0.036, 0.025, 0x9aa0a6, pbr.brushedAluminum, yaw)
    const [l6u, l6v] = atOut(0, 0.11)
    atrium.block(l6u, GFO_NORTH_6F_Y - 0.55, l6v, len + 0.02, 0.042, 0.13, 0xffecc2, glow, yaw)
    addFramelessGlassRail(
      atrium,
      pbr,
      a[0] + outSign * nx * 0.14,
      GFO_NORTH_6F_Y,
      a[1] + outSign * nz * 0.14,
      c[0] + outSign * nx * 0.14,
      c[1] + outSign * nz * 0.14,
      1.14,
    )

    // ---- 7F Non-Public Member-Only ナレッジサロン Illuminated Atrium Band (y = 25.55..29.40) ----
    // Lower edge extends cleanly to y = 25.55 (sealing the 4 cm seam with 6F ceiling y = 25.56!)
    const [sp7u, sp7v] = atOut(0, 0.18)
    atrium.block(sp7u, 25.795, sp7v, len + 0.06, 0.49, 0.34, 0x383b40, pbr.darkCharcoalFrame, yaw)
    const [gl7u, gl7v] = atOut(0, 0.22)
    atrium.block(gl7u, 27.64, gl7v, len, 3.12, 0.038, 0xffffff, pbr.clearGlass, yaw)
    // Recessed warm amber Knowledge Salon acoustic wood backdrop & illuminated ceiling cove (strictly outside atriumEdge!)
    const [bk7u, bk7v] = atOut(0, 1.48)
    atrium.block(bk7u, 27.64, bk7v, len, 3.06, 0.16, 0xa88f74, pbr.travertine, yaw)
    const [cv7u, cv7v] = atOut(0, 0.92)
    atrium.block(cv7u, 29.06, cv7v, len - 0.4, 0.12, 0.42, 0xffe4aa, glow, yaw)
    // Rhythmic vertical dark-steel curtain mullions & slender warm bronze architectural louvers
    const bays7 = Math.max(2, Math.round(len / 2.2))
    for (let k = 0; k <= bays7; k++) {
      const t = len * (k / bays7 - 0.5)
      const [mu, mv] = atOut(t, 0.18)
      atrium.block(mu, 27.64, mv, 0.09, 3.16, 0.16, 0x2e3136, pbr.darkCharcoalFrame, yaw)
      if (k < bays7) {
        const [lu, lv] = atOut(t + len / (bays7 * 2), 0.72)
        atrium.block(lu, 27.64, lv, 0.06, 2.95, 0.26, 0xb89c72, pbr.brushedBronze, yaw)
      }
    }

    // ---- 8F Non-Public Offices & Clinics Illuminated Atrium Band (y = 29.24..32.92) ----
    const [sp8u, sp8v] = atOut(0, 0.18)
    atrium.block(sp8u, 29.38, sp8v, len + 0.06, 0.34, 0.34, 0x3b3e44, pbr.darkCharcoalFrame, yaw)
    // Deep upper Knowledge Plaza cornice band capping 8F cleanly at y = 32.78 (below 9F = 33.0!)
    atrium.block(sp8u, 32.74, sp8v, len + 0.08, 0.42, 0.38, 0x45484e, pbr.darkCharcoalFrame, yaw)
    const [gl8u, gl8v] = atOut(0, 0.22)
    atrium.block(gl8u, 31.04, gl8v, len, 2.96, 0.038, 0xffffff, pbr.clearGlass, yaw)
    // Warm-cool evening architectural office interior backdrop & glowing linear ceiling light strips
    const [bk8u, bk8v] = atOut(0, 1.54)
    atrium.block(bk8u, 31.04, bk8v, len, 2.88, 0.16, 0x70747a, pbr.travertine, yaw)
    const [cv8u, cv8v] = atOut(0, 0.96)
    atrium.block(cv8u, 32.32, cv8v, len - 0.5, 0.1, 0.38, 0xf2f4e8, glow, yaw)
    const bays8 = Math.max(2, Math.round(len / 2.2))
    for (let k = 0; k <= bays8; k++) {
      const t = len * (k / bays8 - 0.5)
      const [mu, mv] = atOut(t, 0.18)
      atrium.block(mu, 31.04, mv, 0.09, 3.0, 0.16, 0x2c2f34, pbr.darkCharcoalFrame, yaw)
    }
  }

  atrium.finish(190)

  const [cx, cz] = northToWorld(-8.0, -95.0)
  return visibleNear(atriumG, (p) => p.y >= -1 && p.y <= 38 && Math.hypot(p.x - cx, p.z - cz) < 195)
}

// ----------------------------------------------------------------------------
// 3. Shared 6F & 9F Storefront Builder (UMEKITA FLOOR Stalls & Tower B Shops)
// ----------------------------------------------------------------------------

function registerShopPanels(atlas: OscSignAtlas, floor: 6 | 9) {
  for (const shop of GFO_NORTH_TOP_SHOPS) {
    if (shop.floor !== floor) continue
    const dirs: GfoFaceDir[] = shop.secondaryFront ? [shop.front, shop.secondaryFront] : [shop.front]
    for (const dir of dirs) {
      const span = dir === '+u' || dir === '-u' ? shop.v1 - shop.v0 : shop.u1 - shop.u0
      const signW = Math.min(7.2, Math.max(3.2, span - 1.0))
      const signH = floor === 9 ? 0.8 : 0.64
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

function buildNorthTopStorefront(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  shop: GfoNorthTopShopSpec,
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

  const isRojiuraWall = shop.style === 'hanabi' || shop.style === 'ikkonsansai'
  const isClinicOrLight = shop.style === 'sakurajujiClinic' || shop.style === 'towerBClinic'
  const isBoh = shop.style === 'towerCCore' || shop.style === 'restroom'

  const fasciaH = shop.floor === 9 ? 0.86 : 0.72
  const portalH = H - fasciaH - 0.02
  const fasciaY = base + H - fasciaH * 0.5

  const faces: GfoFaceDir[] = shop.secondaryFront ? [shop.front, shop.secondaryFront] : [shop.front]
  const cU0 = u0 + (faces.includes('-u') ? 0.52 : 0.08)
  const cU1 = u1 - (faces.includes('+u') ? 0.52 : 0.08)
  const cV0 = v0 + (faces.includes('-v') ? 0.52 : 0.08)
  const cV1 = v1 - (faces.includes('+v') ? 0.52 : 0.08)
  const shellTint = isClinicOrLight ? 0xe8e2d6 : isRojiuraWall ? 0x627466 : 0x3a3734
  const shellMat = isClinicOrLight ? pbr.champagneLimestone : pbr.travertine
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

    // Header fascia + proud OscSignAtlas panel
    const [hx, hz] = at(0, -0.06)
    const headerTint = isClinicOrLight ? 0xebe5da : 0x262524
    main.block(hx, fasciaY, hz, width - 0.04, fasciaH - 0.01, 0.2, headerTint, pbr.matteWhiteCeiling, rot)
    const [sx, sz] = at(0, 0.068)
    atlas.stamp(`${shop.id}-${dir}`, sx, fasciaY, sz, rot)

    // Warm under-fascia LED wash ribbon
    const [lx, lz] = at(0, -0.05)
    detail.block(lx, base + portalH - 0.03, lz, width - 0.42, 0.034, 0.058, isClinicOrLight ? 0xfff5e4 : 0xffe0a4, glow, rot)

    // Rojiura aged sage-grey feature wall with BACKLIT COPPER KUMIKO SCREEN (6f_north_umekita_floor_lounge_02.jpg!)
    if (isRojiuraWall && dir === '+v') {
      const [wx, wz] = at(0, -0.04)
      main.block(wx, base + 0.01 + (portalH - 0.02) * 0.5, wz, width - 0.16, portalH - 0.02, 0.16, 0x627568, pbr.travertine, rot)
      // Glowing backlit copper/brass kumiko lattice window inset
      const [kx, kz] = at(0, 0.055)
      const scrW = Math.min(4.8, width * 0.58)
      const scrH = 1.62
      const scrY = base + 1.38
      detail.block(kx, scrY, kz, scrW + 0.14, scrH + 0.14, 0.05, 0xc29254, pbr.brushedBronze, rot)
      detail.block(kx, scrY, kz + 0.018, scrW - 0.06, scrH - 0.06, 0.025, 0xffd994, glow, rot)
      for (let gx = -3; gx <= 3; gx++) {
        const [bx, bz] = at((gx * (scrW - 0.2)) / 6, 0.078)
        detail.block(bx, scrY, bz, 0.038, scrH - 0.06, 0.028, 0x3b2c1e, pbr.darkCharcoalFrame, rot)
      }
      for (let gy = -1; gy <= 1; gy++) {
        const [bx, bz] = at(0, 0.078)
        detail.block(bx, scrY + gy * 0.44, bz, scrW - 0.06, 0.038, 0.028, 0x3b2c1e, pbr.darkCharcoalFrame, rot)
      }
      return
    }

    if (isBoh) {
      const [rx, rz] = at(0, -0.04)
      main.block(rx, base + 0.008 + (portalH - 0.024) * 0.5, rz, width - 0.24, portalH - 0.024, 0.16, 0x48494d, pbr.travertine, rot)
      return
    }

    // Recessed illuminated interior backdrop (-0.38, clear ahead of core!)
    const [bx, bz] = at(0, -0.38)
    const backTint =
      shop.style === 'gravityResearch'
        ? 0x2c323b
        : shop.style === 'koizumiLighting'
          ? 0x222428
          : isClinicOrLight
            ? 0xeae5dc
            : 0x745c46
    main.block(bx, base + 0.014 + (portalH - 0.04) * 0.5, bz, width - 0.52, portalH - 0.04, 0.06, backTint, pbr.travertine, rot)

    // Clear front glazing + architectural mullions
    const [gx, gz] = at(0, 0.01)
    main.block(gx, base + 0.014 + (portalH - 0.06) * 0.5, gz, width - 0.36, portalH - 0.06, 0.032, 0xffffff, pbr.clearGlass, rot)
    const bays = Math.max(3, Math.round(width / 2.6))
    for (let i = 0; i <= bays; i++) {
      const t = -width * 0.5 + (i * width) / bays
      const [mx, mz] = at(t, 0.024)
      detail.block(mx, base + 0.008 + (portalH - 0.02) * 0.5, mz, 0.072, portalH - 0.02, 0.095, 0x2a2c30, pbr.darkCharcoalFrame, rot)
    }

    // Characterful showcase details behind glazing!
    if (shop.style === 'gravityResearch') {
      // Vibrant bouldering & lead-climbing wall panels studded with colorful holds inside glazing!
      const holdColors = [0xe84828, 0xf2c028, 0x2a94d8, 0x44b856, 0xe84898]
      const panels = Math.max(4, Math.floor(width / 4.2))
      for (let i = 0; i < panels; i++) {
        const t = -width * 0.4 + (i * width * 0.8) / Math.max(1, panels - 1)
        const [px, pz] = at(t, -0.24)
        detail.block(px, base + 1.32, pz, 2.8, 2.4, 0.14, i % 2 ? 0xd8d2c4 : 0x4a525c, pbr.travertine, rot, 0.14, 0)
        for (let h = 0; h < 6; h++) {
          const [hx2, hz2] = at(t + ((h % 3) - 1) * 0.72, -0.14)
          detail.block(hx2, base + 0.62 + Math.floor(h / 3) * 0.92 + (h % 2) * 0.25, hz2, 0.18, 0.14, 0.12, holdColors[(i + h) % holdColors.length], solid, rot)
        }
      }
    } else if (shop.style === 'koizumiLighting') {
      // Gallery of glowing architectural pendant lamps & warm sculptural light tubes inside dark showroom!
      const lamps = Math.max(4, Math.floor(width / 2.8))
      for (let i = 0; i < lamps; i++) {
        const t = -width * 0.38 + (i * width * 0.76) / Math.max(1, lamps - 1)
        const [px, pz] = at(t, -0.22)
        const dropY = base + 1.55 + (i % 3) * 0.24
        detail.block(px, (base + portalH + dropY) * 0.5, pz, 0.025, base + portalH - dropY, 0.025, 0x9aa0a6, steel)
        detail.block(px, dropY, pz, 0.34, 0.22, 0.34, i % 2 ? 0xffe4aa : 0xfff6dc, glow, 0, 0, 0, cylGeo)
      }
    } else if (shop.style === 'towerBConvenience') {
      // Bright convenience-store chilled shelves
      const cols = [0x2a8848, 0xd85832, 0x2672b4, 0xe2a834]
      for (let k = -2; k <= 2; k++) {
        const [px, pz] = at(k * 1.85, -0.22)
        detail.block(px, base + 1.15, pz, 1.56, 2.1, 0.2, 0xdcd8d0, pbr.matteWhiteCeiling, rot)
        for (let r = 0; r < 4; r++) {
          detail.block(px, base + 0.56 + r * 0.44, pz, 1.4, 0.2, 0.23, cols[(r + k + 4) % cols.length], solid, rot)
        }
        detail.block(px, base + 2.14, pz, 1.46, 0.04, 0.22, 0xfff6de, glow, rot)
      }
    } else if (!isClinicOrLight) {
      // Warm culinary night-dining bar counters, backlit sake/wine shelves & pendant glow inside stalls!
      const count = Math.max(2, Math.min(4, Math.floor(width / 3.2)))
      for (let i = 0; i < count; i++) {
        const t = -width * 0.34 + (count > 1 ? (i * width * 0.68) / (count - 1) : 0)
        const [px, pz] = at(t, -0.22)
        detail.block(px, base + 0.52, pz, 1.6, 0.96, 0.2, 0x4c3f35, pbr.travertine, rot)
        detail.block(px, base + 1.45, pz, 1.35, 0.05, 0.14, 0xffe0a0, glow, rot)
        detail.dot(px, base + 2.1, pz, 0.22, 0.16, 0.22, 0xffe6b2, glow, true)
      }
    }
  }

  renderFace(shop.front)
  if (shop.secondaryFront) renderFace(shop.secondaryFront)
}

// ----------------------------------------------------------------------------
// 4. Floor 6 Builder (y = 22.0, ceilingY = 25.56):
//    UMEKITA FLOOR (Main Entrance + Window Area + Rojiura + 14 Stalls) &
//    Knowledge Plaza Top Rim (GRAVITY RESEARCH UMEDA + KOIZUMI Lighting Lab)
// ----------------------------------------------------------------------------

function buildFloor6(scene: T.Scene, pbr: OscRetailPbrPalette, kit: ReturnType<typeof greeneryKit>) {
  const mainG = makeNorthGroup(scene, 'Grand Front North 6F Main')
  const detailG = makeNorthGroup(scene, 'Grand Front North 6F Detail')
  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atlas = new OscSignAtlas({
    name: 'GFO North 6F Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 155,
    lit: true,
    theme: 'grandFront',
  })

  registerShopPanels(atlas, 6)
  atlas
    .addPanel('gn6_umekita_portal', 3.4, 0.96, drawUmekitaFloorPortalSign, {
      texts: ['UMEKITA', 'FLOOR'],
    })
    .addPanel('gn6_kindai_wave', 12.0, 1.05, drawKindaiWavePlaque, {
      texts: ['近大卒の魚', '近畿大学水産研究所'],
    })
    .addPanel('gn6_seijuro_header', 9.2, 1.02, drawSeijuroHeader, {
      texts: ['お好み焼 清十郎', 'SEIJURO'],
    })
    .addPanel('gn6_seijuro_order', 1.5, 0.56, drawSeijuroOrderBox, {
      texts: ['ORDER HERE'],
    })
    .addPanel('gn6_seijuro_menu', 1.35, 1.9, drawSeijuroMenuPoster, {
      texts: ['清十郎', 'お好み焼'],
    })
    .addPanel('gn6_umekita_dir', 2.4, 1.75, drawUmekitaFloorDirectory, {
      texts: ['UMEKITA FLOOR', '近畿大学水産研究所', 'お好み焼 清十郎'],
    })

  const Y6 = GFO_NORTH_6F_Y
  const base6 = Y6 + 0.036
  const ceilY = GFO_NORTH_6F_CEILING.ceilingY // 25.56

  // 1. World-Meter Tiled Base Floor Slab (y = 22.020 — punched over atriumEdge & arriving esc5to6 well!)
  const floorHoles: Point[][] = [[...atriumEdge], boxToRingUV(GFO_NORTH_TOP_ESCALATOR.well, 0.02)]
  main.block(
    0,
    Y6 + 0.02,
    0,
    1,
    1,
    1,
    0xe6e2da,
    pbr.champagneLimestone,
    0,
    -halfPi,
    0,
    makeUpShape(NORTH_UPPER_RING, floorHoles, 3.0),
  )

  // 2. Strictly Disjoint Zone Floor Overlays (y = 22.026 — ZERO orange double-saturation, ZERO coplanar!)
  // 2A. Knowledge Plaza 6F Top Gallery Ring (desaturated pale bleached ash-oak)
  const plazaRing: Point[] = [
    [-46.5, -71.0],
    [27.5, -71.0],
    [27.5, -120.0],
    [-46.5, -120.0],
  ]
  main.block(
    0,
    Y6 + 0.026,
    0,
    1,
    1,
    1,
    0xe2d9ca,
    pbr.travertine,
    0,
    -halfPi,
    0,
    makeUpShape(plazaRing, [[...atriumEdge], boxToRingUV(GFO_NORTH_TOP_ESCALATOR.well, 0.02)], 2.6),
  )
  // 2B. UMEKITA FLOOR Main Dining Hall Desaturated Natural Oak Plank Base (u in [-31.7, +28.5], v in [-70.8, +2.8])
  main.block(-1.6, Y6 + 0.026, -34.0, 60.2, 0.004, 73.6, 0xc2ad92, pbr.travertine)
  // 2C. Zone 2 Window Area Cool Grey/White Stone Floor (u in [-47.8, -31.85], v in [-64.0, -7.5] — disjoint from 2B!)
  const wb = GFO_NORTH_6F_WINDOW_AREA_BOUNDS
  main.block((wb.u0 + wb.u1) * 0.5, Y6 + 0.026, (wb.v0 + wb.v1) * 0.5, wb.u1 - wb.u0 - 0.1, 0.004, wb.v1 - wb.v0, 0xdcdfdd, pbr.champagneLimestone)
  // Diagonal dark-charcoal tile pattern accent inlays on Window Area floor (y = 22.030!)
  for (let i = 0; i < 14; i++) {
    const dv = -60.0 + i * 3.8
    for (const du of [-44.2, -39.5, -35.0]) {
      detail.block(du, Y6 + 0.03, dv, 2.25, 0.003, 2.25, 0x4e5256, pbr.travertine, pi / 4)
      detail.block(du, Y6 + 0.032, dv, 1.98, 0.002, 1.98, 0xe8eae6, pbr.champagneLimestone, pi / 4)
    }
  }

  // 3. Ceiling Slab (y = 25.56 — punched over atriumEdge & ALL 3 lift shafts!)
  const ceilHoles: Point[][] = [[...atriumEdge]]
  for (const lf of GFO_NORTH_6F_LIFT_SHAFTS) {
    ceilHoles.push(boxToRingUV(lf.shaftBox, 0.04))
  }
  main.block(
    0,
    ceilY,
    0,
    1,
    1,
    1,
    0x2a2c30,
    pbr.matteWhiteCeiling,
    0,
    halfPi,
    0,
    makeDownShape(NORTH_UPPER_RING, ceilHoles, 3.5),
  )

  // Bright recessed ceiling lighting across Knowledge Plaza corridors & UMEKITA FLOOR boulevards
  // Strictly clear of ALL 3 lift shafts & Main Entrance bronze cornice zone!
  const overlapsLift6 = (lu: number, lv: number) =>
    GFO_NORTH_6F_LIFT_SHAFTS.some((lf) => {
      const b = lf.shaftBox
      return lu + 0.45 >= b.u0 - 0.5 && lu - 0.45 <= b.u1 + 0.5 && lv + 2.4 >= b.v0 - 0.5 && lv - 2.4 <= b.v1 + 0.5
    })
  const closed6 = GFO_NORTH_TOP_SHOPS.filter((s) => s.floor === 6)
  for (const lv of [-138.0, -116.5, -96.0, -74.0, -52.5, -36.0, -18.0]) {
    for (const lu of [-33.0, -22.0, -10.0, 2.0, 9.0, 15.2]) {
      if (inRing([...atriumEdge], lu, lv)) continue
      if (overlapsLift6(lu, lv)) continue
      // Skip inside Main Entrance bronze halo zone (it has its own exposed MEP + concentric LED halos!)
      if (lu > -20.0 && lu < 3.0 && lv > -49.0 && lv < -31.0) continue
      if (closed6.some((s) => lu > s.u0 - 0.4 && lu < s.u1 + 0.4 && lv + 2.0 > s.v0 - 0.4 && lv - 2.0 < s.v1 + 0.4)) {
        continue
      }
      detail.block(lu, ceilY - 0.048, lv, 0.34, 0.018, 4.2, 0x383a3e, pbr.darkCharcoalFrame)
      detail.block(lu, ceilY - 0.068, lv, 0.22, 0.014, 4.0, 0xfff0d0, glow)
    }
  }

  // 4. Perimeter Interior Liner Wall (inset 0.88 m inside NORTH_UPPER_RING)
  //    CRITICAL: On West Window Area edges (gfoNorth6fWindowEdges.edgeIndices = [13, 14, 15]),
  //    render CLEAR PANORAMIC GLASS + slender dark steel mullions (ZERO opaque wall!) so
  //    visitors overlook Umeda Sky Building & Grand Green Osaka twilight skyline!
  const PERIMETER_INSET = 0.88
  const wallH = ceilY - (Y6 + 0.036)
  const winEdges = gfoNorth6fWindowEdges.edgeIndices as readonly number[]
  for (let i = 0; i < NORTH_UPPER_RING.length; i++) {
    const a = NORTH_UPPER_RING[i]
    const b = NORTH_UPPER_RING[(i + 1) % NORTH_UPPER_RING.length]
    const dx = b[0] - a[0]
    const dz = b[1] - a[1]
    const len = Math.hypot(dx, dz)
    if (len < 0.1) continue
    const yaw = Math.atan2(-dz, dx)
    const mx = (a[0] + b[0]) * 0.5
    const mz = (a[1] + b[1]) * 0.5
    const nx = Math.sin(yaw)
    const nz = Math.cos(yaw)
    const sign = inRing([...NORTH_UPPER_RING], mx - nx * PERIMETER_INSET, mz - nz * PERIMETER_INSET) ? -1 : 1
    const wx = mx + sign * nx * PERIMETER_INSET
    const wz = mz + sign * nz * PERIMETER_INSET

    if (winEdges.includes(i)) {
      // Clear panoramic twilight window wall with dark steel mullions & low sill curb!
      main.block(wx, Y6 + 0.14, wz, len + 0.04, 0.22, 0.2, 0x26282c, pbr.darkCharcoalFrame, yaw)
      main.block(wx, ceilY - 0.12, wz, len + 0.04, 0.2, 0.2, 0x26282c, pbr.darkCharcoalFrame, yaw)
      main.block(wx, Y6 + 0.26 + (wallH - 0.44) * 0.5, wz, len, wallH - 0.44, 0.032, 0xffffff, pbr.clearGlass, yaw)
      const bays = Math.max(2, Math.round(len / 2.6))
      for (let k = 0; k <= bays; k++) {
        const t = len * (k / bays - 0.5)
        const [mu, mv] = localPoint(wx, wz, yaw, t, 0)
        detail.block(mu, Y6 + 0.036 + wallH * 0.5, mv, 0.09, wallH, 0.14, 0x24262a, pbr.darkCharcoalFrame, yaw)
      }
    } else {
      main.block(wx, Y6 + 0.036 + wallH * 0.5, wz, len + 0.04, wallH, 0.22, 0x42403e, pbr.travertine, yaw)
      detail.block(wx, Y6 + 0.12, wz, len, 0.16, 0.25, 0x2a2928, pbr.darkCharcoalFrame, yaw)
    }
  }

  // 5. Arriving 5F->6F Escalator Well Glass Guardrails & Full 4-Sided Interlayer Well Collar
  {
    const { u0, u1, v0, v1 } = GFO_NORTH_TOP_ESCALATOR.well
    addFramelessGlassRail(main, pbr, u0 - 0.06, Y6, v0, u0 - 0.06, v1, 1.14)
    addFramelessGlassRail(main, pbr, u1 + 0.06, Y6, v0, u1 + 0.06, v1, 1.14)
    addFramelessGlassRail(main, pbr, u0 - 0.06, Y6, v0 - 0.06, u1 + 0.06, v0 - 0.06, 1.14)
    addWellCollar(main, {
      x0: u0 - 0.02,
      x1: u1 + 0.02,
      z0: v0 - 0.02,
      z1: v1 + 0.02,
      yLo: GFO_SLAB_METRICS['5F'].ceilingY! - 0.01,
      yHi: Y6 + 0.015,
      thickness: 0.12,
      outset: 0.02,
      wallColor: 0x3b3e42,
      trimColor: 0xb89662,
      wallMaterial: archPlasterMat(),
      trimMaterial: pbr.brushedBronze,
    })
  }

  // 6. Structural 6F Gallery Columns
  for (const [cu, cv] of GFO_NORTH_6F_COLUMNS_UV) {
    main.block(cu, base6 + (GFO_NORTH_6F_CEILING.shopH - 0.04) * 0.5, cv, 0.78, GFO_NORTH_6F_CEILING.shopH - 0.04, 0.78, 0x3c3a38, pbr.travertine)
    detail.block(cu, Y6 + GFO_NORTH_6F_CEILING.shopH - 0.08, cv, 0.84, 0.08, 0.84, 0xb89662, pbr.brushedBronze)
  }

  // 7. Build All 12 Perimeter/Pavilion Stalls + GRAVITY RESEARCH + KOIZUMI + Clinic + Tower C Core
  for (const shop of GFO_NORTH_TOP_SHOPS) {
    if (shop.floor === 6) buildNorthTopStorefront(main, detail, atlas, pbr, shop)
  }

  // ==========================================================================
  // HERO A: 近畿大学水産研究所 (3D Sculpted White Ocean-Wave Plaster Fascia!)
  //   (6f_north_kindai_fisheries_storefront_01.jpg & corridor_05.jpg!)
  // ==========================================================================
  const kb = GFO_NORTH_6F_KINDAI_BOUNDS
  const kcu = (kb.u0 + kb.u1) * 0.5
  const kcv = (kb.v0 + kb.v1) * 0.5
  // Desaturated pale honed stone interior inside Kindai (y = 22.030, strictly disjoint!)
  main.block(kcu, Y6 + 0.03, kcv, kb.u1 - kb.u0 - 0.55, 0.004, kb.v1 - kb.v0 - 0.2, 0xd8d3c8, pbr.champagneLimestone)
  // 3D Sculpted White Ocean-Wave Plaster Fascia spanning BOTH south (v = -56.15) & north (v = -70.35) fronts!
  for (const [fv, rot, nSign] of [
    [kb.v1 - 0.15, 0, 1],
    [kb.v0 + 0.15, pi, -1],
  ] as const) {
    // Structural matte-white sculptural wave backing beam
    main.block(kcu, Y6 + 2.9, fv, 20.2, 1.12, 0.24, 0xf2efe8, pbr.matteWhiteCeiling)
    // 14 staggered 3D sculpted white plaster wave ridge slats creating real physical relief shadow play!
    for (let s = 0; s < 14; s++) {
      const su = kcu - 9.4 + s * 1.44
      const waveDepth = 0.08 + 0.065 * Math.sin(s * 0.95)
      const waveY = Y6 + 2.9 + 0.08 * Math.cos(s * 0.85)
      detail.block(su, waveY, fv + nSign * (0.12 + waveDepth * 0.5), 1.38, 0.88, waveDepth, 0xf8f6f0, pbr.matteWhiteCeiling)
    }
    // Crisp calligraphy plaque flush-proud on the sculptural ocean-wave fascia
    atlas.stamp('gn6_kindai_wave', kcu, Y6 + 2.9, fv + nSign * 0.28, rot)
    // Black-ceiling warm grazing spotlights right in front of the wave fascia (kindai_storefront_01.jpg!)
    for (let l = -4; l <= 4; l++) {
      detail.block(kcu + l * 2.2, ceilY - 0.08, fv + nSign * 0.88, 0.14, 0.12, 0.14, 0x1c1d20, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      detail.dot(kcu + l * 2.2, ceilY - 0.14, fv + nSign * 0.88, 0.11, 0.028, 0.11, 0xffe6b0, glow, true)
    }
  }
  // Iconic Suspended Glowing "UMEKITA FLOOR" Portal Sign positioned cleanly west of Kindai framing (corridor_05.jpg!)
  main.block(-19.0, Y6 + 2.86, -52.8, 3.55, 1.04, 0.18, 0x18191c, pbr.darkCharcoalFrame)
  for (const su of [-20.3, -17.7]) {
    detail.block(su, (Y6 + 3.38 + ceilY) * 0.5, -52.8, 0.032, ceilY - (Y6 + 3.38), 0.032, 0x26282c, steel)
  }
  atlas.stamp('gn6_umekita_portal', -19.0, Y6 + 2.86, -52.69, 0)
  atlas.stamp('gn6_umekita_portal', -19.0, Y6 + 2.86, -52.91, pi)

  // ==========================================================================
  // HERO B: お好み焼 清十郎 (6f_north_umekita_floor_seijuro_07.jpg!)
  // ==========================================================================
  const sb = GFO_NORTH_6F_SEIJURO_BOUNDS
  const scu = (sb.u0 + sb.u1) * 0.5
  const scv = (sb.v0 + sb.v1) * 0.5
  // Dark matte-slate interior floor inside Seijuro (y = 22.030, strictly disjoint!)
  main.block(scu, Y6 + 0.03, scv, sb.u1 - sb.u0 - 0.4, 0.004, sb.v1 - sb.v0 - 0.5, 0x3b3a38, pbr.travertine)
  // Signature Open-Front Matte-Black Portal Frame + Blonde Timber & Twin Spatula-Fan Fascia!
  main.block(sb.u0 + 0.18, Y6 + 2.94, scv, 0.28, 1.08, 13.8, 0x1b1c1f, pbr.darkCharcoalFrame)
  atlas.stamp('gn6_seijuro_header', sb.u0 + 0.01, Y6 + 2.94, scv, -halfPi)
  // Flanking illuminated vertical menu lightboxes at entry jambs (seijuro_07.jpg!)
  for (const mv of [sb.v0 + 1.4, sb.v1 - 1.4]) {
    main.block(sb.u0 + 0.24, Y6 + 1.24, mv, 0.22, 2.38, 1.56, 0x1c1e22, pbr.darkCharcoalFrame)
    atlas.stamp('gn6_seijuro_menu', sb.u0 + 0.1, Y6 + 1.38, mv, -halfPi)
  }
  // Glowing yellow suspended "ORDER HERE" lightbox over open mouth (seijuro_07.jpg!)
  main.block(sb.u0 + 1.2, Y6 + 2.28, scv, 0.16, 0.62, 1.58, 0x202226, pbr.darkCharcoalFrame)
  for (const dv of [-0.55, 0.55]) {
    detail.block(sb.u0 + 1.2, (Y6 + 2.6 + ceilY) * 0.5, scv + dv, 0.025, ceilY - (Y6 + 2.6), 0.025, 0x222428, steel)
  }
  atlas.stamp('gn6_seijuro_order', sb.u0 + 1.1, Y6 + 2.28, scv, -halfPi)
  // Decorative geometric warm-brass line art on the black ribbed rear wall (seijuro_07.jpg!)
  for (let i = 0; i < 6; i++) {
    const rv = sb.v0 + 2.2 + i * 2.0
    detail.block(sb.u1 - 0.62, Y6 + 1.48 + (i % 2) * 0.22, rv, 0.04, 0.92, 0.045, 0xd4a862, pbr.brushedBronze)
    detail.block(sb.u1 - 0.62, Y6 + 1.94, rv + 0.45, 0.04, 0.045, 0.92, 0xd4a862, pbr.brushedBronze)
  }

  // ==========================================================================
  // ZONE 1: MAIN ENTRANCE SHARED LOUNGE (6f_north_umekita_floor_lounge_01.jpg!)
  //   - Exposed dark-steel & brushed-bronze ceiling MEP pipes
  //   - Sweeping brushed-bronze backlit cornice frame
  //   - Concentric glowing LED halo rings above round wood-slat shared bar
  //   - Black-and-white diagonal checkerboard marble rug!
  // ==========================================================================
  const mb = GFO_NORTH_6F_MAIN_LOUNGE_BOUNDS
  const rb = GFO_NORTH_6F_ROUND_BAR

  // 1A. Exposed-service industrial MEP ceiling ducts & bronze conduits (y = 25.25..25.44)
  for (let i = 0; i < 7; i++) {
    const pu = mb.u0 + 1.4 + i * 3.45
    detail.pipe(pu, ceilY - 0.18, mb.v0 + 0.4, pu, ceilY - 0.18, mb.v1 - 0.4, i % 2 === 0 ? 0.12 : 0.065, i % 2 === 0 ? 0x363432 : 0x6e5a44, steel)
  }

  // 1B. Sweeping Brushed-Bronze Backlit Cornice Frame hovering over Main Entrance Lounge!
  const corU0 = -18.2
  const corU1 = -0.8
  const corV0 = -47.2
  const corV1 = -32.8
  const corY = Y6 + 3.08
  // North & south brushed-bronze cornice beams + continuous underside warm LED wash
  for (const cv of [corV0, corV1]) {
    main.block((corU0 + corU1) * 0.5, corY, cv, corU1 - corU0, 0.36, 0.44, 0xc8965c, pbr.brushedBronze)
    detail.block((corU0 + corU1) * 0.5, corY - 0.2, cv, corU1 - corU0 - 0.2, 0.036, 0.24, 0xffe4aa, glow)
  }
  // West & east brushed-bronze cornice beams + underside warm LED wash
  for (const cu of [corU0, corU1]) {
    main.block(cu, corY, (corV0 + corV1) * 0.5, 0.44, 0.36, corV1 - corV0, 0xc8965c, pbr.brushedBronze)
    detail.block(cu, corY - 0.2, (corV0 + corV1) * 0.5, 0.24, 0.036, corV1 - corV0 - 0.2, 0xffe4aa, glow)
  }
  // Rounded vertical corner drum caps softening the bronze cornice corners!
  for (const cu of [corU0, corU1]) {
    for (const cv of [corV0, corV1]) {
      main.block(cu, corY, cv, 0.52, 0.37, 0.52, 0xc8965c, pbr.brushedBronze, 0, 0, 0, cylGeo)
    }
  }

  // 1C. Two Concentric Glowing LED Halo Rings suspended over the Round Wood-Slat Bar!
  for (const [rad, hy] of [
    [4.65, Y6 + 2.74],
    [3.25, Y6 + 2.6],
  ] as const) {
    const segs = 32
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * pi * 2
      const a1 = ((i + 1) / segs) * pi * 2
      detail.pipe(
        rb.u + Math.cos(a0) * rad,
        hy,
        rb.v + Math.sin(a0) * rad,
        rb.u + Math.cos(a1) * rad,
        hy,
        rb.v + Math.sin(a1) * rad,
        0.048,
        0xfff2d2,
        glow,
      )
    }
    for (let k = 0; k < 4; k++) {
      const a = (k * pi) / 2 + pi / 4
      detail.pipe(rb.u + Math.cos(a) * rad, hy + 0.04, rb.v + Math.sin(a) * rad, rb.u + Math.cos(a) * rad, ceilY - 0.04, rb.v + Math.sin(a) * rad, 0.016, 0x424448, steel)
    }
  }

  // 1D. Iconic Black-and-White Diagonal Checkerboard Marble Rug (strictly separated Y strata -> 0 Z-fighting!)
  // Base oak top = Y6 + 0.028; dark rug spans [0.031, 0.035]; white diamond tiles span [0.040, 0.046] (11 mm top-to-top!).
  main.block(rb.u, Y6 + 0.033, rb.v, 15.8, 0.004, 13.0, 0x26292d, pbr.travertine)
  // Crisp white marble alternating rotated ivory diamond tiles strictly proud of dark rug base
  const step = 1.68
  for (let gx = -4; gx <= 4; gx++) {
    for (let gz = -3; gz <= 3; gz++) {
      if ((gx + gz) % 2 !== 0) continue
      const tu = rb.u + gx * step
      const tv = rb.v + gz * step
      if (Math.hypot(tu - rb.u, tv - rb.v) < rb.radius + 0.3) continue
      detail.block(tu, Y6 + 0.043, tv, 1.16, 0.006, 1.16, 0xeeece4, pbr.champagneLimestone, pi / 4)
    }
  }

  // ==========================================================================
  // ZONE 2: WINDOW AREA OVERHEAD PLANT TRELLIS & MATTE-BLACK DOME PENDANTS
  //   (6f_north_umekita_floor_window_03.jpg!)
  // ==========================================================================
  // Continuous overhead black-steel hanging plant trellis frame running along west windows (u = -44.2)
  const trelY = Y6 + 2.94
  main.block(-44.2, trelY, -35.0, 2.2, 0.06, 46.0, 0x202226, pbr.darkCharcoalFrame)
  for (let v = -56; v <= -14; v += 3.5) {
    detail.block(-44.2, trelY, v, 2.24, 0.06, 0.07, 0x202226, pbr.darkCharcoalFrame)
    if (Math.abs(v) % 7 < 3.5) {
      // Vertical black steel hanger rods anchored cleanly to 6F ceiling
      for (const su of [-45.2, -43.2]) {
        detail.block(su, (trelY + ceilY) * 0.5, v, 0.028, ceilY - trelY, 0.028, 0x222428, steel)
      }
      // Lush hanging greenery clusters draping from the overhead trellis!
      detail.block(-44.8, trelY - 0.14, v, 0.62, 0.44, 0.62, 0x7ca654, kit.mat, v * 0.6, 0, 0, kit.shrubbery)
      detail.block(-43.6, trelY - 0.12, v + 1.2, 0.52, 0.38, 0.52, 0x6e984a, kit.mat, v * 1.1, 0, 0, kit.shrubbery)
    }
  }

  // ==========================================================================
  // ZONE 3: ROJIURA BACK-ALLEY (6f_north_umekita_floor_lounge_02.jpg!)
  //   - Antique brick/stone cobble floor inlay
  //   - Stepped warm-timber soffit canopy
  //   - Warm amber wire-cage hanging lanterns!
  // ==========================================================================
  const rjb = GFO_NORTH_6F_ROJIURA_BOUNDS
  const rjcu = (rjb.u0 + rjb.u1) * 0.5
  const rjcv = (rjb.v0 + rjb.v1) * 0.5
  // Contrasting antique terracotta brick/cobble alley inlay (strictly above oak base top 0.028 -> spans [0.033, 0.039]!)
  main.block(rjcu, Y6 + 0.036, rjcv, rjb.u1 - rjb.u0, 0.006, rjb.v1 - rjb.v0, 0x8e6b54, pbr.travertine)
  // Dark slate edge curb strips + transverse cobble brick paver joints (strictly disjoint at Y6 + 0.0425!)
  for (const bv of [rjb.v0 + 0.16, rjb.v1 - 0.16]) {
    detail.block(rjcu, Y6 + 0.0425, bv, rjb.u1 - rjb.u0 - 0.1, 0.003, 0.24, 0x3b3532, pbr.travertine)
  }
  for (let bu = rjb.u0 + 1.8; bu <= rjb.u1 - 1.8; bu += 3.6) {
    detail.block(bu, Y6 + 0.0425, rjcv, 0.22, 0.003, rjb.v1 - rjb.v0 - 0.72, 0x6c4e3d, pbr.travertine)
  }
  // Stepped warm-timber architectural soffit bays centered down Rojiura alley (v = -14.8, stepY = 3.40..3.46)
  // strictly clear of SUSHIBAR 華美 & 一献三菜 north fascias (v1 = -19.5)!
  for (let i = 0; i < 4; i++) {
    const bu = -18.5 + i * 7.2
    const stepD = i % 2 === 0 ? 3.0 : 2.4
    const stepY = i % 2 === 0 ? Y6 + 3.46 : Y6 + 3.4
    main.block(bu, stepY, -14.8, 6.8, 0.1, stepD, 0xa88a68, pbr.travertine)
    detail.block(bu, stepY - 0.072, -14.8 + stepD * 0.48, 6.4, 0.032, 0.08, 0xffd890, glow)
  }
  // Two rhythmic rows of warm amber wire-cage hanging lanterns centered cleanly down Rojiura Back-Alley!
  for (let i = 0; i < 7; i++) {
    const lu = -19.5 + i * 4.2
    for (const lv of [-15.4, -12.6]) {
      const ly = Y6 + 2.26 + (i % 2) * 0.16
      detail.block(lu, (ly + 0.22 + ceilY) * 0.5, lv, 0.02, ceilY - (ly + 0.22), 0.02, 0x262422, steel)
      // Glowing amber filament core + translucent bronze wire-cage ribs
      detail.block(lu, ly, lv, 0.2, 0.26, 0.2, 0xffc864, glow, 0, 0, 0, cylGeo)
      detail.block(lu, ly + 0.15, lv, 0.36, 0.04, 0.36, 0x8a6a44, pbr.brushedBronze, 0, 0, 0, cylGeo)
      detail.block(lu, ly - 0.14, lv, 0.42, 0.035, 0.42, 0x8a6a44, pbr.brushedBronze, 0, 0, 0, cylGeo)
      for (let w = 0; w < 4; w++) {
        const wa = (w * pi) / 2
        detail.block(lu + Math.cos(wa) * 0.18, ly, lv + Math.sin(wa) * 0.18, 0.022, 0.3, 0.022, 0x8a6a44, pbr.brushedBronze)
      }
    }
  }

  // ==========================================================================
  // 8. Build All 6F Hero & Zone Interior Fixtures (100% Grounded Legs!)
  // ==========================================================================
  for (const fx of GFO_NORTH_TOP_FIXTURES) {
    if (fx.floor !== 6) continue

    if (fx.kind === 'kindaiWall') {
      main.block(fx.u, base6 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0x3a342e, pbr.travertine)
    } else if (fx.kind === 'kindaiCounter') {
      // Warm pale-oak sushi/seafood bar counter + suspended timber glassware rack (kindai_storefront_01.jpg!)
      main.block(fx.u, base6 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xc8b292, pbr.travertine)
      detail.block(fx.u, Y6 + fx.height + 0.02, fx.v, fx.w + 0.1, 0.06, fx.d + 0.1, 0xeee8dc, pbr.champagneLimestone)
      // Overhead suspended blonde-timber open glassware shelf
      main.block(fx.u, Y6 + 2.18, fx.v, 7.6, 0.54, 1.4, 0xd4be9c, pbr.travertine)
      detail.block(fx.u, Y6 + 1.88, fx.v, 7.2, 0.04, 1.1, 0xffe6b2, glow)
      for (const su of [-3.4, 3.4]) {
        detail.block(fx.u + su, (Y6 + 2.45 + ceilY) * 0.5, fx.v, 0.04, ceilY - (Y6 + 2.45), 0.04, 0x282a2e, steel)
      }
    } else if (fx.kind === 'kindaiTable') {
      addGroundedTable(main, detail, pbr, fx.u, Y6, fx.v, fx.w - 0.3, fx.d - 0.1, 0.76, 0xd4c0a4)
      addGroundedChair(detail, pbr, fx.u - 0.45, Y6, fx.v + 0.42, 0, 1, 0x4c443c)
      addGroundedChair(detail, pbr, fx.u + 0.45, Y6, fx.v + 0.42, 0, 1, 0x4c443c)
    } else if (fx.kind === 'seijuroWall') {
      main.block(fx.u, base6 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0x222326, pbr.darkCharcoalFrame)
    } else if (fx.kind === 'seijuroCounter') {
      // Matte-black iron teppan grill counter + gleaming brushed-steel hotplate + exhaust canopy!
      main.block(fx.u, base6 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0x26282c, pbr.darkCharcoalFrame)
      detail.block(fx.u - 0.35, Y6 + fx.height + 0.02, fx.v, 1.65, 0.05, fx.d - 0.8, 0xbec4ca, pbr.brushedAluminum)
      main.block(fx.u, Y6 + 2.52, fx.v, 2.2, 0.52, fx.d - 0.6, 0x222428, pbr.darkCharcoalFrame)
      detail.block(fx.u, Y6 + 2.24, fx.v, 1.8, 0.04, fx.d - 1.2, 0xffe4aa, glow)
    } else if (fx.kind === 'seijuroTable') {
      addGroundedTable(main, detail, pbr, fx.u, Y6, fx.v, fx.w - 0.25, fx.d - 0.15, 0.76, 0x363432, pbr.darkCharcoalFrame)
      detail.block(fx.u, Y6 + 0.77, fx.v, 0.9, 0.025, 0.56, 0xb8bec4, pbr.brushedAluminum) // built-in teppan plate!
      addGroundedChair(detail, pbr, fx.u - 0.46, Y6, fx.v - 0.48, 0, -1, 0x8a6d4e)
      addGroundedChair(detail, pbr, fx.u + 0.46, Y6, fx.v + 0.48, 0, 1, 0x8a6d4e)
    } else if (fx.kind === 'umekitaRoundBar') {
      // Signature Round Wood-Slat Shared Bar (6f_north_umekita_floor_lounge_01.jpg!)
      const diam = fx.w - 0.25
      main.block(fx.u, base6 + (fx.height - 0.04) * 0.5, fx.v, diam, fx.height - 0.04, diam, 0xa88864, pbr.travertine, 0, 0, 0, fineCylGeo)
      // 32 vertical fluted timber slats wrapping the curved bar apron!
      const slatR = diam * 0.5 + 0.03
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * pi * 2
        detail.block(fx.u + Math.cos(a) * slatR, base6 + (fx.height - 0.06) * 0.5, fx.v + Math.sin(a) * slatR, 0.065, fx.height - 0.06, 0.065, i % 2 ? 0xc29e74 : 0x987854, pbr.travertine, -a)
      }
      // Pale honed stone bar top ring + warm underside grazing halo
      detail.block(fx.u, Y6 + fx.height + 0.02, fx.v, diam + 0.24, 0.06, diam + 0.24, 0xeee8dc, pbr.champagneLimestone, 0, 0, 0, fineCylGeo)
      detail.block(fx.u, Y6 + fx.height - 0.04, fx.v, diam + 0.16, 0.03, diam + 0.16, 0xffe4a8, glow, 0, 0, 0, fineCylGeo)
      // Central tiered sage-green glass & brass bottle column rising through the concentric LED halos!
      main.block(fx.u, Y6 + 2.25, fx.v, 1.48, 2.35, 1.48, 0x4c6252, pbr.travertine, 0, 0, 0, fineCylGeo)
      for (const ty of [1.55, 2.02, 2.48]) {
        detail.block(fx.u, Y6 + ty, fx.v, 1.88, 0.045, 1.88, 0xc8a060, pbr.brushedBronze, 0, 0, 0, fineCylGeo)
        detail.block(fx.u, Y6 + ty - 0.03, fx.v, 1.72, 0.025, 1.72, 0xffe6b0, glow, 0, 0, 0, fineCylGeo)
      }
    } else if (fx.kind === 'umekitaLoungeTable') {
      // High-top shared round lounge table + 4 grounded stools tucked cleanly inside 2.1 x 2.1 collider!
      detail.block(fx.u, Y6 + 0.042, fx.v, 0.48, 0.024, 0.48, 0x24262a, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      detail.block(fx.u, Y6 + 0.47, fx.v, 0.1, 0.86, 0.1, 0x282a2e, steel, 0, 0, 0, cylGeo)
      main.block(fx.u, Y6 + 0.92, fx.v, 0.96, 0.055, 0.96, 0xebe6dc, pbr.champagneLimestone, 0, 0, 0, cylGeo)
      for (const [du, dv] of [
        [-0.72, 0],
        [0.72, 0],
        [0, -0.72],
        [0, 0.72],
      ] as const) {
        addGroundedStool(detail, pbr, fx.u + du, Y6, fx.v + dv, 0.68, 0x5c4c40, true, Math.sign(du), Math.sign(dv))
      }
    } else if (fx.kind === 'umekitaGuideBoard') {
      // Illuminated UMEKITA FLOOR 14-Stall Square Directory Board (multi-line painter, 0 squished text!)
      main.block(fx.u, Y6 + 1.12, fx.v, 0.34, 2.16, 2.52, 0x1c1e22, pbr.darkCharcoalFrame)
      atlas.stamp('gn6_umekita_dir', fx.u - 0.2, Y6 + 1.24, fx.v, -halfPi)
      atlas.stamp('gn6_umekita_dir', fx.u + 0.2, Y6 + 1.24, fx.v, halfPi)
    } else if (fx.kind === 'windowFacetedBar') {
      // Iconic Faceted White-Stone Window Bar + Black-Iron Lattice Transom Valance (window_03.jpg!)
      const barW = fx.w - 0.95
      const barU = fx.u + 0.42
      main.block(barU, base6 + (fx.height - 0.04) * 0.5, fx.v, barW, fx.height - 0.04, fx.d - 0.2, 0xf2eee6, pbr.champagneLimestone)
      // Sculpted geometric white-stone facet panels protruding slightly along west front!
      for (let i = -3; i <= 3; i++) {
        detail.block(barU - barW * 0.5 - 0.04, Y6 + 0.56, fx.v + i * 1.48, 0.1, 0.94, 1.32, i % 2 ? 0xe8e4dc : 0xf6f3ec, pbr.champagneLimestone, 0, 0, i % 2 ? 0.08 : -0.08)
      }
      detail.block(barU, Y6 + fx.height + 0.02, fx.v, barW + 0.14, 0.055, fx.d + 0.04, 0xf8f6f0, pbr.champagneLimestone)
      // Overhead Open Black-Iron & Clear-Glass Geometric Lattice Transom Valance (window_03.jpg right top!)
      // Built with slim top/bottom horizontal rails + vertical end stiles so glass & iron lattice stay 100% open!
      const valU = barU - barW * 0.45
      main.block(valU, Y6 + 3.27, fx.v, 0.12, 0.06, fx.d + 0.2, 0x1c1e22, pbr.darkCharcoalFrame)
      main.block(valU, Y6 + 2.45, fx.v, 0.12, 0.06, fx.d + 0.2, 0x1c1e22, pbr.darkCharcoalFrame)
      for (const sv of [-1, 1]) {
        main.block(valU, Y6 + 2.86, fx.v + sv * (fx.d * 0.5 + 0.06), 0.12, 0.752, 0.08, 0x1c1e22, pbr.darkCharcoalFrame)
        detail.block(valU, (Y6 + 3.31 + ceilY) * 0.5, fx.v + sv * (fx.d * 0.5 - 0.3), 0.03, ceilY - (Y6 + 3.31), 0.03, 0x202226, steel)
      }
      detail.block(valU, Y6 + 2.86, fx.v, 0.036, 0.74, fx.d - 0.06, 0xeee8dc, pbr.clearGlass)
      for (let p = -6; p <= 6; p++) {
        detail.block(valU, Y6 + 2.86, fx.v + p * 0.86, 0.08, 0.748, 0.036, 0x1e2024, steel)
      }
      // Warm Edison filament globe cluster suspended over faceted white-stone bar!
      for (let g = -3; g <= 3; g++) {
        detail.dot(barU - 0.15, Y6 + 2.18 + (g % 2) * 0.14, fx.v + g * 1.35, 0.16, 0.16, 0.16, 0xffe4a4, glow, true)
      }
      // 7 grounded matte-black barstools tucked strictly inside gn6_window_bar collider west edge!
      const stoolU = fx.u - fx.w * 0.5 + 0.34
      for (let i = -3; i <= 3; i++) {
        addGroundedStool(detail, pbr, stoolU, Y6, fx.v + i * 1.48, 0.72, 0x26282c, false)
      }
    } else if (fx.kind === 'windowDiningTable') {
      // Window Area twilight dining table + 2 grounded wicker-grey chairs + matte-black dome pendant!
      addGroundedTable(main, detail, pbr, fx.u, Y6, fx.v, 1.2, 1.0, 0.76, 0xd8d2c6, pbr.champagneLimestone)
      addGroundedChair(detail, pbr, fx.u - 0.72, Y6, fx.v, -1, 0, 0x5c6064)
      addGroundedChair(detail, pbr, fx.u + 0.72, Y6, fx.v, 1, 0, 0x5c6064)
      // Matte-black dome pendant lamp suspended cleanly from ceiling (window_03.jpg!)
      detail.block(fx.u, (Y6 + 2.12 + ceilY) * 0.5, fx.v, 0.022, ceilY - (Y6 + 2.12), 0.022, 0x202226, steel)
      detail.block(fx.u, Y6 + 2.04, fx.v, 0.42, 0.22, 0.42, 0x222428, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      detail.dot(fx.u, Y6 + 1.93, fx.v, 0.18, 0.04, 0.18, 0xffe6b0, glow, true)
    } else if (fx.kind === 'windowSofa') {
      // Modern cool-grey lounge sofa + low coffee table overlooking Umeda Sky Building (window_03.jpg left!)
      main.block(fx.u + 0.42, Y6 + 0.24, fx.v, 0.96, 0.38, fx.d - 0.4, 0x7c8084, pbr.matteWhiteCeiling)
      main.block(fx.u + 0.82, Y6 + 0.56, fx.v, 0.22, 0.5, fx.d - 0.4, 0x6a6e72, pbr.matteWhiteCeiling)
      // Grounded sofa feet down to y + 0.03
      for (const sv of [-1.8, 0, 1.8]) {
        detail.block(fx.u + 0.42, Y6 + 0.045, fx.v + sv, 0.84, 0.035, 0.08, 0x24262a, steel)
      }
      addGroundedTable(main, detail, pbr, fx.u - 0.64, Y6, fx.v, 0.68, 2.8, 0.52, 0xd8d4cc, pbr.champagneLimestone)
    } else if (fx.kind === 'rojiuraTable') {
      // Grounded dark-timber Rojiura izakaya table + 4 grounded wooden stools!
      addGroundedTable(main, detail, pbr, fx.u, Y6, fx.v, fx.w - 0.4, 0.86, 0.74, 0x765e48)
      for (const su of [-1.05, 1.05]) {
        addGroundedStool(detail, pbr, fx.u + su, Y6, fx.v + 0.64, 0.48, 0x4c3c30, false)
        addGroundedStool(detail, pbr, fx.u + su, Y6, fx.v - 0.64, 0.48, 0x4c3c30, false)
      }
    }
  }

  umedaHangingSign(detail, {
    x: -10.0,
    y: 24.72,
    z: -74.0,
    w: 4.4,
    h: 0.6,
    rot: 0,
    ceilingY: ceilY - 0.04,
    theme: 'grandFront',
    front: { jp: 'ウメキタフロア · 近畿大学水産研究所 · お好み焼 清十郎', en: 'UMEKITA FLOOR · Kindai Fisheries · Seijuro', arrow: 'up' },
    back: { jp: 'GRAVITY RESEARCH · コイズミ · 9F直通EV', en: 'GRAVITY RESEARCH · KOIZUMI · 9F Terrace Lift', arrow: 'up' },
    name: 'GFO North 6F Knowledge Plaza Gateway',
  })

  atlas.flush(mainG, 92)
  main.finish(110)
  detail.finish(70)

  return oscFloorVisibility({
    floorY: GFO_NORTH_6F_Y,
    ...NORTH_WORLD_AABB,
    dy: 4.5,
    detailDy: 3.4,
  }).attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// 5. Floor 9 Indoor Builder (y = 33.0, Ceiling = 37.80 STRICTLY Inside Tower B
//    & 9F East Glass Penthouse Vestibule — ZERO Roof Over Open-Sky Terrace!)
// ----------------------------------------------------------------------------

function buildGlazedCurtainRing(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  ring: readonly Point[],
  portals: readonly GfoNorthDoorPortalSpec[],
  solidEdgeCheck?: (a: Point, b: Point) => boolean,
) {
  const Y9 = GFO_NORTH_9F_Y
  const base = Y9 + 0.036
  const H = GFO_NORTH_9F_INDOOR_CEILING_Y - base - 0.02

  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]
    const b = ring[(i + 1) % ring.length]
    const dx = b[0] - a[0]
    const dz = b[1] - a[1]
    const len = Math.hypot(dx, dz)
    if (len < 0.12) continue
    const yaw = Math.atan2(-dz, dx)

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

    for (const [c0, c1] of cuts) {
      const pLen = (c1 - c0) * len
      const pMid = (c0 + c1) * 0.5
      const pmx = a[0] + dx * pMid
      const pmz = a[1] + dz * pMid
      const transomBot = Y9 + 2.88
      const transomH = GFO_NORTH_9F_INDOOR_CEILING_Y - transomBot - 0.04
      main.block(pmx, transomBot, pmz, pLen + 0.12, 0.14, 0.24, 0x26292e, pbr.darkCharcoalFrame, yaw)
      main.block(pmx, transomBot + 0.08 + transomH * 0.5, pmz, pLen, transomH, 0.036, 0xffffff, pbr.clearGlass, yaw)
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

    const isSolid = solidEdgeCheck ? solidEdgeCheck(a, b) : false
    for (const [t0, t1] of spans) {
      const segLen = (t1 - t0) * len
      if (segLen < 0.12) continue
      const tMid = (t0 + t1) * 0.5
      const mx = a[0] + dx * tMid
      const mz = a[1] + dz * tMid

      if (isSolid) {
        main.block(mx, base + H * 0.5, mz, segLen + 0.04, H, 0.26, 0x9c9286, pbr.travertine, yaw)
      } else {
        main.block(mx, Y9 + 0.095, mz, segLen + 0.04, 0.12, 0.18, 0x26292e, pbr.darkCharcoalFrame, yaw)
        main.block(mx, GFO_NORTH_9F_INDOOR_CEILING_Y - 0.07, mz, segLen + 0.04, 0.14, 0.18, 0x26292e, pbr.darkCharcoalFrame, yaw)
        detail.block(mx, Y9 + 2.86, mz, segLen, 0.07, 0.14, 0x24272b, pbr.darkCharcoalFrame, yaw)
        main.block(mx, base + 0.12 + (H - 0.24) * 0.5, mz, segLen, H - 0.24, 0.036, 0xffffff, pbr.clearGlass, yaw)
        const bays = Math.max(1, Math.round(segLen / 2.3))
        for (let k = 0; k <= bays; k++) {
          if (k === 0 && t0 > 0.001) continue
          if (k === bays && t1 < 0.999) continue
          const tk = t0 + ((t1 - t0) * k) / bays
          detail.block(a[0] + dx * tk, base + H * 0.5, a[1] + dz * tk, 0.1, H, 0.16, 0x24272b, pbr.darkCharcoalFrame, yaw)
        }
      }
    }
  }
}

function buildFloor9Indoor(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = makeNorthGroup(scene, 'Grand Front North 9F Indoor Main')
  const detailG = makeNorthGroup(scene, 'Grand Front North 9F Indoor Detail')
  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atlas = new OscSignAtlas({
    name: 'GFO North 9F Indoor Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1200,
    pxPerMeter: 165,
    lit: true,
    theme: 'grandFront',
  })

  registerShopPanels(atlas, 9)
  atlas
    .addPanel(
      'gn9_tower_b_reception',
      4.8,
      0.74,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'TOWER B  OFFICE SKY LOBBY',
          sub: 'グランフロント大阪 北館 タワーB 9F 総合受付',
          bg: '#232529',
          fg: '#f8f4ec',
          subColor: '#d4c2a2',
          accent: '#b89a6e',
        }),
      { texts: ['TOWER B', 'OFFICE SKY LOBBY'] },
    )
    .addPanel('gn9_tower_b_dir', 2.0, 1.72, drawTowerB9fDirectory, {
      texts: ['TOWER B', 'SKY LOBBY', '北館テラスガーデン'],
    })
    .addPanel('gn9_bank_a', 6.2, 0.78, (c, w, h) => drawTowerBOfficeGates(c, w, h, 'BANK A · 10F–23F'), {
      texts: ['オフィス専用', 'BANK A', '10F–23F'],
    })
    .addPanel('gn9_bank_b', 6.2, 0.78, (c, w, h) => drawTowerBOfficeGates(c, w, h, 'BANK B · 24F–38F'), {
      texts: ['オフィス専用', 'BANK B', '24F–38F'],
    })

  const Y9 = GFO_NORTH_9F_Y
  const base9 = Y9 + 0.036
  const ceilY = GFO_NORTH_9F_INDOOR_CEILING_Y // 37.80

  // 1. Tower B 9F Indoor Base Stone Floor (NORTH_TOWER_B_RING ONLY, y = 33.020)
  main.block(
    0,
    Y9 + 0.02,
    0,
    1,
    1,
    1,
    0xe6e0d4,
    pbr.champagneLimestone,
    0,
    -halfPi,
    0,
    makeUpShape(NORTH_TOWER_B_RING, [], 3.0),
  )
  // Desaturated pale-ash Sky Lobby panoramic lounge zone inlay (y = 33.026 -> strictly disjoint!)
  main.block(-1.5, Y9 + 0.026, -52.0, 52.0, 0.004, 18.0, 0xd8d0c2, pbr.travertine)
  // Seamless stone threshold mats crossing the 3 Tower B <-> Terrace portals (y = 33.022!)
  for (const portal of GFO_NORTH_9F_TOWER_B_PORTALS) {
    if (!portal.bridgeBox) continue
    const b = portal.bridgeBox
    main.block((b.u0 + b.u1) * 0.5, Y9 + 0.022, (b.v0 + b.v1) * 0.5, b.u1 - b.u0, 0.004, b.v1 - b.v0, 0xcac5bc, pbr.travertine)
  }

  // 2. 9F Indoor Ceilings & Top Roof Caps — STRICTLY bounded by Tower B & East Glass Penthouse Vestibule!
  //    (ZERO roof over open-sky 北館テラスガーデン!)
  for (const ring of [NORTH_TOWER_B_RING, GFO_NORTH_9F_VESTIBULE_RING_UV] as const) {
    main.block(0, ceilY, 0, 1, 1, 1, 0xf6f4ee, pbr.matteWhiteCeiling, 0, halfPi, 0, makeDownShape(ring, [], 3.5))
    main.block(0, 37.86, 0, 1, 1, 1, 0xb4b8be, jrPbr().flamedGranite, 0, -halfPi, 0, makeUpShape(ring, [], 4.0))
  }
  // Sleek dark cornice trim wrapping the East Glass Penthouse Vestibule roof edge
  const vb = GFO_NORTH_9F_VESTIBULE_BOX
  main.block((vb.u0 + vb.u1) * 0.5, ceilY + 0.04, vb.v0, vb.u1 - vb.u0 + 0.24, 0.24, 0.22, 0x2a2d32, pbr.darkCharcoalFrame)
  main.block((vb.u0 + vb.u1) * 0.5, ceilY + 0.04, vb.v1, vb.u1 - vb.u0 + 0.24, 0.24, 0.22, 0x2a2d32, pbr.darkCharcoalFrame)
  main.block(vb.u0, ceilY + 0.04, (vb.v0 + vb.v1) * 0.5, 0.22, 0.24, vb.v1 - vb.v0 + 0.24, 0x2a2d32, pbr.darkCharcoalFrame)
  main.block(vb.u1, ceilY + 0.04, (vb.v0 + vb.v1) * 0.5, 0.22, 0.24, vb.v1 - vb.v0 + 0.24, 0x2a2d32, pbr.darkCharcoalFrame)

  // 3. Full-Height Glazed Curtain Walls for Tower B & 9F East Glass Penthouse Vestibule
  buildGlazedCurtainRing(main, detail, pbr, NORTH_TOWER_B_RING, GFO_NORTH_9F_TOWER_B_PORTALS, (a, b) => {
    // South perimeter wall behind Clinic/Cafe/Convenience is solid stone; North/West/East are panoramic glass!
    return (a[1] + b[1]) * 0.5 > -4.5
  })
  buildGlazedCurtainRing(main, detail, pbr, GFO_NORTH_9F_VESTIBULE_RING_UV, GFO_NORTH_9F_VESTIBULE_PORTALS)

  // 4. Bright Architectural Ceiling Troffers in Tower B & Vestibule — STRICTLY clear of grandFrontNorthLift!
  const overlapsLift9 = (lu: number, lv: number) =>
    GFO_NORTH_9F_LIFT_SHAFTS.some((lf) => {
      const b = lf.shaftBox
      return lu + 0.45 >= b.u0 - 0.5 && lu - 0.45 <= b.u1 + 0.5 && lv + 2.4 >= b.v0 - 0.5 && lv - 2.4 <= b.v1 + 0.5
    })
  // Tower B Sky Lobby ceiling light grid
  for (const lv of [-57.0, -47.0, -39.5, -17.0]) {
    for (const lu of [-24.0, -14.0, -4.0, 6.0, 18.0]) {
      detail.block(lu, ceilY - 0.056, lv, 0.36, 0.022, 4.8, 0xe8e4dc, pbr.matteWhiteCeiling)
      detail.block(lu, ceilY - 0.078, lv, 0.22, 0.016, 4.6, 0xfff5de, glow)
    }
  }
  // 9F East Glass Penthouse Vestibule ceiling troffers (strictly clear of lift shaft at (12, -92)!)
  for (const [lu, lv] of [
    [9.2, -95.0],
    [9.2, -88.0],
    [9.2, -82.0],
    [16.2, -95.0],
    [16.2, -85.0],
  ] as const) {
    if (overlapsLift9(lu, lv)) continue
    detail.block(lu, ceilY - 0.056, lv, 0.34, 0.02, 4.0, 0xe8e4dc, pbr.matteWhiteCeiling)
    detail.block(lu, ceilY - 0.078, lv, 0.2, 0.014, 3.8, 0xfff5de, glow)
  }

  // 5. Tower B South Amenities (Clinic, Cafe, Convenience)
  for (const shop of GFO_NORTH_TOP_SHOPS) {
    if (shop.floor === 9) buildNorthTopStorefront(main, detail, atlas, pbr, shop)
  }

  // 6. Tower B Sky Lobby Fixtures & East Lift Vestibule Bench (100% Grounded!)
  for (const fx of GFO_NORTH_TOP_FIXTURES) {
    if (fx.floor !== 9) continue
    if (fx.kind === 'towerBOfficeCore') {
      // Sleek taupe-stone Tower B Central Office Core with illuminated brushed-steel 10F–38F lift portal silhouettes!
      main.block(fx.u, base9 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0x8e867c, pbr.travertine)
      detail.block(fx.u, Y9 + 0.14, fx.v, fx.w + 0.08, 0.2, fx.d + 0.08, 0x3a342e, pbr.darkCharcoalFrame)
      for (let i = -2; i <= 2; i++) {
        const lu = fx.u + i * 4.8
        main.block(lu, Y9 + 1.4, fx.v - fx.d * 0.5 - 0.06, 1.8, 2.65, 0.08, 0xc8ccd0, pbr.brushedAluminum)
        detail.block(lu, Y9 + 2.86, fx.v - fx.d * 0.5 - 0.08, 1.9, 0.06, 0.08, 0xffe4b0, glow)
      }
    } else if (fx.kind === 'towerBGateBank') {
      // Non-passable stainless & clear-glass 10F+ office security flap-turnstiles!
      const lanes = 6
      for (let i = 0; i <= lanes; i++) {
        const gu = fx.u - fx.w * 0.46 + (i * fx.w * 0.92) / lanes
        main.block(gu, Y9 + 0.52, fx.v, 0.22, 0.96, 1.12, 0xd4d8dc, pbr.brushedAluminum)
        detail.block(gu, Y9 + 1.02, fx.v - 0.34, 0.14, 0.028, 0.18, 0x52c8ff, glow)
        if (i < lanes) {
          detail.block(gu + (fx.w * 0.92) / (lanes * 2), Y9 + 0.56, fx.v, (fx.w * 0.84) / lanes, 0.62, 0.03, 0xffffff, pbr.clearGlass)
        }
      }
      main.block(fx.u, Y9 + 3.48, fx.v, 6.4, 0.84, 0.18, 0x1e2126, pbr.darkCharcoalFrame)
      for (const du of [-2.3, 2.3]) {
        detail.block(fx.u + du, Y9 + 4.24, fx.v, 0.036, 0.94, 0.036, 0x9aa0a6, steel)
      }
      atlas.stamp(fx.u < -1 ? 'gn9_bank_a' : 'gn9_bank_b', fx.u, Y9 + 3.48, fx.v - 0.12, pi)
    } else if (fx.kind === 'towerBReception') {
      main.block(fx.u, base9 + (fx.height - 0.04) * 0.5, fx.v, fx.w, fx.height - 0.04, fx.d, 0xebe4d6, pbr.champagneLimestone)
      detail.block(fx.u, Y9 + fx.height + 0.02, fx.v, fx.w + 0.08, 0.06, fx.d + 0.08, 0x7a6856, pbr.travertine)
      main.block(fx.u, Y9 + 3.45, fx.v, 5.0, 0.8, 0.16, 0x232529, pbr.darkCharcoalFrame)
      for (const du of [-1.9, 1.9]) {
        detail.block(fx.u + du, Y9 + 4.22, fx.v, 0.034, 0.96, 0.034, 0x9aa0a6, steel)
      }
      atlas.stamp('gn9_tower_b_reception', fx.u, Y9 + 3.45, fx.v - 0.1, pi)
      atlas.stamp('gn9_tower_b_reception', fx.u, Y9 + 3.45, fx.v + 0.1, 0)
    } else if (fx.kind === 'towerBDirectoryKiosk') {
      // Crisp Multi-Line Square Clinics & Tower B 9F Directory Kiosk!
      main.block(fx.u, Y9 + 1.12, fx.v, 2.12, 2.14, 0.34, 0x222428, pbr.darkCharcoalFrame)
      atlas.stamp('gn9_tower_b_dir', fx.u, Y9 + 1.24, fx.v - 0.2, pi)
      atlas.stamp('gn9_tower_b_dir', fx.u, Y9 + 1.24, fx.v + 0.2, 0)
    } else if (fx.kind === 'towerBLoungePod') {
      // Panoramic Sky Lobby consultation/waiting table + 4 grounded lounge chairs!
      addGroundedTable(main, detail, pbr, fx.u, Y9, fx.v, 1.85, 0.92, 0.74, 0xebe6dc, pbr.champagneLimestone)
      for (const su of [-0.55, 0.55]) {
        addGroundedChair(detail, pbr, fx.u + su, Y9, fx.v - 0.7, 0, -1, 0x5c5852)
        addGroundedChair(detail, pbr, fx.u + su, Y9, fx.v + 0.7, 0, 1, 0x5c5852)
      }
    } else if (fx.kind === 'vestibuleBench') {
      // Grounded stone & pale oak waiting bench inside 9F East Glass Penthouse Vestibule
      for (const dv of [-1.6, 1.6]) {
        main.block(fx.u, Y9 + 0.22, fx.v + dv, 0.72, 0.38, 0.24, 0xd8d2c6, pbr.champagneLimestone)
      }
      main.block(fx.u, Y9 + 0.44, fx.v, fx.w, 0.08, fx.d, 0xcab89e, pbr.travertine)
    }
  }

  umedaHangingSign(detail, {
    x: 12.0,
    y: 36.2,
    z: -60.5,
    w: 4.4,
    h: 0.64,
    rot: pi,
    ceilingY: ceilY - 0.04,
    theme: 'grandFront',
    front: { jp: '北館テラスガーデン（屋外） · 北館エレベーター', en: 'Open-Sky Terrace Garden · North Lift', arrow: 'up' },
    back: { jp: 'タワーB スカイロビー · クリニック · カフェ', en: 'Tower B Sky Lobby · Clinics · Cafe', arrow: 'up' },
    name: 'GFO North 9F Tower B Terrace Portal',
  })

  atlas.flush(mainG, 92)
  main.finish(110)
  detail.finish(70)

  return oscFloorVisibility({
    floorY: GFO_NORTH_9F_Y,
    ...NORTH_WORLD_AABB,
    dy: 6.5,
    detailDy: 5.5,
  }).attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// 6. Floor 9 Open-Sky Rooftop Garden Builder (y = 33.0, ZERO OVERHEAD ROOF!):
//    北館テラスガーデン — Raised Glass-and-Steel Knowledge Plaza Skylight Dome
//    Parapet, Pale Granite Promenade, Circular Brushed-Steel Planter Rings w/
//    Evergreen Trees, Monolithic White-Stone Benches, Stepped Timber Deck,
//    Warm Bollard & Grazing Uplights, & Sleek Dark-Glass Twilight Balustrade!
// ----------------------------------------------------------------------------

function buildFloor9TerraceGarden(scene: T.Scene, pbr: OscRetailPbrPalette, kit: ReturnType<typeof greeneryKit>) {
  const mainG = makeNorthGroup(scene, 'Grand Front North 9F Terrace Garden Main')
  const detailG = makeNorthGroup(scene, 'Grand Front North 9F Terrace Garden Detail')
  const main = new Batch(mainG)
  const detail = new Batch(detailG)

  const Y9 = GFO_NORTH_9F_Y
  const base9 = Y9 + 0.036

  // 1. Pale Silver-Grey Architectural Granite Stone Deck across NORTH_9F_TERRACE_RING \ atriumEdge (y = 33.020)
  main.block(
    0,
    Y9 + 0.02,
    0,
    1,
    1,
    1,
    0xdad8d2,
    pbr.champagneLimestone,
    0,
    -halfPi,
    0,
    makeUpShape(NORTH_9F_TERRACE_RING, [[...atriumEdge]], 3.0),
  )

  // 2. Crisp Light-Granite Linear Promenade Accent Bands (9f_north_terrace_skylight_04.jpg, y = 33.026!)
  main.block(-35.2, Y9 + 0.026, -92.0, 5.4, 0.004, 152.0, 0xeae8e2, pbr.champagneLimestone)
  main.block(-6.0, Y9 + 0.026, -70.6, 46.0, 0.004, 5.2, 0xeae8e2, pbr.champagneLimestone)
  main.block(-6.0, Y9 + 0.026, -118.2, 46.0, 0.004, 5.2, 0xeae8e2, pbr.champagneLimestone)

  // 3. Raised Glass-and-Steel Knowledge Plaza Skylight Dome Parapet Ring around atriumEdge!
  //    (Exact homage to 9f_north_terrace_skylight_04.jpg: rises cleanly from y = 33.04 to 35.14,
  //     meeting grandFront.ts's y = 35.0 skylight truss so visitors peer DOWN into Knowledge Plaza!)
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
    const pu = mx + outSign * nx * 0.12
    const pv = mz + outSign * nz * 0.12

    // Brushed-aluminum & charcoal skylight plinth curb (y = 33.04..33.42)
    main.block(pu, Y9 + 0.22, pv, len + 0.08, 0.38, 0.28, 0x52565c, pbr.darkCharcoalFrame, yaw)
    // Tall clear glass skylight enclosure wall up to y = 35.08
    main.block(pu, Y9 + 1.26, pv, len, 1.66, 0.04, 0xffffff, pbr.clearGlass, yaw)
    // Crisp white-silver top skylight perimeter ring beam at y = 35.12 (joining grandFront.ts skylight!)
    main.block(pu, Y9 + 2.12, pv, len + 0.12, 0.16, 0.26, 0xd8dce0, pbr.brushedAluminum, yaw)
    // Subtle warm linear uplight tucked inside skylight base curb
    detail.block(pu + outSign * nx * 0.12, Y9 + 0.43, pv + outSign * nz * 0.12, len - 0.12, 0.032, 0.06, 0xffe4b0, glow, yaw)
    // White-silver structural steel vertical mullions & horizontal tie bar (9f_north_terrace_skylight_04.jpg!)
    detail.block(pu, Y9 + 1.32, pv, len, 0.055, 0.08, 0xd0d4d8, pbr.brushedAluminum, yaw)
    const bays = Math.max(2, Math.round(len / 2.4))
    for (let k = 0; k <= bays; k++) {
      const t = len * (k / bays - 0.5)
      const [mu, mv] = localPoint(pu, pv, yaw, t, 0)
      detail.block(mu, Y9 + 1.26, mv, 0.09, 1.72, 0.14, 0xd4d8dc, pbr.brushedAluminum, yaw)
    }
  }

  // 4. Sleek Dark-Glass & Charcoal-Steel Outer Twilight Balustrade along GFO_NORTH_9F_TERRACE_OUTER_EDGES!
  //    (Preserves 100% unobstructed twilight views of Umeda Sky Building, The Westin Osaka & Grand Green North!)
  for (const [a, b] of GFO_NORTH_9F_TERRACE_OUTER_EDGES) {
    const dx = b[0] - a[0]
    const dz = b[1] - a[1]
    const len = Math.hypot(dx, dz)
    if (len < 0.12) continue
    const yaw = Math.atan2(-dz, dx)
    const mx = (a[0] + b[0]) * 0.5
    const mz = (a[1] + b[1]) * 0.5
    const nx = Math.sin(yaw)
    const nz = Math.cos(yaw)
    const inSign = inRing([...NORTH_9F_TERRACE_RING], mx - nx * 0.45, mz - nz * 0.45) ? -1 : 1

    // Silver-grey outer coping curb
    main.block(mx, Y9 + 0.16, mz, len + 0.06, 0.28, 0.34, 0xb8bab8, pbr.brushedAluminum, yaw)

    // Sleek dark-framed glass & slender-post twilight balustrade (inset 0.42 m, h = 1.22 m!)
    const railU = mx + inSign * nx * 0.42
    const railV = mz + inSign * nz * 0.42
    main.block(railU, Y9 + 0.1, railV, len + 0.04, 0.12, 0.12, 0x26292e, pbr.darkCharcoalFrame, yaw)
    main.block(railU, Y9 + 0.68, railV, Math.max(0.05, len - 0.04), 1.02, 0.036, 0xffffff, pbr.clearGlass, yaw)
    main.block(railU, Y9 + 1.21, railV, len + 0.04, 0.052, 0.068, 0x282b30, pbr.darkCharcoalFrame, yaw)
    const posts = Math.max(2, Math.round(len / 2.2))
    for (let p = 0; p <= posts; p++) {
      const t = len * (p / posts - 0.5)
      const [pu, pv] = localPoint(railU, railV, yaw, t, 0)
      detail.block(pu, Y9 + 0.64, pv, 0.048, 1.14, 0.052, 0x2a2d32, steel, yaw)
    }
  }

  // 5. Sleek Non-Public Tower C Base Curtain Wall along GFO_NORTH_9F_TOWER_C_WALL_EDGES (9f_north_terrace_tower_c_05.jpg!)
  for (const [a, b] of GFO_NORTH_9F_TOWER_C_WALL_EDGES) {
    const dx = b[0] - a[0]
    const dz = b[1] - a[1]
    const len = Math.hypot(dx, dz)
    if (len < 0.12) continue
    const yaw = Math.atan2(-dz, dx)
    const mx = (a[0] + b[0]) * 0.5
    const mz = (a[1] + b[1]) * 0.5
    main.block(mx, base9 + 2.4, mz, len + 0.06, 4.8, 0.3, 0x383430, pbr.darkCharcoalFrame, yaw)
    // Vertical architectural bronze fins & warm evening lobby window glow along Tower C base
    const bays = Math.max(3, Math.round(len / 2.2))
    for (let k = 0; k <= bays; k++) {
      const t = len * (k / bays - 0.5)
      const [mu, mv] = localPoint(mx, mz, yaw, t, 0)
      detail.block(mu, base9 + 2.4, mv, 0.14, 4.78, 0.42, 0x6c5844, pbr.brushedBronze, yaw)
    }
  }

  // 6. Signature Circular Steel Planter Rings, Lush Evergreen Lawn Berms, White Stone Benches,
  //    Stepped Timber Deck, Warm Bollard Lamps & Recessed Uplights!
  const rng = random(940494)
  for (const fx of GFO_NORTH_TOP_FIXTURES) {
    if (fx.floor !== 9) continue

    if (fx.kind === 'terracePlanterRing') {
      // Exact match to 9f_north_terrace_skylight_04.jpg:
      // Sleek circular brushed-steel cylinder planter ring + dark soil + multi-stem evergreen tree + twin warm uplights!
      const diam = fx.w
      main.block(fx.u, Y9 + 0.35, fx.v, diam, 0.64, diam, 0xa8aeb4, pbr.brushedAluminum, 0, 0, 0, fineCylGeo)
      detail.block(fx.u, Y9 + 0.68, fx.v, diam + 0.04, 0.04, diam + 0.04, 0xc4cacf, pbr.brushedAluminum, 0, 0, 0, fineCylGeo)
      detail.block(fx.u, Y9 + 0.66, fx.v, diam - 0.16, 0.03, diam - 0.16, 0x3b3830, solid, 0, 0, 0, fineCylGeo)
      // Lush underplanting & airy multi-stem tree
      const kind = (fx.variant ?? 0) % 4
      const tYaw = rng() * pi * 2
      const sc = 0.68 + rng() * 0.16
      main.block(fx.u, Y9 + 0.68, fx.v, sc * 0.88, sc, sc * 0.88, 0xe4f2cc, kit.mat, tYaw, 0, 0, kit.trees[kind])
      detail.block(fx.u, Y9 + 0.68, fx.v, sc * 0.88, sc, sc * 0.88, 0xfff2cc, kit.lightMat, tYaw, 0, 0, kit.lights[kind])
      for (const sgn of sides) {
        detail.block(fx.u + sgn * 0.44, Y9 + 0.72, fx.v + sgn * 0.22, 0.38, 0.32, 0.38, 0x7ca658, kit.mat, tYaw + sgn, 0, 0, kit.shrubbery)
        // Twin dark-steel grazing spotlight canisters inside planter rim (9f_north_terrace_skylight_04.jpg!)
        detail.block(fx.u + sgn * 0.56, Y9 + 0.74, fx.v - sgn * 0.28, 0.09, 0.18, 0.09, 0x2c2e32, steel, 0, 0, 0, cylGeo)
        detail.dot(fx.u + sgn * 0.56, Y9 + 0.84, fx.v - sgn * 0.28, 0.11, 0.03, 0.11, 0xffe4a6, glow, true)
      }
    } else if (fx.kind === 'terraceBerm') {
      // Sculpted pale-granite curbed raised garden berm + lush lawn top + evergreen trees + warm bollards!
      main.block(fx.u, base9 + 0.2, fx.v, fx.w, 0.4, fx.d, 0xd8d6d0, pbr.champagneLimestone, fx.yaw)
      main.block(fx.u, base9 + 0.43, fx.v, fx.w - 0.34, 0.08, fx.d - 0.34, 0x96b868, jrPbr().turfPbr, fx.yaw)

      const treeCount = Math.max(2, Math.min(5, Math.floor((fx.w * fx.d) / 18)))
      for (let t = 0; t < treeCount; t++) {
        const frac = treeCount > 1 ? t / (treeCount - 1) - 0.5 : 0
        const spanU = fx.w > fx.d ? fx.w * 0.62 * frac : (rng() - 0.5) * fx.w * 0.32
        const spanV = fx.d >= fx.w ? fx.d * 0.62 * frac : (rng() - 0.5) * fx.d * 0.32
        const [tu, tv] = localPoint(fx.u, fx.v, fx.yaw, spanU, spanV)
        const sc = 0.62 + rng() * 0.24
        const kind = (t + (fx.variant ?? 0)) % 4
        const tYaw = rng() * pi * 2
        main.block(tu, base9 + 0.46, tv, sc * 0.9, sc, sc * 0.9, 0xe4f2cc, kit.mat, tYaw, 0, 0, kit.trees[kind])
        detail.block(tu, base9 + 0.46, tv, sc * 0.9, sc, sc * 0.9, 0xfff2cc, kit.lightMat, tYaw, 0, 0, kit.lights[kind])
        detail.dot(tu + 0.3, base9 + 0.49, tv + 0.3, 0.2, 0.04, 0.2, 0xffe4a4, glow, true)
      }
      const shrubCount = Math.max(6, Math.min(14, Math.floor((fx.w + fx.d) * 0.65)))
      for (let s = 0; s < shrubCount; s++) {
        const lu = (rng() - 0.5) * (fx.w - 0.9)
        const lv = (rng() - 0.5) * (fx.d - 0.9)
        const [su, sv] = localPoint(fx.u, fx.v, fx.yaw, lu, lv)
        const sc = 0.5 + rng() * 0.34
        detail.block(
          su,
          base9 + 0.46,
          sv,
          sc,
          sc * 0.85,
          sc,
          s % 3 === 0 ? 0xcab87c : 0x84ae60,
          kit.mat,
          rng() * pi * 2,
          0,
          0,
          s % 3 === 0 ? kit.grass : kit.shrubbery,
        )
      }
      // Warm dark-bronze garden bollard lamps perched cleanly along the berm granite curb (night_03.jpg!)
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
    } else if (fx.kind === 'terraceWhiteBench') {
      // Sleek monolithic pale-white architectural granite bench (9f_north_terrace_tower_c_05.jpg!)
      const longAlongU = fx.w >= fx.d
      const legOffset = (longAlongU ? fx.w : fx.d) * 0.36
      for (const sgn of sides) {
        const [lu, lv] = localPoint(fx.u, fx.v, fx.yaw, longAlongU ? sgn * legOffset : 0, longAlongU ? 0 : sgn * legOffset)
        main.block(lu, Y9 + 0.21, lv, longAlongU ? 0.32 : fx.w - 0.12, 0.36, longAlongU ? fx.d - 0.12 : 0.32, 0xd8d6d0, pbr.champagneLimestone, fx.yaw)
      }
      main.block(fx.u, Y9 + 0.43, fx.v, fx.w, 0.1, fx.d, 0xf2f0ea, pbr.champagneLimestone, fx.yaw)
      detail.block(fx.u, Y9 + 0.36, fx.v, fx.w * 0.72, 0.028, fx.d * 0.56, 0xffe2a4, glow, fx.yaw)
    } else if (fx.kind === 'terraceTimberDeck') {
      // Stepped warm-timber deck & ribbed grey-stone low planter wall (9f_north_terrace_skylight_04.jpg left!)
      main.block(fx.u, Y9 + 0.12, fx.v, fx.w, 0.18, fx.d, 0xb89c7e, pbr.travertine)
      main.block(fx.u, Y9 + 0.28, fx.v - 0.35, fx.w - 0.8, 0.14, fx.d - 0.7, 0xc4a888, pbr.travertine)
      main.block(fx.u, Y9 + 0.48, fx.v - 1.35, fx.w - 0.4, 0.48, 0.36, 0x9c9ea0, pbr.travertine)
      detail.block(fx.u, Y9 + 0.4, fx.v + 0.65, fx.w - 1.2, 0.06, 1.1, 0x96b868, jrPbr().turfPbr)
      for (let i = -2; i <= 2; i++) {
        detail.block(fx.u + i * 0.92, Y9 + 0.48, fx.v + 0.65, 0.44, 0.36, 0.44, 0x7ca656, kit.mat, i * 1.1, 0, 0, kit.shrubbery)
      }
    }
  }

  main.finish(240)
  detail.finish(135)

  // Visible across 9F AND from skyline vantage points (Granvia 19F, South 9F Terrace, Grand Green Osaka!)
  const [cx, cz] = northToWorld(-10.0, -95.0)
  const updateMain = visibleNear(mainG, (p) => p.y >= 16 && Math.hypot(p.x - cx, p.z - cz) < 280)
  const updateDetail = visibleNear(detailG, (p) => p.y >= 26 && Math.hypot(p.x - cx, p.z - cz) < 150)
  return (p: Pos) => {
    updateMain(p)
    updateDetail(p)
  }
}

// ----------------------------------------------------------------------------
// 7. Public Entry Point
// ----------------------------------------------------------------------------

export function gfoNorthTopArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const kit = greeneryKit(scene)
  const updates = [
    buildUpperAtriumFacades(scene, pbr),
    buildFloor6(scene, pbr, kit),
    buildFloor9Indoor(scene, pbr),
    buildFloor9TerraceGarden(scene, pbr, kit),
  ]
  return (p: Pos) => {
    for (const fn of updates) fn(p)
  }
}
