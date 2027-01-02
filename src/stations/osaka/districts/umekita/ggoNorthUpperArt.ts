import * as T from 'three'
import { Batch, contact, glow, label, random, steel, warm } from '../../../../core/art.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { umedaHangingSign, type Ink } from '../../signage/index.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR } from '../../station/portalKit.ts'
import { oscFloorVisibility, oscRetailPbr, OscSignAtlas } from '../oscSharedArt.ts'
import { canopy, jamSite } from './ggoLayout.ts'
import {
  GGO_NORTH_3F_ESC2,
  GGO_NORTH_3F_INDOOR_RING,
  GGO_NORTH_3F_TERRACE_GATE,
  GGO_NORTH_3F_TERRACE_RING,
  GGO_NORTH_3F_Y,
  ggoNorth3fFixtures,
  j6Site,
  j6ToJam,
  jamToWorld,
  type GgoNorth3fFixtureSpec,
} from './ggoNorthUpperLayout.ts'
import { greeneryKit } from './parkFlora.ts'

// ============================================================================
// Phase 3 — Grand Green Osaka North 3F: JAM BASE (J1–J6), Blooming Kitchen,
// Blooming Camp, JAM-STUDIO 301–308 & J6 Open-Sky Rooftop Terrace.
//
// 4K Visual & Performance Guardrails:
//   - ZERO new WebGL shader programs: strictly reuses oscRetailPbr(),
//     OscSignAtlas (2 atlases), oscFloorVisibility, umedaHangingSign,
//     greeneryKit(scene), and core/art.ts (solid, steel, glow).
//   - ZERO DoubleSide on any architectural mesh, glass, wall, floor, or ceiling.
//   - NEVER double-darkened PBR: ceiling uses pbr.matteWhiteCeiling x 0xd4d2cc;
//     walnut accents >= 0xb59c84; warm stone/oak calibrated for twilight.
//   - NEVER blinding full-window glow: recessed warm PBR interiors + thin
//     0.045 m cove strips & pendant/desk lamps.
//   - ZERO coplanar faces (>= 0.015 m clearance between backings & trims/signs).
//   - Solid 3F top ceiling above jamBaseLift (NO [LIFT_HOLE] cut at y = 17.52!).
//   - ZERO ceiling over J6 SW rooftop terrace -> 100% OPEN TWILIGHT SKY!
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const Y0 = GGO_NORTH_3F_Y // 12.0
const FLOOR_INDOOR_Y = Y0 + 0.02 // 12.020 travertine sand tiles
const FLOOR_TERRACE_Y = Y0 + 0.026 // 12.026 grooved timber deck
const FLOOR_CARPET_Y = Y0 + 0.036 // 12.036 charcoal woven carpet inlays
const CEIL_INDOOR_Y = 17.52
const ROOF_CAP_Y = 18.48

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const fineCylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 28)

// Coral-red JAM BASE accent & industrial innovation palette
const CORAL_RED = 0xd95342
const OLIVE_BEAM = 0x8e835a
const CHARCOAL_CARPET = 0x45484c
const CONCRETE_LIGHT = 0xaba79f
const CONCRETE_MID = 0x7d7a74
const CONCRETE_DARK = 0x5c5a57
const SAND_TILE = 0xdfd8cc
const TERRACE_OAK = 0xd6b892
const WARM_WALNUT = 0xc2a78e

function makeTiledShapeGeo(
  ring: readonly Point[],
  holes: readonly (readonly Point[])[],
  facingUp: boolean,
  tileMeters: number,
): T.ShapeGeometry {
  const toVecs = (pts: readonly Point[]) =>
    pts.map(([u, v]) => new T.Vector2(u, facingUp ? -v : v))
  const shape = new T.Shape(toVecs(ring))
  for (const h of holes) {
    shape.holes.push(new T.Path(toVecs(h)))
  }
  const geo = new T.ShapeGeometry(shape)
  const uv = geo.getAttribute('uv') as T.BufferAttribute
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
  }
  uv.needsUpdate = true
  return geo
}

// ----------------------------------------------------------------------------
// 1. Packed Signage & Architectural Graphics Atlases (Strictly 2 Sheets)
// ----------------------------------------------------------------------------

function drawBlossomEmblem(c: Ink, cx: number, cy: number, r: number, color: string) {
  c.save()
  c.fillStyle = color
  for (let i = 0; i < 5; i++) {
    const a = (i * pi * 2) / 5 - halfPi
    c.beginPath()
    c.ellipse(
      cx + Math.cos(a) * r * 0.52,
      cy + Math.sin(a) * r * 0.52,
      r * 0.34,
      r * 0.22,
      a,
      0,
      pi * 2,
    )
    c.fill()
  }
  c.fillStyle = '#fff5e4'
  c.beginPath()
  c.arc(cx, cy, r * 0.19, 0, pi * 2)
  c.fill()
  c.restore()
}

function createJamBaseAtlases() {
  // Atlas 1 (lit): Brand headers, cafe menu, Blooming Camp showcase, J6 screen & stairwell mural
  const litAtlas = new OscSignAtlas({
    name: 'JAM BASE 3F Brand & Mural Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1536,
    pxPerMeter: 165,
    maxPanelW: 1024,
    maxPanelH: 512,
    lit: true,
    theme: 'grandGreen',
  })

  litAtlas.addPanel(
    'j1j2Header',
    5.4,
    0.72,
    (c, w, h) => {
      c.fillStyle = '#22262b'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#d95342'
      c.fillRect(0, 0, w * 0.018, h)
      label(c, 'J1 · J2', w * 0.06, h * 0.52, h * 0.36, '#d95342', 780, 'left', w * 0.15)
      label(
        c,
        '株式会社トータルメディア開発研究所',
        w * 0.21,
        h * 0.38,
        h * 0.31,
        '#f4f2ec',
        720,
        'left',
        w * 0.74,
      )
      label(
        c,
        'TOTAL MEDIA DEVELOPMENT INSTITUTE  |  JAM BASE 3F',
        w * 0.21,
        h * 0.74,
        h * 0.19,
        '#c2c6ca',
        540,
        'left',
        w * 0.74,
      )
    },
    { texts: ['J1 · J2', '株式会社トータルメディア開発研究所', 'TOTAL MEDIA DEVELOPMENT INSTITUTE'] },
  )

  litAtlas.addPanel(
    'j3Header',
    4.6,
    0.76,
    (c, w, h) => {
      c.fillStyle = '#28231f'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#e58a6f'
      c.fillRect(0, h - Math.max(4, h * 0.06), w, Math.max(4, h * 0.06))
      drawBlossomEmblem(c, h * 0.56, h * 0.5, h * 0.3, '#e87966')
      label(c, 'Blooming Kitchen', w * 0.21, h * 0.4, h * 0.38, '#fff7ea', 740, 'left', w * 0.72)
      label(c, 'J3  by SAKURA internet  |  OPEN 10:00–20:00', w * 0.21, h * 0.75, h * 0.19, '#e4c7a8', 540, 'left', w * 0.72)
    },
    { texts: ['Blooming Kitchen', 'by SAKURA internet', 'J3'] },
  )

  litAtlas.addPanel(
    'j3Menu',
    2.2,
    1.1,
    (c, w, h) => {
      c.fillStyle = '#262320'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#c49d70'
      c.lineWidth = 4
      c.strokeRect(8, 8, w - 16, h - 16)
      label(c, 'CAFE & SHARE KITCHEN MENU', w * 0.5, h * 0.16, h * 0.11, '#f0cc97', 740, 'center', w * 0.86)
      const items = [
        ['Specialty Pour-Over Coffee', '¥550'],
        ['Uji Matcha Oat Latte', '¥620'],
        ['Craft Ginger & Citrus Soda', '¥580'],
        ['Seasonal Kitchen Plate', '¥1,180'],
        ['Baked Financier & Scone', '¥420'],
      ]
      for (const [i, [name, price]] of items.entries()) {
        const y = h * (0.33 + i * 0.13)
        label(c, name, w * 0.08, y, h * 0.085, '#f6f0e4', 560, 'left', w * 0.65)
        label(c, price, w * 0.92, y, h * 0.085, '#e8c48c', 700, 'right', w * 0.2)
      }
    },
    { texts: ['CAFE & SHARE KITCHEN MENU', 'Specialty Pour-Over Coffee'] },
  )

  litAtlas.addPanel(
    'j4Header',
    5.2,
    0.84,
    (c, w, h) => {
      c.fillStyle = '#222529'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#d95342'
      c.fillRect(0, 0, w, Math.max(4, h * 0.07))
      drawBlossomEmblem(c, h * 0.58, h * 0.52, h * 0.3, '#e87966')
      label(c, 'Blooming Camp', w * 0.2, h * 0.42, h * 0.38, '#ffffff', 760, 'left', w * 0.74)
      label(
        c,
        'J4–J6  RECEPTION & OPEN INNOVATION  by SAKURA internet',
        w * 0.2,
        h * 0.77,
        h * 0.18,
        '#d4dce2',
        560,
        'left',
        w * 0.75,
      )
    },
    { texts: ['Blooming Camp', 'by SAKURA internet', 'J4–J6'] },
  )

  litAtlas.addPanel(
    'j4Showcase',
    3.6,
    1.35,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, w, h)
      grad.addColorStop(0, '#1e2833')
      grad.addColorStop(1, '#2d3740')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      // Subtle warm innovation accent bars
      c.fillStyle = '#d95342'
      c.fillRect(w * 0.04, h * 0.14, w * 0.015, h * 0.72)
      label(c, 'OPEN COMMUNICATION AREA', w * 0.09, h * 0.26, h * 0.13, '#e8927c', 720, 'left', w * 0.85)
      label(c, 'Blooming Camp  ×  JAM BASE 3F', w * 0.09, h * 0.5, h * 0.19, '#f8f6f0', 760, 'left', w * 0.85)
      label(
        c,
        'J4 Open Lounge  ·  J5 Connect Gallery  ·  J6 Event Square & Rooftop Terrace',
        w * 0.09,
        h * 0.75,
        h * 0.1,
        '#cbd5dc',
        540,
        'left',
        w * 0.85,
      )
    },
    { texts: ['OPEN COMMUNICATION AREA', 'Blooming Camp', 'J6 Event Square'] },
  )

  litAtlas.addPanel(
    'j6Screen',
    4.8,
    2.4,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, w, h)
      grad.addColorStop(0, '#1b2633')
      grad.addColorStop(0.55, '#243548')
      grad.addColorStop(1, '#2b313e')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      // Geometric architectural accent rings
      c.strokeStyle = 'rgba(232, 121, 102, 0.45)'
      c.lineWidth = 4
      c.beginPath()
      c.arc(w * 0.82, h * 0.36, h * 0.28, 0, pi * 2)
      c.stroke()
      c.strokeStyle = 'rgba(130, 200, 224, 0.35)'
      c.beginPath()
      c.arc(w * 0.88, h * 0.54, h * 0.22, 0, pi * 2)
      c.stroke()
      drawBlossomEmblem(c, w * 0.11, h * 0.28, h * 0.12, '#e87966')
      label(c, 'Blooming Camp', w * 0.18, h * 0.28, h * 0.13, '#f7f5f0', 720, 'left', w * 0.58)
      label(c, 'J6  EVENT SQUARE', w * 0.08, h * 0.56, h * 0.18, '#ffffff', 780, 'left', w * 0.72)
      label(
        c,
        'UMEKITA INNOVATION MEETUP  ·  GRAND GREEN OSAKA NORTH 3F',
        w * 0.08,
        h * 0.78,
        h * 0.08,
        '#c7d8e5',
        540,
        'left',
        w * 0.82,
      )
    },
    { texts: ['Blooming Camp', 'J6 EVENT SQUARE', 'GRAND GREEN OSAKA NORTH 3F'] },
  )

  litAtlas.addPanel(
    'jamStudioHeader',
    5.6,
    0.72,
    (c, w, h) => {
      c.fillStyle = '#23262a'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#d95342'
      c.fillRect(0, h - Math.max(4, h * 0.08), w, Math.max(4, h * 0.08))
      label(c, 'JAM-STUDIO  301 – 308', w * 0.05, h * 0.44, h * 0.38, '#f6f4ef', 760, 'left', w * 0.56)
      label(
        c,
        'PRIVATE INNOVATION OFFICES · MEMBERS ONLY',
        w * 0.95,
        h * 0.5,
        h * 0.21,
        '#cfd4d8',
        540,
        'right',
        w * 0.38,
      )
    },
    { texts: ['JAM-STUDIO 301–308', 'PRIVATE INNOVATION OFFICES'] },
  )

  // Bold abstract geometric stairwell mural (matching 3f_jambase_lounge_theme_09.webp)
  litAtlas.addPanel(
    'j5Mural',
    6.4,
    3.2,
    (c, w, h) => {
      c.fillStyle = '#242933'
      c.fillRect(0, 0, w, h)
      const palette = ['#e25c47', '#3588b8', '#e6b83e', '#58a88b', '#9d6bc4', '#f2ede3', '#2e3e57']
      const rng = random(30309)
      for (let i = 0; i < 34; i++) {
        c.fillStyle = palette[i % palette.length]
        c.save()
        const cx = rng() * w
        const cy = rng() * h
        c.translate(cx, cy)
        c.rotate((rng() - 0.5) * 1.4)
        if (i % 3 === 0) {
          c.beginPath()
          c.arc(0, 0, h * (0.09 + rng() * 0.16), 0, pi * 2)
          c.fill()
        } else {
          const rw = w * (0.08 + rng() * 0.16)
          const rh = h * (0.14 + rng() * 0.28)
          c.fillRect(-rw / 2, -rh / 2, rw, rh)
        }
        c.restore()
      }
      // Crisp signature badge
      c.fillStyle = '#f6f3eb'
      c.fillRect(w * 0.68, h * 0.4, w * 0.26, h * 0.2)
      c.fillStyle = '#d95342'
      c.fillRect(w * 0.68, h * 0.4, w * 0.015, h * 0.2)
      label(c, 'JAM BASE', w * 0.81, h * 0.51, h * 0.1, '#1d2024', 820, 'center', w * 0.22)
    },
    { texts: ['JAM BASE'] },
  )

  // Atlas 2 (matte, toneMapped: true): Bold concrete "3" numerals, 301-308 stenciled badges, EV2 directory & quote
  const matteAtlas = new OscSignAtlas({
    name: 'JAM BASE 3F Stencils & Studio Numbers Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1536,
    pxPerMeter: 170,
    maxPanelW: 768,
    maxPanelH: 512,
    lit: false,
    theme: 'grandGreen',
  })

  // Oversized dark stenciled "3" on architectural concrete (matching 3f_jambase_ev2_lobby_02.webp)
  matteAtlas.addPanel(
    'floorNum3',
    1.55,
    1.85,
    (c, w, h) => {
      c.fillStyle = '#a8a49c'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = 'rgba(72, 70, 66, 0.16)'
      c.lineWidth = 3
      c.strokeRect(4, 4, w - 8, h - 8)
      label(c, '3', w * 0.5, h * 0.56, h * 0.84, '#2c2f33', 760, 'center', w * 0.84)
    },
    { texts: ['3'] },
  )

  matteAtlas.addPanel(
    'pierNum3',
    0.86,
    1.05,
    (c, w, h) => {
      c.fillStyle = '#a8a49c'
      c.fillRect(0, 0, w, h)
      label(c, '3F', w * 0.5, h * 0.22, h * 0.18, '#d95342', 780, 'center', w * 0.8)
      label(c, '3', w * 0.5, h * 0.66, h * 0.62, '#282b2f', 780, 'center', w * 0.82)
    },
    { texts: ['3F', '3'] },
  )

  matteAtlas.addPanel(
    'ev2Directory',
    2.6,
    1.25,
    (c, w, h) => {
      c.fillStyle = '#25282c'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#d95342'
      c.fillRect(0, 0, w, Math.max(4, h * 0.045))
      label(c, '3F  JAM BASE  FLOOR GUIDE', w * 0.06, h * 0.16, h * 0.12, '#f7f5f0', 760, 'left', w * 0.88)
      const rows = [
        ['J1–J2', 'Total Media Development Institute'],
        ['J3', 'Blooming Kitchen  (10:00–20:00)'],
        ['J4–J5', 'Blooming Camp  ·  Connect'],
        ['J6', 'Event Square & Rooftop Terrace'],
        ['301–308', 'JAM-STUDIO Private Offices'],
      ]
      for (const [i, [code, desc]] of rows.entries()) {
        const y = h * (0.34 + i * 0.135)
        label(c, code, w * 0.06, y, h * 0.095, '#e68371', 760, 'left', w * 0.22)
        label(c, desc, w * 0.3, y, h * 0.088, '#eceae4', 560, 'left', w * 0.64)
      }
    },
    { texts: ['3F JAM BASE FLOOR GUIDE', 'J3 Blooming Kitchen', 'J4–J5 Blooming Camp', 'J6 Event Square', '301–308 JAM-STUDIO'] },
  )

  matteAtlas.addPanel(
    'studioQuote',
    1.35,
    1.6,
    (c, w, h) => {
      c.fillStyle = '#b4b0a8'
      c.fillRect(0, 0, w, h)
      label(c, 'SUPPORT', w * 0.12, h * 0.26, h * 0.14, '#393d40', 600, 'left', w * 0.78)
      label(c, 'IS THERE,', w * 0.22, h * 0.44, h * 0.14, '#393d40', 600, 'left', w * 0.72)
      label(c, 'EVEN IF', w * 0.14, h * 0.62, h * 0.14, '#393d40', 600, 'left', w * 0.76)
      label(c, 'UNSEEN', w * 0.2, h * 0.8, h * 0.14, '#393d40', 600, 'left', w * 0.74)
    },
    { texts: ['SUPPORT IS THERE, EVEN IF UNSEEN'] },
  )

  for (let i = 0; i < 8; i++) {
    const unit = String(301 + i)
    matteAtlas.addPanel(
      `unit${unit}`,
      1.3,
      0.56,
      (c, w, h) => {
        c.fillStyle = '#2a2e33'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#d95342'
        c.fillRect(0, 0, Math.max(5, w * 0.03), h)
        label(c, 'JAM-STUDIO', w * 0.1, h * 0.32, h * 0.22, '#c8ced4', 560, 'left', w * 0.48)
        label(c, unit, w * 0.92, h * 0.56, h * 0.64, '#f8f6f0', 800, 'right', w * 0.46)
      },
      { texts: ['JAM-STUDIO', unit] },
    )
  }

  return { litAtlas, matteAtlas }
}

// ----------------------------------------------------------------------------
// 2. Shell: Floors, Indoor Ceiling + Exposed Silver HVAC Ducts & Curtain Walls
// ----------------------------------------------------------------------------

function buildShell(
  mainB: Batch,
  extB: Batch,
  pbr: ReturnType<typeof oscRetailPbr>,
) {
  const plaster = archPlasterMat()
  const jp = jrPbr()
  const wU0 = GGO_NORTH_3F_ESC2.u0 - GGO_NORTH_3F_ESC2.half + 0.04
  const wU1 = GGO_NORTH_3F_ESC2.u0 + GGO_NORTH_3F_ESC2.half - 0.04
  const wV0 = GGO_NORTH_3F_ESC2.v1 + 0.04
  const wV1 = GGO_NORTH_3F_ESC2.v0 - 0.04
  const escWellHole: Point[] = [
    [wU0, wV0],
    [wU1, wV0],
    [wU1, wV1],
    [wU0, wV1],
  ]

  // 1. Indoor warm-sand travertine floor (punched around ESC2 well; FrontSide UP)
  const indoorFloorGeo = makeTiledShapeGeo(GGO_NORTH_3F_INDOOR_RING, [escWellHole], true, 2.8)
  mainB.block(0, FLOOR_INDOOR_Y, 0, 1, 1, 1, SAND_TILE, pbr.travertine, 0, -halfPi, 0, indoorFloorGeo)

  // 2. SW Rooftop Terrace grooved warm timber deck (strictly open-sky wing; FrontSide UP)
  const terraceFloorGeo = makeTiledShapeGeo(GGO_NORTH_3F_TERRACE_RING, [], true, 2.2)
  mainB.block(0, FLOOR_TERRACE_Y, 0, 1, 1, 1, TERRACE_OAK, pbr.warmOak, 0, -halfPi, 0, terraceFloorGeo)

  // 3. Charcoal woven carpet zone inlays (J4 Blooming Camp & J5 Connect — strictly south of ESC2 well!)
  mainB.block(-34.2, FLOOR_CARPET_Y, -53.8, 16.5, 0.012, 7.4, CHARCOAL_CARPET, plaster)
  mainB.block(-44.6, FLOOR_CARPET_Y, -62.5, 11.2, 0.012, 9.8, CHARCOAL_CARPET, plaster, -0.774)

  // 4. ESC2 glass well guardrails on 3F & 2F->3F interlayer well collar (11.43..11.98)
  addWellCollar(mainB, {
    x0: GGO_NORTH_3F_ESC2.well.u0,
    x1: GGO_NORTH_3F_ESC2.well.u1,
    z0: GGO_NORTH_3F_ESC2.well.v0,
    z1: GGO_NORTH_3F_ESC2.well.v1,
    yLo: 11.43,
    yHi: 11.98,
    wallColor: 0xd8d5ce,
    trimColor: 0x383c42,
    wallMaterial: plaster,
  })
  const wLenV = wV1 - wV0
  const wMidV = (wV0 + wV1) / 2
  const wLenU = wU1 - wU0
  const wMidU = (wU0 + wU1) / 2
  for (const edgeU of [wU0, wU1]) {
    mainB.block(edgeU, Y0 + 0.58, wMidV, 0.05, 1.12, wLenV, ARCH_GLASS_COLOR, pbr.clearGlass)
    mainB.block(edgeU, Y0 + 1.15, wMidV, 0.08, 0.055, wLenV + 0.06, 0x33373b, pbr.darkCharcoalFrame)
    mainB.block(edgeU, Y0 + 0.06, wMidV, 0.12, 0.12, wLenV + 0.06, 0x3a3e42, pbr.darkCharcoalFrame)
  }
  mainB.block(wMidU, Y0 + 0.58, wV1, wLenU, 1.12, 0.05, ARCH_GLASS_COLOR, pbr.clearGlass)
  mainB.block(wMidU, Y0 + 1.15, wV1, wLenU + 0.08, 0.055, 0.08, 0x33373b, pbr.darkCharcoalFrame)
  mainB.block(wMidU, Y0 + 0.06, wV1, wLenU + 0.08, 0.12, 0.12, 0x3a3e42, pbr.darkCharcoalFrame)

  // 5. Indoor structural matte light-grey ceiling (SOLID above jamBaseLift! ZERO DoubleSide!)
  //    Strictly covers GGO_NORTH_3F_INDOOR_RING — ZERO ceiling over J6 SW rooftop terrace!
  const ceilDownGeo = makeTiledShapeGeo(GGO_NORTH_3F_INDOOR_RING, [], false, 4.0)
  mainB.block(0, CEIL_INDOOR_Y, 0, 1, 1, 1, 0xd4d2cc, pbr.matteWhiteCeiling, 0, halfPi, 0, ceilDownGeo)

  // Exterior top roof cap sealing cleanly against PLATEAU e5c9ed82 at y = 18.5
  const roofUpGeo = makeTiledShapeGeo(GGO_NORTH_3F_INDOOR_RING, [], true, 6.0)
  extB.block(0, ROOF_CAP_Y, 0, 1, 1, 1, 0x5c6066, pbr.darkCharcoalFrame, 0, -halfPi, 0, roofUpGeo)

  // 6. Exposed Brushed-Silver HVAC Ductwork, Olive Soffit Beam Bands & Linear Warm LED Track Bars
  // Rectangular main supply trunk ducts running N-S & E-W along the concourses
  const rectDucts: readonly [u: number, v: number, w: number, d: number, yaw: number][] = [
    [-31.2, -31.0, 0.72, 34.0, 0], // Main N-S concourse trunk past EV2 & J3
    [-22.0, -15.6, 26.0, 0.68, 0], // North gallery between J2 & J3
    [-14.5, -56.4, 28.0, 0.72, 0], // JAM-STUDIO 301-308 corridor trunk
    [-33.5, -46.8, 16.0, 0.66, 0], // ESC2 / J4 Blooming Camp trunk
    [-44.8, -62.4, 0.68, 15.0, -0.774], // J5 Connect diagonal trunk
  ]
  for (const [u, v, w, d, yaw] of rectDucts) {
    mainB.block(u, 17.16, v, w, 0.36, d, 0xd8dce0, pbr.brushedAluminum, yaw)
    // Structural dark hanger straps up to ceiling slab y = 17.52
    const len = Math.max(w, d)
    const nStraps = Math.max(2, Math.floor(len / 5.5))
    const alongU = w > d
    for (let i = 0; i < nStraps; i++) {
      const t = ((i + 0.5) / nStraps - 0.5) * (len - 1.2)
      const [su, sv] = localPoint(u, v, yaw, alongU ? t : 0, alongU ? 0 : t)
      mainB.block(su, 17.24, sv, alongU ? 0.08 : w + 0.08, 0.54, alongU ? d + 0.08 : 0.08, 0x45494e, steel, yaw)
    }
  }

  // Paired brushed-silver cylindrical spiral HVAC ducts (signature JAM BASE look!)
  const spiralRuns: readonly [u0: number, v0: number, u1: number, v1: number, r: number][] = [
    [-29.2, -16.0, -29.2, -55.5, 0.36],
    [-37.5, -45.5, -37.5, -24.0, 0.34],
    [-26.0, -37.2, -4.0, -37.2, 0.34],
    [-26.5, -54.8, -1.5, -54.8, 0.36],
    [-27.5, -58.2, -1.5, -58.2, 0.3],
    [-39.2, -56.5, -50.2, -67.8, 0.34],
  ]
  for (const [u0, v0, u1, v1, r] of spiralRuns) {
    mainB.pipe(u0, 17.12, v0, u1, 17.12, v1, r, 0xdce0e4, pbr.brushedAluminum)
  }

  // Subtle mustard-olive architectural beam soffit bands framing primary zones
  const oliveBeams: readonly [u: number, v: number, w: number, d: number][] = [
    [-30.5, -18.2, 16.0, 0.32],
    [-30.5, -44.2, 18.0, 0.32],
    [-14.5, -53.2, 24.0, 0.32],
    [-14.5, -59.3, 24.0, 0.32],
  ]
  for (const [u, v, w, d] of oliveBeams) {
    mainB.block(u, 17.34, v, w, 0.34, d, OLIVE_BEAM, plaster)
  }

  // Suspended matte-charcoal linear warm LED track bars (y = 16.52, thin 0.045 m glow strip!)
  const lightTracks: readonly [u: number, v: number, len: number, yaw: number][] = [
    [-30.6, -24.0, 14.0, halfPi],
    [-30.6, -40.0, 12.0, halfPi],
    [-22.0, -14.8, 18.0, 0],
    [-17.0, -36.8, 16.0, 0],
    [-34.0, -46.8, 14.0, 0],
    [-14.5, -56.6, 26.0, 0],
    [-44.5, -62.2, 14.0, -0.774 + halfPi],
  ]
  for (const [u, v, len, yaw] of lightTracks) {
    mainB.block(u, 16.56, v, len, 0.08, 0.1, 0x2c3035, pbr.darkCharcoalFrame, yaw)
    mainB.block(u, 16.5, v, len - 0.16, 0.042, 0.055, warm, glow, yaw)
    // Suspension stems + white cylindrical accent spots
    const nSpots = Math.max(3, Math.floor(len / 3.4))
    for (let i = 0; i < nSpots; i++) {
      const t = ((i + 0.5) / nSpots - 0.5) * (len - 1.0)
      const [su, sv] = localPoint(u, v, yaw, t, 0)
      mainB.pipe(su, 16.6, sv, su, CEIL_INDOOR_Y, sv, 0.028, 0x3b3f44, steel)
      mainB.block(su, 16.38, sv, 0.11, 0.16, 0.11, 0xf2f0ea, jp.paintedSteel, 0, 0, 0, cylGeo)
    }
  }

  // 7. Exterior 3F Glazed Curtain Walls & Upper Roof Spandrel Fascia (Indoor Ring)
  wallRuns(GGO_NORTH_3F_INDOOR_RING, (u, v, yaw, len, idx) => {
    // Upper spandrel fascia band (y = 17.48..18.50) sealing cleanly into PLATEAU 4F+!
    extB.block(u, 18.0, v, len + 0.12, 1.02, 0.34, 0x5c6066, pbr.darkCharcoalFrame, yaw)
    extB.block(u, 17.51, v, len + 0.1, 0.06, 0.38, 0xbfc4c8, pbr.brushedAluminum, yaw)

    if (idx === 11) {
      // Shared J5 -> J6 Terrace Glass Facade split around the 6.2 m open automatic portal!
      const portalW = GGO_NORTH_3F_TERRACE_GATE.portalHalfWidth * 2
      const flank = (len - portalW) / 2
      const offset = GGO_NORTH_3F_TERRACE_GATE.portalHalfWidth + flank / 2
      for (const s of [-1, 1]) {
        const [fu, fv] = localPoint(u, v, yaw, s * offset, 0)
        extB.block(fu, Y0 + 2.75, fv, flank, 5.45, 0.05, ARCH_GLASS_COLOR, pbr.clearGlass, yaw)
        extB.block(fu, Y0 + 0.12, fv, flank, 0.24, 0.18, 0x33373c, pbr.darkCharcoalFrame, yaw)
        const nMul = Math.max(2, Math.ceil(flank / 2.2))
        for (let m = 0; m <= nMul; m++) {
          const [mu, mv] = localPoint(fu, fv, yaw, ((m / nMul) - 0.5) * flank, 0)
          extB.block(mu, Y0 + 2.75, mv, 0.1, 5.48, 0.16, 0x2e3237, pbr.darkCharcoalFrame, yaw)
        }
      }
      // Sleek glazed transom & warm linear threshold cove over the 6.2 m terrace portal
      extB.block(u, Y0 + 3.45, v, portalW + 0.24, 0.18, 0.24, 0x2a2e33, pbr.darkCharcoalFrame, yaw)
      extB.block(u, Y0 + 3.34, v, portalW - 0.12, 0.042, 0.1, 0xffdfb0, glow, yaw)
      extB.block(u, Y0 + 4.5, v, portalW, 1.95, 0.05, ARCH_GLASS_COLOR, pbr.clearGlass, yaw)
      return
    }

    // Full-height perimeter curtain wall with dark-charcoal mullions
    extB.block(u, Y0 + 2.74, v, len, 5.44, 0.05, ARCH_GLASS_COLOR, pbr.clearGlass, yaw)
    extB.block(u, Y0 + 0.12, v, len, 0.24, 0.2, 0x34383d, pbr.darkCharcoalFrame, yaw)
    extB.block(u, Y0 + 3.75, v, len, 0.09, 0.16, 0x34383d, pbr.darkCharcoalFrame, yaw)
    const bays = Math.max(1, Math.ceil(len / 2.6))
    for (let j = 0; j <= bays; j++) {
      const [mu, mv] = localPoint(u, v, yaw, (j / bays - 0.5) * len, 0)
      extB.block(mu, Y0 + 2.74, mv, 0.1, 5.46, 0.18, 0x2e3237, pbr.darkCharcoalFrame, yaw)
    }
  })

  // 8. Frameless Glass Balustrades & Timber Deck Edge Trim around SW Open-Sky J6 Terrace
  wallRuns(GGO_NORTH_3F_TERRACE_RING, (u, v, yaw, len, idx) => {
    if (idx === 0 || idx === 6 || idx === 7) return
    // Architectural parapet apron below deck level
    extB.block(u, Y0 - 0.18, v, len + 0.12, 0.44, 0.32, 0x45494e, pbr.darkCharcoalFrame, yaw)
    // Slim dark base channel + crystal-clear frameless glass + satin top rail (h = 1.25 m)
    extB.block(u, Y0 + 0.09, v, len, 0.14, 0.14, 0x2e3237, pbr.darkCharcoalFrame, yaw)
    extB.block(u, Y0 + 0.68, v, len, 1.08, 0.036, ARCH_GLASS_COLOR, pbr.clearGlass, yaw)
    extB.block(u, Y0 + 1.24, v, len + 0.04, 0.045, 0.075, 0xbec4c8, pbr.brushedAluminum, yaw)
    const posts = Math.max(2, Math.ceil(len / 2.4))
    for (let j = 0; j <= posts; j++) {
      const [pu, pv] = localPoint(u, v, yaw, (j / posts - 0.5) * len, 0)
      extB.block(pu, Y0 + 0.66, pv, 0.055, 1.16, 0.065, 0x393e44, pbr.darkCharcoalFrame, yaw)
    }
  })
}

// ----------------------------------------------------------------------------
// 3. Striped JAM BASE Accent Wall Helper (Matching 3f_jambase_esc_corridor_01)
// ----------------------------------------------------------------------------

function addStripedWall(
  b: Batch,
  u: number,
  v: number,
  w: number,
  h: number,
  yaw: number,
  normalOffset: number,
) {
  // 4 clean horizontal architectural bands (grey / light-grey / dark-grey) separated
  // by signature coral-red (#d95342) thin reveal stripes — strictly proud by >= 0.02 m!
  const bands: readonly [y0: number, y1: number, tint: number][] = [
    [0.14, 1.38, CONCRETE_LIGHT],
    [1.42, 2.72, CONCRETE_MID],
    [2.76, 3.72, 0xccc9c1],
    [3.76, h - 0.16, CONCRETE_DARK],
  ]
  const plaster = archPlasterMat()
  const jp = jrPbr()
  const [bu, bv] = localPoint(u, v, yaw, 0, normalOffset)
  for (const [y0, y1, tint] of bands) {
    b.block(bu, Y0 + (y0 + y1) / 2, bv, w - 0.08, y1 - y0, 0.045, tint, plaster, yaw)
  }
  // Crisp coral-red horizontal accent stripes between bands
  const [su, sv] = localPoint(u, v, yaw, 0, normalOffset + 0.028)
  for (const sy of [1.4, 2.74]) {
    b.block(su, Y0 + sy, sv, w - 0.08, 0.036, 0.02, CORAL_RED, jp.paintedSteel, yaw)
  }
}

// ----------------------------------------------------------------------------
// 4. Indoor Zones: J1–J2, J3 Blooming Kitchen, J4–J5 Blooming Camp, JAM-STUDIO
// ----------------------------------------------------------------------------

function buildIndoorZones(
  mainB: Batch,
  detailB: Batch,
  pbr: ReturnType<typeof oscRetailPbr>,
  litAtlas: OscSignAtlas,
  matteAtlas: OscSignAtlas,
  kit: ReturnType<typeof greeneryKit>,
) {
  const rng = random(30315)
  const plaster = archPlasterMat()
  const jp = jrPbr()

  for (const f of ggoNorth3fFixtures) {
    if (f.j6) continue // J6 open-sky terrace & pavilion built in buildJ6Terrace()

    switch (f.kind) {
      case 'j1Studio':
      case 'j2Studio': {
        const isJ1 = f.kind === 'j1Studio'
        // Recessed warm interior studio box (strictly >= 0.25 m behind glass fronts — ZERO window glow!)
        mainB.block(f.u, Y0 + 2.68, f.v, f.w - 0.52, 5.26, f.d - 0.52, 0x3b3936, pbr.champagneLimestone)
        // Warm recessed interior ceiling cove & studio drafting tables visible through glass
        const frontFace = isJ1 ? -f.w / 2 : -f.d / 2
        if (isJ1) {
          // West (-u) glazed facade overlooking central gallery
          const gx = f.u + frontFace
          mainB.block(gx, Y0 + 2.25, f.v, 0.045, 4.4, f.d - 0.2, ARCH_GLASS_COLOR, pbr.clearGlass)
          mainB.block(gx, Y0 + 4.92, f.v, 0.16, 0.96, f.d, 0x26292e, pbr.darkCharcoalFrame)
          mainB.block(gx - 0.08, Y0 + 4.4, f.v, 0.05, 0.042, f.d - 0.4, 0xffdfb0, glow)
          const nM = Math.ceil(f.d / 2.4)
          for (let j = 0; j <= nM; j++) {
            const zv = f.v + (j / nM - 0.5) * f.d
            mainB.block(gx, Y0 + 2.25, zv, 0.11, 4.46, 0.09, 0x2b2f34, pbr.darkCharcoalFrame)
          }
          // Recessed interior architectural display desks & warm task lamps
          for (let j = 0; j < 4; j++) {
            const zv = f.v - 7.2 + j * 4.8
            detailB.block(gx + 1.15, Y0 + 0.76, zv, 1.3, 0.06, 2.4, 0xd8be9a, pbr.warmOak)
            detailB.block(gx + 1.15, Y0 + 1.05, zv, 0.35, 0.48, 0.85, 0xeae5db, plaster)
            detailB.block(gx + 1.05, Y0 + 3.4, zv, 0.14, 0.045, 1.8, 0xffe4b8, glow)
          }
          litAtlas.stamp('j1j2Header', gx - 0.1, Y0 + 4.92, f.v - 2.0, -halfPi, { w: 5.4, h: 0.72 })
        } else {
          // South (-v) glazed facade facing central J3 gallery
          const gz = f.v + frontFace
          mainB.block(f.u, Y0 + 2.25, gz, f.w - 0.2, 4.4, 0.045, ARCH_GLASS_COLOR, pbr.clearGlass)
          mainB.block(f.u, Y0 + 4.92, gz, f.w, 0.96, 0.16, 0x26292e, pbr.darkCharcoalFrame)
          mainB.block(f.u, Y0 + 4.4, gz - 0.08, f.w - 0.4, 0.042, 0.05, 0xffdfb0, glow)
          const nM = Math.ceil(f.w / 2.4)
          for (let j = 0; j <= nM; j++) {
            const xu = f.u + (j / nM - 0.5) * f.w
            mainB.block(xu, Y0 + 2.25, gz, 0.09, 4.46, 0.11, 0x2b2f34, pbr.darkCharcoalFrame)
          }
          for (let j = 0; j < 3; j++) {
            const xu = f.u - 3.6 + j * 3.6
            detailB.block(xu, Y0 + 0.76, gz + 1.1, 2.0, 0.06, 1.1, 0xd8be9a, pbr.warmOak)
            detailB.block(xu, Y0 + 3.4, gz + 1.0, 1.8, 0.045, 0.14, 0xffe4b8, glow)
          }
          litAtlas.stamp('j1j2Header', f.u, Y0 + 4.92, gz - 0.1, pi, { w: 5.4, h: 0.72 })
        }
        break
      }

      case 'j3CafeCounter': {
        // J3 Blooming Kitchen curved-corner warm timber cafe counter & share kitchen island
        const hw = f.w / 2
        const hd = f.d / 2
        // Warm recessed oak-slatted kitchen back-bar core in the SE quadrant
        mainB.block(f.u + 0.85, Y0 + 1.65, f.v - 0.65, 3.2, 3.25, 2.8, 0xd4b690, pbr.warmOak)
        mainB.block(f.u + 0.85, Y0 + 3.42, f.v - 0.65, 3.4, 0.34, 3.0, 0x2a2725, pbr.darkCharcoalFrame)
        mainB.block(f.u + 0.85, Y0 + 3.2, f.v - 0.65, 3.24, 0.045, 2.86, 0xffdca4, glow)
        // Menu board on kitchen back-bar facing north (+v) & west (-u)
        litAtlas.stamp('j3Menu', f.u + 0.85, Y0 + 2.42, f.v + 0.78, 0, { w: 2.2, h: 1.1 })
        litAtlas.stamp('j3Menu', f.u - 0.78, Y0 + 2.42, f.v - 0.65, -halfPi, { w: 2.0, h: 1.0 })

        // Wrap-around L-curved warm slatted oak service counter (facing +v north & -u west)
        mainB.block(f.u, Y0 + 0.5, f.v + hd - 0.45, f.w - 0.25, 0.98, 0.84, 0xd8b88c, pbr.warmOak)
        mainB.block(f.u, Y0 + 1.03, f.v + hd - 0.45, f.w - 0.12, 0.08, 0.96, 0xeae2d4, pbr.champagneLimestone)
        mainB.block(f.u - hw + 0.45, Y0 + 0.5, f.v - 0.35, 0.84, 0.98, f.d - 0.9, 0xd8b88c, pbr.warmOak)
        mainB.block(f.u - hw + 0.45, Y0 + 1.03, f.v - 0.35, 0.96, 0.08, f.d - 0.8, 0xeae2d4, pbr.champagneLimestone)
        // Rounded cylinder corner bolster joining the two counter wings
        mainB.block(f.u - hw + 0.45, Y0 + 0.5, f.v + hd - 0.45, 0.92, 0.98, 0.92, 0xd8b88c, pbr.warmOak, 0, 0, 0, cylGeo)
        mainB.block(f.u - hw + 0.45, Y0 + 1.03, f.v + hd - 0.45, 1.04, 0.08, 1.04, 0xeae2d4, pbr.champagneLimestone, 0, 0, 0, cylGeo)
        // Vertical timber slats & warm kick-plate cove along counter fronts
        for (let s = -hw + 0.85; s <= hw - 0.25; s += 0.22) {
          detailB.block(f.u + s, Y0 + 0.5, f.v + hd - 0.01, 0.06, 0.92, 0.04, WARM_WALNUT, pbr.walnut)
        }
        for (let s = -hd + 0.25; s <= hd - 0.85; s += 0.22) {
          detailB.block(f.u - hw + 0.01, Y0 + 0.5, f.v + s, 0.04, 0.92, 0.06, WARM_WALNUT, pbr.walnut)
        }
        mainB.block(f.u, Y0 + 0.08, f.v + hd - 0.02, f.w - 0.4, 0.04, 0.05, 0xffdca4, glow)
        mainB.block(f.u - hw + 0.02, Y0 + 0.08, f.v - 0.3, 0.05, 0.04, f.d - 1.0, 0xffdca4, glow)

        // Pastry vitrine & espresso machine on countertop
        detailB.block(f.u - 0.9, Y0 + 1.32, f.v + hd - 0.45, 1.35, 0.5, 0.62, ARCH_GLASS_COLOR, pbr.clearGlass)
        detailB.block(f.u - 0.9, Y0 + 1.16, f.v + hd - 0.45, 1.2, 0.14, 0.5, 0xf6e6ce, pbr.warmOak)
        detailB.block(f.u + 1.15, Y0 + 1.34, f.v + hd - 0.45, 0.85, 0.54, 0.54, 0x35393e, pbr.brushedAluminum)

        // Suspended matte-black header fascia (north + west L-wrap, miter-clear at NW corner)
        mainB.block(f.u + 0.08, Y0 + 3.55, f.v + hd - 0.42, 4.72, 0.84, 0.16, 0x262422, pbr.darkCharcoalFrame)
        mainB.block(f.u - hw + 0.42, Y0 + 3.55, f.v - 0.16, 0.16, 0.84, 4.62, 0x262422, pbr.darkCharcoalFrame)
        litAtlas.stamp('j3Header', f.u + 0.08, Y0 + 3.55, f.v + hd - 0.32, 0, { w: 4.5, h: 0.74 })
        litAtlas.stamp('j3Header', f.u - hw + 0.32, Y0 + 3.55, f.v - 0.16, -halfPi, { w: 4.4, h: 0.74 })
        for (const px of [-2.0, -0.5, 1.0, 2.2]) {
          mainB.pipe(f.u + px, Y0 + 2.88, f.v + hd - 0.42, f.u + px, CEIL_INDOOR_Y, f.v + hd - 0.42, 0.024, 0x2f3236, steel)
          detailB.block(f.u + px, Y0 + 2.74, f.v + hd - 0.42, 0.52, 0.26, 0.52, 0x343638, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
          detailB.block(f.u + px, Y0 + 2.58, f.v + hd - 0.42, 0.22, 0.09, 0.22, 0xffdf9e, glow, 0, 0, 0, cylGeo)
        }
        break
      }

      case 'j3Bleachers': {
        // Iconic 6-tier wood bleacher amphitheater steps climbing from west (-u) to east (+u)!
        const steps = 6
        const stepW = f.w / steps
        const stepH = 0.4
        const cushionTones = [0xd9614c, 0xc79c4e, 0x6f8c68, 0x5c7c94]
        for (let s = 0; s < steps; s++) {
          const h = (s + 1) * stepH
          const su = f.u - f.w / 2 + (s + 0.5) * stepW
          // Solid warm oak bleacher riser block
          mainB.block(su, Y0 + h / 2, f.v, stepW - 0.02, h, f.d - 0.24, 0xd8b98e, pbr.warmOak)
          // Contrasting walnut top tread edge + subtle recessed warm step-nosing LED strip
          mainB.block(su, Y0 + h + 0.015, f.v, stepW, 0.035, f.d - 0.2, WARM_WALNUT, pbr.walnut)
          mainB.block(su - stepW / 2 + 0.015, Y0 + h - 0.05, f.v, 0.03, 0.032, f.d - 0.48, 0xffd796, glow)
          // Scattered acoustic felt seat cushions along each tier
          for (let c = 0; c < 3; c++) {
            const cz = f.v - 3.0 + c * 3.0 + (s % 2 ? 0.55 : -0.45)
            detailB.block(su, Y0 + h + 0.06, cz, 0.44, 0.065, 0.72, cushionTones[(s + c) % cushionTones.length], plaster)
          }
        }
        // Architectural oak & dark-steel side cheeks framing the amphitheater cleanly
        for (const side of [-1, 1]) {
          const sz = f.v + side * (f.d / 2 - 0.06)
          mainB.block(f.u, Y0 + 1.25, sz, f.w + 0.08, 2.5, 0.14, 0xc9a578, pbr.warmOak)
          mainB.block(f.u, Y0 + 2.52, sz, f.w + 0.12, 0.05, 0.18, 0x35383c, pbr.darkCharcoalFrame)
        }
        // Rear upper safety glass guardrail at top bleacher edge (+u)
        const rearU = f.u + f.w / 2 - 0.06
        mainB.block(rearU, Y0 + 2.95, f.v, 0.04, 1.05, f.d - 0.2, ARCH_GLASS_COLOR, pbr.clearGlass)
        mainB.block(rearU, Y0 + 3.48, f.v, 0.07, 0.05, f.d, 0x35383c, pbr.darkCharcoalFrame)
        break
      }

      case 'j3BistroCluster': {
        // 3 compact round bistro café tables & birch stools north of Blooming Kitchen
        for (const dx of [-1.7, 0, 1.7]) {
          const tx = f.u + dx
          detailB.block(tx, Y0 + 0.72, f.v, 0.76, 0.05, 0.76, 0xe0c59e, pbr.warmOak, 0, 0, 0, cylGeo)
          detailB.pipe(tx, Y0 + 0.04, f.v, tx, Y0 + 0.7, f.v, 0.06, 0x2f3237, steel)
          detailB.block(tx, Y0 + 0.03, f.v, 0.46, 0.04, 0.46, 0x2f3237, steel, 0, 0, 0, cylGeo)
          contact(detailB, tx, FLOOR_INDOOR_Y + 0.004, f.v, 1.2, 1.2)
          for (const side of [-1, 1]) {
            const cz = f.v + side * 0.54
            detailB.block(tx, Y0 + 0.45, cz, 0.36, 0.05, 0.36, 0xd6ba92, pbr.warmOak, 0, 0, 0, cylGeo)
            detailB.pipe(tx, Y0 + 0.02, cz, tx, Y0 + 0.43, cz, 0.045, 0x45494e, steel)
          }
        }
        break
      }

      case 'ev2ConcretePylon': {
        // Raw architectural concrete EV2 lobby core & striped JAM BASE wall south of jamBaseLift
        mainB.block(f.u, Y0 + 2.75, f.v, f.w, 5.5, f.d, CONCRETE_LIGHT, pbr.champagneLimestone)
        mainB.block(f.u, Y0 + 0.09, f.v, f.w + 0.08, 0.18, f.d + 0.08, 0x34383d, pbr.darkCharcoalFrame)
        // Bold dark stenciled "3" on west (-u) face (visible directly from EV2 & ESC2 corridor!)
        matteAtlas.stamp('floorNum3', f.u - f.w / 2 - 0.03, Y0 + 1.08, f.v + 0.7, -halfPi, { w: 1.55, h: 1.85 })
        // Illuminated 3F Floor Directory next to the "3" stencil
        matteAtlas.stamp('ev2Directory', f.u - f.w / 2 - 0.03, Y0 + 1.72, f.v - 1.15, -halfPi, { w: 2.1, h: 1.0 })
        // Striped grey/white + coral-red accent bands on south (-v) & east (+u) faces!
        addStripedWall(mainB, f.u, f.v, f.w, 5.4, pi, f.d / 2 + 0.03)
        addStripedWall(mainB, f.u, f.v, f.d, 5.4, halfPi, f.w / 2 + 0.03)
        break
      }

      case 'j4ReceptionDesk': {
        // J4 Blooming Camp curved perforated-wood reception desk & acoustic timber backdrop!
        // Acoustic perforated-oak feature backdrop wall behind reception (south edge)
        mainB.block(f.u, Y0 + 2.05, f.v - 1.05, f.w - 0.1, 4.05, 0.32, 0xcba97e, pbr.warmOak)
        for (let s = -f.w / 2 + 0.2; s <= f.w / 2 - 0.2; s += 0.24) {
          detailB.block(f.u + s, Y0 + 2.05, f.v - 0.87, 0.045, 3.9, 0.04, WARM_WALNUT, pbr.walnut)
        }
        // Backlit J4 Blooming Camp brand fascia centered on the backdrop wall
        mainB.block(f.u, Y0 + 2.92, f.v - 0.84, 5.36, 0.94, 0.08, 0x222529, pbr.darkCharcoalFrame)
        litAtlas.stamp('j4Header', f.u, Y0 + 2.92, f.v - 0.78, 0, { w: 5.2, h: 0.84 })
        mainB.block(f.u, Y0 + 3.95, f.v - 0.82, f.w - 0.3, 0.045, 0.06, 0xffdfb0, glow)

        // Sweeping front reception counter (+v face, welcoming visitors off ESC2!)
        mainB.block(f.u, Y0 + 0.52, f.v + 0.85, f.w - 0.4, 1.02, 0.78, 0xd8b88e, pbr.warmOak)
        mainB.block(f.u, Y0 + 1.06, f.v + 0.85, f.w - 0.26, 0.075, 0.9, 0xeee6d8, pbr.champagneLimestone)
        for (const side of [-1, 1]) {
          mainB.block(
            f.u + side * (f.w / 2 - 0.22),
            Y0 + 0.52,
            f.v + 0.85,
            0.84,
            1.02,
            0.84,
            0xd8b88e,
            pbr.warmOak,
            0,
            0,
            0,
            cylGeo,
          )
        }
        mainB.block(f.u, Y0 + 0.08, f.v + 1.26, f.w - 0.6, 0.04, 0.05, 0xffd99c, glow)
        // Reception monitors & welcome tablet on desk
        detailB.block(f.u - 0.8, Y0 + 1.32, f.v + 0.76, 0.56, 0.36, 0.04, 0x1e2228, pbr.darkCharcoalFrame)
        detailB.block(f.u + 1.1, Y0 + 1.24, f.v + 0.96, 0.32, 0.22, 0.04, 0x26323e, pbr.darkCharcoalFrame, 0, -0.35)
        break
      }

      case 'j4PlanterIsland': {
        // Signature two-tone mitered oak/walnut indoor planter island (3f_jambase_terrace_midori_07.webp!)
        mainB.block(f.u, Y0 + 0.26, f.v, f.w, 0.52, f.d, 0xd6b486, pbr.warmOak)
        // Contrasting walnut mitered end caps
        for (const side of [-1, 1]) {
          mainB.block(f.u + side * (f.w / 2 - 0.45), Y0 + 0.265, f.v, 0.92, 0.53, f.d + 0.02, WARM_WALNUT, pbr.walnut)
        }
        // Dark soil bed + lush indoor greenery & ornamental trees
        mainB.block(f.u, Y0 + 0.53, f.v, f.w - 0.38, 0.04, f.d - 0.38, 0x5e5246, jp.flamedGranite)
        mainB.block(f.u, Y0 + 0.06, f.v + f.d / 2 + 0.015, f.w - 0.2, 0.036, 0.04, 0xffd89c, glow)
        mainB.block(f.u, Y0 + 0.06, f.v - f.d / 2 - 0.015, f.w - 0.2, 0.036, 0.04, 0xffd89c, glow)
        // Indoor foliage clusters + 2 slender ficus/olive indoor trees
        for (const tx of [-1.6, 1.5]) {
          detailB.block(f.u + tx, Y0 + 0.54, f.v, 0.38, 0.42, 0.38, 0xd8ecc0, kit.mat, rng() * 6, 0, 0, kit.trees[0])
        }
        for (let i = 0; i < 11; i++) {
          const sx = f.u - f.w / 2 + 0.55 + (i / 10) * (f.w - 1.1)
          const sz = f.v + (rng() - 0.5) * (f.d - 0.72)
          const sc = 0.58 + rng() * 0.38
          detailB.block(sx, Y0 + 0.54, sz, sc, sc * 0.85, sc, 0x8fb86c, kit.mat, rng() * 6, 0, 0, kit.shrubbery)
        }
        break
      }

      case 'j4CollabIsland': {
        // Open Communication colorful round coworking tables & birch stools (3f_jambase_lounge_theme_09!)
        const tableColors = [0xc94943, 0x357ea8, 0xe0c49a]
        for (let i = 0; i < 3; i++) {
          const tx = f.u - 2.1 + i * 2.1
          detailB.block(tx, Y0 + 0.73, f.v, 1.12, 0.055, 1.12, tableColors[i], i === 2 ? pbr.warmOak : jp.paintedSteel, 0, 0, 0, cylGeo)
          for (let l = 0; l < 3; l++) {
            const ang = (l * pi * 2) / 3
            detailB.pipe(tx + Math.cos(ang) * 0.36, Y0 + 0.04, f.v + Math.sin(ang) * 0.36, tx + Math.cos(ang) * 0.28, Y0 + 0.71, f.v + Math.sin(ang) * 0.28, 0.04, i === 1 ? 0xdcb43e : 0x45494e, steel)
          }
          // 4 natural birch stools tucked cleanly around each round table
          for (let s = 0; s < 4; s++) {
            const ang = (s * pi) / 2 + 0.45
            const sx = tx + Math.cos(ang) * 0.74
            const sz = f.v + Math.sin(ang) * 0.74
            detailB.block(sx, Y0 + 0.46, sz, 0.36, 0.05, 0.36, 0xe0c69e, pbr.warmOak, 0, 0, 0, cylGeo)
            detailB.pipe(sx, Y0 + 0.04, sz, sx, Y0 + 0.44, sz, 0.045, 0xcab08a, pbr.warmOak)
          }
        }
        break
      }

      case 'jamStudioCore': {
        // Central JAM BASE architectural core with grey/white stripes + coral-red accents!
        mainB.block(f.u, Y0 + 2.74, f.v, f.w, 5.48, f.d, CONCRETE_MID, pbr.champagneLimestone)
        mainB.block(f.u, Y0 + 0.09, f.v, f.w + 0.08, 0.18, f.d + 0.08, 0x31353a, pbr.darkCharcoalFrame)
        // North (+v, facing J3) & South (-v, facing JAM-STUDIO 301-308) striped signature walls
        addStripedWall(mainB, f.u, f.v, f.w, 5.4, 0, f.d / 2 + 0.03)
        addStripedWall(mainB, f.u, f.v, f.w, 5.4, pi, f.d / 2 + 0.03)
        // West (-u, facing Blooming Camp J4) showcasing Blooming Camp info display & bold "3"
        litAtlas.stamp('j4Showcase', f.u - f.w / 2 - 0.04, Y0 + 2.25, f.v - 1.2, -halfPi, { w: 3.6, h: 1.35 })
        matteAtlas.stamp('floorNum3', f.u - f.w / 2 - 0.04, Y0 + 1.08, f.v + 2.5, -halfPi, { w: 1.55, h: 1.85 })
        // South face JAM-STUDIO 301-308 corridor header & coral-red outlined service doors
        // (proud of striped wall outer face at f.v - f.d/2 - 0.0525 -> zero coplanar overlap!)
        litAtlas.stamp('jamStudioHeader', f.u, Y0 + 4.35, f.v - f.d / 2 - 0.088, pi, { w: 5.6, h: 0.72 })
        for (const dx of [-5.8, 5.8]) {
          const dz = f.v - f.d / 2 - 0.075
          mainB.block(f.u + dx, Y0 + 1.25, dz, 1.32, 2.38, 0.036, CORAL_RED, jp.paintedSteel)
          mainB.block(f.u + dx, Y0 + 1.25, dz - 0.028, 1.2, 2.26, 0.032, 0x35393e, pbr.darkCharcoalFrame)
        }
        break
      }

      case 'corridorLoungeBench': {
        // Sculptural solid timber architectural bench block (3f_jambase_lounge_theme_09!)
        mainB.block(f.u, Y0 + 0.25, f.v, f.w, 0.48, f.d - 0.25, 0xd8b789, pbr.warmOak)
        mainB.block(f.u, Y0 + 0.05, f.v, f.w - 0.24, 0.1, f.d - 0.4, 0x34383d, pbr.darkCharcoalFrame)
        contact(detailB, f.u, FLOOR_INDOOR_Y + 0.004, f.v, f.w + 0.5, f.d + 0.4)
        break
      }

      case 'jamStudioOffice': {
        // 8 glass-partitioned private rental offices (301–308) facing north (+v)!
        const unit = f.unit ?? '301'
        const idx = f.variant ?? 0
        const frontZ = f.v + f.d / 2
        const backZ = f.v - f.d / 2 + 0.22
        const hw = f.w / 2

        // Partition side walls (matte architectural warm grey) & solid rear back wall
        mainB.block(f.u - hw + 0.06, Y0 + 2.68, f.v - 0.1, 0.12, 5.36, f.d - 0.2, 0xcac6be, pbr.champagneLimestone)
        if (idx === 7) {
          mainB.block(f.u + hw - 0.06, Y0 + 2.68, f.v - 0.1, 0.12, 5.36, f.d - 0.2, 0xcac6be, pbr.champagneLimestone)
        }
        mainB.block(f.u, Y0 + 2.68, backZ, f.w - 0.14, 5.36, 0.18, 0xbcb8af, pbr.champagneLimestone)
        // Warm interior office floor
        mainB.block(f.u, Y0 + 0.04, f.v, f.w - 0.18, 0.04, f.d - 0.24, 0xd9d2c4, pbr.travertine)

        // Floor-to-ceiling matte-black aluminum glass front partition + member door!
        mainB.block(f.u, Y0 + 2.24, frontZ - 0.04, f.w - 0.14, 4.38, 0.04, ARCH_GLASS_COLOR, pbr.clearGlass)
        // Frosted privacy mid-band strip
        mainB.block(f.u, Y0 + 1.35, frontZ - 0.015, f.w - 0.2, 0.58, 0.015, 0xdfe6e8, pbr.frostedGlass)
        // Header beam + mullions + member-only door frame & amber IC card-reader LED
        mainB.block(f.u, Y0 + 4.9, frontZ - 0.06, f.w + 0.02, 1.0, 0.16, 0x2a2e33, pbr.darkCharcoalFrame)
        mainB.block(f.u, Y0 + 0.08, frontZ - 0.05, f.w, 0.16, 0.12, 0x2a2e33, pbr.darkCharcoalFrame)
        for (const mx of [-hw + 0.05, -0.35, hw - 0.05]) {
          mainB.block(f.u + mx, Y0 + 2.24, frontZ - 0.05, 0.08, 4.42, 0.11, 0x2a2e33, pbr.darkCharcoalFrame)
        }
        // Member door transom + sleek vertical door handle + amber card-reader LED
        mainB.block(f.u - 1.12, Y0 + 2.38, frontZ - 0.05, 1.5, 0.07, 0.11, 0x2a2e33, pbr.darkCharcoalFrame)
        detailB.block(f.u - 0.52, Y0 + 1.15, frontZ + 0.02, 0.035, 0.42, 0.04, 0xbec4c8, pbr.brushedAluminum)
        detailB.block(f.u - 0.22, Y0 + 1.24, frontZ + 0.02, 0.09, 0.16, 0.035, 0x24282c, steel)
        detailB.block(f.u - 0.22, Y0 + 1.28, frontZ + 0.042, 0.04, 0.025, 0.012, 0xffbf58, glow)

        // Crisp stenciled unit number badge (301..308) on the upper dark transom!
        matteAtlas.stamp(`unit${unit}`, f.u + 0.65, Y0 + 4.9, frontZ + 0.035, 0, { w: 1.3, h: 0.56 })

        // Recessed warm interior desk, dual monitor silhouettes, olive steel shelf & task lamp!
        const deskZ = f.v + 0.4
        detailB.block(f.u + 0.1, Y0 + 0.75, deskZ, 2.4, 0.06, 1.25, 0xd8bc94, pbr.warmOak)
        for (const lx of [-1.05, 1.05]) {
          detailB.block(f.u + 0.1 + lx, Y0 + 0.37, deskZ, 0.06, 0.72, 1.1, 0x35393e, steel)
        }
        // Dual dark monitors + warm brass desk lamp inside studio
        for (const mx of [-0.55, 0.55]) {
          detailB.block(f.u + 0.1 + mx, Y0 + 1.06, deskZ - 0.15, 0.58, 0.34, 0.035, 0x1e2329, pbr.darkCharcoalFrame)
          detailB.block(f.u + 0.1 + mx, Y0 + 1.06, deskZ - 0.13, 0.5, 0.26, 0.012, 0x4b6a7c, jp.paintedSteel)
        }
        // Warm recessed office ceiling LED bar (thin 0.045 m — cozy twilight interior, ZERO blowout!)
        mainB.block(f.u, Y0 + 3.85, deskZ, 2.2, 0.045, 0.12, 0xffe4b5, glow)
        // Olive steel shelving unit against rear wall (3f_jambase_jamstudio_06.webp)
        detailB.block(f.u + 0.15, Y0 + 0.95, backZ + 0.6, 2.2, 1.8, 0.48, 0x455046, steel)
        detailB.block(f.u + 0.15, Y0 + 1.88, backZ + 0.6, 2.24, 0.045, 0.52, 0xd4b68c, pbr.warmOak)
        // Ergonomic office chairs
        for (const cx of [-0.65, 0.65]) {
          detailB.block(f.u + 0.1 + cx, Y0 + 0.46, deskZ + 0.95, 0.46, 0.06, 0.46, 0x3d4246, plaster)
          detailB.block(f.u + 0.1 + cx, Y0 + 0.78, deskZ + 1.14, 0.44, 0.54, 0.05, 0x484d52, plaster)
        }
        break
      }

      case 'j5WorkTable': {
        // Long oak coworking bench tables along J5 Connect bridge gallery
        mainB.block(f.u, Y0 + 0.74, f.v, 1.05, 0.065, f.d - 0.3, 0xd8ba90, pbr.warmOak, f.yaw)
        for (const dz of [-f.d * 0.38, 0, f.d * 0.38]) {
          const [lu, lv] = localPoint(f.u, f.v, f.yaw, 0, dz)
          mainB.block(lu, Y0 + 0.37, lv, 0.85, 0.72, 0.06, 0x35393e, steel, f.yaw)
        }
        const chairSide = f.variant === 0 ? 1 : -1
        for (let i = -2; i <= 2; i++) {
          const [cu, cv] = localPoint(f.u, f.v, f.yaw, chairSide * 0.65, i * 0.96)
          detailB.block(cu, Y0 + 0.46, cv, 0.4, 0.05, 0.4, i % 2 ? 0x627c68 : 0xd0a25a, plaster, f.yaw)
          detailB.pipe(cu, Y0 + 0.04, cv, cu, Y0 + 0.44, cv, 0.04, 0x3a3e42, steel)
        }
        break
      }

      case 'concretePier': {
        // Raw concrete structural piers with bold dark stenciled "3" floor numerals!
        mainB.block(f.u, Y0 + 2.75, f.v, f.w, 5.5, f.d, CONCRETE_LIGHT, pbr.champagneLimestone)
        mainB.block(f.u, Y0 + 0.09, f.v, f.w + 0.05, 0.18, f.d + 0.05, 0x34383d, pbr.darkCharcoalFrame)
        contact(mainB, f.u, FLOOR_INDOOR_Y + 0.004, f.v, 1.8, 1.8)
        matteAtlas.stamp('pierNum3', f.u, Y0 + 1.85, f.v + f.d / 2 + 0.025, 0, { w: 0.82, h: 1.0 })
        matteAtlas.stamp('pierNum3', f.u, Y0 + 1.85, f.v - f.d / 2 - 0.025, pi, { w: 0.82, h: 1.0 })
        if (f.variant === 1) {
          matteAtlas.stamp('studioQuote', f.u - f.w / 2 - 0.025, Y0 + 2.1, f.v, -halfPi, { w: 0.86, h: 1.02 })
        }
        break
      }
    }
  }

  // Vibrant JAM BASE geometric stairwell mural mounted proudly on the indoor NW face of SE J5 wall!
  const j5WallYaw = Math.atan2(-42.97 - -33.17, -77.17 - -67.13)
  const [mU, mV] = localPoint(-38.07, -72.15, j5WallYaw, 0.28, 0)
  litAtlas.stamp('j5Mural', mU, Y0 + 2.45, mV, j5WallYaw + halfPi, { w: 6.4, h: 3.2 })

  // Crisp hung JAM BASE 3F directional wayfinding signs (reusing shared umedaHangingSign)
  umedaHangingSign(mainB, {
    x: -31.6,
    y: 15.65,
    z: -39.5,
    w: 4.4,
    h: 0.72,
    rot: pi,
    ceilingY: CEIL_INDOOR_Y,
    theme: 'grandGreen',
    front: { jp: 'Blooming Camp · J6 屋上テラス', en: 'Blooming Camp / J6 Rooftop Terrace', arrow: 'up' },
    back: { jp: 'Blooming Kitchen · EV2 · J1–J2', en: 'Blooming Kitchen / Elevators EV2', arrow: 'up' },
    name: 'JAM BASE 3F Central Concourse Sign',
  })
  umedaHangingSign(mainB, {
    x: -25.0,
    y: 15.65,
    z: -56.6,
    w: 4.2,
    h: 0.72,
    rot: halfPi,
    ceilingY: CEIL_INDOOR_Y,
    theme: 'grandGreen',
    front: { jp: 'JAM-STUDIO 301–308', en: 'JAM-STUDIO Private Offices', arrow: 'up' },
    back: { jp: 'Blooming Camp · J6 テラス', en: 'Blooming Camp / Rooftop Terrace', arrow: 'up' },
    name: 'JAM BASE 3F Studio Gallery Sign',
  })
  umedaHangingSign(mainB, {
    x: -46.8,
    y: 15.65,
    z: -66.5,
    w: 4.2,
    h: 0.72,
    rot: -0.774 + pi,
    ceilingY: CEIL_INDOOR_Y,
    theme: 'grandGreen',
    front: { jp: 'J6 イベントスクエア · 屋上テラス', en: 'J6 Event Square / Park Terrace', arrow: 'up' },
    back: { jp: 'J4 Blooming Camp · J3 カフェ', en: 'Blooming Camp / Blooming Kitchen', arrow: 'up' },
    name: 'JAM BASE 3F J5 to J6 Terrace Sign',
  })
}

// ----------------------------------------------------------------------------
// 5. J6 Event Square Glass Pavilion & Wrap-Around Open-Sky Rooftop Terrace
// ----------------------------------------------------------------------------

function buildJ6Terrace(
  mainB: Batch,
  detailB: Batch,
  extB: Batch,
  pbr: ReturnType<typeof oscRetailPbr>,
  litAtlas: OscSignAtlas,
  kit: ReturnType<typeof greeneryKit>,
) {
  const rng = random(30366)
  const jYaw = j6Site.yaw
  const plaster = archPlasterMat()
  const jp = jrPbr()

  // Helper placing a box in J6 local (a, b) frame cleanly into jamSite Batch
  const j6Block = (
    b: Batch,
    a: number,
    bb: number,
    y: number,
    w: number,
    h: number,
    d: number,
    color: number,
    mat: T.Material = plaster,
    extraYaw = 0,
    geo?: T.BufferGeometry,
  ) => {
    const [u, v] = j6ToJam(a, bb)
    b.block(u, y, v, w, h, d, color, mat, jYaw + extraYaw, 0, 0, geo)
  }

  for (const f of ggoNorth3fFixtures) {
    if (!f.j6) continue
    const [fa, fb] = f.j6

    if (f.kind === 'j6EventPavilion') {
      // Sleek 15 x 15 m glass-walled Event Square pavilion (height 4.4 m -> roof at y = 16.4!)
      // 100% OPEN TWILIGHT SKY above & around the pavilion!
      const hw = f.w / 2 // 7.5
      const hd = f.d / 2 // 7.5

      // Interior light architectural floor slab inside pavilion
      j6Block(mainB, fa, fb, Y0 + 0.045, f.w - 0.2, 0.05, f.d - 0.2, 0xd8d4cc, pbr.champagneLimestone)

      // Flat dark-steel cantilevered roof slab (y = 16.06..16.44, overhanging 0.55 m!)
      j6Block(extB, fa, fb, Y0 + 4.24, f.w + 1.1, 0.38, f.d + 1.1, 0x35393f, pbr.darkCharcoalFrame)
      // Warm matte interior ceiling soffit under pavilion roof (y = 16.04)
      j6Block(mainB, fa, fb, Y0 + 4.02, f.w - 0.14, 0.06, f.d - 0.14, 0xdcd8ce, pbr.matteWhiteCeiling)
      // Slim 0.045 m warm architectural soffit cove around the overhanging dark-steel eaves
      for (const side of [-1, 1]) {
        j6Block(extB, fa, fb + side * (hd + 0.26), Y0 + 4.02, f.w + 0.5, 0.042, 0.05, 0xffdfb0, glow)
        j6Block(extB, fa + side * (hw + 0.26), fb, Y0 + 4.02, 0.05, 0.042, f.d + 0.5, 0xffdfb0, glow)
      }

      // Full-height clear architectural glazing & slim dark-steel mullions on all 4 pavilion walls
      for (const side of [-1, 1]) {
        // +b (SW park-facing) & -b (NE) walls
        j6Block(extB, fa, fb + side * hd, Y0 + 2.04, f.w, 4.02, 0.045, ARCH_GLASS_COLOR, pbr.clearGlass)
        j6Block(extB, fa, fb + side * hd, Y0 + 0.1, f.w, 0.16, 0.14, 0x2c3036, pbr.darkCharcoalFrame)
        for (let k = -3; k <= 3; k++) {
          j6Block(extB, fa + k * 2.5, fb + side * hd, Y0 + 2.04, 0.09, 4.04, 0.14, 0x2c3036, pbr.darkCharcoalFrame)
        }
        // +a (SE J5 entry facing) & -a (NW Sky Building facing) walls
        j6Block(extB, fa + side * hw, fb, Y0 + 2.04, 0.045, 4.02, f.d, ARCH_GLASS_COLOR, pbr.clearGlass)
        j6Block(extB, fa + side * hw, fb, Y0 + 0.1, 0.14, 0.16, f.d, 0x2c3036, pbr.darkCharcoalFrame)
        for (let k = -3; k <= 3; k++) {
          j6Block(extB, fa + side * hw, fb + k * 2.5, Y0 + 2.04, 0.14, 4.04, 0.09, 0x2c3036, pbr.darkCharcoalFrame)
        }
      }

      // Inner dark-concrete EV4 & AV control core tucked in the north/NW corner of J6
      // (matching 3f_jambase_blooming_camp_axon.webp & floor_3f_ggo_north_ja.png!)
      const coreA = fa - 4.4
      const coreB = fb - 4.5
      j6Block(mainB, coreA, coreB, Y0 + 2.02, 5.4, 3.96, 5.2, 0x565a60, pbr.darkCharcoalFrame)
      // Crisp white presentation partition wall facing the open event hall (+a & +b)
      j6Block(mainB, coreA + 2.78, fb - 1.8, Y0 + 2.02, 0.22, 3.94, 10.2, 0xe8e4dc, pbr.champagneLimestone)
      // Illuminated keynote screen mounted cleanly on the presentation wall (visible through glazing!)
      const [scU, scV] = j6ToJam(coreA + 2.94, fb - 0.8)
      litAtlas.stamp('j6Screen', scU, Y0 + 2.15, scV, jYaw + halfPi, { w: 4.8, h: 2.4 })

      // Glowing warm interior event lounge (3 rows of birch tables, stage lectern, & linear ceiling LEDs!)
      j6Block(detailB, coreA + 3.6, fb - 0.8, Y0 + 0.16, 1.3, 0.24, 5.4, 0xd4b68c, pbr.warmOak)
      j6Block(detailB, coreA + 3.85, fb + 1.1, Y0 + 0.65, 0.55, 0.96, 0.65, 0xc9a378, pbr.warmOak)
      for (let row = 0; row < 3; row++) {
        const ra = fa + 0.6 + row * 2.3
        for (let col = 0; col < 3; col++) {
          const rb = fb - 4.2 + col * 3.4
          j6Block(detailB, ra, rb, Y0 + 0.74, 0.95, 0.055, 2.2, 0xdec299, pbr.warmOak)
          j6Block(detailB, ra, rb, Y0 + 0.37, 0.7, 0.72, 1.8, 0x45494e, steel)
          for (const d of [-0.65, 0.65]) {
            j6Block(detailB, ra + 0.72, rb + d, Y0 + 0.45, 0.38, 0.05, 0.38, (row + col) % 2 ? 0xd96b57 : 0x5c8496, plaster)
          }
        }
        // Suspended warm linear ceiling light bars illuminating the event hall softly at twilight
        j6Block(mainB, ra, fb + 0.2, Y0 + 3.74, 0.12, 0.06, 11.0, 0x2c3035, pbr.darkCharcoalFrame)
        j6Block(mainB, ra, fb + 0.2, Y0 + 3.69, 0.05, 0.04, 10.8, 0xffe4b5, glow)
      }
    } else if (f.kind === 'j6TerracePlanter') {
      // Raised mitered warm-concrete & oak rooftop planters brimming with shrubs & glowing winter trees!
      j6Block(extB, fa, fb, Y0 + 0.32, f.w, 0.62, f.d, 0xaba79d, pbr.champagneLimestone)
      j6Block(extB, fa, fb, Y0 + 0.64, f.w + 0.08, 0.075, f.d + 0.08, 0xd4b58b, pbr.warmOak)
      j6Block(mainB, fa, fb, Y0 + 0.66, f.w - 0.26, 0.04, f.d - 0.26, 0x5e5246, jp.flamedGranite)
      // Subtle warm under-planter toe-kick cove light
      const alongA = f.w > f.d
      if (alongA) {
        const inward = fb > 0 ? -1 : 1
        j6Block(mainB, fa, fb + inward * (f.d / 2 + 0.015), Y0 + 0.08, f.w - 0.3, 0.036, 0.04, 0xffd89c, glow)
      } else {
        const inward = fa < 0 ? 1 : -1
        j6Block(mainB, fa + inward * (f.w / 2 + 0.015), fb, Y0 + 0.08, 0.04, 0.036, f.d - 0.3, 0xffd89c, glow)
      }
      // Lush winter park shrubs & champagne-gold illuminated rooftop trees (visible from Umekita Park!)
      const span = Math.max(f.w, f.d)
      const nTrees = Math.max(2, Math.floor(span / 4.8))
      for (let i = 0; i < nTrees; i++) {
        const t = ((i + 0.5) / nTrees - 0.5) * (span - 1.8)
        const ta = alongA ? fa + t : fa
        const tb = alongA ? fb : fb + t
        const sc = 0.42 + rng() * 0.14
        const kind = i % 2 === 0 ? 0 : 3
        const tYaw = rng() * 6
        j6Block(extB, ta, tb, Y0 + 0.66, sc, sc, sc, 0xf2fad2, kit.mat, tYaw, kit.trees[kind])
        j6Block(extB, ta, tb, Y0 + 0.66, sc, sc, sc, 0xfff4d6, kit.lightMat, tYaw, kit.lights[kind])
      }
      const nShrubs = Math.ceil(span * 1.6)
      for (let i = 0; i < nShrubs; i++) {
        const t = ((i + 0.5) / nShrubs - 0.5) * (span - 0.6)
        const ta = alongA ? fa + t : fa + (rng() - 0.5) * (f.w - 0.5)
        const tb = alongA ? fb + (rng() - 0.5) * (f.d - 0.5) : fb + t
        const sc = 0.58 + rng() * 0.36
        j6Block(
          detailB,
          ta,
          tb,
          Y0 + 0.66,
          sc,
          sc * 0.85,
          sc,
          i % 4 === 0 ? 0xc8ba7e : 0x95bd72,
          kit.mat,
          rng() * 6,
          i % 4 === 0 ? kit.grass : kit.shrubbery,
        )
      }
    } else if (f.kind === 'j6TerraceBench') {
      // Sculptural mitered timber park-view bench tucked beside the planters
      j6Block(detailB, fa, fb, Y0 + 0.44, f.w, 0.09, f.d, 0xd8b688, pbr.warmOak)
      j6Block(detailB, fa, fb, Y0 + 0.2, f.w - 0.32, 0.38, f.d - 0.18, 0x35393e, pbr.darkCharcoalFrame)
      const [bu, bv] = j6ToJam(fa, fb)
      contact(detailB, bu, FLOOR_TERRACE_Y + 0.004, bv, f.w + 0.4, f.d + 0.4)
    }
  }

  // Low dark-bronze twilight bollard uplights anchored cleanly on planter coping corners (inside planter colliders!)
  const bollards: readonly [a: number, b: number][] = [
    [-6.4, 15.8],
    [1.5, 15.8],
    [-15.8, 13.3],
    [10.5, 15.8],
    [-15.8, 4.2],
    [-15.8, -5.2],
    [-15.8, -14.3],
    [8.2, -15.8],
    [8.8, 15.8],
  ]
  for (const [ba, bb] of bollards) {
    j6Block(detailB, ba, bb, Y0 + 0.36, 0.16, 0.72, 0.16, 0x383430, pbr.brushedBronze, 0, fineCylGeo)
    j6Block(detailB, ba, bb, Y0 + 0.62, 0.175, 0.12, 0.175, 0xffe2a8, glow, 0, fineCylGeo)
    j6Block(detailB, ba, bb, Y0 + 0.73, 0.18, 0.04, 0.18, 0x2b2825, pbr.darkCharcoalFrame, 0, fineCylGeo)
  }
}

// ----------------------------------------------------------------------------
// 6. Exported District Art Entry Point
// ----------------------------------------------------------------------------

export function ggoNorthUpperArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const kit = greeneryKit(scene)
  const { litAtlas, matteAtlas } = createJamBaseAtlases()

  const root = new T.Group()
  root.name = 'Grand Green North 3F JAM BASE'
  root.position.set(jamSite.x, 0, jamSite.z)
  root.rotation.y = jamSite.yaw
  scene.add(root)

  const mainGroup = new T.Group()
  mainGroup.name = 'JAM BASE 3F Main'
  const detailGroup = new T.Group()
  detailGroup.name = 'JAM BASE 3F Detail'
  const atriumEdgeGroup = new T.Group()
  atriumEdgeGroup.name = 'JAM BASE 3F Exterior & Terrace Silhouette'
  root.add(mainGroup, detailGroup, atriumEdgeGroup)

  const mainB = new Batch(mainGroup)
  const detailB = new Batch(detailGroup)
  const extB = new Batch(atriumEdgeGroup)

  buildShell(mainB, extB, pbr)
  buildIndoorZones(mainB, detailB, pbr, litAtlas, matteAtlas, kit)
  buildJ6Terrace(mainB, detailB, extB, pbr, litAtlas, kit)

  mainB.finish(140)
  detailB.finish(68)
  extB.finish(260)

  litAtlas.flush(mainGroup, 120)
  matteAtlas.flush(mainGroup, 95)

  // Compute world AABB of canopy for strict oscFloorVisibility culling
  const worldPts = canopy.map(([u, v]) => jamToWorld(u, v))
  const x0 = Math.min(...worldPts.map((p) => p[0]))
  const x1 = Math.max(...worldPts.map((p) => p[0]))
  const z0 = Math.min(...worldPts.map((p) => p[1]))
  const z1 = Math.max(...worldPts.map((p) => p[1]))

  const guard = oscFloorVisibility({
    floorY: GGO_NORTH_3F_Y,
    x0,
    x1,
    z0,
    z1,
    pad: 80,
    dy: 6.8,
    detailPad: 55,
    detailDy: 4.8,
    atriumPad: 240,
    atriumMinY: 0,
  })

  return guard.attach(mainGroup, detailGroup, atriumEdgeGroup)
}
