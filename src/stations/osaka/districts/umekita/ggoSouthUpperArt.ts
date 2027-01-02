import * as T from 'three'
import { Batch, glow, label, random, steel } from '../../../../core/art.ts'
import { visibleNear } from '../../../../core/runtime/textureStream.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { umedaHangingSign, type Ink } from '../../signage/index.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import {
  drawOscFascia,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
  type OscRetailPbrPalette,
} from '../oscSharedArt.ts'
import { courts, parkTower, southSite } from './ggoLayout.ts'
import { greeneryKit } from './parkFlora.ts'
import {
  GGO_GATE_3F_INDOOR_OUTLINE,
  GGO_GATE_3F_OUTLINE,
  GGO_GATE_3F_POOL_FRAME,
  GGO_GATE_LIFT_ANCHOR,
  GGO_PARK_1F_WALDORF_BOUNDS,
  GGO_PARK_2F_LOBBY_BOUNDS,
  GGO_PARK_2F_TUNNEL_BOUNDS,
  GGO_PARK_3F_OUTLINE,
  GGO_PARK_LIFT_ANCHOR,
  GGO_SOUTH_1F_Y,
  GGO_SOUTH_2F_Y,
  GGO_SOUTH_3F_BRIDGE_SHELL,
  GGO_SOUTH_3F_Y,
  GGO_SOUTH_ESCALATORS,
  GGO_SOUTH_UPPER_SHOPS,
  type GgoFaceDir,
  type GgoSouthShopSpec,
} from './ggoSouthUpperLayout.ts'

// ============================================================================
// Phase 3 — Grand Green Osaka South Upper & Park Tower 4K Twilight Art
//   (2026-12-15 18:18 JST)
//
// 4K Rendering, Shader, VRAM & Coplanar Guardrails:
//   - ZERO new WebGL shader programs: strictly reuses oscRetailPbr(),
//     OscSignAtlas (3 packed FrontSide atlases <= 2048x1600), greeneryKit(),
//     umedaHangingSign(), and core/art.ts (solid, steel, glow). NEVER imports
//     core/art.ts glass (DoubleSide) — uses pbr.clearGlass / pbr.frostedGlass.
//   - ZERO DoubleSide architectural meshes (FrontSide only).
//   - NEVER double-darkens PBR (matteWhiteCeiling x targetHex for ceilings;
//     walnut x >= 0xb89e84; no white text on bright white lit canvas).
//   - NEVER uses blinding full-window glow on shopfronts: recessed warm PBR
//     interiors + thin 0.045 m cove strips + compact sconce/lantern accents.
//   - ZERO coplanar faces: floor overlays at y + 0.020, disjoint inlays at
//     [y + 0.024, y + 0.030], all structures start at y + 0.034, signs proud
//     >= 0.028 m, 2F soffits at y <= 11.42 (0.41 m below grandGreen.ts 11.83).
//   - 3F ceilings strictly SOLID over ggoLift & ggoParkTowerLift (0 sky hole);
//     ZERO roof/ceiling over S1 Ren open-sky north terrace & infinity pool!
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const fineCylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 32)
const sphereGeo = new T.SphereGeometry(0.5, 18, 14)

function rectRing(u0: number, u1: number, v0: number, v1: number): Point[] {
  return [
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ]
}

function makeUpShape(
  ring: readonly Point[],
  holes: readonly (readonly Point[])[] = [],
  tileMeters = 3.0,
): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([u, v]) => new T.Vector2(u, -v)))
  for (const h of holes) shape.holes.push(new T.Path(h.map(([u, v]) => new T.Vector2(u, -v))))
  const geo = new T.ShapeGeometry(shape)
  if (tileMeters > 0) {
    const uv = geo.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
    }
    uv.needsUpdate = true
  }
  return geo
}

function makeDownShape(ring: readonly Point[], holes: readonly (readonly Point[])[] = []): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([u, v]) => new T.Vector2(u, v)))
  for (const h of holes) shape.holes.push(new T.Path(h.map(([u, v]) => new T.Vector2(u, v))))
  return new T.ShapeGeometry(shape)
}

const GATE_LIFT_HOLE = rectRing(
  GGO_GATE_LIFT_ANCHOR.u - 1.36,
  GGO_GATE_LIFT_ANCHOR.u + 1.36,
  GGO_GATE_LIFT_ANCHOR.v - 1.36,
  GGO_GATE_LIFT_ANCHOR.v + 1.36,
)
const PARK_LIFT_HOLE = rectRing(
  GGO_PARK_LIFT_ANCHOR.u - 1.36,
  GGO_PARK_LIFT_ANCHOR.u + 1.36,
  GGO_PARK_LIFT_ANCHOR.v - 1.36,
  GGO_PARK_LIFT_ANCHOR.v + 1.36,
)
const GATE_ESC_2TO3_HOLE = rectRing(
  GGO_SOUTH_ESCALATORS[0].well.u0 - 0.04,
  GGO_SOUTH_ESCALATORS[0].well.u1 + 0.04,
  GGO_SOUTH_ESCALATORS[0].well.v0 - 0.04,
  GGO_SOUTH_ESCALATORS[0].well.v1 + 0.04,
)
const PARK_ESC_1TO2_HOLE = rectRing(
  GGO_SOUTH_ESCALATORS[1].well.u0 - 0.04,
  GGO_SOUTH_ESCALATORS[1].well.u1 + 0.04,
  GGO_SOUTH_ESCALATORS[1].well.v0 - 0.04,
  GGO_SOUTH_ESCALATORS[1].well.v1 + 0.04,
)
const PARK_ESC_2TO3_HOLE = rectRing(
  GGO_SOUTH_ESCALATORS[2].well.u0 - 0.04,
  GGO_SOUTH_ESCALATORS[2].well.u1 + 0.04,
  GGO_SOUTH_ESCALATORS[2].well.v0 - 0.04,
  GGO_SOUTH_ESCALATORS[2].well.v1 + 0.04,
)

/** Strictly FrontSide frameless clear-glass balustrade (0 DoubleSide, 0 coplanar). */
function addFramelessGlassRail(
  b: Batch,
  pbr: OscRetailPbrPalette,
  u0: number,
  y: number,
  v0: number,
  u1: number,
  v1: number,
  height = 1.15,
  shoeTint = 0xe4e2de,
) {
  const len = Math.hypot(u1 - u0, v1 - v0)
  if (len < 0.06) return
  const yaw = Math.atan2(v0 - v1, u1 - u0)
  const cu = (u0 + u1) * 0.5
  const cv = (v0 + v1) * 0.5
  b.block(cu, y + 0.08, cv, len, 0.092, 0.092, shoeTint, pbr.darkCharcoalFrame, yaw)
  const glassH = height - 0.176
  b.block(cu, y + 0.13 + glassH * 0.5, cv, len - 0.02, glassH, 0.036, 0xffffff, pbr.clearGlass, yaw)
  b.block(cu, y + height - 0.022, cv, len + 0.02, 0.04, 0.056, 0xd8dce0, pbr.brushedAluminum, yaw)
  const count = Math.max(2, Math.ceil(len / 2.3))
  for (let i = 0; i <= count; i++) {
    const t = i / count
    b.block(
      u0 + (u1 - u0) * t,
      y + 0.13 + glassH * 0.5,
      v0 + (v1 - v0) * t,
      0.032,
      glassH - 0.01,
      0.052,
      0xc2c7cc,
      steel,
      yaw,
    )
  }
}

function faceParams(f: GgoFaceDir): { rot: number; nu: number; nv: number } {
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

// ----------------------------------------------------------------------------
// 1. Packed Signage Atlases (STRICTLY 3 Sheets <= 2048 x 1600, FrontSide)
// ----------------------------------------------------------------------------

function drawLotusCrest(c: Ink, cx: number, cy: number, r: number, strokeCol: string, glowRgba: string) {
  const rg = c.createRadialGradient(cx, cy, r * 0.15, cx, cy, r * 1.42)
  rg.addColorStop(0, glowRgba)
  rg.addColorStop(0.55, 'rgba(255, 232, 186, 0.24)')
  rg.addColorStop(1, 'rgba(35, 30, 25, 0)')
  c.fillStyle = rg
  c.beginPath()
  c.arc(cx, cy, r * 1.42, 0, pi * 2)
  c.fill()

  c.strokeStyle = strokeCol
  c.lineWidth = Math.max(4, r * 0.115)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (let i = 0; i < 5; i++) {
    const a = -halfPi + (i * pi * 2) / 5
    const px = cx + Math.cos(a) * r * 0.88
    const py = cy + Math.sin(a) * r * 0.88
    const aL = a - 0.52
    const aR = a + 0.52
    c.beginPath()
    c.moveTo(cx + Math.cos(aL) * r * 0.62, cy + Math.sin(aL) * r * 0.62)
    c.quadraticCurveTo(px + Math.cos(a - 0.2) * r * 0.18, py + Math.sin(a - 0.2) * r * 0.18, px, py)
    c.quadraticCurveTo(
      px + Math.cos(a + 0.2) * r * 0.18,
      py + Math.sin(a + 0.2) * r * 0.18,
      cx + Math.cos(aR) * r * 0.62,
      cy + Math.sin(aR) * r * 0.62,
    )
    c.stroke()
  }
  label(c, '蓮', cx, cy + r * 0.04, r * 0.96, strokeCol, 720, 'center', r * 1.15)
}

function drawWaldorfCrest(c: Ink, w: number, h: number) {
  c.fillStyle = '#1b1714'
  c.fillRect(0, 0, w, h)
  // Concentric Art Deco gold border lines
  c.strokeStyle = '#c8a368'
  c.lineWidth = Math.max(2, h * 0.018)
  c.strokeRect(w * 0.025, h * 0.08, w * 0.95, h * 0.84)
  c.strokeStyle = 'rgba(200, 163, 104, 0.45)'
  c.lineWidth = Math.max(1.5, h * 0.01)
  c.strokeRect(w * 0.04, h * 0.14, w * 0.92, h * 0.72)
  label(c, 'W A L D O R F   A S T O R I A', w * 0.5, h * 0.44, h * 0.26, '#f4e3c0', 620, 'center', w * 0.84)
  label(c, 'O S A K A', w * 0.5, h * 0.74, h * 0.18, '#d4b178', 540, 'center', w * 0.52)
}

function drawFamimaFascia(c: Ink, w: number, h: number) {
  c.fillStyle = '#241f1b'
  c.fillRect(0, 0, w, h)
  const stripeH = Math.max(4, h * 0.1)
  c.fillStyle = '#00a040'
  c.fillRect(0, 0, w, stripeH)
  c.fillStyle = '#009fe8'
  c.fillRect(0, h - stripeH, w, stripeH)
  label(c, 'ファミマ!!', w * 0.36, h * 0.48, h * 0.42, '#f8f6f0', 800, 'center', w * 0.54)
  label(c, 'Famima!!', w * 0.76, h * 0.48, h * 0.3, '#d7ebd8', 680, 'center', w * 0.36)
}

function drawRuthsChrisFascia(c: Ink, w: number, h: number) {
  c.fillStyle = '#181615'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#c9331c'
  c.fillRect(0, h - Math.max(3, h * 0.06), w, Math.max(3, h * 0.06))
  // Iconic white RUTH'S + crimson CHRIS + white STEAK HOUSE (3f_parktower_grandtables_ruthschris_01.jpg!)
  const fs = h * 0.46
  label(c, "RUTH'S", w * 0.18, h * 0.52, fs, '#ffffff', 820, 'center', w * 0.28)
  label(c, 'CHRIS', w * 0.43, h * 0.52, fs, '#ef3f24', 840, 'center', w * 0.24)
  label(c, 'STEAK HOUSE', w * 0.76, h * 0.52, fs, '#ffffff', 780, 'center', w * 0.42)
}

function drawWabiSumieScreen(c: Ink, w: number, h: number) {
  // Subtle warm muted washi parchment with sumi-e ink clouds (3f_parktower_grandtables_wabi_02.jpg)
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#a89b86')
  grad.addColorStop(0.5, '#bfb29c')
  grad.addColorStop(1, '#9f917c')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#1d1c1a'
  const blobs: readonly [number, number, number, number][] = [
    [0.24, 0.44, 0.075, 0.14],
    [0.31, 0.38, 0.055, 0.1],
    [0.36, 0.48, 0.045, 0.09],
    [0.54, 0.36, 0.032, 0.06],
    [0.74, 0.62, 0.062, 0.13],
    [0.82, 0.55, 0.042, 0.08],
  ]
  for (const [bx, by, rx, ry] of blobs) {
    c.beginPath()
    c.ellipse(w * bx, h * by, w * rx, h * ry, 0.25, 0, pi * 2)
    c.fill()
  }
}

function buildAtlases() {
  // Atlas 1: Park Tower 1F + 2F (Waldorf Astoria, 1F retail, 2F Office Lobby A/B/C, Famima!!, Savoir, Tully's)
  const parkLower = new OscSignAtlas({
    name: 'GGO Park Tower 1F-2F Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    lit: true,
    theme: 'grandGreen',
  })
  parkLower
    .addPanel('waldorf_crest', 6.4, 1.05, drawWaldorfCrest, {
      texts: ['WALDORF ASTORIA', 'OSAKA'],
    })
    .addPanel(
      'waldorf_hotel_only',
      5.2,
      0.86,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'ホテル専用 · Hotel Guests Only',
          sub: '29F RECEPTION & GUEST ROOMS',
          bg: '#1c1815',
          fg: '#f3e1be',
          subColor: '#cbb082',
          accent: '#c9a367',
        }),
      { texts: ['ホテル専用', 'Hotel Guests Only', '29F RECEPTION'] },
    )
    .addPanel(
      'waldorf_concierge',
      2.6,
      0.56,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'WALDORF ASTORIA OSAKA',
          sub: 'ARRIVAL FOYER · CONCIERGE',
          bg: '#201b17',
          fg: '#f1dfb8',
          accent: '#c9a367',
        }),
      { texts: ['WALDORF ASTORIA OSAKA', 'ARRIVAL FOYER'] },
    )
    .addPanel(
      'p2_lobby_title',
      5.8,
      0.84,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'パークタワーオフィスロビー',
          sub: 'PARK TOWER OFFICE LOBBY · 2F',
          bg: '#202226',
          fg: '#f3efe6',
          subColor: '#d0c2a7',
          accent: '#b89b72',
        }),
      { texts: ['パークタワーオフィスロビー', 'PARK TOWER OFFICE LOBBY'] },
    )
    .addPanel(
      'p2_tullys_primefive',
      4.8,
      0.72,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: "TULLY'S COFFEE PRIME FIVE",
          sub: 'タリーズコーヒー プライムファイブ · PARK VIEW',
          bg: '#2c221b',
          fg: '#f7eee0',
          subColor: '#d4bd9c',
          accent: '#c87e42',
        }),
      { texts: ["TULLY'S COFFEE PRIME FIVE", 'タリーズコーヒー プライムファイブ'] },
    )

  for (const bank of ['A', 'B', 'C'] as const) {
    parkLower.addPanel(
      `p2_bank_${bank}`,
      4.4,
      0.86,
      (c, w, h) => {
        c.fillStyle = '#1e2024'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#b99663'
        c.fillRect(0, 0, w, Math.max(3, h * 0.07))
        c.fillStyle = '#2d3138'
        c.fillRect(w * 0.04, h * 0.16, w * 0.18, h * 0.68)
        label(c, bank, w * 0.13, h * 0.54, h * 0.54, '#fff4dc', 800, 'center')
        label(c, `オフィス専用 · Bank ${bank}`, w * 0.27, h * 0.42, h * 0.28, '#f4efe6', 720, 'left', w * 0.68)
        label(c, 'Office Tenants Only · Security Gate', w * 0.27, h * 0.74, h * 0.18, '#cbb896', 540, 'left', w * 0.68)
      },
      { texts: [`Bank ${bank}`, 'オフィス専用', 'Office Tenants Only'] },
    )
  }

  for (const shop of GGO_SOUTH_UPPER_SHOPS) {
    if (shop.y === 12) continue
    const span = shop.front === '+u' || shop.front === '-u' ? shop.v1 - shop.v0 : shop.u1 - shop.u0
    const fw = Math.min(7.2, Math.max(3.2, span - 0.6))
    if (shop.id === 'p2_o1_famima') {
      parkLower.addPanel(shop.id, fw, 0.84, drawFamimaFascia, { texts: [shop.name, shop.sub] })
    } else {
      parkLower.addPanel(
        shop.id,
        fw,
        0.84,
        (c, w, h) =>
          drawOscFascia(c, w, h, {
            title: shop.code ? `${shop.code}  ${shop.name}` : shop.name,
            sub: shop.sub,
            bg: shop.fasciaBg,
            fg: shop.fasciaFg,
            accent: shop.accent,
          }),
        { texts: [shop.name, shop.sub] },
      )
    }
  }

  // Atlas 2: Gate Tower 3F — S1 Umekita Onsen Ren Wellbeing Park & Twilight Infinity Pool
  const onsenRen = new OscSignAtlas({
    name: 'GGO South 3F Onsen Ren Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    lit: true,
    theme: 'grandGreen',
  })
  onsenRen
    .addPanel(
      'ren_lotus_portal',
      3.4,
      2.6,
      (c, w, h) => {
        c.fillStyle = '#241f1b'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = 'rgba(214, 184, 134, 0.55)'
        c.lineWidth = Math.max(3, w * 0.01)
        c.strokeRect(w * 0.04, h * 0.04, w * 0.92, h * 0.92)
        drawLotusCrest(c, w * 0.5, h * 0.39, Math.min(w, h) * 0.27, '#f7ecd6', 'rgba(255, 240, 206, 0.65)')
        label(c, 'うめきた温泉', w * 0.5, h * 0.74, h * 0.095, '#e8cfa0', 680, 'center', w * 0.84)
        label(c, 'UMEKITA ONSEN REN', w * 0.5, h * 0.85, h * 0.068, '#f6efe2', 640, 'center', w * 0.86)
        label(c, 'Wellbeing Park', w * 0.5, h * 0.92, h * 0.052, '#cbb694', 520, 'center', w * 0.7)
      },
      { texts: ['蓮', 'うめきた温泉', 'UMEKITA ONSEN REN', 'Wellbeing Park'] },
    )
    .addPanel(
      'ren_exterior_crest',
      8.4,
      1.35,
      (c, w, h) => {
        c.fillStyle = '#1b1816'
        c.fillRect(0, 0, w, h)
        drawLotusCrest(c, w * 0.14, h * 0.5, h * 0.34, '#ffffff', 'rgba(255, 252, 242, 0.75)')
        label(c, 'うめきた温泉 蓮', w * 0.58, h * 0.44, h * 0.44, '#ffffff', 720, 'center', w * 0.72)
        label(c, 'UMEKITA ONSEN REN · Wellbeing Park', w * 0.58, h * 0.8, h * 0.2, '#e2d7c2', 560, 'center', w * 0.74)
      },
      { texts: ['うめきた温泉 蓮', 'UMEKITA ONSEN REN'] },
    )
    .addPanel(
      'ren_reception_sign',
      4.4,
      0.78,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'RECEPTION · 総合受付',
          sub: 'うめきた温泉 蓮 Wellbeing Park · 3F',
          bg: '#231f1b',
          fg: '#f8efe0',
          subColor: '#d5be97',
          accent: '#c8a66e',
        }),
      { texts: ['RECEPTION', '総合受付', 'うめきた温泉 蓮'] },
    )
    .addPanel(
      'ren_gates_notice',
      3.8,
      0.66,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'ご入館ゲート · Spa Entry Gates',
          sub: 'ご入館者専用 · Ticket or Member Band Required',
          bg: '#1f2326',
          fg: '#f2eee6',
          subColor: '#c9b798',
          accent: '#8cb8a0',
        }),
      { texts: ['ご入館ゲート', 'Spa Entry Gates'] },
    )
    .addPanel(
      'ren_pool_notice',
      1.15,
      0.28,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: '温水インフィニティプール',
          sub: 'Spa Guests Only',
          bg: '#1a232e',
          fg: '#eef6fc',
          subColor: '#9ed2f2',
          accent: '#4aa8e0',
        }),
      { texts: ['温水インフィニティプール', 'Spa Guests Only'] },
    )
    .addPanel(
      'ren_directory',
      2.2,
      1.55,
      (c, w, h) => {
        c.fillStyle = '#202226'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#c8a66e'
        c.fillRect(0, 0, w, Math.max(4, h * 0.04))
        label(c, 'S1 うめきた温泉 蓮', w * 0.5, h * 0.16, h * 0.11, '#f7eedc', 740, 'center', w * 0.9)
        label(c, 'FLOOR GUIDE', w * 0.5, h * 0.28, h * 0.072, '#c8b28e', 600, 'center', w * 0.8)
        const lines: readonly [string, string][] = [
          ['3F', '総合受付 · インフィニティプール · 25m室内プール'],
          ['4F', '天然温泉大浴場 · 岩盤浴 · 御食事処 ライブ割烹'],
        ]
        for (const [i, [fl, tx]] of lines.entries()) {
          const ly = h * (0.48 + i * 0.24)
          c.fillStyle = '#363a40'
          c.fillRect(w * 0.06, ly - h * 0.08, w * 0.88, 2)
          label(c, fl, w * 0.1, ly + h * 0.03, h * 0.11, '#f0ce8c', 760, 'left')
          label(c, tx, w * 0.26, ly + h * 0.03, h * 0.072, '#ece7dd', 560, 'left', w * 0.68)
        }
      },
      { texts: ['S1 うめきた温泉 蓮', 'FLOOR GUIDE', 'インフィニティプール'] },
    )

  // Atlas 3: Park Tower 3F — UMEKITA GRANDTABLES (S2-S7), Exterior Ruth's Chris, Nursery & Wabi Screen
  const grandtables = new OscSignAtlas({
    name: 'GGO South 3F Grandtables Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    lit: true,
    theme: 'grandGreen',
  })
  grandtables
    .addPanel(
      'gt_header',
      6.4,
      0.9,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'UMEKITA GRANDTABLES',
          sub: 'うめきたグランドテーブルズ · PARK TOWER 3F FINE DINING',
          bg: '#1c1a18',
          fg: '#f6ecd9',
          subColor: '#ccb48a',
          accent: '#c8a060',
        }),
      { texts: ['UMEKITA GRANDTABLES', 'うめきたグランドテーブルズ'] },
    )
    .addPanel('p3_s4_ruthschris_ext', 11.4, 1.38, drawRuthsChrisFascia, {
      texts: ["RUTH'S CHRIS STEAK HOUSE"],
    })
    .addPanel('wabi_ink_screen', 4.6, 2.2, drawWabiSumieScreen, {
      texts: ['和牛茶懐石 わ美'],
    })

  for (const shop of GGO_SOUTH_UPPER_SHOPS) {
    if (shop.y !== 12) continue
    const span = shop.front === '+u' || shop.front === '-u' ? shop.v1 - shop.v0 : shop.u1 - shop.u0
    const fw = shop.id === 'p3_s4_ruthschris' ? 9.2 : Math.min(7.4, Math.max(3.8, span - 0.8))
    if (shop.id === 'p3_s4_ruthschris') {
      grandtables.addPanel(shop.id, fw, 0.96, drawRuthsChrisFascia, {
        texts: ["RUTH'S CHRIS STEAK HOUSE"],
      })
    } else {
      grandtables.addPanel(
        shop.id,
        fw,
        0.86,
        (c, w, h) =>
          drawOscFascia(c, w, h, {
            title: shop.code ? `${shop.code}  ${shop.name}` : shop.name,
            sub: shop.sub,
            bg: shop.fasciaBg,
            fg: shop.fasciaFg,
            accent: shop.accent,
          }),
        { texts: [shop.name, shop.sub] },
      )
    }
  }

  return { parkLower, onsenRen, grandtables }
}

// ----------------------------------------------------------------------------
// 2. Shared Recessed Boutique / Restaurant Storefront Builder
//    (Recessed warm PBR interiors + thin 0.045 m cove — ZERO full-window glow!)
// ----------------------------------------------------------------------------

function buildStorefront(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  shop: GgoSouthShopSpec,
) {
  const Y = shop.y
  const base = Y + 0.034
  const H = shop.height - 0.06
  const inset = 0.04
  const u0 = shop.u0 + inset
  const u1 = shop.u1 - inset
  const v0 = shop.v0 + inset
  const v1 = shop.v1 - inset
  const cu = (u0 + u1) * 0.5
  const cv = (v0 + v1) * 0.5
  const du = u1 - u0
  const dv = v1 - v0

  const renderFace = (face: GgoFaceDir, primary: boolean) => {
    const { rot, nu, nv } = faceParams(face)
    const isU = face === '+u' || face === '-u'
    const width = isU ? dv : du
    const depth = isU ? du : dv
    const fu = cu + nu * (du * 0.5)
    const fv = cv + nv * (dv * 0.5)

    // Helper in face-local coords: t along facade [-w/2, +w/2], d outward from facade face (negative = inside)
    const at = (t: number, d: number): Point => (isU ? [fu + nu * d, fv - nu * t] : [fu + nv * t, fv + nv * d])

    // 1. Non-Public Nursery (closed matte warm-grey wall + high frosted transoms)
    if (shop.style === 'nursery') {
      const [bx, bz] = at(0, -0.14)
      main.block(bx, base + 1.32, bz, width, 2.64, 0.24, 0xa8a49c, pbr.matteWhiteCeiling, rot)
      const [ux, uz] = at(0, -0.14)
      main.block(ux, base + H - 0.48, uz, width, 0.96, 0.24, 0x9b9890, pbr.matteWhiteCeiling, rot)
      // High frosted transom ribbon [base + 2.68, base + H - 0.98]
      const glassH = Math.max(0.8, H - 3.68)
      const [gx, gz] = at(0, -0.08)
      main.block(gx, base + 2.68 + glassH * 0.5, gz, width - 0.4, glassH, 0.06, 0xffffff, pbr.frostedGlass, rot)
      const mullions = Math.max(3, Math.floor(width / 2.2))
      for (let i = 0; i <= mullions; i++) {
        const t = -width * 0.5 + (i * width) / mullions
        const [mx, mz] = at(t, -0.05)
        detail.block(mx, base + 2.68 + glassH * 0.5, mz, 0.06, glassH, 0.1, 0xffffff, pbr.darkCharcoalFrame, rot)
      }
      if (primary) {
        // Closed warm oak entry door + plaque (bottom lifted 8 mm -> 0 Y- coplanar with lower wall)
        const [dx, dz] = at(0, -0.01)
        detail.block(dx, base + 1.158, dz, 1.5, 2.3, 0.05, 0xd8c2a4, pbr.warmOak, rot)
        const [sx, sz] = at(0, 0.032)
        atlas.stamp(shop.id, sx, base + 2.55, sz, rot, { w: 4.2, h: 0.72 })
      }
      return
    }

    // 2. Recessed Warm PBR Interior Shell (0.85 m recess behind clear glazing)
    const recessD = Math.min(1.1, depth * 0.35)
    const wallTint =
      shop.style === 'ruthsChris'
        ? 0x9b563e
        : shop.style === 'brianza'
          ? 0xc27756
          : shop.style === 'wabi' || shop.style === 'unafuji'
            ? 0x5c534a
            : shop.style === 'famima'
              ? 0xe8e2d6
              : 0xdccfb9
    const wallMat =
      shop.style === 'ruthsChris' || shop.style === 'brianza'
        ? pbr.travertine
        : shop.style === 'wabi'
          ? pbr.matteWhiteCeiling
          : pbr.warmOak
    const [ix, iz] = at(0, -recessD)
    main.block(ix, base + (H - 1.15) * 0.5, iz, width - 0.32, H - 1.15, 0.18, wallTint, wallMat, rot)
    // Recessed soffit + thin 0.045 m warm LED cove strip (NO blinding window glow!)
    const [cx, cz] = at(0, -recessD * 0.45)
    detail.block(cx, base + H - 1.18, cz, width - 0.4, 0.045, 0.09, 0xffd896, glow, rot)

    // 3. Upper Fascia Header Band + Proud Atlas Nameplate (matteWhiteCeiling x targetHex -> NEVER double-darkened!)
    const fasciaH = 1.08
    const fasciaMidY = base + H - fasciaH * 0.5
    const [hx, hz] = at(0, -0.14)
    const fasciaTint =
      shop.style === 'ruthsChris' || shop.style === 'wabi' || shop.style === 'unafuji'
        ? 0x3c3631
        : shop.style === 'brianza'
          ? 0x6b4133
          : shop.style === 'famima'
            ? 0x433b35
            : 0x49423c
    main.block(hx, fasciaMidY, hz, width, fasciaH, 0.28, fasciaTint, pbr.matteWhiteCeiling, rot)
    if (primary) {
      const m = atlas.getPanel(shop.id)
      const [sx, sz] = at(0, 0.032)
      atlas.stamp(shop.id, sx, fasciaMidY, sz, rot, { w: Math.min(width - 0.5, m.worldW), h: m.worldH })
    }

    // 4. Signature Architectural Storefront Finishes by Tenant Style
    const portalH = H - fasciaH - 0.04
    const doorW = Math.min(2.8, width * 0.32)

    if (shop.style === 'ruthsChris') {
      // Hero Ruth's Chris (3f_parktower_grandtables_ruthschris_01.jpg!):
      // Reddish-brown textured brick piers flanking wide warm walnut hostess vestibule + mahogany stand!
      const pierW = (width - 4.4) * 0.5
      for (const dir of [-1, 1]) {
        const [px, pz] = at(dir * (2.2 + pierW * 0.5), -0.22)
        main.block(px, base + portalH * 0.5, pz, pierW - 0.08, portalH, 0.44, 0x8d4c37, pbr.travertine, rot)
        // Warm brass wall sconce lanterns flanking the entry
        const [lx, lz] = at(dir * 2.55, 0.03)
        detail.block(lx, base + 2.35, lz, 0.18, 0.36, 0.14, 0xffe0a3, glow, rot)
        detail.block(lx, base + 2.56, lz, 0.22, 0.05, 0.18, 0xc8a164, pbr.brushedBronze, rot)
      }
      // Mahogany hostess podium inside the recessed warm entry
      const [mx, mz] = at(0, -0.58)
      main.block(mx, base + 0.58, mz, 2.2, 1.16, 0.72, 0xc49c7c, pbr.walnut, rot)
      detail.block(mx, base + 1.18, mz, 2.28, 0.05, 0.78, 0xe8e0d6, pbr.darkCharcoalFrame, rot)
      // Warm soffit header over the entry bay
      const [tx, tz] = at(0, -0.42)
      main.block(tx, base + portalH - 0.14, tz, 4.4, 0.22, 0.84, 0xd8bc98, pbr.warmOak, rot)
    } else if (shop.style === 'unafuji' || shop.style === 'sawamura' || shop.style === 'endo') {
      // Authentic Japanese Koushi Timber Lattice + Noren Curtain + Stone/Paper Lantern!
      const isHinoki = shop.style === 'sawamura'
      const slatTint = isHinoki ? 0xf2dfc0 : shop.style === 'endo' ? 0xcfae86 : 0xc69e74
      const slatMat = isHinoki ? pbr.warmOak : pbr.warmOak
      const sideW = (width - doorW) * 0.5
      for (const dir of [-1, 1]) {
        const startT = dir * (doorW * 0.5 + 0.15)
        const count = Math.max(3, Math.floor((sideW - 0.2) / 0.22))
        for (let i = 0; i < count; i++) {
          const t = startT + dir * (i * ((sideW - 0.2) / count))
          const [lx, lz] = at(t, -0.08)
          detail.block(lx, base + portalH * 0.5, lz, 0.06, portalH - 0.04, 0.1, slatTint, slatMat, rot)
        }
        // Subtle warm shoji backing behind lattice (warm travertine, NOT bright glow!)
        const [gx, gz] = at(dir * (doorW * 0.5 + sideW * 0.5), -0.22)
        main.block(gx, base + portalH * 0.5, gz, sideW - 0.16, portalH - 0.16, 0.06, 0xe8d9be, pbr.frostedGlass, rot)
      }
      // Hanging noren cloth panels across top of entry doorway
      const norenTint = isHinoki ? 0xe9e3d5 : shop.style === 'unafuji' ? 0x232d3b : 0x3b2c26
      const plaster = archPlasterMat()
      for (let i = -1; i <= 1; i++) {
        const [nx, nz] = at(i * (doorW / 3.1), -0.02)
        detail.block(nx, base + 2.45, nz, doorW / 3.4, 0.72, 0.03, norenTint, plaster, rot)
      }
      // Warm paper chochin lantern (Unafuji / Endo) or granite tōrō stone lantern (Sawamura, recessed flush inside storefront)
      const [px, pz] = at(doorW * 0.5 + 0.42, isHinoki ? -0.24 : 0.22)
      if (isHinoki) {
        detail.block(px, base + 0.42, pz, 0.42, 0.84, 0.42, 0x9c9890, pbr.travertine, rot)
        detail.block(px, base + 0.96, pz, 0.24, 0.24, 0.24, 0xffe2a8, glow, rot)
        detail.block(px, base + 1.16, pz, 0.52, 0.12, 0.52, 0x848078, pbr.travertine, rot)
      } else {
        detail.block(px, base + 2.38, pz, 0.28, 0.52, 0.28, 0xffe1a6, glow, 0, 0, 0, cylGeo)
        detail.block(px, base + 2.66, pz, 0.3, 0.05, 0.3, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      }
    } else if (shop.style === 'wabi') {
      // S6 Wagyu Cha-Kaiseki Wabi (3f_parktower_grandtables_wabi_02.jpg!):
      // Textured warm charred-cedar (yakisugi) matte piers + bronze edge reveals framing recessed sumi-e ink-wash screen!
      const sideW = (width - 4.8) * 0.5
      for (const dir of [-1, 1]) {
        const [px, pz] = at(dir * (2.4 + sideW * 0.5), -0.18)
        main.block(px, base + portalH * 0.5, pz, Math.max(0.4, sideW), portalH, 0.36, 0x463e37, pbr.matteWhiteCeiling, rot)
        const [rx, rz] = at(dir * 2.42, 0.02)
        detail.block(rx, base + portalH * 0.5, rz, 0.06, portalH - 0.06, 0.04, 0xc9a876, pbr.brushedBronze, rot)
      }
      // Chiseled dark stone counter plinth inside the recessed bay
      const [sx, sz] = at(0, -0.52)
      main.block(sx, base + 0.52, sz, 4.6, 1.04, 0.62, 0x5c544b, pbr.travertine, rot)
      // Artistic sumi-e ink-wash washi backdrop screen inside the bay
      const [wx, wz] = at(0, -0.84)
      atlas.stamp('wabi_ink_screen', wx, base + 2.15, wz, rot, { w: 4.5, h: 2.1 })
      // Sculptural suspended cubic washi lantern (left of stone counter, exact match to wabi_02.jpg!)
      const [lx, lz] = at(-1.65, -0.42)
      detail.block(lx, base + 2.25, lz, 0.52, 0.84, 0.52, 0xf2e4c8, pbr.frostedGlass, rot)
      detail.block(lx, base + 2.25, lz, 0.24, 0.56, 0.24, 0xffe4ad, glow, rot)
    } else if (shop.style === 'brianza') {
      // S5 Brianza Osaka: Warm Tuscan terracotta piers & arched wine-wall showcase
      const bayCount = Math.max(2, Math.floor(width / 3.4))
      const bayW = width / bayCount
      for (let i = 0; i <= bayCount; i++) {
        const t = -width * 0.5 + i * bayW
        const [px, pz] = at(t, -0.16)
        main.block(px, base + portalH * 0.5, pz, 0.48, portalH, 0.34, 0xb86d4c, pbr.travertine, rot)
      }
      // Recessed warm timber wine-shelf silhouettes + slim amber shelf coves
      for (let shelf = 0; shelf < 3; shelf++) {
        const [rx, rz] = at(0, -0.78)
        detail.block(rx, base + 1.0 + shelf * 0.72, rz, width - 1.2, 0.05, 0.28, 0xc9a37e, pbr.walnut, rot)
        detail.block(rx, base + 1.04 + shelf * 0.72, rz, width - 1.4, 0.025, 0.05, 0xffd58e, glow, rot)
      }
      const [gx, gz] = at(0, -0.06)
      main.block(gx, base + portalH * 0.5, gz, width - 0.6, portalH - 0.1, 0.04, 0xffffff, pbr.clearGlass, rot)
    } else {
      // Refined contemporary glazing & bronze/oak mullions (1F S1-S6, 2F O1 Famima!!, 2F S1 Savoir)
      const frameMat = shop.style === 'savoir' || shop.style === 'chineseLuxury' ? pbr.brushedBronze : pbr.darkCharcoalFrame
      const frameTint = shop.style === 'savoir' ? 0xd9c29e : 0xffffff
      const [gx, gz] = at(0, -0.06)
      main.block(gx, base + portalH * 0.5, gz, width - 0.32, portalH - 0.12, 0.04, 0xffffff, pbr.clearGlass, rot)
      const bays = Math.max(2, Math.round(width / 2.4))
      for (let i = 0; i <= bays; i++) {
        const t = -width * 0.5 + (i * width) / bays
        const [mx, mz] = at(t, -0.04)
        detail.block(mx, base + portalH * 0.5, mz, 0.09, portalH, 0.14, frameTint, frameMat, rot)
      }
      // Interior merchandise / display silhouette shelves inside recess
      if (shop.style === 'famima') {
        for (let row = 0; row < 3; row++) {
          const [sx, sz] = at(0, -0.68)
          detail.block(sx, base + 0.72 + row * 0.65, sz, width - 1.4, 0.05, 0.34, 0xd8d2c6, pbr.travertine, rot)
        }
        const [cx2, cz2] = at(0, -0.45)
        main.block(cx2, base + 0.48, cz2, 2.4, 0.96, 0.58, 0xcfa984, pbr.warmOak, rot)
      } else if (shop.style === 'hermanMiller') {
        // Iconic sculptural lounge chairs on warm oak display plinths (disjoint from recessed back wall)
        for (const off of [-2.8, 0, 2.8]) {
          const [px, pz] = at(off, -0.52)
          detail.block(px, base + 0.19, pz, 1.5, 0.36, 0.78, 0xe8dfd0, pbr.champagneLimestone, rot)
          detail.block(px, base + 0.63, pz, 0.72, 0.52, 0.62, 0xc4a282, pbr.walnut, rot)
        }
      } else {
        const [bx, bz] = at(0, -0.64)
        detail.block(bx, base + 0.45, bz, width - 1.4, 0.9, 0.42, 0xc7a380, pbr.warmOak, rot)
      }
    }
  }

  // Solid back-of-house return enclosure strictly behind open recessed shopfront bay (warm limestone — 0 black cubes!)
  const { nu: pNu, nv: pNv } = faceParams(shop.front)
  const backInset = shop.style === 'nursery' ? 0.32 : 1.18
  const backDu = pNu !== 0 ? Math.max(0.4, du - backInset - 0.16) : du - 0.16
  const backDv = pNv !== 0 ? Math.max(0.4, dv - backInset - 0.16) : dv - 0.16
  const backCu = cu - pNu * (backInset * 0.5)
  const backCv = cv - pNv * (backInset * 0.5)
  main.block(backCu, base + H * 0.5, backCv, backDu, H - 0.04, backDv, 0xc6bdb0, pbr.travertine)
  renderFace(shop.front, true)
  if (shop.secondaryFront) renderFace(shop.secondaryFront, false)
}

// ----------------------------------------------------------------------------
// 3. Park Tower 1F (y = 0): Waldorf Astoria Osaka 1F Grand Entrance & Concourse
// ----------------------------------------------------------------------------

function buildParkTower1f(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  kit: ReturnType<typeof greeneryKit>,
) {
  const Y = GGO_SOUTH_1F_Y // 0
  const base = Y + 0.034
  const wf = GGO_PARK_1F_WALDORF_BOUNDS // u in [-150,-112], v in [-24,4]
  const plaster = archPlasterMat()
  const jp = jrPbr()

  // 1. Park Tower 1F Concourse Floor Overlays (y = 0.020, world-meter 3.0 m tiled ShapeGeometry — ZERO UV streaks!)
  //    a) Waldorf Astoria Grand Arrival Foyer stone floor (u in [-151,-111], v in [-31,+4])
  const waldorfFloorGeo = makeUpShape(rectRing(-151.0, -111.0, -31.0, 4.0), [], 3.0)
  main.block(0, Y + 0.02, 0, 1, 1, 1, 0xdcd3c6, pbr.champagneLimestone, 0, -halfPi, 0, waldorfFloorGeo)
  //    b) Central Park Tower 1F Retail Concourse stone paving (disjoint u in [-111,-32], v in [-29,-17], clear of ZARA/Kitsune!)
  const concourse1fGeo = makeUpShape(rectRing(-111.0, -32.0, -29.0, -17.0), [], 3.0)
  main.block(0, Y + 0.02, 0, 1, 1, 1, 0xe0d9ce, pbr.champagneLimestone, 0, -halfPi, 0, concourse1fGeo)
  //    c) West-1 Lift & Escalator Hub paving (disjoint u in [-56,-30], v in [-43,-29], cut cleanly for lift shaft!)
  const hub1fGeo = makeUpShape(rectRing(-56.0, -30.0, -43.0, -29.0), [PARK_LIFT_HOLE], 3.0)
  main.block(0, Y + 0.02, 0, 1, 1, 1, 0xdad3c7, pbr.travertine, 0, -halfPi, 0, hub1fGeo)

  // 2. Waldorf Astoria Art Deco Woven Carpet Inlay (y = 0.027, strictly disjoint nested panels!)
  //    Outer charcoal frame + warm amber-gold inner border + rich taupe-deco center
  main.block(-131.0, Y + 0.027, -11.0, 28.0, 0.006, 1.4, 0x383532, plaster) // North border
  main.block(-131.0, Y + 0.027, -3.6, 28.0, 0.006, 1.4, 0x383532, plaster) // South border
  main.block(-144.3, Y + 0.027, -7.3, 1.4, 0.006, 6.0, 0x383532, plaster) // West border
  main.block(-117.7, Y + 0.027, -7.3, 1.4, 0.006, 6.0, 0x383532, plaster) // East border
  main.block(-131.0, Y + 0.027, -7.3, 25.0, 0.006, 5.8, 0x5c4a3a, pbr.travertine)
  // Subtle geometric amber-gold carpet runner accents (strictly disjoint along u!)
  for (let i = -3; i <= 3; i++) {
    detail.block(-131.0 + i * 3.4, Y + 0.027, -14.8, 2.2, 0.006, 1.6, i % 2 === 0 ? 0xb5864f : 0x45403b, plaster)
  }

  // 3. Park Tower 1F Matte Ceiling (y = 5.45, clean holes for 1F->2F escalator well & West-1 lift!)
  const ceil1fGeo = makeDownShape(parkTower, [PARK_ESC_1TO2_HOLE, PARK_LIFT_HOLE])
  main.block(0, 5.45, 0, 1, 1, 1, 0xeae4da, pbr.matteWhiteCeiling, 0, halfPi, 0, ceil1fGeo)
  // Seal Park Tower 1F->2F escalator well interlayer cleanly (5.43..5.98, strictly outside escalator)
  addWellCollar(main, {
    x0: GGO_SOUTH_ESCALATORS[1].well.u0 - 0.04,
    x1: GGO_SOUTH_ESCALATORS[1].well.u1 + 0.04,
    z0: GGO_SOUTH_ESCALATORS[1].well.v0 - 0.04,
    z1: GGO_SOUTH_ESCALATORS[1].well.v1 + 0.04,
    yLo: 5.43,
    yHi: 5.98,
    wallColor: 0xe6e0d5,
    trimColor: 0x3b3e42,
    wallMaterial: plaster,
  })

  // Warm recessed linear LED coves & pinpoint downlights along Park Tower 1F concourse ceiling
  for (let u = -104; u <= -42; u += 7.5) {
    detail.block(u, 5.41, -23.0, 0.16, 0.024, 0.16, 0xffe9c2, glow, 0, 0, 0, cylGeo)
  }
  detail.block(-76.0, 5.41, -27.2, 54.0, 0.04, 0.08, 0xffd999, glow)

  // 4. Waldorf Astoria Osaka 1F Grand Entrance Portal (v = -23.0, 1f_waldorf_entrance_exterior_01.jpg!)
  //    a) Warm champagne-bronze paneled canopy overhang (pbr.brushedBronze x 0x9e8464 — ZERO pitch-black void!) + amber soffit cove
  main.block(-132.0, 4.68, -23.6, 25.6, 0.44, 3.8, 0x9e8464, pbr.brushedBronze)
  detail.block(-132.0, 4.44, -25.45, 25.2, 0.045, 0.12, 0xffcc78, glow)
  detail.block(-132.0, 4.44, -21.75, 25.2, 0.045, 0.12, 0xffcc78, glow)
  //    b) Proud Art Deco WALDORF ASTORIA OSAKA crest cleanly framed at y = 4.66 on both arrival sides of the canopy!
  atlas.stamp('waldorf_crest', -132.0, 4.66, -25.54, pi, { w: 6.0, h: 0.96 })
  atlas.stamp('waldorf_crest', -132.0, 4.66, -21.66, 0, { w: 6.0, h: 0.96 })

  //    c) Split-grey speckled granite piers flanking the portal (disjoint above charcoal collar -> 0 coplanar!)
  for (const pu of [-143.4, -136.6, -127.4, -120.6]) {
    detail.block(pu, base + 0.12, -23.0, 0.98, 0.24, 1.14, 0xd8d2ca, pbr.darkCharcoalFrame)
    main.block(pu, base + 2.34, -23.0, 0.92, 4.2, 1.08, 0x9c9994, pbr.travertine)
  }

  //    d) Concentric Stepped Art Deco Bronze-Wood Double-Height Doors (framing wide 6.0 m open center, clear of piers!)
  for (const dir of [-1, 1]) {
    const du = -132.0 + dir * 3.55
    // 3 concentric stepped Art Deco relief frames on bronze-walnut door leaf panels (disjoint from pier collars!)
    main.block(du, base + 2.224, -23.0, 1.04, 4.42, 0.28, 0xd2ae88, pbr.walnut)
    for (const [step, scale] of [
      [1, 0.82],
      [2, 0.62],
      [3, 0.42],
    ] as const) {
      const zOff = 0.14 + step * 0.018
      for (const side of [-1, 1]) {
        detail.block(du, base + 2.224, -23.0 + side * zOff, 1.04 * scale, 4.4 * scale, 0.016, 0xc8a276, pbr.brushedBronze)
      }
    }
    // Tall dark-mullioned glazing screens flanking outer bays (u in [-142.8,-137.2] & [-126.8,-121.2])
    const gu = -132.0 + dir * 8.0
    main.block(gu, base + 2.2, -23.0, 5.4, 4.34, 0.05, 0xffffff, pbr.clearGlass)
    for (let k = -2; k <= 2; k++) {
      detail.block(gu + k * 1.32, base + 2.2, -23.0, 0.09, 4.4, 0.14, 0xffffff, pbr.darkCharcoalFrame)
    }
  }

  // 5. Waldorf Arrival Foyer Interior: Timber Lattice Screens, Jun Kaneko Dango, Bonsai & Concierge
  //    a) East & West warm bronze-walnut Art Deco timber lattice screens (walnut >= 0xb89c80 -> NEVER double-darkened!)
  for (const [lu, vStart, vEnd] of [
    [-148.6, -22.0, 3.4],
    [-113.4, -11.2, 3.4],
  ] as const) {
    const span = vEnd - vStart
    const count = Math.floor(span / 0.68)
    main.block(lu, base + 2.6, (vStart + vEnd) * 0.5, 0.28, 5.2, span, 0xb89c80, pbr.walnut)
    for (let i = 0; i <= count; i++) {
      const lv = vStart + (i * span) / count
      const inward = lu < -130 ? 0.2 : -0.2
      detail.block(lu + inward, base + 2.6, lv, 0.09, 5.1, 0.09, 0xdfc09a, pbr.walnut)
    }
    for (const ty of [1.4, 2.8, 4.1]) {
      const inward = lu < -130 ? 0.2 : -0.2
      detail.block(lu + inward, base + ty, (vStart + vEnd) * 0.5, 0.07, 0.07, span, 0xd4b27c, pbr.brushedBronze)
    }
  }
  //    Warm amber ceiling pendants & perimeter ceiling cove inside Waldorf foyer
  for (const pu of [-138.0, -132.0, -126.0]) {
    for (const pv of [-17.0, -5.0]) {
      detail.pipe(pu, 4.35, pv, pu, 5.42, pv, 0.025, 0xc8a368, pbr.brushedBronze)
      detail.block(pu, 4.18, pv, 0.28, 0.34, 0.28, 0xffe2a6, glow, 0, 0, 0, cylGeo)
    }
  }

  //    b) Sculptural Jun Kaneko Ceramic "Dango" on honed dark-basalt plinth (u = -132, v = -11)
  main.block(-132.0, base + 0.34, -11.0, 2.1, 0.68, 2.1, 0xe0dad2, pbr.darkCharcoalFrame)
  detail.block(-132.0, base + 0.7, -11.0, 1.9, 0.04, 1.9, 0xc8a368, pbr.brushedBronze)
  // Rounded monolith body + glazed cream/amber/charcoal ceramic bands
  main.block(-132.0, base + 1.62, -11.0, 0.96, 1.48, 0.74, 0xe8dfd0, pbr.champagneLimestone, 0, 0, 0, fineCylGeo)
  main.block(-132.0, base + 2.34, -11.0, 0.94, 0.62, 0.72, 0xe8dfd0, pbr.champagneLimestone, 0, 0, 0, sphereGeo)
  for (const [ry, tint] of [
    [1.22, 0x2a2624],
    [1.56, 0xc47e3c],
    [1.92, 0x2a2624],
    [2.18, 0xb8864b],
  ] as const) {
    detail.block(-132.0, base + ry, -11.0, 0.99, 0.14, 0.77, tint, jp.paintedSteel, 0, 0, 0, fineCylGeo)
  }

  //    c) Sculptural Bonsai Pine in honed dark stone trough (u = -124, v = -11)
  main.block(-124.0, base + 0.36, -11.0, 1.72, 0.72, 1.24, 0xe0dad2, pbr.darkCharcoalFrame)
  detail.block(-124.0, base + 0.74, -11.0, 1.54, 0.05, 1.06, 0x7a6c5c, jp.flamedGranite)
  detail.block(-124.0, base + 0.76, -11.0, 0.28, 0.24, 0.28, 0xd8ecc4, kit.mat, 0.6, 0, 0, kit.trees[0])
  detail.block(-124.3, base + 0.78, -11.0, 0.48, 0.34, 0.48, 0xb0ca8a, kit.mat, 1.2, 0, 0, kit.shrubbery)

  //    d) Waldorf Welcome Concierge Podium (u = -120.0, v = -3.5)
  main.block(-120.0, base + 0.54, -3.5, 3.0, 1.08, 0.96, 0xc4a486, pbr.walnut)
  detail.block(-120.0, base + 1.1, -3.5, 3.08, 0.05, 1.04, 0xe6dccb, pbr.champagneLimestone)
  detail.block(-120.0, base + 0.08, -4.02, 2.86, 0.04, 0.06, 0xffd28c, glow)
  atlas.stamp('waldorf_concierge', -120.0, base + 0.66, -4.02, pi, { w: 2.3, h: 0.48 })

  // 6. Non-Public "ホテル専用 / Hotel Guests Only (29F Reception)" Shuttle Lifts + Stanchions (v = 1.2..4.2)
  //    Warm walnut & champagne limestone wall surround (NEVER pitch-black!) with brushed-bronze pilasters!
  main.block(-133.0, base + 1.9, 2.8, 19.6, 3.8, 2.4, 0xb89c80, pbr.walnut)
  main.block(-133.0, base + 4.5, 2.8, 19.6, 1.4, 2.4, 0xd8cebe, pbr.travertine)
  for (const pu of [-141.0, -135.6, -130.4, -125.0]) {
    detail.block(pu, base + 2.6, 1.56, 0.22, 5.12, 0.1, 0xd4b27c, pbr.brushedBronze)
  }
  // Three tall brushed-bronze hotel shuttle elevator portals
  for (const lu of [-138.2, -133.0, -127.8]) {
    main.block(lu, base + 1.52, 1.54, 2.5, 3.04, 0.14, 0xd8b482, pbr.brushedBronze)
    for (const s of [-1, 1]) {
      detail.block(lu + s * 0.54, base + 1.38, 1.48, 1.02, 2.74, 0.04, 0xe4caa0, pbr.brushedBronze)
    }
    detail.block(lu, base + 2.94, 1.45, 0.44, 0.14, 0.04, 0xffffff, pbr.darkCharcoalFrame)
    detail.block(lu, base + 2.94, 1.42, 0.12, 0.08, 0.02, 0xffd68e, glow)
  }
  // Proud backlit Hotel Guests Only (29F Reception) header above center lift
  atlas.stamp('waldorf_hotel_only', -133.0, base + 4.22, 1.54, pi, { w: 5.2, h: 0.86 })
  // Dark-bronze stanchion posts & horizontal barrier cords along v = -0.05 blocking public access!
  for (let su = -142.2; su <= -123.8; su += 2.3) {
    detail.block(su, base + 0.48, -0.05, 0.075, 0.96, 0.075, 0xc8a472, pbr.brushedBronze, 0, 0, 0, cylGeo)
    detail.block(su, base + 0.03, -0.05, 0.28, 0.06, 0.28, 0xe0d8ce, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
  }
  detail.pipe(-142.2, base + 0.82, -0.05, -123.8, base + 0.82, -0.05, 0.034, 0x8c3028, plaster)

  // 7. Park Tower 1F Retail Storefronts (S1, S2, S3, S4, S6)
  for (const shop of GGO_SOUTH_UPPER_SHOPS) {
    if (shop.y === 0) buildStorefront(main, detail, atlas, pbr, shop)
  }
  void wf
}

// ----------------------------------------------------------------------------
// 4. Park Tower 2F (y = 6): V-Truss Bridge, Travertine Tunnel, Office Lobby
//    Grand Hall, O1 Famima!!, S1 Savoir, & Curved-Walnut Tully's Framing
// ----------------------------------------------------------------------------

function buildParkTower2f(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  kit: ReturnType<typeof greeneryKit>,
) {
  const Y = GGO_SOUTH_2F_Y // 6
  const base = Y + 0.034
  const lb = GGO_PARK_2F_LOBBY_BOUNDS // u in [-105,-58], v in [-46,-18]
  const tn = GGO_PARK_2F_TUNNEL_BOUNDS // u in [-62,-52], v in [-22.5,-16.5]

  // 1. 2F courts[0] Skybridge V-Truss Glazing, Benches & Planters (2f_south_gate_to_park_bridge_01.webp!)
  //    Floor overlay cleanly at y = 6.020; glazing/trusses stop at y = 10.95 (clear below grandGreen.ts 11.34!)
  const bridge2fGeo = makeUpShape(courts[0])
  main.block(0, Y + 0.02, 0, 1, 1, 1, 0xd8d5ce, pbr.champagneLimestone, 0, -halfPi, 0, bridge2fGeo)

  wallRuns([...courts[0]], (mx, mz, yaw, len, edgeIdx) => {
    if (edgeIdx !== 1 && edgeIdx !== 3) return
    const [u0, v0] = courts[0][edgeIdx]
    const [u1, v1] = courts[0][(edgeIdx + 1) % 4]
    const inward = -1
    // Clear glazing sheet capped cleanly at y = 10.46 (0.08 m BELOW grandGreen.ts 10.54 glowing soffit coves!)
    main.block(mx, base + 2.21, mz, len - 0.3, 4.42, 0.04, 0xffffff, pbr.clearGlass, yaw)
    // Diagonal dark-steel V-truss struts capped strictly at Y + 4.46 (y = 10.46 -> ZERO piercing of ceiling coves!)
    const bays = Math.max(4, Math.floor(len / 4.2))
    for (let i = 0; i < bays; i++) {
      const t0 = i / bays
      const t1 = (i + 1) / bays
      const tMid = (t0 + t1) * 0.5
      const p0u = u0 + (u1 - u0) * t0
      const p0v = v0 + (v1 - v0) * t0
      const pMu = u0 + (u1 - u0) * tMid
      const pMv = v0 + (v1 - v0) * tMid
      const p1u = u0 + (u1 - u0) * t1
      const p1v = v0 + (v1 - v0) * t1
      const [a0u, a0v] = localPoint(p0u, p0v, yaw, 0, inward * 0.14)
      const [aMu, aMv] = localPoint(pMu, pMv, yaw, 0, inward * 0.14)
      const [a1u, a1v] = localPoint(p1u, p1v, yaw, 0, inward * 0.14)
      main.pipe(a0u, base, a0v, aMu, Y + 4.46, aMv, 0.14, 0xffffff, pbr.darkCharcoalFrame)
      main.pipe(aMu, Y + 4.46, aMv, a1u, base, a1v, 0.14, 0xffffff, pbr.darkCharcoalFrame)
      // Slim slatted warm timber bench tucked strictly inside bridge side-wall clearance
      if (i > 0 && i < bays - 1) {
        const [bu, bv] = localPoint(pMu, pMv, yaw, 0, inward * 0.24)
        detail.block(bu, base + 0.42, bv, 1.75, 0.07, 0.3, 0xd8b890, pbr.warmOak, yaw)
        detail.block(bu, base + 0.2, bv, 1.4, 0.36, 0.24, 0xffffff, pbr.darkCharcoalFrame, yaw)
      }
    }
  })

  // Interior glass double-door portal frame inset 1.1 m inside Park Tower 2F bridge landing (clear of 5.0 m doorway!)
  // Proud PARK TOWER OFFICE LOBBY sign mounted directly on the front face of this header (0 cross-beam occlusion!)
  for (const s of [-1, 1]) {
    const [du, dv] = localPoint(-49.2, -13.1, -2.63, s * 2.95, 0)
    main.block(du, base + 2.35, dv, 0.72, 4.7, 0.18, 0xffffff, pbr.darkCharcoalFrame, -2.63)
  }
  const [hu, hv] = localPoint(-49.2, -13.1, -2.63, 0, 0)
  main.block(hu, base + 4.35, hv, 6.6, 0.78, 0.24, 0xe8e2da, pbr.darkCharcoalFrame, -2.63)
  const [su2f, sv2f] = localPoint(-49.2, -13.1, -2.63, 0, -0.15)
  atlas.stamp('p2_lobby_title', su2f, base + 4.35, sv2f, -2.63 + pi, { w: 4.8, h: 0.7 })

  // 2. Split-Face Warm Limestone / Travertine Ashlar Tunnel (2f_parktower_office_portal_02.webp!)
  //    Spans u in [-62,-52], north wall v = -22.6, south wall v = -16.4 (5.2 m wide walk-through!)
  const tunMidU = (tn.u0 + tn.u1) * 0.5 // -57.0
  const tunLen = tn.u1 - tn.u0 // 10.0
  for (const wv of [-22.6, -16.4]) {
    main.block(tunMidU, base + 2.48, wv, tunLen, 4.96, 0.9, 0xded3be, pbr.travertine)
    // Continuous glowing warm linear uplight coves along both upper tunnel wall edges!
    const inward = wv < -19.5 ? 0.48 : -0.48
    detail.block(tunMidU, base + 4.58, wv + inward, tunLen - 0.1, 0.055, 0.1, 0xffe6b8, glow)
  }
  // Warm honey-oak tunnel soffit ceiling at y = 10.65 (clear below 11.42) + framed Office Lobby title beam!
  main.block(tunMidU, Y + 4.68, -19.5, tunLen, 0.16, 6.2, 0xd8bc96, pbr.warmOak)
  main.block(-52.12, base + 4.32, -19.5, 0.24, 0.86, 5.2, 0xe4ddd4, pbr.darkCharcoalFrame)
  atlas.stamp('p2_lobby_title', -51.96, base + 4.32, -19.5, halfPi, { w: 4.8, h: 0.7 })

  // 3. Double-Height Park Tower 2F Office Lobby Grand Hall (2f_parktower_office_lobby_03.webp & 04.webp!)
  //    a) Honed charcoal-stone Grand Hall floor inlay (y = 6.020, world-meter 3.0 m tiled stone!)
  const plaster = archPlasterMat()
  const lobby2fFloorGeo = makeUpShape(rectRing(-106.0, -57.0, -46.5, -16.5), [], 3.0)
  main.block(0, Y + 0.02, 0, 1, 1, 1, 0x7e7870, pbr.champagneLimestone, 0, -halfPi, 0, lobby2fFloorGeo)
  //       Subdivided floor grid grooves along the hall for authentic stone tile rhythm
  for (let u = -102; u <= -60; u += 4.2) {
    detail.block(u, Y + 0.027, -31.5, 0.04, 0.005, 27.6, 0x9c9892, pbr.darkCharcoalFrame)
  }

  //    b) South Fluted Ivory / Oak / Sage Accent Wall (v = -16.4, u in [-104,-62], facing -v north!)
  main.block(-83.0, base + 2.68, -16.4, 42.0, 5.36, 0.72, 0xede7dc, pbr.matteWhiteCeiling)
  const fluteCount = 52
  for (let i = 0; i < fluteCount; i++) {
    const fu = -103.6 + (i * 41.2) / (fluteCount - 1)
    const mod = i % 5
    if (mod === 0 || mod === 3) {
      // Warm honey oak protruding vertical fin
      detail.block(fu, base + 2.66, -16.84, 0.14, 5.28, 0.16, 0xd8b484, pbr.warmOak)
    } else if (mod === 2) {
      // Muted sage-green architectural vertical accent stripe
      detail.block(fu, base + 2.66, -16.8, 0.24, 5.28, 0.06, 0x5f725c, plaster)
    } else {
      // Ivory plaster protruding vertical pilaster
      detail.block(fu, base + 2.66, -16.82, 0.22, 5.28, 0.12, 0xf2ede3, pbr.matteWhiteCeiling)
    }
  }

  //    c) North Monumental Split-Face Travertine Wall + Non-Public Security-Gated Lift Banks A / B / C!
  //       Continuous stone backing wall behind lift alcoves at v = -46.3
  main.block(-81.0, base + 2.68, -46.3, 45.0, 5.36, 0.62, 0xdfd3be, pbr.travertine)
  //       Split stone wall piers between alcoves (solid travertine face at v = -45.1)
  const pierSpans: readonly [number, number][] = [
    [-103.5, -96.2],
    [-87.8, -84.2],
    [-75.8, -72.2],
    [-63.8, -58.5],
  ]
  for (const [pu0, pu1] of pierSpans) {
    main.block((pu0 + pu1) * 0.5, base + 2.68, -45.3, pu1 - pu0, 5.36, 1.4, 0xdfd3be, pbr.travertine)
  }
  //       Three recessed dark-bronze security-gated office lift banks: A (-92), B (-80), C (-68)
  for (const [bank, bu] of [
    ['A', -92.0],
    ['B', -80.0],
    ['C', -68.0],
  ] as const) {
    // Dark-bronze portal surround & header fascia (0xe4ddd4 x darkCharcoalFrame -> rich charcoal, NEVER pitch black!)
    main.block(bu, base + 4.46, -44.75, 8.2, 1.78, 0.42, 0xe4ddd4, pbr.darkCharcoalFrame)
    for (const s of [-1, 1]) {
      main.block(bu + s * 4.02, base + 2.68, -44.75, 0.24, 5.36, 0.42, 0xe4ddd4, pbr.darkCharcoalFrame)
    }
    atlas.stamp(`p2_bank_${bank}`, bu, base + 4.38, -44.5, 0, { w: 4.4, h: 0.86 })
    // Inner brushed-steel elevator doors visible inside the recessed alcove (v = -45.9)
    for (const du of [-2.4, 0, 2.4]) {
      detail.block(bu + du, base + 1.38, -45.92, 1.56, 2.76, 0.08, 0xc9ced4, pbr.brushedAluminum)
      detail.block(bu + du, base + 1.38, -45.86, 0.04, 2.76, 0.02, 0xffffff, pbr.darkCharcoalFrame)
    }
    // Gleaming automatic optical security flap gates blocking public access (strictly inside v <= -44.2 collider!)
    for (const gu of [-3.0, -1.5, 0, 1.5, 3.0]) {
      detail.block(bu + gu, base + 0.5, -44.72, 0.22, 1.0, 0.88, 0xe8e4de, pbr.darkCharcoalFrame)
      detail.block(bu + gu, base + 1.02, -44.72, 0.16, 0.02, 0.3, 0x7be0a2, glow)
    }
    for (const fu of [-2.25, -0.75, 0.75, 2.25]) {
      detail.block(bu + fu, base + 0.56, -44.72, 1.24, 0.88, 0.036, 0xffffff, pbr.clearGlass)
    }
  }
  //       Rhythmic warm wall-wash pinpoint downlights grazing the travertine north wall
  for (let u = -101.0; u <= -60.0; u += 2.6) {
    detail.block(u, 11.08, -44.2, 0.12, 0.022, 0.12, 0xffe9be, glow, 0, 0, 0, cylGeo)
  }

  //    d) Asymmetric Matte-White Baffled Ceiling (2f_parktower_office_lobby_03.webp & 04.webp!)
  //       Strictly <= 11.42 (0.41 m below grandGreen.ts 11.83 slab -> ZERO coplanar!)
  const ceil2fGeo = makeDownShape(parkTower, [PARK_ESC_2TO3_HOLE, PARK_LIFT_HOLE])
  main.block(0, 11.42, 0, 1, 1, 1, 0xf0ede6, pbr.matteWhiteCeiling, 0, halfPi, 0, ceil2fGeo)
  //       Seal Park Tower 2F->3F escalator well interlayer cleanly (11.40..11.98)
  addWellCollar(main, {
    x0: GGO_SOUTH_ESCALATORS[2].well.u0 - 0.04,
    x1: GGO_SOUTH_ESCALATORS[2].well.u1 + 0.04,
    z0: GGO_SOUTH_ESCALATORS[2].well.v0 - 0.04,
    z1: GGO_SOUTH_ESCALATORS[2].well.v1 + 0.04,
    yLo: 11.4,
    yHi: 11.98,
    wallColor: 0xe6e0d5,
    trimColor: 0x3b3e42,
    wallMaterial: plaster,
  })
  //       Lower north ceiling step (v in [-46.2, -32.2], y = 11.12) + continuous luminous centerline step cove!
  main.block(-81.5, 11.27, -39.2, 47.0, 0.28, 14.0, 0xf2efe9, pbr.matteWhiteCeiling)
  detail.block(-81.5, 11.24, -32.16, 46.6, 0.06, 0.09, 0xfff0d4, glow)
  //       Parallel dark recessed linear light/air slots across the stepped south half (v in [-31.8, -16.8])
  for (let u = -102.0; u <= -60.0; u += 4.2) {
    detail.block(u, 11.39, -24.4, 0.16, 0.04, 14.6, 0xffffff, pbr.darkCharcoalFrame)
  }
  //       Twin rows of warm pinpoint downlights across the north soffit
  for (let u = -101.0; u <= -60.0; u += 3.6) {
    detail.block(u, 11.11, -35.8, 0.14, 0.022, 0.14, 0xfff1d6, glow, 0, 0, 0, cylGeo)
    detail.block(u, 11.11, -40.8, 0.14, 0.022, 0.14, 0xfff1d6, glow, 0, 0, 0, cylGeo)
  }

  //    e) Sculptural Organic Curved Stone/Timber Bench + Indoor Ficus Tree Islands (u = -76 & -90, v = -27.0)
  for (const [idx, iu] of [-76.0, -90.0].entries()) {
    // Organic rounded pebble bench segments flanking central dark-stone planter trough
    main.block(iu, base + 0.34, -27.0, 2.2, 0.68, 1.8, 0xe0dad2, pbr.darkCharcoalFrame, 0, 0, 0, fineCylGeo)
    for (const dir of [-1, 1]) {
      main.block(iu + dir * 1.45, base + 0.24, -27.0, 1.35, 0.48, 1.35, 0xcfb28c, pbr.warmOak, 0, 0, 0, fineCylGeo)
    }
    // Lush indoor ficus tree rising from the planter trough
    detail.block(iu, base + 0.66, -27.0, 0.56, 0.62, 0.56, 0xe8f4d4, kit.mat, idx * 2.1, 0, 0, kit.trees[0])
    detail.block(iu + 0.35, base + 0.68, -26.8, 0.64, 0.48, 0.64, 0xb4ce8c, kit.mat, idx * 1.5, 0, 0, kit.shrubbery)
  }

  // 4. Park Tower 2F Additional Tenants: O1 Famima!! & S1 Savoir
  for (const shop of GGO_SOUTH_UPPER_SHOPS) {
    if (shop.y === 6) buildStorefront(main, detail, atlas, pbr, shop)
  }

  // 5. Enhanced Curved-Walnut Park-View Framing for S6 Tully's Coffee Prime Five
  //    (2f_parktower_tullys_primefive_01.jpg — overhead canopy ring strictly clear of existing ggoRows box!)
  const tU = -33.0
  const tV = -11.3
  const ringSegs = 28
  for (let i = 0; i < ringSegs; i++) {
    const a0 = (i / ringSegs) * pi * 2
    const a1 = ((i + 1) / ringSegs) * pi * 2
    const rOuter = 5.4
    const rTrack = 4.6
    // Curved walnut ceiling soffit ring at y = 10.92
    const mx = tU + Math.cos((a0 + a1) * 0.5) * rOuter
    const mz = tV + Math.sin((a0 + a1) * 0.5) * rOuter
    const segLen = (2 * pi * rOuter) / ringSegs + 0.08
    main.block(mx, Y + 4.92, mz, segLen, 0.14, 0.92, 0xc8a482, pbr.walnut, -(a0 + a1) * 0.5 + halfPi)
    // Circular black track-light halo suspended cleanly at y = 10.62
    detail.pipe(
      tU + Math.cos(a0) * rTrack,
      Y + 4.62,
      tV + Math.sin(a0) * rTrack,
      tU + Math.cos(a1) * rTrack,
      Y + 4.62,
      tV + Math.sin(a1) * rTrack,
      0.065,
      0xffffff,
      pbr.darkCharcoalFrame,
    )
    if (i % 4 === 0) {
      detail.block(
        tU + Math.cos(a0) * rTrack,
        Y + 4.5,
        tV + Math.sin(a0) * rTrack,
        0.16,
        0.16,
        0.16,
        0xffe5b0,
        glow,
        0,
        0,
        0,
        sphereGeo,
      )
    }
  }
  // Framed Tully's Prime Five fascia mounted under the curved walnut canopy
  detail.block(-36.8, Y + 4.66, -16.72, 4.56, 0.74, 0.08, 0xe4ddd4, pbr.darkCharcoalFrame)
  atlas.stamp('p2_tullys_primefive', -36.8, Y + 4.66, -16.8, pi, { w: 4.4, h: 0.66 })
  void lb
}

// ----------------------------------------------------------------------------
// 5. South 3F (y = 12): Gate Tower S1 Umekita Onsen Ren Public Foyer,
//    Park Tower UMEKITA GRANDTABLES (S2-S7), & 3F Enclosed V-Truss Skybridge
// ----------------------------------------------------------------------------

function buildGateTower3fIndoor(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  kit: ReturnType<typeof greeneryKit>,
) {
  const Y = GGO_SOUTH_3F_Y // 12
  const base = Y + 0.034
  const plaster = archPlasterMat()
  const jp = jrPbr()

  // 1. Gate Tower 3F Indoor + Open-Sky North Terrace Floor (y = 12.020, holes for 2F->3F esc & ggoLift)
  const gate3fFloorGeo = makeUpShape(GGO_GATE_3F_OUTLINE, [GATE_ESC_2TO3_HOLE, GATE_LIFT_HOLE])
  main.block(0, Y + 0.02, 0, 1, 1, 1, 0xe4dccf, pbr.champagneLimestone, 0, -halfPi, 0, gate3fFloorGeo)
  // Seal Gate Tower 2F->3F escalator well interlayer cleanly (11.43..11.98, strictly outside escalator)
  addWellCollar(main, {
    x0: GGO_SOUTH_ESCALATORS[0].well.u0 - 0.04,
    x1: GGO_SOUTH_ESCALATORS[0].well.u1 + 0.04,
    z0: GGO_SOUTH_ESCALATORS[0].well.v0 - 0.04,
    z1: GGO_SOUTH_ESCALATORS[0].well.v1 + 0.04,
    yLo: 11.43,
    yHi: 11.98,
    wallColor: 0xe8e0d2,
    trimColor: 0x4a423a,
    wallMaterial: plaster,
  })

  // 2. Gate Tower 3F Indoor Ceiling (STRICTLY u <= -19.4 ONLY — SOLID above ggoLift, 0 sky hole!)
  //    Leaves NE/east North Viewing Terrace & Outdoor Heated Infinity Pool (u > -19.4) 100% OPEN SKY!
  const gate3fCeilGeo = makeDownShape(GGO_GATE_3F_INDOOR_OUTLINE)
  main.block(0, 17.4, 0, 1, 1, 1, 0xeae3d7, pbr.matteWhiteCeiling, 0, halfPi, 0, gate3fCeilGeo)

  // Warm oak timber slat soffit over the lift & arrival hall (u in [-32,-19.6], v in [6.8,19.2])
  for (let su = -31.2; su <= -19.8; su += 0.42) {
    detail.block(su, 17.3, 12.8, 0.12, 0.14, 11.4, 0xd8b890, pbr.warmOak)
  }
  // Recessed warm coves & pinpoint downlights in indoor foyer
  detail.block(-34.0, 17.34, 19.1, 28.0, 0.045, 0.09, 0xffe4b0, glow)
  for (let u = -42; u <= -22; u += 5.0) {
    detail.block(u, 17.36, 25.0, 0.16, 0.024, 0.16, 0xffedd0, glow, 0, 0, 0, cylGeo)
  }

  // 3. Warm Vertical Oak-Slat Lift Lobby Feature Wall & Potted Palms (3f_onsen_ren_foyer_lift_05.png!)
  //    Strictly clear of ggoLift shaft u in [-23.2,-20.4], v in [10.7,13.5] and landing v = 9.21!
  for (let sv = 10.6; sv <= 18.8; sv += 0.24) {
    detail.block(-24.8, base + 2.6, sv, 0.08, 5.2, 0.12, 0xd6b488, pbr.warmOak)
  }
  // Potted sculptural palms/ficus cleanly IN FRONT of the oak-slat wall (u = -25.4, clear of arch wall!)
  // and framing the right edge of the backlit lotus crest (u = -36.2, v = 18.2)!
  for (const [pu, pv] of [
    [-25.4, 13.8],
    [-25.4, 17.4],
    [-36.2, 18.2],
  ] as const) {
    detail.block(pu, base + 0.34, pv, 0.56, 0.68, 0.56, 0xa8a49c, jp.flamedGranite, 0, 0, 0, cylGeo)
    detail.block(pu, base + 0.72, pv, 0.38, 0.48, 0.38, 0xd8ecc4, kit.mat, pu * 0.7, 0, 0, kit.trees[0])
  }

  // 4. Sculpted Cream-Plaster Rounded-Arch Portal at v = 19.8 (3f_onsen_ren_entrance_foyer_04.webp & 05.png!)
  //    Wide 6.0 m open center archway u in [-31.0, -25.0]
  main.block(-38.9, base + 2.68, 19.8, 15.8, 5.36, 0.88, 0xeae2d4, pbr.matteWhiteCeiling)
  main.block(-22.2, base + 2.68, 19.8, 5.6, 5.36, 0.88, 0xeae2d4, pbr.matteWhiteCeiling)
  // Upper spandrel above the 6.0 m arch [y = 16.08..17.40]
  main.block(-28.0, 16.74, 19.8, 6.04, 1.32, 0.88, 0xeae2d4, pbr.matteWhiteCeiling)
  // Smooth 16-segment curved cream-plaster arch shoulder haunches (R = 1.18 m, flush spandrel fills — ZERO blocky steps!)
  const archR = 1.18
  const archSegs = 16
  for (const dir of [-1, 1]) {
    const cx = -28.0 + dir * (3.0 - archR)
    const cy = 16.08 - archR
    for (let k = 0; k < archSegs; k++) {
      const a0 = (k / archSegs) * halfPi
      const a1 = ((k + 1) / archSegs) * halfPi
      const aMid = (a0 + a1) * 0.5
      // Horizontal slice filling solidly from curve point out to vertical jamb at x = -28 + dir*3.0
      const xCurve = cx + dir * Math.cos(aMid) * archR
      const y0 = cy + Math.sin(a0) * archR
      const y1 = cy + Math.sin(a1) * archR
      const sliceH = Math.max(0.03, y1 - y0 + 0.015)
      const jambX = -28.0 + dir * 3.0
      const sliceW = Math.max(0.04, Math.abs(jambX - xCurve))
      const sliceCx = (xCurve + jambX) * 0.5
      detail.block(sliceCx, (y0 + y1) * 0.5, 19.8, sliceW, sliceH, 0.88, 0xeae2d4, pbr.matteWhiteCeiling)
    }
  }
  // Iconic Backlit Halo "蓮 うめきた温泉" Crest mounted on the visible RIGHT cream arch pier (u = -33.2, v = 19.27)!
  main.block(-33.2, base + 2.55, 19.34, 3.56, 2.74, 0.08, 0xcfa978, pbr.brushedBronze)
  atlas.stamp('ren_lotus_portal', -33.2, base + 2.55, 19.27, pi, { w: 3.4, h: 2.6 })

  // 6 Subtle Wide Warm Limestone Threshold Step Bands + Tactile Strip inside the 6.0 m arch (flush y = 12.027!)
  detail.block(-28.0, Y + 0.027, 19.1, 5.4, 0.006, 0.34, 0xf0e6d2, jp.tactilePbr)
  for (let i = 0; i < 6; i++) {
    detail.block(-28.0, Y + 0.027, 19.65 + i * 0.44, 5.6, 0.006, 0.36, i % 2 === 0 ? 0xf0e9dc : 0xdad0be, pbr.travertine)
  }

  // Accessible Glass & Stainless-Steel Switchback Ramp Feature tucked cleanly on right/west flank (u in [-41,-32.2], v in [20.3,22.8])
  main.block(-36.6, base + 0.38, 21.55, 8.6, 0.76, 2.2, 0xe4dccf, pbr.champagneLimestone)
  addFramelessGlassRail(detail, pbr, -40.8, base + 0.76, 20.5, -32.4, 20.5, 1.05, 0xd8dce0)
  addFramelessGlassRail(detail, pbr, -40.8, base + 0.76, 22.6, -32.4, 22.6, 1.05, 0xd8dce0)

  // Floor directory stand beside escalator landing (u = -44.2, v = 18.8)
  detail.block(-44.2, base + 1.12, 18.95, 2.34, 2.24, 0.16, 0xe4e0da, pbr.darkCharcoalFrame)
  atlas.stamp('ren_directory', -44.2, base + 1.38, 18.84, pi, { w: 2.16, h: 1.52 })

  // 5. Double-Height Glazed Reception Atrium (u in [-46.8,-19.4], v in [20.4,34.5])
  //    a) Warm limestone reception desk (u in [-34.5,-26.5], v in [29.2,31.2]) with underside LED kick-cove
  main.block(-30.5, base + 0.52, 30.2, 7.8, 1.04, 1.72, 0xe4dac9, pbr.travertine)
  detail.block(-30.5, base + 1.06, 30.2, 7.92, 0.05, 1.84, 0xf2ebe0, pbr.champagneLimestone)
  detail.block(-30.5, base + 0.08, 29.3, 7.5, 0.04, 0.06, 0xffdca0, glow)
  //       Suspended brushed-bronze reception header bar anchored to the 17.4 ceiling
  detail.block(-30.5, base + 3.45, 31.26, 4.58, 0.88, 0.1, 0xe4ddd4, pbr.darkCharcoalFrame)
  for (const ru of [-32.4, -28.6]) {
    detail.pipe(ru, base + 3.88, 31.26, ru, 17.38, 31.26, 0.032, 0xc8a472, pbr.brushedBronze)
  }
  atlas.stamp('ren_reception_sign', -30.5, base + 3.45, 31.18, pi, { w: 4.4, h: 0.78 })

  //    b) Lush Living Vertical Green Wall behind reception desk (mossy forest backing + dense layered foliage!)
  main.block(-30.5, base + 2.65, 33.8, 13.4, 5.28, 0.44, 0x3f523a, pbr.matteWhiteCeiling)
  const rng = random(30315)
  for (let gu = -36.6; gu <= -24.4; gu += 0.72) {
    for (let gy = 12.9; gy <= 16.8; gy += 0.68) {
      const s = 0.72 + rng() * 0.42
      const greens = [0x86ba60, 0x5c9246, 0xa2cc72, 0x6ba150] as const
      detail.block(
        gu + (rng() - 0.5) * 0.24,
        gy + (rng() - 0.5) * 0.18,
        33.42,
        s * 1.15,
        s * 0.9,
        0.54,
        greens[Math.floor(rng() * greens.length)],
        kit.mat,
        rng() * pi,
        0,
        0,
        kit.shrubbery,
      )
    }
  }
  detail.block(-30.5, 17.15, 33.3, 12.6, 0.045, 0.08, 0xffe8ba, glow)

  //    c) Sleek Glass Spa Security Gates flanking reception desk (v = 30.2, blocking paid bathing/pool entry!)
  for (const [gu0, gu1] of [
    [-46.2, -34.8],
    [-26.2, -19.8],
  ] as const) {
    const count = Math.max(2, Math.floor((gu1 - gu0) / 1.45))
    for (let i = 0; i <= count; i++) {
      const gx = gu0 + (i * (gu1 - gu0)) / count
      detail.block(gx, base + 0.52, 30.2, 0.2, 1.04, 0.96, 0xe8e4de, pbr.darkCharcoalFrame)
      detail.block(gx, base + 1.06, 30.2, 0.14, 0.02, 0.28, 0x7fdcb0, glow)
      if (i < count) {
        const fx = gx + (gu1 - gu0) / count / 2
        detail.block(fx, base + 0.56, 30.2, (gu1 - gu0) / count - 0.26, 0.92, 0.036, 0xffffff, pbr.clearGlass)
      }
    }
  }
  detail.block(-40.5, base + 2.65, 30.16, 3.96, 0.74, 0.08, 0xe4e0da, pbr.darkCharcoalFrame)
  for (const ru of [-42.2, -38.8]) {
    detail.pipe(ru, base + 3.0, 30.16, ru, 17.38, 30.16, 0.028, 0xc8ced4, pbr.brushedAluminum)
  }
  atlas.stamp('ren_gates_notice', -40.5, base + 2.65, 30.08, pi, { w: 3.8, h: 0.66 })

  //    d) Closed west spa wall behind arrival hall (u = -46.8, v in [19.8, 44.6])
  main.block(-46.8, base + 2.68, 32.2, 0.5, 5.36, 24.8, 0xe2d8c9, pbr.travertine)

  //    e) Public Open-Sky North Viewing Terrace Spa Boundary Railing (v = 14.6, u in [-19.1, +1.2])
  //       Discreet 1.15 x 0.28 m side plaque offset at u = -16.4 near doorway -> 100% UNOBSTRUCTED pool sightline!
  addFramelessGlassRail(main, pbr, -19.0, base, 14.6, 1.1, 14.6, 1.15, 0xe4e2de)
  detail.block(-16.4, base + 0.88, 14.48, 1.24, 0.34, 0.05, 0xe4e0da, pbr.darkCharcoalFrame)
  atlas.stamp('ren_pool_notice', -16.4, base + 0.88, 14.42, pi, { w: 1.15, h: 0.28 })
}

function buildGateTower3fPoolAndExterior(
  ext: Batch,
  extDetail: Batch,
  renAtlas: OscSignAtlas,
  gtAtlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
) {
  const Y = GGO_SOUTH_3F_Y // 12
  const base = Y + 0.034
  const pf = GGO_GATE_3F_POOL_FRAME // centerU: -9.8, centerV: 27.6, yaw: -0.196
  const plaster = archPlasterMat()
  const jp = jrPbr()

  const poolPt = (lu: number, lv: number): Point => localPoint(pf.centerU, pf.centerV, pf.yaw, lu, lv)

  // 1. Outdoor Heated Twilight Infinity Pool & Terrace (100% OPEN SKY! Visible from 1F/2F Umekita Park & 3F!)
  //    a) Dark-stone poolside terrace deck paving (strictly v >= 14.7, aligned to pool frame)
  ext.block(pf.centerU, Y + 0.027, pf.centerV, 16.4, 0.008, 25.4, 0x3d3b38, pbr.travertine, pf.yaw)

  //    b) Luminous Electric-Sapphire Mosaic Infinity Pool Basin + Flush Weir Water (3f_onsen_ren_infinity_pool_twilight_06.jpg!)
  const basinU = 1.4
  const [floorU, floorV] = poolPt(basinU, 0)
  //       Vibrant deep-azure illuminated pool floor raised closer to water surface so sapphire glow shines at low viewing angles!
  ext.block(floorU, base + 0.24, floorV, pf.poolWidth, 0.44, pf.poolLength, 0x2478d2, jp.honedMarble, pf.yaw)
  //       Dark-cobalt mosaic rim curbs (height 0.58 -> top at base + 0.58)
  for (const dir of [-1, 1]) {
    const [cu, cv] = poolPt(basinU + dir * (pf.poolWidth * 0.5 + 0.16), 0)
    ext.block(cu, base + 0.29, cv, 0.32, 0.58, pf.poolLength + 0.6, 0x223448, jp.honedMarble, pf.yaw)
    // Bright sapphire underwater perimeter light ribbon right below the weir edge!
    const [lu, lv] = poolPt(basinU + dir * (pf.poolWidth * 0.5 - 0.1), 0)
    extDetail.block(lu, base + 0.5, lv, 0.1, 0.08, pf.poolLength - 0.3, 0x4ec4ff, glow, pf.yaw)
  }
  for (const endDir of [-1, 1]) {
    const [eu, ev] = poolPt(basinU, endDir * (pf.poolLength * 0.5 + 0.16))
    ext.block(eu, base + 0.29, ev, pf.poolWidth + 0.6, 0.58, 0.32, 0x223448, jp.honedMarble, pf.yaw)
    const [lu, lv] = poolPt(basinU, endDir * (pf.poolLength * 0.5 - 0.1))
    extDetail.block(lu, base + 0.5, lv, pf.poolWidth - 0.3, 0.08, 0.1, 0x4ec4ff, glow, pf.yaw)
  }
  //       Glowing underwater sapphire caustic ribbons across the illuminated basin (visible right over the rail!)
  for (let lv = -9.2; lv <= 9.2; lv += 2.3) {
    const [wu, wv] = poolPt(basinU, lv)
    extDetail.block(wu, base + 0.48, wv, pf.poolWidth - 0.9, 0.03, 0.28, 0x2d9cff, glow, pf.yaw)
  }
  for (const luOff of [-2.0, 0, 2.0]) {
    const [wu, wv] = poolPt(basinU + luOff, 0)
    extDetail.block(wu, base + 0.51, wv, 0.24, 0.025, pf.poolLength - 1.2, 0x2088ee, glow, pf.yaw)
  }
  //       Shimmering sapphire water top sheet flush with infinity weir (base + 0.575, clearGlass -> twilight reflections!)
  const [su, sv] = poolPt(basinU, 0)
  ext.block(su, base + 0.575, sv, pf.poolWidth - 0.02, 0.03, pf.poolLength - 0.02, 0x44b8ff, pbr.clearGlass, pf.yaw)

  //    c) Two Circular Mosaic Jet-Spa Bays (3f_onsen_ren_infinity_pool_twilight_06.jpg!)
  for (const [jLu, jLv, rad] of [
    [-2.4, -7.2, 2.3],
    [-2.4, 6.4, 2.1],
  ] as const) {
    const [ju, jv] = poolPt(jLu, jLv)
    ext.block(ju, base + 0.29, jv, rad * 2 + 0.36, 0.58, rad * 2 + 0.36, 0x203244, jp.honedMarble, 0, 0, 0, fineCylGeo)
    extDetail.block(ju, base + 0.51, jv, rad * 1.9, 0.05, rad * 1.9, 0x48c2ff, glow, 0, 0, 0, fineCylGeo)
    ext.block(ju, base + 0.575, jv, rad * 1.92, 0.03, rad * 1.92, 0x44b8ff, pbr.clearGlass, 0, 0, 0, fineCylGeo)
    // Brushed stainless-steel spa entry handrail
    const [ru, rv] = poolPt(jLu - rad * 0.72, jLv)
    extDetail.pipe(ru, base + 0.54, rv, ru, base + 1.34, rv, 0.05, 0xd8dce0, pbr.brushedAluminum)
    const [ru2, rv2] = poolPt(jLu - rad * 0.25, jLv)
    extDetail.pipe(ru, base + 1.34, rv, ru2, base + 1.34, rv2, 0.05, 0xd8dce0, pbr.brushedAluminum)
    extDetail.pipe(ru2, base + 0.54, rv2, ru2, base + 1.34, rv2, 0.05, 0xd8dce0, pbr.brushedAluminum)
  }

  //    d) Timber-Louvered Steel Swim-Up Bar Pergola + Glowing Travertine Bar (3f_onsen_ren_infinity_pool_twilight_06.jpg!)
  //       Positioned along the outer park-facing rim of the infinity pool!
  const barLu = basinU + pf.poolWidth * 0.5 + 1.35 // outer east rim
  const barLen = 11.4
  const [bu, bv] = poolPt(barLu, -2.2)
  //       Glowing honed cream travertine swim-up bar counter
  ext.block(bu, base + 0.58, bv, 1.35, 1.16, barLen, 0xe8dcc7, pbr.travertine, pf.yaw)
  const [glowU, glowV] = poolPt(barLu - 0.72, -2.2)
  extDetail.block(glowU, base + 1.06, glowV, 0.06, 0.05, barLen - 0.4, 0xffe2a8, glow, pf.yaw)
  //       Circular submerged swim-up bar stools in the sapphire water!
  for (let slv = -6.4; slv <= 2.2; slv += 1.72) {
    const [stu, stv] = poolPt(barLu - 1.35, slv)
    extDetail.block(stu, base + 0.54, stv, 0.62, 0.1, 0.62, 0x8090a2, jp.flamedGranite, 0, 0, 0, cylGeo)
    extDetail.pipe(stu, base + 0.24, stv, stu, base + 0.54, stv, 0.14, 0x2c343f, steel)
  }
  //       Dark-steel pergola columns & overhead warm-cedar louver slats (0xffffff x darkCharcoalFrame -> 0 black void!)
  for (const plv of [-7.6, -2.2, 3.2]) {
    const [cu, cv] = poolPt(barLu + 0.45, plv)
    ext.pipe(cu, base, cv, cu, Y + 3.25, cv, 0.16, 0xffffff, pbr.darkCharcoalFrame)
  }
  const [pu, pv] = poolPt(barLu - 0.1, -2.2)
  ext.block(pu, Y + 3.25, pv, 3.4, 0.18, barLen + 0.6, 0xffffff, pbr.darkCharcoalFrame, pf.yaw)
  for (let lv = -7.8; lv <= 3.6; lv += 0.48) {
    const [lu, lvv] = poolPt(barLu - 0.1, lv)
    extDetail.block(lu, Y + 3.44, lvv, 3.56, 0.16, 0.12, 0xd8b288, pbr.walnut, pf.yaw)
  }
  //       Warm pinpoint downlights under the swim-up pergola
  for (let lv = -6.8; lv <= 2.4; lv += 2.3) {
    const [lu, lvv] = poolPt(barLu - 0.3, lv)
    extDetail.block(lu, Y + 3.14, lvv, 0.16, 0.03, 0.16, 0xffe4ae, glow, 0, 0, 0, cylGeo)
  }

  //    e) Poolside Lounge Deck along Indoor Reception Wall (u in [-19.2,-15.2], v in [16.5,35.5])
  //       Narrow 2.2 m warm soffit awning hugging u = -19.4 ONLY (leaves entire pool deck 100% open sky!)
  ext.block(-18.2, 16.18, 26.2, 2.3, 0.24, 24.0, 0xe8e0d6, pbr.darkCharcoalFrame)
  for (let lv = 16.5; lv <= 36.5; lv += 3.2) {
    extDetail.block(-17.8, 16.04, lv, 0.14, 0.028, 0.14, 0xffe3a8, glow, 0, 0, 0, cylGeo)
  }
  //       6 Cream cushioned loungers with warm terracotta/orange accent pillows + woven round poufs
  for (let i = 0; i < 6; i++) {
    const lv = 17.5 + i * 3.1
    extDetail.block(-17.4, base + 0.26, lv, 1.85, 0.32, 0.78, 0xebe3d5, pbr.champagneLimestone)
    extDetail.block(-18.08, base + 0.52, lv, 0.46, 0.3, 0.72, 0xd87a42, plaster, 0, 0, 0.35)
    if (i % 2 === 0) {
      extDetail.block(-15.8, base + 0.22, lv + 1.2, 0.92, 0.44, 0.92, i === 0 ? 0x5c6066 : 0x7c5a46, plaster, 0, 0, 0, fineCylGeo)
    }
  }

  //    f) Frameless Clear-Glass Park-Edge Balustrade along Gate Tower 3F North & East Open Edges
  for (const edgeIdx of [2, 3, 4, 5, 6, 7]) {
    const [u0, v0] = GGO_GATE_3F_OUTLINE[edgeIdx]
    const [u1, v1] = GGO_GATE_3F_OUTLINE[(edgeIdx + 1) % GGO_GATE_3F_OUTLINE.length]
    addFramelessGlassRail(ext, pbr, u0, base, v0, u1, v1, 1.18, 0xe4e2de)
  }

  //    g) Gate Tower 3F Indoor-to-Pool Glazed Wall (u = -19.4) + Dark-Bronze 4F Spandrel + Backlit "蓮 うめきた温泉" Crest!
  //       Glazing along u = -19.4 (v in [14.0, 44.8], open doorway v in [9.6, 13.8] to North Viewing Terrace!)
  ext.block(-19.4, base + 2.32, 29.4, 0.06, 4.64, 30.8, 0xffffff, pbr.clearGlass)
  for (let gv = 14.0; gv <= 44.8; gv += 2.8) {
    extDetail.block(-19.4, base + 2.32, gv, 0.14, 4.7, 0.12, 0xffffff, pbr.darkCharcoalFrame)
  }
  //       Dark-bronze 4F spandrel belt [y = 16.45, 17.98] seamlessly meeting 4F+ PLATEAU Gate Office (y = 18.0)!
  ext.block(-19.4, 17.22, 28.8, 0.34, 1.54, 32.8, 0xe4ddd4, pbr.darkCharcoalFrame)
  //       Horizontal louver fin texture along the dark-bronze spandrel (3f_onsen_ren_infinity_pool_twilight_06.jpg!)
  for (const fy of [16.62, 16.92, 17.22, 17.52, 17.82]) {
    extDetail.block(-19.22, fy, 28.8, 0.06, 0.05, 32.6, 0x564f49, steel)
  }
  //       Hero Backlit White "蓮 うめきた温泉" Crest facing +u East toward Infinity Pool & Umekita Park!
  renAtlas.stamp('ren_exterior_crest', -19.15, 17.2, 26.2, halfPi, { w: 8.4, h: 1.35 })

  //    h) Exterior roof cap over Gate Tower 3F INDOOR wing ONLY (u <= -19.4, y = 17.95, 0 roof over pool!)
  const gate3fRoofCap = makeUpShape(GGO_GATE_3F_INDOOR_OUTLINE)
  ext.block(0, 17.95, 0, 1, 1, 1, 0x787c84, jp.flamedGranite, 0, -halfPi, 0, gate3fRoofCap)

  //    i) Exterior 3F Curtain Wall around Gate Tower indoor north/west edges (edge 0 split for 3F Skybridge)
  wallRuns([...GGO_GATE_3F_INDOOR_OUTLINE], (mx, mz, yaw, len, edgeIdx) => {
    if (edgeIdx === 3) return // u = -19.4 handled above
    if (edgeIdx === 0) {
      // Split around 3F Skybridge opening u in [-39.4, -32.6]
      const [u0, v0] = GGO_GATE_3F_INDOOR_OUTLINE[0]
      const [u1, v1] = GGO_GATE_3F_INDOOR_OUTLINE[1]
      const du = u1 - u0
      for (const [a, b] of [
        [0, (-39.4 - u0) / du],
        [(-32.6 - u0) / du, 1],
      ] as const) {
        if (b - a < 0.02) continue
        const su = u0 + du * ((a + b) * 0.5)
        const sv = v0 + (v1 - v0) * ((a + b) * 0.5)
        ext.block(su, 15.0, sv, (b - a) * len, 5.9, 0.06, 0xffffff, pbr.clearGlass, yaw)
        ext.block(su, 17.45, sv, (b - a) * len, 1.05, 0.24, 0xe8e0d6, pbr.darkCharcoalFrame, yaw)
      }
      return
    }
    ext.block(mx, 15.0, mz, len, 5.9, 0.06, 0xffffff, pbr.clearGlass, yaw)
    ext.block(mx, 17.45, mz, len, 1.05, 0.24, 0xe8e0d6, pbr.darkCharcoalFrame, yaw)
  })

  // 2. Park Tower 3F Exterior Curtain Wall & Parapet (y = 12..19.48 -> seamlessly meets PLATEAU y = 19.5!)
  const park3fRoofCap = makeUpShape(GGO_PARK_3F_OUTLINE)
  ext.block(0, 19.45, 0, 1, 1, 1, 0x787c84, jp.flamedGranite, 0, -halfPi, 0, park3fRoofCap)
  wallRuns([...GGO_PARK_3F_OUTLINE], (mx, mz, yaw, len, edgeIdx) => {
    if (edgeIdx === 9) {
      // Split around 3F Skybridge mouth u in [-51.4, -45.6]
      const [u0, v0] = GGO_PARK_3F_OUTLINE[9]
      const [u1, v1] = GGO_PARK_3F_OUTLINE[10]
      const du = u1 - u0
      const tLo = Math.min((-51.4 - u0) / du, (-45.6 - u0) / du)
      const tHi = Math.max((-51.4 - u0) / du, (-45.6 - u0) / du)
      for (const [a, b] of [
        [0, tLo],
        [tHi, 1],
      ] as const) {
        if (b - a < 0.02) continue
        const su = u0 + du * ((a + b) * 0.5)
        const sv = v0 + (v1 - v0) * ((a + b) * 0.5)
        ext.block(su, 15.1, sv, (b - a) * len, 6.1, 0.06, 0xffffff, pbr.clearGlass, yaw)
        ext.block(su, 18.6, sv, (b - a) * len, 1.75, 0.28, 0xffffff, pbr.darkCharcoalFrame, yaw)
      }
      return
    }
    ext.block(mx, 15.1, mz, len, 6.1, 0.06, 0xffffff, pbr.clearGlass, yaw)
    ext.block(mx, 18.6, mz, len, 1.75, 0.28, 0xffffff, pbr.darkCharcoalFrame, yaw)
    const mullions = Math.max(2, Math.floor(len / 3.2))
    const [u0, v0] = GGO_PARK_3F_OUTLINE[edgeIdx]
    const [u1, v1] = GGO_PARK_3F_OUTLINE[(edgeIdx + 1) % GGO_PARK_3F_OUTLINE.length]
    for (let i = 1; i < mullions; i++) {
      const t = i / mullions
      extDetail.block(
        u0 + (u1 - u0) * t,
        15.1,
        v0 + (v1 - v0) * t,
        0.1,
        6.1,
        0.14,
        0xffffff,
        pbr.darkCharcoalFrame,
        yaw,
      )
    }
  })

  // 3. Exterior Backlit "RUTH'S CHRIS STEAK HOUSE" Sign on Park Tower 3F above 1F-2F ZARA (1f_parktower_zara_facade_01.jpg!)
  //    South-facing above ZARA (edge 4->5: [6.8,-11.6]->[-28.5,-13.1], facing +v courtyard/park) & East-facing ([8.0,-43.4]->[6.8,-11.6])
  ext.block(-9.8, 16.45, -12.08, 11.6, 1.48, 0.08, 0xe0d8d0, pbr.darkCharcoalFrame, -0.041)
  gtAtlas.stamp('p3_s4_ruthschris_ext', -9.8, 16.45, -12.0, -0.041, { w: 11.4, h: 1.38 })
  ext.block(7.5, 16.45, -24.5, 11.6, 1.48, 0.08, 0xe0d8d0, pbr.darkCharcoalFrame, halfPi + 0.038)
  gtAtlas.stamp('p3_s4_ruthschris_ext', 7.58, 16.45, -24.5, halfPi + 0.038, { w: 11.4, h: 1.38 })
}

function buildParkTower3fGrandtables(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
) {
  const Y = GGO_SOUTH_3F_Y // 12
  const base = Y + 0.034

  // 1. Warm Matte Sandstone Floor Tiles (y = 12.020, holes for 2F->3F esc well & ggoParkTowerLift!)
  const park3fFloorGeo = makeUpShape(GGO_PARK_3F_OUTLINE, [PARK_ESC_2TO3_HOLE, PARK_LIFT_HOLE])
  main.block(0, Y + 0.02, 0, 1, 1, 1, 0xdfd5c5, pbr.travertine, 0, -halfPi, 0, park3fFloorGeo)

  // Subtle dark-bronze promenade border lines framing the UMEKITA GRANDTABLES dining spine (y = 12.027)
  detail.block(-24.0, Y + 0.027, -23.6, 36.0, 0.006, 0.08, 0x5c4c3c, pbr.brushedBronze)
  detail.block(-24.0, Y + 0.027, -29.6, 36.0, 0.006, 0.08, 0x5c4c3c, pbr.brushedBronze)

  // 2. Warm-Cream Matte Ceiling (y = 17.40, SOLID above ggoParkTowerLift — ZERO sky hole!)
  //    Uses matteWhiteCeiling x 0xe6ddd0 (NEVER double-darkened black!)
  const park3fCeilGeo = makeDownShape(GGO_PARK_3F_OUTLINE)
  main.block(0, 17.4, 0, 1, 1, 1, 0xe6ddd0, pbr.matteWhiteCeiling, 0, halfPi, 0, park3fCeilGeo)

  // Signature Ebony Wood-Slat Accent Ceiling Bands over the restaurant fronts (3f_parktower_grandtables_ruthschris_01.jpg!)
  // Uses matteWhiteCeiling x 0x453b34 & walnut x 0xb89a7e -> rich warm ebony, zero black glare!
  for (const bv of [-22.6, -30.8]) {
    main.block(-24.0, 17.24, bv, 44.0, 0.22, 2.2, 0x453b34, pbr.matteWhiteCeiling)
    detail.block(-24.0, 17.12, bv + (bv < -26 ? 1.05 : -1.05), 43.8, 0.04, 0.08, 0xffd794, glow)
    for (let u = -44.0; u <= -4.0; u += 1.4) {
      detail.block(u, 17.11, bv, 0.08, 0.04, 2.05, 0xb89a7e, pbr.walnut)
    }
  }
  // Pinpoint warm downlights down the warm-cream promenade ceiling
  for (let u = -46.0; u <= -8.0; u += 4.2) {
    detail.block(u, 17.36, -26.5, 0.14, 0.024, 0.14, 0xffe9c2, glow, 0, 0, 0, cylGeo)
  }
  for (let v = -40.0; v <= -14.0; v += 4.6) {
    detail.block(-48.5, 17.36, v, 0.14, 0.024, 0.14, 0xffe9c2, glow, 0, 0, 0, cylGeo)
  }

  // Hero UMEKITA GRANDTABLES Promenade Portal Arch Banner facing visitors arriving from the 3F Skybridge
  main.block(-44.6, 16.2, -26.5, 0.24, 1.06, 6.6, 0xe4ddd4, pbr.darkCharcoalFrame)
  atlas.stamp('gt_header', -44.76, 16.2, -26.5, -halfPi, { w: 6.4, h: 0.9 })
  atlas.stamp('gt_header', -44.44, 16.2, -26.5, halfPi, { w: 6.4, h: 0.9 })

  // 3. Six Fine-Dining Storefronts (S2-S7) & Non-Public Nursery
  for (const shop of GGO_SOUTH_UPPER_SHOPS) {
    if (shop.y === 12) buildStorefront(main, detail, atlas, pbr, shop)
  }

  // 4. North Back-of-House Architectural Wall (matte champagne limestone + bronze reveal)
  main.block(-55.4, base + 2.68, -50.0, 36.4, 5.36, 7.2, 0xd8cfc0, pbr.champagneLimestone)
  main.block(-24.2, base + 2.68, -50.6, 24.2, 5.36, 6.0, 0xd8cfc0, pbr.champagneLimestone)

  // 5. Park Tower 3F Hanging Wayfinding Sign near Skybridge & Lift
  umedaHangingSign(detail, {
    x: -48.5,
    y: 15.65,
    z: -17.5,
    w: 5.2,
    h: 0.84,
    rot: 0,
    ceilingY: 17.32,
    theme: 'grandGreen',
    front: { jp: 'うめきたグランドテーブルズ · 3F 飲食', en: 'UMEKITA GRANDTABLES · S2–S7', arrow: 'up' },
    back: { jp: 'ゲートタワー · うめきた温泉 蓮', en: 'Gate Tower · Umekita Onsen Ren', arrow: 'up' },
    name: 'Grand Green South 3F Park Tower arrival',
  })
}

function buildSouth3fSkybridge(
  ext: Batch,
  extDetail: Batch,
  pbr: OscRetailPbrPalette,
) {
  const Y = GGO_SOUTH_3F_Y // 12
  const base = Y + 0.034

  // 1. Bridge Floor Overlay (y = 12.024 -> disjoint from 12.020 tower slabs!) + Interior Ceiling (17.25) + Roof Cap (17.60)
  const bridgeFloorGeo = makeUpShape(GGO_SOUTH_3F_BRIDGE_SHELL)
  ext.block(0, Y + 0.024, 0, 1, 1, 1, 0xdcd7ce, pbr.champagneLimestone, 0, -halfPi, 0, bridgeFloorGeo)

  const bridgeCeilGeo = makeDownShape(GGO_SOUTH_3F_BRIDGE_SHELL)
  ext.block(0, 17.25, 0, 1, 1, 1, 0xe4e0d8, pbr.matteWhiteCeiling, 0, halfPi, 0, bridgeCeilGeo)

  const bridgeRoofGeo = makeUpShape(GGO_SOUTH_3F_BRIDGE_SHELL)
  ext.block(0, 17.6, 0, 1, 1, 1, 0x787c84, jrPbr().flamedGranite, 0, -halfPi, 0, bridgeRoofGeo)

  // 2. Enclosed Diagonal Dark-Steel V-Truss Glazing, Underside Fascia (11.55..11.98 -> clear above 2F 11.34!),
  //    Warm Linear Ceiling Coves, & Slatted Timber Benches
  wallRuns([...GGO_SOUTH_3F_BRIDGE_SHELL], (mx, mz, yaw, len, edgeIdx) => {
    if (edgeIdx !== 1 && edgeIdx !== 3) return
    const [u0, v0] = GGO_SOUTH_3F_BRIDGE_SHELL[edgeIdx]
    const [u1, v1] = GGO_SOUTH_3F_BRIDGE_SHELL[(edgeIdx + 1) % 4]
    const inward = -1

    // Lower deck edge fascia beam [11.55, 11.98] & upper cornice beam [17.16, 17.60]
    ext.block(mx, 11.76, mz, len, 0.42, 0.34, 0xe8e0d6, pbr.darkCharcoalFrame, yaw)
    ext.block(mx, 17.38, mz, len, 0.44, 0.34, 0xe8e0d6, pbr.darkCharcoalFrame, yaw)
    // Clear glazing wall [12.14, 17.16]
    ext.block(mx, base + 2.54, mz, len, 5.02, 0.045, 0xffffff, pbr.clearGlass, yaw)
    // Continuous warm linear ceiling cove inside bridge
    const [cu, cv] = localPoint(mx, mz, yaw, 0, inward * 0.36)
    extDetail.block(cu, 17.18, cv, len - 0.3, 0.048, 0.09, 0xffe4b2, glow, yaw)

    // Diagonal dark-steel V-truss struts + tucked slatted benches (strictly inside side-wall clearance!)
    const bays = Math.max(5, Math.floor(len / 4.2))
    for (let i = 0; i < bays; i++) {
      const t0 = i / bays
      const t1 = (i + 1) / bays
      const tMid = (t0 + t1) * 0.5
      const p0u = u0 + (u1 - u0) * t0
      const p0v = v0 + (v1 - v0) * t0
      const pMu = u0 + (u1 - u0) * tMid
      const pMv = v0 + (v1 - v0) * tMid
      const p1u = u0 + (u1 - u0) * t1
      const p1v = v0 + (v1 - v0) * t1
      const [a0u, a0v] = localPoint(p0u, p0v, yaw, 0, inward * 0.14)
      const [aMu, aMv] = localPoint(pMu, pMv, yaw, 0, inward * 0.14)
      const [a1u, a1v] = localPoint(p1u, p1v, yaw, 0, inward * 0.14)
      ext.pipe(a0u, base, a0v, aMu, 17.18, aMv, 0.15, 0xffffff, pbr.darkCharcoalFrame)
      ext.pipe(aMu, 17.18, aMv, a1u, base, a1v, 0.15, 0xffffff, pbr.darkCharcoalFrame)
      if (i > 0 && i < bays - 1) {
        const [bu, bv] = localPoint(pMu, pMv, yaw, 0, inward * 0.25)
        extDetail.block(bu, base + 0.42, bv, 1.75, 0.07, 0.3, 0xd8b890, pbr.warmOak, yaw)
        extDetail.block(bu, base + 0.2, bv, 1.4, 0.36, 0.24, 0xffffff, pbr.darkCharcoalFrame, yaw)
      }
    }
  })

  // 3. Double-Sided Hung Dark Wayfinding Signs inside 3F Skybridge (3f_onsen_ren_entrance_03.webp!)
  const bridgeYaw = Math.atan2(-48.5 - -35.9, -11.75 - 10.7) // points Gate -> Park (~-2.63 rad)
  for (const frac of [0.28, 0.72]) {
    const su = -35.9 + (-48.5 - -35.9) * frac
    const sv = 10.7 + (-11.75 - 10.7) * frac
    umedaHangingSign(extDetail, {
      x: su,
      y: 15.72,
      z: sv,
      w: 4.9,
      h: 0.84,
      rot: bridgeYaw + pi,
      ceilingY: 17.2,
      theme: 'grandGreen',
      front: {
        jp: 'パークタワー · うめきたグランドテーブルズ · にじいろ保育園',
        en: 'Park Tower · UMEKITA GRANDTABLES',
        arrow: 'up',
      },
      back: {
        jp: 'ゲートタワー · うめきた温泉 蓮 Wellbeing Park',
        en: 'Gate Tower · Umekita Onsen Ren',
        arrow: 'up',
      },
      name: `Grand Green South 3F Skybridge sign ${frac < 0.5 ? 'south' : 'north'}`,
    })
  }
}

// ----------------------------------------------------------------------------
// 6. Root Entry Point: ggoSouthUpperArt(scene) -> (p: Pos) => void
// ----------------------------------------------------------------------------

function localGroup(scene: T.Scene, name: string): T.Group {
  const g = new T.Group()
  g.name = name
  g.position.set(southSite.x, 0, southSite.z)
  g.rotation.y = southSite.yaw
  scene.add(g)
  return g
}

function worldBounds(points: readonly Point[]): { x0: number; x1: number; z0: number; z1: number } {
  let x0 = Infinity
  let x1 = -Infinity
  let z0 = Infinity
  let z1 = -Infinity
  for (const [u, v] of points) {
    const [wx, wz] = localPoint(southSite.x, southSite.z, southSite.yaw, u, v)
    if (wx < x0) x0 = wx
    if (wx > x1) x1 = wx
    if (wz < z0) z0 = wz
    if (wz > z1) z1 = wz
  }
  return { x0, x1, z0, z1 }
}

export function ggoSouthUpperArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const kit = greeneryKit(scene)
  const { parkLower, onsenRen, grandtables } = buildAtlases()

  // Park Tower 1F Groups (y = 0)
  const park1fMain = localGroup(scene, 'GGO South Park Tower 1F Main')
  const park1fDetail = localGroup(scene, 'GGO South Park Tower 1F Detail')
  const b1Main = new Batch(park1fMain)
  const b1Detail = new Batch(park1fDetail)
  buildParkTower1f(b1Main, b1Detail, parkLower, pbr, kit)
  b1Main.finish(140)
  b1Detail.finish(85)

  // Park Tower 2F Groups (y = 6)
  const park2fMain = localGroup(scene, 'GGO South Park Tower 2F Main')
  const park2fDetail = localGroup(scene, 'GGO South Park Tower 2F Detail')
  const b2Main = new Batch(park2fMain)
  const b2Detail = new Batch(park2fDetail)
  buildParkTower2f(b2Main, b2Detail, parkLower, pbr, kit)
  b2Main.finish(140)
  b2Detail.finish(85)
  // Flush Park Tower 1F-2F packed atlas into a dedicated 1F+2F shared carrier visible across 1F & 2F
  const parkLowerSigns = localGroup(scene, 'GGO South Park Tower 1F-2F Signs')
  parkLower.flush(parkLowerSigns, 110)

  // South 3F Indoor Groups (y = 12): Gate Tower S1 Ren Foyer + Park Tower UMEKITA GRANDTABLES
  const south3fMain = localGroup(scene, 'GGO South 3F Indoor Main')
  const south3fDetail = localGroup(scene, 'GGO South 3F Indoor Detail')
  const b3Main = new Batch(south3fMain)
  const b3Detail = new Batch(south3fDetail)
  buildGateTower3fIndoor(b3Main, b3Detail, onsenRen, pbr, kit)
  buildParkTower3fGrandtables(b3Main, b3Detail, grandtables, pbr)
  b3Main.finish(150)
  b3Detail.finish(95)

  // Exterior & Park-Visible Group (visible from Umekita Park y = 0, 6, 12 within 260 m!):
  // Outdoor Heated Twilight Infinity Pool, 3F Curtain Walls, Exterior Ruth's Chris, & 3F Skybridge
  const extMain = localGroup(scene, 'GGO South 3F Pool & Exterior Main')
  const extDetail = localGroup(scene, 'GGO South 3F Pool & Exterior Detail')
  const bExtMain = new Batch(extMain)
  const bExtDetail = new Batch(extDetail)
  buildGateTower3fPoolAndExterior(bExtMain, bExtDetail, onsenRen, grandtables, pbr)
  buildSouth3fSkybridge(bExtMain, bExtDetail, pbr)
  bExtMain.finish(260)
  bExtDetail.finish(180)
  // Flush 3F atlases into extMain so exterior backlit Ren crest & Ruth's Chris shine from Umekita Park!
  onsenRen.flush(extMain, 240)
  grandtables.flush(extMain, 240)

  // Visibility guards (strict per-floor culling + park-visible infinity pool / exterior)
  const parkBox = worldBounds(parkTower)
  const south3fBox = worldBounds([...GGO_GATE_3F_OUTLINE, ...GGO_PARK_3F_OUTLINE])

  const update1f = oscFloorVisibility({
    floorY: GGO_SOUTH_1F_Y,
    ...parkBox,
    pad: 75,
    dy: 6.8,
    detailPad: 55,
    detailDy: 4.8,
  }).attach(park1fMain, park1fDetail)

  const update2f = oscFloorVisibility({
    floorY: GGO_SOUTH_2F_Y,
    ...parkBox,
    pad: 75,
    dy: 6.8,
    detailPad: 55,
    detailDy: 4.8,
  }).attach(park2fMain, park2fDetail)

  const updateLowerSigns = visibleNear(
    parkLowerSigns,
    (p) =>
      p.y >= -2.0 &&
      p.y <= 11.8 &&
      p.x >= parkBox.x0 - 75 &&
      p.x <= parkBox.x1 + 75 &&
      p.z >= parkBox.z0 - 75 &&
      p.z <= parkBox.z1 + 75,
  )

  const update3f = oscFloorVisibility({
    floorY: GGO_SOUTH_3F_Y,
    ...south3fBox,
    pad: 90,
    dy: 6.8,
    detailPad: 65,
    detailDy: 4.8,
  }).attach(south3fMain, south3fDetail)

  // Infinity pool, backlit white Ren crest, exterior Ruth's Chris & 3F Skybridge stay visible from Umekita Park (y = 0, 6, 12)!
  const extCheck = (p: Pos) =>
    p.y >= -2.5 &&
    p.y <= 48.0 &&
    p.x >= south3fBox.x0 - 240 &&
    p.x <= south3fBox.x1 + 240 &&
    p.z >= south3fBox.z0 - 240 &&
    p.z <= south3fBox.z1 + 240
  const updateExtMain = visibleNear(extMain, extCheck)
  const updateExtDetail = visibleNear(
    extDetail,
    (p) =>
      p.y >= -2.5 &&
      p.y <= 34.0 &&
      p.x >= south3fBox.x0 - 180 &&
      p.x <= south3fBox.x1 + 180 &&
      p.z >= south3fBox.z0 - 180 &&
      p.z <= south3fBox.z1 + 180,
  )

  return (p: Pos) => {
    update1f(p)
    update2f(p)
    updateLowerSigns(p)
    update3f(p)
    updateExtMain(p)
    updateExtDetail(p)
  }
}
