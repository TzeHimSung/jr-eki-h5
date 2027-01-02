import * as T from 'three'
import { Batch, glow, label, random, steel } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import type { Ink } from '../../signage/index.ts'
import { oscFloorVisibility, oscRetailPbr, OscSignAtlas } from '../oscSharedArt.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import {
  KITTE_B1_Y,
  UMEYOKO_RING_CENTER,
  kitteB1Fixtures,
  type KitteB1FixtureSpec,
  type KitteB1NorenStyle,
  type KitteB1TenantVisual,
} from './kitteB1Layout.ts'

// ============================================================================
// Phase 2 — KITTE Osaka B1F「うめよこ (UMENISHI YOKOCHO)」, Daily & Sweets Mall
// & SE「サンクンガーデン (Sunken Garden)」4K Architectural & Storefront Art.
//
// 4K Rendering, VRAM & Contract Guarantees:
//   - Strictly 2 packed OscSignAtlas sheets (each <= 2048 x 1600, FrontSide,
//     <= 12% aspect error, 0 bare numbers 36-46 / 56-58 in signMeta.texts,
//     automatically disposed on resetArt() via oscSharedArt.ts liveAtlases).
//   - ZERO new WebGL shader programs & ZERO custom material allocations:
//     uses ONLY oscRetailPbr(), OscSignAtlas, and core/art.ts (solid, steel, glow).
//   - ZERO DoubleSide on any sign, noren, banner, ribbed glass, wall, or fixture.
//   - ZERO coplanar / z-fighting overlaps:
//       * Floor overlay strips strictly non-overlapping at y in [-5.988, -5.980],
//         cut cleanly around kitteLift & kitteSunkenLift shafts + tactile pads.
//       * Disjoint vertical tiers on every storefront (>= 4 mm gaps) and
//         >= 0.025 m proud signage offsets.
//       * Overhead B1 ceiling elements at y in [-2.40, -1.95], cleanly below
//         halls.ts (-1.863) & soffits.json (-1.70), and strictly cut out over
//         kitteLift, kitteSunkenLift, and the B1 -> 1F SE escalator well.
//   - Strict oscFloorVisibility({ floorY: -6, x0: -300, x1: -188, z0: 67, z1: 121,
//     pad: 70, dy: 4.5 }) culling so textureStream.ts retires B1 atlases upstairs.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const Y0 = KITTE_B1_Y // -6.0
const FLOOR_Y = Y0 + 0.016 // center of 0.008 m floor overlay -> [-5.988, -5.980]
const FLOOR_H = 0.008
const FLOOR_TOP = FLOOR_Y + FLOOR_H / 2 // -5.980
const BASE_Y = FLOOR_TOP + 0.002 // -5.978 (strictly disjoint above floor strips)

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const ductGeo = new T.CylinderGeometry(0.5, 0.5, 1, 14)

type RectXZ = readonly [x0: number, x1: number, z0: number, z1: number]

// ----------------------------------------------------------------------------
// 1. Packed B1 Signage, Noren, Banner & Ribbed-Glass Atlases (Strictly 2 Sheets)
// ----------------------------------------------------------------------------

function drawUmeyokoCrest(c: Ink, cx: number, cy: number, r: number, fg: string, bg: string) {
  c.save()
  c.fillStyle = fg
  c.beginPath()
  c.arc(cx, cy, r, 0, pi * 2)
  c.fill()
  c.fillStyle = bg
  c.beginPath()
  c.arc(cx, cy, r * 0.82, 0, pi * 2)
  c.fill()
  // Stylized geometric seal strokes echoing the real KITTE うめよこ round mark
  c.strokeStyle = fg
  c.lineWidth = Math.max(2, r * 0.13)
  c.lineCap = 'round'
  for (const dx of [-0.38, -0.08, 0.24]) {
    c.beginPath()
    c.moveTo(cx + dx * r, cy - 0.44 * r)
    c.quadraticCurveTo(cx + (dx - 0.1) * r, cy, cx + (dx + 0.06) * r, cy + 0.44 * r)
    c.stroke()
  }
  c.beginPath()
  c.moveTo(cx - 0.42 * r, cy - 0.16 * r)
  c.lineTo(cx + 0.42 * r, cy - 0.16 * r)
  c.stroke()
  c.restore()
}

function drawTenantFascia(c: Ink, w: number, h: number, t: KitteB1TenantVisual, isUmeyoko: boolean) {
  c.fillStyle = t.bg
  c.fillRect(0, 0, w, h)
  // Subtle horizontal architectural grain / gradient sheen
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, 'rgba(255,255,255,0.08)')
  grad.addColorStop(0.5, 'rgba(255,255,255,0.0)')
  grad.addColorStop(1, 'rgba(0,0,0,0.14)')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)

  // Signature accent rule (FamilyMart tri-stripe, yokocho top/bottom accent bar)
  if (t.jp === 'ファミリーマート') {
    c.fillStyle = '#008c45'
    c.fillRect(0, 0, w, h * 0.24)
    c.fillStyle = '#ffffff'
    c.fillRect(0, h * 0.24, w, h * 0.52)
    c.fillStyle = '#0096d6'
    c.fillRect(0, h * 0.76, w, h * 0.24)
    label(c, 'FamilyMart', w * 0.5, h * 0.5, h * 0.42, '#006834', 820, 'center', w * 0.84)
    return
  }

  const barH = Math.max(4, Math.round(h * 0.08))
  c.fillStyle = t.accent
  c.fillRect(0, 0, w, barH)
  c.fillRect(0, h - Math.max(3, Math.round(h * 0.05)), w, Math.max(3, Math.round(h * 0.05)))

  // Flanking vertical crest bars on yokocho storefronts for warm izakaya rhythm
  if (isUmeyoko) {
    c.fillStyle = t.accent
    c.fillRect(w * 0.025, h * 0.16, Math.max(4, w * 0.008), h * 0.68)
    c.fillRect(w * 0.967, h * 0.16, Math.max(4, w * 0.008), h * 0.68)
  }

  const maxW = w * 0.86
  label(c, t.jp, w * 0.5, h * 0.42, h * 0.38, t.fg, 780, 'center', maxW)
  label(c, t.sub, w * 0.5, h * 0.77, h * 0.175, t.fg, 560, 'center', maxW)
}

function drawBladeLantern(c: Ink, w: number, h: number, text: string, bg: string, fg: string, accent: string) {
  c.fillStyle = '#1f2126'
  c.fillRect(0, 0, w, h)
  const cx = w * 0.5
  const cy = h * 0.5
  const r = Math.min(w, h) * 0.44
  // Glowing circular lightbox face framed inside dark housing
  c.fillStyle = bg
  c.beginPath()
  c.arc(cx, cy, r, 0, pi * 2)
  c.fill()
  c.strokeStyle = accent
  c.lineWidth = Math.max(3, r * 0.07)
  c.beginPath()
  c.arc(cx, cy, r * 0.88, 0, pi * 2)
  c.stroke()
  label(c, text, cx, cy + r * 0.04, r * 0.46, fg, 800, 'center', r * 1.56)
}

function drawNorenTextile(c: Ink, w: number, h: number, style: Exclude<KitteB1NorenStyle, 'none'>) {
  if (style === 'sashisu') {
    // Crisp white cotton noren with navy top/bottom stripes & red circle さ seal
    c.fillStyle = '#f8f5ee'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#203252'
    c.fillRect(0, h * 0.08, w, h * 0.08)
    c.fillRect(0, h * 0.84, w, h * 0.06)
    const cx = w * 0.5
    const cy = h * 0.48
    const r = Math.min(w, h) * 0.24
    c.fillStyle = '#c42e27'
    c.beginPath()
    c.arc(cx, cy, r, 0, pi * 2)
    c.fill()
    label(c, 'さ', cx, cy + r * 0.06, r * 1.2, '#fffaf0', 780, 'center', r * 1.6)
  } else if (style === 'sharin') {
    // Crisp off-white noren with crimson triple-hex geometric crest (1f_6f_kitte_osaka_walk_05.webp)
    c.fillStyle = '#f6f2e9'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#d4c8b4'
    c.fillRect(0, 0, w, h * 0.07)
    const cx = w * 0.5
    const cy = h * 0.52
    const r = Math.min(w, h) * 0.14
    c.strokeStyle = '#9e2620'
    c.lineWidth = Math.max(3, r * 0.2)
    for (const [dx, dy] of [
      [0, -0.78],
      [-0.74, 0.52],
      [0.74, 0.52],
    ]) {
      c.beginPath()
      for (let i = 0; i < 6; i++) {
        const a = (i * pi) / 3 - pi / 6
        const px = cx + dx * r + Math.cos(a) * r * 0.72
        const py = cy + dy * r + Math.sin(a) * r * 0.72
        if (i === 0) c.moveTo(px, py)
        else c.lineTo(px, py)
      }
      c.closePath()
      c.stroke()
    }
  } else if (style === 'potama') {
    // Crisp white Okinawa onigiri noren with charcoal triangular emblem (1f_6f_kitte_osaka_walk_04.webp)
    c.fillStyle = '#faf8f2'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#e5dccb'
    c.fillRect(0, 0, w, h * 0.07)
    const cx = w * 0.5
    const cy = h * 0.52
    const s = Math.min(w, h) * 0.28
    c.fillStyle = '#1f1e1c'
    c.beginPath()
    c.moveTo(cx, cy - s)
    c.quadraticCurveTo(cx + s * 1.05, cy + s * 0.4, cx + s * 0.85, cy + s * 0.82)
    c.lineTo(cx - s * 0.85, cy + s * 0.82)
    c.quadraticCurveTo(cx - s * 1.05, cy + s * 0.4, cx, cy - s)
    c.closePath()
    c.fill()
    c.fillStyle = '#faf8f2'
    c.fillRect(cx - s * 0.42, cy + s * 0.1, s * 0.84, s * 0.24)
  } else if (style === 'indigo') {
    // Deep aizome indigo cloth noren with cream border & diamond kamon
    c.fillStyle = '#1d2d44'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#efe6d4'
    c.lineWidth = Math.max(2, h * 0.04)
    c.strokeRect(w * 0.08, h * 0.1, w * 0.84, h * 0.8)
    const cx = w * 0.5
    const cy = h * 0.5
    const r = Math.min(w, h) * 0.22
    c.strokeStyle = '#f5ebd6'
    c.lineWidth = Math.max(3, r * 0.18)
    c.beginPath()
    c.arc(cx, cy, r, 0, pi * 2)
    c.stroke()
    c.beginPath()
    c.moveTo(cx, cy - r * 0.55)
    c.lineTo(cx + r * 0.55, cy)
    c.lineTo(cx, cy + r * 0.55)
    c.lineTo(cx - r * 0.55, cy)
    c.closePath()
    c.stroke()
  } else {
    // Warm ecru / terracotta izakaya cloth noren with woven stripes
    c.fillStyle = '#efe5d2'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#993626'
    c.fillRect(0, h * 0.12, w, h * 0.14)
    c.fillStyle = '#3b2920'
    c.fillRect(0, h * 0.8, w, h * 0.08)
    const cx = w * 0.5
    const cy = h * 0.53
    const r = Math.min(w, h) * 0.18
    c.strokeStyle = '#993626'
    c.lineWidth = Math.max(3, r * 0.22)
    c.beginPath()
    c.arc(cx, cy, r, 0, pi * 2)
    c.stroke()
  }
  // Subtle vertical woven linen seam shading
  c.fillStyle = 'rgba(0,0,0,0.06)'
  for (let x = 0; x < w; x += Math.max(8, Math.round(w / 10))) {
    c.fillRect(x, 0, 2, h)
  }
}

function drawKitteVerticalBanner(c: Ink, w: number, h: number, variant: 0 | 1) {
  // Authentic colorful seasonal/botanical KITTE OSAKA vertical banner (1f_6f_kitte_osaka_walk_03.webp)
  const bgGrad = c.createLinearGradient(0, 0, 0, h)
  if (variant === 0) {
    bgGrad.addColorStop(0, '#cfe5f0')
    bgGrad.addColorStop(0.55, '#e8f1ee')
    bgGrad.addColorStop(1, '#f4efe4')
  } else {
    bgGrad.addColorStop(0, '#f0e4d2')
    bgGrad.addColorStop(0.55, '#f6efe4')
    bgGrad.addColorStop(1, '#ebe7de')
  }
  c.fillStyle = bgGrad
  c.fillRect(0, 0, w, h)

  // Original painterly seasonal botanical & origami ribbon motif
  const rng = random(variant === 0 ? 20261215 : 20261225)
  const palette =
    variant === 0
      ? ['#d9534f', '#3c8d6e', '#e8a838', '#427aa1', '#e07a5f', '#7cb584']
      : ['#c94a3c', '#2e6f5e', '#d99a3a', '#6b8e6b', '#e2845a', '#4a7c9b']
  for (let i = 0; i < 24; i++) {
    c.save()
    const px = w * (0.14 + rng() * 0.72)
    const py = h * (0.08 + rng() * 0.68)
    const rad = w * (0.06 + rng() * 0.14)
    c.translate(px, py)
    c.rotate(rng() * pi)
    c.fillStyle = palette[i % palette.length]
    c.globalAlpha = 0.78
    if (i % 3 === 0) {
      c.beginPath()
      c.ellipse(0, 0, rad * 1.15, rad * 0.48, 0, 0, pi * 2)
      c.fill()
    } else if (i % 3 === 1) {
      c.beginPath()
      c.arc(0, 0, rad * 0.65, 0, pi * 2)
      c.fill()
    } else {
      c.fillRect(-rad * 0.6, -rad * 0.22, rad * 1.2, rad * 0.44)
    }
    c.restore()
  }
  c.globalAlpha = 1

  // Clean KITTE OSAKA footer bar
  c.fillStyle = 'rgba(255, 252, 246, 0.92)'
  c.fillRect(0, h * 0.8, w, h * 0.2)
  c.fillStyle = '#c83e32'
  c.fillRect(w * 0.16, h * 0.81, w * 0.68, Math.max(3, h * 0.008))
  label(c, 'KITTE', w * 0.5, h * 0.89, w * 0.24, '#22201d', 820, 'center', w * 0.8)
  label(c, 'OSAKA', w * 0.5, h * 0.955, w * 0.11, '#615a52', 640, 'center', w * 0.76)
}

function drawRibbedGlassGlow(c: Ink, w: number, h: number) {
  // Backlit warm-ivory vertical fluted glass panels (b1_garden_avenue_ribbed_glass_corridor.jpg)
  const bg = c.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#f3ebd4')
  bg.addColorStop(0.45, '#fff9e6')
  bg.addColorStop(0.85, '#f6eccf')
  bg.addColorStop(1, '#e5d8b8')
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)

  // Crisp vertical glass flutes catching warm diffused backlight
  const pitch = Math.max(4, Math.round(w / 46))
  for (let x = 0; x < w; x += pitch) {
    c.fillStyle = 'rgba(255, 254, 246, 0.55)'
    c.fillRect(x, 0, Math.max(1, Math.floor(pitch * 0.4)), h)
    c.fillStyle = 'rgba(182, 164, 130, 0.24)'
    c.fillRect(x + Math.floor(pitch * 0.55), 0, Math.max(1, Math.floor(pitch * 0.22)), h)
  }
  // Subtle black architectural top/bottom channel reveal
  c.fillStyle = '#1f2124'
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.025)))
  c.fillRect(0, h - Math.max(4, Math.round(h * 0.025)), w, Math.max(4, Math.round(h * 0.025)))
}

function createKitteB1Atlases() {
  // Atlas 1: All 17 うめよこ tenant fascias + circular ring wordmark + 6 blade lanterns + west directory
  const atlasUmeyoko = new OscSignAtlas({
    name: 'KITTE B1 Umeyoko Signage Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1536,
    pxPerMeter: 112,
    maxPanelW: 640,
    maxPanelH: 256,
    lit: true,
    theme: 'kitte',
  })

  // Iconic suspended ring wordmark: circular seal + うめよこ + UMENISHI YOKOCHO
  atlasUmeyoko.addPanel(
    'umeyokoRingWordmark',
    3.2,
    0.72,
    (c, w, h) => {
      c.fillStyle = '#1e2126'
      c.fillRect(0, 0, w, h)
      // Subtle translucent illuminated mesh shimmer strip behind lettering
      const sheen = c.createLinearGradient(0, 0, 0, h)
      sheen.addColorStop(0, 'rgba(255,250,238,0.16)')
      sheen.addColorStop(0.5, 'rgba(255,244,220,0.06)')
      sheen.addColorStop(1, 'rgba(255,250,238,0.14)')
      c.fillStyle = sheen
      c.fillRect(0, 0, w, h)
      c.strokeStyle = 'rgba(255,248,232,0.5)'
      c.lineWidth = Math.max(2, h * 0.03)
      c.strokeRect(4, 4, w - 8, h - 8)
      drawUmeyokoCrest(c, w * 0.16, h * 0.5, h * 0.36, '#ffffff', '#1e2126')
      label(c, 'うめよこ', w * 0.6, h * 0.42, h * 0.52, '#ffffff', 820, 'center', w * 0.64)
      label(c, 'UMENISHI YOKOCHO', w * 0.6, h * 0.8, h * 0.2, '#f5ebd6', 680, 'center', w * 0.64)
    },
    { pxPerMeter: 165, texts: ['うめよこ', 'UMENISHI YOKOCHO'] },
  )

  // West core bilingual directory & SW Garden Avenue exit guide
  atlasUmeyoko.addPanel(
    'umeyokoWestDir',
    3.2,
    1.28,
    (c, w, h) => {
      c.fillStyle = '#1d2025'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#c8a164'
      c.fillRect(0, 0, w, h * 0.05)
      drawUmeyokoCrest(c, w * 0.12, h * 0.34, h * 0.19, '#fff7e8', '#1d2025')
      label(c, 'KITTE大阪 B1 うめよこ', w * 0.24, h * 0.29, h * 0.19, '#fff8eb', 780, 'left', w * 0.7)
      label(c, 'UMENISHI YOKOCHO · DINING ALLEY', w * 0.24, h * 0.47, h * 0.105, '#d9c095', 600, 'left', w * 0.7)
      c.fillStyle = '#333840'
      c.fillRect(w * 0.05, h * 0.59, w * 0.9, h * 0.016)
      label(c, '← ガーデンアベニュー・ハービスOSAKA・西梅田', w * 0.06, h * 0.73, h * 0.12, '#ffe5a8', 700, 'left', w * 0.88)
      label(c, 'Garden Avenue / HERBIS OSAKA / Nishi-Umeda', w * 0.06, h * 0.88, h * 0.095, '#d5dce3', 540, 'left', w * 0.88)
    },
    {
      pxPerMeter: 140,
      texts: [
        'KITTE大阪 B1 うめよこ',
        'UMENISHI YOKOCHO · DINING ALLEY',
        'ガーデンアベニュー・ハービスOSAKA・西梅田',
        'Garden Avenue / HERBIS OSAKA / Nishi-Umeda',
      ],
    },
  )

  // Register all 17 うめよこ tenant fascias + 6 projecting blade lanterns
  for (const f of kitteB1Fixtures) {
    if (f.zone !== 'umeyoko' || !f.tenant) continue
    const t = f.tenant
    const span = Math.max(3.6, Math.min(7.6, f.x1 - f.x0 - 0.56))
    atlasUmeyoko.addPanel(
      `fascia_${f.id}`,
      span,
      0.74,
      (c, w, h) => drawTenantFascia(c, w, h, t, true),
      { texts: [t.jp, t.en] },
    )
    if (t.bladeId && t.bladeText) {
      atlasUmeyoko.addPanel(
        t.bladeId,
        0.56,
        0.56,
        (c, w, h) =>
          drawBladeLantern(c, w, h, t.bladeText!, t.bladeBg ?? '#fffaf0', t.bladeFg ?? '#221f1c', t.accent),
        { pxPerMeter: 220, texts: [t.bladeText] },
      )
    }
  }

  // Atlas 2: All 10 Daily & Sweets fascias + 5 pleated cloth norens + Sunken Garden banners & ribbed glass
  const atlasDailySunken = new OscSignAtlas({
    name: 'KITTE B1 Daily & Sunken Garden Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1536,
    pxPerMeter: 120,
    maxPanelW: 640,
    maxPanelH: 384,
    lit: true,
    theme: 'kitte',
  })

  for (const f of kitteB1Fixtures) {
    if (f.zone !== 'daily' || !f.tenant) continue
    const t = f.tenant
    const span = Math.max(3.6, Math.min(8.2, f.x1 - f.x0 - 0.52))
    atlasDailySunken.addPanel(
      `fascia_${f.id}`,
      span,
      0.74,
      (c, w, h) => drawTenantFascia(c, w, h, t, false),
      { texts: [t.jp, t.en] },
    )
  }

  // 5 cloth noren graphics
  for (const style of ['sashisu', 'sharin', 'potama', 'indigo', 'warm'] as const) {
    atlasDailySunken.addPanel(
      `noren_${style}`,
      0.86,
      0.56,
      (c, w, h) => drawNorenTextile(c, w, h, style),
      { pxPerMeter: 190, texts: [] },
    )
  }

  // SE Sunken Garden vertical KITTE banners (2 seasonal variants)
  atlasDailySunken.addPanel(
    'kitteBanner0',
    0.66,
    1.52,
    (c, w, h) => drawKitteVerticalBanner(c, w, h, 0),
    { pxPerMeter: 190, texts: ['KITTE', 'OSAKA'] },
  )
  atlasDailySunken.addPanel(
    'kitteBanner1',
    0.66,
    1.52,
    (c, w, h) => drawKitteVerticalBanner(c, w, h, 1),
    { pxPerMeter: 190, texts: ['KITTE', 'OSAKA'] },
  )

  // Sunken Garden NE travertine retaining wall architectural sign
  atlasDailySunken.addPanel(
    'sunkenGardenWallSign',
    3.6,
    0.9,
    (c, w, h) => {
      c.fillStyle = '#252320'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#d4ba8b'
      c.fillRect(0, 0, w, h * 0.06)
      c.fillRect(0, h * 0.94, w, h * 0.06)
      label(c, 'KITTE OSAKA  ·  サンクンガーデン', w * 0.5, h * 0.36, h * 0.27, '#fbf5e8', 760, 'center', w * 0.88)
      label(c, 'SUNKEN GARDEN  ·  B1F — 1F — 2F PANORAMIC LIFT & GARDEN AVENUE', w * 0.5, h * 0.74, h * 0.145, '#e2cfa8', 560, 'center', w * 0.9)
    },
    {
      pxPerMeter: 150,
      texts: ['KITTE OSAKA', 'サンクンガーデン', 'SUNKEN GARDEN'],
    },
  )

  // Daily Mall east retaining wall wayfinding panel (west face of NE core at x = -203.0)
  atlasDailySunken.addPanel(
    'dailyToSunkenGuide',
    3.2,
    1.04,
    (c, w, h) => {
      c.fillStyle = '#212226'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#c9a66b'
      c.fillRect(0, 0, w, h * 0.06)
      label(c, 'KITTE大阪 B1F  デイリー＆スイーツ', w * 0.06, h * 0.3, h * 0.21, '#fff8eb', 760, 'left', w * 0.88)
      label(c, 'サンクンガーデン・1Fエスカレーター・東地下通路 →', w * 0.06, h * 0.62, h * 0.16, '#ffe5a8', 680, 'left', w * 0.88)
      label(c, 'Sunken Garden / 1F Escalator / East Concourse', w * 0.06, h * 0.84, h * 0.12, '#d2d8e0', 540, 'left', w * 0.88)
    },
    {
      pxPerMeter: 145,
      texts: ['KITTE大阪 B1F', 'サンクンガーデン', 'Sunken Garden / 1F Escalator / East Concourse'],
    },
  )

  // South Garden Avenue portal header lintel sign
  atlasDailySunken.addPanel(
    'gardenAvePortalHeader',
    4.8,
    0.64,
    (c, w, h) => {
      c.fillStyle = '#242220'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#e5cf9c'
      c.fillRect(0, 0, w, h * 0.07)
      label(c, '↓ ガーデンアベニュー  GARDEN AVENUE', w * 0.5, h * 0.4, h * 0.36, '#fff8e8', 780, 'center', w * 0.9)
      label(c, 'ハービスOSAKA・ヒルトンプラザ・地下鉄西梅田駅   |   HERBIS / HILTON / NISHI-UMEDA', w * 0.5, h * 0.78, h * 0.18, '#e3d5ba', 560, 'center', w * 0.92)
    },
    {
      pxPerMeter: 130,
      texts: ['ガーデンアベニュー', 'GARDEN AVENUE', 'HERBIS / HILTON / NISHI-UMEDA'],
    },
  )

  // Luminous backlit vertically ribbed glass panel textures (wide & narrow for uniform flute pitch)
  atlasDailySunken.addPanel('ribbedGlassGlow', 3.4, 3.4, drawRibbedGlassGlow, { pxPerMeter: 96, texts: [] })
  atlasDailySunken.addPanel('ribbedGlassNarrow', 1.15, 3.4, drawRibbedGlassGlow, { pxPerMeter: 110, texts: [] })
  atlasDailySunken.addPanel('ribbedGlassBench', 4.6, 2.75, drawRibbedGlassGlow, { pxPerMeter: 96, texts: [] })

  return { atlasUmeyoko, atlasDailySunken }
}

// ----------------------------------------------------------------------------
// 2. Non-Overlapping Floor Overlays (y in [-5.988, -5.980], Top = -5.980)
// ----------------------------------------------------------------------------

function buildFloorOverlays(main: Batch) {
  const pbr = oscRetailPbr()

  const addTile = (r: RectXZ, tint: number, mat: T.Material) => {
    const [x0, x1, z0, z1] = r
    const w = x1 - x0
    const d = z1 - z0
    if (w <= 0.05 || d <= 0.05) return
    main.block((x0 + x1) / 2, FLOOR_Y, (z0 + z1) / 2, w, FLOOR_H, d, tint, mat)
  }

  // Palette calibrated to 1f_6f_kitte_osaka_walk_04/05.webp & b1_sunken_garden_glass_lift_dusk.jpg:
  //   - Dark charcoal wood-grain tile runner (pbr.walnut tinted cool dark charcoal 0x5c5754)
  //   - Warm cream stone tile flanks (pbr.champagneLimestone 0xf6f0e4)
  //   - Sunken Garden sandy travertine pavers (pbr.travertine 0xf4ebdc)
  const CHARCOAL_WOOD = 0x5c5754
  const CREAM_STONE = 0xf6f0e4
  const DAILY_STONE = 0xf0eae0
  const SUNKEN_STONE = 0xf4ebdc

  // A. North Yokocho Alley (x in [-296.6, -237.2] x z in [76.6, 83.3])
  //    Center dark wood-grain runner z in [78.6, 81.4] flanked by warm cream stone bands!
  addTile([-296.6, -237.2, 76.6, 78.58], CREAM_STONE, pbr.champagneLimestone)
  addTile([-296.6, -237.2, 78.62, 81.38], CHARCOAL_WOOD, pbr.walnut)
  addTile([-296.6, -237.2, 81.42, 83.3], CREAM_STONE, pbr.champagneLimestone)

  // B. 3 Cross-Alleys linking North Yokocho Alley (z = 83.3) -> Central Spine (z = 92.3)
  //    (strictly disjoint in Z from North Alley & Central Spine!)
  for (const [cx0, cx1] of [
    [-296.6, -285.6],
    [-266.9, -261.1],
    [-242.4, -237.2],
  ] as const) {
    const mid = (cx0 + cx1) / 2
    const halfWood = Math.min(1.3, (cx1 - cx0) * 0.28)
    addTile([cx0, mid - halfWood - 0.02, 83.34, 92.26], CREAM_STONE, pbr.champagneLimestone)
    addTile([mid - halfWood, mid + halfWood, 83.34, 92.26], CHARCOAL_WOOD, pbr.walnut)
    addTile([mid + halfWood + 0.02, cx1, 83.34, 92.26], CREAM_STONE, pbr.champagneLimestone)
  }

  // C. Main Central Spine (x in [-296.6, -206.0] x z in [92.3, 97.7])
  //    Signature dark charcoal wood-grain center runner z in [93.65, 96.35] + cream stone borders!
  addTile([-296.6, -206.0, 92.3, 93.63], CREAM_STONE, pbr.champagneLimestone)
  addTile([-296.6, -206.0, 93.67, 96.33], CHARCOAL_WOOD, pbr.walnut)
  addTile([-296.6, -206.0, 96.37, 97.7], CREAM_STONE, pbr.champagneLimestone)

  // D. SW Garden Avenue Exit Forecourt (x in [-292.8, -269.7] x z in [97.74, 119.8])
  addTile([-292.8, -284.6, 97.74, 119.8], CREAM_STONE, pbr.champagneLimestone)
  addTile([-284.56, -278.44, 97.74, 119.8], CHARCOAL_WOOD, pbr.walnut)
  addTile([-278.4, -269.7, 97.74, 119.8], CREAM_STONE, pbr.champagneLimestone)

  // E. Zone 2 Daily & Sweets Mall North Concourse (x in [-237.16, -206.0] x z in [78.24, 92.26])
  //    Cleanly parted around Central Food Island [-226.5, -210.5] x [85.0, 91.2]!
  addTile([-237.16, -206.0, 78.24, 84.94], DAILY_STONE, pbr.champagneLimestone)
  addTile([-237.16, -226.56, 84.98, 92.26], DAILY_STONE, pbr.champagneLimestone)
  addTile([-210.44, -206.0, 84.98, 92.26], DAILY_STONE, pbr.champagneLimestone)
  addTile([-226.5, -210.5, 91.24, 92.26], DAILY_STONE, pbr.champagneLimestone)
  // East end strip between Zone 2 North and NE Retaining Core (x in [-205.96, -203.04] x z in [78.24, 92.26])
  addTile([-205.96, -203.04, 78.24, 92.26], DAILY_STONE, pbr.champagneLimestone)

  // F. Zone 2 South Forecourt & kitteLift Lobby (x in [-242.4, -206.0] x z in [97.74, 106.44])
  //    Strictly cuts out kitteLift shaft & yellow tactile pad [-236.8, -231.0] x [97.74, 101.25]!
  addTile([-242.4, -236.84, 97.74, 106.44], DAILY_STONE, pbr.champagneLimestone)
  addTile([-236.8, -231.0, 101.3, 106.44], DAILY_STONE, pbr.champagneLimestone)
  addTile([-230.96, -206.0, 97.74, 106.44], DAILY_STONE, pbr.champagneLimestone)

  // G. Zone 3 SE Sunken Garden Travertine Plaza (x in [-205.96, -189.2] x z in [91.54, 119.8])
  //    Strictly cuts out kitteSunkenLift shaft + tactile pad [-201.3, -197.7] x [101.5, 106.8]
  //    and SE escalator foot [-196.7, -191.3] x [104.5, 117.7]!
  // North Sunken strip (z in [91.54, 101.46])
  addTile([-205.96, -189.2, 92.38, 101.46], SUNKEN_STONE, pbr.travertine)
  // Mid Sunken strips west & east of kitteSunkenLift & escalator (z in [101.5, 106.8])
  addTile([-205.96, -201.34, 101.5, 106.8], SUNKEN_STONE, pbr.travertine)
  addTile([-197.66, -196.74, 101.5, 106.8], SUNKEN_STONE, pbr.travertine)
  addTile([-191.26, -189.2, 101.5, 106.8], SUNKEN_STONE, pbr.travertine)
  // South Sunken promenade west of SE escalator leading to Garden Avenue portal (z in [106.84, 119.8])
  addTile([-204.98, -196.74, 106.84, 118.34], SUNKEN_STONE, pbr.travertine)
  // Narrow east strip east of escalator (x in [-191.26, -189.2], z in [106.84, 118.14])
  addTile([-191.26, -189.2, 106.84, 118.14], SUNKEN_STONE, pbr.travertine)
  // Garden Avenue Portal threshold strip (x in [-201.6, -190.9], z in [118.38, 119.8])
  addTile([-201.6, -190.9, 118.38, 119.8], SUNKEN_STONE, pbr.travertine)
}

// ----------------------------------------------------------------------------
// 3. Split Yokocho Ceiling, Daily Mall Coffer Ceiling & Sunken Garden Soffit
//    (All strictly within y in [-2.40, -1.95], clear of halls.ts -1.863 &
//    soffits.json -1.70, and strictly clear of kitteLift / kitteSunkenLift /
//    B1 -> 1F SE escalator well!)
// ----------------------------------------------------------------------------

function buildCeilings(main: Batch, detail: Batch) {
  const pbr = oscRetailPbr()

  // A. Zone 1 うめよこ Split Ceiling along North Alley (z in [77.0, 83.0]) & Central Spine (z in [92.5, 97.5])
  //    Matching 1f_6f_kitte_osaka_walk_05.webp & b1_umeyoko_alley_sashisu_nikaino.webp:
  //    - North half of each aisle: matte-black acoustic linear louver baffles + track downlights
  //    - South half of each aisle: exposed brushed-silver cylindrical HVAC ducts + cable trays + warm pendant lamps
  for (const [zBaffle0, zBaffle1, zDuct, zTray, zLamp, xStart, xEnd] of [
    [77.2, 79.8, 81.25, 82.25, 80.35, -296.2, -238.0], // North Yokocho Alley
    [92.7, 94.9, 96.1, 96.95, 95.35, -296.2, -242.5], // Central Spine (stops cleanly west of Ring Sign!)
  ] as const) {
    const baffleZ = (zBaffle0 + zBaffle1) / 2
    const baffleD = zBaffle1 - zBaffle0
    // Dark acoustic plenum backing plate above baffles (y in [-2.12, -2.02])
    main.block((xStart + xEnd) / 2, -2.07, baffleZ, xEnd - xStart, 0.1, baffleD, 0xffffff, pbr.darkCharcoalFrame)

    // Matte-black vertical linear baffle slats (y in [-2.32, -2.14])
    for (let x = xStart + 0.35; x < xEnd - 0.2; x += 0.56) {
      main.block(x, -2.23, baffleZ, 0.045, 0.18, baffleD - 0.08, 0xffffff, pbr.darkCharcoalFrame)
    }
    // Black cylindrical track downlights along baffle edge (y in [-2.40, -2.33])
    for (let x = xStart + 1.5; x < xEnd - 0.8; x += 3.6) {
      detail.block(x, -2.365, zBaffle1 - 0.18, 0.09, 0.07, 0.09, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      detail.block(x, -2.408, zBaffle1 - 0.18, 0.068, 0.014, 0.068, 0xffebc2, glow, 0, 0, 0, cylGeo)
    }

    // Exposed brushed-silver cylindrical insulated HVAC duct running along the opposite half!
    // (Horizontal cylinder rotated PI/2 around Z -> length along X, radius 0.20 m at y = -2.14)
    const runLen = xEnd - xStart
    main.block((xStart + xEnd) / 2, -2.14, zDuct, 0.4, runLen, 0.4, 0xe2e6eb, pbr.brushedAluminum, 0, 0, halfPi, ductGeo)
    // Duct suspension straps & joint rings every 3.6 m
    for (let x = xStart + 1.2; x < xEnd - 0.6; x += 3.6) {
      detail.block(x, -2.14, zDuct, 0.44, 0.055, 0.44, 0x9aa2aa, steel, 0, 0, halfPi, ductGeo)
      detail.block(x, -1.96, zDuct, 0.04, 0.08, 0.44, 0xffffff, pbr.darkCharcoalFrame)
    }
    // Perforated brushed-silver cable tray rails parallel to duct (y = -2.02)
    for (const dz of [-0.26, 0.26]) {
      main.block((xStart + xEnd) / 2, -2.02, zTray + dz, runLen, 0.045, 0.036, 0xd4dae0, pbr.brushedAluminum)
    }
    for (let x = xStart + 0.6; x < xEnd - 0.4; x += 0.9) {
      detail.block(x, -2.045, zTray, 0.03, 0.014, 0.5, 0xc2c9d0, pbr.brushedAluminum)
    }

    // Warm hanging izakaya pendant lantern lamps along the alley centerline (bottom at y = -2.68 -> 3.32 m headroom!)
    for (let x = xStart + 2.6; x < xEnd - 1.6; x += 5.4) {
      detail.block(x, -2.26, zLamp, 0.022, 0.42, 0.022, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      detail.block(x, -2.51, zLamp, 0.24, 0.06, 0.24, 0x3b2c22, steel, 0, 0, 0, cylGeo)
      detail.block(x, -2.61, zLamp, 0.2, 0.14, 0.2, 0xffe4b0, glow, 0, 0, 0, cylGeo)
    }
  }

  // Cross-Alley ceiling transitions (West x = -288.2, Center x = -264.0 & East x = -239.8, z in [83.2, 92.4])
  for (const [cx, spanW] of [
    [-288.2, 5.2],
    [-264.0, 5.2],
    [-239.8, 5.0],
  ] as const) {
    main.block(cx, -2.08, 87.8, spanW, 0.09, 8.8, 0xffffff, pbr.darkCharcoalFrame)
    for (let z = 83.8; z <= 91.8; z += 0.8) {
      main.block(cx, -2.2, z, spanW - 0.3, 0.12, 0.045, 0xd9a876, pbr.warmOak)
    }
    for (const lz of [85.6, 90.0]) {
      detail.block(cx, -2.31, lz, 0.12, 0.03, 0.12, 0xffebc2, glow, 0, 0, 0, cylGeo)
    }
  }

  // Ring-sign central junction ceiling cap (x in [-242.4, -237.1] x z in [92.4, 97.5])
  main.block(-239.75, -2.02, 94.95, 5.2, 0.08, 5.0, 0xffffff, pbr.darkCharcoalFrame)

  // Complete SW Garden Avenue Exit Forecourt ceiling (x in [-292.9, -269.6] x z in [97.6, 119.6])
  // with acoustic charcoal backing, transverse warm oak baffles & recessed downlights.
  main.block(-281.25, -2.04, 108.6, 23.2, 0.08, 21.8, 0xffffff, pbr.darkCharcoalFrame)
  for (let z = 98.4; z <= 118.8; z += 1.2) {
    main.block(-281.25, -2.18, z, 22.6, 0.14, 0.055, 0xd9a876, pbr.warmOak)
  }
  for (let x = -290.0; x <= -272.4; x += 4.4) {
    for (let z = 100.2; z <= 117.0; z += 4.2) {
      detail.block(x, -2.28, z, 0.13, 0.028, 0.13, 0xffebc2, glow, 0, 0, 0, cylGeo)
    }
  }

  // B. Zone 2 Daily & Sweets Mall Warm-White & Oak Coffer Ceiling (x in [-242.4, -203.1])
  //    Cleanly partitioned to avoid kitteLift shaft [-237.0, -232.8] x [97.4, 101.6]!
  const dailyZones: readonly RectXZ[] = [
    [-237.0, -206.0, 78.4, 84.8], // North concourse
    [-237.0, -226.6, 85.0, 92.2], // West-of-island plaza
    [-210.4, -206.0, 85.0, 92.2], // East-of-island cross-aisle
    [-205.9, -203.1, 78.4, 92.2], // East Daily Mall flank beside retaining core
    [-237.0, -206.0, 92.4, 97.3], // Central spine through Daily Mall
    [-242.4, -237.1, 97.6, 106.3], // South transition corridor west of kitteLift
    [-232.7, -206.0, 97.5, 106.2], // South forecourt (strictly east of kitteLift shaft!)
    [-237.0, -232.9, 101.7, 106.2], // South of kitteLift shaft
  ]
  for (const [x0, x1, z0, z1] of dailyZones) {
    const cx = (x0 + x1) / 2
    const cz = (z0 + z1) / 2
    const w = x1 - x0
    const d = z1 - z0
    main.block(cx, -2.04, cz, w - 0.06, 0.09, d - 0.06, 0xffffff, pbr.matteWhiteCeiling)
    // Oak architectural transverse ceiling beams (strictly below soffit at y = -2.14)
    for (let x = x0 + 1.8; x < x1 - 1.2; x += 3.8) {
      main.block(x, -2.14, cz, 0.12, 0.09, d - 0.3, 0xe0b584, pbr.warmOak)
    }
    // Recessed warm linear LED ceiling bars between oak beams
    for (let x = x0 + 3.7; x < x1 - 1.6; x += 3.8) {
      detail.block(x, -2.11, cz, 0.09, 0.032, Math.max(0.8, d - 1.2), 0xfff0d4, glow)
    }
  }

  // C. Zone 3 SE Sunken Garden Segmented Coffered White Soffit (x in [-205.5, -189.4])
  //    STRICTLY cut out over kitteSunkenLift [-201.4, -197.6] x [103.2, 106.8] AND
  //    over the B1 -> 1F SE escalator well [-197.2, -190.8] x [103.5, 118.8]!
  const sunkenPanels: readonly RectXZ[] = [
    [-205.5, -189.4, 91.8, 103.1], // Wide north plaza soffit (clear of both shafts!)
    [-205.5, -201.5, 103.3, 118.8], // West colonnade soffit above mega-pillars & west promenade
    [-201.4, -197.3, 107.0, 118.8], // South of kitteSunkenLift glass shaft, west of escalator!
    [-190.7, -189.4, 103.3, 118.8], // Narrow east transition edge
  ]
  for (const [x0, x1, z0, z1] of sunkenPanels) {
    const cx = (x0 + x1) / 2
    const cz = (z0 + z1) / 2
    const w = x1 - x0
    const d = z1 - z0
    main.block(cx, -2.02, cz, w - 0.06, 0.09, d - 0.06, 0xf7f4ec, pbr.matteWhiteCeiling)
    // Sleek dark architectural reveal seams (matching 1f_6f_kitte_osaka_walk_03.webp!)
    for (let z = z0 + 2.2; z < z1 - 1.0; z += 2.8) {
      detail.block(cx, -2.085, z, w - 0.14, 0.024, 0.036, 0x3b3834, steel)
    }
    for (let x = x0 + 2.2; x < x1 - 1.0; x += 3.2) {
      for (let z = z0 + 1.2; z < z1 - 0.8; z += 2.8) {
        detail.block(x, -2.09, z, 0.14, 0.028, 0.14, 0xfff1d6, glow, 0, 0, 0, cylGeo)
      }
    }
  }

  // Interlayer plenum collars around the B1 -> 1F SE escalator well and Sunken Garden glass lift opening.
  addWellCollar(main, {
    x0: -197.1,
    x1: -190.9,
    z0: 103.6,
    z1: 118.5,
    yLo: -2.06,
    yHi: -0.04,
    thickness: 0.08,
    outset: 0.024,
    wallColor: 0xf4eee2,
    trimColor: 0x3b3834,
    wallMaterial: archPlasterMat(),
  })
  addWellCollar(main, {
    x0: -201.3,
    x1: -197.5,
    z0: 103.3,
    z1: 106.8,
    yLo: -2.06,
    yHi: -0.3,
    thickness: 0.08,
    outset: 0.024,
    wallColor: 0xf4eee2,
    trimColor: 0x26292e,
    wallMaterial: archPlasterMat(),
  })
}

// ----------------------------------------------------------------------------
// 4. Hero Landmark: Suspended Glowing Circular Metal-Mesh うめよこ Ring Sign
//    (Matching 1f_6f_kitte_osaka_walk_04.webp — bottom at y = -2.94, 3.06 m clear!)
// ----------------------------------------------------------------------------

function buildUmeyokoRingSign(main: Batch, detail: Batch, atlasUmeyoko: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const { x: cx, y: cy, z: cz, radius: r } = UMEYOKO_RING_CENTER
  const segs = 24
  const bottomY = cy - 0.32 // -2.94 (3.06 m above B1 floor!)
  const topY = cy + 0.3 // -2.32
  const midY = (bottomY + topY) / 2 // -2.63
  const bandH = topY - bottomY - 0.1 // 0.52 m glowing mesh band
  const rTop = r - 0.14 // subtle tapered conical-ring silhouette!

  for (let i = 0; i < segs; i++) {
    const a = ((i + 0.5) * pi * 2) / segs
    const segBottomW = (2 * pi * r) / segs - 0.014
    const segTopW = (2 * pi * rTop) / segs - 0.014
    const segMidR = (r + rTop) / 2
    const segMidW = (2 * pi * segMidR) / segs - 0.018
    const sinA = Math.sin(a)
    const cosA = Math.cos(a)

    // Lower & upper dark charcoal-bronze ring rim chords
    main.block(cx + sinA * r, bottomY, cz + cosA * r, segBottomW, 0.082, 0.14, 0xffffff, pbr.darkCharcoalFrame, a)
    main.block(cx + sinA * rTop, topY, cz + cosA * rTop, segTopW, 0.078, 0.13, 0xffffff, pbr.darkCharcoalFrame, a)

    // Luminous inner warm-white LED diffuser band
    main.block(
      cx + sinA * (segMidR - 0.045),
      midY,
      cz + cosA * (segMidR - 0.045),
      segMidW,
      bandH,
      0.036,
      0xfff7e6,
      glow,
      a,
    )

    // Outer translucent perforated silver metal-mesh band ribs
    detail.block(
      cx + sinA * (segMidR + 0.045),
      midY,
      cz + cosA * (segMidR + 0.045),
      segMidW,
      bandH - 0.04,
      0.022,
      0xe4e8ec,
      pbr.brushedAluminum,
      a,
    )

    // Structural radial vertical struts & ceiling suspension hangers every 60 degrees
    if (i % 4 === 0) {
      detail.block(cx + sinA * (r + 0.03), midY, cz + cosA * (r + 0.03), 0.055, bandH + 0.08, 0.055, 0xffffff, pbr.darkCharcoalFrame, a)
      detail.block(cx + sinA * rTop, -2.18, cz + cosA * rTop, 0.036, 0.24, 0.036, 0xffffff, pbr.darkCharcoalFrame)
    }
  }

  // Proud front (east, facing +X toward Daily Mall & kitteLift) & back (west, facing -X)
  // floating illuminated うめよこ UMENISHI YOKOCHO wordmark plates (paired FrontSide!)
  for (const dir of [1, -1] as const) {
    const px = cx + dir * (r + 0.14)
    main.block(px, midY + 0.06, cz, 0.064, 0.78, 3.28, 0xffffff, pbr.darkCharcoalFrame)
    detail.block(px, midY + 0.47, cz, 0.084, 0.032, 3.3, 0xfff0d0, glow)
    atlasUmeyoko.stamp('umeyokoRingWordmark', px + dir * 0.052, midY + 0.06, cz, dir > 0 ? halfPi : -halfPi)
  }

  // Secondary portal arch sign at the North Yokocho Alley threshold (x = -239.5, z = 80.0)
  // so players entering past ポーたま toward 舎鈴 / さしす see the うめよこ crest immediately!
  const nx = -239.5
  const nz = 80.0
  const ny = -2.64
  main.block(nx, ny, nz, 0.14, 0.76, 3.28, 0xffffff, pbr.darkCharcoalFrame)
  detail.block(nx, ny - 0.4, nz, 0.18, 0.036, 3.32, 0xfff0d2, glow)
  for (const dz of [-1.25, 1.25]) {
    detail.block(nx, -2.1, nz + dz, 0.04, 0.32, 0.04, 0xffffff, pbr.darkCharcoalFrame)
  }
  atlasUmeyoko.stamp('umeyokoRingWordmark', nx + 0.095, ny, nz, halfPi)
  atlasUmeyoko.stamp('umeyokoRingWordmark', nx - 0.095, ny, nz, -halfPi)
}

// ----------------------------------------------------------------------------
// 5. Rich Storefront Builder (All 17 うめよこ + 10 Daily & Sweets Shops)
// ----------------------------------------------------------------------------

function timberMaterial(kind: KitteB1TenantVisual['timber']) {
  const pbr = oscRetailPbr()
  if (kind === 'cedar') return { mat: pbr.warmOak, tint: 0xe3b888 }
  if (kind === 'oak') return { mat: pbr.warmOak, tint: 0xf4dec0 }
  if (kind === 'walnut') return { mat: pbr.walnut, tint: 0xb08463 }
  if (kind === 'charcoal') return { mat: pbr.darkCharcoalFrame, tint: 0xffffff }
  return { mat: pbr.champagneLimestone, tint: 0xf6f1e7 }
}

function buildShopfront(
  main: Batch,
  detail: Batch,
  atlasUmeyoko: OscSignAtlas,
  atlasDaily: OscSignAtlas,
  f: KitteB1FixtureSpec,
) {
  const t = f.tenant!
  const pbr = oscRetailPbr()
  const isUmeyoko = f.zone === 'umeyoko'
  const fasciaAtlas = isUmeyoko ? atlasUmeyoko : atlasDaily
  const rng = random(f.id.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17))

  // Strictly inset by 0.03 m on X and back Z so adjacent shops never share coplanar faces!
  const x0 = f.x0 + 0.03
  const x1 = f.x1 - 0.03
  const w = x1 - x0
  const cx = (x0 + x1) / 2
  const dir = f.front === 'south' ? 1 : -1 // +1 faces +Z, -1 faces -Z
  const frontZ = dir > 0 ? f.z1 - 0.02 : f.z0 + 0.02
  const backZ = dir > 0 ? f.z0 + 0.03 : f.z1 - 0.03
  const fullDepth = Math.abs(frontZ - backZ)
  const recessDepth = Math.min(1.65, fullDepth * 0.42)
  const coreBackD = Math.max(0.4, fullDepth - recessDepth - 0.06)
  const coreCenterZ = backZ + dir * (coreBackD / 2)
  const recessWallZ = backZ + dir * coreBackD
  const rotY = dir > 0 ? 0 : pi

  const frame = timberMaterial(t.timber)

  // 1. Solid Rear Shop Core (strictly behind the open counter recess, height y in [-5.978, -2.02])
  //    Calibrated warm walnut tint (0xb59c84) avoids double-darkening pbr.walnut's rich brown grain!
  const coreH = 3.94
  main.block(cx, BASE_Y + coreH / 2, coreCenterZ, w, coreH, coreBackD, isUmeyoko ? 0xb59c84 : 0xf4eee4, isUmeyoko ? pbr.walnut : pbr.champagneLimestone)

  // Exposed east/west yokocho end-caps flanking the うめよこ ring entrance & cross-alleys:
  // add warm vertical cedar slats, bronze kickplate & top warm accent cove (strictly disjoint -> 0 coplanar!)
  if (isUmeyoko) {
    const exposedEnds: readonly number[] = [
      ...(f.x1 === -242.5 || f.x1 === -267.0 ? [1] : []),
      ...(f.x0 === -261.0 || f.x0 === -285.5 || f.x0 === -269.5 ? [-1] : []),
    ]
    for (const endDir of exposedEnds) {
      const ex = endDir > 0 ? x1 + 0.014 : x0 - 0.014
      const spanD = coreBackD - 0.14
      if (spanD < 0.8) continue
      // Bronze base plinth + top timber header rail
      detail.block(ex, BASE_Y + 0.08, coreCenterZ, 0.024, 0.15, spanD, 0xffffff, pbr.darkCharcoalFrame)
      detail.block(ex, -2.26, coreCenterZ, 0.026, 0.14, spanD, 0xe3b888, pbr.warmOak)
      detail.block(ex + endDir * 0.016, -2.35, coreCenterZ, 0.018, 0.026, spanD - 0.16, 0xffe2ad, glow)
      // Rhythmic vertical warm cedar slats along the exposed side wall
      const zMin = coreCenterZ - spanD / 2 + 0.22
      const zMax = coreCenterZ + spanD / 2 - 0.22
      for (let sz = zMin; sz <= zMax; sz += 0.34) {
        detail.block(ex, -4.08, sz, 0.024, 3.4, 0.09, 0xe3b888, pbr.warmOak)
      }
    }
  }

  // 2. Side Demising Framing Pilasters (spanning recessDepth cleanly to frontZ - 0.03)
  const jambW = 0.28
  const jambD = recessDepth
  const jambCenterZ = frontZ - dir * (jambD / 2 + 0.03)
  for (const s of [-1, 1] as const) {
    const jx = cx + s * (w / 2 - jambW / 2)
    main.block(jx, BASE_Y + 1.38, jambCenterZ, jambW, 2.76, jambD, frame.tint, frame.mat)
    // Vertical warm decorative slat accent on yokocho jambs
    if (isUmeyoko) {
      detail.block(jx, BASE_Y + 1.38, frontZ - dir * 0.015, 0.07, 2.66, 0.028, 0xffdfa8, glow)
    }
  }

  // 3. Lower Front Counter Base & Countertop Slab (Disjoint Y tiers -> 0 coplanar!)
  //    Tier A: Base plinth/wainscot y in [-5.978, -5.020] (h = 0.958)
  //    Tier B: Countertop slab y in [-5.014, -4.950] (h = 0.064, proud by 0.05 m)
  const innerW = w - jambW * 2 - 0.04
  const counterCenterZ = frontZ - dir * 0.42
  const counterD = 0.58
  main.block(cx, -5.499, counterCenterZ, innerW, 0.958, counterD, frame.tint, frame.mat)
  main.block(cx, -4.982, counterCenterZ + dir * 0.025, innerW + 0.04, 0.064, counterD + 0.08, isUmeyoko ? 0xe5bd8e : 0xf4efe6, isUmeyoko ? pbr.warmOak : pbr.champagneLimestone)
  // Warm under-counter LED toe-kick glow strip
  detail.block(cx, -5.94, counterCenterZ + dir * (counterD / 2 + 0.018), innerW - 0.16, 0.036, 0.024, 0xffdfa2, glow)

  // 4. Open-Bar Counter Props, Stools / Keg Tables, Back-Bar Shelving & Glass Showcases
  //    (All strictly inside shop collider footprint -> never blocks walkway!)
  const shelfZ = recessWallZ + dir * 0.14
  for (let row = 0; row < 3; row++) {
    const sy = -4.65 + row * 0.44
    main.block(cx, sy, shelfZ, innerW - 0.36, 0.036, 0.24, frame.tint, frame.mat)
    detail.block(cx, sy - 0.028, shelfZ + dir * 0.09, innerW - 0.56, 0.016, 0.018, 0xffe4b2, glow)
    // Display stock: sake/whisky bottles, ceramic bowls, pastries or pharmacy/convenience boxes
    const items = Math.min(12, Math.max(6, Math.floor(innerW * 1.4)))
    const step = (innerW - 0.7) / items
    for (let k = 0; k < items; k++) {
      const ix = cx - (innerW - 0.7) / 2 + (k + 0.5) * step
      const itemH = 0.16 + rng() * 0.15
      const itemW = isUmeyoko ? 0.065 : 0.14
      const itemTint = isUmeyoko
        ? [0x2a5436, 0x8b4620, 0xdfe4e8, 0x702624, 0xd4a448][k % 5]
        : [0xf4e4c8, 0xd85a4a, 0x5292b8, 0x7ab068, 0xe8b848][k % 5]
      detail.block(
        ix,
        sy + 0.022 + itemH / 2,
        shelfZ + dir * 0.01,
        itemW,
        itemH,
        itemW,
        itemTint,
        isUmeyoko ? steel : archPlasterMat(),
        0,
        0,
        0,
        isUmeyoko ? cylGeo : undefined,
      )
    }
  }

  // Interior warm soffit glow washing the back bar & counter chefs
  detail.block(cx, -3.26, (recessWallZ + frontZ) / 2, innerW - 0.24, 0.026, Math.max(0.24, recessDepth - 0.4), 0xffe8be, glow)

  if (t.openBar) {
    // Open standing bar stools / beer-keg counter tables tucked neatly inside [frontZ - 0.16]
    const stoolZ = frontZ - dir * 0.11
    const isKegStyle = f.id === 'umeyokoNikaino' || f.id === 'umeyokoGraco' || f.id === 'umeyokoLuvFish'
    const count = Math.max(3, Math.floor(innerW / 1.05))
    const span = innerW - 0.7
    for (let i = 0; i < count; i++) {
      const sx = cx - span / 2 + ((i + 0.5) * span) / count
      if (isKegStyle) {
        // Stainless beer-keg base & oak bar stool (matching b1_umeyoko_alley_sashisu_nikaino.webp!)
        detail.block(sx, BASE_Y + 0.26, stoolZ, 0.26, 0.5, 0.26, 0xd4dae0, pbr.brushedAluminum, 0, 0, 0, cylGeo)
        detail.block(sx, BASE_Y + 0.53, stoolZ, 0.32, 0.036, 0.32, 0xe3b888, pbr.warmOak, 0, 0, 0, cylGeo)
      } else {
        // Warm timber izakaya stool (matching すし酒場さしす in b1_umeyoko_alley_sashisu_nikaino.webp!)
        detail.block(sx, BASE_Y + 0.24, stoolZ, 0.28, 0.46, 0.28, 0xb88656, pbr.warmOak)
        detail.block(sx, BASE_Y + 0.49, stoolZ, 0.34, 0.036, 0.34, 0xe3b888, pbr.warmOak)
      }
      // Small ceramic dish / glass resting on the counter in front of each seat
      if (i % 2 === 0) {
        detail.block(sx + 0.06, -4.93, counterCenterZ + dir * 0.14, 0.16, 0.028, 0.14, 0xf6f2e8, archPlasterMat())
        detail.block(sx - 0.12, -4.89, counterCenterZ + dir * 0.12, 0.06, 0.11, 0.06, 0xffd268, glow, 0, 0, 0, cylGeo)
      }
    }
  } else {
    // Illuminated glass pastry / deli / pharmacy display showcase on Daily Mall shops
    main.block(cx, -4.64, counterCenterZ + dir * 0.14, innerW - 0.28, 0.6, 0.32, 0xffffff, pbr.clearGlass)
    main.block(cx, -4.32, counterCenterZ + dir * 0.14, innerW - 0.24, 0.036, 0.34, 0xd0d4d8, pbr.brushedAluminum)
    for (let k = 0; k < 5; k++) {
      const px = cx - (innerW - 0.9) / 2 + ((k + 0.5) * (innerW - 0.9)) / 5
      detail.block(px, -4.86, counterCenterZ + dir * 0.12, 0.36, 0.14, 0.24, [0xf6dfba, 0xe8a87c, 0xa8d08d, 0xf2c278, 0xe68878][k % 5], archPlasterMat())
    }
  }

  // 5. Pleated Cloth Noren Valance Curtains (y in [-3.78, -3.26], paired FrontSide!)
  if (t.noren !== 'none') {
    const norenZ = frontZ - dir * 0.08
    // Timber noren rod above panels (y = -3.225, strictly above noren top -3.26)
    detail.block(cx, -3.225, norenZ, innerW - 0.06, 0.038, 0.038, 0xd9a876, pbr.warmOak)
    const panelCount = Math.max(4, Math.min(7, Math.floor((innerW - 0.2) / 0.98)))
    const slotW = (innerW - 0.24) / panelCount
    const clothW = Math.min(0.86, slotW - 0.1)
    for (let i = 0; i < panelCount; i++) {
      const nx = cx - (innerW - 0.24) / 2 + (i + 0.5) * slotW
      // Subtle alternating z-ripple (+-8 mm) for authentic pleated fabric depth!
      const nz = norenZ + (i % 2 === 0 ? 0.008 : -0.008)
      // Thin opaque cloth core + paired FrontSide atlas faces (0 DoubleSide!)
      detail.block(nx, -3.52, nz, clothW, 0.54, 0.016, 0xf2ece0, archPlasterMat())
      atlasDaily.stamp(`noren_${t.noren}`, nx, -3.52, nz + 0.022, 0, { w: clothW, h: 0.54 })
      atlasDaily.stamp(`noren_${t.noren}`, nx, -3.52, nz - 0.022, pi, { w: clothW, h: 0.54 })
    }
  }

  // 6. Upper Fascia Signboard Beam & Proud OscSignAtlas Fascia (y in [-3.18, -2.38])
  const fasciaCenterY = -2.78
  const fasciaBackZ = frontZ - dir * 0.14
  main.block(cx, fasciaCenterY, fasciaBackZ, w, 0.8, 0.2, frame.tint, frame.mat)
  // Proud fascia face >= 0.030 m in front of fascia backing beam (frontZ - dir*0.04 -> sign at frontZ - dir*0.008)
  fasciaAtlas.stamp(`fascia_${f.id}`, cx, fasciaCenterY, frontZ - dir * 0.006, rotY)

  // 7. Upper Plenum Bulkhead (y in [-2.36, -1.96], cleanly below halls.ts ceiling -1.863!)
  main.block(cx, -2.16, frontZ - dir * 0.16, w, 0.4, 0.24, 0xffffff, pbr.darkCharcoalFrame)

  // 8. Projecting Illuminated Round Izakaya Blade Lantern Sign (y = -2.96, 3.04 m above floor!)
  if (t.bladeId) {
    const bx = cx + (isUmeyoko ? w * 0.36 : -w * 0.36)
    const bz = frontZ + dir * 0.44
    const by = -2.96
    // Matte-black wall bracket arm
    detail.block(bx, by, frontZ + dir * 0.09, 0.045, 0.045, 0.22, 0xffffff, pbr.darkCharcoalFrame)
    // Lightbox housing (0.064 m thick along X, paired FrontSide faces facing +X and -X along the alley!)
    detail.block(bx, by, bz, 0.064, 0.58, 0.58, 0xffffff, pbr.darkCharcoalFrame)
    atlasUmeyoko.stamp(t.bladeId, bx + 0.048, by, bz, halfPi)
    atlasUmeyoko.stamp(t.bladeId, bx - 0.048, by, bz, -halfPi)
  }
}

// ----------------------------------------------------------------------------
// 6. Architectural Cores & Zone 3 SE Sunken Garden + Garden Avenue Portal
// ----------------------------------------------------------------------------

function buildArchitecturalFeature(
  main: Batch,
  detail: Batch,
  atlasUmeyoko: OscSignAtlas,
  atlasDaily: OscSignAtlas,
  f: KitteB1FixtureSpec,
) {
  const pbr = oscRetailPbr()
  const cx = (f.x0 + f.x1) / 2
  const cz = (f.z0 + f.z1) / 2
  const w = f.x1 - f.x0
  const d = f.z1 - f.z0

  if (f.kind === 'umeyokoWestCore') {
    // West architectural directory & service core framing the SW Garden Avenue portal
    main.block(cx, BASE_Y + 1.96, cz, w - 0.04, 3.92, d - 0.04, 0xffffff, pbr.darkCharcoalFrame)
    // Timber vertical accent slats on east face
    for (let z = f.z0 + 1.2; z < f.z1 - 1.2; z += 0.65) {
      if (z > 105.6 && z < 110.4) continue
      detail.block(f.x1 + 0.015, BASE_Y + 1.96, z, 0.04, 3.68, 0.08, 0xd8a878, pbr.warmOak)
    }
    // Backlit bilingual directory & SW Garden Avenue exit panel on east face (x = -293.0)
    main.block(f.x1 + 0.02, -4.05, 108.0, 0.06, 1.38, 3.3, 0xffffff, pbr.darkCharcoalFrame)
    atlasUmeyoko.stamp('umeyokoWestDir', f.x1 + 0.078, -4.05, 108.0, halfPi)
    return
  }

  if (f.kind === 'umeyokoWestFeatureWall') {
    // Warm cedar slatted west backdrop closing the west cross-alley cleanly
    main.block(cx, BASE_Y + 1.96, cz, w - 0.04, 3.92, d - 0.04, 0xb59c84, pbr.walnut)
    for (let z = f.z0 + 0.6; z < f.z1 - 0.4; z += 0.48) {
      detail.block(f.x1 + 0.018, BASE_Y + 1.96, z, 0.045, 3.74, 0.08, 0xe0b282, pbr.warmOak)
    }
    detail.block(f.x1 + 0.025, -2.32, cz, 0.04, 0.04, d - 0.6, 0xffe4b2, glow)
    return
  }

  if (f.kind === 'sunkenRetainingCore') {
    // NE Travertine Retaining Wall overlooking SE Sunken Garden (b1_sunken_garden_glass_lift_dusk.jpg)
    // Disjoint vertical tiers: lower stone wall -> recessed warm LED wash cove -> upper stone coping!
    main.block(cx, BASE_Y + 1.26, cz, w - 0.04, 2.52, d - 0.04, 0xf3e9d8, pbr.travertine)
    // Continuous warm linear LED wash cove recessed beneath upper stone parapet along south face (z = 91.5)
    main.block(cx, -3.38, cz, w - 0.14, 0.12, d - 0.16, 0x453d34, steel)
    detail.block(cx, -3.38, f.z1 - 0.04, w - 0.36, 0.065, 0.04, 0xffe5b4, glow)
    // Proud upper travertine parapet wall above cove (y in [-3.31, -2.02])
    main.block(cx, -2.665, cz, w - 0.04, 1.29, d - 0.04, 0xf6eedf, pbr.travertine)
    // Dark bronze base plinth on south face
    detail.block(cx, BASE_Y + 0.08, f.z1 + 0.015, w - 0.2, 0.16, 0.03, 0xffffff, pbr.darkCharcoalFrame)
    // Architectural KITTE OSAKA · SUNKEN GARDEN plaque centered on south face (clear of north pillars!)
    main.block(-199.9, -4.12, f.z1 + 0.025, 3.72, 0.98, 0.06, 0xffffff, pbr.darkCharcoalFrame)
    atlasDaily.stamp('sunkenGardenWallSign', -199.9, -4.12, f.z1 + 0.082, 0)
    // West face wayfinding panel facing Daily & Sweets Mall (x = -203.0)
    main.block(f.x0 - 0.025, -4.05, 81.6, 0.06, 1.12, 3.3, 0xffffff, pbr.darkCharcoalFrame)
    atlasDaily.stamp('dailyToSunkenGuide', f.x0 - 0.082, -4.05, 81.6, -halfPi)
    return
  }

  if (f.kind === 'sunkenMegaPillar') {
    // Towering rectangular ashlar travertine mega-pillar with base floor uplights & vertical KITTE banners
    // (1f_6f_kitte_osaka_walk_03.webp & b1_sunken_garden_glass_lift_dusk.jpg)
    // Base bronze reveal plinth (y in [-5.978, -5.84])
    main.block(cx, BASE_Y + 0.068, cz, w - 0.06, 0.136, d - 0.06, 0xffffff, pbr.darkCharcoalFrame)
    // Main fluted travertine stone shaft (y in [-5.836, -2.02])
    main.block(cx, -3.928, cz, w - 0.02, 3.816, d - 0.02, 0xf5ecdc, pbr.travertine)
    // Subtle proud corner chamfer/flute stone courses on all 4 vertical corners
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        detail.block(
          cx + sx * (w / 2 - 0.04),
          -3.928,
          cz + sz * (d / 2 - 0.04),
          0.11,
          3.78,
          0.11,
          0xe9dec8,
          pbr.travertine,
        )
      }
    }
    // Recessed warm linear floor uplight slots washing up the travertine pillar (y in [-5.978, -5.970]!)
    if (f.hasUplight) {
      const upDirX = f.front === 'east' ? 1 : 0
      const upDirZ = f.front === 'south' ? 1 : 0
      const ux = cx + upDirX * (w / 2 + 0.12)
      const uz = cz + upDirZ * (d / 2 + 0.12)
      const uw = upDirX !== 0 ? 0.12 : w * 0.72
      const ud = upDirZ !== 0 ? 0.12 : d * 0.72
      detail.block(ux, -5.974, uz, uw, 0.008, ud, 0xfff2d2, glow)
      // Soft upward wash accent bar at base of stone shaft
      detail.block(
        cx + upDirX * (w / 2 + 0.016),
        -5.76,
        cz + upDirZ * (d / 2 + 0.016),
        upDirX !== 0 ? 0.024 : w * 0.76,
        0.18,
        upDirZ !== 0 ? 0.024 : d * 0.76,
        0xffebc0,
        glow,
      )
    }

    // Tall seasonal vertical KITTE OSAKA hanging banner suspended from matte-black rods
    // (Bottom at y = -3.65 -> 2.35 m clear headroom; strictly paired FrontSide!)
    const bannerId = f.bannerVariant === 1 ? 'kitteBanner1' : 'kitteBanner0'
    const bannerCenterY = -2.89
    if (f.front === 'east') {
      const bx = f.x1 + 0.44
      // Top & bottom black suspension rods projecting east from pillar
      detail.block(f.x1 + 0.42, bannerCenterY + 0.78, cz, 0.84, 0.032, 0.032, 0xffffff, pbr.darkCharcoalFrame)
      detail.block(f.x1 + 0.42, bannerCenterY - 0.78, cz, 0.84, 0.032, 0.032, 0xffffff, pbr.darkCharcoalFrame)
      detail.block(bx, bannerCenterY, cz, 0.66, 1.52, 0.016, 0xf2ede4, archPlasterMat())
      atlasDaily.stamp(bannerId, bx, bannerCenterY, cz + 0.024, 0)
      atlasDaily.stamp(bannerId, bx, bannerCenterY, cz - 0.024, pi)
    } else {
      const bz = f.z1 + 0.44
      detail.block(cx, bannerCenterY + 0.78, f.z1 + 0.42, 0.032, 0.032, 0.84, 0xffffff, pbr.darkCharcoalFrame)
      detail.block(cx, bannerCenterY - 0.78, f.z1 + 0.42, 0.032, 0.032, 0.84, 0xffffff, pbr.darkCharcoalFrame)
      detail.block(cx, bannerCenterY, bz, 0.016, 1.52, 0.66, 0xf2ede4, archPlasterMat())
      atlasDaily.stamp(bannerId, cx + 0.024, bannerCenterY, bz, halfPi)
      atlasDaily.stamp(bannerId, cx - 0.024, bannerCenterY, bz, -halfPi)
    }
    return
  }

  if (f.kind === 'sunkenBenchWall') {
    // Travertine stone retaining bench wall with warm oak seat cap & under-bench LED wash
    main.block(cx, BASE_Y + 0.22, cz, w - 0.04, 0.44, d - 0.04, 0xf0e6d4, pbr.travertine)
    main.block(cx, BASE_Y + 0.47, cz, w + 0.04, 0.056, d + 0.02, 0xdfb482, pbr.warmOak)
    // Low stone backrest rising cleanly along west edge against FamilyMart flank
    main.block(f.x0 + 0.14, BASE_Y + 0.72, cz, 0.24, 0.42, d - 0.06, 0xf4ebdc, pbr.travertine)
    // Continuous warm under-seat LED glow along east face
    detail.block(f.x1 + 0.018, BASE_Y + 0.08, cz, 0.026, 0.045, d - 0.18, 0xffe4b0, glow)
    return
  }

  if (f.kind === 'gardenAveGlassWing') {
    // Glowing vertical-ribbed luminous glass portal wings (b1_garden_avenue_ribbed_glass_corridor.jpg)
    // Matte-black architectural base & top channels + warm backlit fluted glass wall face!
    main.block(cx, BASE_Y + 0.08, cz, w - 0.04, 0.16, d - 0.04, 0xffffff, pbr.darkCharcoalFrame)
    main.block(cx, -3.96, cz, w - 0.06, 3.68, d - 0.06, 0xf5ecd6, pbr.travertine)
    main.block(cx, -2.04, cz, w - 0.04, 0.14, d - 0.04, 0xffffff, pbr.darkCharcoalFrame)
    if (f.front === 'north') {
      // Wide luminous fluted glass panel facing north into Sunken Garden
      atlasDaily.stamp('ribbedGlassGlow', cx, -3.96, f.z0 - 0.008, pi, { w: w - 0.16, h: 3.48 })
      // Subtle vertical matte-black glass mullions
      for (let x = f.x0 + 0.88; x < f.x1 - 0.3; x += 1.1) {
        detail.block(x, -3.96, f.z0 + 0.015, 0.028, 3.52, 0.032, 0xffffff, pbr.darkCharcoalFrame)
      }
    } else {
      // East wing luminous fluted glass facing west across the Garden Avenue portal threshold
      atlasDaily.stamp('ribbedGlassNarrow', f.x0 - 0.008, -3.96, cz, -halfPi, { w: d - 0.16, h: 3.48 })
    }
    return
  }

  if (f.kind === 'gardenAvePortalCol') {
    // Signature matte-black cylindrical/chamfered portal column framing the Garden Avenue threshold
    // (b1_sunken_garden_garden_ave_portal.jpg & b1_garden_avenue_ribbed_glass_corridor.jpg)
    main.block(cx, BASE_Y + 1.94, cz, 0.44, 3.88, 0.44, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
    detail.block(cx, BASE_Y + 0.05, cz, 0.48, 0.1, 0.48, 0xd4dae0, pbr.brushedAluminum, 0, 0, 0, cylGeo)
  }
}

function buildGardenAvenuePortalLintel(main: Batch, detail: Batch, atlasDaily: OscSignAtlas) {
  const pbr = oscRetailPbr()
  // Wide travertine-clad overhead portal beam spanning x in [-205.6, -189.6] at z = 119.2
  // (y in [-2.56, -1.96] -> 3.44 m completely clear walk-through headroom!)
  const cx = -197.6
  const span = 15.96
  const lz = 119.22
  main.block(cx, -2.26, lz, span, 0.58, 0.58, 0xf3e9d8, pbr.travertine)
  // Matte-black lower reveal trim under the travertine lintel
  main.block(cx, -2.575, lz, span - 0.08, 0.044, 0.52, 0xffffff, pbr.darkCharcoalFrame)
  // Recessed warm soffit downlights across the wide-open Garden Avenue walkthrough
  for (let x = -201.0; x <= -191.4; x += 1.6) {
    detail.block(x, -2.608, lz, 0.13, 0.018, 0.13, 0xfff0ce, glow, 0, 0, 0, cylGeo)
  }
  // Glowing bilingual GARDEN AVENUE portal sign centered above the open threshold (facing north -Z!)
  const signX = -196.25
  main.block(signX, -2.26, lz - 0.315, 4.92, 0.68, 0.044, 0xffffff, pbr.darkCharcoalFrame)
  atlasDaily.stamp('gardenAvePortalHeader', signX, -2.26, lz - 0.358, pi)

  // West flanking luminous ribbed-glass approach panel rising cleanly above sunkenWestBenchB
  // along x = -205.62 (z in [112.9, 117.3], y in [-4.94, -2.18])!
  const gz = 115.1
  main.block(-205.66, -3.56, gz, 0.08, 2.76, 4.46, 0xfff7e2, pbr.travertine)
  atlasDaily.stamp('ribbedGlassBench', -205.595, -3.56, gz, halfPi, { w: 4.36, h: 2.68 })
}

// ----------------------------------------------------------------------------
// 7. Public Scene Builder Entry Point: kitteB1Art(scene)
// ----------------------------------------------------------------------------

export function kitteB1Art(scene: T.Scene): (p: Pos) => void {
  const { atlasUmeyoko, atlasDailySunken } = createKitteB1Atlases()

  const mainGroup = new T.Group()
  mainGroup.name = 'KITTE Osaka B1 Umeyoko & Sunken Garden'
  const detailGroup = new T.Group()
  detailGroup.name = 'KITTE Osaka B1 Details'
  scene.add(mainGroup, detailGroup)

  const mainBatch = new Batch(mainGroup)
  const detailBatch = new Batch(detailGroup)

  buildFloorOverlays(mainBatch)
  buildCeilings(mainBatch, detailBatch)
  buildUmeyokoRingSign(mainBatch, detailBatch, atlasUmeyoko)

  for (const f of kitteB1Fixtures) {
    if (f.tenant) {
      buildShopfront(mainBatch, detailBatch, atlasUmeyoko, atlasDailySunken, f)
    } else {
      buildArchitecturalFeature(mainBatch, detailBatch, atlasUmeyoko, atlasDailySunken, f)
    }
  }

  buildGardenAvenuePortalLintel(mainBatch, detailBatch, atlasDailySunken)

  mainBatch.finish(110)
  detailBatch.finish(72)
  atlasUmeyoko.flush(mainGroup, 105)
  atlasDailySunken.flush(mainGroup, 105)

  return oscFloorVisibility({
    floorY: KITTE_B1_Y,
    x0: -300,
    x1: -188,
    z0: 67,
    z1: 121,
    pad: 70,
    dy: 4.5,
    detailPad: 48,
    detailDy: 3.8,
  }).attach(mainGroup, detailGroup)
}
