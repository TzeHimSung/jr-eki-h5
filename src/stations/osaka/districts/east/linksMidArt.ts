import * as T from 'three'
import { Batch, canvas, contact, glow, label, onResetArt, random, solid, steel, warm } from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import { inRing, localPoint, rampPoint, type Point, type Pos, type Ramp } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { drawArrow, type Ink } from '../../signage/index.ts'
import {
  drawOscFascia,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
} from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { hoshi } from './linksLayout.ts'
import {
  hoshiPoint,
  LINKS_MAIN_LIFT,
  LINKS_MID_RAMPS,
  LINKS_SEAM_POLYLINE,
  LINKS_UPPER_OUTLINE,
  LINKS_UPPER_RAMPS,
  RESPIRE_EXPRESS_LIFT,
  type LinksRampSpec,
} from './linksUpperCore.ts'
import {
  LINKS_MID_CEIL_BY_Y,
  LINKS_MID_FLOORS,
  links5fOutgoingRamps,
  linksMidBenches,
  linksMidCafeTables,
  linksMidPiersByY,
  linksMidProps,
  linksMidRamps,
  linksMidShops,
  type LinksBenchSpec,
  type LinksCafeTableSpec,
  type LinksFaceDir,
  type LinksFrame,
  type LinksMidFloorY,
  type LinksMidPropSpec,
  type LinksMidShopSpec,
} from './linksMidLayout.ts'

// ============================================================================
// Wave 2 Part A — LINKS UMEDA & Yodobashi Multimedia Umeda 3F–5F (y = 12, 15, 18)
// 4K Architectural Interior, Lighting, Merchandising & Signage Builder
//
// Performance, VRAM & Architectural Guardrails:
//   - Exactly 3 independent per-floor T.Group pairs (3F, 4F, 5F) wired to
//     oscFloorVisibility({ floorY, x0: 68, x1: 212, z0: -240, z1: -120, pad: 72, dy: 4.8 }).
//   - Exactly 3 packed OscSignAtlas sheets (1 per floor, 2048 x <= 2048,
//     strictly FrontSide, 1 draw call per floor, <= 12% aspect error).
//   - Dual-wing floor finishes & matte ceilings split cleanly along
//     LINKS_SEAM_POLYLINE with exact CCW cutouts for ALL escalator wells
//     (including 5F->6F from LINKS_UPPER_RAMPS) and BOTH lift shafts.
//   - Zero large glow slabs: matte ceilings + thin <= 0.055 m cove/tube strips
//     + spotlights; all adjacent trims/frames/panels separated by >= 0.02 m.
//   - Authentic 2026-12-15 18:18 JST real-world references:
//       * LINKS North warm ivory woven tiles + warm soffit coves vs Yodobashi
//         South cool-white speckled tile + industrial ceiling grid & cool LEDs
//       * Iconic LINKS angled recessed linear LED ribs on escalator soffit wells
//       * 3F: GU flagship, JINS, 3COINS, Onaoshi lab. (OSB wood), Yodobashi 4K TV
//         demo walls, hi-fi speakers, headphone try-on bars & suitcase rows
//       * 4F: SUPER SPORTS XEBIO (4F real location!), ABC-MART GRAND STAGE
//         (dark concrete + multi-tier illuminated sneaker wall), walk-in Gong cha
//         (white tile + warm oak counter + interactive table seating), Yodobashi
//         fridges/drum washers, AC wall, massage chairs & LED lighting gallery
//       * 5F: DAISO west mega-store (vivid magenta chevron signage + stocked
//         100-yen shelves + timber slat portal), Mollyfantasy / SKiDS GARDEN
//         (wood floor + hanging foliage beams + UFO Catcher claw machines + rhythm
//         arcade cabinets), Yodobashi Gachagacha capsule jungle, N-gauge model
//         railway, Gunpla, digital pianos, esports & manga bookstore.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const orbGeo = new T.SphereGeometry(0.5, 12, 10)
const coneGeo = new T.ConeGeometry(0.5, 1, 14)

// ============================================================================
// 1. Lazily-Cached Bespoke LINKS / Yodobashi 3F–5F Procedural PBR Materials
//    (Disposed cleanly via onResetArt() for leak-free station re-entry)
// ============================================================================

interface LinksMidMats {
  readonly linksIvoryTile: T.MeshStandardMaterial
  readonly yodoCoolTile: T.MeshStandardMaterial
  readonly yodoCeilingGrid: T.MeshStandardMaterial
  readonly abcmartConcrete: T.MeshStandardMaterial
  readonly daisoMossFloor: T.MeshStandardMaterial
  readonly mollyWoodFloor: T.MeshStandardMaterial
  readonly turfGreen: T.MeshStandardMaterial
  readonly osbWood: T.MeshStandardMaterial
  readonly whiteSubwayTile: T.MeshStandardMaterial
  readonly yodoCrimson: T.MeshStandardMaterial
  readonly guNavy: T.MeshStandardMaterial
  readonly xebioBlue: T.MeshStandardMaterial
  readonly daisoPink: T.MeshStandardMaterial
  readonly mollyGreen: T.MeshStandardMaterial
  readonly gongchaRed: T.MeshStandardMaterial
  readonly softSage: T.MeshStandardMaterial
  readonly foliageGreen: T.MeshStandardMaterial
  readonly coolWhiteWall: T.MeshStandardMaterial
}

let cachedMats: LinksMidMats | null = null
const ownedGeos: T.BufferGeometry[] = []

function makeWovenTileTex(seed: number, baseHex: string, specks: readonly string[], gridRgba: string, rep = 14) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = baseHex
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 620; i++) {
      c.fillStyle = specks[Math.floor(rng() * specks.length)]
      c.fillRect(rng() * 256, rng() * 256, 1.5 + rng() * 3.0, 1.2 + rng() * 2.4)
    }
    c.fillStyle = gridRgba
    for (const p of [0, 128]) {
      c.fillRect(0, p, 256, 1.5)
      c.fillRect(p, 0, 1.5, 256)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(rep, rep)
  return tex
}

function makeYodoCeilingGridTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#dde2e8'
    c.fillRect(0, 0, 256, 256)
    // Industrial square grid ceiling lines (3f_5f_links_yodobashi_border_01.jpg)
    c.fillStyle = '#b6bec8'
    for (let i = 0; i < 256; i += 32) {
      c.fillRect(i, 0, 2, 256)
      c.fillRect(0, i, 256, 2)
    }
    c.fillStyle = 'rgba(130, 140, 152, 0.25)'
    for (let i = 0; i < 256; i += 128) {
      c.fillRect(i, 0, 6, 256)
      c.fillRect(0, i, 256, 6)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(16, 16)
  return tex
}

function makeWoodPlankTex(seed: number, tones: readonly string[], repX = 10, repY = 10) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = tones[0]
    c.fillRect(0, 0, 256, 256)
    const rows = 8
    const rh = 256 / rows
    for (let r = 0; r < rows; r++) {
      const y = r * rh
      c.fillStyle = tones[r % tones.length]
      c.fillRect(0, y + 1, 256, rh - 2)
      for (let k = 0; k < 5; k++) {
        c.fillStyle = k % 2 ? 'rgba(72, 44, 18, 0.14)' : 'rgba(255, 240, 212, 0.14)'
        c.fillRect(0, y + 3 + rng() * (rh - 6), 256, 1.3)
      }
      const joint = ((r * 83 + 41) % 192) + 24
      c.fillStyle = 'rgba(74, 48, 26, 0.30)'
      c.fillRect(joint, y, 1.8, rh)
      c.fillRect(0, y, 256, 1.3)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(repX, repY)
  return tex
}

function makeOsbWoodTex() {
  // Authentic warm OSB particle-flake wood counter for 3F Onaoshi lab. (3f_links_onaoshi_lab_2026_01.jpg)
  const rng = random(3099)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#cf9e64'
    c.fillRect(0, 0, 256, 256)
    const chips = ['#b88246', '#dcb278', '#a87038', '#e6c28c', '#c69254']
    for (let i = 0; i < 420; i++) {
      c.save()
      c.translate(rng() * 256, rng() * 256)
      c.rotate(rng() * pi)
      c.fillStyle = chips[Math.floor(rng() * chips.length)]
      c.fillRect(-14, -4, 14 + rng() * 18, 4 + rng() * 6)
      c.restore()
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 2)
  return tex
}

function makeSubwayTileTex() {
  // Authentic crisp white subway brick tile for 4F Gong cha (4f_links_gongcha_02.jpg)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#f2f0ec'
    c.fillRect(0, 0, 256, 256)
    c.strokeStyle = '#d4d0c8'
    c.lineWidth = 2
    const rh = 32
    const cw = 64
    for (let r = 0; r < 8; r++) {
      const ox = r % 2 ? cw / 2 : 0
      for (let col = -1; col < 5; col++) {
        c.strokeRect(col * cw + ox, r * rh, cw, rh)
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 2)
  return tex
}

function makeMossCarpetTex() {
  // Authentic speckled moss-green carpet & pale wood entry for 5F DAISO (5f_links_daiso_01.jpg)
  const rng = random(5018)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#89a868'
    c.fillRect(0, 0, 256, 256)
    const flecks = ['#729452', '#a8c284', '#c8d6a8', '#5e7e42', '#d6dec0']
    for (let i = 0; i < 950; i++) {
      c.fillStyle = flecks[Math.floor(rng() * flecks.length)]
      c.fillRect(rng() * 256, rng() * 256, 2 + rng() * 5, 2 + rng() * 4)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(5, 5)
  return tex
}

function getMats(): LinksMidMats {
  if (cachedMats) return cachedMats
  cachedMats = {
    linksIvoryTile: new T.MeshStandardMaterial({
      name: 'LINKS Mid Warm Ivory Retail Tile',
      map: makeWovenTileTex(3101, '#dfd5c3', ['#d2c6b0', '#eae2d2', '#c8bba4', '#e4dccb'], 'rgba(138, 126, 108, 0.22)', 18),
      roughness: 0.48,
      metalness: 0.04,
      emissive: 0x3b3429,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    yodoCoolTile: new T.MeshStandardMaterial({
      name: 'Yodobashi Mid Cool White Terrazzo Tile',
      map: makeWovenTileTex(3102, '#dde2e8', ['#ccd3dc', '#edf1f6', '#bec7d2', '#e4e9ef'], 'rgba(120, 130, 144, 0.24)', 18),
      roughness: 0.38,
      metalness: 0.06,
      emissive: 0x343a42,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    yodoCeilingGrid: new T.MeshStandardMaterial({
      name: 'Yodobashi Mid Cool Grid Ceiling',
      map: makeYodoCeilingGridTex(),
      roughness: 0.78,
      metalness: 0.08,
      emissive: 0x3e444e,
      emissiveIntensity: 0.3,
      side: T.FrontSide,
    }),
    abcmartConcrete: new T.MeshStandardMaterial({
      name: 'LINKS 4F ABC-MART Dark Concrete',
      map: makeWovenTileTex(4101, '#6c665f', ['#5e5851', '#7c756d', '#544e48', '#746e66'], 'rgba(42, 38, 35, 0.28)', 6),
      roughness: 0.44,
      metalness: 0.08,
      emissive: 0x22201d,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    daisoMossFloor: new T.MeshStandardMaterial({
      name: 'LINKS 5F DAISO Moss Entry Carpet',
      map: makeMossCarpetTex(),
      roughness: 0.82,
      metalness: 0.02,
      emissive: 0x26321c,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    mollyWoodFloor: new T.MeshStandardMaterial({
      name: 'LINKS 5F Mollyfantasy Warm Timber Plank',
      map: makeWoodPlankTex(5101, ['#b47a44', '#a66d3a', '#be844d', '#9e6634'], 8, 8),
      roughness: 0.46,
      metalness: 0.05,
      emissive: 0x322012,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    turfGreen: new T.MeshStandardMaterial({
      name: 'LINKS 4F XEBIO Athletic Turf Green',
      color: 0x2e763e,
      roughness: 0.84,
      metalness: 0.02,
      emissive: 0x102816,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    osbWood: new T.MeshStandardMaterial({
      name: 'LINKS 3F Onaoshi Lab OSB Wood',
      map: makeOsbWoodTex(),
      roughness: 0.62,
      metalness: 0.04,
      emissive: 0x302212,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    whiteSubwayTile: new T.MeshStandardMaterial({
      name: 'LINKS 4F Gong cha White Subway Tile',
      map: makeSubwayTileTex(),
      roughness: 0.34,
      metalness: 0.06,
      emissive: 0x3c3a36,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    yodoCrimson: new T.MeshStandardMaterial({
      name: 'Yodobashi Signature Crimson',
      color: 0xb51724,
      roughness: 0.38,
      metalness: 0.1,
      emissive: 0x36060a,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    guNavy: new T.MeshStandardMaterial({
      name: 'LINKS 3F GU Royal Navy',
      color: 0x0d2466,
      roughness: 0.42,
      metalness: 0.1,
      emissive: 0x061030,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    xebioBlue: new T.MeshStandardMaterial({
      name: 'LINKS 4F XEBIO Athletic Blue',
      color: 0x0047a0,
      roughness: 0.38,
      metalness: 0.12,
      emissive: 0x041a3e,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    daisoPink: new T.MeshStandardMaterial({
      name: 'LINKS 5F DAISO Signature Magenta',
      color: 0xe6007e,
      roughness: 0.36,
      metalness: 0.08,
      emissive: 0x420024,
      emissiveIntensity: 0.3,
      side: T.FrontSide,
    }),
    mollyGreen: new T.MeshStandardMaterial({
      name: 'LINKS 5F Mollyfantasy Forest Green',
      color: 0x1e7a46,
      roughness: 0.48,
      metalness: 0.06,
      emissive: 0x0a2a18,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    gongchaRed: new T.MeshStandardMaterial({
      name: 'LINKS 4F Gong cha Crimson',
      color: 0xb81d28,
      roughness: 0.38,
      metalness: 0.08,
      emissive: 0x38080c,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    softSage: new T.MeshStandardMaterial({
      name: 'LINKS Soft Botanical Sage',
      color: 0xd6dfd2,
      roughness: 0.72,
      metalness: 0.03,
      emissive: 0x30362e,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    foliageGreen: new T.MeshStandardMaterial({
      name: 'LINKS 5F Hanging Arcade Foliage',
      color: 0x326632,
      roughness: 0.84,
      metalness: 0.02,
      emissive: 0x122612,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    coolWhiteWall: new T.MeshStandardMaterial({
      name: 'Yodobashi Cool White Interior Wall',
      color: 0xedf0f4,
      roughness: 0.68,
      metalness: 0.05,
      emissive: 0x3e4248,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
  }
  return cachedMats
}

onResetArt(() => {
  for (const geo of ownedGeos) geo.dispose()
  ownedGeos.length = 0
  if (!cachedMats) return
  for (const mat of Object.values(cachedMats)) {
    if (mat.map instanceof T.CanvasTexture) {
      const surface = mat.map.source?.data ?? mat.map.image
      mat.map.dispose()
      if (surface) releaseDrawingSurface(surface)
    }
    mat.dispose()
  }
  cachedMats = null
})

// ============================================================================
// 2. Dual-Wing Floor & Ceiling Polygon Partition (Zero Gap, Exact Cutouts)
// ============================================================================

const LINKS_NORTH_WING_POLY: readonly Point[] = [
  ...LINKS_UPPER_OUTLINE.slice(28, 45),
  [87.8, -184.7],
  [121.4, -184.8],
  [157.6, -169.3],
  [192.6, -169.5],
]

const YODO_SOUTH_WING_POLY: readonly Point[] = [
  [192.6, -169.5],
  [157.6, -169.3],
  [121.4, -184.8],
  [87.8, -184.7],
  ...LINKS_UPPER_OUTLINE.slice(45),
  ...LINKS_UPPER_OUTLINE.slice(0, 28),
]

const ALL_MID_AND_5F_RAMPS: readonly LinksRampSpec[] = [
  ...LINKS_MID_RAMPS,
  ...LINKS_UPPER_RAMPS.filter((r) => r.fromY === 18),
]

function rampHolePoly(r: LinksRampSpec, padAlong = 0.55, padSide = 0.28): Point[] {
  const dx = r.x1 - r.x0
  const dz = r.z1 - r.z0
  const len = Math.hypot(dx, dz)
  const ux = dx / len
  const uz = dz / len
  const nx = -uz
  const nz = ux
  const hw = r.w + padSide
  const ax = r.x0 - ux * padAlong
  const az = r.z0 - uz * padAlong
  const bx = r.x1 + ux * padAlong
  const bz = r.z1 + uz * padAlong
  return [
    [ax - nx * hw, az - nz * hw],
    [ax + nx * hw, az + nz * hw],
    [bx + nx * hw, bz + nz * hw],
    [bx - nx * hw, bz - nz * hw],
  ]
}

const MAIN_LIFT_HOLE: readonly Point[] = [
  [LINKS_MAIN_LIFT.x - LINKS_MAIN_LIFT.width / 2 - 0.16, LINKS_MAIN_LIFT.z - LINKS_MAIN_LIFT.depth / 2 - 0.16],
  [LINKS_MAIN_LIFT.x + LINKS_MAIN_LIFT.width / 2 + 0.16, LINKS_MAIN_LIFT.z - LINKS_MAIN_LIFT.depth / 2 - 0.16],
  [LINKS_MAIN_LIFT.x + LINKS_MAIN_LIFT.width / 2 + 0.16, LINKS_MAIN_LIFT.z + LINKS_MAIN_LIFT.depth / 2 + 0.16],
  [LINKS_MAIN_LIFT.x - LINKS_MAIN_LIFT.width / 2 - 0.16, LINKS_MAIN_LIFT.z + LINKS_MAIN_LIFT.depth / 2 + 0.16],
]

const RESPIRE_LIFT_HOLE: readonly Point[] = (
  [
    [-RESPIRE_EXPRESS_LIFT.width / 2 - 0.16, -RESPIRE_EXPRESS_LIFT.depth / 2 - 0.16],
    [RESPIRE_EXPRESS_LIFT.width / 2 + 0.16, -RESPIRE_EXPRESS_LIFT.depth / 2 - 0.16],
    [RESPIRE_EXPRESS_LIFT.width / 2 + 0.16, RESPIRE_EXPRESS_LIFT.depth / 2 + 0.16],
    [-RESPIRE_EXPRESS_LIFT.width / 2 - 0.16, RESPIRE_EXPRESS_LIFT.depth / 2 + 0.16],
  ] as const
).map(([u, v]) => localPoint(RESPIRE_EXPRESS_LIFT.x, RESPIRE_EXPRESS_LIFT.z, RESPIRE_EXPRESS_LIFT.yaw, u, v))

function ensureWinding(pts: T.Vector2[], wantCW: boolean): T.Vector2[] {
  return T.ShapeUtils.isClockWise(pts) === wantCW ? pts : [...pts].reverse()
}

function makeWingShape(outer: readonly Point[], holes: readonly (readonly Point[])[]): T.Shape {
  const outerVecs = ensureWinding(
    outer.map(([x, z]) => new T.Vector2(x, -z)),
    false,
  )
  const shape = new T.Shape(outerVecs)
  for (const h of holes) {
    const holeVecs = ensureWinding(
      h.map(([x, z]) => new T.Vector2(x, -z)),
      true,
    )
    shape.holes.push(new T.Path(holeVecs))
  }
  return shape
}

function inAnyHole(x: number, z: number, holes: readonly (readonly Point[])[], pad = 0): boolean {
  for (const h of holes) {
    if (inRing(h as Point[], x, z)) return true
    if (pad > 0) {
      for (const [dx, dz] of [
        [pad, 0],
        [-pad, 0],
        [0, pad],
        [0, -pad],
      ] as const) {
        if (inRing(h as Point[], x + dx, z + dz)) return true
      }
    }
  }
  return false
}

// ============================================================================
// 3. Packed Per-Floor 2D Signage Painters (3F, 4F, 5F OscSignAtlas Sheets)
// ============================================================================

function drawLinksEscBlade(
  c: Ink,
  w: number,
  h: number,
  floorCode: string,
  jp: string,
  en: string,
  dir: 'up' | 'down',
  isYodo: boolean,
) {
  c.fillStyle = isYodo ? '#181c24' : '#24201c'
  c.fillRect(0, 0, w, h)
  c.fillStyle = isYodo ? '#b51724' : '#d2b278'
  c.fillRect(0, 0, w, Math.max(3, Math.round(h * 0.08)))
  const badgeW = Math.round(h * 0.92)
  c.fillStyle = isYodo ? '#b51724' : '#3a322a'
  c.fillRect(Math.round(h * 0.1), Math.round(h * 0.15), badgeW, Math.round(h * 0.7))
  label(c, floorCode, h * 0.1 + badgeW / 2, h * 0.52, h * 0.44, '#ffffff', 800, 'center', badgeW * 0.86)
  const tx = h * 0.22 + badgeW
  const textMaxW = w - tx - h * 0.94
  label(c, jp, tx, h * 0.38, h * 0.27, '#ffffff', 720, 'left', textMaxW)
  label(c, en, tx, h * 0.74, h * 0.17, isYodo ? '#cbd6e6' : '#dcd2c0', 560, 'left', textMaxW)
  drawArrow(
    c,
    w - h * 0.46,
    h * 0.52,
    h * 0.46,
    dir === 'up' ? 'upRight' : 'downRight',
    isYodo ? '#ffda44' : '#f2d68a',
  )
}

function drawSeamConnectorBanner(c: Ink, w: number, h: number, toLinks: boolean, floorCode: string) {
  c.fillStyle = toLinks ? '#24201c' : '#161a22'
  c.fillRect(0, 0, w, h)
  c.fillStyle = toLinks ? '#d8ba80' : '#b51724'
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.1)))
  c.fillRect(0, h - Math.max(4, Math.round(h * 0.08)), w, Math.max(4, Math.round(h * 0.08)))
  if (toLinks) {
    label(c, `LINKS UMEDA  ${floorCode}`, w * 0.46, h * 0.4, h * 0.34, '#ffffff', 820, 'center', w * 0.76)
    label(c, 'ファッション・ライフスタイル 連絡通路', w * 0.46, h * 0.74, h * 0.2, '#e2cfa4', 600, 'center', w * 0.76)
    drawArrow(c, w * 0.89, h * 0.52, h * 0.48, 'up', '#f2d68a')
  } else {
    label(c, `ヨドバシカメラ  ${floorCode}`, w * 0.46, h * 0.4, h * 0.34, '#ffffff', 820, 'center', w * 0.76)
    label(c, 'YODOBASHI MULTIMEDIA UMEDA', w * 0.46, h * 0.74, h * 0.19, '#ffd2d6', 620, 'center', w * 0.76)
    drawArrow(c, w * 0.89, h * 0.52, h * 0.48, 'up', '#ffda44')
  }
}

function drawLinksFloorGuide(
  c: Ink,
  w: number,
  h: number,
  floorCode: string,
  jpTitle: string,
  enTitle: string,
  items: readonly string[],
) {
  c.fillStyle = '#f5f2eb'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#201e1c'
  c.fillRect(0, 0, w, h * 0.2)
  c.fillStyle = '#b51724'
  c.fillRect(0, h * 0.2, w, Math.max(4, Math.round(h * 0.018)))
  label(c, 'LINKS UMEDA · YODOBASHI', w * 0.5, h * 0.072, h * 0.04, '#e6d0a2', 720, 'center', w * 0.9)
  label(c, `${floorCode}  FLOOR GUIDE`, w * 0.5, h * 0.148, h * 0.068, '#ffffff', 820, 'center', w * 0.88)
  label(c, jpTitle, w * 0.5, h * 0.272, h * 0.05, '#1e2024', 760, 'center', w * 0.9)
  label(c, enTitle, w * 0.5, h * 0.326, h * 0.033, '#5c626a', 600, 'center', w * 0.9)
  const startY = h * 0.38
  const step = (h * 0.56) / Math.max(1, items.length)
  for (let i = 0; i < items.length; i++) {
    const ry = startY + i * step
    c.fillStyle = i < 3 ? '#ede6d8' : '#e0e7f0'
    c.fillRect(w * 0.05, ry, w * 0.9, step * 0.8)
    label(c, items[i], w * 0.5, ry + step * 0.42, step * 0.4, '#1e2228', 660, 'center', w * 0.84)
  }
}

function drawTvDemoScreen(c: Ink, w: number, h: number, variant: 0 | 1 | 2) {
  const palettes: readonly [string, string, string, string][] = [
    ['#071738', '#1488cc', '#4be2ff', '4K OLED · HDR10+'],
    ['#360b22', '#d9483b', '#ffcf5c', 'MINI-LED · 144Hz'],
    ['#0d2a20', '#2b9c64', '#b8f09c', 'CINEMA SOUND · DOLBY'],
  ]
  const [c0, c1, c2, tag] = palettes[variant]
  const g = c.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, c0)
  g.addColorStop(0.55, c1)
  g.addColorStop(1, c2)
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  // Flowing abstract mountain / aurora ribbons
  c.fillStyle = 'rgba(255,255,255,0.18)'
  c.beginPath()
  c.moveTo(0, h * 0.65)
  c.bezierCurveTo(w * 0.3, h * 0.25, w * 0.65, h * 0.85, w, h * 0.38)
  c.lineTo(w, h)
  c.lineTo(0, h)
  c.fill()
  c.fillStyle = 'rgba(8, 12, 18, 0.55)'
  c.fillRect(0, h * 0.78, w, h * 0.22)
  label(c, tag, w * 0.5, h * 0.89, h * 0.11, '#ffffff', 760, 'center', w * 0.9)
}

function drawGongchaMenuBoard(c: Ink, w: number, h: number) {
  // Authentic dark-charcoal backlit Gong cha menu board (4f_links_gongcha_02.jpg)
  c.fillStyle = '#1b1918'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#b81d28'
  c.fillRect(0, 0, w, h * 0.18)
  label(c, 'Gong cha  MENU  貢茶', w * 0.5, h * 0.095, h * 0.1, '#ffffff', 780, 'center', w * 0.88)
  const cols = [
    ['ORIGINAL TEA', 'Jasmine Green', 'Oolong Tea', 'Black Tea', 'Alishan Oolong'],
    ['MILK TEA', 'Black Milk Tea', 'Brown Sugar Pearl', 'Taro Milk Tea', 'Matcha Milk'],
    ['TOPPINGS', 'Pearl (Tapioca)', 'Milk Foam', 'Aloe · Nata', 'Ice / Sugar 0-100%'],
  ]
  for (let i = 0; i < 3; i++) {
    const cx = w * (0.17 + i * 0.33)
    label(c, cols[i][0], cx, h * 0.29, h * 0.075, '#f0c470', 760, 'center', w * 0.28)
    for (let j = 1; j < cols[i].length; j++) {
      label(c, cols[i][j], cx, h * (0.43 + (j - 1) * 0.14), h * 0.064, '#ece8e0', 540, 'center', w * 0.28)
    }
  }
}

function drawSneakerPoster(c: Ink, w: number, h: number, variant: 0 | 1) {
  // Authentic ABC-MART GRAND STAGE framed graphic posters (4f_links_abcmart_sneaker_wall_03.jpg)
  c.fillStyle = variant === 0 ? '#f4f2ec' : '#181a1f'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = variant === 0 ? '#181a1f' : '#98d840'
  c.lineWidth = Math.max(4, Math.round(h * 0.03))
  c.strokeRect(4, 4, w - 8, h - 8)
  if (variant === 0) {
    c.fillStyle = '#d42228'
    c.fillRect(w * 0.08, h * 0.12, w * 0.36, h * 0.76)
    label(c, 'GRAND', w * 0.72, h * 0.36, h * 0.22, '#16181c', 860, 'center', w * 0.44)
    label(c, 'STAGE', w * 0.72, h * 0.6, h * 0.22, '#d42228', 860, 'center', w * 0.44)
    label(c, 'CLASSICS · LIMITED', w * 0.72, h * 0.8, h * 0.09, '#565a62', 640, 'center', w * 0.44)
  } else {
    c.fillStyle = '#98d840'
    c.fillRect(w * 0.08, h * 0.72, w * 0.84, h * 0.12)
    label(c, 'NEXT ALL STARS', w * 0.5, h * 0.34, h * 0.2, '#ffffff', 860, 'center', w * 0.84)
    label(c, 'ABC-MART GRAND STAGE OSAKA', w * 0.5, h * 0.56, h * 0.1, '#cfd4dc', 620, 'center', w * 0.84)
  }
}

function drawDaisoBanner(c: Ink, w: number, h: number, sub: string) {
  // Authentic vivid magenta-pink DAISO triple-chevron header (5f_links_daiso_01.jpg)
  c.fillStyle = '#e6007e'
  c.fillRect(0, 0, w, h)
  // Subtle white triple chevron emblem on right side
  const cx = w * 0.88
  c.strokeStyle = '#ffffff'
  c.lineWidth = Math.max(4, h * 0.07)
  for (const dy of [-0.18, 0, 0.18]) {
    c.beginPath()
    c.moveTo(cx - h * 0.24, h * (0.56 + dy))
    c.lineTo(cx, h * (0.38 + dy))
    c.lineTo(cx + h * 0.24, h * (0.56 + dy))
    c.stroke()
  }
  label(c, 'DAISO', w * 0.38, h * 0.44, h * 0.48, '#ffffff', 900, 'center', w * 0.64)
  label(c, sub, w * 0.38, h * 0.8, h * 0.18, '#ffe4f2', 640, 'center', w * 0.68)
}

function drawArcadeScreen(c: Ink, w: number, h: number, variant: 0 | 1) {
  const g = c.createLinearGradient(0, 0, w, h)
  if (variant === 0) {
    g.addColorStop(0, '#180a44')
    g.addColorStop(0.5, '#d61c8c')
    g.addColorStop(1, '#32d4ff')
  } else {
    g.addColorStop(0, '#0a2444')
    g.addColorStop(0.5, '#ff7a18')
    g.addColorStop(1, '#ffe440')
  }
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  // Rhythm ring / glowing HUD target circles
  c.strokeStyle = 'rgba(255,255,255,0.85)'
  c.lineWidth = Math.max(3, Math.round(h * 0.035))
  c.beginPath()
  c.arc(w * 0.5, h * 0.46, Math.min(w, h) * 0.26, 0, pi * 2)
  c.stroke()
  label(c, variant === 0 ? 'RHYTHM STAGE' : 'PLAY! 100 YEN', w * 0.5, h * 0.84, h * 0.14, '#ffffff', 820, 'center', w * 0.86)
}

// ============================================================================
// 4. Dual-Wing Floor Finishes, Specialty Zone Inlays, Ceilings & Lighting
// ============================================================================

function buildDualWingFloorsAndCeilings(
  mainGroup: T.Group,
  main: Batch,
  detail: Batch,
  y: LinksMidFloorY,
) {
  const pbr = oscRetailPbr()
  const lm = getMats()
  const { ceilY } = LINKS_MID_CEIL_BY_Y[y]

  // --- A. Dual-Wing Floor Finishes at y + 0.008 (Cut cleanly around ALL escalators & lifts!) ---
  const floorRamps = ALL_MID_AND_5F_RAMPS.filter((r) => r.fromY === y || r.toY === y)
  const northFloorHoles: Point[][] = [
    RESPIRE_LIFT_HOLE as Point[],
    ...floorRamps.filter((r) => r.id.includes('north')).map((r) => rampHolePoly(r, 0.55, 0.28)),
  ]
  const southFloorHoles: Point[][] = [
    MAIN_LIFT_HOLE as Point[],
    ...floorRamps.filter((r) => !r.id.includes('north')).map((r) => rampHolePoly(r, 0.55, 0.28)),
  ]

  const addFlatSlab = (name: string, shape: T.Shape, wy: number, mat: T.Material, depth: number, uvScale = 0.045) => {
    const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
    ownedGeos.push(geo)
    geo.rotateX(-halfPi)
    // World-scale UV mapping so repeated floor/ceiling tiles look uniform and crisp at 4K!
    const pos = geo.attributes.position
    const uv = geo.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) * uvScale, pos.getZ(i) * uvScale)
    }
    uv.needsUpdate = true
    const mesh = new T.Mesh(geo, mat)
    mesh.name = name
    mesh.position.y = wy
    mesh.receiveShadow = true
    mesh.userData.drawDistance = 125
    mainGroup.add(mesh)
  }

  addFlatSlab(`LINKS ${y} North Floor`, makeWingShape(LINKS_NORTH_WING_POLY, northFloorHoles), y + 0.002, lm.linksIvoryTile, 0.007)
  addFlatSlab(`Yodobashi ${y} South Floor`, makeWingShape(YODO_SOUTH_WING_POLY, southFloorHoles), y + 0.002, lm.yodoCoolTile, 0.007)

  // --- B. Specialty Flagship Floor Inlays (strictly clear of all shafts/holes, y + 0.015 top!) ---
  const placeHoshiInlay = (u0: number, u1: number, v0: number, v1: number, mat: T.Material, tint = 0xffffff) => {
    const [cx, cz] = hoshiPoint((u0 + u1) / 2, (v0 + v1) / 2)
    main.block(cx, y + 0.013, cz, u1 - u0, 0.006, v1 - v0, tint, mat, hoshi.yaw)
  }
  if (y === 15) {
    // 4F SUPER SPORTS XEBIO athletic turf-green inlay + ABC-MART dark concrete east flagship floor
    placeHoshiInlay(-13.8, 5.4, -0.4, 7.6, lm.turfGreen, 0xffffff)
    placeHoshiInlay(34.0, 54.0, -13.2, 6.4, lm.abcmartConcrete, 0xffffff)
    // 4F Gong cha warm oak cafe deck under seating lounge
    placeHoshiInlay(-25.4, -15.4, -0.4, 7.4, pbr.warmOak, 0xf6eedf)
  } else if (y === 18) {
    // 5F DAISO west moss-green carpet + pale-oak entry deck (5f_links_daiso_01.jpg)
    placeHoshiInlay(-53.8, -34.8, -8.8, 7.4, lm.daisoMossFloor, 0xffffff)
    placeHoshiInlay(-46.5, -43.4, -7.8, 6.8, pbr.warmOak, 0xf4e8d2)
    // 5F Mollyfantasy warm timber plank arcade floor (5f_links_mollyfantasy_02.jpg)
    placeHoshiInlay(34.0, 54.0, -13.2, 6.4, lm.mollyWoodFloor, 0xffffff)
  }

  // --- C. Dual-Wing Matte Ceilings at ceilY (Cut strictly for ALL outgoing escalators & BOTH lifts!) ---
  const outRamps = ALL_MID_AND_5F_RAMPS.filter((r) => r.fromY === y)
  const northCeilHoles: Point[][] = [
    RESPIRE_LIFT_HOLE as Point[],
    ...outRamps.filter((r) => r.id.includes('north')).map((r) => rampHolePoly(r, 0.55, 0.28)),
  ]
  const southCeilHoles: Point[][] = [
    MAIN_LIFT_HOLE as Point[],
    ...outRamps.filter((r) => !r.id.includes('north')).map((r) => rampHolePoly(r, 0.55, 0.28)),
  ]
  const plaster = archPlasterMat()
  const jr = jrPbr()
  addFlatSlab(`LINKS ${y} North Ceiling`, makeWingShape(LINKS_NORTH_WING_POLY, northCeilHoles), ceilY, plaster, 0.1, 1 / 2.4)
  addFlatSlab(`Yodobashi ${y} South Ceiling`, makeWingShape(YODO_SOUTH_WING_POLY, southCeilHoles), ceilY, lm.yodoCeilingGrid, 0.1)

  // --- D. North LINKS Warm Architectural Lighting (Stepped plaster coves + recessed black lighting tracks) ---
  const allNorthSkip = [
    ...northFloorHoles,
    ...ALL_MID_AND_5F_RAMPS.filter((r) => r.id.includes('north') && (r.fromY === y || r.toY === y)).map((r) =>
      rampHolePoly(r, 0.9, 0.55),
    ),
  ]
  // Stepped matte-plaster coffer baffles & warm perimeter cove ribbons along North Mall Boulevard (v = -6.0 & v = -1.6)
  for (const vLine of [-6.0, -1.6]) {
    for (let u = -42; u <= 42; u += 12) {
      const [x, z] = hoshiPoint(u, vLine)
      if (!inRing(LINKS_NORTH_WING_POLY as Point[], x, z) || inAnyHole(x, z, allNorthSkip, 1.4)) continue
      // Stepped matte plaster soffit baffle + slim 0.042 m warm indirect LED cove strip strictly below ceilY
      main.block(x, ceilY - 0.042, z, 9.6, 0.068, 0.22, 0xf5f1e8, plaster, hoshi.yaw)
      detail.block(x, ceilY - 0.092, z, 9.2, 0.022, 0.042, 0xffeacc, glow, hoshi.yaw)
    }
  }
  // Recessed matte-black linear lighting track channels running down North Mall centerline (v = -3.8)
  for (let u = -42; u <= 42; u += 12) {
    const [tx, tz] = hoshiPoint(u, -3.8)
    if (!inRing(LINKS_NORTH_WING_POLY as Point[], tx, tz) || inAnyHole(tx, tz, allNorthSkip, 1.4)) continue
    main.block(tx, ceilY - 0.028, tz, 9.2, 0.036, 0.09, 0xffffff, pbr.darkCharcoalFrame, hoshi.yaw)
    for (const du of [-3.2, 0, 3.2]) {
      const [sx, sz] = hoshiPoint(u + du, -3.8)
      if (!inRing(LINKS_NORTH_WING_POLY as Point[], sx, sz) || inAnyHole(sx, sz, allNorthSkip, 1.1)) continue
      detail.block(sx, ceilY - 0.072, sz, 0.12, 0.044, 0.12, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      detail.block(sx, ceilY - 0.104, sz, 0.085, 0.016, 0.085, 0xfff2d6, glow, 0, 0, 0, discGeo)
    }
  }
  // Warm recessed downlight grid across North LINKS wing
  for (let u = -48; u <= 50; u += 7.0) {
    for (let v = -12; v <= 24; v += 6.0) {
      const [x, z] = hoshiPoint(u, v)
      if (!inRing(LINKS_NORTH_WING_POLY as Point[], x, z) || inAnyHole(x, z, allNorthSkip, 1.1)) continue
      detail.block(x, ceilY - 0.028, z, 0.18, 0.036, 0.18, 0xffffff, pbr.brushedAluminum, 0, 0, 0, cylGeo)
      detail.block(x, ceilY - 0.056, z, 0.13, 0.02, 0.13, 0xfff2d6, glow, 0, 0, 0, discGeo)
    }
  }

  // 4F ABC-MART industrial black ceiling grid over East wing (4f_links_abcmart_01.jpg)
  if (y === 15) {
    for (let u = 35; u <= 52; u += 4.2) {
      const [x, z] = hoshiPoint(u, -3.5)
      if (inAnyHole(x, z, allNorthSkip, 0.8)) continue
      main.block(x, ceilY - 0.08, z, 0.1, 0.12, 16.5, 0xffffff, pbr.darkCharcoalFrame, hoshi.yaw)
    }
  }

  // 5F DAISO pale-oak timber slat entry canopy (5f_links_daiso_01.jpg) + Mollyfantasy hanging foliage beams (5f_links_mollyfantasy_02.jpg)
  if (y === 18) {
    for (let v = -7.5; v <= 6.5; v += 1.4) {
      const [x, z] = hoshiPoint(-45.0, v)
      if (inAnyHole(x, z, allNorthSkip, 0.6)) continue
      main.block(x, ceilY - 0.22, z, 4.2, 0.14, 0.12, 0xffffff, jr.architecturalWood, hoshi.yaw)
    }
    // Lush dark-green hanging foliage ceiling beams over East Mollyfantasy arcade (strictly >= y + 3.05 m headroom!)
    const rng = random(5518)
    for (const vBeam of [-5.8, -1.6, 2.6]) {
      const [bx, bz] = hoshiPoint(44.2, vBeam)
      main.block(bx, ceilY - 0.14, bz, 16.0, 0.12, 0.18, 0xffffff, pbr.darkCharcoalFrame, hoshi.yaw)
      for (let u = 36.8; u <= 51.6; u += 1.65) {
        const [fx, fz] = hoshiPoint(u, vBeam + (rng() - 0.5) * 0.28)
        if (inAnyHole(fx, fz, allNorthSkip, 0.7)) continue
        const s = 0.56 + rng() * 0.24
        detail.block(fx, ceilY - 0.34, fz, s, 0.34, s, rng() > 0.5 ? 0x2e6430 : 0x427c3c, lm.foliageGreen, rng() * 3, 0, 0, orbGeo)
      }
    }
  }

  // --- E. South Yodobashi Cool-White Linear LED Tubes (3f_5f_links_yodobashi_border_01.jpg) ---
  const allSouthSkip = [
    ...southFloorHoles,
    ...ALL_MID_AND_5F_RAMPS.filter((r) => !r.id.includes('north') && (r.fromY === y || r.toY === y)).map((r) =>
      rampHolePoly(r, 0.9, 0.55),
    ),
  ]
  for (let x = 82; x <= 200; x += 6.2) {
    for (let z = -178; z <= -126; z += 7.2) {
      if (!inRing(YODO_SOUTH_WING_POLY as Point[], x, z) || inAnyHole(x, z, allSouthSkip, 1.4)) continue
      // Cool matte silver luminaire spine + slim 0.052 m cool-white LED bar strictly below ceilY
      main.block(x, ceilY - 0.036, z, 0.16, 0.04, 4.6, 0xffffff, pbr.brushedAluminum)
      detail.block(x, ceilY - 0.068, z, 0.052, 0.022, 4.4, 0xf0f6ff, glow)
    }
  }
}

// ============================================================================
// 5. Perimeter Interior Walls (Inset at LINKS_UPPER_OUTLINE, Leaving linksTower Untouched)
// ============================================================================

function buildPerimeterWalls(main: Batch, y: LinksMidFloorY) {
  const pbr = oscRetailPbr()
  const lm = getMats()
  const { ceilY } = LINKS_MID_CEIL_BY_Y[y]
  const totalH = ceilY - y - 0.02
  const baseH = 0.14
  const topH = 0.14
  const midH = Math.max(1.2, totalH - baseH - topH - 0.044)

  wallRuns([...LINKS_UPPER_OUTLINE], (x, z, yaw, len, idx) => {
    const segLen = Math.max(0.2, len - 0.12)
    // wallRuns +v points STRICTLY outward; offset +0.10 m seals edge while staying >= 1.33 m inside linksTower cladding
    const [wx, wz] = localPoint(x, z, yaw, 0, 0.1)
    const isNorthWing = idx >= 28 && idx <= 43
    const wallMat = isNorthWing ? pbr.champagneLimestone : lm.coolWhiteWall
    const baseMat = isNorthWing ? pbr.walnut : pbr.darkCharcoalFrame
    const crownMat = isNorthWing ? pbr.brushedBronze : lm.yodoCrimson
    main.block(wx, y + baseH / 2, wz, segLen, baseH, 0.14, 0xffffff, baseMat, yaw)
    main.block(wx, y + baseH + 0.022 + midH / 2, wz, segLen, midH, 0.14, isNorthWing ? 0xf2ece0 : 0xffffff, wallMat, yaw)
    main.block(wx, y + baseH + 0.044 + midH + topH / 2, wz, segLen, topH, 0.14, 0xffffff, crownMat, yaw)
  })
}

// ============================================================================
// 6. LINKS_SEAM_POLYLINE Architectural Transition Beams & Connector Signs
// ============================================================================

function buildSeamTransitionBeams(main: Batch, detail: Batch, atlas: OscSignAtlas, y: LinksMidFloorY) {
  const pbr = oscRetailPbr()
  const { ceilY } = LINKS_MID_CEIL_BY_Y[y]
  const beamH = 0.16
  const beamY = ceilY - beamH / 2 - 0.02
  const lowHeadroom = ceilY - y < 2.9
  const signY = lowHeadroom ? y + 2.36 : y + 2.96

  for (let i = 0; i < LINKS_SEAM_POLYLINE.length - 1; i++) {
    const [rawAx, az] = LINKS_SEAM_POLYLINE[i]
    const ax = i === 0 ? Math.max(87.95, rawAx) : rawAx
    const [bx, bz] = LINKS_SEAM_POLYLINE[i + 1]
    const dx = bx - ax
    const dz = bz - az
    const len = Math.hypot(dx, dz)
    const cx = (ax + bx) / 2
    const cz = (az + bz) / 2
    // local +u along segment from A to B; local +v points roughly South (+Z) into Yodobashi!
    const yaw = Math.atan2(-dz, dx)

    // Matte dark-charcoal transition fascia beam along ceiling seam
    main.block(cx, beamY, cz, len - 0.16, beamH, 0.24, 0xffffff, pbr.darkCharcoalFrame, yaw)
    // Slim warm cove strip on North (LINKS) face & cool LED strip on South (Yodobashi) face (disjoint!)
    const [nx, nz] = localPoint(cx, cz, yaw, 0, -0.15)
    const [sx, sz] = localPoint(cx, cz, yaw, 0, 0.15)
    detail.block(nx, beamY - 0.04, nz, len - 0.36, 0.024, 0.04, 0xffeacc, glow, yaw)
    detail.block(sx, beamY - 0.04, sz, len - 0.36, 0.024, 0.04, 0xeef6ff, glow, yaw)
    // Brushed aluminum floor threshold inlay right along the seam (y + 0.015, strictly above y + 0.009 slabs!)
    main.block(cx, y + 0.014, cz, len - 0.12, 0.006, 0.18, 0xffffff, pbr.brushedAluminum, yaw)
  }

  // Overhead double-sided connector blades at West-Central & East-Central open passages
  const connectorSpots: readonly { readonly x: number; readonly z: number; readonly yaw: number }[] = [
    { x: 136.8, z: -178.2, yaw: 0.4 },
    { x: 171.8, z: -169.4, yaw: 0 },
  ]
  const bw = lowHeadroom ? 2.6 : 3.0
  const bh = lowHeadroom ? 0.36 : 0.44
  for (const spot of connectorSpots) {
    main.block(spot.x, signY, spot.z, bw + 0.08, bh + 0.06, 0.1, 0xffffff, pbr.darkCharcoalFrame, spot.yaw)
    const rodH = Math.max(0.06, ceilY - (signY + bh / 2 + 0.03))
    for (const s of [-0.95, 0.95]) {
      const [rx, rz] = localPoint(spot.x, spot.z, spot.yaw, s, 0)
      main.block(rx, signY + bh / 2 + 0.03 + rodH / 2, rz, 0.026, rodH, 0.026, 0xffffff, pbr.brushedAluminum)
    }
    const [southX, southZ] = localPoint(spot.x, spot.z, spot.yaw, 0, 0.072)
    const [northX, northZ] = localPoint(spot.x, spot.z, spot.yaw, 0, -0.072)
    // South face (visible from Yodobashi looking North) points to LINKS UMEDA
    atlas.stamp(`seam-to-links-${y}`, southX, signY, southZ, spot.yaw)
    // North face (visible from LINKS looking South) points to Yodobashi Camera
    atlas.stamp(`seam-to-yodo-${y}`, northX, signY, northZ, spot.yaw + pi)
  }
}

// ============================================================================
// 7. Structural Piers (All 22 LINKS_UPPER_PIERS: Yodobashi South vs LINKS North)
// ============================================================================

function buildFloorPiers(main: Batch, detail: Batch, y: LinksMidFloorY) {
  const pbr = oscRetailPbr()
  const lm = getMats()
  const { ceilY } = LINKS_MID_CEIL_BY_Y[y]
  const h = ceilY - y - 0.02
  const baseH = 0.2
  const capH = 0.14
  const shaftH = Math.max(1.2, h - baseH - capH - 0.044)

  for (const [idx, [px, pz]] of linksMidPiersByY[y].entries()) {
    const isNorth = idx >= 13
    if (isNorth) {
      // North LINKS piers: chamfered/cylindrical warm champagne limestone + brushed bronze base/cap + warm crown halo
      main.block(px, y + baseH / 2, pz, 0.94, baseH, 0.94, 0xffffff, pbr.brushedBronze, hoshi.yaw, 0, 0, cylGeo)
      main.block(px, y + baseH + 0.022 + shaftH / 2, pz, 0.88, shaftH, 0.88, 0xf2ece0, pbr.champagneLimestone, hoshi.yaw, 0, 0, cylGeo)
      main.block(px, y + baseH + 0.044 + shaftH + capH / 2, pz, 0.94, capH, 0.94, 0xffffff, pbr.brushedBronze, hoshi.yaw, 0, 0, cylGeo)
      detail.block(px, y + h - 0.18, pz, 0.91, 0.022, 0.91, 0xffecc8, steel, hoshi.yaw, 0, 0, cylGeo)
    } else {
      // South Yodobashi piers: crisp square white column + aluminum plinth + iconic Yodobashi crimson band
      main.block(px, y + baseH / 2, pz, 0.94, baseH, 0.94, 0xffffff, pbr.brushedAluminum)
      main.block(px, y + baseH + 0.022 + shaftH / 2, pz, 0.9, shaftH, 0.9, 0xffffff, lm.coolWhiteWall)
      main.block(px, y + baseH + 0.044 + shaftH + capH / 2, pz, 0.94, capH, 0.94, 0xffffff, lm.yodoCrimson)
      // Crimson accent waist collar strictly proud of shaft (0.94 > 0.90 -> 0.02 m proud, zero coplanar!)
      main.block(px, y + 1.56, pz, 0.94, 0.12, 0.94, 0xffffff, lm.yodoCrimson)
    }
    contact(main, px, y + 0.015, pz, 2.3, 2.3)
  }
}

// ============================================================================
// 8. Escalator Well Architecture + Iconic LINKS Angled Recessed Linear LED Ribs
//    (Per 3f_8f_links_escalator_4lane.jpg & 5f_links_daiso_01.jpg)
// ============================================================================

const FLOOR_LABEL_BY_Y: Readonly<Record<number, { readonly code: string; readonly jp: string; readonly en: string }>> = {
  6: { code: '2F', jp: 'UNIQLO・カメラ・連絡橋', en: 'UNIQLO · Cameras · Bridges' },
  12: { code: '3F', jp: 'GU・JINS・TV・オーディオ', en: 'GU · JINS · TV · Audio' },
  15: { code: '4F', jp: 'XEBIO・ABCマート・生活家電', en: 'XEBIO · ABC-MART · Appliances' },
  18: { code: '5F', jp: 'DAISO・モーリー・おもちゃ・ゲーム', en: 'DAISO · Mollyfantasy · Toys · Games' },
  22: { code: '6F', jp: '石井スポーツ・アートスポーツ', en: 'ISHII SPORTS · ART SPORTS' },
}

function buildEscalatorArchitecture(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  y: LinksMidFloorY,
) {
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const { ceilY } = LINKS_MID_CEIL_BY_Y[y]
  const lowHeadroom = ceilY - y < 2.9

  const placeOnRamp = (
    target: Batch,
    ramp: Ramp,
    u: number,
    wy: number,
    v: number,
    wV: number,
    hY: number,
    dU: number,
    col: number,
    mat: T.Material,
    pitch = 0,
  ) => {
    const angle = Math.atan2(ramp.dx, ramp.dz)
    const pt = rampPoint(ramp, u, v)
    target.block(pt.x, wy, pt.z, wV, hY, dU, col, mat, angle, pitch)
  }

  const allRamps: readonly (Ramp & { readonly specId: string })[] = [
    ...linksMidRamps.map((r, idx) => ({ ...r, specId: LINKS_MID_RAMPS[idx].id })),
    ...links5fOutgoingRamps.map((r, idx) => ({
      ...r,
      specId: LINKS_UPPER_RAMPS.filter((x) => x.fromY === 18)[idx].id,
    })),
  ]

  const bladeW = lowHeadroom ? 2.2 : 2.48
  const bladeH = lowHeadroom ? 0.34 : 0.42
  const signY = lowHeadroom ? y + 2.36 : y + Math.min(3.02, ceilY - y - 0.44)

  // A. Outgoing escalators departing UP from floor y
  for (const r of allRamps) {
    if (r.from.y !== y) continue
    const isNorth = r.specId.includes('north')
    const angle = Math.atan2(r.dx, r.dz)
    const yLo = ceilY - 0.02
    const yHi = r.to.y - 0.015
    const cheekMat = isNorth ? plaster : pbr.brushedAluminum
    const ledCol = isNorth ? 0xfff3d8 : 0xf0f6ff

    // 1. Disjoint interlayer well collar framing ceiling hole [ceilY - 0.02 .. upperFloor - 0.015] (0 corner overlap)
    addWellCollar(main, {
      x0: -(r.length / 2 + 0.55),
      x1: r.length / 2 + 0.55,
      z0: -(r.w + 0.28),
      z1: r.w + 0.28,
      yLo,
      yHi,
      thickness: 0.1,
      outset: 0.022,
      wallColor: isNorth ? 0xf2ede4 : 0xffffff,
      trimColor: isNorth ? 0x5c4f42 : 0x45494e,
      wallMaterial: cheekMat,
      trimMaterial: pbr.darkCharcoalFrame,
      origin: {
        x: (r.from.x + r.to.x) / 2,
        z: (r.from.z + r.to.z) / 2,
        yaw: Math.atan2(-r.dz, r.dx),
      },
    })
    for (const s of [-1, 1]) {
      // Horizontal recessed soffit edge cove strip strictly below ceilY
      placeOnRamp(detail, r, r.length / 2, yLo - 0.032, s * (r.w + 0.35), 0.042, 0.024, r.length + 0.5, ledCol, glow)
    }

    // 2. Iconic LINKS Angled Recessed Linear LED Ribs along the escalator well inner cheeks!
    //    Positioned strictly inside the ceiling well throat (|v| <= r.w + 0.26, clear of ramp r.w)
    //    and strictly >= floorY + 2.39 m (3F/4F) / >= floorY + 2.89 m (5F) so headroom stays clear!
    const rise = r.to.y - r.from.y
    const slopePitch = -Math.atan2(rise, r.length)
    const ribLen = lowHeadroom ? 1.08 : 2.2
    const cheekH = lowHeadroom ? 0.16 : 0.22
    const halfVert =
      (ribLen / 2) * Math.abs(Math.sin(slopePitch)) + (cheekH / 2) * Math.abs(Math.cos(slopePitch))
    const ribU = r.length * 0.56
    const ribBaseY = r.to.y - 0.05 - halfVert
    const ledDy = lowHeadroom ? 0.042 : 0.062
    for (const s of [-1, 1]) {
      // Matte angled architectural cheek rib backing (0.02 m clear of collar inner face r.w + 0.28)
      placeOnRamp(
        main,
        r,
        ribU,
        ribBaseY,
        s * (r.w + 0.235),
        0.05,
        cheekH,
        ribLen,
        isNorth ? 0xf2ede4 : 0xffffff,
        cheekMat,
        slopePitch,
      )
      // Dual parallel angled recessed linear LED light ribs facing riders (>= 0.023 m proud of backing)
      for (const dy of [-ledDy, ledDy]) {
        placeOnRamp(
          detail,
          r,
          ribU,
          ribBaseY + dy,
          s * (r.w + 0.175),
          0.024,
          0.032,
          ribLen - 0.14,
          ledCol,
          glow,
          slopePitch,
        )
      }
    }

    // 3. Boarding apron inlay & yellow safety comb strip
    placeOnRamp(main, r, -1.55, y + 0.014, 0, r.w * 2.04, 0.008, 1.3, 0xffffff, isNorth ? pbr.warmOak : pbr.brushedAluminum)
    placeOnRamp(main, r, -0.84, y + 0.018, 0, r.w * 1.88, 0.008, 0.2, 0xe8b92e, steel)

    // 4. Hanging floor blade pointing UP
    const p = rampPoint(r, -1.16, 0)
    main.block(p.x, signY, p.z, bladeW + 0.08, bladeH + 0.06, 0.1, 0xffffff, pbr.darkCharcoalFrame, angle)
    const rodH = Math.max(0.06, ceilY - (signY + bladeH / 2 + 0.03))
    for (const s of [-0.78, 0.78]) {
      const rp = rampPoint(r, -1.16, s)
      main.block(rp.x, signY + bladeH / 2 + 0.03 + rodH / 2, rp.z, 0.026, rodH, 0.026, 0xffffff, pbr.brushedAluminum)
    }
    const frontP = rampPoint(r, -1.16 - 0.072, 0)
    const backP = rampPoint(r, -1.16 + 0.072, 0)
    atlas.stamp(`esc-${r.specId}-up`, frontP.x, signY, frontP.z, angle + pi)
    atlas.stamp(`esc-${r.specId}-up`, backP.x, signY, backP.z, angle)
  }

  // B. Incoming escalators arriving AT floor y
  for (const r of allRamps) {
    if (r.to.y !== y) continue
    const isNorth = r.specId.includes('north')
    const angle = Math.atan2(r.dx, r.dz)
    placeOnRamp(main, r, r.length + 1.55, y + 0.014, 0, r.w * 2.04, 0.008, 1.3, 0xffffff, isNorth ? pbr.warmOak : pbr.brushedAluminum)
    placeOnRamp(main, r, r.length + 0.84, y + 0.018, 0, r.w * 1.88, 0.008, 0.2, 0xe8b92e, steel)

    const p = rampPoint(r, r.length + 1.16, 0)
    main.block(p.x, signY, p.z, bladeW + 0.08, bladeH + 0.06, 0.1, 0xffffff, pbr.darkCharcoalFrame, angle)
    const rodH = Math.max(0.06, ceilY - (signY + bladeH / 2 + 0.03))
    for (const s of [-0.78, 0.78]) {
      const rp = rampPoint(r, r.length + 1.16, s)
      main.block(rp.x, signY + bladeH / 2 + 0.03 + rodH / 2, rp.z, 0.026, rodH, 0.026, 0xffffff, pbr.brushedAluminum)
    }
    const frontP = rampPoint(r, r.length + 1.16 + 0.072, 0)
    const backP = rampPoint(r, r.length + 1.16 - 0.072, 0)
    atlas.stamp(`esc-${r.specId}-down`, frontP.x, signY, frontP.z, angle)
    atlas.stamp(`esc-${r.specId}-down`, backP.x, signY, backP.z, angle + pi)
  }
}

// ============================================================================
// 9. Frame Helper & Rich Theme-Specific Retail Shop / Department Builder
// ============================================================================

function frameToWorld(frame: LinksFrame, a: number, b: number): Point {
  return frame === 'hoshi' ? hoshiPoint(a, b) : [a, b]
}

function frameYaw(frame: LinksFrame, localYaw = 0): number {
  return (frame === 'hoshi' ? hoshi.yaw : 0) + localYaw
}

function faceLocalRot(dir: LinksFaceDir): number {
  if (dir === 'south') return 0
  if (dir === 'north') return pi
  if (dir === 'east') return halfPi
  return -halfPi
}

function placeLocal(
  batch: Batch,
  frame: LinksFrame,
  a: number,
  wy: number,
  b: number,
  w: number,
  h: number,
  d: number,
  col: number,
  mat: T.Material,
  localYaw = 0,
  geo?: T.BufferGeometry,
) {
  const [x, z] = frameToWorld(frame, a, b)
  batch.block(x, wy, z, w, h, d, col, mat, frameYaw(frame, localYaw), 0, 0, geo)
}

function buildShop(main: Batch, detail: Batch, atlas: OscSignAtlas, s: LinksMidShopSpec) {
  const pbr = oscRetailPbr()
  const lm = getMats()
  const y0 = s.y
  const ca = (s.a0 + s.a1) / 2
  const cb = (s.b0 + s.b1) / 2
  const w = s.a1 - s.a0
  const d = s.b1 - s.b0
  const h = s.height

  const bodyMat =
    s.theme === 'guNavy'
      ? lm.guNavy
      : s.theme === 'xebioSports'
        ? lm.xebioBlue
        : s.theme === 'daisoPink'
          ? lm.daisoPink
          : s.theme === 'mollyArcade'
            ? lm.mollyGreen
            : s.theme === 'onaoshiLab'
              ? lm.osbWood
              : s.theme === 'abcMart' || s.theme === 'azulDark' || s.theme === 'quickGarage' || s.theme === 'yodoTvWall' || s.theme === 'yodoGaming'
                ? pbr.darkCharcoalFrame
                : s.theme === 'yodoBooks' || s.theme === 'yodoPiano' || s.theme === 'yodoMassage'
                  ? pbr.walnut
                  : s.theme === 'earthSage' || s.theme === 'threeCoins'
                    ? lm.softSage
                    : s.wing === 'yodobashi'
                      ? lm.coolWhiteWall
                      : pbr.champagneLimestone

  const bodyTint =
    s.theme === 'jinsWhite' || s.theme === 'skidsGarden' || s.theme === 'cocaMinimal'
      ? 0xf7f6f2
      : s.theme === 'thankYouMart'
        ? 0xfff0a0
        : s.theme === 'animateBlue'
          ? 0xd4e4f8
          : 0xffffff

  const trimMat =
    s.wing === 'yodobashi'
      ? lm.yodoCrimson
      : s.theme === 'guNavy'
        ? lm.guNavy
        : s.theme === 'daisoPink'
          ? lm.daisoPink
          : s.theme === 'xebioSports'
            ? lm.xebioBlue
            : s.theme === 'abcMart' || s.theme === 'azulDark' || s.theme === 'onaoshiLab'
              ? pbr.darkCharcoalFrame
              : pbr.brushedBronze

  if (s.lowIsland) {
    // Open-sightline display island with strictly disjoint vertical tiers (>= 0.022 m gaps, zero coplanar!)
    // Matte soffit canopy + thin 0.048 m perimeter cove strips (NEVER large glow ceiling!)
    const canopyY = Math.min(h - 0.38, y0 === 18 ? 2.62 : 2.08)
    placeLocal(main, s.frame, ca, y0 + 0.08, cb, w, 0.16, d, 0xffffff, pbr.darkCharcoalFrame)
    placeLocal(main, s.frame, ca, y0 + 0.541, cb, w - 0.06, 0.718, d - 0.06, bodyTint, bodyMat)
    placeLocal(main, s.frame, ca, y0 + 0.952, cb, w + 0.02, 0.06, d + 0.02, 0xf6f3ec, s.wing === 'yodobashi' ? lm.coolWhiteWall : pbr.travertine)

    // Theme-specific 3D tabletop merchandising
    const slots = Math.max(3, Math.floor((w - 1.2) / 2.2))
    const step = (w - 1.2) / slots
    for (let i = 0; i < slots; i++) {
      const sa = s.a0 + 0.6 + (i + 0.5) * step
      if (s.theme === 'yodoLuggage') {
        // Rows of glossy hard-shell polycarbonate roller suitcases!
        const caseCols = [0xc8242c, 0x1a3464, 0xcfd4da, 0x26282e, 0xd4b278, 0x1e6a56]
        for (const side of [-0.9, 0.9]) {
          const col = caseCols[(i + (side > 0 ? 2 : 0)) % caseCols.length]
          placeLocal(detail, s.frame, sa, y0 + 1.36, cb + side, 0.54, 0.7, 0.36, col, steel)
          placeLocal(detail, s.frame, sa, y0 + 1.78, cb + side, 0.24, 0.14, 0.04, 0xffffff, pbr.darkCharcoalFrame)
        }
      } else if (s.theme === 'yodoAudio' || s.theme === 'yodoHeadphone') {
        // Floorstanding hi-fi speakers / illuminated headphone stands
        if (s.theme === 'yodoAudio') {
          placeLocal(detail, s.frame, sa - 0.4, y0 + 1.44, cb, 0.36, 0.86, 0.4, 0xe8ded2, pbr.walnut)
          placeLocal(detail, s.frame, sa + 0.4, y0 + 1.18, cb, 0.72, 0.22, 0.36, 0xffffff, pbr.darkCharcoalFrame)
        } else {
          placeLocal(detail, s.frame, sa, y0 + 1.24, cb, 0.06, 0.44, 0.06, 0xffffff, pbr.brushedAluminum, 0, cylGeo)
          placeLocal(detail, s.frame, sa, y0 + 1.46, cb, 0.28, 0.22, 0.14, i % 2 ? 0x22262c : 0xe43038, steel)
        }
      } else if (s.theme === 'yodoLighting') {
        // Realistic Japanese LED ceiling-lamp demo fixtures (matte bezel + soft diffuser + small central bulb)
        placeLocal(main, s.frame, sa, y0 + canopyY - 0.09, cb, 0.56, 0.045, 0.56, 0xffffff, pbr.brushedAluminum, 0, discGeo)
        placeLocal(detail, s.frame, sa, y0 + canopyY - 0.135, cb, 0.44, 0.024, 0.44, 0xfff6dc, pbr.matteWhiteCeiling, 0, discGeo)
        placeLocal(detail, s.frame, sa, y0 + canopyY - 0.165, cb, 0.12, 0.022, 0.12, i % 2 ? 0xfff4d6 : 0xeef6ff, glow, 0, discGeo)
        placeLocal(detail, s.frame, sa, y0 + 1.26, cb, 0.36, 0.48, 0.36, 0xf2ece0, pbr.champagneLimestone, 0, cylGeo)
      } else if (s.theme === 'yodoMassage') {
        // Sculpted dark-espresso reclining massage chairs
        placeLocal(detail, s.frame, sa, y0 + 1.28, cb - 0.4, 0.92, 0.54, 0.84, 0xd8cac0, pbr.walnut)
        placeLocal(detail, s.frame, sa, y0 + 1.56, cb - 0.78, 0.88, 0.64, 0.26, 0xc4b4a8, pbr.walnut)
        placeLocal(detail, s.frame, sa, y0 + 1.14, cb + 0.38, 0.84, 0.28, 0.52, 0xe2d6cc, pbr.walnut)
      } else if (s.theme === 'yodoBedding') {
        // Crisp white-linen pillow & recovery bedding display
        placeLocal(detail, s.frame, sa, y0 + 1.18, cb, step * 0.74, 0.28, d * 0.56, 0xf4f2ee, solid)
        placeLocal(detail, s.frame, sa, y0 + 1.38, cb - 0.6, step * 0.54, 0.16, 0.52, 0xd4e2f0, solid)
      } else if (s.theme === 'yodoKitchen') {
        // Rice cookers, espresso machines & toaster ovens
        const kCols = [0x24262a, 0xb81d28, 0xf0eee8, 0x545860]
        placeLocal(detail, s.frame, sa - 0.36, y0 + 1.2, cb - 0.4, 0.38, 0.34, 0.38, kCols[i % 4], steel, 0, cylGeo)
        placeLocal(detail, s.frame, sa + 0.36, y0 + 1.22, cb + 0.4, 0.48, 0.38, 0.36, kCols[(i + 2) % 4], steel)
      } else if (s.theme === 'yodoModels') {
        // N-Gauge green diorama tabletop + stacked Gunpla plastic model boxes
        placeLocal(main, s.frame, sa, y0 + 1.12, cb, step * 0.8, 0.14, d * 0.6, 0x4c7c3e, lm.turfGreen)
        placeLocal(detail, s.frame, sa - 0.3, y0 + 1.28, cb, 0.42, 0.18, 0.42, 0x3c6832, lm.foliageGreen, 0, coneGeo)
        placeLocal(detail, s.frame, sa + 0.36, y0 + 1.32, cb, 0.38, 0.26, 0.56, i % 2 ? 0xe43430 : 0x1e5cb8, solid)
      } else if (s.theme === 'yodoPiano') {
        // Sleek rosewood & matte-black upright digital pianos with crisp white/black keyboard strips
        placeLocal(main, s.frame, sa, y0 + 1.44, cb - 0.35, 1.38, 0.88, 0.48, 0xffffff, i % 2 ? pbr.darkCharcoalFrame : pbr.walnut)
        placeLocal(detail, s.frame, sa, y0 + 1.24, cb - 0.02, 1.26, 0.08, 0.24, 0xf8f8f4, solid)
        placeLocal(detail, s.frame, sa, y0 + 1.29, cb - 0.06, 1.16, 0.03, 0.1, 0x18181a, solid)
      } else if (s.theme === 'yodoToys' || s.theme === 'yodoMedia') {
        // Colorful toy / media / LEGO merchandise rows
        const toyCols = [0xe83230, 0x2278d4, 0xf6c818, 0x32a054, 0xf28228]
        for (const side of [-0.75, 0.75]) {
          placeLocal(detail, s.frame, sa, y0 + 1.22, cb + side, step * 0.68, 0.38, 0.64, toyCols[(i + (side > 0 ? 1 : 0)) % 5], solid)
          placeLocal(detail, s.frame, sa, y0 + 1.54, cb + side, step * 0.46, 0.22, 0.44, toyCols[(i + 3) % 5], solid)
        }
      } else if (s.theme === 'jinsWhite') {
        // Minimal white JINS eyewear display trays & slim red accents
        placeLocal(main, s.frame, sa, y0 + 1.06, cb, step * 0.78, 0.1, d * 0.68, 0xfafaf8, lm.coolWhiteWall)
        for (const side of [-0.8, 0, 0.8]) {
          placeLocal(detail, s.frame, sa, y0 + 1.16, cb + side, step * 0.62, 0.04, 0.14, 0x222428, steel)
        }
      } else if (s.theme === 'xebioSports') {
        // SUPER SPORTS XEBIO wood athletic risers, shoes & sports balls!
        placeLocal(main, s.frame, sa, y0 + 1.18, cb, step * 0.76, 0.3, d * 0.54, 0xffffff, pbr.warmOak)
        placeLocal(detail, s.frame, sa - 0.3, y0 + 1.48, cb, 0.28, 0.28, 0.28, i % 2 ? 0xe86418 : 0xf4f4f0, solid, 0, orbGeo)
        placeLocal(detail, s.frame, sa + 0.3, y0 + 1.44, cb, 0.36, 0.18, 0.22, i % 2 ? 0x0047a0 : 0xd82028, solid)
      } else {
        // Apparel / fashion islands (GU, ABC-MART island, earth, Honeys, coca, FUN): stepped oak table + folded garment stacks!
        const appCols =
          s.theme === 'guNavy'
            ? [0x142b64, 0xeae4d6, 0x4e5c72, 0xc8a468]
            : s.theme === 'abcMart'
              ? [0xd8242a, 0xf4f4f0, 0x202226, 0x98d840]
              : [0xeae2d4, 0x4c5e4e, 0xc89a78, 0x2e323c]
        placeLocal(main, s.frame, sa, y0 + 1.12, cb, step * 0.78, 0.18, d * 0.58, 0xffffff, pbr.warmOak)
        for (const side of [-0.7, 0.7]) {
          placeLocal(detail, s.frame, sa, y0 + 1.32, cb + side, 0.48, 0.18, 0.38, appCols[(i + (side > 0 ? 1 : 0)) % 4], solid)
          placeLocal(detail, s.frame, sa, y0 + 1.48, cb + side, 0.4, 0.1, 0.32, appCols[(i + 2) % 4], solid)
        }
      }
    }

    // Four slim corner columns strictly spanning tabletop top (0.982) to canopy bottom (canopyY - 0.024)
    const postH = Math.max(0.4, canopyY - 0.024 - 1.004)
    for (const pa of [s.a0 + 0.18, s.a1 - 0.18]) {
      for (const pb of [s.b0 + 0.18, s.b1 - 0.18]) {
        placeLocal(main, s.frame, pa, y0 + 1.004 + postH / 2, pb, 0.08, postH, 0.08, 0xffffff, pbr.darkCharcoalFrame)
      }
    }

    // Matte canopy plate + thin 0.048 m perimeter cove strips (ZERO full-panel glow!) + outer fascia box
    placeLocal(main, s.frame, ca, y0 + canopyY + 0.012, cb, w - 0.18, 0.024, d - 0.18, 0xf4f0e8, pbr.matteWhiteCeiling)
    const coveCol = s.wing === 'yodobashi' ? 0xeef6ff : 0xffeacc
    for (const sb of [cb - (d / 2 - 0.22), cb + (d / 2 - 0.22)]) {
      placeLocal(detail, s.frame, ca, y0 + canopyY - 0.033, sb, Math.max(0.6, w - 0.44), 0.022, 0.048, coveCol, glow)
    }
    for (const sa of [ca - (w / 2 - 0.22), ca + (w / 2 - 0.22)]) {
      placeLocal(detail, s.frame, sa, y0 + canopyY - 0.033, cb, 0.048, 0.022, Math.max(0.6, d - 0.62), coveCol, glow)
    }
    placeLocal(main, s.frame, ca, y0 + canopyY + 0.218, cb, w, 0.34, d, 0xffffff, trimMat)
  } else {
    // Full-height wall / flagship bay with strictly disjoint baseboard, textured shell & fascia header!
    const baseH = 0.16
    const fasciaH = Math.min(0.54, h * 0.2)
    const midH = Math.max(0.8, h - baseH - fasciaH - 0.044)
    placeLocal(main, s.frame, ca, y0 + baseH / 2, cb, w, baseH, d, 0xffffff, pbr.darkCharcoalFrame)
    placeLocal(main, s.frame, ca, y0 + baseH + 0.022 + midH / 2, cb, w - 0.04, midH, d - 0.04, bodyTint, bodyMat)
    placeLocal(main, s.frame, ca, y0 + baseH + 0.044 + midH + fasciaH / 2, cb, w + 0.02, fasciaH, d + 0.02, 0xffffff, trimMat)

    // Illuminated front showcase / specialty appliance / bookstore display along front face
    const isNS = s.front === 'north' || s.front === 'south'
    const faceSpan = isNS ? w : d
    const showW = Math.max(2.0, faceSpan - 1.4)
    const showH = Math.min(1.6, midH - 0.28)
    const showY = y0 + baseH + 0.16 + showH / 2
    const signDir = s.front === 'south' || s.front === 'east' ? 1 : -1
    const rot = faceLocalRot(s.front)
    const fa = isNS ? ca : ca + signDir * (w / 2 - 0.01)
    const fb = isNS ? cb + signDir * (d / 2 - 0.01) : cb
    // Dark recessed showcase frame + top slim warm/cool light bar
    placeLocal(main, s.frame, fa, showY, fb, showW, showH, 0.06, 0xffffff, pbr.darkCharcoalFrame, rot)
    const ga = isNS ? ca : ca + signDir * (w / 2 + 0.032)
    const gb = isNS ? cb + signDir * (d / 2 + 0.032) : cb
    placeLocal(detail, s.frame, ga, showY + showH / 2 - 0.05, gb, showW - 0.18, 0.026, 0.036, s.wing === 'yodobashi' ? 0xeef6ff : 0xfff2d2, glow, rot)

    const count = Math.min(8, Math.max(3, Math.floor(showW / 1.45)))
    for (let k = 0; k < count; k++) {
      const u = ((k + 0.5) / count - 0.5) * (showW - 0.7)
      const pa = isNS ? ca + u : fa + signDir * 0.045
      const pb = isNS ? fb + signDir * 0.045 : cb + u
      if (s.theme === 'yodoFridgeWash') {
        // Multi-door refrigerators & front-load drum washing machines!
        const isWasher = s.id.includes('washer')
        if (isWasher) {
          placeLocal(detail, s.frame, pa, showY - 0.24, pb, 0.68, 0.96, 0.06, 0xf2f4f8, steel, rot)
          const [dx, dz] = frameToWorld(s.frame, pa + (isNS ? 0 : signDir * 0.05), pb + (isNS ? signDir * 0.05 : 0))
          detail.block(dx, showY - 0.16, dz, 0.42, 0.03, 0.42, 0xffffff, pbr.darkCharcoalFrame, frameYaw(s.frame, rot), halfPi, 0, cylGeo)
        } else {
          const fCols = [0xd8dce2, 0xf4f4f0, 0x383c44, 0xc8b8a4]
          placeLocal(detail, s.frame, pa, showY - 0.02, pb, 0.74, 1.42, 0.06, fCols[k % 4], steel, rot)
        }
      } else if (s.theme === 'yodoAcSeasonal') {
        // Wall-mounted sleek white split air conditioners on upper wall + vertical air purifiers below
        placeLocal(detail, s.frame, pa, showY + 0.36, pb, 0.92, 0.28, 0.08, 0xf8f9fb, steel, rot)
        placeLocal(detail, s.frame, pa, showY - 0.34, pb, 0.38, 0.68, 0.06, 0xedf0f4, steel, rot)
      } else if (s.theme === 'yodoBooks') {
        // Colorful rows of manga & books across 3 horizontal tiers!
        const bkCols = [0xe43438, 0x2478d0, 0xf2c020, 0x32a05c, 0xf2f0ea, 0x8e3cb4]
        for (const [rowIdx, ry] of [-0.4, 0.0, 0.4].entries()) {
          placeLocal(detail, s.frame, pa, showY + ry, pb, 0.94, 0.28, 0.05, bkCols[(k + rowIdx) % 6], solid, rot)
        }
      } else if (s.theme === 'yodoGaming') {
        // Glowing neon gaming demo pods!
        placeLocal(detail, s.frame, pa, showY + 0.06, pb, 0.88, 0.56, 0.05, k % 2 ? 0x1a9cf0 : 0xe41e64, steel, rot)
      } else {
        const goodsCols =
          s.theme === 'guNavy'
            ? [0x142c66, 0xf4e040, 0xebe6dc, 0x5c6a7e]
            : s.theme === 'daisoPink'
              ? [0xf4a4c4, 0x88d4f0, 0xffe464, 0xa8e084]
              : [0xefe9dc, 0x9c724c, 0x2d384c, 0xc84e4a, 0xd4b67a, 0x4c6850]
        placeLocal(detail, s.frame, pa, showY - 0.12, pb, 0.54, 0.84, 0.05, goodsCols[k % goodsCols.length], solid, rot)
      }
    }
  }

  // Stamp primary (and optional secondary) fascia cleanly >= 0.032 m proud of geometry!
  const stampFace = (dir: LinksFaceDir) => {
    const isNS = dir === 'north' || dir === 'south'
    const signY = s.lowIsland
      ? y0 + Math.min(h - 0.38, y0 === 18 ? 2.62 : 2.08) + 0.218
      : y0 + h - Math.min(0.54, h * 0.2) / 2
    const signDir = dir === 'south' || dir === 'east' ? 1 : -1
    const sa = isNS ? ca : ca + signDir * (w / 2 + 0.038)
    const sb = isNS ? cb + signDir * (d / 2 + 0.038) : cb
    const [wx, wz] = frameToWorld(s.frame, sa, sb)
    atlas.stamp(s.id, wx, signY, wz, frameYaw(s.frame, faceLocalRot(dir)))
  }
  stampFace(s.front)
  if (s.secondaryFront) stampFace(s.secondaryFront)
}

// ============================================================================
// 10. Bespoke Flagship Prop Builders (TV Wall, Gong cha, Sneaker Wall,
//     DAISO 100-Yen Rows, Mollyfantasy Claw & Arcade, Gachagacha Forest)
// ============================================================================

function buildProp(main: Batch, detail: Batch, atlas: OscSignAtlas, p: LinksMidPropSpec) {
  const pbr = oscRetailPbr()
  const lm = getMats()
  const y0 = p.y
  const ca = (p.a0 + p.a1) / 2
  const cb = (p.b0 + p.b1) / 2
  const w = p.a1 - p.a0
  const d = p.b1 - p.b0
  const h = p.height

  if (p.kind === 'yodoTvDemoWall') {
    // 3F Yodobashi Hero 4K OLED / QLED Television Demo Wall (double-sided North & South!)
    placeLocal(main, p.frame, ca, y0 + 0.08, cb, w, 0.16, d, 0xffffff, pbr.darkCharcoalFrame)
    placeLocal(main, p.frame, ca, y0 + 0.45, cb, w - 0.12, 0.54, d - 0.12, 0xffffff, pbr.darkCharcoalFrame)
    // Central black AV wall spine rising cleanly below header (gap >= 0.03 m on both top & bottom!)
    placeLocal(main, p.frame, ca, y0 + 1.43, cb, w - 0.24, 1.34, 0.42, 0xffffff, pbr.darkCharcoalFrame)
    // Overhead crimson-trimmed Yodobashi TV header beam
    placeLocal(main, p.frame, ca, y0 + h - 0.19, cb, w, 0.34, 0.54, 0xffffff, lm.yodoCrimson)
    // 5 wide 4K OLED TVs per side (10 total!) with vibrant demo artwork from 3F OscSignAtlas!
    const tvCount = 5
    const step = (w - 1.2) / tvCount
    for (let i = 0; i < tvCount; i++) {
      const tx = p.a0 + 0.6 + (i + 0.5) * step
      for (const side of [-1, 1] as const) {
        const tz = cb + side * 0.26
        // Matte black ultra-slim TV bezel
        placeLocal(main, p.frame, tx, y0 + 1.46, tz, 2.38, 1.18, 0.05, 0xffffff, pbr.darkCharcoalFrame)
        // Vibrant 4K OLED screen stamped 0.042 m proud of bezel!
        const [sx, sz] = frameToWorld(p.frame, tx, tz + side * 0.042)
        atlas.stamp(`3f-tv-screen-${i % 3}`, sx, y0 + 1.46, sz, frameYaw(p.frame, side > 0 ? 0 : pi))
        // Sleek soundbar & Blu-ray recorder deck resting >= 0.025 m above lower counter top (0.72)
        placeLocal(detail, p.frame, tx, y0 + 0.79, cb + side * 1.45, 1.65, 0.09, 0.18, 0x1a1c20, steel)
        placeLocal(detail, p.frame, tx, y0 + 0.79, cb + side * 2.05, 0.78, 0.08, 0.36, 0xffffff, pbr.darkCharcoalFrame)
      }
    }
    for (const side of [-1, 1] as const) {
      const [sx, sz] = frameToWorld(p.frame, ca, cb + side * 0.31)
      atlas.stamp(`prop-${p.id}`, sx, y0 + h - 0.19, sz, frameYaw(p.frame, side > 0 ? 0 : pi))
    }
  } else if (p.kind === 'gongchaCounter') {
    // 4F Walk-in Gong cha Bubble Tea Counter (4f_links_gongcha_02.jpg)
    // Recessed east service counter (staff stands cleanly behind on west half inside collider!)
    const counterW = 0.94
    const counterA = p.a1 - counterW / 2
    const backWallH = h - 0.524
    // White subway-tile back wall stopping strictly 0.024 m below overhead canopy
    placeLocal(main, p.frame, p.a0 + 0.22, y0 + backWallH / 2, cb, 0.44, backWallH, d, 0xffffff, lm.whiteSubwayTile)
    // Warm honey-oak service counter + dark stone counter top on east side (a1)
    placeLocal(main, p.frame, counterA, y0 + 0.48, cb, counterW, 0.96, d, 0xffffff, pbr.warmOak)
    placeLocal(main, p.frame, counterA, y0 + 1.012, cb, counterW + 0.06, 0.06, d + 0.06, 0xffffff, pbr.darkCharcoalFrame)
    // Overhead warm-oak & white menu soffit canopy linking back wall to front counter
    placeLocal(main, p.frame, ca, y0 + h - 0.26, cb, w, 0.48, d, 0xffffff, pbr.warmOak)
    placeLocal(detail, p.frame, counterA, y0 + h - 0.535, cb, 0.048, 0.024, d - 0.5, 0xfff0cc, glow)
    // Tea brewers & crimson cup stacks on front counter
    for (let i = 0; i < 4; i++) {
      const tb = p.b0 + 1.0 + (i * (d - 2.0)) / 3
      placeLocal(detail, p.frame, counterA - 0.14, y0 + 1.245, tb, 0.26, 0.36, 0.26, i % 2 ? 0xb81d28 : 0xd0d4da, steel, 0, cylGeo)
    }
    // Backlit charcoal Gong cha menu board mounted proud on inside of back wall facing customers (+u east)
    const [mx, mz] = frameToWorld(p.frame, p.a0 + 0.478, cb)
    atlas.stamp('4f-gongcha-menu', mx, y0 + 1.46, mz, frameYaw(p.frame, halfPi))
    // Glowing red Gong cha header fascia facing east toward seating lounge
    const [fx, fz] = frameToWorld(p.frame, p.a1 + 0.036, cb)
    atlas.stamp(`prop-${p.id}`, fx, y0 + h - 0.26, fz, frameYaw(p.frame, halfPi))
  } else if (p.kind === 'abcSneakerWall') {
    // 4F ABC-MART GRAND STAGE Multi-Tier Illuminated Sneaker Display Wall (4f_links_abcmart_sneaker_wall_03.jpg)
    placeLocal(main, p.frame, ca, y0 + 0.09, cb, w, 0.18, d, 0xffffff, pbr.darkCharcoalFrame)
    placeLocal(main, p.frame, ca + 0.22, y0 + 1.18, cb, w - 0.44, 1.94, d - 0.08, 0xeae4d6, pbr.champagneLimestone)
    placeLocal(main, p.frame, ca, y0 + h - 0.18, cb, w + 0.02, 0.32, d + 0.02, 0xffffff, pbr.darkCharcoalFrame)
    // Three dense illuminated sneaker display shelves in lower-mid gallery + two framed posters above!
    const shelfA = p.a0 + 0.28
    const shoeCols = [0xd42228, 0x1a3464, 0xf4f4f0, 0x202226, 0xe8b820, 0x2e7848, 0x62666e, 0xc86428]
    for (const [tierIdx, sy] of [0.54, 0.92, 1.3].entries()) {
      placeLocal(main, p.frame, shelfA, y0 + sy, cb, 0.28, 0.032, d - 0.5, 0xf2eee4, pbr.warmOak)
      placeLocal(detail, p.frame, shelfA - 0.02, y0 + sy - 0.036, cb, 0.03, 0.018, d - 0.65, 0xfff0d0, glow)
      // 10 colorful 3D sneakers per tier (30 sneakers total!) with crisp white midsole + colored upper!
      const nShoes = 10
      for (let i = 0; i < nShoes; i++) {
        const sb = p.b0 + 0.52 + (i * (d - 1.04)) / (nShoes - 1)
        const col = shoeCols[(i + tierIdx * 3) % shoeCols.length]
        placeLocal(detail, p.frame, shelfA - 0.02, y0 + sy + 0.056, sb, 0.14, 0.036, 0.28, 0xf8f8f6, solid)
        placeLocal(detail, p.frame, shelfA - 0.02, y0 + sy + 0.132, sb + 0.02, 0.13, 0.072, 0.22, col, solid)
      }
    }
    // Two framed graphic sneaker campaign posters cleanly mounted on the upper gallery wall (strictly above shelves!)
    const [p1x, p1z] = frameToWorld(p.frame, p.a0 + 0.405, cb - 2.15)
    const [p2x, p2z] = frameToWorld(p.frame, p.a0 + 0.405, cb + 2.15)
    atlas.stamp('4f-sneaker-poster-0', p1x, y0 + 1.82, p1z, frameYaw(p.frame, -halfPi))
    atlas.stamp('4f-sneaker-poster-1', p2x, y0 + 1.82, p2z, frameYaw(p.frame, -halfPi))
    const [hx, hz] = frameToWorld(p.frame, p.a0 - 0.036, cb)
    atlas.stamp(`prop-${p.id}`, hx, y0 + h - 0.18, hz, frameYaw(p.frame, -halfPi))
  } else if (p.kind === 'daisoGondola') {
    // 5F DAISO Walk-In Stocked 100-Yen Shelving Gondola Row (5f_links_daiso_01.jpg)
    placeLocal(main, p.frame, ca, y0 + 0.12, cb, w, 0.24, d, 0xf4f4f2, pbr.matteWhiteCeiling)
    // Central white perforated spine cleanly above base (gap 0.024 m!)
    const spineH = h - 0.3
    placeLocal(main, p.frame, ca, y0 + 0.264 + spineH / 2, cb, w - 0.12, spineH, 0.14, 0xfafaf8, pbr.matteWhiteCeiling)
    for (const sy of [0.56, 0.94, 1.32, 1.68]) {
      for (const side of [-0.56, 0.56]) {
        placeLocal(main, p.frame, ca, y0 + sy, cb + side, w - 0.16, 0.036, 0.92, 0xf8f8f6, pbr.matteWhiteCeiling)
      }
    }
    // Densely stocked colorful 100-yen goods on BOTH sides!
    const daisoCols = [0xe6007e, 0x38a4e8, 0xffe042, 0x5cc474, 0xf8f6f0, 0xf48640]
    const nCols = 6
    for (let i = 0; i < nCols; i++) {
      const sa = p.a0 + 0.55 + (i * (w - 1.1)) / (nCols - 1)
      for (const side of [-0.56, 0.56]) {
        for (const [lvl, sy] of [0.71, 1.09, 1.47].entries()) {
          placeLocal(detail, p.frame, sa, y0 + sy, cb + side, 0.72, 0.22, 0.56, daisoCols[(i + lvl + (side > 0 ? 2 : 0)) % 6], solid)
        }
      }
    }
    // Signature DAISO magenta-pink overhead header banner strictly above spine top (gap >= 0.03 m!)
    placeLocal(main, p.frame, ca, y0 + h + 0.19, cb, w * 0.76, 0.34, 0.14, 0xffffff, lm.daisoPink)
    for (const side of [-1, 1] as const) {
      const [sx, sz] = frameToWorld(p.frame, ca, cb + side * 0.098)
      atlas.stamp(`prop-${p.id}`, sx, y0 + h + 0.19, sz, frameYaw(p.frame, side > 0 ? 0 : pi))
    }
  } else if (p.kind === 'mollyClawBank') {
    // 5F Mollyfantasy Illuminated UFO Catcher Claw-Machine Bank!
    placeLocal(main, p.frame, ca, y0 + 0.08, cb, w, 0.16, d, 0xffffff, pbr.darkCharcoalFrame)
    const cabCols = [0xf470a8, 0x38b4f0, 0xf6c828, 0x4cc474]
    const cols = 4
    const stepA = (w - 0.8) / cols
    for (let i = 0; i < cols; i++) {
      const sa = p.a0 + 0.4 + (i + 0.5) * stepA
      for (const side of [-1, 1] as const) {
        const sb = cb + side * (d * 0.25)
        const baseCol = cabCols[(i + (side > 0 ? 2 : 0)) % cabCols.length]
        // Colorful lower crane machine cabinet
        placeLocal(main, p.frame, sa, y0 + 0.54, sb, stepA - 0.22, 0.72, d * 0.42, baseCol, steel)
        // Clear illuminated glass prize chamber + slim corner posts + warm top light bar
        placeLocal(main, p.frame, sa, y0 + 1.44, sb, stepA - 0.28, 1.0, d * 0.38, 0xcce8f2, pbr.clearGlass)
        placeLocal(main, p.frame, sa, y0 + 2.04, sb, stepA - 0.2, 0.16, d * 0.42, baseCol, steel)
        placeLocal(detail, p.frame, sa, y0 + 1.93, sb, stepA - 0.44, 0.024, 0.045, 0xfff4d8, glow)
        // Plush prize clusters inside glass chamber!
        placeLocal(detail, p.frame, sa - 0.26, y0 + 1.12, sb, 0.28, 0.3, 0.28, 0xffd244, solid, 0, orbGeo)
        placeLocal(detail, p.frame, sa + 0.22, y0 + 1.14, sb, 0.28, 0.32, 0.28, 0xff78a8, solid, 0, orbGeo)
        // Metallic crane claw suspended inside chamber
        placeLocal(detail, p.frame, sa, y0 + 1.72, sb, 0.05, 0.24, 0.05, 0xffffff, pbr.brushedAluminum, 0, cylGeo)
      }
    }
    // Colorful overhead Mollyfantasy marquee header
    placeLocal(main, p.frame, ca, y0 + h + 0.16, cb, w - 0.4, 0.34, 0.2, 0xffffff, lm.mollyGreen)
    for (const side of [-1, 1] as const) {
      const [sx, sz] = frameToWorld(p.frame, ca, cb + side * 0.13)
      atlas.stamp(`prop-${p.id}`, sx, y0 + h + 0.16, sz, frameYaw(p.frame, side > 0 ? 0 : pi))
    }
  } else if (p.kind === 'mollyArcadeRow') {
    // 5F Mollyfantasy Rhythm & Family Arcade Cabinets + Yellow Stools (5f_links_mollyfantasy_02.jpg)
    placeLocal(main, p.frame, ca + 0.8, y0 + h / 2, cb, w - 1.6, h, d, 0xffffff, pbr.darkCharcoalFrame)
    const cabCount = 6
    const stepB = (d - 0.8) / cabCount
    for (let i = 0; i < cabCount; i++) {
      const sb = p.b0 + 0.4 + (i + 0.5) * stepB
      // Sleek white-and-neon Japanese rhythm arcade cabinet facing West (-u) into store!
      placeLocal(main, p.frame, p.a0 + 1.15, y0 + 0.96, sb, 1.05, 1.92, stepB - 0.18, 0xf2f4f8, steel)
      // Glowing arcade display screen stamped proud on West face
      const [sx, sz] = frameToWorld(p.frame, p.a0 + 0.59, sb)
      atlas.stamp(`5f-arcade-screen-${i % 2}`, sx, y0 + 1.32, sz, frameYaw(p.frame, -halfPi))
      // Bright yellow round arcade stool inside front apron of collider (strictly inside a0!)
      placeLocal(detail, p.frame, p.a0 + 0.28, y0 + 0.24, sb, 0.06, 0.44, 0.06, 0xffffff, pbr.brushedAluminum, 0, cylGeo)
      placeLocal(detail, p.frame, p.a0 + 0.28, y0 + 0.48, sb, 0.36, 0.07, 0.36, 0xf6d020, solid, 0, discGeo)
    }
    const [hx, hz] = frameToWorld(p.frame, p.a0 + 0.72, cb)
    atlas.stamp(`prop-${p.id}`, hx, y0 + h - 0.22, hz, frameYaw(p.frame, -halfPi))
  } else if (p.kind === 'yodoGachaBank') {
    // 5F Yodobashi ガチャガチャの森 Double-Deck Capsule Toy Machine Rows!
    placeLocal(main, p.frame, ca, y0 + 0.08, cb, w, 0.16, d, 0xffffff, pbr.darkCharcoalFrame)
    const nUnits = 10
    const stepA = (w - 0.8) / nUnits
    const gachaBodyCols = [0xf6f6f4, 0xe8343c, 0x2a88e0, 0xf6c818, 0x44b868]
    const capCols = [0xff4a6e, 0x38b8ff, 0xffe038, 0x56d474, 0xc864ff, 0xff8c28]
    for (let i = 0; i < nUnits; i++) {
      const sa = p.a0 + 0.4 + (i + 0.5) * stepA
      for (const side of [-1, 1] as const) {
        const sb = cb + side * (d * 0.24)
        const bCol = gachaBodyCols[(i + (side > 0 ? 1 : 0)) % gachaBodyCols.length]
        // Lower & upper capsule machine decks (strictly >= 0.04 m vertical separation)
        for (const [tier, ty] of [0.56, 1.36].entries()) {
          placeLocal(main, p.frame, sa, y0 + ty, sb, stepA - 0.14, 0.34, d * 0.38, bCol, steel)
          placeLocal(main, p.frame, sa, y0 + ty + 0.38, sb, stepA - 0.2, 0.34, d * 0.32, 0xdcf0f8, pbr.clearGlass)
          // Colorful capsule toys visibly packed inside the transparent drum!
          placeLocal(detail, p.frame, sa - 0.18, y0 + ty + 0.36, sb, 0.18, 0.18, 0.18, capCols[(i + tier) % 6], solid, 0, orbGeo)
          placeLocal(detail, p.frame, sa + 0.16, y0 + ty + 0.38, sb, 0.18, 0.18, 0.18, capCols[(i + tier + 3) % 6], solid, 0, orbGeo)
        }
      }
    }
    // High-contrast Gachagacha overhead banner
    placeLocal(main, p.frame, ca, y0 + h + 0.14, cb, w * 0.72, 0.38, 0.2, 0xffffff, lm.yodoCrimson)
    for (const side of [-1, 1] as const) {
      const [sx, sz] = frameToWorld(p.frame, ca, cb + side * 0.13)
      atlas.stamp(`prop-${p.id}`, sx, y0 + h + 0.14, sz, frameYaw(p.frame, side > 0 ? 0 : pi))
    }
  } else if (p.kind === 'guideMonolith') {
    const tag = `guide-${y0}`
    placeLocal(main, p.frame, ca, y0 + h / 2, cb, w, h, d, 0xffffff, pbr.darkCharcoalFrame)
    placeLocal(main, p.frame, ca, y0 + h + 0.025, cb, w + 0.04, 0.05, d + 0.04, 0xffffff, p.wing === 'yodobashi' ? lm.yodoCrimson : pbr.brushedBronze)
    const [fnX, fnZ] = frameToWorld(p.frame, ca, p.b0 - 0.032)
    const [fsX, fsZ] = frameToWorld(p.frame, ca, p.b1 + 0.032)
    atlas.stamp(tag, fnX, y0 + 1.15, fnZ, frameYaw(p.frame, pi))
    atlas.stamp(tag, fsX, y0 + 1.15, fsZ, frameYaw(p.frame, 0))
  }
}

// ============================================================================
// 11. Grounded 4F Gong cha Cafe Tables/Chairs & 3F–5F Corridor Benches
// ============================================================================

function buildCafeTableAndChairs(main: Batch, detail: Batch, t: LinksCafeTableSpec) {
  const pbr = oscRetailPbr()
  const lm = getMats()
  const y0 = t.y
  // Grounded pedestal bistro table (aligned with linksMidSeats!)
  placeLocal(main, t.frame, t.a, y0 + 0.025, t.b, 0.44, 0.05, 0.44, 0xffffff, pbr.darkCharcoalFrame, 0, discGeo)
  placeLocal(main, t.frame, t.a, y0 + 0.385, t.b, 0.08, 0.67, 0.08, 0xffffff, pbr.darkCharcoalFrame, 0, cylGeo)
  placeLocal(main, t.frame, t.a, y0 + 0.745, t.b, 0.76, 0.045, 0.76, 0xffffff, pbr.warmOak, 0, discGeo)
  // Cute Gong cha bubble-tea cups with straws on table top!
  placeLocal(detail, t.frame, t.a - 0.14, y0 + 0.84, t.b + 0.08, 0.08, 0.13, 0.08, 0xe8c49c, steel, 0, cylGeo)
  placeLocal(detail, t.frame, t.a + 0.16, y0 + 0.84, t.b - 0.06, 0.08, 0.13, 0.08, 0xb81d28, lm.gongchaRed, 0, cylGeo)

  // Grounded twin chairs aligned at +/-0.56 m matching linksMidSeats!
  const offsets: readonly [number, number, number][] =
    t.axis === 'u'
      ? [
          [-0.56, 0, -1],
          [0.56, 0, 1],
        ]
      : [
          [0, -0.56, -1],
          [0, 0.56, 1],
        ]

  for (const [oa, ob, backSign] of offsets) {
    const ca = t.a + oa
    const cb = t.b + ob
    for (const la of [-0.15, 0.15]) {
      for (const lb of [-0.15, 0.15]) {
        placeLocal(detail, t.frame, ca + la, y0 + 0.215, cb + lb, 0.032, 0.43, 0.032, 0xffffff, pbr.darkCharcoalFrame)
      }
    }
    placeLocal(detail, t.frame, ca, y0 + 0.455, cb, 0.4, 0.048, 0.4, 0xffffff, pbr.warmOak)
    if (t.axis === 'u') {
      placeLocal(detail, t.frame, ca + backSign * 0.18, y0 + 0.67, cb, 0.048, 0.38, 0.38, 0xffffff, pbr.warmOak)
    } else {
      placeLocal(detail, t.frame, ca, y0 + 0.67, cb + backSign * 0.18, 0.38, 0.38, 0.048, 0xffffff, pbr.warmOak)
    }
  }
}

function buildBench(main: Batch, b: LinksBenchSpec) {
  const pbr = oscRetailPbr()
  const y0 = b.y
  const seatMat = b.wing === 'yodobashi' ? pbr.travertine : pbr.warmOak
  const legMat = pbr.darkCharcoalFrame
  for (const sa of [-b.w * 0.38, b.w * 0.38]) {
    for (const sb of [-b.d * 0.3, b.d * 0.3]) {
      placeLocal(main, b.frame, b.a + sa, y0 + 0.21, b.b + sb, 0.08, 0.42, 0.08, 0xffffff, legMat, b.localYaw)
    }
  }
  placeLocal(main, b.frame, b.a, y0 + 0.455, b.b, b.w, 0.07, b.d, 0xffffff, seatMat, b.localYaw)
  const [wx, wz] = frameToWorld(b.frame, b.a, b.b)
  contact(main, wx, y0 + 0.015, wz, b.w + 0.5, b.d + 0.5)
}

// ============================================================================
// 12. Main Export: linksMidArt(scene) -> (p: Pos) => void
// ============================================================================

const FLOOR_GUIDE_CONTENT: Readonly<
  Record<
    LinksMidFloorY,
    { readonly code: string; readonly jp: string; readonly en: string; readonly items: readonly string[] }
  >
> = {
  12: {
    code: '3F',
    jp: 'ファッション・テレビ・オーディオ',
    en: 'LINKS FASHION · YODOBASHI TV & AUDIO',
    items: [
      'GU 旗艦店 (LINKS 東・北東)',
      'JINS / 3COINS / LuckRack (LINKS 北西)',
      '貴和製作所 / earth / お直しラボ (LINKS 西・中)',
      '4K TV・レコーダー・プロジェクター (ヨドバシ 中東)',
      '単品オーディオ・イヤホン・ヘッドホン (ヨドバシ 南・東)',
      'スーツケース・キャンプ・DIY・CD/DVD (ヨドバシ 西)',
    ],
  },
  15: {
    code: '4F',
    jp: 'スポーツ・シューズ・生活家電',
    en: 'XEBIO · ABC-MART · GONG CHA · APPLIANCES',
    items: [
      'SUPER SPORTS XEBIO 旗艦店 (LINKS 中央)',
      'ABC-MART GRAND STAGE スニーカー壁 (LINKS 東)',
      'Gong cha 貢茶 / GLOBAL WORK / graniph / AZUL (LINKS 西・北)',
      '冷蔵庫・洗濯機・調理家電 (ヨドバシ 中・南)',
      'エアコン・季節家電・掃除機 (ヨドバシ 東)',
      '照明器具・マッサージチェア・寝具 (ヨドバシ 西・北西)',
    ],
  },
  18: {
    code: '5F',
    jp: 'DAISO・モーリー・ホビー・ゲーム',
    en: 'DAISO · MOLLYFANTASY · TOYS · GAMES',
    items: [
      'DAISO ダイソー 大型売場 (LINKS 西・北西)',
      'モーリーファンタジー / スキッズガーデン (LINKS 東)',
      'Honeys / coca / animate / 390マート (LINKS 中北)',
      'ガチャガチャの森・おもちゃ・知育玩具 (ヨドバシ 西・中)',
      '鉄道模型・プラモデル・電子ピアノ (ヨドバシ 中東・南)',
      'TVゲーム・eスポーツ・コミック書籍 (ヨドバシ 東)',
    ],
  },
}

export function linksMidArt(scene: T.Scene): (p: Pos) => void {
  const updaters: ((p: Pos) => void)[] = []

  // Exactly 3 packed per-floor OscSignAtlas sheets (<= 2048 x 2048, FrontSide, 1 draw call each)
  const atlasByY: Record<LinksMidFloorY, OscSignAtlas> = {
    12: new OscSignAtlas({ name: 'LINKS 3F Signs', atlasWidth: 2048, maxAtlasHeight: 2048, pxPerMeter: 132, lit: true, theme: 'links' }),
    15: new OscSignAtlas({ name: 'LINKS 4F Signs', atlasWidth: 2048, maxAtlasHeight: 2048, pxPerMeter: 132, lit: true, theme: 'links' }),
    18: new OscSignAtlas({ name: 'LINKS 5F Signs', atlasWidth: 2048, maxAtlasHeight: 2048, pxPerMeter: 132, lit: true, theme: 'links' }),
  }

  // 1. Register shop fascia panels into their floor's atlas
  for (const s of linksMidShops) {
    const isNS = s.front === 'north' || s.front === 'south'
    const faceSpan = isNS ? s.a1 - s.a0 : s.b1 - s.b0
    const signW = Math.min(Math.max(2.6, faceSpan - 1.0), 6.4)
    const signH = s.lowIsland ? 0.34 : Math.min(0.48, s.height * 0.17)
    atlasByY[s.y].addPanel(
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

  // 2. Register flagship prop signs & specialty screen/poster art into each floor's single packed atlas!
  for (const prop of linksMidProps) {
    const atlas = atlasByY[prop.y]
    if (prop.kind === 'yodoTvDemoWall') {
      atlas.addPanel(
        `prop-${prop.id}`,
        5.8,
        0.34,
        (c, cw, ch) =>
          drawOscFascia(c, cw, ch, {
            title: prop.label ?? '4K OLED TV',
            sub: prop.sub,
            bg: '#b51724',
            fg: '#ffffff',
            subColor: '#ffe2e4',
            accent: '#181a1f',
          }),
        { texts: [prop.label ?? '4K OLED TV', prop.sub ?? ''] },
      )
    } else if (prop.kind === 'gongchaCounter') {
      atlas.addPanel(
        `prop-${prop.id}`,
        4.8,
        0.44,
        (c, cw, ch) =>
          drawOscFascia(c, cw, ch, {
            title: 'Gong cha  貢茶',
            sub: prop.sub,
            bg: '#b81d28',
            fg: '#ffffff',
            subColor: '#ffe4dc',
            accent: '#f4d28e',
          }),
        { texts: ['Gong cha', '貢茶', prop.sub ?? ''] },
      )
    } else if (prop.kind === 'abcSneakerWall') {
      atlas.addPanel(
        `prop-${prop.id}`,
        5.8,
        0.32,
        (c, cw, ch) =>
          drawOscFascia(c, cw, ch, {
            title: 'ABC-MART  GRAND STAGE',
            sub: prop.sub,
            bg: '#161719',
            fg: '#ffffff',
            subColor: '#a8e054',
            accent: '#98d840',
          }),
        { texts: ['ABC-MART GRAND STAGE', prop.sub ?? ''] },
      )
    } else if (prop.kind === 'daisoGondola') {
      atlas.addPanel(
        `prop-${prop.id}`,
        4.8,
        0.34,
        (c, cw, ch) => drawDaisoBanner(c, cw, ch, prop.sub ?? '100 YEN SHOP'),
        { texts: ['DAISO', prop.label ?? '', prop.sub ?? ''] },
      )
    } else if (prop.kind === 'mollyClawBank' || prop.kind === 'mollyArcadeRow') {
      atlas.addPanel(
        `prop-${prop.id}`,
        5.2,
        0.34,
        (c, cw, ch) =>
          drawOscFascia(c, cw, ch, {
            title: prop.label ?? 'Mollyfantasy',
            sub: prop.sub,
            bg: '#1e7a46',
            fg: '#ffffff',
            subColor: '#ffea64',
            accent: '#f6c820',
          }),
        { texts: [prop.label ?? 'Mollyfantasy', prop.sub ?? ''] },
      )
    } else if (prop.kind === 'yodoGachaBank') {
      atlas.addPanel(
        `prop-${prop.id}`,
        5.6,
        0.38,
        (c, cw, ch) =>
          drawOscFascia(c, cw, ch, {
            title: prop.label ?? 'ガチャガチャの森',
            sub: prop.sub,
            bg: '#b51724',
            fg: '#ffffff',
            subColor: '#ffe478',
            accent: '#ffd228',
          }),
        { texts: [prop.label ?? 'ガチャガチャの森', prop.sub ?? ''] },
      )
    }
  }

  // Packed floor-specific graphic screens & campaign posters (0 extra textures!)
  atlasByY[12]
    .addPanel('3f-tv-screen-0', 2.26, 1.08, (c, w, h) => drawTvDemoScreen(c, w, h, 0), { texts: ['4K OLED'] })
    .addPanel('3f-tv-screen-1', 2.26, 1.08, (c, w, h) => drawTvDemoScreen(c, w, h, 1), { texts: ['MINI-LED'] })
    .addPanel('3f-tv-screen-2', 2.26, 1.08, (c, w, h) => drawTvDemoScreen(c, w, h, 2), { texts: ['CINEMA SOUND'] })

  atlasByY[15]
    .addPanel('4f-gongcha-menu', 4.6, 0.92, drawGongchaMenuBoard, { texts: ['Gong cha MENU', 'ORIGINAL TEA', 'MILK TEA'] })
    .addPanel('4f-sneaker-poster-0', 1.64, 0.62, (c, w, h) => drawSneakerPoster(c, w, h, 0), { texts: ['GRAND STAGE'] })
    .addPanel('4f-sneaker-poster-1', 1.64, 0.62, (c, w, h) => drawSneakerPoster(c, w, h, 1), { texts: ['NEXT ALL STARS'] })

  atlasByY[18]
    .addPanel('5f-arcade-screen-0', 0.88, 0.64, (c, w, h) => drawArcadeScreen(c, w, h, 0), { texts: ['RHYTHM STAGE'] })
    .addPanel('5f-arcade-screen-1', 0.88, 0.64, (c, w, h) => drawArcadeScreen(c, w, h, 1), { texts: ['PLAY 100 YEN'] })

  // 3. Per-floor directory monoliths, seam connector banners & escalator hanging blades
  for (const y of LINKS_MID_FLOORS) {
    const atlas = atlasByY[y]
    const guide = FLOOR_GUIDE_CONTENT[y]
    const lowHeadroom = LINKS_MID_CEIL_BY_Y[y].ceilY - y < 2.9
    const seamW = lowHeadroom ? 2.6 : 3.0
    const seamH = lowHeadroom ? 0.36 : 0.44
    atlas
      .addPanel(
        `guide-${y}`,
        1.04,
        1.48,
        (c, cw, ch) => drawLinksFloorGuide(c, cw, ch, guide.code, guide.jp, guide.en, guide.items),
        { texts: ['LINKS UMEDA', 'YODOBASHI', guide.code, guide.jp] },
      )
      .addPanel(
        `seam-to-links-${y}`,
        seamW,
        seamH,
        (c, cw, ch) => drawSeamConnectorBanner(c, cw, ch, true, guide.code),
        { texts: ['LINKS UMEDA', guide.code] },
      )
      .addPanel(
        `seam-to-yodo-${y}`,
        seamW,
        seamH,
        (c, cw, ch) => drawSeamConnectorBanner(c, cw, ch, false, guide.code),
        { texts: ['ヨドバシカメラ', guide.code] },
      )

    const bladeW = lowHeadroom ? 2.2 : 2.48
    const bladeH = lowHeadroom ? 0.34 : 0.42
    for (const r of ALL_MID_AND_5F_RAMPS) {
      const isYodo = !r.id.includes('north')
      if (r.fromY === y) {
        const dst = FLOOR_LABEL_BY_Y[r.toY]
        if (dst) {
          atlas.addPanel(
            `esc-${r.id}-up`,
            bladeW,
            bladeH,
            (c, cw, ch) => drawLinksEscBlade(c, cw, ch, dst.code, dst.jp, dst.en, 'up', isYodo),
            { texts: [dst.code, dst.jp, dst.en] },
          )
        }
      }
      if (r.toY === y) {
        const dst = FLOOR_LABEL_BY_Y[r.fromY]
        if (dst) {
          atlas.addPanel(
            `esc-${r.id}-down`,
            bladeW,
            bladeH,
            (c, cw, ch) => drawLinksEscBlade(c, cw, ch, dst.code, dst.jp, dst.en, 'down', isYodo),
            { texts: [dst.code, dst.jp, dst.en] },
          )
        }
      }
    }
  }

  // 4. Build 3 Independent Per-Floor Groups + Strict Visibility Guards
  for (const y of LINKS_MID_FLOORS) {
    const floorTag = FLOOR_GUIDE_CONTENT[y].code
    const mainGroup = new T.Group()
    mainGroup.name = `LINKS Mid ${floorTag} Interior`
    const detailGroup = new T.Group()
    detailGroup.name = `LINKS Mid ${floorTag} Details`
    scene.add(mainGroup, detailGroup)

    const main = new Batch(mainGroup)
    const detail = new Batch(detailGroup)
    const atlas = atlasByY[y]

    buildDualWingFloorsAndCeilings(mainGroup, main, detail, y)
    buildPerimeterWalls(main, y)
    buildSeamTransitionBeams(main, detail, atlas, y)
    buildFloorPiers(main, detail, y)
    buildEscalatorArchitecture(main, detail, atlas, y)

    for (const s of linksMidShops) {
      if (s.y === y) buildShop(main, detail, atlas, s)
    }
    for (const prop of linksMidProps) {
      if (prop.y === y) buildProp(main, detail, atlas, prop)
    }
    for (const table of linksMidCafeTables) {
      if (table.y === y) buildCafeTableAndChairs(main, detail, table)
    }
    for (const bench of linksMidBenches) {
      if (bench.y === y) buildBench(main, bench)
    }

    main.finish(125)
    detail.finish(78)
    atlas.flush(mainGroup, 125)

    updaters.push(
      oscFloorVisibility({
        floorY: y,
        x0: 68,
        x1: 212,
        z0: -240,
        z1: -120,
        pad: 72,
        dy: 6.8,
        detailPad: 50,
        detailDy: 4.8,
      }).attach(mainGroup, detailGroup),
    )
  }

  return (p: Pos) => {
    for (const update of updaters) update(p)
  }
}
