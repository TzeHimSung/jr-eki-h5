import * as T from 'three'
import { Batch, glow, label, onResetArt, random, solid, steel } from '../../../../core/art.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import type { Ink } from '../../signage/index.ts'
import {
  drawOscFascia,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
  type OscRetailPbrPalette,
} from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { addPlenumBulkhead, archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'
import { hoshi } from './linksLayout.ts'
import {
  RESPIRE_9F_INDOOR_OUTLINE,
  RESPIRE_9F_WALK_OUTLINE,
  hoshiPoint,
} from './linksUpperCore.ts'
import {
  RESPIRE_9F_BANQUET_HALL,
  RESPIRE_9F_CEIL_Y,
  RESPIRE_9F_COLUMNS,
  RESPIRE_9F_CONCIERGE_DRUM,
  RESPIRE_9F_CUOCA_KITCHEN,
  RESPIRE_9F_CUOCA_SCREENS,
  RESPIRE_9F_CUOCA_TABLES,
  RESPIRE_9F_CURTAIN_WALLS,
  RESPIRE_9F_ESC_WELL_UV,
  RESPIRE_9F_FOYER_BENCH,
  RESPIRE_9F_FOYER_CONSOLE,
  RESPIRE_9F_FRONT_DESK,
  RESPIRE_9F_GALLERY_SPLIT_V,
  RESPIRE_9F_GARDEN_BEDS,
  RESPIRE_9F_GARDEN_BENCHES,
  RESPIRE_9F_GARDEN_LANTERNS,
  RESPIRE_9F_GARDEN_OUTLINE,
  RESPIRE_9F_GUEST_LIFTS,
  RESPIRE_9F_HEIGHT,
  RESPIRE_9F_LOUNGE_SOFAS,
  RESPIRE_9F_MECH_TERRACE_OUTLINE,
  RESPIRE_9F_NORTH_WINDOW_BENCH,
  RESPIRE_9F_PEBBLE_STRIPS,
  RESPIRE_9F_RESTROOM_WALL,
  RESPIRE_9F_SELF_CHECKIN,
  RESPIRE_9F_Y,
  type BoxUV,
  type RespireColumnSpec,
  type RespireDiningTableSpec,
  type RespireGardenBedSpec,
  type RespireGardenBenchSpec,
  type RespireLoungeSofaSpec,
} from './linksRespireLayout.ts'

// ============================================================================
// Wave 2 Part C — Hotel Hankyu RESPIRE OSAKA 9F (y = 33.0) 4K Evening Art
//   - 735 m² Japanese-Modern Main Sky Lobby (Travertine Floor, North Oak
//     Gallery, 4 Fluted Bronze Columns w/ Digital Art Frames, Crimson Drum,
//     Oak Front Desk + Backlit Umeda Plum-Blossom Mural & Kumiko Frieze,
//     Modular Lounge Sofas, Self Check-In, Recessed 12F-35F Guest Lifts)
//   - 560 m² Grigliato CUOCA Italian Wood-Fired Restaurant (Curved-Corner
//     Glass Pavilion, Glowing Wood-Fired Oven & Bronze Hood, Wine Racks,
//     Walnut Dining Room w/ Suspended Wire-Globe Pendant Clusters)
//   - East Banquet Room & Walkable North Garden Foyer
//   - U-Shaped Open-Air Illuminated Japanese Sky Garden (100% Open Night Sky,
//     Granite Flagstones, White River Pebbles, Boulder-Curbed Moss & Winter
//     Maple Groves, 2700K Japanese Lanterns, Horizontal Bronze Privacy Slats)
//
// Quality, 4K Lighting & VRAM Guardrails:
//   - ZERO custom onBeforeCompile shaders; reuses oscRetailPbr(), solid,
//     steel, glow, greeneryKit(scene), and 1 compact FrontSide OscSignAtlas.
//   - Strictly FrontSide-only materials (curtain glass opacity = 0.20, FrontSide).
//   - Strictly disjoint vertical strata (>= 0.02 m separation; 0 coplanar faces).
//   - ZERO large glow ceilings/walls (slender architectural cove strips & spots).
//   - Clean per-visit disposal of all dynamic geometries & materials on resetArt().
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const HOSHI_YAW = hoshi.yaw

// Module-level reusable unit primitives (kept alive across visits)
const cyl16 = new T.CylinderGeometry(0.5, 0.5, 1, 16)
const cyl32 = new T.CylinderGeometry(0.5, 0.5, 1, 32)
const trapGeo = new T.CylinderGeometry(0.32, 0.5, 1, 4) // Tapered Japanese floor lantern (行灯)
const sphere12 = new T.SphereGeometry(0.5, 12, 10)
const boulderGeo = new T.DodecahedronGeometry(0.5, 0)

// Per-visit dynamic geometries cleanly disposed on onResetArt()
const ownedGeos: T.BufferGeometry[] = []

function trackGeo<G extends T.BufferGeometry>(g: G): G {
  ownedGeos.push(g)
  return g
}

onResetArt(() => {
  for (const g of ownedGeos) g.dispose()
  ownedGeos.length = 0
})

// ----------------------------------------------------------------------------
// Local hoshi Frame & Shape Helpers
// ----------------------------------------------------------------------------

function uvRing(pts: readonly (readonly [number, number])[]): Point[] {
  return pts.map(([u, v]) => hoshiPoint(u, v))
}

function boxUvRing(b: BoxUV): Point[] {
  return uvRing([
    [b.u0, b.v0],
    [b.u1, b.v0],
    [b.u1, b.v1],
    [b.u0, b.v1],
  ])
}

/** Upward-facing world-meter tiled ShapeGeometry (FrontSide, rotateX = -pi/2). */
function makeUpShape(
  ring: readonly Point[],
  holes: readonly (readonly Point[])[] = [],
  tileMeters = 3.0,
): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)))
  for (const hole of holes) {
    shape.holes.push(new T.Path(hole.map(([x, z]) => new T.Vector2(x, -z))))
  }
  const geo = trackGeo(new T.ShapeGeometry(shape))
  if (tileMeters > 0) {
    const uv = geo.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
    uv.needsUpdate = true
  }
  return geo
}

/** Downward-facing world-meter tiled ShapeGeometry (FrontSide, rotateX = +pi/2). */
function makeDownShape(
  ring: readonly Point[],
  holes: readonly (readonly Point[])[] = [],
  tileMeters = 3.2,
): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, z)))
  for (const hole of holes) {
    shape.holes.push(new T.Path(hole.map(([x, z]) => new T.Vector2(x, z))))
  }
  const geo = trackGeo(new T.ShapeGeometry(shape))
  if (tileMeters > 0) {
    const uv = geo.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
    uv.needsUpdate = true
  }
  return geo
}

/** Places a box in hoshi local coordinates (u, wy, v) with local dimensions (w along u, h along y, d along v). */
function hBlock(
  b: Batch,
  u: number,
  wy: number,
  v: number,
  w: number,
  h: number,
  d: number,
  color: number,
  mat: T.Material = solid,
  localYaw = 0,
  rx = 0,
  rz = 0,
  geo?: T.BufferGeometry,
) {
  const [x, z] = hoshiPoint(u, v)
  b.block(x, wy, z, w, h, d, color, mat, HOSHI_YAW + localYaw, rx, rz, geo)
}

/** Stamps an OscSignAtlas panel in hoshi local coordinates (localYaw: 0 = +v south, pi = -v north, +pi/2 = +u east, -pi/2 = -u west). */
function hStamp(
  atlas: OscSignAtlas,
  id: string,
  u: number,
  wy: number,
  v: number,
  localYaw: number,
  w?: number,
  h?: number,
) {
  const [x, z] = hoshiPoint(u, v)
  atlas.stamp(id, x, wy, z, HOSHI_YAW + localYaw, w !== undefined && h !== undefined ? { w, h } : undefined)
}

// ----------------------------------------------------------------------------
// Custom Canvas Artwork Painters for OscSignAtlas (FrontSide, Zero Aspect Skew)
// ----------------------------------------------------------------------------

/** Monochrome silver-grey Umeda plum-blossom (梅) backlit mural matching 9f_respire_front_checkin_02.jpg. */
function drawPlumBlossomMural(ctx: Ink, w: number, h: number, vertical: boolean) {
  const grad = ctx.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#eeeae1')
  grad.addColorStop(0.24, '#d3cec4')
  grad.addColorStop(0.62, '#aba79e')
  grad.addColorStop(1, '#7a7770')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // Subtle vertical washi-silver foil panel seams
  const panels = vertical ? 3 : 10
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'
  ctx.lineWidth = Math.max(1, Math.round(w * 0.002))
  for (let i = 1; i < panels; i++) {
    const px = (i / panels) * w
    ctx.beginPath()
    ctx.moveTo(px, 0)
    ctx.lineTo(px, h)
    ctx.stroke()
  }

  // Sweeping ink-black Umeda plum branches & tiny ivory-white blossoms
  const rng = random(vertical ? 91202 : 91201)
  const branchCount = vertical ? 6 : 11
  for (let i = 0; i < branchCount; i++) {
    const sx = vertical ? (i % 2 === 0 ? 0 : w) : (i / branchCount) * w + rng() * (w * 0.08)
    const sy = vertical ? h * (0.1 + i * 0.14) : h * (0.08 + rng() * 0.28)
    const ex = vertical ? w * (0.25 + rng() * 0.55) : sx + (rng() - 0.35) * (w * 0.28)
    const ey = vertical ? sy + (rng() - 0.4) * (h * 0.22) : h * (0.22 + rng() * 0.46)
    const cx = (sx + ex) * 0.5 + (rng() - 0.5) * w * 0.08
    const cy = (sy + ey) * 0.5 - h * 0.09

    ctx.strokeStyle = '#2d2b28'
    ctx.lineWidth = Math.max(2, Math.round(Math.min(w, h) * 0.016))
    ctx.beginPath()
    ctx.moveTo(sx, sy)
    ctx.quadraticCurveTo(cx, cy, ex, ey)
    ctx.stroke()

    // Fine twigs & ivory plum blossoms along branch
    for (let k = 0; k < 14; k++) {
      const t = 0.12 + (k / 14) * 0.85
      const bx = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * cx + t * t * ex
      const by = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * cy + t * t * ey
      const ang = (rng() - 0.5) * 2.6
      const len = Math.min(w, h) * (0.05 + rng() * 0.08)
      const tx = bx + Math.cos(ang) * len
      const ty = by + Math.sin(ang) * len
      ctx.strokeStyle = 'rgba(45,42,38,0.72)'
      ctx.lineWidth = Math.max(1, Math.round(Math.min(w, h) * 0.006))
      ctx.beginPath()
      ctx.moveTo(bx, by)
      ctx.lineTo(tx, ty)
      ctx.stroke()

      const r = Math.max(2.2, Math.min(w, h) * (0.012 + rng() * 0.012))
      ctx.fillStyle = k % 3 === 0 ? '#fffdf8' : '#efeae0'
      ctx.beginPath()
      ctx.arc(tx, ty, r, 0, pi * 2)
      ctx.fill()
    }
  }
}

/** Vertical digital art frames mounted on the 4 fluted bronze lobby columns (9f_respire_lobby_panorama_01.jpg). */
function drawColumnDigitalArt(ctx: Ink, w: number, h: number, theme: RespireColumnSpec['artTheme']) {
  const pal: Record<
    RespireColumnSpec['artTheme'],
    { bg0: string; bg1: string; stroke: string; dots: readonly string[]; jp: string }
  > = {
    plum: { bg0: '#10243d', bg1: '#264d75', stroke: '#8ec8f5', dots: ['#eef8ff', '#a8d8ff', '#6cb2ec'], jp: '大阪・梅' },
    maple: { bg0: '#2d1414', bg1: '#5c261d', stroke: '#e88b55', dots: ['#ffd9a3', '#ef7345', '#d9452c'], jp: '冬紅葉' },
    bamboo: { bg0: '#122922', bg1: '#234c3d', stroke: '#9cd6a4', dots: ['#e4f7d8', '#89c48c', '#c8e49c'], jp: '竹林の風' },
    goldWave: { bg0: '#1e1b22', bg1: '#403425', stroke: '#e5bf74', dots: ['#fff0c4', '#e0b25c', '#c99646'], jp: '光の波紋' },
  }
  const p = pal[theme]
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, p.bg0)
  g.addColorStop(0.55, p.bg1)
  g.addColorStop(1, p.bg0)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  const rng = random(theme === 'plum' ? 11 : theme === 'maple' ? 22 : theme === 'bamboo' ? 33 : 44)
  // Luminous flowing botanical/light trails
  for (let i = 0; i < 9; i++) {
    ctx.strokeStyle = p.stroke
    ctx.globalAlpha = 0.25 + rng() * 0.4
    ctx.lineWidth = Math.max(1.5, w * (0.012 + rng() * 0.02))
    ctx.beginPath()
    const x0 = w * (0.1 + rng() * 0.8)
    ctx.moveTo(x0, h * 0.96)
    ctx.bezierCurveTo(
      w * rng(),
      h * (0.68 - rng() * 0.15),
      w * rng(),
      h * (0.35 - rng() * 0.12),
      w * (0.15 + rng() * 0.7),
      h * (0.08 + rng() * 0.2),
    )
    ctx.stroke()
  }
  for (let i = 0; i < 42; i++) {
    ctx.globalAlpha = 0.35 + rng() * 0.65
    ctx.fillStyle = p.dots[i % p.dots.length]
    const r = Math.max(2, w * (0.015 + rng() * 0.045))
    ctx.beginPath()
    ctx.arc(w * (0.1 + rng() * 0.8), h * (0.1 + rng() * 0.78), r, 0, pi * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  ctx.strokeStyle = 'rgba(255,244,218,0.28)'
  ctx.lineWidth = Math.max(2, Math.round(w * 0.015))
  ctx.strokeRect(w * 0.05, h * 0.03, w * 0.9, h * 0.94)
  label(ctx, p.jp, w * 0.5, h * 0.91, h * 0.042, '#f5eedc', 600, 'center', w * 0.82)
}

/** Iconic vertical black monolith with stacked serif `Grigliato CUÓCA` mark (9f_respire_cuoca_entrance_01.jpg). */
function drawCuocaLogoMonolith(ctx: Ink, w: number, h: number) {
  ctx.fillStyle = '#141518'
  ctx.fillRect(0, 0, w, h)
  // Subtle bronze border inset
  ctx.strokeStyle = '#9a7e56'
  ctx.lineWidth = Math.max(2, Math.round(w * 0.018))
  ctx.strokeRect(w * 0.06, h * 0.035, w * 0.88, h * 0.93)
  // Stacked expressive serif wordmark
  ctx.fillStyle = '#f8f2e4'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${Math.round(h * 0.14)}px Georgia, "Times New Roman", serif`
  ctx.fillText('Grigliato', w * 0.5, h * 0.34, w * 0.82)
  ctx.font = `700 ${Math.round(h * 0.19)}px Georgia, "Times New Roman", serif`
  ctx.fillText('CUÓCA', w * 0.5, h * 0.52, w * 0.82)
  // Warm terracotta divider bar
  ctx.fillStyle = '#c86b3a'
  ctx.fillRect(w * 0.24, h * 0.64, w * 0.52, Math.max(2, Math.round(h * 0.012)))
  label(ctx, 'ITALIAN WOOD-FIRED GRILL', w * 0.5, h * 0.73, h * 0.046, '#d9c9ad', 620, 'center', w * 0.84)
  label(ctx, 'グリリアート クオッカ', w * 0.5, h * 0.81, h * 0.052, '#f2e8d6', 640, 'center', w * 0.84)
  label(ctx, 'DINNER 17:30 – 22:00 (L.O. 21:00)', w * 0.5, h * 0.89, h * 0.038, '#c5aa7c', 560, 'center', w * 0.84)
}

/** Illuminated CUOCA evening dinner course menu board. */
function drawCuocaMenuBoard(ctx: Ink, w: number, h: number) {
  ctx.fillStyle = '#faf6ee'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#1b1d22'
  ctx.fillRect(0, 0, w, h * 0.18)
  label(ctx, 'DINNER MENU', w * 0.5, h * 0.09, h * 0.068, '#f6e7c6', 760, 'center', w * 0.86)
  ctx.fillStyle = '#c46a38'
  ctx.fillRect(w * 0.08, h * 0.23, w * 0.84, Math.max(2, Math.round(h * 0.008)))
  const items = [
    ['薪窯グリルディナーコース', '¥7,800'],
    ['黒毛和牛の薪火ビステッカ', '¥5,400'],
    ['オマール海老と季節野菜の窯焼き', '¥4,200'],
    ['窯焼きピッツァ マルゲリータ', '¥2,400'],
    ['ソムリエ厳選イタリアワイン各種', '¥1,100~'],
  ]
  for (let i = 0; i < items.length; i++) {
    const ry = h * (0.32 + i * 0.125)
    label(ctx, items[i][0], w * 0.08, ry, h * 0.046, '#23201c', 680, 'left', w * 0.64)
    label(ctx, items[i][1], w * 0.92, ry, h * 0.044, '#8d4322', 720, 'right', w * 0.22)
    ctx.fillStyle = '#dfd7c8'
    ctx.fillRect(w * 0.08, ry + h * 0.055, w * 0.84, 1)
  }
  label(ctx, 'OPEN 17:30 – 22:00 · 9F RESPIRE OSAKA', w * 0.5, h * 0.93, h * 0.036, '#655c52', 560, 'center', w * 0.86)
}

/** Warm backlit Italian wine-cellar & wooden rack gallery panel (9f_respire_cuoca_official_03.jpg). */
function drawWineRackWall(ctx: Ink, w: number, h: number) {
  ctx.fillStyle = '#241b16'
  ctx.fillRect(0, 0, w, h)
  const rng = random(90315)
  const cols = 8
  const rows = 5
  const padX = w * 0.03
  const padY = h * 0.05
  const cellW = (w - padX * 2) / cols
  const cellH = (h - padY * 2) / rows

  for (let r = 0; r < rows; r++) {
    const y0 = padY + r * cellH
    // Warm recessed shelf glow
    const sg = ctx.createLinearGradient(0, y0, 0, y0 + cellH)
    sg.addColorStop(0, '#5a3d24')
    sg.addColorStop(0.25, '#3b281c')
    sg.addColorStop(1, '#261a14')
    ctx.fillStyle = sg
    ctx.fillRect(padX, y0 + 2, w - padX * 2, cellH - 4)

    for (let c = 0; c < cols; c++) {
      const x0 = padX + c * cellW
      // Upright wine bottles or horizontal stacked vintage crates
      if ((r + c) % 3 === 0) {
        for (let b = 0; b < 5; b++) {
          const bx = x0 + cellW * (0.14 + b * 0.175)
          const bh = cellH * (0.58 + rng() * 0.16)
          ctx.fillStyle = b % 2 === 0 ? '#1b2b1d' : '#2d1519'
          ctx.fillRect(bx, y0 + cellH - bh - 4, cellW * 0.12, bh)
          ctx.fillStyle = '#e7d7b8'
          ctx.fillRect(bx + 1, y0 + cellH - bh * 0.56, cellW * 0.1, bh * 0.24)
        }
      } else {
        for (let s = 0; s < 4; s++) {
          const sy = y0 + cellH * (0.2 + s * 0.19)
          ctx.fillStyle = '#3d2c20'
          ctx.fillRect(x0 + 4, sy, cellW - 8, cellH * 0.13)
          ctx.fillStyle = '#c8a66a'
          ctx.fillRect(x0 + cellW * 0.22, sy + 2, cellW * 0.18, cellH * 0.08)
          ctx.fillRect(x0 + cellW * 0.62, sy + 2, cellW * 0.18, cellH * 0.08)
        }
      }
      // Crisp walnut & bronze rack mullions
      ctx.strokeStyle = '#9a7a50'
      ctx.lineWidth = Math.max(2, Math.round(h * 0.008))
      ctx.strokeRect(x0, y0, cellW, cellH)
    }
  }
}

/** Hotel Hankyu RESPIRE OSAKA 9F dark-slate Floor Directory Board (9f_respire_lobby_escalator_8f_04.jpg). */
function drawRespireDirectory(ctx: Ink, w: number, h: number) {
  ctx.fillStyle = '#181a1f'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#b9935a'
  ctx.fillRect(0, 0, w, h * 0.025)
  label(ctx, 'Hotel Hankyu RESPIRE OSAKA', w * 0.5, h * 0.08, h * 0.042, '#dec28c', 640, 'center', w * 0.88)
  label(ctx, '9F FLOOR GUIDE', w * 0.5, h * 0.145, h * 0.062, '#faf6ee', 780, 'center', w * 0.88)
  ctx.fillStyle = '#3a3d45'
  ctx.fillRect(w * 0.08, h * 0.2, w * 0.84, 2)
  const rows: readonly [string, string, string][] = [
    ['9F', 'ロビー・フロント', 'Sky Lobby & Front Desk'],
    ['9F', 'グリリアート クオッカ', 'Grigliato CUÓCA (Grill)'],
    ['9F', '日本庭園', 'Japanese Sky Garden'],
    ['9F', 'バンケット・ホワイエ', 'Banquet Hall & Foyer'],
    ['12–35F', '客室フロア（宿泊者専用）', 'Guest Rooms (Guests Only)'],
    ['8F↓', 'LINKS DINING', '8F Dining Escalator'],
    ['1F・2F↓', 'ホテルエントランス', 'Shuttle Lift (1F / 2F)'],
  ]
  for (let i = 0; i < rows.length; i++) {
    const ry = h * (0.28 + i * 0.095)
    ctx.fillStyle = i < 4 ? '#a6412e' : '#3a424d'
    ctx.fillRect(w * 0.08, ry - h * 0.032, w * 0.18, h * 0.064)
    label(ctx, rows[i][0], w * 0.17, ry, h * 0.036, '#fff8eb', 740, 'center', w * 0.16)
    label(ctx, rows[i][1], w * 0.3, ry - h * 0.015, h * 0.038, '#f6f2e8', 700, 'left', w * 0.62)
    label(ctx, rows[i][2], w * 0.3, ry + h * 0.022, h * 0.028, '#babfc7', 520, 'left', w * 0.62)
  }
}

// ----------------------------------------------------------------------------
// Reusable Architectural Element Builders (Zero Coplanar, FrontSide Only)
// ----------------------------------------------------------------------------

/** Floor-to-ceiling perimeter curtain wall, corner pilasters & 4 wide open 3.6 m garden portals. */
function buildPerimeterCurtainWalls(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
) {
  const Y = RESPIRE_9F_Y
  const H = RESPIRE_9F_HEIGHT // 5.4 m
  const fullH = H - 0.028 // [Y + 0.028 .. Y + 5.400] — flush with floor (33.026) and ceiling (38.40)!
  const fullMidY = Y + 0.028 + fullH * 0.5
  const glassMat = archGlass()

  for (const seg of RESPIRE_9F_CURTAIN_WALLS) {
    const isNS = seg.side === 'north' // runs along u
    const uc = (seg.u0 + seg.u1) * 0.5
    const vc = (seg.v0 + seg.v1) * 0.5
    const span = isNS ? seg.u1 - seg.u0 : seg.v1 - seg.v0
    const localYaw = isNS ? 0 : halfPi

    if (seg.kind === 'solidWall') {
      // Solid architectural walnut & bronze backing for East Banquet Room (abuts SE bronze pilaster at v = 10.22!)
      const solidV1 = Math.min(seg.v1, 10.22)
      const solidVc = (seg.v0 + solidV1) * 0.5
      const solidSpan = isNS ? span : solidV1 - seg.v0
      hBlock(main, uc, fullMidY, isNS ? vc : solidVc, isNS ? solidSpan : 0.22, fullH, isNS ? 0.22 : solidSpan, 0xffffff, pbr.walnut)
      // Exterior dark-charcoal vertical rib cladding facing +u garden
      const ribs = Math.max(3, Math.round(solidSpan / 1.8))
      for (let i = 1; i < ribs; i++) {
        const rv = seg.v0 + (i / ribs) * solidSpan
        hBlock(detail, seg.u1 + 0.04, fullMidY, rv, 0.06, fullH - 0.08, 0.08, 0xffffff, pbr.darkCharcoalFrame)
      }
      continue
    }

    if (seg.kind === 'door') {
      // Wide 3.6 m OPEN walk-in garden portal (ZERO glass across walkthrough!)
      // Crisp dark-charcoal side jambs flush to ceiling + upper glazed transom above y + 2.86 m
      const doorHead = 2.86
      const innerSpan = Math.max(0.2, span - 0.26)
      for (const s of [-1, 1] as const) {
        const ju = isNS ? uc + s * (span * 0.5 - 0.06) : uc
        const jv = isNS ? vc : vc + s * (span * 0.5 - 0.06)
        hBlock(main, ju, fullMidY, jv, 0.12, fullH, 0.18, 0xffffff, pbr.darkCharcoalFrame, localYaw)
      }
      // Horizontal dark-charcoal transom lintel bar strictly between jambs at y + 2.86 m
      hBlock(main, uc, Y + doorHead, vc, innerSpan, 0.16, 0.16, 0xffffff, pbr.darkCharcoalFrame, localYaw)
      // Upper glazed transom pane strictly above lintel (2.94) & below head (H - 0.16)
      const transLo = doorHead + 0.084
      const transHi = H - 0.164
      const transH = transHi - transLo
      hBlock(main, uc, Y + transLo + transH * 0.5, vc, innerSpan - 0.04, transH, 0.04, ARCH_GLASS_COLOR, glassMat, localYaw)
      // Top head channel strictly between jambs flush to ceiling [H - 0.16 .. H]
      hBlock(main, uc, Y + H - 0.08, vc, innerSpan, 0.16, 0.16, 0xffffff, pbr.darkCharcoalFrame, localYaw)
      // Warm threshold uplight accent recessed under transom lintel
      hBlock(detail, uc, Y + doorHead - 0.105, vc, innerSpan - 0.2, 0.028, 0.05, 0xffe2a8, glow, localYaw)

      // Wayfinding transom sign on BOTH indoor & outdoor faces (>= 0.12 m proud of lintel!)
      if (seg.labelJp && seg.labelEn) {
        const signId = `door_${seg.id}`
        atlas.addPanel(
          signId,
          2.6,
          0.42,
          (ctx, pw, ph) =>
            drawOscFascia(ctx, pw, ph, {
              title: seg.labelJp!,
              sub: seg.labelEn!,
              bg: '#1c1d21',
              fg: '#faf5ea',
              accent: '#c59d60',
            }),
          { texts: [seg.labelJp, seg.labelEn] },
        )
        // Indoor-facing & outdoor-facing stamps
        if (seg.side === 'north') {
          hStamp(atlas, signId, uc, Y + doorHead + 0.34, vc + 0.13, 0) // faces +v indoor
          hStamp(atlas, signId, uc, Y + doorHead + 0.34, vc - 0.13, pi) // faces -v garden
        } else if (seg.side === 'west') {
          hStamp(atlas, signId, uc + 0.13, Y + doorHead + 0.34, vc, halfPi) // faces +u indoor
          hStamp(atlas, signId, uc - 0.13, Y + doorHead + 0.34, vc, -halfPi) // faces -u garden
        } else {
          hStamp(atlas, signId, uc - 0.13, Y + doorHead + 0.34, vc, -halfPi) // faces -u indoor
          hStamp(atlas, signId, uc + 0.13, Y + doorHead + 0.34, vc, halfPi) // faces +u garden
        }
      }
      continue
    }

    // Full-height floor-to-ceiling perimeter curtain glass cleanly abutting NW/NE/SW bronze corner pilasters!
    const trimStart = isNS
      ? (seg.u0 <= -41.0 ? 0.152 : 0.02)
      : (seg.v0 <= -11.1 ? 0.152 : 0.02)
    const trimEnd = isNS
      ? (seg.u1 >= 42.0 ? 0.152 : 0.02)
      : (seg.v1 >= 10.1 ? 0.032 : 0.02)
    const gSpan = Math.max(0.2, span - trimStart - trimEnd)
    const gShift = (trimStart - trimEnd) * 0.5
    const gUc = isNS ? uc + gShift : uc
    const gVc = isNS ? vc : vc + gShift
    // Base sill shoe [Y + 0.028 .. Y + 0.18] — flush with floor finish!
    hBlock(main, gUc, Y + 0.104, gVc, gSpan, 0.152, 0.15, 0xffffff, pbr.darkCharcoalFrame, localYaw)
    // Top head track [Y + H - 0.16 .. Y + H] — flush with ceiling!
    hBlock(main, gUc, Y + H - 0.08, gVc, gSpan, 0.16, 0.15, 0xffffff, pbr.darkCharcoalFrame, localYaw)
    // Horizontal mid transom bar at y + 2.86 m matching door heads (depth 0.11 < mullion 0.17!)
    hBlock(main, gUc, Y + 2.86, gVc, Math.max(0.1, gSpan - 0.04), 0.09, 0.11, 0xffffff, pbr.darkCharcoalFrame, localYaw)
    // Lower & upper neutral architectural glass panes strictly disjoint from sill/transom/head!
    hBlock(main, gUc, Y + 1.497, gVc, Math.max(0.1, gSpan - 0.08), 2.63, 0.036, ARCH_GLASS_COLOR, glassMat, localYaw)
    hBlock(main, gUc, Y + 4.072, gVc, Math.max(0.1, gSpan - 0.08), 2.328, 0.036, ARCH_GLASS_COLOR, glassMat, localYaw)
    // Interior vertical brushed-bronze curtain mullions every ~2.2 m (strictly interior to segment -> 0 jamb overlap!)
    const bays = Math.max(2, Math.round(gSpan / 2.2))
    for (let i = 1; i < bays; i++) {
      const offset = (i / bays - 0.5) * gSpan
      const mu = isNS ? gUc + offset : gUc
      const mv = isNS ? gVc : gVc + offset
      hBlock(main, mu, Y + 2.71, mv, 0.08, 5.04, 0.17, 0xffffff, pbr.brushedBronze, localYaw)
    }
  }

  // Solid brushed-bronze outer corner pilasters sealing NW, NE & SE perimeter junctions cleanly (0 slits, 0 overlap!)
  hBlock(main, -41.2, fullMidY, -11.2, 0.3, fullH, 0.3, 0xffffff, pbr.brushedBronze) // NW curtain corner
  hBlock(main, 42.2, fullMidY, -11.2, 0.3, fullH, 0.3, 0xffffff, pbr.brushedBronze) // NE curtain corner
  hBlock(main, 42.2, fullMidY, 10.38, 0.32, fullH, 0.32, 0xffffff, pbr.brushedBronze) // SE banquet/south wall corner

  // Solid south architectural backing wall (v = 10.44, cleanly abutting East Vestibule & SE pilasters!)
  hBlock(main, 3.575, fullMidY, 10.44, 76.93, fullH, 0.24, 0xf2eae0, pbr.walnut)

  // Warm honed architectural limestone cladding & brushed-bronze corner pilasters enclosing
  // the SW Shuttle Lift Vestibule (strictly sealed corners, 0 sky leaks, 0 coplanar faces!)
  const vestWallH = fullH - 0.008 // [Y + 0.032 .. Y + 5.396] — flush to floor & ceiling!
  const vestWallMidY = Y + 0.032 + vestWallH * 0.5

  // 5 solid brushed-bronze corner pilasters sealing every junction (including NW garden corner & curtain joint)
  hBlock(main, -43.16, fullMidY, 10.36, 0.3, fullH, 0.3, 0xffffff, pbr.brushedBronze) // NW garden corner
  hBlock(main, -41.2, fullMidY, 10.31, 0.24, fullH, 0.38, 0xffffff, pbr.brushedBronze) // NE step-to-curtain junction
  hBlock(main, -43.16, fullMidY, 20.16, 0.3, fullH, 0.3, 0xffffff, pbr.brushedBronze) // SW corner
  hBlock(main, -35.04, fullMidY, 20.16, 0.3, fullH, 0.3, 0xffffff, pbr.brushedBronze) // SE corner
  hBlock(main, -35.04, fullMidY, 10.44, 0.3, fullH, 0.3, 0xffffff, pbr.brushedBronze) // East vestibule <-> south wall

  // Warm champagne-limestone exterior walls strictly abutting the bronze pilasters
  hBlock(main, -42.165, vestWallMidY, 10.36, 1.69, vestWallH, 0.24, 0xf8f4ec, pbr.champagneLimestone) // North step wall facing West Garden
  hBlock(main, -43.16, vestWallMidY, 15.26, 0.24, vestWallH, 9.5, 0xf8f4ec, pbr.champagneLimestone) // West wall facing West Garden & skyline
  hBlock(main, -35.04, vestWallMidY, 15.3, 0.24, vestWallH, 9.42, 0xf8f4ec, pbr.champagneLimestone) // East wall
  hBlock(main, -39.1, vestWallMidY, 20.16, 7.82, vestWallH, 0.24, 0xf8f4ec, pbr.champagneLimestone) // South wall

  // Sleek bronze horizontal cornice/transom bands & warm 2700K vertical sconces on garden-facing limestone walls
  // North step face (v = 10.22, facing -v into West Japanese Sky Garden)
  hBlock(detail, -42.165, Y + 0.2, 10.225, 1.65, 0.24, 0.03, 0xffffff, pbr.darkCharcoalFrame)
  hBlock(main, -42.165, Y + 2.86, 10.22, 1.65, 0.1, 0.04, 0xffffff, pbr.brushedBronze)
  hBlock(main, -42.165, Y + 5.24, 10.215, 1.65, 0.14, 0.05, 0xffffff, pbr.brushedBronze)
  hBlock(detail, -42.165, Y + 5.13, 10.22, 1.5, 0.032, 0.03, 0xffe2a8, glow)
  hBlock(detail, -42.165, Y + 1.85, 10.22, 0.12, 1.5, 0.04, 0x2c2824, steel)
  hBlock(detail, -42.165, Y + 1.85, 10.195, 0.05, 1.34, 0.024, 0xffe0a4, glow)

  // West vestibule face (u = -43.30, facing -u into West Garden & Umeda skyline)
  hBlock(main, -43.3, Y + 2.86, 15.26, 0.04, 0.1, 9.4, 0xffffff, pbr.brushedBronze)
  hBlock(main, -43.305, Y + 5.24, 15.26, 0.05, 0.14, 9.4, 0xffffff, pbr.brushedBronze)
  hBlock(detail, -43.3, Y + 5.13, 15.26, 0.03, 0.032, 9.1, 0xffe2a8, glow)
  for (const sv of [12.6, 15.26, 17.9] as const) {
    hBlock(detail, -43.3, Y + 1.85, sv, 0.04, 1.5, 0.12, 0x2c2824, steel)
    hBlock(detail, -43.325, Y + 1.85, sv, 0.024, 1.34, 0.05, 0xffe0a4, glow)
  }

  // Warm vertical oak wall panel strips tucked outside SW Shuttle Lift Vestibule walk boundary
  for (const s of [-1, 1] as const) {
    const wu = s < 0 ? -43.02 : -35.18
    hBlock(main, wu, Y + 2.55, 13.0, 0.04, 4.9, 4.6, 0xffffff, pbr.warmOak)
  }
}

/** 4 monumental fluted bronze bevelled columns with vertical glowing digital art frames & floor lanterns. */
function buildLobbyColumns(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
) {
  const Y = RESPIRE_9F_Y
  const H = RESPIRE_9F_HEIGHT

  for (const col of RESPIRE_9F_COLUMNS) {
    const artId = `col_art_${col.id}`
    atlas.addPanel(artId, 0.9, 1.7, (ctx, pw, ph) => drawColumnDigitalArt(ctx, pw, ph, col.artTheme), {
      texts: [col.artTheme],
    })

    // Dark veined marble plinth base [y + 0.04 .. y + 0.28]
    hBlock(main, col.u, Y + 0.16, col.v, col.w + 0.06, 0.24, col.d + 0.06, 0xffffff, pbr.darkCharcoalFrame)
    // Core recessed bevelled bronze body [y + 0.29 .. y + H - 0.12]
    const shaftH = H - 0.42
    const shaftMidY = Y + 0.29 + shaftH * 0.5
    hBlock(main, col.u, shaftMidY, col.v, col.w - 0.16, shaftH, col.d - 0.16, 0xeadec8, pbr.brushedBronze)
    // Fluted projecting bronze pilasters on north/south & west/east faces (disjoint heights for 0 coplanar!)
    hBlock(main, col.u, shaftMidY, col.v, col.w - 0.04, shaftH - 0.04, col.d - 0.34, 0xffffff, pbr.brushedBronze)
    hBlock(main, col.u, shaftMidY, col.v, col.w - 0.34, shaftH - 0.08, col.d - 0.04, 0xffffff, pbr.brushedBronze)
    // Crisp dark architectural flute grooves (3 per face, slightly proud of inner bevel)
    for (const du of [-0.45, 0, 0.45]) {
      for (const s of [-1, 1] as const) {
        hBlock(detail, col.u + du, shaftMidY, col.v + s * (col.d * 0.5 - 0.01), 0.04, shaftH - 0.08, 0.03, 0x3b3126, steel)
      }
    }
    // Subtle dark charcoal collar ring at ceiling junction [y + H - 0.11 .. y + H - 0.01]
    hBlock(main, col.u, Y + H - 0.06, col.v, col.w + 0.04, 0.1, col.d + 0.04, 0xffffff, pbr.darkCharcoalFrame)

    // Vertical glowing digital art frame (0.90 x 1.70 m) mounted proudly on flank (9f_respire_lobby_panorama_01.jpg)
    const sideSign = col.artSide === 'west' ? -1 : 1
    const bezelU = col.u + sideSign * (col.w * 0.5 + 0.02)
    const screenU = col.u + sideSign * (col.w * 0.5 + 0.075)
    const artY = Y + 1.82
    hBlock(main, bezelU, artY, col.v, 0.07, 1.8, 1.0, 0x181a1e, steel)
    hStamp(atlas, artId, screenU, artY, col.v, sideSign < 0 ? -halfPi : halfPi)

    // Sleek black-slat Japanese vertical floor lantern (行灯) hugging column corner (9f_respire_lobby_lounge_03.jpg)
    const lu = col.u + col.lanternCorner[0]
    const lv = col.v + col.lanternCorner[1]
    hBlock(detail, lu, Y + 0.09, lv, 0.34, 0.12, 0.34, 0x232428, steel)
    hBlock(detail, lu, Y + 0.62, lv, 0.19, 0.88, 0.19, 0xffe4aa, glow)
    hBlock(detail, lu, Y + 1.1, lv, 0.34, 0.07, 0.34, 0x232428, steel)
    for (const [ox, oz] of [
      [-0.14, -0.14],
      [0.14, -0.14],
      [0.14, 0.14],
      [-0.14, 0.14],
    ] as const) {
      hBlock(detail, lu + ox, Y + 0.62, lv + oz, 0.03, 0.94, 0.03, 0x1e2024, steel)
    }
  }
}

/** Modular plum / terracotta / crimson lounge sofas on circular charcoal rugs (9f_respire_lobby_lounge_03.jpg). */
function buildLobbyLoungeSofas(main: Batch, detail: Batch, pbr: OscRetailPbrPalette) {
  const Y = RESPIRE_9F_Y
  const paletteMap: Record<RespireLoungeSofaSpec['palette'], { primary: number; secondary: number; accent: number }> = {
    plum: { primary: 0x9c6e78, secondary: 0x453b3a, accent: 0xc24932 },
    crimson: { primary: 0xbe3d2a, secondary: 0xb7888e, accent: 0x4a3836 },
    terracotta: { primary: 0xc44830, secondary: 0x524542, accent: 0xc89a9c },
  }

  for (const sofa of RESPIRE_9F_LOUNGE_SOFAS) {
    const pal = paletteMap[sofa.palette]
    // Circular charcoal woven rug pad at y + 0.050 (disjoint from y + 0.026 stone floor!)
    hBlock(main, sofa.u, Y + 0.05, sofa.v, sofa.rugRadius * 2, 0.012, sofa.rugRadius * 2, 0x565450, solid, 0, 0, 0, cyl32)
    // Dark recessed plinth base [y + 0.06 .. y + 0.20]
    hBlock(main, sofa.u, Y + 0.13, sofa.v, sofa.w - 0.14, 0.14, sofa.d - 0.14, 0x262425, steel)
    // Modular seat cushions split into left/right color-blocked halves with crisp 0.04 m tufted channel [y+0.21..0.46]
    hBlock(main, sofa.u - sofa.w * 0.245, Y + 0.335, sofa.v, sofa.w * 0.47, 0.25, sofa.d - 0.04, pal.primary, solid)
    hBlock(main, sofa.u + sofa.w * 0.245, Y + 0.335, sofa.v, sofa.w * 0.47, 0.25, sofa.d - 0.04, pal.secondary, solid)
    // Staggered back-to-back central upholstered backrests (strictly disjoint along u!) [y + 0.47 .. y + 0.87]
    hBlock(main, sofa.u - 0.58, Y + 0.67, sofa.v, sofa.w * 0.48, 0.4, 0.24, pal.primary, solid)
    hBlock(main, sofa.u + 1.08, Y + 0.67, sofa.v, sofa.w * 0.28, 0.4, 0.24, pal.accent, solid)
    // Warm oak integrated armrest cubby box on one end
    hBlock(detail, sofa.u + sofa.w * 0.43, Y + 0.56, sofa.v, 0.48, 0.42, 0.58, 0xffffff, pbr.warmOak)
    // Soft throw cushions
    for (const [cu, cv, tint] of [
      [-1.1, -0.22, 0xe8d9ce],
      [0.15, -0.22, 0x4b242a],
      [-0.4, 0.22, 0xdfa69e],
      [1.1, 0.22, 0xe6dcd2],
    ] as const) {
      hBlock(detail, sofa.u + cu, Y + 0.59, sofa.v + cv, 0.36, 0.28, 0.14, tint, solid, 0.12)
    }
    // Round dark-steel cocktail side tables flanking the circular rug (tucked tightly near sofa ends)
    for (const su of [-1, 1] as const) {
      const tu = sofa.u + su * (sofa.w * 0.5 + 0.36)
      hBlock(detail, tu, Y + 0.075, sofa.v, 0.38, 0.03, 0.38, 0x222326, steel, 0, 0, 0, cyl16)
      hBlock(detail, tu, Y + 0.31, sofa.v, 0.04, 0.46, 0.04, 0x222326, steel, 0, 0, 0, cyl16)
      hBlock(detail, tu, Y + 0.555, sofa.v, 0.46, 0.03, 0.46, 0x2a2b2f, steel, 0, 0, 0, cyl16)
    }
  }
}

/** Grigliato CUOCA walnut dining table set with linen runner, chairs, tableware & hanging globe pendants. */
function buildCuocaTableSet(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  tbl: RespireDiningTableSpec,
) {
  const Y = RESPIRE_9F_Y
  // Central matte-black pedestal & warm walnut dining tabletop
  hBlock(main, tbl.u, Y + 0.06, tbl.v, 0.56, 0.04, 0.56, 0x24262a, steel)
  hBlock(main, tbl.u, Y + 0.4, tbl.v, 0.1, 0.66, 0.1, 0x24262a, steel)
  hBlock(main, tbl.u, Y + 0.75, tbl.v, tbl.w, 0.055, tbl.d, 0xffffff, pbr.walnut)
  // Crisp cream linen table runner & warm brass candle lamp + place settings (disjoint Y above 0.778!)
  hBlock(detail, tbl.u, Y + 0.79, tbl.v, 0.42, 0.012, tbl.d - 0.06, 0xf2ece0, solid)
  hBlock(detail, tbl.u, Y + 0.87, tbl.v, 0.09, 0.14, 0.09, 0xffffff, pbr.brushedBronze, 0, 0, 0, cyl16)
  hBlock(detail, tbl.u, Y + 0.96, tbl.v, 0.065, 0.065, 0.065, 0xffd788, glow, 0, 0, 0, sphere12)
  for (const s of [-1, 1] as const) {
    // Dinner plate & stemware accents
    hBlock(detail, tbl.u, Y + 0.805, tbl.v + s * 0.34, 0.24, 0.018, 0.24, 0xf8f6f0, solid, 0, 0, 0, cyl16)
    hBlock(detail, tbl.u + s * 0.24, Y + 0.85, tbl.v + s * 0.32, 0.06, 0.11, 0.06, 0xd4e2e8, pbr.clearGlass, 0, 0, 0, cyl16)
    // Modern Italian walnut & charcoal dining chairs tucked cleanly inside table collider (v +/- 0.82!)
    const cv = tbl.v + s * 0.57
    hBlock(detail, tbl.u, Y + 0.45, cv, 0.48, 0.055, 0.42, 0x3b3532, solid)
    hBlock(detail, tbl.u, Y + 0.67, cv + s * 0.18, 0.46, 0.42, 0.055, 0xffffff, pbr.walnut)
    for (const lu of [-0.19, 0.19] as const) {
      for (const lv of [-0.16, 0.16] as const) {
        hBlock(detail, tbl.u + lu, Y + 0.23, cv + lv, 0.04, 0.42, 0.04, 0x26262a, steel)
      }
    }
  }
  // Suspended warm globe pendant above each table (9f_respire_cuoca_official_03.jpg & 04.jpg)
  const dropY = Y + 3.25
  const cordH = RESPIRE_9F_CEIL_Y - dropY - 0.25
  hBlock(detail, tbl.u, dropY + 0.22 + cordH * 0.5, tbl.v, 0.018, cordH, 0.018, 0x26262a, steel)
  hBlock(main, tbl.u, dropY, tbl.v, 0.36, 0.36, 0.36, 0xffe2aa, pbr.frostedGlass, 0, 0, 0, sphere12)
  hBlock(detail, tbl.u, dropY, tbl.v, 0.13, 0.13, 0.13, 0xffd27a, glow, 0, 0, 0, sphere12)
}

/** Raised natural-stone-curbed moss, evergreen shrub & backlit winter Japanese maple bed. */
function buildGardenBed(
  main: Batch,
  detail: Batch,
  skyline: Batch,
  pbr: OscRetailPbrPalette,
  flora: ReturnType<typeof greeneryKit>,
  bed: RespireGardenBedSpec,
) {
  const Y = RESPIRE_9F_Y
  const uc = (bed.u0 + bed.u1) * 0.5
  const vc = (bed.v0 + bed.v1) * 0.5
  const w = bed.u1 - bed.u0
  const d = bed.v1 - bed.v0
  const rng = random(bed.seed)

  // Low natural flamed-granite retaining curb [y + 0.065 .. y + 0.065 + curbH] (disjoint from 33.04 fence curb!)
  hBlock(main, uc, Y + 0.065 + bed.curbH * 0.5, vc, w, bed.curbH, d, 0xd4d2cc, jrPbr().flamedGranite)
  // Dark rich garden soil & emerald moss bed cap slightly proud of curb top
  hBlock(main, uc, Y + 0.065 + bed.curbH + 0.03, vc, Math.max(0.2, w - 0.18), 0.06, Math.max(0.2, d - 0.18), 0x3b492e, solid)

  // Sculptural natural garden boulders along curbs & island center (9f_respire_garden_walk_02.jpg)
  const boulderCount = bed.isIsland ? 7 : Math.max(3, Math.round(Math.max(w, d) / 2.6))
  for (let i = 0; i < boulderCount; i++) {
    const bu = bed.u0 + 0.25 + rng() * Math.max(0.2, w - 0.5)
    const bv = bed.v0 + 0.25 + rng() * Math.max(0.2, d - 0.5)
    const br = bed.isIsland ? 0.42 + rng() * 0.42 : 0.26 + rng() * 0.22
    hBlock(detail, bu, Y + bed.curbH + br * 0.34, bv, br * 1.25, br * 0.72, br, 0x7c7a74, solid, rng() * pi, 0, 0, boulderGeo)
  }

  // Sculptural winter Japanese maples & upright garden trees placed in skyline batch so they glow from afar!
  const longU = w >= d
  const span = longU ? w : d
  for (let i = 0; i < bed.treeCount; i++) {
    const t = bed.treeCount > 1 ? (i + 0.5) / bed.treeCount - 0.5 : 0
    const tu = uc + (longU ? t * Math.max(0.4, span - 1.6) : (rng() - 0.5) * Math.max(0.2, w - 0.9))
    const tv = vc + (longU ? (rng() - 0.5) * Math.max(0.2, d - 0.45) : t * Math.max(0.4, span - 1.6))
    const kind = (bed.mapleKind + i) % 4
    const scale = bed.zone === 'north' ? 0.56 + rng() * 0.16 : 0.72 + rng() * 0.22
    const treeYaw = rng() * pi * 2
    const [tx, tz] = hoshiPoint(tu, tv)
    // Autumn/winter Japanese maple warm crimson-amber or evergreen tint
    const canopyTint = kind === 1 ? 0xf5d6b8 : kind === 2 ? 0xfce6bd : 0xe4efd2
    skyline.block(tx, Y + bed.curbH + 0.04, tz, scale * 0.78, scale, scale * 0.78, canopyTint, flora.mat, treeYaw, 0, 0, flora.trees[kind])
    // Soft warm champagne canopy uplight shimmer (visible across Umeda twilight skyline!)
    skyline.block(tx, Y + bed.curbH + 0.04, tz, scale * 0.78, scale, scale * 0.78, 0xffdf96, flora.lightMat, treeYaw, 0, 0, flora.lights[kind])
    // Ground-mounted black tree uplight spotlight canister at trunk base
    hBlock(detail, tu + 0.22, Y + bed.curbH + 0.16, tv, 0.11, 0.2, 0.11, 0x1e2024, steel, 0, 0, 0, cyl16)
    hBlock(detail, tu + 0.22, Y + bed.curbH + 0.27, tv, 0.075, 0.025, 0.075, 0xffd27a, glow, 0, 0, 0, cyl16)
  }

  // Dense layered evergreen shrubs, ferns & Japanese ornamental grasses (9f_respire_garden_path_01.jpg)
  const shrubCount = Math.max(5, Math.round((w * d) / 1.5))
  for (let j = 0; j < shrubCount; j++) {
    const su = bed.u0 + 0.28 + rng() * Math.max(0.15, w - 0.56)
    const sv = bed.v0 + 0.28 + rng() * Math.max(0.15, d - 0.56)
    const sc = 0.52 + rng() * 0.34
    const [sx, sz] = hoshiPoint(su, sv)
    const tint = j % 3 === 0 ? 0x6f9454 : j % 3 === 1 ? 0x8ea862 : 0xb88b4a
    skyline.block(
      sx,
      Y + bed.curbH + 0.05,
      sz,
      sc * 1.05,
      sc * 0.76,
      sc * 1.05,
      tint,
      flora.mat,
      rng() * pi * 2,
      0,
      0,
      j % 4 === 0 ? flora.grass : flora.shrubbery,
    )
  }
}

/** Outdoor Japanese garden stone & timber viewing bench with subtle 2700K under-seat warm glow. */
function buildGardenBench(main: Batch, pbr: OscRetailPbrPalette, bench: RespireGardenBenchSpec) {
  const Y = RESPIRE_9F_Y
  const { u, v, length, depth, localYaw } = bench
  // Honed granite pedestal blocks
  hBlock(main, u, Y + 0.21, v, Math.max(0.6, length - 0.44), 0.34, depth * 0.58, 0xe8e4dc, pbr.travertine, localYaw)
  // Dark slatted cedar/walnut timber seat deck [y + 0.39 .. y + 0.46]
  hBlock(main, u, Y + 0.425, v, length, 0.07, depth, 0xffffff, pbr.walnut, localYaw)
  // Subtle 2700K warm under-bench amber strip on gaze (+local Z) face
  const [bx, bz] = hoshiPoint(u, v)
  const worldYaw = HOSHI_YAW + localYaw
  const [gx, gz] = localPoint(bx, bz, worldYaw, 0, depth * 0.32)
  main.block(gx, Y + 0.14, gz, length - 0.26, 0.04, 0.032, 0xffbe62, glow, worldYaw)
}

/** Outer perimeter dark-bronze horizontal timber-slat privacy fence (height = 2.35 m, 9f_respire_garden_path_01.jpg). */
function buildGardenPrivacyFence(skyline: Batch, pbr: OscRetailPbrPalette) {
  const Y = RESPIRE_9F_Y
  const fenceH = 2.35
  const ring = RESPIRE_9F_WALK_OUTLINE as Point[]

  // Indices 16..19 are the indoor SW Shuttle Lift Vestibule & Hotel South Wall (no garden fence there!)
  const skipEdges = new Set([16, 17, 18, 19])

  wallRuns(ring, (_mx, _mz, _yaw, len, i) => {
    if (skipEdges.has(i) || len < 0.4) return
    const a = ring[i]
    const bPt = ring[(i + 1) % ring.length]
    const dx = bPt[0] - a[0]
    const dz = bPt[1] - a[1]
    const L = Math.hypot(dx, dz)
    if (L < 0.4) return

    // Determine inward unit normal (pointing inside RESPIRE_9F_WALK_OUTLINE)
    const mx = (a[0] + bPt[0]) * 0.5
    const mz = (a[1] + bPt[1]) * 0.5
    let nx = -dz / L
    let nz = dx / L
    const [hcX, hcZ] = hoshiPoint(0, 0)
    if (Math.hypot(mx + nx - hcX, mz + nz - hcZ) > Math.hypot(mx - nx - hcX, mz - nz - hcZ)) {
      nx = -nx
      nz = -nz
    }
    const ix0 = a[0] + nx * 0.16
    const iz0 = a[1] + nz * 0.16
    const ix1 = bPt[0] + nx * 0.16
    const iz1 = bPt[1] + nz * 0.16
    const fcx = (ix0 + ix1) * 0.5
    const fcz = (iz0 + iz1) * 0.5
    const fYaw = Math.atan2(iz0 - iz1, ix1 - ix0)
    const trimL = Math.max(0.2, L - 0.44)

    // Base dark charcoal stone coping curb [y + 0.04 .. y + 0.24]
    skyline.block(fcx, Y + 0.14, fcz, trimL, 0.2, 0.16, 0xffffff, pbr.darkCharcoalFrame, fYaw)
    // Top bronze cap rail [y + fenceH - 0.06 .. y + fenceH]
    skyline.block(fcx, Y + fenceH - 0.03, fcz, trimL, 0.06, 0.11, 0xffffff, pbr.brushedBronze, fYaw)
    // 10 crisp spaced horizontal dark-charcoal timber slats (lets Osaka twilight skyline peek through!)
    for (let s = 0; s < 10; s++) {
      const sy = Y + 0.36 + s * 0.2
      skyline.block(fcx, sy, fcz, trimL, 0.088, 0.055, 0xffffff, pbr.darkCharcoalFrame, fYaw)
    }
    // Vertical dark-bronze steel stanchion posts every ~2.6 m (strictly between curb & cap rail)
    const posts = Math.max(2, Math.round(L / 2.6))
    for (let p = 0; p <= posts; p++) {
      const t = 0.08 + (p / posts) * 0.84
      skyline.block(
        ix0 + (ix1 - ix0) * t,
        Y + 0.25 + (fenceH - 0.32) * 0.5,
        iz0 + (iz1 - iz0) * t,
        0.075,
        fenceH - 0.32,
        0.095,
        0x252427,
        steel,
        fYaw,
      )
    }
    // Subtle 2700K warm wash strip tucked along inner curb face (y = 33.15 -> strictly disjoint from curb top/bottom!)
    const wx = fcx + nx * 0.1
    const wz = fcz + nz * 0.1
    skyline.block(wx, Y + 0.15, wz, Math.max(0.2, trimL - 0.12), 0.034, 0.026, 0xffbd64, glow, fYaw)
  })
}

// ----------------------------------------------------------------------------
// Public Entry Point
// ----------------------------------------------------------------------------

export function linksRespireArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const jr = jrPbr()
  const plaster = archPlasterMat()
  const flora = greeneryKit(scene)

  const mainGroup = new T.Group()
  const detailGroup = new T.Group()
  const atriumEdgeGroup = new T.Group()
  mainGroup.name = 'Hotel Hankyu RESPIRE OSAKA 9F'
  detailGroup.name = 'Hotel Hankyu RESPIRE OSAKA 9F Detail'
  atriumEdgeGroup.name = 'Hotel Hankyu RESPIRE OSAKA 9F Sky Garden Skyline'
  scene.add(mainGroup, detailGroup, atriumEdgeGroup)

  const main = new Batch(mainGroup)
  const detail = new Batch(detailGroup)
  const skyline = new Batch(atriumEdgeGroup)

  const atlas = new OscSignAtlas({
    name: 'RESPIRE 9F Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 150,
    theme: 'hankyuDept',
  })

  const Y = RESPIRE_9F_Y // 33.0
  const ceilY = RESPIRE_9F_CEIL_Y // 38.4
  const splitV = RESPIRE_9F_GALLERY_SPLIT_V // -6.55

  // ==========================================================================
  // 1. Disjoint Floor Finishes (y = 33.026) & Mechanical Terrace (y = 32.98)
  // ==========================================================================

  // A. Non-walkable South Mechanical Terrace dark granite gravel finish (y = 32.98, strictly outside walk outline!)
  main.block(
    0,
    Y - 0.02,
    0,
    1,
    1,
    1,
    0x787d84,
    jr.flamedGranite,
    0,
    -halfPi,
    0,
    makeUpShape(RESPIRE_9F_MECH_TERRACE_OUTLINE, [], 0),
  )
  // Architectural rooftop HVAC louver housings on south mechanical terrace (keeps skyline authentic)
  for (const [mu, mv, mw, md, mh] of [
    [-22, 18.5, 11.0, 5.5, 2.4],
    [4, 18.5, 14.0, 5.5, 2.4],
    [28, 18.0, 12.0, 5.2, 2.2],
  ] as const) {
    hBlock(main, mu, Y + mh * 0.5, mv, mw, mh, md, 0xffffff, pbr.darkCharcoalFrame)
    hBlock(main, mu, Y + mh + 0.06, mv, mw + 0.16, 0.12, md + 0.16, 0x5c626a, steel)
  }

  // B. North Window Gallery pale warm-oak plank floor (u in [-41.2, 42.2], v in [-11.2, -6.55])
  //    with exact cutout around 8F <-> 9F escalator well! (tileMeters=0 lets applyInstancedWorldUv scale 1:1!)
  const northGalleryRing = uvRing([
    [-41.2, -11.2],
    [42.2, -11.2],
    [42.2, splitV],
    [-41.2, splitV],
  ])
  const escWellHole = boxUvRing(RESPIRE_9F_ESC_WELL_UV)
  main.block(
    0,
    Y + 0.026,
    0,
    1,
    1,
    1,
    0xfaf4ea,
    pbr.warmOak,
    0,
    -halfPi,
    0,
    makeUpShape(northGalleryRing, [escWellHole], 0),
  )

  // C. Main Sky Lobby warm travertine/limestone floor + SW Shuttle Lift Vestibule
  const mainLobbyRing = uvRing([
    [-41.2, splitV],
    [1.5, splitV],
    [1.5, 10.3],
    [-35.2, 10.3],
    [-35.2, 20.0],
    [-43.0, 20.0],
    [-43.0, 10.3],
    [-41.2, 10.3],
  ])
  main.block(
    0,
    Y + 0.026,
    0,
    1,
    1,
    1,
    0xf8f4ec,
    pbr.travertine,
    0,
    -halfPi,
    0,
    makeUpShape(mainLobbyRing, [], 0),
  )

  // D. Grigliato CUOCA warm champagne limestone dining floor (u in [1.5, 27.6], v in [splitV, 10.3])
  const cuocaFloorRing = uvRing([
    [1.5, splitV],
    [27.6, splitV],
    [27.6, 10.3],
    [1.5, 10.3],
  ])
  main.block(
    0,
    Y + 0.026,
    0,
    1,
    1,
    1,
    0xf8f3ea,
    pbr.champagneLimestone,
    0,
    -halfPi,
    0,
    makeUpShape(cuocaFloorRing, [], 0),
  )

  // E. East Garden Foyer & Banquet floor (u in [27.6, 42.2], v in [splitV, 10.3])
  const eastFoyerRing = uvRing([
    [27.6, splitV],
    [42.2, splitV],
    [42.2, 10.3],
    [27.6, 10.3],
  ])
  main.block(
    0,
    Y + 0.026,
    0,
    1,
    1,
    1,
    0xf6f0e6,
    pbr.travertine,
    0,
    -halfPi,
    0,
    makeUpShape(eastFoyerRing, [], 0),
  )

  // F. U-Shaped Open-Air Japanese Sky Garden light-grey flamed granite flagstones (disjoint non-hole polygon!)
  main.block(
    0,
    Y + 0.026,
    0,
    1,
    1,
    1,
    0xe6e4de,
    jr.flamedGranite,
    0,
    -halfPi,
    0,
    makeUpShape(RESPIRE_9F_GARDEN_OUTLINE, [], 0),
  )

  // ==========================================================================
  // 2. Indoor Ceiling STRICTLY over RESPIRE_9F_INDOOR_OUTLINE (ZERO over Garden!)
  // ==========================================================================

  // A. North Window Gallery dropped pale architectural-wood soffit (y = 38.28, facing down)
  main.block(
    0,
    ceilY - 0.12,
    0,
    1,
    1,
    1,
    0xfcf6ea,
    jr.architecturalWood,
    0,
    halfPi,
    0,
    makeDownShape(northGalleryRing, [], 0),
  )
  // Perpendicular recessed matte-black lighting tracks & warm downlights across North Window Gallery soffit
  for (let u = -40.0; u <= 41.0; u += 3.2) {
    hBlock(detail, u, ceilY - 0.15, -8.85, 0.11, 0.04, 4.1, 0xffffff, pbr.darkCharcoalFrame)
    hBlock(detail, u, ceilY - 0.18, -8.85, 0.075, 0.016, 0.24, 0xffebc2, glow)
  }

  // B. Main Indoor Warm Matte Architectural Plaster Ceiling (y = 38.40, facing down — Lobby + CUOCA + Foyer + SW Vestibule)
  const mainCeilingRing = uvRing([
    [-41.2, splitV],
    [42.2, splitV],
    [42.2, 10.3],
    [-35.2, 10.3],
    [-35.2, 20.0],
    [-43.0, 20.0],
    [-43.0, 10.3],
    [-41.2, 10.3],
  ])
  main.block(
    0,
    ceilY,
    0,
    1,
    1,
    1,
    0xf6f2ea,
    plaster,
    0,
    halfPi,
    0,
    makeDownShape(mainCeilingRing, [], 0),
  )
  // Step cove vertical plaster return along v = splitV (-6.55) + brushed-bronze lip + warm 2700K indirect cove ribbon!
  hBlock(main, 0.5, ceilY - 0.055, splitV, 83.4, 0.11, 0.06, 0xf2ece2, plaster)
  hBlock(detail, 0.5, ceilY - 0.118, splitV, 83.4, 0.014, 0.08, 0xffffff, pbr.brushedBronze)
  hBlock(main, 0.5, ceilY - 0.05, splitV + 0.05, 83.0, 0.04, 0.036, 0xffe2a8, glow)

  // Crisp recessed matte-black linear lighting tracks across Main Sky Lobby ceiling (v = -2.2, 2.2, 4.6)
  for (const lv of [-2.2, 2.2, 4.6] as const) {
    hBlock(detail, -20.0, ceilY - 0.032, lv, 38.0, 0.044, 0.12, 0xffffff, pbr.darkCharcoalFrame)
    for (let u = -37.0; u <= -3.0; u += 4.2) {
      hBlock(detail, u, ceilY - 0.064, lv, 0.16, 0.014, 0.075, 0xffefd0, glow)
    }
  }

  // Sculptural cove-lit recessed plaster ceiling coffer over Grigliato CUOCA dining hall (9f_respire_cuoca_official_03.jpg)
  const cofU0 = 5.2
  const cofU1 = 25.8
  const cofV0 = -5.6
  const cofV1 = 3.2
  const cofUc = (cofU0 + cofU1) * 0.5
  const cofVc = (cofV0 + cofV1) * 0.5
  const cofW = cofU1 - cofU0
  const cofD = cofV1 - cofV0
  // Thin dropped architectural plaster coffer perimeter ribs (strictly disjoint corners!) + slender warm cove glow
  hBlock(main, cofUc, ceilY - 0.1, cofV0, cofW, 0.16, 0.18, 0xf4efe6, plaster)
  hBlock(main, cofUc, ceilY - 0.1, cofV1, cofW, 0.16, 0.18, 0xf4efe6, plaster)
  hBlock(main, cofU0, ceilY - 0.1, cofVc, 0.18, 0.16, cofD - 0.4, 0xf4efe6, plaster)
  hBlock(main, cofU1, ceilY - 0.1, cofVc, 0.18, 0.16, cofD - 0.4, 0xf4efe6, plaster)
  hBlock(detail, cofUc, ceilY - 0.14, cofV0 + 0.11, cofW - 0.3, 0.036, 0.036, 0xffe2a8, glow)
  hBlock(detail, cofUc, ceilY - 0.14, cofV1 - 0.11, cofW - 0.3, 0.036, 0.036, 0xffe2a8, glow)

  // C. Upward-facing architectural roof cap strictly over RESPIRE_9F_INDOOR_OUTLINE (y = 38.68, below 38.80 tower soffit)
  main.block(
    0,
    ceilY + 0.28,
    0,
    1,
    1,
    1,
    0xffffff,
    pbr.darkCharcoalFrame,
    0,
    -halfPi,
    0,
    makeUpShape(RESPIRE_9F_INDOOR_OUTLINE, [], 0),
  )

  // D. Perimeter Plenum Bulkhead sealing [38.404 .. 38.798] — closes BOTH the 38.40..38.68 fascia
  //    AND the 12 cm roof-cap-to-hotel-tower gap (38.68..38.80) with zero corner overlap!
  const bulkheadRuns: readonly [number, number, number, number][] = [
    [-41.32, -11.2, 42.32, -11.2], // North perimeter (full width over NW/NE corners)
    [-35.16, 10.32, 42.32, 10.32], // Main south perimeter
    [-41.2, -11.07, -41.2, 10.22], // West curtain wall perimeter
    [42.2, -11.07, 42.2, 10.19], // East curtain/banquet perimeter
    [-43.16, 10.34, -41.08, 10.34], // SW vestibule north step
    [-43.16, 10.47, -43.16, 20.03], // SW vestibule west wall
    [-43.28, 20.16, -34.92, 20.16], // SW vestibule south wall
    [-35.04, 10.45, -35.04, 20.03], // SW vestibule east wall
  ]
  for (const [u0, v0, u1, v1] of bulkheadRuns) {
    const [x0, z0] = hoshiPoint(u0, v0)
    const [x1, z1] = hoshiPoint(u1, v1)
    addPlenumBulkhead(main, {
      x0,
      z0,
      x1,
      z1,
      yLo: ceilY + 0.004,
      yHi: ceilY + 0.398,
      thickness: 0.24,
      color: 0xffffff,
      trimColor: 0x9b805d,
      material: pbr.darkCharcoalFrame,
      trim: true,
    })
  }

  // ==========================================================================
  // 3. Perimeter Floor-to-Ceiling Glazing & 4 Open 3.6 m Garden Doors
  // ==========================================================================

  buildPerimeterCurtainWalls(main, detail, atlas, pbr)

  // ==========================================================================
  // 4. Main Sky Lobby Features
  // ==========================================================================

  // A. 4 Signature Monumental Fluted Bronze Columns + Digital Art Frames
  buildLobbyColumns(main, detail, atlas, pbr)

  // B. Circular Crimson-Lacquer & Black Concierge / Brochure Drum (u = -37.2, v = -6.8)
  const drum = RESPIRE_9F_CONCIERGE_DRUM
  hBlock(main, drum.u, Y + 0.12, drum.v, drum.radius * 1.9, 0.18, drum.radius * 1.9, 0x222326, steel, 0, 0, 0, cyl32)
  hBlock(main, drum.u, Y + 0.39, drum.v, drum.radius * 2.02, 0.34, drum.radius * 2.02, 0xa8281c, solid, 0, 0, 0, cyl32)
  hBlock(main, drum.u, Y + 0.64, drum.v, drum.radius * 2.05, 0.14, drum.radius * 2.05, 0x1e1f22, steel, 0, 0, 0, cyl32)
  hBlock(main, drum.u, Y + 0.81, drum.v, drum.radius * 2.0, 0.18, drum.radius * 2.0, 0xa8281c, solid, 0, 0, 0, cyl32)
  hBlock(main, drum.u, Y + 0.92, drum.v, drum.radius * 1.88, 0.04, drum.radius * 1.88, 0x2e2e32, steel, 0, 0, 0, cyl32)
  // Brochure display stands on drum top
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * pi * 2 + 0.3
    hBlock(
      detail,
      drum.u + Math.cos(a) * 0.66,
      Y + 1.03,
      drum.v + Math.sin(a) * 0.66,
      0.22,
      0.18,
      0.06,
      i % 2 === 0 ? 0xf5f1e8 : 0xdccbb2,
      solid,
      a,
    )
  }

  // C. Warm Oak Front Desk (フロント) + Backlit Umeda Plum-Blossom Mural + Kumiko Lattice Frieze
  const fd = RESPIRE_9F_FRONT_DESK
  const fdUc = (fd.u0 + fd.u1) * 0.5 // -24.0
  const cBox = fd.counter
  const cW = cBox.u1 - cBox.u0

  // Dark marble toe-kick + warm under-counter glow + monolithic warm oak & limestone front desk bar (v in [6.60, 7.55])
  const deskV0 = 6.6
  const deskVc = (deskV0 + cBox.v1) * 0.5
  const deskD = cBox.v1 - deskV0
  hBlock(main, fdUc, Y + 0.12, deskVc + 0.05, cW - 0.16, 0.18, deskD - 0.14, 0xffffff, pbr.darkCharcoalFrame)
  hBlock(detail, fdUc, Y + 0.22, deskV0 + 0.06, cW - 0.3, 0.036, 0.036, 0xffd78e, glow)
  hBlock(main, fdUc, Y + 0.64, deskVc, cW, 0.82, deskD, 0xffffff, jr.architecturalWood)
  hBlock(main, fdUc, Y + 1.08, deskVc, cW + 0.08, 0.065, deskD + 0.08, 0xf8f3ea, pbr.champagneLimestone)
  // Check-in reception monitors & subtle acrylic desk partitions along the counter
  for (const tu of [-30.0, -26.5, -24.0, -21.5, -18.0] as const) {
    hBlock(detail, tu, Y + 1.24, deskVc + 0.12, 0.42, 0.26, 0.06, 0x1e2126, steel)
    hBlock(detail, tu + 1.2, Y + 1.32, deskV0 + 0.22, 0.03, 0.42, 0.44, 0xffffff, pbr.clearGlass)
  }

  // Side recessed golden-oak wall cheeks framing the Front Desk niche
  for (const ch of [fd.westCheek, fd.eastCheek]) {
    const u = (ch.u0 + ch.u1) * 0.5
    const v = (ch.v0 + ch.v1) * 0.5
    hBlock(main, u, Y + 1.85, v, ch.u1 - ch.u0, 3.6, ch.v1 - ch.v0, 0xffffff, jr.architecturalWood)
  }

  // Recessed backlit monochrome Umeda Plum-Blossom (梅) mural behind Front Desk (9f_respire_front_checkin_02.jpg!)
  atlas.addPanel('front_plum_mural', 15.6, 3.2, (ctx, pw, ph) => drawPlumBlossomMural(ctx, pw, ph, false), {
    texts: ['RESPIRE Umeda Plum Blossom Mural'],
  })
  hBlock(main, fdUc, Y + 1.82, 9.95, 16.4, 3.55, 0.12, 0xe8e4dc, pbr.travertine)
  hStamp(atlas, 'front_plum_mural', fdUc, Y + 1.92, 9.84, pi) // faces -v north into Lobby!
  // Warm top-cove wash strip illuminating the plum-blossom mural
  hBlock(detail, fdUc, Y + 3.54, 9.72, 16.0, 0.04, 0.06, 0xffe4aa, glow)

  // Full-width sculpted golden-oak naguri (名栗) relief upper wall frieze above Front Desk & Self Check-In!
  // (y = 36.68 .. 38.34, spanning u in [-34.6, -10.8] -> warm architectural hallmark of RESPIRE 9F!)
  const friezeU0 = -34.6
  const friezeU1 = -10.8
  const friezeUc = (friezeU0 + friezeU1) * 0.5
  const friezeW = friezeU1 - friezeU0
  const friezeV = 6.72
  hBlock(main, friezeUc, Y + 4.5, friezeV, friezeW, 1.62, 0.24, 0xffffff, jr.architecturalWood)
  // Staggered carved naguri golden-oak relief battens strictly above Y+3.92 (clear of Front Desk sign top 3.87!)
  for (let row = 0; row < 6; row++) {
    const ry = Y + 3.98 + row * 0.24
    const mat = row % 2 === 0 ? jr.architecturalWood : pbr.warmOak
    const tint = row % 2 === 0 ? 0xfcf6ea : 0xf4e8d4
    const segs = 10
    const segW = (friezeW - 0.16) / segs
    for (let s = 0; s < segs; s++) {
      const su = friezeU0 + 0.08 + (s + 0.5) * segW + (row % 2 === 0 ? 0 : 0.08)
      const depthOut = (s + row) % 2 === 0 ? 0.045 : 0.028
      hBlock(detail, su, ry, friezeV - 0.12 - depthOut * 0.5 - 0.004, segW - 0.04, 0.16, depthOut, tint, mat)
    }
  }
  // Warm 2700K ceiling-cove uplight ribbon grazing the carved naguri golden-oak frieze (9f_respire_lobby_wide_05.jpg)
  hBlock(main, friezeUc, Y + 5.33, friezeV - 0.12, friezeW - 0.2, 0.042, 0.05, 0xffe09c, glow)

  // Crisp illuminated FRONT DESK fascia sign centered on the oak frieze beam
  atlas.addPanel(
    'front_desk_sign',
    4.2,
    0.56,
    (ctx, pw, ph) =>
      drawOscFascia(ctx, pw, ph, {
        title: 'フロント · FRONT DESK',
        sub: 'HOTEL HANKYU RESPIRE OSAKA  9F',
        bg: '#231d18',
        fg: '#faf4e6',
        accent: '#d6ae6c',
      }),
    { texts: ['フロント', 'FRONT DESK', 'HOTEL HANKYU RESPIRE OSAKA'] },
  )
  hBlock(main, fdUc, Y + 3.55, friezeV - 0.13, 4.3, 0.64, 0.06, 0x1c1916, steel)
  hStamp(atlas, 'front_desk_sign', fdUc, Y + 3.55, friezeV - 0.195, pi)

  // Sleek dark baggage stands tucked inside frontDesk.counter collider [v in 6.21..6.55] & chrome stanchion bays
  for (const bu of [-30.6, -28.0, -25.4, -22.6, -20.0, -17.4] as const) {
    hBlock(detail, bu, Y + 0.34, 6.38, 0.56, 0.62, 0.34, 0x222225, steel)
  }
  for (const run of fd.stanchionRuns) {
    const midU = (run.u0 + run.u1) * 0.5
    const len = run.u1 - run.u0
    hBlock(detail, midU, Y + 0.84, run.v, len, 0.05, 0.03, 0x1a1a1d, solid)
    for (const pu of [run.u0, midU, run.u1] as const) {
      hBlock(detail, pu, Y + 0.06, run.v, 0.28, 0.04, 0.28, 0xffffff, pbr.brushedAluminum, 0, 0, 0, cyl16)
      hBlock(detail, pu, Y + 0.49, run.v, 0.05, 0.86, 0.05, 0xffffff, pbr.brushedAluminum, 0, 0, 0, cyl16)
    }
  }

  // D. Self-Check-In Kiosk Bank (u in [-14.6, -11.4], v in [8.6, 10.2] — 9f_respire_lobby_escalator_8f_04.jpg)
  const sc = RESPIRE_9F_SELF_CHECKIN
  const scUc = (sc.u0 + sc.u1) * 0.5
  hBlock(main, scUc, Y + 1.85, 9.96, 3.8, 3.6, 0.16, 0xd8d2c8, pbr.travertine)
  for (let i = 0; i < 3; i++) {
    const ku = sc.u0 + 0.55 + i * 1.05
    hBlock(main, ku, Y + 0.78, 9.28, 0.62, 1.5, 0.56, 0xffffff, pbr.darkCharcoalFrame)
    hBlock(detail, ku, Y + 1.18, 8.96, 0.46, 0.4, 0.04, 0x8cc2e8, glow)
  }

  // E. Recessed 12F-35F Guest Room Lift Bank (u in [-10.6, -1.2], v in [5.2, 10.2], SOLID NON-ENTERABLE!)
  //    Faithfully evokes 9f_respire_guest_lifts_01.jpg: crimson lacquer, gold-oak vertical fins,
  //    8 recessed brushed-bronze doors (4 west + 4 east), dark slate runner, tall frosted white
  //    floor-number light blades & backlit silver plum-blossom end wall!
  const gl = RESPIRE_9F_GUEST_LIFTS
  const glUc = (gl.u0 + gl.u1) * 0.5 // -5.9
  const glVc = (gl.v0 + gl.v1) * 0.5 // 7.7
  const glD = gl.v1 - gl.v0 // 5.0

  // Dark charcoal stone center runner & speckled terrazzo flank strips inside alcove floor (y = 33.050)
  hBlock(main, glUc, Y + 0.05, glVc, 1.7, 0.014, glD - 0.16, 0x34363a, solid)
  for (const s of [-1, 1] as const) {
    hBlock(main, glUc + s * 1.2, Y + 0.05, glVc, 0.68, 0.014, glD - 0.16, 0xf2ede4, pbr.champagneLimestone)
  }

  // West & East solid lift bank enclosures housing 4 recessed brushed-bronze doors each (8 doors total!)
  for (const bank of [
    { u0: gl.u0, u1: gl.alcoveU0, faceDir: 1 as const, doorU: gl.alcoveU0 - 0.08 },
    { u0: gl.alcoveU1, u1: gl.u1, faceDir: -1 as const, doorU: gl.alcoveU1 + 0.08 },
  ]) {
    const bu = (bank.u0 + bank.u1) * 0.5
    const bw = bank.u1 - bank.u0
    // Crimson lacquer structural casing + warm gold-oak vertical fin accents
    hBlock(main, bu, Y + 0.04 + RESPIRE_9F_HEIGHT * 0.5, glVc, bw, RESPIRE_9F_HEIGHT - 0.08, glD, 0x6b1e19, solid)
    // Lobby-facing (-v) warm golden-oak portal piers strictly below overhead fascia beam [Y+0.05..Y+3.50]
    hBlock(main, bu, Y + 1.78, gl.v0 - 0.04, bw - 0.08, 3.45, 0.08, 0xffffff, jr.architecturalWood)
    // 4 recessed brushed-bronze elevator doors facing into the showcase alcove
    for (let d = 0; d < 4; d++) {
      const dv = gl.v0 + 0.72 + d * 1.15
      hBlock(main, bank.doorU + bank.faceDir * 0.09, Y + 1.24, dv, 0.08, 2.38, 0.86, 0xffffff, pbr.brushedBronze)
      // Vertical gold-oak decorative timber fins between doors (9f_respire_guest_lifts_01.jpg)
      hBlock(detail, bank.doorU + bank.faceDir * 0.13, Y + 2.3, dv - 0.55, 0.09, 4.4, 0.12, 0xffffff, jr.architecturalWood)
    }
    // Tall frosted-white luminous floor-indicator light blade on each side of alcove mouth
    hBlock(detail, bank.doorU + bank.faceDir * 0.16, Y + 2.55, gl.v0 + 0.42, 0.06, 1.35, 0.18, 0xfff5e0, glow)
  }

  // Backlit silver plum-blossom end wall inside the Guest Lift showcase alcove
  atlas.addPanel('guest_plum_endwall', 2.6, 4.6, (ctx, pw, ph) => drawPlumBlossomMural(ctx, pw, ph, true), {
    texts: ['Guest Lift Plum Blossom Art'],
  })
  hBlock(main, glUc, Y + 2.68, gl.v1 - 0.14, 3.2, 5.24, 0.16, 0xe8e4dc, pbr.travertine)
  hStamp(atlas, 'guest_plum_endwall', glUc, Y + 2.55, gl.v1 - 0.27, pi)

  // Portal fascia beam & GUESTS ONLY signage across top of Guest Lift alcove + velvet-rope barrier at mouth
  atlas.addPanel(
    'guest_lifts_sign',
    4.6,
    0.72,
    (ctx, pw, ph) =>
      drawOscFascia(ctx, pw, ph, {
        title: '客室専用エレベーター  12F–24F / 24F–35F',
        sub: 'GUEST ROOM ELEVATORS · HOTEL GUESTS ONLY',
        bg: '#1c1816',
        fg: '#faf3e4',
        accent: '#c99b56',
      }),
    { texts: ['客室専用エレベーター', '12F-24F', '24F-35F', 'GUESTS ONLY'] },
  )
  hBlock(main, glUc, Y + 4.45, gl.v0 - 0.06, 9.2, 1.78, 0.18, 0xffffff, pbr.darkCharcoalFrame)
  hStamp(atlas, 'guest_lifts_sign', glUc, Y + 4.2, gl.v0 - 0.2, pi)
  // Subtle bronze stanchion barrier across the alcove mouth (visual cue reinforcing solid non-enterable bay)
  hBlock(detail, glUc, Y + 0.84, gl.v0 + 0.08, 3.1, 0.045, 0.03, 0x8f281f, solid)
  for (const su of [gl.alcoveU0 + 0.15, gl.alcoveU1 - 0.15] as const) {
    hBlock(detail, su, Y + 0.48, gl.v0 + 0.08, 0.055, 0.86, 0.055, 0xffffff, pbr.brushedBronze, 0, 0, 0, cyl16)
  }

  // F. Restroom / Smoking Alcove Backing Wall & Directory Board
  const rw = RESPIRE_9F_RESTROOM_WALL
  const rwUc = (rw.u0 + rw.u1) * 0.5
  const rwVc = (rw.v0 + rw.v1) * 0.5
  hBlock(main, rwUc, Y + 0.04 + RESPIRE_9F_HEIGHT * 0.5, rwVc, rw.u1 - rw.u0, RESPIRE_9F_HEIGHT - 0.08, rw.v1 - rw.v0, 0xffffff, jr.architecturalWood)
  atlas.addPanel(
    'restroom_sign',
    2.2,
    0.58,
    (ctx, pw, ph) =>
      drawOscFascia(ctx, pw, ph, {
        title: '化粧室・喫煙室',
        sub: 'RESTROOM · SMOKING ROOM',
        bg: '#1c1e22',
        fg: '#f6f2e8',
        accent: '#c79e60',
      }),
    { texts: ['化粧室', '喫煙室', 'RESTROOM'] },
  )
  hBlock(main, rwUc, Y + 2.8, rw.v0 - 0.05, 2.3, 0.66, 0.06, 0x1a1c20, steel)
  hStamp(atlas, 'restroom_sign', rwUc, Y + 2.8, rw.v0 - 0.115, pi)

  // Lobby 9F Floor Guide Board mounted on Guest Lift east-north pier (9f_respire_lobby_escalator_8f_04.jpg)
  atlas.addPanel('lobby_directory_board', 1.15, 1.75, drawRespireDirectory, {
    texts: ['Hotel Hankyu RESPIRE OSAKA', '9F FLOOR GUIDE', '日本庭園', 'Grigliato CUÓCA'],
  })
  hBlock(main, -2.7, Y + 1.72, gl.v0 - 0.1, 1.24, 1.84, 0.06, 0x1a1c20, steel)
  hStamp(atlas, 'lobby_directory_board', -2.7, Y + 1.72, gl.v0 - 0.165, pi)

  // SW Shuttle Lift Vestibule overhead directional fascia sign
  atlas.addPanel(
    'shuttle_lift_sign',
    3.8,
    0.6,
    (ctx, pw, ph) =>
      drawOscFascia(ctx, pw, ph, {
        title: 'ホテルエントランス行きエレベーター  1F・2F・8F',
        sub: 'HOTEL SHUTTLE ELEVATOR · LINKS UMEDA / JR OSAKA',
        bg: '#1c1d21',
        fg: '#faf5ea',
        accent: '#c79d60',
      }),
    { texts: ['ホテルエントランス行きエレベーター', '1F', '2F', '8F'] },
  )
  hBlock(main, -38.2, Y + 4.35, 10.32, 3.9, 0.68, 0.12, 0x1c1d21, steel)
  hStamp(atlas, 'shuttle_lift_sign', -38.2, Y + 4.35, 10.22, pi) // facing north into Lobby

  // G. Lobby Modular Lounge Sofas + North Window Oak Viewing Bench
  buildLobbyLoungeSofas(main, detail, pbr)
  const nwb = RESPIRE_9F_NORTH_WINDOW_BENCH
  hBlock(main, nwb.u, Y + 0.43, nwb.v, nwb.length, 0.075, nwb.depth, 0xffffff, pbr.warmOak)
  for (const lu of [-1.2, 0, 1.2] as const) {
    hBlock(main, nwb.u + lu, Y + 0.21, nwb.v, 0.08, 0.36, nwb.depth * 0.72, 0x26282c, steel)
  }

  // ==========================================================================
  // 5. Grigliato CUOCA Italian Wood-Fired Restaurant (u in [1.5, 27.5])
  // ==========================================================================

  const cs = RESPIRE_9F_CUOCA_SCREENS
  const ck = RESPIRE_9F_CUOCA_KITCHEN
  const glassMat = archGlass()

  atlas.addPanel('cuoca_logo_panel', 1.25, 2.05, drawCuocaLogoMonolith, {
    texts: ['Grigliato CUÓCA', 'グリリアート クオッカ', 'DINNER 17:30-22:00'],
  })
  atlas.addPanel('cuoca_menu_board', 0.85, 1.22, drawCuocaMenuBoard, {
    texts: ['DINNER MENU', 'Grigliato CUÓCA'],
  })
  atlas.addPanel('cuoca_wine_rack', 4.8, 3.1, drawWineRackWall, {
    texts: ['CUOCA Wine Gallery'],
  })

  // A. Iconic Curved-Corner Black-Mullion Glass Pavilion Pier (NW of CUOCA wide entrance — 9f_respire_cuoca_entrance_01.jpg)
  {
    const b = cs.nwCornerPavilion
    const uc = (b.u0 + b.u1) * 0.5
    const vc = (b.v0 + b.v1) * 0.5
    const w = b.u1 - b.u0
    const d = b.v1 - b.v0
    // Dark veined-marble plinth base [y + 0.04 .. y + 0.46]
    hBlock(main, uc, Y + 0.25, vc, w, 0.42, d, 0xffffff, pbr.darkCharcoalFrame)
    // Matte-black vertical brand monolith column carrying `Grigliato CUÓCA` logo & glowing menu board!
    // Stops cleanly at Y + 5.10 (strictly below 38.28 timber soffit & 38.34 cove glow!)
    hBlock(main, b.u0 + 0.35, Y + 0.48 + 2.31, vc, 0.56, 4.62, 1.4, 0x16171a, steel)
    hStamp(atlas, 'cuoca_logo_panel', b.u0 + 0.03, Y + 3.45, vc, -halfPi) // faces -u west into Lobby!
    hStamp(atlas, 'cuoca_menu_board', b.u0 + 0.03, Y + 1.52, vc, -halfPi)
    // Clear glazed showcase cage & dark steel mullions wrapping the north/east corner
    hBlock(main, uc + 0.25, Y + 2.78, b.v0 + 0.05, w - 0.4, 4.58, 0.036, ARCH_GLASS_COLOR, glassMat)
    hBlock(main, uc, Y + 5.16, vc, w + 0.04, 0.1, d + 0.04, 0x1b1d21, steel)
    for (const [mu, mv] of [
      [b.u0 + 0.06, b.v0 + 0.06],
      [b.u1 - 0.06, b.v0 + 0.06],
      [b.u1 - 0.06, b.v1 - 0.06],
    ] as const) {
      hBlock(main, mu, Y + 2.78, mv, 0.09, 4.6, 0.09, 0x1c1e22, steel)
    }
  }

  // B. South-West Glazed Partition & Secondary CUOCA Logo Monolith (v in [2.2, 9.9])
  {
    const b = cs.swGlassPartition
    const uc = (b.u0 + b.u1) * 0.5
    const vc = (b.v0 + b.v1) * 0.5
    const w = b.u1 - b.u0
    const d = b.v1 - b.v0
    hBlock(main, uc, Y + 0.25, vc, w, 0.42, d, 0xffffff, pbr.darkCharcoalFrame)
    hBlock(main, uc, Y + 5.16, vc, w, 0.1, d, 0x1b1d21, steel)
    hBlock(main, uc, Y + 2.78, vc, 0.04, 4.58, d - 0.12, ARCH_GLASS_COLOR, glassMat)
    // Vertical steel mullions & glowing black brand strip facing Lobby
    for (let v = b.v0 + 0.1; v <= b.v1 - 0.05; v += 1.52) {
      hBlock(main, uc, Y + 2.78, v, 0.12, 4.6, 0.09, 0x1d1f23, steel)
    }
    hBlock(main, uc, Y + 2.78, 4.1, 0.36, 4.6, 1.4, 0x16171a, steel)
    hStamp(atlas, 'cuoca_logo_panel', uc - 0.22, Y + 3.45, 4.1, -halfPi)
    // Overhead brushed-bronze entrance portal beam spanning strictly between nwCornerPavilion (-5.2) & swGlassPartition (2.2)!
    hBlock(main, 1.95, Y + 5.06, -1.5, 0.38, 0.42, 7.2, 0xffffff, pbr.brushedBronze)
    hBlock(detail, 1.95, Y + 4.82, -1.5, 0.08, 0.036, 7.0, 0xffe0a2, glow)
  }

  // Host Reception Podium inside CUOCA threshold
  {
    const hs = cs.hostStand
    const uc = (hs.u0 + hs.u1) * 0.5
    const vc = (hs.v0 + hs.v1) * 0.5
    hBlock(main, uc, Y + 0.56, vc, hs.u1 - hs.u0, 1.04, hs.v1 - hs.v0, 0xffffff, pbr.walnut)
    hBlock(detail, uc, Y + 1.1, vc, hs.u1 - hs.u0 + 0.06, 0.05, hs.v1 - hs.v0 + 0.06, 0xf8f3ea, pbr.champagneLimestone)
  }

  // C. Open Show Kitchen, Glowing Wood-Fired Grill/Oven & Curved Fluted Bronze Range Hood!
  {
    const kc = ck.counter
    const kUc = (kc.u0 + kc.u1) * 0.5 // 15.25
    const kW = kc.u1 - kc.u0 // 20.5
    const kVc = (kc.v0 + kc.v1) * 0.5 // 6.8
    const kD = kc.v1 - kc.v0 // 1.2

    // Dark stone hearth kitchen service lane floor pad strictly between counter (v1=7.4) & oven (v0=8.85)!
    hBlock(main, kUc, Y + 0.05, 8.12, kW - 1.7, 0.014, 1.36, 0x3b3835, solid)
    // Tiled travertine & honed marble open-kitchen counter strictly between west/east cheeks (u in [5.84, 24.66])!
    const innerW = kW - 1.68
    hBlock(main, kUc, Y + 0.6, kVc, innerW, 1.06, kD, 0xf8f3ea, pbr.champagneLimestone)
    hBlock(main, kUc, Y + 1.16, kVc, innerW + 0.04, 0.06, kD + 0.08, 0xffffff, pbr.darkCharcoalFrame)
    hBlock(detail, kUc, Y + 0.14, kc.v0 - 0.02, innerW - 0.3, 0.04, 0.03, 0xffc876, glow) // warm toe-kick wash

    // Side enclosure wall cheeks of show kitchen
    for (const ch of [ck.westCheek, ck.eastCheek]) {
      const cu = (ch.u0 + ch.u1) * 0.5
      const cv = (ch.v0 + ch.v1) * 0.5
      hBlock(main, cu, Y + 2.68, cv, ch.u1 - ch.u0, RESPIRE_9F_HEIGHT - 0.08, ch.v1 - ch.v0, 0xffffff, pbr.walnut)
    }

    // Centerpiece Wood-Fired Hearth Oven & Glowing Ember Firebox (u = 15.2, v = 9.50)
    const ou = ck.ovenU
    hBlock(main, ou, Y + 1.42, 9.5, ck.ovenW, 2.68, 1.3, 0xf4eee4, pbr.travertine)
    // Dark cast-iron hearth mouth frame (left/right/top/sill) cleanly framing the glowing wood-fire firebox!
    hBlock(main, ou - 1.12, Y + 1.48, 8.81, 0.22, 1.12, 0.1, 0x23201e, steel)
    hBlock(main, ou + 1.12, Y + 1.48, 8.81, 0.22, 1.12, 0.1, 0x23201e, steel)
    hBlock(main, ou, Y + 2.0, 8.81, 2.02, 0.18, 0.1, 0x23201e, steel)
    hBlock(main, ou, Y + 0.98, 8.78, 2.46, 0.14, 0.22, 0x2a2725, steel)
    // Unobstructed glowing wood-fire ember recess & bright flame bed facing north (-v) into dining room!
    hBlock(main, ou, Y + 1.48, 8.82, 1.98, 0.84, 0.04, 0xff7b28, glow)
    hBlock(detail, ou, Y + 1.18, 8.74, 1.48, 0.22, 0.14, 0xffbe56, glow)

    // Dramatic Curved Fluted Brushed-Bronze & Stone Range Hood Drum overhead (9f_respire_cuoca_official_03.jpg!)
    hBlock(main, ou, Y + 3.92, 8.2, 5.8, 2.55, 2.4, 0xffffff, pbr.brushedBronze)
    // Horizontal brass wine-bottle display rails wrapping hood facade
    for (const hy of [2.72, 3.45, 4.2, 4.95] as const) {
      hBlock(detail, ou, Y + hy, 6.96, 5.92, 0.055, 0.08, 0xfff0d4, pbr.brushedBronze)
    }
    for (let bu = ou - 2.4; bu <= ou + 2.45; bu += 0.48) {
      hBlock(detail, bu, Y + 2.94, 6.96, 0.09, 0.32, 0.09, 0x1d2b1e, steel, 0, 0, 0, cyl16)
    }
    // Warm culinary pass-bar light strip under range hood
    hBlock(detail, kUc, Y + 2.68, 7.15, kW - 1.2, 0.045, 0.08, 0xffdea0, glow)

    // Flanking Back-Kitchen Wine-Rack & Antipasto Display Screens (left & right of hearth oven)
    for (const wu of [9.0, 21.4] as const) {
      hBlock(main, wu, Y + 2.4, 9.85, 5.2, 4.6, 0.16, 0xe8dfd6, pbr.walnut)
      hStamp(atlas, 'cuoca_wine_rack', wu, Y + 2.8, 9.72, pi)
    }
  }

  // D. East Walnut & Backlit Wine-Cellar Screen dividing CUOCA from Banquet Hall (u = 27.7, v in [-2.0, 10.2])
  {
    const ew = cs.eastWineWall
    const uc = (ew.u0 + ew.u1) * 0.5
    const vc = (ew.v0 + ew.v1) * 0.5
    const d = ew.v1 - ew.v0
    hBlock(main, uc, Y + 0.04 + RESPIRE_9F_HEIGHT * 0.5, vc, ew.u1 - ew.u0, RESPIRE_9F_HEIGHT - 0.08, d, 0xffffff, pbr.walnut)
    // Two tall illuminated wine-rack gallery panels facing west (-u) into CUOCA dining room!
    hStamp(atlas, 'cuoca_wine_rack', ew.u0 - 0.04, Y + 2.55, 0.9, -halfPi)
    hStamp(atlas, 'cuoca_wine_rack', ew.u0 - 0.04, Y + 2.55, 6.4, -halfPi)
  }

  // E. 8 Walk-In Walnut Dining Tables + Suspended Wire-Globe Pendants
  for (const tbl of RESPIRE_9F_CUOCA_TABLES) {
    buildCuocaTableSet(main, detail, pbr, tbl)
  }

  // ==========================================================================
  // 6. East Banquet Room (Non-Enterable) & Walkable North Garden Foyer (ホワイエ)
  // ==========================================================================

  const bq = RESPIRE_9F_BANQUET_HALL
  const bqUc = (bq.u0 + bq.u1) * 0.5
  const bqVc = (bq.v0 + bq.v1) * 0.5
  const bqW = bq.u1 - bq.u0
  const bqD = bq.v1 - bq.v0

  // Solid walnut-clad Banquet Room volume
  hBlock(main, bqUc, Y + 0.04 + RESPIRE_9F_HEIGHT * 0.5, bqVc, bqW, RESPIRE_9F_HEIGHT - 0.08, bqD, 0xffffff, pbr.walnut)
  // Dark marble skirting along North Banquet Foyer wall (v = -1.8), split strictly outside the two double doors!
  for (const [su0, su1] of [
    [bq.u0, 30.8],
    [33.2, 37.0],
    [39.4, bq.u1],
  ] as const) {
    hBlock(main, (su0 + su1) * 0.5, Y + 0.14, bq.v0 - 0.03, su1 - su0, 0.2, 0.07, 0xffffff, pbr.darkCharcoalFrame)
  }
  // Vertical brushed-bronze architectural reveals across Banquet Foyer wall (skipping doors & central plaque!)
  for (let u = bq.u0 + 0.8; u <= bq.u1 - 0.6; u += 2.2) {
    if (bq.doubleDoorUs.some((du) => Math.abs(u - du) < 1.65) || Math.abs(u - 35.1) < 1.5) continue
    hBlock(detail, u, Y + 2.7, bq.v0 - 0.04, 0.06, 4.9, 0.05, 0xffffff, pbr.brushedBronze)
  }
  // Two grand pairs of dark walnut & bronze double Banquet doors facing north (-v) into Garden Foyer
  for (const du of bq.doubleDoorUs) {
    hBlock(main, du, Y + 1.58, bq.v0 - 0.04, 2.32, 3.04, 0.09, 0xffffff, pbr.brushedBronze)
    for (const s of [-1, 1] as const) {
      hBlock(main, du + s * 0.52, Y + 1.55, bq.v0 - 0.075, 0.98, 2.86, 0.06, 0xe8ded4, pbr.walnut)
      hBlock(detail, du + s * 0.14, Y + 1.24, bq.v0 - 0.13, 0.04, 0.72, 0.05, 0xfff0d4, pbr.brushedBronze)
    }
    // Flanking warm vertical architectural wall sconces beside each banquet entrance
    for (const s of [-1, 1] as const) {
      hBlock(detail, du + s * 1.48, Y + 2.35, bq.v0 - 0.09, 0.14, 0.56, 0.08, 0x282421, steel)
      hBlock(detail, du + s * 1.48, Y + 2.35, bq.v0 - 0.14, 0.08, 0.44, 0.04, 0xffe2a2, glow)
    }
  }
  // Illuminated `BANQUET HALL · バンケットルーム` bronze plaque centered between the two double doors
  atlas.addPanel(
    'banquet_plaque',
    2.6,
    0.6,
    (ctx, pw, ph) =>
      drawOscFascia(ctx, pw, ph, {
        title: 'BANQUET HALL · バンケットルーム',
        sub: 'PRIVATE EVENT & RECEPTION ROOM',
        bg: '#1c1815',
        fg: '#faf3e4',
        accent: '#c9a162',
      }),
    { texts: ['BANQUET HALL', 'バンケットルーム'] },
  )
  hBlock(main, 35.1, Y + 3.45, bq.v0 - 0.06, 2.72, 0.7, 0.07, 0xffffff, pbr.brushedBronze)
  hStamp(atlas, 'banquet_plaque', 35.1, Y + 3.45, bq.v0 - 0.13, pi)

  // Garden Foyer Console Table + Warm Alabaster Lamp + Foyer North Lounge Bench
  {
    const fc = RESPIRE_9F_FOYER_CONSOLE
    const uc = (fc.u0 + fc.u1) * 0.5
    const vc = (fc.v0 + fc.v1) * 0.5
    hBlock(main, uc, Y + 0.44, vc, fc.u1 - fc.u0, 0.82, fc.v1 - fc.v0, 0xffffff, pbr.walnut)
    hBlock(detail, uc, Y + 0.88, vc, fc.u1 - fc.u0 + 0.06, 0.05, fc.v1 - fc.v0 + 0.06, 0xf8f3ea, pbr.champagneLimestone)
    // Twin warm glowing foyer alabaster table lamps & centerpiece ikebana vessel
    for (const s of [-0.88, 0.88] as const) {
      hBlock(detail, uc + s, Y + 1.06, vc, 0.14, 0.28, 0.14, 0x242220, steel, 0, 0, 0, cyl16)
      hBlock(detail, uc + s, Y + 1.31, vc, 0.2, 0.22, 0.2, 0xffe4ad, glow, 0, 0, 0, cyl16)
    }
    hBlock(detail, uc, Y + 1.12, vc, 0.28, 0.42, 0.28, 0x2b2928, steel, 0, 0, 0, cyl16)
    hBlock(detail, uc, Y + 1.46, vc, 0.46, 0.34, 0.38, 0x739456, solid, 0, 0, 0, boulderGeo)

    const fb = RESPIRE_9F_FOYER_BENCH
    hBlock(main, fb.u, Y + 0.43, fb.v, fb.length, 0.075, fb.depth, 0xffffff, pbr.warmOak)
    for (const lu of [-0.95, 0.95] as const) {
      hBlock(main, fb.u + lu, Y + 0.21, fb.v, 0.08, 0.36, fb.depth * 0.72, 0x26282c, steel)
    }
  }

  // ==========================================================================
  // 7. U-Shaped Open-Air Illuminated Japanese Sky Garden (日本庭園 — OPEN SKY!)
  // ==========================================================================

  // A. White River-Pebble Border Strips (玉砂利) hugging glass facade base between open doors (y = 33.050)
  for (const strip of RESPIRE_9F_PEBBLE_STRIPS) {
    const uc = (strip.u0 + strip.u1) * 0.5
    const vc = (strip.v0 + strip.v1) * 0.5
    const w = strip.u1 - strip.u0
    const d = strip.v1 - strip.v0
    hBlock(main, uc, Y + 0.05, vc, w, 0.022, d, 0xe8e5de, pbr.champagneLimestone)
    // Subtle dark aluminum gravel edging trim sitting strictly outside pebble edge (0 overlap!)
    if (w > d) {
      hBlock(detail, uc, Y + 0.068, strip.v0 - 0.03, w, 0.032, 0.036, 0x35373c, steel)
    } else {
      const edgeU = strip.u0 < 0 ? strip.u0 - 0.03 : strip.u1 + 0.03
      hBlock(detail, edgeU, Y + 0.068, vc, 0.036, 0.032, d, 0x35373c, steel)
    }
  }

  // B. 14 Raised Boulder-Curbed Moss, Evergreen & Backlit Winter Maple Planting Beds
  for (const bed of RESPIRE_9F_GARDEN_BEDS) {
    buildGardenBed(main, detail, skyline, pbr, flora, bed)
  }

  // C. 4 Outdoor Stone & Timber Viewing Benches (West Plaza & East Courtyard)
  for (const bench of RESPIRE_9F_GARDEN_BENCHES) {
    buildGardenBench(main, pbr, bench)
  }

  // D. 22 Warm 2700K Japanese Trapezoidal Bronze & Frosted-Glass Path Lanterns (行灯, 9f_respire_garden_walk_02.jpg)
  //    Added to skyline batch so the illuminated rooftop garden glows gently across Umeda at twilight!
  for (const lan of RESPIRE_9F_GARDEN_LANTERNS) {
    const sc = lan.scale ?? 1.0
    // Dark bronze base plinth [Y + 0.06 .. Y + 0.14] (strictly disjoint from 33.04 curbs!)
    hBlock(skyline, lan.u, Y + 0.1, lan.v, 0.3 * sc, 0.08, 0.3 * sc, 0x222327, steel, pi / 4)
    // Glowing 2700K tapered frosted-ivory lantern firebox
    hBlock(skyline, lan.u, Y + 0.3, lan.v, 0.25 * sc, 0.32 * sc, 0.25 * sc, 0xffd98a, glow, pi / 4, 0, 0, trapGeo)
    // Dark bronze cap lid
    hBlock(skyline, lan.u, Y + 0.48, lan.v, 0.2 * sc, 0.045, 0.2 * sc, 0x222327, steel, pi / 4)
  }

  // E. Outer Perimeter Dark-Bronze Horizontal Timber-Slat Privacy Fence (height = 2.35 m) + Warm Wash Light
  buildGardenPrivacyFence(skyline, pbr)

  // ==========================================================================
  // 8. Finalize Batches, Flush Single Packed Atlas & Attach Visibility Guard
  // ==========================================================================

  atlas.flush(mainGroup, 110)
  main.finish(125)
  detail.finish(72)
  skyline.finish(260)

  return oscFloorVisibility({
    floorY: Y,
    x0: 82,
    x1: 206,
    z0: -240,
    z1: -170,
    pad: 80,
    dy: 6.8,
    detailPad: 52,
    detailDy: 4.8,
    atriumPad: 190,
    atriumMinY: 12,
  }).attach(mainGroup, detailGroup, atriumEdgeGroup)
}
