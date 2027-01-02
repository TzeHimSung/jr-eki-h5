import * as T from 'three'
import { Batch, glow, label, random, steel } from '../../../../core/art.ts'
import type { Point, Pos } from '../../../../core/world.ts'
import type { Ink } from '../../signage/index.ts'
import {
  drawOscFascia,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
  type OscRetailPbrPalette,
} from '../oscSharedArt.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import {
  KITTE_4F_Y,
  KITTE_5F_Y,
  KITTE_6F_Y,
  KITTE_ATRIUM_VOID,
  KITTE_UPPER_OUTLINE,
  kitteUpperEscalators,
  kitteUpperFixtures,
  kitteUpperShops,
  type KitteFaceDir,
  type KitteUpperFixtureSpec,
  type KitteUpperShopSpec,
} from './kitteUpperLayout.ts'

// ============================================================================
// Phase 2 — KITTE Osaka 4F Dining & AxCROSS (y = 18), 5F Fine Dining (y = 22),
// and 6F SkyシアターMBS / GiGO Arcade Café Osaka / STARBUCKS (y = 26).
//
// 4K Rendering, VRAM & Contract Guarantees:
//   - Strictly 3 packed OscSignAtlas sheets (1 for 4F + AxCROSS, 1 for 5F fine
//     dining, 1 for 6F Sky Theater MBS / GiGO / Starbucks / hanging wayfinding;
//     each <= 2048 x 1600, FrontSide, <= 12% aspect error, 0 bare numbers
//     36-46 or 56-58 in signMeta.texts, cleanly disposed via resetArt()).
//   - ZERO new WebGL shader programs: uses ONLY oscRetailPbr(), OscSignAtlas,
//     and core/art.ts (solid, steel, glow). NEVER imports core/art.ts glass or
//     railing (which are DoubleSide).
//   - ZERO DoubleSide materials anywhere.
//   - ZERO coplanar / z-fighting overlaps:
//       * Floor overlays (ShapeGeometry, +Y) at y + 0.020, cleanly cut around
//         all 3 escalator wells, 4F Atrium void, and kitteLift shaft monolith.
//       * Disjoint floor accent inlays strictly at [y + 0.024, y + 0.030].
//       * All shop/wall/fixture bases start at y + 0.034.
//       * Adjacent shops inset 0.03 m on all sides with recessed joint trims.
//       * Proud signs >= 0.025 m ahead of backing face.
//       * 4F Atrium soffit cap (y = 21.85) lives in atriumEdgeGroup so 1F–4F
//         visitors looking up see the finished 5F soffit + lighting track rig.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const fineCylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 28)
const sphereGeo = new T.SphereGeometry(0.5, 16, 12)

// Lift shaft cutout box for floor overlays (strictly inside @u2-shell-lift's kitteLift shaft)
const LIFT_HOLE: Point[] = [
  [-236.44, 98.12],
  [-233.16, 98.12],
  [-233.16, 100.88],
  [-236.44, 100.88],
]

function rectRing(x0: number, x1: number, z0: number, z1: number): Point[] {
  return [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ]
}

function makeUpShape(ring: readonly Point[], holes: readonly (readonly Point[])[] = []): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)))
  for (const h of holes) shape.holes.push(new T.Path(h.map(([x, z]) => new T.Vector2(x, -z))))
  return new T.ShapeGeometry(shape)
}

function makeDownShape(ring: readonly Point[], holes: readonly (readonly Point[])[] = []): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, z)))
  for (const h of holes) shape.holes.push(new T.Path(h.map(([x, z]) => new T.Vector2(x, z))))
  return new T.ShapeGeometry(shape)
}

/** Strictly FrontSide frameless clear-glass balustrade (0 DoubleSide, 0 coplanar). */
function addFramelessGlassRail(
  b: Batch,
  pbr: OscRetailPbrPalette,
  x0: number,
  y: number,
  z0: number,
  x1: number,
  z1: number,
  height = 1.1,
) {
  const len = Math.hypot(x1 - x0, z1 - z0)
  if (len < 0.05) return
  const yaw = Math.atan2(z0 - z1, x1 - x0)
  const cx = (x0 + x1) * 0.5
  const cz = (z0 + z1) * 0.5
  // Base aluminum shoe [y + 0.034, y + 0.122]
  b.block(cx, y + 0.078, cz, len, 0.088, 0.092, 0xd8dce0, pbr.brushedAluminum, yaw)
  // Clear glass sheet [y + 0.126, y + height - 0.044]
  const glassH = height - 0.17
  b.block(cx, y + 0.126 + glassH * 0.5, cz, len - 0.02, glassH, 0.036, 0xffffff, pbr.clearGlass, yaw)
  // Slim brushed stainless top handrail [y + height - 0.04, y + height]
  b.block(cx, y + height - 0.02, cz, len + 0.02, 0.04, 0.056, 0xdce0e5, pbr.brushedAluminum, yaw)
  // Minimal vertical glass joint clamps proud of glass thickness
  const count = Math.max(2, Math.ceil(len / 2.2))
  for (let i = 0; i <= count; i++) {
    const t = i / count
    const px = x0 + (x1 - x0) * t
    const pz = z0 + (z1 - z0) * t
    b.block(px, y + 0.126 + glassH * 0.5, pz, 0.034, glassH - 0.01, 0.052, 0xbec5cc, steel, yaw)
  }
}

function faceParams(f: KitteFaceDir): { rot: number; nx: number; nz: number } {
  switch (f) {
    case 'south':
      return { rot: 0, nx: 0, nz: 1 }
    case 'north':
      return { rot: pi, nx: 0, nz: -1 }
    case 'east':
      return { rot: halfPi, nx: 1, nz: 0 }
    case 'west':
      return { rot: -halfPi, nx: -1, nz: 0 }
  }
}

// ----------------------------------------------------------------------------
// 1. Packed Upper-Floor Signage Atlases (Strictly 3 Sheets <= 2048 x 1600)
// ----------------------------------------------------------------------------

function drawStarbucksSirenCrest(c: Ink, w: number, h: number) {
  c.fillStyle = '#00704a'
  c.fillRect(0, 0, w, h)
  const cx = w * 0.5
  const cy = h * 0.5
  const r = Math.min(w, h) * 0.48
  c.strokeStyle = '#f5f8f5'
  c.lineWidth = r * 0.065
  c.beginPath()
  c.arc(cx, cy, r * 0.86, 0, pi * 2)
  c.stroke()
  c.fillStyle = '#f5f8f5'
  c.beginPath()
  c.arc(cx, cy - r * 0.14, r * 0.18, 0, pi * 2)
  c.fill()
  c.fillStyle = '#00704a'
  c.beginPath()
  c.arc(cx, cy - r * 0.14, r * 0.105, 0, pi * 2)
  c.fill()
  c.fillStyle = '#f5f8f5'
  for (const s of [-1, 0, 1]) {
    c.beginPath()
    c.moveTo(cx + s * r * 0.16, cy - r * 0.34)
    c.lineTo(cx + s * r * 0.08, cy - r * 0.58)
    c.lineTo(cx, cy - r * 0.34)
    c.closePath()
    c.fill()
  }
  c.strokeStyle = '#f5f8f5'
  c.lineWidth = r * 0.06
  for (const s of [-1, 1]) {
    for (const k of [0.22, 0.38, 0.54]) {
      c.beginPath()
      c.moveTo(cx + s * r * k, cy - r * 0.05)
      c.quadraticCurveTo(cx + s * r * (k + 0.12), cy + r * 0.24, cx + s * r * (k - 0.08), cy + r * 0.54)
      c.stroke()
    }
  }
  label(c, 'COFFEE', cx, cy + r * 0.72, r * 0.21, '#f5f8f5', 760, 'center', r * 1.1)
}

function drawAsanohaStrip(c: Ink, w: number, h: number) {
  c.fillStyle = '#485468'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = 'rgba(218, 228, 240, 0.56)'
  c.lineWidth = 2
  const step = Math.max(36, Math.round(h * 0.48))
  for (let y = -step; y <= h + step; y += step) {
    for (let x = -step; x <= w + step; x += step) {
      const cx = x + step * 0.5
      const cy = y + step * 0.5
      const r = step * 0.5
      c.beginPath()
      for (let i = 0; i < 6; i++) {
        const a = (i * pi) / 3
        c.moveTo(cx, cy)
        c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
      }
      c.moveTo(cx + r, cy)
      for (let i = 1; i <= 6; i++) {
        const a = (i * pi) / 3
        c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
      }
      c.stroke()
    }
  }
}

function drawAxCrossCausticMural(c: Ink, w: number, h: number) {
  const bg = c.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#0a1322')
  bg.addColorStop(0.5, '#0e1d34')
  bg.addColorStop(1, '#09111f')
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)

  // Luminous radial blue water-light pools
  const rng = random(193904)
  for (let i = 0; i < 14; i++) {
    const px = w * (0.06 + rng() * 0.88)
    const py = h * (0.2 + rng() * 0.6)
    const rad = h * (0.22 + rng() * 0.34)
    const rg = c.createRadialGradient(px, py, 0, px, py, rad)
    rg.addColorStop(0, 'rgba(98, 206, 255, 0.52)')
    rg.addColorStop(0.5, 'rgba(32, 128, 224, 0.24)')
    rg.addColorStop(1, 'rgba(10, 24, 52, 0)')
    c.fillStyle = rg
    c.fillRect(px - rad, py - rad, rad * 2, rad * 2)
  }

  // Organic interlaced electric-blue & white caustic web waves (4f_axcross_preserved_digital_gallery.jpg)
  const nodes: [number, number][] = []
  const cols = 14
  const rows = 5
  for (let r = 0; r <= rows; r++) {
    for (let col = 0; col <= cols; col++) {
      const jx = (col / cols) * w + (col > 0 && col < cols ? (rng() - 0.5) * (w / cols) * 0.72 : 0)
      const jy = h * (0.1 + (r / rows) * 0.8) + (rng() - 0.5) * (h / rows) * 0.55
      nodes.push([jx, jy])
    }
  }
  const idx = (r: number, col: number) => r * (cols + 1) + col
  for (const [stroke, lw] of [
    ['rgba(54, 174, 255, 0.36)', 10],
    ['rgba(130, 224, 255, 0.66)', 4.5],
    ['rgba(235, 250, 255, 0.88)', 1.8],
  ] as const) {
    c.strokeStyle = stroke
    c.lineWidth = lw
    c.beginPath()
    for (let r = 0; r <= rows; r++) {
      for (let col = 0; col < cols; col++) {
        const [x0, y0] = nodes[idx(r, col)]
        const [x1, y1] = nodes[idx(r, col + 1)]
        const mx = (x0 + x1) * 0.5
        const my = (y0 + y1) * 0.5 + (rng() - 0.5) * 18
        c.moveTo(x0, y0)
        c.quadraticCurveTo(mx, my, x1, y1)
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col <= cols; col++) {
        const [x0, y0] = nodes[idx(r, col)]
        const [x1, y1] = nodes[idx(r + 1, col)]
        const mx = (x0 + x1) * 0.5 + (rng() - 0.5) * 20
        const my = (y0 + y1) * 0.5
        c.moveTo(x0, y0)
        c.quadraticCurveTo(mx, my, x1, y1)
      }
    }
    c.stroke()
  }
  // Bright caustic intersection glints
  for (let i = 0; i < nodes.length; i += 3) {
    const [nx, ny] = nodes[i]
    const g = c.createRadialGradient(nx, ny, 0, nx, ny, 22)
    g.addColorStop(0, 'rgba(255, 255, 255, 0.92)')
    g.addColorStop(0.35, 'rgba(130, 228, 255, 0.45)')
    g.addColorStop(1, 'rgba(60, 150, 255, 0)')
    c.fillStyle = g
    c.fillRect(nx - 22, ny - 22, 44, 44)
  }
}

function createKitteUpperAtlases() {
  // ---- Atlas 1: 4F Dining Ring & AxCROSS (<= 2048 x 1536) ----
  const atlas4f = new OscSignAtlas({
    name: 'KITTE 4F Dining & AxCROSS Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1536,
    pxPerMeter: 115,
    maxPanelW: 860,
    maxPanelH: 380,
    lit: true,
    theme: 'kitte',
  })

  for (const s of kitteUpperShops.filter((x) => x.y === KITTE_4F_Y)) {
    const span = s.front === 'north' || s.front === 'south' ? s.x1 - s.x0 : s.z1 - s.z0
    const w = Math.min(5.2, Math.max(3.2, span * 0.46))
    const h = 0.78
    if (s.style === 'daruma') {
      atlas4f.addPanel(
        s.id,
        w,
        h,
        (c, cw, ch) => {
          // Red & white vertical stripe backdrop + bold crimson Daruma centerpiece
          const stripes = 22
          const sw = cw / stripes
          for (let i = 0; i < stripes; i++) {
            c.fillStyle = i % 2 === 0 ? '#a81d22' : '#f7f3ea'
            c.fillRect(i * sw, 0, sw + 0.5, ch)
          }
          c.fillStyle = '#8f171b'
          c.fillRect(cw * 0.14, ch * 0.1, cw * 0.72, ch * 0.8)
          c.strokeStyle = '#f8e3a0'
          c.lineWidth = 4
          c.strokeRect(cw * 0.14 + 3, ch * 0.1 + 3, cw * 0.72 - 6, ch * 0.8 - 6)
          label(c, '串かつだるま', cw * 0.5, ch * 0.44, ch * 0.4, '#ffffff', 840, 'center', cw * 0.66)
          label(c, 'OSAKA SHINSEKAI DARUMA', cw * 0.5, ch * 0.77, ch * 0.17, '#ffe7a6', 640, 'center', cw * 0.66)
        },
        { texts: ['串かつだるま', 'OSAKA SHINSEKAI DARUMA'] },
      )
    } else if (s.style === 'kawahara') {
      atlas4f.addPanel(
        s.id,
        w,
        h,
        (c, cw, ch) => {
          const grad = c.createLinearGradient(0, 0, cw, 0)
          grad.addColorStop(0, '#694122')
          grad.addColorStop(0.5, '#8a5931')
          grad.addColorStop(1, '#633c1e')
          c.fillStyle = grad
          c.fillRect(0, 0, cw, ch)
          c.strokeStyle = '#e8cba0'
          c.lineWidth = 4
          c.strokeRect(5, 5, cw - 10, ch - 10)
          label(c, 'うなぎ川はら', cw * 0.5, ch * 0.43, ch * 0.44, '#fffaf0', 820, 'center', cw * 0.86)
          label(c, 'UNAGI KAWAHARA', cw * 0.5, ch * 0.78, ch * 0.18, '#f0d8b2', 600, 'center', cw * 0.86)
        },
        { texts: ['うなぎ川はら', 'UNAGI KAWAHARA'] },
      )
    } else {
      atlas4f.addPanel(
        s.id,
        w,
        h,
        (c, cw, ch) =>
          drawOscFascia(c, cw, ch, {
            title: s.name,
            sub: s.sub,
            bg: s.fasciaBg,
            fg: s.fasciaFg,
            accent: s.accent,
          }),
        { texts: [s.name, s.sub] },
      )
    }
  }

  atlas4f.addPanel('kawaharaAsanoha', 5.8, 0.78, drawAsanohaStrip, { texts: [] })
  atlas4f.addPanel('axCrossMural', 6.0, 2.5, drawAxCrossCausticMural, {
    pxPerMeter: 130,
    texts: ['AxCROSS'],
  })
  atlas4f.addPanel(
    'axCrossCaption',
    2.4,
    0.64,
    (c, w, h) => {
      c.fillStyle = '#182230'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#6ecbff'
      c.fillRect(0, 0, w, 5)
      label(c, 'AxCROSS  ·  KITTE OSAKA 4F', w * 0.5, h * 0.36, h * 0.28, '#f5fbff', 760, 'center', w * 0.9)
      label(c, '1939 旧大阪中央郵便局 保存空間デジタルギャラリー', w * 0.5, h * 0.74, h * 0.19, '#b8e0f8', 560, 'center', w * 0.92)
    },
    { texts: ['AxCROSS', 'KITTE OSAKA 4F', '旧大阪中央郵便局'] },
  )

  // ---- Atlas 2: 5F Fine Dining (<= 2048 x 1536) ----
  const atlas5f = new OscSignAtlas({
    name: 'KITTE 5F Fine Dining Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1536,
    pxPerMeter: 115,
    maxPanelW: 860,
    maxPanelH: 380,
    lit: true,
    theme: 'kitte',
  })

  for (const s of kitteUpperShops.filter((x) => x.y === KITTE_5F_Y)) {
    const span = s.front === 'north' || s.front === 'south' ? s.x1 - s.x0 : s.z1 - s.z0
    const w = Math.min(5.2, Math.max(3.2, span * 0.44))
    const h = 0.76
    atlas5f.addPanel(
      s.id,
      w,
      h,
      (c, cw, ch) =>
        drawOscFascia(c, cw, ch, {
          title: s.name,
          sub: s.sub,
          bg: s.fasciaBg,
          fg: s.fasciaFg,
          accent: s.accent,
        }),
      { texts: [s.name, s.sub] },
    )
  }

  // Signature Tsukada crisp white calligraphy noren (5f_fine_dining_corridor_tsukada.jpg)
  atlas5f.addPanel(
    'tsukadaNoren',
    2.6,
    1.32,
    (c, w, h) => {
      c.fillStyle = '#f5f2ea'
      c.fillRect(0, 0, w, h)
      // Subtle vertical noren slit dividers
      c.fillStyle = '#d5cfc2'
      c.fillRect(w * 0.25, h * 0.16, 3, h * 0.84)
      c.fillRect(w * 0.75, h * 0.16, 3, h * 0.84)
      // Bold hand-brushed black ink circle emblem
      c.strokeStyle = '#1b1a18'
      c.lineWidth = Math.max(8, h * 0.055)
      c.beginPath()
      c.arc(w * 0.5, h * 0.48, h * 0.34, 0.2, pi * 1.92)
      c.stroke()
      label(c, 'つかだ', w * 0.5, h * 0.49, h * 0.25, '#191816', 840, 'center', w * 0.42)
      label(c, 'SUKIYAKI SHABU-SHABU', w * 0.5, h * 0.88, h * 0.11, '#3a3732', 640, 'center', w * 0.6)
    },
    { texts: ['つかだ', 'SUKIYAKI SHABU-SHABU'] },
  )

  // Signature DON BAO vertical cyan-white glowing lightbox blade sign
  atlas5f.addPanel(
    'donBaoBlade',
    0.58,
    1.8,
    (c, w, h) => {
      c.fillStyle = '#102433'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#8ef0ff'
      c.lineWidth = 6
      c.strokeRect(6, 6, w - 12, h - 12)
      const chars = ['東', '寶', 'D', 'O', 'N', 'B', 'A', 'O']
      for (let i = 0; i < chars.length; i++) {
        const y = h * (0.12 + i * 0.108)
        label(c, chars[i], w * 0.5, y, w * (i < 2 ? 0.58 : 0.42), i < 2 ? '#ffffff' : '#bdf6ff', 800, 'center', w * 0.76)
      }
    },
    { texts: ['東寶', 'DON BAO'] },
  )

  atlas5f.addPanel(
    'kagayaNoren',
    2.2,
    1.22,
    (c, w, h) => {
      c.fillStyle = '#202b3c'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#d9bc7e'
      c.lineWidth = 4
      c.strokeRect(12, 12, w - 24, h - 24)
      label(c, '加賀屋', w * 0.5, h * 0.46, h * 0.34, '#f8f0dc', 800, 'center', w * 0.8)
      label(c, '日本料理  ·  能登和倉', w * 0.5, h * 0.78, h * 0.15, '#e2c98e', 580, 'center', w * 0.82)
    },
    { texts: ['加賀屋', '日本料理'] },
  )

  // ---- Atlas 3: 6F SkyシアターMBS, GiGO Arcade Café, STARBUCKS & Wayfinding (<= 2048 x 1536) ----
  const atlas6f = new OscSignAtlas({
    name: 'KITTE 6F Sky Theater GiGO Starbucks Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1536,
    pxPerMeter: 112,
    maxPanelW: 860,
    maxPanelH: 380,
    lit: true,
    theme: 'kitte',
  })

  for (const s of kitteUpperShops.filter((x) => x.y === KITTE_6F_Y)) {
    const span = s.front === 'north' || s.front === 'south' ? s.x1 - s.x0 : s.z1 - s.z0
    const w = Math.min(4.6, Math.max(2.8, span * 0.5))
    const h = 0.74
    atlas6f.addPanel(
      s.id,
      w,
      h,
      (c, cw, ch) =>
        drawOscFascia(c, cw, ch, {
          title: s.name,
          sub: s.sub,
          bg: s.fasciaBg,
          fg: s.fasciaFg,
          accent: s.accent,
        }),
      { texts: [s.name, s.sub] },
    )
  }

  // SkyシアターMBS branding, CAFE bar, 1-4扉 auditorium portals, poster & lockers
  atlas6f.addPanel(
    'skyTheaterTitle',
    5.6,
    0.92,
    (c, w, h) => {
      c.fillStyle = '#f5f6f8'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#2c82c9'
      c.fillRect(0, h - 8, w, 8)
      // Stylized sky-wave mark
      c.strokeStyle = '#2c82c9'
      c.lineWidth = 5
      c.beginPath()
      c.arc(w * 0.1, h * 0.5, h * 0.3, pi * 0.85, pi * 2.1)
      c.stroke()
      label(c, 'SkyシアターMBS', w * 0.54, h * 0.44, h * 0.44, '#18222e', 820, 'center', w * 0.76)
      label(c, 'SKY THEATER MBS  ·  6F FOYER', w * 0.54, h * 0.79, h * 0.18, '#4a6078', 620, 'center', w * 0.76)
    },
    { texts: ['SkyシアターMBS', 'SKY THEATER MBS', '6F FOYER'] },
  )

  atlas6f.addPanel(
    'skyCafeHeader',
    3.0,
    0.62,
    (c, w, h) => {
      c.fillStyle = '#f4f3ef'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#24292e'
      c.fillRect(0, h - 5, w, 5)
      label(c, 'CAFE', w * 0.5, h * 0.42, h * 0.44, '#1d2228', 800, 'center', w * 0.85)
      label(c, 'SkyシアターMBS  DRINK & SNACK', w * 0.5, h * 0.78, h * 0.2, '#5a626b', 580, 'center', w * 0.88)
    },
    { texts: ['CAFE', 'SkyシアターMBS'] },
  )

  for (const doorNum of [1, 2, 3, 4] as const) {
    atlas6f.addPanel(
      `skyDoor${doorNum}`,
      1.3,
      0.46,
      (c, w, h) => {
        c.fillStyle = '#22262b'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#6cb359'
        c.fillRect(0, 0, w * 0.08, h)
        label(c, `${doorNum}扉`, w * 0.34, h * 0.52, h * 0.54, '#ffffff', 820, 'center', w * 0.42)
        label(c, '1階席', w * 0.74, h * 0.38, h * 0.26, '#e5f0e2', 640, 'center', w * 0.42)
        label(c, 'TICKET', w * 0.74, h * 0.72, h * 0.2, '#b9c8b4', 560, 'center', w * 0.42)
      },
      { texts: [`${doorNum}扉`, '1階席'] },
    )
  }

  atlas6f.addPanel(
    'skyPoster',
    1.1,
    1.56,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, '#132a4a')
      grad.addColorStop(0.55, '#1f4f82')
      grad.addColorStop(1, '#0e1828')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#f2d388'
      c.lineWidth = 4
      c.strokeRect(10, 10, w - 20, h - 20)
      c.fillStyle = 'rgba(255, 224, 150, 0.2)'
      c.beginPath()
      c.arc(w * 0.5, h * 0.42, w * 0.32, 0, pi * 2)
      c.fill()
      label(c, 'SkyシアターMBS', w * 0.5, h * 0.16, h * 0.068, '#ffe7a6', 760, 'center', w * 0.84)
      label(c, 'WINTER STAGE', w * 0.5, h * 0.42, h * 0.082, '#ffffff', 820, 'center', w * 0.84)
      label(c, 'OSAKA PREMIERE', w * 0.5, h * 0.54, h * 0.056, '#bfe4ff', 640, 'center', w * 0.84)
      label(c, 'KITTE OSAKA 6F', w * 0.5, h * 0.84, h * 0.052, '#d8e6f4', 600, 'center', w * 0.84)
    },
    { texts: ['SkyシアターMBS', 'WINTER STAGE', 'KITTE OSAKA 6F'] },
  )

  atlas6f.addPanel(
    'skyLockersSign',
    2.2,
    0.46,
    (c, w, h) => {
      c.fillStyle = '#202429'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#6cb359'
      c.fillRect(0, h - 4, w, 4)
      label(c, 'コインロッカー · 化粧室', w * 0.5, h * 0.38, h * 0.32, '#ffffff', 740, 'center', w * 0.9)
      label(c, 'COIN LOCKERS · RESTROOMS', w * 0.5, h * 0.74, h * 0.22, '#cfd6de', 560, 'center', w * 0.9)
    },
    { texts: ['コインロッカー', 'COIN LOCKERS'] },
  )

  // GiGO Arcade Café Osaka dual matte-black yellow-underline portal signage + bar & arcade screens
  atlas6f.addPanel(
    'gigoPortalFascia',
    5.8,
    0.92,
    (c, w, h) => {
      c.fillStyle = '#121418'
      c.fillRect(0, 0, w, h)
      label(c, 'GiGO Arcade Café', w * 0.5, h * 0.36, h * 0.38, '#ffffff', 840, 'center', w * 0.92)
      label(c, 'Osaka', w * 0.5, h * 0.69, h * 0.28, '#f5f7fa', 780, 'center', w * 0.8)
      // Iconic crisp bright-yellow horizontal underline bar (6f_gigo_arcade_cafe_dual_frontage.jpg)
      c.fillStyle = '#f8dc24'
      c.fillRect(w * 0.04, h * 0.88, w * 0.92, Math.max(4, h * 0.06))
    },
    { texts: ['GiGO Arcade Café', 'Osaka'] },
  )

  atlas6f.addPanel(
    'gigoPillLogo',
    1.1,
    0.46,
    (c, w, h) => {
      c.fillStyle = '#121418'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#0e6cf0'
      c.fillRect(w * 0.1, h * 0.14, w * 0.8, h * 0.72)
      label(c, 'GiGO', w * 0.5, h * 0.54, h * 0.5, '#ffffff', 860, 'center', w * 0.7)
    },
    { texts: ['GiGO'] },
  )

  atlas6f.addPanel(
    'gigoBarMenu',
    3.2,
    0.94,
    (c, w, h) => {
      c.fillStyle = '#181a1e'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#f8dc24'
      c.fillRect(0, 0, w, h * 0.07)
      label(c, 'GiGO ARCADE BAR & CAFE MENU', w * 0.5, h * 0.21, h * 0.15, '#ffe875', 760, 'center', w * 0.9)
      const cols = [
        ['CRAFT BEER', 'IPA Draft', 'Osaka Lager', 'Highball'],
        ['HOT FOOD', 'Curry Rice', 'Crispy Fries', 'Smash Burger'],
        ['COCKTAILS', 'Neon Blue', 'Yuzu Fizz', 'Espresso Tonic'],
      ]
      for (let i = 0; i < 3; i++) {
        const x = w * (0.06 + i * 0.31)
        label(c, cols[i][0], x, h * 0.42, h * 0.11, '#5cd6ff', 740, 'left', w * 0.28)
        for (let r = 1; r < 4; r++) {
          label(c, cols[i][r], x, h * (0.44 + r * 0.145), h * 0.095, '#ece9e1', 540, 'left', w * 0.28)
        }
      }
    },
    { texts: ['GiGO ARCADE BAR', 'CRAFT BEER', 'COCKTAILS'] },
  )

  atlas6f.addPanel(
    'gigoCraneHeader',
    4.2,
    0.54,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, w, 0)
      grad.addColorStop(0, '#0945d8')
      grad.addColorStop(0.5, '#0eb8ff')
      grad.addColorStop(1, '#0945d8')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      label(c, 'GiGO Arcade Café  ·  UFO CATCHER', w * 0.5, h * 0.54, h * 0.44, '#ffffff', 820, 'center', w * 0.92)
    },
    { texts: ['GiGO Arcade Café', 'UFO CATCHER'] },
  )

  atlas6f.addPanel(
    'gigoArcadeScreen',
    1.6,
    0.96,
    (c, w, h) => {
      c.fillStyle = '#0c1022'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#ff44cc'
      c.lineWidth = 4
      c.strokeRect(8, 8, w - 16, h - 16)
      c.strokeStyle = '#3be8ff'
      c.lineWidth = 3
      c.strokeRect(18, 18, w - 36, h - 36)
      label(c, 'PONG  ·  DARTS  ·  PINBALL', w * 0.5, h * 0.34, h * 0.19, '#6cf2ff', 800, 'center', w * 0.84)
      label(c, 'PLAY & DRINK', w * 0.5, h * 0.68, h * 0.24, '#ff7ee2', 820, 'center', w * 0.82)
    },
    { texts: ['PONG', 'DARTS', 'PINBALL'] },
  )

  // STARBUCKS 6F olive-green wordmark, siren crest & triple chalkboard menu
  atlas6f.addPanel(
    'sbxWordmark',
    4.2,
    0.66,
    (c, w, h) => {
      c.fillStyle = '#3a4228'
      c.fillRect(0, 0, w, h)
      label(c, 'STARBUCKS', w * 0.5, h * 0.54, h * 0.54, '#f8f6ef', 820, 'center', w * 0.9)
    },
    { texts: ['STARBUCKS'] },
  )
  atlas6f.addPanel('sbxSirenCrest', 0.92, 0.92, drawStarbucksSirenCrest, { texts: ['STARBUCKS COFFEE'] })
  atlas6f.addPanel(
    'sbxChalkMenu',
    2.8,
    1.04,
    (c, w, h) => {
      c.fillStyle = '#1b1f1e'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#00704a'
      c.fillRect(0, 0, w, h * 0.08)
      label(c, 'STARBUCKS COFFEE  ·  KITTE 6F', w * 0.05, h * 0.22, h * 0.15, '#f6f3eb', 740, 'left', w * 0.9)
      const cols = [
        ['ESPRESSO', 'Caffe Latte', 'Cappuccino', 'Flat White'],
        ['FRAPPUCCINO', 'Matcha Cream', 'Caramel', 'Dark Mocha'],
        ['PASTRY', 'Butter Croissant', 'Scone', 'Sandwich'],
      ]
      for (let i = 0; i < 3; i++) {
        const x = w * (0.05 + i * 0.31)
        label(c, cols[i][0], x, h * 0.44, h * 0.11, '#d8be80', 740, 'left', w * 0.28)
        for (let r = 1; r < 4; r++) {
          label(c, cols[i][r], x, h * (0.46 + r * 0.145), h * 0.09, '#e5e2d9', 540, 'left', w * 0.28)
        }
      }
    },
    { texts: ['STARBUCKS COFFEE', 'KITTE 6F'] },
  )

  // Hanging black-on-white / white-on-black 6F concourse wayfinding signs (6f_gigo_arcade_cafe_dual_frontage.jpg)
  atlas6f.addPanel(
    'wayfinding6fElev',
    3.4,
    0.64,
    (c, w, h) => {
      c.fillStyle = '#17191d'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#ffffff'
      c.fillRect(w * 0.48, h * 0.14, 3, h * 0.72)
      label(c, '←  P  B3–6F', w * 0.24, h * 0.42, h * 0.34, '#ffffff', 800, 'center', w * 0.42)
      label(c, 'エレベーター · 駐車場', w * 0.24, h * 0.76, h * 0.2, '#d4dae2', 580, 'center', w * 0.42)
      label(c, '喫煙室 · 化粧室  →', w * 0.74, h * 0.42, h * 0.3, '#ffffff', 760, 'center', w * 0.44)
      label(c, 'SMOKING · NURSING · WC', w * 0.74, h * 0.76, h * 0.18, '#d4dae2', 560, 'center', w * 0.44)
    },
    { texts: ['P B3–6F', 'エレベーター', '喫煙室', '化粧室'] },
  )

  atlas6f.addPanel(
    'wayfinding6fSky',
    2.8,
    0.58,
    (c, w, h) => {
      c.fillStyle = '#17191d'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#ffffff'
      c.fillRect(w * 0.52, h * 0.14, 3, h * 0.72)
      label(c, '←  GiGO · 5F', w * 0.26, h * 0.44, h * 0.32, '#ffffff', 760, 'center', w * 0.44)
      label(c, 'ARCADE · ESCALATOR', w * 0.26, h * 0.77, h * 0.18, '#cfd6de', 560, 'center', w * 0.44)
      label(c, 'SkyシアターMBS  →', w * 0.76, h * 0.44, h * 0.3, '#ffffff', 780, 'center', w * 0.44)
      label(c, 'SKY THEATER · STARBUCKS', w * 0.76, h * 0.77, h * 0.17, '#cfd6de', 560, 'center', w * 0.44)
    },
    { texts: ['GiGO', 'SkyシアターMBS', 'STARBUCKS'] },
  )

  return { atlas4f, atlas5f, atlas6f }
}

// ----------------------------------------------------------------------------
// 2. Reusable Architectural Storefront Builder (Disjoint Tiers, 0 Coplanar)
// ----------------------------------------------------------------------------

function buildStorefront(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  s: KitteUpperShopSpec,
) {
  const baseY = s.y + 0.034
  const topY = s.y + s.height
  const H = topY - baseY
  const inset = 0.035
  const x0 = s.x0 + inset
  const x1 = s.x1 - inset
  const z0 = s.z0 + inset
  const z1 = s.z1 - inset
  const w = x1 - x0
  const d = z1 - z0
  const cx = (x0 + x1) * 0.5
  const cz = (z0 + z1) * 0.5

  // Style-specific architectural shell tint & material
  const isDark =
    s.style === 'darkYakiniku' ||
    s.style === 'yakisugi' ||
    s.style === 'kohaku' ||
    s.style === 'benjamin' ||
    s.style === 'fineSlate' ||
    s.style === 'ramenBar' ||
    s.style === 'boxCafe' ||
    s.style === 'facilityPortal'
  const isLight = s.style === 'clinicWhite' || s.style === 'dressyCafe' || s.style === 'tsumugi'
  const coreMat = isDark ? pbr.darkCharcoalFrame : isLight ? pbr.champagneLimestone : pbr.walnut
  const coreTint = isDark ? 0x262422 : isLight ? 0xf3eee6 : 0x86674c

  main.block(cx, baseY + H * 0.5, cz, w, H, d, coreTint, coreMat)

  const dressFace = (face: KitteFaceDir, primary: boolean) => {
    const { rot, nx, nz } = faceParams(face)
    const span = face === 'north' || face === 'south' ? w : d
    const halfDepth = face === 'north' || face === 'south' ? d * 0.5 : w * 0.5
    const fx = cx + nx * halfDepth
    const fz = cz + nz * halfDepth
    const tx = nz // tangent vector along face
    const tz = -nx

    const put = (
      u: number,
      wy: number,
      out: number,
      bw: number,
      bh: number,
      bd: number,
      tint: number,
      mat: T.Material,
    ) => {
      main.block(fx + tx * u + nx * out, wy, fz + tz * u + nz * out, bw, bh, bd, tint, mat, rot)
    }
    const putDet = (
      u: number,
      wy: number,
      out: number,
      bw: number,
      bh: number,
      bd: number,
      tint: number,
      mat: T.Material,
    ) => {
      detail.block(fx + tx * u + nx * out, wy, fz + tz * u + nz * out, bw, bh, bd, tint, mat, rot)
    }

    const fasciaH = 0.84
    const fasciaY = topY - fasciaH * 0.5 - 0.04
    const lowerTop = fasciaY - fasciaH * 0.5 - 0.02

    // Proud upper fascia carrier plate & stamped OscSignAtlas sign
    put(0, fasciaY, 0.016, span - 0.06, fasciaH, 0.02, isLight ? 0xdad3c8 : 0x24201e, steel)
    if (primary) {
      const m = atlas.getPanel(s.id)
      const signW = Math.min(span - 0.3, m.worldW)
      const signH = (signW / m.worldW) * m.worldH
      atlas.stamp(s.id, fx + nx * 0.036, fasciaY, fz + nz * 0.036, rot, { w: signW, h: signH })
    }

    // Warm architectural wash strip under fascia (proud of fascia bottom, disjoint Y!)
    putDet(0, lowerTop + 0.004, 0.03, span - 0.18, 0.028, 0.024, 0xffe4b2, glow)

    // Bespoke hero shopfront craft per iconic tenant!
    if (s.style === 'daruma' && primary) {
      // 4F 串かつだるま: Contiguous crimson/white vertical bulkhead stripes + navy noren + dark subway-brick knee wall + cozy open kitchen!
      const brickH = 1.02
      put(0, baseY + brickH * 0.5, 0.03, span - 0.12, brickH, 0.048, 0x26292e, pbr.darkCharcoalFrame)
      for (let r = 0; r < 5; r++) {
        putDet(0, baseY + 0.16 + r * 0.19, 0.058, span - 0.18, 0.012, 0.008, 0x44484e, steel)
      }
      // Cozy recessed open-kitchen interior behind glass (warm amber timber, counter rail & slim top cove — NO blown white glow!)
      const winH = lowerTop - (baseY + brickH) - 0.36
      const winY = baseY + brickH + 0.02 + winH * 0.5
      put(0, winY, 0.016, span - 0.48, winH, 0.02, 0xd8a66e, pbr.warmOak)
      putDet(0, baseY + brickH + 0.24, 0.032, span - 0.56, 0.12, 0.014, 0x7a4e2c, pbr.walnut)
      putDet(0, winY + winH * 0.5 - 0.04, 0.032, span - 0.56, 0.042, 0.014, 0xffe0a4, glow)
      for (const lp of [-3.4, 0, 3.4]) {
        putDet(lp, winY + winH * 0.28, 0.034, 0.16, 0.16, 0.12, 0xffdca0, glow)
      }
      put(0, winY, 0.046, span - 0.44, winH, 0.022, 0xffffff, pbr.clearGlass)
      // Navy fabric noren valance across top of open counter
      put(0, lowerTop - 0.17, 0.058, span - 0.24, 0.3, 0.024, 0x1d314d, archPlasterMat())
      for (let i = -4; i <= 4; i++) {
        putDet(i * (span * 0.095), lowerTop - 0.17, 0.074, 0.02, 0.28, 0.01, 0xf2eee4, archPlasterMat())
      }
      // Contiguous red & white vertical bulkhead stripes (pitch === stripeW -> ZERO black gaps!)
      const stripeSpan = span - 0.12
      const nStripes = 34
      const stripeW = stripeSpan / nStripes
      for (let i = 0; i < nStripes; i++) {
        const u = ((i + 0.5) / nStripes - 0.5) * stripeSpan
        if (Math.abs(u) < 2.55) continue
        putDet(u, fasciaY, 0.032, stripeW, fasciaH - 0.04, 0.014, i % 2 === 0 ? 0xa81d22 : 0xf4efe5, archPlasterMat())
      }
    } else if (s.style === 'kawahara' && primary) {
      // 4F うなぎ川はら: Blue-grey asanoha bulkhead + warm honey-oak kumiko vertical slats + cozy foyer + white linen noren!
      atlas.stamp('kawaharaAsanoha', fx - tx * 3.8 + nx * 0.032, fasciaY, fz - tz * 3.8 + nz * 0.032, rot, {
        w: 3.6,
        h: 0.78,
      })
      atlas.stamp('kawaharaAsanoha', fx + tx * 3.8 + nx * 0.032, fasciaY, fz + tz * 3.8 + nz * 0.032, rot, {
        w: 3.6,
        h: 0.78,
      })
      // Flanking warm honey-oak kumiko slatted panels
      for (const side of [-1, 1]) {
        const segCenter = side * (span * 0.34)
        const segW = span * 0.28
        put(segCenter, baseY + (lowerTop - baseY) * 0.5, 0.026, segW, lowerTop - baseY - 0.04, 0.04, 0xdfba8e, pbr.warmOak)
        for (let k = -4; k <= 4; k++) {
          putDet(
            segCenter + k * (segW / 9.5),
            baseY + (lowerTop - baseY) * 0.5,
            0.056,
            0.05,
            lowerTop - baseY - 0.1,
            0.034,
            0xb88450,
            pbr.warmOak,
          )
        }
      }
      // Central cozy warm-plaster doorway with timber reception desk, slim top cove & crisp ivory noren curtain
      const doorW = span * 0.34
      const doorH = lowerTop - baseY - 0.06
      put(0, baseY + doorH * 0.5, 0.016, doorW, doorH, 0.018, 0xe8d5b8, pbr.travertine)
      putDet(0, baseY + 0.52, 0.032, doorW * 0.7, 0.94, 0.016, 0x9c6e42, pbr.warmOak)
      putDet(0, lowerTop - 0.88, 0.032, doorW - 0.16, 0.042, 0.014, 0xffe4b2, glow)
      put(0, lowerTop - 0.44, 0.054, doorW, 0.82, 0.024, 0xf8f4ea, archPlasterMat())
    } else if (s.style === 'tsukada' && primary) {
      // 5F すき焼 しゃぶしゃぶ つかだ: Natural honey-oak portal + warm plaster foyer + iconic huge white calligraphy noren!
      const doorH = lowerTop - baseY - 0.04
      put(0, baseY + doorH * 0.5, 0.02, span - 0.14, doorH, 0.032, 0xd8b182, pbr.warmOak)
      // Warm champagne-plaster recessed doorway with dark timber interior sill & slim top cove glow (0 blown white!)
      put(0, baseY + doorH * 0.46, 0.042, 4.4, doorH - 0.2, 0.016, 0xe8d8be, pbr.champagneLimestone)
      putDet(0, baseY + 0.48, 0.056, 3.8, 0.86, 0.014, 0x7c5436, pbr.walnut)
      putDet(0, lowerTop - 1.44, 0.056, 4.1, 0.042, 0.012, 0xffe0a8, glow)
      // Iconic hanging white calligraphy noren panel
      put(0, lowerTop - 0.72, 0.072, 2.74, 1.38, 0.024, 0xebe6db, archPlasterMat())
      atlas.stamp('tsukadaNoren', fx + nx * 0.092, lowerTop - 0.72, fz + nz * 0.092, rot, { w: 2.6, h: 1.32 })
      // Fine vertical oak louvers flanking the portal
      for (const side of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          const u = side * (2.6 + i * 0.42)
          if (Math.abs(u) > span * 0.47) continue
          putDet(u, baseY + doorH * 0.5, 0.054, 0.055, doorH - 0.08, 0.042, 0xc99c6d, pbr.warmOak)
        }
      }
    } else if (s.style === 'donBao' && primary) {
      // 5F 東寶 DON BAO: Warm timber portal, rich crimson-mahogany lantern interior & perpendicular cyan vertical blade sign!
      const doorH = lowerTop - baseY - 0.12
      put(0, baseY + doorH * 0.5, 0.02, span - 0.6, doorH, 0.02, 0x9b462d, pbr.warmOak)
      putDet(0, baseY + 0.56, 0.034, span - 0.9, 0.96, 0.014, 0x562c1f, pbr.walnut)
      putDet(0, lowerTop - 0.14, 0.036, span - 0.8, 0.045, 0.014, 0xffcc80, glow)
      // Warm red-amber interior Chinese lanterns glowing softly behind glass
      for (const lu of [-2.4, 0, 2.4]) {
        putDet(lu, lowerTop - 0.52, 0.036, 0.28, 0.34, 0.12, 0xffba66, glow)
      }
      put(0, baseY + doorH * 0.5, 0.05, span - 0.54, doorH, 0.022, 0xffffff, pbr.clearGlass)
      // Heavy warm timber framing piers
      for (const side of [-1, 1]) {
        put(side * (span * 0.46), baseY + doorH * 0.5, 0.056, 0.42, doorH + 0.08, 0.08, 0xc89968, pbr.warmOak)
      }
      // Iconic vertical electric-cyan neon lightbox blade sign mounted PERPENDICULAR (±X) above walking headroom!
      const bladeU = span * 0.45
      const bladeY = baseY + 2.52
      const bx = fx + tx * bladeU + nx * 0.41
      const bz = fz + tz * bladeU + nz * 0.41
      // Slim dark steel mounting bracket clear of corner pier (+0.096) & blade (+0.15)
      main.block(fx + tx * bladeU + nx * 0.12, bladeY, fz + tz * bladeU + nz * 0.12, 0.06, 0.14, 0.04, 0x1e242c, steel, rot)
      // Perpendicular double-faced lightbox cabinet (faces east +X and west -X along 5F promenade; bottom y = 23.74 > 23.59!)
      main.block(bx, bladeY, bz, 0.52, 1.64, 0.06, 0x162634, steel, rot + halfPi)
      atlas.stamp('donBaoBlade', bx + tx * 0.04, bladeY, bz + tz * 0.04, rot + halfPi, { w: 0.52, h: 1.62 })
      atlas.stamp('donBaoBlade', bx - tx * 0.04, bladeY, bz - tz * 0.04, rot - halfPi, { w: 0.52, h: 1.62 })
    } else if (s.style === 'kagaya' && primary) {
      // 5F 日本料理 加賀屋: Cedar kumiko grille + warm parchment shoji screens + slim top cove + indigo/gold Kagaya noren!
      const doorH = lowerTop - baseY - 0.06
      put(0, baseY + doorH * 0.5, 0.02, span - 0.16, doorH, 0.024, 0xe8d9be, pbr.travertine)
      putDet(0, lowerTop - 0.1, 0.036, span - 0.24, 0.042, 0.014, 0xffe4b2, glow)
      for (let i = -8; i <= 8; i++) {
        const u = i * (span / 18)
        if (Math.abs(u) < 1.35) continue
        putDet(u, baseY + doorH * 0.5, 0.052, 0.055, doorH - 0.04, 0.042, 0x8f623c, pbr.walnut)
      }
      // Subtle horizontal shoji transoms behind kumiko
      for (const ry of [0.95, 1.85]) {
        putDet(0, baseY + ry, 0.036, span - 0.22, 0.035, 0.014, 0x8f623c, pbr.walnut)
      }
      put(0, lowerTop - 0.68, 0.072, 2.32, 1.28, 0.024, 0x1e2838, archPlasterMat())
      atlas.stamp('kagayaNoren', fx + nx * 0.092, lowerTop - 0.68, fz + nz * 0.092, rot, { w: 2.2, h: 1.22 })
    } else {
      // Refined KITTE contemporary retail / fine-dining glazing bays: warm recessed PBR interiors + slim top cove (0 blown white!)
      const bays = Math.max(2, Math.round(span / 3.4))
      const bayW = (span - 0.36) / bays
      const winBase = baseY + 0.48
      const winH = Math.max(1.2, lowerTop - winBase - 0.1)
      // Lower architectural plinth
      put(0, baseY + 0.23, 0.026, span - 0.12, 0.44, 0.04, isDark ? 0x1f2126 : 0x56483e, pbr.darkCharcoalFrame)
      const interiorMat =
        s.style === 'clinicWhite' || s.style === 'dressyCafe'
          ? pbr.champagneLimestone
          : s.style === 'benjamin' || s.style === 'darkYakiniku' || s.style === 'kohaku' || s.style === 'bistroBrick'
            ? pbr.walnut
            : pbr.warmOak
      const interiorTint =
        s.style === 'clinicWhite'
          ? 0xeee9e0
          : s.style === 'dressyCafe'
            ? 0xf0e0d8
            : s.style === 'benjamin' || s.style === 'darkYakiniku' || s.style === 'kohaku' || s.style === 'bistroBrick'
              ? 0xb88b62
              : 0xd4b086
      for (let i = 0; i < bays; i++) {
        const u = ((i + 0.5) / bays - 0.5) * (span - 0.36)
        put(u, winBase + winH * 0.5, 0.016, bayW - 0.16, winH - 0.06, 0.018, interiorTint, interiorMat)
        // Subtle interior counter / booth dado + slim warm top light cove strip
        putDet(u, winBase + 0.42, 0.03, bayW - 0.28, 0.68, 0.012, isLight ? 0xd2c4b2 : 0x5a402c, pbr.walnut)
        putDet(u, winBase + winH - 0.08, 0.03, bayW - 0.24, 0.042, 0.012, 0xffe4b6, glow)
        put(u, winBase + winH * 0.5, 0.044, bayW - 0.12, winH, 0.022, 0xffffff, pbr.clearGlass)
      }
      // Vertical architectural mullions (strictly clear of lower plinth top)
      for (let i = 0; i <= bays; i++) {
        const u = (i / bays - 0.5) * (span - 0.36)
        putDet(
          u,
          winBase + winH * 0.5,
          0.048,
          0.085,
          winH + 0.02,
          0.064,
          isLight ? 0xc8b292 : 0xd6b888,
          isDark ? pbr.brushedBronze : pbr.warmOak,
        )
      }
      // Warm glowing paper lanterns on Japanese izakaya / fine-dining fronts
      if (
        s.style === 'warmCedar' ||
        s.style === 'yakisugi' ||
        s.style === 'fineTimber' ||
        s.style === 'fineSlate'
      ) {
        for (const side of [-1, 1]) {
          putDet(side * (span * 0.38), lowerTop - 0.46, 0.16, 0.24, 0.42, 0.24, 0xffe4ad, glow)
          putDet(side * (span * 0.38), lowerTop - 0.22, 0.16, 0.26, 0.05, 0.26, 0x26201c, steel)
        }
      }
    }
  }

  dressFace(s.front, true)
  if (s.secondaryFront) dressFace(s.secondaryFront, false)
}

// ----------------------------------------------------------------------------
// 3. 4F Dining Ring, 4F AxCROSS & 1F–4F Grand Atrium 5F Soffit Cap
// ----------------------------------------------------------------------------

function build4fFloorAndAtrium(
  main: Batch,
  detail: Batch,
  atriumEdge: Batch,
  atlas4f: OscSignAtlas,
  pbr: OscRetailPbrPalette,
) {
  const Y = KITTE_4F_Y // 18.0
  const esc3to4Hole = rectRing(
    kitteUpperEscalators[0].well.x0 - 0.05,
    kitteUpperEscalators[0].well.x1 + 0.05,
    kitteUpperEscalators[0].well.z0 - 0.05,
    kitteUpperEscalators[0].well.z1 + 0.05,
  )
  const esc4to5Hole = rectRing(
    kitteUpperEscalators[1].well.x0 - 0.05,
    kitteUpperEscalators[1].well.x1 + 0.05,
    kitteUpperEscalators[1].well.z0 - 0.05,
    kitteUpperEscalators[1].well.z1 + 0.05,
  )

  // 1. 4F Sandstone/Terracotta Base Floor Overlay (y = 18.020, holes for Atrium, 3F->4F well & kitteLift)
  const floor4fGeo = makeUpShape(KITTE_UPPER_OUTLINE, [KITTE_ATRIUM_VOID, esc3to4Hole, LIFT_HOLE])
  main.block(0, Y + 0.02, 0, 1, 1, 1, 0xebdcca, pbr.champagneLimestone, 0, -halfPi, 0, floor4fGeo)

  // 2. Hero 4F Dining Corridor Weathered-Wood Spine (subdivided 3 m plank tiles -> crisp grain, 0 stretching!)
  for (let i = 0; i < 16; i++) {
    const px = -287.5 + i * 3.0
    main.block(px, Y + 0.027, 72.2, 2.96, 0.006, 2.35, i % 2 === 0 ? 0xd2be9e : 0xc6b08e, pbr.warmOak)
  }
  // 4F AxCROSS Preserved-Wing 1939 Heritage Square Oak Parquet Grid (9 x 7 alternating grain tiles, 0 stretching!)
  for (let ix = 0; ix < 9; ix++) {
    for (let iz = 0; iz < 7; iz++) {
      const tx = -224.0 + ix * 2.0
      const tz = 82.6 + iz * 1.96
      const alt = (ix + iz) % 2 === 0
      main.block(tx, Y + 0.027, tz, 1.96, 0.006, 1.92, alt ? 0xc8ab82 : 0xb89970, pbr.warmOak, alt ? 0 : halfPi)
    }
  }
  // Dark stone recessed plinth strip right in front of digital projection mural wall (disjoint Z!)
  main.block(-216.0, Y + 0.027, 95.84, 18.0, 0.006, 0.64, 0x36322f, pbr.darkCharcoalFrame)

  // 3. 4F Perimeter Ceiling (y = 21.81, strictly below raw grey 21.84 5F slab, holes for Atrium void & 4F->5F well)
  const ceil4fGeo = makeDownShape(KITTE_UPPER_OUTLINE, [KITTE_ATRIUM_VOID, esc4to5Hole])
  main.block(0, 21.81, 0, 1, 1, 1, 0xf6f3ec, pbr.matteWhiteCeiling, 0, halfPi, 0, ceil4fGeo)
  // Interlayer plenum collar sealing the 4F -> 5F escalator well cleanly (21.79..22.015)
  const w45 = kitteUpperEscalators[1].well
  addWellCollar(main, {
    x0: w45.x0 - 0.05,
    x1: w45.x1 + 0.05,
    z0: w45.z0 - 0.05,
    z1: w45.z1 + 0.05,
    yLo: 21.79,
    yHi: 22.015,
    thickness: 0.08,
    outset: 0.024,
    wallColor: 0xf4f0e8,
    trimColor: 0x3b3632,
    wallMaterial: archPlasterMat(),
  })

  // Hero 4F dining corridor warm cove strip & matte warm-mocha restaurant-side soffit (4f_dining_corridor_kawahara_daruma.webp)
  detail.block(-265.0, 21.71, 74.6, 48.0, 0.18, 3.0, 0x8c7765, pbr.matteWhiteCeiling)
  detail.block(-265.0, 21.61, 73.05, 48.0, 0.04, 0.14, 0xfff0d4, glow)
  for (let x = -286; x <= -244; x += 6) {
    detail.block(x, 21.77, 70.4, 0.18, 0.024, 0.18, 0xfff2dc, glow, 0, 0, 0, cylGeo)
    detail.block(x, 21.60, 74.6, 0.16, 0.022, 0.16, 0xfff2dc, glow, 0, 0, 0, cylGeo)
    detail.block(x, 21.77, 54.6, 0.18, 0.024, 0.18, 0xfff2dc, glow, 0, 0, 0, cylGeo)
  }

  // 4. 4F AxCROSS Digital Projection Wall + Track Spotlights & Bright Linear Ceiling Light Troughs
  const axWall = kitteUpperFixtures.find((f) => f.kind === 'axCrossWall')!
  const axBase = Y + 0.034
  const axH = axWall.height - 0.034
  main.block(-216.0, axBase + axH * 0.5, 96.8, 18.36, axH, 1.16, 0xded8ce, pbr.travertine)
  // Massive 18.0 m x 2.5 m glowing blue water-caustic digital projection mural (3 crisp 6.0 m panels!)
  main.block(-216.0, Y + 1.92, 96.2, 18.12, 2.58, 0.024, 0x101824, steel)
  for (const segX of [-222.0, -216.0, -210.0]) {
    atlas4f.stamp('axCrossMural', segX, Y + 1.92, 96.178, pi, { w: 6.0, h: 2.5 })
  }
  // AxCROSS gallery caption plaque flush on the south face of axCrossProjectionWall (facing kitteLift corridor)
  main.block(-216.0, Y + 1.65, 97.4, 2.46, 0.68, 0.04, 0x1e2530, steel)
  atlas4f.stamp('axCrossCaption', -216.0, Y + 1.65, 97.435, 0, { w: 2.4, h: 0.64 })
  // Dual white ceiling lighting tracks, recessed linear architectural light troughs & angled spotlights above AxCROSS
  for (const tz of [85.2, 91.8]) {
    detail.block(-216.0, 21.77, tz - 0.65, 17.6, 0.028, 0.16, 0xfff7e8, glow)
    detail.block(-216.0, 21.62, tz, 17.6, 0.055, 0.08, 0xf2f1ed, pbr.matteWhiteCeiling)
    for (let sx = -223.5; sx <= -208.5; sx += 2.5) {
      detail.block(sx, 21.48, tz, 0.09, 0.2, 0.09, 0xf4f3ef, steel, 0, 0.25, 0, cylGeo)
      detail.block(sx, 21.37, tz + 0.03, 0.065, 0.024, 0.065, 0xfff3de, glow, 0, 0, 0, cylGeo)
    }
  }

  // 5. ATRIUM EDGE GROUP (Visible from 1F–4F looking up AND from 4F looking down!)
  //    a) 4F Atrium Frameless Clear Glass Overlook Balustrade & Angled White Spandrels
  for (const z of [58.0, 81.0]) {
    addFramelessGlassRail(atriumEdge, pbr, -230.0, Y, z, -203.0, z, 1.12)
    atriumEdge.block(-216.5, Y - 0.34, z, 27.0, 0.72, 0.62, 0xf3f0e8, pbr.matteWhiteCeiling)
    atriumEdge.block(-216.5, Y - 0.72, z, 27.0, 0.05, 0.65, 0xffe4b2, glow)
  }
  for (const x of [-230.0, -203.0]) {
    addFramelessGlassRail(atriumEdge, pbr, x, Y, 58.0, x, 81.0, 1.12)
    atriumEdge.block(x, Y - 0.34, 69.5, 0.62, 0.72, 23.0, 0xf3f0e8, pbr.matteWhiteCeiling)
    atriumEdge.block(x, Y - 0.72, 69.5, 0.65, 0.05, 23.0, 0xffe4b2, glow)
  }

  //    b) Bright White Acoustic 5F Soffit Capping the 1F–4F Grand Atrium (y = 21.81, strictly
  //       below raw grey 21.84 5F slab!) + Linear Light Troughs & Track Rig!
  const atriumCapGeo = makeDownShape(KITTE_ATRIUM_VOID)
  atriumEdge.block(0, 21.81, 0, 1, 1, 1, 0xffffff, pbr.matteWhiteCeiling, 0, halfPi, 0, atriumCapGeo)
  // Luminous perimeter & cross architectural ceiling light troughs keeping the 5F atrium soffit bright & airy
  for (const lz of [59.6, 66.0, 73.0, 79.4]) {
    atriumEdge.block(-216.5, 21.77, lz, 25.4, 0.026, 0.22, 0xfff8ec, glow)
  }
  // Exposed white architectural pipe/track lighting rig (4f_atrium_overlook_downward.jpg!)
  for (const tz of [62.2, 69.5, 76.8]) {
    atriumEdge.block(-216.5, 21.52, tz, 26.2, 0.09, 0.11, 0xf6f5f2, pbr.matteWhiteCeiling)
    for (let lx = -227.5; lx <= -205.5; lx += 3.6) {
      atriumEdge.block(lx, 21.44, tz, 0.13, 0.06, 0.13, 0xfff2da, glow, 0, 0, 0, cylGeo)
    }
  }
  for (const tx of [-224.0, -216.5, -209.0]) {
    atriumEdge.block(tx, 21.66, 69.5, 0.09, 0.09, 22.2, 0xf0eee8, pbr.matteWhiteCeiling)
  }
}

// ----------------------------------------------------------------------------
// 4. 5F Fine Dining (Moody Charcoal Ceiling, Warm Gold Coves & 3-Tone Striped Stone)
// ----------------------------------------------------------------------------

function build5fFloorAndCeiling(main: Batch, detail: Batch, pbr: OscRetailPbrPalette) {
  const Y = KITTE_5F_Y // 22.0
  const esc4to5Hole = rectRing(
    kitteUpperEscalators[1].well.x0 - 0.05,
    kitteUpperEscalators[1].well.x1 + 0.05,
    kitteUpperEscalators[1].well.z0 - 0.05,
    kitteUpperEscalators[1].well.z1 + 0.05,
  )
  const esc5to6Hole = rectRing(
    kitteUpperEscalators[2].well.x0 - 0.05,
    kitteUpperEscalators[2].well.x1 + 0.05,
    kitteUpperEscalators[2].well.z0 - 0.05,
    kitteUpperEscalators[2].well.z1 + 0.05,
  )

  // 1. Refined Honed Grey-Stone Base Floor (y = 22.020, full slab over Atrium, cut for 4F->5F well & lift)
  const floor5fGeo = makeUpShape(KITTE_UPPER_OUTLINE, [esc4to5Hole, LIFT_HOLE])
  main.block(0, Y + 0.02, 0, 1, 1, 1, 0xbcb6ae, pbr.champagneLimestone, 0, -halfPi, 0, floor5fGeo)

  // 2. Signature 3-Tone Geometric Striped Stone Main Promenade (5f_fine_dining_corridor_tsukada.jpg!)
  //    Strictly disjoint rectangular stone planks at y in [22.024, 22.030] -> 0 coplanar!
  const tones = [0xdcd6cc, 0x9b9287, 0x5d544c] as const
  const stripeBands: readonly [z0: number, rows: number, xStart: number, xEnd: number][] = [
    [79.2, 5, -284.0, -203.0], // Hero South Grand Promenade (between Tsukada & DON BAO!)
    [58.4, 4, -284.0, -203.0], // North Fine-Dining Promenade
  ]
  for (const [zStart, rows, xStart, xEnd] of stripeBands) {
    const rowD = 1.04
    const tileW = 2.8
    for (let r = 0; r < rows; r++) {
      const zc = zStart + r * 1.1 + rowD * 0.5
      const xOff = (r % 2) * 1.4
      for (let x = xStart + xOff; x + tileW <= xEnd; x += tileW + 0.06) {
        const toneIdx = (Math.floor((x - xStart) / 2.86) + r * 2) % 3
        main.block(x + tileW * 0.5, Y + 0.027, zc, tileW, 0.006, rowD, tones[toneIdx], pbr.travertine)
      }
    }
  }
  // Warm oak floor threshold inlay in front of Tsukada (subdivided planks, disjoint Z > 85.1!)
  for (let i = 0; i < 5; i++) {
    main.block(-223.6 + i * 2.8, Y + 0.027, 85.75, 2.76, 0.006, 1.24, 0xd8b48a, pbr.warmOak)
  }

  // 3. Moody Matte Dark Charcoal-Brown Ceiling (y = 25.75, matteWhiteCeiling tinted 0x4a423b -> ZERO glossy black glare!)
  const ceil5fGeo = makeDownShape(KITTE_UPPER_OUTLINE, [esc5to6Hole])
  main.block(0, 25.75, 0, 1, 1, 1, 0x4a423b, pbr.matteWhiteCeiling, 0, halfPi, 0, ceil5fGeo)
  // Interlayer plenum collar sealing the 5F -> 6F escalator well cleanly (25.73..26.015)
  const w56 = kitteUpperEscalators[2].well
  addWellCollar(main, {
    x0: w56.x0 - 0.05,
    x1: w56.x1 + 0.05,
    z0: w56.z0 - 0.05,
    z1: w56.z1 + 0.05,
    yLo: 25.73,
    yHi: 26.015,
    thickness: 0.08,
    outset: 0.024,
    wallColor: 0x4a423b,
    trimColor: 0x36322f,
    wallMaterial: archPlasterMat(),
  })

  // Dropped crisp warm-white architectural soffit bands & continuous warm gold indirect coves!
  for (const [zWhite, zGlow] of [
    [85.6, 84.72], // Above Tsukada & SW dining rim (exact match to 5f_fine_dining_corridor_tsukada.jpg!)
    [57.8, 58.68], // Above North fine-dining rim
  ] as const) {
    main.block(-245.0, 25.63, zWhite, 86.0, 0.2, 1.68, 0xf2eee6, pbr.matteWhiteCeiling)
    detail.block(-245.0, 25.62, zGlow, 86.0, 0.045, 0.09, 0xffd78e, glow)
  }
  // Pinpoint recessed warm downlights across the moody charcoal promenade ceiling
  for (let x = -284; x <= -198; x += 4.8) {
    detail.block(x, 25.71, 82.0, 0.14, 0.022, 0.14, 0xffe9c2, glow, 0, 0, 0, cylGeo)
    detail.block(x, 25.71, 61.2, 0.14, 0.022, 0.14, 0xffe9c2, glow, 0, 0, 0, cylGeo)
  }
  for (let z = 64; z <= 96; z += 5.2) {
    detail.block(-229.0, 25.71, z, 0.14, 0.022, 0.14, 0xffe9c2, glow, 0, 0, 0, cylGeo)
    detail.block(-204.5, 25.71, z, 0.14, 0.022, 0.14, 0xffe9c2, glow, 0, 0, 0, cylGeo)
  }
}

// ----------------------------------------------------------------------------
// 5. 6F Double-Height Concourse, SkyシアターMBS, STARBUCKS & Walk-In GiGO
// ----------------------------------------------------------------------------

function build6fFloorAndCeiling(
  main: Batch,
  detail: Batch,
  skyEdge: Batch,
  atlas6f: OscSignAtlas,
  pbr: OscRetailPbrPalette,
) {
  const Y = KITTE_6F_Y // 26.0
  const esc5to6Hole = rectRing(
    kitteUpperEscalators[2].well.x0 - 0.05,
    kitteUpperEscalators[2].well.x1 + 0.05,
    kitteUpperEscalators[2].well.z0 - 0.05,
    kitteUpperEscalators[2].well.z1 + 0.05,
  )

  // 1. Bright White Porcelain Tile Concourse Base Floor (y = 26.020, full indoor slab)
  const floor6fGeo = makeUpShape(KITTE_UPPER_OUTLINE, [esc5to6Hole, LIFT_HOLE])
  main.block(0, Y + 0.02, 0, 1, 1, 1, 0xf2efe8, pbr.champagneLimestone, 0, -halfPi, 0, floor6fGeo)

  // 2. Disjoint 6F Floor Zone Inlays (strictly at y in [26.024, 26.030], disjoint in X/Z -> 0 coplanar!)
  //    a) SkyシアターMBS Lawn-Green Patterned Carpet (6f_sky_theater_mbs_curved_foyer_stairs.jpg!)
  const jr = jrPbr()
  main.block(-270.8, Y + 0.027, 67.2, 56.6, 0.006, 30.8, 0xe8f5d8, jr.turfPbr)
  // Soft pale-grey carpet border sweeping in front of the auditorium drum
  main.block(-270.8, Y + 0.027, 84.3, 56.6, 0.006, 3.0, 0xd8d7d0, archPlasterMat())
  // Subtle sunlit lime-moss speckled patches across the lawn carpet (strictly disjoint grid at y = 26.031!)
  const rng = random(60626)
  for (let gx = 0; gx < 9; gx++) {
    for (let gz = 0; gz < 5; gz++) {
      const px = -295.5 + gx * 5.8 + (gz % 2) * 1.4 + (rng() - 0.5) * 1.1
      const pz = 54.4 + gz * 5.6 + (rng() - 0.5) * 1.1
      const pw = 1.6 + rng() * 1.6
      const pd = 1.0 + rng() * 1.2
      detail.block(px, Y + 0.031, pz, pw, 0.002, pd, (gx + gz) % 2 === 0 ? 0xffffff : 0xc6dca4, jr.turfPbr)
    }
  }

  //    b) Open STARBUCKS Light-Grey Communal Table Rug Island (6f_starbucks_open_concourse.jpg)
  main.block(-218.2, Y + 0.027, 61.0, 14.4, 0.006, 11.4, 0xd8d4cc, pbr.travertine)
  //    c) Bright Light-Oak Plank Concourse Spine (subdivided 3.2 m bays & softer honey-oak tint 0xdec8a8!)
  for (let i = 0; i < 9; i++) {
    const pz = 59.8 + i * 3.16
    main.block(-207.8, Y + 0.027, pz, 5.2, 0.006, 3.12, i % 2 === 0 ? 0xdec8a8 : 0xd5be9c, pbr.warmOak, halfPi)
  }
  for (let i = 0; i < 6; i++) {
    const px = -229.1 + i * 3.24
    main.block(px, Y + 0.027, 78.8, 3.2, 0.006, 4.6, i % 2 === 0 ? 0xdec8a8 : 0xd5be9c, pbr.warmOak)
  }
  //    d) Walk-In GiGO North Warm Quarry Tile Floor & South Dark Neon Arcade Floor
  main.block(-191.8, Y + 0.027, 65.4, 23.0, 0.006, 13.0, 0x7e6b5b, pbr.travertine)
  main.block(-191.8, Y + 0.027, 79.1, 23.0, 0.006, 13.8, 0x2a2e38, pbr.darkCharcoalFrame)

  // 3. Bright White Double-Height 6F Ceiling (y = 31.72, SEALED continuous over top-stop kitteLift -> 0 sky hole!)
  const ceil6fGeo = makeDownShape(KITTE_UPPER_OUTLINE)
  main.block(0, 31.72, 0, 1, 1, 1, 0xf5f4f0, pbr.matteWhiteCeiling, 0, halfPi, 0, ceil6fGeo)
  skyEdge.block(0, 32.02, 0, 1, 1, 1, 0xc2c8ce, jr.flamedGranite, 0, -halfPi, 0, makeUpShape(KITTE_UPPER_OUTLINE))

  // Warm oak architectural timber pergola ceiling beams over the 6F central concourse & Starbucks lounge
  // (y in [31.42, 31.56] — strictly below 31.72 ceiling/downlights and cleanly above Starbucks canopy 30.84!).
  for (let x = -231.0; x <= -211.0; x += 1.25) {
    main.block(x, 31.49, 68.0, 0.14, 0.14, 24.0, 0xe4be90, pbr.warmOak)
  }
  for (const bz of [56.2, 68.0, 79.8]) {
    main.block(-221.0, 31.59, bz, 20.6, 0.055, 0.24, 0xc69868, pbr.walnut)
  }

  // Recessed concourse downlights across central & south 6F concourse
  for (let x = -238; x <= -206; x += 5.4) {
    for (const z of [54.5, 71.0, 82.0, 99.5]) {
      detail.block(x, 31.68, z, 0.18, 0.024, 0.18, 0xfff6e6, glow, 0, 0, 0, cylGeo)
    }
  }

  // 4. SkyシアターMBS Double-Height NW Panoramic White Vertical Mullions, Ceiling Fins & Smooth 64-Seg LED Ring Chandeliers!
  //    (Placed in skyEdge so the tall white glazing rhythm & glowing rings shine from JR platforms & Umekita!)
  for (let x = -298.8; x <= -243.2; x += 1.95) {
    skyEdge.block(x, Y + 2.86, 51.18, 0.1, 5.62, 0.16, 0xf5f4f0, pbr.matteWhiteCeiling)
  }
  for (let z = 52.8; z <= 85.0; z += 1.95) {
    skyEdge.block(-299.82, Y + 2.86, z, 0.16, 5.62, 0.1, 0xf5f4f0, pbr.matteWhiteCeiling)
  }

  // Sculptural sweeping white ceiling fins & warm indirect gold coves above Sky Theater foyer
  for (let i = 0; i < 4; i++) {
    const fz = 56.5 + i * 7.4
    main.block(-270.0, 31.52, fz, 54.0, 0.34, 0.65, 0xf2f1ed, pbr.matteWhiteCeiling)
    detail.block(-270.0, 31.38, fz + 0.36, 54.0, 0.04, 0.08, 0xffe2ad, glow)
  }

  // 3 Intertwined Organic Circular White LED Ring Chandeliers (segs = 64 -> silky smooth circles at 4K!)
  // Strictly distinct Y heights (30.78, 30.96, 31.14) -> ZERO ring-to-ring coplanar overlap!
  const rings: readonly [cx: number, cz: number, rx: number, rz: number, ry: number][] = [
    [-269.0, 66.0, 7.6, 5.2, 30.78],
    [-274.5, 63.5, 6.4, 4.6, 30.96],
    [-264.0, 69.0, 5.6, 4.2, 31.14],
  ]
  for (const [rcx, rcz, rx, rz, ry] of rings) {
    const segs = 64
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * pi * 2
      const a1 = ((i + 1) / segs) * pi * 2
      const x0 = rcx + Math.cos(a0) * rx
      const z0 = rcz + Math.sin(a0) * rz
      const x1 = rcx + Math.cos(a1) * rx
      const z1 = rcz + Math.sin(a1) * rz
      skyEdge.pipe(x0, ry, z0, x1, ry, z1, 0.085, 0xffffff, glow)
      if (i % 16 === 0) {
        detail.pipe(x0, ry + 0.05, z0, x0, 31.68, z0, 0.018, 0xd8dce0, steel)
      }
    }
  }

  // Continuous Curved White 7F Mezzanine Balcony wrapping West Wall (z = 53.0..85.3) -> South Auditorium Wall (z = 85.65)!
  // Connects seamlessly to the curved grand staircase landing -> ZERO floating mid-air slab!
  main.block(-270.5, 30.3, 85.45, 56.2, 0.56, 0.88, 0xf4f3ef, pbr.matteWhiteCeiling)
  addFramelessGlassRail(main, pbr, -295.0, 30.58, 85.05, -243.0, 85.05, 0.96)
  // West 7F mezzanine balcony gallery deck spanning seamlessly from stair top (z=53.2) to south parapet (z=85.0)
  main.block(-297.25, 30.3, 69.1, 4.5, 0.56, 31.8, 0xf4f3ef, pbr.matteWhiteCeiling)
  addFramelessGlassRail(main, pbr, -295.0, 30.58, 56.2, -295.0, 85.05, 0.96)
  // Warm underside glow wash beneath the continuous 7F balcony soffit
  detail.block(-270.5, 29.99, 85.12, 54.0, 0.036, 0.1, 0xffe6b8, glow)
  detail.block(-295.12, 29.99, 70.6, 0.1, 0.036, 28.4, 0xffe6b8, glow)

  // 5. High-Mounted Matte-Black Hanging 6F Concourse Wayfinding Signs (6f_gigo_arcade_cafe_dual_frontage.jpg!)
  //    Suspended at y = 30.90 (4.62 m clear headroom -> 0 camera sightline hits!)
  const addHangingSign = (x: number, z: number, panelId: string, w: number, h: number) => {
    const sy = 30.9
    main.block(x, sy, z, w + 0.08, h + 0.06, 0.12, 0x181b20, pbr.darkCharcoalFrame)
    atlas6f.stamp(panelId, x, sy, z + 0.072, 0, { w, h })
    atlas6f.stamp(panelId, x, sy, z - 0.072, pi, { w, h })
    for (const s of [-1, 1]) {
      detail.block(x + s * (w * 0.36), (sy + h * 0.5 + 31.7) * 0.5, z, 0.032, 31.7 - (sy + h * 0.5), 0.032, 0x3b4048, steel)
    }
  }
  addHangingSign(-207.2, 63.0, 'wayfinding6fElev', 3.4, 0.64)
  addHangingSign(-207.2, 84.5, 'wayfinding6fSky', 2.8, 0.58)
}

function build6fFixtures(
  main: Batch,
  detail: Batch,
  atlas6f: OscSignAtlas,
  pbr: OscRetailPbrPalette,
) {
  const Y = KITTE_6F_Y // 26.0
  const baseY = Y + 0.034

  for (const f of kitteUpperFixtures) {
    if (f.y !== Y) continue
    const cx = (f.x0 + f.x1) * 0.5
    const cz = (f.z0 + f.z1) * 0.5
    const w = f.x1 - f.x0
    const d = f.z1 - f.z0

    if (f.kind === 'skyTheaterDrum') {
      // Closed auditorium drum south of z = 86 (smooth white theater wall + 4 recessed closed ticket portals 1-4扉!)
      const h = f.height - 0.034
      main.block(cx, baseY + h * 0.5, cz, w - 0.06, h, d - 0.06, 0xf2f1ec, pbr.matteWhiteCeiling)
      // Dark architectural baseboard along north foyer wall
      main.block(cx, baseY + 0.08, f.z0 + 0.01, w - 0.14, 0.16, 0.04, 0x363a40, steel)
      // 4 closed recessed auditorium ticket doors (1扉 - 4扉) along z = 86.0 (strictly west of CAFE bar x = -254!)
      const doorXs = [-289.5, -279.0, -268.5, -258.5] as const
      for (let i = 0; i < 4; i++) {
        const dx = doorXs[i]
        // Warm timber portal surround + double dark acoustic auditorium doors (closed!)
        main.block(dx, baseY + 1.4, f.z0 - 0.01, 2.54, 2.8, 0.08, 0xc99c6d, pbr.warmOak)
        main.block(dx - 0.56, baseY + 1.24, f.z0 - 0.06, 1.06, 2.46, 0.04, 0x383430, pbr.darkCharcoalFrame)
        main.block(dx + 0.56, baseY + 1.24, f.z0 - 0.06, 1.06, 2.46, 0.04, 0x383430, pbr.darkCharcoalFrame)
        // Brushed vertical door push bars
        for (const s of [-0.14, 0.14]) {
          detail.block(dx + s, baseY + 1.15, f.z0 - 0.1, 0.032, 0.72, 0.036, 0xd8dce0, pbr.brushedAluminum)
        }
        // Ticket portal header plaque (1扉 .. 4扉)
        main.block(dx, baseY + 3.08, f.z0 - 0.02, 1.38, 0.5, 0.05, 0x1e2228, steel)
        atlas6f.stamp(`skyDoor${i + 1}`, dx, baseY + 3.08, f.z0 - 0.062, pi, { w: 1.3, h: 0.46 })
      }
      // Wall-mounted black foyer monitors & glowing theater posters between doors
      for (const mx of [-284.2, -273.8, -263.5]) {
        detail.block(mx, baseY + 1.75, f.z0 - 0.03, 1.18, 1.62, 0.05, 0x181c22, steel)
        atlas6f.stamp('skyPoster', mx, baseY + 1.75, f.z0 - 0.068, pi, { w: 1.1, h: 1.56 })
      }
    } else if (f.kind === 'skyTheaterPortalPier') {
      const h = f.height - 0.034
      main.block(cx, baseY + h * 0.5, cz, w - 0.04, h, d - 0.04, 0xf4f3ef, pbr.matteWhiteCeiling)
      if (f.variant === 0) {
        // Grand SkyシアターMBS portal lintel spanning across the 20 m open foyer threshold (y in [29.8, 31.6])
        main.block(cx, Y + 4.72, 69.5, 0.92, 1.76, 19.9, 0xf4f3ef, pbr.matteWhiteCeiling)
        main.block(cx + 0.48, Y + 4.55, 69.5, 0.05, 0.98, 5.72, 0x2c82c9, steel)
        atlas6f.stamp('skyTheaterTitle', cx + 0.525, Y + 4.55, 69.5, halfPi, { w: 5.6, h: 0.92 })
        atlas6f.stamp('skyTheaterTitle', cx - 0.525, Y + 4.55, 69.5, -halfPi, { w: 5.6, h: 0.92 })
      }
    } else if (f.kind === 'skyTheaterStair') {
      // Sweeping Sculpted White Curved Grand Staircase rising cleanly into the continuous 7F West Mezzanine Balcony!
      // Exact visual match to 6f_sky_theater_mbs_curved_foyer_stairs.jpg — ZERO floating mid-air landing!
      const steps = 40
      const startX = -268.4
      const endX = -294.9
      const startZ = 61.2
      const endZ = 54.8
      const startY = baseY
      const endY = 30.48
      const stairPt = (t: number): [number, number] => [
        startX + (endX - startX) * t,
        startZ + (endZ - startZ) * Math.pow(t, 1.35) - Math.sin(t * pi) * 2.15,
      ]
      for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1)
        const [sx, sz] = stairPt(t)
        const sy = startY + (endY - startY) * t
        const [nx, nz] = stairPt(Math.min(1, t + 1 / steps))
        const yaw = Math.atan2(-(nz - sz), nx - sx) + halfPi
        // Thick sculpted curved white belly soffit & stair body (3.12 m wide!)
        main.block(sx, sy - 0.14, sz, 3.12, 0.44, 0.88, 0xf4f3ef, pbr.matteWhiteCeiling, yaw)
        // Lawn-green carpet tread overlay on top of each step
        detail.block(sx, sy + 0.088, sz, 2.94, 0.012, 0.74, 0xd8ecc4, jrPbr().turfPbr, yaw)
        // Sculpted solid curved white outer/inner stringer ribbon cheeks + clear curved glass balustrade
        for (const side of [-1, 1]) {
          const ox = Math.cos(yaw) * (side * 1.62)
          const oz = -Math.sin(yaw) * (side * 1.62)
          main.block(sx + ox, sy + 0.08, sz + oz, 0.14, 0.68, 0.94, 0xf4f3ef, pbr.matteWhiteCeiling, yaw)
          detail.block(sx + ox, sy + 0.84, sz + oz, 0.036, 0.82, 0.84, 0xffffff, pbr.clearGlass, yaw)
          detail.block(sx + ox, sy + 1.27, sz + oz, 0.056, 0.044, 0.92, 0xdce0e5, pbr.brushedAluminum, yaw)
        }
      }
      // Sculptural round white architectural support drum under the stair/mezzanine junction (inside collider!)
      main.block(-293.6, baseY + 2.02, 54.4, 1.18, 4.04, 1.18, 0xf4f3ef, pbr.matteWhiteCeiling, 0, 0, 0, fineCylGeo)
      // Chrome stanchions + crimson velvet barrier rope cleanly closing off foot of decorative stair!
      for (const sz of [59.5, 60.6, 61.7, 62.6]) {
        detail.block(-267.8, baseY + 0.48, sz, 0.05, 0.96, 0.05, 0xd8dce0, pbr.brushedAluminum, 0, 0, 0, cylGeo)
        detail.block(-267.8, baseY + 0.025, sz, 0.3, 0.05, 0.3, 0xc8ced4, pbr.brushedAluminum, 0, 0, 0, cylGeo)
      }
      detail.pipe(-267.8, baseY + 0.82, 59.5, -267.8, baseY + 0.82, 62.6, 0.045, 0x8f1d28, archPlasterMat())
    } else if (f.kind === 'skyTheaterCafe') {
      // Recessed matte-white CAFE bar inside SE corner of Sky Theater foyer (staff stands inside!)
      main.block(cx, baseY + 0.54, f.z0 + 0.45, w - 0.14, 1.06, 0.82, 0xf3f2ed, pbr.matteWhiteCeiling)
      main.block(cx, baseY + 1.09, f.z0 + 0.45, w - 0.06, 0.048, 0.92, 0xe8e2d6, pbr.champagneLimestone)
      // Recessed backwall with glowing menu bar & illuminated bottle/pastry shelf
      main.block(cx, baseY + 1.75, f.z1 - 0.35, w - 0.12, 3.5, 0.58, 0xeeeae2, pbr.travertine)
      detail.block(cx, baseY + 1.9, f.z1 - 0.68, w - 1.2, 0.05, 0.34, 0xd8b182, pbr.warmOak)
      detail.block(cx, baseY + 2.35, f.z1 - 0.68, w - 1.2, 0.04, 0.06, 0xffe9c2, glow)
      // Overhanging white canopy header with crisp CAFE sign
      main.block(cx, Y + 3.16, f.z0 + 0.48, w - 0.08, 0.72, 0.96, 0xf4f3ef, pbr.matteWhiteCeiling)
      atlas6f.stamp('skyCafeHeader', cx, Y + 3.16, f.z0 - 0.022, pi, { w: 3.0, h: 0.62 })
    } else if (f.kind === 'skyTheaterLockers') {
      const h = f.height - 0.034
      main.block(cx, baseY + h * 0.5, cz, w - 0.08, h, d - 0.08, 0xe6e4de, pbr.matteWhiteCeiling)
      // Rows of clean 100-yen white/silver coin locker compartments facing east
      for (let i = 0; i < 8; i++) {
        const lz = f.z0 + 1.1 + i * 1.62
        detail.block(f.x1 - 0.02, baseY + 1.12, lz, 0.04, 1.92, 1.46, 0x3b4048, pbr.darkCharcoalFrame)
        for (let r = 0; r < 4; r++) {
          detail.block(f.x1 + 0.014, baseY + 0.38 + r * 0.46, lz, 0.024, 0.4, 1.36, 0xd8dce0, pbr.brushedAluminum)
        }
      }
      main.block(f.x1 + 0.02, baseY + 2.75, cz, 0.05, 0.52, 2.3, 0x1e2228, steel)
      atlas6f.stamp('skyLockersSign', f.x1 + 0.058, baseY + 2.75, cz, halfPi, { w: 2.2, h: 0.46 })
    } else if (f.kind === 'skyTheaterOttoman') {
      // Paired circular yellow & cream-white upholstered pouf ottoman clusters near the glazing!
      const yellowFirst = (f.variant ?? 0) % 2 === 0
      const offsets: readonly [dx: number, dz: number, yellow: boolean][] = [
        [-0.36, -0.26, yellowFirst],
        [0.36, 0.26, !yellowFirst],
      ]
      for (const [dx, dz, yellow] of offsets) {
        main.block(cx + dx, baseY + 0.24, cz + dz, 0.84, 0.44, 0.84, yellow ? 0xe5b72b : 0xf1eee6, archPlasterMat(), 0, 0, 0, fineCylGeo)
        detail.block(cx + dx, baseY + 0.46, cz + dz, 0.72, 0.06, 0.72, yellow ? 0xf2c844 : 0xfaf8f2, archPlasterMat(), 0, 0, 0, fineCylGeo)
        detail.block(cx + dx, baseY + 0.02, cz + dz, 0.74, 0.036, 0.74, 0x36393e, steel, 0, 0, 0, cylGeo)
      }
    } else if (f.kind === 'starbucksCounter') {
      // Open STARBUCKS (607): Sleek olive-green cantilevered fascia canopy + honey-oak curved island bar + 3 chalkboards!
      // 1. Curved honey-oak slatted island counter wrap (staff baristas strictly inside!)
      main.block(cx, baseY + 0.52, cz, w - 0.14, 1.02, d - 0.14, 0xd8ad78, pbr.warmOak)
      main.block(cx, baseY + 1.05, cz, w - 0.04, 0.06, d - 0.04, 0xf6f2e8, pbr.champagneLimestone)
      // Vertical honey-oak counter flutes along south customer front
      for (let x = f.x0 + 0.24; x <= f.x1 - 0.24; x += 0.26) {
        detail.block(x, baseY + 0.52, f.z1 - 0.05, 0.045, 0.96, 0.036, 0xbd8e58, pbr.warmOak)
      }
      // Espresso machines & clear glass pastry showcase on counter top
      detail.block(cx - 2.6, baseY + 1.34, f.z1 - 0.5, 0.88, 0.52, 0.58, 0x26292e, steel)
      detail.block(cx + 2.8, baseY + 1.32, f.z1 - 0.46, 1.8, 0.48, 0.64, 0xffffff, pbr.clearGlass)
      // Central warm honey-oak backdrop tower supporting the 3 black chalkboard coffee menus
      main.block(cx, baseY + 2.15, cz - 0.65, 6.2, 2.24, 1.15, 0xce9f6a, pbr.warmOak)
      atlas6f.stamp('sbxChalkMenu', cx, baseY + 2.26, cz - 0.045, 0, { w: 2.8, h: 1.04 })
      // 2. Sleek Deep Olive-Green Cantilevered Fascia Canopy (h = 1.15 m) + Warm Honey-Oak Underside Soffit!
      main.block(cx, Y + 4.26, cz + 0.35, w + 1.8, 1.15, d + 1.6, 0x424c2e, archPlasterMat())
      main.block(cx, Y + 3.64, cz + 0.35, w + 1.72, 0.08, d + 1.52, 0xd8a872, pbr.warmOak)
      // Glowing warm under-canopy strips + Starbucks wordmark & circular green Siren emblem
      detail.block(cx, Y + 3.58, f.z1 + 0.55, w + 0.8, 0.036, 0.14, 0xfff0d0, glow)
      atlas6f.stamp('sbxWordmark', cx, Y + 4.24, cz + 0.35 + (d + 1.6) * 0.5 + 0.025, 0, { w: 4.2, h: 0.66 })
      // End-mounted circular Starbucks Siren crest facing west toward 5F->6F escalator & Sky Theater!
      const sirenX = cx - (w + 1.8) * 0.5 - 0.04
      main.block(sirenX, Y + 4.22, cz + 0.35, 0.06, 0.96, 0.96, 0x16241a, steel)
      atlas6f.stamp('sbxSirenCrest', sirenX - 0.042, Y + 4.22, cz + 0.35, -halfPi, { w: 0.9, h: 0.9 })
    } else if (f.kind === 'starbucksTable') {
      // Oval Light-Oak Communal Table on Fluted Cylindrical Pedestals + Round Timber Bar Stools!
      main.block(cx, baseY + 0.74, cz, w - 0.08, 0.068, d - 0.1, 0xe2bc8c, pbr.warmOak)
      for (const s of [-0.72, 0.72]) {
        main.block(cx + s, baseY + 0.36, cz, 0.44, 0.72, 0.44, 0xd4a976, pbr.warmOak, 0, 0, 0, fineCylGeo)
      }
      // 4 crisp round timber stools tucked tightly inside/alongside table profile (strictly within collider pad!)
      for (const sx of [-0.95, 0.95]) {
        for (const sz of [-0.52, 0.52]) {
          detail.block(cx + sx, baseY + 0.46, cz + sz, 0.32, 0.05, 0.32, 0x734a2e, pbr.walnut, 0, 0, 0, cylGeo)
          detail.block(cx + sx, baseY + 0.22, cz + sz, 0.05, 0.44, 0.05, 0xc89e6e, pbr.warmOak, 0, 0, 0, cylGeo)
        }
      }
    } else if (f.kind === 'gigoFrontPier') {
      // Matte-black dual storefront piers + twin yellow-underline GiGO Arcade Café Osaka portal lintels!
      const h = f.height - 0.034
      main.block(cx, baseY + h * 0.5, cz, w - 0.04, h, d - 0.04, 0x16181c, pbr.darkCharcoalFrame)
      if (f.variant === 1) {
        // Blue GiGO pill emblem & arcade poster lightbox on central matte-black pier
        atlas6f.stamp('gigoPillLogo', f.x0 - 0.01, baseY + 2.85, cz, -halfPi, { w: 1.1, h: 0.46 })
        detail.block(f.x0 - 0.01, baseY + 1.55, cz, 0.04, 1.56, 1.18, 0x0b1526, steel)
        atlas6f.stamp('gigoArcadeScreen', f.x0 - 0.042, baseY + 1.55, cz, -halfPi, { w: 1.1, h: 0.66 })
        // North Portal Lintel (z in [60.2, 68.8]) & South Portal Lintel (z in [73.4, 83.0])
        for (const [lz0, lz1] of [
          [60.2, 68.8],
          [73.4, 83.0],
        ] as const) {
          const lcz = (lz0 + lz1) * 0.5
          const spanZ = lz1 - lz0 - 0.04
          main.block(cx, Y + 4.54, lcz, w - 0.04, 2.2, spanZ, 0x16181c, pbr.darkCharcoalFrame)
          atlas6f.stamp('gigoPortalFascia', f.x0 - 0.01, Y + 4.18, lcz, -halfPi, { w: 5.8, h: 0.92 })
          // Warm LED wash on north bar portal, electric blue-cyan LED wash on south arcade portal!
          const washTint = lz0 < 70 ? 0xffd788 : 0x36c8ff
          detail.block(cx, Y + 3.42, lcz, 0.24, 0.036, spanZ - 0.2, washTint, glow)
        }
        // Dark lowered ceiling & crisscrossing warm Edison string lights at y = 29.05 (clearly visible below lintel!)
        main.block(-191.8, 30.86, 72.4, 22.8, 0.16, 27.6, 0x1c1e24, pbr.darkCharcoalFrame)
        for (const [ax, az, bx, bz] of [
          [-202.8, 61.0, -184.0, 67.8],
          [-202.8, 67.8, -184.0, 61.0],
          [-202.0, 74.5, -184.0, 82.0],
          [-202.0, 82.0, -184.0, 74.5],
        ] as const) {
          detail.pipe(ax, 29.05, az, bx, 29.05, bz, 0.016, 0x2a2d34, steel)
          for (let k = 1; k <= 9; k++) {
            const t = k / 10
            const bx2 = ax + (bx - ax) * t
            const bz2 = az + (bz - az) * t
            const sag = Math.sin(t * pi) * 0.36
            detail.block(bx2, 29.01 - sag, bz2, 0.11, 0.11, 0.11, 0xffe298, glow, 0, 0, 0, sphereGeo)
          }
        }
      }
    } else if (f.kind === 'gigoWall') {
      const h = f.height - 0.034
      // Warm red-brick interior bar wall on north, matte charcoal on south
      const brick = f.variant === 0
      main.block(cx, baseY + h * 0.5, cz, w - 0.06, h, d - 0.06, brick ? 0x9c4a32 : 0x22252e, brick ? pbr.travertine : pbr.darkCharcoalFrame)
      if (brick) {
        // Horizontal warm mortar courses & glowing gastropub menu boards on north red-brick wall!
        for (let ry = baseY + 0.4; ry < baseY + 3.6; ry += 0.36) {
          detail.block(cx, ry, f.z1 + 0.01, w - 0.4, 0.016, 0.012, 0x56281c, archPlasterMat())
        }
        main.block(-193.0, baseY + 2.45, f.z1 + 0.02, 3.3, 1.0, 0.05, 0x14161a, steel)
        atlas6f.stamp('gigoBarMenu', -193.0, baseY + 2.45, f.z1 + 0.058, 0, { w: 3.2, h: 0.94 })
      }
    } else if (f.kind === 'gigoBarCounter') {
      // Warm timber & black-steel bar counter inside GiGO north bar (bartender strictly inside!)
      main.block(cx, baseY + 0.52, cz, w - 0.08, 1.02, d - 0.08, 0x3b2c22, pbr.walnut)
      main.block(cx, baseY + 1.06, cz, w, 0.06, d, 0xc89a68, pbr.warmOak)
      detail.block(cx, baseY + 0.98, f.z1 + 0.01, w - 0.2, 0.03, 0.03, 0xffd788, glow)
      // Bar tap tower & bottle display
      for (let i = -2; i <= 2; i++) {
        detail.block(cx + i * 1.6, baseY + 1.28, cz, 0.14, 0.36, 0.14, 0xd4a65a, pbr.brushedBronze, 0, 0, 0, cylGeo)
      }
    } else if (f.kind === 'gigoBarTable') {
      main.block(cx, baseY + 0.72, cz, w - 0.06, 0.06, d - 0.06, 0xb88654, pbr.warmOak)
      main.block(cx, baseY + 0.35, cz, 0.18, 0.7, 0.18, 0x22252a, steel)
      main.block(cx, baseY + 0.03, cz, 0.65, 0.04, 0.65, 0x22252a, steel)
    } else if (f.kind === 'gigoCraneBank') {
      // Authentic 2 x 4 Bank of 8 Distinct Tall Standing Glass UFO Catcher Cabinets (6f_gigo_arcade_cafe_dual_frontage.jpg!)
      const rowXs = [-199.18, -196.42] as const
      const cabW = 1.22
      const cabD = 0.88
      const plushColors = [0xff6b8b, 0xffd94a, 0x5de6ff, 0xa9ff70, 0xd88cff, 0xf8f6f0] as const
      for (let r = 0; r < 2; r++) {
        const rx = rowXs[r]
        const faceSign = r === 0 ? -1 : 1
        for (let c = 0; c < 4; c++) {
          const rz = f.z0 + 0.56 + c * 0.96
          // 1. Lower cobalt-blue & white console cabinet [baseY, baseY + 0.76]
          main.block(rx, baseY + 0.42, rz, cabW, 0.68, cabD, 0x1c4ab0, jrPbr().paintedSteel)
          // Glowing cyan floor base trim [baseY, baseY + 0.075]
          detail.block(rx, baseY + 0.038, rz, cabW + 0.03, 0.072, cabD + 0.03, 0x20c4ff, glow)
          // Front glowing circular cyan neon rings & joystick deck on cabinet face
          for (const oz of [-0.22, 0.22]) {
            detail.block(
              rx + faceSign * (cabW * 0.5 + 0.015),
              baseY + 0.36,
              rz + oz,
              0.024,
              0.24,
              0.24,
              0x42e0ff,
              glow,
              0,
              0,
              halfPi,
              cylGeo,
            )
          }
          // Bright white illuminated prize deck [baseY + 0.764, baseY + 0.80]
          main.block(rx, baseY + 0.782, rz, cabW - 0.04, 0.036, cabD - 0.04, 0xf4f7fc, pbr.matteWhiteCeiling)
          // 2. Tall transparent 4-sided glass display chamber [baseY + 0.804, baseY + 1.70] + 4 brushed-chrome corner posts!
          main.block(rx, baseY + 1.252, rz, cabW - 0.08, 0.89, cabD - 0.08, 0xffffff, pbr.clearGlass)
          for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
              detail.block(
                rx + sx * (cabW * 0.5 - 0.03),
                baseY + 1.252,
                rz + sz * (cabD * 0.5 - 0.03),
                0.042,
                0.9,
                0.042,
                0xdce2e8,
                pbr.brushedAluminum,
              )
            }
          }
          // Interior overhead crane gantry rail + mechanical claw + neat plush prizes inside glass!
          detail.block(rx, baseY + 1.63, rz, cabW - 0.2, 0.03, 0.04, 0xc8d0d8, steel)
          detail.block(rx + (c % 2 ? 0.14 : -0.14), baseY + 1.44, rz, 0.03, 0.34, 0.03, 0xd8dce0, steel)
          detail.block(rx + (c % 2 ? 0.14 : -0.14), baseY + 1.24, rz, 0.12, 0.1, 0.12, 0xe8edf2, pbr.brushedAluminum)
          for (const [px, pz, ci] of [
            [-0.24, -0.18, c + r],
            [0.2, -0.16, c + r + 2],
            [-0.18, 0.2, c + r + 4],
            [0.22, 0.18, c + r + 1],
          ] as const) {
            detail.block(rx + px, baseY + 0.9, rz + pz, 0.22, 0.2, 0.22, plushColors[ci % plushColors.length], archPlasterMat(), 0, 0, 0, sphereGeo)
          }
          // 3. Sleek white & electric-blue illuminated top header canopy [baseY + 1.704, baseY + 2.02]
          main.block(rx, baseY + 1.862, rz, cabW + 0.02, 0.31, cabD + 0.02, 0x124ad4, steel)
          detail.block(rx, baseY + 1.702, rz, cabW - 0.16, 0.024, cabD - 0.16, 0xe4faff, glow)
        }
      }
      // Crisp GiGO UFO Catcher glowing top fascia running cleanly across west arcade face + red-rope stanchion
      atlas6f.stamp('gigoCraneHeader', f.x0 + 0.56, baseY + 1.86, cz, -halfPi, { w: 3.6, h: 0.46 })
      for (const sz of [f.z0 + 0.15, cz, f.z1 - 0.15]) {
        detail.block(f.x0 + 0.06, baseY + 0.44, sz, 0.045, 0.88, 0.045, 0xd8dce0, pbr.brushedAluminum, 0, 0, 0, cylGeo)
      }
      detail.pipe(f.x0 + 0.06, baseY + 0.78, f.z0 + 0.15, f.x0 + 0.06, baseY + 0.78, f.z1 - 0.15, 0.036, 0xc9222c, archPlasterMat())
    } else if (f.kind === 'gigoArcadeWall') {
      // East Arcade Showcase: ATARI PONG tabletop, glowing magenta/cyan arcade cabinets, dartboards & pinball!
      // Row of 6 glowing retro/neon cabinets along east wall
      const neonColors = [0xff38b8, 0x26dcff, 0x9b5cff, 0x38ff9c, 0xff9238, 0x26dcff] as const
      for (let i = 0; i < 6; i++) {
        const az = f.z0 + 0.9 + i * 1.8
        main.block(f.x1 - 0.9, baseY + 1.02, az, 1.5, 2.02, 1.56, 0x191d28, pbr.darkCharcoalFrame)
        detail.block(f.x1 - 1.68, baseY + 1.24, az, 0.04, 0.92, 1.32, neonColors[i], glow)
        detail.block(f.x1 - 1.68, baseY + 1.86, az, 0.06, 0.24, 1.42, 0xffffff, glow)
      }
      // Foreground ATARI PONG tabletop & pinball machines on west side of arcade zone
      for (let i = 0; i < 3; i++) {
        const pz = f.z0 + 2.0 + i * 3.4
        main.block(f.x0 + 1.1, baseY + 0.46, pz, 1.65, 0.9, 1.1, 0x1b1e26, pbr.darkCharcoalFrame)
        detail.block(f.x0 + 1.1, baseY + 0.93, pz, 1.48, 0.03, 0.92, i === 1 ? 0x34e0ff : 0xff52c8, glow)
        atlas6f.stamp('gigoArcadeScreen', f.x0 + 0.26, baseY + 0.56, pz, -halfPi, { w: 0.98, h: 0.58 })
      }
    }
  }
}

// ----------------------------------------------------------------------------
// 6. Structural Columns & FrontSide Interior Perimeter Curtain Glazing (4F–6F)
// ----------------------------------------------------------------------------

/**
 * Continuous strictly-FrontSide interior perimeter curtain glazing + mullions along all
 * 6 edges of KITTE_UPPER_OUTLINE on 4F/5F/6F (sealing the 6–35 m inset slab drops into
 * JP Tower's outer skin with 0 DoubleSide materials and 0 coplanar overlaps).
 */
function buildUpperPerimeterGlazing(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  floorY: 18 | 22 | 26,
  ceilY: number,
) {
  const baseY = floorY + 0.036
  const topY = ceilY - 0.036
  const curbH = 0.14
  const railH = 0.07
  const headH = 0.12
  const railY = floorY + 1.15
  const lowGlassY0 = baseY + curbH + 0.008
  const lowGlassY1 = railY - railH * 0.5 - 0.008
  const hiGlassY0 = railY + railH * 0.5 + 0.008
  const hiGlassY1 = topY - headH - 0.008
  const frameMat = floorY === 26 ? pbr.brushedAluminum : pbr.darkCharcoalFrame
  const frameTint = floorY === 26 ? 0xd8dce0 : 0x3b3632
  const totalH = topY - baseY

  // 6 perimeter edges shifted 0.02 m inward from exact outline so corner posts & adjacent runs never share faces
  const edges: readonly [x0: number, z0: number, x1: number, z1: number, ix: number, iz: number][] = [
    [-300, 51, -179.5, 51, 0, 0.02], // North (z = 51.02, clears 6F Sky Theater mullions at 51.18)
    [-179.5, 51, -179.5, 98, -0.02, 0], // East (x = -179.52)
    [-179.5, 98, -203, 98, 0, -0.02], // SE horizontal (z = 97.98)
    [-203, 98, -203, 112, -0.02, 0], // SE vertical (x = -203.02)
    [-203, 112, -300, 112, 0, -0.02], // South (z = 111.98)
    [-300, 112, -300, 51, 0.02, 0], // West (x = -299.98, clears 6F Sky Theater mullions at -299.82)
  ]

  // Crisp corner mullions at the 6 perimeter vertices (strictly disjoint from trimmed edge spans)
  const cornerPts: readonly [number, number][] = [
    [-299.96, 51.04],
    [-179.54, 51.04],
    [-179.54, 97.96],
    [-203.04, 97.96],
    [-203.04, 111.96],
    [-299.96, 111.96],
  ]
  for (const [cx, cz] of cornerPts) {
    main.block(cx, baseY + totalH * 0.5, cz, 0.08, totalH, 0.08, frameTint, frameMat)
  }

  for (const [x0, z0, x1, z1, ix, iz] of edges) {
    const dx = x1 - x0,
      dz = z1 - z0
    const fullLen = Math.hypot(dx, dz)
    const ux = dx / fullLen,
      uz = dz / fullLen
    const trim = 0.09
    const sx = x0 + ix + ux * trim,
      sz = z0 + iz + uz * trim
    const ex = x1 + ix - ux * trim,
      ez = z1 + iz - uz * trim
    const len = fullLen - trim * 2
    const mx = (sx + ex) * 0.5,
      mz = (sz + ez) * 0.5
    const yaw = Math.atan2(-(ez - sz), ex - sx)

    // Disjoint horizontal frame rails (base curb, 1.15 m safety transom, top header)
    main.block(mx, baseY + curbH * 0.5, mz, len, curbH, 0.072, frameTint, frameMat, yaw)
    main.block(mx, railY, mz, len, railH, 0.072, frameTint, frameMat, yaw)
    main.block(mx, topY - headH * 0.5, mz, len, headH, 0.072, frameTint, frameMat, yaw)

    // Strictly FrontSide clear glass panes in lower & upper bays (disjoint Y from rails!)
    main.block(mx, (lowGlassY0 + lowGlassY1) * 0.5, mz, len, lowGlassY1 - lowGlassY0, 0.032, 0xffffff, pbr.clearGlass, yaw)
    main.block(mx, (hiGlassY0 + hiGlassY1) * 0.5, mz, len, hiGlassY1 - hiGlassY0, 0.032, 0xffffff, pbr.clearGlass, yaw)

    // Proud vertical mullions spaced every ~3.2 m (strictly split into lower & upper glass bays -> 0 coplanar!)
    const bays = Math.max(2, Math.round(len / 3.2))
    for (let i = 1; i < bays; i++) {
      const t = i / bays
      const px = sx + (ex - sx) * t
      const pz = sz + (ez - sz) * t
      detail.block(px, (lowGlassY0 + lowGlassY1) * 0.5, pz, 0.056, lowGlassY1 - lowGlassY0 - 0.008, 0.068, frameTint, frameMat, yaw)
      detail.block(px, (hiGlassY0 + hiGlassY1) * 0.5, pz, 0.056, hiGlassY1 - hiGlassY0 - 0.008, 0.068, frameTint, frameMat, yaw)
    }
  }
}

function buildColumns(main: Batch, pbr: OscRetailPbrPalette, floorY: 18 | 22) {
  const baseY = floorY + 0.034
  for (const f of kitteUpperFixtures) {
    if (f.y !== floorY || f.kind !== 'atriumColumn') continue
    const cx = (f.x0 + f.x1) * 0.5
    const cz = (f.z0 + f.z1) * 0.5
    const h = f.height - 0.034
    main.block(cx, baseY + h * 0.5, cz, 0.84, h, 0.84, floorY === 18 ? 0xded6c8 : 0x38332e, floorY === 18 ? pbr.travertine : pbr.darkCharcoalFrame)
    main.block(cx, baseY + 0.1, cz, 0.88, 0.18, 0.88, 0x5c534c, pbr.brushedBronze)
  }
}

// ----------------------------------------------------------------------------
// 7. Public Scene Builder Entry Point: kitteUpperArt(scene)
// ----------------------------------------------------------------------------

export function kitteUpperArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const { atlas4f, atlas5f, atlas6f } = createKitteUpperAtlases()

  // ---- 4F Groups (including 1F–4F Grand Atrium 5F Soffit Cap in atriumEdgeGroup!) ----
  const atrium4fEdge = new T.Group()
  atrium4fEdge.name = 'KITTE 4F Atrium Overlook & 5F Soffit Cap'
  const main4f = new T.Group()
  main4f.name = 'KITTE 4F Dining & AxCROSS'
  const detail4f = new T.Group()
  detail4f.name = 'KITTE 4F Details'

  // ---- 5F Groups ----
  const main5f = new T.Group()
  main5f.name = 'KITTE 5F Fine Dining'
  const detail5f = new T.Group()
  detail5f.name = 'KITTE 5F Details'

  // ---- 6F Groups ----
  const sky6fEdge = new T.Group()
  sky6fEdge.name = 'KITTE 6F Sky Theater Mullions & Roof Cap'
  const main6f = new T.Group()
  main6f.name = 'KITTE 6F Sky Theater GiGO Starbucks'
  const detail6f = new T.Group()
  detail6f.name = 'KITTE 6F Details'

  scene.add(atrium4fEdge, main4f, detail4f, main5f, detail5f, sky6fEdge, main6f, detail6f)

  // Build 4F
  const b4Main = new Batch(main4f)
  const b4Det = new Batch(detail4f)
  const b4Edge = new Batch(atrium4fEdge)
  build4fFloorAndAtrium(b4Main, b4Det, b4Edge, atlas4f, pbr)
  buildUpperPerimeterGlazing(b4Main, b4Det, pbr, KITTE_4F_Y, 21.81)
  buildColumns(b4Main, pbr, KITTE_4F_Y)
  for (const s of kitteUpperShops.filter((x) => x.y === KITTE_4F_Y)) {
    buildStorefront(b4Main, b4Det, atlas4f, pbr, s)
  }
  b4Edge.finish(180)
  b4Main.finish(125)
  b4Det.finish(85)
  atlas4f.flush(main4f, 120)

  // Build 5F
  const b5Main = new Batch(main5f)
  const b5Det = new Batch(detail5f)
  build5fFloorAndCeiling(b5Main, b5Det, pbr)
  buildUpperPerimeterGlazing(b5Main, b5Det, pbr, KITTE_5F_Y, 25.75)
  buildColumns(b5Main, pbr, KITTE_5F_Y)
  for (const s of kitteUpperShops.filter((x) => x.y === KITTE_5F_Y)) {
    buildStorefront(b5Main, b5Det, atlas5f, pbr, s)
  }
  b5Main.finish(125)
  b5Det.finish(85)
  atlas5f.flush(main5f, 120)

  // Build 6F
  const b6Main = new Batch(main6f)
  const b6Det = new Batch(detail6f)
  const b6Edge = new Batch(sky6fEdge)
  build6fFloorAndCeiling(b6Main, b6Det, b6Edge, atlas6f, pbr)
  buildUpperPerimeterGlazing(b6Main, b6Det, pbr, KITTE_6F_Y, 31.72)
  build6fFixtures(b6Main, b6Det, atlas6f, pbr)
  for (const s of kitteUpperShops.filter((x) => x.y === KITTE_6F_Y)) {
    buildStorefront(b6Main, b6Det, atlas6f, pbr, s)
  }
  b6Edge.finish(240)
  b6Main.finish(135)
  b6Det.finish(95)
  atlas6f.flush(main6f, 130)

  // Per-floor visibility gating via oscFloorVisibility()
  const tick4f = oscFloorVisibility({
    floorY: KITTE_4F_Y,
    x0: -300,
    x1: -179.5,
    z0: 51,
    z1: 112,
    pad: 75,
    dy: 4.5,
    detailPad: 55,
    detailDy: 3.8,
    atriumPad: 175,
    atriumMinY: -1,
  }).attach(main4f, detail4f, atrium4fEdge)

  const tick5f = oscFloorVisibility({
    floorY: KITTE_5F_Y,
    x0: -300,
    x1: -179.5,
    z0: 51,
    z1: 112,
    pad: 75,
    dy: 4.5,
    detailPad: 55,
    detailDy: 3.8,
  }).attach(main5f, detail5f)

  const tick6f = oscFloorVisibility({
    floorY: KITTE_6F_Y,
    x0: -300,
    x1: -179.5,
    z0: 51,
    z1: 112,
    pad: 80,
    dy: 6.5,
    detailPad: 60,
    detailDy: 5.2,
    atriumPad: 240,
    atriumMinY: 0,
  }).attach(main6f, detail6f, sky6fEdge)

  return (p: Pos) => {
    tick4f(p)
    // Keep 4F atrium soffit cap visible on 1F–4F looking up, and hide cleanly once on 5F+
    if (p.y > 21.9) atrium4fEdge.visible = false
    tick5f(p)
    tick6f(p)
  }
}
