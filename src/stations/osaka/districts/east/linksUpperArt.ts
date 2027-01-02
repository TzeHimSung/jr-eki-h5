import * as T from 'three'
import { Batch, canvas, contact, glow, label, onResetArt, random, solid, steel } from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import { inRing, localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { drawArrow, type Ink } from '../../signage/index.ts'
import {
  drawOscFascia,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
  type OscRetailPbrPalette,
} from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { hoshi } from './linksLayout.ts'
import {
  hoshiPoint,
  LINKS_CEIL_SPECS,
  LINKS_SEAM_POLYLINE,
  LINKS_UPPER_OUTLINE,
  LINKS_UPPER_RAMPS,
  RESPIRE_8F_9F_RAMPS,
  type LinksRampSpec,
} from './linksUpperCore.ts'
import {
  LINKS_6F_Y,
  LINKS_7F_Y,
  LINKS_8F_Y,
  LINKS_UPPER_CEIL_BY_Y,
  LINKS_UPPER_DIR_POS,
  LINKS_UPPER_FLOORS,
  LINKS_UPPER_WELL_CUTS,
  linksUpperBenches,
  linksUpperPiersByY,
  linksUpperPortals,
  linksUpperShops,
  linksUpperTables,
  type LinksUpperBenchSpec,
  type LinksUpperFloorY,
  type LinksUpperPortalSpec,
  type LinksUpperShopSpec,
  type LinksUpperTableSpec,
} from './linksUpperLayout.ts'

// ============================================================================
// Wave 2 Part B — LINKS UMEDA 6F–8F 4K Architectural Interior & Signage Art
//   6F (y = 22.0): ISHII SPORTS West Japan Flagship (timber-log counter wall,
//       exposed HVAC ducts, pitched camping tents, dual projection screens) +
//       ART SPORTS, FITNESS SHOP, Right-on, Levi's, Megane Ichiba.
//   7F (y = 26.0): NITORI Home Flagship (teal branding, warm oak room islands,
//       steel-framed glass dividers) + SALON de LINKS + BunBun yellow fishing
//       flagship, SUIT SQUARE, Aoyama Tailor, ASICS WALKING, REGAL, OWNDAYS, HIS.
//   8F (y = 29.5): WeWork LINKS UMEDA (black steel glazing + multicolor neon
//       sculpture), Starbucks 8F skyline lounge, Grand RESPIRE 8F kumiko portal,
//       8F<->9F RESPIRE escalator ceiling cutout, panoramic north/east/west 8F
//       skyline windows (30.05..32.15), and 2026 Refreshed LINKS DINING
//       (Benitora gold-leaf dragon screen, Unagi Nakasho kumiko & counter,
//       slatted timber ceilings, 2700K lanterns, food vitrines & noren).
//
// Quality, VRAM & Zero-Coplanar Guardrails:
//   - 3 independent per-floor T.Group pairs wired to oscFloorVisibility(pad:72, dy:4.8).
//   - 3 packed FrontSide OscSignAtlas sheets (1 per floor, <= 2048x2048, 1 draw call).
//   - Zero large glow boxes; matte finishes + thin <= 0.055 m coves + spotlights.
//   - Strictly FrontSide materials; all procedural textures & geometries disposed on resetArt().
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const orbGeo = new T.SphereGeometry(0.5, 12, 10)
const tentConeGeo = new T.ConeGeometry(0.5, 1, 6)
const domeGeo = new T.SphereGeometry(0.5, 14, 10, 0, pi * 2, 0, halfPi)

// Track dynamically created ShapeGeometry / ExtrudeGeometry for leak-free disposal
const ownedGeos: T.BufferGeometry[] = []
function trackGeo<G extends T.BufferGeometry>(geo: G): G {
  ownedGeos.push(geo)
  return geo
}

// ============================================================================
// 1. Lazily-Cached Bespoke 6F–8F Procedural PBR Materials (FrontSide Only)
// ============================================================================

interface LinksUpperMats {
  readonly polishedConcrete: T.MeshStandardMaterial
  readonly industrialCeil: T.MeshStandardMaterial
  readonly ishiiTimberLogs: T.MeshStandardMaterial
  readonly nitoriOakFloor: T.MeshStandardMaterial
  readonly diningStoneFloor: T.MeshStandardMaterial
  readonly warmPlaster: T.MeshStandardMaterial
  readonly kumikoWood: T.MeshStandardMaterial
  readonly nitoriTeal: T.MeshStandardMaterial
  readonly bunBunYellow: T.MeshStandardMaterial
  readonly starbucksGreen: T.MeshStandardMaterial
  readonly benitoraCrimson: T.MeshStandardMaterial
  readonly skylineGlazing: T.MeshStandardMaterial
  readonly foliageGreen: T.MeshStandardMaterial
}

let cachedMats: LinksUpperMats | null = null

function makeConcreteTex(seed: number, baseHex: string, lightHex: string, darkHex: string, rep = 10) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = baseHex
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 420; i++) {
      c.fillStyle = i % 2 === 0 ? lightHex : darkHex
      c.fillRect(rng() * 256, rng() * 256, 6 + rng() * 22, 4 + rng() * 14)
    }
    c.fillStyle = 'rgba(42, 46, 52, 0.22)'
    c.fillRect(0, 127, 256, 1.5)
    c.fillRect(127, 0, 1.5, 256)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(rep, rep)
  return tex
}

function makeTimberLogWallTex() {
  // Authentic stacked natural cross-cut timber log ends (6f_links_ishii_sports_counter_04.jpg)
  const rng = random(6042026)
  const tex = canvas(512, 512, (c) => {
    c.fillStyle = '#1b1612'
    c.fillRect(0, 0, 512, 512)
    // Pack organic stacked circles in staggered rows with varying diameters
    const logs: { x: number; y: number; r: number }[] = []
    for (let row = 0; row < 8; row++) {
      const cy = row * 66 + 32 + (rng() - 0.5) * 8
      let cx = (row % 2) * 26 + 24
      while (cx < 500) {
        const r = 21 + rng() * 15
        logs.push({ x: cx, y: cy, r })
        cx += r * 1.9 + 5
      }
    }
    // Fill gaps with smaller logs
    for (let i = 0; i < 45; i++) {
      logs.push({ x: rng() * 512, y: rng() * 512, r: 10 + rng() * 9 })
    }
    for (const lg of logs) {
      // Dark bark ring
      c.fillStyle = '#382a1e'
      c.beginPath()
      c.arc(lg.x, lg.y, lg.r + 2.5, 0, pi * 2)
      c.fill()
      // Pale warm cross-cut timber face
      const tone = Math.floor(rng() * 3)
      c.fillStyle = tone === 0 ? '#dec294' : tone === 1 ? '#d2b07e' : '#e4cc9f'
      c.beginPath()
      c.arc(lg.x, lg.y, lg.r, 0, pi * 2)
      c.fill()
      // Concentric growth rings
      c.strokeStyle = 'rgba(130, 92, 50, 0.34)'
      c.lineWidth = 1.2
      for (let rr = lg.r * 0.28; rr < lg.r * 0.9; rr += 4.5) {
        c.beginPath()
        c.arc(lg.x, lg.y, rr, 0, pi * 2)
        c.stroke()
      }
      // Radial seasoning crack
      if (lg.r > 18) {
        const ang = rng() * pi * 2
        c.strokeStyle = 'rgba(46, 32, 20, 0.65)'
        c.lineWidth = 1.8
        c.beginPath()
        c.moveTo(lg.x, lg.y)
        c.lineTo(lg.x + Math.cos(ang) * lg.r * 0.88, lg.y + Math.sin(ang) * lg.r * 0.88)
        c.stroke()
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 1.2)
  return tex
}

function makeOakPlankTex(seed: number, baseHex: string, repX = 1, repY = 1) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = baseHex
    c.fillRect(0, 0, 256, 256)
    const rows = 8
    const rh = 256 / rows
    for (let r = 0; r < rows; r++) {
      const y = r * rh
      c.fillStyle = r % 2 === 0 ? 'rgba(255, 244, 224, 0.14)' : 'rgba(116, 78, 40, 0.12)'
      c.fillRect(0, y, 256, rh)
      for (let k = 0; k < 6; k++) {
        c.strokeStyle = 'rgba(120, 82, 44, 0.14)'
        c.lineWidth = 1
        c.beginPath()
        const ly = y + 3 + k * (rh / 6)
        c.moveTo(0, ly)
        c.bezierCurveTo(90, ly + (rng() - 0.5) * 3, 170, ly - (rng() - 0.5) * 3, 256, ly)
        c.stroke()
      }
      c.fillStyle = 'rgba(92, 66, 38, 0.28)'
      c.fillRect(0, y, 256, 1.2)
      const joint = ((r * 83 + 40) % 210) + 20
      c.fillRect(joint, y, 1.2, rh)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(repX, repY)
  return tex
}

function makeKumikoTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#382a1e'
    c.fillRect(0, 0, 256, 256)
    c.strokeStyle = '#d4aa6e'
    c.lineWidth = 3.5
    const step = 32
    for (let i = -256; i <= 512; i += step) {
      c.beginPath()
      c.moveTo(i, 0)
      c.lineTo(i + 256, 256)
      c.stroke()
      c.beginPath()
      c.moveTo(i, 256)
      c.lineTo(i + 256, 0)
      c.stroke()
    }
    c.strokeStyle = '#b4874e'
    c.lineWidth = 2
    for (let i = 0; i <= 256; i += step) {
      c.beginPath()
      c.moveTo(i, 0)
      c.lineTo(i, 256)
      c.stroke()
      c.beginPath()
      c.moveTo(0, i)
      c.lineTo(256, i)
      c.stroke()
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 1.5)
  return tex
}

function getMats(): LinksUpperMats {
  if (cachedMats) return cachedMats
  cachedMats = {
    polishedConcrete: new T.MeshStandardMaterial({
      name: 'LINKS 6F Polished Grey Concrete',
      map: makeConcreteTex(6061, '#8c9094', 'rgba(218, 222, 228, 0.14)', 'rgba(66, 70, 76, 0.16)', 1),
      roughness: 0.42,
      metalness: 0.08,
      emissive: 0x2a2c30,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    industrialCeil: new T.MeshStandardMaterial({
      name: 'LINKS 6F Exposed Industrial Ceiling',
      color: 0x45494f,
      roughness: 0.88,
      metalness: 0.08,
      emissive: 0x1e2024,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    ishiiTimberLogs: new T.MeshStandardMaterial({
      name: 'LINKS 6F ISHII Timber Log Wall',
      map: makeTimberLogWallTex(),
      roughness: 0.72,
      metalness: 0.03,
      emissive: 0x322518,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    nitoriOakFloor: new T.MeshStandardMaterial({
      name: 'LINKS 7F-8F Warm Oak Plank Floor',
      map: makeOakPlankTex(7071, '#d4b88e', 1, 1),
      roughness: 0.56,
      metalness: 0.04,
      emissive: 0x33271a,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    diningStoneFloor: new T.MeshStandardMaterial({
      name: 'LINKS 8F Dining Stone Floor',
      map: makeConcreteTex(8081, '#cfc5b6', 'rgba(246, 240, 228, 0.18)', 'rgba(128, 118, 104, 0.14)', 1),
      roughness: 0.62,
      metalness: 0.05,
      emissive: 0x342f28,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    warmPlaster: new T.MeshStandardMaterial({
      name: 'LINKS Upper Warm Ivory Plaster',
      color: 0xeee8dc,
      roughness: 0.78,
      metalness: 0.02,
      emissive: 0x3e3a33,
      emissiveIntensity: 0.25,
      side: T.FrontSide,
    }),
    kumikoWood: new T.MeshStandardMaterial({
      name: 'LINKS 8F Kumiko Wood Lattice',
      map: makeKumikoTex(),
      roughness: 0.52,
      metalness: 0.08,
      emissive: 0x3e2d18,
      emissiveIntensity: 0.32,
      side: T.FrontSide,
    }),
    nitoriTeal: new T.MeshStandardMaterial({
      name: 'LINKS 7F NITORI Teal',
      color: 0x008f80,
      roughness: 0.38,
      metalness: 0.08,
      emissive: 0x00302b,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    bunBunYellow: new T.MeshStandardMaterial({
      name: 'LINKS 7F BunBun Vivid Yellow',
      color: 0xf4d218,
      roughness: 0.36,
      metalness: 0.12,
      emissive: 0x4a3e04,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    starbucksGreen: new T.MeshStandardMaterial({
      name: 'LINKS 8F Starbucks Deep Green',
      color: 0x1b3d31,
      roughness: 0.44,
      metalness: 0.06,
      emissive: 0x0a1c16,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    benitoraCrimson: new T.MeshStandardMaterial({
      name: 'LINKS 8F Benitora Lacquer Crimson',
      color: 0x9c1e1e,
      roughness: 0.36,
      metalness: 0.08,
      emissive: 0x360a0a,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    skylineGlazing: new T.MeshStandardMaterial({
      userData: { glazing: true },
      name: 'LINKS 8F Skyline Clear Glazing',
      color: ARCH_GLASS_COLOR,
      transparent: true,
      opacity: 0.18,
      roughness: 0.08,
      metalness: 0.3,
      depthWrite: false,
      side: T.FrontSide,
    }),
    foliageGreen: new T.MeshStandardMaterial({
      name: 'LINKS Upper Indoor Greenery',
      color: 0x3b6839,
      roughness: 0.82,
      metalness: 0.02,
      emissive: 0x142414,
      emissiveIntensity: 0.22,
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
// 2. Shape Geometry Helpers (Exact Oriented Escalator & Lift Holes)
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

function makeShapeWithHoles(ring: readonly Point[], holes: readonly (readonly Point[])[]): T.Shape {
  const outer2d: [number, number][] = ring.map(([x, z]) => [x, -z])
  const outerSign = Math.sign(signedArea2D(outer2d)) || 1
  const shape = new T.Shape(outer2d.map(([x, y]) => new T.Vector2(x, y)))
  for (const h of holes) {
    const h2d: [number, number][] = h.map(([x, z]) => [x, -z])
    // Ensure hole winding is strictly opposite to outer ring
    if (Math.sign(signedArea2D(h2d)) === outerSign) h2d.reverse()
    shape.holes.push(new T.Path(h2d.map(([x, y]) => new T.Vector2(x, y))))
  }
  return shape
}

function makeUpFloorGeo(ring: readonly Point[], holes: readonly (readonly Point[])[], tileMeters = 3.2): T.ShapeGeometry {
  const geo = trackGeo(new T.ShapeGeometry(makeShapeWithHoles(ring, holes)))
  if (tileMeters > 0) {
    const uv = geo.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
    uv.needsUpdate = true
  }
  return geo
}

function makeCeilingSlabGeo(
  ring: readonly Point[],
  holes: readonly (readonly Point[])[],
  depth = 0.09,
  tileMeters = 2.4,
): T.ExtrudeGeometry {
  const geo = trackGeo(new T.ExtrudeGeometry(makeShapeWithHoles(ring, holes), { depth, bevelEnabled: false }))
  geo.rotateX(-halfPi)
  if (tileMeters > 0) {
    const pos = geo.getAttribute('position') as T.BufferAttribute
    const uv = geo.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / tileMeters, pos.getZ(i) / tileMeters)
    uv.needsUpdate = true
  }
  return geo
}

function inAnyPoly(x: number, z: number, polys: readonly (readonly Point[])[], pad = 0): boolean {
  for (const poly of polys) {
    const ring = poly as Point[]
    if (inRing(ring, x, z)) return true
    if (pad > 0) {
      if (
        inRing(ring, x - pad, z) ||
        inRing(ring, x + pad, z) ||
        inRing(ring, x, z - pad) ||
        inRing(ring, x, z + pad)
      ) {
        return true
      }
    }
  }
  return false
}

// ============================================================================
// 3. Custom High-Res 2D Signage & Artwork Painters (Packed into OscSignAtlas)
// ============================================================================

function drawMountainLogo(c: Ink, cx: number, cy: number, r: number, circleBg: string, peakFg: string) {
  c.fillStyle = circleBg
  c.beginPath()
  c.arc(cx, cy, r, 0, pi * 2)
  c.fill()
  c.fillStyle = peakFg
  c.beginPath()
  c.moveTo(cx - r * 0.84, cy + r * 0.34)
  c.lineTo(cx - r * 0.28, cy - r * 0.56)
  c.lineTo(cx, cy - r * 0.06)
  c.lineTo(cx + r * 0.26, cy - r * 0.44)
  c.lineTo(cx + r * 0.84, cy + r * 0.34)
  c.lineTo(cx + r * 0.44, cy + r * 0.34)
  c.lineTo(cx + r * 0.26, cy + r * 0.04)
  c.lineTo(cx + r * 0.04, cy + r * 0.56)
  c.lineTo(cx - r * 0.26, cy + r * 0.06)
  c.lineTo(cx - r * 0.48, cy + r * 0.34)
  c.closePath()
  c.fill()
}

function drawIshiiLogLogoPanel(c: Ink, w: number, h: number) {
  // Iconic blue mountain circle + white lettering over cross-cut timber log pattern (6f_links_ishii_sports_counter_04.jpg)
  c.fillStyle = '#201914'
  c.fillRect(0, 0, w, h)
  const rng = random(6401)
  for (let i = 0; i < 64; i++) {
    const lx = rng() * w
    const ly = rng() * h
    const lr = h * (0.1 + rng() * 0.09)
    c.fillStyle = '#3b2c1f'
    c.beginPath()
    c.arc(lx, ly, lr + 2, 0, pi * 2)
    c.fill()
    c.fillStyle = i % 2 === 0 ? '#dab988' : '#cfa876'
    c.beginPath()
    c.arc(lx, ly, lr, 0, pi * 2)
    c.fill()
  }
  drawMountainLogo(c, w * 0.19, h * 0.5, h * 0.4, '#007be0', '#ffffff')
  c.save()
  c.shadowColor = 'rgba(0, 0, 0, 0.72)'
  c.shadowBlur = 14
  c.shadowOffsetY = 4
  label(c, '石井スポーツ', w * 0.62, h * 0.39, h * 0.36, '#ffffff', 850, 'center', w * 0.62)
  label(c, 'ISHII SPORTS', w * 0.62, h * 0.74, h * 0.22, '#f2f7fc', 740, 'center', w * 0.56)
  c.restore()
}

function drawIshiiEntrancePillarSign(c: Ink, w: number, h: number) {
  // Dark charcoal entrance feature wall with crisp white circular mountain emblem (6f_links_ishii_sports_01.jpg)
  c.fillStyle = '#232528'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(w * 0.5, h * 0.36, h * 0.25, 0, pi * 2)
  c.fill()
  drawMountainLogo(c, w * 0.5, h * 0.36, h * 0.2, '#232528', '#ffffff')
  label(c, '石井スポーツ', w * 0.5, h * 0.74, h * 0.14, '#ffffff', 850, 'center', w * 0.86)
  label(c, 'ISHII SPORTS', w * 0.5, h * 0.89, h * 0.085, '#dce2ea', 700, 'center', w * 0.76)
}

function drawIshiiProjectionScreen(c: Ink, w: number, h: number) {
  // Dual-projector alpine sunrise vista screen (6f_links_ishii_sports_03.jpg)
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#c8d6e2')
  g.addColorStop(0.45, '#e8e4d4')
  g.addColorStop(0.75, '#7e7660')
  g.addColorStop(1, '#4c4c38')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  // Soft sunrise glow
  const sun = c.createRadialGradient(w * 0.72, h * 0.42, 4, w * 0.72, h * 0.42, h * 0.55)
  sun.addColorStop(0, 'rgba(255, 250, 224, 0.92)')
  sun.addColorStop(0.5, 'rgba(255, 232, 180, 0.32)')
  sun.addColorStop(1, 'rgba(255, 232, 180, 0)')
  c.fillStyle = sun
  c.fillRect(0, 0, w, h)
  // Layered alpine mountain ridge silhouette
  c.fillStyle = 'rgba(72, 74, 62, 0.72)'
  c.beginPath()
  c.moveTo(0, h)
  c.lineTo(0, h * 0.62)
  c.lineTo(w * 0.22, h * 0.44)
  c.lineTo(w * 0.42, h * 0.58)
  c.lineTo(w * 0.65, h * 0.48)
  c.lineTo(w * 0.85, h * 0.62)
  c.lineTo(w, h * 0.54)
  c.lineTo(w, h)
  c.closePath()
  c.fill()
  // Translucent white mountain circle emblem & brand text
  c.save()
  c.globalAlpha = 0.84
  c.strokeStyle = '#ffffff'
  c.lineWidth = h * 0.04
  c.beginPath()
  c.arc(w * 0.5, h * 0.38, h * 0.23, 0, pi * 2)
  c.stroke()
  drawMountainLogo(c, w * 0.5, h * 0.38, h * 0.19, 'rgba(255,255,255,0.16)', '#ffffff')
  c.restore()
  label(c, '石井スポーツ', w * 0.5, h * 0.76, h * 0.15, '#ffffff', 820, 'center', w * 0.5)
  label(c, 'ISHII SPORTS · ALPINE & OUTDOOR', w * 0.5, h * 0.91, h * 0.075, '#f2f0e4', 640, 'center', w * 0.65)
}

function drawNitoriHeroSign(c: Ink, w: number, h: number) {
  // Authentic NITORI teal square badge + bold white NITORI (7f_links_nitori_01.jpg)
  c.fillStyle = '#2c2620'
  c.fillRect(0, 0, w, h)
  const sq = Math.round(h * 0.78)
  const sx = Math.round(w * 0.07)
  const sy = Math.round((h - sq) * 0.5)
  c.fillStyle = '#008f80'
  c.fillRect(sx, sy, sq, sq)
  c.strokeStyle = '#ffffff'
  c.lineWidth = Math.max(2, Math.round(h * 0.025))
  c.strokeRect(sx + 3, sy + 3, sq - 6, sq - 6)
  label(c, 'ニトリ', sx + sq * 0.5, sy + sq * 0.4, sq * 0.34, '#ffffff', 850, 'center', sq * 0.86)
  label(c, 'NITORI', sx + sq * 0.5, sy + sq * 0.76, sq * 0.2, '#ffffff', 760, 'center', sq * 0.86)
  label(c, 'NITORI', w * 0.58, h * 0.52, h * 0.64, '#ffffff', 900, 'center', w * 0.66)
}

function drawWeWorkHeroSign(c: Ink, w: number, h: number) {
  c.fillStyle = '#141518'
  c.fillRect(0, 0, w, h)
  c.font = `700 ${Math.round(h * 0.62)}px Georgia, "Times New Roman", serif`
  c.fillStyle = '#ffffff'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('wework', w * 0.5, h * 0.52, w * 0.84)
}

function drawRespirePortalSign(c: Ink, w: number, h: number) {
  // Warm bronze/charcoal Hotel Hankyu RESPIRE header with crescent mark (2f_respire_entrance_kumiko_01.jpg)
  c.fillStyle = '#2c2520'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#c8a464'
  c.fillRect(0, 0, w, Math.max(3, Math.round(h * 0.06)))
  c.fillRect(0, h - Math.max(3, Math.round(h * 0.06)), w, Math.max(3, Math.round(h * 0.06)))
  // Iconic golden crescent moon mark
  const cx = w * 0.11
  const cy = h * 0.5
  const r = h * 0.3
  c.fillStyle = '#e8cf96'
  c.beginPath()
  c.arc(cx, cy, r, 0, pi * 2)
  c.fill()
  c.fillStyle = '#2c2520'
  c.beginPath()
  c.arc(cx - r * 0.42, cy - r * 0.06, r * 0.82, 0, pi * 2)
  c.fill()
  label(c, 'Hotel Hankyu RESPIRE OSAKA', w * 0.55, h * 0.39, h * 0.34, '#ffffff', 720, 'center', w * 0.76)
  label(c, 'ホテル阪急レスパイア大阪 8F 入口 · 9F ロビー・日本庭園直通', w * 0.55, h * 0.76, h * 0.19, '#e6cf9c', 580, 'center', w * 0.76)
}

function drawRespireWayfinderSign(c: Ink, w: number, h: number) {
  c.fillStyle = '#28221d'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#cfa866'
  c.fillRect(0, 0, w, Math.max(3, Math.round(h * 0.08)))
  label(c, '9F RESPIRE ロビー・日本庭園', w * 0.44, h * 0.38, h * 0.28, '#ffffff', 760, 'center', w * 0.76)
  label(c, '8F↔9F ホテル直通エスカレーター · EXPRESS', w * 0.44, h * 0.74, h * 0.17, '#e2c994', 560, 'center', w * 0.76)
  drawArrow(c, w * 0.9, h * 0.52, h * 0.46, 'upRight', '#f2d488')
}

function drawBenitoraDragonScreen(c: Ink, w: number, h: number) {
  // Multi-panel antique gold-leaf Chinese ink dragon folding screen (8f_links_dining_benitora_02.jpg)
  const rng = random(8802)
  c.fillStyle = '#9c8646'
  c.fillRect(0, 0, w, h)
  // Antique gold-leaf tiled patina squares
  const cols = 28
  const rows = 8
  const cw = w / cols
  const ch = h / rows
  for (let gx = 0; gx < cols; gx++) {
    for (let gy = 0; gy < rows; gy++) {
      const v = rng()
      c.fillStyle = v < 0.33 ? '#b89f54' : v < 0.66 ? '#9a823e' : '#c6ae62'
      c.fillRect(gx * cw + 1, gy * ch + 1, cw - 2, ch - 2)
      if (rng() < 0.35) {
        c.fillStyle = 'rgba(78, 56, 26, 0.22)'
        c.fillRect(gx * cw + 2, gy * ch + 2, cw * 0.6, ch * 0.6)
      }
    }
  }
  // Swirling sumi-ink dragon coils & clouds across central panels
  c.save()
  c.strokeStyle = 'rgba(34, 28, 18, 0.72)'
  c.lineCap = 'round'
  c.lineWidth = h * 0.11
  c.beginPath()
  c.moveTo(w * 0.18, h * 0.78)
  c.bezierCurveTo(w * 0.32, h * 0.18, w * 0.44, h * 0.88, w * 0.58, h * 0.32)
  c.bezierCurveTo(w * 0.7, h * 0.08, w * 0.76, h * 0.68, w * 0.88, h * 0.46)
  c.stroke()
  // Golden scale highlights along spine
  c.strokeStyle = 'rgba(244, 218, 134, 0.72)'
  c.lineWidth = h * 0.032
  c.setLineDash([h * 0.04, h * 0.03])
  c.stroke()
  c.setLineDash([])
  // Dragon head & whisker flourish near center-left
  c.fillStyle = '#241e14'
  c.beginPath()
  c.ellipse(w * 0.48, h * 0.38, h * 0.16, h * 0.12, -0.25, 0, pi * 2)
  c.fill()
  c.fillStyle = '#f8e294'
  c.beginPath()
  c.arc(w * 0.44, h * 0.35, h * 0.032, 0, pi * 2)
  c.fill()
  c.restore()
  // Left parchment culinary calligraphy strip
  c.fillStyle = '#bfa670'
  c.fillRect(0, 0, w * 0.11, h)
  label(c, '炒・焼・煮・蒸', w * 0.055, h * 0.36, h * 0.11, '#322618', 700, 'center', w * 0.095)
  label(c, '紅虎餃子房', w * 0.055, h * 0.64, h * 0.11, '#7a1c14', 760, 'center', w * 0.095)
  // 8 vertical folding-screen panel seams
  c.fillStyle = 'rgba(24, 18, 12, 0.68)'
  for (let p = 1; p < 8; p++) c.fillRect((p / 8) * w - 1.5, 0, 3, h)
}

function drawBenitoraVitrineArt(c: Ink, w: number, h: number) {
  // 4 illuminated signature dish banners + 3 sample rows (8f_links_dining_benitora_01.jpg)
  c.fillStyle = '#1e1915'
  c.fillRect(0, 0, w, h)
  const dishes = [
    { name: '五目炒飯', bg: '#c87e28' },
    { name: '黒胡麻担々麺', bg: '#a8221c' },
    { name: '海老雲呑麺', bg: '#d49a38' },
    { name: '鉄鍋大餃子', bg: '#c44620' },
  ]
  const pw = w / 4
  dishes.forEach((d, i) => {
    c.fillStyle = d.bg
    c.fillRect(i * pw + 4, 4, pw - 8, h * 0.36)
    label(c, d.name, i * pw + pw * 0.5, h * 0.22, h * 0.12, '#fff9ec', 820, 'center', pw - 14)
  })
  // Sample dish rows
  for (let row = 0; row < 3; row++) {
    const ry = h * (0.46 + row * 0.18)
    c.fillStyle = '#3c3228'
    c.fillRect(6, ry + h * 0.11, w - 12, 3)
    for (let col = 0; col < 7; col++) {
      const cx = (col + 0.5) * (w / 7)
      c.fillStyle = '#f2ede2'
      c.beginPath()
      c.ellipse(cx, ry + h * 0.06, w * 0.055, h * 0.048, 0, 0, pi * 2)
      c.fill()
      c.fillStyle = (row + col) % 3 === 0 ? '#c84220' : (row + col) % 3 === 1 ? '#d89b32' : '#58823c'
      c.beginPath()
      c.ellipse(cx, ry + h * 0.052, w * 0.038, h * 0.032, 0, 0, pi * 2)
      c.fill()
    }
  }
}

function drawNakashoSign(c: Ink, w: number, h: number) {
  // Crisp ivory plaster, glowing horizontal bars & sculptural black brush calligraphy (8f_links_dining_nakasho_01.jpg)
  c.fillStyle = '#f4efe6'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#fff9ee'
  for (let i = 0; i < 4; i++) {
    c.fillRect(w * 0.08, h * (0.2 + i * 0.18), w * 0.84, Math.max(4, h * 0.07))
  }
  c.strokeStyle = '#d4cbb8'
  c.lineWidth = 2
  c.strokeRect(w * 0.08, h * 0.16, w * 0.84, h * 0.68)
  label(c, 'うなぎの中庄', w * 0.48, h * 0.52, h * 0.56, '#1a1816', 900, 'center', w * 0.78)
  // Traditional red hanko seal
  c.fillStyle = '#b82420'
  c.fillRect(w * 0.86, h * 0.62, h * 0.18, h * 0.18)
  label(c, '中', w * 0.86 + h * 0.09, h * 0.71, h * 0.11, '#fff6ec', 700, 'center')
}

function drawStarbucksEmblem(c: Ink, w: number, h: number) {
  c.fillStyle = '#1b3b30'
  c.fillRect(0, 0, w, h)
  const r = Math.min(w, h) * 0.42
  c.fillStyle = '#00704a'
  c.beginPath()
  c.arc(w * 0.5, h * 0.5, r, 0, pi * 2)
  c.fill()
  c.strokeStyle = '#ffffff'
  c.lineWidth = r * 0.08
  c.beginPath()
  c.arc(w * 0.5, h * 0.5, r * 0.88, 0, pi * 2)
  c.stroke()
  label(c, 'STARBUCKS', w * 0.5, h * 0.44, r * 0.3, '#ffffff', 850, 'center', r * 1.48)
  label(c, 'COFFEE', w * 0.5, h * 0.64, r * 0.24, '#e4f4ec', 740, 'center', r * 1.3)
}

function drawLinksEscBlade(c: Ink, w: number, h: number, floorCode: string, jp: string, en: string, dir: 'up' | 'down', respire = false) {
  c.fillStyle = respire ? '#2a231e' : '#1d2026'
  c.fillRect(0, 0, w, h)
  c.fillStyle = respire ? '#d4b26e' : '#c81c28'
  c.fillRect(0, 0, w, Math.max(3, Math.round(h * 0.08)))
  const bw = Math.round(h * 0.94)
  c.fillStyle = respire ? '#3c3228' : '#b51624'
  c.fillRect(Math.round(h * 0.1), Math.round(h * 0.16), bw, Math.round(h * 0.68))
  label(c, floorCode, h * 0.1 + bw * 0.5, h * 0.52, h * 0.42, '#ffffff', 820, 'center', bw * 0.84)
  const tx = h * 0.24 + bw
  const maxW = w - tx - h * 0.92
  label(c, jp, tx, h * 0.39, h * 0.27, '#ffffff', 720, 'left', maxW)
  label(c, en, tx, h * 0.74, h * 0.18, respire ? '#e6cf98' : '#cfd4dc', 540, 'left', maxW)
  drawArrow(c, w - h * 0.46, h * 0.52, h * 0.44, dir === 'up' ? 'upRight' : 'downRight', respire ? '#f2d488' : '#ffd400')
}

function drawFloorDirectory(
  c: Ink,
  w: number,
  h: number,
  floorCode: string,
  jpTitle: string,
  enTitle: string,
  items: readonly string[],
) {
  c.fillStyle = '#f6f3ec'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#1e2024'
  c.fillRect(0, 0, w, h * 0.21)
  c.fillStyle = '#b51624'
  c.fillRect(0, h * 0.21, w, Math.max(4, Math.round(h * 0.02)))
  label(c, 'LINKS UMEDA', w * 0.5, h * 0.072, h * 0.044, '#e6c88c', 760, 'center', w * 0.86)
  label(c, `${floorCode}  ${jpTitle}`, w * 0.5, h * 0.135, h * 0.052, '#ffffff', 800, 'center', w * 0.9)
  label(c, enTitle, w * 0.5, h * 0.185, h * 0.026, '#d0d4dc', 540, 'center', w * 0.9)
  const startY = h * 0.29
  const stepY = (h * 0.65) / Math.max(1, items.length)
  items.forEach((line, idx) => {
    const ly = startY + idx * stepY
    c.fillStyle = '#b51624'
    c.fillRect(w * 0.06, ly - h * 0.012, w * 0.022, h * 0.024)
    label(c, line, w * 0.11, ly, h * 0.036, '#1e2024', 640, 'left', w * 0.84)
    if (idx < items.length - 1) {
      c.fillStyle = '#ded8cc'
      c.fillRect(w * 0.06, ly + stepY * 0.5, w * 0.88, 1.5)
    }
  })
}

// ============================================================================
// 4. Floor Shell, Ceilings, Exposed Ducts, Timber Slats & 8F Skyline Windows
// ============================================================================

function buildFloorShell(
  mainGroup: T.Group,
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  mats: LinksUpperMats,
  y: LinksUpperFloorY,
) {
  const { ceilY } = LINKS_UPPER_CEIL_BY_Y[y]
  const wells = LINKS_UPPER_WELL_CUTS[y]

  // 1) Main Floor Overlay (y + 0.024) with exact navBake-aligned escalator & lift holes
  const floorMat =
    y === LINKS_6F_Y ? mats.polishedConcrete : y === LINKS_7F_Y ? mats.nitoriOakFloor : mats.diningStoneFloor
  const floorGeo = makeUpFloorGeo(LINKS_UPPER_OUTLINE, wells.floorHoles, y === LINKS_7F_Y ? 2.6 : 3.4)
  floorGeo.rotateX(-halfPi)
  const floorMesh = new T.Mesh(floorGeo, floorMat)
  floorMesh.name = `LINKS ${y} Floor Overlay`
  floorMesh.position.y = y + 0.024
  floorMesh.receiveShadow = true
  floorMesh.userData.drawDistance = 125
  mainGroup.add(floorMesh)

  // Floor Zone Inlays (strictly disjoint at y + 0.036, thick 0.006 -> bottom y + 0.033!)
  if (y === LINKS_6F_Y) {
    // 6F ISHII SPORTS warm oak plank camping deck zone (6f_links_ishii_sports_02.jpg)
    const [cx, cz] = hoshiPoint(10.5, -9.6)
    main.block(cx, y + 0.036, cz, 28.0, 0.006, 7.2, 0xf8eedf, pbr.warmOak, hoshi.yaw)
    // 6F ART SPORTS red running-track corridor inlay along south boulevard
    main.block(112.0, y + 0.036, -138.0, 44.0, 0.006, 1.8, 0xb8382c, solid)
    main.block(112.0, y + 0.041, -138.0, 43.4, 0.003, 0.06, 0xf6f4ee, solid)
  } else if (y === LINKS_7F_Y) {
    // 7F SALON de LINKS serene ivory travertine zone at west end
    const [sx, sz] = hoshiPoint(-41.0, -4.5)
    main.block(sx, y + 0.036, sz, 24.0, 0.006, 15.0, 0xf8f4ec, pbr.travertine, hoshi.yaw)
  } else {
    // 8F North Wing warm oak promenade along WeWork / Starbucks / RESPIRE approach
    const [wx, wz] = hoshiPoint(2.0, -1.0)
    main.block(wx, y + 0.036, wz, 76.0, 0.006, 4.6, 0xffffff, pbr.warmOak, hoshi.yaw)
    // 8F RESPIRE Portal stone foyer carpet
    const [rx, rz] = hoshiPoint(-39.5, 4.0)
    main.block(rx, y + 0.036, rz, 14.0, 0.006, 6.2, 0xf8f4ec, pbr.champagneLimestone, hoshi.yaw)
    // 8F Benitora walk-in herringbone wood floor inlay
    main.block(87.8, y + 0.036, -128.4, 14.6, 0.006, 3.0, 0xffffff, pbr.warmOak)
  }

  // 2) Solid Extruded Ceiling Slab [ceilY .. ceilY + 0.09] with oriented escalator & lift cutouts!
  //    On 8F, wells.ceilHoles cuts RESPIRE_8F_9F_RAMPS cleanly out of the 8F ceiling!
  const plaster = archPlasterMat()
  const jr = jrPbr()
  const ceilGeo = makeCeilingSlabGeo(LINKS_UPPER_OUTLINE, wells.ceilHoles, 0.09, y === LINKS_6F_Y ? 3.2 : 2.4)
  const ceilMat = y === LINKS_6F_Y ? mats.industrialCeil : plaster
  const ceilMesh = new T.Mesh(ceilGeo, ceilMat)
  ceilMesh.name = `LINKS ${y} Ceiling Slab`
  ceilMesh.position.y = ceilY
  ceilMesh.receiveShadow = true
  ceilMesh.userData.drawDistance = 125
  mainGroup.add(ceilMesh)

  // 3) Architectural Perimeter Interior Walls along LINKS_UPPER_OUTLINE (inset 0.08 m)
  //    Edges 28..44 = North Tower East + North + West perimeter (8F has open 30.05..32.15 skyline windows!)
  const wallH = ceilY - y - 0.04
  const ring = LINKS_UPPER_OUTLINE as Point[]
  const glassMat = archGlass()
  wallRuns(ring, (x, z, yaw, len, i) => {
    const isNorthTowerOuter = i >= 28 && i <= 44
    // Inward normal (+v points inside outline because wallRuns computes outward yaw on CW/CCW check; verify!)
    // Use point test to guarantee we nudge 0.08 m INWARD inside LINKS_UPPER_OUTLINE
    const [txA, tzA] = localPoint(x, z, yaw, 0, 0.14)
    const inwardSign = inRing(ring, txA, tzA) ? 1 : -1
    const [wx, wz] = localPoint(x, z, yaw, 0, inwardSign * 0.08)
    const segLen = Math.max(0.1, len - 0.04)

    if (y === LINKS_8F_Y && isNorthTowerOuter) {
      // 8F PANORAMIC SKYLINE WINDOWS (30.05 .. 32.15 aligned with linksTower.ts annexBay!)
      // Low sill kneewall [29.53 .. 30.05]
      main.block(wx, y + 0.29, wz, segLen, 0.52, 0.12, 0xffffff, pbr.darkCharcoalFrame, yaw)
      // Bronze window sill cap [30.054 .. 30.094]
      main.block(wx, 30.074, wz, segLen - 0.02, 0.04, 0.16, 0xffffff, pbr.brushedBronze, yaw)
      // Upper window header soffit [32.15 .. 32.63]
      main.block(wx, 32.39, wz, segLen, 0.48, 0.14, 0xffffff, pbr.darkCharcoalFrame, yaw)
      // Thin warm pelmet cove [32.11 .. 32.142]
      const [gx, gz] = localPoint(wx, wz, yaw, 0, inwardSign * 0.08)
      detail.block(gx, 32.126, gz, Math.max(0.08, segLen - 0.12), 0.032, 0.03, 0xffe4b4, glow, yaw)
      // Recessed neutral architectural skyline glazing [30.10 .. 32.10] (open Osaka night skyline!)
      main.block(wx, 31.1, wz, segLen - 0.06, 2.0, 0.024, ARCH_GLASS_COLOR, glassMat, yaw)
      // Slender dark-charcoal vertical mullions every ~2.7 m
      const bays = Math.max(1, Math.round(segLen / 2.7))
      for (let b = 0; b <= bays; b++) {
        const u = (b / bays - 0.5) * (segLen - 0.08)
        const [mx, mz] = localPoint(wx, wz, yaw, u, 0)
        detail.block(mx, 31.1, mz, 0.065, 2.02, 0.11, 0xffffff, pbr.darkCharcoalFrame, yaw)
      }
    } else {
      // Clean interior perimeter wall (disjoint baseboard [0.03..0.17] + main wall [0.174..ceilY-0.02])
      const mainWallMat =
        y === LINKS_6F_Y && isNorthTowerOuter
          ? mats.industrialCeil
          : y === LINKS_8F_Y
            ? pbr.walnut
            : plaster
      const mainWallTint = y === LINKS_8F_Y ? 0xf2eae0 : y === LINKS_7F_Y ? 0xf5f1e8 : 0xffffff
      main.block(wx, y + 0.1, wz, segLen, 0.14, 0.12, 0xffffff, pbr.darkCharcoalFrame, yaw)
      const upperH = Math.max(0.4, wallH - 0.18)
      main.block(wx, y + 0.176 + upperH * 0.5, wz, segLen, upperH, 0.1, mainWallTint, mainWallMat, yaw)
    }
  })

  // 4) Architectural Seam Beam along LINKS_SEAM_POLYLINE (warm LINKS North vs South Wing transition)
  for (let i = 0; i < LINKS_SEAM_POLYLINE.length - 1; i++) {
    const [x0, z0] = LINKS_SEAM_POLYLINE[i]
    const [x1, z1] = LINKS_SEAM_POLYLINE[i + 1]
    const len = Math.hypot(x1 - x0, z1 - z0)
    const yaw = Math.atan2(z0 - z1, x1 - x0)
    const mx = (x0 + x1) * 0.5
    const mz = (z0 + z1) * 0.5
    // Skip beam segment if it crosses an escalator ceiling hole
    if (inAnyPoly(mx, mz, wells.ceilHoles, 1.4)) continue
    main.block(mx, ceilY - 0.12, mz, len - 0.6, 0.18, 0.24, 0xffffff, y === LINKS_6F_Y ? pbr.darkCharcoalFrame : pbr.warmOak, yaw)
    detail.block(mx, ceilY - 0.228, mz, len - 1.0, 0.028, 0.046, 0xffe8c0, glow, yaw)
  }

  // 5) Floor-Specific Ceiling Architecture & Spotlights (strictly outside ceilHoles & <= 0.055 m glow!)
  const skipHoles = [...wells.ceilHoles, ...wells.floorHoles]
  if (y === LINKS_6F_Y) {
    // 6F North Wing ISHII SPORTS: Exposed galvanized round HVAC ducts + matte-black lighting track rails & spotlights!
    for (const hv of [-10.5, -5.2, 0.2, 6.2]) {
      for (let u = -48; u <= 42; u += 10) {
        const [ax, az] = hoshiPoint(u, hv)
        const [bx, bz] = hoshiPoint(u + 9.2, hv)
        const mx = (ax + bx) * 0.5
        const mz = (az + bz) * 0.5
        if (!inRing(ring, mx, mz) || inAnyPoly(mx, mz, skipHoles, 1.8)) continue
        // Cylindrical metallic HVAC duct hung cleanly 0.26 m below exposed ceiling
        detail.pipe(ax, ceilY - 0.26, az, bx, ceilY - 0.26, bz, 0.24, 0xb8bec4)
      }
    }
    // Continuous recessed matte-black lighting tracks carrying 6F North Wing spotlights
    for (const hv of [-8.0, -1.5, 4.5]) {
      for (let u = -46; u <= 42; u += 14.0) {
        const [tx, tz] = hoshiPoint(u + 5.5, hv)
        if (!inRing(ring, tx, tz) || inAnyPoly(tx, tz, skipHoles, 1.8)) continue
        main.block(tx, ceilY - 0.04, tz, 11.4, 0.044, 0.09, 0xffffff, pbr.darkCharcoalFrame, hoshi.yaw)
      }
    }
    // Crisp track-light spotlights across 6F (North & South)
    for (let u = -46; u <= 48; u += 7.0) {
      for (const hv of [-8.0, -1.5, 4.5]) {
        const [sx, sz] = hoshiPoint(u, hv)
        if (!inRing(ring, sx, sz) || inAnyPoly(sx, sz, skipHoles, 1.5)) continue
        detail.block(sx, ceilY - 0.14, sz, 0.14, 0.15, 0.14, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
        detail.block(sx, ceilY - 0.232, sz, 0.11, 0.024, 0.11, 0xfff6e0, glow, 0, 0, 0, cylGeo)
      }
    }
    for (let x = 84; x <= 194; x += 8.0) {
      for (let z = -176; z <= -132; z += 8.0) {
        if (!inRing(ring, x, z) || inAnyPoly(x, z, skipHoles, 1.6)) continue
        detail.block(x, ceilY - 0.11, z, 0.15, 0.14, 0.15, 0xffffff, pbr.brushedAluminum, 0, 0, 0, cylGeo)
        detail.block(x, ceilY - 0.194, z, 0.12, 0.024, 0.12, 0xfff5de, glow, 0, 0, 0, cylGeo)
      }
    }
  } else if (y === LINKS_7F_Y) {
    // 7F NITORI: Stepped matte-plaster soffit framing beams + warm perimeter coves over model room islands
    for (const hv of [-12.2, -6.2, 1.0]) {
      for (let u = -22; u <= 42; u += 12) {
        const [mx, mz] = hoshiPoint(u + 5.5, hv)
        if (!inRing(ring, mx, mz) || inAnyPoly(mx, mz, skipHoles, 1.8)) continue
        main.block(mx, ceilY - 0.1, mz, 11.2, 0.12, 0.22, 0xf5f1e8, plaster, hoshi.yaw)
        detail.block(mx, ceilY - 0.178, mz, 10.6, 0.022, 0.042, 0xffeacc, glow, hoshi.yaw)
      }
    }
    // Recessed matte-black lighting tracks along 7F North Wing showrooms
    for (const hv of [-9.5, -2.5, 4.5]) {
      for (let u = -46; u <= 40; u += 14.4) {
        const [tx, tz] = hoshiPoint(u + 5.8, hv)
        if (!inRing(ring, tx, tz) || inAnyPoly(tx, tz, skipHoles, 1.8)) continue
        main.block(tx, ceilY - 0.032, tz, 11.4, 0.036, 0.09, 0xffffff, pbr.darkCharcoalFrame, hoshi.yaw)
      }
    }
    // Warm recessed LED downlight cans across 7F
    for (let u = -48; u <= 48; u += 7.2) {
      for (const hv of [-9.5, -2.5, 4.5]) {
        const [sx, sz] = hoshiPoint(u, hv)
        if (!inRing(ring, sx, sz) || inAnyPoly(sx, sz, skipHoles, 1.5)) continue
        detail.block(sx, ceilY - 0.072, sz, 0.14, 0.044, 0.14, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
        detail.block(sx, ceilY - 0.108, sz, 0.11, 0.022, 0.11, 0xfff0d0, glow, 0, 0, 0, cylGeo)
      }
    }
    for (let x = 84; x <= 194; x += 8.0) {
      for (let z = -176; z <= -132; z += 8.0) {
        if (!inRing(ring, x, z) || inAnyPoly(x, z, skipHoles, 1.6)) continue
        detail.block(x, ceilY - 0.06, z, 0.16, 0.06, 0.16, 0xffffff, pbr.brushedAluminum, 0, 0, 0, cylGeo)
        detail.block(x, ceilY - 0.104, z, 0.12, 0.022, 0.12, 0xfff2d6, glow, 0, 0, 0, cylGeo)
      }
    }
  } else {
    // 8F LINKS DINING South Wing: Warm slatted architectural timber ceiling strips + 2700K hanging lanterns!
    for (let x = 84; x <= 188; x += 3.2) {
      for (const zBand of [-138.0, -165.0] as const) {
        if (!inRing(ring, x, zBand) || inAnyPoly(x, zBand, skipHoles, 1.8)) continue
        main.block(x, ceilY - 0.11, zBand, 0.16, 0.14, 6.2, 0xffffff, jr.architecturalWood)
      }
    }
    // 8F North Wing WeWork & RESPIRE Corridor warm slatted architectural timber ceiling soffit
    for (let u = -42; u <= 46; u += 2.8) {
      const [sx, sz] = hoshiPoint(u, -1.0)
      if (!inRing(ring, sx, sz) || inAnyPoly(sx, sz, skipHoles, 2.0)) continue
      main.block(sx, ceilY - 0.1, sz, 0.16, 0.12, 4.4, 0xf8eedf, jr.architecturalWood, hoshi.yaw)
    }
    // 8F 2700K Warm Hanging Dining Street Lanterns along Main Boulevards
    for (let x = 86; x <= 182; x += 9.6) {
      for (const z of [-138.0, -165.5]) {
        if (!inRing(ring, x, z) || inAnyPoly(x, z, skipHoles, 2.0)) continue
        detail.block(x, ceilY - 0.28, z, 0.024, 0.42, 0.024, 0xffffff, pbr.darkCharcoalFrame)
        detail.block(x, ceilY - 0.56, z, 0.34, 0.24, 0.34, 0xffd796, glow, 0, 0, 0, orbGeo)
        detail.block(x, ceilY - 0.42, z, 0.16, 0.04, 0.16, 0xffffff, pbr.walnut, 0, 0, 0, cylGeo)
        detail.block(x, ceilY - 0.7, z, 0.14, 0.04, 0.14, 0xffffff, pbr.walnut, 0, 0, 0, cylGeo)
      }
    }
    // 8F North Wing recessed matte-black lighting tracks + warm spotlight cans
    for (const hv of [-11.5, 1.5]) {
      for (let u = -45; u <= 38; u += 15.0) {
        const [tx, tz] = hoshiPoint(u + 6.0, hv)
        if (!inRing(ring, tx, tz) || inAnyPoly(tx, tz, skipHoles, 2.0)) continue
        main.block(tx, ceilY - 0.032, tz, 11.8, 0.036, 0.09, 0xffffff, pbr.darkCharcoalFrame, hoshi.yaw)
      }
    }
    for (let u = -46; u <= 46; u += 7.5) {
      for (const hv of [-11.5, 1.5]) {
        const [sx, sz] = hoshiPoint(u, hv)
        if (!inRing(ring, sx, sz) || inAnyPoly(sx, sz, skipHoles, 1.8)) continue
        detail.block(sx, ceilY - 0.078, sz, 0.14, 0.056, 0.14, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
        detail.block(sx, ceilY - 0.122, sz, 0.1, 0.022, 0.1, 0xffe4b0, glow, 0, 0, 0, cylGeo)
      }
    }
  }
}

// ============================================================================
// 5. Structural Piers, Escalator Soffit Ribs & Overhead Wayfinding Blades
// ============================================================================

const FLOOR_BLADE_META: Readonly<Record<number, { readonly code: string; readonly jp: string; readonly en: string; readonly respire?: boolean }>> = {
  18: { code: '5F', jp: 'DAISO・モーリーファンタジー・ホビー', en: 'DAISO · Mollyfantasy · Hobby & Books' },
  22: { code: '6F', jp: '石井スポーツ・ART SPORTS', en: 'ISHII SPORTS · ART SPORTS · Outdoor' },
  26: { code: '7F', jp: 'ニトリ・SALON de LINKS・釣具', en: 'NITORI · SALON de LINKS · BunBun · Suits' },
  29.5: { code: '8F', jp: 'LINKS DINING・WeWork・ホテル入口', en: 'LINKS DINING · WeWork · RESPIRE Portal' },
  33: { code: '9F', jp: 'RESPIRE ロビー・日本庭園・CUÓCA', en: 'RESPIRE Sky Lobby · Garden · CUÓCA', respire: true },
}

function buildPiersAndEscalatorSigns(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  mats: LinksUpperMats,
  y: LinksUpperFloorY,
) {
  const { ceilY } = LINKS_UPPER_CEIL_BY_Y[y]
  const plaster = archPlasterMat()
  const colH = ceilY - y - 0.24
  const pierMat = y === LINKS_6F_Y ? mats.polishedConcrete : y === LINKS_7F_Y ? plaster : pbr.walnut
  const pierTint = y === LINKS_8F_Y ? 0xf2e6d8 : y === LINKS_7F_Y ? 0xf5f1e8 : 0xffffff

  for (const [px, pz] of linksUpperPiersByY[y]) {
    // Grounded plinth [y+0.028..y+0.168], main column [y+0.172..ceilY-0.068], thin bronze capital [ceilY-0.064..ceilY-0.02]
    main.block(px, y + 0.098, pz, 0.94, 0.14, 0.94, 0xffffff, pbr.darkCharcoalFrame)
    main.block(px, y + 0.172 + colH * 0.5, pz, 0.88, colH, 0.88, pierTint, pierMat)
    detail.block(px, ceilY - 0.042, pz, 0.92, 0.044, 0.92, 0xffffff, pbr.brushedBronze)
  }

  // Interlayer well collars sealing EVERY outgoing 6F/7F/8F escalator ceiling cutout cleanly
  // (8F -> 9F caps strictly at 32.905 m, 1.5 cm below linksTower.ts:630 annex podium roof deck at 32.92 m!)
  const allRamps: readonly LinksRampSpec[] = [...LINKS_UPPER_RAMPS, ...RESPIRE_8F_9F_RAMPS]
  const bladeH = 0.42
  const bladeY = ceilY - 0.48
  const stemH = Math.max(0.14, ceilY - (bladeY + bladeH * 0.5) - 0.02)

  for (const r of allRamps) {
    const dx = r.x1 - r.x0
    const dz = r.z1 - r.z0
    const len = Math.hypot(dx, dz)
    const ux = dx / len
    const uz = dz / len
    const yaw = Math.atan2(ux, uz) // faces along ramp travel direction

    if (r.fromY === y) {
      const isRespire = r.toY === 33
      const padAlong = isRespire ? 0.6 : 0.55
      const padSide = isRespire ? 0.32 : 0.3
      const collarYLo = ceilY - 0.02
      const collarYHi = isRespire ? 32.905 : r.toY - 0.02
      addWellCollar(main, {
        x0: -(len / 2 + padAlong),
        x1: len / 2 + padAlong,
        z0: -(r.w + padSide),
        z1: r.w + padSide,
        yLo: collarYLo,
        yHi: collarYHi,
        thickness: 0.1,
        outset: 0.024,
        wallColor: y === LINKS_6F_Y ? 0xe0ddd6 : isRespire ? 0xede4d6 : 0xf2ede4,
        trimColor: isRespire ? 0xffffff : 0x45494e,
        wallMaterial: plaster,
        trimMaterial: isRespire ? pbr.brushedBronze : pbr.darkCharcoalFrame,
        origin: {
          x: (r.x0 + r.x1) * 0.5,
          z: (r.z0 + r.z1) * 0.5,
          yaw: Math.atan2(-dz, dx),
        },
      })

      const pid = `esc-${r.id}-up`
      if (atlas.hasPanel(pid)) {
        // Hang strictly ahead of ramp entry (-1.2 m along entry approach, clear of ceiling hole!)
        const bx = r.x0 - ux * 1.15
        const bz = r.z0 - uz * 1.15
        const bw = isRespire ? 2.7 : 2.3
        main.block(bx, bladeY, bz, bw + 0.08, bladeH + 0.06, 0.08, 0xffffff, pbr.darkCharcoalFrame, yaw)
        for (const s of [-0.75, 0.75]) {
          const [rx, rz] = localPoint(bx, bz, yaw, s, 0)
          detail.block(rx, bladeY + bladeH * 0.5 + stemH * 0.5 + 0.03, rz, 0.03, stemH, 0.03, 0x62666e, steel)
        }
        const [fx, fz] = localPoint(bx, bz, yaw, 0, -0.058)
        const [kx, kz] = localPoint(bx, bz, yaw, 0, 0.058)
        atlas.stamp(pid, fx, bladeY, fz, yaw + pi)
        atlas.stamp(pid, kx, bladeY, kz, yaw)
      }
    }
    if (r.toY === y) {
      const pid = `esc-${r.id}-down`
      if (atlas.hasPanel(pid)) {
        const bx = r.x1 + ux * 1.15
        const bz = r.z1 + uz * 1.15
        const bw = 2.3
        main.block(bx, bladeY, bz, bw + 0.08, bladeH + 0.06, 0.08, 0xffffff, pbr.darkCharcoalFrame, yaw)
        for (const s of [-0.75, 0.75]) {
          const [rx, rz] = localPoint(bx, bz, yaw, s, 0)
          detail.block(rx, bladeY + bladeH * 0.5 + stemH * 0.5 + 0.03, rz, 0.03, stemH, 0.03, 0x62666e, steel)
        }
        const [fx, fz] = localPoint(bx, bz, yaw, 0, 0.058)
        const [kx, kz] = localPoint(bx, bz, yaw, 0, -0.058)
        atlas.stamp(pid, fx, bladeY, fz, yaw)
        atlas.stamp(pid, kx, bladeY, kz, yaw + pi)
      }
    }
  }

  // Iconic LINKS North 4-lane escalator angled LED soffit accent ribs (strictly beside northEsc ceiling cut!)
  for (const offsetV of [-2.4, 2.4]) {
    const [rx, rz] = hoshiPoint(20.0, 13.75 + offsetV * 2.2)
    if (inRing(LINKS_UPPER_OUTLINE as Point[], rx, rz) && !inAnyPoly(rx, rz, LINKS_UPPER_WELL_CUTS[y].ceilHoles, 0.8)) {
      main.block(rx, ceilY - 0.08, rz, 9.4, 0.08, 0.22, 0xf2ede4, plaster, hoshi.yaw)
      detail.block(rx, ceilY - 0.132, rz, 9.0, 0.024, 0.045, 0xffebd0, glow, hoshi.yaw)
    }
  }

  // Floor Directory Monolith beside Central Lift Arrival Plaza (matches registered LINKS_UPPER_DIR_POS collider!)
  const dx = LINKS_UPPER_DIR_POS.x
  const dz = LINKS_UPPER_DIR_POS.z
  main.block(dx, y + 0.12, dz, 1.24, 0.18, 0.34, 0xffffff, pbr.darkCharcoalFrame)
  main.block(dx, y + 1.06, dz, 1.14, 1.66, 0.2, 0xffffff, pbr.darkCharcoalFrame)
  detail.block(dx, y + 1.92, dz, 1.18, 0.05, 0.24, 0xb51624, solid)
  atlas.stamp(`guide-${y}`, dx, y + 1.08, dz + 0.125, 0)
  atlas.stamp(`guide-${y}`, dx, y + 1.08, dz - 0.125, pi)
}

// ============================================================================
// 6. Hero Architectural Portals & Wayfinders (NITORI, RESPIRE 8F, LINKS DINING)
// ============================================================================

function buildPortal(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  mats: LinksUpperMats,
  pt: LinksUpperPortalSpec,
) {
  const { ceilY } = LINKS_UPPER_CEIL_BY_Y[pt.y]
  const y = pt.y
  const headerY = Math.min(ceilY - 0.36, y + 2.66)
  const beamH = 0.46
  const at = (u: number, v: number) => localPoint(pt.x, pt.z, pt.yaw, u, v)

  if (pt.style === 'nitoriEntry') {
    // 7F NITORI timber-slat suspended canopy + iconic teal/white NITORI fascia (7f_links_nitori_01.jpg)
    const [bx, bz] = at(0, 0)
    main.block(bx, headerY, bz, pt.span, beamH, 0.28, 0xffffff, pbr.warmOak, pt.yaw)
    detail.block(bx, headerY - beamH * 0.5 - 0.025, bz, pt.span - 0.3, 0.028, 0.046, 0xfff0cc, glow, pt.yaw)
    for (let u = -pt.span * 0.44; u <= pt.span * 0.44; u += 0.9) {
      const [sx, sz] = at(u, 0)
      detail.block(sx, ceilY - 0.09, sz, 0.14, 0.12, 2.2, 0xffffff, pbr.warmOak, pt.yaw)
    }
    const [fx, fz] = at(0, 0.168)
    const [kx, kz] = at(0, -0.168)
    atlas.stamp('nitori-hero-portal', fx, headerY, fz, pt.yaw)
    atlas.stamp('nitori-hero-portal', kx, headerY, kz, pt.yaw + pi)
  } else if (pt.style === 'respire8fPortal') {
    // Grand RESPIRE 8F Hotel Entrance Portal: bronze & kumiko framing over RESPIRE Express Lift approach!
    const [bx, bz] = at(0, 0)
    main.block(bx, headerY, bz, pt.span, 0.54, 0.36, 0xffffff, pbr.darkCharcoalFrame, pt.yaw)
    // Backlit golden kumiko frieze bar along lower soffit & warm bronze trim
    detail.block(bx, headerY - 0.295, bz, pt.span - 0.2, 0.036, 0.055, 0xffd78c, glow, pt.yaw)
    detail.block(bx, headerY + 0.295, bz, pt.span + 0.08, 0.045, 0.4, 0xffffff, pbr.brushedBronze, pt.yaw)
    // Flanking kumiko & brushed-bronze sculptural portal jambs (strictly clear of lift & walkway!)
    const colH = headerY - 0.27 - (y + 0.16)
    for (const side of [-1, 1] as const) {
      const [px, pz] = at(side * (pt.span * 0.5 - 0.26), 0)
      main.block(px, y + 0.09, pz, 0.52, 0.13, 0.46, 0xffffff, pbr.darkCharcoalFrame, pt.yaw)
      main.block(px, y + 0.16 + colH * 0.5, pz, 0.44, colH, 0.38, 0xffffff, mats.kumikoWood, pt.yaw)
      for (const f of [-1, 1] as const) {
        const [rx, rz] = localPoint(px, pz, pt.yaw, 0, f * 0.21)
        detail.block(rx, y + 0.16 + colH * 0.5, rz, 0.06, colH - 0.04, 0.04, 0xffffff, pbr.brushedBronze, pt.yaw)
      }
    }
    const [fx, fz] = at(0, 0.21)
    const [kx, kz] = at(0, -0.21)
    atlas.stamp('respire-8f-portal', fx, headerY, fz, pt.yaw)
    atlas.stamp('respire-8f-portal', kx, headerY, kz, pt.yaw + pi)
  } else if (pt.style === 'respireWayfinder') {
    // Overhead suspended directional banner pointing right to the 8F<->9F RESPIRE Hotel Escalator!
    const [bx, bz] = at(0, 0)
    main.block(bx, headerY, bz, pt.span, 0.52, 0.18, 0xffffff, pbr.darkCharcoalFrame, pt.yaw)
    detail.block(bx, headerY - 0.285, bz, pt.span - 0.16, 0.028, 0.045, 0xffd78c, glow, pt.yaw)
    const stemH = Math.max(0.12, ceilY - (headerY + 0.26) - 0.02)
    for (const u of [-pt.span * 0.36, pt.span * 0.36]) {
      const [sx, sz] = at(u, 0)
      detail.block(sx, headerY + 0.26 + stemH * 0.5, sz, 0.036, stemH, 0.036, 0xffffff, pbr.brushedBronze, pt.yaw)
    }
    const [fx, fz] = at(0, 0.115)
    const [kx, kz] = at(0, -0.115)
    atlas.stamp('respire-esc-wayfinder', fx, headerY, fz, pt.yaw)
    atlas.stamp('respire-esc-wayfinder', kx, headerY, kz, pt.yaw + pi)
  } else if (pt.style === 'linksDiningArch') {
    // Warm timber suspended archway welcoming visitors into 8F LINKS DINING
    const [bx, bz] = at(0, 0)
    main.block(bx, headerY, bz, pt.span, 0.54, 0.3, 0xffffff, pbr.walnut, pt.yaw)
    detail.block(bx, headerY - 0.295, bz, pt.span - 0.24, 0.03, 0.048, 0xffd994, glow, pt.yaw)
    const stemH = Math.max(0.12, ceilY - (headerY + 0.27) - 0.02)
    for (const u of [-pt.span * 0.42, 0, pt.span * 0.42]) {
      const [sx, sz] = at(u, 0)
      detail.block(sx, headerY + 0.27 + stemH * 0.5, sz, 0.05, stemH, 0.05, 0xffffff, pbr.darkCharcoalFrame, pt.yaw)
    }
    const [fx, fz] = at(0, 0.178)
    const [kx, kz] = at(0, -0.178)
    atlas.stamp('links-dining-arch', fx, headerY, fz, pt.yaw)
    atlas.stamp('links-dining-arch', kx, headerY, kz, pt.yaw + pi)
  }
}

// ============================================================================
// 7. Bespoke 3D Shop, Flagship, Showroom & Restaurant Builders (Zero Coplanar!)
// ============================================================================

function buildShop(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  mats: LinksUpperMats,
  s: LinksUpperShopSpec,
) {
  const y = s.y
  const { ceilY } = LINKS_UPPER_CEIL_BY_Y[y]
  const at = (u: number, v: number) => localPoint(s.x, s.z, s.yaw, u, v)
  const solidZ = s.solidOffsetZ ?? 0
  const solidD = s.solidDepth ?? s.d
  const frontZ = s.d * 0.5
  const solidFrontZ = solidZ + solidD * 0.5

  // ---- Special Hero 1: 6F ISHII SPORTS Stacked Timber-Log Counter Wall ----
  if (s.theme === 'ishiiCounter') {
    // Rear cross-cut timber log backdrop wall + front oak/concrete checkout counter, ALL strictly inside full collider!
    const backD = solidD - 1.5
    const backZ = solidZ - 0.75
    const backFrontZ = backZ + backD * 0.5
    const [bx, bz] = at(0, backZ)
    main.block(bx, y + 0.1, bz, s.w - 0.04, 0.14, backD, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
    main.block(bx, y + 0.174 + (s.h - 0.174) * 0.5, bz, s.w - 0.08, s.h - 0.174, backD - 0.04, 0xffffff, mats.ishiiTimberLogs, s.yaw)
    // Iconic Blue Mountain Circle + White '石井スポーツ ISHII SPORTS' logo mounted proud on log wall!
    const [lx, lz] = at(0, backFrontZ + 0.036)
    atlas.stamp('ishii-log-logo', lx, y + 2.24, lz, s.yaw)
    // Sculpted wood-ribbed canopy overhang over checkout (6f_links_ishii_sports_01.jpg)
    for (let u = -s.w * 0.44; u <= s.w * 0.44; u += 0.88) {
      const [rx, rz] = at(u, frontZ - 0.68)
      detail.block(rx, y + s.h - 0.22, rz, 0.14, 0.26, 1.36, 0xffffff, pbr.warmOak, s.yaw)
    }
    // Concrete-topped warm oak service counter + POS screens strictly inside collider footprint
    const [cx, cz] = at(-1.2, frontZ - 0.46)
    main.block(cx, y + 0.48, cz, s.w * 0.66, 0.88, 0.62, 0xffffff, pbr.warmOak, s.yaw)
    main.block(cx, y + 0.955, cz, s.w * 0.66 + 0.04, 0.06, 0.68, 0xffffff, mats.polishedConcrete, s.yaw)
    for (const pu of [-3.6, -1.2, 1.2]) {
      const [px, pz] = at(pu, frontZ - 0.48)
      const [psx, psz] = localPoint(px, pz, s.yaw, 0, 0.068)
      detail.block(px, y + 1.14, pz, 0.36, 0.28, 0.1, 0x1d2026, steel, s.yaw)
      detail.block(psx, y + 1.14, psz, 0.3, 0.22, 0.02, 0xdceeff, glow, s.yaw)
    }
    return
  }

  // ---- Special Hero 2: 6F ISHII SPORTS Dual Overhead Projection Screen Wall ----
  if (s.theme === 'ishiiProjection') {
    const wallD = s.d - 0.12
    const [bx, bz] = at(0, -0.06)
    main.block(bx, y + 0.1, bz, s.w - 0.04, 0.14, wallD, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
    main.block(bx, y + 0.174 + (s.h - 0.174) * 0.5, bz, s.w - 0.08, s.h - 0.174, wallD - 0.04, 0x2b2f36, mats.industrialCeil, s.yaw)
    // Wide glowing alpine projection screen mounted proud on +Z face, strictly inside s.d collider!
    const [sx, sz] = at(0, frontZ - 0.084)
    atlas.stamp('ishii-projection-screen', sx, y + 1.78, sz, s.yaw)
    // Twin ceiling-hung projector housings aimed at the screen!
    for (const pu of [-3.2, 3.2]) {
      const [px, pz] = at(pu, frontZ + 1.9)
      detail.block(px, ceilY - 0.32, pz, 0.56, 0.22, 0.48, 0xeeece6, steel, s.yaw)
      detail.block(px, ceilY - 0.12, pz, 0.06, 0.16, 0.06, 0x454a52, steel, s.yaw)
      const [lx, lz] = at(pu, frontZ + 1.63)
      detail.block(lx, ceilY - 0.32, lz, 0.14, 0.12, 0.04, 0xfff8e4, glow, s.yaw)
    }
    return
  }

  // ---- Special Hero 3: 6F ISHII SPORTS Pitched Display Tents & Camping Deck ----
  if (s.theme === 'ishiiTentDeck') {
    // Low timber pallet platform + pitched 3D tents strictly inside s.w x s.d (6f_links_ishii_sports_02.jpg)
    const [bx, bz] = at(0, -0.05)
    main.block(bx, y + 0.14, bz, s.w - 0.06, 0.22, s.d - 0.1, 0xffffff, pbr.warmOak, s.yaw)
    // Dark slatted pallet risers underneath
    main.block(bx, y + 0.268, bz, s.w - 0.18, 0.03, s.d - 0.22, 0xead8be, pbr.warmOak, s.yaw)

    if (s.id.includes('West')) {
      // Iconic Ochre/Tan Conical Teepee Tent + Olive Dome Tent!
      const [t1x, t1z] = at(-2.0, 0.2)
      main.block(t1x, y + 1.38, t1z, 3.2, 2.16, 3.2, 0xc8903a, solid, s.yaw + 0.2, 0, 0, tentConeGeo)
      // Dark interior tent doorway cutout accent
      const [d1x, d1z] = at(-2.0, 1.38)
      detail.block(d1x, y + 0.84, d1z, 0.86, 1.04, 0.08, 0x3b2a1a, solid, s.yaw)
      // Olive green dome tent on right pallet
      const [t2x, t2z] = at(2.1, -0.2)
      main.block(t2x, y + 0.29, t2z, 3.0, 2.4, 2.8, 0x62783c, solid, s.yaw, 0, 0, domeGeo)
    } else {
      // Elevated Terracotta-Orange Alpine Dome Tent on black steel rack + Dusty Rose & Azure Tents!
      const [r1x, r1z] = at(-2.8, -0.6)
      // Black steel display frame raising the orange expedition tent
      for (const fu of [-1.2, 1.2]) {
        for (const fv of [-1.1, 1.1]) {
          const [px, pz] = localPoint(r1x, r1z, s.yaw, fu, fv)
          detail.block(px, y + 0.88, pz, 0.07, 1.16, 0.07, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
        }
      }
      main.block(r1x, y + 1.48, r1z, 2.6, 0.06, 2.4, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
      main.block(r1x, y + 1.52, r1z, 2.5, 2.0, 2.3, 0xd86228, solid, s.yaw, 0, 0, domeGeo)
      // Dusty-rose dome tent center
      const [t3x, t3z] = at(0.9, 0.4)
      main.block(t3x, y + 0.29, t3z, 2.7, 2.1, 2.5, 0xd48c84, solid, s.yaw, 0, 0, domeGeo)
      // Bright alpine-blue bivouac tent east
      const [t4x, t4z] = at(3.9, 0.1)
      main.block(t4x, y + 1.12, t4z, 2.4, 1.66, 2.4, 0x3b96e4, solid, s.yaw, 0, 0, tentConeGeo)
    }
    // Low fascia plaque on pallet front strictly inside s.d collider
    const [fx, fz] = at(0, frontZ - 0.064)
    atlas.stamp(s.id, fx, y + 0.15, fz, s.yaw)
    return
  }

  // ---- Special Hero 4: 6F ISHII SPORTS Entrance Charcoal Feature Wall ----
  if (s.theme === 'ishiiPillar') {
    const [bx, bz] = at(0, 0)
    const pd = s.d - 0.14
    main.block(bx, y + 0.1, bz, s.w - 0.04, 0.14, pd, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
    main.block(bx, y + 0.174 + (s.h - 0.174) * 0.5, bz, s.w - 0.08, s.h - 0.174, pd - 0.04, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
    const [fx, fz] = at(0, pd * 0.5 + 0.036)
    const [kx, kz] = at(0, -pd * 0.5 - 0.036)
    atlas.stamp('ishii-entrance-mark', fx, y + 1.72, fz, s.yaw)
    atlas.stamp('ishii-entrance-mark', kx, y + 1.72, kz, s.yaw + pi)
    return
  }

  // ---- Special Hero 5: 7F NITORI Model Showroom Islands (Living / Dining / Bedding) ----
  if (s.theme === 'nitoriLiving' || s.theme === 'nitoriDining' || s.theme === 'nitoriBedding') {
    // Low warm-wood showcase platform + beige woven rug + black-steel industrial glass divider (7f_links_nitori_02.jpg)
    const [bx, bz] = at(0, 0)
    main.block(bx, y + 0.08, bz, s.w, 0.1, s.d, 0xded6c8, pbr.travertine, s.yaw)
    // Back half-white wood wainscot + black-steel grid glass partition
    const [wx, wz] = at(0, -s.d * 0.42)
    main.block(wx, y + 0.62, wz, s.w - 0.3, 0.96, 0.16, 0xf2eee6, mats.warmPlaster, s.yaw)
    main.block(wx, y + 1.62, wz, s.w - 0.3, 1.0, 0.03, 0xffffff, pbr.clearGlass, s.yaw)
    main.block(wx, y + 2.14, wz, s.w - 0.24, 0.06, 0.08, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
    const mullCount = Math.max(3, Math.floor(s.w / 2.2))
    for (let m = 0; m <= mullCount; m++) {
      const u = (m / mullCount - 0.5) * (s.w - 0.34)
      const [mx, mz] = localPoint(wx, wz, s.yaw, u, 0)
      detail.block(mx, y + 1.62, mz, 0.05, 0.98, 0.07, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
    }

    if (s.theme === 'nitoriLiving') {
      // Beige area rug + oatmeal sofa + oak coffee table + TV console
      const [rx, rz] = at(-1.2, 0.4)
      main.block(rx, y + 0.145, rz, 6.2, 0.02, 3.6, 0xc8c0b2, solid, s.yaw)
      // Fabric sofa
      const [sx, sz] = at(-1.2, -0.45)
      main.block(sx, y + 0.38, sz, 3.4, 0.44, 1.05, 0x9b9288, solid, s.yaw)
      const [sbx, sbz] = at(-1.2, -0.84)
      main.block(sbx, y + 0.78, sbz, 3.4, 0.44, 0.24, 0x8e847a, solid, s.yaw)
      // Warm throw cushions
      for (const cu of [-2.2, -0.2]) {
        const [cx, cz] = at(cu, -0.56)
        detail.block(cx, y + 0.72, cz, 0.46, 0.4, 0.18, cu < -1 ? 0xd8a898 : 0xeae4d6, solid, s.yaw + 0.12)
      }
      // Oak coffee table
      const [tx, tz] = at(-1.2, 1.05)
      main.block(tx, y + 0.44, tz, 1.8, 0.06, 0.95, 0xffffff, pbr.warmOak, s.yaw)
      for (const lu of [-0.74, 0.74]) {
        const [lx, lz] = localPoint(tx, tz, s.yaw, lu, 0)
        detail.block(lx, y + 0.28, lz, 0.07, 0.26, 0.76, 0xf2e6d4, pbr.warmOak, s.yaw)
      }
      // Right wooden TV sideboard + framed art
      const [tvx, tvz] = at(3.8, -0.6)
      const [tvsx, tvsz] = localPoint(tvx, tvz, s.yaw, 0, -0.14)
      main.block(tvx, y + 0.4, tvz, 3.2, 0.52, 0.68, 0xffffff, pbr.warmOak, s.yaw)
      detail.block(tvsx, y + 1.02, tvsz, 1.4, 0.68, 0.06, 0x1b1e24, steel, s.yaw)
    } else if (s.theme === 'nitoriDining') {
      // Oak dining table + white kitchen sideboard scaled strictly inside s.w x s.d!
      const tblW = Math.min(2.6, s.w * 0.26)
      const tblU = -s.w * 0.24
      const [tx, tz] = at(tblU, 0.45)
      main.block(tx, y + 0.74, tz, tblW, 0.07, 1.12, 0xffffff, pbr.warmOak, s.yaw)
      const legU = tblW * 0.4
      for (const lu of [-legU, legU]) {
        for (const lv of [-0.4, 0.4]) {
          const [lx, lz] = localPoint(tx, tz, s.yaw, lu, lv)
          detail.block(lx, y + 0.42, lz, 0.07, 0.56, 0.07, 0xf2e6d4, pbr.warmOak, s.yaw)
        }
      }
      // White kitchen cabinet unit strictly inside east half of island
      const cabW = Math.min(4.2, s.w * 0.4)
      const cabU = s.w * 0.5 - cabW * 0.5 - 0.35
      const [kx, kz] = at(cabU, -0.55)
      main.block(kx, y + 0.56, kz, cabW, 0.84, 0.76, 0xf2eee6, mats.warmPlaster, s.yaw)
      main.block(kx, y + 1.02, kz, cabW + 0.06, 0.05, 0.82, 0xffffff, pbr.warmOak, s.yaw)
    } else {
      // Model Double Bed with blush/ivory duvet & nightstands!
      const [bdx, bdz] = at(-1.6, 0.2)
      const [dvx, dvz] = localPoint(bdx, bdz, s.yaw, 0, 0.14)
      main.block(bdx, y + 0.36, bdz, 2.3, 0.42, 2.4, 0xffffff, pbr.warmOak, s.yaw)
      main.block(dvx, y + 0.66, dvz, 2.18, 0.24, 2.1, 0xf4deda, solid, s.yaw)
      for (const pu of [-0.54, 0.54]) {
        const [px, pz] = localPoint(bdx, bdz, s.yaw, pu, -0.78)
        detail.block(px, y + 0.84, pz, 0.72, 0.18, 0.42, 0xfaf6ee, solid, s.yaw)
      }
      // Second bedding shelf display on east side
      const [shx, shz] = at(3.6, -0.5)
      main.block(shx, y + 0.84, shz, 4.2, 1.4, 0.9, 0xffffff, pbr.warmOak, s.yaw)
    }
    // Suspended teal NITORI zone banner overhead
    const [fx, fz] = at(0, frontZ - 0.1)
    main.block(fx, y + 2.52, fz, Math.min(5.2, s.w * 0.55) + 0.1, 0.46, 0.12, 0x007568, mats.nitoriTeal, s.yaw)
    const [sx, sz] = at(0, frontZ - 0.015)
    atlas.stamp(s.id, sx, y + 2.52, sz, s.yaw)
    return
  }

  // ---- Special Hero 6: 8F WeWork LINKS UMEDA Glazed Lounge & Multicolor Neon Sculpture ----
  if (s.theme === 'wework') {
    // Transparent black-steel-mullioned co-working lounge visible from BOTH South promenade & North skyline!
    // Interior warm oak floor pad inside WeWork
    const [cx, cz] = at(0, 0)
    main.block(cx, y + 0.044, cz, s.w - 0.1, 0.01, s.d - 0.1, 0xffffff, pbr.warmOak, s.yaw)
    // Top matte-black header fascia beam around WeWork perimeter
    const headerH = 0.48
    const headerY = y + s.h - headerH * 0.5
    const [fTopX, fTopZ] = at(0, frontZ - 0.08)
    main.block(fTopX, headerY, fTopZ, s.w, headerH, 0.16, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
    const [bTopX, bTopZ] = at(0, -frontZ + 0.08)
    main.block(bTopX, headerY, bTopZ, s.w, headerH, 0.16, 0xffffff, pbr.darkCharcoalFrame, s.yaw)

    // Full-height black-steel-mullioned glass facade on South (+Z) AND North (-Z)
    const glassH = s.h - headerH - 0.12
    const glassY = y + 0.08 + glassH * 0.5
    const [fGlassX, fGlassZ] = at(0, frontZ - 0.08)
    main.block(fGlassX, glassY, fGlassZ, s.w - 0.2, glassH, 0.03, ARCH_GLASS_COLOR, archGlass(), s.yaw)
    const [bGlassX, bGlassZ] = at(0, -frontZ + 0.08)
    main.block(bGlassX, glassY, bGlassZ, s.w - 0.2, glassH, 0.03, ARCH_GLASS_COLOR, archGlass(), s.yaw)
    // Black steel vertical mullions & door frames (8f_links_wework_entrance.jpg)
    const bays = 12
    for (let i = 0; i <= bays; i++) {
      const u = (i / bays - 0.5) * (s.w - 0.18)
      const [mfx, mfz] = at(u, frontZ - 0.08)
      detail.block(mfx, glassY, mfz, 0.075, glassH, 0.12, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
      const [mbx, mbz] = at(u, -frontZ + 0.08)
      detail.block(mbx, glassY, mbz, 0.075, glassH, 0.12, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
    }
    // Matte-black sculptural feature pier housing THE iconic vertical stepped multicolor neon art (strictly inside s.d!)
    const neonU = -3.8
    const [npx, npz] = at(neonU, frontZ - 0.25)
    main.block(npx, y + (s.h - headerH) * 0.5, npz, 2.2, s.h - headerH, 0.32, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
    // Stepped vertical parallel neon LED tubes (Electric Blue, Lime-Yellow, Vivid Magenta per 8f_links_wework_lounge.jpg!)
    const neonColors = [0x2478ff, 0xd8f838, 0xff2eb8, 0xd8f838, 0x2478ff]
    neonColors.forEach((col, ni) => {
      const du = (ni - 2) * 0.15
      const stepOff = ni === 0 ? -0.14 : ni === 4 ? 0.14 : (ni - 2) * 0.07
      // Upper vertical segment (frontZ - 0.25 + 0.185 = frontZ - 0.065 -> strictly inside WeWork collider!)
      const [u1x, u1z] = localPoint(npx, npz, s.yaw, du + stepOff, 0.185)
      detail.block(u1x, y + 1.82, u1z, 0.032, 0.92, 0.03, col, glow, s.yaw)
      // Mid horizontal step bar
      const [mx, mz] = localPoint(npx, npz, s.yaw, du, 0.185)
      detail.block(mx, y + 1.35, mz, 0.22, 0.032, 0.03, col, glow, s.yaw)
      // Lower vertical segment
      const [u2x, u2z] = localPoint(npx, npz, s.yaw, du - stepOff, 0.185)
      detail.block(u2x, y + 0.88, u2z, 0.032, 0.92, 0.03, col, glow, s.yaw)
    })

    // Inside WeWork: Warm-lit oak floor-to-ceiling bookshelf partition, round lounge tables & wood reception!
    for (const shelfU of [-10.0, 5.5]) {
      const [shx, shz] = at(shelfU, -0.7)
      main.block(shx, y + 1.25, shz, 6.2, 2.34, 0.34, 0xffffff, pbr.warmOak, s.yaw)
      // Warm backlit horizontal shelf grooves + colorful books
      for (let tier = 0; tier < 4; tier++) {
        const ty = y + 0.44 + tier * 0.52
        const [bx, bz] = localPoint(shx, shz, s.yaw, 0, 0.19)
        detail.block(bx, ty + 0.2, bz, 5.8, 0.024, 0.024, 0xffe4aa, glow, s.yaw)
        for (let bk = -2; bk <= 2; bk++) {
          const [bkx, bkz] = localPoint(shx, shz, s.yaw, bk * 1.08, 0.1)
          detail.block(bkx, ty, bkz, 0.42, 0.26, 0.18, (tier + bk) % 2 === 0 ? 0x3b5878 : 0xb8523c, solid, s.yaw)
        }
      }
    }
    // Warm wood reception desk & lounge tables visible through front glass
    const [recX, recZ] = at(-1.0, -0.4)
    main.block(recX, y + 0.54, recZ, 3.6, 0.96, 0.72, 0xffffff, pbr.warmOak, s.yaw)
    for (const lu of [-8.8, 3.0, 9.6]) {
      const [ltx, ltz] = at(lu, 0.95)
      detail.block(ltx, y + 0.42, ltz, 0.95, 0.06, 0.95, 0xf8f4ec, pbr.champagneLimestone, s.yaw, 0, 0, cylGeo)
      detail.block(ltx, y + 0.22, ltz, 0.14, 0.36, 0.14, 0x24262a, steel, s.yaw, 0, 0, cylGeo)
    }
    // Crisp glowing white 'wework' header signs mounted above main entrance doors
    for (const su of [-9.0, 4.8]) {
      const [sx, sz] = at(su, frontZ + 0.036)
      atlas.stamp('wework-hero', sx, headerY, sz, s.yaw)
    }
    return
  }

  // ---- Special Hero 7: 8F Starbucks Coffee Walk-In Espresso Bar ----
  if (s.theme === 'starbucks8f') {
    // Low walnut & deep-green espresso bar counter strictly inside s.w x s.d + overhead menu canopy!
    const [cx, cz] = at(0, 0)
    main.block(cx, y + 0.52, cz, s.w - 0.1, 0.96, s.d * 0.72, 0xffffff, mats.starbucksGreen, s.yaw)
    main.block(cx, y + 1.03, cz, s.w - 0.04, 0.06, s.d * 0.72 + 0.08, 0xffffff, pbr.warmOak, s.yaw)
    // Espresso machine & glass pastry showcase on countertop
    const [ex, ez] = at(-2.4, -0.1)
    detail.block(ex, y + 1.28, ez, 1.35, 0.44, 0.58, 0x26292e, steel, s.yaw)
    const [px, pz] = at(2.2, 0.2)
    detail.block(px, y + 1.28, pz, 1.8, 0.44, 0.62, 0xffffff, pbr.clearGlass, s.yaw)
    // Overhead suspended walnut menu canopy + green Starbucks fascia & siren emblem
    const canopyY = y + 2.54
    main.block(cx, canopyY, cz, s.w, 0.36, 0.36, 0xffffff, pbr.walnut, s.yaw)
    detail.block(cx, canopyY - 0.205, cz, s.w - 0.3, 0.024, 0.044, 0xffe4ae, glow, s.yaw)
    for (const pu of [-s.w * 0.42, s.w * 0.42]) {
      const [rx, rz] = at(pu, 0)
      detail.block(rx, y + 1.06 + (canopyY - y - 1.24) * 0.5, rz, 0.09, canopyY - y - 1.24, 0.09, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
    }
    const [fx, fz] = at(0, 0.215)
    const [kx, kz] = at(0, -0.215)
    atlas.stamp(s.id, fx, canopyY, fz, s.yaw)
    atlas.stamp(s.id, kx, canopyY, kz, s.yaw + pi)
    const [emx, emz] = at(-s.w * 0.5 + 0.06, 0)
    atlas.stamp('starbucks-8f-emblem', emx, canopyY, emz, s.yaw - halfPi)
    return
  }

  // ---- Special Hero 8: 8F 紅虎餃子房 (Benitora Gyoza Bo — Gold-Leaf Dragon Screen & Vitrine!) ----
  if (s.theme === 'benitora') {
    // Back wall recessed 0.72 m inside solidD so tufted banquette + dragon screen sit strictly INSIDE solid collider!
    const wallD = solidD - 0.72
    const wallZ = solidZ - 0.36
    const wallFrontZ = wallZ + wallD * 0.5
    const [bx, bz] = at(0, wallZ)
    main.block(bx, y + 0.1, bz, s.w - 0.04, 0.14, wallD, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
    main.block(bx, y + 0.174 + (s.h - 0.174) * 0.5, bz, s.w - 0.08, s.h - 0.174, wallD - 0.04, 0xffffff, pbr.walnut, s.yaw)
    // Iconic Gold-Leaf Chinese Ink Dragon Folding Screen mounted proudly behind walk-in dining banquette!
    const [dx, dz] = at(0, wallFrontZ + 0.036)
    atlas.stamp('benitora-dragon-screen', dx, y + 1.72, dz, s.yaw)
    // Tufted olive-brown leather banquette along back wall (strictly inside solidD collider!)
    const [bqx, bqz] = at(0, wallFrontZ + 0.36)
    const [bqbx, bqbz] = localPoint(bqx, bqz, s.yaw, 0, -0.22)
    main.block(bqx, y + 0.28, bqz, s.w - 1.6, 0.44, 0.58, 0x625438, solid, s.yaw)
    main.block(bqbx, y + 0.68, bqbz, s.w - 1.6, 0.4, 0.16, 0x564930, solid, s.yaw)
    // Rustic wood bulkhead fascia beam spanning full storefront width at front edge (bottom y + 2.28 >= 2.25!)
    const beamH = 0.56
    const beamY = y + s.h - beamH * 0.5
    const [topX, topZ] = at(0, frontZ - 0.14)
    main.block(topX, beamY, topZ, s.w, beamH, 0.28, 0xffffff, pbr.walnut, s.yaw)
    const [fsx, fsz] = at(0, frontZ + 0.036)
    atlas.stamp(s.id, fsx, beamY, fsz, s.yaw)
    // Tall 4-tier glass food-sample showcase vitrine on west end of storefront (covered by matching layout collider!)
    const [vx, vz] = at(s.w * 0.34, frontZ - 0.34)
    main.block(vx, y + 0.28, vz, 3.9, 0.46, 0.58, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
    main.block(vx, y + 1.32, vz, 3.86, 1.56, 0.52, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
    const [vfx, vfz] = at(s.w * 0.34, frontZ - 0.04)
    atlas.stamp('benitora-food-vitrine', vfx, y + 1.32, vfz, s.yaw)
    // Warm silk lotus lanterns & red festive lanterns hanging strictly above 2.25 m headroom!
    for (let i = 0; i < 4; i++) {
      const lu = (-1.5 + i) * 3.1
      const [lx, lz] = at(lu, frontZ - 1.1)
      detail.block(lx, y + s.h - 0.18, lz, 0.022, 0.22, 0.022, 0x241e1a, steel, s.yaw)
      detail.block(lx, y + s.h - 0.42, lz, 0.34, 0.24, 0.34, i % 2 === 0 ? 0xffdfb0 : 0xe84830, glow, s.yaw, 0, 0, orbGeo)
    }
    return
  }

  // ---- Special Hero 9: 8F うなぎの中庄 (Unagi no Nakasho — Kumiko Lattice & Open Wood Counter!) ----
  if (s.theme === 'nakasho') {
    // Recess rear wall by 0.14 m so brick backsplash & kitchen window sit strictly inside solidD collider!
    const wallD = solidD - 0.16
    const wallZ = solidZ - 0.08
    const wallFrontZ = wallZ + wallD * 0.5
    const [bx, bz] = at(0, wallZ)
    main.block(bx, y + 0.1, bz, s.w - 0.04, 0.14, wallD, 0xffffff, pbr.walnut, s.yaw)
    main.block(bx, y + 0.174 + (s.h - 0.174) * 0.5, bz, s.w - 0.08, s.h - 0.174, wallD - 0.04, 0xf2ede2, mats.warmPlaster, s.yaw)
    // Brown brick backsplash + framed dark-steel open kitchen window strictly inside solidD!
    const [kwx, kwz] = at(0, wallFrontZ + 0.036)
    const [kwpx, kwpz] = localPoint(kwx, kwz, s.yaw, 0, 0.046)
    main.block(kwx, y + 0.58, kwz, s.w - 1.4, 0.72, 0.06, 0x4c2b22, solid, s.yaw)
    main.block(kwx, y + 1.44, kwz, s.w * 0.52, 0.94, 0.07, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
    detail.block(kwpx, y + 1.44, kwpz, s.w * 0.48, 0.82, 0.02, 0xf4ecd8, mats.warmPlaster, s.yaw)
    // Crisp white upper bulkhead + sculptural 'うなぎの中庄' sign + walnut diamond kumiko transom (bottom >= y + 2.26!)
    const [topX, topZ] = at(0, frontZ - 0.14)
    main.block(topX, y + s.h - 0.24, topZ, s.w, 0.46, 0.28, 0xf4efe6, mats.warmPlaster, s.yaw)
    main.block(topX, y + s.h - 0.52, topZ, s.w - 0.4, 0.16, 0.12, 0xffffff, mats.kumikoWood, s.yaw)
    const [sx, sz] = at(0, frontZ + 0.036)
    atlas.stamp('nakasho-hero-sign', sx, y + s.h - 0.24, sz, s.yaw)
    // Cream linen noren curtain & warm globe pendants raised strictly >= y + 2.26 m headroom!
    const [nx, nz] = at(-s.w * 0.36, frontZ - 0.04)
    detail.block(nx, y + 2.48, nz, 1.5, 0.38, 0.03, 0xf4efe2, solid, s.yaw)
    for (const pu of [-2.4, 0, 2.4]) {
      const [lx, lz] = at(pu, frontZ - 1.2)
      detail.block(lx, y + s.h - 0.24, lz, 0.02, 0.22, 0.02, 0x22201e, steel, s.yaw)
      detail.block(lx, y + s.h - 0.46, lz, 0.22, 0.2, 0.22, 0xfff4de, glow, s.yaw, 0, 0, orbGeo)
    }
    return
  }

  // ---- Standard Retail Island (Low Display <= 1.55 m — NEVER giant white glow canopy!) ----
  if (s.lowIsland) {
    const [bx, bz] = at(0, solidZ)
    const baseH = 0.84
    main.block(bx, y + 0.09, bz, s.w, 0.12, solidD, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
    const bodyMat =
      s.theme === 'bunBun'
        ? mats.bunBunYellow
        : s.theme === 'artSports'
          ? pbr.darkCharcoalFrame
          : s.theme === 'suitSquare'
            ? pbr.walnut
            : pbr.warmOak
    main.block(bx, y + 0.154 + baseH * 0.5, bz, s.w - 0.08, baseH, solidD - 0.08, 0xffffff, bodyMat, s.yaw)
    // Stepped central display spine & curated 3D merchandise racks (zero empty flat slabs!)
    main.block(bx, y + 0.154 + baseH + 0.26, bz, s.w - 0.8, 0.48, Math.max(0.5, solidD * 0.34), 0xf2eee6, pbr.champagneLimestone, s.yaw)
    const itemCount = Math.max(3, Math.floor((s.w - 1.2) / 1.8))
    const palette =
      s.theme === 'bunBun'
        ? [0xf4d218, 0x183460, 0xd83226, 0x249880]
        : s.theme === 'artSports'
          ? [0xd83420, 0x1e64c8, 0xf2f0ea, 0x22262e]
          : s.theme === 'suitSquare'
            ? [0x1c2230, 0x3a3d46, 0x56544e, 0xeae6de]
            : [0x2a5a8a, 0xc84828, 0x3c6b4a, 0xd89c3c]
    for (let i = 0; i < itemCount; i++) {
      const u = ((i + 0.5) / itemCount - 0.5) * (s.w - 1.2)
      const [ix, iz] = localPoint(bx, bz, s.yaw, u, 0)
      if (s.theme === 'bunBun') {
        // Upright vertical fishing rod display pipes!
        const [bx2, bz2] = localPoint(ix, iz, s.yaw, 0, 0.42)
        detail.pipe(ix, y + 1.0, iz, ix, y + 2.32, iz, 0.025, 0x242830)
        detail.block(bx2, y + 1.32, bz2, 0.72, 0.32, 0.34, palette[i % palette.length], solid, s.yaw)
      } else {
        detail.block(ix, y + 1.62, iz, 0.78, 0.32, 0.42, palette[i % palette.length], solid, s.yaw)
      }
    }
    // Clean matte-white overhead sign beam (<= 0.04 m thin warm cove strip, NEVER giant glow box!)
    const signY = Math.min(ceilY - 0.42, y + 2.44)
    const signW = Math.min(5.2, Math.max(2.6, s.w - 1.6))
    main.block(bx, signY, bz, signW + 0.16, 0.44, 0.18, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
    detail.block(bx, signY - 0.242, bz, signW, 0.024, 0.04, 0xffecc8, glow, s.yaw)
    const stemH = Math.max(0.12, ceilY - (signY + 0.22) - 0.02)
    for (const su of [-signW * 0.4, signW * 0.4]) {
      const [rx, rz] = localPoint(bx, bz, s.yaw, su, 0)
      detail.block(rx, signY + 0.22 + stemH * 0.5, rz, 0.036, stemH, 0.036, 0x52565e, steel, s.yaw)
    }
    const [fx, fz] = localPoint(bx, bz, s.yaw, 0, 0.118)
    const [kx, kz] = localPoint(bx, bz, s.yaw, 0, -0.118)
    atlas.stamp(s.id, fx, signY, fz, s.yaw)
    atlas.stamp(s.id, kx, signY, kz, s.yaw + pi)
    return
  }

  // ---- Standard Full-Height Retail Storefront & LINKS DINING Restaurant Bays ----
  // Recess lower architectural body 0.44 m inside solidD so ALL slats, vitrines, windows & fishing rods sit strictly INSIDE collider!
  const recess = 0.44
  const bodyD = Math.max(0.7, solidD - recess)
  const bodyZ = solidZ - recess * 0.5
  const bodyFrontZ = bodyZ + bodyD * 0.5
  const [bx, bz] = at(0, bodyZ)
  const [cxTop, czTop] = at(0, solidZ)
  const bodyMat =
    s.theme === 'bunBun'
      ? mats.bunBunYellow
      : s.theme === 'nitoriStorage' || s.theme === 'nitoriDecor' || s.theme === 'nitoriService'
        ? mats.warmPlaster
        : s.theme === 'salonKarada' || s.theme === 'salonBodysh' || s.theme === 'salonNail'
          ? mats.warmPlaster
          : s.theme === 'levis' || s.theme === 'sushiro' || s.theme === 'hongKongSteamer'
            ? mats.benitoraCrimson
            : s.theme === 'ishidaSteak' || s.theme === 'owndays' || s.theme === 'katsugyu' || s.theme === 'ishiiNorthFace' || s.theme === 'ishiiArcteryx' || s.theme === 'ishiiMammut'
              ? pbr.darkCharcoalFrame
              : s.theme === 'fujiyoshi' || s.theme === 'fugetsu' || s.theme === 'hoshino' || s.theme === 'regal' || s.theme === 'tajimaya' || s.theme === 'baqet'
                ? pbr.walnut
                : pbr.champagneLimestone

  // Grounded plinth [y+0.03..y+0.17] + recessed shell [y+0.174..y+s.h-0.46] + full-depth overhead fascia crown [y+s.h-0.456..y+s.h]
  main.block(bx, y + 0.1, bz, s.w - 0.04, 0.14, bodyD, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
  const midH = Math.max(0.8, s.h - 0.64)
  main.block(bx, y + 0.174 + midH * 0.5, bz, s.w - 0.08, midH, bodyD - 0.04, 0xffffff, bodyMat, s.yaw)
  const crownY = y + s.h - 0.228
  main.block(cxTop, crownY, czTop, s.w, 0.452, solidD, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
  // Thin warm architectural cove under fascia crown (bottom >= y + 2.36 m)
  const [coveX, coveZ] = localPoint(cxTop, czTop, s.yaw, 0, solidD * 0.5 - 0.04)
  detail.block(coveX, y + s.h - 0.478, coveZ, Math.max(0.6, s.w - 0.24), 0.028, 0.04, 0xffe6b8, glow, s.yaw)

  // Fascia Sign (proud +0.036 m from overhead fascia crown, strictly above 2.35 m headroom!)
  const [fsx, fsz] = localPoint(cxTop, czTop, s.yaw, 0, solidD * 0.5 + 0.036)
  atlas.stamp(s.id, fsx, crownY, fsz, s.yaw)

  // Architectural Storefront Glazing / Merchandising Window / Dining Vitrine / Noren / Lanterns — ALL strictly inside solidD!
  const bayW = Math.max(1.8, s.w - 1.2)
  if (s.y === LINKS_8F_Y) {
    // 8F Dining Street Details: Timber lattice ribs, recessed glass food vitrines, high noren & high 2700K lanterns!
    const slatCount = Math.min(12, Math.max(4, Math.floor(s.w / 1.1)))
    for (let i = 0; i < slatCount; i++) {
      const u = ((i + 0.5) / slatCount - 0.5) * (s.w - 0.8)
      const [sx, sz] = at(u, bodyFrontZ + 0.04)
      detail.block(sx, y + 1.12, sz, 0.06, 1.82, 0.05, 0xffffff, pbr.warmOak, s.yaw)
    }
    if (s.vitrine) {
      // Illuminated glass food-sample showcase vitrine nestled strictly inside the recessed storefront niche!
      const [vx, vz] = at(-s.w * 0.24, bodyFrontZ + 0.21)
      main.block(vx, y + 0.36, vz, 1.9, 0.64, 0.36, 0xffffff, pbr.darkCharcoalFrame, s.yaw)
      main.block(vx, y + 1.2, vz, 1.86, 1.0, 0.32, 0xffffff, pbr.clearGlass, s.yaw)
      for (const tu of [-0.54, 0, 0.54]) {
        const [px, pz] = localPoint(vx, vz, s.yaw, tu, 0)
        detail.block(px, y + 0.92, pz, 0.28, 0.06, 0.22, 0xf6f2e8, solid, s.yaw)
        detail.block(px, y + 1.32, pz, 0.28, 0.06, 0.22, 0xe8b468, solid, s.yaw)
      }
      detail.block(vx, y + 1.66, vz, 1.72, 0.024, 0.04, 0xffe2a4, glow, s.yaw)
    }
    if (s.norenText) {
      // Traditional Japanese split fabric noren hanging inside recessed bay with bottom >= y + 2.26 m!
      const norenCol = s.theme === 'fujiyoshi' || s.theme === 'oyama' || s.theme === 'kamatake' ? 0x1e2c44 : s.theme === 'fugetsu' || s.theme === 'tajimaya' ? 0x8c2220 : 0xf4eee0
      for (let p = -1; p <= 1; p++) {
        const [nx, nz] = at(s.w * 0.16 + p * 0.62, solidFrontZ - 0.08)
        detail.block(nx, y + 2.46, nz, 0.54, 0.36, 0.028, norenCol, solid, s.yaw)
      }
    }
    const lanterns = s.lanternCount ?? 2
    for (let li = 0; li < lanterns; li++) {
      const lu = ((li + 0.5) / lanterns - 0.5) * Math.min(s.w - 1.6, 10.5)
      const [lx, lz] = at(lu, solidFrontZ - 0.14)
      detail.block(lx, y + s.h - 0.52, lz, 0.02, 0.12, 0.02, 0x24201c, steel, s.yaw)
      const lanternHue = s.theme === 'hongKongSteamer' || s.theme === 'fugetsu' ? 0xf46040 : 0xffd68e
      detail.block(lx, y + s.h - 0.64, lz, 0.24, 0.24, 0.24, lanternHue, glow, s.yaw, 0, 0, orbGeo)
    }
  } else {
    // 6F & 7F Retail Storefront Showcase Windows & Curated Display Bays — strictly inside solidD!
    const winW = Math.min(bayW, s.w * 0.72)
    const [wx, wz] = at(0, bodyFrontZ + 0.24)
    main.block(wx, y + 1.24, wz, winW, 1.88, 0.04, 0xffffff, pbr.clearGlass, s.yaw)
    const shelfCol =
      s.theme === 'bunBun'
        ? 0x162d54
        : s.theme === 'hisTravel'
          ? 0x0052b4
          : s.theme === 'fitnessShop'
            ? 0x2a2c32
            : 0xe6dcc8
    const [spx, spz] = at(0, bodyFrontZ + 0.09)
    detail.block(spx, y + 0.48, spz, winW - 0.24, 0.44, 0.14, shelfCol, solid, s.yaw)
    if (s.theme === 'bunBun') {
      // Iconic rows of vertical upright fishing rods nestled strictly inside recessed display bay!
      const rodCount = Math.min(18, Math.floor(winW / 1.4))
      for (let r = 0; r < rodCount; r++) {
        const u = ((r + 0.5) / rodCount - 0.5) * (winW - 0.8)
        const [rx, rz] = at(u, bodyFrontZ + 0.16)
        detail.pipe(rx, y + 0.35, rz, rx, y + 2.15, rz, 0.022, 0x1c222e)
      }
    }
  }
}

// ============================================================================
// 8. Interactive Dining Tables, Chairs & Lounge Benches
// ============================================================================

function buildTable(main: Batch, detail: Batch, pbr: OscRetailPbrPalette, t: LinksUpperTableSpec) {
  const y = t.y
  const topMat =
    t.style === 'benitora' || t.style === 'hoshino'
      ? pbr.walnut
      : t.style === 'starbucks' || t.style === 'starbucksWindow' || t.style === 'nakashoCounter'
        ? pbr.warmOak
        : pbr.warmOak
  const topTint = t.style === 'nakashoCounter' ? 0xe8cfa4 : 0xffffff

  // Grounded steel/wood legs [y+0.028 .. y+0.72] + tabletop [y+0.724 .. y+0.774]
  const legSpan = Math.max(0.4, t.w * 0.4)
  for (const lu of [-legSpan, legSpan]) {
    const [lx, lz] = localPoint(t.x, t.z, t.yaw, lu, 0)
    main.block(lx, y + 0.374, lz, 0.075, 0.692, Math.min(0.46, t.d * 0.64), 0xffffff, pbr.darkCharcoalFrame, t.yaw)
  }
  main.block(t.x, y + 0.749, t.z, t.w, 0.05, t.d, topTint, topMat, t.yaw)
  contact(main, t.x, y + 0.028, t.z, t.w + 0.35, t.d + 0.35)

  // Render matching chairs/stools tucked strictly INSIDE the expanded table+chair collider (seatV = d/2 + 0.26)!
  const seatSides: readonly (1 | -1)[] =
    t.seatSide === 'both' ? [1, -1] : t.seatSide === 'front' ? [1] : [-1]
  const perSide = Math.max(1, Math.floor(t.seats / seatSides.length))
  const usable = Math.max(0.4, t.w - 0.7)
  const pitch = perSide > 1 ? usable / (perSide - 1) : 0
  const seatV = t.d * 0.5 + 0.26
  const chairMat = t.style === 'starbucks' || t.style === 'starbucksWindow' || t.style === 'benitora' ? pbr.walnut : pbr.warmOak

  for (const side of seatSides) {
    for (let i = 0; i < perSide; i++) {
      const u = perSide > 1 ? -usable * 0.5 + i * pitch : 0
      const [cx, cz] = localPoint(t.x, t.z, t.yaw, u, side * seatV)
      const cYaw = t.yaw + (side === 1 ? pi : 0)
      detail.block(cx, y + 0.23, cz, 0.34, 0.4, 0.34, 0xffffff, pbr.darkCharcoalFrame, cYaw)
      detail.block(cx, y + 0.46, cz, 0.38, 0.055, 0.38, 0xffffff, chairMat, cYaw)
      if (t.style !== 'starbucksWindow') {
        const [bx, bz] = localPoint(cx, cz, cYaw, 0, -0.165)
        detail.block(bx, y + 0.68, bz, 0.38, 0.38, 0.05, 0xffffff, chairMat, cYaw)
      }
    }
  }
}

function buildBench(main: Batch, detail: Batch, pbr: OscRetailPbrPalette, b: LinksUpperBenchSpec) {
  const y = b.y
  const seatMat =
    b.style === 'nitoriSofa'
      ? solid
      : b.style === 'salonIvory'
        ? pbr.champagneLimestone
        : b.style === 'respireBronze'
          ? pbr.walnut
          : pbr.warmOak
  const seatTint = b.style === 'nitoriSofa' ? 0x9b9286 : b.style === 'salonIvory' ? 0xf2ece0 : 0xffffff
  const legMat = b.style === 'respireBronze' ? pbr.brushedBronze : pbr.darkCharcoalFrame

  const legSpan = b.length * 0.38
  for (const lu of [-legSpan, 0, legSpan]) {
    const [lx, lz] = localPoint(b.x, b.z, b.yaw, lu, 0)
    main.block(lx, y + 0.21, lz, 0.08, 0.36, b.depth * 0.68, 0xffffff, legMat, b.yaw)
  }
  main.block(b.x, y + 0.43, b.z, b.length, 0.08, b.depth, seatTint, seatMat, b.yaw)
  if (b.style === 'nitoriSofa') {
    // Low sofa backrest along -Z side of try-out sofa
    const [bx, bz] = localPoint(b.x, b.z, b.yaw, 0, -b.depth * 0.36)
    detail.block(bx, y + 0.68, bz, b.length - 0.08, 0.4, 0.2, 0x8e857a, solid, b.yaw)
  }
  contact(main, b.x, y + 0.028, b.z, b.length + 0.4, b.depth + 0.4)
}

// ============================================================================
// 9. Main Export: linksUpperArt(scene) -> (p: Pos) => void
// ============================================================================

const FLOOR_DIR_CONTENT: Readonly<
  Record<LinksUpperFloorY, { readonly code: string; readonly jp: string; readonly en: string; readonly items: readonly string[] }>
> = {
  22: {
    code: '6F',
    jp: 'スポーツ・アウトドア',
    en: 'SPORTS · OUTDOOR · DENIM',
    items: [
      '石井スポーツ（西日本最大級 登山・キャンプ・スキー / 北棟）',
      'THE NORTH FACE / ARC’TERYX / MAMMUT / Columbia / MILLET',
      'ART SPORTS ランニング・マラソン専門店（南西）',
      'FITNESS SHOP / ゴールドジムギア（南中）',
      'Right-on / Levi’s（南東）・眼鏡市場（西）',
    ],
  },
  26: {
    code: '7F',
    jp: 'ホーム＆ライフスタイル・サロン',
    en: 'NITORI · SALON de LINKS · BUNBUN · SUITS',
    items: [
      'ニトリ NITORI 家具・インテリア・寝具（北棟）',
      'SALON de LINKS カラダファクトリー・Bodysh・ネイル（北西）',
      'つり具のブンブン 釣具専門店（南西）',
      'SUIT SQUARE / 洋服の青山（南中〜南東）',
      'ASICS WALKING / REGAL / OWNDAYS / HIS（東西翼）',
    ],
  },
  29.5: {
    code: '8F',
    jp: 'LINKS DINING・WeWork・ホテル入口',
    en: 'LINKS DINING · WEWORK · RESPIRE 8F PORTAL',
    items: [
      'ホテル阪急レスパイア大阪 8F入口・9F直通扶梯＆エレベーター（北西）',
      'WeWork LINKS UMEDA / スターバックス / Ishida. / 藤よし（北棟）',
      '紅虎餃子房 / うなぎの中庄 / ねぎし / スシロー（南街）',
      '鶴橋風月 / 博多もつ鍋おおやま / 牛カツ京都勝牛 / とんかつ和幸',
      '星乃珈琲店 / ポムの樹 / 但馬屋 / 香港蒸籠 / BAQET / 釜たけうどん',
    ],
  },
}

export function linksUpperArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const mats = getMats()
  const updaters: ((p: Pos) => void)[] = []

  // Exactly 3 packed per-floor FrontSide OscSignAtlas sheets (<= 2048 x 2048, 1 draw call per floor)
  const atlasByY: Record<LinksUpperFloorY, OscSignAtlas> = {
    22: new OscSignAtlas({
      name: 'LINKS 6F Signs',
      atlasWidth: 2048,
      maxAtlasHeight: 2048,
      pxPerMeter: 120,
      lit: true,
      theme: 'links',
    }),
    26: new OscSignAtlas({
      name: 'LINKS 7F Signs',
      atlasWidth: 2048,
      maxAtlasHeight: 2048,
      pxPerMeter: 120,
      lit: true,
      theme: 'links',
    }),
    29.5: new OscSignAtlas({
      name: 'LINKS 8F Signs',
      atlasWidth: 2048,
      maxAtlasHeight: 2048,
      pxPerMeter: 112,
      lit: true,
      theme: 'links',
    }),
  }

  // 1) Register Bespoke Hero Artwork Panels
  atlasByY[22]
    .addPanel('ishii-log-logo', 7.2, 1.5, drawIshiiLogLogoPanel, {
      texts: ['石井スポーツ', 'ISHII SPORTS'],
    })
    .addPanel('ishii-entrance-mark', 3.4, 2.2, drawIshiiEntrancePillarSign, {
      texts: ['石井スポーツ', 'ISHII SPORTS'],
    })
    .addPanel('ishii-projection-screen', 11.4, 2.4, drawIshiiProjectionScreen, {
      texts: ['石井スポーツ', 'ISHII SPORTS', 'ALPINE & OUTDOOR'],
    })

  atlasByY[26].addPanel('nitori-hero-portal', 5.4, 0.78, drawNitoriHeroSign, {
    texts: ['ニトリ', 'NITORI'],
  })

  atlasByY[29.5]
    .addPanel('wework-hero', 3.8, 0.44, drawWeWorkHeroSign, {
      texts: ['wework'],
    })
    .addPanel('respire-8f-portal', 6.4, 0.5, drawRespirePortalSign, {
      texts: ['Hotel Hankyu RESPIRE OSAKA', 'ホテル阪急レスパイア大阪 8F 入口'],
    })
    .addPanel('respire-esc-wayfinder', 3.1, 0.48, drawRespireWayfinderSign, {
      texts: ['9F RESPIRE ロビー・日本庭園', '8F↔9F ホテル直通エスカレーター'],
    })
    .addPanel(
      'links-dining-arch',
      6.4,
      0.5,
      (c, cw, ch) =>
        drawOscFascia(c, cw, ch, {
          title: 'LINKS DINING  リンクスダイニング',
          sub: '8F 32 RESTAURANTS · OPEN 11:00–23:00',
          bg: '#2c1f16',
          fg: '#fff6e4',
          subColor: '#e8cc92',
          accent: '#c88c3e',
        }),
      { texts: ['LINKS DINING', 'リンクスダイニング'] },
    )
    .addPanel('benitora-dragon-screen', 9.2, 1.9, drawBenitoraDragonScreen, {
      texts: ['紅虎餃子房'],
    })
    .addPanel('benitora-food-vitrine', 3.8, 1.5, drawBenitoraVitrineArt, {
      texts: ['大餃子', '黒胡麻担々麺', '五目炒飯'],
    })
    .addPanel('nakasho-hero-sign', 5.6, 0.58, drawNakashoSign, {
      texts: ['うなぎの中庄'],
    })
    .addPanel('starbucks-8f-emblem', 0.44, 0.44, drawStarbucksEmblem, {
      texts: ['STARBUCKS', 'COFFEE'],
    })

  // 2) Register All Shop Fascia Panels into their Floor's Atlas
  for (const s of linksUpperShops) {
    if (s.theme === 'ishiiCounter' || s.theme === 'ishiiProjection' || s.theme === 'ishiiPillar' || s.theme === 'wework' || s.theme === 'nakasho') {
      continue // Rendered by custom hero panels above
    }
    const signW = s.theme === 'ishiiTentDeck'
      ? Math.min(4.8, s.w * 0.65)
      : s.lowIsland
        ? Math.min(5.0, Math.max(2.6, s.w - 1.6))
        : Math.min(6.4, Math.max(2.8, s.w - 1.2))
    const signH = s.theme === 'ishiiTentDeck' ? 0.22 : s.lowIsland ? 0.38 : 0.42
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

  // 3) Register Floor Directory Monoliths & Escalator Wayfinding Blades
  const allRamps: readonly LinksRampSpec[] = [...LINKS_UPPER_RAMPS, ...RESPIRE_8F_9F_RAMPS]
  for (const y of LINKS_UPPER_FLOORS) {
    const atlas = atlasByY[y]
    const dir = FLOOR_DIR_CONTENT[y]
    atlas.addPanel(
      `guide-${y}`,
      1.04,
      1.52,
      (c, cw, ch) => drawFloorDirectory(c, cw, ch, dir.code, dir.jp, dir.en, dir.items),
      { texts: ['LINKS UMEDA', dir.code, dir.jp, dir.en] },
    )
    for (const r of allRamps) {
      if (r.fromY === y) {
        const dst = FLOOR_BLADE_META[r.toY]
        if (dst) {
          atlas.addPanel(
            `esc-${r.id}-up`,
            dst.respire ? 2.66 : 2.26,
            0.38,
            (c, cw, ch) => drawLinksEscBlade(c, cw, ch, dst.code, dst.jp, dst.en, 'up', dst.respire),
            { texts: [dst.code, dst.jp, dst.en] },
          )
        }
      }
      if (r.toY === y) {
        const dst = FLOOR_BLADE_META[r.fromY]
        if (dst) {
          atlas.addPanel(
            `esc-${r.id}-down`,
            2.26,
            0.38,
            (c, cw, ch) => drawLinksEscBlade(c, cw, ch, dst.code, dst.jp, dst.en, 'down', dst.respire),
            { texts: [dst.code, dst.jp, dst.en] },
          )
        }
      }
    }
  }

  // 4) Build 3 Independent Floor Groups + Strict oscFloorVisibility Guards (pad: 72, dy: 4.8)
  for (const y of LINKS_UPPER_FLOORS) {
    const code = FLOOR_DIR_CONTENT[y].code
    const mainGroup = new T.Group()
    mainGroup.name = `LINKS UMEDA ${code} Interior`
    const detailGroup = new T.Group()
    detailGroup.name = `LINKS UMEDA ${code} Details`
    scene.add(mainGroup, detailGroup)

    const main = new Batch(mainGroup)
    const detail = new Batch(detailGroup)
    const atlas = atlasByY[y]

    buildFloorShell(mainGroup, main, detail, pbr, mats, y)
    buildPiersAndEscalatorSigns(main, detail, atlas, pbr, mats, y)

    for (const pt of linksUpperPortals) {
      if (pt.y === y) buildPortal(main, detail, atlas, pbr, mats, pt)
    }
    for (const s of linksUpperShops) {
      if (s.y === y) buildShop(main, detail, atlas, pbr, mats, s)
    }
    for (const t of linksUpperTables) {
      if (t.y === y) buildTable(main, detail, pbr, t)
    }
    for (const b of linksUpperBenches) {
      if (b.y === y) buildBench(main, detail, pbr, b)
    }

    main.finish(125)
    detail.finish(78)
    atlas.flush(mainGroup, 125)

    updaters.push(
      oscFloorVisibility({
        floorY: y,
        x0: 68,
        x1: 212,
        z0: -241,
        z1: -119,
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
